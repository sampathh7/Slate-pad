import React, { useState, useRef, useEffect } from 'react';
import { 
  User, 
  LogIn, 
  LogOut, 
  Sparkles, 
  ShieldCheck, 
  Award, 
  Flame, 
  Bookmark, 
  ChevronDown, 
  GraduationCap, 
  Check, 
  Cloud, 
  RotateCw,
  Sliders,
  Settings,
  Smile
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ChildAgeBracket } from '../types';
import { CHILD_AGE_CONFIGS } from '../utils/agePresets';

const AVATAR_MAP: Record<string, string> = {
  owl: '🦉',
  fox: '🦊',
  star: '⭐',
  rocket: '🚀',
  robot: '🤖',
  panda: '🐼',
};

const AVATAR_OPTIONS = [
  { id: 'owl', emoji: '🦉', label: 'Wise Owl' },
  { id: 'fox', emoji: '🦊', label: 'Clever Fox' },
  { id: 'star', emoji: '⭐', label: 'Bright Star' },
  { id: 'rocket', emoji: '🚀', label: 'Cosmic Rocket' },
  { id: 'robot', emoji: '🤖', label: 'Tech Buddy' },
  { id: 'panda', emoji: '🐼', label: 'Zen Panda' },
];

interface UserProfileMenuProps {
  onOpenSettingsDrawer?: () => void;
  onSelectAgeBracket?: (age: ChildAgeBracket) => void;
}

export default function UserProfileMenu({ onOpenSettingsDrawer, onSelectAgeBracket }: UserProfileMenuProps) {
  const { user, isAuthenticated, isGuest, logout, openAuthModal, updateProfile, syncCloudData } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncSuccess, setSyncSuccess] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [dropdownPosition, setDropdownPosition] = useState<{ top: number; right: number }>({
    top: 58,
    right: 16,
  });

  // Calculate coordinates relative to viewport whenever opened
  const updatePosition = () => {
    if (buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      const rightCoord = Math.max(12, window.innerWidth - rect.right);
      setDropdownPosition({
        top: Math.round(rect.bottom + 8),
        right: Math.round(rightCoord),
      });
    }
  };

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isOpen) {
      updatePosition();
    }
    setIsOpen((prev) => !prev);
  };

  useEffect(() => {
    if (!isOpen) return;

    const handleResizeOrScroll = () => {
      updatePosition();
    };

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };

    window.addEventListener('resize', handleResizeOrScroll);
    window.addEventListener('scroll', handleResizeOrScroll, true);
    window.addEventListener('keydown', handleEscape);

    return () => {
      window.removeEventListener('resize', handleResizeOrScroll);
      window.removeEventListener('scroll', handleResizeOrScroll, true);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen]);

  const handleManualSync = async () => {
    setIsSyncing(true);
    setSyncSuccess(false);
    try {
      await syncCloudData({});
      setSyncSuccess(true);
      setTimeout(() => setSyncSuccess(false), 2000);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleRoleToggle = async () => {
    if (!user) return;
    const newRole = user.role === 'student' ? 'teacher' : 'student';
    await updateProfile({ role: newRole });
  };

  const handleAvatarChange = async (newAvatar: string) => {
    if (!user) return;
    await updateProfile({ avatar: newAvatar });
  };

  const handleAgeChange = async (bracket: ChildAgeBracket) => {
    if (!user) return;
    await updateProfile({ ageBracket: bracket });
    onSelectAgeBracket?.(bracket);
  };

  if (!isAuthenticated || !user) {
    return (
      <button
        id="headerSignInBtn"
        type="button"
        onClick={() => openAuthModal('login')}
        className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-[#E8C468]/15 hover:bg-[#E8C468]/25 text-[#E8C468] border border-[#E8C468]/40 text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm shrink-0 hover:scale-105 active:scale-95 cursor-pointer"
        title="Sign in or join to save practice boards and progress"
      >
        <LogIn className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Sign In</span>
      </button>
    );
  }

  const avatarEmoji = AVATAR_MAP[user.avatar] || '🦉';
  const roleLabel = user.role === 'teacher' ? 'Teacher' : isGuest ? 'Guest' : 'Student';
  const roleColor = user.role === 'teacher' 
    ? 'bg-[#81D4FA]/20 text-[#81D4FA] border-[#81D4FA]/30' 
    : isGuest 
    ? 'bg-[#FFC870]/20 text-[#FFC870] border-[#FFC870]/30' 
    : 'bg-[#8FBF8A]/20 text-[#8FBF8A] border-[#8FBF8A]/30';

  return (
    <div className="relative shrink-0">
      <button
        id="headerUserProfileBtn"
        ref={buttonRef}
        type="button"
        onClick={handleToggle}
        className={`px-2 xl:px-3 py-1.5 rounded-xl transition-all shadow-sm shrink-0 cursor-pointer flex items-center gap-1.5 border ${
          isOpen
            ? 'bg-[#2A473B] text-[#E8C468] border-[#E8C468]'
            : 'bg-[#213A30] hover:bg-[#2A473B] text-[#F5F1E6] border-[#8FBF8A]/40'
        }`}
        title={`Profile: ${user.name} (${roleLabel}) - Click to open details & settings`}
        aria-expanded={isOpen}
      >
        <span className="text-base leading-none shrink-0 drop-shadow-sm">{avatarEmoji}</span>
        <span className="hidden xl:inline max-w-[110px] truncate text-xs font-bold text-[#F5F1E6]">
          {user.name}
        </span>
        <span className={`hidden 2xl:inline text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border leading-none shrink-0 ${roleColor}`}>
          {roleLabel}
        </span>
        <ChevronDown className={`hidden lg:inline w-3.5 h-3.5 text-[#F5F1E6]/60 shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180 text-[#E8C468]' : ''}`} />
      </button>

      {isOpen && (
        <>
          {/* Backdrop to close on click outside */}
          <div 
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-xs transition-opacity animate-in fade-in" 
            onClick={() => setIsOpen(false)} 
          />

          {/* Fixed Position Dropdown Container (Never clipped by parent overflow) */}
          <div 
            id="userProfileDropdown"
            style={{
              top: `${dropdownPosition.top}px`,
              right: `${dropdownPosition.right}px`,
            }}
            className="fixed w-80 max-w-[calc(100vw-24px)] max-h-[85vh] overflow-y-auto bg-[#14231C] border-2 border-[#E8C468]/50 rounded-2xl shadow-2xl p-3.5 z-50 animate-in fade-in zoom-in-95 duration-150 flex flex-col gap-3 text-[#F5F1E6] scrollbar-thin"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header info */}
            <div className="flex items-center gap-3 pb-3 border-b border-[#F5F1E6]/10">
              <div className="w-12 h-12 rounded-2xl bg-[#E8C468]/20 border border-[#E8C468]/40 flex items-center justify-center text-3xl shadow-inner shrink-0">
                {avatarEmoji}
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-bold text-sm text-[#F5F1E6] truncate leading-tight">
                  {user.name}
                </div>
                <div className="text-[11px] text-[#8FBF8A] truncate mt-0.5">
                  {user.email}
                </div>
                <div className="flex items-center gap-1.5 mt-1.5">
                  <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${roleColor}`}>
                    {roleLabel} Mode
                  </span>
                  {user.authProvider !== 'local' && (
                    <span className="text-[9px] text-[#F5F1E6]/60 bg-[#1C2B24] px-1.5 py-0.5 rounded border border-[#F5F1E6]/10 capitalize">
                      {user.authProvider}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Cloud Sync Status Card */}
            <div className="bg-[#1C2B24] p-2.5 rounded-xl flex items-center justify-between text-xs border border-[#F5F1E6]/5">
              <div className="flex items-center gap-2 text-[#8FBF8A]">
                <Cloud className="w-4 h-4 shrink-0" />
                <div>
                  <div className="font-semibold text-xs text-[#F5F1E6]">Cloud Sync</div>
                  <div className="text-[10px] text-[#8FBF8A]">
                    {syncSuccess ? 'Synced just now! ✓' : 'Practice & boards saved'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleManualSync}
                disabled={isSyncing}
                className="px-2.5 py-1 rounded-lg bg-[#213A30] hover:bg-[#2A473B] text-[11px] font-bold text-[#E8C468] flex items-center gap-1.5 transition-all disabled:opacity-50 border border-[#E8C468]/30 cursor-pointer shadow-xs"
                title="Sync practice boards & progress now"
              >
                <RotateCw className={`w-3 h-3 ${isSyncing ? 'animate-spin' : ''}`} />
                <span>{isSyncing ? 'Syncing...' : 'Sync'}</span>
              </button>
            </div>

            {/* Quick Mascot Avatar Switcher */}
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#8FBF8A] mb-1.5 flex items-center justify-between">
                <span>Chalkboard Mascot Avatar</span>
                <span className="text-[9px] text-[#F5F1E6]/40 lowercase">click to change</span>
              </div>
              <div className="grid grid-cols-6 gap-1">
                {AVATAR_OPTIONS.map((av) => {
                  const isCur = user.avatar === av.id;
                  return (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() => handleAvatarChange(av.id)}
                      className={`p-1.5 rounded-xl text-center border transition-all cursor-pointer ${
                        isCur
                          ? 'bg-[#E8C468]/20 border-[#E8C468] scale-105 shadow-sm ring-1 ring-[#E8C468]'
                          : 'bg-[#1C2B24] border-[#F5F1E6]/10 hover:bg-[#213A30]'
                      }`}
                      title={av.label}
                    >
                      <span className="text-xl block leading-none">{av.emoji}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quick Stats Grid */}
            {user.stats && (
              <div className="grid grid-cols-3 gap-1.5 bg-[#1C2B24]/70 p-2 rounded-xl text-center border border-[#F5F1E6]/5">
                <div className="p-1">
                  <div className="text-[10px] text-[#F5F1E6]/60 flex items-center justify-center gap-0.5">
                    <Flame className="w-3 h-3 text-[#E8C468]" /> Streak
                  </div>
                  <div className="font-bold text-xs text-[#E8C468] mt-0.5">{user.stats.streakDays || 1}d</div>
                </div>
                <div className="p-1">
                  <div className="text-[10px] text-[#F5F1E6]/60 flex items-center justify-center gap-0.5">
                    <Award className="w-3 h-3 text-[#8FBF8A]" /> Points
                  </div>
                  <div className="font-bold text-xs text-[#8FBF8A] mt-0.5">{user.stats.masteryPoints || 0}</div>
                </div>
                <div className="p-1">
                  <div className="text-[10px] text-[#F5F1E6]/60 flex items-center justify-center gap-0.5">
                    <Bookmark className="w-3 h-3 text-[#81D4FA]" /> Solved
                  </div>
                  <div className="font-bold text-xs text-[#81D4FA] mt-0.5">{user.stats.problemsSolved || 0}</div>
                </div>
              </div>
            )}

            {/* Age Level Selector */}
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#8FBF8A]">
                Target Learning Age
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {(['6-7', '8-9', '10-12'] as ChildAgeBracket[]).map((brk) => {
                  const cfg = CHILD_AGE_CONFIGS[brk];
                  const isCur = user.ageBracket === brk;
                  return (
                    <button
                      key={brk}
                      type="button"
                      onClick={() => handleAgeChange(brk)}
                      className={`py-1.5 px-2 rounded-xl text-[11px] font-bold transition-all flex items-center justify-center gap-1 border cursor-pointer ${
                        isCur
                          ? 'bg-[#E8C468] text-[#182821] border-[#E8C468] shadow-xs'
                          : 'bg-[#1C2B24] text-[#F5F1E6]/70 border-[#F5F1E6]/10 hover:bg-[#213A30]'
                      }`}
                    >
                      <span>{cfg.icon}</span>
                      <span>{brk}</span>
                      {isCur && <Check className="w-3 h-3 stroke-[3]" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Actions & Navigation */}
            <div className="pt-2 border-t border-[#F5F1E6]/10 space-y-1">
              {/* Switch Role */}
              <button
                type="button"
                onClick={handleRoleToggle}
                className="w-full px-2.5 py-2 rounded-xl text-left text-xs font-semibold hover:bg-[#213A30] text-[#F5F1E6] flex items-center justify-between transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-[#81D4FA]" />
                  <span>Switch to {user.role === 'student' ? 'Teacher / Parent' : 'Student'} Mode</span>
                </div>
                <span className="text-[10px] text-[#81D4FA] font-bold uppercase">Toggle</span>
              </button>

              {/* Open Tools & Settings Slide-out Drawer */}
              {onOpenSettingsDrawer && (
                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    onOpenSettingsDrawer();
                  }}
                  className="w-full px-2.5 py-2 rounded-xl text-left text-xs font-semibold hover:bg-[#213A30] text-[#E8C468] flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <Sliders className="w-4 h-4 text-[#E8C468]" />
                  <span>Open Full Slate Tools & Settings Drawer</span>
                </button>
              )}

              {/* Switch Account / Open Auth Dialog */}
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  openAuthModal('login');
                }}
                className="w-full px-2.5 py-2 rounded-xl text-left text-xs font-semibold hover:bg-[#213A30] text-[#81D4FA] flex items-center gap-2 transition-colors cursor-pointer"
              >
                <LogIn className="w-4 h-4 text-[#81D4FA]" />
                <span>Switch Account / Sign In with Another Profile</span>
              </button>

              {/* Log Out */}
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  logout();
                }}
                className="w-full px-2.5 py-2 rounded-xl text-left text-xs font-semibold hover:bg-[#E2725B]/20 text-[#E2725B] flex items-center gap-2 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out of {user.name}</span>
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
