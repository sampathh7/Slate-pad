import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  CheckCircle2,
  Trash2,
  Undo2,
  ChevronLeft,
  ChevronRight,
  Mic,
  RefreshCw,
  ArrowLeft,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { getDefaultRelayWsUrl, sanitizeChannelId } from '../services/hardwareService';

interface TabletPadModeProps {
  initialChannel?: string;
  onExit: () => void;
}

interface PadStroke {
  color: string;
  points: { x: number; y: number }[];
}

const PAD_COLORS = [
  { name: 'White', hex: '#F5F1E6' },
  { name: 'Gold', hex: '#E8C468' },
  { name: 'Mint', hex: '#8FBF8A' },
  { name: 'Sky', hex: '#81D4FA' },
  { name: 'Coral', hex: '#E2725B' },
];

export default function TabletPadMode({
  initialChannel = 'slate-1',
  onExit,
}: TabletPadModeProps) {
  const [channel, setChannel] = useState(() => sanitizeChannelId(initialChannel));
  const [channelInput, setChannelInput] = useState(() => sanitizeChannelId(initialChannel));
  const [status, setStatus] = useState<'connecting' | 'connected' | 'disconnected'>('connecting');
  const [activeColor, setActiveColor] = useState('#F5F1E6');
  const [lastFeedback, setLastFeedback] = useState<{
    score: number;
    mood: string;
    praise: string;
  } | null>(null);
  const [lastActionNote, setLastActionNote] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const strokesRef = useRef<PadStroke[]>([]);
  const activeStrokeRef = useRef<PadStroke | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const unmountedRef = useRef(false);

  const redrawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.fillStyle = '#14231C';
    ctx.fillRect(0, 0, w, h);

    // Subtle chalk reference frame
    ctx.strokeStyle = 'rgba(245, 241, 230, 0.06)';
    ctx.lineWidth = 1;
    const step = 48;
    for (let x = step; x < w; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = step; y < h; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    const drawList = activeStrokeRef.current
      ? [...strokesRef.current, activeStrokeRef.current]
      : strokesRef.current;

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const s of drawList) {
      if (s.points.length === 0) continue;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(s.points[0].x, s.points[0].y);
      if (s.points.length === 1) {
        ctx.lineTo(s.points[0].x + 0.5, s.points[0].y + 0.5);
      } else {
        for (let i = 1; i < s.points.length; i++) {
          ctx.lineTo(s.points[i].x, s.points[i].y);
        }
      }
      ctx.stroke();
    }
  }, []);

  // Size canvas cleanly to its container
  useEffect(() => {
    const resize = () => {
      const canvas = canvasRef.current;
      if (!canvas || !canvas.parentElement) return;
      const rect = canvas.parentElement.getBoundingClientRect();
      canvas.width = Math.max(240, Math.floor(rect.width));
      canvas.height = Math.max(200, Math.floor(rect.height));
      redrawCanvas();
    };
    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, [redrawCanvas]);

  const sendJson = useCallback((payload: Record<string, unknown>) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
      return true;
    }
    return false;
  }, []);

  const flashNote = useCallback((msg: string) => {
    setLastActionNote(msg);
    window.setTimeout(() => {
      setLastActionNote((cur) => (cur === msg ? null : cur));
    }, 1800);
  }, []);

  // WebSocket relay connection with gentle auto-reconnect
  useEffect(() => {
    unmountedRef.current = false;

    const connect = () => {
      if (unmountedRef.current) return;
      if (wsRef.current) {
        try {
          wsRef.current.close();
        } catch {}
        wsRef.current = null;
      }

      setStatus('connecting');
      const wsUrl = getDefaultRelayWsUrl(channel);
      try {
        const socket = new WebSocket(wsUrl);
        wsRef.current = socket;

        socket.onopen = () => {
          if (wsRef.current !== socket) return;
          setStatus('connected');
          socket.send(JSON.stringify({ type: 'hello', device: 'Android-Tablet-Pad' }));
        };

        socket.onmessage = (ev) => {
          if (typeof ev.data !== 'string') return;
          try {
            const msg = JSON.parse(ev.data);
            if (msg?.type === 'feedback' && typeof msg.score === 'number') {
              setLastFeedback({
                score: msg.score,
                mood: typeof msg.mood === 'string' ? msg.mood : 'encourage',
                praise: typeof msg.praise === 'string' ? msg.praise : '',
              });
            } else if (msg?.type === 'clear') {
              strokesRef.current = [];
              activeStrokeRef.current = null;
              redrawCanvas();
            }
          } catch {}
        };

        socket.onerror = () => {
          if (wsRef.current === socket) setStatus('disconnected');
        };

        socket.onclose = () => {
          if (wsRef.current === socket) {
            wsRef.current = null;
            setStatus('disconnected');
            if (!unmountedRef.current) {
              reconnectTimerRef.current = window.setTimeout(connect, 3000);
            }
          }
        };
      } catch {
        setStatus('disconnected');
      }
    };

    connect();

    return () => {
      unmountedRef.current = true;
      if (reconnectTimerRef.current) window.clearTimeout(reconnectTimerRef.current);
      if (wsRef.current) {
        try {
          wsRef.current.close();
        } catch {}
        wsRef.current = null;
      }
    };
  }, [channel, redrawCanvas]);

  // Map tablet canvas coordinates into standard 0..1000 x 0..700 hardware space
  const toNormalized = (x: number, y: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { nx: 0, ny: 0 };
    const nx = Math.max(0, Math.min(1000, Math.round((x / canvas.width) * 1000)));
    const ny = Math.max(0, Math.min(700, Math.round((y / canvas.height) * 700)));
    return { nx, ny };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture?.(e.pointerId);
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    activeStrokeRef.current = { color: activeColor, points: [{ x, y }] };
    redrawCanvas();

    const { nx, ny } = toNormalized(x, y);
    sendJson({ type: 'stroke_start', color: activeColor, width: 4 });
    sendJson({
      type: 'point',
      x: nx,
      y: ny,
      pressure: e.pressure || 0.6,
      penDown: true,
      color: activeColor,
    });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const stroke = activeStrokeRef.current;
    const canvas = canvasRef.current;
    if (!stroke || !canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const last = stroke.points[stroke.points.length - 1];
    if (last && Math.hypot(x - last.x, y - last.y) < 3) return;

    stroke.points.push({ x, y });
    redrawCanvas();

    const { nx, ny } = toNormalized(x, y);
    sendJson({
      type: 'point',
      x: nx,
      y: ny,
      pressure: e.pressure || 0.6,
      penDown: true,
    });
  };

  const handlePointerUp = () => {
    if (!activeStrokeRef.current) return;
    strokesRef.current.push(activeStrokeRef.current);
    activeStrokeRef.current = null;
    sendJson({ type: 'stroke_end' });
  };

  const sendButton = (action: 'check' | 'clear' | 'undo' | 'prev' | 'next' | 'voice', label: string) => {
    if (action === 'clear') {
      strokesRef.current = [];
      activeStrokeRef.current = null;
      redrawCanvas();
      setLastFeedback(null);
    } else if (action === 'undo') {
      strokesRef.current.pop();
      redrawCanvas();
    }
    const ok = sendJson({ type: 'button', action });
    flashNote(ok ? `Sent: ${label}` : 'Not connected to relay');
  };

  const handleApplyChannel = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = sanitizeChannelId(channelInput);
    setChannelInput(cleaned);
    setChannel(cleaned);
  };

  return (
    <div className="flex flex-col h-screen h-[100dvh] w-full bg-[#111D17] text-[#F5F1E6] select-none overflow-hidden">
      {/* Compact Top Bar */}
      <header className="px-3 sm:px-4 py-2.5 bg-[#182821] border-b border-[#F5F1E6]/10 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onExit}
            className="p-2 rounded-lg bg-[#213A30] hover:bg-[#2A473B] text-[#F5F1E6] shrink-0"
            aria-label="Back to full chalkboard"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-bold leading-none whitespace-nowrap">
              Tablet Pad Mode
            </h1>
            <div className="flex items-center gap-1.5 text-[11px] text-[#F5F1E6]/65 mt-1">
              {status === 'connected' ? (
                <>
                  <Wifi className="w-3 h-3 text-[#8FBF8A]" />
                  <span className="text-[#8FBF8A]">Connected · #{channel}</span>
                </>
              ) : status === 'connecting' ? (
                <>
                  <RefreshCw className="w-3 h-3 text-[#E8C468] animate-spin" />
                  <span className="text-[#E8C468]">Connecting · #{channel}</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-3 h-3 text-[#E2725B]" />
                  <span className="text-[#E2725B]">Disconnected · retrying</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Channel Switcher + Chalk Colors */}
        <div className="flex items-center gap-2.5">
          <div className="hidden sm:flex items-center gap-1.5">
            {PAD_COLORS.map((swatch) => (
              <button
                key={swatch.hex}
                type="button"
                aria-label={`${swatch.name} chalk`}
                onClick={() => setActiveColor(swatch.hex)}
                className={`w-7 h-7 rounded-full transition-transform ${
                  activeColor === swatch.hex
                    ? 'ring-2 ring-[#E8C468] ring-offset-2 ring-offset-[#182821] scale-110'
                    : 'opacity-80 hover:opacity-100'
                }`}
                style={{ backgroundColor: swatch.hex }}
              />
            ))}
          </div>

          <form onSubmit={handleApplyChannel} className="flex items-center gap-1">
            <input
              type="text"
              value={channelInput}
              onChange={(e) => setChannelInput(e.target.value)}
              aria-label="Relay channel"
              className="w-24 sm:w-28 bg-[#14231C] border border-[#F5F1E6]/15 rounded-lg px-2 py-1.5 text-xs font-mono text-[#F5F1E6] focus:outline-none focus:border-[#E8C468]"
            />
            <button
              type="submit"
              className="px-2.5 py-1.5 rounded-lg bg-[#213A30] hover:bg-[#2A473B] text-xs font-semibold text-[#E8C468] whitespace-nowrap"
            >
              Pair
            </button>
          </form>
        </div>
      </header>

      {/* Live Feedback Banner returned from main chalkboard */}
      {(lastFeedback || lastActionNote) && (
        <div className="px-4 py-2 bg-[#1C2B24] border-b border-[#F5F1E6]/10 flex items-center justify-between gap-2 text-xs shrink-0">
          {lastFeedback ? (
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-mono font-bold text-[#E8C468] tabular-nums shrink-0">
                Score: {lastFeedback.score}/100
              </span>
              <span className="text-[#F5F1E6]/85 truncate">{lastFeedback.praise}</span>
            </div>
          ) : (
            <span className="text-[#8FBF8A] font-medium">{lastActionNote}</span>
          )}
          {lastFeedback && lastActionNote && (
            <span className="text-[#8FBF8A] font-medium shrink-0">{lastActionNote}</span>
          )}
        </div>
      )}

      {/* Full Touch Drawing Canvas */}
      <div className="flex-1 relative min-h-0 p-2 sm:p-3">
        <div className="w-full h-full rounded-2xl overflow-hidden border border-[#F5F1E6]/15 bg-[#14231C] relative">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="w-full h-full touch-none block cursor-crosshair"
          />
          {strokesRef.current.length === 0 && !activeStrokeRef.current && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none px-4 text-center">
              <p className="text-sm text-[#F5F1E6]/35">
                Draw here with your finger or stylus — strokes stream live to the main chalkboard
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Large Touch-Friendly Hardware Remote Dock */}
      <footer className="px-3 pb-3 pt-1 bg-[#111D17] shrink-0">
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          <button
            type="button"
            onClick={() => sendButton('check', 'Check Work')}
            className="min-h-[52px] rounded-xl bg-[#8FBF8A] hover:bg-[#a2cea0] active:scale-95 text-[#14231C] font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-transform"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Check</span>
          </button>

          <button
            type="button"
            onClick={() => sendButton('undo', 'Undo')}
            className="min-h-[52px] rounded-xl bg-[#213A30] hover:bg-[#2A473B] active:scale-95 text-[#F5F1E6] font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-transform"
          >
            <Undo2 className="w-4 h-4 text-[#E8C468]" />
            <span>Undo</span>
          </button>

          <button
            type="button"
            onClick={() => sendButton('clear', 'Clear')}
            className="min-h-[52px] rounded-xl bg-[#E2725B]/20 hover:bg-[#E2725B]/30 active:scale-95 text-[#FF8A80] border border-[#E2725B]/35 font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-transform"
          >
            <Trash2 className="w-4 h-4" />
            <span>Clear</span>
          </button>

          <button
            type="button"
            onClick={() => sendButton('prev', 'Previous')}
            className="min-h-[52px] rounded-xl bg-[#213A30] hover:bg-[#2A473B] active:scale-95 text-[#F5F1E6] font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-transform"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Prev</span>
          </button>

          <button
            type="button"
            onClick={() => sendButton('next', 'Next')}
            className="min-h-[52px] rounded-xl bg-[#E8C468] hover:bg-[#f0d182] active:scale-95 text-[#182821] font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-transform"
          >
            <span>Next</span>
            <ChevronRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => sendButton('voice', 'Voice')}
            className="min-h-[52px] rounded-xl bg-[#81D4FA]/20 hover:bg-[#81D4FA]/30 active:scale-95 text-[#81D4FA] border border-[#81D4FA]/35 font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-transform"
          >
            <Mic className="w-4 h-4" />
            <span>Voice</span>
          </button>
        </div>
      </footer>
    </div>
  );
}
