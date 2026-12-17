import React, { useState } from 'react';
import { BookmarkCheck, Check, Home, RotateCcw, Sparkles, Trophy } from 'lucide-react';
import { soundFx } from '../audio/soundFx';
import { PinProfile } from '../types/game';
import { useCutoutImage } from '../utils/chromaKey';
import { RankBadge } from './RankBadge';

interface CustomPinSaveModalProps {
  customPin: PinProfile;
  achievedRound: number; // 4: Semi-Final, 5: Final, 6: Champion
  mode: 'POST_DEFEAT' | 'POST_CHAMPION';
  onSavePlayer: () => void;
  onSkipSave: () => void;
  onGoHome: () => void;
  onRestartTournament?: () => void;
  onContinueChampion?: () => void;
}

export const CustomPinSaveModal: React.FC<CustomPinSaveModalProps> = ({
  customPin,
  achievedRound,
  mode,
  onSavePlayer,
  onSkipSave,
  onGoHome,
  onRestartTournament,
  onContinueChampion,
}) => {
  const [decision, setDecision] = useState<'SAVED' | 'SKIPPED' | null>(null);
  const cutoutUrl = useCutoutImage(customPin.imageUrl, customPin.imageChroma ?? 'blue');

  const isChampion = achievedRound >= 6;
  const isFinalist = achievedRound === 5;

  const milestoneBadge = isChampion
    ? 'CHAMPION UNLOCK'
    : isFinalist
    ? 'FINALIST UNLOCK'
    : 'SEMI-FINAL UNLOCK';

  const milestoneHeadline = isChampion
    ? 'トーナメント優勝おめでとう！'
    : isFinalist
    ? '決勝進出おめでとう！'
    : '準決勝進出おめでとう！';

  const handleSave = () => {
    soundFx.playSnap();
    onSavePlayer();
    setDecision('SAVED');
  };

  const handleSkip = () => {
    soundFx.playTap();
    onSkipSave();
    setDecision('SKIPPED');
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-3xl bg-gradient-to-b from-[#1E1B4B] via-[#0B132B] to-[#050814] border-2 border-amber-300/85 text-white shadow-[0_24px_75px_rgba(0,0,0,0.9),0_0_40px_rgba(251,191,36,0.32)] overflow-hidden relative">
        {/* Celebratory Radial Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 left-1/2 -translate-x-1/2 w-72 h-44 rounded-full blur-2xl opacity-40"
          style={{
            background:
              'radial-gradient(circle, rgba(251,191,36,0.75) 0%, rgba(56,189,248,0.35) 55%, transparent 75%)',
          }}
        />

        {/* Header */}
        <div className="relative z-10 px-4 py-3 bg-gradient-to-r from-amber-500/30 via-indigo-500/25 to-slate-950 border-b border-amber-300/35 flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-amber-400/25 border border-amber-300/70 flex items-center justify-center shrink-0">
            <Trophy className="w-5 h-5 text-amber-300" />
          </div>
          <div className="min-w-0">
            <div className="font-display font-black text-[10px] tracking-[0.18em] text-amber-300 uppercase">
              {milestoneBadge}
            </div>
            <h2 className="text-sm font-black text-white leading-tight truncate">
              {milestoneHeadline}
            </h2>
          </div>
        </div>

        {/* Body */}
        <div className="relative z-10 p-4 space-y-3.5 text-center">
          {/* Celebratory Pill */}
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-300/65 text-[11px] font-black text-amber-200 animate-result-zoom">
            <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span>今回作成したピンが保存可能になりました！</span>
          </div>

          {/* Custom Pin Showcase & Stats Card */}
          <div className="rounded-2xl bg-gradient-to-b from-slate-800/85 via-slate-900/95 to-slate-950 border-2 border-sky-400/65 shadow-[0_0_24px_rgba(56,189,248,0.22)] p-3.5 space-y-3">
            <div className="flex items-center gap-3.5 text-left">
              <div className="w-20 h-24 rounded-2xl bg-slate-950/85 border border-slate-700 flex items-center justify-center p-1.5 shrink-0">
                {customPin.imageUrl && (
                  <img
                    src={cutoutUrl ?? customPin.imageUrl}
                    alt={customPin.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.8)]"
                  />
                )}
              </div>

              <div className="flex-1 min-w-0 space-y-2">
                <div>
                  <div className="font-display font-black text-[10px] tracking-[0.15em] text-sky-300 uppercase">
                    MY CREATED PIN
                  </div>
                  <h3 className="text-lg font-black text-white leading-tight truncate">
                    {customPin.name}
                  </h3>
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  <div className="rounded-lg bg-slate-950/90 border border-slate-800 px-1.5 py-1 text-center">
                    <div className="font-display text-[8.5px] font-bold text-slate-400">SIZE</div>
                    <div className="mt-0.5 flex justify-center">
                      <RankBadge rank={customPin.size} size="sm" />
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-950/90 border border-slate-800 px-1.5 py-1 text-center">
                    <div className="font-display text-[8.5px] font-bold text-slate-400">WEIGHT</div>
                    <div className="mt-0.5 flex justify-center">
                      <RankBadge rank={customPin.weight} size="sm" />
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-950/90 border border-slate-800 px-1.5 py-1 text-center">
                    <div className="font-display text-[8.5px] font-bold text-slate-400">STAB</div>
                    <div className="mt-0.5 flex justify-center">
                      <RankBadge rank={customPin.stability} size="sm" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {decision === null ? (
            <>
              <div className="space-y-1">
                <div className="text-base font-black text-white">
                  この選手を保存しますか？
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  保存すると「フォーメーション設定」や「選手名鑑」でいつでも試合に出せます！
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleSkip}
                  className="min-h-[48px] px-3 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
                >
                  保存しない
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  className="min-h-[48px] px-3 rounded-2xl bg-gradient-to-b from-amber-300 via-amber-400 to-amber-600 hover:from-amber-200 hover:to-amber-500 text-slate-950 font-black text-sm border border-amber-100/85 shadow-[0_4px_0_#92400E,0_0_20px_rgba(251,191,36,0.45)] active:translate-y-[2px] flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                >
                  <BookmarkCheck className="w-4 h-4 shrink-0" />
                  <span>保存する！</span>
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-3 pt-0.5 animate-result-zoom">
              <div
                className={`rounded-xl px-3 py-2 text-xs font-black flex items-center justify-center gap-1.5 border ${
                  decision === 'SAVED'
                    ? 'bg-emerald-500/20 border-emerald-400/70 text-emerald-200'
                    : 'bg-slate-900/90 border-slate-700 text-slate-300'
                }`}
              >
                {decision === 'SAVED' && <Check className="w-4 h-4 shrink-0" />}
                <span>
                  {decision === 'SAVED'
                    ? `「${customPin.name}」を保存しました！`
                    : '今回は保存せずに終了しました'}
                </span>
              </div>

              <div className="space-y-2">
                {mode === 'POST_CHAMPION' && onContinueChampion && (
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playSnap();
                      onContinueChampion();
                    }}
                    className="w-full min-h-[48px] px-4 rounded-2xl bg-gradient-to-b from-amber-300 to-amber-500 hover:from-amber-200 hover:to-amber-400 text-slate-950 font-black text-sm shadow-[0_4px_0_#92400E] flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Trophy className="w-4 h-4 shrink-0" />
                    <span>優勝画面へ進む（宝箱・再挑戦）</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    soundFx.playTap();
                    onGoHome();
                  }}
                  className={`w-full min-h-[48px] px-4 rounded-2xl font-black text-sm flex items-center justify-center gap-2 cursor-pointer ${
                    mode === 'POST_DEFEAT' || !onContinueChampion
                      ? 'bg-gradient-to-b from-emerald-400 to-teal-600 hover:from-emerald-300 hover:to-teal-500 text-slate-950 shadow-[0_4px_0_#065F46]'
                      : 'bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white'
                  }`}
                >
                  <Home className="w-4 h-4 shrink-0" />
                  <span>ホーム画面へ戻る</span>
                </button>

                {onRestartTournament && (
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playTap();
                      onRestartTournament();
                    }}
                    className="w-full min-h-[42px] px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                    <span>新しいトーナメントに挑戦</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
