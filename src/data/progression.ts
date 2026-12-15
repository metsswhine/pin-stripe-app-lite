import {
  BallTypeId,
  DailyRewardDef,
  EconomyState,
  EquippedLoadout,
  GearItem,
  GearSlotType,
  MatchRewardResult,
  OpponentTeam,
  PlayerEquipStats,
  TeamSide,
} from '../types/game';
import { getBallById } from './pins';

export const MAX_HEARTS = 7;
export const HEART_REGEN_MS = 5 * 60 * 1000; // 5 minutes per 1 heart
export const RUBY_HEART_REFILL_COST = 10;

const LOADOUT_STORAGE_KEY = 'pin_strike_loadout_v1';
const OWNED_GEAR_STORAGE_KEY = 'pin_strike_owned_gear_v1';
const ECONOMY_STORAGE_KEY = 'pin_strike_economy_v1';

// Extensible Gear Catalog for Arm Supporter (POWER), Glove (CURVE), Shoes (SPEED)
// Starts empty in player inventory (initial equipped = null -> stats = 0)
export const GEAR_CATALOG: GearItem[] = [
  // Arm Supporters (POWER +5..+50, ordered from Ragged to Dino)
  {
    id: 'arm_ragged',
    slot: 'armSupporter',
    name: 'ボロいサポーター',
    description: 'ほつれだらけの入門サポーター。わずかにパワーを底上げする。',
    rarity: 'COMMON',
    powerBonus: 5,
    curveBonus: 0,
    speedBonus: 0,
    accentColor: '#78716C',
    imageUrl: '/assets/aistudio/arm_ボロい.jpg',
    imageChroma: 'green_soft',
  },
  {
    id: 'arm_cloth',
    slot: 'armSupporter',
    name: '布のサポーター',
    description: '通気性の良い布製アームサポーター。基本のスイング力が安定する。',
    rarity: 'COMMON',
    powerBonus: 10,
    curveBonus: 0,
    speedBonus: 0,
    accentColor: '#D6D3D1',
    imageUrl: '/assets/aistudio/arm_布.jpg',
    imageChroma: 'green_soft',
  },
  {
    id: 'arm_sports',
    slot: 'armSupporter',
    name: 'スポーツサポーター',
    description: '伸縮ニットが肘と腕をしっかり支える競技用サポーター。',
    rarity: 'COMMON',
    powerBonus: 15,
    curveBonus: 0,
    speedBonus: 0,
    accentColor: '#64748B',
    imageUrl: '/assets/aistudio/arm_スポーツ.jpg',
    imageChroma: 'green_soft',
  },
  {
    id: 'arm_banana',
    slot: 'armSupporter',
    name: 'バナナサポーター',
    description: 'バナナ皮仕立ての補強プロテクター。しなやかな弾力でパワーを高める。',
    rarity: 'RARE',
    powerBonus: 20,
    curveBonus: 0,
    speedBonus: 0,
    accentColor: '#EAB308',
    imageUrl: '/assets/aistudio/arm_バナナ.jpg',
    imageChroma: 'green_soft',
  },
  {
    id: 'arm_veggie',
    slot: 'armSupporter',
    name: '野菜サポーター',
    description: '瑞々しいズッキーニ型の変わり種サポーター。見た目以上の剛腕を生む。',
    rarity: 'RARE',
    powerBonus: 25,
    curveBonus: 0,
    speedBonus: 0,
    accentColor: '#16A34A',
    imageUrl: '/assets/aistudio/arm_野菜.jpg',
    imageChroma: 'blue_soft',
  },
  {
    id: 'arm_idol',
    slot: 'armSupporter',
    name: 'アイドルサポーター',
    description: 'フリルとリボンが彩るステージ仕様。熱い声援がパワフルな一投を支える。',
    rarity: 'EPIC',
    powerBonus: 31,
    curveBonus: 0,
    speedBonus: 0,
    accentColor: '#EC4899',
    imageUrl: '/assets/aistudio/arm_アイドル.jpg',
    imageChroma: 'green_soft',
  },
  {
    id: 'arm_bunny',
    slot: 'armSupporter',
    name: 'バニーサポーター',
    description: 'カフス付き黒タイツ仕立ての上位ギア。腕の振りが鋭く加速する。',
    rarity: 'EPIC',
    powerBonus: 37,
    curveBonus: 0,
    speedBonus: 0,
    accentColor: '#A855F7',
    imageUrl: '/assets/aistudio/arm_バニー.jpg',
    imageChroma: 'green_soft',
  },
  {
    id: 'arm_steel',
    slot: 'armSupporter',
    name: '鋼鉄のサポーター',
    description: '鎖帷子と鋼鉄プレートで武装した重装甲スリーブ。圧倒的な破壊力を発揮！',
    rarity: 'LEGEND',
    powerBonus: 43,
    curveBonus: 0,
    speedBonus: 0,
    accentColor: '#94A3B8',
    imageUrl: '/assets/aistudio/arm_鋼鉄.jpg',
    imageChroma: 'green_soft',
  },
  {
    id: 'arm_dino',
    slot: 'armSupporter',
    name: '恐竜サポーター',
    description: '太古の竜鱗を鍛え上げた最強アームサポーター。パワーが一気に+50上昇する！',
    rarity: 'LEGEND',
    powerBonus: 50,
    curveBonus: 0,
    speedBonus: 0,
    accentColor: '#65A30D',
    imageUrl: '/assets/aistudio/arm_恐竜.jpg',
    imageChroma: 'green_soft',
  },

  // Gloves (CURVE +5..+40; Banana CURVE +40 only, Steel also POWER +10, Dino also POWER +15)
  {
    id: 'glove_ragged',
    slot: 'glove',
    name: 'ボロいグローブ',
    description: '擦り切れた入門グローブ。わずかにカーブ性能を底上げする。',
    rarity: 'COMMON',
    powerBonus: 0,
    curveBonus: 5,
    speedBonus: 0,
    accentColor: '#78716C',
    imageUrl: '/assets/aistudio/ボロいグローブ.jpg',
    imageChroma: 'green_soft',
  },
  {
    id: 'glove_cloth',
    slot: 'glove',
    name: '布のグローブ',
    description: '軽くて扱いやすい布製グローブ。基本のカーブ回転が安定する。',
    rarity: 'COMMON',
    powerBonus: 0,
    curveBonus: 8,
    speedBonus: 0,
    accentColor: '#94A3B8',
    imageUrl: '/assets/aistudio/布のグローブ.jpg',
    imageChroma: 'green_soft',
  },
  {
    id: 'glove_leather',
    slot: 'glove',
    name: '皮のグローブ',
    description: '手になじむ本革仕上げ。指先の掛かりが良くカーブが曲がりやすくなる。',
    rarity: 'COMMON',
    powerBonus: 0,
    curveBonus: 12,
    speedBonus: 0,
    accentColor: '#B45309',
    imageUrl: '/assets/aistudio/皮のグローブ.jpg',
    imageChroma: 'green_soft',
  },
  {
    id: 'glove_red',
    slot: 'glove',
    name: '赤グローブ',
    description: '鮮烈なレッドモデルの競技用グローブ。鋭いスピンとカーブを生み出す。',
    rarity: 'RARE',
    powerBonus: 0,
    curveBonus: 15,
    speedBonus: 0,
    accentColor: '#EF4444',
    imageUrl: '/assets/aistudio/赤グローブ.jpg',
    imageChroma: 'green_soft',
  },
  {
    id: 'glove_banana',
    slot: 'glove',
    name: 'バナナグローブ',
    description: '滑らかなバナナ皮仕立てのカーブ特化グローブ。強烈な曲がりでコースを攻略！',
    rarity: 'RARE',
    powerBonus: 0,
    curveBonus: 40,
    speedBonus: 0,
    accentColor: '#EAB308',
    imageUrl: '/assets/aistudio/バナナグローブ.jpg',
    imageChroma: 'green_soft',
  },
  {
    id: 'glove_idol',
    slot: 'glove',
    name: 'アイドルグローブ',
    description: 'レースとリボンが輝くステージ仕様グローブ。華麗なカーブ軌道を描く。',
    rarity: 'EPIC',
    powerBonus: 0,
    curveBonus: 24,
    speedBonus: 0,
    accentColor: '#EC4899',
    imageUrl: '/assets/aistudio/アイドルグローブ.jpg',
    imageChroma: 'green_soft',
  },
  {
    id: 'glove_bunny',
    slot: 'glove',
    name: 'バニーグローブ',
    description: '艶やかなブラックレースの上位グローブ。高いグリップで大きく曲がる。',
    rarity: 'EPIC',
    powerBonus: 0,
    curveBonus: 30,
    speedBonus: 0,
    accentColor: '#A855F7',
    imageUrl: '/assets/aistudio/バニーグローブ.jpg',
    imageChroma: 'green_soft',
  },
  {
    id: 'glove_steel',
    slot: 'glove',
    name: '鋼鉄のグローブ',
    description: '重厚な鋼鉄装甲のガントレット。高いカーブ性能に加えパワーも+10強化。',
    rarity: 'LEGEND',
    powerBonus: 10,
    curveBonus: 35,
    speedBonus: 0,
    accentColor: '#64748B',
    imageUrl: '/assets/aistudio/鋼鉄のグローブ.jpg',
    imageChroma: 'green_soft',
  },
  {
    id: 'glove_dino',
    slot: 'glove',
    name: '恐竜グローブ',
    description: '太古の龍鱗を纏う最強グローブ。極上のカーブに加えパワーも+15上昇する。',
    rarity: 'LEGEND',
    powerBonus: 15,
    curveBonus: 40,
    speedBonus: 0,
    accentColor: '#16A34A',
    imageUrl: '/assets/aistudio/恐竜グローブ.jpg',
    imageChroma: 'green_soft',
  },

  // Shoes (SPEED)
  {
    id: 'shoes_court_trainer',
    slot: 'shoes',
    name: 'ベーシックレーンシューズ',
    description: 'スムーズな助走スライドを実現する入門モデル。',
    rarity: 'COMMON',
    powerBonus: 0,
    curveBonus: 0,
    speedBonus: 20,
    accentColor: '#0EA5E9',
  },
  {
    id: 'shoes_aero_dash',
    slot: 'shoes',
    name: 'エアロダッシュシューズ',
    description: '反発ソールが踏み込みを加速し、初速を大幅に底上げする。',
    rarity: 'RARE',
    powerBonus: 0,
    curveBonus: 0,
    speedBonus: 55,
    accentColor: '#06B6D4',
  },
  {
    id: 'shoes_sonic_spike',
    slot: 'shoes',
    name: 'ソニックスライドプロ',
    description: '最高峰の助走スピードとリリース速度を誇る最上位シューズ。',
    rarity: 'LEGEND',
    powerBonus: 0,
    curveBonus: 0,
    speedBonus: 100,
    accentColor: '#38BDF8',
  },
];

export function getGearById(id: string | null | undefined): GearItem | null {
  if (!id) return null;
  return GEAR_CATALOG.find((g) => g.id === id) ?? null;
}

export function getGearCatalogBySlot(slot: GearSlotType): GearItem[] {
  return GEAR_CATALOG.filter((g) => g.slot === slot);
}

export const DEFAULT_OWNED_GLOVE_IDS: string[] = GEAR_CATALOG.filter(
  (g) => g.slot === 'glove' || g.slot === 'armSupporter'
).map((g) => g.id);

export function loadOwnedGearIds(): string[] {
  try {
    const raw = localStorage.getItem(OWNED_GEAR_STORAGE_KEY);
    if (!raw) return [...DEFAULT_OWNED_GLOVE_IDS];
    const parsed = JSON.parse(raw);
    const validSaved = Array.isArray(parsed)
      ? parsed.filter((v): v is string => typeof v === 'string' && Boolean(getGearById(v)))
      : [];
    return Array.from(new Set([...DEFAULT_OWNED_GLOVE_IDS, ...validSaved]));
  } catch {
    return [...DEFAULT_OWNED_GLOVE_IDS];
  }
}

export function saveOwnedGearIds(ids: string[]): void {
  try {
    localStorage.setItem(OWNED_GEAR_STORAGE_KEY, JSON.stringify(Array.from(new Set(ids))));
  } catch {
    // Ignore storage errors
  }
}

export function unlockGearId(gearId: string): string[] {
  const existing = loadOwnedGearIds();
  if (existing.includes(gearId)) return existing;
  const next = [...existing, gearId];
  saveOwnedGearIds(next);
  return next;
}

export const DEFAULT_LOADOUT: EquippedLoadout = {
  ballId: 'normal',
  armSupporterId: null,
  gloveId: null,
  shoesId: null,
};

export function loadEquippedLoadout(fallbackBallId?: BallTypeId): EquippedLoadout {
  try {
    const raw = localStorage.getItem(LOADOUT_STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULT_LOADOUT, ballId: fallbackBallId ?? 'normal' };
    }
    const parsed = JSON.parse(raw) as Partial<EquippedLoadout>;
    return {
      ballId: parsed.ballId ?? fallbackBallId ?? 'normal',
      armSupporterId: getGearById(parsed.armSupporterId)?.id ?? null,
      gloveId: getGearById(parsed.gloveId)?.id ?? null,
      shoesId: getGearById(parsed.shoesId)?.id ?? null,
    };
  } catch {
    return { ...DEFAULT_LOADOUT, ballId: fallbackBallId ?? 'normal' };
  }
}

export function saveEquippedLoadout(loadout: EquippedLoadout): void {
  try {
    localStorage.setItem(LOADOUT_STORAGE_KEY, JSON.stringify(loadout));
  } catch {
    // Ignore storage errors
  }
}

export const BASE_PLAYER_EQUIP_STAT = 10;

export function computePlayerEquipStats(loadout: EquippedLoadout): PlayerEquipStats {
  const ball = getBallById(loadout.ballId);
  const arm = getGearById(loadout.armSupporterId);
  const glove = getGearById(loadout.gloveId);
  const shoes = getGearById(loadout.shoesId);

  const rawPower =
    BASE_PLAYER_EQUIP_STAT +
    ball.powerBonus +
    (arm?.powerBonus ?? 0) +
    (glove?.powerBonus ?? 0) +
    (shoes?.powerBonus ?? 0);
  const rawCurve =
    BASE_PLAYER_EQUIP_STAT +
    ball.curveBonus +
    (arm?.curveBonus ?? 0) +
    (glove?.curveBonus ?? 0) +
    (shoes?.curveBonus ?? 0);
  const rawSpeed =
    BASE_PLAYER_EQUIP_STAT +
    ball.speedBonus +
    (arm?.speedBonus ?? 0) +
    (glove?.speedBonus ?? 0) +
    (shoes?.speedBonus ?? 0);

  return {
    power: Math.max(0, Math.min(100, rawPower)),
    curve: Math.max(0, Math.min(100, rawCurve)),
    speed: Math.max(0, Math.min(100, rawSpeed)),
  };
}

export function computeCpuEquipStats(
  rivalTeam?: OpponentTeam,
  round = 1,
  ballId?: BallTypeId
): PlayerEquipStats {
  if (!rivalTeam) {
    return { power: 25, curve: 25, speed: 25 };
  }
  const roundBoost = Math.min(10, Math.max(0, round - 1) * 2.5);
  const isBananaSpecial = rivalTeam.id === 'bananas_united' && ballId === 'banana';
  if (rivalTeam.id === 'jurassic_dinosaurs') {
    const dinoBoost = Math.min(6, Math.max(0, round - 1) * 1.5);
    return {
      power: Math.min(100, Math.round(94 + dinoBoost)),
      curve: Math.min(100, Math.round(92 + dinoBoost)),
      speed: Math.min(100, Math.round(94 + dinoBoost)),
    };
  }
  return {
    power: Math.round(Math.min(95, Math.max(12, rivalTeam.attackRating * 7.8 + roundBoost))),
    curve: isBananaSpecial
      ? 100
      : Math.round(Math.min(95, Math.max(10, rivalTeam.curveRating * 7.8 + roundBoost))),
    speed: Math.round(
      Math.min(
        95,
        Math.max(12, ((rivalTeam.attackRating + rivalTeam.defenseRating) * 0.5) * 7.6 + roundBoost)
      )
    ),
  };
}

// ---------- Economy, Hearts & Weekly Daily Rewards ----------

export const WEEKLY_DAILY_REWARDS: DailyRewardDef[] = [
  { day: 1, coins: 100, rubies: 0, label: '100 コイン' },
  { day: 2, coins: 150, rubies: 0, label: '150 コイン' },
  { day: 3, coins: 0, rubies: 5, label: '5 ルビー' },
  { day: 4, coins: 250, rubies: 0, label: '250 コイン' },
  { day: 5, coins: 0, rubies: 10, label: '10 ルビー' },
  { day: 6, coins: 400, rubies: 0, label: '400 コイン' },
  { day: 7, coins: 500, rubies: 30, label: '500C + 30R', highlight: true },
];

export interface StoreChestDef {
  id: 'normal' | 'ruby' | 'rare';
  name: string;
  subtitle: string;
  priceLabel: string;
  currency: 'COIN' | 'RUBY' | 'AD';
  priceAmount?: number;
  description: string;
  accentColor: string;
}

export const STORE_CHESTS: StoreChestDef[] = [
  {
    id: 'normal',
    name: 'ノーマル宝箱',
    subtitle: 'NORMAL CHEST',
    priceLabel: '300 コイン',
    currency: 'COIN',
    priceAmount: 300,
    description: '試合やデイリー報酬で貯めたコインで開封できる基本宝箱。',
    accentColor: '#38BDF8',
  },
  {
    id: 'ruby',
    name: 'ルビー宝箱',
    subtitle: 'RUBY CHEST',
    priceLabel: '50 ルビー',
    currency: 'RUBY',
    priceAmount: 50,
    description: 'QuarterFinalクリア報酬（50ルビー）で狙える上位装備宝箱。',
    accentColor: '#F43F5E',
  },
  {
    id: 'rare',
    name: 'レア宝箱',
    subtitle: 'RARE CHEST',
    priceLabel: '広告視聴で購入',
    currency: 'AD',
    description: '広告視聴で獲得できる特別仕様の宝箱。',
    accentColor: '#F59E0B',
  },
];

export function getLocalDateKey(nowMs = Date.now()): string {
  const d = new Date(nowMs);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const INITIAL_ECONOMY: EconomyState = {
  coins: 0,
  rubies: 0,
  hearts: MAX_HEARTS,
  lastHeartRegenAt: null,
  dailyStep: 0,
  lastDailyClaimDate: null,
};

export function applyHeartRegen(state: EconomyState, nowMs = Date.now()): EconomyState {
  if (state.hearts >= MAX_HEARTS) {
    if (state.hearts > MAX_HEARTS || state.lastHeartRegenAt !== null) {
      return { ...state, hearts: MAX_HEARTS, lastHeartRegenAt: null };
    }
    return state;
  }

  const anchor = state.lastHeartRegenAt ?? nowMs;
  if (state.lastHeartRegenAt === null) {
    return { ...state, lastHeartRegenAt: anchor };
  }

  const elapsed = Math.max(0, nowMs - anchor);
  const recovered = Math.floor(elapsed / HEART_REGEN_MS);
  if (recovered <= 0) return state;

  const nextHearts = Math.min(MAX_HEARTS, state.hearts + recovered);
  const nextAnchor =
    nextHearts >= MAX_HEARTS ? null : anchor + recovered * HEART_REGEN_MS;

  return {
    ...state,
    hearts: nextHearts,
    lastHeartRegenAt: nextAnchor,
  };
}

export function getNextHeartCountdownSec(state: EconomyState, nowMs = Date.now()): number {
  if (state.hearts >= MAX_HEARTS || state.lastHeartRegenAt === null) return 0;
  const elapsed = Math.max(0, nowMs - state.lastHeartRegenAt);
  const remainingMs = Math.max(0, HEART_REGEN_MS - (elapsed % HEART_REGEN_MS));
  return Math.ceil(remainingMs / 1000);
}

export function formatCountdownMMSS(totalSeconds: number): string {
  const clamped = Math.max(0, totalSeconds);
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function loadEconomyState(nowMs = Date.now()): EconomyState {
  try {
    const raw = localStorage.getItem(ECONOMY_STORAGE_KEY);
    if (!raw) return INITIAL_ECONOMY;
    const parsed = JSON.parse(raw) as Partial<EconomyState>;
    const normalized: EconomyState = {
      coins: typeof parsed.coins === 'number' && parsed.coins >= 0 ? Math.floor(parsed.coins) : 0,
      rubies: typeof parsed.rubies === 'number' && parsed.rubies >= 0 ? Math.floor(parsed.rubies) : 0,
      hearts:
        typeof parsed.hearts === 'number'
          ? Math.max(0, Math.min(MAX_HEARTS, Math.floor(parsed.hearts)))
          : MAX_HEARTS,
      lastHeartRegenAt:
        typeof parsed.lastHeartRegenAt === 'number' ? parsed.lastHeartRegenAt : null,
      dailyStep:
        typeof parsed.dailyStep === 'number'
          ? Math.max(0, Math.min(6, Math.floor(parsed.dailyStep)))
          : 0,
      lastDailyClaimDate:
        typeof parsed.lastDailyClaimDate === 'string' ? parsed.lastDailyClaimDate : null,
    };
    const regened = applyHeartRegen(normalized, nowMs);
    saveEconomyState(regened);
    return regened;
  } catch {
    return INITIAL_ECONOMY;
  }
}

export function saveEconomyState(state: EconomyState): void {
  try {
    localStorage.setItem(ECONOMY_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors
  }
}

export function consumeHeart(state: EconomyState, nowMs = Date.now()): EconomyState | null {
  const current = applyHeartRegen(state, nowMs);
  if (current.hearts <= 0) return null;

  const nextHearts = current.hearts - 1;
  // Start 5-minute countdown from the moment hearts drop below MAX_HEARTS;
  // preserve existing timer if already regenerating.
  const nextAnchor =
    current.hearts >= MAX_HEARTS ? nowMs : current.lastHeartRegenAt ?? nowMs;

  const nextState: EconomyState = {
    ...current,
    hearts: nextHearts,
    lastHeartRegenAt: nextAnchor,
  };
  saveEconomyState(nextState);
  return nextState;
}

export function refillHeartsByAd(state: EconomyState, nowMs = Date.now()): EconomyState {
  const current = applyHeartRegen(state, nowMs);
  const nextState: EconomyState = {
    ...current,
    hearts: MAX_HEARTS,
    lastHeartRegenAt: null,
  };
  saveEconomyState(nextState);
  return nextState;
}

export function refillHeartsByRuby(state: EconomyState, nowMs = Date.now()): EconomyState | null {
  const current = applyHeartRegen(state, nowMs);
  if (current.hearts >= MAX_HEARTS || current.rubies < RUBY_HEART_REFILL_COST) {
    return null;
  }
  const nextState: EconomyState = {
    ...current,
    rubies: current.rubies - RUBY_HEART_REFILL_COST,
    hearts: MAX_HEARTS,
    lastHeartRegenAt: null,
  };
  saveEconomyState(nextState);
  return nextState;
}

export function addCurrencies(
  state: EconomyState,
  coinsDelta: number,
  rubiesDelta: number,
  nowMs = Date.now()
): EconomyState {
  const current = applyHeartRegen(state, nowMs);
  const nextState: EconomyState = {
    ...current,
    coins: current.coins + Math.max(0, Math.round(coinsDelta)),
    rubies: current.rubies + Math.max(0, Math.round(rubiesDelta)),
  };
  saveEconomyState(nextState);
  return nextState;
}

export function canClaimDailyReward(state: EconomyState, nowMs = Date.now()): boolean {
  const today = getLocalDateKey(nowMs);
  return state.lastDailyClaimDate !== today;
}

export function claimDailyReward(
  state: EconomyState,
  nowMs = Date.now()
): { nextState: EconomyState; reward: DailyRewardDef } | null {
  const today = getLocalDateKey(nowMs);
  if (state.lastDailyClaimDate === today) return null;

  const current = applyHeartRegen(state, nowMs);
  const reward = WEEKLY_DAILY_REWARDS[current.dailyStep % WEEKLY_DAILY_REWARDS.length];
  const nextStep = (current.dailyStep + 1) % WEEKLY_DAILY_REWARDS.length;

  const nextState: EconomyState = {
    ...current,
    coins: current.coins + reward.coins,
    rubies: current.rubies + reward.rubies,
    dailyStep: nextStep,
    lastDailyClaimDate: today,
  };
  saveEconomyState(nextState);
  return { nextState, reward };
}

/**
 * Computes match coin & ruby rewards:
 * - Coins scale monotonically from 0-3 (minimum) up to 3-0 sweep (maximum), scaled by tournament round.
 * - Rubies are awarded from QuarterFinal (Match 3) onward: QF clear = 50 Rubies (exact cost of 1 Ruby Chest!).
 */
export function calculateMatchReward(
  matchMode: 'TRAINING' | 'TOURNAMENT',
  tournamentMatchNumber: number,
  playerWins: number,
  cpuWins: number,
  draws: number,
  matchWinner: TeamSide | 'DRAW'
): MatchRewardResult {
  const isWin = matchWinner === 'PLAYER';
  const isSweepWin = playerWins >= 3 && cpuWins === 0 && draws === 0;
  const isSweepLoss = cpuWins >= 3 && playerWins === 0 && draws === 0;

  // Base coins: strictly 0-3 = 60 (min) -> 3-0 = 300 (max)
  const baseCoinsRaw =
    60 +
    playerWins * 50 +
    draws * 15 +
    (isWin ? 50 : 0) +
    (isWin ? Math.max(0, 3 - cpuWins) * 14 : Math.max(0, playerWins) * 5) +
    (isSweepWin ? 8 : 0);

  const roundMultiplier =
    matchMode === 'TOURNAMENT'
      ? tournamentMatchNumber === 1
        ? 1.0
        : tournamentMatchNumber === 2
        ? 1.3
        : tournamentMatchNumber === 3
        ? 1.6
        : 2.0
      : 1.0;

  const coins = Math.round((baseCoinsRaw * roundMultiplier) / 5) * 5;

  let rubies = 0;
  if (matchMode === 'TOURNAMENT') {
    if (tournamentMatchNumber === 3) {
      // QuarterFinal: Clear = 50 Rubies (Ruby Chest price!)
      rubies = isWin ? 50 : 15;
    } else if (tournamentMatchNumber >= 4) {
      // Semi-Final: Clear = 100 Rubies
      rubies = isWin ? 100 : 30;
    }
  }

  let breakdown = `${playerWins}勝${cpuWins}敗`;
  if (draws > 0) breakdown += `${draws}分`;
  if (isSweepWin) breakdown += ' · 3連勝MAXボーナス';
  else if (isSweepLoss) breakdown += ' · 敗戦報酬';
  else if (isWin) breakdown += ' · 勝利ボーナス';

  if (matchMode === 'TOURNAMENT' && tournamentMatchNumber >= 3 && rubies > 0) {
    breakdown +=
      tournamentMatchNumber === 3
        ? isWin
          ? ' · QuarterFinal突破'
          : ' · QuarterFinal到達'
        : isWin
        ? ' · Semi-Final突破'
        : ' · Semi-Final到達';
  }

  return { coins, rubies, breakdown };
}
