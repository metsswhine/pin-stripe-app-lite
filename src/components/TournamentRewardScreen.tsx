import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Check, Minus, Plus, Sparkles, Trophy, UserPlus } from 'lucide-react';
import {
  canUpgradeRank,
  getTournamentMatchMeta,
  rankToStep,
  stepToRank,
  upgradeRank,
} from '../data/tournament';
import { soundFx } from '../audio/soundFx';
import { preloadPinCutouts, useCutoutImage } from '../utils/chromaKey';
import { OpponentTeam, PinProfile, Rank, TournamentState } from '../types/game';
import { RankBadge } from './RankBadge';

interface TournamentRewardScreenProps {
  tournament: TournamentState;
  defeatedTeam: OpponentTeam;
  onConfirmRewards: (payload: {
    nextCustomPin: PinProfile;
    recruitedPin: PinProfile;
  }) => void;
}

const STAT_META: {
  key: 'size' | 'weight' | 'stability';
  label: string;
  desc: string;
}[] = [
  { key: 'size', label: 'SIZE', desc: '当たり判定の大きさ・壁性能' },
  { key: 'weight', label: 'WEIGHT', desc: '吹っ飛びにくさ・重さ' },
  { key: 'stability', label: 'STABILITY', desc: '倒れにくさ・衝撃吸収' },
];

const RecruitPinCard: React.FC<{
  pin: PinProfile;
  selected: boolean;
  onSelect: () => void;
}> = ({ pin, selected, onSelect }) => {
  const cutoutUrl = useCutoutImage(pin.imageUrl, pin.imageChroma ?? 'blue');

  return (
    <button
      type="button"
      onClick={() => {
        soundFx.playTap();
        onSelect();
      }}
      className={`text-left rounded-2xl p-2.5 border transition-all flex items-center gap-2.5 cursor-pointer ${
        selected
          ? 'bg-emerald-500/20 border-emerald-400 ring-2 ring-emerald-400/60 shadow-md'
          : 'bg-slate-950/75 border-slate-800 hover:border-slate-600'
      }`}
    >
      <div className="w-11 h-14 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center p-1 shrink-0 relative">
        {pin.imageUrl && (
          <img
            src={cutoutUrl ?? pin.imageUrl}
            alt={pin.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-contain"
          />
        )}
        {selected && (
          <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-md bg-emerald-400 text-slate-950 flex items-center justify-center shadow">
            <Check className="w-3.5 h-3.5 stroke-[3]" />
          </span>
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1">
          <span className="font-display font-black text-[11px] text-slate-400 tabular-nums">
            #{pin.number}
          </span>
          <span className="text-xs font-bold text-white truncate">{pin.name}</span>
        </div>
        <div className="text-[10px] text-slate-400 truncate">{pin.role}</div>
        <div className="flex items-center gap-1 mt-1">
          <RankBadge rank={pin.size} size="sm" />
          <RankBadge rank={pin.weight} size="sm" />
          <RankBadge rank={pin.stability} size="sm" />
        </div>
      </div>
    </button>
  );
};

export const TournamentRewardScreen: React.FC<TournamentRewardScreenProps> = ({
  tournament,
  defeatedTeam,
  onConfirmRewards,
}) => {
  const [delta, setDelta] = useState<{ size: number; weight: number; stability: number }>({
    size: 0,
    weight: 0,
    stability: 0,
  });
  const [selectedRecruitId, setSelectedRecruitId] = useState<string | null>(
    defeatedTeam.pins[0]?.id ?? null
  );

  // Preload cutouts for defeated team pins
  useEffect(() => {
    const byMode = new Map<string, Set<string>>();
    for (const pin of defeatedTeam.pins) {
      if (!pin.imageUrl) continue;
      const mode = pin.imageChroma ?? 'blue';
      if (!byMode.has(mode)) byMode.set(mode, new Set());
      byMode.get(mode)!.add(pin.imageUrl);
    }
    byMode.forEach((urls, mode) => {
      preloadPinCutouts(Array.from(urls), mode as NonNullable<PinProfile['imageChroma']>).catch(
        () => {}
      );
    });
  }, [defeatedTeam]);

  const spentTotal = delta.size + delta.weight + delta.stability;
  const remainingPts = Math.max(0, tournament.upgradePoints - spentTotal);

  const previewPin = useMemo<PinProfile>(
    () => ({
      ...tournament.customPin,
      size: upgradeRank(tournament.customPin.size, delta.size),
      weight: upgradeRank(tournament.customPin.weight, delta.weight),
      stability: upgradeRank(tournament.customPin.stability, delta.stability),
    }),
    [tournament.customPin, delta]
  );

  const allStatsMaxed =
    !canUpgradeRank(previewPin.size) &&
    !canUpgradeRank(previewPin.weight) &&
    !canUpgradeRank(previewPin.stability);

  const playerCutout = useCutoutImage(
    tournament.customPin.imageUrl,
    tournament.customPin.imageChroma ?? 'blue'
  );

  const selectedRecruit = useMemo(
    () => defeatedTeam.pins.find((p) => p.id === selectedRecruitId) ?? null,
    [defeatedTeam.pins, selectedRecruitId]
  );

  const canConfirm = (remainingPts === 0 || allStatsMaxed) && selectedRecruit !== null;

  const adjustStat = (key: 'size' | 'weight' | 'stability', change: 1 | -1) => {
    if (change === 1) {
      if (remainingPts <= 0) return;
      const currentRank: Rank = previewPin[key];
      if (!canUpgradeRank(currentRank)) return;
      soundFx.playStatUpgrade();
      setDelta((prev) => ({ ...prev, [key]: prev[key] + 1 }));
    } else {
      if (delta[key] <= 0) return;
      soundFx.playTap();
      setDelta((prev) => ({ ...prev, [key]: prev[key] - 1 }));
    }
  };

  const handleConfirm = () => {
    if (!canConfirm || !selectedRecruit) return;
    soundFx.playDraftRecruit();
    const recruitedPin: PinProfile = {
      ...selectedRecruit,
      id: `recruit_${defeatedTeam.id}_${selectedRecruit.id}_${Date.now()}`,
      role: `${defeatedTeam.name} 移籍`,
    };
    onConfirmRewards({
      nextCustomPin: previewPin,
      recruitedPin,
    });
  };

  const currentMeta = getTournamentMatchMeta(tournament.currentMatch);
  const nextMeta = getTournamentMatchMeta(tournament.currentMatch + 1);
  const isSemiFinalWin = tournament.currentMatch === 4;
  const isFinalWin = tournament.currentMatch === 5;

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#090F1D] text-white max-w-md mx-auto">
      <header className="px-4 py-3 bg-gradient-to-r from-amber-500/20 via-slate-950 to-slate-950 border-b border-amber-400/35 shrink-0">
        <div className="flex items-center gap-2">
          <Trophy className="w-5 h-5 text-amber-300 shrink-0" />
          <div>
            <div className="font-display text-[10px] font-black tracking-[0.18em] text-amber-300 uppercase">
              {currentMeta.eng} VICTORY REWARDS
            </div>
            <h1 className="text-base font-black text-white leading-tight">
              {isFinalWin
                ? '優勝特典：最終強化＆メンバースカウト'
                : '勝利特典：選手強化＆メンバースカウト'}
            </h1>
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
        {isSemiFinalWin && (
          <div className="rounded-2xl bg-gradient-to-r from-amber-500/20 via-fuchsia-500/15 to-slate-900 border border-amber-400/60 p-3 flex items-start gap-2.5">
            <Trophy className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
            <div className="text-xs leading-snug">
              <div className="font-black text-amber-300">
                Semi-Final 突破！選手保存条件を達成
              </div>
              <p className="text-slate-200 mt-0.5">
                「{tournament.playerName}」は決勝終了後に保存できるようになります。Finalでのさらなる強化もそのまま反映されます！
              </p>
            </div>
          </div>
        )}

        {isFinalWin && (
          <div className="rounded-2xl bg-gradient-to-r from-amber-500/25 via-yellow-500/15 to-slate-900 border border-amber-300/75 p-3 flex items-start gap-2.5">
            <Trophy className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
            <div className="text-xs leading-snug">
              <div className="font-black text-amber-200">
                WORLD PIN STRIKE CUP 優勝おめでとう！
              </div>
              <p className="text-slate-200 mt-0.5">
                優勝報酬「宝箱のカギ ×1（ゴールド宝箱・広告なし）」を付与しました！最後の強化＆スカウトを確定して優勝画面（宝箱開封）へ進もう！
              </p>
            </div>
          </div>
        )}

        {/* Reward 1: Upgrade Player Stats */}
        <section className="rounded-2xl bg-slate-900/95 border border-amber-400/35 p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
              <h2 className="text-sm font-black text-white">特典1 · マイプレイヤー強化</h2>
            </div>
            <div className="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 font-display font-black text-xs tabular-nums">
              残り {remainingPts} PT
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl bg-slate-950/75 border border-slate-800 p-2.5">
            <div className="w-12 h-14 rounded-lg bg-slate-900 border border-slate-700 flex items-center justify-center p-1 shrink-0">
              {tournament.customPin.imageUrl && (
                <img
                  src={playerCutout ?? tournament.customPin.imageUrl}
                  alt={tournament.playerName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain"
                />
              )}
            </div>
            <div className="min-w-0">
              <div className="font-bold text-sm text-white truncate">{tournament.playerName}</div>
              <div className="text-[11px] text-slate-400">
                勝利ボーナス +{tournament.upgradePoints}PT を能力に割り振ろう
              </div>
            </div>
          </div>

          <div className="space-y-2">
            {STAT_META.map(({ key, label, desc }) => {
              const baseRank = tournament.customPin[key];
              const nextRank = previewPin[key];
              const changed = nextRank !== baseRank;
              const stepNum = rankToStep(nextRank);
              const canInc = remainingPts > 0 && canUpgradeRank(nextRank);
              const canDec = delta[key] > 0;

              return (
                <div
                  key={key}
                  className="rounded-xl bg-slate-950/80 border border-slate-800 p-2.5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-display font-black text-xs text-sky-300">
                        {label}
                      </span>
                      <span className="text-[10px] text-slate-400 truncate">{desc}</span>
                    </div>

                    {/* Step Progress Bar F..S */}
                    <div className="flex items-center gap-1 mt-1.5" aria-hidden="true">
                      {[0, 1, 2, 3, 4, 5, 6].map((idx) => (
                        <span
                          key={idx}
                          className={`h-1.5 flex-1 rounded-[1px] ${
                            idx <= stepNum
                              ? changed
                                ? 'bg-amber-400'
                                : 'bg-sky-400'
                              : 'bg-slate-800'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <RankBadge rank={baseRank} size="sm" />
                    {changed && (
                      <>
                        <ArrowRight className="w-3 h-3 text-amber-300" />
                        <RankBadge rank={nextRank} size="sm" />
                      </>
                    )}
                    {!changed && (
                      <span className="text-[10px] font-display font-bold text-slate-600 w-7 text-center">
                        {stepToRank(stepNum)}
                      </span>
                    )}

                    <button
                      type="button"
                      disabled={!canDec}
                      onClick={() => adjustStat(key, -1)}
                      aria-label={`${label}を下げる`}
                      className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-35 flex items-center justify-center text-white cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={!canInc}
                      onClick={() => adjustStat(key, 1)}
                      aria-label={`${label}を上げる`}
                      className="w-8 h-8 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-35 flex items-center justify-center text-slate-950 cursor-pointer"
                    >
                      <Plus className="w-4 h-4 stroke-[2.5]" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Reward 2: Recruit 1 Pin from Defeated Opponent Team */}
        <section className="rounded-2xl bg-slate-900/95 border border-emerald-400/35 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <UserPlus className="w-4 h-4 text-emerald-400 shrink-0" />
              <h2 className="text-sm font-black text-white truncate">
                特典2 · {defeatedTeam.name} から1人スカウト
              </h2>
            </div>
          </div>
          <p className="text-[11px] text-slate-300 leading-snug">
            選んだ1体はベンチに加わります。次の試合前のフォーメーション画面でスタメン10本と入れ替えられます。
          </p>

          <div className="grid grid-cols-2 gap-2">
            {defeatedTeam.pins.map((pin) => (
              <RecruitPinCard
                key={pin.id}
                pin={pin}
                selected={selectedRecruitId === pin.id}
                onSelect={() => setSelectedRecruitId(pin.id)}
              />
            ))}
          </div>
        </section>
      </div>

      {/* Bottom Confirm CTA */}
      <div className="p-3.5 bg-slate-950 border-t border-slate-800 space-y-1.5 shrink-0">
        {!canConfirm && (
          <div className="text-center text-[11px] font-bold text-amber-300 tabular-nums">
            {remainingPts > 0 && !allStatsMaxed
              ? `強化ポイントを残り ${remainingPts} PT すべて割り振ってください`
              : '加入させる相手ピンを1体選んでください'}
          </div>
        )}
        <button
          type="button"
          disabled={!canConfirm}
          onClick={handleConfirm}
          className="w-full min-h-[52px] rounded-2xl bg-gradient-to-b from-emerald-400 to-emerald-600 hover:from-emerald-300 hover:to-emerald-500 disabled:opacity-40 border-t border-white/35 text-slate-950 font-black text-base shadow-[0_5px_0_#065F46] active:translate-y-[2px] flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap"
        >
          <span>
            {tournament.currentMatch <= 4
              ? `強化＆スカウトを確定して ${nextMeta.title} へ！`
              : '強化＆スカウトを確定して優勝画面へ！'}
          </span>
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};
