import React, { useState } from 'react';
import { Check, Gift, Heart, Sparkles } from 'lucide-react';
import { soundFx } from '../audio/soundFx';
import { WELCOME_GIFT_RUBIES, RARITY_META, getEffectiveBallStats, getEffectiveGearStats } from '../data/progression';
import { UnifiedEquipmentEntry } from '../types/game';
import { CATEGORY_LABELS, EquipmentEntryVisual } from './GearVisuals';

const RubyGemIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 24 24" className={`${className} shrink-0`} aria-hidden="true">
    <polygon points="7,3 17,3 22,9 12,21 2,9" fill="#EC4899" stroke="#FBCFE8" strokeWidth="1.5" />
    <polygon points="7,3 17,3 15,9 9,9" fill="#F9A8D4" opacity="0.7" />
    <polygon points="9,9 15,9 12,21" fill="#BE185D" opacity="0.75" />
  </svg>
);

export interface WelcomeGiftOutcome {
  entry: UnifiedEquipmentEntry;
  isDuplicate: boolean;
  ticketsAwarded: number;
  rubiesAwarded: number;
}

interface WelcomeGiftModalProps {
  onClaim: () => WelcomeGiftOutcome;
  onEquipObtained?: (entry: UnifiedEquipmentEntry) => void;
  onClose: () => void;
}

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

export const WelcomeGiftModal: React.FC<WelcomeGiftModalProps> = ({
  onClaim,
  onEquipObtained,
  onClose,
}) => {
  const [outcome, setOutcome] = useState<WelcomeGiftOutcome | null>(null);
  const [equippedDone, setEquippedDone] = useState<boolean>(false);

  const handleOpenGift = () => {
    const res = onClaim();
    soundFx.playChestReveal(res.entry.rarity);
    setOutcome(res);
    setEquippedDone(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-3xl bg-gradient-to-b from-[#2A1138] via-[#0F1735] to-[#050814] border-2 border-fuchsia-300/85 text-white shadow-[0_24px_75px_rgba(0,0,0,0.9),0_0_40px_rgba(232,121,249,0.38)] overflow-hidden relative">
        {/* Decorative Celebration Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 left-1/2 -translate-x-1/2 w-72 h-44 rounded-full blur-2xl opacity-35"
          style={{
            background:
              'radial-gradient(circle, rgba(251,191,36,0.7) 0%, rgba(236,72,153,0.4) 55%, transparent 75%)',
          }}
        />

        {/* Header */}
        <div className="relative z-10 px-4 py-3 bg-gradient-to-r from-fuchsia-500/30 via-amber-500/20 to-slate-950 border-b border-fuchsia-300/35 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400/30 to-fuchsia-500/30 border border-amber-300/70 flex items-center justify-center shrink-0">
              <Gift className="w-5 h-5 text-amber-300" />
            </div>
            <div className="min-w-0">
              <div className="font-display font-black text-[10px] tracking-[0.18em] text-amber-300 uppercase">
                WELCOME GIFT · 初回プレイ特典
              </div>
              <h2 className="text-sm font-black text-white leading-tight truncate">
                初回プレイ特典プレゼント！
              </h2>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="relative z-10 p-4 space-y-4 text-center">
          {!outcome ? (
            <>
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-fuchsia-500/20 border border-fuchsia-300/60 text-[11px] font-black text-fuchsia-200">
                  <Heart className="w-3.5 h-3.5 fill-pink-400 text-pink-300" />
                  <span>SPECIAL PRESENT</span>
                </div>
                <h3 className="text-lg font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-white to-pink-200 leading-snug">
                  BowlingBattleStadium へようこそ！
                </h3>
                <p className="text-xs text-slate-200 leading-relaxed">
                  遊んでくれてありがとうございます！
                  <br />
                  感謝を込めて、最初の試合から使える
                  <span className="font-black text-amber-300"> 装備 </span>
                  1つと
                  <span className="font-black text-pink-300"> {WELCOME_GIFT_RUBIES}ルビー </span>
                  をプレゼントします！
                </p>
              </div>

              {/* Festive Gift Box & Ruby Emblem */}
              <div className="py-2 flex items-center justify-center gap-3">
                <div className="relative w-24 h-24 rounded-3xl bg-gradient-to-b from-amber-400/25 via-fuchsia-500/20 to-slate-900 border-2 border-amber-300/80 shadow-[0_0_24px_rgba(251,191,36,0.35)] flex flex-col items-center justify-center gap-1 animate-pulse">
                  <Gift className="w-10 h-10 text-amber-300 drop-shadow-[0_0_12px_rgba(251,191,36,0.7)]" />
                  <span className="font-display font-black text-[9.5px] tracking-widest text-amber-200">
                    NORMAL GEAR
                  </span>
                </div>
                <span className="font-display font-black text-lg text-white/75">+</span>
                <div className="relative w-24 h-24 rounded-3xl bg-gradient-to-b from-pink-500/25 via-fuchsia-600/20 to-slate-900 border-2 border-pink-300/80 shadow-[0_0_24px_rgba(236,72,153,0.38)] flex flex-col items-center justify-center gap-1 animate-pulse">
                  <RubyGemIcon className="w-10 h-10 drop-shadow-[0_0_12px_rgba(236,72,153,0.7)]" />
                  <span className="font-display font-black text-xs text-pink-200 tabular-nums">
                    +{WELCOME_GIFT_RUBIES} ルビー
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleOpenGift}
                className="w-full min-h-[50px] px-4 rounded-2xl bg-gradient-to-b from-amber-300 via-amber-400 to-amber-600 hover:from-amber-200 hover:to-amber-500 text-slate-950 font-black text-sm border border-amber-100/85 shadow-[0_4px_0_#92400E,0_0_24px_rgba(251,191,36,0.55)] active:translate-y-[2px] flex items-center justify-center gap-2 cursor-pointer transition-all"
              >
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>特典を受け取る！</span>
              </button>
            </>
          ) : (
            <>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-300/70 text-[11px] font-black text-emerald-200 animate-result-zoom">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>初回プレイ特典を獲得！</span>
              </div>

              {/* Bonus Rubies Banner */}
              <div className="rounded-2xl bg-gradient-to-r from-pink-500/25 via-fuchsia-500/20 to-pink-500/25 border border-pink-300/75 px-3.5 py-2.5 flex items-center justify-center gap-2.5 shadow-[0_0_18px_rgba(236,72,153,0.3)] animate-result-zoom">
                <RubyGemIcon className="w-7 h-7" />
                <div className="text-left">
                  <div className="text-[10px] font-bold text-pink-200 leading-tight">
                    初回ログインボーナス
                  </div>
                  <div className="font-display font-black text-base text-white leading-tight tabular-nums">
                    +{outcome.rubiesAwarded} ルビー獲得！
                  </div>
                </div>
              </div>

              <div className="rounded-3xl bg-gradient-to-b from-slate-800/85 via-slate-900/95 to-slate-950 border-2 border-amber-300/80 shadow-[0_0_24px_rgba(251,191,36,0.3)] p-4 space-y-2.5 animate-level-up">
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span className={RARITY_META[outcome.entry.rarity].textClass}>
                    {RARITY_META[outcome.entry.rarity].label}（{RARITY_META[outcome.entry.rarity].shortLabel}）
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-slate-800 border border-slate-500/70 font-display font-black text-[10px] text-slate-100">
                    {CATEGORY_LABELS[outcome.entry.category]}
                  </span>
                </div>

                <div className="w-24 h-24 mx-auto rounded-2xl bg-slate-950/80 border border-white/10 flex items-center justify-center">
                  <EquipmentEntryVisual entry={outcome.entry} size="xl" />
                </div>

                <div>
                  <h3 className="text-lg font-black text-white leading-tight">
                    {outcome.entry.name}
                  </h3>
                  <div className="font-display font-black text-xs text-sky-300 tabular-nums mt-1">
                    {getEntryStatsSummary(outcome.entry)}
                  </div>
                  <p className="text-[11px] text-slate-300 leading-relaxed mt-1.5">
                    {outcome.entry.description}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                {!outcome.isDuplicate && onEquipObtained && (
                  <button
                    type="button"
                    disabled={equippedDone}
                    onClick={() => {
                      soundFx.playEquip();
                      onEquipObtained(outcome.entry);
                      setEquippedDone(true);
                    }}
                    className={`flex-1 min-h-[46px] px-3 rounded-2xl font-black text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      equippedDone
                        ? 'bg-emerald-900/70 border border-emerald-400/60 text-emerald-200'
                        : 'bg-gradient-to-b from-sky-400 to-blue-600 hover:from-sky-300 hover:to-blue-500 text-white shadow-[0_3px_0_#1E3A8A]'
                    }`}
                  >
                    <Check className="w-4 h-4 shrink-0" />
                    <span>{equippedDone ? '装備しました！' : 'すぐ装備する'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    soundFx.playTap();
                    onClose();
                  }}
                  className="flex-1 min-h-[46px] px-4 rounded-2xl bg-gradient-to-b from-emerald-400 to-teal-600 hover:from-emerald-300 hover:to-teal-500 text-slate-950 font-black text-sm shadow-[0_3px_0_#065F46] cursor-pointer"
                >
                  ホームへ進む
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
