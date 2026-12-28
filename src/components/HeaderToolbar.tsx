import React, { useState, useEffect } from 'react';
import { 
  Sparkles, 
  Mic, 
  MicOff, 
  BookOpen, 
  HelpCircle, 
  ListPlus,
  Compass,
  Radio,
  Palette,
  Pencil,
  Lightbulb,
  ChevronDown,
  Info,
  Calculator,
  ChevronLeft,
  ChevronRight,
  Volume2,
  VolumeX,
  Star,
  CheckCircle2,
  X,
  ShieldCheck,
  ScanLine,
  Bookmark,
  Flame,
  AlertTriangle,
  Sliders,
  Grid,
  Award,
  Minimize2,
  Maximize2,
  Upload,
  Plug,
  Smartphone
} from 'lucide-react';
import ProgressTracker from './ProgressTracker';
import UserProfileMenu from './UserProfileMenu';
import { 
  FeedbackHistoryItem, 
  BoardThemeOption, 
  AdaptiveStudentProfile, 
  AdaptiveQuestionItem, 
  ChildAgeBracket, 
  EyeCareSettings, 
  DailyProgressStats 
} from '../types';
import { CHILD_AGE_CONFIGS } from '../utils/agePresets';
import { getDifficultyBadgeColor } from '../utils/adaptiveTutor';
import QuickGuideModal from './QuickGuideModal';

interface HeaderToolbarProps {
  topic: string;
  setTopic: (t: string) => void;
  questions: string[];
  adaptiveQuestions?: AdaptiveQuestionItem[];
  activeQuestion: string;
  setActiveQuestion: (q: string) => void;
  onGenerateQuestions: () => void;
  isGeneratingQuestions: boolean;
  isFeedbackOpen: boolean;
  setIsFeedbackOpen: (open: boolean) => void;
  hasFeedback: boolean;
  history: FeedbackHistoryItem[];
  onClearHistory: () => void;
  onOpenLiveVoice: () => void;
  onOpenColorSettings?: () => void;
  onOpenAutoDraw?: () => void;
  onOpenMathSolver?: () => void;
  onOpenCurriculumGoal?: () => void;
  boardTheme?: BoardThemeOption;
  studentProfile?: AdaptiveStudentProfile;
  onOpenAdaptiveTutor?: () => void;
  onSelectSampleTopic?: (topic: string, question: string) => void;
  ageBracket?: ChildAgeBracket;
  onSelectAgeBracket?: (age: ChildAgeBracket) => void;
  onStampQuestionToSlate?: (questionText: string) => void;
  eyeCareSettings?: EyeCareSettings;
  onOpenEyeCareModal?: () => void;
  onToggleEyeCare?: () => void;
  onOpenHandwritingIdentifier?: () => void;
  dailyStats?: DailyProgressStats;
  pendingMistakesCount?: number;
  onOpenSavedSessions?: () => void;
  onOpenMistakeBank?: () => void;
  onOpenAskClarify?: () => void;
  onOpenAnimatedExplanation?: (problem?: string) => void;
  onNextQuestion?: () => void;
  onCheckWork?: () => void;
  isChecking?: boolean;
  hasStrokes?: boolean;
  isOrderBarOpen?: boolean;
  onToggleVoiceOrders?: () => void;
  isGridOn?: boolean;
  onToggleGrid?: () => void;
  isSoundOn?: boolean;
  onToggleSound?: () => void;
  isCompactView?: boolean;
  onToggleCompactView?: () => void;
  onOpenSettingsDrawer?: () => void;
  onOpenQuestionUpload?: () => void;
  onOpenHardwareConnect?: () => void;
  isHardwareConnected?: boolean;
  onOpenInstallModal?: () => void;
}

export default function HeaderToolbar({
  topic,
  setTopic,
  questions,
  adaptiveQuestions = [],
  activeQuestion,
  setActiveQuestion,
  onGenerateQuestions,
  isGeneratingQuestions,
  isFeedbackOpen,
  setIsFeedbackOpen,
  hasFeedback,
  history,
  onClearHistory,
  onOpenLiveVoice,
  onOpenColorSettings,
  onOpenAutoDraw,
  onOpenMathSolver,
  onOpenCurriculumGoal,
  boardTheme,
  studentProfile,
  onOpenAdaptiveTutor,
  onSelectSampleTopic,
  ageBracket = '8-9',
  onSelectAgeBracket,
  onStampQuestionToSlate,
  eyeCareSettings,
  onOpenEyeCareModal,
  onToggleEyeCare,
  onOpenHandwritingIdentifier,
  dailyStats,
  pendingMistakesCount = 0,
  onOpenSavedSessions,
  onOpenMistakeBank,
  onOpenAskClarify,
  onOpenAnimatedExplanation,
  onNextQuestion,
  onCheckWork,
  isChecking = false,
  hasStrokes = false,
  isOrderBarOpen = false,
  onToggleVoiceOrders,
  isGridOn = false,
  onToggleGrid,
  isSoundOn = true,
  onToggleSound,
  isCompactView = false,
  onToggleCompactView,
  onOpenSettingsDrawer,
  onOpenQuestionUpload,
  onOpenHardwareConnect,
  isHardwareConnected = false,
  onOpenInstallModal,
}: HeaderToolbarProps) {
  const [isMicActive, setIsMicActive] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [showToolsMenu, setShowToolsMenu] = useState(false);
  const [showAgeDropdown, setShowAgeDropdown] = useState(false);
  const [activeHint, setActiveHint] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [showTopicsDropdown, setShowTopicsDropdown] = useState(false);
  const [showFullQuestionModal, setShowFullQuestionModal] = useState(false);

  const currentAgeConfig = CHILD_AGE_CONFIGS[ageBracket] || CHILD_AGE_CONFIGS['8-9'];
  const activeQuestionObj = adaptiveQuestions.find((q) => q.question === activeQuestion);
  const currentIndex = questions.findIndex((q) => q === activeQuestion);
  const totalCount = questions.length;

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

  // Text-To-Speech for Kids: Warm, friendly read-aloud
  const handleReadAloud = () => {
    if (!('speechSynthesis' in window)) return;

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    window.speechSynthesis.cancel();
    const textToSpeak = `${activeQuestion || topic}. ${activeQuestionObj?.scaffoldingHint ? 'Hint: ' + activeQuestionObj.scaffoldingHint : ''}`;
    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    utterance.rate = ageBracket === '6-7' ? 0.88 : 0.95;
    utterance.pitch = ageBracket === '6-7' ? 1.15 : 1.08;
    
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleNextQuestion = () => {
    if (totalCount === 0) return;
    const nextIdx = (currentIndex + 1) % totalCount;
    setActiveQuestion(questions[nextIdx]);
    setActiveHint(null);
  };

  const handlePrevQuestion = () => {
    if (totalCount === 0) return;
    const prevIdx = (currentIndex - 1 + totalCount) % totalCount;
    setActiveQuestion(questions[prevIdx]);
    setActiveHint(null);
  };

  const badgeInfo = activeQuestionObj?.difficulty 
    ? getDifficultyBadgeColor(activeQuestionObj.difficulty)
    : { text: 'text-[#E8C468]', bg: 'bg-[#E8C468]/15', border: 'border-[#E8C468]/30', label: 'Practice Question' };

  return (
    <header 
      id="mainHeader"
      className="border-b border-[#F5F1E6]/10 flex flex-col shrink-0 z-30 transition-colors duration-300 shadow-md relative overflow-visible"
      style={{ backgroundColor: boardTheme?.appBackground || '#182821' }}
    >
      {/* Single Unified Responsive Header Bar */}
      <div className="px-2 sm:px-3 lg:px-4 py-1.5 sm:py-2 flex items-center justify-between gap-1.5 sm:gap-2 min-h-[52px] w-full relative overflow-visible">
        {/* Left: Brand, Age & Topic Selector */}
        <div className="flex items-center gap-1 sm:gap-2 min-w-0 flex-1">
          <div 
            className="flex items-center gap-1.5 cursor-pointer shrink-0"
            onClick={() => setShowGuideModal(true)}
            title="Slate - AI Chalk Pad"
          >
            <div className="w-8 h-8 rounded-xl bg-[#E8C468]/20 border border-[#E8C468]/40 flex items-center justify-center text-[#E8C468] shadow-inner shrink-0">
              <BookOpen className="w-4 h-4" />
            </div>
            <span className="font-hand font-bold text-xl sm:text-2xl text-[#E8C468] tracking-wide leading-none hidden lg:inline">
              Slate
            </span>
          </div>

          {/* Child Age Bracket Selector (Ages 6-12) */}
          <div className="relative">
            <button
              id="ageSelectorBtn"
              type="button"
              onClick={() => {
                setShowAgeDropdown(!showAgeDropdown);
                setShowTopicsDropdown(false);
                setShowToolsMenu(false);
              }}
              className="px-1.5 sm:px-2 py-1 rounded-xl bg-[#14231C] border border-[#F5F1E6]/15 hover:border-[#E8C468]/40 text-xs font-bold text-[#F5F1E6] flex items-center gap-1 transition-all shadow-sm shrink-0"
              title="Select age bracket"
            >
              <span>{currentAgeConfig.icon}</span>
              <span className="hidden xl:inline">{currentAgeConfig.label}</span>
              <span className="xl:hidden">{ageBracket}</span>
              <ChevronDown className="w-3 h-3 text-[#F5F1E6]/60 hidden sm:inline" />
            </button>

            {showAgeDropdown && (
              <>
                <div 
                  className="fixed inset-0 z-30" 
                  onClick={() => setShowAgeDropdown(false)} 
                />
                <div className="absolute left-0 top-full mt-1.5 w-60 bg-[#14231C] border-2 border-[#E8C468]/40 rounded-2xl shadow-2xl p-2 z-40 animate-in fade-in flex flex-col gap-1">
                  <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[#E8C468]">
                    Select Age Bracket
                  </div>
                  {(['6-7', '8-9', '10-12'] as ChildAgeBracket[]).map((ageKey) => {
                    const cfg = CHILD_AGE_CONFIGS[ageKey];
                    const isSelected = ageBracket === ageKey;
                    return (
                      <button
                        key={ageKey}
                        type="button"
                        onClick={() => {
                          onSelectAgeBracket?.(ageKey);
                          setShowAgeDropdown(false);
                        }}
                        className={`w-full text-left px-2.5 py-2 rounded-xl text-xs font-bold transition-colors flex items-center justify-between ${
                          isSelected
                            ? 'bg-[#E8C468] text-[#182821]'
                            : 'text-[#F5F1E6] hover:bg-[#213A30]'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-sm">{cfg.icon}</span>
                          <div>
                            <div>{cfg.label} ({cfg.grades})</div>
                            <div className={`text-[10px] ${isSelected ? 'text-[#182821]/80' : 'text-[#F5F1E6]/50'}`}>
                              {cfg.description}
                            </div>
                          </div>
                        </div>
                        {isSelected && <span>✓</span>}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          {/* Topic Picker Dropdown */}
          <div className="relative min-w-0">
            <button
              id="topicSelectorBtn"
              type="button"
              onClick={() => {
                setShowTopicsDropdown(!showTopicsDropdown);
                setShowAgeDropdown(false);
                setShowToolsMenu(false);
              }}
              className="px-1.5 sm:px-2.5 py-1 rounded-xl bg-[#213A30] hover:bg-[#2A473B] text-[#E8C468] border border-[#8FBF8A]/30 text-xs font-bold flex items-center gap-1 transition-all max-w-[100px] sm:max-w-[155px] md:max-w-[185px] lg:max-w-[200px] w-full shadow-sm"
              title="Change Learning Topic"
            >
              <span className="truncate">🎯 {topic || currentAgeConfig.defaultTopics[0]}</span>
              <ChevronDown className="w-3 h-3 text-[#8FBF8A] shrink-0" />
            </button>

            {showTopicsDropdown && (
              <>
                <div 
                  className="fixed inset-0 z-30" 
                  onClick={() => setShowTopicsDropdown(false)} 
                />
                <div className="absolute left-0 top-full mt-1.5 w-64 bg-[#14231C] border-2 border-[#8FBF8A]/40 rounded-2xl shadow-2xl p-2.5 z-40 animate-in fade-in flex flex-col gap-1.5">
                  <div className="flex items-center justify-between px-2 py-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#8FBF8A]">
                      {currentAgeConfig.label} Topics
                    </span>
                    <button
                      type="button"
                      onClick={toggleMic}
                      className={`p-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
                        isMicActive
                          ? 'bg-[#E2725B] text-white animate-pulse'
                          : 'bg-[#213A30] text-[#81D4FA] hover:text-white'
                      }`}
                      title="Speak Topic"
                    >
                      {isMicActive ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                      <span className="text-[10px]">Voice</span>
                    </button>
                  </div>

                  {currentAgeConfig.defaultTopics.map((top) => (
                    <button
                      key={top}
                      type="button"
                      onClick={() => {
                        setTopic(top);
                        setShowTopicsDropdown(false);
                        if (onSelectSampleTopic) {
                          const qs = currentAgeConfig.defaultQuestions[top] || [];
                          onSelectSampleTopic(top, qs[0] || top);
                        }
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold text-[#F5F1E6] hover:bg-[#213A30] hover:text-[#E8C468] transition-colors flex items-center justify-between"
                    >
                      <span>{top}</span>
                      {topic === top && <span className="text-[#E8C468] font-bold">✓</span>}
                    </button>
                  ))}

                  {ageBracket !== '6-7' && (
                    <div className="pt-2 border-t border-[#F5F1E6]/10 flex items-center gap-1.5">
                      <input
                        type="text"
                        value={topic}
                        onChange={(e) => setTopic(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            setShowTopicsDropdown(false);
                            onGenerateQuestions();
                          }
                        }}
                        placeholder="Custom topic…"
                        className="flex-1 bg-[#213A30] border border-[#F5F1E6]/15 rounded-lg px-2 py-1 text-xs text-[#F5F1E6] placeholder-[#F5F1E6]/40 focus:outline-none focus:border-[#E8C468]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setShowTopicsDropdown(false);
                          onGenerateQuestions();
                        }}
                        disabled={isGeneratingQuestions}
                        className="px-2 py-1 rounded-lg bg-[#E8C468] text-[#182821] text-xs font-bold hover:bg-[#f0d182]"
                      >
                        Go
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Right Action Hub (compact icons on Phone/Tablet, labels on Desktop) */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          {/* Progress Tracker & Stars */}
          <ProgressTracker 
            history={history} 
            onClearHistory={onClearHistory} 
            studentProfile={studentProfile}
            onOpenAdaptiveTutor={onOpenAdaptiveTutor}
          />

          {/* Upload Question Photo / Worksheet Button */}
          {onOpenQuestionUpload && (
            <button
              id="headerUploadQuestionBtn"
              type="button"
              onClick={onOpenQuestionUpload}
              className="hidden sm:flex px-2 xl:px-3 py-1.5 rounded-xl bg-[#8FBF8A]/15 hover:bg-[#8FBF8A]/25 text-[#8FBF8A] border border-[#8FBF8A]/40 text-xs font-bold items-center gap-1.5 transition-all shadow-sm hover:scale-105 active:scale-95 shrink-0"
              title="Upload homework photo, worksheet, or snap with camera"
            >
              <Upload className="w-3.5 h-3.5 text-[#8FBF8A] shrink-0" />
              <span className="hidden 2xl:inline">Upload Photo/PDF</span>
              <span className="hidden xl:inline 2xl:hidden">Upload</span>
            </button>
          )}

          {/* Live AI Voice Assistant Button */}
          {onOpenLiveVoice && (
            <button
              id="headerLiveVoiceTutorBtn"
              type="button"
              onClick={onOpenLiveVoice}
              className="px-2 xl:px-3 py-1.5 rounded-xl bg-[#81D4FA]/15 hover:bg-[#81D4FA]/25 text-[#81D4FA] border border-[#81D4FA]/40 text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm hover:scale-105 active:scale-95 shrink-0"
              title="Talk live with AI Voice Tutor"
            >
              <Mic className="w-3.5 h-3.5 text-[#81D4FA] animate-pulse shrink-0" />
              <span className="hidden 2xl:inline">Voice Assistant</span>
              <span className="hidden xl:inline 2xl:hidden">Voice</span>
            </button>
          )}

          {/* Instant Next Question Button in Header (Desktop only; tablet/mobile uses the on-slate Next button) */}
          {onNextQuestion && (
            <button
              id="headerTopNextQuestionBtn"
              type="button"
              onClick={onNextQuestion}
              className="hidden lg:flex px-2.5 xl:px-3 py-1.5 rounded-xl bg-[#E8C468] hover:bg-[#f0d182] text-[#182821] text-xs font-bold items-center gap-1 shadow-md shadow-[#E8C468]/20 transition-all hover:scale-105 active:scale-95 shrink-0"
              title="Next Question"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#182821] shrink-0" />
              <span>Next</span>
            </button>
          )}

          {/* Unified Tools & Options Menu */}
          <div className="relative shrink-0">
            <button
              id="aiStudioToolsMenuBtn"
              onClick={() => setShowToolsMenu(!showToolsMenu)}
              className="px-2 md:px-2.5 py-1.5 rounded-xl bg-[#213A30] hover:bg-[#2A473B] text-[#F5F1E6] border border-[#F5F1E6]/15 text-xs font-semibold flex items-center gap-1 transition-all shadow-sm shrink-0"
              title="All Slate Tools, Settings & Options"
            >
              <Sliders className="w-3.5 h-3.5 text-[#E8C468] shrink-0" />
              <span className="hidden md:inline">{ageBracket === '6-7' ? 'Tools' : 'Options'}</span>
              <ChevronDown className="w-3 h-3 text-[#F5F1E6]/50 hidden lg:inline" />
            </button>

            {showToolsMenu && (
              <>
                <div 
                  className="fixed inset-0 z-30" 
                  onClick={() => setShowToolsMenu(false)} 
                />
                <div 
                  id="toolsMenuDropdown"
                  className="absolute right-0 top-full mt-2 w-64 sm:w-72 max-w-[calc(100vw-24px)] max-h-[85vh] overflow-y-auto bg-[#1C2B24] border border-[#F5F1E6]/15 rounded-2xl shadow-2xl p-2 z-40 animate-in fade-in flex flex-col gap-1 scrollbar-thin"
                >
                  <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#E8C468] border-b border-[#F5F1E6]/10 mb-1 flex items-center justify-between">
                    <span>Learning & Settings</span>
                    <span className="text-[#F5F1E6]/40 font-normal">Features</span>
                  </div>

                  {onOpenQuestionUpload && (
                    <button
                      onClick={() => {
                        setShowToolsMenu(false);
                        onOpenQuestionUpload();
                      }}
                      className="w-full px-2.5 py-2 rounded-xl text-left text-xs font-medium text-[#8FBF8A] hover:bg-[#213A30] flex items-center gap-2 transition-colors sm:hidden"
                    >
                      <Upload className="w-3.5 h-3.5 text-[#8FBF8A]" />
                      <span>Upload Photo / Worksheet PDF</span>
                    </button>
                  )}

                  {onOpenAdaptiveTutor && (
                    <button
                      id="toolsMenuAdaptiveTutorBtn"
                      onClick={() => {
                        setShowToolsMenu(false);
                        onOpenAdaptiveTutor();
                      }}
                      className="w-full px-2.5 py-2 rounded-xl text-left text-xs font-medium text-[#F5F1E6]/90 hover:bg-[#213A30] flex items-center justify-between transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <Award className="w-3.5 h-3.5 text-[#E8C468]" />
                        <span>Adaptive Mastery Center</span>
                      </div>
                      {studentProfile?.level && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#E8C468]/20 text-[#E8C468] uppercase">
                          {studentProfile.level}
                        </span>
                      )}
                    </button>
                  )}

                  {onOpenSavedSessions && (
                    <button
                      onClick={() => {
                        setShowToolsMenu(false);
                        onOpenSavedSessions();
                      }}
                      className="w-full px-2.5 py-2 rounded-xl text-left text-xs font-medium text-[#8FBF8A] hover:bg-[#213A30] flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2">
                        <Bookmark className="w-3.5 h-3.5 text-[#8FBF8A]" />
                        <span>Saved Sessions & Resume</span>
                      </div>
                      {dailyStats && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#E8C468]/20 text-[#E8C468]">
                          {dailyStats.currentStreakDays}d streak
                        </span>
                      )}
                    </button>
                  )}

                  {onOpenMistakeBank && (
                    <button
                      onClick={() => {
                        setShowToolsMenu(false);
                        onOpenMistakeBank();
                      }}
                      className="w-full px-2.5 py-2 rounded-xl text-left text-xs font-medium text-[#E2725B] hover:bg-[#213A30] flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="w-3.5 h-3.5 text-[#E2725B]" />
                        <span>Fix Errors Notebook</span>
                      </div>
                      {pendingMistakesCount > 0 && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-[#E2725B] text-[#121F19]">
                          {pendingMistakesCount}
                        </span>
                      )}
                    </button>
                  )}

                  {onOpenAnimatedExplanation && (
                    <button
                      onClick={() => {
                        setShowToolsMenu(false);
                        onOpenAnimatedExplanation(activeQuestion);
                      }}
                      className="w-full px-2.5 py-2 rounded-xl text-left text-xs font-semibold text-[#E8C468] hover:bg-[#213A30] flex items-center gap-2 border border-[#E8C468]/20 bg-[#E8C468]/10"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#E8C468] animate-spin" />
                      <span>AI Animated Solution on Board</span>
                    </button>
                  )}

                  {onOpenAskClarify && (
                    <button
                      onClick={() => {
                        setShowToolsMenu(false);
                        onOpenAskClarify();
                      }}
                      className="w-full px-2.5 py-2 rounded-xl text-left text-xs font-medium text-[#81D4FA] hover:bg-[#213A30] flex items-center gap-2"
                    >
                      <Lightbulb className="w-3.5 h-3.5 text-[#81D4FA]" />
                      <span>Clarify Questions Accurately</span>
                    </button>
                  )}

                  {onOpenEyeCareModal && (
                    <button
                      onClick={() => {
                        setShowToolsMenu(false);
                        onOpenEyeCareModal();
                      }}
                      className="w-full px-2.5 py-2 rounded-xl text-left text-xs font-medium text-[#FFC870] hover:bg-[#213A30] flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="w-3.5 h-3.5 text-[#FFC870]" />
                        <span>Child Eye-Care Shield</span>
                      </div>
                      {eyeCareSettings?.enabled && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#FFC870]/20 text-[#FFC870]">
                          ON
                        </span>
                      )}
                    </button>
                  )}

                  {onOpenMathSolver && (
                    <button
                      onClick={() => {
                        setShowToolsMenu(false);
                        onOpenMathSolver();
                      }}
                      className="w-full px-2.5 py-2 rounded-xl text-left text-xs font-medium text-[#F5F1E6] hover:bg-[#213A30] flex items-center gap-2"
                    >
                      <Calculator className="w-3.5 h-3.5 text-[#E8C468]" />
                      <span>Math Problem Solver</span>
                    </button>
                  )}

                  {onOpenColorSettings && (
                    <button
                      onClick={() => {
                        setShowToolsMenu(false);
                        onOpenColorSettings();
                      }}
                      className="w-full px-2.5 py-2 rounded-xl text-left text-xs font-medium text-[#F5F1E6] hover:bg-[#213A30] flex items-center gap-2"
                    >
                      <Palette className="w-3.5 h-3.5 text-[#8FBF8A]" />
                      <span>Board Themes & Colors</span>
                    </button>
                  )}

                  {onOpenCurriculumGoal && (
                    <button
                      onClick={() => {
                        setShowToolsMenu(false);
                        onOpenCurriculumGoal();
                      }}
                      className="w-full px-2.5 py-2 rounded-xl text-left text-xs font-medium text-[#F5F1E6] hover:bg-[#213A30] flex items-center gap-2"
                    >
                      <Compass className="w-3.5 h-3.5 text-[#81D4FA]" />
                      <span>Curriculum Explorer</span>
                    </button>
                  )}

                  {onOpenHardwareConnect && (
                    <button
                      id="toolsMenuConnectHardwareBtn"
                      onClick={() => {
                        setShowToolsMenu(false);
                        onOpenHardwareConnect();
                      }}
                      className="w-full px-2.5 py-2 rounded-xl text-left text-xs font-medium text-[#F5F1E6] hover:bg-[#213A30] flex items-center justify-between"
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

                  {onOpenInstallModal && (
                    <button
                      id="toolsMenuInstallAndroidBtn"
                      onClick={() => {
                        setShowToolsMenu(false);
                        onOpenInstallModal();
                      }}
                      className="w-full px-2.5 py-2 rounded-xl text-left text-xs font-medium text-[#F5F1E6] hover:bg-[#213A30] flex items-center gap-2"
                    >
                      <Smartphone className="w-3.5 h-3.5 text-[#8FBF8A]" />
                      <span>Install App / Android APK</span>
                    </button>
                  )}

                  <div className="h-px bg-[#F5F1E6]/10 my-1" />

                  <button
                    onClick={() => {
                      setShowToolsMenu(false);
                      setShowGuideModal(true);
                    }}
                    className="w-full px-2.5 py-2 rounded-xl text-left text-xs font-medium text-[#F5F1E6]/80 hover:bg-[#213A30] flex items-center gap-2"
                  >
                    <HelpCircle className="w-3.5 h-3.5 text-[#E8C468]" />
                    <span>How to Use Slate</span>
                  </button>
                </div>
              </>
            )}
          </div>

          {/* Tutor Feedback Drawer Toggle Button */}
          <button
            id="tutorFeedbackToggleBtn"
            onClick={() => setIsFeedbackOpen(!isFeedbackOpen)}
            className={`hidden sm:flex px-2 xl:px-2.5 py-1.5 rounded-xl text-xs font-semibold items-center gap-1.5 transition-all shrink-0 ${
              isFeedbackOpen
                ? 'bg-[#E8C468] text-[#182821] shadow-md'
                : hasFeedback
                ? 'bg-[#213A30] text-[#E8C468] border border-[#E8C468]/40 shadow-sm animate-pulse'
                : 'bg-[#213A30] text-[#F5F1E6]/70 border border-[#F5F1E6]/10 hover:text-[#F5F1E6]'
            }`}
            title="Open Tutor Feedback & Grade Report"
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden 2xl:inline">Feedback</span>
            {hasFeedback && !isFeedbackOpen && (
              <span className="w-2 h-2 rounded-full bg-[#E8C468]" />
            )}
          </button>

          {/* Compact View Toggle Button */}
          {onToggleCompactView && (
            <button
              id="compactViewToggleBtn"
              type="button"
              onClick={onToggleCompactView}
              className={`hidden lg:flex px-2 xl:px-2.5 py-1.5 rounded-xl text-xs font-semibold items-center gap-1.5 transition-all cursor-pointer shrink-0 ${
                isCompactView
                  ? 'bg-[#81D4FA] text-[#121F19] font-bold shadow-md shadow-[#81D4FA]/20'
                  : 'bg-[#213A30] text-[#81D4FA] border border-[#81D4FA]/30 hover:bg-[#81D4FA]/15'
              }`}
              title={isCompactView ? 'Full View: Show all toolbar items' : 'Compact View: Collapse settings into slide-out drawer'}
            >
              {isCompactView ? <Maximize2 className="w-3.5 h-3.5 shrink-0" /> : <Minimize2 className="w-3.5 h-3.5 shrink-0" />}
              <span className="hidden 2xl:inline">{isCompactView ? 'Full' : 'Compact'}</span>
            </button>
          )}

          {/* Slide-out Drawer Button */}
          {onOpenSettingsDrawer && (
            <button
              id="openSlideDrawerBtn"
              type="button"
              onClick={onOpenSettingsDrawer}
              className="hidden md:flex px-2 xl:px-2.5 py-1.5 rounded-xl bg-[#213A30] hover:bg-[#2A473B] text-[#E8C468] border border-[#E8C468]/30 text-xs font-semibold items-center gap-1.5 transition-all shadow-sm cursor-pointer shrink-0"
              title="Open Settings & Tools Slide-out Drawer"
            >
              <Sliders className="w-3.5 h-3.5 text-[#E8C468] shrink-0" />
              <span className="hidden 2xl:inline">Drawer</span>
            </button>
          )}

          {/* User Profile & Slate Auth Pill */}
          <UserProfileMenu 
            onOpenSettingsDrawer={onOpenSettingsDrawer}
            onSelectAgeBracket={onSelectAgeBracket}
          />
        </div>
      </div>

      {/* Expandable Hint Popup Banner */}
      {activeHint && (
        <div className="px-4 py-2 bg-[#E8C468]/15 border-t border-[#E8C468]/30 flex items-center justify-between gap-3 text-xs text-[#E8C468] animate-in fade-in slide-in-from-top-1">
          <div className="flex items-center gap-2">
            <Lightbulb className="w-4 h-4 shrink-0 animate-pulse" />
            <span className="font-medium">
              <strong>Tutor Hint:</strong> {activeHint}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setActiveHint(null)}
            className="p-0.5 text-[#E8C468]/70 hover:text-[#E8C468]"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Full Question Detail Modal */}
      {showFullQuestionModal && (
        <div 
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setShowFullQuestionModal(false)}
        >
          <div 
            className="bg-[#182821] border-2 border-[#E8C468]/50 rounded-3xl p-5 sm:p-6 max-w-lg w-full shadow-2xl animate-in zoom-in-95 duration-200 text-[#F5F1E6]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-[#F5F1E6]/10 mb-4">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#E8C468] bg-[#E8C468]/15 px-2.5 py-1 rounded-xl border border-[#E8C468]/30">
                  🎯 {topic || 'Drill Problem'}
                </span>
                {activeQuestionObj?.difficulty && (
                  <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-lg border ${badgeInfo.bg} ${badgeInfo.text} ${badgeInfo.border}`}>
                    {activeQuestionObj.difficulty}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setShowFullQuestionModal(false)}
                className="p-1.5 rounded-xl text-[#F5F1E6]/60 hover:text-[#F5F1E6] hover:bg-[#213A30] transition-colors"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Complete Question Text */}
            <div className="my-4 py-1">
              <div className="text-xs font-bold text-[#81D4FA] uppercase tracking-wider mb-1.5">Question Prompt:</div>
              <h3 className="font-hand text-xl sm:text-2xl font-bold text-[#F5F1E6] leading-relaxed">
                {activeQuestion || (topic ? `Topic: ${topic}` : 'Draw or solve on the slate!')}
              </h3>
            </div>

            {/* Hint if available */}
            {activeQuestionObj?.scaffoldingHint && (
              <div className="my-3 p-3 rounded-2xl bg-[#E8C468]/10 border border-[#E8C468]/25 flex items-start gap-2.5 text-xs text-[#E8C468]">
                <Lightbulb className="w-4 h-4 shrink-0 mt-0.5 text-[#E8C468]" />
                <div>
                  <div className="font-bold uppercase tracking-wider text-[10px] text-[#E8C468]/80 mb-0.5">Helpful Hint</div>
                  <div className="text-sm font-hand">{activeQuestionObj.scaffoldingHint}</div>
                </div>
              </div>
            )}

            {/* Actions: Read Aloud + Voice Assistant + Stamp */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-[#F5F1E6]/10 mt-4">
              <button
                type="button"
                onClick={handleReadAloud}
                className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                  isSpeaking
                    ? 'bg-[#81D4FA] text-[#121F19]'
                    : 'bg-[#213A30] hover:bg-[#81D4FA]/20 text-[#81D4FA] border border-[#81D4FA]/30'
                }`}
              >
                {isSpeaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                <span>{isSpeaking ? 'Stop Reading' : '🔊 Read Aloud'}</span>
              </button>

              <div className="flex items-center gap-2">
                {onOpenLiveVoice && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowFullQuestionModal(false);
                      onOpenLiveVoice();
                    }}
                    className="px-3 py-2 rounded-xl text-xs font-bold bg-[#81D4FA]/20 hover:bg-[#81D4FA]/30 text-[#81D4FA] border border-[#81D4FA]/40 flex items-center gap-1.5 transition-all"
                  >
                    <Mic className="w-4 h-4 text-[#81D4FA]" />
                    <span>Voice Assistant</span>
                  </button>
                )}
                {onStampQuestionToSlate && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowFullQuestionModal(false);
                      onStampQuestionToSlate(activeQuestion);
                    }}
                    className="px-3 py-2 rounded-xl text-xs font-bold bg-[#E8C468] text-[#182821] hover:bg-[#f0d182] flex items-center gap-1.5 transition-all"
                  >
                    <span>✍️ Stamp on Board</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Guide Modal */}
      <QuickGuideModal 
        isOpen={showGuideModal} 
        onClose={() => setShowGuideModal(false)} 
        onSelectSampleTopic={onSelectSampleTopic}
      />
    </header>
  );
}
