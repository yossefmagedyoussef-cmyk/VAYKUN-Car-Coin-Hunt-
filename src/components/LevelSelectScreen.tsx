import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Coins,
  Crown,
  Globe,
  Lock,
  Play,
  Settings,
  Skull,
  Star,
  Trophy,
} from 'lucide-react';
import {
  getCountryIndexForLevel,
  getLevelCoinTarget,
  HudSnapshot,
  isBossLevel,
  isCountryFinale,
  LEVEL_THEMES,
  LEVELS_PER_COUNTRY,
  LevelTheme,
  TOTAL_LEVELS,
} from '../game/types';

interface LevelSelectScreenProps {
  hud: HudSnapshot;
  onBack: () => void;
  onSelectLevel: (level: number) => void;
  onOpenShop: () => void;
  onOpenSettings: () => void;
}

function BiomeArtwork({ theme }: { theme: LevelTheme }) {
  const id = theme.id;

  return (
    <svg
      viewBox="0 0 320 96"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 w-full h-full pointer-events-none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`wt-sky-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={theme.skyTop} />
          <stop offset="58%" stopColor={theme.skyMid} />
          <stop offset="100%" stopColor={theme.skyHorizon} />
        </linearGradient>
        <linearGradient id={`wt-gnd-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={theme.groundColor} />
          <stop offset="100%" stopColor={theme.groundAltColor} />
        </linearGradient>
      </defs>

      <rect width="320" height="62" fill={`url(#wt-sky-${id})`} />

      {id === 'cairo' && (
        <g>
          <circle cx="268" cy="20" r="11" fill="#fef08a" opacity="0.92" />
          <polygon points="36,62 94,16 152,62" fill="#d99e4b" />
          <polygon points="94,16 152,62 114,62" fill="#92400e" opacity="0.52" />
          <polygon points="150,62 198,24 246,62" fill="#eab308" />
          <polygon points="198,24 246,62 214,62" fill="#78350f" opacity="0.45" />
          <polygon points="228,62 260,36 292,62" fill="#b67d34" />
        </g>
      )}

      {id === 'dubai' && (
        <g>
          <circle cx="260" cy="22" r="10" fill="#fed7aa" opacity="0.9" />
          <rect x="30" y="28" width="18" height="34" fill="#1e3a5f" />
          <rect x="54" y="20" width="16" height="42" fill="#0f2d6b" />
          <polygon points="148,62 156,6 164,62" fill="#e2e8f0" />
          <line x1="156" y1="2" x2="156" y2="12" stroke="#38bdf8" strokeWidth="2" />
          <rect x="174" y="24" width="20" height="38" fill="#1e3a5f" />
          <rect x="200" y="16" width="18" height="46" fill="#334155" />
          <rect x="224" y="30" width="22" height="32" fill="#0284c7" />
        </g>
      )}

      {id === 'riyadh' && (
        <g>
          <circle cx="62" cy="22" r="10" fill="#fef08a" opacity="0.9" />
          <path d="M140 62 L140 16 L150 16 L150 32 Q160 44 170 32 L170 16 L180 16 L180 62 Z" fill="#334155" />
          <rect x="144" y="18" width="32" height="3" fill="#fde68a" />
          <rect x="86" y="30" width="22" height="32" fill="#475569" />
          <rect x="206" y="26" width="20" height="36" fill="#1e293b" />
          <rect x="234" y="36" width="18" height="26" fill="#10b981" opacity="0.7" />
        </g>
      )}

      {id === 'paris' && (
        <g>
          <circle cx="268" cy="18" r="9" fill="#fde68a" opacity="0.85" />
          <rect x="30" y="34" width="28" height="28" fill="#334155" />
          <rect x="64" y="30" width="32" height="32" fill="#475569" />
          <polygon points="142,62 158,6 174,62" fill="#6b5c4d" />
          <rect x="146" y="42" width="24" height="3" fill="#fde68a" />
          <rect x="152" y="26" width="12" height="3" fill="#fde68a" />
          <rect x="208" y="32" width="30" height="30" fill="#334155" />
          <rect x="244" y="36" width="28" height="26" fill="#475569" />
        </g>
      )}

      {id === 'rome' && (
        <g>
          <circle cx="56" cy="20" r="10" fill="#fef3c7" opacity="0.9" />
          <rect x="108" y="24" width="104" height="38" rx="6" fill="#c29b70" />
          <path d="M108 24 L212 24 L204 16 L116 16 Z" fill="#9c7852" />
          {[120, 140, 160, 180, 198].map((x) => (
            <rect key={x} x={x} y="32" width="9" height="12" rx="4" fill="#5c4033" />
          ))}
          {[120, 140, 160, 180, 198].map((x) => (
            <rect key={`b-${x}`} x={x} y="48" width="9" height="12" rx="4" fill="#5c4033" />
          ))}
        </g>
      )}

      {id === 'london' && (
        <g>
          <rect x="40" y="34" width="84" height="28" fill="#334155" />
          <rect x="136" y="12" width="20" height="50" fill="#475569" />
          <polygon points="136,12 146,2 156,12" fill="#1e293b" />
          <circle cx="146" cy="22" r="6" fill="#fef3c7" />
          <rect x="172" y="30" width="90" height="32" fill="#334155" />
          <rect x="200" y="50" width="22" height="8" rx="2" fill="#dc2626" />
        </g>
      )}

      {id === 'tokyo' && (
        <g>
          <rect x="20" y="18" width="26" height="44" fill="#1e1b4b" />
          <rect x="52" y="10" width="24" height="52" fill="#0f172a" />
          <rect x="242" y="12" width="26" height="50" fill="#1e1b4b" />
          <rect x="274" y="22" width="24" height="40" fill="#0f172a" />
          <rect x="130" y="26" width="6" height="36" fill="#f43f5e" />
          <rect x="184" y="26" width="6" height="36" fill="#f43f5e" />
          <rect x="118" y="22" width="84" height="6" rx="2" fill="#f43f5e" />
          <rect x="124" y="32" width="72" height="4" fill="#22d3ee" />
          <rect x="56" y="18" width="16" height="2" fill="#e879f9" />
          <rect x="248" y="22" width="14" height="2" fill="#22d3ee" />
        </g>
      )}

      {id === 'newyork' && (
        <g>
          <rect x="22" y="22" width="22" height="40" fill="#1e293b" />
          <rect x="50" y="14" width="26" height="48" fill="#0f172a" />
          <rect x="82" y="26" width="20" height="36" fill="#334155" />
          <rect x="148" y="14" width="24" height="48" fill="#1e293b" />
          <rect x="155" y="6" width="10" height="10" fill="#475569" />
          <line x1="160" y1="0" x2="160" y2="8" stroke="#facc15" strokeWidth="2" />
          <rect x="180" y="24" width="24" height="38" fill="#334155" />
          <rect x="210" y="12" width="28" height="50" fill="#0f172a" />
          <rect x="244" y="28" width="24" height="34" fill="#1e293b" />
          <rect x="54" y="24" width="18" height="2" fill="#facc15" />
          <rect x="216" y="20" width="16" height="2" fill="#facc15" />
        </g>
      )}

      {id === 'rio' && (
        <g>
          <circle cx="272" cy="18" r="11" fill="#fef08a" opacity="0.92" />
          <path d="M0 62 Q65 10 130 62 Z" fill="#059669" />
          <path d="M110 62 Q178 4 248 62 Z" fill="#16a34a" />
          <rect x="176" y="14" width="4" height="10" fill="#f8fafc" />
          <rect x="170" y="17" width="16" height="2" fill="#f8fafc" />
          <rect x="24" y="42" width="4" height="20" fill="#78350f" />
          <circle cx="26" cy="40" r="8" fill="#15803d" />
        </g>
      )}

      {id === 'swissalps' && (
        <g>
          <polygon points="0,62 62,10 124,62" fill="#64748b" />
          <polygon points="62,10 42,32 82,32" fill="#f8fafc" />
          <polygon points="94,62 162,4 232,62" fill="#475569" />
          <polygon points="162,4 134,30 190,30" fill="#ffffff" />
          <polygon points="204,62 266,14 326,62" fill="#64748b" />
          <polygon points="266,14 246,32 286,32" fill="#f8fafc" />
        </g>
      )}

      <rect y="58" width="320" height="38" fill={`url(#wt-gnd-${id})`} />
      <polygon points="128,58 192,58 276,96 44,96" fill={theme.asphaltBase} />
      <polygon points="122,58 128,58 44,96 34,96" fill={theme.curbPrimary} />
      <polygon points="192,58 198,58 286,96 276,96" fill={theme.curbSecondary} />
      <line x1="160" y1="60" x2="160" y2="96" stroke="#fef08a" strokeWidth="2.5" strokeDasharray="6 5" />
    </svg>
  );
}

export function LevelSelectScreen({
  hud,
  onBack,
  onSelectLevel,
  onOpenShop,
  onOpenSettings,
}: LevelSelectScreenProps) {
  const unlockedMax = Math.max(1, Math.min(TOTAL_LEVELS, hud.highestLevel));
  const [selectedCountryIdx, setSelectedCountryIdx] = useState<number>(() =>
    getCountryIndexForLevel(unlockedMax),
  );
  const [selectedLvl, setSelectedLvl] = useState<number>(unlockedMax);

  const country = LEVEL_THEMES[selectedCountryIdx] ?? LEVEL_THEMES[0];

  const countryLevels = useMemo(() => {
    return Array.from({ length: LEVELS_PER_COUNTRY }, (_, i) => country.startLevel + i);
  }, [country.startLevel]);

  const totalStarsEarned = useMemo(() => {
    return Object.values(hud.levelStars).reduce((sum, s) => sum + (s || 0), 0);
  }, [hud.levelStars]);

  const countryStarsEarned = (theme: LevelTheme) => {
    let sum = 0;
    for (let lvl = theme.startLevel; lvl <= theme.endLevel; lvl++) {
      sum += hud.levelStars[String(lvl)] ?? 0;
    }
    return sum;
  };

  const stepCountry = (dir: -1 | 1) => {
    setSelectedCountryIdx((prev) => {
      const nextIdx = (prev + dir + LEVEL_THEMES.length) % LEVEL_THEMES.length;
      const nextTheme = LEVEL_THEMES[nextIdx];
      const bestInRegion =
        unlockedMax >= nextTheme.startLevel && unlockedMax <= nextTheme.endLevel
          ? unlockedMax
          : nextTheme.startLevel;
      setSelectedLvl(bestInRegion);
      return nextIdx;
    });
  };

  const canPlaySelected = selectedLvl <= unlockedMax;
  const selectedIsBoss = isBossLevel(selectedLvl);
  const selectedIsFinale = isCountryFinale(selectedLvl);

  return (
    <div className="fixed inset-0 z-40 pointer-events-auto flex flex-col bg-slate-950/96 p-2 sm:p-3 overflow-hidden select-none gap-1.5 sm:gap-2">
      <div
        className="absolute inset-0 pointer-events-none opacity-40"
        style={{
          background:
            'radial-gradient(circle at 20% 10%, #0ea5e9 0%, transparent 45%), radial-gradient(circle at 80% 15%, #f59e0b 0%, transparent 40%), linear-gradient(180deg, #0c1b3a 0%, #0f172a 60%, #020617 100%)',
        }}
      />

      {/* TOP BAR */}
      <div className="relative z-10 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1 px-2.5 sm:px-3.5 py-1.5 rounded-lg bg-gradient-to-b from-sky-500 to-blue-700 hover:from-sky-400 hover:to-blue-600 border-2 border-sky-200 text-white font-display font-black text-xs sm:text-sm uppercase shadow-lg cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>

          <div className="flex items-center gap-1.5 bg-slate-950/90 border border-amber-400/60 pl-2 pr-1.5 py-1 rounded-lg shadow-lg">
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
        </div>

        <div className="hidden sm:flex items-center gap-1.5 leading-none bg-slate-950/85 border border-amber-400/50 rounded-lg px-3 py-1">
          <Globe className="w-4 h-4 text-cyan-400 shrink-0" />
          <div className="text-center">
            <div className="font-display font-black italic text-sm md:text-base text-white tracking-tight">
              WORLD TOUR
            </div>
            <div className="text-[9px] font-display font-bold uppercase tracking-widest text-amber-300">
              10 Countries · {TOTAL_LEVELS} Levels
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <div className="flex items-center gap-1 bg-slate-950/90 border border-amber-400/50 px-2 py-1 rounded-lg text-[10px] sm:text-xs font-display font-bold text-amber-300 shadow-lg tabular-nums">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
            <span>{totalStarsEarned}/{TOTAL_LEVELS * 3}</span>
          </div>
          <div className="hidden md:flex items-center gap-1 bg-slate-950/90 border border-cyan-400/45 px-2 py-1 rounded-lg text-xs font-display font-bold text-cyan-300 tabular-nums">
            <span>Lv.{unlockedMax}/{TOTAL_LEVELS}</span>
          </div>
          <button
            type="button"
            aria-label="Open settings"
            onClick={onOpenSettings}
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-slate-950/90 hover:bg-slate-800 border border-white/25 flex items-center justify-center text-white cursor-pointer shadow-lg"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 10-COUNTRY HORIZONTAL STRIP */}
      <div className="relative z-10 flex items-center gap-1.5 overflow-x-auto pb-0.5 shrink-0">
        {LEVEL_THEMES.map((theme, idx) => {
          const active = idx === selectedCountryIdx;
          const unlocked = unlockedMax >= theme.startLevel;
          const stars = countryStarsEarned(theme);
          return (
            <button
              key={theme.id}
              type="button"
              onClick={() => {
                setSelectedCountryIdx(idx);
                setSelectedLvl(
                  unlockedMax >= theme.startLevel && unlockedMax <= theme.endLevel
                    ? unlockedMax
                    : theme.startLevel,
                );
              }}
              className={`shrink-0 flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border-2 text-left transition-all cursor-pointer ${
                active
                  ? 'bg-slate-900 border-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.45)]'
                  : unlocked
                    ? 'bg-slate-950/85 border-sky-400/40 hover:border-amber-300/70'
                    : 'bg-slate-950/70 border-slate-700/80 opacity-75 hover:opacity-100'
              }`}
            >
              <span className="text-base leading-none">{theme.flag}</span>
              <div className="leading-tight">
                <div className="font-display font-bold text-[10px] sm:text-[11px] text-white whitespace-nowrap flex items-center gap-1">
                  <span>{theme.city}</span>
                  {!unlocked && <Lock className="w-2.5 h-2.5 text-amber-300 shrink-0" />}
                </div>
                <div className="text-[9px] text-slate-300 tabular-nums whitespace-nowrap flex items-center gap-1">
                  <span>
                    {theme.startLevel}-{theme.endLevel}
                  </span>
                  <span className="text-amber-300">★{stars}</span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* COUNTRY HERO BANNER */}
      <div className="relative z-10 h-16 sm:h-20 rounded-xl overflow-hidden border-2 border-amber-400/70 shrink-0 shadow-lg">
        <BiomeArtwork theme={country} />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/88 via-slate-950/45 to-slate-950/82 flex items-center justify-between px-3 sm:px-4">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-lg sm:text-2xl leading-none">{country.flag}</span>
              <h2 className="font-display font-black italic text-base sm:text-xl text-white uppercase truncate drop-shadow">
                {selectedCountryIdx + 1}. {country.country} — {country.city}
              </h2>
            </div>
            <div className="text-[10px] sm:text-xs font-semibold text-amber-200 mt-0.5 tabular-nums">
              Levels {country.startLevel}–{country.endLevel} · Unique roads, landmark & music
            </div>
          </div>

          <div className="shrink-0 text-right bg-slate-950/85 border border-amber-400/45 rounded-lg px-2.5 py-1">
            <div className="text-[9px] font-bold uppercase text-slate-300 leading-none">Stars</div>
            <div className="font-display font-black text-xs sm:text-sm text-amber-300 tabular-nums mt-0.5">
              {countryStarsEarned(country)}/{LEVELS_PER_COUNTRY * 3}
            </div>
          </div>
        </div>
      </div>

      {/* 5 x 5 GRID OF 25 LEVELS IN SELECTED COUNTRY */}
      <div className="relative z-10 flex-1 min-h-0 grid grid-cols-5 gap-1.5 sm:gap-2 overflow-y-auto px-0.5 py-0.5">
        {countryLevels.map((lvl) => {
          const unlocked = lvl <= unlockedMax;
          const isSelected = lvl === selectedLvl;
          const boss = isBossLevel(lvl);
          const finale = isCountryFinale(lvl);
          const stars = hud.levelStars[String(lvl)] ?? 0;
          const bestCoins = hud.levelBestCoins[String(lvl)] ?? 0;
          const targetCoins = getLevelCoinTarget(lvl);

          return (
            <button
              key={lvl}
              type="button"
              onClick={() => {
                setSelectedLvl(lvl);
                if (unlocked) onSelectLevel(lvl);
              }}
              className={`relative min-h-[54px] sm:min-h-[64px] rounded-xl border-2 px-1.5 py-1 flex flex-col items-center justify-between transition-all cursor-pointer shadow ${
                isSelected
                  ? 'bg-slate-800 border-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.55)]'
                  : finale
                    ? unlocked
                      ? 'bg-gradient-to-b from-amber-950/90 to-slate-900 border-amber-400/80 hover:border-amber-200'
                      : 'bg-slate-950/85 border-amber-700/60 opacity-80'
                    : boss
                      ? unlocked
                        ? 'bg-gradient-to-b from-rose-950/90 to-slate-900 border-rose-400/75 hover:border-amber-300'
                        : 'bg-slate-950/85 border-rose-900/60 opacity-80'
                      : unlocked
                        ? 'bg-slate-900/90 border-sky-400/50 hover:border-amber-300'
                        : 'bg-slate-950/80 border-slate-700/70 opacity-75'
              }`}
            >
              <div className="w-full flex items-center justify-between gap-0.5 leading-none">
                <span className="font-display font-black text-xs sm:text-sm text-white tabular-nums">
                  {lvl}
                </span>
                {finale ? (
                  <Crown className="w-3 h-3 text-amber-300 shrink-0" />
                ) : boss ? (
                  <Skull className="w-3 h-3 text-rose-400 shrink-0" />
                ) : !unlocked ? (
                  <Lock className="w-3 h-3 text-slate-400 shrink-0" />
                ) : null}
              </div>

              <div className="flex items-center gap-0.5">
                {[1, 2, 3].map((s) => (
                  <Star
                    key={s}
                    className={`w-2.5 h-2.5 sm:w-3 sm:h-3 ${
                      s <= stars ? 'fill-amber-400 text-amber-300' : 'fill-slate-800 text-slate-600'
                    }`}
                  />
                ))}
              </div>

              <div className="text-[8px] sm:text-[9px] font-display font-bold tabular-nums leading-none text-amber-300 truncate max-w-full">
                {unlocked ? `${bestCoins}/${targetCoins}` : `Lv.${lvl}`}
              </div>
            </button>
          );
        })}
      </div>

      {/* BOTTOM BAR */}
      <div className="relative z-10 flex items-center justify-between gap-2 pt-0.5 shrink-0">
        <button
          type="button"
          aria-label="Previous country"
          onClick={() => stepCountry(-1)}
          className="w-11 h-9 sm:w-14 sm:h-10 rounded-lg bg-gradient-to-b from-amber-300 to-amber-500 hover:from-amber-200 hover:to-amber-400 border-2 border-white text-slate-950 flex items-center justify-center shadow-lg cursor-pointer"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>

        <div className="flex-1 max-w-lg flex items-center justify-center gap-2 bg-slate-950/90 border border-amber-400/60 rounded-lg px-3 py-1.5 shadow-lg min-w-0">
          <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
          <span className="font-display font-bold text-[10px] sm:text-xs text-amber-200 truncate">
            {canPlaySelected
              ? `${country.flag} Level ${selectedLvl}: ${country.city}${
                  selectedIsFinale ? ' (FINALE BOSS!)' : selectedIsBoss ? ' (BOSS!)' : ''
                } · Goal ${getLevelCoinTarget(selectedLvl)}`
              : `Finish previous levels to unlock Level ${selectedLvl}`}
          </span>
        </div>

        <button
          type="button"
          aria-label="Play selected level"
          disabled={!canPlaySelected}
          onClick={() => onSelectLevel(selectedLvl)}
          className={`h-9 sm:h-10 px-3 sm:px-5 rounded-lg border-2 font-display font-black text-xs sm:text-sm uppercase flex items-center gap-1 shadow-lg transition-colors ${
            canPlaySelected
              ? 'bg-gradient-to-b from-amber-300 to-amber-500 hover:from-amber-200 hover:to-amber-400 border-white text-slate-950 cursor-pointer'
              : 'bg-slate-800 border-slate-600 text-slate-400 cursor-not-allowed'
          }`}
        >
          <Play className="w-4 h-4 fill-current" />
          <span className="hidden sm:inline">Play</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
