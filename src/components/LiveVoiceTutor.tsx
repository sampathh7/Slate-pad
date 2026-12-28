import React, { useState, useEffect, useRef } from 'react';
import {
  Mic,
  MicOff,
  PhoneOff,
  Volume2,
  Radio,
  AlertCircle,
  Send,
  Camera,
  X,
  Pencil,
  Minimize2,
  Maximize2,
  CheckCircle2,
  Loader2,
  Wand2
} from 'lucide-react';

export interface LiveVoiceTutorProps {
  isOpen: boolean;
  onClose: () => void;
  getCanvasImage: () => string | null;
  topic?: string;
  question?: string;
  onOpenAutoDraw?: (prompt?: string) => void;
  onExecuteBoardAction?: (
    name: string,
    args: Record<string, any>
  ) => Promise<Record<string, any>>;
}

const AUTO_MINIMIZE_TOOLS = new Set([
  'solve_on_board',
  'draw_on_board',
  'start_animated_explanation',
  'stamp_question_on_board',
  'load_worksheet_question',
  'control_playback',
  'check_work',
  'clear_board',
  'undo_stroke',
  'next_question',
  'prev_question',
  'set_question',
  'generate_questions',
  'manage_mistakes',
]);

function formatActionLabel(name: string, args: Record<string, any>, phase: 'start' | 'done'): string {
  switch (name) {
    case 'solve_on_board':
      return phase === 'start'
        ? `Solving "${String(args.problem || 'problem').slice(0, 28)}" on Slate…`
        : 'Solved on Slate board';
    case 'draw_on_board':
      return phase === 'start'
        ? `Drawing "${String(args.prompt || 'diagram').slice(0, 28)}"…`
        : 'Diagram drawn on Slate';
    case 'start_animated_explanation':
      return phase === 'start' ? 'Launching animated explanation…' : 'Animated explanation playing';
    case 'control_playback':
      return `Playback: ${String(args.action || 'updated').replace(/_/g, ' ')}`;
    case 'clear_board':
      return phase === 'start' ? 'Clearing chalkboard…' : 'Chalkboard cleared';
    case 'undo_stroke':
      return phase === 'start' ? 'Undoing stroke…' : 'Stroke undone';
    case 'set_drawing_tool':
      return 'Updated chalk tool';
    case 'stamp_question_on_board':
      return 'Stamped question on board';
    case 'check_work':
      return phase === 'start' ? 'Inspecting your board…' : 'Board review started';
    case 'scan_handwriting':
      return phase === 'start' ? 'Scanning handwriting (OCR)…' : 'Handwriting scan opened';
    case 'next_question':
      return 'Loaded next question';
    case 'prev_question':
      return 'Loaded previous question';
    case 'set_question':
      return 'Updated active question';
    case 'generate_questions':
      return phase === 'start'
        ? `Generating ${args.topic || 'practice'} questions…`
        : 'New practice set loaded';
    case 'load_worksheet_question':
      return `Loaded worksheet question #${args.number || 1}`;
    case 'update_app_settings':
      return `Updated ${String(args.setting || 'setting').replace(/_/g, ' ')}`;
    case 'open_panel':
      return args.panel === 'close_all'
        ? 'Closed open panels'
        : `${args.open === false ? 'Closed' : 'Opened'} ${String(args.panel || 'panel').replace(/_/g, ' ')}`;
    case 'manage_sessions':
      return `Session ${String(args.action || 'updated').replace(/_/g, ' ')}`;
    case 'manage_mistakes':
      return `Mistake bank: ${String(args.action || 'updated').replace(/_/g, ' ')}`;
    case 'hardware_control':
      return `Hardware: ${String(args.action || 'checked').replace(/_/g, ' ')}`;
    case 'get_app_state':
      return phase === 'start' ? 'Reading Slate state…' : 'Read current app state';
    case 'toggle_grid':
      return 'Updated grid overlay';
    case 'toggle_eye_care':
      return 'Updated Eye-Care Shield';
    case 'set_chalk_color':
      return `Chalk set to ${args.color || 'new color'}`;
    case 'capture_board_snapshot':
      return phase === 'start' ? 'Looking at your board…' : 'Board snapshot sent';
    default:
      return phase === 'start' ? 'Updating Slate…' : 'Slate updated';
  }
}

// Convert Float32Array audio samples into 16-bit PCM Little-Endian Base64 string
function float32ToPCM16Base64(input: Float32Array): string {
  const buffer = new ArrayBuffer(input.length * 2);
  const view = new DataView(buffer);
  for (let i = 0; i < input.length; i++) {
    const s = Math.max(-1, Math.min(1, input[i]));
    view.setInt16(i * 2, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
  }
  let binary = '';
  const bytes = new Uint8Array(buffer);
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

// Decode Base64 16-bit PCM into Float32Array
function pcm16Base64ToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const int16 = new Int16Array(bytes.buffer);
  const float32 = new Float32Array(int16.length);
  for (let i = 0; i < int16.length; i++) {
    float32[i] = int16[i] / 32768.0;
  }
  return float32;
}

export default function LiveVoiceTutor({
  isOpen,
  onClose,
  getCanvasImage,
  topic,
  question,
  onOpenAutoDraw,
  onExecuteBoardAction,
}: LiveVoiceTutorProps) {
  const [status, setStatus] = useState<'idle' | 'connecting' | 'connected' | 'speaking' | 'listening' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isBoardShared, setIsBoardShared] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [inputVolume, setInputVolume] = useState(0);
  const [outputVolume, setOutputVolume] = useState(0);
  const [textInput, setTextInput] = useState('');
  const [actionStatus, setActionStatus] = useState<{ label: string; busy: boolean } | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const inputAudioCtxRef = useRef<AudioContext | null>(null);
  const outputAudioCtxRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const activeSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const nextStartTimeRef = useRef<number>(0);
  const isMutedRef = useRef(false);
  const statusRef = useRef(status);
  const onExecuteBoardActionRef = useRef(onExecuteBoardAction);
  const getCanvasImageRef = useRef(getCanvasImage);
  const actionClearTimerRef = useRef<number | null>(null);
  const wsReadyRef = useRef(false);
  const introSentRef = useRef(false);
  const reconnectAttemptsRef = useRef(0);
  const reconnectTimerRef = useRef<number | null>(null);

  isMutedRef.current = isMuted;
  statusRef.current = status;
  onExecuteBoardActionRef.current = onExecuteBoardAction;
  getCanvasImageRef.current = getCanvasImage;

  const setTransientAction = (label: string, busy: boolean, autoClearMs = 4500) => {
    if (actionClearTimerRef.current) {
      window.clearTimeout(actionClearTimerRef.current);
      actionClearTimerRef.current = null;
    }
    setActionStatus({ label, busy });
    if (!busy && autoClearMs > 0) {
      actionClearTimerRef.current = window.setTimeout(() => {
        setActionStatus(null);
      }, autoClearMs);
    }
  };

  // Execute tool calls requested by the Live Voice Assistant directly on the Slate board
  const handleToolCalls = async (functionCalls: Array<{ id?: string; name?: string; args?: Record<string, any> }>) => {
    if (!functionCalls.length) return;

    const functionResponses: Array<{
      id?: string;
      name: string;
      response: Record<string, any>;
    }> = [];

    for (const call of functionCalls) {
      const name = String(call.name || '');
      const args = (call.args && typeof call.args === 'object') ? call.args : {};

      if (AUTO_MINIMIZE_TOOLS.has(name)) {
        setIsMinimized(true);
      }

      setTransientAction(formatActionLabel(name, args, 'start'), true, 0);

      let response: Record<string, any> = { ok: false, error: 'Action handler unavailable' };

      try {
        if (name === 'capture_board_snapshot') {
          const canvasDataUrl = getCanvasImageRef.current ? getCanvasImageRef.current() : null;
          if (canvasDataUrl && wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({ image: canvasDataUrl }));
            setIsBoardShared(true);
            window.setTimeout(() => setIsBoardShared(false), 2500);
            response = {
              ok: true,
              imageShared: true,
              note: 'A live snapshot of the chalkboard has been sent. Inspect it carefully to answer the student.',
            };
          } else {
            response = {
              ok: false,
              imageShared: false,
              error: 'No chalkboard snapshot is available right now.',
            };
          }
        } else if (onExecuteBoardActionRef.current) {
          response = await onExecuteBoardActionRef.current(name, args);
        }
        setTransientAction(formatActionLabel(name, args, 'done'), false, 4500);
      } catch (err: any) {
        console.error(`[Live Voice Client] Tool "${name}" failed:`, err);
        response = { ok: false, error: err?.message || `Failed to run ${name}` };
        setTransientAction(`Could not complete ${name.replace(/_/g, ' ')}`, false, 4000);
      }

      functionResponses.push({
        id: call.id,
        name,
        response,
      });
    }

    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          toolResponse: { functionResponses },
        })
      );
    }
  };

  // Cleanup all audio and WebSocket connections
  const cleanup = () => {
    if (actionClearTimerRef.current) {
      window.clearTimeout(actionClearTimerRef.current);
      actionClearTimerRef.current = null;
    }

    activeSourcesRef.current.forEach((source) => {
      try {
        source.stop();
        source.disconnect();
      } catch (e) {}
    });
    activeSourcesRef.current = [];
    nextStartTimeRef.current = 0;

    if (scriptProcessorRef.current) {
      try {
        scriptProcessorRef.current.disconnect();
      } catch (e) {}
      scriptProcessorRef.current = null;
    }

    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }

    if (inputAudioCtxRef.current && inputAudioCtxRef.current.state !== 'closed') {
      try {
        inputAudioCtxRef.current.close();
      } catch (e) {}
      inputAudioCtxRef.current = null;
    }

    if (outputAudioCtxRef.current && outputAudioCtxRef.current.state !== 'closed') {
      try {
        outputAudioCtxRef.current.close();
      } catch (e) {}
      outputAudioCtxRef.current = null;
    }

    if (reconnectTimerRef.current) {
      window.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
    wsReadyRef.current = false;
    introSentRef.current = false;

    if (wsRef.current) {
      const sock = wsRef.current;
      wsRef.current = null;
      sock.onopen = null;
      sock.onmessage = null;
      sock.onerror = null;
      sock.onclose = null;
      try {
        sock.close();
      } catch (e) {}
    }

    setStatus('idle');
    setInputVolume(0);
    setOutputVolume(0);
    setActionStatus(null);
  };

  // Start live session
  const startLiveSession = async (isRetry = false) => {
    cleanup();
    if (!isRetry) {
      reconnectAttemptsRef.current = 0;
    }
    setStatus('connecting');
    setErrorMessage(null);

    try {
      // 1. Get user mic stream
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      mediaStreamRef.current = stream;

      // 2. Setup Input Audio Context (16kHz for Live voice input)
      const inputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({
        sampleRate: 16000,
      });
      inputAudioCtxRef.current = inputCtx;
      if (inputCtx.state === 'suspended') {
        await inputCtx.resume();
      }

      // 3. Setup Output Audio Context (24kHz for tutor voice output)
      const outputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({
        sampleRate: 24000,
      });
      outputAudioCtxRef.current = outputCtx;
      if (outputCtx.state === 'suspended') {
        await outputCtx.resume();
      }

      // 4. Setup WebSocket to backend Live proxy
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/api/live`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        // Wait for server {"ready": true} before sending intro/audio
        setStatus('connecting');
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);

          if (data.ready) {
            wsReadyRef.current = true;
            reconnectAttemptsRef.current = 0;
            setStatus('connected');
            setErrorMessage(null);
            if (!introSentRef.current && ws.readyState === WebSocket.OPEN) {
              introSentRef.current = true;
              const intro = `Hello Slate Tutor! I am practicing "${topic || 'General Practice'}". ${
                question ? `My current drill question is: "${question}".` : ''
              } You have FULL access to every tool, setting, panel, session, mistake bank, worksheet, hardware control, and the chalkboard in Slate. Take actions directly whenever I ask!`;
              ws.send(JSON.stringify({ text: intro }));
            }
            return;
          }

          if (data.error) {
            wsReadyRef.current = false;
            setErrorMessage(data.error);
            setStatus('error');
            return;
          }

          if (data.toolCall?.functionCalls?.length) {
            void handleToolCalls(data.toolCall.functionCalls);
          }

          if (data.interrupted) {
            activeSourcesRef.current.forEach((src) => {
              try {
                src.stop();
                src.disconnect();
              } catch (e) {}
            });
            activeSourcesRef.current = [];
            nextStartTimeRef.current = 0;
            setStatus('listening');
            setOutputVolume(0);
            return;
          }

          if (data.audio && outputAudioCtxRef.current) {
            setStatus('speaking');
            const outCtx = outputAudioCtxRef.current;
            const float32 = pcm16Base64ToFloat32(data.audio);

            let sum = 0;
            for (let i = 0; i < float32.length; i += 10) {
              sum += Math.abs(float32[i]);
            }
            setOutputVolume(Math.min(100, Math.round((sum / Math.max(1, float32.length / 10)) * 400)));

            const audioBuffer = outCtx.createBuffer(1, float32.length, 24000);
            audioBuffer.getChannelData(0).set(float32);

            const source = outCtx.createBufferSource();
            source.buffer = audioBuffer;
            source.connect(outCtx.destination);

            const currentTime = outCtx.currentTime;
            if (nextStartTimeRef.current < currentTime) {
              nextStartTimeRef.current = currentTime + 0.04;
            }

            source.start(nextStartTimeRef.current);
            nextStartTimeRef.current += audioBuffer.duration;

            activeSourcesRef.current.push(source);
            source.onended = () => {
              activeSourcesRef.current = activeSourcesRef.current.filter((s) => s !== source);
              if (activeSourcesRef.current.length === 0) {
                setStatus('listening');
                setOutputVolume(0);
              }
            };
          }
        } catch (err) {
          console.error('[Live Voice Client] Message parse error:', err);
        }
      };

      ws.onerror = () => {
        if (wsRef.current !== ws) return;
        wsReadyRef.current = false;
        if (reconnectAttemptsRef.current < 1) {
          reconnectAttemptsRef.current += 1;
          setTransientAction('Reconnecting voice session…', true, 0);
          reconnectTimerRef.current = window.setTimeout(() => {
            void startLiveSession(true);
          }, 800);
          return;
        }
        console.warn('[Live Voice Client] WebSocket connection interrupted.');
        setErrorMessage('Could not connect to Live Audio Service. Please tap Retry Connection.');
        setStatus('error');
      };

      ws.onclose = () => {
        if (wsRef.current !== ws) return;
        wsReadyRef.current = false;
        if (statusRef.current !== 'error' && reconnectTimerRef.current === null) {
          setStatus('idle');
        }
      };

      // 5. Connect Microphone to ScriptProcessor for 16kHz PCM streaming
      const sourceNode = inputCtx.createMediaStreamSource(stream);
      const scriptProcessor = inputCtx.createScriptProcessor(2048, 1, 1);
      scriptProcessorRef.current = scriptProcessor;

      scriptProcessor.onaudioprocess = (e) => {
        if (isMutedRef.current) {
          setInputVolume(0);
          return;
        }

        const inputChannelData = e.inputBuffer.getChannelData(0);

        let sum = 0;
        for (let i = 0; i < inputChannelData.length; i += 8) {
          sum += Math.abs(inputChannelData[i]);
        }
        const avg = sum / Math.max(1, inputChannelData.length / 8);
        setInputVolume(Math.min(100, Math.round(avg * 400)));

        if (wsReadyRef.current && wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
          const base64Pcm = float32ToPCM16Base64(inputChannelData);
          wsRef.current.send(JSON.stringify({ audio: base64Pcm }));
        }
      };

      sourceNode.connect(scriptProcessor);
      scriptProcessor.connect(inputCtx.destination);
    } catch (err: any) {
      console.error('[Live Voice Client] Init error:', err);
      setErrorMessage(err?.message || 'Microphone access denied or audio initialization failed.');
      setStatus('error');
    }
  };

  useEffect(() => {
    if (isOpen) {
      setIsMinimized(false);
      startLiveSession();
    } else {
      cleanup();
    }
    return () => {
      cleanup();
    };
  }, [isOpen]);

  // Send chalkboard image snapshot to the live tutor session
  const handleSendBoardSnapshot = () => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    const canvasDataUrl = getCanvasImage();
    if (!canvasDataUrl) return;

    wsRef.current.send(
      JSON.stringify({
        image: canvasDataUrl,
        text: "Here is a snapshot of my handwritten slate chalkboard. What do you think?",
      })
    );
    setIsBoardShared(true);
    setTimeout(() => setIsBoardShared(false), 2500);
  };

  // Send quick text message to Live tutor
  const handleSendText = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!textInput.trim() || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(JSON.stringify({ text: textInput.trim() }));
    setTextInput('');
  };

  if (!isOpen) return null;

  const isLiveReady = status === 'connected' || status === 'speaking' || status === 'listening';

  // Minimized non-blocking floating dock so student can watch the chalkboard live while talking!
  if (isMinimized) {
    return (
      <div
        id="liveVoiceTutorDock"
        className="fixed bottom-20 right-4 z-50 w-[min(360px,calc(100vw-2rem))] bg-[#182821]/95 backdrop-blur-md border border-[#E8C468]/40 rounded-2xl shadow-2xl overflow-hidden animate-in slide-in-from-bottom-4 duration-200"
      >
        <div className="px-3.5 py-2.5 flex items-center gap-3">
          {/* Status Orb */}
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 relative ${
              status === 'speaking'
                ? 'bg-[#254B3B] text-[#8FBF8A] ring-2 ring-[#8FBF8A]/40'
                : status === 'listening' || status === 'connected'
                ? 'bg-[#3D3418] text-[#E8C468] ring-2 ring-[#E8C468]/30'
                : status === 'error'
                ? 'bg-[#E2725B]/20 text-[#E2725B]'
                : 'bg-[#213A30] text-[#F5F1E6]/60'
            }`}
          >
            {status === 'speaking' ? (
              <Volume2 className="w-4 h-4 animate-pulse" />
            ) : isMuted ? (
              <MicOff className="w-4 h-4 text-[#E2725B]" />
            ) : (
              <Mic className="w-4 h-4" />
            )}
          </div>

          {/* Label + Live Action */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-hand font-bold text-base text-[#E8C468] leading-none truncate">
                Slate Voice Tutor
              </span>
              <span
                className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full ${
                  status === 'speaking'
                    ? 'bg-[#8FBF8A]/20 text-[#8FBF8A]'
                    : isLiveReady
                    ? 'bg-[#E8C468]/15 text-[#E8C468]'
                    : status === 'error'
                    ? 'bg-[#E2725B]/20 text-[#E2725B]'
                    : 'bg-[#F5F1E6]/10 text-[#F5F1E6]/60'
                }`}
              >
                {status === 'speaking'
                  ? 'Speaking'
                  : status === 'connecting'
                  ? 'Connecting'
                  : status === 'error'
                  ? 'Error'
                  : isLiveReady
                  ? 'Listening'
                  : 'Ended'}
              </span>
            </div>

            {actionStatus ? (
              <p className="text-[11px] text-[#81D4FA] flex items-center gap-1 mt-0.5 truncate">
                {actionStatus.busy ? (
                  <Loader2 className="w-3 h-3 animate-spin shrink-0" />
                ) : (
                  <CheckCircle2 className="w-3 h-3 text-[#8FBF8A] shrink-0" />
                )}
                <span className="truncate">{actionStatus.label}</span>
              </p>
            ) : (
              <p className="text-[11px] text-[#F5F1E6]/60 truncate mt-0.5">
                Full board access active • Watch Slate live
              </p>
            )}
          </div>

          {/* Controls */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={() => setIsMuted(!isMuted)}
              className={`p-2 rounded-xl border transition-colors ${
                isMuted
                  ? 'bg-[#E2725B]/20 text-[#E2725B] border-[#E2725B]/40'
                  : 'bg-[#213A30] hover:bg-[#2A473B] text-[#F5F1E6] border-[#F5F1E6]/10'
              }`}
              title={isMuted ? 'Unmute microphone' : 'Mute microphone'}
            >
              {isMuted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
            </button>
            <button
              onClick={() => setIsMinimized(false)}
              className="p-2 rounded-xl bg-[#213A30] hover:bg-[#2A473B] text-[#E8C468] border border-[#F5F1E6]/10 transition-colors"
              title="Expand Voice Tutor"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-[#E2725B] hover:bg-[#D15F47] text-white transition-colors"
              title="End Call"
            >
              <PhoneOff className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      id="liveVoiceTutorOverlay"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200"
    >
      <div className="w-full max-w-lg bg-[#182821] border border-[#E8C468]/30 rounded-3xl shadow-2xl overflow-hidden flex flex-col">
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-[#F5F1E6]/10 flex items-center justify-between bg-[#1C2B24]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#E8C468]/20 border border-[#E8C468]/40 flex items-center justify-center text-[#E8C468] relative">
              <Radio className={`w-5 h-5 ${status === 'speaking' || status === 'listening' ? 'animate-pulse text-[#8FBF8A]' : ''}`} />
              {(status === 'speaking' || status === 'listening') && (
                <span className="absolute -top-1 -right-1 w-3 h-3 bg-[#8FBF8A] rounded-full ring-2 ring-[#182821] animate-ping" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-hand font-bold text-2xl text-[#E8C468] tracking-wide leading-none">
                  Slate Live Voice Tutor
                </h2>
                <span className="text-[10px] uppercase font-medium px-2 py-0.5 rounded-full bg-[#8FBF8A]/15 text-[#8FBF8A] border border-[#8FBF8A]/30 flex items-center gap-1">
                  <Wand2 className="w-2.5 h-2.5" />
                  Full Control
                </span>
              </div>
              <p className="text-xs text-[#F5F1E6]/60 mt-0.5">
                Full access to board, settings, panels, drills, sessions & hardware
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => setIsMinimized(true)}
              className="p-2 rounded-xl text-[#F5F1E6]/60 hover:text-[#E8C468] hover:bg-[#213A30] transition-colors"
              title="Minimize to watch chalkboard"
            >
              <Minimize2 className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-[#F5F1E6]/50 hover:text-[#F5F1E6] hover:bg-[#213A30] transition-colors"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Interactive Audio Visualizer Body */}
        <div className="p-6 flex flex-col items-center justify-center gap-5">
          {/* Status Badge */}
          <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#213A30] border border-[#F5F1E6]/10 text-xs font-medium">
            {status === 'connecting' && (
              <>
                <div className="w-2 h-2 rounded-full bg-[#E8C468] animate-ping" />
                <span className="text-[#E8C468]">Connecting to Slate Live Tutor…</span>
              </>
            )}
            {status === 'connected' && (
              <>
                <div className="w-2 h-2 rounded-full bg-[#8FBF8A]" />
                <span className="text-[#8FBF8A]">Connected • Ask me to solve anything on Slate</span>
              </>
            )}
            {status === 'speaking' && (
              <>
                <Volume2 className="w-3.5 h-3.5 text-[#8FBF8A] animate-bounce" />
                <span className="text-[#8FBF8A] font-semibold">Tutor is speaking…</span>
              </>
            )}
            {status === 'listening' && (
              <>
                <Mic className="w-3.5 h-3.5 text-[#E8C468] animate-pulse" />
                <span className="text-[#F5F1E6]">Listening to your voice…</span>
              </>
            )}
            {status === 'error' && (
              <>
                <AlertCircle className="w-3.5 h-3.5 text-[#E2725B]" />
                <span className="text-[#E2725B]">Connection Error</span>
              </>
            )}
            {status === 'idle' && (
              <>
                <div className="w-2 h-2 rounded-full bg-[#F5F1E6]/40" />
                <span className="text-[#F5F1E6]/60">Call ended</span>
              </>
            )}
          </div>

          {/* Live Board Action Feedback Banner */}
          {actionStatus && (
            <div className="w-full bg-[#81D4FA]/10 border border-[#81D4FA]/30 text-[#81D4FA] px-3.5 py-2 rounded-2xl text-xs flex items-center gap-2">
              {actionStatus.busy ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-[#8FBF8A] shrink-0" />
              )}
              <span className="font-medium truncate">{actionStatus.label}</span>
            </div>
          )}

          {/* Error Banner */}
          {errorMessage && (
            <div className="w-full bg-[#E2725B]/15 border border-[#E2725B]/30 text-[#E2725B] p-3 rounded-2xl text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="font-semibold">Live Session Error</p>
                <p className="opacity-90">{errorMessage}</p>
                <button
                  onClick={() => void startLiveSession(false)}
                  className="mt-2 px-3 py-1 bg-[#E2725B] text-white rounded-lg text-[11px] font-medium hover:opacity-90"
                >
                  Retry Connection
                </button>
              </div>
            </div>
          )}

          {/* Central Animated Audio Orb */}
          <div className="relative flex items-center justify-center my-2">
            <div
              className={`absolute w-36 h-36 rounded-full border border-[#E8C468]/20 transition-all duration-200 ${
                status === 'speaking' || status === 'listening' ? 'scale-125 opacity-60' : 'scale-100 opacity-20'
              }`}
              style={{
                transform: `scale(${1 + Math.max(inputVolume, outputVolume) / 150})`,
                borderColor: status === 'speaking' ? '#8FBF8A' : '#E8C468',
              }}
            />
            <div
              className={`absolute w-28 h-28 rounded-full border border-[#8FBF8A]/30 transition-all duration-150 ${
                status === 'speaking' ? 'scale-110 opacity-75' : 'scale-95 opacity-25'
              }`}
            />

            <div
              className={`w-24 h-24 rounded-full flex flex-col items-center justify-center shadow-xl transition-all duration-300 ${
                status === 'speaking'
                  ? 'bg-gradient-to-tr from-[#254B3B] to-[#3C735B] ring-4 ring-[#8FBF8A]/40 text-[#8FBF8A]'
                  : status === 'listening'
                  ? 'bg-gradient-to-tr from-[#3D3418] to-[#5C4D22] ring-4 ring-[#E8C468]/40 text-[#E8C468]'
                  : 'bg-[#213A30] text-[#F5F1E6]/40'
              }`}
            >
              {status === 'speaking' ? (
                <Volume2 className="w-10 h-10 animate-pulse" />
              ) : isMuted ? (
                <MicOff className="w-10 h-10 text-[#E2725B]" />
              ) : (
                <Mic className="w-10 h-10" />
              )}
            </div>
          </div>

          {/* Real-time Waveform Bars */}
          <div className="flex items-center gap-1.5 h-8 px-4 py-1 bg-[#14201A] rounded-full border border-[#F5F1E6]/10">
            {[12, 24, 40, 65, 85, 95, 80, 55, 35, 18, 45, 75, 30].map((baseHeight, i) => {
              const activeLevel = status === 'speaking' ? outputVolume : inputVolume;
              const dynamicHeight = Math.max(
                4,
                Math.min(28, (baseHeight / 100) * (activeLevel > 5 ? activeLevel * 0.35 : 6))
              );
              return (
                <div
                  key={i}
                  className={`w-1 rounded-full transition-all duration-75 ${
                    status === 'speaking'
                      ? 'bg-[#8FBF8A]'
                      : activeLevel > 10
                      ? 'bg-[#E8C468]'
                      : 'bg-[#F5F1E6]/20'
                  }`}
                  style={{ height: `${dynamicHeight}px` }}
                />
              );
            })}
          </div>

          {/* Active Context Banner */}
          {(topic || question) && (
            <div className="w-full bg-[#213A30] border border-[#F5F1E6]/10 rounded-2xl p-3 text-xs text-[#F5F1E6]/80 flex flex-col gap-1">
              <div className="flex items-center justify-between text-[11px] text-[#E8C468] font-medium">
                <span>Active Board Context</span>
                {topic && <span className="font-mono">{topic}</span>}
              </div>
              {question && (
                <p className="text-[#F5F1E6] font-medium line-clamp-2">
                  "{question}"
                </p>
              )}
            </div>
          )}

          {/* Quick Full-Access Voice Prompts */}
          <div className="w-full flex items-center gap-2 overflow-x-auto pb-1">
            {[
              'Solve 3/4 + 2/3 on the board',
              'Draw a plant cell diagram',
              'Switch theme to Academic Navy',
              'Open my mistake bank',
              'Save this session checkpoint',
              'Turn on Eye-Care Shield',
              'Scan my handwriting',
            ].map((prompt, idx) => (
              <button
                key={idx}
                onClick={() => {
                  if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
                    wsRef.current.send(JSON.stringify({ text: prompt }));
                  }
                }}
                disabled={!isLiveReady}
                className="px-3 py-1.5 rounded-xl bg-[#213A30] hover:bg-[#2A473B] text-[#F5F1E6]/75 hover:text-[#F5F1E6] border border-[#F5F1E6]/10 text-[11px] whitespace-nowrap shrink-0 transition-colors disabled:opacity-40"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Text Message Fallback */}
          <form onSubmit={handleSendText} className="w-full flex items-center gap-2">
            <input
              type="text"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder="Ask anything to solve live on Slate…"
              disabled={!isLiveReady}
              className="flex-1 bg-[#14201A] border border-[#F5F1E6]/15 rounded-xl px-3.5 py-2 text-xs text-[#F5F1E6] placeholder-[#F5F1E6]/40 focus:outline-none focus:border-[#E8C468]"
            />
            <button
              type="submit"
              disabled={!textInput.trim() || !isLiveReady}
              className="p-2 rounded-xl bg-[#213A30] hover:bg-[#2A473B] text-[#E8C468] border border-[#F5F1E6]/15 disabled:opacity-40"
              title="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>

        {/* Action Toolbar Footer */}
        <div className="p-4 bg-[#1C2B24] border-t border-[#F5F1E6]/10 flex items-center justify-between gap-3">
          {/* Share Slate Board & Auto Draw Buttons */}
          <div className="flex items-center gap-2">
            <button
              id="shareSlateToLiveBtn"
              onClick={handleSendBoardSnapshot}
              disabled={!isLiveReady}
              className={`px-3.5 py-2 rounded-xl text-xs font-medium flex items-center gap-2 border transition-all ${
                isBoardShared
                  ? 'bg-[#8FBF8A] text-[#14201A] border-[#8FBF8A]'
                  : 'bg-[#213A30] hover:bg-[#2A473B] text-[#F5F1E6] border-[#F5F1E6]/15 hover:border-[#E8C468]/40'
              } disabled:opacity-40`}
              title="Send current chalkboard drawing to Live voice tutor"
            >
              <Camera className="w-4 h-4 text-[#E8C468]" />
              <span>{isBoardShared ? 'Slate Shared!' : 'Share Slate'}</span>
            </button>

            {onOpenAutoDraw && (
              <button
                id="liveAutoDrawBtn"
                onClick={() => {
                  const drawPrompt = question
                    ? `Draw diagram explaining: ${question}`
                    : `Draw diagram explaining ${topic || 'current concept'}`;
                  onOpenAutoDraw(drawPrompt);
                }}
                className="px-3.5 py-2 rounded-xl text-xs font-medium flex items-center gap-2 border bg-[#213A30] hover:bg-[#2A473B] text-[#81D4FA] border-[#81D4FA]/30 hover:border-[#81D4FA]/60 transition-all"
                title="Order AI to draw on slate"
              >
                <Pencil className="w-4 h-4 text-[#81D4FA]" />
                <span className="hidden sm:inline">Draw Menu</span>
              </button>
            )}
          </div>

          {/* Center Mic Mute Toggle */}
          <div className="flex items-center gap-2">
            <button
              id="muteLiveMicBtn"
              onClick={() => setIsMuted(!isMuted)}
              className={`p-3 rounded-2xl border transition-all ${
                isMuted
                  ? 'bg-[#E2725B]/20 text-[#E2725B] border-[#E2725B]/40 hover:bg-[#E2725B]/30'
                  : 'bg-[#213A30] hover:bg-[#2A473B] text-[#F5F1E6] border-[#F5F1E6]/15'
              }`}
              title={isMuted ? 'Unmute microphone' : 'Mute microphone'}
            >
              {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>

            {/* End Call Button */}
            <button
              id="endLiveVoiceCallBtn"
              onClick={onClose}
              className="px-4 py-2.5 rounded-2xl bg-[#E2725B] hover:bg-[#D15F47] text-white text-xs font-semibold flex items-center gap-2 shadow-lg shadow-[#E2725B]/20 transition-colors"
            >
              <PhoneOff className="w-4 h-4" />
              <span>End Call</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
