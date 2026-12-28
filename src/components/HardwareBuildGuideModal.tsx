import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  X,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  Volume2,
  VolumeX,
  Download,
  FileText,
  Film,
  Copy,
  Check,
  AlertCircle,
  Wrench,
  Code2,
  Cpu,
} from 'lucide-react';
import {
  FULL_ESP32_SKETCH,
  HARDWARE_BOM_ITEMS,
  HARDWARE_BUILD_STEPS,
  HARDWARE_WIRING_TABLE,
  TROUBLESHOOTING_TIPS,
} from '../data/hardwareBuildGuide';
import { exportHardwareGuidePdf } from '../utils/hardwarePdfExporter';
import {
  canExportVideoInBrowser,
  exportHardwareTutorialVideo,
  triggerBlobDownload,
} from '../utils/hardwareVideoExporter';
import { getDefaultRelayWsUrl } from '../services/hardwareService';

interface HardwareBuildGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  channel?: string;
  onNotify?: (text: string, type?: 'info' | 'success' | 'error') => void;
  onOpenHardwareConnect?: () => void;
}

type GuideTab = 'video' | 'parts' | 'code';

export default function HardwareBuildGuideModal({
  isOpen,
  onClose,
  channel = 'slate-1',
  onNotify,
  onOpenHardwareConnect,
}: HardwareBuildGuideModalProps) {
  const [activeTab, setActiveTab] = useState<GuideTab>('video');
  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [stepProgress, setStepProgress] = useState(0); // 0..1 within current step
  const [imgFailedMap, setImgFailedMap] = useState<Record<number, boolean>>({});

  // Exports
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isExportingVideo, setIsExportingVideo] = useState(false);
  const [videoProgress, setVideoProgress] = useState<{ percent: number; label: string } | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const exportAbortRef = useRef<AbortController | null>(null);
  const timerRef = useRef<number | null>(null);
  const lastTickRef = useRef<number>(0);

  const relayUrl = getDefaultRelayWsUrl(channel);
  const currentStep = HARDWARE_BUILD_STEPS[stepIndex] || HARDWARE_BUILD_STEPS[0];

  const stopSpeech = useCallback(() => {
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } catch {}
  }, []);

  const speakStep = useCallback(
    (idx: number) => {
      if (!voiceEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      stopSpeech();
      const step = HARDWARE_BUILD_STEPS[idx];
      if (!step) return;
      const utt = new SpeechSynthesisUtterance(step.narration);
      utt.rate = 0.98;
      utt.pitch = 1.0;
      window.speechSynthesis.speak(utt);
    },
    [voiceEnabled, stopSpeech]
  );

  // Stop playback/speech when closing modal
  useEffect(() => {
    if (!isOpen) {
      setIsPlaying(false);
      stopSpeech();
      if (exportAbortRef.current) {
        exportAbortRef.current.abort();
        exportAbortRef.current = null;
      }
    }
  }, [isOpen, stopSpeech]);

  // Escape key handler
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  // Auto-advance interactive video timeline when playing
  useEffect(() => {
    if (!isOpen || !isPlaying || activeTab !== 'video') {
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    lastTickRef.current = performance.now();
    const durationMs = currentStep.slideDurationSec * 1000;

    timerRef.current = window.setInterval(() => {
      const now = performance.now();
      const dt = now - lastTickRef.current;
      lastTickRef.current = now;

      setStepProgress((prev) => {
        const next = prev + dt / durationMs;
        if (next >= 1) {
          if (stepIndex < HARDWARE_BUILD_STEPS.length - 1) {
            const newIdx = stepIndex + 1;
            setStepIndex(newIdx);
            speakStep(newIdx);
            return 0;
          } else {
            setIsPlaying(false);
            stopSpeech();
            return 1;
          }
        }
        return next;
      });
    }, 80);

    return () => {
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [isOpen, isPlaying, activeTab, stepIndex, currentStep.slideDurationSec, speakStep, stopSpeech]);

  if (!isOpen) return null;

  const pythonBridgeCode = `# Raspberry Pi / Python Wi-Fi Bridge for AI Slate
# pip install websocket-client
import json, time, websocket

WS_URL = "${relayUrl}"
ws = websocket.create_connection(WS_URL)
ws.send(json.dumps({"type": "hello", "device": "RPi-Slate-Bridge"}))

# Send physical button actions: check | clear | undo | next | prev | voice
ws.send(json.dumps({"type": "button", "action": "check"}))

# Stream drawing points (scaled via Connect Hardware -> Calibration)
ws.send(json.dumps({"type": "stroke_start", "color": "#E8C468"}))
for x in range(100, 500, 25):
    ws.send(json.dumps({"type": "point", "x": x, "y": 240, "penDown": True}))
    time.sleep(0.02)
ws.send(json.dumps({"type": "stroke_end"}))`;

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      stopSpeech();
    } else {
      const resetNeeded = stepIndex === HARDWARE_BUILD_STEPS.length - 1 && stepProgress >= 0.99;
      if (resetNeeded) {
        setStepIndex(0);
        setStepProgress(0);
        speakStep(0);
      } else {
        speakStep(stepIndex);
      }
      setIsPlaying(true);
    }
  };

  const handleJumpStep = (idx: number) => {
    const clamped = Math.max(0, Math.min(HARDWARE_BUILD_STEPS.length - 1, idx));
    setStepIndex(clamped);
    setStepProgress(0);
    if (isPlaying) speakStep(clamped);
    else stopSpeech();
  };

  const handleRestart = () => {
    setStepIndex(0);
    setStepProgress(0);
    setIsPlaying(true);
    speakStep(0);
  };

  const handleToggleVoice = () => {
    const next = !voiceEnabled;
    setVoiceEnabled(next);
    if (!next) stopSpeech();
    else if (isPlaying) speakStep(stepIndex);
  };

  const handleDownloadPdf = async () => {
    if (isExportingPdf) return;
    setExportError(null);
    setIsExportingPdf(true);
    try {
      await exportHardwareGuidePdf(relayUrl);
      onNotify?.('Hardware build manual downloaded as PDF.', 'success');
    } catch (err: any) {
      setExportError(err?.message || 'Could not generate PDF manual.');
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleExportVideo = async () => {
    if (isExportingVideo) return;
    if (!canExportVideoInBrowser()) {
      setExportError('Video export requires Chrome or Edge on desktop.');
      return;
    }
    setExportError(null);
    setIsExportingVideo(true);
    setIsPlaying(false);
    stopSpeech();
    setVideoProgress({ percent: 0, label: 'Preparing frames...' });

    const controller = new AbortController();
    exportAbortRef.current = controller;

    try {
      const blob = await exportHardwareTutorialVideo({
        signal: controller.signal,
        onProgress: (percent, label) => setVideoProgress({ percent, label }),
      });
      triggerBlobDownload(blob, 'slate-hardware-build-guide.webm');
      onNotify?.('Hardware tutorial video downloaded (.webm).', 'success');
    } catch (err: any) {
      if (err?.message !== 'Video export canceled.') {
        setExportError(err?.message || 'Video export failed.');
      }
    } finally {
      setIsExportingVideo(false);
      setVideoProgress(null);
      exportAbortRef.current = null;
    }
  };

  const handleCopy = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1800);
    } catch {
      onNotify?.('Select the text and copy manually.', 'error');
    }
  };

  const totalSteps = HARDWARE_BUILD_STEPS.length;
  const overallProgressPct = Math.round(((stepIndex + stepProgress) / totalSteps) * 100);

  return (
    <div
      id="hardwareBuildGuideBackdrop"
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-5 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Hardware Build Guide"
        className="w-full max-w-6xl max-h-[92vh] bg-[#14231C] border border-[#F5F1E6]/15 rounded-2xl shadow-2xl text-[#F5F1E6] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="px-5 py-3.5 bg-[#182821] border-b border-[#F5F1E6]/10 flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-bold tracking-tight text-[#F5F1E6] whitespace-nowrap truncate">
              Hardware Build Guide
            </h2>
            <p className="text-xs text-[#F5F1E6]/60 mt-0.5 whitespace-nowrap truncate">
              6 steps · ESP32, buttons, LED &amp; stylus · 30–45 min · ~$18–$28 core parts
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              id="guideDownloadPdfBtn"
              type="button"
              onClick={handleDownloadPdf}
              disabled={isExportingPdf}
              className="px-3.5 py-2 rounded-lg bg-[#E8C468] hover:bg-[#f0d182] text-[#182821] text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>{isExportingPdf ? 'Building PDF…' : 'Download PDF'}</span>
            </button>

            <button
              id="guideDownloadVideoBtn"
              type="button"
              onClick={isExportingVideo ? () => exportAbortRef.current?.abort() : handleExportVideo}
              className="px-3.5 py-2 rounded-lg bg-[#213A30] hover:bg-[#2A473B] text-[#81D4FA] border border-[#81D4FA]/30 text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <Film className="w-3.5 h-3.5" />
              <span>{isExportingVideo ? 'Cancel Video' : 'Download Video'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close build guide"
              className="p-2 rounded-lg text-[#F5F1E6]/60 hover:text-[#F5F1E6] hover:bg-[#213A30] transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs & Export Progress Strip */}
        <div className="px-5 py-2.5 bg-[#16261F] border-b border-[#F5F1E6]/10 flex items-center justify-between gap-4 shrink-0 overflow-x-auto">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#111D17] shrink-0">
            {[
              { id: 'video' as GuideTab, label: 'Video Walkthrough', icon: Play },
              { id: 'parts' as GuideTab, label: 'Parts & Wiring', icon: Wrench },
              { id: 'code' as GuideTab, label: 'Firmware & Code', icon: Code2 },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    if (tab.id !== 'video') {
                      setIsPlaying(false);
                      stopSpeech();
                    }
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#2A473B] text-[#F5F1E6] shadow-sm'
                      : 'text-[#F5F1E6]/65 hover:text-[#F5F1E6]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {onOpenHardwareConnect && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenHardwareConnect();
              }}
              className="text-xs font-semibold text-[#8FBF8A] hover:underline whitespace-nowrap shrink-0"
            >
              Open Connect Hardware
            </button>
          )}
        </div>

        {/* Export Status / Errors */}
        {(exportError || videoProgress) && (
          <div className="px-5 py-2.5 border-b border-[#F5F1E6]/10 bg-[#182821] shrink-0">
            {exportError && (
              <div className="flex items-center gap-2 text-xs text-[#FF8A80]">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{exportError}</span>
              </div>
            )}
            {videoProgress && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#81D4FA] font-medium">
                    Rendering HD video (.webm) · {videoProgress.label}
                  </span>
                  <span className="font-mono tabular-nums text-[#E8C468] font-bold">
                    {videoProgress.percent}%
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[#111D17] overflow-hidden">
                  <div
                    className="h-full bg-[#81D4FA] transition-all duration-150"
                    style={{ width: `${videoProgress.percent}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Main Body */}
        <div className="flex-1 overflow-y-auto scrollbar-thin">
          {activeTab === 'video' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-0">
              {/* Left Zone: Interactive 16:9 Video Stage */}
              <div className="lg:col-span-8 p-5 flex flex-col gap-4 border-b lg:border-b-0 lg:border-r border-[#F5F1E6]/10">
                <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-[#0E1813] border border-[#F5F1E6]/10">
                  {imgFailedMap[currentStep.number] ? (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#182821] to-[#111D17] text-[#F5F1E6]/60 gap-2">
                      <Cpu className="w-10 h-10 text-[#E8C468]" />
                      <span className="text-sm font-semibold">{currentStep.title}</span>
                    </div>
                  ) : (
                    <img
                      key={currentStep.number}
                      src={currentStep.image}
                      alt={currentStep.imageAlt}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setImgFailedMap((prev) => ({ ...prev, [currentStep.number]: true }))
                      }
                      className={`w-full h-full object-cover transition-transform duration-1000 ease-out ${
                        isPlaying ? 'scale-105' : 'scale-100'
                      }`}
                    />
                  )}

                  {/* Measured bottom scrim for >= 4.5:1 text contrast */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent pointer-events-none" />

                  {/* Top chapter readout */}
                  <div className="absolute top-3.5 left-4 right-4 flex items-center justify-between text-xs font-medium text-[#F5F1E6]/90">
                    <span className="text-[#E8C468] font-bold">
                      Step {currentStep.number} of {totalSteps}
                    </span>
                    <span className="font-mono tabular-nums text-[#F5F1E6]/80">
                      {currentStep.durationLabel}
                    </span>
                  </div>

                  {/* Subtitle / Step Caption */}
                  <div className="absolute bottom-5 left-4 right-4 space-y-1.5">
                    <h3 className="text-xl sm:text-2xl font-bold text-[#F5F1E6] leading-tight">
                      {currentStep.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#F5F1E6]/85 leading-relaxed max-w-2xl">
                      {currentStep.summary}
                    </p>
                  </div>

                  {/* Scrubber bar */}
                  <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-black/50">
                    <div
                      className="h-full bg-[#E8C468] transition-all duration-100"
                      style={{ width: `${overallProgressPct}%` }}
                    />
                  </div>
                </div>

                {/* Video Playback Controls */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleJumpStep(stepIndex - 1)}
                      disabled={stepIndex === 0}
                      aria-label="Previous step"
                      className="p-2 rounded-lg bg-[#1C2B24] hover:bg-[#2A473B] text-[#F5F1E6] disabled:opacity-35 transition-colors"
                    >
                      <SkipBack className="w-4 h-4" />
                    </button>

                    <button
                      id="guidePlayPauseBtn"
                      type="button"
                      onClick={handleTogglePlay}
                      className="px-4 py-2 rounded-lg bg-[#E8C468] hover:bg-[#f0d182] text-[#182821] text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                    >
                      {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                      <span>{isPlaying ? 'Pause' : 'Play Walkthrough'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleJumpStep(stepIndex + 1)}
                      disabled={stepIndex === totalSteps - 1}
                      aria-label="Next step"
                      className="p-2 rounded-lg bg-[#1C2B24] hover:bg-[#2A473B] text-[#F5F1E6] disabled:opacity-35 transition-colors"
                    >
                      <SkipForward className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={handleRestart}
                      aria-label="Restart walkthrough"
                      className="p-2 rounded-lg bg-[#1C2B24] hover:bg-[#2A473B] text-[#F5F1E6]/80 transition-colors"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={handleToggleVoice}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                        voiceEnabled
                          ? 'bg-[#213A30] text-[#8FBF8A]'
                          : 'bg-[#1C2B24] text-[#F5F1E6]/60'
                      }`}
                    >
                      {voiceEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                      <span>{voiceEnabled ? 'Voiceover On' : 'Voiceover Off'}</span>
                    </button>

                    <span className="text-xs font-mono tabular-nums text-[#F5F1E6]/55">
                      {overallProgressPct}%
                    </span>
                  </div>
                </div>

                {/* Current Step Checklist & Practical Note */}
                <div className="pt-3 border-t border-[#F5F1E6]/10 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold text-[#E8C468]">Step Checklist</h4>
                    <ul className="space-y-1.5 text-xs text-[#F5F1E6]/85 leading-relaxed">
                      {currentStep.checklist.map((item, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="text-[#8FBF8A] font-mono mt-0.5">{i + 1}.</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#182821] border border-[#F5F1E6]/10 flex flex-col justify-between gap-2">
                    <div className="space-y-1">
                      <h4 className="text-xs font-bold text-[#8FBF8A]">Builder Note</h4>
                      <p className="text-xs text-[#F5F1E6]/80 leading-relaxed">
                        {currentStep.callout}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 pt-2 border-t border-[#F5F1E6]/10">
                      <button
                        type="button"
                        onClick={handleExportVideo}
                        disabled={isExportingVideo}
                        className="text-xs font-semibold text-[#81D4FA] hover:underline flex items-center gap-1 whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Save .webm Video</span>
                      </button>
                      <span className="text-[#F5F1E6]/25">·</span>
                      <button
                        type="button"
                        onClick={handleDownloadPdf}
                        disabled={isExportingPdf}
                        className="text-xs font-semibold text-[#E8C468] hover:underline flex items-center gap-1 whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Save 7-Page PDF</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Zone: Step Chapter List */}
              <div className="lg:col-span-4 p-4 flex flex-col gap-1.5 bg-[#122019]">
                <div className="px-2 pb-2 text-xs font-bold text-[#F5F1E6]/70">
                  Chapters
                </div>
                {HARDWARE_BUILD_STEPS.map((step, idx) => {
                  const active = idx === stepIndex;
                  return (
                    <button
                      key={step.number}
                      type="button"
                      onClick={() => handleJumpStep(idx)}
                      className={`w-full text-left p-2.5 rounded-xl flex items-start gap-3 transition-colors ${
                        active
                          ? 'bg-[#213A30] text-[#F5F1E6] border border-[#E8C468]/40'
                          : 'hover:bg-[#1C2B24] text-[#F5F1E6]/75 border border-transparent'
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-md font-mono tabular-nums text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                          active
                            ? 'bg-[#E8C468] text-[#182821]'
                            : 'bg-[#182821] text-[#F5F1E6]/65'
                        }`}
                      >
                        {step.number}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold leading-snug">{step.title}</div>
                        <div className="text-[11px] font-mono tabular-nums text-[#F5F1E6]/45 mt-0.5">
                          {step.durationLabel}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'parts' && (
            <div className="p-5 space-y-6">
              {/* DIY Option: Old Android Tablet + Homemade Hardware */}
              <section className="p-4 rounded-xl bg-[#182821] border border-[#8FBF8A]/35 space-y-3">
                <div>
                  <h3 className="text-base font-bold text-[#8FBF8A]">
                    Combine Your Old Android Tablet + DIY Build
                  </h3>
                  <p className="text-xs text-[#F5F1E6]/75 mt-1 leading-relaxed">
                    Use your old Android tablet as the wireless drawing surface while building your own physical controller and desk stand from low-cost parts.
                  </p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 rounded-lg bg-[#14231C] border border-[#F5F1E6]/10 space-y-1">
                    <div className="font-bold text-[#E8C468]">1. DIY Angled Stand</div>
                    <p className="text-[#F5F1E6]/75 leading-relaxed">
                      Cut a 25° triangle stand from corrugated cardboard or plywood with a lip at the bottom so the tablet never slides while drawing.
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-[#14231C] border border-[#F5F1E6]/10 space-y-1">
                    <div className="font-bold text-[#E8C468]">2. DIY Capacitive Stylus</div>
                    <p className="text-[#F5F1E6]/75 leading-relaxed">
                      Wrap aluminum foil tightly down a pencil shaft to a slightly damp cotton-swab tip secured with tape. Your hand contact completes the circuit.
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-[#14231C] border border-[#F5F1E6]/10 space-y-1">
                    <div className="font-bold text-[#E8C468]">3. DIY Button Bar (Below)</div>
                    <p className="text-[#F5F1E6]/75 leading-relaxed">
                      Pair the tablet with the ESP32 4-button box below on the same relay channel—draw on the tablet and slam physical buttons beside it.
                    </p>
                  </div>
                </div>
              </section>

              {/* Bill of Materials */}
              <section className="space-y-2.5">
                <h3 className="text-base font-bold text-[#E8C468]">Bill of Materials (Parts List)</h3>
                <div className="overflow-x-auto rounded-xl border border-[#F5F1E6]/10">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#182821] text-[#F5F1E6]/70 border-b border-[#F5F1E6]/10">
                        <th className="py-2.5 px-3 font-semibold">Component</th>
                        <th className="py-2.5 px-3 font-semibold">Qty</th>
                        <th className="py-2.5 px-3 font-semibold">Specification</th>
                        <th className="py-2.5 px-3 font-semibold">Est. Cost</th>
                        <th className="py-2.5 px-3 font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {HARDWARE_BOM_ITEMS.map((item, i) => (
                        <tr
                          key={item.item}
                          className={i % 2 === 1 ? 'bg-[#182821]/40 border-b border-[#F5F1E6]/5' : 'border-b border-[#F5F1E6]/5'}
                        >
                          <td className="py-2.5 px-3 font-semibold text-[#F5F1E6]">{item.item}</td>
                          <td className="py-2.5 px-3 font-mono tabular-nums text-[#F5F1E6]/80">{item.qty}</td>
                          <td className="py-2.5 px-3 text-[#F5F1E6]/75">{item.spec}</td>
                          <td className="py-2.5 px-3 font-mono tabular-nums text-[#E8C468]">{item.approxCost}</td>
                          <td className="py-2.5 px-3 text-[#F5F1E6]/70">
                            {item.required ? 'Required' : 'Optional'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* ESP32 Wiring Pinout Table */}
              <section className="space-y-2.5">
                <h3 className="text-base font-bold text-[#81D4FA]">ESP32 Wiring &amp; Pinout Table</h3>
                <div className="overflow-x-auto rounded-xl border border-[#F5F1E6]/10">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#182821] text-[#F5F1E6]/70 border-b border-[#F5F1E6]/10">
                        <th className="py-2.5 px-3 font-semibold">Component</th>
                        <th className="py-2.5 px-3 font-semibold">Part Pin</th>
                        <th className="py-2.5 px-3 font-semibold">ESP32 Pin</th>
                        <th className="py-2.5 px-3 font-semibold">Wire Color</th>
                        <th className="py-2.5 px-3 font-semibold">Function</th>
                      </tr>
                    </thead>
                    <tbody>
                      {HARDWARE_WIRING_TABLE.map((row, i) => (
                        <tr
                          key={`${row.component}-${row.esp32Pin}`}
                          className={i % 2 === 1 ? 'bg-[#182821]/40 border-b border-[#F5F1E6]/5' : 'border-b border-[#F5F1E6]/5'}
                        >
                          <td className="py-2.5 px-3 font-semibold text-[#F5F1E6]">{row.component}</td>
                          <td className="py-2.5 px-3 text-[#F5F1E6]/75">{row.componentPin}</td>
                          <td className="py-2.5 px-3 font-mono font-bold text-[#81D4FA]">{row.esp32Pin}</td>
                          <td className="py-2.5 px-3 text-[#8FBF8A]">{row.wireColor}</td>
                          <td className="py-2.5 px-3 text-[#F5F1E6]/75">{row.purpose}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Troubleshooting */}
              <section className="space-y-2.5">
                <h3 className="text-base font-bold text-[#F5F1E6]">Troubleshooting Checklist</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {TROUBLESHOOTING_TIPS.map((tip) => (
                    <div
                      key={tip.issue}
                      className="p-3.5 rounded-xl bg-[#182821] border border-[#F5F1E6]/10 space-y-1"
                    >
                      <div className="text-xs font-bold text-[#E8C468]">{tip.issue}</div>
                      <p className="text-xs text-[#F5F1E6]/75 leading-relaxed">{tip.fix}</p>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {activeTab === 'code' && (
            <div className="p-5 space-y-5">
              <div className="p-4 rounded-xl bg-[#0F1914] border border-[#F5F1E6]/10 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[#E8C468]">
                      Full ESP32 / Arduino Sketch (4 Buttons + Status LED)
                    </h3>
                    <p className="text-xs text-[#F5F1E6]/55">
                      Upload via Arduino IDE at 115200 baud
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(FULL_ESP32_SKETCH, 'esp32')}
                    className="px-3 py-1.5 rounded-lg bg-[#213A30] hover:bg-[#2A473B] text-xs font-semibold text-[#F5F1E6] flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    {copiedId === 'esp32' ? <Check className="w-3.5 h-3.5 text-[#8FBF8A]" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedId === 'esp32' ? 'Copied' : 'Copy Sketch'}</span>
                  </button>
                </div>
                <pre className="text-xs font-mono text-[#F5F1E6]/85 overflow-x-auto leading-relaxed whitespace-pre">
                  {FULL_ESP32_SKETCH}
                </pre>
              </div>

              <div className="p-4 rounded-xl bg-[#0F1914] border border-[#F5F1E6]/10 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[#81D4FA]">
                      Python / Raspberry Pi WebSocket Bridge
                    </h3>
                    <p className="text-xs text-[#F5F1E6]/55">
                      Paired to channel {channel}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(pythonBridgeCode, 'python')}
                    className="px-3 py-1.5 rounded-lg bg-[#213A30] hover:bg-[#2A473B] text-xs font-semibold text-[#F5F1E6] flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    {copiedId === 'python' ? <Check className="w-3.5 h-3.5 text-[#8FBF8A]" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedId === 'python' ? 'Copied' : 'Copy Script'}</span>
                  </button>
                </div>
                <pre className="text-xs font-mono text-[#F5F1E6]/85 overflow-x-auto leading-relaxed whitespace-pre">
                  {pythonBridgeCode}
                </pre>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
