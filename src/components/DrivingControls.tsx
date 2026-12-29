import React, { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Disc3, Flame, Zap } from 'lucide-react';
import { DriveMode, GearValue } from '../game/types';

interface SteeringWheelProps {
  externalAngleDeg: number;
  onSteer: (norm: number, active: boolean) => void;
}

export function SteeringWheelControl({ externalAngleDeg, onSteer }: SteeringWheelProps) {
  const wheelRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef<number | null>(null);
  const startXRef = useRef(0);
  const [localAngle, setLocalAngle] = useState<number | null>(null);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (draggingRef.current !== null) return;
    draggingRef.current = e.pointerId;
    startXRef.current = e.clientX;
    e.currentTarget.setPointerCapture(e.pointerId);
    setLocalAngle(0);
    onSteer(0, true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingRef.current !== e.pointerId) return;
    e.stopPropagation();
    const el = wheelRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const dragOffset = e.clientX - startXRef.current;
    const radius = Math.max(44, rect.width * 0.56);
    const norm = Math.max(-1, Math.min(1, dragOffset / radius));
    const rimNorm =
      Math.abs(dragOffset) < 6
        ? Math.max(-1, Math.min(1, (e.clientX - centerX) / (rect.width * 0.55)))
        : norm;
    const deg = rimNorm * 135;
    setLocalAngle(deg);
    onSteer(rimNorm, true);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingRef.current !== e.pointerId) return;
    e.stopPropagation();
    draggingRef.current = null;
    setLocalAngle(null);
    onSteer(0, false);
  };

  const displayAngle = localAngle !== null ? localAngle : externalAngleDeg;

  return (
    <div
      ref={wheelRef}
      role="slider"
      aria-label="Steering wheel"
      aria-valuemin={-135}
      aria-valuemax={135}
      aria-valuenow={Math.round(displayAngle)}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className="relative w-24 h-24 sm:w-28 sm:h-28 md:w-32 md:h-32 cursor-grab active:cursor-grabbing touch-none select-none flex items-center justify-center shrink-0"
    >
      <svg
        viewBox="0 0 120 120"
        className="w-full h-full drop-shadow-[0_6px_14px_rgba(0,0,0,0.65)]"
        style={{
          transform: `rotate(${displayAngle}deg)`,
          transition: localAngle !== null ? 'none' : 'transform 120ms ease-out',
        }}
      >
        <circle cx="60" cy="60" r="47" fill="none" stroke="#0f172a" strokeWidth="14" />
        <circle
          cx="60"
          cy="60"
          r="47"
          fill="none"
          stroke="#475569"
          strokeWidth="10"
          strokeDasharray="3 2"
          opacity="0.6"
        />
        <circle cx="60" cy="60" r="53" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="1.5" />
        <circle cx="60" cy="60" r="40" fill="none" stroke="rgba(0,0,0,0.55)" strokeWidth="1.5" />
        <path d="M18 55 L48 56 L48 66 L18 65 Z" fill="#94a3b8" />
        <path d="M102 55 L72 56 L72 66 L102 65 Z" fill="#94a3b8" />
        <path d="M54 70 L66 70 L63 103 L57 103 Z" fill="#94a3b8" />
        {/* Red racing top stripe */}
        <rect x="55" y="6" width="10" height="14" rx="2" fill="#ef4444" />
        <circle cx="60" cy="60" r="17" fill="#0f172a" stroke="#94a3b8" strokeWidth="2.5" />
        <path d="M52 54 L56 54 L60 66 L64 54 L68 54 L62 69 L58 69 Z" fill="#facc15" />
      </svg>
    </div>
  );
}

interface SteeringButtonsProps {
  onSteerButton: (dir: 'left' | 'right', active: boolean) => void;
}

export function SteeringButtonsControl({ onSteerButton }: SteeringButtonsProps) {
  return (
    <div className="flex items-center gap-2 touch-none select-none shrink-0">
      <button
        type="button"
        aria-label="Steer left"
        onPointerDown={(e) => {
          e.stopPropagation();
          e.currentTarget.setPointerCapture(e.pointerId);
          onSteerButton('left', true);
        }}
        onPointerUp={(e) => {
          e.stopPropagation();
          onSteerButton('left', false);
        }}
        onPointerCancel={() => onSteerButton('left', false)}
        className="w-14 h-14 sm:w-18 sm:h-18 rounded-2xl bg-slate-950/90 hover:bg-slate-800 active:bg-amber-500 active:text-slate-950 border-2 border-white/35 flex items-center justify-center text-white shadow-xl cursor-pointer transition-colors"
      >
        <ChevronLeft className="w-8 h-8" />
      </button>
      <button
        type="button"
        aria-label="Steer right"
        onPointerDown={(e) => {
          e.stopPropagation();
          e.currentTarget.setPointerCapture(e.pointerId);
          onSteerButton('right', true);
        }}
        onPointerUp={(e) => {
          e.stopPropagation();
          onSteerButton('right', false);
        }}
        onPointerCancel={() => onSteerButton('right', false)}
        className="w-14 h-14 sm:w-18 sm:h-18 rounded-2xl bg-slate-950/90 hover:bg-slate-800 active:bg-amber-500 active:text-slate-950 border-2 border-white/35 flex items-center justify-center text-white shadow-xl cursor-pointer transition-colors"
      >
        <ChevronRight className="w-8 h-8" />
      </button>
    </div>
  );
}

interface BoostButtonProps {
  driveMode: DriveMode;
  boostCharge: number;
  boosting: boolean;
  onBoost: (active: boolean) => void;
}

export function BoostButtonControl({
  driveMode,
  boostCharge,
  boosting,
  onBoost,
}: BoostButtonProps) {
  const canBoost = driveMode === 'D' && boostCharge >= 15;

  return (
    <button
      type="button"
      aria-label="Nitro boost"
      onPointerDown={(e) => {
        e.stopPropagation();
        e.currentTarget.setPointerCapture(e.pointerId);
        onBoost(true);
      }}
      onPointerUp={(e) => {
        e.stopPropagation();
        onBoost(false);
      }}
      onPointerCancel={() => onBoost(false)}
      className={`relative overflow-hidden w-16 h-16 sm:w-20 sm:h-20 rounded-full border-[3px] flex flex-col items-center justify-center transition-all cursor-pointer touch-none active:scale-95 shrink-0 ${
        boosting
          ? 'bg-gradient-to-b from-cyan-300 via-sky-400 to-blue-600 border-white text-slate-950 shadow-[0_0_28px_rgba(56,189,248,0.95)]'
          : canBoost
            ? 'bg-gradient-to-b from-sky-400 via-blue-600 to-indigo-800 border-cyan-200 text-white shadow-[0_0_20px_rgba(56,189,248,0.7)]'
            : 'bg-gradient-to-b from-blue-950 to-slate-950 border-sky-400/60 text-sky-200/85 shadow-xl'
      }`}
    >
      {/* Rising charge fill */}
      <div
        className="absolute bottom-0 left-0 right-0 bg-cyan-300/25 pointer-events-none transition-[height] duration-75"
        style={{ height: `${Math.max(0, Math.min(100, boostCharge))}%` }}
      />
      {boosting ? (
        <Flame className="w-6 h-6 sm:w-7 sm:h-7 relative z-10 fill-white text-white" />
      ) : (
        <Zap className="w-6 h-6 sm:w-7 sm:h-7 relative z-10 fill-cyan-200 text-white" />
      )}
      <span className="font-display font-black italic text-[10px] sm:text-[11px] tracking-wider leading-none relative z-10 mt-0.5">
        BOOST
      </span>
      <span className="font-display font-bold text-[8px] sm:text-[9px] tabular-nums leading-none relative z-10 opacity-90">
        {boostCharge}%
      </span>
    </button>
  );
}

interface GearShifterProps {
  driveMode: DriveMode;
  gear: GearValue;
  rpm: number;
  braking: boolean;
  onSetDriveMode: (mode: DriveMode) => void;
  onBrake: (active: boolean) => void;
}

const DRIVE_MODES: Array<{ mode: DriveMode; label: string; activeCls: string }> = [
  { mode: 'P', label: 'Park', activeCls: 'bg-slate-200 text-slate-950 border-white' },
  { mode: 'R', label: 'Reverse', activeCls: 'bg-rose-500 text-white border-rose-200' },
  { mode: 'N', label: 'Neutral', activeCls: 'bg-sky-400 text-slate-950 border-sky-100' },
  { mode: 'D', label: 'Drive', activeCls: 'bg-emerald-500 text-slate-950 border-emerald-200' },
];

export function GearShifterControl({
  driveMode,
  gear,
  rpm,
  braking,
  onSetDriveMode,
  onBrake,
}: GearShifterProps) {
  return (
    <div
      className="flex items-end gap-1.5 sm:gap-2 shrink-0"
      onPointerDown={(e) => e.stopPropagation()}
    >
      {/* Compact Metallic P / R / N / D Shifter (فتيس) - Always fully visible */}
      <div className="bg-slate-950/92 border-2 border-slate-300/70 rounded-xl p-1 sm:p-1.5 flex flex-col gap-1 w-14 sm:w-16 shadow-2xl">
        {/* Live RPM bar + active gear */}
        <div className="flex items-center gap-1 px-0.5">
          <div className="flex-1 h-1 bg-slate-800 rounded-full overflow-hidden">
            <div
              className={`h-full transition-[width] duration-75 ${
                rpm > 0.85 ? 'bg-rose-500' : rpm > 0.62 ? 'bg-amber-400' : 'bg-emerald-400'
              }`}
              style={{ width: `${Math.round(rpm * 100)}%` }}
            />
          </div>
          <span className="font-display font-black text-[9px] text-amber-300 leading-none">
            {driveMode === 'D' && typeof gear === 'number' ? `D${gear}` : driveMode}
          </span>
        </div>

        {/* Vertical P / R / N / D Buttons */}
        <div className="flex flex-col gap-0.5 sm:gap-1">
          {DRIVE_MODES.map((item) => {
            const active = driveMode === item.mode;
            return (
              <button
                key={item.mode}
                type="button"
                aria-label={`${item.label} gear`}
                onClick={() => onSetDriveMode(item.mode)}
                className={`w-full h-6 sm:h-7 rounded-md border font-display font-black text-xs sm:text-sm leading-none transition-all cursor-pointer flex items-center justify-center ${
                  active
                    ? `${item.activeCls} shadow-md`
                    : 'bg-slate-900 border-white/10 text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                {item.mode}
              </button>
            );
          })}
        </div>
      </div>

      {/* Prominent Red BRAKE Button - Bottom-Right Corner */}
      <button
        type="button"
        aria-label="Brake"
        onPointerDown={(e) => {
          e.stopPropagation();
          e.currentTarget.setPointerCapture(e.pointerId);
          onBrake(true);
        }}
        onPointerUp={(e) => {
          e.stopPropagation();
          onBrake(false);
        }}
        onPointerCancel={() => onBrake(false)}
        className={`w-15 h-20 sm:w-18 sm:h-24 rounded-2xl border-2 flex flex-col items-center justify-center gap-1 transition-all cursor-pointer touch-none active:scale-95 shadow-2xl ${
          braking
            ? 'bg-rose-500 border-white text-white shadow-[0_0_24px_rgba(244,63,94,0.95)]'
            : 'bg-gradient-to-b from-red-500 to-red-800 hover:from-red-400 hover:to-red-700 border-red-200 text-white'
        }`}
      >
        <Disc3 className="w-7 h-7 sm:w-8 sm:h-8" />
        <span className="font-display font-black text-[10px] sm:text-xs tracking-wider leading-none">
          BRAKE
        </span>
      </button>
    </div>
  );
}
