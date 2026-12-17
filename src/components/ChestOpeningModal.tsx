import React, { useEffect, useRef, useState } from 'react';
import { Check, PlayCircle, Sparkles, Trophy, Tv } from 'lucide-react';
import { soundFx } from '../audio/soundFx';
import {
  RARITY_META,
  getEffectiveBallStats,
  getEffectiveGearStats,
  getLevelFrameTheme,
} from '../data/progression';
import { ChestOpenResult, ChestTypeId } from '../types/game';
import {
  CATEGORY_LABELS,
  ChestArtwork,
  EquipmentEntryVisual,
  UpgradeTicketIcon,
} from './GearVisuals';

interface ChestOpeningModalProps {
  chestId: ChestTypeId;
  mode: 'AD_WATCH' | 'OPEN_RESULT';
  result: ChestOpenResult | null;
  adRewardTitle?: string;
  onAdCompleted?: () => ChestOpenResult | null;
  onEquipObtained?: (result: ChestOpenResult) => void;
  onClose: () => void;
}

export const ChestOpeningModal: React.FC<ChestOpeningModalProps> = ({
  chestId,
  mode,
  result,
  adRewardTitle,
  onAdCompleted,
  onEquipObtained,
  onClose,
}) => {
  const [stage, setStage] = useState<'ad' | 'ad_error' | 'shaking' | 'burst' | 'revealed'>(
    mode === 'AD_WATCH' ? 'ad' : 'shaking'
  );
  const [adSecondsLeft, setAdSecondsLeft] = useState<number>(4);
  const [activeResult, setActiveResult] = useState<ChestOpenResult | null>(result);
  const [equippedDone, setEquippedDone] = useState<boolean>(false);
  const adClaimedRef = useRef<boolean>(false);

  useEffect(() => {
    setActiveResult(result);
    setEquippedDone(false);
    adClaimedRef.current = false;
    setAdSecondsLeft(4);
    setStage(mode === 'AD_WATCH' ? 'ad' : 'shaking');
  }, [mode, result, chestId]);

  // Rewarded Ad 4-second countdown
  useEffect(() => {
    if (stage !== 'ad' || adSecondsLeft <= 0) return;
    const t = window.setTimeout(() => {
      setAdSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearTimeout(t);
  }, [stage, adSecondsLeft]);

  // Animated Chest Opening Sequence: shaking -> burst -> revealed
  useEffect(() => {
    if (!activeResult) return;
    if (stage === 'shaking') {
      soundFx.playChestShake();
      const t1 = window.setTimeout(() => {
        setStage('burst');
      }, 780);
      return () => window.clearTimeout(t1);
    }
    if (stage === 'burst') {
      soundFx.playChestReveal(activeResult.entry.rarity);
      if (activeResult.isDuplicate) {
        window.setTimeout(() => soundFx.playTicketConvert(), 240);
      }
      const t2 = window.setTimeout(() => {
        setStage('revealed');
      }, 380);
      return () => window.clearTimeout(t2);
    }
  }, [stage, activeResult]);

  const handleCompleteAdAndOpen = () => {
    if (adSecondsLeft > 0 || adClaimedRef.current) return;
    adClaimedRef.current = true;
    try {
      const opened = onAdCompleted?.();
      if (!opened) {
        setStage('ad_error');
        return;
      }
      setActiveResult(opened);
      setStage('shaking');
    } catch {
      setStage('ad_error');
    }
  };

  const handleSkipAnimation = () => {
    if (!activeResult) return;
    soundFx.playChestReveal(activeResult.entry.rarity);
    setStage('revealed');
  };

  const chestTitle =
    chestId === 'gold'
      ? 'ゴールド宝箱'
      : chestId === 'silver'
      ? 'シルバー宝箱'
      : 'ノーマル宝箱';

  const frameTheme = getLevelFrameTheme(activeResult?.newLevel ?? 1);
  const rarityMeta = activeResult ? RARITY_META[activeResult.entry.rarity] : RARITY_META.COMMON;

  const statsSummary = (() => {
    if (!activeResult) return '';
    const lv = activeResult.newLevel || 1;
    if (activeResult.entry.ball) {
      const s = getEffectiveBallStats(activeResult.entry.ball, lv);
      return `PWR +${s.powerBonus} · CRV +${s.curveBonus} · SPD +${s.speedBonus}`;
    }
    if (activeResult.entry.gear) {
      const s = getEffectiveGearStats(activeResult.entry.gear, lv);
      const parts: string[] = [];
      if (s.powerBonus > 0) parts.push(`PWR +${s.powerBonus}`);
      if (s.curveBonus > 0) parts.push(`CRV +${s.curveBonus}`);
      if (s.speedBonus > 0) parts.push(`SPD +${s.speedBonus}`);
      return parts.join(' · ') || 'BONUS +0';
    }
    return '';
  })();

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-3xl bg-gradient-to-b from-[#0E1833] via-[#091024] to-[#050814] border-2 border-slate-700/90 text-white p-5 shadow-[0_24px_70px_rgba(0,0,0,0.85)] relative overflow-hidden">
        {/* Stage 1: Rewarded Ad Flow */}
        {stage === 'ad' && (
          <div className="space-y-4 text-center">
            <div className="flex items-center justify-between text-[10px] font-display font-bold tracking-widest text-slate-400 uppercase">
              <span>SPONSORED AD</span>
              <span className="text-amber-300 tabular-nums">
                {adSecondsLeft > 0 ? `あと ${adSecondsLeft}秒` : 'REWARD READY'}
              </span>
            </div>

            <div
              className={`rounded-2xl bg-gradient-to-br p-5 space-y-3 border ${
                chestId === 'silver'
                  ? 'from-slate-800/85 via-slate-900 to-purple-950/75 border-slate-300/40'
                  : 'from-amber-950/80 via-slate-900 to-indigo-950/80 border-amber-400/35'
              }`}
            >
              <div className="w-16 h-16 mx-auto flex items-center justify-center">
                <ChestArtwork chestId={chestId} className="w-16 h-14" />
              </div>
              <div
                className={`font-display font-black text-base tracking-wide ${
                  chestId === 'silver' ? 'text-purple-200' : 'text-amber-300'
                }`}
              >
                {adRewardTitle ??
                  (chestId === 'silver'
                    ? 'SILVER CHEST SPONSORED REWARD'
                    : 'GOLD CHEST SPONSORED REWARD')}
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                広告の視聴を最後まで完了すると「{chestTitle}」を1回開封できます。途中キャンセルでは報酬は付与されません。
              </p>

              <div className="h-2 rounded-full bg-slate-800 overflow-hidden mt-2">
                <div
                  className={`h-full transition-all duration-700 ${
                    chestId === 'silver'
                      ? 'bg-gradient-to-r from-purple-400 to-cyan-400'
                      : 'bg-gradient-to-r from-amber-400 to-emerald-400'
                  }`}
                  style={{ width: `${((4 - adSecondsLeft) / 4) * 100}%` }}
                />
              </div>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                disabled={adSecondsLeft > 0}
                onClick={handleCompleteAdAndOpen}
                className={`w-full min-h-[48px] rounded-2xl disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500 font-black text-sm disabled:shadow-none flex items-center justify-center gap-2 cursor-pointer ${
                  chestId === 'silver'
                    ? 'bg-gradient-to-b from-purple-300 via-fuchsia-400 to-purple-600 hover:from-purple-200 hover:to-purple-500 text-slate-950 shadow-[0_4px_0_#581C87]'
                    : 'bg-gradient-to-b from-amber-300 via-amber-400 to-amber-600 hover:from-amber-200 hover:to-amber-500 text-slate-950 shadow-[0_4px_0_#92400E]'
                }`}
              >
                {adSecondsLeft > 0 ? (
                  <>
                    <PlayCircle className="w-4 h-4" />
                    <span className="tabular-nums">開封まであと {adSecondsLeft}秒...</span>
                  </>
                ) : (
                  <>
                    <Tv className="w-4 h-4" />
                    <span>視聴完了 · {chestTitle}を開封する！</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  soundFx.playTap();
                  onClose();
                }}
                className="w-full min-h-[40px] rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300 cursor-pointer"
              >
                キャンセル（報酬なし）
              </button>
            </div>
          </div>
        )}

        {/* Ad Error Guard */}
        {stage === 'ad_error' && (
          <div className="space-y-4 text-center py-2">
            <div className="text-base font-black text-rose-300">
              広告報酬の取得に失敗しました
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              通信状態を確認のうえ、もう一度お試しください。アイテムは付与されていません。
            </p>
            <button
              type="button"
              onClick={onClose}
              className="w-full min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 text-sm font-bold text-white cursor-pointer"
            >
              閉じる
            </button>
          </div>
        )}

        {/* Stage 2 & 3: Chest Shake & Light Burst */}
        {(stage === 'shaking' || stage === 'burst') && activeResult && (
          <div className="py-8 flex flex-col items-center justify-center text-center space-y-5 relative">
            <div
              className="pointer-events-none absolute inset-0 flex items-center justify-center"
              aria-hidden="true"
            >
              <div
                className={`w-56 h-56 rounded-full blur-2xl ${
                  stage === 'burst' ? 'animate-chest-flash' : 'opacity-30'
                }`}
                style={{
                  background: `radial-gradient(circle, ${rarityMeta.glowHex} 0%, transparent 70%)`,
                }}
              />
            </div>

            <div className="relative z-10 text-xs font-display font-black tracking-[0.2em] text-amber-300 uppercase">
              {chestTitle} OPENING...
            </div>

            <div
              className={`relative z-10 py-2 ${
                stage === 'shaking' ? 'animate-chest-wobble' : 'scale-125 opacity-0 transition-all duration-300'
              }`}
            >
              <ChestArtwork chestId={chestId} className="w-28 h-24" />
            </div>

            <button
              type="button"
              onClick={handleSkipAnimation}
              className="relative z-10 min-h-[36px] px-4 rounded-xl bg-slate-800/80 hover:bg-slate-700 border border-slate-600/70 text-xs font-bold text-slate-200 cursor-pointer"
            >
              スキップ
            </button>
          </div>
        )}

        {/* Stage 4: Revealed Item or Duplicate Ticket Conversion */}
        {stage === 'revealed' && activeResult && (
          <div className="space-y-4 text-center relative">
            {/* Ambient Glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-16 left-1/2 -translate-x-1/2 w-64 h-44 rounded-full blur-2xl opacity-35"
              style={{
                background: `radial-gradient(circle, ${rarityMeta.glowHex} 0%, transparent 72%)`,
              }}
            />

            <div className="relative z-10 flex items-center justify-between gap-2">
              <div className="text-left">
                <div className="font-display text-[10px] font-black tracking-[0.18em] text-slate-400 uppercase flex items-center gap-1.5">
                  {activeResult.source === 'TOURNAMENT_WIN' && (
                    <Trophy className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  )}
                  <span>
                    {activeResult.source === 'TOURNAMENT_WIN'
                      ? '優勝報酬 · ゴールド宝箱'
                      : chestTitle}
                  </span>
                </div>
                <div className={`font-display font-black text-xs tracking-wider ${rarityMeta.textClass}`}>
                  {rarityMeta.shortLabel} · {CATEGORY_LABELS[activeResult.entry.category]}
                </div>
              </div>
            </div>

            {/* Status Banner: NEW or Duplicate Ticket Conversion */}
            <div className="relative z-10 animate-result-zoom">
              {!activeResult.isDuplicate ? (
                <div className="rounded-2xl bg-gradient-to-r from-emerald-500/25 via-sky-500/20 to-amber-500/25 border border-emerald-400/65 px-3 py-2 flex items-center justify-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
                  <span className="font-display font-black text-sm tracking-wider text-emerald-200">
                    NEW! 新規装備を獲得！
                  </span>
                </div>
              ) : (
                <div className="rounded-2xl bg-gradient-to-r from-sky-500/25 via-indigo-500/25 to-purple-500/25 border border-cyan-400/70 px-3 py-2.5 space-y-1">
                  <div className="text-[11px] font-bold text-cyan-200">
                    所持済みの装備を強化チケットへ自動変換！
                  </div>
                  <div className="flex items-center justify-center gap-2">
                    <UpgradeTicketIcon className="w-6 h-6 shrink-0" />
                    <span className="font-display font-black text-base text-white tabular-nums">
                      強化チケット {activeResult.ticketsAwarded}枚獲得！
                    </span>
                  </div>
                  <div className="text-[10.5px] font-bold text-slate-300 tabular-nums">
                    現在の所持チケット合計：{activeResult.totalTicketsAfter}枚
                  </div>
                </div>
              )}
            </div>

            {/* Equipment Reveal Card */}
            <div
              className={`relative z-10 rounded-3xl bg-gradient-to-b ${frameTheme.bgClass} border-2 ${frameTheme.borderClass} ${frameTheme.glowClass} p-4 space-y-2.5 animate-level-up`}
            >
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className={`${rarityMeta.textClass} font-display tracking-wider`}>
                  {rarityMeta.label}（{rarityMeta.shortLabel}）
                </span>
                <span
                  className={`px-2 py-0.5 rounded-md border font-display font-black text-[10px] tabular-nums ${frameTheme.badgeClass}`}
                >
                  Lv.{activeResult.newLevel}
                </span>
              </div>

              <div className="w-24 h-24 mx-auto rounded-2xl bg-slate-950/75 border border-white/10 flex items-center justify-center">
                <EquipmentEntryVisual entry={activeResult.entry} size="xl" />
              </div>

              <div>
                <h3 className="text-lg font-black text-white leading-tight">
                  {activeResult.entry.name}
                </h3>
                <div className="font-display font-black text-xs text-sky-300 tabular-nums mt-1">
                  {statsSummary}
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed mt-1.5">
                  {activeResult.entry.description}
                </p>
              </div>
            </div>

            {/* Footer Action Buttons */}
            <div className="relative z-10 flex items-center gap-2 pt-1">
              {!activeResult.isDuplicate && onEquipObtained && (
                <button
                  type="button"
                  disabled={equippedDone}
                  onClick={() => {
                    soundFx.playEquip();
                    onEquipObtained(activeResult);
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
                className="flex-1 min-h-[46px] px-4 rounded-2xl bg-gradient-to-b from-amber-300 to-amber-500 hover:from-amber-200 hover:to-amber-400 text-slate-950 font-black text-sm shadow-[0_3px_0_#92400E] cursor-pointer"
              >
                OK
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
