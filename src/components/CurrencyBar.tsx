import React from 'react';
import { Coins, Gem, Heart, Plus } from 'lucide-react';
import { soundFx } from '../audio/soundFx';
import { MAX_HEARTS, formatCountdownMMSS } from '../data/progression';
import { EconomyState } from '../types/game';

interface CurrencyBarProps {
  economy: EconomyState;
  nextHeartSec: number;
  onOpenHeartRecovery?: () => void;
  compact?: boolean;
}

export const CurrencyBar: React.FC<CurrencyBarProps> = ({
  economy,
  nextHeartSec,
  onOpenHeartRecovery,
  compact = false,
}) => {
  const isFull = economy.hearts >= MAX_HEARTS;

  return (
    <div
      className={`w-full rounded-2xl bg-slate-900/95 border border-slate-700/80 shadow-[0_4px_14px_rgba(0,0,0,0.45)] flex items-center justify-between gap-1.5 ${
        compact ? 'px-2.5 py-1.5' : 'px-3 py-2'
      }`}
    >
      {/* Coins */}
      <div className="flex items-center gap-1.5 min-w-0 flex-1 bg-slate-950/75 border border-amber-500/25 rounded-xl px-2.5 py-1.5">
        <div className="w-5 h-5 rounded-md bg-amber-400/20 flex items-center justify-center shrink-0">
          <Coins className="w-3.5 h-3.5 text-amber-400" />
        </div>
        <div className="min-w-0 leading-none">
          <div className="text-[9px] font-bold text-slate-400">コイン</div>
          <div className="font-display font-black text-xs sm:text-sm text-amber-300 tabular-nums truncate mt-0.5">
            {economy.coins.toLocaleString()}
          </div>
        </div>
      </div>

      {/* Rubies */}
      <div className="flex items-center gap-1.5 min-w-0 flex-1 bg-slate-950/75 border border-rose-500/25 rounded-xl px-2.5 py-1.5">
        <div className="w-5 h-5 rounded-md bg-rose-500/20 flex items-center justify-center shrink-0">
          <Gem className="w-3.5 h-3.5 text-rose-400" />
        </div>
        <div className="min-w-0 leading-none">
          <div className="text-[9px] font-bold text-slate-400">ルビー</div>
          <div className="font-display font-black text-xs sm:text-sm text-rose-300 tabular-nums truncate mt-0.5">
            {economy.rubies.toLocaleString()}
          </div>
        </div>
      </div>

      {/* Hearts + 3-min Countdown + Quick Refill Trigger */}
      <button
        type="button"
        onClick={() => {
          if (!onOpenHeartRecovery) return;
          soundFx.playTap();
          onOpenHeartRecovery();
        }}
        disabled={!onOpenHeartRecovery}
        className={`flex items-center justify-between gap-1.5 min-w-0 flex-[1.25] bg-slate-950/75 border rounded-xl px-2.5 py-1.5 text-left transition-colors ${
          economy.hearts === 0
            ? 'border-rose-500/60 hover:bg-rose-950/40'
            : 'border-emerald-500/30 hover:border-emerald-400/50'
        } ${onOpenHeartRecovery ? 'cursor-pointer' : 'cursor-default'}`}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <div className="w-5 h-5 rounded-md bg-rose-500/20 flex items-center justify-center shrink-0">
            <Heart
              className={`w-3.5 h-3.5 ${
                economy.hearts === 0 ? 'text-slate-500' : 'text-rose-500 fill-rose-500'
              }`}
            />
          </div>
          <div className="min-w-0 leading-none">
            <div className="flex items-center gap-1">
              <span className="font-display font-black text-xs sm:text-sm text-white tabular-nums">
                {economy.hearts}/{MAX_HEARTS}
              </span>
            </div>
            <div className="font-display font-bold text-[9px] text-slate-400 tabular-nums mt-0.5">
              {isFull ? 'FULL' : `回復 ${formatCountdownMMSS(nextHeartSec)}`}
            </div>
          </div>
        </div>

        {onOpenHeartRecovery && !isFull && (
          <span className="w-5 h-5 rounded-md bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 shrink-0">
            <Plus className="w-3 h-3 stroke-[3]" />
          </span>
        )}
      </button>
    </div>
  );
};
