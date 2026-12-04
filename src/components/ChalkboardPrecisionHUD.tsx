import React, { useState, useEffect } from 'react';
import { 
  Crosshair, 
  Gauge, 
  Compass, 
  Ruler, 
  Maximize2, 
  Minimize2, 
  X, 
  Activity, 
  Zap, 
  Check, 
  Eye, 
  Sliders,
  Move,
  Layers
} from 'lucide-react';

export interface PrecisionMetrics {
  screenX: number;
  screenY: number;
  worldX: number;
  worldY: number;
  pressure: number; // 0 to 1
  rawPressure: number;
  isDrawing: boolean;
  strokePointsCount: number;
  strokeLength: number;
  angleDeg: number;
  speedPxPerSec: number;
  calculatedWidth: number;
  tiltX: number;
  tiltY: number;
  pointerType: string;
  gridSnapX: number;
  gridSnapY: number;
  gridStep: number;
  isAxisAligned: boolean;
  alignedAxisName?: 'Horizontal (0°)' | 'Vertical (90°)' | 'Diagonal (45°)' | 'Perpendicular (90°)';
  deltaX: number;
  deltaY: number;
}

export interface ChalkboardPrecisionHUDProps {
  metrics: PrecisionMetrics | null;
  isVisible: boolean;
  onToggleVisible: () => void;
  showCrosshairs: boolean;
  onToggleCrosshairs: () => void;
  baseStrokeWidth: number;
  activeColor: string;
  mode: 'pen' | 'erase' | 'pan';
}

const STORAGE_COLLAPSED_KEY = 'slate_precision_hud_collapsed';
const STORAGE_POSITION_KEY = 'slate_precision_hud_pos';

export default function ChalkboardPrecisionHUD({
  metrics,
  isVisible,
  onToggleVisible,
  showCrosshairs,
  onToggleCrosshairs,
  baseStrokeWidth,
  activeColor,
  mode,
}: ChalkboardPrecisionHUDProps) {
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_COLLAPSED_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const [position, setPosition] = useState<'top-left' | 'top-right' | 'bottom-left'>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_POSITION_KEY);
      if (saved === 'top-left' || saved === 'top-right' || saved === 'bottom-left') return saved;
    } catch {
      // ignore
    }
    return 'top-left';
  });

  const handleToggleCollapse = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(STORAGE_COLLAPSED_KEY, String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const cyclePosition = () => {
    setPosition((prev) => {
      const next = prev === 'top-left' ? 'top-right' : prev === 'top-right' ? 'bottom-left' : 'top-left';
      try {
        localStorage.setItem(STORAGE_POSITION_KEY, next);
      } catch {
        // ignore
      }
      return next;
    });
  };

  if (!isVisible) return null;

  // Fallback default metrics when cursor hasn't moved yet
  const data: PrecisionMetrics = metrics || {
    screenX: 0,
    screenY: 0,
    worldX: 0,
    worldY: 0,
    pressure: 0,
    rawPressure: 0,
    isDrawing: false,
    strokePointsCount: 0,
    strokeLength: 0,
    angleDeg: 0,
    speedPxPerSec: 0,
    calculatedWidth: baseStrokeWidth,
    tiltX: 0,
    tiltY: 0,
    pointerType: 'mouse',
    gridSnapX: 0,
    gridSnapY: 0,
    gridStep: 40,
    isAxisAligned: false,
    deltaX: 0,
    deltaY: 0,
  };

  const pressurePercent = Math.round(data.pressure * 100);
  const pressureColor = 
    pressurePercent < 30 ? '#81D4FA' : // Light Touch
    pressurePercent < 70 ? '#E8C468' : // Optimal Chalk Pressure
    '#FF8A80'; // Heavy Pressure

  // Position classes on canvas overlay
  const posClass = 
    position === 'top-left' ? 'top-14 sm:top-16 left-3 sm:left-4' :
    position === 'top-right' ? 'top-14 sm:top-16 right-3 sm:right-4' :
    'bottom-20 left-3 sm:left-4';

  return (
    <>
      {/* Real-time Dynamic Crosshair Overlay across Blackboard Canvas */}
      {showCrosshairs && metrics && (
        <div 
          id="precisionCrosshairOverlay"
          className="absolute inset-0 pointer-events-none z-15 overflow-hidden"
        >
          {/* Horizontal Alignment Laser Line */}
          <div 
            className="absolute left-0 right-0 border-t border-dashed pointer-events-none transition-all duration-75"
            style={{
              top: `${metrics.screenY}px`,
              borderColor: data.isAxisAligned ? '#8FBF8A' : 'rgba(129, 212, 250, 0.45)',
              borderTopWidth: data.isAxisAligned ? '1.5px' : '1px',
              boxShadow: data.isAxisAligned ? '0 0 8px rgba(143, 191, 138, 0.6)' : 'none',
            }}
          >
            <span className="absolute left-2 -top-5 px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-[#14231C]/90 text-[#81D4FA] border border-[#81D4FA]/30 shadow">
              Y: {Math.round(metrics.worldY)} px
            </span>
          </div>

          {/* Vertical Alignment Laser Line */}
          <div 
            className="absolute top-0 bottom-0 border-l border-dashed pointer-events-none transition-all duration-75"
            style={{
              left: `${metrics.screenX}px`,
              borderColor: data.isAxisAligned ? '#8FBF8A' : 'rgba(129, 212, 250, 0.45)',
              borderLeftWidth: data.isAxisAligned ? '1.5px' : '1px',
              boxShadow: data.isAxisAligned ? '0 0 8px rgba(143, 191, 138, 0.6)' : 'none',
            }}
          >
            <span className="absolute top-2 left-1.5 px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-[#14231C]/90 text-[#81D4FA] border border-[#81D4FA]/30 shadow">
              X: {Math.round(metrics.worldX)} px
            </span>
          </div>

          {/* Reticle Target Circle at Cursor */}
          <div 
            className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none flex items-center justify-center transition-transform duration-75"
            style={{
              left: `${metrics.screenX}px`,
              top: `${metrics.screenY}px`,
            }}
          >
            <div 
              className="rounded-full border transition-all"
              style={{
                width: `${Math.max(16, data.calculatedWidth * 3.5)}px`,
                height: `${Math.max(16, data.calculatedWidth * 3.5)}px`,
                borderColor: data.isDrawing ? pressureColor : 'rgba(232, 196, 104, 0.8)',
                boxShadow: data.isDrawing ? `0 0 10px ${pressureColor}99` : '0 0 6px rgba(232, 196, 104, 0.4)',
                borderWidth: '1.5px',
              }}
            />
            {/* Center Cross Dot */}
            <div 
              className="absolute w-1.5 h-1.5 rounded-full"
              style={{ backgroundColor: data.isDrawing ? pressureColor : '#E8C468' }}
            />
          </div>
        </div>
      )}

      {/* Main Precision HUD Telemetry Element */}
      <div 
        id="chalkboardPrecisionHUD"
        onPointerDown={(e) => e.stopPropagation()}
        onWheel={(e) => e.stopPropagation()}
        onTouchStart={(e) => e.stopPropagation()}
        className={`absolute z-30 transition-all duration-200 select-none ${posClass}`}
      >
        {isCollapsed ? (
          /* ========================================================= */
          /* COMPACT MINIMALIST PILL MODE                              */
          /* ========================================================= */
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#14231C]/95 border border-[#81D4FA]/40 shadow-2xl backdrop-blur-md text-xs font-mono animate-in fade-in zoom-in-95 pointer-events-auto">
            <button
              onClick={onToggleCrosshairs}
              className={`p-1 rounded transition-colors ${
                showCrosshairs ? 'text-[#81D4FA] bg-[#81D4FA]/15' : 'text-[#F5F1E6]/50 hover:text-[#F5F1E6]'
              }`}
              title={showCrosshairs ? 'Crosshair laser lines: ON' : 'Crosshair laser lines: OFF'}
            >
              <Crosshair className="w-3.5 h-3.5" />
            </button>

            <div className="flex items-center gap-1.5 text-[#81D4FA]">
              <span className="font-bold text-[#E8C468]">
                X:{Math.round(data.worldX)} Y:{Math.round(data.worldY)}
              </span>
            </div>

            <div className="h-3 w-px bg-[#F5F1E6]/20" />

            <div className="flex items-center gap-1">
              <span className="text-[10px] text-[#F5F1E6]/60 font-sans">Press:</span>
              <span 
                className="font-bold font-mono"
                style={{ color: pressureColor }}
              >
                {pressurePercent}%
              </span>
            </div>

            <div className="h-3 w-px bg-[#F5F1E6]/20" />

            <div className="flex items-center gap-1 text-[#8FBF8A]">
              <span className="text-[10px] text-[#F5F1E6]/60 font-sans">Width:</span>
              <span className="font-bold font-mono text-[11px] text-[#8FBF8A]">
                {data.calculatedWidth.toFixed(1)}px
              </span>
            </div>

            {data.isAxisAligned && (
              <span className="hidden sm:inline-block px-1.5 py-0.5 rounded bg-[#8FBF8A]/20 text-[#8FBF8A] border border-[#8FBF8A]/40 text-[9px] font-bold uppercase font-sans animate-pulse">
                {data.alignedAxisName || 'SNAP'}
              </span>
            )}

            <button
              onClick={cyclePosition}
              className="p-1 rounded text-[#F5F1E6]/60 hover:text-[#F5F1E6] hover:bg-[#213A30] transition-colors"
              title={`Move HUD position (currently ${position})`}
            >
              <Move className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={handleToggleCollapse}
              className="p-1 rounded text-[#F5F1E6]/60 hover:text-[#F5F1E6] hover:bg-[#213A30] transition-colors"
              title="Expand Precision Drafting Telemetry"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          /* ========================================================= */
          /* EXPANDED PROFESSIONAL DRAFTING TELEMETRY PANEL            */
          /* ========================================================= */
          <div className="w-72 sm:w-80 rounded-2xl bg-[#14231C]/96 border-2 border-[#81D4FA]/40 shadow-2xl backdrop-blur-xl p-3 flex flex-col gap-2.5 animate-in fade-in zoom-in-95 pointer-events-auto">
            {/* Header: Title + Telemetry Status Badge + Controls */}
            <div className="flex items-center justify-between pb-1.5 border-b border-[#F5F1E6]/10">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-[#81D4FA]/15 border border-[#81D4FA]/30 text-[#81D4FA]">
                  <Crosshair className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-[#F5F1E6] tracking-wide uppercase">
                      Precision HUD
                    </span>
                    <span className="flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-[#8FBF8A]/15 border border-[#8FBF8A]/30 text-[#8FBF8A] text-[9px] font-mono font-bold">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#8FBF8A] animate-ping" />
                      LIVE
                    </span>
                  </div>
                  <span className="text-[10px] text-[#F5F1E6]/50">
                    Real-time coordinates & pressure sensitivity
                  </span>
                </div>
              </div>

              {/* Action Icons */}
              <div className="flex items-center gap-1">
                <button
                  onClick={cyclePosition}
                  className="p-1 rounded-lg text-[#F5F1E6]/50 hover:text-[#F5F1E6] hover:bg-[#213A30] transition-colors"
                  title={`Dock HUD: Currently ${position}`}
                >
                  <Move className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={handleToggleCollapse}
                  className="p-1 rounded-lg text-[#F5F1E6]/50 hover:text-[#F5F1E6] hover:bg-[#213A30] transition-colors"
                  title="Collapse to Compact Pill"
                >
                  <Minimize2 className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={onToggleVisible}
                  className="p-1 rounded-lg text-[#F5F1E6]/50 hover:text-[#E2725B] hover:bg-[#213A30] transition-colors"
                  title="Hide Precision HUD"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Metric 1: Real-Time Coordinates Display Grid */}
            <div className="grid grid-cols-2 gap-1.5 bg-[#0E1914] p-2 rounded-xl border border-[#F5F1E6]/10">
              {/* World Coordinates */}
              <div className="flex flex-col">
                <span className="text-[10px] uppercase font-bold text-[#81D4FA]/90 flex items-center gap-1">
                  <Ruler className="w-3 h-3 text-[#81D4FA]" />
                  <span>Chalkboard (X, Y)</span>
                </span>
                <div className="font-mono text-sm font-bold text-[#E8C468] tracking-tight mt-0.5">
                  X: {Math.round(data.worldX)} <span className="text-[10px] text-[#F5F1E6]/40 font-normal">px</span>
                </div>
                <div className="font-mono text-sm font-bold text-[#E8C468] tracking-tight">
                  Y: {Math.round(data.worldY)} <span className="text-[10px] text-[#F5F1E6]/40 font-normal">px</span>
                </div>
              </div>

              {/* Grid Snap & Delta */}
              <div className="flex flex-col border-l border-[#F5F1E6]/10 pl-2">
                <span className="text-[10px] uppercase font-bold text-[#8FBF8A]/90 flex items-center gap-1">
                  <Layers className="w-3 h-3 text-[#8FBF8A]" />
                  <span>Grid Snap (40px)</span>
                </span>
                <div className="font-mono text-xs font-semibold text-[#8FBF8A] mt-0.5">
                  ({data.gridSnapX}, {data.gridSnapY})
                </div>
                <div className="text-[10px] font-mono text-[#F5F1E6]/50 mt-1 flex items-center gap-1">
                  <span>Δ:</span>
                  <span>{data.strokeLength > 0 ? `${Math.round(data.strokeLength)}px` : '0px'}</span>
                </div>
              </div>
            </div>

            {/* Metric 2: Stroke Pressure Sensitivity Gauge */}
            <div className="flex flex-col gap-1.5 bg-[#0E1914] p-2 rounded-xl border border-[#F5F1E6]/10">
              <div className="flex items-center justify-between text-xs font-medium">
                <span className="flex items-center gap-1.5 text-[11px] font-bold text-[#F5F1E6]">
                  <Gauge className="w-3.5 h-3.5 text-[#E8C468]" />
                  <span>Stylus Pressure Sensitivity</span>
                </span>
                <div className="flex items-center gap-1 font-mono text-xs font-bold" style={{ color: pressureColor }}>
                  <span>{pressurePercent}%</span>
                  <span className="text-[9px] font-sans opacity-60">
                    ({pressurePercent === 0 ? 'Hover' : pressurePercent < 35 ? 'Soft' : pressurePercent < 75 ? 'Optimal' : 'Heavy'})
                  </span>
                </div>
              </div>

              {/* Dynamic Animated Pressure Meter Bar */}
              <div className="w-full h-2 rounded-full bg-[#1C2B24] overflow-hidden border border-[#F5F1E6]/10 p-0.5 flex items-center">
                <div 
                  className="h-full rounded-full transition-all duration-75 shadow-sm"
                  style={{
                    width: `${Math.max(4, pressurePercent)}%`,
                    background: `linear-gradient(90deg, #81D4FA 0%, #E8C468 60%, #FF8A80 100%)`,
                    boxShadow: `0 0 8px ${pressureColor}80`,
                  }}
                />
              </div>

              {/* Dynamic Line Width Calculation */}
              <div className="flex items-center justify-between text-[11px] pt-1 border-t border-[#F5F1E6]/5">
                <span className="text-[#F5F1E6]/60">Modulated Tip Width:</span>
                <span className="font-mono font-bold text-[#8FBF8A]">
                  {data.calculatedWidth.toFixed(1)} px 
                  <span className="text-[9px] text-[#F5F1E6]/40 font-normal ml-1">
                    (Base: {baseStrokeWidth}px)
                  </span>
                </span>
              </div>
            </div>

            {/* Metric 3: Geometric Angle, Direction & Trajectory Velocity */}
            <div className="grid grid-cols-2 gap-1.5 text-xs">
              {/* Heading Angle */}
              <div className="flex items-center justify-between p-2 rounded-xl bg-[#0E1914] border border-[#F5F1E6]/10">
                <div className="flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5 text-[#81D4FA]" />
                  <span className="text-[10px] uppercase font-bold text-[#F5F1E6]/70">Angle</span>
                </div>
                <span className="font-mono font-bold text-[#81D4FA]">
                  {data.angleDeg.toFixed(1)}°
                </span>
              </div>

              {/* Stroke Velocity */}
              <div className="flex items-center justify-between p-2 rounded-xl bg-[#0E1914] border border-[#F5F1E6]/10">
                <div className="flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5 text-[#E8C468]" />
                  <span className="text-[10px] uppercase font-bold text-[#F5F1E6]/70">Speed</span>
                </div>
                <span className="font-mono font-bold text-[#E8C468]">
                  {Math.round(data.speedPxPerSec)} <span className="text-[9px] font-normal text-[#F5F1E6]/40">px/s</span>
                </span>
              </div>
            </div>

            {/* Metric 4: Live Axis Alignment & Geometric Snap Assistant */}
            {data.isAxisAligned && (
              <div className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-[#8FBF8A]/15 border border-[#8FBF8A]/40 text-[#8FBF8A] text-xs font-semibold animate-in fade-in">
                <div className="flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-[#8FBF8A] animate-pulse" />
                  <span className="text-[11px] font-bold">Geometric Snap:</span>
                </div>
                <span className="font-mono text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-[#8FBF8A]/20">
                  {data.alignedAxisName || 'ALIGNED'}
                </span>
              </div>
            )}

            {/* Footer Quick Precision Toggles */}
            <div className="flex items-center justify-between pt-1 border-t border-[#F5F1E6]/10 text-xs">
              <button
                onClick={onToggleCrosshairs}
                className={`px-2 py-1 rounded-lg flex items-center gap-1.5 text-[11px] font-semibold transition-all ${
                  showCrosshairs
                    ? 'bg-[#81D4FA]/20 text-[#81D4FA] border border-[#81D4FA]/40 shadow-sm'
                    : 'text-[#F5F1E6]/60 hover:text-[#F5F1E6] hover:bg-[#213A30]'
                }`}
                title="Toggle non-destructive precision alignment crosshair laser lines"
              >
                <Crosshair className="w-3 h-3" />
                <span>Crosshairs: {showCrosshairs ? 'ON' : 'OFF'}</span>
              </button>

              <div className="text-[10px] font-mono text-[#F5F1E6]/40 flex items-center gap-1">
                <span>Input:</span>
                <span className="text-[#E8C468] uppercase font-bold">{data.pointerType}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
