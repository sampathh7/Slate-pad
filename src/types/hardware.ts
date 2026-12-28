export type HardwareTransport = 'serial' | 'websocket' | 'bluetooth';

export type HardwareConnectionStatus =
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'error';

export type HardwareButtonAction =
  | 'check'
  | 'clear'
  | 'undo'
  | 'next'
  | 'prev'
  | 'voice'
  | 'solve';

export interface HardwareCalibration {
  /** Logical max X reported by hardware (e.g. 1000, 4095 for 12-bit ADC, or plotter mm width) */
  inputMaxX: number;
  /** Logical max Y reported by hardware */
  inputMaxY: number;
  /** Plotter physical width in millimeters when exporting G-code */
  plotterWidthMm: number;
  /** Plotter physical height in millimeters when exporting G-code */
  plotterHeightMm: number;
  /** Invert horizontal axis */
  flipX: boolean;
  /** Invert vertical axis */
  flipY: boolean;
  /** Feed rate for G-code drawing moves (mm/min) */
  feedRateMmMin: number;
}

export interface HardwarePreferences {
  baudRate: number;
  wsUrl: string;
  channel: string;
  autoSendFeedback: boolean;
  autoSendSolution: boolean;
  calibration: HardwareCalibration;
}

export type HardwareInboundMessage =
  | {
      type: 'point';
      x: number;
      y: number;
      pressure?: number;
      penDown?: boolean;
      color?: string;
    }
  | { type: 'stroke_start'; color?: string; width?: number }
  | { type: 'stroke_end' }
  | { type: 'button'; action: HardwareButtonAction }
  | { type: 'sensor'; name: string; value: number | string | boolean }
  | { type: 'hello'; device?: string; firmware?: string }
  | { type: 'raw'; text: string };

export type HardwareOutboundMessage =
  | {
      type: 'feedback';
      score: number;
      mistakesCount: number;
      mood: 'celebrate' | 'encourage' | 'hint';
      praise: string;
    }
  | {
      type: 'question';
      topic: string;
      text: string;
    }
  | {
      type: 'clear';
    }
  | {
      type: 'ping';
      ts: number;
    }
  | {
      type: 'led';
      color: string;
      pattern: 'solid' | 'pulse' | 'blink';
    };

export interface HardwareLogEntry {
  id: string;
  ts: number;
  direction: 'in' | 'out' | 'sys';
  summary: string;
}

export interface HardwareCapabilities {
  serial: boolean;
  bluetooth: boolean;
  websocket: boolean;
  camera: boolean;
}

export interface HardwareStateSnapshot {
  status: HardwareConnectionStatus;
  transport: HardwareTransport | null;
  deviceLabel: string;
  error: string | null;
  capabilities: HardwareCapabilities;
  logs: HardwareLogEntry[];
}

export const DEFAULT_HARDWARE_CALIBRATION: HardwareCalibration = {
  inputMaxX: 1000,
  inputMaxY: 700,
  plotterWidthMm: 200,
  plotterHeightMm: 140,
  flipX: false,
  flipY: false,
  feedRateMmMin: 1800,
};

export const DEFAULT_HARDWARE_PREFERENCES: HardwarePreferences = {
  baudRate: 115200,
  wsUrl: '',
  channel: 'slate-1',
  autoSendFeedback: true,
  autoSendSolution: false,
  calibration: DEFAULT_HARDWARE_CALIBRATION,
};
