import React, { useId, useState } from 'react';
import { Check, Gift, Package, Sparkles } from 'lucide-react';
import { soundFx } from '../audio/soundFx';
import {
  DailyClaimOutcome,
  RARITY_META,
  WEEKLY_DAILY_REWARDS,
  getEffectiveBallStats,
  getEffectiveGearStats,
} from '../data/progression';
import { EconomyState, UnifiedEquipmentEntry } from '../types/game';
import {
  CATEGORY_LABELS,
  EquipmentEntryVisual,
  UpgradeTicketIcon,
} from './GearVisuals';

interface DailyRewardModalProps {
  economy: EconomyState;
  onClaim: () => DailyClaimOutcome | null;
  onEquipObtained?: (entry: UnifiedEquipmentEntry) => void;
  onClose: () => void;
}

const CoinIcon: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => {
  const uid = useId();
  const rimId = `daily-coin-rim-${uid}`;
  const faceId = `daily-coin-face-${uid}`;
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={rimId} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="55%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#92400E" />
        </radialGradient>
        <radialGradient id={faceId} cx="38%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="45%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#D97706" />
        </radialGradient>
      </defs>
      <circle cx="24" cy="24" r="21" fill={`url(#${rimId})`} stroke="#FEF3C7" strokeWidth="1.6" />
      <circle cx="24" cy="24" r="15.5" fill={`url(#${faceId})`} stroke="#B45309" strokeWidth="1.5" />
      <path
        d="M24 13 L26.9 19.6 L34 20.4 L28.7 25.1 L30.2 32.1 L24 28.5 L17.8 32.1 L19.3 25.1 L14 20.4 L21.1 19.6 Z"
        fill="#FEF9C3"
        stroke="#B45309"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
    </svg>
  );
};

const RubyIcon: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => {
  const uid = useId();
  const bodyId = `daily-ruby-body-${uid}`;
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={bodyId} x1="15%" y1="10%" x2="85%" y2="90%">
          <stop offset="0%" stopColor="#F9A8D4" />
          <stop offset="40%" stopColor="#EC4899" />
          <stop offset="80%" stopColor="#BE185D" />
          <stop offset="100%" stopColor="#831843" />
        </linearGradient>
      </defs>
      <polygon
        points="14,7 34,7 44,18 24,43 4,18"
        fill={`url(#${bodyId})`}
        stroke="#FBCFE8"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <polygon points="14,7 34,7 31,18 17,18" fill="#F472B6" opacity="0.85" />
      <polygon points="4,18 17,18 24,43" fill="#DB2777" opacity="0.7" />
      <polygon points="44,18 31,18 24,43" fill="#9D174D" opacity="0.85" />
      <polyline points="4,18 44,18" stroke="#FBCFE8" strokeWidth="1.2" opacity="0.75" />
    </svg>
  );
};

const EquipmentGiftBadge: React.FC<{ rarity: 'COMMON' | 'RARE'; size?: 'sm' | 'lg' }> = ({
  rarity,
  size = 'sm',
}) => {
  const isRare = rarity === 'RARE';
  const boxCls = size === 'lg' ? 'w-11 h-11 rounded-2xl' : 'w-7 h-7 rounded-lg';
  const iconCls = size === 'lg' ? 'w-6 h-6' : 'w-4 h-4';
  return (
    <div
      className={`${boxCls} border flex items-center justify-center relative ${
        isRare
          ? 'bg-gradient-to-br from-sky-500/35 to-indigo-700/50 border-sky-300/80 text-sky-200 shadow-[0_0_10px_rgba(56,189,248,0.45)]'
          : 'bg-gradient-to-br from-slate-600/50 to-slate-800/80 border-slate-300/65 text-slate-100'
      }`}
    >
      <Package className={iconCls} />
      <span
        className={`absolute -bottom-1 -right-1 px-1 rounded font-display font-black leading-tight border ${
          size === 'lg' ? 'text-[9px]' : 'text-[7.5px]'
        } ${
          isRare
            ? 'bg-sky-400 text-slate-950 border-sky-100'
            : 'bg-slate-200 text-slate-950 border-white'
        }`}
      >
        {isRare ? 'R' : 'N'}
      </span>
    </div>
  );
};

function getEntryStatsSummary(entry: UnifiedEquipmentEntry): string {
  if (entry.ball) {
    const s = getEffectiveBallStats(entry.ball, 1);
    return `PWR +${s.powerBonus} · CRV +${s.curveBonus} · SPD +${s.speedBonus}`;
  }
  if (entry.gear) {
    const s = getEffectiveGearStats(entry.gear, 1);
    const parts: string[] = [];
    if (s.powerBonus > 0) parts.push(`PWR +${s.powerBonus}`);
    if (s.curveBonus > 0) parts.push(`CRV +${s.curveBonus}`);
    if (s.speedBonus > 0) parts.push(`SPD +${s.speedBonus}`);
    return parts.join(' · ');
  }
  return '';
}

export const DailyRewardModal: React.FC<DailyRewardModalProps> = ({
  economy,
  onClaim,
  onEquipObtained,
  onClose,
}) => {
  const [claimedOutcome, setClaimedOutcome] = useState<DailyClaimOutcome | null>(null);
  const [equippedDone, setEquippedDone] = useState<boolean>(false);

  const daysOneToSix = WEEKLY_DAILY_REWARDS.slice(0, 6);
  const daySeven = WEEKLY_DAILY_REWARDS[6];
  const currentStep = economy.dailyStep;

  const handleClaim = () => {
    const outcome = onClaim();
    if (!outcome) {
      onClose();
      return;
    }
    if (outcome.grantedEntry) {
      soundFx.playChestReveal(outcome.grantedEntry.rarity);
      if (outcome.isDuplicate) {
        window.setTimeout(() => soundFx.playTicketConvert(), 200);
      }
    } else {
      soundFx.playCoinGain();
    }
    setClaimedOutcome(outcome);
    setEquippedDone(false);
  };

  const claimedReward = claimedOutcome?.reward ?? null;
  const grantedEntry = claimedOutcome?.grantedEntry ?? null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-3.5">
      <div className="w-full max-w-sm rounded-3xl bg-gradient-to-b from-[#1D1508] via-[#0B1228] to-[#050814] border-2 border-amber-400/85 text-white shadow-[0_24px_70px_rgba(0,0,0,0.88),0_0_32px_rgba(245,158,11,0.3)] overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 bg-gradient-to-r from-amber-500/35 via-amber-600/20 to-slate-950 border-b border-amber-300/30 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-400/20 border border-amber-300/60 flex items-center justify-center shrink-0">
              <Gift className="w-5 h-5 text-amber-300" />
            </div>
            <div className="min-w-0">
              <div className="font-display font-black text-[10px] tracking-[0.18em] text-amber-300 uppercase">
                DAILY LOGIN BONUS
              </div>
              <h2 className="text-base font-black text-white leading-tight truncate">
                本日のデイリー報酬
              </h2>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-3.5 space-y-3">
          {claimedOutcome && claimedReward ? (
            grantedEntry ? (
              <div className="rounded-2xl bg-gradient-to-b from-sky-500/20 via-indigo-950/60 to-slate-950 border border-sky-400/75 p-3.5 text-center space-y-2.5 animate-result-zoom">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-300/60 text-[10.5px] font-black text-emerald-200">
                    <Check className="w-3 h-3" />
                    <span>DAY {claimedReward.day} 受取完了</span>
                  </span>
                  <span
                    className={`font-display font-black text-[10px] px-2 py-0.5 rounded border ${
                      RARITY_META[grantedEntry.rarity].bgClass
                    } ${RARITY_META[grantedEntry.rarity].borderClass} ${
                      RARITY_META[grantedEntry.rarity].textClass
                    }`}
                  >
                    {RARITY_META[grantedEntry.rarity].label} · {CATEGORY_LABELS[grantedEntry.category]}
                  </span>
                </div>

                <div className="flex items-center gap-3 rounded-xl bg-slate-950/80 border border-white/10 p-2.5 text-left">
                  <div className="w-14 h-14 rounded-xl bg-slate-900 border border-white/10 flex items-center justify-center shrink-0">
                    <EquipmentEntryVisual entry={grantedEntry} size="lg" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-black text-sm text-white truncate">
                      {grantedEntry.name}
                    </div>
                    <div className="font-display font-bold text-[10.5px] text-sky-300 tabular-nums mt-0.5">
                      {getEntryStatsSummary(grantedEntry)}
                    </div>
                    {claimedOutcome.isDuplicate ? (
                      <div className="mt-1 inline-flex items-center gap-1 text-[10.5px] font-bold text-cyan-200">
                        <UpgradeTicketIcon className="w-4 h-4 shrink-0" />
                        <span>所持済み→強化チケット +{claimedOutcome.ticketsAwarded}枚</span>
                      </div>
                    ) : (
                      <div className="mt-1 text-[10.5px] font-black text-emerald-300">
                        NEW! 新規装備を獲得！
                      </div>
                    )}
                  </div>
                </div>

                {!claimedOutcome.isDuplicate && onEquipObtained && (
                  <button
                    type="button"
                    disabled={equippedDone}
                    onClick={() => {
                      soundFx.playEquip();
                      onEquipObtained(grantedEntry);
                      setEquippedDone(true);
                    }}
                    className={`w-full min-h-[38px] rounded-xl font-black text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      equippedDone
                        ? 'bg-emerald-900/70 border border-emerald-400/60 text-emerald-200'
                        : 'bg-gradient-to-b from-sky-400 to-blue-600 hover:from-sky-300 hover:to-blue-500 text-white shadow-[0_3px_0_#1E3A8A]'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5 shrink-0" />
                    <span>{equippedDone ? '装備しました！' : 'すぐ装備する'}</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="rounded-2xl bg-gradient-to-r from-emerald-500/25 via-teal-500/20 to-amber-500/20 border border-emerald-400/75 p-4 text-center space-y-2 animate-result-zoom">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-300/60 text-[11px] font-black text-emerald-200">
                  <Check className="w-3.5 h-3.5" />
                  <span>DAY {claimedReward.day} 受取完了</span>
                </div>
                <div className="flex items-center justify-center gap-2 py-1">
                  {claimedReward.coins > 0 && <CoinIcon className="w-9 h-9" />}
                  {claimedReward.rubies > 0 && <RubyIcon className="w-9 h-9" />}
                </div>
                <div className="font-display font-black text-lg text-amber-200">
                  {claimedReward.label} をゲット！
                </div>
                <p className="text-[11px] text-slate-300">
                  明日またログインすると次の日の報酬が受け取れます。
                </p>
              </div>
            )
          ) : (
            <p className="text-[11px] font-bold text-amber-100/90 text-center">
              毎日ログインで豪華報酬！3日目はノーマル・7日目はレア装備！
            </p>
          )}

          {/* 7-Day Grid */}
          <div className="grid grid-cols-4 gap-1.5">
            {daysOneToSix.map((item, idx) => {
              const isClaimed = claimedReward
                ? idx < claimedReward.day
                : idx < currentStep;
              const isToday = !claimedReward && idx === currentStep;
              const isJustClaimed = claimedReward?.day === item.day;

              return (
                <div
                  key={item.day}
                  className={`rounded-xl p-1.5 min-h-[78px] border flex flex-col items-center justify-between text-center transition-all ${
                    isJustClaimed
                      ? 'bg-gradient-to-b from-emerald-600/40 to-[#061216] border-2 border-emerald-300 shadow-[0_0_16px_rgba(16,185,129,0.45)]'
                      : isClaimed
                      ? 'bg-gradient-to-b from-emerald-950/75 to-[#061216] border-emerald-400/70 opacity-80'
                      : isToday
                      ? 'bg-gradient-to-b from-amber-500/35 via-amber-900/45 to-[#090F1E] border-2 border-amber-300 shadow-[0_0_16px_rgba(251,191,36,0.5)]'
                      : 'bg-slate-900/90 border-slate-700/80'
                  }`}
                >
                  <div className="w-full flex items-center justify-between px-0.5">
                    <span
                      className={`font-display font-black italic text-[10px] ${
                        isJustClaimed || isClaimed
                          ? 'text-emerald-300'
                          : isToday
                          ? 'text-amber-200'
                          : 'text-slate-300'
                      }`}
                    >
                      DAY{item.day}
                    </span>
                    {(isClaimed || isJustClaimed) && (
                      <span className="w-3.5 h-3.5 rounded-full bg-emerald-400 text-slate-950 flex items-center justify-center">
                        <Check className="w-2.5 h-2.5 stroke-[3.5]" />
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-center">
                    {item.coins > 0 && <CoinIcon className="w-6 h-6" />}
                    {item.rubies > 0 && <RubyIcon className="w-6 h-6" />}
                    {item.rewardRarity && (
                      <EquipmentGiftBadge rarity={item.rewardRarity} size="sm" />
                    )}
                  </div>

                  <div className="font-display font-black text-[9.5px] text-white leading-tight tabular-nums whitespace-nowrap">
                    {item.label}
                  </div>
                </div>
              );
            })}

            {daySeven && (() => {
              const isClaimed = claimedReward
                ? daySeven.day <= claimedReward.day
                : false;
              const isToday = !claimedReward && currentStep === 6;
              const isJustClaimed = claimedReward?.day === daySeven.day;

              return (
                <div
                  className={`col-span-2 rounded-xl px-2.5 py-2 min-h-[78px] border-2 flex items-center justify-between gap-1.5 ${
                    isJustClaimed
                      ? 'bg-gradient-to-r from-emerald-600/35 to-slate-950 border-emerald-300 shadow-[0_0_18px_rgba(16,185,129,0.45)]'
                      : isToday
                      ? 'bg-gradient-to-r from-sky-500/35 via-indigo-900/65 to-amber-600/35 border-amber-300 shadow-[0_0_18px_rgba(251,191,36,0.5)]'
                      : 'bg-gradient-to-r from-[#0C2144] via-[#1C1647] to-[#2A1038] border-sky-400/75'
                  }`}
                >
                  <div className="flex flex-col justify-between h-full min-w-0">
                    <div className="flex items-center gap-1">
                      <span className="font-display font-black italic text-xs text-amber-300">
                        DAY{daySeven.day}
                      </span>
                      {(isClaimed || isJustClaimed) && (
                        <span className="w-3.5 h-3.5 rounded-full bg-emerald-400 text-slate-950 flex items-center justify-center">
                          <Check className="w-2.5 h-2.5 stroke-[3.5]" />
                        </span>
                      )}
                    </div>
                    <div>
                      <div className="font-display font-black text-[11px] text-white leading-tight whitespace-nowrap">
                        {daySeven.label}
                      </div>
                      <div className="text-[8.5px] font-bold text-sky-200/85 leading-tight">
                        ボール or 装備
                      </div>
                    </div>
                  </div>
                  <div className="shrink-0">
                    <EquipmentGiftBadge rarity="RARE" size="lg" />
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Primary Action */}
          {claimedOutcome ? (
            <button
              type="button"
              onClick={() => {
                soundFx.playTap();
                onClose();
              }}
              className="w-full min-h-[46px] px-4 rounded-2xl bg-gradient-to-b from-emerald-400 to-teal-600 hover:from-emerald-300 hover:to-teal-500 text-slate-950 font-black text-sm shadow-[0_4px_0_#065F46] cursor-pointer"
            >
              OK
            </button>
          ) : (
            <button
              type="button"
              onClick={handleClaim}
              className="w-full min-h-[48px] px-4 rounded-2xl bg-gradient-to-b from-amber-300 via-amber-400 to-amber-600 hover:from-amber-200 hover:to-amber-500 text-slate-950 font-black text-sm border border-amber-100/85 shadow-[0_4px_0_#92400E,0_0_20px_rgba(251,191,36,0.48)] active:translate-y-[2px] flex items-center justify-center gap-2 cursor-pointer transition-all"
            >
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>DAY {currentStep + 1} の報酬を受け取る！</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

