import { apiUrl } from '../utils/api';
import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Upload,
  Camera,
  X,
  FileText,
  Sparkles,
  ChevronRight,
  CheckCircle2,
  RefreshCw,
  HelpCircle,
  PlayCircle,
  FileCheck,
  AlertCircle,
  Layers,
  ArrowRight,
  Maximize2
} from 'lucide-react';

export interface ScannedQuestionItem {
  id: string;
  questionNumber: string;
  questionText: string;
  topic: string;
  difficulty: 'easy' | 'medium' | 'challenge';
  suggestedDiagram?: string;
  finalAnswer: string;
  stepByStepProcess: Array<{
    step_number: number;
    step_title: string;
    expression: string;
    explanation: string;
    intuition_rule?: string;
  }>;
}

interface QuestionUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSolveOnChalkboard: (questionData: {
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
  }) => void;
  onSetActiveQuestion: (questionText: string, topic: string) => void;
  onScannedQuestionsLoaded?: (questions: ScannedQuestionItem[]) => void;
  ageBracket: string;
  currentTopic?: string;
}

export const QuestionUploadModal: React.FC<QuestionUploadModalProps> = ({
  isOpen,
  onClose,
  onSolveOnChalkboard,
  onSetActiveQuestion,
  onScannedQuestionsLoaded,
  ageBracket,
  currentTopic = 'Mathematics',
}) => {
  const [activeTab, setActiveTab] = useState<'upload' | 'camera'>('upload');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileBase64, setFileBase64] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>('image/jpeg');

  // Camera state
  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [capturedPhotoUrl, setCapturedPhotoUrl] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Analysis state
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [scanSummary, setScanSummary] = useState<string | null>(null);
  const [scannedQuestions, setScannedQuestions] = useState<ScannedQuestionItem[]>([]);
  const [expandedQuestionId, setExpandedQuestionId] = useState<string | null>(null);

  // Stop camera when modal closes or switching tabs
  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsCameraActive(false);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      stopCameraStream();
      resetState();
    }
  }, [isOpen, stopCameraStream]);

  const resetState = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setFileBase64(null);
    setCapturedPhotoUrl(null);
    setScanError(null);
    setScanSummary(null);
    setScannedQuestions([]);
    setIsScanning(false);
  };

  // Start webcam
  const startCamera = async () => {
    setCameraError(null);
    setCapturedPhotoUrl(null);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Camera access is not supported in this browser.');
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'environment', // prefer back camera on tablets/phones
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setIsCameraActive(true);
    } catch (err: any) {
      console.warn('Camera stream error:', err);
      setCameraError(err.message || 'Could not access device camera. Please check camera permissions.');
      setIsCameraActive(false);
    }
  };

  // Capture snapshot from webcam
  const captureSnapshot = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);

    setCapturedPhotoUrl(dataUrl);
    setPreviewUrl(dataUrl);
    setFileBase64(dataUrl);
    setMimeType('image/jpeg');
    stopCameraStream();
  };

  // Handle file selection (drag & drop or input)
  const handleFileChange = (file: File) => {
    setScanError(null);
    setSelectedFile(file);
    setCapturedPhotoUrl(null);

    const isPdf = file.type === 'application/pdf' || file.name.endsWith('.pdf');
    setMimeType(isPdf ? 'application/pdf' : file.type || 'image/jpeg');

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      setFileBase64(result);
      if (!isPdf) {
        setPreviewUrl(result);
      } else {
        setPreviewUrl(null); // PDF icon shown instead of raw image preview
      }
    };
    reader.readAsDataURL(file);
  };

  // Call backend to analyze the document with Gemini multimodal
  const handleScanDocument = async () => {
    if (!fileBase64) return;
    setIsScanning(true);
    setScanError(null);

    try {
      const response = await fetch(apiUrl('/api/upload-question-document'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileBase64,
          mimeType,
          ageBracket,
          topic: currentTopic,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to analyze worksheet or photo.');
      }

      const data = await response.json();
      setScanSummary(data.detectedSummary || 'Document questions extracted successfully.');
      const list = data.questions || [];
      setScannedQuestions(list);

      if (list.length > 0) {
        setExpandedQuestionId(list[0].id);
        onScannedQuestionsLoaded?.(list);
      } else {
        setScanError('No distinct questions found. Please ensure the photo has clear readable text.');
      }
    } catch (err: any) {
      console.error('Scan error:', err);
      setScanError(err.message || 'Could not analyze document. Please try a clearer picture.');
    } finally {
      setIsScanning(false);
    }
  };

  // Execute drawing the solution onto the chalkboard
  const handleSelectToSolve = (q: ScannedQuestionItem, idx: number) => {
    const formattedSteps = (q.stepByStepProcess || []).map((s, sIdx) => ({
      stepNumber: s.step_number || sIdx + 1,
      title: s.step_title || `Step ${sIdx + 1}`,
      expression: s.expression || '',
      explanation: s.explanation || '',
      intuitionRule: s.intuition_rule,
    }));

    onSolveOnChalkboard({
      questionText: q.questionText,
      topic: q.topic || currentTopic,
      finalAnswer: q.finalAnswer,
      steps: formattedSteps,
      suggestedDiagram: q.suggestedDiagram,
      index: idx,
    });

    onClose();
  };

  // Stamp the question to practice it yourself
  const handleSetAsActive = (q: ScannedQuestionItem) => {
    onSetActiveQuestion(q.questionText, q.topic || currentTopic);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-md animate-in fade-in duration-200">
      <div
        className="relative flex flex-col w-full max-w-3xl max-h-[92vh] bg-[#14231C] border border-[#F5F1E6]/20 rounded-2xl shadow-2xl overflow-hidden text-[#F5F1E6]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#F5F1E6]/10 bg-[#1C2B24]/90">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-[#E8C468]/15 border border-[#E8C468]/30 text-[#E8C468]">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[#F5F1E6] flex items-center gap-2">
                <span>Upload Question Photo or Worksheet</span>
              </h2>
              <p className="text-xs text-[#F5F1E6]/60">
                Snap or upload homework problems • AI extracts questions and chalk-solves them step by step
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#F5F1E6]/60 hover:text-[#F5F1E6] hover:bg-[#213A30] transition-colors"
            title="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {/* Stage 1: Upload or Capture (When no questions extracted yet) */}
          {scannedQuestions.length === 0 && (
            <>
              {/* Capture Mode Tabs */}
              <div className="flex items-center gap-2 border-b border-[#F5F1E6]/10 pb-3">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('upload');
                    stopCameraStream();
                  }}
                  className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 transition-all ${
                    activeTab === 'upload'
                      ? 'bg-[#E8C468] text-[#182821] shadow-md shadow-[#E8C468]/20'
                      : 'text-[#F5F1E6]/70 hover:bg-[#1C2B24] hover:text-[#F5F1E6]'
                  }`}
                >
                  <Upload className="w-4 h-4" />
                  <span>Upload Image / PDF</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('camera');
                    startCamera();
                  }}
                  className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 transition-all ${
                    activeTab === 'camera'
                      ? 'bg-[#81D4FA] text-[#182821] shadow-md shadow-[#81D4FA]/20'
                      : 'text-[#F5F1E6]/70 hover:bg-[#1C2B24] hover:text-[#F5F1E6]'
                  }`}
                >
                  <Camera className="w-4 h-4" />
                  <span>Snap with Camera</span>
                </button>
              </div>

              {/* Tab 1: File Upload / Drag & Drop */}
              {activeTab === 'upload' && (
                <div className="space-y-4">
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                        handleFileChange(e.dataTransfer.files[0]);
                      }
                    }}
                    className={`relative flex flex-col items-center justify-center p-8 border-2 border-dashed rounded-2xl transition-all cursor-pointer ${
                      selectedFile
                        ? 'border-[#8FBF8A] bg-[#8FBF8A]/5'
                        : 'border-[#F5F1E6]/20 bg-[#1C2B24]/40 hover:border-[#E8C468]/60 hover:bg-[#1C2B24]/70'
                    }`}
                  >
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,application/pdf"
                      className="absolute inset-0 opacity-0 cursor-pointer"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          handleFileChange(e.target.files[0]);
                        }
                      }}
                    />

                    {previewUrl ? (
                      <div className="flex flex-col items-center gap-3">
                        <img
                          src={previewUrl}
                          alt="Uploaded worksheet preview"
                          className="max-h-56 max-w-full rounded-xl object-contain border border-[#F5F1E6]/20 shadow-md"
                        />
                        <div className="text-center">
                          <p className="text-xs font-semibold text-[#8FBF8A] flex items-center justify-center gap-1.5">
                            <CheckCircle2 className="w-4 h-4" />
                            <span>{selectedFile?.name || 'Photo captured'}</span>
                          </p>
                          <p className="text-[11px] text-[#F5F1E6]/50">
                            Tap to choose another file or take a new picture
                          </p>
                        </div>
                      </div>
                    ) : selectedFile ? (
                      <div className="flex flex-col items-center gap-3 text-center">
                        <div className="p-4 rounded-2xl bg-[#E8C468]/10 text-[#E8C468]">
                          <FileText className="w-10 h-10" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-[#F5F1E6]">{selectedFile.name}</p>
                          <p className="text-xs text-[#F5F1E6]/50">
                            {(selectedFile.size / 1024 / 1024).toFixed(2)} MB • {selectedFile.type || 'Document'}
                          </p>
                        </div>
                        <p className="text-xs text-[#8FBF8A]">Worksheet ready for AI scanning</p>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center text-center gap-3">
                        <div className="p-4 rounded-2xl bg-[#14231C] border border-[#F5F1E6]/10 text-[#E8C468]">
                          <Upload className="w-8 h-8" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-[#F5F1E6]">
                            Drop your homework photo or PDF worksheet here
                          </p>
                          <p className="text-xs text-[#F5F1E6]/60 mt-0.5">
                            or click to browse files from your computer or phone
                          </p>
                        </div>
                        <div className="flex items-center gap-3 text-[11px] text-[#F5F1E6]/40">
                          <span>PNG, JPG, WebP</span>
                          <span>•</span>
                          <span>PDF Worksheets</span>
                          <span>•</span>
                          <span>Up to 25 MB</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Tab 2: Live Camera Snapshot */}
              {activeTab === 'camera' && (
                <div className="space-y-4">
                  {capturedPhotoUrl ? (
                    <div className="flex flex-col items-center gap-3">
                      <div className="relative rounded-2xl overflow-hidden border border-[#81D4FA]/40 shadow-xl max-h-72">
                        <img
                          src={capturedPhotoUrl}
                          alt="Captured snapshot"
                          className="w-full h-full object-contain"
                        />
                        <div className="absolute top-2 right-2 px-2.5 py-1 rounded-lg bg-black/70 backdrop-blur-sm text-[11px] font-bold text-[#81D4FA] border border-[#81D4FA]/30">
                          Snapshot Captured
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setCapturedPhotoUrl(null);
                            setFileBase64(null);
                            startCamera();
                          }}
                          className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#1C2B24] border border-[#F5F1E6]/20 hover:bg-[#213A30] text-[#F5F1E6] flex items-center gap-1.5 transition-colors"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>Retake Photo</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="relative rounded-2xl overflow-hidden bg-black/60 border border-[#F5F1E6]/15 flex flex-col items-center justify-center min-h-[280px]">
                      {cameraError ? (
                        <div className="p-6 text-center space-y-3">
                          <AlertCircle className="w-8 h-8 text-[#FF8A80] mx-auto" />
                          <p className="text-xs text-[#FF8A80] max-w-sm">{cameraError}</p>
                          <button
                            type="button"
                            onClick={startCamera}
                            className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#1C2B24] border border-[#F5F1E6]/20 text-[#F5F1E6] hover:bg-[#213A30]"
                          >
                            Retry Camera
                          </button>
                        </div>
                      ) : (
                        <>
                          <video
                            ref={videoRef}
                            autoPlay
                            playsInline
                            muted
                            className="w-full max-h-[340px] object-contain rounded-xl"
                          />

                          {/* Live Viewfinder Alignment Frame */}
                          <div className="absolute inset-8 border border-dashed border-[#81D4FA]/50 rounded-xl pointer-events-none flex flex-col justify-between p-3">
                            <span className="text-[10px] font-mono text-[#81D4FA] bg-[#14231C]/80 px-2 py-0.5 rounded self-start">
                              ALIGN QUESTION IN FRAME
                            </span>
                            <span className="text-[10px] text-center text-white/70 bg-black/40 px-2 py-1 rounded backdrop-blur-xs self-center">
                              Hold steady & ensure bright lighting
                            </span>
                          </div>

                          {/* Shutter Button */}
                          <div className="absolute bottom-4 inset-x-0 flex justify-center">
                            <button
                              type="button"
                              onClick={captureSnapshot}
                              disabled={!isCameraActive}
                              className="px-5 py-2.5 rounded-full bg-[#81D4FA] text-[#14231C] font-bold text-xs shadow-2xl flex items-center gap-2 hover:scale-105 active:scale-95 transition-all disabled:opacity-50"
                            >
                              <Camera className="w-4 h-4" />
                              <span>Take Picture</span>
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Error Banner */}
              {scanError && (
                <div className="p-3.5 rounded-xl bg-[#E2725B]/15 border border-[#E2725B]/40 text-[#FF8A80] text-xs flex items-center gap-2 animate-in fade-in">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{scanError}</span>
                </div>
              )}

              {/* Action Button: Scan Document */}
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-[#F5F1E6]/70 hover:bg-[#1C2B24] transition-colors"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={handleScanDocument}
                  disabled={!fileBase64 || isScanning}
                  className="px-5 py-2.5 rounded-xl bg-[#E8C468] hover:bg-[#E8C468]/90 text-[#182821] font-bold text-xs shadow-lg shadow-[#E8C468]/20 flex items-center gap-2 transition-all disabled:opacity-40 disabled:pointer-events-none"
                >
                  {isScanning ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin text-[#182821]" />
                      <span>Scanning Homework with AI Vision…</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 text-[#182821]" />
                      <span>Extract & Chalk Solve Questions</span>
                    </>
                  )}
                </button>
              </div>
            </>
          )}

          {/* Stage 2: Detected Questions List & Interactive Selector */}
          {scannedQuestions.length > 0 && (
            <div className="space-y-4 animate-in fade-in duration-200">
              {/* Summary Banner */}
              <div className="flex items-center justify-between p-3.5 rounded-xl bg-[#1C2B24] border border-[#8FBF8A]/30">
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 rounded-lg bg-[#8FBF8A]/20 text-[#8FBF8A]">
                    <FileCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-xs sm:text-sm font-bold text-[#F5F1E6]">
                      {scanSummary || `Found ${scannedQuestions.length} Problem(s)`}
                    </h3>
                    <p className="text-[11px] text-[#F5F1E6]/60">
                      Choose which question to animate and chalk solve on your slate
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={resetState}
                  className="text-xs text-[#E8C468] hover:underline flex items-center gap-1 font-semibold"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Scan Another Sheet</span>
                </button>
              </div>

              {/* Questions List */}
              <div className="space-y-3">
                {scannedQuestions.map((q, idx) => {
                  const isExpanded = expandedQuestionId === q.id;
                  const difficultyColor =
                    q.difficulty === 'easy'
                      ? 'text-[#8FBF8A]'
                      : q.difficulty === 'challenge'
                      ? 'text-[#FF8A80]'
                      : 'text-[#E8C468]';

                  return (
                    <div
                      key={q.id || idx}
                      className={`rounded-2xl border transition-all overflow-hidden ${
                        isExpanded
                          ? 'bg-[#1C2B24] border-[#E8C468]/50 shadow-xl'
                          : 'bg-[#182821]/80 border-[#F5F1E6]/10 hover:border-[#F5F1E6]/30'
                      }`}
                    >
                      {/* Question Card Header */}
                      <div
                        onClick={() => setExpandedQuestionId(isExpanded ? null : q.id)}
                        className="p-4 flex items-start justify-between gap-3 cursor-pointer select-none"
                      >
                        <div className="space-y-1.5 flex-1">
                          <div className="flex items-center gap-2 text-xs">
                            <span className="font-bold text-[#E8C468] uppercase font-mono">
                              {q.questionNumber || `Question ${idx + 1}`}
                            </span>
                            <span className="text-[#F5F1E6]/30">·</span>
                            <span className="text-[#81D4FA] font-medium">{q.topic || currentTopic}</span>
                            <span className="text-[#F5F1E6]/30">·</span>
                            <span className={`capitalize font-mono text-[10px] ${difficultyColor}`}>
                              {q.difficulty}
                            </span>
                          </div>

                          <p className="text-sm font-medium text-[#F5F1E6] leading-relaxed">
                            {q.questionText}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0 pt-0.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSelectToSolve(q, idx);
                            }}
                            className="px-3.5 py-1.5 rounded-xl bg-[#E8C468] hover:bg-[#E8C468]/90 text-[#182821] font-bold text-xs shadow-md flex items-center gap-1.5 transition-all"
                          >
                            <span>Chalk Solve</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Expanded Step-by-Step Chalk Solution Preview */}
                      {isExpanded && (
                        <div className="px-4 pb-4 pt-1 border-t border-[#F5F1E6]/10 space-y-3 bg-[#14231C]/60 animate-in fade-in">
                          <div className="flex items-center justify-between text-xs font-semibold text-[#8FBF8A]">
                            <span>Chalkboard Process & Solution Breakdown:</span>
                            <span className="font-mono bg-[#8FBF8A]/10 border border-[#8FBF8A]/30 px-2 py-0.5 rounded text-[#8FBF8A]">
                              Final Answer: {q.finalAnswer}
                            </span>
                          </div>

                          <div className="space-y-2">
                            {q.stepByStepProcess.map((step, sIdx) => (
                              <div
                                key={sIdx}
                                className="p-2.5 rounded-xl bg-[#1C2B24] border border-[#F5F1E6]/10 text-xs space-y-1"
                              >
                                <div className="flex items-center justify-between font-semibold">
                                  <span className="text-[#E8C468]">
                                    Step {step.step_number || sIdx + 1}: {step.step_title}
                                  </span>
                                  {step.expression && (
                                    <span className="font-mono text-[#81D4FA] bg-[#81D4FA]/10 px-2 py-0.5 rounded">
                                      {step.expression}
                                    </span>
                                  )}
                                </div>
                                <p className="text-[#F5F1E6]/70 text-[11px] leading-relaxed">
                                  {step.explanation}
                                </p>
                              </div>
                            ))}
                          </div>

                          {/* Action Row */}
                          <div className="flex items-center justify-between pt-2">
                            <button
                              type="button"
                              onClick={() => handleSetAsActive(q)}
                              className="px-3 py-1.5 rounded-xl bg-[#1C2B24] border border-[#F5F1E6]/20 hover:bg-[#213A30] text-[#F5F1E6] text-xs font-medium transition-colors"
                            >
                              Set as Board Drill to Try First
                            </button>

                            <button
                              type="button"
                              onClick={() => handleSelectToSolve(q, idx)}
                              className="px-4 py-2 rounded-xl bg-[#E8C468] hover:bg-[#E8C468]/90 text-[#182821] font-bold text-xs shadow-lg flex items-center gap-1.5 transition-all"
                            >
                              <PlayCircle className="w-4 h-4" />
                              <span>Draw Step-by-Step on Chalkboard ✍️</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
export default QuestionUploadModal;
