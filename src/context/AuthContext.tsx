import { apiUrl } from '../utils/api';
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { SlateUser, ChildAgeBracket, UserRole, UserCloudSyncPayload } from '../types';
import { signInWithPopup, signOut as firebaseSignOut } from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase';
import { firestoreService } from '../services/firestoreService';

interface AuthContextType {
  user: SlateUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isGuest: boolean;
  isLoading: boolean;
  isAuthModalOpen: boolean;
  authModalTab: 'login' | 'register' | 'guest';
  openAuthModal: (tab?: 'login' | 'register' | 'guest') => void;
  closeAuthModal: () => void;
  setIsAuthModalOpen: (open: boolean) => void;
  setAuthModalTab: (tab: 'login' | 'register' | 'guest') => void;
  login: (email: string, pass: string) => Promise<{ success: boolean; error?: string }>;
  register: (data: {
    name: string;
    email: string;
    password: string;
    role?: UserRole;
    ageBracket?: ChildAgeBracket;
    avatar?: string;
  }) => Promise<{ success: boolean; error?: string }>;
  loginWithOAuth: (provider?: 'google', profile?: { name?: string; email?: string; avatar?: string }) => Promise<{ success: boolean; error?: string }>;
  loginAsGuest: (name?: string, ageBracket?: ChildAgeBracket) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  updateProfile: (updates: Partial<SlateUser>) => Promise<{ success: boolean; error?: string }>;
  syncCloudData: (payload: Partial<UserCloudSyncPayload>) => Promise<boolean>;
  loadCloudData: () => Promise<UserCloudSyncPayload | null>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const TOKEN_KEY = 'slate_auth_token';
const USER_KEY = 'slate_user_profile';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(() => {
    return localStorage.getItem(TOKEN_KEY) || null;
  });

  const [user, setUser] = useState<SlateUser | null>(() => {
    try {
      const stored = localStorage.getItem(USER_KEY);
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [authModalTab, setAuthModalTab] = useState<'login' | 'register' | 'guest'>('login');

  // Verify and hydrate session on initial mount
  useEffect(() => {
    const verifySession = async () => {
      const storedToken = localStorage.getItem(TOKEN_KEY);
      if (!storedToken) {
        setIsLoading(false);
        return;
      }

      try {
        const res = await fetch(apiUrl('/api/auth/me'), {
          headers: {
            Authorization: `Bearer ${storedToken}`,
          },
        });

        if (res.ok) {
          const data = await res.json();
          if (data.user) {
            setUser(data.user);
            localStorage.setItem(USER_KEY, JSON.stringify(data.user));
          }
        } else {
          // Token is expired or invalid
          console.warn('[Slate Auth] Stored token expired, clearing session.');
          localStorage.removeItem(TOKEN_KEY);
          localStorage.removeItem(USER_KEY);
          setToken(null);
          setUser(null);
        }
      } catch (err) {
        console.error('[Slate Auth] Error checking session:', err);
      } finally {
        setIsLoading(false);
      }
    };

    verifySession();
  }, []);

  const openAuthModal = useCallback((tab: 'login' | 'register' | 'guest' = 'login') => {
    setAuthModalTab(tab);
    setIsAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setIsAuthModalOpen(false);
  }, []);

  const handleAuthSuccess = (userData: SlateUser, userToken: string) => {
    setUser(userData);
    setToken(userToken);
    localStorage.setItem(TOKEN_KEY, userToken);
    localStorage.setItem(USER_KEY, JSON.stringify(userData));
    setIsAuthModalOpen(false);
  };

  const login = async (email: string, pass: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch(apiUrl('/api/auth/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: pass }),
      });

      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.error || 'Failed to sign in' };
      }

      handleAuthSuccess(data.user, data.token);
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Network error occurred while signing in' };
    }
  };

  const register = async (regData: {
    name: string;
    email: string;
    password: string;
    role?: UserRole;
    ageBracket?: ChildAgeBracket;
    avatar?: string;
  }): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch(apiUrl('/api/auth/register'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(regData),
      });

      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.error || 'Failed to create account' };
      }

      handleAuthSuccess(data.user, data.token);
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Network error occurred while registering' };
    }
  };

  const loginWithOAuth = async (
    provider: 'google' = 'google',
    profile?: { name?: string; email?: string; avatar?: string }
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      let resolvedEmail = profile?.email || 'student.google@slate.edu';
      let resolvedName = profile?.name || 'Google Scholar';
      let resolvedAvatar = profile?.avatar || 'star';

      let firebaseUid: string | undefined = undefined;

      // Live Firebase Google Popup Authentication
      try {
        const cred = await signInWithPopup(auth, googleAuthProvider);
        if (cred.user) {
          resolvedEmail = cred.user.email || resolvedEmail;
          resolvedName = cred.user.displayName || resolvedName;
          firebaseUid = cred.user.uid;
        }
      } catch (popupErr: any) {
        console.warn('[Firebase Auth] Google popup notice:', popupErr?.message || popupErr);
      }

      const res = await fetch(apiUrl('/api/auth/oauth'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: 'google',
          email: resolvedEmail,
          name: resolvedName,
          avatar: resolvedAvatar,
          firebaseUid: firebaseUid || (auth.currentUser ? auth.currentUser.uid : undefined),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.error || 'Failed to sign in with Google' };
      }

      handleAuthSuccess(data.user, data.token);

      // Async Firestore profile bootstrap
      if (data.user?.id) {
        firestoreService.saveUserProfile(data.user).catch((e) => {
          console.warn('[Firestore] Initial profile sync note:', e);
        });
      }

      return { success: true };
    } catch (err: any) {
      return { success: false, error: err?.message || 'OAuth error with Google' };
    }
  };

  const loginAsGuest = async (
    name?: string,
    ageBracket?: ChildAgeBracket
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch(apiUrl('/api/auth/guest'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name || 'Young Explorer',
          ageBracket: ageBracket || '8-9',
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.error || 'Failed to start guest session' };
      }

      handleAuthSuccess(data.user, data.token);
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Error starting guest session' };
    }
  };

  const logout = () => {
    firebaseSignOut(auth).catch(() => {});
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
  };

  const updateProfile = async (updates: Partial<SlateUser>): Promise<{ success: boolean; error?: string }> => {
    if (!token) return { success: false, error: 'Not authenticated' };

    try {
      const res = await fetch(apiUrl('/api/auth/profile'), {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(updates),
      });

      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.error || 'Failed to update profile' };
      }

      setUser(data.user);
      localStorage.setItem(USER_KEY, JSON.stringify(data.user));

      // Also update Firestore
      if (data.user?.id) {
        firestoreService.saveUserProfile(data.user).catch(() => {});
      }

      return { success: true };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Error updating profile' };
    }
  };

  const syncCloudData = async (payload: Partial<UserCloudSyncPayload>): Promise<boolean> => {
    if (!token) return false;

    try {
      // 1. Backend persistent sync
      const res = await fetch(apiUrl('/api/user/sync'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      // 2. Firestore cloud sync for user profile, boards and mistakes
      if (user?.id) {
        firestoreService.saveUserProfile(user).catch(() => {});
        if (payload.savedSessions?.length) {
          payload.savedSessions.forEach((session) => {
            firestoreService.saveBoard(user.id, session).catch(() => {});
          });
        }
        if (payload.mistakeBank?.length) {
          payload.mistakeBank.forEach((mistake) => {
            firestoreService.saveMistake(user.id, mistake).catch(() => {});
          });
        }
      }

      return res.ok;
    } catch (err) {
      console.warn('[Slate Cloud Sync] Failed to sync data:', err);
      return false;
    }
  };

  const loadCloudData = async (): Promise<UserCloudSyncPayload | null> => {
    if (!token) return null;

    try {
      const res = await fetch(apiUrl('/api/user/sync'), {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!res.ok) return null;
      const data = await res.json();
      return data.data || null;
    } catch (err) {
      console.warn('[Slate Cloud Sync] Failed to load cloud data:', err);
      return null;
    }
  };

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const origin = event.origin;
      if (!origin.endsWith('.run.app') && !origin.includes('localhost') && !origin.includes('127.0.0.1')) {
        return;
      }
      if (event.data?.type === 'OAUTH_AUTH_SUCCESS' && event.data?.token && event.data?.user) {
        handleAuthSuccess(event.data.user, event.data.token);
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [handleAuthSuccess]);

  const isAuthenticated = Boolean(user && token);
  const isGuest = Boolean(user && user.authProvider === 'guest');

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated,
        isGuest,
        isLoading,
        isAuthModalOpen,
        authModalTab,
        openAuthModal,
        closeAuthModal,
        setIsAuthModalOpen,
        setAuthModalTab,
        login,
        register,
        loginWithOAuth,
        loginAsGuest,
        logout,
        updateProfile,
        syncCloudData,
        loadCloudData,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
