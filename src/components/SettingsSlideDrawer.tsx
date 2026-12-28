import React, { useState, useEffect } from 'react';
import { 
  X, 
  Sparkles, 
  Mic, 
  MicOff, 
  BookOpen, 
  Sliders, 
  Palette, 
  ShieldCheck, 
  Grid, 
  Volume2, 
  VolumeX, 
  Award, 
  AlertTriangle, 
  ScanLine, 
  Calculator, 
  Bookmark, 
  Pencil, 
  Lightbulb, 
  Volume2 as SpeakerIcon,
  ChevronLeft, 
  ChevronRight, 
  Layers, 
  Minimize2, 
  Maximize2,
  ExternalLink,
  Flame,
  HelpCircle,
  Check,
  LogIn,
  User,
  LogOut,
  Cloud,
  RotateCw,
  Plug,
  Film,
  Smartphone
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { 
  ChildAgeBracket, 
  AdaptiveQuestionItem, 
  AdaptiveStudentProfile, 
  EyeCareSettings, 
  BoardThemeOption 
} from '../types';
import { CHILD_AGE_CONFIGS } from '../utils/agePresets';
import { getDifficultyBadgeColor } from '../utils/adaptiveTutor';

export interface SettingsSlideDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  isCompactView: boolean;
  onToggleCompactView: () => void;
  
  // Topic & Generation
  topic: string;
  setTopic: (topic: string) => void;
  onGenerateQuestions: () => void;
  isGeneratingQuestions: boolean;
  onSelectSampleTopic?: (topic: string, question: string) => void;
  ageBracket?: ChildAgeBracket;
  onSelectAgeBracket?: (age: ChildAgeBracket) => void;

  // Active Question
  questions: string[];
  activeQuestion: string;
  setActiveQuestion: (q: string) => void;
  adaptiveQuestions?: AdaptiveQuestionItem[];
  onStampQuestionToSlate?: (questionText: string) => void;
  onReadAloud?: () => void;
  isSpeaking?: boolean;
  onPrevQuestion?: () => void;
  onNextQuestion?: () => void;

  // Display & Sound
  boardTheme?: BoardThemeOption;
  onOpenColorSettings?: () => void;
  eyeCareSettings?: EyeCareSettings;
  onOpenEyeCareModal?: () => void;
  onToggleEyeCare?: () => void;
  isGridOn?: boolean;
  onToggleGrid?: () => void;
  isSoundOn?: boolean;
  onToggleSound?: () => void;

  // Learning Tools
  onOpenLiveVoice?: () => void;
  studentProfile?: AdaptiveStudentProfile;
  onOpenAdaptiveTutor?: () => void;
  onOpenCurriculumGoal?: () => void;
  onOpenMistakeBank?: () => void;
  pendingMistakesCount?: number;
  onOpenSavedSessions?: () => void;
  onOpenHandwritingIdentifier?: () => void;
  onOpenMathSolver?: () => void;
  onOpenAnimatedExplanation?: (problem?: string) => void;
  onOpenAutoDraw?: () => void;
  onOpenQuickGuide?: () => void;
  onOpenAskClarify?: () => void;
  onOpenHardwareConnect?: () => void;
  isHardwareConnected?: boolean;
  onOpenHardwareBuildGuide?: () => void;
  onOpenInstallModal?: () => void;
}

export default function SettingsSlideDrawer({
  isOpen,
  onClose,
  isCompactView,
  onToggleCompactView,
  topic,
  setTopic,
  onGenerateQuestions,
  isGeneratingQuestions,
  onSelectSampleTopic,
  ageBracket = '8-9',
  onSelectAgeBracket,
  questions,
  activeQuestion,
  setActiveQuestion,
  adaptiveQuestions = [],
  onStampQuestionToSlate,
  onReadAloud,
  isSpeaking = false,
  onPrevQuestion,
  onNextQuestion,
  boardTheme,
  onOpenColorSettings,
  eyeCareSettings,
  onOpenEyeCareModal,
  onToggleEyeCare,
  isGridOn = false,
  onToggleGrid,
  isSoundOn = true,
  onToggleSound,
  onOpenLiveVoice,
  studentProfile,
  onOpenAdaptiveTutor,
  onOpenCurriculumGoal,
  onOpenMistakeBank,
  pendingMistakesCount = 0,
  onOpenSavedSessions,
  onOpenHandwritingIdentifier,
  onOpenMathSolver,
  onOpenAnimatedExplanation,
  onOpenAutoDraw,
  onOpenQuickGuide,
  onOpenAskClarify,
  onOpenHardwareConnect,
  isHardwareConnected = false,
  onOpenHardwareBuildGuide,
  onOpenInstallModal,
}: SettingsSlideDrawerProps) {
  const { user, isAuthenticated, isGuest, openAuthModal, logout, syncCloudData } = useAuth();
  const [isMicActive, setIsMicActive] = useState(false);
  const [drawerSyncing, setDrawerSyncing] = useState(false);
  const currentAgeConfig = CHILD_AGE_CONFIGS[ageBracket] || CHILD_AGE_CONFIGS['8-9'];
  const activeQuestionObj = adaptiveQuestions.find((q) => q.question === activeQuestion);
  const currentIndex = questions.findIndex((q) => q === activeQuestion);
  const totalCount = questions.length;

  // Close on Escape key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const toggleMic = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Speech recognition is not supported in this browser.');
      return;
    }

    if (isMicActive) {
      setIsMicActive(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = false;

    recognition.onstart = () => setIsMicActive(true);
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      if (transcript) {
        setTopic(transcript);
      }
    };
    recognition.onerror = () => setIsMicActive(false);
    recognition.onend = () => setIsMicActive(false);

    recognition.start();
  };

  const badgeInfo = activeQuestionObj?.difficulty 
    ? getDifficultyBadgeColor(activeQuestionObj.difficulty)
    : { text: 'text-[#E8C468]', bg: 'bg-[#E8C468]/15', border: 'border-[#E8C468]/30', label: 'Practice Question' };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" id="settingsSlideDrawerContainer">
      {/* Backdrop overlay */}
      <div 
        id="settingsSlideDrawerBackdrop"
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity duration-300"
        onClick={onClose}
        aria-label="Close settings drawer"
      />

      {/* Slide-out Drawer Panel */}
      <div 
        id="settingsSlideDrawerPanel"
        role="dialog"
        aria-modal="true"
        aria-label="Settings and Tools Drawer"
        className="relative z-50 w-full sm:w-[420px] max-w-[92vw] h-full bg-[#14231C] border-l border-[#F5F1E6]/15 shadow-2xl flex flex-col text-[#F5F1E6] overflow-hidden animate-in slide-in-from-right duration-300"
      >
        {/* Drawer Header */}
        <div className="px-4 py-3.5 border-b border-[#F5F1E6]/10 flex items-center justify-between bg-[#182821] shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#E8C468]/20 border border-[#E8C468]/40 flex items-center justify-center text-[#E8C468]">
              <Sliders className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#F5F1E6] leading-none">Settings & Tools</h2>
              <p className="text-[10px] text-[#F5F1E6]/50 mt-0.5">
                {isCompactView ? 'Compact Mode Active (Max Slate Area)' : 'Full Toolbar Active'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {/* Quick Compact View Toggle in Drawer Header */}
            <button
              id="drawerHeaderCompactToggleBtn"
              type="button"
              onClick={onToggleCompactView}
              className={`px-2.5 py-1 rounded-xl text-xs font-bold border transition-all flex items-center gap-1 ${
                isCompactView 
                  ? 'bg-[#81D4FA]/15 text-[#81D4FA] border-[#81D4FA]/40 hover:bg-[#81D4FA]/25'
                  : 'bg-[#213A30] text-[#F5F1E6]/70 border-[#F5F1E6]/15 hover:text-[#F5F1E6]'
              }`}
              title={isCompactView ? 'Switch to Full Toolbar' : 'Switch to Compact View'}
            >
              {isCompactView ? <Maximize2 className="w-3 h-3" /> : <Minimize2 className="w-3 h-3" />}
              <span>{isCompactView ? 'Full View' : 'Compact'}</span>
            </button>

            {/* Close Button */}
            <button
              id="closeSettingsDrawerBtn"
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-[#F5F1E6]/60 hover:text-[#F5F1E6] hover:bg-[#213A30] transition-colors"
              title="Close Drawer (Esc)"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Compact View Mode Notice Banner */}
        <div className="px-4 py-2 bg-[#81D4FA]/10 border-b border-[#81D4FA]/20 flex items-center justify-between text-xs text-[#81D4FA]">
          <div className="flex items-center gap-2">
            <Minimize2 className="w-3.5 h-3.5 shrink-0" />
            <span className="font-medium text-[11px]">
              {isCompactView 
                ? 'Toolbar collapsed: drawing space is maximized!' 
                : 'Turn on Compact View to maximize drawing space.'}
            </span>
          </div>
          <button
            type="button"
            onClick={onToggleCompactView}
            className="text-[10px] underline font-bold hover:text-white shrink-0 ml-2"
          >
            {isCompactView ? 'Expand Toolbar' : 'Enable Compact'}
          </button>
        </div>

        {/* Scrollable Drawer Content */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4 scrollbar-thin">
          {/* USER ACCOUNT CARD */}
          <div className="bg-[#1C2B24] p-3 rounded-2xl border border-[#E8C468]/30 space-y-2.5 shadow-md">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#8FBF8A] flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-[#8FBF8A]" />
                Slate Account & Profile
              </span>
              {isAuthenticated && user && (
                <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${
                  user.role === 'teacher' ? 'bg-[#81D4FA]/20 text-[#81D4FA] border-[#81D4FA]/30' : 'bg-[#8FBF8A]/20 text-[#8FBF8A] border-[#8FBF8A]/30'
                }`}>
                  {user.role} Mode
                </span>
              )}
            </div>

            {isAuthenticated && user ? (
              <div className="space-y-2">
                <div className="flex items-center gap-2.5 bg-[#14231C] p-2.5 rounded-xl border border-[#F5F1E6]/10">
                  <div className="w-10 h-10 rounded-xl bg-[#E8C468]/20 border border-[#E8C468]/40 flex items-center justify-center text-2xl shrink-0">
                    {user.avatar === 'owl' ? '🦉' : user.avatar === 'fox' ? '🦊' : user.avatar === 'star' ? '⭐' : user.avatar === 'rocket' ? '🚀' : user.avatar === 'robot' ? '🤖' : '🐼'}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-xs text-[#F5F1E6] truncate">{user.name}</div>
                    <div className="text-[10px] text-[#8FBF8A] truncate">{user.email}</div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      setDrawerSyncing(true);
                      await syncCloudData({});
                      setTimeout(() => setDrawerSyncing(false), 800);
                    }}
                    disabled={drawerSyncing}
                    className="p-2 rounded-lg bg-[#213A30] hover:bg-[#2A473B] text-[#E8C468] transition-all cursor-pointer border border-[#E8C468]/30"
                    title="Sync to cloud"
                  >
                    <RotateCw className={`w-3.5 h-3.5 ${drawerSyncing ? 'animate-spin' : ''}`} />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      openAuthModal('login');
                    }}
                    className="py-1.5 px-2.5 rounded-xl bg-[#213A30] hover:bg-[#2A473B] text-[#81D4FA] border border-[#81D4FA]/30 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                  >
                    <User className="w-3.5 h-3.5" />
                    <span>Switch Profile</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                    }}
                    className="py-1.5 px-2.5 rounded-xl bg-[#E2725B]/15 hover:bg-[#E2725B]/25 text-[#E2725B] border border-[#E2725B]/30 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-[#14231C] p-3 rounded-xl border border-[#F5F1E6]/10 text-center space-y-2">
                <p className="text-xs text-[#F5F1E6]/70 leading-relaxed">
                  Sign in or create a learner profile to save your chalkboard drawings, mistake notebook, and streak!
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      openAuthModal('login');
                    }}
                    className="py-2 px-3 rounded-xl bg-[#E8C468] hover:bg-[#f0d182] text-[#182821] text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Sign In</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      openAuthModal('guest');
                    }}
                    className="py-2 px-3 rounded-xl bg-[#81D4FA] hover:bg-[#a0e2ff] text-[#121F19] text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                  >
                    <span>Guest Pass 🚀</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* SECTION 1: Topic & Practice Set Generator */}
          <div className="bg-[#182821] p-3 rounded-2xl border border-[#F5F1E6]/10 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#E8C468] flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-[#E8C468]" />
                Topic & Practice Generator
              </span>
              <span className="text-[10px] text-[#F5F1E6]/50 font-medium">Age {ageBracket}</span>
            </div>

            {/* Age Bracket Selector Pills */}
            <div>
              <label className="text-[10px] text-[#F5F1E6]/60 block mb-1 font-medium">Learner Age Level</label>
              <div className="grid grid-cols-3 gap-1.5">
                {(['6-7', '8-9', '10-12'] as ChildAgeBracket[]).map((ageKey) => {
                  const cfg = CHILD_AGE_CONFIGS[ageKey];
                  const isSelected = ageBracket === ageKey;
                  return (
                    <button
                      key={ageKey}
                      type="button"
                      onClick={() => onSelectAgeBracket?.(ageKey)}
                      className={`px-2 py-1.5 rounded-xl border text-xs font-bold transition-all flex flex-col items-center gap-0.5 text-center ${
                        isSelected 
                          ? 'bg-[#E8C468] text-[#182821] border-[#E8C468] shadow-sm'
                          : 'bg-[#14231C] text-[#F5F1E6]/80 border-[#F5F1E6]/15 hover:border-[#E8C468]/40'
                      }`}
                    >
                      <span className="text-sm">{cfg.icon}</span>
                      <span className="text-[10px] leading-tight">{cfg.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom Topic Input & Voice Mic */}
            <div>
              <label className="text-[10px] text-[#F5F1E6]/60 block mb-1 font-medium">Learning Topic</label>
              <div className="flex items-center gap-1.5">
                <div className="relative flex-1">
                  <input
                    type="text"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        onGenerateQuestions();
                        onClose();
                      }
                    }}
                    placeholder="e.g. Fractions, Solar System..."
                    className="w-full bg-[#14231C] border border-[#F5F1E6]/15 rounded-xl px-2.5 py-1.5 text-xs text-[#F5F1E6] placeholder-[#F5F1E6]/40 focus:outline-none focus:border-[#E8C468]"
                  />
                </div>
                <button
                  type="button"
                  onClick={toggleMic}
                  className={`p-2 rounded-xl text-xs font-bold transition-all shrink-0 ${
                    isMicActive
                      ? 'bg-[#E2725B] text-white animate-pulse'
                      : 'bg-[#213A30] text-[#81D4FA] hover:text-white border border-[#81D4FA]/30'
                  }`}
                  title="Speak topic via microphone"
                >
                  {isMicActive ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {/* Sample Suggested Topics */}
            <div>
              <span className="text-[10px] text-[#F5F1E6]/60 block mb-1 font-medium">Quick Topics</span>
              <div className="flex flex-wrap gap-1">
                {currentAgeConfig.defaultTopics.slice(0, 5).map((top) => (
                  <button
                    key={top}
                    type="button"
                    onClick={() => {
                      setTopic(top);
                      if (onSelectSampleTopic) {
                        const qs = currentAgeConfig.defaultQuestions[top] || [];
                        onSelectSampleTopic(top, qs[0] || top);
                      }
                    }}
                    className={`px-2 py-1 rounded-lg text-[10px] font-semibold border transition-all ${
                      topic === top
                        ? 'bg-[#8FBF8A]/20 text-[#8FBF8A] border-[#8FBF8A]/50'
                        : 'bg-[#14231C] text-[#F5F1E6]/70 border-[#F5F1E6]/10 hover:text-[#F5F1E6]'
                    }`}
                  >
                    {top}
                  </button>
                ))}
              </div>
            </div>

            {/* Generate Questions Button */}
            <button
              id="drawerGenerateQuestionsBtn"
              type="button"
              onClick={() => {
                onGenerateQuestions();
                onClose();
              }}
              disabled={isGeneratingQuestions}
              className="w-full py-2 px-3 rounded-xl bg-[#E8C468] hover:bg-[#f0d182] text-[#182821] text-xs font-bold flex items-center justify-center gap-1.5 shadow-md shadow-[#E8C468]/20 transition-all disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#182821]" />
              <span>{isGeneratingQuestions ? 'Generating Slate Questions…' : 'Generate Practice Set'}</span>
            </button>
          </div>

          {/* SECTION 2: Active Question Controls */}
          <div className="bg-[#182821] p-3 rounded-2xl border border-[#F5F1E6]/10 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#81D4FA] flex items-center gap-1.5">
                <Pencil className="w-3.5 h-3.5 text-[#81D4FA]" />
                Active Question
              </span>
              <div className="flex items-center gap-1">
                <span className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-lg border ${badgeInfo.bg} ${badgeInfo.text} ${badgeInfo.border}`}>
                  {activeQuestionObj?.difficulty || 'Practice'}
                </span>
                {totalCount > 1 && (
                  <span className="text-[10px] font-mono font-bold text-[#E8C468] bg-[#14231C] px-1.5 py-0.5 rounded border border-[#F5F1E6]/10">
                    {currentIndex >= 0 ? currentIndex + 1 : 1}/{totalCount}
                  </span>
                )}
              </div>
            </div>

            {/* Question Text Box */}
            <div className="bg-[#14231C] p-2.5 rounded-xl border border-[#F5F1E6]/10">
              <p className="font-hand text-base text-[#F5F1E6] leading-relaxed">
                {activeQuestion || (topic ? `Topic: ${topic}` : 'Draw, calculate, or solve freely on the slate!')}
              </p>
              {activeQuestionObj?.scaffoldingHint && (
                <div className="mt-2 pt-2 border-t border-[#F5F1E6]/10 flex items-start gap-1.5 text-xs text-[#E8C468]">
                  <Lightbulb className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#E8C468]" />
                  <span><strong>Hint:</strong> {activeQuestionObj.scaffoldingHint}</span>
                </div>
              )}
            </div>

            {/* Question Action Buttons */}
            <div className="flex items-center gap-1.5">
              {onReadAloud && (
                <button
                  type="button"
                  onClick={onReadAloud}
                  className={`flex-1 py-1.5 px-2 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 transition-all ${
                    isSpeaking
                      ? 'bg-[#81D4FA] text-[#182821] border-[#81D4FA] animate-pulse'
                      : 'bg-[#14231C] text-[#81D4FA] border-[#81D4FA]/30 hover:bg-[#81D4FA]/10'
                  }`}
                >
                  <SpeakerIcon className="w-3.5 h-3.5" />
                  <span>{isSpeaking ? 'Stop Audio' : 'Read Question'}</span>
                </button>
              )}

              {onStampQuestionToSlate && (
                <button
                  type="button"
                  onClick={() => {
                    onStampQuestionToSlate(activeQuestion || topic);
                    onClose();
                  }}
                  className="py-1.5 px-2 rounded-xl text-xs font-bold bg-[#14231C] text-[#8FBF8A] border border-[#8FBF8A]/30 hover:bg-[#8FBF8A]/10 flex items-center justify-center gap-1 transition-all"
                  title="Stamp question text directly onto chalkboard"
                >
                  <span>✍️ Stamp</span>
                </button>
              )}

              {/* Prev / Next navigation */}
              {totalCount > 1 && (
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={onPrevQuestion}
                    className="p-1.5 rounded-xl bg-[#14231C] text-[#F5F1E6]/80 hover:text-white border border-[#F5F1E6]/10"
                    title="Previous question"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={onNextQuestion}
                    className="p-1.5 rounded-xl bg-[#14231C] text-[#F5F1E6]/80 hover:text-white border border-[#F5F1E6]/10"
                    title="Next question"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* SECTION 3: Chalkboard & Display Settings */}
          <div className="bg-[#182821] p-3 rounded-2xl border border-[#F5F1E6]/10 space-y-2.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#8FBF8A] flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5 text-[#8FBF8A]" />
              Board & Vision Comfort
            </span>

            <div className="grid grid-cols-2 gap-2">
              {/* Color & Theme Settings */}
              {onOpenColorSettings && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenColorSettings();
                  }}
                  className="p-2.5 rounded-xl bg-[#14231C] hover:bg-[#213A30] border border-[#F5F1E6]/10 text-left transition-all group flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between text-xs font-semibold text-[#F5F1E6] group-hover:text-[#E8C468]">
                    <span>Board Theme</span>
                    <Palette className="w-3.5 h-3.5 text-[#E8C468]" />
                  </div>
                  <span className="text-[10px] text-[#F5F1E6]/50 mt-1">
                    {boardTheme?.name || 'Classic Slate'}
                  </span>
                </button>
              )}

              {/* Eye-Care Shield */}
              {onToggleEyeCare && (
                <button
                  type="button"
                  onClick={onToggleEyeCare}
                  className={`p-2.5 rounded-xl border text-left transition-all flex flex-col justify-between ${
                    eyeCareSettings?.enabled
                      ? 'bg-[#8FBF8A]/15 border-[#8FBF8A]/40 text-[#8FBF8A]'
                      : 'bg-[#14231C] border-[#F5F1E6]/10 text-[#F5F1E6]/80 hover:bg-[#213A30]'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span>Eye Care Shield</span>
                    <ShieldCheck className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-[10px] opacity-70 mt-1">
                    {eyeCareSettings?.enabled ? 'Active (Warm)' : 'Disabled'}
                  </span>
                </button>
              )}
            </div>
          </div>

          {/* SECTION 4: AI & Educational Tools */}
          <div className="bg-[#182821] p-3 rounded-2xl border border-[#F5F1E6]/10 space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#E8C468] flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-[#E8C468]" />
              Learning Superpowers & Tools
            </span>

            <div className="space-y-1.5">
              {/* Adaptive AI Tutor Diagnostic */}
              {onOpenAdaptiveTutor && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAdaptiveTutor();
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-[#14231C] hover:bg-[#213A30] border border-[#F5F1E6]/10 text-left text-xs font-semibold text-[#F5F1E6] flex items-center justify-between transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <Award className="w-3.5 h-3.5 text-[#E8C468]" />
                    <span>Adaptive AI Tutor Diagnostic</span>
                  </div>
                  <span className="text-[10px] text-[#E8C468] font-bold uppercase">
                    {studentProfile?.level || 'Proficient'}
                  </span>
                </button>
              )}

              {/* Mistake Bank */}
              {onOpenMistakeBank && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenMistakeBank();
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-[#14231C] hover:bg-[#213A30] border border-[#F5F1E6]/10 text-left text-xs font-semibold text-[#F5F1E6] flex items-center justify-between transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-3.5 h-3.5 text-[#E2725B]" />
                    <span>Mistake Bank & Redo Practice</span>
                  </div>
                  {pendingMistakesCount > 0 ? (
                    <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-[#E2725B] text-white">
                      {pendingMistakesCount} to fix
                    </span>
                  ) : (
                    <span className="text-[10px] text-[#8FBF8A]">All clear</span>
                  )}
                </button>
              )}

              {/* Live Voice Assistant */}
              {onOpenLiveVoice && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenLiveVoice();
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-[#81D4FA]/10 hover:bg-[#81D4FA]/20 border border-[#81D4FA]/30 text-left text-xs font-semibold text-[#81D4FA] flex items-center justify-between transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <Mic className="w-3.5 h-3.5 text-[#81D4FA] animate-pulse" />
                    <span>Live AI Voice Tutor</span>
                  </div>
                  <span className="text-[10px] font-bold">Voice Chat</span>
                </button>
              )}

              {/* Handwriting OCR Identifier */}
              {onOpenHandwritingIdentifier && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenHandwritingIdentifier();
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-[#14231C] hover:bg-[#213A30] border border-[#F5F1E6]/10 text-left text-xs font-semibold text-[#F5F1E6] flex items-center gap-2 transition-colors"
                >
                  <ScanLine className="w-3.5 h-3.5 text-[#81D4FA]" />
                  <span>Handwriting Identifier (OCR)</span>
                </button>
              )}

              {/* AI Math Solver */}
              {onOpenMathSolver && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenMathSolver();
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-[#14231C] hover:bg-[#213A30] border border-[#F5F1E6]/10 text-left text-xs font-semibold text-[#F5F1E6] flex items-center gap-2 transition-colors"
                >
                  <Calculator className="w-3.5 h-3.5 text-[#E8C468]" />
                  <span>Step-by-Step Math Solver</span>
                </button>
              )}

              {/* Animated Step Explanation */}
              {onOpenAnimatedExplanation && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAnimatedExplanation();
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-[#14231C] hover:bg-[#213A30] border border-[#F5F1E6]/10 text-left text-xs font-semibold text-[#F5F1E6] flex items-center gap-2 transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#81D4FA]" />
                  <span>Animated Step Visualizer</span>
                </button>
              )}

              {/* Auto Draw Visual Stencils */}
              {onOpenAutoDraw && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAutoDraw();
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-[#14231C] hover:bg-[#213A30] border border-[#F5F1E6]/10 text-left text-xs font-semibold text-[#F5F1E6] flex items-center gap-2 transition-colors"
                >
                  <Pencil className="w-3.5 h-3.5 text-[#8FBF8A]" />
                  <span>Auto Draw Visual Stencils</span>
                </button>
              )}

              {/* Saved Sessions */}
              {onOpenSavedSessions && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenSavedSessions();
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-[#14231C] hover:bg-[#213A30] border border-[#F5F1E6]/10 text-left text-xs font-semibold text-[#F5F1E6] flex items-center gap-2 transition-colors"
                >
                  <Bookmark className="w-3.5 h-3.5 text-[#E8C468]" />
                  <span>Saved Slate Sessions</span>
                </button>
              )}

              {/* Curriculum Goals */}
              {onOpenCurriculumGoal && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenCurriculumGoal();
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-[#14231C] hover:bg-[#213A30] border border-[#F5F1E6]/10 text-left text-xs font-semibold text-[#F5F1E6] flex items-center gap-2 transition-colors"
                >
                  <Flame className="w-3.5 h-3.5 text-[#E2725B]" />
                  <span>Curriculum Target & Goals</span>
                </button>
              )}

              {/* Connect Hardware */}
              {onOpenHardwareConnect && (
                <button
                  id="drawerConnectHardwareBtn"
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenHardwareConnect();
                  }}
                  className={`w-full px-3 py-2 rounded-xl border text-left text-xs font-semibold flex items-center justify-between transition-colors ${
                    isHardwareConnected
                      ? 'bg-[#8FBF8A]/15 hover:bg-[#8FBF8A]/25 border-[#8FBF8A]/40 text-[#8FBF8A]'
                      : 'bg-[#14231C] hover:bg-[#213A30] border-[#F5F1E6]/10 text-[#F5F1E6]'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Plug className={`w-3.5 h-3.5 ${isHardwareConnected ? 'text-[#8FBF8A]' : 'text-[#81D4FA]'}`} />
                    <span>Connect Hardware</span>
                  </div>
                  {isHardwareConnected && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#8FBF8A]/20 text-[#8FBF8A]">
                      Paired
                    </span>
                  )}
                </button>
              )}

              {/* Hardware Build Guide (Video & PDF) */}
              {onOpenHardwareBuildGuide && (
                <button
                  id="drawerHardwareBuildGuideBtn"
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenHardwareBuildGuide();
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-[#14231C] hover:bg-[#213A30] border border-[#F5F1E6]/10 text-left text-xs font-semibold text-[#F5F1E6] flex items-center gap-2 transition-colors"
                >
                  <Film className="w-3.5 h-3.5 text-[#E8C468]" />
                  <span>Hardware Build Guide (Video &amp; PDF)</span>
                </button>
              )}

              {/* Install App / Android APK */}
              {onOpenInstallModal && (
                <button
                  id="drawerInstallAndroidBtn"
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenInstallModal();
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-[#14231C] hover:bg-[#213A30] border border-[#F5F1E6]/10 text-left text-xs font-semibold text-[#F5F1E6] flex items-center gap-2 transition-colors"
                >
                  <Smartphone className="w-3.5 h-3.5 text-[#8FBF8A]" />
                  <span>Install App / Android APK</span>
                </button>
              )}
            </div>
          </div>

          {/* Quick Guide link */}
          {onOpenQuickGuide && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenQuickGuide();
              }}
              className="w-full py-2 px-3 rounded-xl bg-[#213A30] hover:bg-[#2A473B] text-[#F5F1E6]/80 hover:text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <HelpCircle className="w-3.5 h-3.5 text-[#E8C468]" />
              <span>Keyboard Shortcuts & Student Guide</span>
            </button>
          )}
        </div>

        {/* Drawer Footer */}
        <div className="p-3 border-t border-[#F5F1E6]/10 bg-[#182821] flex items-center justify-between gap-2 shrink-0">
          <button
            id="drawerToggleViewFooterBtn"
            type="button"
            onClick={onToggleCompactView}
            className="flex-1 py-2 px-3 rounded-xl bg-[#213A30] hover:bg-[#2A473B] text-xs font-bold text-[#F5F1E6] flex items-center justify-center gap-1.5 transition-colors border border-[#F5F1E6]/10"
          >
            {isCompactView ? <Maximize2 className="w-3.5 h-3.5 text-[#81D4FA]" /> : <Minimize2 className="w-3.5 h-3.5 text-[#81D4FA]" />}
            <span>{isCompactView ? 'Switch to Full Toolbar' : 'Switch to Compact View'}</span>
          </button>
          
          <button
            type="button"
            onClick={onClose}
            className="py-2 px-4 rounded-xl bg-[#E8C468] hover:bg-[#f0d182] text-[#182821] text-xs font-bold transition-colors shadow-sm"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
