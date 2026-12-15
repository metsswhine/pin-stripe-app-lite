import React, { useId } from 'react';
import {
  ChestTypeId,
  EquipmentSlotType,
  GearItem,
  GearSlotType,
  UnifiedEquipmentEntry,
} from '../types/game';
import { useCutoutImage } from '../utils/chromaKey';
import { BallAvatar } from './RankBadge';

export const CATEGORY_LABELS: Record<EquipmentSlotType, string> = {
  ball: 'ボール',
  armSupporter: 'アームサポーター',
  glove: 'グローブ',
  shoes: 'シューズ',
};

export const UpgradeTicketIcon: React.FC<{ className?: string }> = ({
  className = 'w-5 h-5',
}) => {
  const uid = useId();
  const gradId = `ticket-grad-${uid}`;
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#67E8F9" />
          <stop offset="50%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#6366F1" />
        </linearGradient>
      </defs>
      <path
        d="M6 16 C6 13.8 7.8 12 10 12 H38 C40.2 12 42 13.8 42 16 V20 C39.8 20 38 21.8 38 24 C38 26.2 39.8 28 42 28 V32 C42 34.2 40.2 36 38 36 H10 C7.8 36 6 34.2 6 32 V28 C8.2 28 10 26.2 10 24 C10 21.8 8.2 20 6 20 Z"
        fill={`url(#${gradId})`}
        stroke="#E0F2FE"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <line
        x1="16"
        y1="14"
        x2="16"
        y2="34"
        stroke="#E0F2FE"
        strokeWidth="1.4"
        strokeDasharray="2.5 2.5"
        opacity="0.7"
      />
      <path
        d="M28 16.5 L30.2 21.3 L35.5 21.9 L31.6 25.4 L32.7 30.6 L28 28 L23.3 30.6 L24.4 25.4 L20.5 21.9 L25.8 21.3 Z"
        fill="#FEF08A"
        stroke="#78350F"
        strokeWidth="1"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export const ShoeArtwork: React.FC<{
  shoeId: string;
  accentColor: string;
  className?: string;
  silhouette?: boolean;
}> = ({ shoeId, accentColor, className = 'w-10 h-10', silhouette = false }) => {
  const uid = useId();
  const bodyGrad = `shoe-body-${uid}`;
  const isDino = shoeId === 'shoes_dino_claw';
  const isSonic = shoeId === 'shoes_sonic_spike';
  const isThunder = shoeId === 'shoes_thunder_boost';
  const isCyber = shoeId === 'shoes_cyber_glide';
  const isAero = shoeId === 'shoes_aero_dash';

  const primary = silhouette ? '#0F172A' : accentColor;
  const secondary = silhouette ? '#1E293B' : '#F8FAFC';
  const sole = silhouette ? '#090D16' : '#0F172A';

  return (
    <svg viewBox="0 0 64 48" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={bodyGrad} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={primary} />
          <stop offset="100%" stopColor={silhouette ? '#020617' : '#1E293B'} />
        </linearGradient>
      </defs>

      {/* Speed wings / spikes behind heel */}
      {(isSonic || isAero) && (
        <path
          d="M6 17 L18 14 L14 21 L22 20 L12 26 Z"
          fill={silhouette ? '#0F172A' : '#BAE6FD'}
          opacity={silhouette ? 0.8 : 0.9}
        />
      )}
      {isThunder && (
        <polygon
          points="15,8 23,8 19,16 25,16 14,27 17,18 11,18"
          fill={silhouette ? '#0F172A' : '#FDE047'}
        />
      )}

      {/* Main Shoe Silhouette */}
      <path
        d="M12 31 L14 17 C16 18 20 20 24 17 L28 13 C32 19 38 23 49 25 C55 26 58 29 58 34 L10 34 C9.5 32.5 10.5 31.5 12 31 Z"
        fill={`url(#${bodyGrad})`}
        stroke={silhouette ? '#334155' : '#E2E8F0'}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />

      {/* Midsole & Outsole */}
      <rect
        x="9"
        y="34"
        width="50"
        height="5.5"
        rx="2.6"
        fill={secondary}
        stroke={sole}
        strokeWidth="1.2"
      />
      <rect x="10" y="38" width="48" height="3.2" rx="1.5" fill={sole} />

      {/* Dino claws or Sonic studs */}
      {isDino && !silhouette && (
        <>
          <polygon points="15,41 18,45 21,41" fill="#D9F99D" />
          <polygon points="28,41 31,45 34,41" fill="#D9F99D" />
          <polygon points="43,41 46,45 49,41" fill="#D9F99D" />
        </>
      )}

      {/* Accent stripes / neon details */}
      {!silhouette && (
        <>
          <path
            d="M22 28 L33 20 L37 22 L27 30 Z"
            fill={isCyber ? '#E879F9' : '#FFFFFF'}
            opacity="0.85"
          />
          <path
            d="M29 30 L39 23 L42 24.5 L34 31 Z"
            fill={isCyber ? '#22D3EE' : '#FFFFFF'}
            opacity="0.7"
          />
          <line x1="25" y1="16" x2="29" y2="18" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="23" y1="19" x2="27" y2="21" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
};

export const GearVisual: React.FC<{
  slot: GearSlotType;
  gear: GearItem | null;
  className?: string;
  silhouette?: boolean;
}> = ({ slot, gear, className = 'w-10 h-10', silhouette = false }) => {
  const cutoutUrl = useCutoutImage(
    gear?.imageUrl,
    gear?.imageChroma ?? 'green_soft'
  );

  if (slot === 'shoes' && gear) {
    return (
      <ShoeArtwork
        shoeId={gear.id}
        accentColor={gear.accentColor}
        className={className}
        silhouette={silhouette}
      />
    );
  }

  if (gear?.imageUrl) {
    return (
      <img
        src={cutoutUrl ?? gear.imageUrl}
        alt={silhouette ? '未所持装備' : gear.name}
        referrerPolicy="no-referrer"
        className={`${className} object-contain transition-all ${
          silhouette
            ? 'brightness-0 invert-[0.14] contrast-200 opacity-50 drop-shadow-[0_0_2px_rgba(148,163,184,0.45)]'
            : 'drop-shadow-[0_3px_6px_rgba(0,0,0,0.65)]'
        }`}
      />
    );
  }

  return (
    <ShoeArtwork
      shoeId="shoes_court_trainer"
      accentColor="#64748B"
      className={className}
      silhouette={silhouette}
    />
  );
};

export const EquipmentEntryVisual: React.FC<{
  entry: UnifiedEquipmentEntry;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  silhouette?: boolean;
  showCheck?: boolean;
}> = ({ entry, size = 'lg', silhouette = false, showCheck = false }) => {
  if (entry.category === 'ball' && entry.ball) {
    const ballSize = size === 'xl' ? 'lg' : size;
    return (
      <div
        className={`relative flex items-center justify-center ${
          size === 'xl' ? 'scale-125' : ''
        } ${
          silhouette
            ? 'brightness-0 invert-[0.16] contrast-200 opacity-55 drop-shadow-[0_0_2px_rgba(148,163,184,0.45)]'
            : ''
        }`}
      >
        <BallAvatar ball={entry.ball} size={ballSize} showCheck={!silhouette && showCheck} />
      </div>
    );
  }

  const dims =
    size === 'sm'
      ? 'w-8 h-8'
      : size === 'md'
      ? 'w-10 h-10'
      : size === 'xl'
      ? 'w-16 h-16'
      : 'w-11 h-11';

  return (
    <GearVisual
      slot={entry.category as GearSlotType}
      gear={entry.gear ?? null}
      className={dims}
      silhouette={silhouette}
    />
  );
};

export const ChestArtwork: React.FC<{
  chestId: ChestTypeId;
  className?: string;
}> = ({ chestId, className = 'w-20 h-[68px]' }) => {
  const uid = useId();

  if (chestId === 'normal') {
    return (
      <svg
        viewBox="0 0 88 76"
        className={`${className} shrink-0 drop-shadow-[0_0_16px_rgba(56,189,248,0.6)]`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`normLid-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#67E8F9" />
            <stop offset="50%" stopColor="#0284C7" />
            <stop offset="100%" stopColor="#1E3A8A" />
          </linearGradient>
          <linearGradient id={`normBody-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#0EA5E9" />
            <stop offset="100%" stopColor="#0F172A" />
          </linearGradient>
        </defs>
        <ellipse cx="44" cy="65" rx="32" ry="6" fill="#38BDF8" opacity="0.35" />
        <rect x="12" y="33" width="64" height="30" rx="7" fill={`url(#normBody-${uid})`} stroke="#7DD3FC" strokeWidth="2.2" />
        <path d="M12 33 C12 20, 22 14, 44 14 C66 14, 76 20, 76 33 Z" fill={`url(#normLid-${uid})`} stroke="#BAE6FD" strokeWidth="2.2" />
        <rect x="22" y="15" width="7" height="48" rx="2" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1" />
        <rect x="59" y="15" width="7" height="48" rx="2" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1" />
        <rect x="35" y="25" width="18" height="17" rx="4" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.6" />
        <polygon points="44,28 49,33.5 44,39 39,33.5" fill="#22D3EE" />
      </svg>
    );
  }

  if (chestId === 'silver') {
    return (
      <svg
        viewBox="0 0 88 76"
        className={`${className} shrink-0 drop-shadow-[0_0_16px_rgba(192,132,252,0.55)]`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`silvLid-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F8FAFC" />
            <stop offset="50%" stopColor="#94A3B8" />
            <stop offset="100%" stopColor="#334155" />
          </linearGradient>
          <linearGradient id={`silvBody-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#475569" />
            <stop offset="100%" stopColor="#0F172A" />
          </linearGradient>
        </defs>
        <ellipse cx="44" cy="65" rx="32" ry="6" fill="#C084FC" opacity="0.34" />
        <rect x="11" y="33" width="66" height="30" rx="7" fill={`url(#silvBody-${uid})`} stroke="#E2E8F0" strokeWidth="2.4" />
        <path d="M11 33 C11 20, 21 13, 44 13 C67 13, 77 20, 77 33 Z" fill={`url(#silvLid-${uid})`} stroke="#F8FAFC" strokeWidth="2.4" />
        <rect x="21" y="14" width="7" height="49" rx="2" fill="#A855F7" stroke="#E9D5FF" strokeWidth="1" />
        <rect x="60" y="14" width="7" height="49" rx="2" fill="#A855F7" stroke="#E9D5FF" strokeWidth="1" />
        <circle cx="44" cy="34" r="10.5" fill="#E2E8F0" stroke="#7E22CE" strokeWidth="1.8" />
        <polygon points="44,27 50,34 44,41 38,34" fill="#C084FC" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 88 76"
      className={`${className} shrink-0 drop-shadow-[0_0_22px_rgba(251,191,36,0.75)]`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`goldLid-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FEF9C3" />
          <stop offset="45%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <linearGradient id={`goldBody-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#451A03" />
        </linearGradient>
      </defs>
      <ellipse cx="44" cy="65" rx="34" ry="6.5" fill="#FBBF24" opacity="0.52" />
      {/* Crown Top Crest */}
      <path
        d="M32 14 L35 6 L44 10 L53 6 L56 14 Z"
        fill="#FEF08A"
        stroke="#B45309"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <rect x="11" y="33" width="66" height="30" rx="7" fill={`url(#goldBody-${uid})`} stroke="#FDE047" strokeWidth="2.5" />
      <path d="M11 33 C11 19, 21 13, 44 13 C67 13, 77 19, 77 33 Z" fill={`url(#goldLid-${uid})`} stroke="#FEF9C3" strokeWidth="2.5" />
      <rect x="21" y="14" width="7" height="49" rx="2" fill="#FEF08A" stroke="#92400E" strokeWidth="1.1" />
      <rect x="60" y="14" width="7" height="49" rx="2" fill="#FEF08A" stroke="#92400E" strokeWidth="1.1" />
      <rect x="34" y="25" width="20" height="18" rx="4.5" fill="#FFFBEB" stroke="#B45309" strokeWidth="1.6" />
      <polygon points="44,28 50,34 44,40 38,34" fill="#F43F5E" stroke="#FBCFE8" strokeWidth="1" />
      <path d="M10 19 L12 14 L14 19 L19 21 L14 23 L12 28 L10 23 L5 21 Z" fill="#FEF08A" />
      <path d="M77 17 L78.5 13 L80 17 L84 18.5 L80 20 L78.5 24 L77 20 L73 18.5 Z" fill="#FEF08A" />
    </svg>
  );
};
