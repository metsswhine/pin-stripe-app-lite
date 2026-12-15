import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpCircle,
  Check,
  Lock,
  ShieldOff,
  Sparkles,
  X,
} from 'lucide-react';
import { soundFx } from '../audio/soundFx';
import { PLAYER_PINS, getBallById } from '../data/pins';
import {
  EQUIPMENT_MAX_LEVEL,
  RARITY_META,
  computePlayerEquipStats,
  getEffectiveBallStats,
  getEffectiveGearStats,
  getEquipmentLevel,
  getGearById,
  getLevelFrameTheme,
  getUnifiedEquipmentByCategory,
  getUpgradeCostForLevel,
} from '../data/progression';
import {
  BallTypeId,
  EconomyState,
  EquipmentInventoryState,
  EquipmentSlotType,
  EquippedLoadout,
  GearItem,
  GearSlotType,
  UnifiedEquipmentEntry,
} from '../types/game';
import { useCutoutImage } from '../utils/chromaKey';
import { CurrencyBar } from './CurrencyBar';
import {
  CATEGORY_LABELS,
  EquipmentEntryVisual,
  GearVisual,
  ShoeArtwork,
  UpgradeTicketIcon,
} from './GearVisuals';
import { BallAvatar } from './RankBadge';

interface EquipmentScreenProps {
  loadout: EquippedLoadout;
  inventory: EquipmentInventoryState;
  economy: EconomyState;
  nextHeartSec: number;
  onSelectBall: (ballId: BallTypeId) => void;
  onSelectGear: (slot: GearSlotType, gearId: string | null) => void;
  onUpgradeEquipment: (
    category: EquipmentSlotType,
    id: string
  ) => { previousLevel: number; newLevel: number; spentTickets: number } | null;
  onOpenHeartRecovery: () => void;
  onBack: () => void;
}

const CATEGORIES: EquipmentSlotType[] = ['ball', 'armSupporter', 'glove', 'shoes'];

const SLOT_META: Record<
  EquipmentSlotType,
  {
    label: string;
    statLabel: string;
    accentText: string;
    borderClass: string;
    glowClass: string;
  }
> = {
  glove: {
    label: 'グローブ',
    statLabel: 'CURVE',
    accentText: 'text-purple-300',
    borderClass: 'border-purple-400/50',
    glowClass: 'bg-purple-500/15',
  },
  ball: {
    label: 'ボール',
    statLabel: '能力・演出',
    accentText: 'text-sky-300',
    borderClass: 'border-sky-400/55',
    glowClass: 'bg-sky-500/15',
  },
  shoes: {
    label: 'シューズ',
    statLabel: 'SPEED',
    accentText: 'text-cyan-300',
    borderClass: 'border-cyan-400/50',
    glowClass: 'bg-cyan-500/15',
  },
  armSupporter: {
    label: 'アームサポーター',
    statLabel: 'POWER',
    accentText: 'text-rose-300',
    borderClass: 'border-rose-400/50',
    glowClass: 'bg-rose-500/15',
  },
};

function formatEffectiveEntryStats(entry: UnifiedEquipmentEntry, level: number): string {
  const lv = Math.max(1, level);
  if (entry.ball) {
    const s = getEffectiveBallStats(entry.ball, lv);
    return `P+${s.powerBonus} C+${s.curveBonus} S+${s.speedBonus}`;
  }
  if (entry.gear) {
    const s = getEffectiveGearStats(entry.gear, lv);
    const parts: string[] = [];
    if (entry.gear.slot === 'glove') {
      if (s.curveBonus > 0) parts.push(`CRV+${s.curveBonus}`);
      if (s.powerBonus > 0) parts.push(`PWR+${s.powerBonus}`);
      if (s.speedBonus > 0) parts.push(`SPD+${s.speedBonus}`);
    } else {
      if (s.powerBonus > 0) parts.push(`PWR+${s.powerBonus}`);
      if (s.curveBonus > 0) parts.push(`CRV+${s.curveBonus}`);
      if (s.speedBonus > 0) parts.push(`SPD+${s.speedBonus}`);
    }
    return parts.join(' ') || 'BONUS +0';
  }
  return '';
}

const StatProgressBar: React.FC<{
  label: string;
  subLabel: string;
  value: number;
  barColor: string;
  textColor: string;
}> = ({ label, subLabel, value, barColor, textColor }) => (
  <div className="space-y-1">
    <div className="flex items-baseline justify-between gap-2">
      <div className="flex items-baseline gap-1.5 min-w-0">
        <span className={`font-display font-black text-xs tracking-wider shrink-0 ${textColor}`}>
          {label}
        </span>
        <span className="text-[11px] font-bold text-slate-400 truncate">{subLabel}</span>
      </div>
      <div className="font-display font-black text-sm text-white tabular-nums shrink-0">
        {value}
        <span className="text-[11px] font-bold text-slate-500 ml-0.5">/100</span>
      </div>
    </div>
    <div className="h-2.5 rounded-full bg-slate-800 border border-slate-700/70 overflow-hidden">
      <div
        className="h-full rounded-full transition-all duration-300"
        style={{
          width: `${Math.max(0, Math.min(100, value))}%`,
          backgroundColor: barColor,
        }}
      />
    </div>
  </div>
);

export const EquipmentScreen: React.FC<EquipmentScreenProps> = ({
  loadout,
  inventory,
  economy,
  nextHeartSec,
  onSelectBall,
  onSelectGear,
  onUpgradeEquipment,
  onOpenHeartRecovery,
  onBack,
}) => {
  const [activeCategory, setActiveCategory] = useState<EquipmentSlotType>('ball');
  const [selectedEntry, setSelectedEntry] = useState<UnifiedEquipmentEntry | null>(null);
  const [upgradeFlashKey, setUpgradeFlashKey] = useState<string | null>(null);
  const catalogSectionRef = useRef<HTMLDivElement | null>(null);

  const heroPin = PLAYER_PINS[0];
  const heroPinCutout = useCutoutImage(heroPin.imageUrl, heroPin.imageChroma ?? 'blue');

  const equippedBall = useMemo(() => getBallById(loadout.ballId), [loadout.ballId]);
  const equippedGlove = useMemo(() => getGearById(loadout.gloveId), [loadout.gloveId]);
  const equippedShoes = useMemo(() => getGearById(loadout.shoesId), [loadout.shoesId]);
  const equippedArm = useMemo(() => getGearById(loadout.armSupporterId), [loadout.armSupporterId]);

  const ballLevel = getEquipmentLevel(inventory, 'ball', equippedBall.id) || 1;
  const gloveLevel = equippedGlove
    ? getEquipmentLevel(inventory, 'glove', equippedGlove.id) || 1
    : 0;
  const shoesLevel = equippedShoes
    ? getEquipmentLevel(inventory, 'shoes', equippedShoes.id) || 1
    : 0;
  const armLevel = equippedArm
    ? getEquipmentLevel(inventory, 'armSupporter', equippedArm.id) || 1
    : 0;

  const stats = useMemo(
    () => computePlayerEquipStats(loadout, inventory),
    [loadout, inventory]
  );

  const categoryCounts = useMemo(() => {
    const out: Record<EquipmentSlotType, { owned: number; total: number }> = {
      ball: { owned: 0, total: 0 },
      armSupporter: { owned: 0, total: 0 },
      glove: { owned: 0, total: 0 },
      shoes: { owned: 0, total: 0 },
    };
    for (const cat of CATEGORIES) {
      const entries = getUnifiedEquipmentByCategory(cat);
      out[cat] = {
        owned: entries.filter((e) => getEquipmentLevel(inventory, cat, e.id) >= 1).length,
        total: entries.length,
      };
    }
    return out;
  }, [inventory]);

  const activeEntries = useMemo(
    () => getUnifiedEquipmentByCategory(activeCategory),
    [activeCategory]
  );

  const focusCategory = (cat: EquipmentSlotType) => {
    soundFx.playTap();
    setActiveCategory(cat);
    catalogSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const isEntryEquipped = (entry: UnifiedEquipmentEntry): boolean => {
    if (entry.category === 'ball') return loadout.ballId === entry.id;
    if (entry.category === 'armSupporter') return loadout.armSupporterId === entry.id;
    if (entry.category === 'glove') return loadout.gloveId === entry.id;
    return loadout.shoesId === entry.id;
  };

  const renderGearSlotBox = (
    slot: GearSlotType,
    gear: GearItem | null,
    level: number
  ) => {
    const meta = SLOT_META[slot];
    const frameTheme = getLevelFrameTheme(level || 1);
    const gearStats = gear ? getEffectiveGearStats(gear, level || 1) : null;
    const statTag = gearStats
      ? [
          gearStats.powerBonus > 0 ? `PWR+${gearStats.powerBonus}` : '',
          gearStats.curveBonus > 0 ? `CRV+${gearStats.curveBonus}` : '',
          gearStats.speedBonus > 0 ? `SPD+${gearStats.speedBonus}` : '',
        ]
          .filter(Boolean)
          .join(' ')
      : '初期値 10';

    return (
      <button
        type="button"
        onClick={() => focusCategory(slot)}
        className={`w-full min-h-[116px] px-1.5 py-2 rounded-2xl bg-gradient-to-b ${
          gear ? frameTheme.bgClass : 'from-slate-900/95 to-slate-950/95'
        } border ${
          gear ? frameTheme.borderClass : 'border-slate-700/80'
        } transition-all text-left flex flex-col justify-between shadow-lg hover:brightness-110 active:scale-[0.98] cursor-pointer relative`}
      >
        <div className="flex items-center justify-between gap-1 px-0.5">
          <span
            className={`font-bold whitespace-nowrap tracking-tight truncate ${
              slot === 'armSupporter' ? 'text-[10px]' : 'text-[11px]'
            } ${meta.accentText}`}
          >
            {meta.label}
          </span>
          {gear && (
            <span
              className={`px-1 py-0.5 rounded border font-display font-black text-[9px] leading-none tabular-nums shrink-0 ${frameTheme.badgeClass}`}
            >
              Lv.{level}
            </span>
          )}
        </div>

        <div className="my-1 flex-1 flex items-center justify-center">
          <div
            className={`w-12 h-12 rounded-xl border flex items-center justify-center ${
              gear
                ? `${meta.glowClass} ${frameTheme.borderClass}`
                : 'bg-slate-950/80 border-dashed border-slate-700'
            }`}
          >
            {gear ? (
              <GearVisual slot={slot} gear={gear} className="w-10 h-10" />
            ) : (
              <span className="font-display font-bold text-[10px] text-slate-600">EMPTY</span>
            )}
          </div>
        </div>

        <div className="text-center leading-tight">
          <div className="text-[10.5px] font-bold text-white leading-tight line-clamp-2">
            {gear ? gear.name : '未装備'}
          </div>
          <div className="font-display text-[9.5px] font-bold text-slate-300 tabular-nums mt-0.5 whitespace-nowrap">
            {statTag}
          </div>
        </div>
      </button>
    );
  };

  const equippedBallEffective = getEffectiveBallStats(equippedBall, ballLevel);
  const ballFrameTheme = getLevelFrameTheme(ballLevel);

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#090F1D] text-white max-w-md mx-auto">
      {/* Header */}
      <header className="px-3 pt-2.5 pb-2.5 bg-slate-950/90 border-b border-slate-800 space-y-2 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              soundFx.playTap();
              onBack();
            }}
            className="min-h-[40px] px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1 cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>戻る</span>
          </button>

          <div className="text-center min-w-0">
            <div className="font-display text-[10px] font-black tracking-[0.2em] text-sky-400 uppercase">
              EQUIPMENT &amp; UPGRADE
            </div>
            <h1 className="text-base font-bold text-white leading-tight">装備・強化</h1>
          </div>

          {/* Upgrade Tickets Balance */}
          <div
            className="min-h-[38px] px-2.5 rounded-xl bg-sky-950/75 border border-cyan-400/50 flex items-center gap-1.5 shrink-0"
            title="強化チケット保有数"
          >
            <UpgradeTicketIcon className="w-4 h-4 shrink-0" />
            <span className="font-display font-black text-xs text-cyan-200 tabular-nums">
              {inventory.upgradeTickets}
            </span>
          </div>
        </div>

        <CurrencyBar
          economy={economy}
          nextHeartSec={nextHeartSec}
          onOpenHeartRecovery={onOpenHeartRecovery}
          compact
        />
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto px-3 py-3 pb-8 space-y-3 bg-[#0D1528]">
        {/* 4 Corner Equipment Grid Around Center Self-Team Pin */}
        <div className="relative rounded-3xl bg-gradient-to-b from-slate-900 via-[#0E1930] to-slate-950 border border-slate-700/80 p-3 shadow-xl overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 50% 48%, rgba(56,189,248,0.18), transparent 60%)',
            }}
          />

          <div className="relative z-10 grid grid-cols-12 gap-2 items-center">
            {/* Left Column: Glove & Shoes */}
            <div className="col-span-4 space-y-2.5">
              {renderGearSlotBox('glove', equippedGlove, gloveLevel)}
              {renderGearSlotBox('shoes', equippedShoes, shoesLevel)}
            </div>

            {/* Center Showcase */}
            <div className="col-span-4 flex flex-col items-center justify-center py-2">
              <div className="relative w-full aspect-[3/5] max-w-[126px] flex items-end justify-center">
                <div
                  aria-hidden="true"
                  className="absolute bottom-1 w-20 h-4 rounded-full bg-sky-400/25 blur-sm border border-sky-300/30"
                />
                {heroPin.imageUrl && (
                  <img
                    src={heroPinCutout ?? heroPin.imageUrl}
                    alt="自チームピン"
                    referrerPolicy="no-referrer"
                    className="relative w-full h-full object-contain object-bottom drop-shadow-[0_10px_18px_rgba(0,0,0,0.75)]"
                  />
                )}
              </div>
            </div>

            {/* Right Column: Ball & Arm Supporter */}
            <div className="col-span-4 space-y-2.5">
              <button
                type="button"
                onClick={() => focusCategory('ball')}
                className={`w-full min-h-[116px] px-1.5 py-2 rounded-2xl bg-gradient-to-b ${ballFrameTheme.bgClass} border ${ballFrameTheme.borderClass} transition-all text-left flex flex-col justify-between shadow-lg hover:brightness-110 active:scale-[0.98] cursor-pointer`}
              >
                <div className="flex items-center justify-between gap-1 px-0.5">
                  <span className="text-[11px] font-bold text-sky-300 whitespace-nowrap">
                    ボール
                  </span>
                  <span
                    className={`px-1 py-0.5 rounded border font-display font-black text-[9px] leading-none tabular-nums ${ballFrameTheme.badgeClass}`}
                  >
                    Lv.{ballLevel}
                  </span>
                </div>

                <div className="my-1 flex-1 flex items-center justify-center">
                  <BallAvatar ball={equippedBall} size="lg" />
                </div>

                <div className="text-center leading-tight">
                  <div className="text-[10.5px] font-bold text-white leading-tight line-clamp-2">
                    {equippedBall.name}
                  </div>
                  <div className="font-display text-[9px] font-bold text-sky-300 tabular-nums tracking-tight whitespace-nowrap mt-0.5">
                    P+{equippedBallEffective.powerBonus} C+{equippedBallEffective.curveBonus} S+
                    {equippedBallEffective.speedBonus}
                  </div>
                </div>
              </button>

              {renderGearSlotBox('armSupporter', equippedArm, armLevel)}
            </div>
          </div>
        </div>

        {/* User Stats Panel (0 to 100) */}
        <div className="rounded-2xl bg-slate-900/95 border border-slate-700/80 p-3.5 space-y-2.5 shadow-lg">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-white">プレイヤー能力（装備・強化合計）</h2>
              <p className="text-[11px] text-slate-400">
                初期値10 · 装備装着＆強化チケットで最大100まで育成
              </p>
            </div>
            <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
          </div>

          <div className="space-y-2 pt-0.5">
            <StatProgressBar
              label="POWER"
              subLabel="アームサポーター / グローブ / ボール"
              value={stats.power}
              barColor="#EF4444"
              textColor="text-rose-300"
            />
            <StatProgressBar
              label="CURVE"
              subLabel="グローブ / ボール"
              value={stats.curve}
              barColor="#A855F7"
              textColor="text-purple-300"
            />
            <StatProgressBar
              label="SPEED"
              subLabel="シューズ / ボール"
              value={stats.speed}
              barColor="#0EA5E9"
              textColor="text-sky-300"
            />
          </div>
        </div>

        {/* 4-Category Equipment Collection & Upgrade Browser */}
        <section ref={catalogSectionRef} className="space-y-2.5 scroll-mt-2">
          <div className="flex items-center justify-between gap-2 px-0.5">
            <div>
              <h2 className="text-sm font-black text-white">
                装備コレクション・強化
              </h2>
              <p className="text-[11px] text-slate-400">
                未所持装備はシルエット表示 · タップで詳細＆レベルアップ
              </p>
            </div>
            <div className="flex items-center gap-1 text-xs font-bold text-cyan-300 tabular-nums shrink-0">
              <UpgradeTicketIcon className="w-4 h-4" />
              <span>{inventory.upgradeTickets}枚</span>
            </div>
          </div>

          {/* 4 Category Switcher Tabs */}
          <div className="grid grid-cols-4 gap-1.5">
            {CATEGORIES.map((cat) => {
              const active = activeCategory === cat;
              const counts = categoryCounts[cat];
              const shortTabLabel =
                cat === 'armSupporter'
                  ? 'サポーター'
                  : CATEGORY_LABELS[cat];

              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    soundFx.playTap();
                    setActiveCategory(cat);
                  }}
                  className={`min-h-[46px] px-1.5 py-1.5 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center justify-center ${
                    active
                      ? 'bg-sky-600/25 border-sky-400 text-white shadow-[0_0_12px_rgba(56,189,248,0.28)]'
                      : 'bg-slate-900/90 border-slate-800 text-slate-400 hover:border-slate-600 hover:text-slate-200'
                  }`}
                >
                  <span className="text-[11px] font-bold leading-tight whitespace-nowrap">
                    {shortTabLabel}
                  </span>
                  <span className="font-display font-bold text-[10px] tabular-nums mt-0.5 text-slate-300">
                    {counts.owned}/{counts.total}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Unequip Button for Gear Slots */}
          {activeCategory !== 'ball' && (() => {
            const slot = activeCategory as GearSlotType;
            const currentId =
              slot === 'armSupporter'
                ? loadout.armSupporterId
                : slot === 'glove'
                ? loadout.gloveId
                : loadout.shoesId;
            if (!currentId) return null;
            return (
              <button
                type="button"
                onClick={() => {
                  soundFx.playTap();
                  onSelectGear(slot, null);
                }}
                className="w-full min-h-[38px] rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-300 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ShieldOff className="w-3.5 h-3.5 text-slate-400" />
                <span>装備中の{CATEGORY_LABELS[slot]}を外す</span>
              </button>
            );
          })()}

          {/* Equipment Grid (3 Columns) */}
          <div className="grid grid-cols-3 gap-2">
            {activeEntries.map((entry) => {
              const level = getEquipmentLevel(inventory, entry.category, entry.id);
              const owned = level >= 1;
              const equipped = owned && isEntryEquipped(entry);
              const frameTheme = getLevelFrameTheme(owned ? level : 1);
              const rarityMeta = RARITY_META[entry.rarity];
              const statLine = owned
                ? formatEffectiveEntryStats(entry, level)
                : '宝箱で獲得';

              return (
                <button
                  key={entry.key}
                  type="button"
                  onClick={() => {
                    soundFx.playTap();
                    setSelectedEntry(entry);
                  }}
                  className={`relative min-h-[128px] p-2 rounded-2xl border-2 text-left flex flex-col justify-between transition-all cursor-pointer active:scale-[0.98] ${
                    owned
                      ? `bg-gradient-to-b ${frameTheme.bgClass} ${frameTheme.borderClass} ${frameTheme.glowClass}`
                      : 'bg-slate-950/90 border-slate-800/90 opacity-85 hover:border-slate-700'
                  } ${equipped ? 'ring-2 ring-sky-400/75' : ''}`}
                >
                  {/* Top Row: Rarity + Level or Lock */}
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`font-display font-black text-[8.5px] tracking-wider uppercase truncate ${
                        owned ? rarityMeta.textClass : 'text-slate-500'
                      }`}
                    >
                      {rarityMeta.shortLabel}
                    </span>

                    {owned ? (
                      <span
                        className={`px-1 py-0.5 rounded border font-display font-black text-[9px] leading-none tabular-nums shrink-0 ${frameTheme.badgeClass}`}
                      >
                        {level >= EQUIPMENT_MAX_LEVEL ? 'MAX' : `Lv.${level}`}
                      </span>
                    ) : (
                      <Lock className="w-3 h-3 text-slate-600 shrink-0" />
                    )}
                  </div>

                  {/* Visual / Silhouette */}
                  <div className="my-1.5 flex items-center justify-center">
                    <div
                      className={`w-12 h-12 rounded-xl border flex items-center justify-center relative ${
                        owned
                          ? 'bg-slate-950/75 border-white/15'
                          : 'bg-slate-950 border-slate-800/80'
                      }`}
                    >
                      <EquipmentEntryVisual
                        entry={entry}
                        size="md"
                        silhouette={!owned}
                        showCheck={equipped}
                      />
                    </div>
                  </div>

                  {/* Name & Stat Line */}
                  <div className="text-center leading-tight space-y-0.5">
                    <div
                      className={`text-[10.5px] font-bold leading-tight line-clamp-2 ${
                        owned ? 'text-white' : 'text-slate-500'
                      }`}
                    >
                      {owned ? entry.name : '？？？'}
                    </div>
                    <div
                      className={`font-display text-[9px] font-bold tabular-nums whitespace-nowrap truncate ${
                        owned ? 'text-sky-300' : 'text-slate-600'
                      }`}
                    >
                      {statLine}
                    </div>
                  </div>

                  {equipped && (
                    <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-sky-500 text-slate-950 font-display font-black text-[8.5px] leading-none shadow">
                      装備中
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      </main>

      {/* Equipment Detail & Level-Up Modal */}
      {selectedEntry && (() => {
        const level = getEquipmentLevel(inventory, selectedEntry.category, selectedEntry.id);
        const owned = level >= 1;
        const isMax = level >= EQUIPMENT_MAX_LEVEL;
        const equipped = owned && isEntryEquipped(selectedEntry);
        const frameTheme = getLevelFrameTheme(owned ? level : 1);
        const nextFrameTheme = getLevelFrameTheme(Math.min(EQUIPMENT_MAX_LEVEL, level + 1));
        const rarityMeta = RARITY_META[selectedEntry.rarity];
        const upgradeCost = owned ? getUpgradeCostForLevel(level) : null;
        const canAffordUpgrade =
          upgradeCost !== null && inventory.upgradeTickets >= upgradeCost;

        const currentStats = selectedEntry.ball
          ? getEffectiveBallStats(selectedEntry.ball, owned ? level : 1)
          : selectedEntry.gear
          ? getEffectiveGearStats(selectedEntry.gear, owned ? level : 1)
          : { powerBonus: 0, curveBonus: 0, speedBonus: 0 };

        const nextStats =
          owned && !isMax
            ? selectedEntry.ball
              ? getEffectiveBallStats(selectedEntry.ball, level + 1)
              : selectedEntry.gear
              ? getEffectiveGearStats(selectedEntry.gear, level + 1)
              : currentStats
            : null;

        const isFlashing = upgradeFlashKey === selectedEntry.key;

        return (
          <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="w-full max-w-md bg-[#0B1224] border border-slate-700 rounded-t-3xl sm:rounded-3xl max-h-[88dvh] flex flex-col shadow-2xl overflow-hidden text-white">
              {/* Modal Header */}
              <div className="px-4 py-3 bg-slate-950 border-b border-slate-800 flex items-center justify-between shrink-0">
                <div>
                  <div className="font-display text-[10px] font-black tracking-[0.16em] text-sky-400 uppercase">
                    {CATEGORY_LABELS[selectedEntry.category]} · {rarityMeta.shortLabel}
                  </div>
                  <h3 className="text-base font-black text-white leading-tight">
                    {owned ? selectedEntry.name : '未所持の装備（シルエット）'}
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    soundFx.playTap();
                    setSelectedEntry(null);
                  }}
                  aria-label="閉じる"
                  className="min-h-[42px] min-w-[42px] rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {/* Visual Showcase inside Level Decorative Frame */}
                <div
                  key={`${selectedEntry.key}-${level}`}
                  className={`rounded-3xl border-2 p-4 text-center space-y-2.5 ${
                    owned
                      ? `bg-gradient-to-b ${frameTheme.bgClass} ${frameTheme.borderClass} ${frameTheme.glowClass}`
                      : 'bg-slate-950 border-slate-800'
                  } ${isFlashing ? 'animate-level-up' : ''}`}
                >
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className={owned ? rarityMeta.textClass : 'text-slate-500'}>
                      {rarityMeta.label}（{rarityMeta.shortLabel}）
                    </span>
                    {owned ? (
                      <span
                        className={`px-2 py-0.5 rounded-md border font-display font-black text-[11px] tabular-nums ${frameTheme.badgeClass}`}
                      >
                        Lv.{level} · {frameTheme.frameName}
                      </span>
                    ) : (
                      <span className="font-display font-bold text-slate-500 text-[11px]">
                        未所持
                      </span>
                    )}
                  </div>

                  <div className="w-24 h-24 mx-auto rounded-2xl bg-slate-950/80 border border-white/10 flex items-center justify-center">
                    {selectedEntry.category === 'shoes' && !owned ? (
                      <ShoeArtwork
                        shoeId={selectedEntry.id}
                        accentColor={selectedEntry.accentColor}
                        className="w-16 h-16"
                        silhouette
                      />
                    ) : (
                      <EquipmentEntryVisual
                        entry={selectedEntry}
                        size="xl"
                        silhouette={!owned}
                      />
                    )}
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">
                    {owned
                      ? selectedEntry.description
                      : 'ストアの宝箱（ノーマル・シルバー・ゴールド）やトーナメント優勝で獲得すると詳細と能力が解放されます！'}
                  </p>
                </div>

                {/* Stats & Level-Up Preview (when Owned) */}
                {owned && (
                  <div className="rounded-2xl bg-slate-900/95 border border-slate-800 p-3.5 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="text-xs font-black text-white flex items-center gap-1.5">
                        <ArrowUpCircle className="w-4 h-4 text-cyan-400" />
                        <span>装備強化</span>
                      </div>
                      <div className="flex items-center gap-1.5 font-display font-black text-xs tabular-nums">
                        <span className="text-slate-200">Lv.{level}</span>
                        {!isMax ? (
                          <>
                            <ArrowRight className="w-3.5 h-3.5 text-amber-300" />
                            <span className="text-amber-300">
                              Lv.{level + 1}（{nextFrameTheme.frameName}）
                            </span>
                          </>
                        ) : (
                          <span className="text-fuchsia-300 ml-1">MAX LEVEL</span>
                        )}
                      </div>
                    </div>

                    {/* Stat Comparison Rows */}
                    <div className="grid grid-cols-3 gap-2 text-center tabular-nums">
                      {(
                        [
                          { label: 'POWER', val: currentStats.powerBonus, next: nextStats?.powerBonus, color: 'text-rose-300' },
                          { label: 'CURVE', val: currentStats.curveBonus, next: nextStats?.curveBonus, color: 'text-purple-300' },
                          { label: 'SPEED', val: currentStats.speedBonus, next: nextStats?.speedBonus, color: 'text-sky-300' },
                        ] as const
                      ).map((row) => {
                        const diff = row.next !== undefined ? row.next - row.val : 0;
                        return (
                          <div
                            key={row.label}
                            className="rounded-xl bg-slate-950/85 border border-slate-800 p-2"
                          >
                            <div className={`font-display text-[10px] font-black ${row.color}`}>
                              {row.label}
                            </div>
                            <div className="font-display font-black text-sm text-white mt-0.5">
                              +{row.val}
                            </div>
                            {diff > 0 && (
                              <div className="font-display font-black text-[10px] text-emerald-300">
                                → +{row.next} (+{diff})
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Ticket Cost vs Owned */}
                    {!isMax && upgradeCost !== null ? (
                      <div className="rounded-xl bg-slate-950/75 border border-slate-800 px-3 py-2 flex items-center justify-between text-xs tabular-nums">
                        <div className="flex items-center gap-1.5 text-slate-300 font-bold">
                          <UpgradeTicketIcon className="w-4 h-4 shrink-0" />
                          <span>必要チケット：{upgradeCost}枚</span>
                        </div>
                        <span
                          className={`font-display font-black ${
                            canAffordUpgrade ? 'text-cyan-300' : 'text-rose-400'
                          }`}
                        >
                          所持 {inventory.upgradeTickets}枚
                        </span>
                      </div>
                    ) : (
                      <div className="rounded-xl bg-fuchsia-950/40 border border-fuchsia-400/40 px-3 py-2 text-center text-xs font-bold text-fuchsia-200">
                        最大レベル（Lv.5 ダイヤモンド枠）に到達しています！
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={isMax || !canAffordUpgrade}
                      onClick={() => {
                        const res = onUpgradeEquipment(selectedEntry.category, selectedEntry.id);
                        if (!res) return;
                        soundFx.playEquipmentLevelUp(res.newLevel);
                        setUpgradeFlashKey(selectedEntry.key);
                        window.setTimeout(() => {
                          setUpgradeFlashKey((prev) =>
                            prev === selectedEntry.key ? null : prev
                          );
                        }, 600);
                      }}
                      className={`w-full min-h-[48px] px-4 rounded-2xl font-black text-sm flex items-center justify-center gap-2 transition-all ${
                        isMax
                          ? 'bg-slate-800 text-slate-400 border border-slate-700 cursor-not-allowed'
                          : canAffordUpgrade
                          ? 'bg-gradient-to-b from-cyan-300 via-sky-400 to-blue-600 hover:from-cyan-200 hover:to-blue-500 text-slate-950 shadow-[0_4px_0_#1E3A8A] active:translate-y-[1px] cursor-pointer'
                          : 'bg-slate-900 text-slate-500 border border-slate-700 cursor-not-allowed'
                      }`}
                    >
                      <ArrowUpCircle className="w-4 h-4 shrink-0" />
                      <span>
                        {isMax
                          ? 'レベル最大 (MAX)'
                          : canAffordUpgrade
                          ? `強化する（チケット ${upgradeCost}枚消費）`
                          : `強化チケットが不足（あと${(upgradeCost ?? 0) - inventory.upgradeTickets}枚）`}
                      </span>
                    </button>
                  </div>
                )}
              </div>

              {/* Modal Footer: Equip / Unequip */}
              <div className="p-3.5 bg-slate-950 border-t border-slate-800 flex items-center gap-2 shrink-0">
                {owned ? (
                  selectedEntry.category === 'ball' ? (
                    <button
                      type="button"
                      disabled={equipped}
                      onClick={() => {
                        soundFx.playEquip();
                        onSelectBall(selectedEntry.id as BallTypeId);
                        setSelectedEntry(null);
                      }}
                      className={`flex-1 min-h-[48px] rounded-2xl font-black text-sm flex items-center justify-center gap-1.5 transition-all ${
                        equipped
                          ? 'bg-emerald-950/75 border border-emerald-500/60 text-emerald-300 cursor-default'
                          : 'bg-gradient-to-b from-amber-300 to-amber-500 hover:from-amber-200 hover:to-amber-400 text-slate-950 shadow-[0_3px_0_#92400E] cursor-pointer'
                      }`}
                    >
                      <Check className="w-4 h-4" />
                      <span>{equipped ? '現在装備中' : 'このボールを装備する'}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        const slot = selectedEntry.category as GearSlotType;
                        if (equipped) {
                          soundFx.playTap();
                          onSelectGear(slot, null);
                        } else {
                          soundFx.playEquip();
                          onSelectGear(slot, selectedEntry.id);
                        }
                        setSelectedEntry(null);
                      }}
                      className={`flex-1 min-h-[48px] rounded-2xl font-black text-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        equipped
                          ? 'bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200'
                          : 'bg-gradient-to-b from-amber-300 to-amber-500 hover:from-amber-200 hover:to-amber-400 text-slate-950 shadow-[0_3px_0_#92400E]'
                      }`}
                    >
                      <Check className="w-4 h-4" />
                      <span>{equipped ? '装備を外す' : 'この装備を装着する'}</span>
                    </button>
                  )
                ) : (
                  <button
                    type="button"
                    disabled
                    className="flex-1 min-h-[48px] rounded-2xl bg-slate-900 border border-slate-800 text-slate-500 font-bold text-xs flex items-center justify-center gap-1.5 cursor-not-allowed"
                  >
                    <Lock className="w-4 h-4" />
                    <span>未所持のため装備・強化できません</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
