import {
  BallProfile,
  BallTypeId,
  ChestDropTable,
  ChestHistoryEntry,
  ChestOpenResult,
  ChestOpenSource,
  ChestTypeId,
  DailyRewardDef,
  EconomyState,
  EquipmentInventoryState,
  EquipmentSlotType,
  EquipmentStatsDelta,
  EquippedLoadout,
  GearItem,
  GearRarity,
  GearSlotType,
  MatchRewardResult,
  OpponentTeam,
  PlayerEquipStats,
  TeamSide,
  UnifiedEquipmentEntry,
} from '../types/game';
import { BALL_TYPES, getBallById, loadTeamSetupFromStorage } from './pins';

export const MAX_HEARTS = 7;
export const HEART_REGEN_MS = 5 * 60 * 1000; // 5 minutes per 1 heart
export const RUBY_HEART_REFILL_COST = 10;

const LOADOUT_STORAGE_KEY = 'pin_strike_loadout_v1';
const OWNED_GEAR_STORAGE_KEY = 'pin_strike_owned_gear_v1';
const ECONOMY_STORAGE_KEY = 'pin_strike_economy_v1';
const INVENTORY_STORAGE_KEY = 'pin_strike_inventory_v1';

// ---------- Equipment Level-Up & Frame Configuration ----------

export const EQUIPMENT_MAX_LEVEL = 5;

export const UPGRADE_TICKET_COSTS: Record<number, number> = {
  1: 1, // Lv.1 -> Lv.2
  2: 2, // Lv.2 -> Lv.3
  3: 3, // Lv.3 -> Lv.4
  4: 4, // Lv.4 -> Lv.5
};

export interface LevelFrameTheme {
  level: number;
  label: string;
  frameName: string;
  borderClass: string;
  bgClass: string;
  badgeClass: string;
  glowClass: string;
  accentHex: string;
}

export const LEVEL_FRAME_THEMES: Record<number, LevelFrameTheme> = {
  1: {
    level: 1,
    label: 'Lv.1',
    frameName: '通常枠',
    borderClass: 'border-slate-600/85',
    bgClass: 'from-slate-900/95 to-slate-950/95',
    badgeClass: 'bg-slate-700 text-slate-100 border-slate-500/60',
    glowClass: 'shadow-md',
    accentHex: '#94A3B8',
  },
  2: {
    level: 2,
    label: 'Lv.2',
    frameName: 'シルバー枠',
    borderClass: 'border-slate-300/85',
    bgClass: 'from-slate-700/45 via-slate-900/95 to-slate-950/95',
    badgeClass: 'bg-gradient-to-b from-slate-200 to-slate-400 text-slate-950 border-white/70',
    glowClass: 'shadow-[0_0_12px_rgba(203,213,225,0.28)]',
    accentHex: '#E2E8F0',
  },
  3: {
    level: 3,
    label: 'Lv.3',
    frameName: 'ゴールド枠',
    borderClass: 'border-amber-400/90',
    bgClass: 'from-amber-600/30 via-slate-900/95 to-amber-950/50',
    badgeClass: 'bg-gradient-to-b from-amber-300 to-amber-500 text-slate-950 border-amber-100/80',
    glowClass: 'shadow-[0_0_16px_rgba(251,191,36,0.38)]',
    accentHex: '#FBBF24',
  },
  4: {
    level: 4,
    label: 'Lv.4',
    frameName: 'プラチナ枠',
    borderClass: 'border-cyan-300/95',
    bgClass: 'from-cyan-500/30 via-slate-900/95 to-indigo-950/75',
    badgeClass: 'bg-gradient-to-b from-cyan-200 to-sky-400 text-slate-950 border-white/85',
    glowClass: 'shadow-[0_0_18px_rgba(34,211,238,0.45)]',
    accentHex: '#67E8F9',
  },
  5: {
    level: 5,
    label: 'Lv.5',
    frameName: 'ダイヤモンド枠',
    borderClass: 'border-fuchsia-300',
    bgClass: 'from-cyan-400/25 via-fuchsia-900/40 to-indigo-950/90',
    badgeClass: 'bg-gradient-to-r from-cyan-200 via-white to-fuchsia-300 text-slate-950 border-white',
    glowClass: 'shadow-[0_0_22px_rgba(232,121,249,0.52),0_0_10px_rgba(56,189,248,0.42)]',
    accentHex: '#F0ABFC',
  },
};

export function getLevelFrameTheme(level: number): LevelFrameTheme {
  const clamped = Math.max(1, Math.min(EQUIPMENT_MAX_LEVEL, Math.floor(level || 1)));
  return LEVEL_FRAME_THEMES[clamped] ?? LEVEL_FRAME_THEMES[1];
}

export const RARITY_META: Record<
  GearRarity,
  {
    label: string;
    shortLabel: string;
    textClass: string;
    borderClass: string;
    bgClass: string;
    glowHex: string;
  }
> = {
  COMMON: {
    label: 'ノーマル',
    shortLabel: 'COMMON',
    textClass: 'text-slate-300',
    borderClass: 'border-slate-500/60',
    bgClass: 'bg-slate-800/80',
    glowHex: '#94A3B8',
  },
  RARE: {
    label: 'レア',
    shortLabel: 'RARE',
    textClass: 'text-sky-300',
    borderClass: 'border-sky-400/70',
    bgClass: 'bg-sky-950/80',
    glowHex: '#38BDF8',
  },
  EPIC: {
    label: 'エピック',
    shortLabel: 'EPIC',
    textClass: 'text-purple-300',
    borderClass: 'border-purple-400/75',
    bgClass: 'bg-purple-950/80',
    glowHex: '#C084FC',
  },
  LEGEND: {
    label: 'レジェンド',
    shortLabel: 'LEGEND',
    textClass: 'text-amber-300',
    borderClass: 'border-amber-400/85',
    bgClass: 'bg-amber-950/80',
    glowHex: '#FBBF24',
  },
};

// ---------- Treasure Chest Drop Tables & Ticket Rewards (Tunable Data) ----------

// Each table sums to 100
export const CHEST_DROP_TABLES: Record<ChestTypeId, ChestDropTable> = {
  normal: {
    COMMON: 65,
    RARE: 27,
    EPIC: 7,
    LEGEND: 1,
  },
  silver: {
    COMMON: 15,
    RARE: 50,
    EPIC: 28,
    LEGEND: 7,
  },
  gold: {
    COMMON: 0,
    RARE: 20,
    EPIC: 52,
    LEGEND: 28,
  },
};

export const DUPLICATE_TICKET_BY_RARITY: Record<GearRarity, number> = {
  COMMON: 1,
  RARE: 2,
  EPIC: 3,
  LEGEND: 5,
};

// Extensible Gear Catalog for Arm Supporter (POWER), Glove (CURVE), Shoes (SPEED)
export const GEAR_CATALOG: GearItem[] = [
  // Arm Supporters (9 items: POWER +5..+50, ordered from Ragged to Dino)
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

  // Gloves (9 items: CURVE +5..+40; Banana CURVE +40 only, Steel also POWER +10, Dino also POWER +15)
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

  // Shoes (9 items: SPEED +10..+100, ordered from Ragged to Steel)
  {
    id: 'shoes_ragged',
    slot: 'shoes',
    name: 'ボロいシューズ',
    description: '擦り切れたヴィンテージ風の入門シューズ。助走の踏み出しをわずかに高める。',
    rarity: 'COMMON',
    powerBonus: 0,
    curveBonus: 0,
    speedBonus: 10,
    accentColor: '#78716C',
    imageUrl: '/assets/aistudio/shoes_ボロい.jpg',
    imageChroma: 'green_soft',
  },
  {
    id: 'shoes_cloth',
    slot: 'shoes',
    name: '布のシューズ',
    description: '軽量なキャンバス生地のシューズ。軽快な足取りで安定した助走ができる。',
    rarity: 'COMMON',
    powerBonus: 0,
    curveBonus: 0,
    speedBonus: 20,
    accentColor: '#D6D3D1',
    imageUrl: '/assets/aistudio/shoes_布.jpg',
    imageChroma: 'green_soft',
  },
  {
    id: 'shoes_leather',
    slot: 'shoes',
    name: '革のシューズ',
    description: 'しなやかな本革仕立てのウィングチップモデル。踏み込みとスライドが安定する。',
    rarity: 'COMMON',
    powerBonus: 0,
    curveBonus: 0,
    speedBonus: 32,
    accentColor: '#B45309',
    imageUrl: '/assets/aistudio/shoes_革.jpg',
    imageChroma: 'green_soft',
  },
  {
    id: 'shoes_sports',
    slot: 'shoes',
    name: 'スポーツシューズ',
    description: '通気メッシュと反発ソールを備えた競技用スニーカー。助走スピードが大きく向上する。',
    rarity: 'RARE',
    powerBonus: 0,
    curveBonus: 0,
    speedBonus: 44,
    accentColor: '#3B82F6',
    imageUrl: '/assets/aistudio/shoes_sports.jpg',
    imageChroma: 'green_soft',
  },
  {
    id: 'shoes_banana',
    slot: 'shoes',
    name: 'バナナシューズ',
    description: 'バナナ皮仕立てのユニークな一足。滑らかなスライドで初速を一気に加速させる！',
    rarity: 'RARE',
    powerBonus: 0,
    curveBonus: 0,
    speedBonus: 55,
    accentColor: '#EAB308',
    imageUrl: '/assets/aistudio/shoes_banana.jpg',
    imageChroma: 'green_soft',
  },
  {
    id: 'shoes_bunny',
    slot: 'shoes',
    name: 'バニーガールシューズ',
    description: 'ウサ耳としっぽが際立つ艶やかなエナメルシューズ。軽やかな跳躍力で急加速する。',
    rarity: 'EPIC',
    powerBonus: 0,
    curveBonus: 0,
    speedBonus: 68,
    accentColor: '#EC4899',
    imageUrl: '/assets/aistudio/shoes_バニーガール.jpg',
    imageChroma: 'green_soft',
  },
  {
    id: 'shoes_sengoku',
    slot: 'shoes',
    name: '戦国シューズ',
    description: '威厳ある甲冑の縅と家紋を纏った武将モデル。疾風のごとき踏み込みを繰り出す！',
    rarity: 'EPIC',
    powerBonus: 0,
    curveBonus: 0,
    speedBonus: 80,
    accentColor: '#DC2626',
    imageUrl: '/assets/aistudio/shoes_戦国.jpg',
    imageChroma: 'green_soft',
  },
  {
    id: 'shoes_knight',
    slot: 'shoes',
    name: '西洋騎士シューズ',
    description: '重厚な騎士プレートと紋章が刻まれた高貴な一足。圧倒的な推進力でレーンを駆ける。',
    rarity: 'LEGEND',
    powerBonus: 0,
    curveBonus: 0,
    speedBonus: 90,
    accentColor: '#94A3B8',
    imageUrl: '/assets/aistudio/shoes_西洋騎士.jpg',
    imageChroma: 'green_soft',
  },
  {
    id: 'shoes_steel',
    slot: 'shoes',
    name: '鋼鉄シューズ',
    description: '極限まで鍛え上げられた鋼鉄製の最上位シューズ。最高峰の助走スピードを誇る！',
    rarity: 'LEGEND',
    powerBonus: 0,
    curveBonus: 0,
    speedBonus: 100,
    accentColor: '#64748B',
    imageUrl: '/assets/aistudio/shoes_鋼鉄.jpg',
    imageChroma: 'green_soft',
  },
];

export function getGearById(id: string | null | undefined): GearItem | null {
  if (!id) return null;
  return GEAR_CATALOG.find((g) => g.id === id) ?? null;
}

export function getGearCatalogBySlot(slot: GearSlotType): GearItem[] {
  return GEAR_CATALOG.filter((g) => g.slot === slot);
}

// ---------- Unified 4-Category Equipment Helpers ----------

export function getAllUnifiedEquipment(): UnifiedEquipmentEntry[] {
  const ballEntries: UnifiedEquipmentEntry[] = BALL_TYPES.map((ball) => ({
    key: `ball:${ball.id}`,
    category: 'ball',
    id: ball.id,
    name: ball.name,
    description: ball.tagline,
    rarity: ball.rarity,
    accentColor: ball.color,
    ball,
  }));

  const gearEntries: UnifiedEquipmentEntry[] = GEAR_CATALOG.map((gear) => ({
    key: `gear:${gear.id}`,
    category: gear.slot,
    id: gear.id,
    name: gear.name,
    description: gear.description,
    rarity: gear.rarity,
    accentColor: gear.accentColor,
    gear,
  }));

  return [...ballEntries, ...gearEntries];
}

export function getUnifiedEquipmentByCategory(
  category: EquipmentSlotType
): UnifiedEquipmentEntry[] {
  return getAllUnifiedEquipment().filter((entry) => entry.category === category);
}

export function getUnifiedEquipmentByKey(key: string): UnifiedEquipmentEntry | null {
  return getAllUnifiedEquipment().find((entry) => entry.key === key) ?? null;
}

// ---------- Effective Level Scaling (Data-Driven, Lv.1 = Exact Base Stats) ----------

export function getEffectiveBallStats(
  ball: BallProfile,
  level = 1
): EquipmentStatsDelta {
  const lv = Math.max(1, Math.min(EQUIPMENT_MAX_LEVEL, Math.floor(level || 1)));
  if (lv === 1) {
    return {
      powerBonus: ball.powerBonus,
      curveBonus: ball.curveBonus,
      speedBonus: ball.speedBonus,
    };
  }
  const scaleBallStat = (base: number): number => {
    if (base <= 0) return 0;
    if (base >= 10) return base + (lv - 1);
    return base + Math.floor(lv * 0.75); // Lv2:+1, Lv3:+2, Lv4:+3, Lv5:+3
  };
  return {
    powerBonus: scaleBallStat(ball.powerBonus),
    curveBonus: scaleBallStat(ball.curveBonus),
    speedBonus: scaleBallStat(ball.speedBonus),
  };
}

export function getEffectiveGearStats(
  gear: GearItem,
  level = 1
): EquipmentStatsDelta {
  const lv = Math.max(1, Math.min(EQUIPMENT_MAX_LEVEL, Math.floor(level || 1)));
  if (lv === 1) {
    return {
      powerBonus: gear.powerBonus,
      curveBonus: gear.curveBonus,
      speedBonus: gear.speedBonus,
    };
  }
  const deltaLv = lv - 1;
  const scalePrimary = (base: number) =>
    base > 0 ? base + Math.round(deltaLv * Math.max(1.5, base * 0.08)) : 0;

  if (gear.slot === 'armSupporter') {
    return {
      powerBonus: scalePrimary(gear.powerBonus),
      curveBonus: scalePrimary(gear.curveBonus),
      speedBonus: scalePrimary(gear.speedBonus),
    };
  }

  if (gear.slot === 'glove') {
    return {
      powerBonus: gear.powerBonus > 0 ? gear.powerBonus + Math.round(deltaLv * 1.5) : 0,
      curveBonus: scalePrimary(gear.curveBonus),
      speedBonus: scalePrimary(gear.speedBonus),
    };
  }

  // Shoes: keep 100 cap for speedBonus; if base speed is already 100 (Sonic Slide Pro), grant subtle all-round control bonus per level
  const nextSpeed = Math.min(100, scalePrimary(gear.speedBonus));
  const topShoeUtilityBonus = gear.speedBonus >= 100 ? deltaLv : 0;
  return {
    powerBonus: gear.powerBonus + topShoeUtilityBonus,
    curveBonus: gear.curveBonus + topShoeUtilityBonus,
    speedBonus: nextSpeed,
  };
}

export function getEquipmentLevel(
  inventory: EquipmentInventoryState,
  category: EquipmentSlotType,
  id: string
): number {
  if (category === 'ball') {
    return inventory.ballLevels[id] ?? 0;
  }
  return inventory.gearLevels[id] ?? 0;
}

export function isEquipmentOwned(
  inventory: EquipmentInventoryState,
  category: EquipmentSlotType,
  id: string
): boolean {
  return getEquipmentLevel(inventory, category, id) >= 1;
}

export function getUpgradeCostForLevel(currentLevel: number): number | null {
  if (currentLevel < 1 || currentLevel >= EQUIPMENT_MAX_LEVEL) return null;
  return UPGRADE_TICKET_COSTS[currentLevel] ?? null;
}

// ---------- Legacy & Unified Inventory Persistence / Migration ----------

export const DEFAULT_OWNED_GLOVE_IDS: string[] = [];

function normalizeLevelsMap(
  raw: unknown,
  isValidId: (id: string) => boolean
): Record<string, number> {
  const out: Record<string, number> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!isValidId(k)) continue;
    if (typeof v === 'number' && Number.isFinite(v) && v >= 1) {
      out[k] = Math.max(1, Math.min(EQUIPMENT_MAX_LEVEL, Math.floor(v)));
    }
  }
  return out;
}

export function loadEquipmentInventory(): EquipmentInventoryState {
  try {
    const raw = localStorage.getItem(INVENTORY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<EquipmentInventoryState>;
      const ballLevels = normalizeLevelsMap(
        parsed.ballLevels,
        (id) => BALL_TYPES.some((b) => b.id === id)
      );
      if (!ballLevels.normal) ballLevels.normal = 1;

      const gearLevels = normalizeLevelsMap(
        parsed.gearLevels,
        (id) => Boolean(getGearById(id))
      );

      const chestHistory = Array.isArray(parsed.chestHistory)
        ? parsed.chestHistory.slice(0, 30)
        : [];

      return {
        ballLevels,
        gearLevels,
        upgradeTickets:
          typeof parsed.upgradeTickets === 'number' && parsed.upgradeTickets >= 0
            ? Math.floor(parsed.upgradeTickets)
            : 0,
        pendingTournamentGoldChests:
          typeof parsed.pendingTournamentGoldChests === 'number' &&
          parsed.pendingTournamentGoldChests >= 0
            ? Math.floor(parsed.pendingTournamentGoldChests)
            : 0,
        chestHistory,
      };
    }
  } catch {
    // Fall through to migration
  }

  // First-run or migration from legacy storage keys (preserve previously owned/equipped gear at Lv.1, tickets = 0)
  const ballLevels: Record<string, number> = { normal: 1 };
  const gearLevels: Record<string, number> = {};

  try {
    const legacyLoadoutRaw = localStorage.getItem(LOADOUT_STORAGE_KEY);
    if (legacyLoadoutRaw) {
      const legacyLoadout = JSON.parse(legacyLoadoutRaw) as Partial<EquippedLoadout>;
      if (legacyLoadout.ballId && BALL_TYPES.some((b) => b.id === legacyLoadout.ballId)) {
        ballLevels[legacyLoadout.ballId] = 1;
      }
      if (legacyLoadout.armSupporterId && getGearById(legacyLoadout.armSupporterId)) {
        gearLevels[legacyLoadout.armSupporterId] = 1;
      }
      if (legacyLoadout.gloveId && getGearById(legacyLoadout.gloveId)) {
        gearLevels[legacyLoadout.gloveId] = 1;
      }
      if (legacyLoadout.shoesId && getGearById(legacyLoadout.shoesId)) {
        gearLevels[legacyLoadout.shoesId] = 1;
      }
    }
  } catch {
    // Ignore
  }

  try {
    const teamSetup = loadTeamSetupFromStorage();
    if (teamSetup?.ballId && BALL_TYPES.some((b) => b.id === teamSetup.ballId)) {
      ballLevels[teamSetup.ballId] = 1;
    }
  } catch {
    // Ignore
  }

  try {
    const legacyOwnedGearRaw = localStorage.getItem(OWNED_GEAR_STORAGE_KEY);
    if (legacyOwnedGearRaw) {
      const parsedGear = JSON.parse(legacyOwnedGearRaw);
      if (Array.isArray(parsedGear)) {
        for (const id of parsedGear) {
          if (typeof id === 'string' && getGearById(id)) {
            gearLevels[id] = 1;
          }
        }
      }
    }
  } catch {
    // Ignore
  }

  const migrated: EquipmentInventoryState = {
    ballLevels,
    gearLevels,
    upgradeTickets: 0,
    pendingTournamentGoldChests: 0,
    chestHistory: [],
  };
  saveEquipmentInventory(migrated);
  return migrated;
}

export function saveEquipmentInventory(inventory: EquipmentInventoryState): void {
  try {
    localStorage.setItem(INVENTORY_STORAGE_KEY, JSON.stringify(inventory));
    localStorage.setItem(
      OWNED_GEAR_STORAGE_KEY,
      JSON.stringify(Object.keys(inventory.gearLevels))
    );
  } catch {
    // Ignore storage errors
  }
}

export function loadOwnedGearIds(): string[] {
  const inv = loadEquipmentInventory();
  return Object.keys(inv.gearLevels);
}

export function saveOwnedGearIds(ids: string[]): void {
  const inv = loadEquipmentInventory();
  const nextGearLevels: Record<string, number> = { ...inv.gearLevels };
  for (const id of ids) {
    if (getGearById(id) && !nextGearLevels[id]) {
      nextGearLevels[id] = 1;
    }
  }
  saveEquipmentInventory({ ...inv, gearLevels: nextGearLevels });
}

export function unlockGearId(gearId: string): string[] {
  const inv = loadEquipmentInventory();
  if (inv.gearLevels[gearId]) return Object.keys(inv.gearLevels);
  const next: EquipmentInventoryState = {
    ...inv,
    gearLevels: { ...inv.gearLevels, [gearId]: 1 },
  };
  saveEquipmentInventory(next);
  return Object.keys(next.gearLevels);
}

export function rollRarityFromTable(table: ChestDropTable): GearRarity {
  const entries: { rarity: GearRarity; weight: number }[] = [
    { rarity: 'COMMON', weight: Math.max(0, table.COMMON) },
    { rarity: 'RARE', weight: Math.max(0, table.RARE) },
    { rarity: 'EPIC', weight: Math.max(0, table.EPIC) },
    { rarity: 'LEGEND', weight: Math.max(0, table.LEGEND) },
  ];
  const total = entries.reduce((sum, e) => sum + e.weight, 0);
  if (total <= 0) return 'COMMON';
  let cursor = Math.random() * total;
  for (const entry of entries) {
    if (cursor < entry.weight) return entry.rarity;
    cursor -= entry.weight;
  }
  return 'COMMON';
}

export function openChestRoll(
  inventory: EquipmentInventoryState,
  chestId: ChestTypeId,
  source: ChestOpenSource,
  nowMs = Date.now()
): { nextInventory: EquipmentInventoryState; result: ChestOpenResult } {
  const table = CHEST_DROP_TABLES[chestId];
  const rolledRarity = rollRarityFromTable(table);

  const allItems = getAllUnifiedEquipment();
  const rarityPool = allItems.filter((item) => item.rarity === rolledRarity);
  const pool = rarityPool.length > 0 ? rarityPool : allItems;
  const picked = pool[Math.floor(Math.random() * pool.length)];

  const currentlyOwnedLevel = getEquipmentLevel(inventory, picked.category, picked.id);
  const isDuplicate = currentlyOwnedLevel >= 1;
  const ticketsAwarded = isDuplicate ? DUPLICATE_TICKET_BY_RARITY[picked.rarity] : 0;
  const newLevel = isDuplicate ? currentlyOwnedLevel : 1;

  const nextBallLevels = { ...inventory.ballLevels };
  const nextGearLevels = { ...inventory.gearLevels };
  if (!isDuplicate) {
    if (picked.category === 'ball') {
      nextBallLevels[picked.id] = 1;
    } else {
      nextGearLevels[picked.id] = 1;
    }
  }

  const totalTicketsAfter = inventory.upgradeTickets + ticketsAwarded;

  const historyEntry: ChestHistoryEntry = {
    id: `chest_${nowMs}_${Math.random().toString(36).slice(2, 7)}`,
    chestId,
    source,
    itemKey: picked.key,
    itemName: picked.name,
    category: picked.category,
    rarity: picked.rarity,
    isDuplicate,
    ticketsAwarded,
    openedAt: nowMs,
  };

  const nextInventory: EquipmentInventoryState = {
    ...inventory,
    ballLevels: nextBallLevels,
    gearLevels: nextGearLevels,
    upgradeTickets: totalTicketsAfter,
    chestHistory: [historyEntry, ...inventory.chestHistory].slice(0, 30),
  };

  saveEquipmentInventory(nextInventory);

  return {
    nextInventory,
    result: {
      chestId,
      source,
      entry: picked,
      isDuplicate,
      ticketsAwarded,
      newLevel,
      totalTicketsAfter,
      openedAt: nowMs,
    },
  };
}

export function addPendingTournamentGoldChest(
  inventory: EquipmentInventoryState,
  count = 1
): EquipmentInventoryState {
  const next: EquipmentInventoryState = {
    ...inventory,
    pendingTournamentGoldChests: inventory.pendingTournamentGoldChests + Math.max(1, count),
  };
  saveEquipmentInventory(next);
  return next;
}

export function openPendingTournamentGoldChest(
  inventory: EquipmentInventoryState,
  nowMs = Date.now()
): { nextInventory: EquipmentInventoryState; result: ChestOpenResult } | null {
  if (inventory.pendingTournamentGoldChests <= 0) return null;
  const decremented: EquipmentInventoryState = {
    ...inventory,
    pendingTournamentGoldChests: inventory.pendingTournamentGoldChests - 1,
  };
  return openChestRoll(decremented, 'gold', 'TOURNAMENT_WIN', nowMs);
}

export function upgradeEquipmentItem(
  inventory: EquipmentInventoryState,
  category: EquipmentSlotType,
  id: string
): {
  nextInventory: EquipmentInventoryState;
  previousLevel: number;
  newLevel: number;
  spentTickets: number;
} | null {
  const currentLevel = getEquipmentLevel(inventory, category, id);
  const cost = getUpgradeCostForLevel(currentLevel);
  if (cost === null || inventory.upgradeTickets < cost) return null;

  const nextLevel = currentLevel + 1;
  const nextInventory: EquipmentInventoryState = {
    ...inventory,
    ballLevels:
      category === 'ball'
        ? { ...inventory.ballLevels, [id]: nextLevel }
        : inventory.ballLevels,
    gearLevels:
      category !== 'ball'
        ? { ...inventory.gearLevels, [id]: nextLevel }
        : inventory.gearLevels,
    upgradeTickets: inventory.upgradeTickets - cost,
  };

  saveEquipmentInventory(nextInventory);
  return {
    nextInventory,
    previousLevel: currentLevel,
    newLevel: nextLevel,
    spentTickets: cost,
  };
}

// ---------- Loadout & Effective Stats ----------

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

export function computePlayerEquipStats(
  loadout: EquippedLoadout,
  inventory?: EquipmentInventoryState
): PlayerEquipStats {
  const ball = getBallById(loadout.ballId);
  const arm = getGearById(loadout.armSupporterId);
  const glove = getGearById(loadout.gloveId);
  const shoes = getGearById(loadout.shoesId);

  const ballStats = getEffectiveBallStats(
    ball,
    inventory ? getEquipmentLevel(inventory, 'ball', ball.id) || 1 : 1
  );
  const armStats = arm
    ? getEffectiveGearStats(
        arm,
        inventory ? getEquipmentLevel(inventory, 'armSupporter', arm.id) || 1 : 1
      )
    : null;
  const gloveStats = glove
    ? getEffectiveGearStats(
        glove,
        inventory ? getEquipmentLevel(inventory, 'glove', glove.id) || 1 : 1
      )
    : null;
  const shoesStats = shoes
    ? getEffectiveGearStats(
        shoes,
        inventory ? getEquipmentLevel(inventory, 'shoes', shoes.id) || 1 : 1
      )
    : null;

  const rawPower =
    BASE_PLAYER_EQUIP_STAT +
    ballStats.powerBonus +
    (armStats?.powerBonus ?? 0) +
    (gloveStats?.powerBonus ?? 0) +
    (shoesStats?.powerBonus ?? 0);
  const rawCurve =
    BASE_PLAYER_EQUIP_STAT +
    ballStats.curveBonus +
    (armStats?.curveBonus ?? 0) +
    (gloveStats?.curveBonus ?? 0) +
    (shoesStats?.curveBonus ?? 0);
  const rawSpeed =
    BASE_PLAYER_EQUIP_STAT +
    ballStats.speedBonus +
    (armStats?.speedBonus ?? 0) +
    (gloveStats?.speedBonus ?? 0) +
    (shoesStats?.speedBonus ?? 0);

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
  id: ChestTypeId;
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
    description: 'ノーマル・レア装備を中心に排出！低確率でエピック・レジェンドも狙える基本宝箱。',
    accentColor: '#38BDF8',
  },
  {
    id: 'silver',
    name: 'シルバー宝箱',
    subtitle: 'SILVER CHEST',
    priceLabel: '50 ルビー',
    currency: 'RUBY',
    priceAmount: 50,
    description: 'レア・エピック装備を中心に排出！レジェンド装備の出現率も高い上位宝箱。',
    accentColor: '#E2E8F0',
  },
  {
    id: 'gold',
    name: 'ゴールド宝箱',
    subtitle: 'GOLD CHEST',
    priceLabel: '広告視聴で購入',
    currency: 'AD',
    description: 'エピック・レジェンド装備に特化した最高峰宝箱！トーナメント優勝でも1個獲得。',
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

export function spendCurrencies(
  state: EconomyState,
  coinsCost: number,
  rubiesCost: number,
  nowMs = Date.now()
): EconomyState | null {
  const current = applyHeartRegen(state, nowMs);
  if (current.coins < coinsCost || current.rubies < rubiesCost) return null;
  const nextState: EconomyState = {
    ...current,
    coins: current.coins - Math.max(0, Math.round(coinsCost)),
    rubies: current.rubies - Math.max(0, Math.round(rubiesCost)),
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
 * - Rubies are awarded from QuarterFinal (Match 3) onward: QF clear = 50 Rubies (exact cost of Silver Chest).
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
        : tournamentMatchNumber === 4
        ? 2.0
        : 2.4
      : 1.0;

  const coins = Math.round((baseCoinsRaw * roundMultiplier) / 5) * 5;

  let rubies = 0;
  if (matchMode === 'TOURNAMENT') {
    if (tournamentMatchNumber === 3) {
      rubies = isWin ? 50 : 15;
    } else if (tournamentMatchNumber === 4) {
      rubies = isWin ? 100 : 30;
    } else if (tournamentMatchNumber >= 5) {
      rubies = isWin ? 150 : 40;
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
        : tournamentMatchNumber === 4
        ? isWin
          ? ' · Semi-Final突破'
          : ' · Semi-Final到達'
        : isWin
        ? ' · トーナメント優勝！'
        : ' · Final進出';
  }

  return { coins, rubies, breakdown };
}
