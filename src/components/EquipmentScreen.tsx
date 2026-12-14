import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Footprints,
  Hand,
  Shield,
  Sparkles,
  X,
} from 'lucide-react';
import { soundFx } from '../audio/soundFx';
import { BALL_TYPES, PLAYER_PINS, getBallById } from '../data/pins';
import {
  computePlayerEquipStats,
  getGearById,
  getGearCatalogBySlot,
} from '../data/progression';
import {
  BallTypeId,
  EconomyState,
  EquipmentSlotType,
  EquippedLoadout,
  GearItem,
  GearSlotType,
} from '../types/game';
import { useCutoutImage } from '../utils/chromaKey';
import { CurrencyBar } from './CurrencyBar';
import { BallAvatar } from './RankBadge';

interface EquipmentScreenProps {
  loadout: EquippedLoadout;
  ownedGearIds: string[];
  economy: EconomyState;
  nextHeartSec: number;
  onSelectBall: (ballId: BallTypeId) => void;
  onSelectGear: (slot: GearSlotType, gearId: string | null) => void;
  onOpenHeartRecovery: () => void;
  onBack: () => void;
}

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

const SlotGlyph: React.FC<{ slot: GearSlotType; equipped: GearItem | null }> = ({
  slot,
  equipped,
}) => {
  const color = equipped ? equipped.accentColor : '#64748B';
  if (slot === 'glove') {
    return <Hand className="w-7 h-7" style={{ color }} />;
  }
  if (slot === 'shoes') {
    return <Footprints className="w-7 h-7" style={{ color }} />;
  }
  return <Shield className="w-7 h-7" style={{ color }} />;
};

const GearVisual: React.FC<{
  slot: GearSlotType;
  gear: GearItem | null;
  className?: string;
}> = ({ slot, gear, className = 'w-10 h-10' }) => {
  const cutoutUrl = useCutoutImage(
    gear?.imageUrl,
    gear?.imageChroma ?? 'green_soft'
  );
  if (gear?.imageUrl) {
    return (
      <img
        src={cutoutUrl ?? gear.imageUrl}
        alt={gear.name}
        referrerPolicy="no-referrer"
        className={`${className} object-contain drop-shadow-[0_3px_6px_rgba(0,0,0,0.65)]`}
      />
    );
  }
  return <SlotGlyph slot={slot} equipped={gear} />;
};

function formatGearStatTag(gear: GearItem): string {
  const parts: string[] = [];
  if (gear.slot === 'glove') {
    if (gear.curveBonus > 0) parts.push(`C+${gear.curveBonus}`);
    if (gear.powerBonus > 0) parts.push(`P+${gear.powerBonus}`);
    if (gear.speedBonus > 0) parts.push(`S+${gear.speedBonus}`);
  } else {
    if (gear.powerBonus > 0) parts.push(`P+${gear.powerBonus}`);
    if (gear.curveBonus > 0) parts.push(`C+${gear.curveBonus}`);
    if (gear.speedBonus > 0) parts.push(`S+${gear.speedBonus}`);
  }
  if (parts.length === 1) {
    if (gear.powerBonus > 0) return `PWR +${gear.powerBonus}`;
    if (gear.curveBonus > 0) return `CRV +${gear.curveBonus}`;
    if (gear.speedBonus > 0) return `SPD +${gear.speedBonus}`;
  }
  return parts.join(' ') || 'BONUS +0';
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
      <div className="flex items-baseline gap-1.5">
        <span className={`font-display font-black text-xs tracking-wider ${textColor}`}>
          {label}
        </span>
        <span className="text-[11px] font-bold text-slate-400">{subLabel}</span>
      </div>
      <div className="font-display font-black text-sm text-white tabular-nums">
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
  ownedGearIds,
  economy,
  nextHeartSec,
  onSelectBall,
  onSelectGear,
  onOpenHeartRecovery,
  onBack,
}) => {
  const [activeSlotModal, setActiveSlotModal] = useState<EquipmentSlotType | null>(null);

  const heroPin = PLAYER_PINS[0];
  const heroPinCutout = useCutoutImage(heroPin.imageUrl, heroPin.imageChroma ?? 'blue');

  const equippedBall = useMemo(() => getBallById(loadout.ballId), [loadout.ballId]);
  const equippedGlove = useMemo(() => getGearById(loadout.gloveId), [loadout.gloveId]);
  const equippedShoes = useMemo(() => getGearById(loadout.shoesId), [loadout.shoesId]);
  const equippedArm = useMemo(() => getGearById(loadout.armSupporterId), [loadout.armSupporterId]);

  const stats = useMemo(() => computePlayerEquipStats(loadout), [loadout]);

  const renderGearSlotBox = (
    slot: GearSlotType,
    gear: GearItem | null
  ) => {
    const meta = SLOT_META[slot];
    return (
      <button
        type="button"
        onClick={() => {
          soundFx.playTap();
          setActiveSlotModal(slot);
        }}
        className={`w-full min-h-[116px] px-1.5 py-2 rounded-2xl bg-slate-900/95 border transition-all text-left flex flex-col justify-between shadow-lg hover:brightness-110 active:scale-[0.98] cursor-pointer ${
          gear ? meta.borderClass : 'border-slate-700/80'
        }`}
      >
        <div
          className={`text-center font-bold whitespace-nowrap tracking-tight ${
            slot === 'armSupporter' ? 'text-[10px] sm:text-[11px]' : 'text-[11px]'
          } ${meta.accentText}`}
        >
          {meta.label}
        </div>

        <div className="my-1 flex-1 flex items-center justify-center">
          <div
            className={`w-12 h-12 rounded-xl border flex items-center justify-center ${
              gear
                ? `${meta.glowClass} ${meta.borderClass}`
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
          <div className="font-display text-[10px] font-bold text-slate-300 tabular-nums mt-0.5 whitespace-nowrap">
            {gear ? formatGearStatTag(gear) : '初期値 10'}
          </div>
        </div>
      </button>
    );
  };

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
              EQUIPMENT LOADOUT
            </div>
            <h1 className="text-base font-bold text-white leading-tight">装備</h1>
          </div>

          <div className="w-14 shrink-0" aria-hidden="true" />
        </div>

        <CurrencyBar
          economy={economy}
          nextHeartSec={nextHeartSec}
          onOpenHeartRecovery={onOpenHeartRecovery}
          compact
        />
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto px-3 py-3 space-y-3 bg-[#0D1528]">
        {/* 4 Corner Equipment Grid Around Center Self-Team Pin */}
        <div className="relative rounded-3xl bg-gradient-to-b from-slate-900 via-[#0E1930] to-slate-950 border border-slate-700/80 p-3 shadow-xl overflow-hidden">
          {/* Subtle stadium spotlight radial */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 50% 48%, rgba(56,189,248,0.18), transparent 60%)',
            }}
          />

          <div className="relative z-10 grid grid-cols-12 gap-2 items-center">
            {/* Left Column: Top-Left = Glove, Bottom-Left = Shoes */}
            <div className="col-span-4 space-y-2.5">
              {renderGearSlotBox('glove', equippedGlove)}
              {renderGearSlotBox('shoes', equippedShoes)}
            </div>

            {/* Center Showcase: Self-Team Pin Image */}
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

            {/* Right Column: Top-Right = Ball, Bottom-Right = Arm Supporter */}
            <div className="col-span-4 space-y-2.5">
              {/* Top-Right: Ball Slot */}
              <button
                type="button"
                onClick={() => {
                  soundFx.playTap();
                  setActiveSlotModal('ball');
                }}
                className="w-full min-h-[116px] px-1.5 py-2 rounded-2xl bg-slate-900/95 border border-sky-400/55 transition-all text-left flex flex-col justify-between shadow-lg hover:brightness-110 active:scale-[0.98] cursor-pointer"
              >
                <div className="text-center text-[11px] font-bold text-sky-300 whitespace-nowrap">
                  ボール
                </div>

                <div className="my-1 flex-1 flex items-center justify-center">
                  <BallAvatar ball={equippedBall} size="lg" />
                </div>

                <div className="text-center leading-tight">
                  <div className="text-[10.5px] font-bold text-white leading-tight line-clamp-2">
                    {equippedBall.name}
                  </div>
                  <div className="font-display text-[9px] font-bold text-sky-300 tabular-nums tracking-tight whitespace-nowrap mt-0.5">
                    P+{equippedBall.powerBonus} C+{equippedBall.curveBonus} S+{equippedBall.speedBonus}
                  </div>
                </div>
              </button>

              {renderGearSlotBox('armSupporter', equippedArm)}
            </div>
          </div>
        </div>

        {/* User Stats Panel (0 to 100) */}
        <div className="rounded-2xl bg-slate-900/95 border border-slate-700/80 p-4 space-y-3 shadow-lg">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-white">プレイヤー能力（装備合計）</h2>
              <p className="text-[11px] text-slate-400">
                初期値 オール10 · ボール＆ギア装着で最大100まで強化
              </p>
            </div>
            <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
          </div>

          <div className="space-y-2.5 pt-0.5">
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

        {/* Equipped Ball Trajectory & Bonus Note */}
        <div className="rounded-2xl bg-slate-900/75 border border-slate-800 px-3.5 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <BallAvatar ball={equippedBall} size="sm" />
            <div className="min-w-0">
              <div className="text-xs font-bold text-white truncate">
                装備ボール：{equippedBall.name}
              </div>
              <div className="font-display text-[10.5px] font-bold text-sky-300 tabular-nums truncate mt-0.5">
                PWR +{equippedBall.powerBonus} · CRV +{equippedBall.curveBonus} · SPD +{equippedBall.speedBonus}
              </div>
              <div className="text-[10.5px] text-slate-400 truncate">
                {equippedBall.trailDesc}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              soundFx.playTap();
              setActiveSlotModal('ball');
            }}
            className="min-h-[36px] px-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-xs font-bold text-white shrink-0 cursor-pointer"
          >
            変更
          </button>
        </div>
      </main>

      {/* Slot Selection Sheet / Modal (4-column image + name grid, no ability descriptions) */}
      {activeSlotModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-t-3xl sm:rounded-3xl max-h-[82dvh] flex flex-col shadow-2xl overflow-hidden text-white">
            <div className="px-4 py-3.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between shrink-0">
              <h3 className="text-base font-bold">
                {SLOT_META[activeSlotModal].label}を選択
              </h3>
              <button
                type="button"
                onClick={() => {
                  soundFx.playTap();
                  setActiveSlotModal(null);
                }}
                aria-label="閉じる"
                className="min-h-[44px] min-w-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-3">
              {activeSlotModal === 'ball' ? (
                <div className="grid grid-cols-4 gap-2">
                  {BALL_TYPES.map((ball) => {
                    const active = ball.id === loadout.ballId;
                    return (
                      <button
                        key={ball.id}
                        type="button"
                        onClick={() => {
                          soundFx.playEquip();
                          onSelectBall(ball.id);
                          setActiveSlotModal(null);
                        }}
                        className={`relative min-h-[88px] p-2 rounded-2xl border flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer ${
                          active
                            ? 'bg-sky-950/75 border-sky-400 ring-1 ring-sky-400/60'
                            : 'bg-slate-950/75 border-slate-800 hover:border-slate-600'
                        }`}
                      >
                        <BallAvatar ball={ball} size="lg" showCheck={active} />
                        <span className="text-[11px] font-bold text-white leading-tight text-center line-clamp-2">
                          {ball.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (() => {
                const slot = activeSlotModal as GearSlotType;
                const currentId =
                  slot === 'armSupporter'
                    ? loadout.armSupporterId
                    : slot === 'glove'
                    ? loadout.gloveId
                    : loadout.shoesId;
                const slotCatalog = getGearCatalogBySlot(slot);
                const ownedItems = slotCatalog.filter((item) => ownedGearIds.includes(item.id));

                return (
                  <>
                    <div className="grid grid-cols-4 gap-2">
                      {/* Unequipped option */}
                      <button
                        type="button"
                        onClick={() => {
                          soundFx.playTap();
                          onSelectGear(slot, null);
                          setActiveSlotModal(null);
                        }}
                        className={`relative min-h-[88px] p-2 rounded-2xl border flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer ${
                          currentId === null
                            ? 'bg-slate-800 border-sky-400 ring-1 ring-sky-400/60'
                            : 'bg-slate-950/75 border-slate-800 hover:border-slate-600'
                        }`}
                      >
                        <div className="w-11 h-11 rounded-xl bg-slate-900 border border-dashed border-slate-700 flex items-center justify-center shrink-0">
                          <SlotGlyph slot={slot} equipped={null} />
                        </div>
                        <span className="text-[11px] font-bold text-slate-200 leading-tight text-center">
                          未装備
                        </span>
                        {currentId === null && (
                          <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-sky-500 text-white flex items-center justify-center shadow">
                            <Check className="w-2.5 h-2.5 stroke-[3]" />
                          </span>
                        )}
                      </button>

                      {ownedItems.map((item) => {
                        const active = currentId === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              soundFx.playEquip();
                              onSelectGear(slot, item.id);
                              setActiveSlotModal(null);
                            }}
                            className={`relative min-h-[88px] p-2 rounded-2xl border flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer ${
                              active
                                ? 'bg-sky-950/75 border-sky-400 ring-1 ring-sky-400/60'
                                : 'bg-slate-950/75 border-slate-800 hover:border-slate-600'
                            }`}
                          >
                            <div className="w-11 h-11 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center shrink-0 overflow-hidden">
                              <GearVisual slot={slot} gear={item} className="w-10 h-10" />
                            </div>
                            <span className="text-[11px] font-bold text-white leading-tight text-center line-clamp-2">
                              {item.name}
                            </span>
                            <span className={`font-display text-[9.5px] font-bold tabular-nums leading-none ${SLOT_META[slot].accentText}`}>
                              {formatGearStatTag(item)}
                            </span>
                            {active && (
                              <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-sky-500 text-white flex items-center justify-center shadow">
                                <Check className="w-2.5 h-2.5 stroke-[3]" />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {ownedItems.length === 0 && (
                      <div className="rounded-2xl bg-slate-950/65 border border-dashed border-slate-700 p-3 text-center text-xs font-bold text-slate-400">
                        所持している{SLOT_META[slot].label}はありません
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
