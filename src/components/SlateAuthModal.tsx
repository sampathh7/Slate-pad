import React, { useState } from 'react';
import { 
  X, 
  Sparkles, 
  LogIn, 
  UserPlus, 
  KeyRound, 
  Mail, 
  User, 
  Check, 
  AlertCircle, 
  Compass, 
  Rocket, 
  ShieldCheck, 
  BookOpen, 
  Eye, 
  EyeOff,
  Zap,
  GraduationCap
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ChildAgeBracket, UserRole } from '../types';
import { CHILD_AGE_CONFIGS } from '../utils/agePresets';

const AVATAR_OPTIONS = [
  { id: 'owl', emoji: '🦉', label: 'Wise Owl' },
  { id: 'fox', emoji: '🦊', label: 'Clever Fox' },
  { id: 'star', emoji: '⭐', label: 'Bright Star' },
  { id: 'rocket', emoji: '🚀', label: 'Cosmic Rocket' },
  { id: 'robot', emoji: '🤖', label: 'Robo Buddy' },
  { id: 'panda', emoji: '🐼', label: 'Zen Panda' },
];

export default function SlateAuthModal() {
  const { 
    isAuthModalOpen, 
    closeAuthModal, 
    authModalTab, 
    setAuthModalTab, 
    login, 
    register, 
    loginWithOAuth, 
    loginAsGuest 
  } = useAuth();

  // Form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>('student');
  const [ageBracket, setAgeBracket] = useState<ChildAgeBracket>('8-9');
  const [avatar, setAvatar] = useState('owl');
  const [showPassword, setShowPassword] = useState(false);

  // Status & error states
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!isAuthModalOpen) return null;

  const resetForm = () => {
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const handleTabChange = (tab: 'login' | 'register' | 'guest') => {
    resetForm();
    setAuthModalTab(tab);
  };

  // Quick Demo fill buttons
  const handleDemoFill = (type: 'student' | 'teacher') => {
    resetForm();
    setAuthModalTab('login');
    if (type === 'student') {
      setEmail('student@slate.edu');
      setPassword('slate123');
    } else {
      setEmail('teacher@slate.edu');
      setPassword('slate123');
    }
  };

  // Submit Sign In
  const handleSubmitLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsSubmitting(true);

    try {
      const res = await login(email, password);
      if (!res.success) {
        setErrorMsg(res.error || 'Invalid email or password.');
      } else {
        setSuccessMsg('Welcome back to Slate!');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Submit Sign Up
  const handleSubmitRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!name.trim()) {
      setErrorMsg('Please enter your name or learner nickname.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (password.length < 5) {
      setErrorMsg('Password must be at least 5 characters long.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await register({
        name: name.trim(),
        email: email.trim(),
        password,
        role,
        ageBracket,
        avatar,
      });

      if (!res.success) {
        setErrorMsg(res.error || 'Could not create account.');
      } else {
        setSuccessMsg('Account created successfully! Welcome to Slate.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Submit Guest
  const handleSubmitGuest = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const guestName = name.trim() || 'Young Explorer';
      const res = await loginAsGuest(guestName, ageBracket);
      if (!res.success) {
        setErrorMsg(res.error || 'Failed to start guest session.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Submit Social OAuth (Google)
  const handleSocialLogin = async () => {
    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const demoEmail = email || 'student.google@slate.edu';
      const demoName = name || 'Google Scholar';

      const res = await loginWithOAuth('google', {
        email: demoEmail,
        name: demoName,
        avatar: 'star',
      });

      if (!res.success) {
        setErrorMsg(res.error || `Could not sign in with Google.`);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div 
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-200"
      onClick={closeAuthModal}
    >
      <div 
        className="bg-[#14231C] border-2 border-[#E8C468]/50 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col text-[#F5F1E6] my-auto animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#1C2B24] border-b border-[#F5F1E6]/10 px-5 py-4 flex items-center justify-between relative">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-[#E8C468]/20 border border-[#E8C468]/40 flex items-center justify-center text-[#E8C468] shadow-inner">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <div className="font-hand text-2xl font-bold text-[#E8C468] leading-tight">
                Slate Authentication
              </div>
              <div className="text-xs text-[#8FBF8A]">
                Save practice progress, synced boards & skill mastery
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={closeAuthModal}
            className="p-1.5 rounded-xl text-[#F5F1E6]/60 hover:text-[#F5F1E6] hover:bg-[#213A30] transition-colors"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Selector */}
        <div className="grid grid-cols-3 bg-[#111C16] p-1.5 border-b border-[#F5F1E6]/10 text-xs font-bold">
          <button
            type="button"
            onClick={() => handleTabChange('login')}
            className={`py-2 px-1.5 sm:px-3 rounded-xl transition-all flex items-center justify-center gap-1 ${
              authModalTab === 'login'
                ? 'bg-[#E8C468] text-[#182821] shadow-md'
                : 'text-[#F5F1E6]/70 hover:text-[#F5F1E6] hover:bg-[#1C2B24]'
            }`}
          >
            <LogIn className="w-3.5 h-3.5" />
            <span className="truncate">Sign In</span>
          </button>
          <button
            type="button"
            onClick={() => handleTabChange('register')}
            className={`py-2 px-1.5 sm:px-3 rounded-xl transition-all flex items-center justify-center gap-1 ${
              authModalTab === 'register'
                ? 'bg-[#E8C468] text-[#182821] shadow-md'
                : 'text-[#F5F1E6]/70 hover:text-[#F5F1E6] hover:bg-[#1C2B24]'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span className="truncate">Join Free</span>
          </button>
          <button
            type="button"
            onClick={() => handleTabChange('guest')}
            className={`py-2 px-1.5 sm:px-3 rounded-xl transition-all flex items-center justify-center gap-1 ${
              authModalTab === 'guest'
                ? 'bg-[#81D4FA] text-[#121F19] shadow-md'
                : 'text-[#F5F1E6]/70 hover:text-[#F5F1E6] hover:bg-[#1C2B24]'
            }`}
          >
            <Rocket className="w-3.5 h-3.5" />
            <span className="truncate">Guest</span>
          </button>
        </div>

        {/* Quick Demo Pre-fill Bar */}
        <div className="bg-[#1C2B24]/60 px-5 py-2 border-b border-[#F5F1E6]/5 flex items-center justify-between text-xs">
          <span className="text-[11px] text-[#F5F1E6]/60 flex items-center gap-1">
            <Zap className="w-3.5 h-3.5 text-[#E8C468]" /> Fast demo login:
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleDemoFill('student')}
              className="px-2 py-0.5 rounded-lg bg-[#213A30] hover:bg-[#2A473B] text-[#E8C468] border border-[#E8C468]/30 font-semibold text-[11px] transition-colors"
            >
              🦉 Student Demo
            </button>
            <button
              type="button"
              onClick={() => handleDemoFill('teacher')}
              className="px-2 py-0.5 rounded-lg bg-[#213A30] hover:bg-[#2A473B] text-[#81D4FA] border border-[#81D4FA]/30 font-semibold text-[11px] transition-colors"
            >
              🍎 Teacher Demo
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 space-y-4 max-h-[75vh] overflow-y-auto scrollbar-thin">
          {/* Error Message */}
          {errorMsg && (
            <div className="p-3 rounded-2xl bg-[#E2725B]/15 border border-[#E2725B]/40 text-[#E2725B] text-xs flex items-center gap-2 animate-in fade-in">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Success Message */}
          {successMsg && (
            <div className="p-3 rounded-2xl bg-[#8FBF8A]/15 border border-[#8FBF8A]/40 text-[#8FBF8A] text-xs flex items-center gap-2 animate-in fade-in">
              <Check className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Social OAuth Buttons (For Login & Register) */}
          {authModalTab !== 'guest' && (
            <div className="space-y-2">
              {/* Google Sign In */}
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleSocialLogin}
                className="w-full py-2.5 px-3 rounded-2xl bg-[#1C2B24] hover:bg-[#213A30] border border-[#F5F1E6]/15 hover:border-[#81D4FA]/50 text-xs font-bold transition-all flex items-center justify-center gap-2.5 shadow-sm disabled:opacity-50 cursor-pointer"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                  <path
                    fill="#EA4335"
                    d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.9C6.2 7.4 8.9 5 12 5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5 3.7-8.8z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.3 14.7c-.2-.7-.4-1.5-.4-2.3s.2-1.6.4-2.3L1.6 7.2C.6 9.2 0 11.5 0 14s.6 4.8 1.6 6.8l3.7-2.9z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5.1L1.6 16.1C3.5 19.9 7.4 23 12 23z"
                  />
                </svg>
                <span>Continue with Google</span>
              </button>

              <div className="relative flex items-center justify-center my-3">
                <div className="border-t border-[#F5F1E6]/10 w-full" />
                <span className="bg-[#14231C] px-3 text-[11px] text-[#F5F1E6]/50 uppercase tracking-widest font-semibold shrink-0">
                  Or with email
                </span>
                <div className="border-t border-[#F5F1E6]/10 w-full" />
              </div>
            </div>
          )}

          {/* TAB 1: SIGN IN */}
          {authModalTab === 'login' && (
            <form onSubmit={handleSubmitLogin} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#8FBF8A] mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#F5F1E6]/40 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@slate.edu"
                    className="w-full pl-9 pr-3 py-2.5 rounded-2xl bg-[#1C2B24] border border-[#F5F1E6]/15 focus:border-[#E8C468] text-sm text-[#F5F1E6] placeholder-[#F5F1E6]/30 focus:outline-none transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#8FBF8A] mb-1">
                  Password
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#F5F1E6]/40 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-10 py-2.5 rounded-2xl bg-[#1C2B24] border border-[#F5F1E6]/15 focus:border-[#E8C468] text-sm text-[#F5F1E6] placeholder-[#F5F1E6]/30 focus:outline-none transition-colors font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#F5F1E6]/40 hover:text-[#F5F1E6]"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full mt-2 py-3 rounded-2xl bg-[#E8C468] hover:bg-[#f0d182] text-[#182821] text-sm font-bold shadow-lg shadow-[#E8C468]/20 flex items-center justify-center gap-2 transition-all hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50 cursor-pointer"
              >
                {isSubmitting ? (
                  <Sparkles className="w-4 h-4 animate-spin" />
                ) : (
                  <LogIn className="w-4 h-4" />
                )}
                <span>Sign In to Slate</span>
              </button>
            </form>
          )}

          {/* TAB 2: REGISTER */}
          {authModalTab === 'register' && (
            <form onSubmit={handleSubmitRegister} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#8FBF8A] mb-1">
                  Learner / Display Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#F5F1E6]/40 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Maya Chen or Mr. Henderson"
                    className="w-full pl-9 pr-3 py-2.5 rounded-2xl bg-[#1C2B24] border border-[#F5F1E6]/15 focus:border-[#E8C468] text-sm text-[#F5F1E6] placeholder-[#F5F1E6]/30 focus:outline-none transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#8FBF8A] mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#F5F1E6]/40 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="learner@example.com"
                    className="w-full pl-9 pr-3 py-2.5 rounded-2xl bg-[#1C2B24] border border-[#F5F1E6]/15 focus:border-[#E8C468] text-sm text-[#F5F1E6] placeholder-[#F5F1E6]/30 focus:outline-none transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#8FBF8A] mb-1">
                  Choose Password (min 5 chars)
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#F5F1E6]/40 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={5}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a strong password"
                    className="w-full pl-9 pr-10 py-2.5 rounded-2xl bg-[#1C2B24] border border-[#F5F1E6]/15 focus:border-[#E8C468] text-sm text-[#F5F1E6] placeholder-[#F5F1E6]/30 focus:outline-none transition-colors font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#F5F1E6]/40 hover:text-[#F5F1E6]"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Role Picker */}
              <div>
                <label className="block text-xs font-semibold text-[#8FBF8A] mb-1">
                  I am using Slate as:
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRole('student')}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                      role === 'student'
                        ? 'bg-[#E8C468] text-[#182821] border-[#E8C468]'
                        : 'bg-[#1C2B24] text-[#F5F1E6]/70 border-[#F5F1E6]/15 hover:bg-[#213A30]'
                    }`}
                  >
                    <span>🎒 Student / Kid</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('teacher')}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                      role === 'teacher'
                        ? 'bg-[#81D4FA] text-[#121F19] border-[#81D4FA]'
                        : 'bg-[#1C2B24] text-[#F5F1E6]/70 border-[#F5F1E6]/15 hover:bg-[#213A30]'
                    }`}
                  >
                    <span>🍎 Teacher / Parent</span>
                  </button>
                </div>
              </div>

              {/* Age Bracket Picker */}
              <div>
                <label className="block text-xs font-semibold text-[#8FBF8A] mb-1">
                  Target Age Level:
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['6-7', '8-9', '10-12'] as ChildAgeBracket[]).map((brk) => {
                    const cfg = CHILD_AGE_CONFIGS[brk];
                    const isSelected = ageBracket === brk;
                    return (
                      <button
                        key={brk}
                        type="button"
                        onClick={() => setAgeBracket(brk)}
                        className={`p-2 rounded-xl border text-left text-xs font-bold transition-all ${
                          isSelected
                            ? 'bg-[#213A30] border-[#E8C468] text-[#E8C468]'
                            : 'bg-[#1C2B24] border-[#F5F1E6]/10 text-[#F5F1E6]/70 hover:bg-[#213A30]'
                        }`}
                      >
                        <div className="text-base mb-0.5">{cfg.icon}</div>
                        <div className="leading-tight">{cfg.label}</div>
                        <div className="text-[10px] text-[#F5F1E6]/40 font-normal">{cfg.grades}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Avatar Selector */}
              <div>
                <label className="block text-xs font-semibold text-[#8FBF8A] mb-1">
                  Choose Chalkboard Mascot:
                </label>
                <div className="grid grid-cols-6 gap-1.5">
                  {AVATAR_OPTIONS.map((av) => (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() => setAvatar(av.id)}
                      className={`p-2 rounded-xl text-center border transition-all ${
                        avatar === av.id
                          ? 'bg-[#E8C468]/20 border-[#E8C468] scale-105 shadow-md'
                          : 'bg-[#1C2B24] border-[#F5F1E6]/10 hover:bg-[#213A30]'
                      }`}
                      title={av.label}
                    >
                      <span className="text-xl block">{av.emoji}</span>
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full mt-3 py-3 rounded-2xl bg-[#E8C468] hover:bg-[#f0d182] text-[#182821] text-sm font-bold shadow-lg shadow-[#E8C468]/20 flex items-center justify-center gap-2 transition-all hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50 cursor-pointer"
              >
                {isSubmitting ? (
                  <Sparkles className="w-4 h-4 animate-spin" />
                ) : (
                  <UserPlus className="w-4 h-4" />
                )}
                <span>Create Chalkboard Account</span>
              </button>
            </form>
          )}

          {/* TAB 3: GUEST PASS */}
          {authModalTab === 'guest' && (
            <form onSubmit={handleSubmitGuest} className="space-y-4">
              <div className="p-4 rounded-2xl bg-[#213A30]/60 border border-[#81D4FA]/30 text-xs text-[#F5F1E6]/80 leading-relaxed">
                <div className="font-bold text-[#81D4FA] mb-1 flex items-center gap-1.5 text-sm">
                  <Rocket className="w-4 h-4" /> Zero-friction Practice Pass
                </div>
                Jump straight in without typing passwords! Your chalkboard strokes, mistakes notebook, and daily stars are saved locally and synced automatically.
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#8FBF8A] mb-1">
                  Explorer Nickname (Optional)
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#F5F1E6]/40 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Star Coder"
                    className="w-full pl-9 pr-3 py-2.5 rounded-2xl bg-[#1C2B24] border border-[#F5F1E6]/15 focus:border-[#81D4FA] text-sm text-[#F5F1E6] placeholder-[#F5F1E6]/30 focus:outline-none transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#8FBF8A] mb-1">
                  Age Bracket:
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['6-7', '8-9', '10-12'] as ChildAgeBracket[]).map((brk) => {
                    const cfg = CHILD_AGE_CONFIGS[brk];
                    const isSelected = ageBracket === brk;
                    return (
                      <button
                        key={brk}
                        type="button"
                        onClick={() => setAgeBracket(brk)}
                        className={`p-2 rounded-xl border text-left text-xs font-bold transition-all ${
                          isSelected
                            ? 'bg-[#213A30] border-[#81D4FA] text-[#81D4FA]'
                            : 'bg-[#1C2B24] border-[#F5F1E6]/10 text-[#F5F1E6]/70 hover:bg-[#213A30]'
                        }`}
                      >
                        <div className="text-base mb-0.5">{cfg.icon}</div>
                        <div>{cfg.label}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 rounded-2xl bg-[#81D4FA] hover:bg-[#9fe0ff] text-[#121F19] text-sm font-bold shadow-lg shadow-[#81D4FA]/20 flex items-center justify-center gap-2 transition-all hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50 cursor-pointer"
              >
                {isSubmitting ? (
                  <Sparkles className="w-4 h-4 animate-spin" />
                ) : (
                  <Rocket className="w-4 h-4" />
                )}
                <span>Launch Practice as Guest 🚀</span>
              </button>
            </form>
          )}
        </div>

        {/* Footer info */}
        <div className="px-5 py-3 bg-[#111C16] border-t border-[#F5F1E6]/10 flex items-center justify-between text-[11px] text-[#F5F1E6]/50">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#8FBF8A]" />
            <span>COPPA & Child Safe Storage</span>
          </div>
          <span>Slate v2.4</span>
        </div>
      </div>
    </div>
  );
}
