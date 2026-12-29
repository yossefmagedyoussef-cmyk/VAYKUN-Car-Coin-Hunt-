import { CAR_SKINS, SaveData, SaveSlotSummary } from './types';

const SLOT_COUNT = 3;
const ACTIVE_SLOT_KEY = 'vaykun_active_slot_v1';
const PREV_STORAGE_KEY = 'vaykun_car_coin_hunt_v3';
const OLD_STORAGE_KEY = 'vaykun_car_coin_hunt_v2';
const DEFAULT_CAR_ID = CAR_SKINS[0].id; // Classic #1: Ford Mustang GT (free starting car)

function getSlotKey(slot: number): string {
  const safe = Math.min(SLOT_COUNT, Math.max(1, Math.floor(slot)));
  return `vaykun_save_slot_${safe}`;
}

export function getActiveSlot(): number {
  try {
    const raw = Number(window.localStorage.getItem(ACTIVE_SLOT_KEY));
    if (raw >= 1 && raw <= SLOT_COUNT) return Math.floor(raw);
  } catch {
    // ignore
  }
  return 1;
}

export function setActiveSlot(slot: number): void {
  try {
    const safe = Math.min(SLOT_COUNT, Math.max(1, Math.floor(slot)));
    window.localStorage.setItem(ACTIVE_SLOT_KEY, String(safe));
  } catch {
    // ignore
  }
}

export function getDefaultSave(): SaveData {
  return {
    totalCoins: 0,
    unlockedCarIds: [DEFAULT_CAR_ID],
    selectedCarId: DEFAULT_CAR_ID,
    customPaints: {},
    highestLevel: 1,
    bestRunCoins: 0,
    muted: false,
    totalCoinsCollected: 0,
    bossesDefeated: 0,
    maxCombo: 0,
    claimedMissionIds: [],
    claimedAchievementIds: [],
    lastDailyClaimDay: '',
    dailyStreak: 0,
    ownedBoosts: { fuelPack: 0, shieldPack: 0, turboStart: 0, coinMagnet: 0 },
    steerMode: 'wheel',
    hubPosX: -1.5,
    hubPosY: 0,
    hubPosZ: 7.2,
    hubYaw: 0,
    lastSavedAt: 0,
    lastPhase: 'hub',
    levelStars: {},
    levelBestCoins: {},
  };
}

function sanitizeSave(parsed: Partial<SaveData>): SaveData {
  const validIds = new Set(CAR_SKINS.map((c) => c.id));
  const unlocked = Array.isArray(parsed.unlockedCarIds)
    ? parsed.unlockedCarIds.filter((id) => typeof id === 'string' && validIds.has(id))
    : [];
  if (!unlocked.includes(DEFAULT_CAR_ID)) {
    unlocked.unshift(DEFAULT_CAR_ID);
  }

  const selected =
    typeof parsed.selectedCarId === 'string' && unlocked.includes(parsed.selectedCarId)
      ? parsed.selectedCarId
      : DEFAULT_CAR_ID;

  const customPaints: Record<string, string> = {};
  if (parsed.customPaints && typeof parsed.customPaints === 'object') {
    for (const [k, v] of Object.entries(parsed.customPaints)) {
      if (validIds.has(k) && typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v)) {
        customPaints[k] = v;
      }
    }
  }

  const rawBoosts = (parsed.ownedBoosts ?? {}) as Partial<SaveData['ownedBoosts']>;
  const totalCoins =
    typeof parsed.totalCoins === 'number' && Number.isFinite(parsed.totalCoins)
      ? Math.max(0, Math.floor(parsed.totalCoins))
      : 0;

  return {
    totalCoins,
    unlockedCarIds: unlocked,
    selectedCarId: selected,
    customPaints,
    highestLevel:
      typeof parsed.highestLevel === 'number' && Number.isFinite(parsed.highestLevel)
        ? Math.max(1, Math.floor(parsed.highestLevel))
        : 1,
    bestRunCoins:
      typeof parsed.bestRunCoins === 'number' && Number.isFinite(parsed.bestRunCoins)
        ? Math.max(0, Math.floor(parsed.bestRunCoins))
        : 0,
    muted: Boolean(parsed.muted),
    totalCoinsCollected:
      typeof parsed.totalCoinsCollected === 'number' && Number.isFinite(parsed.totalCoinsCollected)
        ? Math.max(totalCoins, Math.floor(parsed.totalCoinsCollected))
        : totalCoins,
    bossesDefeated:
      typeof parsed.bossesDefeated === 'number' && Number.isFinite(parsed.bossesDefeated)
        ? Math.max(0, Math.floor(parsed.bossesDefeated))
        : 0,
    maxCombo:
      typeof parsed.maxCombo === 'number' && Number.isFinite(parsed.maxCombo)
        ? Math.max(0, Math.floor(parsed.maxCombo))
        : 0,
    claimedMissionIds: Array.isArray(parsed.claimedMissionIds)
      ? parsed.claimedMissionIds.filter((s) => typeof s === 'string')
      : [],
    claimedAchievementIds: Array.isArray(parsed.claimedAchievementIds)
      ? parsed.claimedAchievementIds.filter((s) => typeof s === 'string')
      : [],
    lastDailyClaimDay:
      typeof parsed.lastDailyClaimDay === 'string' ? parsed.lastDailyClaimDay : '',
    dailyStreak:
      typeof parsed.dailyStreak === 'number' && Number.isFinite(parsed.dailyStreak)
        ? Math.max(0, Math.floor(parsed.dailyStreak))
        : 0,
    ownedBoosts: {
      fuelPack: Math.max(0, Math.floor(Number(rawBoosts.fuelPack) || 0)),
      shieldPack: Math.max(0, Math.floor(Number(rawBoosts.shieldPack) || 0)),
      turboStart: Math.max(0, Math.floor(Number(rawBoosts.turboStart) || 0)),
      coinMagnet: Math.max(0, Math.floor(Number(rawBoosts.coinMagnet) || 0)),
    },
    steerMode: parsed.steerMode === 'buttons' ? 'buttons' : 'wheel',
    hubPosX:
      typeof parsed.hubPosX === 'number' && Number.isFinite(parsed.hubPosX)
        ? parsed.hubPosX
        : -1.5,
    hubPosY:
      typeof parsed.hubPosY === 'number' && Number.isFinite(parsed.hubPosY)
        ? parsed.hubPosY
        : 0,
    hubPosZ:
      typeof parsed.hubPosZ === 'number' && Number.isFinite(parsed.hubPosZ)
        ? parsed.hubPosZ
        : 7.2,
    hubYaw:
      typeof parsed.hubYaw === 'number' && Number.isFinite(parsed.hubYaw)
        ? parsed.hubYaw
        : 0,
    lastSavedAt:
      typeof parsed.lastSavedAt === 'number' && Number.isFinite(parsed.lastSavedAt)
        ? parsed.lastSavedAt
        : 0,
    lastPhase: parsed.lastPhase === 'menu' ? 'menu' : 'hub',
    levelStars:
      parsed.levelStars && typeof parsed.levelStars === 'object'
        ? Object.fromEntries(
            Object.entries(parsed.levelStars)
              .filter(([, v]) => typeof v === 'number' && Number.isFinite(v))
              .map(([k, v]) => [k, Math.min(3, Math.max(0, Math.floor(v)))])
          )
        : {},
    levelBestCoins:
      parsed.levelBestCoins && typeof parsed.levelBestCoins === 'object'
        ? Object.fromEntries(
            Object.entries(parsed.levelBestCoins)
              .filter(([, v]) => typeof v === 'number' && Number.isFinite(v))
              .map(([k, v]) => [k, Math.max(0, Math.floor(v))])
          )
        : {},
  };
}

export function loadSaveData(slot?: number): SaveData {
  const targetSlot = slot ?? getActiveSlot();
  try {
    const raw =
      window.localStorage.getItem(getSlotKey(targetSlot)) ??
      (targetSlot === 1
        ? window.localStorage.getItem(PREV_STORAGE_KEY) ??
          window.localStorage.getItem(OLD_STORAGE_KEY)
        : null);
    if (!raw) return getDefaultSave();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return sanitizeSave(parsed);
  } catch {
    return getDefaultSave();
  }
}

export function persistSaveData(data: SaveData, slot?: number): void {
  const targetSlot = slot ?? getActiveSlot();
  try {
    const stamped: SaveData = { ...data, lastSavedAt: Date.now() };
    data.lastSavedAt = stamped.lastSavedAt;
    window.localStorage.setItem(getSlotKey(targetSlot), JSON.stringify(stamped));
    // Mirror active slot to legacy key for smooth compatibility
    if (targetSlot === 1) {
      window.localStorage.setItem(PREV_STORAGE_KEY, JSON.stringify(stamped));
    }
  } catch {
    // Ignore storage quota / privacy errors
  }
}

export function getSaveSlotSummaries(): SaveSlotSummary[] {
  const out: SaveSlotSummary[] = [];
  for (let slot = 1; slot <= SLOT_COUNT; slot++) {
    try {
      const raw =
        window.localStorage.getItem(getSlotKey(slot)) ??
        (slot === 1
          ? window.localStorage.getItem(PREV_STORAGE_KEY) ??
            window.localStorage.getItem(OLD_STORAGE_KEY)
          : null);
      if (!raw) {
        out.push({
          slot,
          exists: false,
          totalCoins: 0,
          highestLevel: 1,
          carsUnlocked: 1,
          hubZone: 'Garage',
          updatedAt: 0,
        });
        continue;
      }
      const data = sanitizeSave(JSON.parse(raw) as Partial<SaveData>);
      const zone =
        data.hubPosY >= 1.8 ? 'Upper Deck' : data.hubPosX >= 8.2 ? 'Shop' : 'Garage';
      out.push({
        slot,
        exists: true,
        totalCoins: data.totalCoins,
        highestLevel: data.highestLevel,
        carsUnlocked: data.unlockedCarIds.length,
        hubZone: zone,
        updatedAt: data.lastSavedAt || Date.now(),
      });
    } catch {
      out.push({
        slot,
        exists: false,
        totalCoins: 0,
        highestLevel: 1,
        carsUnlocked: 1,
        hubZone: 'Garage',
        updatedAt: 0,
      });
    }
  }
  return out;
}

export function deleteSaveSlot(slot: number): void {
  try {
    window.localStorage.removeItem(getSlotKey(slot));
    if (slot === 1) {
      window.localStorage.removeItem(PREV_STORAGE_KEY);
      window.localStorage.removeItem(OLD_STORAGE_KEY);
    }
  } catch {
    // ignore
  }
}
