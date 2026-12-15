import React from 'react';
import { Check, X } from 'lucide-react';
import { BALL_TYPES, RANK_STYLE } from '../data/pins';
import { soundFx } from '../audio/soundFx';
import { useCutoutImage } from '../utils/chromaKey';
import { BallProfile, BallTypeId, PinProfile, Rank, TeamSide } from '../types/game';

interface RankBadgeProps {
  rank: Rank;
  size?: 'sm' | 'md' | 'lg';
}

export const RankBadge: React.FC<RankBadgeProps> = ({ rank, size = 'md' }) => {
  const style = RANK_STYLE[rank];
  const dims =
    size === 'sm'
      ? 'w-5 h-5 text-[11px] rounded'
      : size === 'lg'
      ? 'w-9 h-9 text-lg rounded-lg'
      : 'w-6 h-6 text-xs rounded-md';

  return (
    <span
      className={`inline-flex items-center justify-center font-display font-black leading-none shadow-xs ${dims} ${style.bg} ${style.text}`}
      aria-label={`ランク ${rank}`}
    >
      {rank}
    </span>
  );
};

interface StatMeterProps {
  label: string;
  rank: Rank;
}

export const StatMeterRow: React.FC<StatMeterProps> = ({ label, rank }) => {
  const style = RANK_STYLE[rank];
  return (
    <div className="flex items-center justify-between gap-2 py-0.5">
      <span className="font-display text-[11px] font-extrabold tracking-wide text-slate-700 w-20 shrink-0">
        {label}
      </span>
      <div className="flex items-center gap-0.5 flex-1 justify-end" aria-hidden="true">
        {[1, 2, 3, 4, 5, 6, 7].map((step) => (
          <span
            key={step}
            className={`w-3.5 h-2 rounded-[2px] ${
              step <= style.bar ? style.bg : 'bg-slate-200'
            }`}
          />
        ))}
      </div>
      <RankBadge rank={rank} size="md" />
    </div>
  );
};

interface PinAvatarProps {
  pin: PinProfile;
  team: TeamSide;
  size?: 'sm' | 'md';
}

export const PinAvatar: React.FC<PinAvatarProps> = ({ pin, team, size = 'md' }) => {
  const cutoutUrl = useCutoutImage(pin.imageUrl, pin.imageChroma ?? 'blue');
  const boxDims = size === 'sm' ? 'w-11 h-[73px]' : 'w-14 h-[84px]';
  const teamAccent = team === 'PLAYER' ? '#2563EB' : '#DC2626';

  if (pin.imageUrl) {
    return (
      <div
        className={`relative flex items-center justify-center shrink-0 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden ${boxDims}`}
      >
        {cutoutUrl ? (
          <img
            src={cutoutUrl}
            alt={pin.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-contain object-center scale-90 origin-center drop-shadow-xs"
          />
        ) : (
          <img
            src={pin.imageUrl}
            alt={pin.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-contain object-center scale-90 origin-center"
          />
        )}
      </div>
    );
  }

  return (
    <div className={`relative flex items-center justify-center shrink-0 ${size === 'sm' ? 'w-7 h-10' : 'w-8 h-12'}`}>
      <svg viewBox="0 0 36 56" className="w-full h-full drop-shadow-xs" aria-hidden="true">
        <path
          d="M18 3 C14 3 12 6.5 12 10.5 C12 13.5 13.5 15.5 14 18 C11 23 8 29 8 38 C8 46.5 11.5 52 18 52 C24.5 52 28 46.5 28 38 C28 29 25 23 22 18 C22.5 15.5 24 13.5 24 10.5 C24 6.5 22 3 18 3 Z"
          fill="#FFFFFF"
          stroke="#CBD5E1"
          strokeWidth="1.5"
        />
        <rect x="13.2" y="15.5" width="9.6" height="2.6" rx="1" fill={teamAccent} />
        <rect x="12.6" y="19.2" width="10.8" height="2" rx="1" fill={pin.stripeColor} />
        <path
          d="M22 18 C24.5 23 27 29 27 38 C27 45.5 24 50.5 18 51 C21.5 50 23.5 45 23.5 38 C23.5 29 21.5 23 19.8 18 Z"
          fill="#E2E8F0"
          opacity="0.55"
        />
      </svg>
      <span className="absolute bottom-1.5 font-display font-black text-[11px] text-slate-900 leading-none">
        {pin.number}
      </span>
    </div>
  );
};

interface PinInspectorCardProps {
  pin: PinProfile;
  team: TeamSide;
  compact?: boolean;
}

export const PinInspectorCard: React.FC<PinInspectorCardProps> = ({ pin, team, compact = false }) => {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-2.5 shadow-sm">
      <div className="flex items-center gap-2.5">
        <PinAvatar pin={pin} team={team} size={compact ? 'sm' : 'md'} />
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline justify-between gap-2 mb-1">
            <div className="flex items-baseline gap-1.5 min-w-0">
              <span className="font-display font-black text-xs text-slate-500 tabular-nums">
                #{pin.number}
              </span>
              <h4 className="font-bold text-sm text-slate-900 truncate">{pin.name}</h4>
            </div>
            <span className="text-[11px] font-bold text-slate-500 whitespace-nowrap shrink-0">
              {pin.role}
            </span>
          </div>
          <div className="space-y-0.5">
            <StatMeterRow label="SIZE" rank={pin.size} />
            <StatMeterRow label="WEIGHT" rank={pin.weight} />
            <StatMeterRow label="STABILITY" rank={pin.stability} />
          </div>
        </div>
      </div>
    </div>
  );
};

export interface BallAvatarProps {
  ball: BallProfile;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  showCheck?: boolean;
}

export const BallAvatar: React.FC<BallAvatarProps> = ({
  ball,
  size = 'md',
  showCheck = false,
}) => {
  const cutoutUrl = useCutoutImage(ball.imageUrl, ball.imageChroma ?? 'green_ball');
  const dims =
    size === 'xs'
      ? 'w-5 h-5'
      : size === 'sm'
      ? 'w-7 h-7'
      : size === 'lg'
      ? 'w-12 h-12'
      : 'w-10 h-10';

  if (ball.imageUrl && cutoutUrl) {
    const isGoldEnergy = ball.id === 'energy';
    const isBlueEnergy = ball.id === 'blue';
    const isWeakBlueEnergy = ball.id === 'weakblue';
    const isAnyEnergy = isGoldEnergy || isBlueEnergy || isWeakBlueEnergy;
    const isHeart = ball.id === 'heart';
    const isPaddedSprite =
      ball.id === 'sabo' ||
      ball.id === 'saboten' ||
      ball.id === 'dino' ||
      ball.id === 'bani' ||
      ball.id === 'skul' ||
      ball.id === 'bro' ||
      ball.id === 'frapan';
    const imgClass = isGoldEnergy
      ? 'relative w-full h-full object-contain scale-[1.2] drop-shadow-[0_0_8px_rgba(245,158,11,0.8)]'
      : isBlueEnergy
      ? 'relative w-full h-full object-contain scale-[1.2] drop-shadow-[0_0_8px_rgba(56,189,248,0.85)]'
      : isWeakBlueEnergy
      ? 'relative w-full h-full object-contain scale-[1.14] drop-shadow-[0_0_6px_rgba(125,211,252,0.72)]'
      : isHeart
      ? 'relative w-full h-full object-contain scale-[1.06] drop-shadow-[0_2px_8px_rgba(244,63,94,0.68)]'
      : isPaddedSprite
      ? 'relative w-full h-full object-contain scale-[1.06] drop-shadow-[0_3px_6px_rgba(0,0,0,0.45)]'
      : 'relative w-full h-full object-contain drop-shadow-[0_3px_6px_rgba(0,0,0,0.45)]';
    const energyGlowBg = isGoldEnergy
      ? 'radial-gradient(circle, rgba(254,243,199,0.9) 0%, rgba(245,158,11,0.65) 52%, rgba(56,189,248,0) 78%)'
      : isBlueEnergy
      ? 'radial-gradient(circle, rgba(224,242,254,0.92) 0%, rgba(14,165,233,0.68) 52%, rgba(37,99,235,0) 78%)'
      : 'radial-gradient(circle, rgba(240,249,255,0.82) 0%, rgba(125,211,252,0.52) 52%, rgba(56,189,248,0) 78%)';
    return (
      <div className={`relative rounded-full shrink-0 flex items-center justify-center ${dims}`}>
        {isAnyEnergy && (
          <span
            className="animate-energy-orb absolute -inset-1 rounded-full opacity-75 blur-[3px]"
            style={{ background: energyGlowBg }}
          />
        )}
        <img
          src={cutoutUrl}
          alt={ball.name}
          referrerPolicy="no-referrer"
          className={imgClass}
        />
        {showCheck && (
          <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-blue-600 border border-white flex items-center justify-center shadow z-10">
            <Check className="w-2.5 h-2.5 text-white stroke-[3]" />
          </span>
        )}
      </div>
    );
  }

  if (ball.id === 'energy') {
    return (
      <div className={`relative rounded-full shrink-0 flex items-center justify-center ${dims}`}>
        <span
          className="animate-energy-orb absolute -inset-1 rounded-full opacity-80 blur-[3px]"
          style={{
            background:
              'radial-gradient(circle, rgba(255,251,235,0.95) 0%, rgba(251,191,36,0.85) 50%, rgba(234,88,12,0) 76%)',
          }}
        />
        <span
          className="animate-energy-orb relative w-full h-full rounded-full border border-amber-100/90 shadow-[0_0_12px_rgba(245,158,11,0.95)]"
          style={{
            background:
              'radial-gradient(circle at 42% 40%, #FFFFFF 0%, #FEF08A 32%, #F59E0B 68%, #EA580C 100%)',
          }}
        />
        <span className="absolute -top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-sky-200 shadow-[0_0_5px_#38BDF8]" />
        <span className="absolute bottom-0.5 -left-0.5 w-1.5 h-1.5 rounded-full bg-amber-100 shadow-[0_0_4px_#FBBF24]" />
        {showCheck && (
          <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-blue-600 border border-white flex items-center justify-center shadow z-10">
            <Check className="w-2.5 h-2.5 text-white stroke-[3]" />
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      className={`rounded-full shrink-0 shadow-inner flex items-center justify-center border border-white/40 ${dims}`}
      style={{
        background: `radial-gradient(circle at 32% 30%, ${ball.lightColor}, ${ball.color} 58%, ${ball.darkColor})`,
      }}
    >
      {showCheck && <Check className="w-4 h-4 text-white drop-shadow-xs" />}
    </div>
  );
};

interface BallSelectorModalProps {
  selectedBallId: BallTypeId;
  onSelect: (id: BallTypeId) => void;
  onClose: () => void;
}

export const BallSelectorModal: React.FC<BallSelectorModalProps> = ({
  selectedBallId,
  onSelect,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl max-h-[88dvh] flex flex-col shadow-2xl overflow-hidden">
        <div className="px-4 py-3.5 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-base font-bold">ボール選択（エフェクト・軌道）</h2>
            <p className="text-xs text-slate-300">
              見た目と軌道エフェクトを選択 · 基本能力は装備画面のギアで強化できます
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              soundFx.playTap();
              onClose();
            }}
            aria-label="閉じる"
            className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2.5 bg-slate-50">
          {BALL_TYPES.map((ball: BallProfile) => {
            const active = ball.id === selectedBallId;
            return (
              <button
                key={ball.id}
                type="button"
                onClick={() => {
                  soundFx.playEquip();
                  onSelect(ball.id);
                  onClose();
                }}
                className={`w-full text-left rounded-2xl p-3 border transition-all cursor-pointer ${
                  active
                    ? 'bg-blue-50 border-blue-600 ring-2 ring-blue-500/30 shadow-sm'
                    : 'bg-white border-slate-200 hover:border-slate-300 shadow-xs'
                }`}
              >
                <div className="flex items-start gap-3">
                  <BallAvatar ball={ball} size="lg" showCheck={active} />

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm text-slate-900">{ball.name}</span>
                      <span className="font-display text-[10px] font-black tracking-wider text-slate-500">
                        {active ? '装備中' : ball.effectTag}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5 leading-snug">{ball.tagline}</p>
                    <div
                      className="mt-1.5 text-[11px] font-bold"
                      style={{ color: ball.darkColor }}
                    >
                      {ball.trailDesc}
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
