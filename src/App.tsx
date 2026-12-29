import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Coins,
  Eye,
  Flag,
  Fuel,
  Gift,
  Lock,
  Magnet,
  MapPin,
  Maximize2,
  Minimize2,
  Palette,
  Pause,
  Play,
  RotateCcw,
  Save,
  Settings,
  Shield,
  ShoppingCart,
  Skull,
  Star,
  Trophy,
  Volume2,
  VolumeX,
  Warehouse,
  Check,
  X,
} from 'lucide-react';
import {
  BoostButtonControl,
  GearShifterControl,
  SteeringButtonsControl,
  SteeringWheelControl,
} from './components/DrivingControls';
import { DashboardGauges } from './components/Gauges';
import { HubControls } from './components/HubControls';
import { LevelSelectScreen } from './components/LevelSelectScreen';
import { MenuModalId, MenuModals } from './components/MenuModals';
import { PWAInstallButton } from './components/PWAInstallButton';
import { VaykunEngine } from './game/engine';
import {
  enterImmersiveFullscreen,
  isFullscreenActive,
  toggleImmersiveFullscreen,
} from './utils/fullscreen';
import {
  CAR_CATEGORIES,
  CAR_SKINS,
  CarCategory,
  getLevelCoinTarget,
  HudSnapshot,
  isBossLevel,
  MAX_SHIELDS,
  MISSIONS,
  PAINT_SWATCHES,
  TOTAL_LEVELS,
} from './game/types';

const INITIAL_HUD: HudSnapshot = {
  phase: 'menu',
  cameraMode: 'chase',
  gear: 1,
  driveMode: 'D',
  steerMode: 'wheel',
  braking: false,
  rpm: 0.35,
  steerAngleDeg: 0,
  fuel: 100,
  outOfFuel: false,
  level: 1,
  levelName: 'Egypt · Cairo',
  totalCoins: 0,
  runCoins: 0,
  levelCoins: 0,
  levelBonus: 50,
  combo: 0,
  progress: 0,
  speedKmh: 0,
  shields: MAX_SHIELDS,
  maxShields: MAX_SHIELDS,
  boostCharge: 45,
  boosting: false,
  highestLevel: 1,
  bestRunCoins: 0,
  muted: false,
  selectedCarId: CAR_SKINS[0].id,
  previewCarId: CAR_SKINS[0].id,
  unlockedCarIds: [CAR_SKINS[0].id],
  customPaints: {},
  isBossRace: false,
  bossName: 'Viper Red',
  bossGap: 0,
  bossWon: false,
  magnetActive: false,
  totalCoinsCollected: 0,
  bossesDefeated: 0,
  maxCombo: 0,
  claimedMissionIds: [],
  claimedAchievementIds: [],
  dailyAvailable: false,
  dailyStreak: 0,
  ownedBoosts: { fuelPack: 0, shieldPack: 0, turboStart: 0, coinMagnet: 0 },
  hubZone: 'Garage',
  hubPrompt: null,
  swordEquipped: true,
  autoSword: false,
  activeSaveSlot: 1,
  saveSlots: [],
  hasContinueSave: false,
  lastSavedLabel: 'Not saved',
  levelStars: {},
  levelBestCoins: {},
  lastLevelStarsEarned: 0,
  webglError: null,
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<VaykunEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [garageCategory, setGarageCategory] = useState<CarCategory>('classic');
  const [thumbnails, setThumbnails] = useState<Record<string, string>>({});
  const [activeModal, setActiveModal] = useState<MenuModalId>(null);
  const [showLevelSelect, setShowLevelSelect] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const syncFs = () => setIsFullscreen(isFullscreenActive());
    syncFs();
    document.addEventListener('fullscreenchange', syncFs);
    document.addEventListener('webkitfullscreenchange', syncFs);
    return () => {
      document.removeEventListener('fullscreenchange', syncFs);
      document.removeEventListener('webkitfullscreenchange', syncFs);
    };
  }, []);

  useEffect(() => {
    if (hud.phase !== 'menu' && hud.phase !== 'hub') {
      if (activeModal !== null) setActiveModal(null);
      if (showLevelSelect) setShowLevelSelect(false);
    }
  }, [hud.phase, activeModal, showLevelSelect]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (activeModal !== null) {
          setActiveModal(null);
        } else if (showLevelSelect) {
          setShowLevelSelect(false);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeModal, showLevelSelect]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;
    const engine = new VaykunEngine(container, (snapshot) => {
      setHud(snapshot);
    });
    engine.setThumbnailListener((carId, dataUrl) => {
      setThumbnails((prev) => (prev[carId] === dataUrl ? prev : { ...prev, [carId]: dataUrl }));
    });
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const previewSkin = CAR_SKINS.find((c) => c.id === hud.previewCarId) ?? CAR_SKINS[0];
  const isPreviewUnlocked = hud.unlockedCarIds.includes(previewSkin.id);
  const isPreviewEquipped = hud.selectedCarId === previewSkin.id;
  const canAffordPreview = hud.totalCoins >= previewSkin.price;
  const activePaintHex = hud.customPaints[previewSkin.id] ?? previewSkin.bodyColor;
  const categorySkins = CAR_SKINS.filter((skin) => skin.category === garageCategory);
  const categorySkinIdsKey = categorySkins.map((s) => s.id).join(',');
  const claimableMissions = MISSIONS.filter((m) => {
    if (hud.claimedMissionIds.includes(m.id)) return false;
    const val =
      m.stat === 'coins'
        ? hud.totalCoinsCollected
        : m.stat === 'level'
          ? hud.highestLevel
          : m.stat === 'combo'
            ? hud.maxCombo
            : m.stat === 'boss'
              ? hud.bossesDefeated
              : hud.unlockedCarIds.length;
    return val >= m.target;
  }).length;

  useEffect(() => {
    if (hud.phase === 'garage') {
      setGarageCategory(previewSkin.category);
    }
  }, [hud.phase, previewSkin.category]);

  useEffect(() => {
    if (hud.phase !== 'garage') return;
    engineRef.current?.queueThumbnails(categorySkinIdsKey.split(',').filter(Boolean));
  }, [hud.phase, categorySkinIdsKey]);

  const handleSelectCategory = (category: CarCategory) => {
    setGarageCategory(category);
    const firstCar = CAR_SKINS.find((c) => c.category === category);
    if (firstCar) {
      engineRef.current?.previewCar(firstCar.id);
    }
  };

  const handleStepCar = (dir: -1 | 1) => {
    if (categorySkins.length === 0) return;
    const currentIdx = categorySkins.findIndex((s) => s.id === hud.previewCarId);
    const nextIdx =
      currentIdx === -1
        ? 0
        : (currentIdx + dir + categorySkins.length) % categorySkins.length;
    engineRef.current?.previewCar(categorySkins[nextIdx].id);
  };

  const handlePaintChange = (carId: string, hex: string) => {
    engineRef.current?.setCustomPaint(carId, hex);
    engineRef.current?.queueThumbnails([carId]);
  };

  return (
    <div className="relative w-full h-[100dvh] overflow-hidden bg-slate-950 text-white">
      {/* Dedicated WebGL Mount Container */}
      <div
        ref={mountRef}
        className="absolute inset-0 w-full h-full"
        onPointerDown={(e) =>
          engineRef.current?.handleCanvasPointerDown(e.clientX, e.pointerId, e.clientY)
        }
        onPointerMove={(e) =>
          engineRef.current?.handleCanvasPointerMove(e.clientX, e.pointerId, e.clientY)
        }
        onPointerUp={(e) => engineRef.current?.handleCanvasPointerUp(e.pointerId)}
        onPointerCancel={(e) => engineRef.current?.handleCanvasPointerUp(e.pointerId)}
        onPointerLeave={(e) => engineRef.current?.handleCanvasPointerUp(e.pointerId)}
      />

      {/* WebGL Error Fallback */}
      {hud.webglError && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-950/95 p-6">
          <div className="max-w-sm w-full bg-slate-900 border border-slate-700 rounded-xl p-6 text-center space-y-4">
            <h2 className="font-display text-2xl font-bold text-amber-400">Display Unavailable</h2>
            <p className="text-sm text-slate-300">{hud.webglError}</p>
            <button
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition-colors cursor-pointer"
            >
              Reload Game
            </button>
          </div>
        </div>
      )}

      {/* ==================== MAIN MENU ==================== */}
      {hud.phase === 'menu' && (
        <>
        <div className="absolute inset-0 z-20 pointer-events-none flex flex-col justify-between safe-hud sm:p-4 overflow-hidden">
          {/* Top Bar */}
          <div className="flex items-start justify-between gap-2">
            {/* Brand Logo with Checkered Flags */}
            <div className="pointer-events-auto select-none">
              <div className="relative inline-flex flex-col items-start -skew-x-12 bg-slate-950/90 border-2 border-white/80 rounded-lg px-3 sm:px-4 py-1 sm:py-1.5 shadow-[0_6px_18px_rgba(0,0,0,0.55)]">
                <div className="flex items-center gap-1.5">
                  <Flag className="w-4 h-4 sm:w-5 sm:h-5 text-white fill-white/85 shrink-0" />
                  <h1 className="font-display text-2xl sm:text-4xl font-extrabold italic tracking-tight text-white leading-none drop-shadow-[0_2px_0_rgba(15,23,42,0.95)]">
                    VAYKUN
                  </h1>
                  <Flag className="w-4 h-4 sm:w-5 sm:h-5 text-amber-300 fill-amber-300/80 shrink-0" />
                </div>
                <div className="w-full text-center text-[10px] sm:text-xs font-display font-bold tracking-wider uppercase text-amber-300 bg-gradient-to-r from-amber-600/30 via-amber-500/45 to-amber-600/30 rounded px-2 py-0.5 mt-0.5 leading-none">
                  Car Coin Hunt
                </div>
              </div>
            </div>

            {/* Right Status Cluster */}
            <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
              <PWAInstallButton />
              <div className="flex items-center gap-1.5 bg-slate-950/90 border border-amber-400/50 pl-2 pr-1.5 py-1 rounded-lg shadow-lg">
                <Coins className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="font-display font-bold tabular-nums text-xs sm:text-sm text-white leading-none">
                  {hud.totalCoins.toLocaleString()}
                </span>
                <button
                  type="button"
                  aria-label="Open shop"
                  onClick={() => setActiveModal('shop')}
                  className="w-5 h-5 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center justify-center cursor-pointer leading-none"
                >
                  +
                </button>
              </div>

              <button
                type="button"
                aria-label="Open level select"
                onClick={() => setShowLevelSelect(true)}
                className="hidden sm:flex flex-col justify-center bg-slate-950/90 hover:bg-slate-800 border border-white/25 hover:border-amber-400/60 px-2.5 py-1 rounded-lg min-w-[74px] shadow-lg cursor-pointer transition-colors"
              >
                <div className="font-display font-bold text-[10px] text-white tracking-wider leading-none text-center">
                  LVL {Math.min(hud.highestLevel, TOTAL_LEVELS)}/{TOTAL_LEVELS}
                </div>
                <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden mt-1">
                  <div
                    className="h-full bg-amber-400"
                    style={{
                      width: `${Math.min(100, (hud.highestLevel / TOTAL_LEVELS) * 100)}%`,
                    }}
                  />
                </div>
              </button>

              <div className="flex items-center gap-1 bg-slate-950/90 border border-rose-400/40 pl-2 pr-1.5 py-1 rounded-lg shadow-lg">
                <Fuel className="w-4 h-4 text-rose-400 shrink-0" />
                <span className="font-display font-bold tabular-nums text-xs sm:text-sm text-white leading-none">
                  {Math.round(hud.fuel)}%
                </span>
                <button
                  type="button"
                  aria-label="Buy fuel pack"
                  onClick={() => setActiveModal('shop')}
                  className="w-5 h-5 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center justify-center cursor-pointer leading-none"
                >
                  +
                </button>
              </div>

              <button
                type="button"
                aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                onClick={() => void toggleImmersiveFullscreen()}
                className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-lg bg-slate-950/90 border border-cyan-400/45 text-cyan-300 hover:bg-slate-800 transition-colors cursor-pointer shadow-lg"
              >
                {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>

              <button
                type="button"
                aria-label="Open settings"
                onClick={() => setActiveModal('settings')}
                className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-lg bg-slate-950/90 border border-white/25 text-white hover:bg-slate-800 transition-colors cursor-pointer shadow-lg"
              >
                <Settings className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Middle Row: Left Promo Tile + Clear Center Car + Right Action Stack */}
          <div className="flex items-center justify-between gap-2 my-auto py-1">
            {/* Left Floating Unlock Tile */}
            <button
              type="button"
              onClick={() => engineRef.current?.openGarage()}
              className="pointer-events-auto hidden sm:flex flex-col items-center justify-center -skew-x-6 bg-gradient-to-b from-purple-700/95 to-indigo-900/95 hover:from-purple-600 hover:to-indigo-800 border-2 border-amber-300/80 rounded-xl px-3.5 py-2.5 shadow-[0_8px_20px_rgba(0,0,0,0.5)] cursor-pointer transition-transform active:scale-95"
            >
              <Warehouse className="w-6 h-6 text-amber-300 mb-0.5" />
              <span className="font-display font-extrabold italic text-xs text-white leading-tight uppercase text-center">
                Unlock
                <br />
                New Cars!
              </span>
              <span className="text-[9px] font-bold text-amber-300 tabular-nums mt-0.5">
                {hud.unlockedCarIds.length}/{CAR_SKINS.length}
              </span>
            </button>

            {/* Right Vertical Action Stack */}
            <div className="pointer-events-auto ml-auto flex flex-col gap-1.5 sm:gap-2 w-36 sm:w-44">
              {hud.hasContinueSave && (
                <button
                  type="button"
                  onClick={() => {
                    void enterImmersiveFullscreen();
                    engineRef.current?.continueFromSave();
                  }}
                  className="flex items-center justify-center gap-2 py-1.5 sm:py-2 px-3 -skew-x-10 rounded-xl bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-400 hover:to-teal-400 border-2 border-cyan-100 shadow-[0_4px_0_#0f766e,0_8px_16px_rgba(0,0,0,0.45)] active:translate-y-0.5 cursor-pointer transition-all"
                >
                  <Play className="w-4 h-4 text-slate-950 fill-slate-950 skew-x-10 shrink-0" />
                  <span className="font-display font-black italic text-sm sm:text-base tracking-wider text-slate-950 skew-x-10 leading-none">
                    CONTINUE
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  void enterImmersiveFullscreen();
                  engineRef.current?.startNewGame();
                }}
                className="flex items-center justify-center gap-2 py-2 sm:py-2.5 px-3 -skew-x-10 rounded-xl bg-gradient-to-b from-amber-300 via-amber-400 to-orange-500 hover:from-amber-200 hover:to-orange-400 border-2 border-white shadow-[0_5px_0_#b45309,0_10px_20px_rgba(0,0,0,0.45)] active:translate-y-0.5 cursor-pointer transition-all"
              >
                <Flag className="w-4 h-4 sm:w-5 sm:h-5 text-slate-950 fill-slate-950 skew-x-10 shrink-0" />
                <span className="font-display font-black italic text-xl sm:text-2xl tracking-wider text-slate-950 skew-x-10 leading-none">
                  PLAY
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  void enterImmersiveFullscreen();
                  engineRef.current?.openHub();
                }}
                className="flex items-center gap-2.5 py-1.5 sm:py-2 px-3 -skew-x-10 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 border-2 border-sky-200/90 shadow-[0_4px_0_#1e3a8a,0_6px_14px_rgba(0,0,0,0.4)] active:translate-y-0.5 cursor-pointer transition-all"
              >
                <Warehouse className="w-4 h-4 text-white skew-x-10 shrink-0" />
                <span className="font-display font-extrabold italic text-sm sm:text-base tracking-wide text-white skew-x-10 leading-none">
                  GARAGE
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  void enterImmersiveFullscreen();
                  engineRef.current?.startBossRace();
                }}
                className="flex items-center gap-2.5 py-1.5 sm:py-2 px-3 -skew-x-10 rounded-xl bg-gradient-to-r from-fuchsia-700 via-purple-700 to-rose-700 hover:from-fuchsia-600 hover:to-rose-600 border-2 border-amber-300/90 shadow-[0_4px_0_#581c87,0_6px_14px_rgba(0,0,0,0.45)] active:translate-y-0.5 cursor-pointer transition-all"
              >
                <Skull className="w-4 h-4 text-amber-300 skew-x-10 shrink-0" />
                <span className="font-display font-extrabold italic text-sm sm:text-base tracking-wide text-amber-200 skew-x-10 leading-none">
                  BOSS
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveModal('missions')}
                className="relative flex items-center gap-2.5 py-1.5 sm:py-2 px-3 -skew-x-10 rounded-xl bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-400 hover:to-green-500 border-2 border-emerald-200/90 shadow-[0_4px_0_#14532d,0_6px_14px_rgba(0,0,0,0.4)] active:translate-y-0.5 cursor-pointer transition-all"
              >
                <Trophy className="w-4 h-4 text-amber-200 skew-x-10 shrink-0" />
                <span className="font-display font-extrabold italic text-sm sm:text-base tracking-wide text-white skew-x-10 leading-none">
                  MISSIONS
                </span>
                {claimableMissions > 0 && (
                  <span className="ml-auto skew-x-10 w-5 h-5 rounded-full bg-rose-500 border border-white text-[10px] font-bold text-white flex items-center justify-center tabular-nums leading-none">
                    {claimableMissions}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveModal('shop')}
                className="flex items-center gap-2.5 py-1.5 sm:py-2 px-3 -skew-x-10 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-700 hover:from-blue-500 hover:to-indigo-600 border-2 border-sky-200/80 shadow-[0_4px_0_#1e1b4b,0_6px_14px_rgba(0,0,0,0.4)] active:translate-y-0.5 cursor-pointer transition-all"
              >
                <ShoppingCart className="w-4 h-4 text-white skew-x-10 shrink-0" />
                <span className="font-display font-extrabold italic text-sm sm:text-base tracking-wide text-white skew-x-10 leading-none">
                  SHOP
                </span>
              </button>
            </div>
          </div>

          {/* Bottom Icon Dock & Tagline */}
          <div className="flex items-end justify-between gap-2">
            <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => setActiveModal('achievements')}
                className="flex flex-col items-center justify-center w-14 sm:w-16 py-1.5 rounded-xl bg-slate-950/90 hover:bg-slate-800 border border-white/25 cursor-pointer transition-colors shadow-lg"
              >
                <Trophy className="w-4 h-4 sm:w-5 sm:h-5 text-amber-400" />
                <span className="text-[8px] sm:text-[9px] font-display font-bold uppercase text-white mt-0.5 tracking-tight">
                  Awards
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveModal('daily')}
                className="relative flex flex-col items-center justify-center w-14 sm:w-16 py-1.5 rounded-xl bg-slate-950/90 hover:bg-slate-800 border border-white/25 cursor-pointer transition-colors shadow-lg"
              >
                {hud.dailyAvailable && (
                  <span className="absolute -top-1.5 -right-1 w-4 h-4 rounded-full bg-rose-500 border border-white text-[10px] font-black text-white flex items-center justify-center leading-none">
                    !
                  </span>
                )}
                <Gift className="w-4 h-4 sm:w-5 sm:h-5 text-rose-400" />
                <span className="text-[8px] sm:text-[9px] font-display font-bold uppercase text-white mt-0.5 tracking-tight">
                  Daily
                </span>
              </button>

              <button
                type="button"
                onClick={() => setShowLevelSelect(true)}
                className="flex flex-col items-center justify-center w-14 sm:w-16 py-1.5 rounded-xl bg-slate-950/90 hover:bg-slate-800 border border-emerald-400/40 cursor-pointer transition-colors shadow-lg"
              >
                <MapPin className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-400" />
                <span className="text-[8px] sm:text-[9px] font-display font-bold uppercase text-white mt-0.5 tracking-tight">
                  Levels
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveModal('saves')}
                className="flex flex-col items-center justify-center w-14 sm:w-16 py-1.5 rounded-xl bg-slate-950/90 hover:bg-slate-800 border border-cyan-400/40 cursor-pointer transition-colors shadow-lg"
              >
                <Save className="w-4 h-4 sm:w-5 sm:h-5 text-cyan-400" />
                <span className="text-[8px] sm:text-[9px] font-display font-bold uppercase text-white mt-0.5 tracking-tight">
                  Saves
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveModal('settings')}
                className="flex flex-col items-center justify-center w-14 sm:w-16 py-1.5 rounded-xl bg-slate-950/90 hover:bg-slate-800 border border-white/25 cursor-pointer transition-colors shadow-lg"
              >
                <Settings className="w-4 h-4 sm:w-5 sm:h-5 text-slate-300" />
                <span className="text-[8px] sm:text-[9px] font-display font-bold uppercase text-white mt-0.5 tracking-tight">
                  Settings
                </span>
              </button>
            </div>

            <div className="hidden md:flex items-center -skew-x-12 bg-slate-950/92 border-2 border-amber-400 px-3.5 py-1.5 rounded-lg shadow-lg">
              <Flag className="w-4 h-4 text-amber-400 mr-2 shrink-0" />
              <span className="font-display font-extrabold italic text-xs tracking-wider text-amber-300 uppercase leading-none">
                Collect Coins, Beat the Boss!
              </span>
            </div>
          </div>

        </div>

        <MenuModals
          active={activeModal}
          hud={hud}
          onClose={() => setActiveModal(null)}
          onClaimMission={(id) => engineRef.current?.claimMission(id)}
          onClaimAchievement={(id) => engineRef.current?.claimAchievement(id)}
          onClaimDaily={() => engineRef.current?.claimDailyReward()}
          onBuyItem={(id) => engineRef.current?.buyShopItem(id)}
          onSelectLevel={(lvl) => engineRef.current?.startSelectedLevel(lvl)}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onToggleCamera={() => engineRef.current?.toggleCameraMode()}
          onToggleSteerMode={() => engineRef.current?.toggleSteerMode()}
          onSaveGame={(slot) => engineRef.current?.saveGame(slot)}
          onLoadSlot={(slot) => engineRef.current?.loadGameSlot(slot)}
          onDeleteSlot={(slot) => engineRef.current?.deleteGameSlot(slot)}
          onResetProgress={() => engineRef.current?.resetProgress()}
        />
        </>
      )}

      {/* ==================== 3D WALKABLE GARAGE + SHOP HUB ==================== */}
      {hud.phase === 'hub' && (
        <>
          <HubControls
            hud={hud}
            onMove={(x, y) => engineRef.current?.setHubMove(x, y)}
            onJump={() => engineRef.current?.hubJump()}
            onInteract={() => engineRef.current?.hubInteract()}
            onToggleSword={() => engineRef.current?.toggleSword()}
            onToggleAutoSword={() => engineRef.current?.toggleAutoSword()}
            onAttack={() => engineRef.current?.triggerHubAttack()}
            onOpenSaves={() => setActiveModal('saves')}
            onBackToMenu={() => engineRef.current?.goToMenu()}
            onOpenQuickGarage={() => engineRef.current?.openGarage()}
            onOpenShop={() => setActiveModal('shop')}
            onOpenMissions={() => setActiveModal('missions')}
            onOpenMap={() => setShowLevelSelect(true)}
            onOpenSettings={() => setActiveModal('settings')}
          />
          <MenuModals
            active={activeModal}
            hud={hud}
            onClose={() => setActiveModal(null)}
            onClaimMission={(id) => engineRef.current?.claimMission(id)}
            onClaimAchievement={(id) => engineRef.current?.claimAchievement(id)}
            onClaimDaily={() => engineRef.current?.claimDailyReward()}
            onBuyItem={(id) => engineRef.current?.buyShopItem(id)}
            onSelectLevel={(lvl) => engineRef.current?.startSelectedLevel(lvl)}
            onToggleMute={() => engineRef.current?.toggleMute()}
            onToggleCamera={() => engineRef.current?.toggleCameraMode()}
            onToggleSteerMode={() => engineRef.current?.toggleSteerMode()}
            onSaveGame={(slot) => engineRef.current?.saveGame(slot)}
            onLoadSlot={(slot) => engineRef.current?.loadGameSlot(slot)}
            onDeleteSlot={(slot) => engineRef.current?.deleteGameSlot(slot)}
            onResetProgress={() => engineRef.current?.resetProgress()}
          />
        </>
      )}

      {/* ==================== IN-GAME HUD ==================== */}
      {hud.phase === 'playing' && (
        <div className="absolute inset-0 z-20 pointer-events-none flex flex-col justify-between safe-hud sm:p-3 overflow-hidden">
          {/* Top Compact Telemetry Strip */}
          <div className="flex items-center justify-between gap-1.5 sm:gap-2.5">
            {/* Left: Pause + Coins + Coin Goal */}
            <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                aria-label="Pause game"
                onClick={() => engineRef.current?.togglePause()}
                className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-lg bg-sky-600/95 hover:bg-sky-500 border border-sky-200 text-white shadow-lg cursor-pointer"
              >
                <Pause className="w-4 h-4" />
              </button>
              <div className="flex items-center gap-1.5 bg-slate-950/90 border border-amber-400/50 px-2 sm:px-2.5 py-1 rounded-lg shadow-lg">
                <Coins className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400 shrink-0" />
                <span className="font-display font-bold text-xs sm:text-sm tabular-nums leading-none text-white">
                  {hud.runCoins}
                </span>
                <span className="hidden sm:inline text-[10px] font-display font-bold text-amber-300 border-l border-white/20 pl-1.5 tabular-nums leading-none">
                  {hud.levelCoins}/{getLevelCoinTarget(hud.level)}
                </span>
                {hud.combo >= 2 && (
                  <span className="text-[10px] font-display font-bold text-emerald-300 border-l border-white/20 pl-1.5 tabular-nums leading-none">
                    {hud.combo}x
                  </span>
                )}
              </div>
              {hud.magnetActive && (
                <span className="hidden md:flex items-center gap-1 bg-purple-950/90 border border-purple-400/50 px-2 py-1 rounded-lg text-[10px] font-display font-bold text-purple-200 leading-none">
                  <Magnet className="w-3 h-3" />
                  <span>MAG</span>
                </span>
              )}
            </div>

            {/* Center: Level Progress Bar (+ Boss Gap) */}
            <div className="flex-1 max-w-[230px] sm:max-w-[270px] bg-slate-950/88 border border-white/20 px-2.5 py-1 rounded-lg shadow-lg min-w-0">
              <div className="flex items-center justify-between text-[10px] sm:text-[11px] font-semibold mb-0.5 leading-none gap-1">
                <span className="text-amber-300 font-display tracking-wide shrink-0">
                  {hud.isBossRace ? `BOSS` : `LVL ${hud.level}`}
                </span>
                {hud.isBossRace ? (
                  <span
                    className={`tabular-nums font-display font-bold truncate ${
                      hud.bossGap >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {hud.bossName} · {hud.bossGap >= 0 ? `+${Math.round(hud.bossGap)}m` : `${Math.round(hud.bossGap)}m`}
                  </span>
                ) : (
                  <span className="text-slate-200 truncate">{hud.levelName}</span>
                )}
                <span className="hidden sm:inline text-white/90 font-display tabular-nums shrink-0">
                  {hud.speedKmh} km/h
                </span>
              </div>
              <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-[width] duration-75 ${
                    hud.isBossRace ? 'bg-rose-500' : 'bg-amber-400'
                  }`}
                  style={{ width: `${Math.round(hud.progress * 100)}%` }}
                />
              </div>
            </div>

            {/* Right: Shields, WHEEL/KEYS, POV/CAM, Mute */}
            <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5 shrink-0">
              <div className="hidden lg:flex items-center gap-1 bg-slate-950/88 border border-white/15 px-2 py-1.5 rounded-lg">
                {Array.from({ length: hud.maxShields }).map((_, idx) => (
                  <Shield
                    key={idx}
                    className={`w-3.5 h-3.5 ${
                      idx < hud.shields ? 'text-sky-400 fill-sky-400/30' : 'text-slate-600'
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                aria-label="Toggle steering wheel or buttons"
                onClick={() => engineRef.current?.toggleSteerMode()}
                className="h-8 sm:h-9 px-2 flex items-center rounded-lg bg-slate-950/88 border border-white/20 text-[9px] sm:text-[10px] font-display font-bold tracking-wider text-amber-300 hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
              >
                {hud.steerMode === 'wheel' ? 'WHEEL' : 'KEYS'}
              </button>
              <button
                type="button"
                aria-label={hud.cameraMode === 'pov' ? 'Switch to chase camera' : 'Switch to POV cockpit camera'}
                onClick={() => engineRef.current?.toggleCameraMode()}
                className={`h-8 sm:h-9 px-2 flex items-center gap-1 rounded-lg border text-[10px] font-display font-bold tracking-wider transition-colors cursor-pointer whitespace-nowrap ${
                  hud.cameraMode === 'pov'
                    ? 'bg-amber-500 border-amber-300 text-slate-950'
                    : 'bg-slate-950/88 border-white/20 text-white hover:bg-slate-800'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{hud.cameraMode === 'pov' ? 'POV' : 'CAM'}</span>
              </button>
              <button
                type="button"
                aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
                onClick={() => engineRef.current?.toggleMute()}
                className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-lg bg-slate-950/88 border border-white/20 text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                {hud.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <button
                type="button"
                aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                onClick={() => void toggleImmersiveFullscreen()}
                className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-lg bg-slate-950/88 border border-cyan-400/45 text-cyan-300 hover:bg-slate-800 transition-colors cursor-pointer"
              >
                {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Middle Right: Big Glowing Blue BOOST Button + Compact Mobile Shields */}
          <div className="flex items-center justify-between gap-2 my-auto">
            <div className="lg:hidden flex items-center gap-1 bg-slate-950/75 border border-white/15 px-2 py-1 rounded-lg">
              {Array.from({ length: hud.maxShields }).map((_, idx) => (
                <Shield
                  key={idx}
                  className={`w-3.5 h-3.5 ${
                    idx < hud.shields ? 'text-sky-400 fill-sky-400/40' : 'text-slate-600'
                  }`}
                />
              ))}
            </div>
            <div className="pointer-events-auto ml-auto">
              <BoostButtonControl
                driveMode={hud.driveMode}
                boostCharge={hud.boostCharge}
                boosting={hud.boosting}
                onBoost={(active) => engineRef.current?.setTouchBoost(active)}
              />
            </div>
          </div>

          {/* Bottom Cockpit Controls: Wheel (Left) · Fuel+Speed (Center) · P/R/N/D Shifter + Red BRAKE (Right) */}
          <div className="flex items-end justify-between gap-1.5 sm:gap-3 w-full">
            <div className="pointer-events-auto shrink-0">
              {hud.steerMode === 'wheel' ? (
                <SteeringWheelControl
                  externalAngleDeg={hud.steerAngleDeg}
                  onSteer={(norm, active) => engineRef.current?.setWheelSteer(norm, active)}
                />
              ) : (
                <SteeringButtonsControl
                  onSteerButton={(dir, active) => engineRef.current?.setTouchSteer(dir, active)}
                />
              )}
            </div>

            <div className="flex flex-col items-center gap-1 mb-0.5 min-w-0">
              <div className="hidden xl:block text-[10px] text-white/75 bg-slate-950/65 px-2.5 py-0.5 rounded-md whitespace-nowrap">
                A/D Steer · S/B Brake · R/N Gear · C POV · Space Boost
              </div>
              <DashboardGauges
                speedKmh={hud.speedKmh}
                fuel={hud.fuel}
                gear={hud.gear}
                boosting={hud.boosting}
              />
            </div>

            <div className="pointer-events-auto shrink-0">
              <GearShifterControl
                driveMode={hud.driveMode}
                gear={hud.gear}
                rpm={hud.rpm}
                braking={hud.braking}
                onSetDriveMode={(m) => engineRef.current?.setDriveMode(m)}
                onBrake={(active) => engineRef.current?.setBraking(active)}
              />
            </div>
          </div>
        </div>
      )}

      {/* ==================== PAUSE MENU ==================== */}
      {hud.phase === 'paused' && (
        <div className="absolute inset-0 z-30 pointer-events-auto flex items-center justify-center bg-slate-950/65 p-4">
          <div className="relative w-full max-w-xs bg-slate-900/95 border border-white/15 rounded-xl p-6 space-y-4 text-center">
            <button
              type="button"
              aria-label="Close pause menu"
              onClick={() => engineRef.current?.togglePause()}
              className="absolute top-3 right-3 w-8 h-8 rounded-lg bg-slate-800 hover:bg-rose-600 flex items-center justify-center text-white cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
            <div>
              <h2 className="font-display text-3xl font-bold text-white tracking-wide">PAUSED</h2>
              <p className="text-xs text-slate-300 mt-1">
                Level {hud.level} · {hud.levelName}
              </p>
            </div>
            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={() => engineRef.current?.togglePause()}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-base cursor-pointer transition-colors"
              >
                <Play className="w-4 h-4 fill-slate-950" />
                <span>Continue</span>
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.restartCurrentLevel()}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/10 text-white font-semibold text-sm cursor-pointer transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Restart</span>
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.openGarage()}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/10 text-white font-semibold text-sm cursor-pointer transition-colors"
              >
                <Warehouse className="w-4 h-4 text-amber-300" />
                <span>Garage</span>
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.goToMenu()}
                className="w-full py-2 text-sm text-slate-300 hover:text-white cursor-pointer transition-colors"
              >
                Main Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== LEVEL COMPLETE ==================== */}
      {hud.phase === 'levelComplete' && (
        <div className="absolute inset-0 z-30 pointer-events-auto flex items-center justify-center bg-slate-950/60 p-4">
          <div className="relative w-full max-w-sm bg-slate-900/95 border border-amber-400/40 rounded-xl p-6 space-y-5 text-center">
            <button
              type="button"
              aria-label="Return to menu"
              onClick={() => engineRef.current?.goToMenu()}
              className="absolute top-3 right-3 w-8 h-8 rounded-lg bg-slate-800 hover:bg-rose-600 flex items-center justify-center text-white cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="space-y-1">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-400 mb-1">
                {hud.bossWon ? <Skull className="w-6 h-6 text-rose-400" /> : <Flag className="w-6 h-6" />}
              </div>
              <h2 className="font-display text-3xl font-bold text-white">
                {hud.bossWon ? 'BOSS DEFEATED!' : `LEVEL ${hud.level} CLEAR`}
              </h2>
              <p className="text-xs text-amber-300">
                {hud.bossWon
                  ? `${hud.bossName} beaten · +200 bonus`
                  : `${hud.levelName} completed`}
              </p>
              <div className="flex items-center justify-center gap-1.5 pt-1.5">
                {[1, 2, 3].map((s) => (
                  <Star
                    key={s}
                    className={`w-6 h-6 ${
                      s <= Math.max(1, hud.lastLevelStarsEarned)
                        ? 'fill-amber-400 text-amber-200 drop-shadow'
                        : 'fill-slate-800 text-slate-600'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-left bg-slate-950/70 rounded-lg p-3.5 border border-white/10">
              <div>
                <div className="text-xs text-slate-400">Coins Collected</div>
                <div className="font-display font-bold text-xl text-white tabular-nums">
                  {hud.levelCoins}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Level Bonus</div>
                <div className="font-display font-bold text-xl text-amber-400 tabular-nums">
                  +{hud.levelBonus}
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() =>
                  hud.level >= TOTAL_LEVELS
                    ? engineRef.current?.goToMenu()
                    : engineRef.current?.nextLevel()
                }
                className="w-full flex items-center justify-center gap-2 py-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-lg cursor-pointer transition-colors"
              >
                <span>
                  {hud.level >= TOTAL_LEVELS
                    ? 'World Tour Complete!'
                    : isBossLevel(hud.level + 1)
                      ? 'Next Level (BOSS!)'
                      : 'Next Level'}
                </span>
                <ChevronRight className="w-5 h-5" />
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => engineRef.current?.openGarage()}
                  className="py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/10 text-sm font-semibold text-white cursor-pointer transition-colors"
                >
                  Garage
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.goToMenu()}
                  className="py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/10 text-sm font-semibold text-white cursor-pointer transition-colors"
                >
                  Main Menu
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== GAME OVER ==================== */}
      {hud.phase === 'gameOver' && (
        <div className="absolute inset-0 z-30 pointer-events-auto flex items-center justify-center bg-slate-950/65 p-4">
          <div className="relative w-full max-w-sm bg-slate-900/95 border border-rose-500/40 rounded-xl p-6 space-y-5 text-center">
            <button
              type="button"
              aria-label="Return to menu"
              onClick={() => engineRef.current?.goToMenu()}
              className="absolute top-3 right-3 w-8 h-8 rounded-lg bg-slate-800 hover:bg-rose-600 flex items-center justify-center text-white cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="space-y-1">
              <div
                className={`inline-flex items-center justify-center w-11 h-11 rounded-xl border mb-1 ${
                  hud.outOfFuel
                    ? 'bg-amber-500/15 border-amber-400/40 text-amber-400'
                    : 'bg-rose-500/15 border-rose-400/40 text-rose-400'
                }`}
              >
                {hud.outOfFuel ? <Fuel className="w-5 h-5" /> : <Shield className="w-5 h-5" />}
              </div>
              <h2 className="font-display text-3xl font-bold text-white">
                {hud.outOfFuel ? 'OUT OF FUEL' : 'OUT OF SHIELDS'}
              </h2>
              <p className="text-xs text-slate-300 mt-1">
                {hud.outOfFuel
                  ? `Grab red fuel cans to keep driving · Level ${hud.level}`
                  : `Reached Level ${hud.level} · ${hud.levelName}`}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-left bg-slate-950/70 rounded-lg p-3.5 border border-white/10">
              <div>
                <div className="text-xs text-slate-400">Run Coins</div>
                <div className="font-display font-bold text-xl text-amber-400 tabular-nums">
                  {hud.runCoins}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Total Bank</div>
                <div className="font-display font-bold text-xl text-white tabular-nums">
                  {hud.totalCoins.toLocaleString()}
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => engineRef.current?.startNewGame()}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-lg cursor-pointer transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Play Again</span>
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => engineRef.current?.openGarage()}
                  className="py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/10 text-sm font-semibold text-white cursor-pointer transition-colors"
                >
                  Garage
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.goToMenu()}
                  className="py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/10 text-sm font-semibold text-white cursor-pointer transition-colors"
                >
                  Main Menu
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== 3D CAR GARAGE ==================== */}
      {hud.phase === 'garage' && (
        <div className="absolute inset-0 z-20 pointer-events-none flex flex-col justify-between p-2.5 sm:p-4 gap-2">
          {/* Top Bar + 6 Category Tabs */}
          <div className="space-y-1.5 sm:space-y-2">
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => engineRef.current?.goToMenu()}
                className="pointer-events-auto flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-lg bg-slate-950/88 hover:bg-slate-800 border border-white/15 text-xs sm:text-sm font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Back</span>
              </button>

              <div className="text-center">
                <h2 className="font-display text-lg sm:text-2xl font-bold tracking-wider text-white leading-none drop-shadow">
                  GARAGE
                </h2>
                <p className="text-[9px] sm:text-[10px] font-semibold uppercase tracking-widest text-amber-300 mt-0.5 drop-shadow">
                  42 Cars · 7 Classes · Customize
                </p>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 bg-slate-950/88 border border-white/15 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-lg">
                <Coins className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="font-display font-bold tabular-nums text-sm sm:text-base text-white leading-none">
                  {hud.totalCoins.toLocaleString()}
                </span>
              </div>
            </div>

            {/* 6 Category Tabs (Cheapest → Most Expensive) */}
            <div className="pointer-events-auto flex items-center justify-center gap-1 sm:gap-1.5 overflow-x-auto pb-0.5">
              {CAR_CATEGORIES.map((cat) => {
                const active = garageCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleSelectCategory(cat.id)}
                    className={`px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg border text-[10px] sm:text-[11px] font-display font-bold tracking-wide transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                      active
                        ? 'bg-slate-800/95 border-amber-400 text-white shadow'
                        : 'bg-slate-950/80 border-white/12 text-slate-300 hover:border-white/30 hover:text-white'
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-sm shrink-0"
                      style={{ backgroundColor: cat.accent }}
                    />
                    <span>{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Middle Showcase: Left/Right Navigation Arrows + Floating Right Info/Paint/Action Card */}
          <div className="flex-1 min-h-0 flex items-center justify-between gap-2 sm:gap-4 px-0.5 sm:px-2">
            {/* Left Arrow */}
            <button
              type="button"
              aria-label="Previous car"
              onClick={() => handleStepCar(-1)}
              className="pointer-events-auto w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-slate-950/80 hover:bg-slate-800 border border-sky-400/35 hover:border-sky-300 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0 shadow-lg"
            >
              <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>

            {/* Right Group: Next Arrow + Floating Car Info Card */}
            <div className="flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                aria-label="Next car"
                onClick={() => handleStepCar(1)}
                className="pointer-events-auto w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-slate-950/80 hover:bg-slate-800 border border-sky-400/35 hover:border-sky-300 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0 shadow-lg"
              >
                <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
              </button>

              {/* Floating Right-Side Card */}
              <div className="pointer-events-auto w-48 sm:w-64 bg-slate-950/88 border border-white/15 rounded-xl p-2.5 sm:p-3.5 space-y-2 sm:space-y-2.5 shadow-xl">
                <div>
                  <div className="font-display text-sm sm:text-lg font-bold text-white leading-tight truncate">
                    {previewSkin.name}
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-0.5">
                    <span className="text-[10px] uppercase font-semibold tracking-wide text-sky-300">
                      {previewSkin.sizeLabel}
                    </span>
                    <span className="text-[10px] font-semibold text-amber-300 tabular-nums">
                      {isPreviewUnlocked ? 'Unlocked' : `${previewSkin.price.toLocaleString()} coins`}
                    </span>
                  </div>
                </div>

                {/* Stat Row */}
                <div className="grid grid-cols-3 gap-1 text-center bg-slate-900/80 rounded-lg py-1.5 px-1 border border-white/10">
                  <div>
                    <div className="text-[9px] uppercase text-slate-400">Speed</div>
                    <div className="text-[11px] font-display font-bold text-white tabular-nums">
                      +{Math.round((previewSkin.topSpeedBonus - 1) * 100)}%
                    </div>
                  </div>
                  <div className="border-x border-white/10">
                    <div className="text-[9px] uppercase text-slate-400">Grip</div>
                    <div className="text-[11px] font-display font-bold text-white tabular-nums">
                      +{Math.round((previewSkin.handlingBonus - 1) * 100)}%
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] uppercase text-slate-400">Fuel</div>
                    <div className="text-[11px] font-display font-bold text-white tabular-nums">
                      {Math.round(previewSkin.fuelEfficiency * 100)}%
                    </div>
                  </div>
                </div>

                {/* Paint Swatches */}
                <div className="space-y-1">
                  <div className="flex items-center gap-1 text-[10px] text-slate-300 font-semibold">
                    <Palette
                      className={`w-3 h-3 shrink-0 ${isPreviewUnlocked ? 'text-amber-300' : 'text-slate-500'}`}
                    />
                    <span>Paint</span>
                  </div>
                  <div className="grid grid-cols-8 gap-1">
                    {PAINT_SWATCHES.map((swatch) => {
                      const isActivePaint =
                        activePaintHex.toLowerCase() === swatch.hex.toLowerCase();
                      return (
                        <button
                          key={swatch.id}
                          type="button"
                          title={isPreviewUnlocked ? `Paint ${swatch.name}` : 'Unlock car to paint'}
                          disabled={!isPreviewUnlocked}
                          onClick={() => handlePaintChange(previewSkin.id, swatch.hex)}
                          className={`w-full aspect-square rounded-sm border transition-transform ${
                            isPreviewUnlocked
                              ? 'cursor-pointer hover:scale-110'
                              : 'opacity-40 cursor-not-allowed'
                          } ${isActivePaint ? 'border-white ring-1 ring-amber-400 scale-110' : 'border-white/25'}`}
                          style={{ backgroundColor: swatch.hex }}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Primary Action Button */}
                <button
                  type="button"
                  disabled={!isPreviewUnlocked && !canAffordPreview}
                  onClick={() => engineRef.current?.buyOrEquipPreviewCar()}
                  className={`w-full flex items-center justify-center gap-1.5 py-2 rounded-lg font-display font-bold text-xs sm:text-sm tracking-wide transition-colors whitespace-nowrap ${
                    isPreviewEquipped
                      ? 'bg-emerald-600 text-white cursor-default'
                      : isPreviewUnlocked
                        ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                        : canAffordPreview
                          ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                          : 'bg-slate-800 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  {isPreviewEquipped ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Equipped</span>
                    </>
                  ) : isPreviewUnlocked ? (
                    <span>Select</span>
                  ) : (
                    <>
                      <Lock className="w-3.5 h-3.5" />
                      <span className="tabular-nums">
                        Unlock · {previewSkin.price.toLocaleString()}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Bottom 6-Car Selector Strip with Live 3D Thumbnails */}
          <div className="pointer-events-auto w-full max-w-5xl mx-auto bg-slate-950/88 border border-white/15 rounded-xl p-1.5 sm:p-2">
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 sm:gap-2">
              {categorySkins.map((skin) => {
                const unlocked = hud.unlockedCarIds.includes(skin.id);
                const selected = hud.previewCarId === skin.id;
                const equipped = hud.selectedCarId === skin.id;
                const customColor = hud.customPaints[skin.id];
                const thumbSrc = thumbnails[skin.id];
                return (
                  <button
                    key={skin.id}
                    type="button"
                    onClick={() => engineRef.current?.previewCar(skin.id)}
                    className={`flex flex-col gap-1 p-1 sm:p-1.5 rounded-lg border text-left transition-colors cursor-pointer overflow-hidden ${
                      selected
                        ? 'bg-slate-800/95 border-amber-400 shadow'
                        : 'bg-slate-900/80 border-white/10 hover:border-white/30'
                    }`}
                  >
                    <div
                      className="relative w-full h-10 sm:h-12 rounded-md border border-white/12 overflow-hidden flex items-center justify-center bg-slate-900"
                      style={
                        thumbSrc
                          ? undefined
                          : {
                              background: customColor
                                ? `linear-gradient(135deg, ${customColor} 0%, ${skin.secondaryColor} 100%)`
                                : skin.swatchGradient,
                            }
                      }
                    >
                      {thumbSrc && (
                        <img
                          src={thumbSrc}
                          alt={skin.name}
                          className="w-full h-full object-cover"
                        />
                      )}
                      {!unlocked && (
                        <span className="absolute top-1 right-1 w-4 h-4 rounded bg-slate-950/80 flex items-center justify-center text-amber-300">
                          <Lock className="w-2.5 h-2.5" />
                        </span>
                      )}
                      {equipped && (
                        <span className="absolute top-1 right-1 w-4 h-4 rounded bg-emerald-600/90 flex items-center justify-center text-white">
                          <Check className="w-2.5 h-2.5" />
                        </span>
                      )}
                    </div>
                    <div className="w-full min-w-0 px-0.5">
                      <div className="text-[10px] sm:text-[11px] font-semibold text-white truncate leading-tight">
                        {skin.name}
                      </div>
                      <div
                        className={`text-[9px] sm:text-[10px] leading-tight mt-0.5 tabular-nums font-medium ${
                          equipped
                            ? 'text-emerald-400'
                            : unlocked
                              ? 'text-sky-300'
                              : 'text-amber-300'
                        }`}
                      >
                        {equipped
                          ? 'Equipped'
                          : unlocked
                            ? 'Owned'
                            : skin.price === 0
                              ? 'Free'
                              : `${skin.price.toLocaleString()}`}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ==================== FULL 12-LEVEL SELECT SCREEN ==================== */}
      {showLevelSelect && (hud.phase === 'menu' || hud.phase === 'hub') && (
        <LevelSelectScreen
          hud={hud}
          onBack={() => setShowLevelSelect(false)}
          onSelectLevel={(lvl) => {
            setShowLevelSelect(false);
            engineRef.current?.startSelectedLevel(lvl);
          }}
          onOpenShop={() => setActiveModal('shop')}
          onOpenSettings={() => setActiveModal('settings')}
        />
      )}
    </div>
  );
}
