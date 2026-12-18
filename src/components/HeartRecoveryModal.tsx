import React, { useEffect, useState } from 'react';
import { Gem, Heart, PlayCircle, ShoppingBag, Tv, X } from 'lucide-react';
import { soundFx } from '../audio/soundFx';
import {
  MAX_HEARTS,
  formatCountdownMMSS,
  getRubyHeartRefillCost,
} from '../data/progression';
import { EconomyState } from '../types/game';

interface HeartRecoveryModalProps {
  economy: EconomyState;
  nextHeartSec: number;
  blockedActionLabel?: string;
  onRefillByAd: () => void;
  onRefillByRuby: () => void;
  onOpenStore?: () => void;
  onClose: () => void;
}

export const HeartRecoveryModal: React.FC<HeartRecoveryModalProps> = ({
  economy,
  nextHeartSec,
  blockedActionLabel,
  onRefillByAd,
  onRefillByRuby,
  onOpenStore,
  onClose,
}) => {
  const [watchingAd, setWatchingAd] = useState(false);
  const [adSecondsLeft, setAdSecondsLeft] = useState(4);

  useEffect(() => {
    if (!watchingAd || adSecondsLeft <= 0) return;
    const t = window.setTimeout(() => {
      setAdSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearTimeout(t);
  }, [watchingAd, adSecondsLeft]);

  const isZero = economy.hearts <= 0;
  const isFull = economy.hearts >= MAX_HEARTS;
  const rubyCost = getRubyHeartRefillCost(economy.hearts);
  const canAffordRuby = !isFull && rubyCost > 0 && economy.rubies >= rubyCost;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-3xl bg-slate-900 border border-slate-700 text-white p-5 shadow-2xl space-y-4">
        {watchingAd ? (
          <div className="space-y-4 text-center">
            <div className="flex items-center justify-between text-[10px] font-display font-bold tracking-widest text-slate-400 uppercase">
              <span>SPONSORED AD</span>
              <span className="text-amber-300 tabular-nums">
                {adSecondsLeft > 0 ? `あと ${adSecondsLeft}秒` : 'REWARD READY'}
              </span>
            </div>

            <div className="rounded-2xl bg-gradient-to-br from-rose-950 via-slate-900 to-amber-950/60 border border-white/15 p-5 space-y-2.5">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-rose-500/20 border border-rose-400/40 flex items-center justify-center text-rose-400">
                <PlayCircle className="w-7 h-7" />
              </div>
              <div className="font-display font-black text-lg text-white">
                BowlingBattleStadium ENERGY DRINK
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                広告視聴完了でハートが満タン（7/7）に全回復します！
              </p>

              <div className="h-2 rounded-full bg-slate-800 overflow-hidden mt-2">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-700"
                  style={{ width: `${((4 - adSecondsLeft) / 4) * 100}%` }}
                />
              </div>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                disabled={adSecondsLeft > 0}
                onClick={() => {
                  soundFx.playHeartRefill();
                  onRefillByAd();
                  setWatchingAd(false);
                  onClose();
                }}
                className="w-full min-h-[48px] rounded-2xl bg-gradient-to-b from-emerald-400 to-emerald-600 hover:from-emerald-300 hover:to-emerald-500 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500 text-slate-950 font-black text-sm shadow-[0_4px_0_#065F46] disabled:shadow-none cursor-pointer"
              >
                {adSecondsLeft > 0
                  ? `全回復まで ${adSecondsLeft}秒...`
                  : 'ハートを7/7に全回復する！'}
              </button>
              <button
                type="button"
                onClick={() => {
                  soundFx.playTap();
                  setWatchingAd(false);
                }}
                className="w-full min-h-[40px] rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300 cursor-pointer"
              >
                キャンセル
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400 shrink-0">
                  <Heart className="w-5 h-5 fill-rose-500 text-rose-500" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-white">
                    {isZero ? 'ハートが不足しています' : 'ハート回復'}
                  </h2>
                  <p className="text-xs text-slate-400 tabular-nums">
                    現在 {economy.hearts} / {MAX_HEARTS} · 5分ごとに1回復
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundFx.playTap();
                  onClose();
                }}
                aria-label="閉じる"
                className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {blockedActionLabel && (
              <div className="rounded-xl bg-rose-950/55 border border-rose-500/40 px-3 py-2 text-xs font-bold text-rose-200">
                「{blockedActionLabel}」の開始にはハートが1個必要です。
              </div>
            )}

            {/* Heart Meter Visual */}
            <div className="rounded-2xl bg-slate-950/80 border border-slate-800 p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-1.5">
                {Array.from({ length: MAX_HEARTS }, (_, i) => {
                  const filled = i < economy.hearts;
                  return (
                    <div
                      key={i}
                      className={`h-8 flex-1 rounded-lg border flex items-center justify-center ${
                        filled
                          ? 'bg-rose-500/20 border-rose-400/50'
                          : 'bg-slate-900 border-slate-800'
                      }`}
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          filled ? 'text-rose-500 fill-rose-500' : 'text-slate-700'
                        }`}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="text-center text-xs font-bold text-slate-300 tabular-nums">
                {isFull
                  ? 'ハートは最大（7/7）です'
                  : `次の回復まであと ${formatCountdownMMSS(nextHeartSec)}`}
              </div>
            </div>

            <div className="space-y-2.5">
              {/* Ad Full Recovery (available when Hearts == 0) */}
              <button
                type="button"
                disabled={!isZero}
                onClick={() => {
                  soundFx.playSnap();
                  setAdSecondsLeft(4);
                  setWatchingAd(true);
                }}
                className="w-full min-h-[52px] px-4 rounded-2xl bg-gradient-to-b from-amber-400 to-amber-600 hover:from-amber-300 hover:to-amber-500 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500 text-slate-950 font-black text-sm shadow-[0_4px_0_#92400E] disabled:shadow-none flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Tv className="w-5 h-5" />
                  <span>広告を見て全回復（7/7）</span>
                </span>
                <span className="text-[11px] font-bold">
                  {isZero ? '無料' : '0個で解放'}
                </span>
              </button>

              {/* Ruby Full Recovery (3 rubies per missing heart) */}
              <button
                type="button"
                disabled={!canAffordRuby}
                onClick={() => {
                  soundFx.playHeartRefill();
                  onRefillByRuby();
                  onClose();
                }}
                className="w-full min-h-[50px] px-4 rounded-2xl bg-gradient-to-b from-rose-500 to-rose-700 hover:from-rose-400 hover:to-rose-600 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500 text-white font-bold text-sm shadow-[0_4px_0_#881337] disabled:shadow-none flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Gem className="w-4 h-4" />
                  <span>ルビーで全回復（7/7）</span>
                </span>
                <span className="font-display font-black text-xs tabular-nums">
                  {isFull ? '満タン' : `${rubyCost} ルビー（所持 ${economy.rubies}）`}
                </span>
              </button>

              {onOpenStore && (
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playTap();
                    onClose();
                    onOpenStore();
                  }}
                  className="w-full min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4 text-sky-400" />
                  <span>ストアでショップ・宝箱を確認</span>
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
