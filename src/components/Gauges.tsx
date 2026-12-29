import { Fuel } from 'lucide-react';
import { GearValue } from '../game/types';

interface DashboardGaugesProps {
  speedKmh: number;
  fuel: number;
  gear: GearValue;
  boosting: boolean;
}

export function DashboardGauges({ speedKmh, fuel, gear, boosting }: DashboardGaugesProps) {
  const safeFuel = Math.max(0, Math.min(100, Math.round(fuel)));
  const isLowFuel = safeFuel <= 22;
  const fuelColor = isLowFuel
    ? 'bg-rose-500'
    : safeFuel <= 45
      ? 'bg-amber-400'
      : 'bg-gradient-to-r from-emerald-500 to-lime-400';

  return (
    <div className="bg-slate-950/90 border-2 border-sky-400/50 rounded-xl px-2.5 sm:px-3.5 py-1.5 sm:py-2 flex flex-col gap-1 pointer-events-none select-none shadow-2xl min-w-[128px] sm:min-w-[180px]">
      {/* Top Row: Compact Speed + Gear */}
      <div className="flex items-center justify-between gap-2 text-[10px] sm:text-xs font-display font-bold leading-none">
        <span className={`tabular-nums ${boosting ? 'text-cyan-300' : 'text-white'}`}>
          {speedKmh} <span className="text-[9px] text-slate-400">KM/H</span>
        </span>
        <span className="text-amber-300">
          {typeof gear === 'number' ? `D${gear}` : gear}
        </span>
      </div>

      {/* Horizontal Fuel Bar (matching screenshot) */}
      <div className="flex items-center gap-1.5">
        <Fuel
          className={`w-3.5 h-3.5 shrink-0 ${isLowFuel ? 'text-rose-400' : 'text-amber-400'}`}
        />
        <span className="hidden sm:inline font-display font-black text-[9px] tracking-wider text-amber-300 leading-none">
          FUEL
        </span>
        <div className="flex-1 h-2.5 sm:h-3 bg-slate-800 rounded-md overflow-hidden border border-white/15">
          <div
            className={`h-full transition-[width] duration-100 ${fuelColor}`}
            style={{ width: `${safeFuel}%` }}
          />
        </div>
        <span
          className={`font-display font-bold text-[10px] sm:text-xs tabular-nums leading-none ${
            isLowFuel ? 'text-rose-400' : 'text-white'
          }`}
        >
          {safeFuel}%
        </span>
      </div>
    </div>
  );
}
