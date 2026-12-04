import React from 'react';
import {
  FileText,
  X,
  PlayCircle,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  ArrowRight,
  Layers,
  Sparkles,
  Award
} from 'lucide-react';
import { ScannedQuestionItem } from './QuestionUploadModal';

interface WorksheetQuestionsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  questions: ScannedQuestionItem[];
  activeIndex: number;
  solvedQuestionIds: string[];
  onSelectQuestion: (index: number) => void;
  onNextQuestion: () => void;
  onPrevQuestion: () => void;
}

export const WorksheetQuestionsDrawer: React.FC<WorksheetQuestionsDrawerProps> = ({
  isOpen,
  onClose,
  questions,
  activeIndex,
  solvedQuestionIds,
  onSelectQuestion,
  onNextQuestion,
  onPrevQuestion,
}) => {
  if (!isOpen || questions.length === 0) return null;

  const currentQ = questions[activeIndex] || questions[0];
  const progressPercent = Math.round(((solvedQuestionIds.length) / questions.length) * 100);

  return (
    <div 
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        id="worksheetQuestionsDrawer"
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
        className="w-full max-w-md sm:max-w-lg h-full bg-[#14231C] border-l border-[#F5F1E6]/20 shadow-2xl flex flex-col animate-in slide-in-from-right duration-200 text-[#F5F1E6]"
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-[#F5F1E6]/10 bg-[#1C2B24]/90 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-[#E8C468]/15 border border-[#E8C468]/30 text-[#E8C468]">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#F5F1E6] flex items-center gap-2">
                <span>Uploaded Worksheet</span>
                <span className="text-xs font-mono font-normal text-[#81D4FA] bg-[#81D4FA]/10 px-2 py-0.5 rounded">
                  {questions.length} Questions
                </span>
              </h2>
              <p className="text-xs text-[#F5F1E6]/60">
                Tap any question to view and chalk-solve with full steps
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#F5F1E6]/60 hover:text-[#F5F1E6] hover:bg-[#213A30] transition-colors"
            title="Close Drawer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Rapid Navigation & Progress Bar */}
        <div className="p-3 sm:px-5 sm:py-3 bg-[#182821] border-b border-[#F5F1E6]/10 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-[#E8C468]">
              Question {activeIndex + 1} of {questions.length}
            </span>
            <span className="text-[#F5F1E6]/40">·</span>
            <span className="text-[#8FBF8A] font-mono">
              {solvedQuestionIds.length} Solved ({progressPercent}%)
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={onPrevQuestion}
              disabled={activeIndex <= 0}
              className="p-1.5 rounded-lg bg-[#14231C] border border-[#F5F1E6]/15 hover:bg-[#213A30] disabled:opacity-30 disabled:pointer-events-none transition-colors"
              title="Previous Question"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={onNextQuestion}
              disabled={activeIndex >= questions.length - 1}
              className="px-2.5 py-1.5 rounded-lg bg-[#E8C468] text-[#182821] font-bold hover:bg-[#f0d182] disabled:opacity-30 disabled:pointer-events-none transition-all flex items-center gap-1"
              title="Next Question"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Progress Bar Line */}
        <div className="w-full bg-[#1C2B24] h-1.5 overflow-hidden">
          <div 
            className="h-full bg-[#8FBF8A] transition-all duration-300"
            style={{ width: `${Math.max(5, progressPercent)}%` }}
          />
        </div>

        {/* Question List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 scrollbar-thin">
          {questions.map((q, idx) => {
            const isActive = idx === activeIndex;
            const isSolved = solvedQuestionIds.includes(q.id);
            const difficultyColor =
              q.difficulty === 'easy'
                ? 'text-[#8FBF8A]'
                : q.difficulty === 'challenge'
                ? 'text-[#FF8A80]'
                : 'text-[#E8C468]';

            return (
              <div
                key={q.id || idx}
                onClick={() => onSelectQuestion(idx)}
                className={`p-3.5 rounded-2xl border transition-all cursor-pointer relative ${
                  isActive
                    ? 'bg-[#1C2B24] border-[#E8C468] shadow-lg ring-1 ring-[#E8C468]/50'
                    : isSolved
                    ? 'bg-[#182821]/80 border-[#8FBF8A]/30 hover:border-[#8FBF8A]/60'
                    : 'bg-[#182821]/50 border-[#F5F1E6]/10 hover:border-[#F5F1E6]/30'
                }`}
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="space-y-1 flex-1 min-w-0">
                    <div className="flex items-center gap-2 text-xs flex-wrap">
                      <span className="font-mono font-bold text-[#E8C468]">
                        {q.questionNumber || `Question ${idx + 1}`}
                      </span>
                      <span className="text-[#F5F1E6]/30">·</span>
                      <span className="text-[#81D4FA] font-medium truncate max-w-[140px]">
                        {q.topic || 'Math'}
                      </span>
                      <span className="text-[#F5F1E6]/30">·</span>
                      <span className={`capitalize font-mono text-[10px] ${difficultyColor}`}>
                        {q.difficulty}
                      </span>
                    </div>

                    <p className="text-xs sm:text-sm text-[#F5F1E6] leading-relaxed line-clamp-2">
                      {q.questionText}
                    </p>
                  </div>

                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    {isSolved ? (
                      <span className="flex items-center gap-1 text-[11px] font-bold text-[#8FBF8A] bg-[#8FBF8A]/10 px-2 py-0.5 rounded-full border border-[#8FBF8A]/30">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Solved</span>
                      </span>
                    ) : isActive ? (
                      <span className="flex items-center gap-1 text-[11px] font-bold text-[#E8C468] bg-[#E8C468]/15 px-2 py-0.5 rounded-full border border-[#E8C468]/30">
                        <Sparkles className="w-3.5 h-3.5 animate-spin" />
                        <span>Active</span>
                      </span>
                    ) : null}

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectQuestion(idx);
                      }}
                      className="px-2.5 py-1 rounded-xl bg-[#213A30] hover:bg-[#E8C468] text-[#E8C468] hover:text-[#182821] text-xs font-bold transition-all flex items-center gap-1 shadow-sm mt-1"
                    >
                      <span>Chalk Solve</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                {/* Steps count & final answer badge */}
                <div className="mt-2.5 pt-2 border-t border-[#F5F1E6]/10 flex items-center justify-between text-[11px] text-[#F5F1E6]/60">
                  <span className="flex items-center gap-1">
                    <Layers className="w-3 h-3 text-[#81D4FA]" />
                    <span>{q.stepByStepProcess?.length || 3} Detailed Steps</span>
                  </span>

                  <span className="font-mono text-[#8FBF8A] bg-[#8FBF8A]/10 px-2 py-0.5 rounded border border-[#8FBF8A]/20">
                    Ans: {q.finalAnswer}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-[#F5F1E6]/10 bg-[#1C2B24] flex items-center justify-between gap-3">
          <p className="text-[11px] text-[#F5F1E6]/50">
            Clicking "Next" on slate automatically moves to and solves the next problem
          </p>
          <button
            onClick={() => onSelectQuestion(activeIndex)}
            className="px-4 py-2 rounded-xl bg-[#E8C468] hover:bg-[#E8C468]/90 text-[#182821] font-bold text-xs shadow-lg flex items-center gap-1.5 shrink-0"
          >
            <PlayCircle className="w-4 h-4" />
            <span>Draw Current on Slate ✍️</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default WorksheetQuestionsDrawer;
