import React, { useRef, useState } from 'react';
import {
  ArrowUp,
  Car,
  Coins,
  DoorOpen,
  Gauge,
  MapPin,
  Pause,
  Save,
  Settings,
  ShoppingCart,
  Star,
  Sword,
  Swords,
  Hand,
  Trophy,
  Warehouse,
} from 'lucide-react';
import { HudSnapshot } from '../game/types';

interface HubControlsProps {
  hud: HudSnapshot;
  onMove: (x: number, y: number) => void;
  onJump: () => void;
  onInteract: () => void;
  onToggleSword: () => void;
  onToggleAutoSword: () => void;
  onAttack: () => void;
  onOpenSaves: () => void;
  onBackToMenu: () => void;
  onOpenQuickGarage: () => void;
  onOpenShop: () => void;
  onOpenMissions: () => void;
  onOpenMap: () => void;
  onOpenSettings: () => void;
}

export function HubControls({
  hud,
  onMove,
  onJump,
  onInteract,
  onToggleSword,
  onToggleAutoSword,
  onAttack,
  onOpenSaves,
  onBackToMenu,
  onOpenQuickGarage,
  onOpenShop,
  onOpenMissions,
  onOpenMap,
  onOpenSettings,
}: HubControlsProps) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const updateStick = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = Math.max(28, rect.width * 0.36);
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    const nx = dx / maxR;
    const ny = dy / maxR;
    setKnob({ x: dx, y: dy });
    onMove(nx, ny);
  };

  const handleStickDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (pointerIdRef.current !== null) return;
    pointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateStick(e.clientX, e.clientY);
  };

  const handleStickMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    updateStick(e.clientX, e.clientY);
  };

  const handleStickUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0 });
    onMove(0, 0);
  };

  return (
    <div className="absolute inset-0 z-20 pointer-events-none flex flex-col justify-between p-2.5 sm:p-4">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2">
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 flex-wrap">
          <button
            type="button"
            aria-label="Back to main menu"
            onClick={onBackToMenu}
            className="w-9 h-9 rounded-lg bg-slate-950/90 hover:bg-slate-800 border border-white/25 flex items-center justify-center text-white cursor-pointer shadow-lg"
          >
            <Pause className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-1.5 bg-slate-950/90 border border-amber-400/50 pl-2 pr-1.5 py-1 rounded-lg shadow-lg">
            <Coins className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="font-display font-bold tabular-nums text-xs sm:text-sm text-white leading-none">
              {hud.totalCoins.toLocaleString()}
            </span>
            <button
              type="button"
              aria-label="Open shop"
              onClick={onOpenShop}
              className="w-5 h-5 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center justify-center cursor-pointer leading-none"
            >
              +
            </button>
          </div>

          <div className="hidden sm:flex items-center gap-1 bg-slate-950/90 border border-white/20 px-2.5 py-1.5 rounded-lg text-xs font-display font-bold text-amber-300 leading-none shadow-lg">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
            <span>Lv.{hud.highestLevel}</span>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-950/90 border border-sky-400/40 px-2.5 py-1.5 rounded-lg text-xs font-display font-bold text-sky-300 leading-none shadow-lg">
            <span>{hud.hubZone}</span>
          </div>

          <div className="hidden md:flex items-center gap-1 bg-slate-950/90 border border-white/15 px-2.5 py-1.5 rounded-lg text-xs font-display font-bold text-white/90 tabular-nums leading-none shadow-lg">
            <Gauge className="w-3.5 h-3.5 text-emerald-400" />
            <span>0 km/h</span>
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            aria-label="Save and load game"
            onClick={onOpenSaves}
            className="h-9 px-2.5 rounded-lg bg-cyan-950/90 hover:bg-cyan-900 border border-cyan-400/50 flex items-center gap-1.5 text-cyan-200 cursor-pointer shadow-lg"
          >
            <Save className="w-4 h-4" />
            <span className="hidden sm:inline font-display font-bold text-[10px] uppercase tracking-wide">
              Save
            </span>
          </button>
          <button
            type="button"
            aria-label="Open settings"
            onClick={onOpenSettings}
            className="w-9 h-9 rounded-lg bg-slate-950/90 hover:bg-slate-800 border border-white/25 flex items-center justify-center text-white cursor-pointer shadow-lg shrink-0"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Left Vertical Quick Nav (Garage / Shop / Missions / Map) */}
      <div className="pointer-events-auto my-auto flex flex-col gap-1.5 w-16 sm:w-18">
        <button
          type="button"
          onClick={onOpenQuickGarage}
          className="flex flex-col items-center justify-center py-1.5 rounded-xl bg-sky-600/95 hover:bg-sky-500 border border-sky-200/80 text-white cursor-pointer shadow-lg active:scale-95 transition-all"
        >
          <Warehouse className="w-4 h-4" />
          <span className="text-[9px] font-display font-bold uppercase mt-0.5 leading-none">
            Garage
          </span>
        </button>
        <button
          type="button"
          onClick={onOpenShop}
          className="flex flex-col items-center justify-center py-1.5 rounded-xl bg-amber-500/95 hover:bg-amber-400 border border-amber-200/90 text-slate-950 cursor-pointer shadow-lg active:scale-95 transition-all"
        >
          <ShoppingCart className="w-4 h-4" />
          <span className="text-[9px] font-display font-bold uppercase mt-0.5 leading-none">
            Shop
          </span>
        </button>
        <button
          type="button"
          onClick={onOpenMissions}
          className="flex flex-col items-center justify-center py-1.5 rounded-xl bg-indigo-900/95 hover:bg-indigo-800 border border-white/25 text-white cursor-pointer shadow-lg active:scale-95 transition-all"
        >
          <Trophy className="w-4 h-4 text-amber-300" />
          <span className="text-[9px] font-display font-bold uppercase mt-0.5 leading-none">
            Missions
          </span>
        </button>
        <button
          type="button"
          onClick={onOpenMap}
          className="flex flex-col items-center justify-center py-1.5 rounded-xl bg-slate-950/90 hover:bg-slate-800 border border-white/25 text-white cursor-pointer shadow-lg active:scale-95 transition-all"
        >
          <MapPin className="w-4 h-4 text-emerald-400" />
          <span className="text-[9px] font-display font-bold uppercase mt-0.5 leading-none">
            Map
          </span>
        </button>
      </div>

      {/* Bottom Row: Analog Joystick (Left) + Jump / Enter-Exit (Right) */}
      <div className="flex items-end justify-between gap-2">
        {/* Analog Movement Joystick */}
        <div className="flex flex-col items-start gap-1">
          <div className="hidden xl:block text-[10px] text-white/80 bg-slate-950/70 px-2.5 py-0.5 rounded-md">
            WASD Move · Shift Run · Space Jump · Drag Camera 360° · E Enter/Buy
          </div>
          <div
            ref={padRef}
            onPointerDown={handleStickDown}
            onPointerMove={handleStickMove}
            onPointerUp={handleStickUp}
            onPointerCancel={handleStickUp}
            className="pointer-events-auto relative w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-slate-950/70 border-2 border-white/30 shadow-2xl touch-none select-none flex items-center justify-center cursor-grab active:cursor-grabbing"
          >
            {/* Subtle directional chevrons */}
            <span className="absolute top-2 text-white/50 text-[10px]">▲</span>
            <span className="absolute bottom-2 text-white/50 text-[10px]">▼</span>
            <span className="absolute left-2 text-white/50 text-[10px]">◀</span>
            <span className="absolute right-2 text-white/50 text-[10px]">▶</span>
            {/* Inner ring */}
            <div className="w-16 h-16 rounded-full border border-white/15 pointer-events-none" />
            {/* Movable Thumb Knob */}
            <div
              className="absolute w-12 h-12 rounded-full bg-gradient-to-b from-slate-200 to-slate-400 border-2 border-white shadow-[0_4px_12px_rgba(0,0,0,0.6)] pointer-events-none"
              style={{
                transform: `translate(${knob.x}px, ${knob.y}px)`,
              }}
            />
          </div>
        </div>

        {/* Right Action Buttons: Interactive Prompt + JUMP + ENTER/EXIT */}
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          {hud.hubPrompt && (
            <button
              type="button"
              onClick={onInteract}
              className="flex items-center gap-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-xs px-3 py-1.5 rounded-lg border-2 border-white shadow-lg cursor-pointer animate-none"
            >
              {hud.hubPrompt.kind === 'car' ? (
                <Car className="w-4 h-4" />
              ) : (
                <ShoppingCart className="w-4 h-4" />
              )}
              <span>
                {hud.hubPrompt.label} · {hud.hubPrompt.actionLabel}
              </span>
            </button>
          )}

          <div className="grid grid-cols-2 gap-2 items-end">
            {/* Left column: AUTO SWORD (top) + SWORD (bottom) */}
            <div className="flex flex-col gap-2">
              <button
                type="button"
                aria-label="Toggle auto sword"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onToggleAutoSword();
                }}
                className={`w-14 h-14 sm:w-16 sm:h-16 rounded-full active:scale-95 border-2 flex flex-col items-center justify-center shadow-xl cursor-pointer touch-none transition-colors ${
                  hud.autoSword
                    ? 'bg-purple-600/95 hover:bg-purple-500 border-fuchsia-200 text-white shadow-[0_0_18px_rgba(192,132,252,0.85)]'
                    : 'bg-slate-950/88 hover:bg-slate-800 border-purple-400/75 text-purple-200'
                }`}
              >
                <Swords className="w-5 h-5" />
                <span className="font-display font-black text-[7px] sm:text-[8px] tracking-tight mt-0.5 leading-none text-center">
                  AUTO
                </span>
              </button>

              <button
                type="button"
                aria-label="Toggle glowing sword"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onToggleSword();
                }}
                className={`w-14 h-14 sm:w-16 sm:h-16 rounded-full active:scale-95 border-2 flex flex-col items-center justify-center shadow-xl cursor-pointer touch-none transition-colors ${
                  hud.swordEquipped
                    ? 'bg-sky-600/95 hover:bg-sky-500 border-amber-300 text-white shadow-[0_0_18px_rgba(56,189,248,0.8)]'
                    : 'bg-slate-950/88 hover:bg-slate-800 border-amber-400/75 text-amber-200'
                }`}
              >
                <Sword className="w-5 h-5" />
                <span className="font-display font-black text-[8px] tracking-tight mt-0.5 leading-none">
                  SWORD
                </span>
              </button>
            </div>

            {/* Right column: ATTACK + JUMP + ENTER/DRIVE/BUY */}
            <div className="flex flex-col gap-2">
              <button
                type="button"
                aria-label="Attack with sword"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onAttack();
                }}
                className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-gradient-to-b from-cyan-500 to-blue-700 hover:from-cyan-400 hover:to-blue-600 active:scale-95 border-2 border-cyan-100 flex flex-col items-center justify-center text-white shadow-[0_0_16px_rgba(34,211,238,0.55)] cursor-pointer touch-none"
              >
                <Hand className="w-5 h-5" />
                <span className="font-display font-black text-[7px] sm:text-[8px] tracking-wider mt-0.5 leading-none">
                  ATTACK
                </span>
              </button>

              <button
                type="button"
                aria-label="Jump"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onJump();
                }}
                className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-slate-950/88 hover:bg-slate-800 active:scale-95 border-2 border-white/70 flex flex-col items-center justify-center text-white shadow-xl cursor-pointer touch-none"
              >
                <ArrowUp className="w-5 h-5" />
                <span className="font-display font-black text-[8px] tracking-wider mt-0.5 leading-none">
                  JUMP
                </span>
              </button>

              <button
                type="button"
                aria-label="Enter car or interact"
                onClick={onInteract}
                className={`w-14 h-14 sm:w-16 sm:h-16 rounded-full active:scale-95 border-2 flex flex-col items-center justify-center shadow-xl cursor-pointer transition-colors ${
                  hud.hubPrompt
                    ? 'bg-amber-500 hover:bg-amber-400 border-white text-slate-950'
                    : 'bg-slate-950/88 hover:bg-slate-800 border-sky-300/70 text-white'
                }`}
              >
                <DoorOpen className="w-5 h-5" />
                <span className="font-display font-black text-[8px] tracking-tight mt-0.5 leading-none">
                  {hud.hubPrompt ? (hud.hubPrompt.kind === 'car' ? 'DRIVE' : 'BUY') : 'ENTER'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
