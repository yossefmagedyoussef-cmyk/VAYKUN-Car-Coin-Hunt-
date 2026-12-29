import React from 'react';
import {
  Check,
  Coins,
  Flame,
  FolderOpen,
  Fuel,
  Gift,
  Lock,
  Magnet,
  MapPin,
  Save,
  Settings,
  Shield,
  ShoppingCart,
  Trash2,
  Trophy,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import {
  ACHIEVEMENTS,
  HudSnapshot,
  LEVEL_THEMES,
  MISSIONS,
  OwnedBoosts,
  SHOP_ITEMS,
} from '../game/types';

export type MenuModalId =
  | null
  | 'missions'
  | 'shop'
  | 'achievements'
  | 'daily'
  | 'map'
  | 'saves'
  | 'settings';

interface MenuModalsProps {
  active: MenuModalId;
  hud: HudSnapshot;
  onClose: () => void;
  onClaimMission: (id: string) => void;
  onClaimAchievement: (id: string) => void;
  onClaimDaily: () => void;
  onBuyItem: (id: keyof OwnedBoosts) => void;
  onSelectLevel: (lvl: number) => void;
  onToggleMute: () => void;
  onToggleCamera: () => void;
  onToggleSteerMode: () => void;
  onSaveGame: (slot?: number) => void;
  onLoadSlot: (slot: number) => void;
  onDeleteSlot: (slot: number) => void;
  onResetProgress: () => void;
}

function getStatValue(hud: HudSnapshot, stat: 'coins' | 'level' | 'combo' | 'boss' | 'cars'): number {
  if (stat === 'coins') return hud.totalCoinsCollected;
  if (stat === 'level') return hud.highestLevel;
  if (stat === 'combo') return hud.maxCombo;
  if (stat === 'boss') return hud.bossesDefeated;
  return hud.unlockedCarIds.length;
}

function ShopIcon({ id }: { id: keyof OwnedBoosts }) {
  if (id === 'fuelPack') return <Fuel className="w-5 h-5 text-rose-400" />;
  if (id === 'shieldPack') return <Shield className="w-5 h-5 text-sky-400" />;
  if (id === 'turboStart') return <Zap className="w-5 h-5 text-amber-400" />;
  return <Magnet className="w-5 h-5 text-purple-400" />;
}

export function MenuModals({
  active,
  hud,
  onClose,
  onClaimMission,
  onClaimAchievement,
  onClaimDaily,
  onBuyItem,
  onSelectLevel,
  onToggleMute,
  onToggleCamera,
  onToggleSteerMode,
  onSaveGame,
  onLoadSlot,
  onDeleteSlot,
  onResetProgress,
}: MenuModalsProps) {
  if (!active) return null;

  const isMissions = active === 'missions';
  const isAchievements = active === 'achievements';
  const list = isMissions ? MISSIONS : ACHIEVEMENTS;
  const claimedIds = isMissions ? hud.claimedMissionIds : hud.claimedAchievementIds;

  return (
    <div
      className="fixed inset-0 z-50 pointer-events-auto flex items-center justify-center bg-slate-950/75 p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[86vh] overflow-y-auto bg-slate-900 border border-white/15 rounded-2xl p-4 sm:p-5 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            {isMissions && <Trophy className="w-5 h-5 text-emerald-400" />}
            {isAchievements && <Trophy className="w-5 h-5 text-amber-400" />}
            {active === 'shop' && <ShoppingCart className="w-5 h-5 text-sky-400" />}
            {active === 'daily' && <Gift className="w-5 h-5 text-rose-400" />}
            {active === 'map' && <MapPin className="w-5 h-5 text-amber-400" />}
            {active === 'saves' && <Save className="w-5 h-5 text-cyan-400" />}
            {active === 'settings' && <Settings className="w-5 h-5 text-slate-300" />}
            <h3 className="font-display text-xl font-bold tracking-wide text-white uppercase">
              {active === 'daily'
                ? 'Daily Reward'
                : active === 'saves'
                  ? 'Save & Load'
                  : active}
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 bg-slate-950 border border-white/10 px-2.5 py-1 rounded-lg">
              <Coins className="w-3.5 h-3.5 text-amber-400" />
              <span className="font-display text-sm font-bold tabular-nums text-white">
                {hud.totalCoins.toLocaleString()}
              </span>
            </div>
            <button
              type="button"
              aria-label="Close"
              onClick={(e) => {
                e.stopPropagation();
                onClose();
              }}
              className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-rose-600 active:scale-95 flex items-center justify-center text-white cursor-pointer transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* MISSIONS / ACHIEVEMENTS */}
        {(isMissions || isAchievements) && (
          <div className="space-y-2.5">
            {list.map((item) => {
              const value = Math.min(item.target, getStatValue(hud, item.stat));
              const done = value >= item.target;
              const claimed = claimedIds.includes(item.id);
              return (
                <div
                  key={item.id}
                  className={`flex items-center justify-between gap-3 p-3 rounded-xl border ${
                    done && !claimed
                      ? 'bg-emerald-950/40 border-emerald-400/50'
                      : 'bg-slate-950/70 border-white/10'
                  }`}
                >
                  <div className="flex-1 min-w-0">
                    <div className="font-display font-bold text-sm text-white truncate">
                      {item.title}
                    </div>
                    <div className="text-[11px] text-slate-300">{item.desc}</div>
                    <div className="mt-1.5 flex items-center gap-2">
                      <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-amber-400"
                          style={{ width: `${Math.round((value / item.target) * 100)}%` }}
                        />
                      </div>
                      <span className="text-[10px] font-semibold text-slate-300 tabular-nums">
                        {value}/{item.target}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!done || claimed}
                    onClick={() =>
                      isMissions ? onClaimMission(item.id) : onClaimAchievement(item.id)
                    }
                    className={`px-3.5 py-2 rounded-lg font-display font-bold text-xs whitespace-nowrap transition-colors ${
                      claimed
                        ? 'bg-slate-800 text-emerald-400 cursor-default'
                        : done
                          ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer'
                          : 'bg-slate-800/80 text-amber-300/80 cursor-not-allowed'
                    }`}
                  >
                    {claimed ? (
                      <span className="flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" /> Done
                      </span>
                    ) : (
                      `+${item.reward}`
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* SHOP */}
        {active === 'shop' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {SHOP_ITEMS.map((item) => {
              const owned = hud.ownedBoosts[item.id] ?? 0;
              const affordable = hud.totalCoins >= item.price;
              return (
                <div
                  key={item.id}
                  className="bg-slate-950/75 border border-white/10 rounded-xl p-3 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start gap-2.5">
                    <div className="w-10 h-10 rounded-lg bg-slate-900 border border-white/10 flex items-center justify-center shrink-0">
                      <ShopIcon id={item.id} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-display font-bold text-sm text-white truncate">
                          {item.name}
                        </span>
                        {owned > 0 && (
                          <span className="text-[10px] font-bold text-emerald-400 tabular-nums">
                            x{owned}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 leading-snug mt-0.5">{item.desc}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!affordable}
                    onClick={() => onBuyItem(item.id)}
                    className={`w-full py-2 rounded-lg font-display font-bold text-xs flex items-center justify-center gap-1.5 transition-colors ${
                      affordable
                        ? 'bg-sky-500 hover:bg-sky-400 text-slate-950 cursor-pointer'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <Coins className="w-3.5 h-3.5" />
                    <span className="tabular-nums">Buy · {item.price}</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* DAILY REWARD */}
        {active === 'daily' && (
          <div className="text-center space-y-4 py-2">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-amber-500/15 border border-amber-400/40 text-amber-400">
              <Gift className="w-8 h-8" />
            </div>
            <div>
              <div className="font-display text-2xl font-bold text-white tabular-nums">
                +{100 + Math.min(hud.dailyStreak, 6) * 25} Coins
              </div>
              <p className="text-xs text-slate-300 mt-1">
                Streak Day {hud.dailyStreak + (hud.dailyAvailable ? 1 : 0)} · Come back daily for bigger bonuses!
              </p>
            </div>
            <button
              type="button"
              disabled={!hud.dailyAvailable}
              onClick={onClaimDaily}
              className={`px-8 py-3 rounded-xl font-display font-bold text-base transition-colors ${
                hud.dailyAvailable
                  ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                  : 'bg-slate-800 text-slate-400 cursor-not-allowed'
              }`}
            >
              {hud.dailyAvailable ? 'Claim Reward' : 'Claimed Today'}
            </button>
          </div>
        )}

        {/* MAP / TRACK SELECT */}
        {active === 'map' && (
          <div className="grid grid-cols-2 gap-2.5">
            {LEVEL_THEMES.map((theme) => {
              const lvl = theme.startLevel;
              const unlocked = lvl <= hud.highestLevel;
              return (
                <button
                  key={theme.id}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => {
                    onSelectLevel(lvl);
                    onClose();
                  }}
                  className={`p-3 rounded-xl border text-left transition-colors ${
                    unlocked
                      ? 'bg-slate-950/80 border-amber-400/40 hover:border-amber-400 cursor-pointer'
                      : 'bg-slate-950/50 border-white/10 opacity-60 cursor-not-allowed'
                  }`}
                >
                  <div
                    className="w-full h-9 rounded-lg mb-2 border border-white/10 flex items-center justify-between px-2"
                    style={{
                      background: `linear-gradient(135deg, ${theme.skyTop} 0%, ${theme.skyHorizon} 100%)`,
                    }}
                  >
                    <span className="text-base leading-none drop-shadow">{theme.flag}</span>
                    {!unlocked && <Lock className="w-4 h-4 text-white drop-shadow" />}
                  </div>
                  <div className="font-display font-bold text-sm text-white truncate">
                    {theme.country} · {theme.city}
                  </div>
                  <div className="text-[11px] text-amber-300 tabular-nums">
                    Levels {theme.startLevel}–{theme.endLevel}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* SAVE / LOAD SLOTS */}
        {active === 'saves' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-950/80 border border-cyan-400/30 rounded-xl p-3">
              <div>
                <div className="font-display font-bold text-xs uppercase tracking-wider text-cyan-300">
                  Auto Save Active · Slot {hud.activeSaveSlot}
                </div>
                <div className="text-[11px] text-slate-300 mt-0.5">
                  Last saved: {hud.lastSavedLabel}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onSaveGame(hud.activeSaveSlot)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-display font-bold text-xs uppercase cursor-pointer transition-colors"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Game</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {[1, 2, 3].map((slotNum) => {
                const summary = hud.saveSlots.find((s) => s.slot === slotNum);
                const exists = Boolean(summary?.exists);
                const isActive = hud.activeSaveSlot === slotNum;
                const timeLabel = summary?.updatedAt
                  ? new Date(summary.updatedAt).toLocaleString([], {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : 'Empty Slot';
                return (
                  <div
                    key={slotNum}
                    className={`rounded-xl border p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                      isActive
                        ? 'bg-cyan-950/35 border-cyan-400/50'
                        : 'bg-slate-950/75 border-white/10'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-display font-bold text-sm text-white">
                          Save Slot {slotNum}
                        </span>
                        {isActive && (
                          <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-cyan-500/20 border border-cyan-400/40 text-cyan-300">
                            Active
                          </span>
                        )}
                      </div>
                      {exists && summary ? (
                        <div className="text-[11px] text-slate-300 mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 tabular-nums">
                          <span className="text-amber-300 font-semibold">
                            Lv.{summary.highestLevel}
                          </span>
                          <span>{summary.totalCoins.toLocaleString()} coins</span>
                          <span>{summary.carsUnlocked} cars</span>
                          <span className="text-sky-300">{summary.hubZone}</span>
                          <span className="text-slate-400">{timeLabel}</span>
                        </div>
                      ) : (
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          No data saved yet
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onSaveGame(slotNum)}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-display font-bold text-[11px] cursor-pointer transition-colors"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>Save</span>
                      </button>
                      <button
                        type="button"
                        disabled={!exists}
                        onClick={() => {
                          onLoadSlot(slotNum);
                          onClose();
                        }}
                        className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-display font-bold text-[11px] transition-colors ${
                          exists
                            ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        <FolderOpen className="w-3.5 h-3.5" />
                        <span>Load</span>
                      </button>
                      {exists && (
                        <button
                          type="button"
                          aria-label={`Delete save slot ${slotNum}`}
                          onClick={() => onDeleteSlot(slotNum)}
                          className="w-8 h-8 rounded-lg bg-rose-950/70 hover:bg-rose-700 border border-rose-500/40 text-rose-200 flex items-center justify-center cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* SETTINGS */}
        {active === 'settings' && (
          <div className="space-y-3">
            <button
              type="button"
              onClick={onToggleMute}
              className="w-full flex items-center justify-between p-3 rounded-xl bg-slate-950/75 border border-white/10 hover:border-white/25 cursor-pointer"
            >
              <span className="flex items-center gap-2.5 text-sm font-semibold text-white">
                {hud.muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
                Sound Effects
              </span>
              <span className="font-display text-xs font-bold uppercase text-amber-300">
                {hud.muted ? 'OFF' : 'ON'}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleCamera}
              className="w-full flex items-center justify-between p-3 rounded-xl bg-slate-950/75 border border-white/10 hover:border-white/25 cursor-pointer"
            >
              <span className="flex items-center gap-2.5 text-sm font-semibold text-white">
                <Flame className="w-4 h-4 text-sky-400" />
                Default Camera
              </span>
              <span className="font-display text-xs font-bold uppercase text-sky-300">
                {hud.cameraMode === 'pov' ? 'Cockpit POV' : 'Chase View'}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleSteerMode}
              className="w-full flex items-center justify-between p-3 rounded-xl bg-slate-950/75 border border-white/10 hover:border-white/25 cursor-pointer"
            >
              <span className="flex items-center gap-2.5 text-sm font-semibold text-white">
                <Settings className="w-4 h-4 text-amber-400" />
                Steering Control
              </span>
              <span className="font-display text-xs font-bold uppercase text-amber-300">
                {hud.steerMode === 'wheel' ? 'Steering Wheel' : 'Arrow Buttons'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                onResetProgress();
                onClose();
              }}
              className="w-full py-2.5 rounded-xl bg-rose-950/60 hover:bg-rose-900/70 border border-rose-500/40 text-rose-200 font-semibold text-xs cursor-pointer transition-colors"
            >
              Reset Local Progress
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
