import React, { useState, useEffect } from 'react';
import {
  X,
  Usb,
  Wifi,
  Bluetooth,
  PenTool,
  Sliders,
  Code2,
  Plug,
  Unplug,
  Send,
  Copy,
  Check,
  AlertCircle,
  Trash2,
  Sparkles,
  Activity,
  Film,
  Tablet,
} from 'lucide-react';
import {
  HardwarePreferences,
  HardwareStateSnapshot,
} from '../types/hardware';
import {
  convertStrokesToGcode,
  getDefaultRelayWsUrl,
  hardwareService,
  isValidWsUrl,
  sanitizeChannelId,
} from '../services/hardwareService';
import { AutoDrawStroke } from '../types';

interface HardwareConnectModalProps {
  isOpen: boolean;
  onClose: () => void;
  hwState: HardwareStateSnapshot;
  preferences: HardwarePreferences;
  onUpdatePreferences: (next: HardwarePreferences) => void;
  lastAutoDrawStrokes: AutoDrawStroke[];
  onNotify?: (text: string, type?: 'info' | 'success' | 'error') => void;
  onOpenBuildGuide?: () => void;
  onOpenTabletPadMode?: () => void;
}

type ModalTab = 'connect' | 'stylus' | 'calibration' | 'code';

const BAUD_RATES = [9600, 19200, 38400, 57600, 115200, 250000];

export default function HardwareConnectModal({
  isOpen,
  onClose,
  hwState,
  preferences,
  onUpdatePreferences,
  lastAutoDrawStrokes,
  onNotify,
  onOpenBuildGuide,
  onOpenTabletPadMode,
}: HardwareConnectModalProps) {
  const [activeTab, setActiveTab] = useState<ModalTab>('connect');
  const [localError, setLocalError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isSendingGcode, setIsSendingGcode] = useState(false);
  const [gcodeProgress, setGcodeProgress] = useState<{ sent: number; total: number } | null>(null);

  // Live Pointer / Stylus test state (real browser PointerEvent telemetry)
  const [stylusInfo, setStylusInfo] = useState<{
    pointerType: string;
    pressure: number;
    tiltX: number;
    tiltY: number;
    x: number;
    y: number;
    active: boolean;
  } | null>(null);
  const [stylusTrail, setStylusTrail] = useState<{ x: number; y: number }[]>([]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isConnected = hwState.status === 'connected';
  const isConnecting = hwState.status === 'connecting';
  const relayUrl = getDefaultRelayWsUrl(preferences.channel);
  const effectiveWsUrl = preferences.wsUrl.trim() || relayUrl;

  const handleCopy = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1800);
    } catch {
      onNotify?.('Could not copy automatically. Select the text and copy.', 'error');
    }
  };

  const handleConnectSerial = async () => {
    setLocalError(null);
    try {
      await hardwareService.connectSerial(preferences.baudRate);
      onNotify?.(`USB Serial connected at ${preferences.baudRate} baud.`, 'success');
    } catch (err: any) {
      setLocalError(err?.message || 'USB Serial connection failed.');
    }
  };

  const handleConnectWs = async () => {
    setLocalError(null);
    const target = effectiveWsUrl.trim();
    if (!isValidWsUrl(target)) {
      setLocalError('Please enter a valid ws:// or wss:// URL.');
      return;
    }
    try {
      await hardwareService.connectWebSocket(target);
      onNotify?.('Connected to hardware WebSocket bridge.', 'success');
    } catch (err: any) {
      setLocalError(err?.message || 'WebSocket connection failed.');
    }
  };

  const handleConnectBle = async () => {
    setLocalError(null);
    try {
      await hardwareService.connectBluetooth();
      onNotify?.('Bluetooth hardware connected.', 'success');
    } catch (err: any) {
      setLocalError(err?.message || 'Bluetooth connection failed.');
    }
  };

  const handleDisconnect = async () => {
    setLocalError(null);
    await hardwareService.disconnect();
    onNotify?.('Hardware disconnected.', 'info');
  };

  const handleSendTestSignal = async () => {
    const ok = await hardwareService.send({
      type: 'led',
      color: '#8FBF8A',
      pattern: 'pulse',
    });
    if (ok) onNotify?.('Sent LED pulse test signal to hardware.', 'success');
  };

  const handleSendGcode = async () => {
    if (!isConnected || lastAutoDrawStrokes.length === 0 || isSendingGcode) return;
    const lines = convertStrokesToGcode(lastAutoDrawStrokes, preferences.calibration);
    setIsSendingGcode(true);
    setGcodeProgress({ sent: 0, total: lines.filter((l) => l.trim() && !l.trim().startsWith(';')).length });
    try {
      const sent = await hardwareService.sendGcodeLines(lines, (s, total) => {
        setGcodeProgress({ sent: s, total });
      });
      onNotify?.(`Sent ${sent} G-code lines to connected hardware.`, 'success');
    } finally {
      setIsSendingGcode(false);
    }
  };

  const handleDownloadGcode = () => {
    if (lastAutoDrawStrokes.length === 0) return;
    const lines = convertStrokesToGcode(lastAutoDrawStrokes, preferences.calibration);
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `slate-solution-${Date.now()}.gcode`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify?.('Downloaded G-code file for your XY plotter.', 'success');
  };

  const updateCal = (patch: Partial<HardwarePreferences['calibration']>) => {
    onUpdatePreferences({
      ...preferences,
      calibration: { ...preferences.calibration, ...patch },
    });
  };

  const arduinoSnippet = `// ESP32 / Arduino Starter Sketch for Slate Chalkboard (115200 baud)
// Connect buttons to pins 4 (Check) and 5 (Clear) using INPUT_PULLUP
const int BTN_CHECK = 4;
const int BTN_CLEAR = 5;
const int LED_PIN   = 2;

void setup() {
  Serial.begin(115200);
  pinMode(BTN_CHECK, INPUT_PULLUP);
  pinMode(BTN_CLEAR, INPUT_PULLUP);
  pinMode(LED_PIN, OUTPUT);
  Serial.println("{\\"type\\":\\"hello\\",\\"device\\":\\"Slate-ESP32\\"}");
}

void loop() {
  if (digitalRead(BTN_CHECK) == LOW) {
    Serial.println("{\\"type\\":\\"button\\",\\"action\\":\\"check\\"}");
    delay(400);
  }
  if (digitalRead(BTN_CLEAR) == LOW) {
    Serial.println("{\\"type\\":\\"button\\",\\"action\\":\\"clear\\"}");
    delay(400);
  }
  if (Serial.available()) {
    String msg = Serial.readStringUntil('\\n');
    if (msg.indexOf("celebrate") > -1 || msg.indexOf("pulse") > -1) {
      digitalWrite(LED_PIN, HIGH);
      delay(600);
      digitalWrite(LED_PIN, LOW);
    }
  }
}`;

  const pythonSnippet = `# Raspberry Pi / Python Bridge -> AI Slate WebSocket Relay
# pip install websocket-client
import json, time, websocket

WS_URL = "${relayUrl}"
ws = websocket.create_connection(WS_URL)
ws.send(json.dumps({"type": "hello", "device": "RPi-Slate-Bridge"}))

# Send a physical button press: check | clear | undo | next | prev | voice
ws.send(json.dumps({"type": "button", "action": "check"}))

# Stream a chalk stroke in 0..${preferences.calibration.inputMaxX} x 0..${preferences.calibration.inputMaxY}
ws.send(json.dumps({"type": "stroke_start", "color": "#E8C468"}))
for x in range(100, 500, 25):
    ws.send(json.dumps({"type": "point", "x": x, "y": 240, "penDown": True}))
    time.sleep(0.02)
ws.send(json.dumps({"type": "stroke_end"}))`;

  return (
    <div
      id="hardwareConnectModalBackdrop"
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Connect Hardware"
        className="w-full max-w-2xl max-h-[90vh] bg-[#14231C] border-2 border-[#E8C468]/40 rounded-3xl shadow-2xl text-[#F5F1E6] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 bg-[#182821] border-b border-[#F5F1E6]/10 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#E8C468]/15 border border-[#E8C468]/40 flex items-center justify-center text-[#E8C468]">
              <Plug className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold leading-none">Connect Hardware</h2>
              <p className="text-[11px] text-[#F5F1E6]/60 mt-1">
                {isConnected
                  ? `Connected via ${hwState.transport?.toUpperCase()}: ${hwState.deviceLabel}`
                  : 'Pair USB boards, Wi-Fi bridges, Bluetooth pens, XY plotters, or drawing tablets'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {onOpenBuildGuide && (
              <button
                id="hwModalOpenBuildGuideBtn"
                type="button"
                onClick={() => {
                  onClose();
                  onOpenBuildGuide();
                }}
                className="px-3 py-1.5 rounded-xl bg-[#213A30] hover:bg-[#2A473B] text-[#E8C468] border border-[#E8C468]/30 text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Film className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Build Guide (Video &amp; PDF)</span>
                <span className="sm:hidden">Guide</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-[#F5F1E6]/60 hover:text-[#F5F1E6] hover:bg-[#213A30] transition-colors"
              title="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="px-4 py-2 bg-[#182821]/60 border-b border-[#F5F1E6]/10 flex items-center gap-1.5 overflow-x-auto shrink-0">
          {[
            { id: 'connect' as ModalTab, label: 'Connections', icon: Plug },
            { id: 'stylus' as ModalTab, label: 'Stylus / Tablet', icon: PenTool },
            { id: 'calibration' as ModalTab, label: 'Calibration', icon: Sliders },
            { id: 'code' as ModalTab, label: 'Protocol & Code', icon: Code2 },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors shrink-0 ${
                  active
                    ? 'bg-[#E8C468] text-[#182821]'
                    : 'bg-[#213A30]/70 text-[#F5F1E6]/80 hover:bg-[#213A30]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 scrollbar-thin">
          {(localError || hwState.error) && activeTab === 'connect' && (
            <div className="p-3 rounded-2xl bg-[#E2725B]/15 border border-[#E2725B]/40 text-[#FF8A80] text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{localError || hwState.error}</span>
            </div>
          )}

          {activeTab === 'connect' && (
            <>
              {/* Active Connection Summary & Actions */}
              {isConnected && (
                <div className="p-3.5 rounded-2xl bg-[#8FBF8A]/10 border border-[#8FBF8A]/40 flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Activity className="w-4 h-4 text-[#8FBF8A] shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#8FBF8A] truncate">
                          {hwState.deviceLabel || 'Hardware Connected'}
                        </div>
                        <div className="text-[10px] text-[#F5F1E6]/60 uppercase">
                          Transport: {hwState.transport}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleDisconnect}
                      className="px-3 py-1.5 rounded-xl bg-[#E2725B]/20 hover:bg-[#E2725B]/30 text-[#FF8A80] border border-[#E2725B]/40 text-xs font-bold flex items-center gap-1.5 shrink-0"
                    >
                      <Unplug className="w-3.5 h-3.5" />
                      <span>Disconnect</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleSendTestSignal}
                      className="px-3 py-1.5 rounded-xl bg-[#213A30] hover:bg-[#2A473B] text-[#E8C468] border border-[#E8C468]/30 text-xs font-semibold flex items-center gap-1.5"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Send LED Pulse Test</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => hardwareService.send({ type: 'ping', ts: Date.now() })}
                      className="px-3 py-1.5 rounded-xl bg-[#213A30] hover:bg-[#2A473B] text-[#81D4FA] border border-[#81D4FA]/30 text-xs font-semibold flex items-center gap-1.5"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Ping</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleSendGcode}
                      disabled={lastAutoDrawStrokes.length === 0 || isSendingGcode}
                      className="px-3 py-1.5 rounded-xl bg-[#E8C468] hover:bg-[#f0d182] text-[#182821] text-xs font-bold flex items-center gap-1.5 disabled:opacity-40"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>
                        {isSendingGcode && gcodeProgress
                          ? `Sending ${gcodeProgress.sent}/${gcodeProgress.total}`
                          : 'Send Solution G-code'}
                      </span>
                    </button>
                  </div>
                </div>
              )}

              {/* 1. USB Serial */}
              <div className="p-3.5 rounded-2xl bg-[#182821] border border-[#F5F1E6]/10 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Usb className="w-4 h-4 text-[#E8C468]" />
                    <div>
                      <div className="text-xs font-bold">USB Serial (Arduino / ESP32 / Pico / GRBL Plotter)</div>
                      <div className="text-[10px] text-[#F5F1E6]/55">
                        Direct Web Serial connection over USB cable
                      </div>
                    </div>
                  </div>
                  <select
                    value={preferences.baudRate}
                    onChange={(e) =>
                      onUpdatePreferences({ ...preferences, baudRate: Number(e.target.value) })
                    }
                    className="bg-[#14231C] border border-[#F5F1E6]/15 rounded-lg px-2 py-1 text-xs text-[#F5F1E6] focus:outline-none focus:border-[#E8C468]"
                  >
                    {BAUD_RATES.map((rate) => (
                      <option key={rate} value={rate}>
                        {rate} baud
                      </option>
                    ))}
                  </select>
                </div>

                {!hwState.capabilities.serial && (
                  <p className="text-[11px] text-[#E8C468]/85 bg-[#E8C468]/10 border border-[#E8C468]/25 rounded-xl px-2.5 py-1.5">
                    Web Serial is not available in this browser context. Use Chrome or Edge on desktop (in its own tab), or connect via the Wi-Fi / WebSocket Bridge below.
                  </p>
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isConnecting || !hwState.capabilities.serial}
                    onClick={handleConnectSerial}
                    className="px-3.5 py-2 rounded-xl bg-[#E8C468] hover:bg-[#f0d182] text-[#182821] text-xs font-bold flex items-center gap-1.5 disabled:opacity-40"
                  >
                    <Usb className="w-3.5 h-3.5" />
                    <span>{isConnecting && hwState.transport === 'serial' ? 'Connecting…' : 'Select USB Port'}</span>
                  </button>
                  {lastAutoDrawStrokes.length > 0 && (
                    <button
                      type="button"
                      onClick={handleDownloadGcode}
                      className="px-3 py-2 rounded-xl bg-[#213A30] hover:bg-[#2A473B] text-[#F5F1E6] border border-[#F5F1E6]/15 text-xs font-semibold"
                    >
                      Download .gcode
                    </button>
                  )}
                </div>
              </div>

              {/* 2. WebSocket / Wi-Fi Bridge */}
              <div className="p-3.5 rounded-2xl bg-[#182821] border border-[#F5F1E6]/10 space-y-2.5">
                <div className="flex items-center gap-2">
                  <Wifi className="w-4 h-4 text-[#81D4FA]" />
                  <div>
                    <div className="text-xs font-bold">Wi-Fi / WebSocket Bridge (ESP32 / Raspberry Pi / Local Script)</div>
                    <div className="text-[10px] text-[#F5F1E6]/55">
                      Connects through this app&apos;s built-in relay or any custom ws:// / wss:// bridge
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[10px] text-[#F5F1E6]/60 mb-1">Relay Channel</label>
                    <input
                      type="text"
                      value={preferences.channel}
                      onChange={(e) =>
                        onUpdatePreferences({
                          ...preferences,
                          channel: sanitizeChannelId(e.target.value),
                        })
                      }
                      placeholder="slate-1"
                      className="w-full bg-[#14231C] border border-[#F5F1E6]/15 rounded-xl px-2.5 py-1.5 text-xs text-[#F5F1E6] focus:outline-none focus:border-[#81D4FA]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[10px] text-[#F5F1E6]/60 mb-1">
                      WebSocket URL (leave blank for built-in relay)
                    </label>
                    <input
                      type="text"
                      value={preferences.wsUrl}
                      onChange={(e) =>
                        onUpdatePreferences({ ...preferences, wsUrl: e.target.value })
                      }
                      placeholder={relayUrl}
                      className="w-full bg-[#14231C] border border-[#F5F1E6]/15 rounded-xl px-2.5 py-1.5 text-xs text-[#F5F1E6] placeholder-[#F5F1E6]/35 focus:outline-none focus:border-[#81D4FA]"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={isConnecting}
                    onClick={handleConnectWs}
                    className="px-3.5 py-2 rounded-xl bg-[#81D4FA] hover:bg-[#9ee0fc] text-[#121F19] text-xs font-bold flex items-center gap-1.5 disabled:opacity-40"
                  >
                    <Wifi className="w-3.5 h-3.5" />
                    <span>{isConnecting && hwState.transport === 'websocket' ? 'Connecting…' : 'Connect Bridge'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopy(relayUrl, 'relay-url')}
                    className="px-3 py-2 rounded-xl bg-[#213A30] hover:bg-[#2A473B] text-[#81D4FA] border border-[#81D4FA]/30 text-xs font-semibold flex items-center gap-1.5"
                  >
                    {copiedId === 'relay-url' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedId === 'relay-url' ? 'Copied URL' : 'Copy Relay URL'}</span>
                  </button>
                </div>
              </div>

              {/* 2b. Old Android Tablet (Wireless Pad Mode) */}
              <div className="p-3.5 rounded-2xl bg-[#182821] border border-[#8FBF8A]/30 space-y-2.5">
                <div className="flex items-center gap-2">
                  <Tablet className="w-4 h-4 text-[#8FBF8A]" />
                  <div>
                    <div className="text-xs font-bold">Old Android Tablet (Wireless Drawing Pad &amp; Remote)</div>
                    <div className="text-[10px] text-[#F5F1E6]/55">
                      Open this lightweight link on any old tablet to draw and tap Check / Clear / Undo / Next over Wi-Fi
                    </div>
                  </div>
                </div>

                <div className="px-2.5 py-2 rounded-xl bg-[#111D17] border border-[#F5F1E6]/10 font-mono text-[10px] text-[#8FBF8A] break-all">
                  {`${typeof window !== 'undefined' ? window.location.origin : ''}/?mode=pad&channel=${encodeURIComponent(sanitizeChannelId(preferences.channel))}`}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      const ch = sanitizeChannelId(preferences.channel);
                      const tabletUrl = `${window.location.origin}/?mode=pad&channel=${encodeURIComponent(ch)}`;
                      await handleCopy(tabletUrl, 'tablet-url');
                      if (hwState.status !== 'connected' || hwState.transport !== 'websocket') {
                        await handleConnectWs();
                      }
                      onNotify?.(`Paired #${ch} and copied tablet link! Open it on your Android tablet.`, 'success');
                    }}
                    className="px-3.5 py-2 rounded-xl bg-[#8FBF8A] hover:bg-[#a2cea0] text-[#14231C] text-xs font-bold flex items-center gap-1.5"
                  >
                    {copiedId === 'tablet-url' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedId === 'tablet-url' ? 'Paired & Copied Link' : 'Pair & Copy Tablet Link'}</span>
                  </button>
                  {onOpenTabletPadMode && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenTabletPadMode();
                      }}
                      className="px-3 py-2 rounded-xl bg-[#213A30] hover:bg-[#2A473B] text-[#F5F1E6] border border-[#F5F1E6]/15 text-xs font-semibold flex items-center gap-1.5"
                    >
                      <Tablet className="w-3.5 h-3.5 text-[#8FBF8A]" />
                      <span>Open Pad Mode Here</span>
                    </button>
                  )}
                </div>
              </div>

              {/* 3. Bluetooth (BLE UART) */}
              <div className="p-3.5 rounded-2xl bg-[#182821] border border-[#F5F1E6]/10 space-y-2.5">
                <div className="flex items-center gap-2">
                  <Bluetooth className="w-4 h-4 text-[#8FBF8A]" />
                  <div>
                    <div className="text-xs font-bold">Bluetooth Low Energy (Nordic UART Service)</div>
                    <div className="text-[10px] text-[#F5F1E6]/55">
                      For wireless smart pens, micro:bit, or ESP32-BLE boards
                    </div>
                  </div>
                </div>
                {!hwState.capabilities.bluetooth && (
                  <p className="text-[11px] text-[#E8C468]/85 bg-[#E8C468]/10 border border-[#E8C468]/25 rounded-xl px-2.5 py-1.5">
                    Web Bluetooth is not available in this browser context. Open in Chrome or Edge on a supported device.
                  </p>
                )}
                <button
                  type="button"
                  disabled={isConnecting || !hwState.capabilities.bluetooth}
                  onClick={handleConnectBle}
                  className="px-3.5 py-2 rounded-xl bg-[#8FBF8A] hover:bg-[#a3cfa0] text-[#14231C] text-xs font-bold flex items-center gap-1.5 disabled:opacity-40"
                >
                  <Bluetooth className="w-3.5 h-3.5" />
                  <span>{isConnecting && hwState.transport === 'bluetooth' ? 'Scanning…' : 'Scan Bluetooth Devices'}</span>
                </button>
              </div>

              {/* Auto-Sync Toggles */}
              <div className="p-3.5 rounded-2xl bg-[#182821] border border-[#F5F1E6]/10 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <label className="flex items-start gap-2.5 cursor-pointer text-xs">
                  <input
                    type="checkbox"
                    checked={preferences.autoSendFeedback}
                    onChange={(e) =>
                      onUpdatePreferences({ ...preferences, autoSendFeedback: e.target.checked })
                    }
                    className="mt-0.5 accent-[#E8C468]"
                  />
                  <span>
                    <span className="font-bold block">Sync Grades & Feedback</span>
                    <span className="text-[10px] text-[#F5F1E6]/55">
                      Send score & mood LED signal after each checked answer
                    </span>
                  </span>
                </label>

                <label className="flex items-start gap-2.5 cursor-pointer text-xs">
                  <input
                    type="checkbox"
                    checked={preferences.autoSendSolution}
                    onChange={(e) =>
                      onUpdatePreferences({ ...preferences, autoSendSolution: e.target.checked })
                    }
                    className="mt-0.5 accent-[#E8C468]"
                  />
                  <span>
                    <span className="font-bold block">Auto-Stream G-code to Plotter</span>
                    <span className="text-[10px] text-[#F5F1E6]/55">
                      Send drawing paths automatically when AI solves on board
                    </span>
                  </span>
                </label>
              </div>

              {/* Live Device Log (inside modal only) */}
              <div className="p-3 rounded-2xl bg-[#111D17] border border-[#F5F1E6]/10 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#F5F1E6]/60">
                    Hardware Message Log ({hwState.logs.length})
                  </span>
                  {hwState.logs.length > 0 && (
                    <button
                      type="button"
                      onClick={() => hardwareService.clearLogs()}
                      className="text-[10px] text-[#F5F1E6]/50 hover:text-[#FF8A80] flex items-center gap-1"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Clear</span>
                    </button>
                  )}
                </div>
                <div className="max-h-32 overflow-y-auto space-y-1 font-mono text-[10px] scrollbar-thin">
                  {hwState.logs.length === 0 ? (
                    <div className="text-[#F5F1E6]/35 py-2 text-center">
                      No messages yet. Connect a device to inspect live traffic.
                    </div>
                  ) : (
                    hwState.logs.map((entry) => (
                      <div
                        key={entry.id}
                        className={`px-2 py-1 rounded-lg truncate ${
                          entry.direction === 'in'
                            ? 'bg-[#8FBF8A]/10 text-[#8FBF8A]'
                            : entry.direction === 'out'
                            ? 'bg-[#81D4FA]/10 text-[#81D4FA]'
                            : 'bg-[#F5F1E6]/5 text-[#F5F1E6]/60'
                        }`}
                      >
                        <span className="opacity-60 mr-1.5">
                          {entry.direction === 'in' ? 'RX' : entry.direction === 'out' ? 'TX' : 'SYS'}
                        </span>
                        {entry.summary}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          )}

          {activeTab === 'stylus' && (
            <div className="space-y-3">
              <div className="p-3.5 rounded-2xl bg-[#182821] border border-[#F5F1E6]/10 space-y-1.5">
                <h3 className="text-xs font-bold text-[#E8C468]">Drawing Tablets, Apple Pencil & Stylus Check</h3>
                <p className="text-[11px] text-[#F5F1E6]/70 leading-relaxed">
                  USB and Bluetooth drawing tablets (Wacom, Huion, XP-Pen, Apple Pencil, Surface Pen) work directly on the chalkboard with pressure and tilt support—no extra drivers needed in the browser. Test your stylus below.
                </p>
              </div>

              <div
                className="relative h-48 rounded-2xl bg-[#111D17] border-2 border-dashed border-[#8FBF8A]/40 overflow-hidden touch-none cursor-crosshair select-none"
                onPointerDown={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const x = Math.round(e.clientX - rect.left);
                  const y = Math.round(e.clientY - rect.top);
                  setStylusTrail([{ x, y }]);
                  setStylusInfo({
                    pointerType: e.pointerType || 'unknown',
                    pressure: Math.round((e.pressure || 0) * 100) / 100,
                    tiltX: Math.round(e.tiltX || 0),
                    tiltY: Math.round(e.tiltY || 0),
                    x,
                    y,
                    active: true,
                  });
                }}
                onPointerMove={(e) => {
                  if (!stylusInfo?.active && e.buttons === 0) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  const x = Math.round(e.clientX - rect.left);
                  const y = Math.round(e.clientY - rect.top);
                  setStylusTrail((prev) => [...prev.slice(-80), { x, y }]);
                  setStylusInfo({
                    pointerType: e.pointerType || 'unknown',
                    pressure: Math.round((e.pressure || 0) * 100) / 100,
                    tiltX: Math.round(e.tiltX || 0),
                    tiltY: Math.round(e.tiltY || 0),
                    x,
                    y,
                    active: e.buttons > 0 || e.pressure > 0,
                  });
                }}
                onPointerUp={() =>
                  setStylusInfo((prev) => (prev ? { ...prev, active: false } : null))
                }
                onPointerLeave={() =>
                  setStylusInfo((prev) => (prev ? { ...prev, active: false } : null))
                }
              >
                <svg className="absolute inset-0 w-full h-full pointer-events-none">
                  {stylusTrail.length > 1 && (
                    <polyline
                      fill="none"
                      stroke="#E8C468"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={stylusTrail.map((p) => `${p.x},${p.y}`).join(' ')}
                    />
                  )}
                </svg>
                {!stylusInfo && (
                  <div className="absolute inset-0 flex items-center justify-center text-xs text-[#F5F1E6]/45 pointer-events-none">
                    Tap or draw here with your stylus, pen, or mouse
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                <div className="p-2.5 rounded-xl bg-[#182821] border border-[#F5F1E6]/10">
                  <div className="text-[10px] text-[#F5F1E6]/50 uppercase">Input Type</div>
                  <div className="text-sm font-bold text-[#81D4FA] mt-0.5 capitalize">
                    {stylusInfo?.pointerType || '—'}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-[#182821] border border-[#F5F1E6]/10">
                  <div className="text-[10px] text-[#F5F1E6]/50 uppercase">Pressure</div>
                  <div className="text-sm font-bold text-[#E8C468] mt-0.5 font-mono">
                    {stylusInfo ? `${Math.round(stylusInfo.pressure * 100)}%` : '—'}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-[#182821] border border-[#F5F1E6]/10">
                  <div className="text-[10px] text-[#F5F1E6]/50 uppercase">Tilt X / Y</div>
                  <div className="text-sm font-bold text-[#8FBF8A] mt-0.5 font-mono">
                    {stylusInfo ? `${stylusInfo.tiltX}° / ${stylusInfo.tiltY}°` : '—'}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-[#182821] border border-[#F5F1E6]/10">
                  <div className="text-[10px] text-[#F5F1E6]/50 uppercase">Coords</div>
                  <div className="text-sm font-bold text-[#F5F1E6] mt-0.5 font-mono">
                    {stylusInfo ? `${stylusInfo.x}, ${stylusInfo.y}` : '—'}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'calibration' && (
            <div className="space-y-3">
              <div className="p-3.5 rounded-2xl bg-[#182821] border border-[#F5F1E6]/10 space-y-3">
                <h3 className="text-xs font-bold text-[#E8C468]">Inbound Coordinate Mapping</h3>
                <p className="text-[11px] text-[#F5F1E6]/65">
                  Scales incoming hardware coordinates (e.g. 0–4095 for 12-bit touch/ADC pads, or 0–1000) to fit the full chalkboard canvas.
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] text-[#F5F1E6]/60 mb-1">Input Max X</label>
                    <input
                      type="number"
                      min={10}
                      max={65535}
                      value={preferences.calibration.inputMaxX}
                      onChange={(e) => updateCal({ inputMaxX: Math.max(10, Number(e.target.value) || 1000) })}
                      className="w-full bg-[#14231C] border border-[#F5F1E6]/15 rounded-xl px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#E8C468]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-[#F5F1E6]/60 mb-1">Input Max Y</label>
                    <input
                      type="number"
                      min={10}
                      max={65535}
                      value={preferences.calibration.inputMaxY}
                      onChange={(e) => updateCal({ inputMaxY: Math.max(10, Number(e.target.value) || 700) })}
                      className="w-full bg-[#14231C] border border-[#F5F1E6]/15 rounded-xl px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#E8C468]"
                    />
                  </div>
                </div>
                <div className="flex items-center gap-4 text-xs">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={preferences.calibration.flipX}
                      onChange={(e) => updateCal({ flipX: e.target.checked })}
                      className="accent-[#E8C468]"
                    />
                    <span>Flip X Axis</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={preferences.calibration.flipY}
                      onChange={(e) => updateCal({ flipY: e.target.checked })}
                      className="accent-[#E8C468]"
                    />
                    <span>Flip Y Axis</span>
                  </label>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#182821] border border-[#F5F1E6]/10 space-y-3">
                <h3 className="text-xs font-bold text-[#81D4FA]">XY Plotter / GRBL Output Bounds</h3>
                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[10px] text-[#F5F1E6]/60 mb-1">Width (mm)</label>
                    <input
                      type="number"
                      min={20}
                      max={2000}
                      value={preferences.calibration.plotterWidthMm}
                      onChange={(e) => updateCal({ plotterWidthMm: Math.max(20, Number(e.target.value) || 200) })}
                      className="w-full bg-[#14231C] border border-[#F5F1E6]/15 rounded-xl px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#81D4FA]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-[#F5F1E6]/60 mb-1">Height (mm)</label>
                    <input
                      type="number"
                      min={20}
                      max={2000}
                      value={preferences.calibration.plotterHeightMm}
                      onChange={(e) => updateCal({ plotterHeightMm: Math.max(20, Number(e.target.value) || 140) })}
                      className="w-full bg-[#14231C] border border-[#F5F1E6]/15 rounded-xl px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#81D4FA]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-[#F5F1E6]/60 mb-1">Feed (mm/min)</label>
                    <input
                      type="number"
                      min={100}
                      max={10000}
                      value={preferences.calibration.feedRateMmMin}
                      onChange={(e) => updateCal({ feedRateMmMin: Math.max(100, Number(e.target.value) || 1800) })}
                      className="w-full bg-[#14231C] border border-[#F5F1E6]/15 rounded-xl px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#81D4FA]"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'code' && (
            <div className="space-y-3">
              <div className="p-3 rounded-2xl bg-[#182821] border border-[#F5F1E6]/10 space-y-1.5 text-[11px]">
                <div className="font-bold text-[#E8C468]">Newline-Delimited JSON Messages</div>
                <div className="font-mono text-[10px] text-[#8FBF8A] break-all">
                  Inbound: {'{"type":"button","action":"check|clear|undo|next|prev|voice"}'}
                </div>
                <div className="font-mono text-[10px] text-[#8FBF8A] break-all">
                  Drawing: {'{"type":"point","x":120,"y":240,"penDown":true}'}
                </div>
                <div className="font-mono text-[10px] text-[#81D4FA] break-all">
                  Outbound: {'{"type":"feedback","score":92,"mood":"celebrate","mistakesCount":0}'}
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-[#111D17] border border-[#F5F1E6]/10 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#E8C468]">Arduino / ESP32 USB Sketch</span>
                  <button
                    type="button"
                    onClick={() => handleCopy(arduinoSnippet, 'arduino')}
                    className="px-2 py-1 rounded-lg bg-[#213A30] text-[10px] font-bold text-[#F5F1E6] flex items-center gap-1"
                  >
                    {copiedId === 'arduino' ? <Check className="w-3 h-3 text-[#8FBF8A]" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedId === 'arduino' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <pre className="text-[10px] font-mono text-[#F5F1E6]/85 overflow-x-auto leading-relaxed whitespace-pre">
                  {arduinoSnippet}
                </pre>
              </div>

              <div className="p-3 rounded-2xl bg-[#111D17] border border-[#F5F1E6]/10 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#81D4FA]">Python / Raspberry Pi WebSocket Bridge</span>
                  <button
                    type="button"
                    onClick={() => handleCopy(pythonSnippet, 'python')}
                    className="px-2 py-1 rounded-lg bg-[#213A30] text-[10px] font-bold text-[#F5F1E6] flex items-center gap-1"
                  >
                    {copiedId === 'python' ? <Check className="w-3 h-3 text-[#8FBF8A]" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedId === 'python' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <pre className="text-[10px] font-mono text-[#F5F1E6]/85 overflow-x-auto leading-relaxed whitespace-pre">
                  {pythonSnippet}
                </pre>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-5 py-3 bg-[#182821] border-t border-[#F5F1E6]/10 flex items-center justify-between shrink-0">
          <span className="text-[10px] text-[#F5F1E6]/50">
            Preferences saved locally on this device.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-[#E8C468] hover:bg-[#f0d182] text-[#182821] text-xs font-bold"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
