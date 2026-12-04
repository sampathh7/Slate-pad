import React, { useState, useEffect } from 'react';
import { 
  Volume2, 
  VolumeX, 
  Lightbulb, 
  ChevronLeft, 
  ChevronRight, 
  ChevronDown, 
  ChevronUp, 
  Pencil, 
  Sparkles, 
  X,
  HelpCircle,
  Maximize2,
  FileText,
} from 'lucide-react';
import { AdaptiveQuestionItem, ChildAgeBracket } from '../types';
import { getDifficultyBadgeColor } from '../utils/adaptiveTutor';
import { CHILD_AGE_CONFIGS } from '../utils/agePresets';

interface ChalkboardQuestionBannerProps {
  topic?: string;
  activeQuestion: string;
  questions?: string[];
  adaptiveQuestions?: AdaptiveQuestionItem[];
  onSelectQuestion?: (question: string) => void;
  onNextQuestion?: () => void;
  onPrevQuestion?: () => void;
  onStampQuestionToSlate?: (questionText: string) => void;
  ageBracket?: ChildAgeBracket;
  worksheetQuestionsCount?: number;
  activeWorksheetIndex?: number;
  onOpenWorksheetDrawer?: () => void;
}

export default function ChalkboardQuestionBanner({
  topic = '',
  activeQuestion,
  questions = [],
  adaptiveQuestions = [],
  onSelectQuestion,
  onNextQuestion,
  onPrevQuestion,
  onStampQuestionToSlate,
  ageBracket = '8-9',
  worksheetQuestionsCount = 0,
  activeWorksheetIndex = 0,
  onOpenWorksheetDrawer,
}: ChalkboardQuestionBannerProps) {
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('slate_question_banner_collapsed') === 'true';
    } catch {
      return false;
    }
  });
  const [showHint, setShowHint] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const activeQuestionObj = adaptiveQuestions.find((aq) => aq.question === activeQuestion);
  const currentIndex = questions.findIndex((q) => q === activeQuestion);
  const totalCount = questions.length;
  const currentAgeConfig = CHILD_AGE_CONFIGS[ageBracket] || CHILD_AGE_CONFIGS['8-9'];

  const badgeInfo = activeQuestionObj?.difficulty 
    ? getDifficultyBadgeColor(activeQuestionObj.difficulty)
    : { text: 'text-[#E8C468]', bg: 'bg-[#E8C468]/15', border: 'border-[#E8C468]/30', label: 'Practice Drill' };

  // Text-To-Speech for Kids
  const handleReadAloud = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (!('speechSynthesis' in window)) return;

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    window.speechSynthesis.cancel();
    const promptToRead = activeQuestion || (topic ? `Topic: ${topic}` : 'Draw or solve on your slate');
    const hintText = showHint && activeQuestionObj?.scaffoldingHint ? ` Hint: ${activeQuestionObj.scaffoldingHint}` : '';
    const textToSpeak = `${promptToRead}.${hintText}`;

    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    utterance.rate = ageBracket === '6-7' ? 0.88 : 0.95;
    utterance.pitch = ageBracket === '6-7' ? 1.15 : 1.05;

    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [activeQuestion]);

  const toggleCollapse = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('slate_question_banner_collapsed', String(next));
      } catch {}
      return next;
    });
  };

  const handlePrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onPrevQuestion) {
      onPrevQuestion();
    } else if (onSelectQuestion && currentIndex > 0) {
      onSelectQuestion(questions[currentIndex - 1]);
    }
    setShowHint(false);
    if (isSpeaking && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  };

  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onNextQuestion) {
      onNextQuestion();
    } else if (onSelectQuestion && currentIndex < totalCount - 1) {
      onSelectQuestion(questions[currentIndex + 1]);
    }
    setShowHint(false);
    if (isSpeaking && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  };

  const questionDisplay = activeQuestion || (topic ? `Practice Topic: ${topic}` : 'Draw, write, or calculate with chalk on your slate!');

  return (
    <div 
      id="chalkboardActiveQuestionBanner"
      onWheel={(e) => e.stopPropagation()}
      onTouchMove={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      className="absolute top-2.5 left-2.5 sm:top-3 sm:left-3 z-20 pointer-events-auto max-w-[calc(100%-190px)] sm:max-w-xl md:max-w-2xl transition-all duration-200 select-none animate-in fade-in"
    >
      <div 
        className={`bg-[#122019]/96 backdrop-blur-md rounded-2xl border-2 border-[#E8C468]/50 shadow-2xl transition-all duration-200 ${
          isCollapsed ? 'p-2' : 'p-3 sm:p-3.5'
        }`}
        style={{
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.55), 0 0 16px rgba(232, 196, 104, 0.15)',
        }}
      >
        {/* Top Header Bar of the Question Card */}
        <div className="flex items-center justify-between gap-1.5 sm:gap-2 flex-wrap">
          {/* Left Metadata: Age / Topic / Drill Counter / Difficulty */}
          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap min-w-0">
            {/* Topic Badge */}
            <span className="px-2 py-0.5 rounded-lg bg-[#213A30] border border-[#8FBF8A]/30 text-[#E8C468] text-[11px] font-bold flex items-center gap-1 shrink-0">
              <span>{currentAgeConfig.icon}</span>
              <span className="truncate max-w-[120px] sm:max-w-[160px]">{topic || currentAgeConfig.label}</span>
            </span>

            {/* Drill Number Counter & Navigation */}
            {totalCount > 1 && (
              <div className="flex items-center gap-0.5 bg-[#182821] px-1.5 py-0.5 rounded-lg border border-[#F5F1E6]/15 text-xs text-[#F5F1E6]/80 shrink-0">
                <button
                  type="button"
                  onClick={handlePrev}
                  disabled={currentIndex <= 0}
                  className="hover:text-[#E8C468] disabled:opacity-30 p-0.5 transition-colors cursor-pointer disabled:cursor-not-allowed"
                  title="Previous drill"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span className="font-mono text-[11px] font-bold text-[#E8C468] px-1">
                  Drill {currentIndex >= 0 ? currentIndex + 1 : 1}/{totalCount}
                </span>
                <button
                  type="button"
                  onClick={handleNext}
                  disabled={currentIndex >= totalCount - 1}
                  className="hover:text-[#E8C468] disabled:opacity-30 p-0.5 transition-colors cursor-pointer disabled:cursor-not-allowed"
                  title="Next drill"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Difficulty Badge */}
            <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-lg border shrink-0 ${badgeInfo.bg} ${badgeInfo.text} ${badgeInfo.border}`}>
              {activeQuestionObj?.difficulty || 'Practice'}
            </span>

            {/* Uploaded Worksheet Questions Drawer Toggle Button */}
            {worksheetQuestionsCount > 0 && onOpenWorksheetDrawer && (
              <button
                id="bannerWorksheetDrawerBtn"
                type="button"
                onClick={onOpenWorksheetDrawer}
                className="px-2.5 py-0.5 rounded-lg bg-[#E8C468]/20 hover:bg-[#E8C468]/30 border border-[#E8C468]/50 text-[#E8C468] text-[11px] font-bold flex items-center gap-1.5 shadow-sm transition-all animate-pulse"
                title="View All Uploaded Worksheet Questions in Side Drawer"
              >
                <FileText className="w-3.5 h-3.5 text-[#E8C468]" />
                <span>Worksheet Q{activeWorksheetIndex + 1}/{worksheetQuestionsCount} (All Questions 📑)</span>
              </button>
            )}
          </div>

          {/* Right Action Icons on Card */}
          <div className="flex items-center gap-1 shrink-0">
            {/* Read Aloud Button */}
            <button
              type="button"
              onClick={handleReadAloud}
              className={`px-2 py-1 rounded-lg text-xs font-bold flex items-center gap-1 transition-all shadow-sm ${
                isSpeaking 
                  ? 'bg-[#81D4FA] text-[#121F19] shadow-md animate-bounce' 
                  : 'bg-[#81D4FA]/15 hover:bg-[#81D4FA]/30 text-[#81D4FA] border border-[#81D4FA]/40'
              }`}
              title={isSpeaking ? 'Stop reading' : '🔊 Read question out loud to me'}
            >
              {isSpeaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              <span className="text-[11px]">{isSpeaking ? 'Stop' : 'Read'}</span>
            </button>

            {/* Stamp on Chalkboard Button */}
            {onStampQuestionToSlate && (
              <button
                type="button"
                onClick={() => onStampQuestionToSlate(activeQuestion)}
                className="px-2 py-1 rounded-lg bg-[#8FBF8A]/15 hover:bg-[#8FBF8A]/30 text-[#8FBF8A] border border-[#8FBF8A]/40 text-xs font-bold flex items-center gap-1 transition-all"
                title="Write question directly on the chalkboard canvas in chalk"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span className="hidden sm:inline text-[11px]">Chalk on Slate</span>
              </button>
            )}

            {/* Hint / Clue Toggle */}
            {activeQuestionObj?.scaffoldingHint && (
              <button
                type="button"
                onClick={() => setShowHint(!showHint)}
                className={`p-1 sm:px-2 sm:py-1 rounded-lg text-xs font-bold flex items-center gap-1 transition-all ${
                  showHint 
                    ? 'bg-[#E8C468] text-[#182821]' 
                    : 'bg-[#E8C468]/15 hover:bg-[#E8C468]/30 text-[#E8C468] border border-[#E8C468]/40'
                }`}
                title="Toggle helpful hint"
              >
                <Lightbulb className="w-3.5 h-3.5" />
                <span className="hidden sm:inline text-[11px]">{showHint ? 'Hide Clue' : 'Clue'}</span>
              </button>
            )}

            {/* Collapse / Expand Toggle */}
            <button
              type="button"
              onClick={toggleCollapse}
              className="p-1 rounded-lg bg-[#182821] hover:bg-[#213A30] text-[#F5F1E6]/70 hover:text-[#F5F1E6] border border-[#F5F1E6]/10 transition-colors"
              title={isCollapsed ? 'Expand Question Card' : 'Collapse Question Card to Pill'}
            >
              {isCollapsed ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Collapsed Pill View */}
        {isCollapsed ? (
          <div 
            onClick={toggleCollapse}
            className="mt-1 flex items-center justify-between gap-2 cursor-pointer hover:opacity-90"
            title="Click to expand question"
          >
            <div className="font-hand font-bold text-sm sm:text-base text-[#F5F1E6] truncate tracking-wide">
              ⭐ {questionDisplay}
            </div>
            <span className="text-[10px] text-[#E8C468] font-bold shrink-0 font-sans hover:underline">
              Expand ▾
            </span>
          </div>
        ) : (
          /* Expanded Full Question View */
          <div className="mt-2.5 space-y-2">
            {/* The Main Question Text in authentic chalk handwriting font */}
            <div className="bg-[#0E1A14]/70 p-2.5 sm:p-3 rounded-xl border border-[#F5F1E6]/10 shadow-inner">
              <div className="text-[10px] uppercase tracking-wider font-bold text-[#81D4FA] mb-1 flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-[#E8C468]" />
                <span>Active Drill Question:</span>
              </div>
              <h2 
                id="mainChalkboardQuestionText"
                className="font-hand font-bold text-base sm:text-lg md:text-xl lg:text-2xl text-[#F5F1E6] leading-snug tracking-wide select-text"
                style={{
                  textShadow: '0 0 2px rgba(245, 241, 230, 0.7), 0 0 10px rgba(232, 196, 104, 0.2)',
                  letterSpacing: '0.015em',
                }}
              >
                {questionDisplay}
              </h2>
            </div>

            {/* Hint Box (if visible) */}
            {showHint && activeQuestionObj?.scaffoldingHint && (
              <div className="p-2 sm:p-2.5 rounded-xl bg-[#E8C468]/15 border border-[#E8C468]/40 text-[#E8C468] text-xs flex items-start justify-between gap-2 animate-in fade-in">
                <div className="flex items-start gap-2">
                  <span className="text-sm shrink-0">🦉</span>
                  <div>
                    <span className="font-bold uppercase tracking-wider text-[10px] text-[#E8C468]/90 block mb-0.5">Teacher's Hint:</span>
                    <span className="font-hand text-sm sm:text-base leading-snug">{activeQuestionObj.scaffoldingHint}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowHint(false)}
                  className="p-0.5 rounded text-[#E8C468]/70 hover:text-[#E8C468]"
                  title="Close hint"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
