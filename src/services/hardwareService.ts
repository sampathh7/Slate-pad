import { AutoDrawStroke } from '../types';
import {
  DEFAULT_HARDWARE_PREFERENCES,
  HardwareButtonAction,
  HardwareCalibration,
  HardwareCapabilities,
  HardwareConnectionStatus,
  HardwareInboundMessage,
  HardwareLogEntry,
  HardwareOutboundMessage,
  HardwarePreferences,
  HardwareStateSnapshot,
  HardwareTransport,
} from '../types/hardware';

const STORAGE_KEY = 'slate_hardware_preferences_v1';

// Nordic UART Service (NUS) UUIDs commonly used by ESP32-BLE, micro:bit, and Arduino BLE
const NUS_SERVICE_UUID = '6e400001-b5a3-f393-e0a9-e50e24dcca9e';
const NUS_RX_CHAR_UUID = '6e400002-b5a3-f393-e0a9-e50e24dcca9e'; // Write from browser to device
const NUS_TX_CHAR_UUID = '6e400003-b5a3-f393-e0a9-e50e24dcca9e'; // Notify from device to browser

const VALID_BUTTON_ACTIONS = new Set<HardwareButtonAction>([
  'check',
  'clear',
  'undo',
  'next',
  'prev',
  'voice',
  'solve',
]);

export function sanitizeChannelId(input: string): string {
  const cleaned = (input || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
  return cleaned.slice(0, 32) || 'slate-1';
}

export function getDefaultRelayWsUrl(channel: string): string {
  if (typeof window === 'undefined') return '';
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}/ws/hardware?channel=${encodeURIComponent(sanitizeChannelId(channel))}`;
}

export function isValidWsUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'ws:' || parsed.protocol === 'wss:';
  } catch {
    return false;
  }
}

export function detectHardwareCapabilities(): HardwareCapabilities {
  if (typeof navigator === 'undefined') {
    return { serial: false, bluetooth: false, websocket: false, camera: false };
  }
  return {
    serial: 'serial' in navigator,
    bluetooth: 'bluetooth' in navigator,
    websocket: typeof WebSocket !== 'undefined',
    camera: Boolean(navigator.mediaDevices?.getUserMedia),
  };
}

export function loadHardwarePreferences(): HardwarePreferences {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_HARDWARE_PREFERENCES;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_HARDWARE_PREFERENCES,
      ...parsed,
      channel: sanitizeChannelId(parsed?.channel || DEFAULT_HARDWARE_PREFERENCES.channel),
      calibration: {
        ...DEFAULT_HARDWARE_PREFERENCES.calibration,
        ...(parsed?.calibration || {}),
      },
    };
  } catch {
    return DEFAULT_HARDWARE_PREFERENCES;
  }
}

export function saveHardwarePreferences(prefs: HardwarePreferences): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage errors
  }
}

/**
 * Maps an incoming hardware coordinate point onto the chalkboard canvas dimensions.
 */
export function mapHardwarePointToCanvas(
  x: number,
  y: number,
  calibration: HardwareCalibration,
  canvasWidth: number,
  canvasHeight: number
): { x: number; y: number } {
  const maxX = Math.max(1, calibration.inputMaxX);
  const maxY = Math.max(1, calibration.inputMaxY);
  let nx = Math.max(0, Math.min(1, x / maxX));
  let ny = Math.max(0, Math.min(1, y / maxY));
  if (calibration.flipX) nx = 1 - nx;
  if (calibration.flipY) ny = 1 - ny;
  return {
    x: Math.round(nx * canvasWidth * 10) / 10,
    y: Math.round(ny * canvasHeight * 10) / 10,
  };
}

/**
 * Converts chalkboard AutoDrawStroke[] into GRBL-compatible G-code for XY plotters / pen robots.
 */
export function convertStrokesToGcode(
  strokes: AutoDrawStroke[],
  calibration: HardwareCalibration
): string[] {
  const lines: string[] = [
    '; AI Slate Chalkboard -> XY Plotter G-code',
    'G21 ; millimeters',
    'G90 ; absolute positioning',
    'M5 ; pen up',
    `G0 F${Math.max(300, Math.round(calibration.feedRateMmMin * 1.5))}`,
  ];

  // Determine bounding box of strokes so any diagram fits nicely inside plotter bounds
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const s of strokes) {
    if (s.type === 'erase') continue;
    for (const p of s.points || []) {
      if (typeof p.x !== 'number' || typeof p.y !== 'number') continue;
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.x > maxX) maxX = p.x;
      if (p.y > maxY) maxY = p.y;
    }
  }

  if (!Number.isFinite(minX) || !Number.isFinite(minY)) {
    lines.push('; No drawable strokes available');
    return lines;
  }

  const srcW = Math.max(1, maxX - minX);
  const srcH = Math.max(1, maxY - minY);
  const marginMm = 5;
  const targetW = Math.max(10, calibration.plotterWidthMm - marginMm * 2);
  const targetH = Math.max(10, calibration.plotterHeightMm - marginMm * 2);
  const scale = Math.min(targetW / srcW, targetH / srcH);
  const feed = Math.max(100, Math.round(calibration.feedRateMmMin));

  const mapMm = (px: number, py: number) => {
    let x = (px - minX) * scale + marginMm;
    let y = (py - minY) * scale + marginMm;
    if (calibration.flipX) x = calibration.plotterWidthMm - x;
    if (calibration.flipY) y = calibration.plotterHeightMm - y;
    return {
      x: Math.round(x * 100) / 100,
      y: Math.round(y * 100) / 100,
    };
  };

  for (const s of strokes) {
    if (s.type === 'erase' || !s.points || s.points.length < 2) continue;
    const start = mapMm(s.points[0].x, s.points[0].y);
    lines.push(`G0 X${start.x} Y${start.y}`);
    lines.push('M3 S90 ; pen down');
    for (let i = 1; i < s.points.length; i++) {
      const pt = mapMm(s.points[i].x, s.points[i].y);
      lines.push(`G1 X${pt.x} Y${pt.y} F${feed}`);
    }
    lines.push('M5 ; pen up');
  }

  lines.push('G0 X0 Y0 ; return home');
  return lines;
}

/**
 * Safely parses a newline-delimited JSON line or shorthand command from hardware.
 */
export function parseHardwareLine(line: string): HardwareInboundMessage | null {
  const trimmed = line.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith('{')) {
    try {
      const obj = JSON.parse(trimmed);
      if (!obj || typeof obj !== 'object') return null;

      if (obj.type === 'point' && typeof obj.x === 'number' && typeof obj.y === 'number') {
        if (!Number.isFinite(obj.x) || !Number.isFinite(obj.y)) return null;
        return {
          type: 'point',
          x: obj.x,
          y: obj.y,
          pressure: typeof obj.pressure === 'number' && Number.isFinite(obj.pressure) ? obj.pressure : undefined,
          penDown: typeof obj.penDown === 'boolean' ? obj.penDown : true,
          color: typeof obj.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(obj.color) ? obj.color : undefined,
        };
      }
      if (obj.type === 'stroke_start') {
        return {
          type: 'stroke_start',
          color: typeof obj.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(obj.color) ? obj.color : undefined,
          width: typeof obj.width === 'number' && obj.width > 0 && obj.width <= 30 ? obj.width : undefined,
        };
      }
      if (obj.type === 'stroke_end') {
        return { type: 'stroke_end' };
      }
      if (obj.type === 'button' && VALID_BUTTON_ACTIONS.has(obj.action)) {
        return { type: 'button', action: obj.action };
      }
      if (obj.type === 'sensor' && typeof obj.name === 'string') {
        const val = obj.value;
        if (typeof val === 'number' || typeof val === 'string' || typeof val === 'boolean') {
          return { type: 'sensor', name: obj.name.slice(0, 40), value: typeof val === 'string' ? val.slice(0, 80) : val };
        }
      }
      if (obj.type === 'hello') {
        return {
          type: 'hello',
          device: typeof obj.device === 'string' ? obj.device.slice(0, 60) : undefined,
          firmware: typeof obj.firmware === 'string' ? obj.firmware.slice(0, 40) : undefined,
        };
      }
    } catch {
      return { type: 'raw', text: trimmed.slice(0, 120) };
    }
  }

  // Shorthand plain-text protocol: BTN:check, PT:120,340,1
  const upper = trimmed.toUpperCase();
  if (upper.startsWith('BTN:')) {
    const act = trimmed.slice(4).trim().toLowerCase() as HardwareButtonAction;
    if (VALID_BUTTON_ACTIONS.has(act)) {
      return { type: 'button', action: act };
    }
  }
  if (upper.startsWith('PT:')) {
    const parts = trimmed.slice(3).split(',').map((s) => Number(s.trim()));
    if (parts.length >= 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1])) {
      return {
        type: 'point',
        x: parts[0],
        y: parts[1],
        penDown: parts.length >= 3 ? parts[2] > 0 : true,
      };
    }
  }

  return { type: 'raw', text: trimmed.slice(0, 120) };
}

type StateListener = (state: HardwareStateSnapshot) => void;
type MessageListener = (msg: HardwareInboundMessage) => void;

class HardwareService {
  private status: HardwareConnectionStatus = 'disconnected';
  private transport: HardwareTransport | null = null;
  private deviceLabel = '';
  private error: string | null = null;
  private logs: HardwareLogEntry[] = [];

  private stateListeners = new Set<StateListener>();
  private messageListeners = new Set<MessageListener>();

  // Active transport handles
  private serialPort: any = null;
  private serialReader: any = null;
  private serialWriter: any = null;
  private serialReading = false;

  private ws: WebSocket | null = null;

  private bleDevice: any = null;
  private bleRxChar: any = null;
  private bleTxChar: any = null;

  private rxBuffer = '';
  private textEncoder = new TextEncoder();
  private textDecoder = new TextDecoder();

  getSnapshot(): HardwareStateSnapshot {
    return {
      status: this.status,
      transport: this.transport,
      deviceLabel: this.deviceLabel,
      error: this.error,
      capabilities: detectHardwareCapabilities(),
      logs: this.logs,
    };
  }

  subscribeState(listener: StateListener): () => void {
    this.stateListeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.stateListeners.delete(listener);
    };
  }

  subscribeMessages(listener: MessageListener): () => void {
    this.messageListeners.add(listener);
    return () => {
      this.messageListeners.delete(listener);
    };
  }

  clearLogs(): void {
    this.logs = [];
    this.emitState();
  }

  private emitState(): void {
    const snap = this.getSnapshot();
    this.stateListeners.forEach((cb) => cb(snap));
  }

  private addLog(direction: HardwareLogEntry['direction'], summary: string): void {
    const entry: HardwareLogEntry = {
      id: `hw-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      ts: Date.now(),
      direction,
      summary: summary.slice(0, 140),
    };
    this.logs = [entry, ...this.logs].slice(0, 60);
    this.emitState();
  }

  private handleIncomingLine(line: string): void {
    const msg = parseHardwareLine(line);
    if (!msg) return;
    if (msg.type === 'hello' && msg.device) {
      this.deviceLabel = msg.device;
      this.emitState();
    }
    // Avoid flooding logs with every point coordinate
    if (msg.type !== 'point') {
      this.addLog('in', line.trim());
    }
    this.messageListeners.forEach((cb) => cb(msg));
  }

  private handleChunk(text: string): void {
    this.rxBuffer += text;
    if (this.rxBuffer.length > 16384) {
      this.rxBuffer = this.rxBuffer.slice(-4096);
    }
    let idx = this.rxBuffer.indexOf('\n');
    while (idx !== -1) {
      const line = this.rxBuffer.slice(0, idx);
      this.rxBuffer = this.rxBuffer.slice(idx + 1);
      this.handleIncomingLine(line);
      idx = this.rxBuffer.indexOf('\n');
    }
  }

  async connectSerial(baudRate: number): Promise<void> {
    const nav = navigator as any;
    if (!nav.serial) {
      this.status = 'error';
      this.error = 'Web Serial is not supported in this browser. Open this app in Chrome or Edge on desktop.';
      this.emitState();
      throw new Error(this.error);
    }

    await this.disconnect();
    this.status = 'connecting';
    this.transport = 'serial';
    this.error = null;
    this.emitState();

    try {
      const port = await nav.serial.requestPort();
      await port.open({ baudRate: Number(baudRate) || 115200 });
      this.serialPort = port;
      this.serialWriter = port.writable?.getWriter() || null;

      const info = port.getInfo?.();
      this.deviceLabel = info?.usbVendorId
        ? `USB Serial (0x${info.usbVendorId.toString(16).toUpperCase()})`
        : `USB Serial (${baudRate} baud)`;

      this.status = 'connected';
      this.addLog('sys', `Connected via Web Serial at ${baudRate} baud`);
      this.emitState();

      this.serialReading = true;
      this.readSerialLoop(port);
    } catch (err: any) {
      const msg =
        err?.name === 'NotFoundError'
          ? 'No serial port selected.'
          : err?.name === 'SecurityError'
          ? 'Serial access was blocked by the browser or embedded frame. Try opening the app in its own tab.'
          : err?.message || 'Failed to open USB serial device.';
      this.status = 'error';
      this.transport = null;
      this.error = msg;
      this.addLog('sys', `Serial error: ${msg}`);
      this.emitState();
      throw new Error(msg);
    }
  }

  private async readSerialLoop(port: any): Promise<void> {
    if (!port.readable) return;
    try {
      const reader = port.readable.getReader();
      this.serialReader = reader;
      while (this.serialReading) {
        const { value, done } = await reader.read();
        if (done) break;
        if (value) {
          this.handleChunk(this.textDecoder.decode(value, { stream: true }));
        }
      }
    } catch (err: any) {
      if (this.serialReading) {
        this.addLog('sys', `Serial read ended: ${err?.message || 'disconnected'}`);
        await this.disconnect();
      }
    } finally {
      try {
        this.serialReader?.releaseLock?.();
      } catch {}
      this.serialReader = null;
    }
  }

  async connectWebSocket(url: string): Promise<void> {
    if (!isValidWsUrl(url)) {
      const msg = 'Enter a valid ws:// or wss:// WebSocket URL.';
      this.status = 'error';
      this.error = msg;
      this.emitState();
      throw new Error(msg);
    }

    await this.disconnect();
    this.status = 'connecting';
    this.transport = 'websocket';
    this.error = null;
    this.emitState();

    return new Promise<void>((resolve, reject) => {
      try {
        const socket = new WebSocket(url);
        this.ws = socket;

        const timeout = window.setTimeout(() => {
          if (socket.readyState !== WebSocket.OPEN) {
            socket.close();
            const msg = 'Timed out connecting to hardware WebSocket bridge.';
            this.status = 'error';
            this.transport = null;
            this.error = msg;
            this.addLog('sys', msg);
            this.emitState();
            reject(new Error(msg));
          }
        }, 8000);

        socket.onopen = () => {
          window.clearTimeout(timeout);
          this.status = 'connected';
          try {
            const parsed = new URL(url);
            const ch = parsed.searchParams.get('channel');
            this.deviceLabel = ch ? `${parsed.host} (#${ch})` : parsed.host;
          } catch {
            this.deviceLabel = 'WebSocket Bridge';
          }
          this.addLog('sys', `Connected to ${this.deviceLabel}`);
          this.emitState();
          this.send({ type: 'ping', ts: Date.now() }).catch(() => {});
          resolve();
        };

        socket.onmessage = (event) => {
          if (typeof event.data === 'string') {
            this.handleIncomingLine(event.data);
          }
        };

        socket.onerror = () => {
          window.clearTimeout(timeout);
          const msg = 'WebSocket connection failed. Verify the URL and make sure your bridge is running.';
          if (this.status === 'connecting') {
            this.status = 'error';
            this.transport = null;
            this.error = msg;
            this.addLog('sys', msg);
            this.emitState();
            reject(new Error(msg));
          }
        };

        socket.onclose = () => {
          window.clearTimeout(timeout);
          if (this.ws === socket) {
            this.ws = null;
            if (this.status === 'connected') {
              this.status = 'disconnected';
              this.transport = null;
              this.deviceLabel = '';
              this.addLog('sys', 'WebSocket disconnected');
              this.emitState();
            }
          }
        };
      } catch (err: any) {
        const msg = err?.message || 'Unable to open WebSocket connection.';
        this.status = 'error';
        this.transport = null;
        this.error = msg;
        this.emitState();
        reject(new Error(msg));
      }
    });
  }

  async connectBluetooth(): Promise<void> {
    const nav = navigator as any;
    if (!nav.bluetooth) {
      const msg = 'Web Bluetooth is not supported in this browser. Open this app in Chrome or Edge.';
      this.status = 'error';
      this.error = msg;
      this.emitState();
      throw new Error(msg);
    }

    await this.disconnect();
    this.status = 'connecting';
    this.transport = 'bluetooth';
    this.error = null;
    this.emitState();

    try {
      const device = await nav.bluetooth.requestDevice({
        filters: [{ services: [NUS_SERVICE_UUID] }],
        optionalServices: [NUS_SERVICE_UUID],
      });

      const onDisconnected = () => {
        if (this.bleDevice === device) {
          this.status = 'disconnected';
          this.transport = null;
          this.deviceLabel = '';
          this.bleDevice = null;
          this.bleRxChar = null;
          this.bleTxChar = null;
          this.addLog('sys', 'Bluetooth device disconnected');
          this.emitState();
        }
      };

      device.addEventListener('gattserverdisconnected', onDisconnected);

      const server = await device.gatt.connect();
      const service = await server.getPrimaryService(NUS_SERVICE_UUID);
      const rxChar = await service.getCharacteristic(NUS_RX_CHAR_UUID);
      const txChar = await service.getCharacteristic(NUS_TX_CHAR_UUID);

      await txChar.startNotifications();
      txChar.addEventListener('characteristicvaluechanged', (event: any) => {
        const value: DataView | undefined = event.target?.value;
        if (value) {
          this.handleChunk(this.textDecoder.decode(value, { stream: true }));
        }
      });

      this.bleDevice = device;
      this.bleRxChar = rxChar;
      this.bleTxChar = txChar;
      this.deviceLabel = device.name || 'BLE UART Device';
      this.status = 'connected';
      this.addLog('sys', `Connected to BLE device: ${this.deviceLabel}`);
      this.emitState();
    } catch (err: any) {
      const msg =
        err?.name === 'NotFoundError'
          ? 'No compatible Bluetooth UART device selected.'
          : err?.name === 'SecurityError'
          ? 'Bluetooth access was blocked by the browser or embedded frame. Open in a standalone tab.'
          : err?.message || 'Failed to connect via Web Bluetooth.';
      this.status = 'error';
      this.transport = null;
      this.error = msg;
      this.addLog('sys', `BLE error: ${msg}`);
      this.emitState();
      throw new Error(msg);
    }
  }

  async sendRawLine(line: string): Promise<boolean> {
    if (this.status !== 'connected') return false;
    const payload = line.endsWith('\n') ? line : `${line}\n`;

    try {
      if (this.transport === 'serial' && this.serialWriter) {
        await this.serialWriter.write(this.textEncoder.encode(payload));
        this.addLog('out', line.trim());
        return true;
      }

      if (this.transport === 'websocket' && this.ws?.readyState === WebSocket.OPEN) {
        this.ws.send(line.trim());
        this.addLog('out', line.trim());
        return true;
      }

      if (this.transport === 'bluetooth' && this.bleRxChar) {
        const bytes = this.textEncoder.encode(payload);
        // Chunk into 20-byte BLE packets for universal compatibility
        for (let i = 0; i < bytes.length; i += 20) {
          const chunk = bytes.slice(i, i + 20);
          await this.bleRxChar.writeValue(chunk);
        }
        this.addLog('out', line.trim());
        return true;
      }
    } catch (err: any) {
      this.addLog('sys', `Send failed: ${err?.message || 'unknown error'}`);
      return false;
    }

    return false;
  }

  async send(message: HardwareOutboundMessage): Promise<boolean> {
    return this.sendRawLine(JSON.stringify(message));
  }

  async sendGcodeLines(lines: string[], onProgress?: (sent: number, total: number) => void): Promise<number> {
    let sent = 0;
    const executable = lines.filter((l) => l.trim() && !l.trim().startsWith(';'));
    for (let i = 0; i < executable.length; i++) {
      const ok = await this.sendRawLine(executable[i]);
      if (!ok) break;
      sent++;
      onProgress?.(sent, executable.length);
      // Small pacing delay so microcontroller serial buffers don't overflow
      await new Promise((r) => setTimeout(r, 20));
    }
    return sent;
  }

  async disconnect(): Promise<void> {
    this.serialReading = false;
    this.rxBuffer = '';

    if (this.serialReader) {
      try {
        await this.serialReader.cancel();
      } catch {}
      this.serialReader = null;
    }
    if (this.serialWriter) {
      try {
        this.serialWriter.releaseLock();
      } catch {}
      this.serialWriter = null;
    }
    if (this.serialPort) {
      try {
        await this.serialPort.close();
      } catch {}
      this.serialPort = null;
    }
    if (this.ws) {
      const s = this.ws;
      this.ws = null;
      try {
        s.close();
      } catch {}
    }
    if (this.bleDevice?.gatt?.connected) {
      try {
        this.bleDevice.gatt.disconnect();
      } catch {}
    }
    this.bleDevice = null;
    this.bleRxChar = null;
    this.bleTxChar = null;

    if (this.status !== 'disconnected') {
      this.status = 'disconnected';
      this.transport = null;
      this.deviceLabel = '';
      this.addLog('sys', 'Disconnected');
      this.emitState();
    }
  }
}

export const hardwareService = new HardwareService();
