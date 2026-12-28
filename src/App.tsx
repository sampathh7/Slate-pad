import { apiUrl } from './utils/api';
import React, { useState, useEffect, useRef, useMemo } from 'react';
import ChalkCanvas, { CHALK_COLORS } from './components/ChalkCanvas';
import FeedbackPanel from './components/FeedbackPanel';
import HeaderToolbar from './components/HeaderToolbar';
import LiveVoiceTutor from './components/LiveVoiceTutor';
import ColorSettingsModal from './components/ColorSettingsModal';
import AutoDrawModal from './components/AutoDrawModal';
import MascotBuddy from './components/MascotBuddy';
import AdaptiveTutorModal from './components/AdaptiveTutorModal';
import MathSolverModal from './components/MathSolverModal';
import CurriculumGoalModal from './components/CurriculumGoalModal';
import EyeCareModal from './components/EyeCareModal';
import EyeBreakModal from './components/EyeBreakModal';
import HandwritingIdentifierModal from './components/HandwritingIdentifierModal';
import SavedSessionsModal from './components/SavedSessionsModal';
import MistakeBankModal from './components/MistakeBankModal';
import AskClarifyModal from './components/AskClarifyModal';
import AnimatedExplanationPlayer from './components/AnimatedExplanationPlayer';
import AnimatedExplanationModal from './components/AnimatedExplanationModal';
import QuickGuideModal from './components/QuickGuideModal';
import QuestionUploadModal, { ScannedQuestionItem } from './components/QuestionUploadModal';
import WorksheetQuestionsDrawer from './components/WorksheetQuestionsDrawer';
import HardwareConnectModal from './components/HardwareConnectModal';
import HardwareBuildGuideModal from './components/HardwareBuildGuideModal';
import TabletPadMode from './components/TabletPadMode';
import AndroidInstallModal from './components/AndroidInstallModal';
import OfflineIndicator from './components/OfflineIndicator';
import { StepExplanationItem } from './components/ChalkboardStepExplainerCard';
import {
  convertStrokesToGcode,
  hardwareService,
  loadHardwarePreferences,
  mapHardwarePointToCanvas,
  saveHardwarePreferences,
} from './services/hardwareService';
import {
  HardwareInboundMessage,
  HardwarePreferences,
  HardwareStateSnapshot,
} from './types/hardware';
import { generatePerfectChalkboardSolution, generateAccurateChalkQuestionDrawing, renderChalkTextLine } from './utils/chalkStrokeFont';
import { solveFractionExpression, solveLinearEquation, isPizzaSliceWordProblem } from './utils/mathSolver';
import { generateAccurateTemplateDiagram } from './utils/chalkDiagrams';
import { chalkAudio } from './utils/chalkAudio';
import { 
  Stroke, 
  FeedbackResult, 
  FeedbackHistoryItem, 
  BoardThemeOption, 
  AutoDrawResult,
  AutoDrawStroke,
  AdaptiveStudentProfile,
  AdaptiveQuestionItem,
  TutorMode,
  ChildAgeBracket,
  EyeCareSettings,
  HandwritingIdentificationResult,
  RecognitionMode,
  StudentSessionDraft,
  DailyProgressStats,
  StudentMistakeRecord,
  MistakeItem,
  AnimatedProblemExplanation,
  AnimatedExplanationStep,
  CanvasInteractionMode
} from './types';
import { 
  AnimatedExplanationRunner, 
  AnimatedExplanationPlayerState 
} from './utils/animatedExplanationRunner';
import { 
  saveActiveSessionDraft, 
  getStoredActiveSessionDraft, 
  getSavedSessionsList, 
  saveCheckpointSession, 
  deleteSavedSession, 
  getDailyProgressStats, 
  recordDailyActivity, 
  getMistakeBankRecords, 
  addMistakesToBank, 
  markMistakeAsFixed, 
  autoResolveMatchingMistakes, 
  deleteMistakeRecord 
} from './utils/studentProgress';
import { AiDrawingRunner, AiDrawingState } from './utils/aiDrawingRunner';
import { 
  computeStudentProfile, 
  getStoredTutorMode, 
  saveTutorMode 
} from './utils/adaptiveTutor';
import { 
  CHILD_AGE_CONFIGS, 
  getStoredAgeBracket, 
  saveAgeBracket 
} from './utils/agePresets';
import { 
  getStoredBoardTheme, 
  saveBoardTheme, 
  getStoredChalkColor, 
  saveChalkColor,
  BOARD_THEMES 
} from './utils/themes';
import { 
  getStoredEyeCareSettings, 
  saveEyeCareSettings, 
  getEyeCareOverlayColor 
} from './utils/eyeCare';
import SettingsSlideDrawer from './components/SettingsSlideDrawer';
import SlateAuthModal from './components/SlateAuthModal';
import { useAuth } from './context/AuthContext';
import { Sparkles, AlertCircle, CheckCircle2 } from 'lucide-react';

export default function App() {
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [mode, setMode] = useState<CanvasInteractionMode>('pen');
  const [boardTheme, setBoardTheme] = useState<BoardThemeOption>(() => getStoredBoardTheme());
  const [activeColor, setActiveColorState] = useState<string>(() => getStoredChalkColor());
  const [strokeWidth, setStrokeWidth] = useState<number>(4);
  const [isColorSettingsOpen, setIsColorSettingsOpen] = useState(false);

  // Auth & Cloud Persistence
  const { user, isAuthenticated, syncCloudData, loadCloudData } = useAuth();

  // Compact Toolbar & Slide-out Settings Drawer
  const [isSettingsDrawerOpen, setIsSettingsDrawerOpen] = useState(false);
  const [isCompactView, setIsCompactView] = useState<boolean>(() => {
    try {
      return localStorage.getItem('slate_compact_view') === 'true';
    } catch {
      return false;
    }
  });

  const handleToggleCompactView = () => {
    setIsCompactView((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('slate_compact_view', String(next));
      } catch {}
      return next;
    });
  };

  // Child Eye-Care Shield (Warmth filter, 20-20-20 break reminders, softened chalk)
  const [eyeCareSettings, setEyeCareSettings] = useState<EyeCareSettings>(() => getStoredEyeCareSettings());
  const [isEyeCareModalOpen, setIsEyeCareModalOpen] = useState(false);
  const [isEyeBreakModalOpen, setIsEyeBreakModalOpen] = useState(false);
  const [isGuideModalOpen, setIsGuideModalOpen] = useState(false);

  // Child Age Bracket (Ages 6-12)
  const [ageBracket, setAgeBracketState] = useState<ChildAgeBracket>(() => getStoredAgeBracket());

  // AI Auto-Draw & Autonomous Drawing State
  const [isAutoDrawOpen, setIsAutoDrawOpen] = useState(false);
  const [autoDrawInitialPrompt, setAutoDrawInitialPrompt] = useState<string>('');
  const [aiDrawingState, setAiDrawingState] = useState<AiDrawingState | undefined>(undefined);
  const [aiDrawingSpeed, setAiDrawingSpeed] = useState<number>(2.5);
  const [isAiProcessingCommand, setIsAiProcessingCommand] = useState(false);
  const aiDrawingRunnerRef = useRef<AiDrawingRunner>(new AiDrawingRunner());

  // Adaptive Learning Tutor State
  const [isAdaptiveTutorOpen, setIsAdaptiveTutorOpen] = useState(false);
  const [tutorMode, setTutorModeState] = useState<TutorMode>(() => getStoredTutorMode());
  const [adaptiveQuestions, setAdaptiveQuestions] = useState<AdaptiveQuestionItem[]>([]);

  // AI Math Solver & Curriculum Goal Modals
  const [isMathSolverOpen, setIsMathSolverOpen] = useState(false);
  const [isCurriculumModalOpen, setIsCurriculumModalOpen] = useState(false);
  const [mathSolverInitialProblem, setMathSolverInitialProblem] = useState<string>('');

  // Handwriting Identifier OCR & Penmanship State
  const [isHandwritingModalOpen, setIsHandwritingModalOpen] = useState(false);
  const [handwritingResult, setHandwritingResult] = useState<HandwritingIdentificationResult | null>(null);
  const [isScanningHandwriting, setIsScanningHandwriting] = useState(false);
  const [handwritingSnapshotUrl, setHandwritingSnapshotUrl] = useState<string | null>(null);

  // Multi-day Saved Sessions & Continuous Progress Drafts
  const [isSavedSessionsOpen, setIsSavedSessionsOpen] = useState(false);
  const [savedSessions, setSavedSessions] = useState<StudentSessionDraft[]>(() => getSavedSessionsList());
  const [activeDraft, setActiveDraft] = useState<StudentSessionDraft | null>(() => getStoredActiveSessionDraft());

  // Error Notebook & Correction State
  const [isMistakeBankOpen, setIsMistakeBankOpen] = useState(false);
  const [mistakeBank, setMistakeBank] = useState<StudentMistakeRecord[]>(() => getMistakeBankRecords());

  // Ask Professor Chalk Accurate Clarification Desk
  const [isAskClarifyOpen, setIsAskClarifyOpen] = useState(false);
  const [clarifyInitialQuery, setClarifyInitialQuery] = useState<string>('');
  const [clarifyInitialMistake, setClarifyInitialMistake] = useState<StudentMistakeRecord | MistakeItem | null>(null);

  // Daily Streak & Activity Tracking
  const [dailyStats, setDailyStats] = useState<DailyProgressStats>(() => getDailyProgressStats());

  // AI Animated Blackboard Explanation (100% pedagogical and mathematical accuracy)
  const [isAnimatedExplanationModalOpen, setIsAnimatedExplanationModalOpen] = useState(false);
  const [isGeneratingAnimatedExplanation, setIsGeneratingAnimatedExplanation] = useState(false);
  const [animatedExplanationState, setAnimatedExplanationState] = useState<AnimatedExplanationPlayerState | null>(null);
  const [animatedProblemPrompt, setAnimatedProblemPrompt] = useState<string>('');
  const animatedExplanationRunnerRef = useRef<AnimatedExplanationRunner>(new AnimatedExplanationRunner());

  // Question Photo & Worksheet Document Upload State
  const [isQuestionUploadOpen, setIsQuestionUploadOpen] = useState(false);
  const [uploadedWorksheetQuestions, setUploadedWorksheetQuestions] = useState<ScannedQuestionItem[]>([]);
  const [activeWorksheetIndex, setActiveWorksheetIndex] = useState<number>(0);
  const [isWorksheetDrawerOpen, setIsWorksheetDrawerOpen] = useState<boolean>(false);
  const [solvedWorksheetQuestionIds, setSolvedWorksheetQuestionIds] = useState<string[]>([]);

  // Hardware Integration State (Web Serial, WebSocket Relay, Bluetooth BLE, Stylus, G-code)
  const [isHardwareModalOpen, setIsHardwareModalOpen] = useState(false);
  const [isHardwareBuildGuideOpen, setIsHardwareBuildGuideOpen] = useState(false);
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);
  const [hwPrefs, setHwPrefs] = useState<HardwarePreferences>(() => loadHardwarePreferences());
  const [isTabletPadMode, setIsTabletPadMode] = useState<boolean>(() => {
    try {
      return new URLSearchParams(window.location.search).get('mode') === 'pad';
    } catch {
      return false;
    }
  });
  const [tabletPadChannel, setTabletPadChannel] = useState<string>(() => {
    try {
      const q = new URLSearchParams(window.location.search).get('channel');
      return q ? q.trim() : loadHardwarePreferences().channel;
    } catch {
      return 'slate-1';
    }
  });
  const [hwState, setHwState] = useState<HardwareStateSnapshot>(() => hardwareService.getSnapshot());
  const [lastAutoDrawStrokes, setLastAutoDrawStrokes] = useState<AutoDrawStroke[]>([]);
  const hwStrokeIdRef = useRef<string | null>(null);
  const hwPrefsRef = useRef<HardwarePreferences>(hwPrefs);
  const activeColorRef = useRef<string>(activeColor);
  const strokeWidthRef = useRef<number>(strokeWidth);
  const hwActionsRef = useRef<{
    check: () => void;
    clear: () => void;
    undo: () => void;
    next: () => void;
    prev: () => void;
    voice: () => void;
  }>({
    check: () => {},
    clear: () => {},
    undo: () => {},
    next: () => {},
    prev: () => {},
    voice: () => {},
  });

  // On-Chalkboard Step-by-Step Perfection Explainer Card
  const [chalkboardExplainer, setChalkboardExplainer] = useState<{
    problem: string;
    domain?: string;
    finalAnswer?: string;
    steps: StepExplanationItem[];
    activeStepIndex: number;
  } | null>(null);

  // Synchronized Slate Options across Tablet, Mobile, and Desktop
  const [isOrderBarOpen, setIsOrderBarOpen] = useState(true);
  const [isGridOn, setIsGridOn] = useState<boolean>(() => {
    try {
      return localStorage.getItem('slate_grid_pattern_enabled') === 'true';
    } catch {
      return false;
    }
  });
  const handleToggleGrid = () => {
    setIsGridOn((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('slate_grid_pattern_enabled', String(next));
      } catch {}
      return next;
    });
  };

  const [isSoundOn, setIsSoundOn] = useState<boolean>(true);
  const handleToggleSound = () => {
    const newState = chalkAudio.toggleSound();
    setIsSoundOn(newState);
  };

  // 20-20-20 Eye Break Reminder Timer
  useEffect(() => {
    if (!eyeCareSettings.enabled || !eyeCareSettings.breakReminder202020) return;
    const intervalMs = (eyeCareSettings.breakIntervalMinutes || 20) * 60 * 1000;
    const timer = setInterval(() => {
      setIsEyeBreakModalOpen(true);
    }, intervalMs);
    return () => clearInterval(timer);
  }, [eyeCareSettings.enabled, eyeCareSettings.breakReminder202020, eyeCareSettings.breakIntervalMinutes]);

  const handleUpdateEyeCareSettings = (updated: EyeCareSettings) => {
    setEyeCareSettings(updated);
    saveEyeCareSettings(updated);
    if (updated.enabled) {
      showToast(`Eye-Care Shield active (${updated.warmthPercent}% Warmth) 🛡️`, 'info', 2500);
    } else {
      showToast('Eye-Care Shield turned OFF', 'info', 2000);
    }
  };

  // Practice score history state persisted in localStorage
  const [history, setHistory] = useState<FeedbackHistoryItem[]>(() => {
    try {
      const saved = localStorage.getItem('slate_practice_history');
      if (saved) {
        return JSON.parse(saved);
      }
    } catch {
      // ignore
    }
    return [];
  });

  // Calculate live dynamic student profile from history logs & active tutor mode
  const studentProfile: AdaptiveStudentProfile = useMemo(() => {
    return computeStudentProfile(history, tutorMode);
  }, [history, tutorMode]);

  const handleTutorModeChange = (newMode: TutorMode) => {
    setTutorModeState(newMode);
    saveTutorMode(newMode);
    showToast(`AI Tutor style set to: ${newMode.replace('_', ' ')}`, 'info', 2500);
  };

  // Setup AI drawing runner callbacks
  useEffect(() => {
    const runner = aiDrawingRunnerRef.current;
    runner.setCallbacks(
      (state) => {
        setAiDrawingState({ ...state });
      },
      (updatedStrokes) => {
        setStrokes(updatedStrokes);
      },
      (result) => {
        showToast(`AI finished drawing: "${result.title}"`, 'success', 3500);
      }
    );

    // Initialize Animated Blackboard Explanation Runner
    const animRunner = animatedExplanationRunnerRef.current;
    animRunner.init({
      onStateChange: (state) => {
        setAnimatedExplanationState({ ...state });
      },
      onStrokesUpdate: (updatedStrokes) => {
        setStrokes(updatedStrokes);
      },
    });
  }, []);

  const handleOpenAnimatedExplanationModal = (problemToAnimate?: string) => {
    setAnimatedProblemPrompt(problemToAnimate || activeQuestion || '');
    setIsAnimatedExplanationModalOpen(true);
  };

  const handleStartAnimatedExplanation = async (problemText: string, customAge?: ChildAgeBracket) => {
    try {
      setIsGeneratingAnimatedExplanation(true);
      showToast('Synthesizing 100% verified chalkboard animation… 📐', 'info', 4000);

      let snapshotBase64: string | undefined = undefined;
      if (getCanvasSnapshotRef.current) {
        const snap = getCanvasSnapshotRef.current();
        if (snap) snapshotBase64 = snap;
      }

      const response = await fetch(apiUrl('/api/animate-problem-explanation'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          problem: problemText,
          topic,
          studentProfile,
          ageBracket: customAge || ageBracket,
          imageBase64: snapshotBase64,
        }),
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || 'Failed to generate explanation');
      }

      const data: AnimatedProblemExplanation = await response.json();

      animatedExplanationRunnerRef.current.start(data, {
        canvasWidth: typeof window !== 'undefined' ? window.innerWidth : 1200,
        canvasHeight: typeof window !== 'undefined' ? window.innerHeight : 800,
        speed: 1.2,
        speechEnabled: true,
      });

      showToast(`🎬 Professor Chalk is animating: "${data.problem}"`, 'success', 4000);
    } catch (error: any) {
      console.error('Error starting animated explanation:', error);
      showToast(error.message || 'Could not generate chalkboard animation', 'error', 4500);
    } finally {
      setIsGeneratingAnimatedExplanation(false);
    }
  };

  const handleOpenAutoDraw = (initialPrompt?: string) => {
    setAutoDrawInitialPrompt(initialPrompt || '');
    setIsAutoDrawOpen(true);
  };

  const handleOpenMathSolver = (initialProblem?: string) => {
    setMathSolverInitialProblem(initialProblem || activeQuestion || '');
    setIsMathSolverOpen(true);
  };

  const handleOpenHandwritingIdentifier = (customMode: RecognitionMode = 'all') => {
    const snapshot = getCanvasSnapshotRef.current ? getCanvasSnapshotRef.current() : null;
    setHandwritingSnapshotUrl(snapshot);
    setIsHandwritingModalOpen(true);
    if (snapshot && strokes.length > 0) {
      handleScanHandwriting(customMode, snapshot);
    }
  };

  const handleScanHandwriting = async (mode: RecognitionMode = 'all', overrideSnapshot?: string) => {
    const snapshot = overrideSnapshot || (getCanvasSnapshotRef.current ? getCanvasSnapshotRef.current() : null);
    if (!snapshot) {
      showToast('Please write something on the chalkboard to identify.', 'info', 3000);
      return;
    }
    setHandwritingSnapshotUrl(snapshot);
    setIsScanningHandwriting(true);
    try {
      let data: HandwritingIdentificationResult | null = null;
      let lastError: any = null;

      for (let attempt = 0; attempt < 2; attempt++) {
        const controller = new AbortController();
        const timer = window.setTimeout(() => controller.abort(), 18000);
        try {
          const res = await fetch(apiUrl('/api/identify-handwriting'), {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json',
            },
            credentials: 'same-origin',
            body: JSON.stringify({
              imageBase64: snapshot,
              mode,
              ageBracket,
              customHint: activeQuestion || topic,
            }),
            signal: controller.signal,
          });
          window.clearTimeout(timer);

          if (!res.ok) {
            const errBody = await res.json().catch(() => ({}));
            const msg = errBody?.error || `Handwriting scan failed (HTTP ${res.status})`;
            if ((res.status === 502 || res.status === 503 || res.status === 504 || res.status === 500) && attempt === 0) {
              lastError = new Error(msg);
              await new Promise((r) => window.setTimeout(r, 600));
              continue;
            }
            throw new Error(msg);
          }

          data = await res.json();
          break;
        } catch (attemptErr: any) {
          window.clearTimeout(timer);
          lastError = attemptErr;
          const isTransient =
            attemptErr?.name === 'AbortError' ||
            attemptErr?.name === 'TypeError' ||
            /failed to fetch|network|timeout/i.test(String(attemptErr?.message || ''));
          if (isTransient && attempt === 0) {
            await new Promise((r) => window.setTimeout(r, 600));
            continue;
          }
          throw attemptErr;
        }
      }

      if (!data) {
        throw lastError || new Error('Could not identify handwriting. Please try again.');
      }

      setHandwritingResult(data);
      showToast(`Identified handwriting (${data.legibilityScore}% clarity)! ✨`, 'success', 3500);
    } catch (error: any) {
      console.warn('Handwriting scan error:', error?.message || error);
      const friendly =
        error?.name === 'AbortError'
          ? 'Handwriting scan timed out. Please try again.'
          : error?.message || 'Could not scan handwriting. Try again.';
      showToast(friendly, 'error');
    } finally {
      setIsScanningHandwriting(false);
    }
  };

  const handleNeatenHandwritingOnSlate = (strokes: AutoDrawStroke[]) => {
    if (!strokes || strokes.length === 0) return;
    const neatResult: AutoDrawResult = {
      title: 'Neat Handwriting',
      description: 'Aligned chalk handwriting',
      category: 'Penmanship',
      educationalInsight: 'Neat stroke formation makes ideas easy to read and understand!',
      stepNotes: ['Guide lines', 'Forming letters & symbols', 'Completed transcription'],
      strokes,
    };
    handleStartAutoDraw(neatResult, {
      animated: true,
      speed: 2,
      clearBoard: true,
    });
    showToast('Neatening handwriting on the slate! ✨✍️', 'success', 3500);
  };

  const handleSolveHandwrittenMath = (mathExpression: string) => {
    handleOpenMathSolver(mathExpression);
  };

  const handleApplyCurriculum = (
    topicTitle: string, 
    overview: string, 
    newAdaptiveQuestions: AdaptiveQuestionItem[],
    keyConcepts?: string[]
  ) => {
    setTopic(topicTitle);
    const questionTexts = newAdaptiveQuestions.map((q) => q.question);
    setQuestions(questionTexts);
    setAdaptiveQuestions(newAdaptiveQuestions);
    if (questionTexts.length > 0) {
      setActiveQuestion(questionTexts[0]);
    }
    showToast(`📚 Loaded custom curriculum: "${topicTitle}" (${newAdaptiveQuestions.length} drills)`, 'success', 3500);
  };

  const handleAutoDrawSolution = (autoDrawResult: AutoDrawResult) => {
    handleStartAutoDraw(autoDrawResult, {
      animated: true,
      speed: 1.5,
      clearBoard: true,
    });

    if (autoDrawResult.stepNotes && autoDrawResult.stepNotes.length > 0) {
      const explainerSteps: StepExplanationItem[] = autoDrawResult.stepNotes.map((note, idx) => {
        const stepNumMatch = note.match(/Step\s*(\d+)/i);
        const stepNum = stepNumMatch ? parseInt(stepNumMatch[1], 10) : idx + 1;
        const parts = note.replace(/^Step\s*\d+:\s*/i, '').split('(');
        const title = parts[0]?.trim() || `Step ${stepNum}`;
        const expr = parts.length > 1 ? parts[1].replace(/\)$/, '').trim() : undefined;
        return {
          stepNumber: stepNum,
          title,
          expression: expr,
          explanation: note,
          stage: (idx === 0 ? 'setup' : idx === autoDrawResult.stepNotes!.length - 1 ? 'verification' : 'derivation') as any,
        };
      });

      setChalkboardExplainer({
        problem: autoDrawResult.title.replace(/^Solution:\s*/, ''),
        domain: autoDrawResult.category || topic || 'Mathematics',
        finalAnswer: autoDrawResult.educationalInsight?.replace(/^Final (Verified )?Answer:\s*/i, ''),
        steps: explainerSteps,
        activeStepIndex: 0,
      });
    }

    showToast('AI is drawing mathematical solution on the slate! ✍️', 'success', 3500);
  };

  const handleDrawCorrectProcessOnSlate = async (currentFeedback: FeedbackResult) => {
    if (!currentFeedback) return;
    showToast('AI is synthesizing chalkboard strokes for the step-by-step solution… ✍️', 'info', 3000);
    try {
      const problemText = currentFeedback.question || activeQuestion || topic || "Mathematics Problem";
      const finalAns = currentFeedback.correct_solution?.final_correct_answer || 
        (currentFeedback.mistakes && currentFeedback.mistakes.length > 0 ? currentFeedback.mistakes[0].correction : 'Verified Solution');
      
      const rawSteps = currentFeedback.correct_solution?.step_by_step_process || [];
      
      let formattedSteps: StepExplanationItem[] = rawSteps.map((s, idx) => ({
        stepNumber: s.step_number || idx + 1,
        title: s.step_title || `Step ${idx + 1}`,
        expression: s.expression || '',
        explanation: s.explanation || 'Apply inverse operation and simplify.',
        stage: (idx === 0 ? 'setup' : idx === rawSteps.length - 1 ? 'verification' : 'derivation') as any,
        intuitionRule: currentFeedback.correct_solution?.key_takeaway || 'Balance both sides of the equation.',
      }));

      if (formattedSteps.length === 0 && currentFeedback.mistakes && currentFeedback.mistakes.length > 0) {
        formattedSteps = currentFeedback.mistakes.map((m, idx) => ({
          stepNumber: idx + 1,
          title: m.issue || `Correction Step ${idx + 1}`,
          expression: m.correction || '',
          explanation: m.explanation || `Correct: ${m.correction}`,
          stage: 'derivation' as any,
          intuitionRule: 'Carefully check every sign and operation.',
        }));
      }

      if (formattedSteps.length === 0) {
        formattedSteps = [
          {
            stepNumber: 1,
            title: 'Identify Given & Strategy',
            expression: problemText,
            explanation: 'Break down problem into clear steps.',
            stage: 'setup',
          },
          {
            stepNumber: 2,
            title: 'Compute Verified Answer',
            expression: finalAns,
            explanation: 'Work with precision to obtain final answer.',
            stage: 'verification',
          },
        ];
      }

      // Generate accurate chalk strokes with vector chalk font
      const solutionResult = generatePerfectChalkboardSolution({
        problem: problemText,
        domain: topic || 'Mathematics',
        finalAnswer: finalAns,
        steps: formattedSteps,
      });

      const drawResult: AutoDrawResult = {
        title: `Solution: ${problemText.slice(0, 30)}`,
        description: `Step-by-step chalk solution for ${problemText}`,
        category: topic || 'Mathematics',
        educationalInsight: `Final Answer: ${finalAns}`,
        stepNotes: formattedSteps.map(s => `Step ${s.stepNumber}: ${s.title} (${s.expression || ''})`),
        strokes: solutionResult.allStrokes,
      };

      handleStartAutoDraw(drawResult, {
        animated: true,
        speed: Math.max(2.5, aiDrawingSpeed),
        clearBoard: true,
      });

      // Show interactive Step Explainer Card right on the chalkboard!
      setChalkboardExplainer({
        problem: problemText,
        domain: topic || 'Mathematics',
        finalAnswer: finalAns,
        steps: formattedSteps,
        activeStepIndex: 0,
      });

      showToast('AI is chalking the step-by-step solution on the slate! ✍️', 'success', 3500);
    } catch (error: any) {
      console.error('Error drawing solution on slate:', error);
      showToast(error.message || 'Could not draw solution on board.', 'error');
    }
  };

  const handleReplayExplainerStep = (stepIndex: number) => {
    if (!chalkboardExplainer) return;
    const currentStep = chalkboardExplainer.steps[stepIndex];
    if (!currentStep) return;

    const singleStepResult = generatePerfectChalkboardSolution({
      problem: chalkboardExplainer.problem,
      domain: chalkboardExplainer.domain,
      finalAnswer: chalkboardExplainer.finalAnswer,
      steps: [currentStep],
    });

    handleStartAutoDraw({
      title: `Step ${currentStep.stepNumber}: ${currentStep.title}`,
      description: currentStep.explanation,
      category: chalkboardExplainer.domain || 'Mathematics',
      educationalInsight: currentStep.intuitionRule || currentStep.explanation,
      stepNotes: [currentStep.explanation],
      strokes: singleStepResult.allStrokes,
    }, {
      animated: true,
      speed: Math.max(2.5, aiDrawingSpeed),
      clearBoard: false,
    });
  };

  const handleStampQuestionToSlate = (questionText: string) => {
    if (!questionText) return;
    showToast('Chalking accurate diagram & working onto slate… ✍️', 'info', 2500);
    try {
      const drawResult = generateAccurateChalkQuestionDrawing({
        question: questionText,
        topic,
        ageBracket,
      });

      handleStartAutoDraw(drawResult, {
        animated: true,
        speed: Math.max(2.5, aiDrawingSpeed),
        clearBoard: true, // Wipe clean for pristine, accurate diagram and working
      });
      showToast('Accurate chalkboard diagram & steps ready! 📝', 'success', 3000);
    } catch (error: any) {
      console.error('Error drawing question on slate:', error);
      showToast(error.message || 'Could not chalk question on board.', 'error');
    }
  };

  // Draw verified step-by-step chalk solution from an uploaded photo/worksheet
  const handleSolveScannedQuestionOnBoard = (data: {
    questionText: string;
    topic: string;
    finalAnswer: string;
    steps: Array<{
      stepNumber: number;
      title: string;
      expression: string;
      explanation: string;
      intuitionRule?: string;
    }>;
    suggestedDiagram?: string;
    index?: number;
  }) => {
    setActiveQuestion(data.questionText);
    if (data.topic && data.topic !== topic) {
      setTopic(data.topic);
    }
    setQuestions((prev) => (prev.includes(data.questionText) ? prev : [data.questionText, ...prev]));

    if (typeof data.index === 'number') {
      setActiveWorksheetIndex(data.index);
      const qObj = uploadedWorksheetQuestions[data.index];
      if (qObj) {
        setSolvedWorksheetQuestionIds((prev) => Array.from(new Set([...prev, qObj.id])));
      }
    }

    // Generate accurate chalkboard vector strokes with font and diagram
    const solutionResult = generatePerfectChalkboardSolution({
      problem: data.questionText,
      domain: data.topic || 'Mathematics',
      finalAnswer: data.finalAnswer,
      steps: data.steps,
    });

    const drawResult: AutoDrawResult = {
      title: `Solution: ${data.questionText.slice(0, 30)}`,
      description: `Step-by-step chalk solution for ${data.questionText}`,
      category: data.topic || 'Mathematics',
      educationalInsight: `Final Answer: ${data.finalAnswer}`,
      stepNotes: data.steps.map((s) => `Step ${s.stepNumber}: ${s.title} (${s.expression || ''})`),
      strokes: solutionResult.allStrokes,
    };

    handleStartAutoDraw(drawResult, {
      animated: true,
      speed: Math.max(2.5, aiDrawingSpeed),
      clearBoard: true,
    });

    // Show interactive Step Explainer Card right on the chalkboard!
    setChalkboardExplainer({
      problem: data.questionText,
      domain: data.topic || 'Mathematics',
      finalAnswer: data.finalAnswer,
      steps: data.steps,
      activeStepIndex: 0,
    });

    showToast('AI is chalking the step-by-step solution on the slate! ✍️', 'success', 3500);

    // Speak encouraging prompt
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(
        `Here is the step-by-step solution for ${data.questionText}. Follow along on your chalkboard!`
      );
      utterance.rate = 0.95;
      utterance.pitch = 1.05;
      window.speechSynthesis.speak(utterance);
    }
  };

  // AI Autonomous Voice & Order Execution (Speaks and writes by orders given by student)
  const handleExecuteStudentCommand = async (commandText: string) => {
    if (!commandText) return;
    setIsAiProcessingCommand(true);
    showToast(`Professor Chalk is processing: "${commandText}"… 🎙️`, 'info', 3000);

    try {
      const snapshot = getCanvasSnapshotRef.current ? getCanvasSnapshotRef.current() : null;
      const res = await fetch(apiUrl('/api/student-voice-order'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          command: commandText,
          topic,
          activeQuestion,
          imageBase64: snapshot || undefined,
          ageBracket,
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to process student command');
      }

      const data = await res.json();

      // 1. AI Automatically SPEAKS out loud to the student!
      if (data.spokenResponse && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(data.spokenResponse);
        utterance.rate = 0.95;
        utterance.pitch = 1.08; // Friendly warm teacher tone
        window.speechSynthesis.speak(utterance);
      }

      // 2. Update Question / Topic if new question was requested or created
      if (data.questionText) {
        setActiveQuestion(data.questionText);
        setQuestions((prev) => (prev.includes(data.questionText) ? prev : [data.questionText, ...prev]));
      }
      if (data.topic && data.topic !== topic) {
        setTopic(data.topic);
      }

      // 3. AI Automatically WRITES / DRAWS on the chalkboard canvas!
      if (data.strokes && data.strokes.length > 0) {
        const drawResult: AutoDrawResult = {
          title: data.title || commandText,
          description: data.spokenResponse || `Drawn for: ${commandText}`,
          category: data.actionType || 'General',
          educationalInsight: data.educationalInsight,
          stepNotes: data.stepNotes,
          strokes: data.strokes,
        };

        handleStartAutoDraw(drawResult, {
          animated: true,
          speed: Math.max(2.5, aiDrawingSpeed),
          clearBoard: Boolean(data.clearBoardFirst),
        });
      }

      showToast(`Professor Chalk: ${data.spokenResponse?.slice(0, 60) || 'Order complete!'}… ✍️`, 'success', 4000);
    } catch (error: any) {
      console.error('Error executing student voice order:', error);
      showToast(error.message || 'Could not execute order.', 'error');
    } finally {
      setIsAiProcessingCommand(false);
    }
  };

  const handleStartAutoDraw = (
    result: AutoDrawResult, 
    options: { animated: boolean; speed: number; clearBoard: boolean }
  ) => {
    const drawEl = document.getElementById('drawCanvas') || document.getElementById('bgCanvas');
    const drawRect = drawEl ? drawEl.getBoundingClientRect() : null;
    const canvasWidth =
      drawRect && drawRect.width > 0
        ? drawRect.width
        : window.innerWidth > 0
        ? window.innerWidth
        : 1200;
    const canvasHeight =
      drawRect && drawRect.height > 0
        ? drawRect.height
        : window.innerHeight > 0
        ? window.innerHeight
        : 800;

    const topOverlay = document.getElementById('canvasTopOverlayBar');
    const overlayHeight = topOverlay ? topOverlay.getBoundingClientRect().height : 0;
    const topOffset = overlayHeight > 0 ? Math.round(overlayHeight + 20) : undefined;

    setLastAutoDrawStrokes(result.strokes || []);

    if (
      hwPrefsRef.current.autoSendSolution &&
      hardwareService.getSnapshot().status === 'connected' &&
      result.strokes?.length
    ) {
      const gcode = convertStrokesToGcode(result.strokes, hwPrefsRef.current.calibration);
      hardwareService.sendGcodeLines(gcode).catch(() => {});
    }

    aiDrawingRunnerRef.current.startDrawing(result, {
      ...options,
      canvasWidth,
      canvasHeight,
      existingStrokes: strokes,
      topOffset,
    });
  };

  const setActiveColor = (color: string) => {
    setActiveColorState(color);
    saveChalkColor(color);
  };

  // Full board control executor invoked by Live Voice Tutor tool calls
  const handleVoiceBoardAction = async (
    name: string,
    args: Record<string, any>
  ): Promise<Record<string, any>> => {
    const resolveChalkColorHex = (input: string): string => {
      const normalized = input.trim().toLowerCase();
      if (/^#[0-9a-f]{6}$/i.test(normalized)) return normalized.toUpperCase();
      const map: Record<string, string> = {
        white: '#F5F1E6',
        chalk: '#F5F1E6',
        yellow: '#E8C468',
        gold: '#E8C468',
        blue: '#81D4FA',
        cyan: '#81D4FA',
        sky: '#81D4FA',
        green: '#8FBF8A',
        sage: '#8FBF8A',
        red: '#FF8A80',
        coral: '#FF8A80',
        pink: '#FF8A80',
        purple: '#CE93D8',
        lavender: '#CE93D8',
        orange: '#FFB74D',
      };
      for (const [key, hex] of Object.entries(map)) {
        if (normalized.includes(key)) return hex;
      }
      return CHALK_COLORS[0]?.hex || '#F5F1E6';
    };

    const fetchJsonWithRetry = async (
      url: string,
      payload: Record<string, any>,
      timeoutMs = 15000,
      maxAttempts = 2
    ): Promise<any> => {
      let lastErr: any = null;
      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        const controller = new AbortController();
        const timer = window.setTimeout(() => controller.abort(), timeoutMs);
        try {
          const res = await fetch(apiUrl(url), {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json',
            },
            credentials: 'same-origin',
            body: JSON.stringify(payload),
            signal: controller.signal,
          });
          window.clearTimeout(timer);
          if (res.status >= 502 && res.status <= 504 && attempt < maxAttempts - 1) {
            await new Promise((r) => window.setTimeout(r, 400 * (attempt + 1)));
            continue;
          }
          if (!res.ok) {
            const errData = await res.json().catch(() => ({}));
            throw new Error(errData.error || `Request failed (${res.status})`);
          }
          return await res.json();
        } catch (err: any) {
          window.clearTimeout(timer);
          lastErr = err;
          const isTransientNetwork =
            err?.name === 'AbortError' ||
            err?.name === 'TypeError' ||
            /failed to fetch|network/i.test(String(err?.message || ''));
          if (isTransientNetwork && attempt < maxAttempts - 1) {
            await new Promise((r) => window.setTimeout(r, 400 * (attempt + 1)));
            continue;
          }
          throw err;
        }
      }
      throw lastErr || new Error('Network request failed');
    };

    const buildLocalLabelDiagram = (promptText: string): AutoDrawResult => {
      const cleanLabel = promptText.slice(0, 40).toUpperCase();
      const strokesOut: AutoDrawStroke[] = [
        {
          color: '#E8C468',
          width: 4,
          label: 'Chalkboard diagram frame',
          points: [
            { x: 140, y: 180 },
            { x: 860, y: 180 },
            { x: 860, y: 720 },
            { x: 140, y: 720 },
            { x: 140, y: 180 },
          ],
        },
        ...renderChalkTextLine(cleanLabel, 180, 230, {
          charWidth: 11,
          charHeight: 16,
          charSpacing: 3,
          color: '#E8C468',
          width: 3.5,
          label: 'Title label',
        }),
        {
          color: '#81D4FA',
          width: 3.5,
          label: 'Divider line',
          points: [
            { x: 180, y: 270 },
            { x: 820, y: 270 },
          ],
        },
        ...renderChalkTextLine('KEY VISUAL SKETCH ON SLATE', 180, 320, {
          charWidth: 9,
          charHeight: 14,
          charSpacing: 3,
          color: '#F5F1E6',
          width: 3,
          label: 'Diagram subtitle',
        }),
      ];
      return {
        title: `Sketch: ${promptText.slice(0, 36)}`,
        description: `Chalkboard sketch outline for ${promptText}`,
        category: 'Diagram',
        educationalInsight: 'Try asking again or refining the label for extra visual detail.',
        stepNotes: ['Outlined chalkboard frame', `Added header for ${promptText}`],
        strokes: strokesOut,
      };
    };

    switch (name) {
      case 'solve_on_board': {
        const problem = String(args.problem || activeQuestion || '').trim();
        if (!problem) {
          return { ok: false, error: 'No problem statement was provided to solve.' };
        }
        const clearBoard = args.clearBoard !== false;
        const targetTopic = String(args.topic || '').trim();

        setIsFeedbackOpen(false);

        // Fast verified local solver path for exact fractions, linear equations, pizza slices & rectangles
        const pLower = problem.toLowerCase();
        const isRectProblem =
          /\brectangle\b/i.test(pLower) && /\b(area|perimeter|length|width)\b/i.test(pLower);
        const canSolveDeterministically =
          Boolean(solveFractionExpression(problem)) ||
          Boolean(solveLinearEquation(problem)) ||
          isPizzaSliceWordProblem(problem) ||
          isRectProblem;

        if (canSolveDeterministically) {
          const accurate = generateAccurateChalkQuestionDrawing({
            question: problem,
            topic: targetTopic || 'Mathematics',
            ageBracket,
          });
          setActiveQuestion(problem);
          if (targetTopic) setTopic(targetTopic);

          handleStartAutoDraw(accurate, {
            animated: true,
            speed: Math.max(2.5, aiDrawingSpeed),
            clearBoard,
          });

          showToast(`Slate Tutor is solving "${problem.slice(0, 36)}" live!`, 'success', 3500);
          return {
            ok: true,
            solvedOnBoard: true,
            problem,
            title: accurate.title,
            summary: accurate.educationalInsight || accurate.description,
            steps: accurate.stepNotes || [],
          };
        }

        // General step-by-step solver path via /api/solve-math
        try {
          const solved = await fetchJsonWithRetry(
            '/api/solve-math',
            {
              problem,
              topic: targetTopic || topic,
              studentProfile,
            },
            15000,
            2
          );

          const steps: StepExplanationItem[] = (solved.steps || []).map((s: any, idx: number) => ({
            stepNumber: s.stepNumber || idx + 1,
            title: s.title || `Step ${idx + 1}`,
            expression: s.mathExpression || s.expression || '',
            explanation: s.explanation || '',
            intuitionRule: s.tip || s.intuitionRule,
          }));

          const finalProblem = String(solved.problem || problem);
          const finalDomain = String(solved.domain || targetTopic || topic || 'Mathematics');
          const finalAnswer = String(solved.finalAnswer || '');

          const solutionResult = generatePerfectChalkboardSolution({
            problem: finalProblem,
            domain: finalDomain,
            finalAnswer,
            steps,
          });

          const drawResult: AutoDrawResult = {
            title: `Solution: ${finalProblem.slice(0, 32)}`,
            description: solved.summary || `Step-by-step solution for ${finalProblem}`,
            category: finalDomain,
            educationalInsight: finalAnswer ? `Final Answer: ${finalAnswer}` : solved.summary,
            stepNotes: steps.map((s) => `Step ${s.stepNumber}: ${s.title}${s.expression ? ` (${s.expression})` : ''}`),
            strokes: solutionResult.allStrokes,
          };

          setActiveQuestion(finalProblem);
          if (finalDomain) setTopic(finalDomain);
          setChalkboardExplainer({
            problem: finalProblem,
            domain: finalDomain,
            finalAnswer,
            steps,
            activeStepIndex: 0,
          });

          handleStartAutoDraw(drawResult, {
            animated: true,
            speed: Math.max(2.5, aiDrawingSpeed),
            clearBoard,
          });

          showToast(`Slate Tutor solved "${finalProblem.slice(0, 32)}" on the board!`, 'success', 3500);
          return {
            ok: true,
            solvedOnBoard: true,
            problem: finalProblem,
            domain: finalDomain,
            finalAnswer,
            summary: solved.summary || '',
            steps: steps.map((s) => ({
              step: s.stepNumber,
              title: s.title,
              expression: s.expression,
              explanation: s.explanation,
            })),
          };
        } catch {
          // Fallback to /api/auto-draw-slate, then local chalkboard solver if network is unavailable
          try {
            const data = await fetchJsonWithRetry(
              '/api/auto-draw-slate',
              {
                prompt: problem,
                ageBracket,
                isExplicitCustomPrompt: true,
              },
              14000,
              2
            );
            handleStartAutoDraw(data, {
              animated: true,
              speed: Math.max(2.5, aiDrawingSpeed),
              clearBoard,
            });
            return {
              ok: true,
              solvedOnBoard: true,
              problem,
              title: data.title,
              summary: data.educationalInsight || data.description,
              steps: data.stepNotes || [],
            };
          } catch {
            const localSolved = generateAccurateChalkQuestionDrawing({
              question: problem,
              topic: targetTopic || topic || 'Mathematics',
              ageBracket,
            });
            handleStartAutoDraw(localSolved, {
              animated: true,
              speed: Math.max(2.5, aiDrawingSpeed),
              clearBoard,
            });
            showToast(`Drew offline solution for "${problem.slice(0, 32)}" on Slate.`, 'info', 3500);
            return {
              ok: true,
              solvedOnBoard: true,
              fallbackUsed: true,
              problem,
              title: localSolved.title,
              summary: localSolved.educationalInsight || localSolved.description,
              steps: localSolved.stepNotes || [],
            };
          }
        }
      }

      case 'draw_on_board': {
        const prompt = String(args.prompt || '').trim();
        if (!prompt) {
          return { ok: false, error: 'Missing drawing prompt.' };
        }
        const clearBoard = args.clearBoard !== false;
        setIsFeedbackOpen(false);

        let data: AutoDrawResult | null = null;
        let usedLocalFallback = false;

        try {
          data = await fetchJsonWithRetry(
            '/api/auto-draw-slate',
            {
              prompt,
              ageBracket,
              isExplicitCustomPrompt: true,
            },
            15000,
            2
          );
        } catch (err) {
          console.warn('[Live Voice] /api/auto-draw-slate unavailable, using local chalkboard fallback:', err);
          const localTemplate = generateAccurateTemplateDiagram(prompt);
          if (localTemplate) {
            data = {
              title: localTemplate.title,
              description: localTemplate.description,
              category: localTemplate.category,
              educationalInsight: localTemplate.educationalInsight,
              stepNotes: localTemplate.stepNotes,
              strokes: localTemplate.strokes,
            };
          } else {
            data = buildLocalLabelDiagram(prompt);
          }
          usedLocalFallback = true;
        }

        handleStartAutoDraw(data, {
          animated: true,
          speed: Math.max(2.5, aiDrawingSpeed),
          clearBoard,
        });
        showToast(
          `Slate Tutor drew "${data.title || prompt.slice(0, 28)}"!`,
          usedLocalFallback ? 'info' : 'success',
          3500
        );
        return {
          ok: true,
          drawnOnBoard: true,
          fallbackUsed: usedLocalFallback,
          title: data.title || prompt,
          description: data.description || '',
          strokeCount: data.strokes?.length || 0,
        };
      }

      case 'clear_board': {
        aiDrawingRunnerRef.current.cancel();
        setStrokes([]);
        setChalkboardExplainer(null);
        setFeedback(null);
        setIsFeedbackOpen(false);
        showToast('Chalkboard cleared by Voice Tutor.', 'info', 2500);
        return { ok: true, cleared: true };
      }

      case 'undo_stroke': {
        const count = Math.max(1, Math.min(50, Number(args.count) || 1));
        setStrokes((prev) => prev.slice(0, Math.max(0, prev.length - count)));
        showToast(`Undid ${count} stroke${count === 1 ? '' : 's'}.`, 'info', 2000);
        return { ok: true, undoneCount: count };
      }

      case 'check_work': {
        if (strokes.length === 0) {
          return {
            ok: false,
            error: 'The chalkboard is currently empty. Ask the student to write something first.',
          };
        }
        const snap = getCanvasSnapshotRef.current ? getCanvasSnapshotRef.current() : null;
        if (!snap) {
          return { ok: false, error: 'Could not capture the chalkboard right now.' };
        }
        void handleSubmitWork(snap);
        return {
          ok: true,
          checkingStarted: true,
          note: 'Handwriting grading has started and feedback will open on the right panel.',
        };
      }

      case 'next_question': {
        handleNextQuestion();
        return { ok: true, movedTo: 'next_question' };
      }

      case 'prev_question': {
        handlePrevQuestion();
        return { ok: true, movedTo: 'prev_question' };
      }

      case 'set_question': {
        const q = String(args.question || '').trim();
        if (!q) return { ok: false, error: 'Missing question text.' };
        const newTopic = String(args.topic || topic || 'General Practice').trim();
        setTopic(newTopic);
        setQuestions((prev) => (prev.includes(q) ? prev : [q, ...prev]));
        setActiveQuestion(q);
        showToast(`Loaded question on Slate!`, 'success', 2500);
        return { ok: true, question: q, topic: newTopic };
      }

      case 'generate_questions': {
        const targetTopic = String(args.topic || topic || '').trim();
        if (!targetTopic) return { ok: false, error: 'Missing topic name.' };
        setTopic(targetTopic);
        await handleGenerateQuestions(targetTopic);
        return { ok: true, topic: targetTopic, generated: true };
      }

      case 'start_animated_explanation': {
        const problemText = String(args.problem || activeQuestion || '').trim();
        if (!problemText) {
          return { ok: false, error: 'No problem specified to animate.' };
        }
        setIsFeedbackOpen(false);
        void handleStartAnimatedExplanation(problemText);
        return {
          ok: true,
          started: true,
          problem: problemText,
          note: 'Narrated animated step-by-step explanation is starting on the chalkboard.',
        };
      }

      case 'control_playback': {
        const target = String(args.target || 'drawing').toLowerCase();
        const action = String(args.action || '').toLowerCase();

        if (target === 'animation' || (animatedExplanationState?.isActive && target !== 'drawing')) {
          const anim = animatedExplanationRunnerRef.current;
          switch (action) {
            case 'play':
            case 'resume':
              anim.resume();
              return { ok: true, target: 'animation', action: 'resumed' };
            case 'pause':
              anim.pause();
              return { ok: true, target: 'animation', action: 'paused' };
            case 'replay':
              anim.replay();
              return { ok: true, target: 'animation', action: 'replaying' };
            case 'next_step':
              anim.nextStep();
              return { ok: true, target: 'animation', action: 'next_step' };
            case 'prev_step':
              anim.prevStep();
              return { ok: true, target: 'animation', action: 'prev_step' };
            case 'jump_to_step': {
              const idx = Math.max(0, Number(args.stepIndex) || 0);
              anim.jumpToStep(idx);
              return { ok: true, target: 'animation', action: 'jump_to_step', stepIndex: idx };
            }
            case 'skip':
              anim.skipToEnd();
              return { ok: true, target: 'animation', action: 'skipped' };
            case 'toggle_speech':
              anim.toggleSpeech();
              return { ok: true, target: 'animation', action: 'toggled_speech' };
            case 'set_speed': {
              const spd = Math.max(0.5, Math.min(6, Number(args.speed) || 1));
              anim.setSpeed(spd);
              return { ok: true, target: 'animation', speed: spd };
            }
            case 'cancel':
            case 'close':
              anim.cancel();
              setAnimatedExplanationState(null);
              return { ok: true, target: 'animation', action: 'closed' };
            default:
              return { ok: false, error: `Unknown animation playback action: ${action}` };
          }
        }

        const runner = aiDrawingRunnerRef.current;
        switch (action) {
          case 'play':
          case 'resume':
            runner.resume();
            return { ok: true, target: 'drawing', action: 'resumed' };
          case 'pause':
            runner.pause();
            return { ok: true, target: 'drawing', action: 'paused' };
          case 'skip':
            runner.skipToEnd();
            return { ok: true, target: 'drawing', action: 'skipped_to_end' };
          case 'set_speed': {
            const spd = Math.max(0.5, Math.min(6, Number(args.speed) || 2.5));
            setAiDrawingSpeed(spd);
            runner.setSpeed(spd);
            return { ok: true, target: 'drawing', speed: spd };
          }
          case 'cancel':
          case 'close':
            runner.cancel();
            return { ok: true, target: 'drawing', action: 'cancelled' };
          default:
            return { ok: false, error: `Unknown drawing playback action: ${action}` };
        }
      }

      case 'set_drawing_tool': {
        const applied: Record<string, any> = { ok: true };
        if (args.mode) {
          const nextMode = String(args.mode).toLowerCase();
          if (nextMode === 'pen' || nextMode === 'erase' || nextMode === 'pan') {
            setMode(nextMode);
            applied.mode = nextMode;
          }
        }
        if (args.color) {
          const hex = resolveChalkColorHex(String(args.color));
          setActiveColor(hex);
          applied.color = hex;
        }
        if (typeof args.width === 'number' && !Number.isNaN(args.width)) {
          const w = Math.max(1, Math.min(20, Math.round(args.width)));
          setStrokeWidth(w);
          applied.width = w;
        }
        showToast('Updated chalk tool settings.', 'info', 2000);
        return applied;
      }

      case 'stamp_question_on_board': {
        const qText = String(args.question || activeQuestion || '').trim();
        if (!qText) return { ok: false, error: 'No question text to stamp.' };
        handleStampQuestionToSlate(qText);
        return { ok: true, stamped: qText };
      }

      case 'scan_handwriting': {
        const modeRaw = String(args.mode || 'all').toLowerCase();
        const validMode: RecognitionMode =
          modeRaw === 'math' || modeRaw === 'text' || modeRaw === 'shapes'
            ? modeRaw
            : modeRaw === 'diagram'
            ? 'shapes'
            : 'all';
        if (strokes.length === 0) {
          return { ok: false, error: 'The chalkboard is empty. Write something first before scanning.' };
        }
        handleOpenHandwritingIdentifier(validMode);
        return { ok: true, scanningStarted: true, mode: validMode };
      }

      case 'load_worksheet_question': {
        if (uploadedWorksheetQuestions.length === 0) {
          return { ok: false, error: 'No worksheet has been uploaded yet.' };
        }
        const num = Math.max(1, Math.min(uploadedWorksheetQuestions.length, Math.round(Number(args.number) || 1)));
        const idx = num - 1;
        const qItem = uploadedWorksheetQuestions[idx];
        if (!qItem) return { ok: false, error: `Worksheet question #${num} not found.` };
        const formattedSteps = (qItem.stepByStepProcess || []).map((s, sIdx) => ({
          stepNumber: s.step_number || sIdx + 1,
          title: s.step_title || `Step ${sIdx + 1}`,
          expression: s.expression || '',
          explanation: s.explanation || '',
          intuitionRule: s.intuition_rule,
        }));
        handleSolveScannedQuestionOnBoard({
          questionText: qItem.questionText,
          topic: qItem.topic || topic,
          finalAnswer: qItem.finalAnswer,
          steps: formattedSteps,
          suggestedDiagram: qItem.suggestedDiagram,
          index: idx,
        });
        return { ok: true, worksheetNumber: num, question: qItem.questionText, finalAnswer: qItem.finalAnswer };
      }

      case 'update_app_settings': {
        const setting = String(args.setting || '').toLowerCase();
        const hasBool = typeof args.enabled === 'boolean';
        const val = args.value !== undefined ? String(args.value).trim() : '';

        switch (setting) {
          case 'grid': {
            const nextVal = hasBool ? args.enabled : !isGridOn;
            setIsGridOn(nextVal);
            try { localStorage.setItem('slate_grid_pattern_enabled', String(nextVal)); } catch {}
            showToast(`Grid ${nextVal ? 'enabled' : 'disabled'}.`, 'info', 2000);
            return { ok: true, setting: 'grid', enabled: nextVal };
          }
          case 'eye_care': {
            const nextVal = hasBool ? args.enabled : !eyeCareSettings.enabled;
            handleUpdateEyeCareSettings({ ...eyeCareSettings, enabled: nextVal });
            return { ok: true, setting: 'eye_care', enabled: nextVal };
          }
          case 'eye_care_warmth': {
            const warmth = Math.max(0, Math.min(100, Number(val || args.enabled) || 50));
            handleUpdateEyeCareSettings({ ...eyeCareSettings, enabled: true, warmthPercent: warmth });
            return { ok: true, setting: 'eye_care_warmth', warmthPercent: warmth };
          }
          case 'sound': {
            const currentSound = isSoundOn;
            const targetSound = hasBool ? args.enabled : !currentSound;
            if (targetSound !== currentSound) {
              handleToggleSound();
            }
            return { ok: true, setting: 'sound', enabled: targetSound };
          }
          case 'compact_view': {
            const targetCompact = hasBool ? args.enabled : !isCompactView;
            setIsCompactView(targetCompact);
            try { localStorage.setItem('slate_compact_view', String(targetCompact)); } catch {}
            showToast(`Compact toolbar ${targetCompact ? 'enabled' : 'disabled'}.`, 'info', 2000);
            return { ok: true, setting: 'compact_view', enabled: targetCompact };
          }
          case 'order_bar': {
            const nextVal = hasBool ? args.enabled : !isOrderBarOpen;
            setIsOrderBarOpen(nextVal);
            return { ok: true, setting: 'order_bar', enabled: nextVal };
          }
          case 'board_theme': {
            const target = val.toLowerCase();
            const found = BOARD_THEMES.find(
              (t) => t.id.toLowerCase() === target || t.name.toLowerCase().includes(target)
            );
            if (!found) {
              return {
                ok: false,
                error: `Unknown theme "${val}". Options: ${BOARD_THEMES.map((t) => t.id).join(', ')}.`,
              };
            }
            handleSelectBoardTheme(found);
            return { ok: true, setting: 'board_theme', themeId: found.id, themeName: found.name };
          }
          case 'age_bracket': {
            const validAges: ChildAgeBracket[] = ['6-7', '8-9', '10-12'];
            const found = validAges.find((a) => val.includes(a));
            if (!found) {
              return { ok: false, error: `Unknown age bracket "${val}". Options: 6-7, 8-9, 10-12.` };
            }
            handleSelectAgeBracket(found);
            return { ok: true, setting: 'age_bracket', ageBracket: found };
          }
          case 'tutor_mode': {
            const t = val.toLowerCase();
            let chosen: TutorMode = 'auto_adaptive';
            if (t.includes('gentle') || t.includes('scaffold')) chosen = 'gentle_scaffolding';
            else if (t.includes('standard')) chosen = 'standard_practice';
            else if (t.includes('deep') || t.includes('challenge')) chosen = 'deep_challenge';
            handleTutorModeChange(chosen);
            return { ok: true, setting: 'tutor_mode', tutorMode: chosen };
          }
          case 'drawing_speed': {
            const spd = Math.max(0.5, Math.min(6, Number(val) || 2.5));
            setAiDrawingSpeed(spd);
            aiDrawingRunnerRef.current.setSpeed(spd);
            return { ok: true, setting: 'drawing_speed', speed: spd };
          }
          case 'tablet_pad_mode': {
            const nextVal = hasBool ? args.enabled : !isTabletPadMode;
            setIsTabletPadMode(nextVal);
            return { ok: true, setting: 'tablet_pad_mode', enabled: nextVal };
          }
          default:
            return { ok: false, error: `Unknown setting "${setting}".` };
        }
      }

      case 'open_panel': {
        const panel = String(args.panel || '').toLowerCase().trim();
        const shouldOpen = args.open !== false;
        const query = args.query ? String(args.query).trim() : '';

        if (panel === 'close_all') {
          setIsSettingsDrawerOpen(false);
          setIsColorSettingsOpen(false);
          setIsEyeCareModalOpen(false);
          setIsEyeBreakModalOpen(false);
          setIsGuideModalOpen(false);
          setIsAutoDrawOpen(false);
          setIsAdaptiveTutorOpen(false);
          setIsMathSolverOpen(false);
          setIsCurriculumModalOpen(false);
          setIsHandwritingModalOpen(false);
          setIsSavedSessionsOpen(false);
          setIsMistakeBankOpen(false);
          setIsAskClarifyOpen(false);
          setIsAnimatedExplanationModalOpen(false);
          setIsQuestionUploadOpen(false);
          setIsWorksheetDrawerOpen(false);
          setIsHardwareModalOpen(false);
          setIsHardwareBuildGuideOpen(false);
          setIsInstallModalOpen(false);
          setIsFeedbackOpen(false);
          return { ok: true, closedAllPanels: true };
        }

        switch (panel) {
          case 'settings':
            setIsSettingsDrawerOpen(shouldOpen);
            break;
          case 'color_settings':
            setIsColorSettingsOpen(shouldOpen);
            break;
          case 'eye_care':
            setIsEyeCareModalOpen(shouldOpen);
            break;
          case 'eye_break':
            setIsEyeBreakModalOpen(shouldOpen);
            break;
          case 'guide':
            setIsGuideModalOpen(shouldOpen);
            break;
          case 'auto_draw':
            if (shouldOpen) handleOpenAutoDraw(query || undefined);
            else setIsAutoDrawOpen(false);
            break;
          case 'adaptive_tutor':
            setIsAdaptiveTutorOpen(shouldOpen);
            break;
          case 'math_solver':
            if (shouldOpen) handleOpenMathSolver(query || undefined);
            else setIsMathSolverOpen(false);
            break;
          case 'curriculum':
            setIsCurriculumModalOpen(shouldOpen);
            break;
          case 'handwriting':
            setIsHandwritingModalOpen(shouldOpen);
            break;
          case 'saved_sessions':
            setIsSavedSessionsOpen(shouldOpen);
            break;
          case 'mistake_bank':
            setIsMistakeBankOpen(shouldOpen);
            break;
          case 'ask_clarify':
            if (query) setClarifyInitialQuery(query);
            setIsAskClarifyOpen(shouldOpen);
            break;
          case 'animated_explanation':
            if (shouldOpen) handleOpenAnimatedExplanationModal(query || undefined);
            else setIsAnimatedExplanationModalOpen(false);
            break;
          case 'question_upload':
            setIsQuestionUploadOpen(shouldOpen);
            break;
          case 'worksheet_drawer':
            setIsWorksheetDrawerOpen(shouldOpen);
            break;
          case 'hardware_connect':
            setIsHardwareModalOpen(shouldOpen);
            break;
          case 'hardware_build_guide':
            setIsHardwareBuildGuideOpen(shouldOpen);
            break;
          case 'install_app':
            setIsInstallModalOpen(shouldOpen);
            break;
          case 'feedback':
            setIsFeedbackOpen(shouldOpen);
            break;
          default:
            return { ok: false, error: `Unknown panel "${panel}".` };
        }
        return { ok: true, panel, open: shouldOpen };
      }

      case 'manage_sessions': {
        const action = String(args.action || 'list').toLowerCase();
        switch (action) {
          case 'save': {
            handleSaveCurrentCheckpoint(args.name ? String(args.name) : undefined);
            return { ok: true, action: 'saved', name: args.name || 'Checkpoint' };
          }
          case 'list': {
            return {
              ok: true,
              count: savedSessions.length,
              sessions: savedSessions.slice(0, 12).map((s, idx) => ({
                number: idx + 1,
                id: s.id,
                name: s.name,
                topic: s.topic,
                strokeCount: s.strokes?.length || 0,
              })),
            };
          }
          case 'resume': {
            const idx = typeof args.index === 'number' ? args.index - 1 : -1;
            const target =
              (args.sessionId && savedSessions.find((s) => s.id === args.sessionId)) ||
              (idx >= 0 ? savedSessions[idx] : savedSessions[0]);
            if (!target) return { ok: false, error: 'No matching saved session found.' };
            handleResumeSession(target);
            return { ok: true, action: 'resumed', id: target.id, name: target.name };
          }
          case 'delete': {
            const idx = typeof args.index === 'number' ? args.index - 1 : -1;
            const target =
              (args.sessionId && savedSessions.find((s) => s.id === args.sessionId)) ||
              (idx >= 0 ? savedSessions[idx] : undefined);
            if (!target) return { ok: false, error: 'No matching saved session found to delete.' };
            handleDeleteSavedSession(target.id);
            return { ok: true, action: 'deleted', id: target.id, name: target.name };
          }
          case 'clear_history': {
            handleClearHistory();
            return { ok: true, action: 'history_cleared' };
          }
          default:
            return { ok: false, error: `Unknown session action "${action}".` };
        }
      }

      case 'manage_mistakes': {
        const action = String(args.action || 'list').toLowerCase();
        if (action === 'list') {
          return {
            ok: true,
            count: mistakeBank.length,
            mistakes: mistakeBank.slice(0, 12).map((m, idx) => ({
              number: idx + 1,
              id: m.id,
              topic: m.topic,
              question: m.question,
              mistakeSnippet: m.mistakeSnippet,
              isFixed: Boolean(m.isFixed),
            })),
          };
        }
        const idx = typeof args.index === 'number' ? args.index - 1 : -1;
        const target =
          (args.mistakeId && mistakeBank.find((m) => m.id === args.mistakeId)) ||
          (idx >= 0 ? mistakeBank[idx] : mistakeBank[0]);
        if (!target) return { ok: false, error: 'No matching mistake record found.' };

        switch (action) {
          case 'fix_on_board':
            handleFixMistakeOnSlate(target);
            return { ok: true, action: 'fixing_on_board', question: target.question };
          case 'clarify':
            handleClarifyMistake(target);
            return { ok: true, action: 'clarify_opened', question: target.question };
          case 'mark_fixed':
            handleMarkMistakeFixed(target.id);
            return { ok: true, action: 'marked_fixed', id: target.id };
          case 'delete':
            handleDeleteMistake(target.id);
            return { ok: true, action: 'deleted', id: target.id };
          default:
            return { ok: false, error: `Unknown mistake action "${action}".` };
        }
      }

      case 'hardware_control': {
        const action = String(args.action || 'status').toLowerCase();
        const snap = hardwareService.getSnapshot();
        switch (action) {
          case 'status':
            return {
              ok: true,
              status: snap.status,
              transport: snap.transport,
              deviceName: snap.deviceLabel,
              lastAutoDrawStrokes: lastAutoDrawStrokes.length,
            };
          case 'send_last_drawing': {
            if (snap.status !== 'connected') {
              return { ok: false, error: 'No hardware device is currently connected.' };
            }
            if (!lastAutoDrawStrokes.length) {
              return { ok: false, error: 'No recent auto-drawing strokes available to send.' };
            }
            const gcode = convertStrokesToGcode(lastAutoDrawStrokes, hwPrefsRef.current.calibration);
            await hardwareService.sendGcodeLines(gcode);
            showToast(`Sent ${lastAutoDrawStrokes.length} strokes to hardware!`, 'success', 3000);
            return { ok: true, sentLines: gcode.length };
          }
          case 'disconnect':
            await hardwareService.disconnect();
            showToast('Hardware disconnected.', 'info', 2000);
            return { ok: true, disconnected: true };
          case 'open_connect':
            setIsHardwareModalOpen(true);
            return { ok: true, opened: 'hardware_connect' };
          case 'open_build_guide':
            setIsHardwareBuildGuideOpen(true);
            return { ok: true, opened: 'hardware_build_guide' };
          default:
            return { ok: false, error: `Unknown hardware action "${action}".` };
        }
      }

      case 'get_app_state': {
        const hwSnap = hardwareService.getSnapshot();
        return {
          ok: true,
          topic,
          activeQuestion,
          questionsCount: questions.length,
          strokeCount: strokes.length,
          drawingMode: mode,
          chalkColor: activeColor,
          strokeWidth,
          boardTheme: boardTheme.id,
          isGridOn,
          isSoundOn,
          isCompactView,
          eyeCareEnabled: eyeCareSettings.enabled,
          eyeCareWarmth: eyeCareSettings.warmthPercent,
          ageBracket,
          tutorMode,
          aiDrawingSpeed,
          savedSessionsCount: savedSessions.length,
          mistakeBankCount: mistakeBank.length,
          worksheetQuestionsCount: uploadedWorksheetQuestions.length,
          dailyStats,
          isAuthenticated,
          userName: user?.displayName || user?.email || 'Guest',
          hardwareStatus: hwSnap.status,
          hardwareDevice: hwSnap.deviceLabel || null,
          isAiDrawingActive: Boolean(aiDrawingState?.isDrawing),
          isAnimatedExplanationActive: Boolean(animatedExplanationState?.isActive),
        };
      }

      case 'toggle_grid': {
        const nextVal = typeof args.enabled === 'boolean' ? args.enabled : !isGridOn;
        setIsGridOn(nextVal);
        try {
          localStorage.setItem('slate_grid_pattern_enabled', String(nextVal));
        } catch {}
        showToast(`Grid ${nextVal ? 'enabled' : 'disabled'}.`, 'info', 2000);
        return { ok: true, gridEnabled: nextVal };
      }

      case 'toggle_eye_care': {
        const nextVal = typeof args.enabled === 'boolean' ? args.enabled : !eyeCareSettings.enabled;
        handleUpdateEyeCareSettings({
          ...eyeCareSettings,
          enabled: nextVal,
        });
        return { ok: true, eyeCareEnabled: nextVal };
      }

      case 'set_chalk_color': {
        const hex = resolveChalkColorHex(String(args.color || 'white'));
        setActiveColor(hex);
        showToast(`Chalk color changed to ${String(args.color || hex)}.`, 'info', 2000);
        return { ok: true, color: hex };
      }

      default:
        return { ok: false, error: `Unknown board action: ${name}` };
    }
  };

  const handleSelectBoardTheme = (theme: BoardThemeOption) => {
    setBoardTheme(theme);
    saveBoardTheme(theme.id);
    showToast(`Chalkboard theme changed to ${theme.name}`, 'info', 2000);
  };

  const [topic, setTopic] = useState<string>('Pizza Fractions');
  const [questions, setQuestions] = useState<string[]>([
    'Draw a pizza divided into 4 equal slices and shade 3/4.',
    'If you have 8 slices and eat 3, what fraction is left on the chalkboard?',
    'Show that 2/4 is equal to 1/2 using a chalk diagram.'
  ]);
  const [activeQuestion, setActiveQuestion] = useState<string>('Draw a pizza divided into 4 equal slices and shade 3/4.');
  const [isGeneratingQuestions, setIsGeneratingQuestions] = useState(false);

  const [feedback, setFeedback] = useState<FeedbackResult | null>(null);
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const [isLiveVoiceOpen, setIsLiveVoiceOpen] = useState(false);

  const getCanvasSnapshotRef = useRef<(() => string | null) | null>(null);

  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'info' | 'error' | 'success' } | null>(null);

  const showToast = (text: string, type: 'info' | 'error' | 'success' = 'info', duration = 3500) => {
    setToastMessage({ text, type });
    setTimeout(() => {
      setToastMessage((cur) => (cur?.text === text ? null : cur));
    }, duration);
  };

  const handleClearHistory = () => {
    setHistory([]);
    try {
      localStorage.removeItem('slate_practice_history');
    } catch {
      // ignore
    }
    showToast('Progress history reset.', 'info');
  };

  // Initial restoration of saved active draft if available
  const hasRestoredInitialDraftRef = useRef(false);
  useEffect(() => {
    if (hasRestoredInitialDraftRef.current) return;
    hasRestoredInitialDraftRef.current = true;

    // Check if active session draft exists from previous visit
    const storedDraft = getStoredActiveSessionDraft();
    if (storedDraft && storedDraft.strokes && storedDraft.strokes.length > 0) {
      setStrokes(storedDraft.strokes);
      if (storedDraft.topic) setTopic(storedDraft.topic);
      if (storedDraft.questions && storedDraft.questions.length > 0) setQuestions(storedDraft.questions);
      if (storedDraft.activeQuestion) setActiveQuestion(storedDraft.activeQuestion);
      if (storedDraft.adaptiveQuestions && storedDraft.adaptiveQuestions.length > 0) setAdaptiveQuestions(storedDraft.adaptiveQuestions);
      if (storedDraft.feedback) setFeedback(storedDraft.feedback);
      if (storedDraft.ageBracket) setAgeBracketState(storedDraft.ageBracket);
      if (storedDraft.boardThemeId) {
        const themeObj = BOARD_THEMES.find((t) => t.id === storedDraft.boardThemeId);
        if (themeObj) setBoardTheme(themeObj);
      }
      if (storedDraft.activeColor) setActiveColorState(storedDraft.activeColor);
      if (storedDraft.strokeWidth) setStrokeWidth(storedDraft.strokeWidth);
      showToast(`Welcome back! Resumed your "${storedDraft.name}" session 📋`, 'info', 4000);
    }

    // Refresh daily stats on load (streak calculation)
    const currentStats = recordDailyActivity();
    setDailyStats(currentStats);
  }, []);

  // Debounced auto-save of current active session draft
  useEffect(() => {
    if (strokes.length === 0 && !feedback) return;
    const timer = setTimeout(() => {
      const draft = saveActiveSessionDraft({
        strokes,
        topic,
        questions,
        activeQuestion,
        adaptiveQuestions,
        ageBracket,
        boardThemeId: boardTheme.id,
        activeColor,
        strokeWidth,
        feedback,
      });
      setActiveDraft(draft);
    }, 700);
    return () => clearTimeout(timer);
  }, [strokes, topic, questions, activeQuestion, adaptiveQuestions, ageBracket, boardTheme.id, activeColor, strokeWidth, feedback]);

  const handleResumeSession = (draft: StudentSessionDraft) => {
    setStrokes(draft.strokes || []);
    if (draft.topic) setTopic(draft.topic);
    if (draft.questions && draft.questions.length > 0) setQuestions(draft.questions);
    if (draft.activeQuestion) setActiveQuestion(draft.activeQuestion);
    if (draft.adaptiveQuestions && draft.adaptiveQuestions.length > 0) setAdaptiveQuestions(draft.adaptiveQuestions);
    if (draft.ageBracket) setAgeBracketState(draft.ageBracket);
    if (draft.boardThemeId) {
      const themeObj = BOARD_THEMES.find((t) => t.id === draft.boardThemeId);
      if (themeObj) setBoardTheme(themeObj);
    }
    if (draft.activeColor) setActiveColorState(draft.activeColor);
    if (draft.strokeWidth) setStrokeWidth(draft.strokeWidth);
    setFeedback(draft.feedback || null);
    setIsSavedSessionsOpen(false);
    showToast(`Resumed "${draft.name}" with ${draft.strokes.length} chalk strokes! ✨`, 'success', 3500);
  };

  const handleSaveCurrentCheckpoint = (customName?: string) => {
    const draft = saveCheckpointSession({
      name: customName || `${topic} Practice`,
      strokes,
      topic,
      questions,
      activeQuestion,
      adaptiveQuestions,
      ageBracket,
      boardThemeId: boardTheme.id,
      activeColor,
      strokeWidth,
      feedback,
    });
    setSavedSessions(getSavedSessionsList());
    showToast(`Checkpoint "${draft.name}" saved! You can resume any day. 💾`, 'success', 3500);
  };

  const handleDeleteSavedSession = (sessionId: string) => {
    const updated = deleteSavedSession(sessionId);
    setSavedSessions(updated);
    showToast('Saved session removed.', 'info', 2000);
  };

  const handleFixMistakeOnSlate = (mistake: StudentMistakeRecord) => {
    setTopic(mistake.topic);
    setActiveQuestion(mistake.question);
    if (!questions.includes(mistake.question)) {
      setQuestions((prev) => [mistake.question, ...prev]);
    }
    setIsMistakeBankOpen(false);
    showToast(`🎯 Error Correction Mode: "${mistake.mistakeText}" — Solve it correctly on the slate!`, 'info', 4500);
  };

  const handleClarifyMistake = (mistake: StudentMistakeRecord | MistakeItem) => {
    setClarifyInitialMistake(mistake);
    const snippet = 'mistakeText' in mistake ? mistake.mistakeText : mistake.text_snippet;
    const topicStr = 'topic' in mistake ? mistake.topic : topic;
    setClarifyInitialQuery(`Why was "${snippet}" marked as an error in ${topicStr}, and what is the exact rule?`);
    setIsAskClarifyOpen(true);
  };

  const handleDrawClarificationOnSlate = (drawResult: AutoDrawResult) => {
    setIsAskClarifyOpen(false);
    handleStartAutoDraw(drawResult, {
      animated: true,
      speed: 1.5,
      clearBoard: false,
    });
    showToast(`Professor Chalk is drawing clarification on the blackboard! ✍️`, 'success', 3500);
  };

  const handleMarkMistakeFixed = (errorId: string) => {
    const updated = markMistakeAsFixed(errorId);
    setMistakeBank(updated);
    showToast('Mistake marked as fixed & mastered! 🌟', 'success', 2500);
  };

  const handleDeleteMistake = (errorId: string) => {
    const updated = deleteMistakeRecord(errorId);
    setMistakeBank(updated);
    showToast('Mistake record removed.', 'info', 2000);
  };

  // Generate drill questions adapted to the student's mastery profile & age bracket
  const handleGenerateQuestions = async (targetTopic?: string) => {
    const practiceTopic = (targetTopic || topic).trim();
    if (!practiceTopic || isGeneratingQuestions) return;

    setIsGeneratingQuestions(true);
    showToast(
      `AI Tutor tailoring drills for ${studentProfile.levelTitle} (${studentProfile.suggestedDifficulty})…`, 
      'info', 
      3000
    );

    try {
      const res = await fetch(apiUrl('/api/generate-questions'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          topic: practiceTopic,
          studentProfile,
          ageBracket,
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to generate questions');
      }

      const data = await res.json();
      if (data.questions && data.questions.length > 0) {
        setQuestions(data.questions);
        if (data.adaptiveQuestions && Array.isArray(data.adaptiveQuestions)) {
          setAdaptiveQuestions(data.adaptiveQuestions);
        } else {
          setAdaptiveQuestions(
            data.questions.map((q: string, idx: number) => ({
              id: `q-${idx}`,
              question: q,
              difficulty: studentProfile.suggestedDifficulty,
            }))
          );
        }
        setActiveQuestion(data.questions[0]);
        showToast(`🎯 Loaded ${data.questions.length} chalk questions!`, 'success', 3500);
      } else {
        showToast('No questions returned. Try another topic.', 'error');
      }
    } catch (error: any) {
      console.error(error);
      showToast(error.message || 'Error generating questions.', 'error');
    } finally {
      setIsGeneratingQuestions(false);
    }
  };

  // Submit canvas image for vision review with adaptive learning context
  const handleSubmitWork = async (canvasImageBase64: string) => {
    if (strokes.length === 0) {
      showToast('Please write your solution on the chalkboard first.', 'info');
      return;
    }

    setIsChecking(true);
    showToast('AI Tutor inspecting your handwriting & analyzing mastery…', 'info', 4000);

    try {
      const res = await fetch(apiUrl('/api/check-work'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: canvasImageBase64,
          topic: topic.trim(),
          question: activeQuestion,
          studentProfile,
          ageBracket,
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to analyze handwriting.');
      }

      const result: FeedbackResult = await res.json();
      setFeedback(result);
      setIsFeedbackOpen(true);

      // Push grade/mood feedback signal to connected hardware (e.g. LED indicator / buzzer)
      if (hwPrefsRef.current.autoSendFeedback && hardwareService.getSnapshot().status === 'connected') {
        const mood =
          result.overall_score >= 85
            ? 'celebrate'
            : result.overall_score >= 60
            ? 'encourage'
            : 'hint';
        hardwareService
          .send({
            type: 'feedback',
            score: result.overall_score,
            mistakesCount: (result.mistakes || []).length,
            mood,
            praise: (result.praise || '').slice(0, 120),
          })
          .catch(() => {});
      }

      // Record to history for progress tracking
      const newHistoryItem: FeedbackHistoryItem = {
        id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        topic: topic.trim() || 'General Practice',
        question: activeQuestion || undefined,
        score: result.overall_score,
        date: Date.now(),
        mistakesCount: (result.mistakes || []).length,
      };

      setHistory((prev) => {
        const updated = [...prev, newHistoryItem];
        try {
          localStorage.setItem('slate_practice_history', JSON.stringify(updated));
        } catch {
          // ignore
        }
        return updated;
      });

      // 1. Record mistakes to student's error revision notebook
      if (result.mistakes && result.mistakes.length > 0) {
        const updatedMistakes = addMistakesToBank({
          topic: topic.trim(),
          question: activeQuestion,
          mistakes: result.mistakes,
          score: result.overall_score,
          ageBracket,
          feedback: result,
        });
        setMistakeBank(updatedMistakes);
      }

      // 2. Auto-resolve any previous pending mistakes if student mastered the drill
      if (result.overall_score >= 80) {
        const resolved = autoResolveMatchingMistakes(activeQuestion, topic.trim(), result.overall_score);
        setMistakeBank(resolved);
      }

      // 3. Record daily activity progress, solve counts & multi-day streak
      const updatedStats = recordDailyActivity({
        problemSolved: result.overall_score >= 70,
        errorRecorded: (result.mistakes || []).length > 0,
      });
      setDailyStats(updatedStats);

      if (result.mistakes.length === 0) {
        showToast(`Flawless! Scored ${result.overall_score}/100 🎯`, 'success');
      } else {
        showToast(`Feedback ready: ${result.mistakes.length} error(s) identified with tutor guidance.`, 'info');
      }
    } catch (error: any) {
      console.error(error);
      showToast(error.message || 'Failed to check work. Check API configuration.', 'error');
    } finally {
      setIsChecking(false);
    }
  };

  const handleSelectAgeBracket = (newAge: ChildAgeBracket) => {
    setAgeBracketState(newAge);
    saveAgeBracket(newAge);
    const cfg = CHILD_AGE_CONFIGS[newAge];
    const firstTopic = cfg.defaultTopics[0];
    const firstQuestions = cfg.defaultQuestions[firstTopic] || [];
    setTopic(firstTopic);
    setQuestions(firstQuestions);
    if (firstQuestions.length > 0) {
      setActiveQuestion(firstQuestions[0]);
    }
    setAdaptiveQuestions(
      firstQuestions.map((q, idx) => ({
        id: `age-q-${idx}`,
        question: q,
        difficulty: idx === 0 ? 'Foundational' : idx === 1 ? 'Standard' : 'Stretch',
        learningGoal: `Master ${firstTopic} for ${cfg.label}`,
      }))
    );
    showToast(`Switched to ${cfg.label} (${cfg.grades})! 🎯`, 'success', 3000);
  };

  const handleSelectSampleTopic = (sampleTopic: string, sampleQuestion: string) => {
    setTopic(sampleTopic);
    setQuestions([sampleQuestion]);
    setAdaptiveQuestions([{
      id: 'sample-1',
      question: sampleQuestion,
      difficulty: studentProfile.suggestedDifficulty,
      learningGoal: `Practice key concepts in ${sampleTopic}`,
      scaffoldingHint: 'Start by writing out the given values and formula clearly on the chalkboard.',
    }]);
    setActiveQuestion(sampleQuestion);
    showToast(`Loaded drill: "${sampleTopic}"`, 'success', 2500);
  };

  const handleNextQuestion = () => {
    // Clear feedback
    setFeedback(null);
    setIsFeedbackOpen(false);

    // If student has an uploaded worksheet active, answer the next question immediately with full steps!
    if (uploadedWorksheetQuestions.length > 0) {
      const nextIdx = (activeWorksheetIndex + 1) % uploadedWorksheetQuestions.length;
      const nextQ = uploadedWorksheetQuestions[nextIdx];
      if (nextQ) {
        setActiveWorksheetIndex(nextIdx);
        const formattedSteps = (nextQ.stepByStepProcess || []).map((s, sIdx) => ({
          stepNumber: s.step_number || sIdx + 1,
          title: s.step_title || `Step ${sIdx + 1}`,
          expression: s.expression || '',
          explanation: s.explanation || '',
          intuitionRule: s.intuition_rule,
        }));
        handleSolveScannedQuestionOnBoard({
          questionText: nextQ.questionText,
          topic: nextQ.topic || topic,
          finalAnswer: nextQ.finalAnswer,
          steps: formattedSteps,
          suggestedDiagram: nextQ.suggestedDiagram,
          index: nextIdx,
        });
        showToast(`Chalk solving ${nextQ.questionNumber || `Question ${nextIdx + 1}`} immediately! ✍️`, 'info', 2500);
        return;
      }
    }

    // Reset canvas strokes for standard questions
    setStrokes([]);

    // Find next question in current list
    const currentIndex = questions.findIndex((q) => q === activeQuestion);
    if (currentIndex >= 0 && currentIndex < questions.length - 1) {
      const nextQ = questions[currentIndex + 1];
      setActiveQuestion(nextQ);
      showToast(`🌟 Question ${currentIndex + 2} of ${questions.length}: Ready to draw!`, 'info', 2500);
    } else {
      // Rotate to next fun topic or generate new drills
      const cfg = CHILD_AGE_CONFIGS[ageBracket];
      const availableTopics = cfg.defaultTopics;
      const currentIdx = availableTopics.indexOf(topic);
      const nextTopicIndex = (currentIdx + 1) % availableTopics.length;
      const nextTopic = availableTopics[nextTopicIndex] || availableTopics[0];
      const nextQuestions = cfg.defaultQuestions[nextTopic] || [];

      if (nextQuestions.length > 0) {
        setTopic(nextTopic);
        setQuestions(nextQuestions);
        setActiveQuestion(nextQuestions[0]);
        setAdaptiveQuestions(
          nextQuestions.map((q, idx) => ({
            id: `age-q-${idx}`,
            question: q,
            difficulty: idx === 0 ? 'Foundational' : idx === 1 ? 'Standard' : 'Stretch',
            learningGoal: `Master ${nextTopic} for ${cfg.label}`,
          }))
        );
        showToast(`🎉 Great job! Moving to ${nextTopic}! ⭐`, 'success', 3000);
      } else {
        handleGenerateQuestions();
      }
    }
  };

  const handlePrevQuestion = () => {
    // If student has an uploaded worksheet active, answer the previous question immediately!
    if (uploadedWorksheetQuestions.length > 0) {
      const prevIdx = (activeWorksheetIndex - 1 + uploadedWorksheetQuestions.length) % uploadedWorksheetQuestions.length;
      const prevQ = uploadedWorksheetQuestions[prevIdx];
      if (prevQ) {
        setActiveWorksheetIndex(prevIdx);
        const formattedSteps = (prevQ.stepByStepProcess || []).map((s, sIdx) => ({
          stepNumber: s.step_number || sIdx + 1,
          title: s.step_title || `Step ${sIdx + 1}`,
          expression: s.expression || '',
          explanation: s.explanation || '',
          intuitionRule: s.intuition_rule,
        }));
        handleSolveScannedQuestionOnBoard({
          questionText: prevQ.questionText,
          topic: prevQ.topic || topic,
          finalAnswer: prevQ.finalAnswer,
          steps: formattedSteps,
          suggestedDiagram: prevQ.suggestedDiagram,
          index: prevIdx,
        });
        showToast(`Chalk solving ${prevQ.questionNumber || `Question ${prevIdx + 1}`} immediately! ✍️`, 'info', 2500);
        return;
      }
    }

    if (questions.length === 0) return;
    const currentIndex = questions.findIndex((q) => q === activeQuestion);
    const prevIdx = (currentIndex - 1 + questions.length) % questions.length;
    setActiveQuestion(questions[prevIdx]);
  };

  // Keep refs fresh for inbound hardware message handling
  useEffect(() => {
    hwPrefsRef.current = hwPrefs;
  }, [hwPrefs]);

  useEffect(() => {
    activeColorRef.current = activeColor;
    strokeWidthRef.current = strokeWidth;
  }, [activeColor, strokeWidth]);

  useEffect(() => {
    hwActionsRef.current = {
      check: () => {
        const snap = getCanvasSnapshotRef.current ? getCanvasSnapshotRef.current() : null;
        if (snap) handleSubmitWork(snap);
      },
      clear: () => setStrokes([]),
      undo: () => setStrokes((prev) => prev.slice(0, -1)),
      next: () => handleNextQuestion(),
      prev: () => handlePrevQuestion(),
      voice: () => setIsLiveVoiceOpen(true),
    };
  });

  // Subscribe to real hardware state & inbound messages
  useEffect(() => {
    const unsubState = hardwareService.subscribeState((snap) => {
      setHwState(snap);
    });

    const unsubMsg = hardwareService.subscribeMessages((msg: HardwareInboundMessage) => {
      if (msg.type === 'button') {
        if (msg.action === 'check') hwActionsRef.current.check();
        else if (msg.action === 'clear') hwActionsRef.current.clear();
        else if (msg.action === 'undo') hwActionsRef.current.undo();
        else if (msg.action === 'next') hwActionsRef.current.next();
        else if (msg.action === 'prev') hwActionsRef.current.prev();
        else if (msg.action === 'voice') hwActionsRef.current.voice();
        return;
      }

      if (msg.type === 'stroke_start') {
        const id = `hw-stroke-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        hwStrokeIdRef.current = id;
        const newStroke: Stroke = {
          id,
          type: 'pen',
          color: msg.color || activeColorRef.current,
          width: msg.width || strokeWidthRef.current,
          points: [],
        };
        setStrokes((prev) => [...prev, newStroke]);
        return;
      }

      if (msg.type === 'stroke_end') {
        hwStrokeIdRef.current = null;
        return;
      }

      if (msg.type === 'point') {
        if (msg.penDown === false) {
          hwStrokeIdRef.current = null;
          return;
        }
        const cw = window.innerWidth > 0 ? window.innerWidth : 1000;
        const ch = window.innerHeight > 0 ? window.innerHeight - 100 : 700;
        const mapped = mapHardwarePointToCanvas(
          msg.x,
          msg.y,
          hwPrefsRef.current.calibration,
          cw,
          ch
        );
        const pt = { x: mapped.x, y: mapped.y, pressure: msg.pressure ?? 0.6 };

        setStrokes((prev) => {
          const activeId = hwStrokeIdRef.current;
          if (activeId) {
            const idx = prev.findIndex((s) => s.id === activeId);
            if (idx !== -1) {
              const updated = [...prev];
              updated[idx] = {
                ...updated[idx],
                points: [...updated[idx].points, pt],
              };
              return updated;
            }
          }
          const newId = `hw-stroke-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
          hwStrokeIdRef.current = newId;
          return [
            ...prev,
            {
              id: newId,
              type: 'pen',
              color: msg.color || activeColorRef.current,
              width: strokeWidthRef.current,
              points: [pt],
            },
          ];
        });
      }
    });

    return () => {
      unsubState();
      unsubMsg();
    };
  }, []);

  const handleUpdateHardwarePreferences = (next: HardwarePreferences) => {
    setHwPrefs(next);
    saveHardwarePreferences(next);
  };

  if (isTabletPadMode) {
    return (
      <>
        <TabletPadMode
          initialChannel={tabletPadChannel}
          onExit={() => {
            setIsTabletPadMode(false);
            try {
              const url = new URL(window.location.href);
              url.searchParams.delete('mode');
              window.history.replaceState({}, '', url.toString());
            } catch {}
          }}
        />
        <OfflineIndicator />
      </>
    );
  }

  return (
    <div 
      className="flex flex-col h-screen h-[100dvh] max-h-screen w-full text-[#F5F1E6] overflow-hidden font-sans transition-colors duration-300 select-none"
      style={{ backgroundColor: boardTheme.appBackground }}
    >
      {/* Top Header Bar */}
      <HeaderToolbar
        topic={topic}
        setTopic={setTopic}
        questions={questions}
        adaptiveQuestions={adaptiveQuestions}
        activeQuestion={activeQuestion}
        setActiveQuestion={setActiveQuestion}
        onGenerateQuestions={() => handleGenerateQuestions()}
        isGeneratingQuestions={isGeneratingQuestions}
        isFeedbackOpen={isFeedbackOpen}
        setIsFeedbackOpen={setIsFeedbackOpen}
        hasFeedback={Boolean(feedback)}
        history={history}
        onClearHistory={handleClearHistory}
        onOpenLiveVoice={() => setIsLiveVoiceOpen(true)}
        onOpenColorSettings={() => setIsColorSettingsOpen(true)}
        onOpenAutoDraw={() => handleOpenAutoDraw()}
        onOpenMathSolver={() => handleOpenMathSolver()}
        onOpenCurriculumGoal={() => setIsCurriculumModalOpen(true)}
        boardTheme={boardTheme}
        studentProfile={studentProfile}
        onOpenAdaptiveTutor={() => setIsAdaptiveTutorOpen(true)}
        onSelectSampleTopic={handleSelectSampleTopic}
        ageBracket={ageBracket}
        onSelectAgeBracket={handleSelectAgeBracket}
        onStampQuestionToSlate={handleStampQuestionToSlate}
        eyeCareSettings={eyeCareSettings}
        onOpenEyeCareModal={() => setIsEyeCareModalOpen(true)}
        onToggleEyeCare={() => handleUpdateEyeCareSettings({ ...eyeCareSettings, enabled: !eyeCareSettings.enabled })}
        onOpenHandwritingIdentifier={() => handleOpenHandwritingIdentifier()}
        onOpenSavedSessions={() => setIsSavedSessionsOpen(true)}
        onOpenMistakeBank={() => setIsMistakeBankOpen(true)}
        onOpenAskClarify={() => {
          setClarifyInitialQuery('');
          setClarifyInitialMistake(null);
          setIsAskClarifyOpen(true);
        }}
        onOpenAnimatedExplanation={handleOpenAnimatedExplanationModal}
        pendingMistakesCount={mistakeBank.filter((m) => m.status === 'pending_fix').length}
        dailyStats={dailyStats}
        onNextQuestion={handleNextQuestion}
        isOrderBarOpen={isOrderBarOpen}
        onToggleVoiceOrders={() => setIsOrderBarOpen((prev) => !prev)}
        isGridOn={isGridOn}
        onToggleGrid={handleToggleGrid}
        isSoundOn={isSoundOn}
        onToggleSound={handleToggleSound}
        isCompactView={isCompactView}
        onToggleCompactView={handleToggleCompactView}
        onOpenSettingsDrawer={() => setIsSettingsDrawerOpen(true)}
        onOpenQuestionUpload={() => setIsQuestionUploadOpen(true)}
        onOpenHardwareConnect={() => setIsHardwareModalOpen(true)}
        isHardwareConnected={hwState.status === 'connected'}
        onOpenInstallModal={() => setIsInstallModalOpen(true)}
      />

      {/* Main Board & Feedback Panel */}
      <main className="flex-1 flex overflow-hidden relative min-h-0 min-w-0">
        {/* Chalkboard Drawing Workspace */}
        <ChalkCanvas
          strokes={strokes}
          setStrokes={setStrokes}
          onSubmitWork={handleSubmitWork}
          isChecking={isChecking}
          activeColor={activeColor}
          setActiveColor={setActiveColor}
          strokeWidth={strokeWidth}
          setStrokeWidth={setStrokeWidth}
          mode={mode}
          setMode={setMode}
          boardTheme={boardTheme}
          topic={topic}
          activeQuestion={activeQuestion}
          questions={questions}
          adaptiveQuestions={adaptiveQuestions}
          setActiveQuestion={setActiveQuestion}
          feedback={feedback}
          onClearFeedback={() => setFeedback(null)}
          onDrawCorrectProcessOnSlate={handleDrawCorrectProcessOnSlate}
          onStampQuestionToSlate={handleStampQuestionToSlate}
          onOpenCurriculumGoal={() => setIsCurriculumModalOpen(true)}
          onGenerateQuestions={() => handleGenerateQuestions()}
          isGeneratingQuestions={isGeneratingQuestions}
          onOpenColorSettings={() => setIsColorSettingsOpen(true)}
          onOpenAutoDraw={() => handleOpenAutoDraw()}
          onExecuteStudentCommand={handleExecuteStudentCommand}
          isAiProcessingCommand={isAiProcessingCommand}
          aiDrawingState={aiDrawingState}
          aiDrawingSpeed={aiDrawingSpeed}
          onSetAiDrawingSpeed={(spd) => {
            setAiDrawingSpeed(spd);
            aiDrawingRunnerRef.current.setSpeed(spd);
          }}
          onPauseAiDrawing={() => aiDrawingRunnerRef.current.pause()}
          onResumeAiDrawing={() => aiDrawingRunnerRef.current.resume()}
          onSkipAiDrawing={() => aiDrawingRunnerRef.current.skipToEnd()}
          onCancelAiDrawing={() => {
            aiDrawingRunnerRef.current.cancel();
            setAiDrawingState(undefined);
          }}
          getCanvasSnapshotRef={getCanvasSnapshotRef}
          onOpenLiveVoice={() => setIsLiveVoiceOpen(true)}
          onSelectSampleDrill={handleSelectSampleTopic}
          ageBracket={ageBracket}
          eyeCareSettings={eyeCareSettings}
          onOpenEyeCareModal={() => setIsEyeCareModalOpen(true)}
          onOpenHandwritingIdentifier={() => handleOpenHandwritingIdentifier()}
          onOpenAnimatedExplanation={handleOpenAnimatedExplanationModal}
          chalkboardExplainer={chalkboardExplainer}
          onChangeExplainerStepIndex={(idx) => setChalkboardExplainer((prev) => prev ? { ...prev, activeStepIndex: idx } : null)}
          onCloseExplainer={() => setChalkboardExplainer(null)}
          onReplayExplainerStep={handleReplayExplainerStep}
          onReopenExplainer={() => {
            if (chalkboardExplainer) return;
            if (feedback?.correct_solution) {
              handleDrawCorrectProcessOnSlate(feedback);
            }
          }}
          onNextQuestion={handleNextQuestion}
          onPrevQuestion={handlePrevQuestion}
          isOrderBarOpen={isOrderBarOpen}
          setIsOrderBarOpen={setIsOrderBarOpen}
          isGridOn={isGridOn}
          onToggleGrid={handleToggleGrid}
          isSoundOn={isSoundOn}
          onToggleSound={handleToggleSound}
          onOpenQuestionUpload={() => setIsQuestionUploadOpen(true)}
          worksheetQuestionsCount={uploadedWorksheetQuestions.length}
          activeWorksheetIndex={activeWorksheetIndex}
          onOpenWorksheetDrawer={() => setIsWorksheetDrawerOpen(true)}
        />

        {/* Feedback Side Panel */}
        <FeedbackPanel
          feedback={feedback}
          isOpen={isFeedbackOpen}
          onClose={() => setIsFeedbackOpen(false)}
          topic={topic}
          activeQuestion={activeQuestion}
          onOpenAutoDraw={(prompt) => handleOpenAutoDraw(prompt)}
          onDrawCorrectProcessOnSlate={handleDrawCorrectProcessOnSlate}
          onClarifyMistake={handleClarifyMistake}
          onOpenMistakeBank={() => setIsMistakeBankOpen(true)}
          onOpenAnimatedExplanation={handleOpenAnimatedExplanationModal}
          onNextQuestion={handleNextQuestion}
        />

        {/* Real-time Voice Tutor Live Session Modal */}
        <LiveVoiceTutor
          isOpen={isLiveVoiceOpen}
          onClose={() => setIsLiveVoiceOpen(false)}
          getCanvasImage={() => (getCanvasSnapshotRef.current ? getCanvasSnapshotRef.current() : null)}
          topic={topic}
          question={activeQuestion}
          onOpenAutoDraw={(prompt) => handleOpenAutoDraw(prompt)}
          onExecuteBoardAction={handleVoiceBoardAction}
        />

        {/* Board & Chalk Color Settings Modal */}
        <ColorSettingsModal
          isOpen={isColorSettingsOpen}
          onClose={() => setIsColorSettingsOpen(false)}
          currentBoardTheme={boardTheme}
          onSelectBoardTheme={handleSelectBoardTheme}
          activeChalkColor={activeColor}
          onSelectChalkColor={setActiveColor}
        />

        {/* Child Eye-Care Shield Settings Modal */}
        <EyeCareModal
          isOpen={isEyeCareModalOpen}
          onClose={() => setIsEyeCareModalOpen(false)}
          settings={eyeCareSettings}
          onUpdateSettings={handleUpdateEyeCareSettings}
          onTriggerEyeBreak={() => {
            setIsEyeCareModalOpen(false);
            setIsEyeBreakModalOpen(true);
          }}
        />

        {/* 20-20-20 Eye Break Exercise Modal */}
        <EyeBreakModal
          isOpen={isEyeBreakModalOpen}
          onClose={() => setIsEyeBreakModalOpen(false)}
        />

        {/* AI Auto-Draw on Slate Modal */}
        <AutoDrawModal
          isOpen={isAutoDrawOpen}
          onClose={() => setIsAutoDrawOpen(false)}
          onStartDrawing={handleStartAutoDraw}
          topic={topic}
          question={activeQuestion}
          initialPrompt={autoDrawInitialPrompt}
          hasExistingStrokes={strokes.length > 0}
        />

        {/* Adaptive AI Tutor Diagnostic Center Modal */}
        <AdaptiveTutorModal
          isOpen={isAdaptiveTutorOpen}
          onClose={() => setIsAdaptiveTutorOpen(false)}
          studentProfile={studentProfile}
          history={history}
          topic={topic}
          onChangeTutorMode={handleTutorModeChange}
          onGenerateAdaptiveQuestions={() => {
            setIsAdaptiveTutorOpen(false);
            handleGenerateQuestions();
          }}
          onClearHistory={handleClearHistory}
        />

        {/* AI Math Problem Solver Modal */}
        <MathSolverModal
          isOpen={isMathSolverOpen}
          onClose={() => setIsMathSolverOpen(false)}
          onAutoDrawSolution={handleAutoDrawSolution}
          onSetPracticeQuestion={(newTopic, question) => {
            setTopic(newTopic);
            setQuestions([question]);
            setAdaptiveQuestions([{
              id: `pq-${Date.now()}`,
              question,
              difficulty: 'Standard',
              learningGoal: `Master concepts related to ${newTopic}`,
              scaffoldingHint: 'Recall the formulas and step-by-step techniques reviewed in the solver.',
            }]);
            setActiveQuestion(question);
            showToast(`Loaded practice problem for ${newTopic}! 🎯`, 'success', 3000);
          }}
          activeQuestion={activeQuestion}
          topic={topic}
          getCanvasSnapshot={() => (getCanvasSnapshotRef.current ? getCanvasSnapshotRef.current() : null)}
          studentProfile={studentProfile}
          initialProblem={mathSolverInitialProblem}
        />

        {/* What Do You Want to Learn? Curriculum & Topic Explorer Modal */}
        <CurriculumGoalModal
          isOpen={isCurriculumModalOpen}
          onClose={() => setIsCurriculumModalOpen(false)}
          onApplyCurriculum={handleApplyCurriculum}
          studentProfile={studentProfile}
          currentTopic={topic}
        />

        {/* Floating Cartoon Mascot Companion on Chalkboard */}
        <MascotBuddy
          score={feedback?.overall_score}
          praise={feedback?.praise}
          topic={topic}
          question={activeQuestion}
          hasFeedback={Boolean(feedback)}
          onOpenFeedback={() => setIsFeedbackOpen(true)}
        />

        {/* Global Floating Toast Banner */}
        {toastMessage && (
          <div
            id="statusBanner"
            className={`absolute left-1/2 -translate-x-1/2 bottom-6 z-40 px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-medium shadow-2xl flex items-center gap-2 border animate-in fade-in slide-in-from-bottom-2 duration-200 ${
              toastMessage.type === 'error'
                ? 'bg-[#E2725B] text-[#182821] border-[#E2725B]'
                : toastMessage.type === 'success'
                ? 'bg-[#8FBF8A] text-[#182821] border-[#8FBF8A]'
                : 'bg-[#213A30] text-[#F5F1E6] border-[#F5F1E6]/20'
            }`}
          >
            {toastMessage.type === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : toastMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <Sparkles className="w-4 h-4 text-[#E8C468] shrink-0" />
            )}
            <span>{toastMessage.text}</span>
          </div>
        )}

        {/* AI Handwriting Identifier OCR & Penmanship Modal */}
        <HandwritingIdentifierModal
          isOpen={isHandwritingModalOpen}
          onClose={() => setIsHandwritingModalOpen(false)}
          result={handwritingResult}
          isScanning={isScanningHandwriting}
          canvasSnapshotUrl={handwritingSnapshotUrl}
          onRescan={(mode) => handleScanHandwriting(mode)}
          onNeatenOnSlate={handleNeatenHandwritingOnSlate}
          onSolveMathProblem={handleSolveHandwrittenMath}
          ageBracket={ageBracket}
        />

        {/* Multi-day Saved Sessions & Work Resumption Modal */}
        <SavedSessionsModal
          isOpen={isSavedSessionsOpen}
          onClose={() => setIsSavedSessionsOpen(false)}
          activeDraft={activeDraft}
          savedSessions={savedSessions}
          dailyStats={dailyStats}
          onResumeSession={handleResumeSession}
          onSaveCurrentCheckpoint={handleSaveCurrentCheckpoint}
          onDeleteSession={handleDeleteSavedSession}
          currentTopic={topic}
          currentQuestion={activeQuestion}
          strokesCount={strokes.length}
        />

        {/* Mistake Bank & Error Correction Notebook Modal */}
        <MistakeBankModal
          isOpen={isMistakeBankOpen}
          onClose={() => setIsMistakeBankOpen(false)}
          mistakes={mistakeBank}
          onFixOnSlate={handleFixMistakeOnSlate}
          onClarifyMistake={(m) => handleClarifyMistake(m)}
          onAnimateSolution={handleStartAnimatedExplanation}
          onMarkFixed={handleMarkMistakeFixed}
          onDeleteMistake={handleDeleteMistake}
        />

        {/* Student Clarification Desk & Concept Deep-Dive Modal */}
        <AskClarifyModal
          isOpen={isAskClarifyOpen}
          onClose={() => setIsAskClarifyOpen(false)}
          topic={topic}
          activeQuestion={activeQuestion}
          studentProfile={studentProfile}
          ageBracket={ageBracket}
          initialQuery={clarifyInitialQuery}
          initialMistake={clarifyInitialMistake}
          onDrawClarificationOnSlate={handleDrawClarificationOnSlate}
        />

        {/* AI Animated Problem Explanation Launcher Modal */}
        <AnimatedExplanationModal
          isOpen={isAnimatedExplanationModalOpen}
          onClose={() => setIsAnimatedExplanationModalOpen(false)}
          activeQuestion={animatedProblemPrompt || activeQuestion}
          topic={topic}
          ageBracket={ageBracket}
          onSelectAgeBracket={handleSelectAgeBracket}
          mistakes={mistakeBank.map((m) => ({ id: m.id, question: m.question, mistakeSnippet: m.mistakeSnippet }))}
          onStartAnimatedExplanation={handleStartAnimatedExplanation}
          isLoading={isGeneratingAnimatedExplanation}
        />

        {/* AI Animated Problem Explanation Overlay Deck */}
        {animatedExplanationState?.isActive && (
          <AnimatedExplanationPlayer
            playerState={animatedExplanationState}
            onPlay={() => animatedExplanationRunnerRef.current.resume()}
            onPause={() => animatedExplanationRunnerRef.current.pause()}
            onReplay={() => animatedExplanationRunnerRef.current.replay()}
            onNextStep={() => animatedExplanationRunnerRef.current.nextStep()}
            onPrevStep={() => animatedExplanationRunnerRef.current.prevStep()}
            onJumpToStep={(stepIdx) => animatedExplanationRunnerRef.current.jumpToStep(stepIdx)}
            onSkipToEnd={() => animatedExplanationRunnerRef.current.skipToEnd()}
            onSetSpeed={(speed) => animatedExplanationRunnerRef.current.setSpeed(speed)}
            onToggleSpeech={() => animatedExplanationRunnerRef.current.toggleSpeech()}
            onClose={() => {
              animatedExplanationRunnerRef.current.cancel();
              setAnimatedExplanationState(null);
            }}
            onAskClarificationAboutStep={(step, problem) => {
              setClarifyInitialQuery(`Can you explain why in "${problem}", the step "${step.title}" works? (${step.spokenNarration})`);
              setIsAskClarifyOpen(true);
            }}
          />
        )}

        {/* Child Eye-Care Blue-Light Ambient Protection Shield */}
        {eyeCareSettings.enabled && (
          <div
            id="childEyeCareAmbientOverlay"
            className="fixed inset-0 pointer-events-none z-30 transition-all duration-500"
            style={{
              backgroundColor: getEyeCareOverlayColor(eyeCareSettings.warmthPercent),
              mixBlendMode: 'multiply',
            }}
          />
        )}

        {/* Slide-out Settings & Tools Drawer */}
        <SettingsSlideDrawer
          isOpen={isSettingsDrawerOpen}
          onClose={() => setIsSettingsDrawerOpen(false)}
          isCompactView={isCompactView}
          onToggleCompactView={handleToggleCompactView}
          topic={topic}
          setTopic={setTopic}
          onGenerateQuestions={() => handleGenerateQuestions()}
          isGeneratingQuestions={isGeneratingQuestions}
          onSelectSampleTopic={handleSelectSampleTopic}
          ageBracket={ageBracket}
          onSelectAgeBracket={handleSelectAgeBracket}
          questions={questions}
          activeQuestion={activeQuestion}
          setActiveQuestion={setActiveQuestion}
          adaptiveQuestions={adaptiveQuestions}
          onStampQuestionToSlate={handleStampQuestionToSlate}
          onPrevQuestion={handlePrevQuestion}
          onNextQuestion={handleNextQuestion}
          boardTheme={boardTheme}
          onOpenColorSettings={() => setIsColorSettingsOpen(true)}
          eyeCareSettings={eyeCareSettings}
          onOpenEyeCareModal={() => setIsEyeCareModalOpen(true)}
          onToggleEyeCare={() => handleUpdateEyeCareSettings({ ...eyeCareSettings, enabled: !eyeCareSettings.enabled })}
          isGridOn={isGridOn}
          onToggleGrid={handleToggleGrid}
          isSoundOn={isSoundOn}
          onToggleSound={handleToggleSound}
          onOpenLiveVoice={() => setIsLiveVoiceOpen(true)}
          studentProfile={studentProfile}
          onOpenAdaptiveTutor={() => setIsAdaptiveTutorOpen(true)}
          onOpenCurriculumGoal={() => setIsCurriculumModalOpen(true)}
          onOpenMistakeBank={() => setIsMistakeBankOpen(true)}
          pendingMistakesCount={mistakeBank.filter((m) => m.status === 'pending_fix').length}
          onOpenSavedSessions={() => setIsSavedSessionsOpen(true)}
          onOpenHandwritingIdentifier={() => handleOpenHandwritingIdentifier()}
          onOpenMathSolver={() => handleOpenMathSolver()}
          onOpenAnimatedExplanation={handleOpenAnimatedExplanationModal}
          onOpenAutoDraw={() => handleOpenAutoDraw()}
          onOpenQuickGuide={() => setIsGuideModalOpen(true)}
          onOpenAskClarify={() => {
            setClarifyInitialQuery('');
            setClarifyInitialMistake(null);
            setIsAskClarifyOpen(true);
          }}
          onOpenHardwareConnect={() => setIsHardwareModalOpen(true)}
          isHardwareConnected={hwState.status === 'connected'}
          onOpenHardwareBuildGuide={() => setIsHardwareBuildGuideOpen(true)}
          onOpenInstallModal={() => setIsInstallModalOpen(true)}
        />

        {/* Quick Guide & How to Use Slate Modal */}
        <QuickGuideModal
          isOpen={isGuideModalOpen}
          onClose={() => setIsGuideModalOpen(false)}
          onSelectSampleTopic={handleSelectSampleTopic}
        />

        {/* Upload Homework Photo or Worksheet Modal */}
        <QuestionUploadModal
          isOpen={isQuestionUploadOpen}
          onClose={() => setIsQuestionUploadOpen(false)}
          onSolveOnChalkboard={handleSolveScannedQuestionOnBoard}
          onSetActiveQuestion={(qText, qTopic) => {
            setActiveQuestion(qText);
            if (qTopic && qTopic !== topic) setTopic(qTopic);
            setQuestions((prev) => (prev.includes(qText) ? prev : [qText, ...prev]));
            showToast('Set question as active slate drill! Practice solving it on the board.', 'info', 3000);
          }}
          onScannedQuestionsLoaded={(list) => {
            setUploadedWorksheetQuestions(list);
            setActiveWorksheetIndex(0);
          }}
          ageBracket={ageBracket}
          currentTopic={topic}
        />

        {/* Collapsible Worksheet Questions Drawer */}
        <WorksheetQuestionsDrawer
          isOpen={isWorksheetDrawerOpen}
          onClose={() => setIsWorksheetDrawerOpen(false)}
          questions={uploadedWorksheetQuestions}
          activeIndex={activeWorksheetIndex}
          solvedQuestionIds={solvedWorksheetQuestionIds}
          onSelectQuestion={(index) => {
            const q = uploadedWorksheetQuestions[index];
            if (!q) return;
            setActiveWorksheetIndex(index);
            const formattedSteps = (q.stepByStepProcess || []).map((s, sIdx) => ({
              stepNumber: s.step_number || sIdx + 1,
              title: s.step_title || `Step ${sIdx + 1}`,
              expression: s.expression || '',
              explanation: s.explanation || '',
              intuitionRule: s.intuition_rule,
            }));
            handleSolveScannedQuestionOnBoard({
              questionText: q.questionText,
              topic: q.topic || topic,
              finalAnswer: q.finalAnswer,
              steps: formattedSteps,
              suggestedDiagram: q.suggestedDiagram,
              index: index,
            });
            setIsWorksheetDrawerOpen(false);
          }}
          onNextQuestion={handleNextQuestion}
          onPrevQuestion={handlePrevQuestion}
        />

        {/* Hardware Connection & Bridge Modal */}
        <HardwareConnectModal
          isOpen={isHardwareModalOpen}
          onClose={() => setIsHardwareModalOpen(false)}
          hwState={hwState}
          preferences={hwPrefs}
          onUpdatePreferences={handleUpdateHardwarePreferences}
          lastAutoDrawStrokes={lastAutoDrawStrokes}
          onNotify={(text, type = 'info') => showToast(text, type, 3000)}
          onOpenBuildGuide={() => setIsHardwareBuildGuideOpen(true)}
          onOpenTabletPadMode={() => {
            setTabletPadChannel(hwPrefs.channel);
            setIsTabletPadMode(true);
          }}
        />

        {/* Step-by-Step Hardware Build Guide (Interactive Video Walkthrough + WebM & PDF Export) */}
        <HardwareBuildGuideModal
          isOpen={isHardwareBuildGuideOpen}
          onClose={() => setIsHardwareBuildGuideOpen(false)}
          channel={hwPrefs.channel}
          onNotify={(text, type = 'info') => showToast(text, type, 3500)}
          onOpenHardwareConnect={() => setIsHardwareModalOpen(true)}
        />

        {/* Install on Android (PWA) & Build APK Guide */}
        <AndroidInstallModal
          isOpen={isInstallModalOpen}
          onClose={() => setIsInstallModalOpen(false)}
          channel={hwPrefs.channel}
          onNotify={(text, type = 'info') => showToast(text, type, 3500)}
        />

        {/* Slate User Authentication & Profile Modal */}
        <SlateAuthModal />
      </main>
      <OfflineIndicator />
    </div>
  );
}
