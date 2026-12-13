import React, { useId, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Lock,
  Plus,
  Sparkles,
  Tv,
} from 'lucide-react';
import { soundFx } from '../audio/soundFx';
import {
  MAX_HEARTS,
  RUBY_HEART_REFILL_COST,
  STORE_CHESTS,
  WEEKLY_DAILY_REWARDS,
  canClaimDailyReward,
  formatCountdownMMSS,
} from '../data/progression';
import { DailyRewardDef, EconomyState } from '../types/game';

interface StoreScreenProps {
  economy: EconomyState;
  nextHeartSec: number;
  onClaimDaily: () => DailyRewardDef | null;
  onRefillHeartsByRuby: () => boolean;
  onOpenHeartRecovery: () => void;
  onBack: () => void;
}

/* ---------- High-Craft Neon Arcade SVG Artworks ---------- */

const GoldCoinIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => {
  const uid = useId();
  const rimId = `coin-rim-${uid}`;
  const faceId = `coin-face-${uid}`;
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
      <ellipse cx="17" cy="14" rx="5" ry="2.2" transform="rotate(-28 17 14)" fill="#FFFFFF" opacity="0.55" />
    </svg>
  );
};

const RubyGemIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => {
  const uid = useId();
  const bodyId = `ruby-body-${uid}`;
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
      <polygon points="17,18 31,18 24,43" fill="#F43F5E" opacity="0.55" />
      <polyline points="4,18 44,18" stroke="#FBCFE8" strokeWidth="1.2" opacity="0.75" />
      <polygon points="18,9 26,9 23,15 16,15" fill="#FFFFFF" opacity="0.55" />
    </svg>
  );
};

const ArcadeHeartIcon: React.FC<{ className?: string; empty?: boolean }> = ({
  className = 'w-6 h-6',
  empty = false,
}) => {
  const uid = useId();
  const glowId = `heart-glow-${uid}`;
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={glowId} cx="35%" cy="28%" r="72%">
          <stop offset="0%" stopColor={empty ? '#94A3B8' : '#FBCFE8'} />
          <stop offset="38%" stopColor={empty ? '#475569' : '#F43F5E'} />
          <stop offset="82%" stopColor={empty ? '#334155' : '#DB2777'} />
          <stop offset="100%" stopColor={empty ? '#1E293B' : '#831843'} />
        </radialGradient>
      </defs>
      <path
        d="M24 41.5 C24 41.5 6 30.2 6 17.4 C6 11.2 10.9 6.8 16.5 6.8 C20 6.8 22.7 8.5 24 11 C25.3 8.5 28 6.8 31.5 6.8 C37.1 6.8 42 11.2 42 17.4 C42 30.2 24 41.5 24 41.5 Z"
        fill={`url(#${glowId})`}
        stroke={empty ? '#64748B' : '#FDA4AF'}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {!empty && (
        <ellipse
          cx="15.5"
          cy="14.5"
          rx="4.2"
          ry="2.3"
          transform="rotate(-32 15.5 14.5)"
          fill="#FFFFFF"
          opacity="0.65"
        />
      )}
    </svg>
  );
};

/* Right-side Bowling Ball + Pins Corner Graphic for Store Header */
const HeaderBowlingCornerArt: React.FC = () => (
  <svg
    viewBox="0 0 112 76"
    className="w-24 h-16 shrink-0 pointer-events-none select-none drop-shadow-[0_4px_14px_rgba(56,189,248,0.5)]"
    aria-hidden="true"
  >
    <defs>
      <radialGradient id="hdrBall" cx="35%" cy="30%" r="70%">
        <stop offset="0%" stopColor="#93C5FD" />
        <stop offset="42%" stopColor="#2563EB" />
        <stop offset="82%" stopColor="#1E3A8A" />
        <stop offset="100%" stopColor="#091538" />
      </radialGradient>
    </defs>
    {/* Pins */}
    <g transform="translate(48, 6) rotate(-8)">
      <path d="M11 2 C14 2 15 6 14 10 C13 13 13 16 16 22 C19 28 18 42 15 48 L7 48 C4 42 3 28 6 22 C9 16 9 13 8 10 C7 6 8 2 11 2 Z" fill="#F8FAFC" stroke="#BAE6FD" strokeWidth="1.2" />
      <rect x="7.4" y="13" width="7.2" height="2.3" rx="1" fill="#EF4444" />
      <rect x="7.6" y="16.4" width="6.8" height="2" rx="1" fill="#EF4444" />
    </g>
    <g transform="translate(68, 2) rotate(6)">
      <path d="M11 2 C14 2 15 6 14 10 C13 13 13 16 16 22 C19 28 18 42 15 48 L7 48 C4 42 3 28 6 22 C9 16 9 13 8 10 C7 6 8 2 11 2 Z" fill="#FFFFFF" stroke="#BAE6FD" strokeWidth="1.2" />
      <rect x="7.4" y="13" width="7.2" height="2.3" rx="1" fill="#EF4444" />
      <rect x="7.6" y="16.4" width="6.8" height="2" rx="1" fill="#EF4444" />
    </g>
    <g transform="translate(86, 12) rotate(18)">
      <path d="M11 2 C14 2 15 6 14 10 C13 13 13 16 16 22 C19 28 18 42 15 48 L7 48 C4 42 3 28 6 22 C9 16 9 13 8 10 C7 6 8 2 11 2 Z" fill="#F1F5F9" stroke="#7DD3FC" strokeWidth="1.2" />
      <rect x="7.4" y="13" width="7.2" height="2.3" rx="1" fill="#EF4444" />
    </g>
    {/* Neon Bowling Ball */}
    <circle cx="48" cy="48" r="21" fill="url(#hdrBall)" stroke="#7DD3FC" strokeWidth="2" />
    <ellipse cx="40" cy="38" rx="7.5" ry="3.8" transform="rotate(-24 40 38)" fill="#FFFFFF" opacity="0.4" />
    <circle cx="44" cy="39" r="2.3" fill="#040814" stroke="#60A5FA" strokeWidth="0.9" />
    <circle cx="52" cy="38" r="2.3" fill="#040814" stroke="#60A5FA" strokeWidth="0.9" />
    <circle cx="49" cy="46" r="2.6" fill="#040814" stroke="#60A5FA" strokeWidth="0.9" />
  </svg>
);

/* 3D Gift Box Icon for Daily Rewards Section Header */
const DailyGiftBoxArtwork: React.FC = () => (
  <svg viewBox="0 0 64 64" className="w-12 h-12 shrink-0 drop-shadow-[0_6px_12px_rgba(245,158,11,0.5)]" aria-hidden="true">
    <defs>
      <linearGradient id="giftBoxBody" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FBBF24" />
        <stop offset="100%" stopColor="#B45309" />
      </linearGradient>
      <linearGradient id="giftBoxLid" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#FDE047" />
        <stop offset="100%" stopColor="#D97706" />
      </linearGradient>
    </defs>
    {/* Box Base */}
    <rect x="11" y="26" width="42" height="30" rx="5" fill="url(#giftBoxBody)" stroke="#FEF08A" strokeWidth="1.8" />
    {/* Lid */}
    <rect x="8" y="18" width="48" height="11" rx="3.5" fill="url(#giftBoxLid)" stroke="#FEF9C3" strokeWidth="1.8" />
    {/* Red Ribbon Vertical & Horizontal */}
    <rect x="28" y="18" width="8" height="38" fill="#E11D48" stroke="#FDA4AF" strokeWidth="1" />
    <rect x="11" y="37" width="42" height="7" fill="#E11D48" stroke="#FDA4AF" strokeWidth="1" />
    {/* Ribbon Bow */}
    <path d="M32 18 C24 8, 15 11, 20 18 Z" fill="#F43F5E" stroke="#FBCFE8" strokeWidth="1.2" />
    <path d="M32 18 C40 8, 49 11, 44 18 Z" fill="#F43F5E" stroke="#FBCFE8" strokeWidth="1.2" />
    <circle cx="32" cy="18" r="4" fill="#FB7185" stroke="#FFF1F2" strokeWidth="1.2" />
  </svg>
);

/* Open Overflowing Red-Gold Treasure Chest for DAY 7 */
const Day7GrandChestArtwork: React.FC = () => (
  <svg viewBox="0 0 96 76" className="w-20 h-16 shrink-0 drop-shadow-[0_6px_16px_rgba(244,63,94,0.55)]" aria-hidden="true">
    <defs>
      <linearGradient id="d7OpenLid" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FB7185" />
        <stop offset="55%" stopColor="#E11D48" />
        <stop offset="100%" stopColor="#881337" />
      </linearGradient>
      <linearGradient id="d7OpenBody" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#BE123C" />
        <stop offset="100%" stopColor="#4C0519" />
      </linearGradient>
    </defs>
    {/* Aura */}
    <ellipse cx="48" cy="64" rx="34" ry="7" fill="#F59E0B" opacity="0.32" />
    {/* Open Lid tilted back */}
    <path d="M16 28 C16 14, 28 10, 48 10 C68 10, 80 14, 80 28 Z" fill="url(#d7OpenLid)" stroke="#FDE047" strokeWidth="2.2" />
    {/* Overflowing Gold Coins & Gems */}
    <circle cx="32" cy="30" r="6" fill="#FBBF24" stroke="#FEF08A" strokeWidth="1.2" />
    <circle cx="44" cy="27" r="6.5" fill="#FDE047" stroke="#FEF9C3" strokeWidth="1.2" />
    <circle cx="56" cy="28" r="6" fill="#F59E0B" stroke="#FEF08A" strokeWidth="1.2" />
    <circle cx="65" cy="31" r="5.5" fill="#FBBF24" stroke="#FEF08A" strokeWidth="1.2" />
    <polygon points="36,24 42,24 45,28 39,34 33,28" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="1" />
    <polygon points="52,22 58,22 61,26 55,32 49,26" fill="#EC4899" stroke="#FBCFE8" strokeWidth="1" />
    {/* Chest Base */}
    <rect x="14" y="34" width="68" height="30" rx="6" fill="url(#d7OpenBody)" stroke="#FBBF24" strokeWidth="2.2" />
    {/* Gold Vertical Bands */}
    <rect x="24" y="34" width="6" height="30" fill="#FBBF24" />
    <rect x="66" y="34" width="6" height="30" fill="#FBBF24" />
    {/* Front Clasp */}
    <rect x="41" y="36" width="14" height="14" rx="3.5" fill="#FDE047" stroke="#92400E" strokeWidth="1.4" />
    <polygon points="48,38 52,43 48,48 44,43" fill="#EC4899" />
    {/* Floating Rubies & Sparkles */}
    <polygon points="78,56 85,56 88,61 81.5,68 75,61" fill="#F43F5E" stroke="#FBCFE8" strokeWidth="1.1" />
    <path d="M12 20 L14 15 L16 20 L21 22 L16 24 L14 29 L12 24 L7 22 Z" fill="#FEF08A" />
    <path d="M84 18 L85.5 14 L87 18 L91 19.5 L87 21 L85.5 25 L84 21 L80 19.5 Z" fill="#F9A8D4" />
  </svg>
);

/* Large Glowing Heart + Pedestal Box Artwork for Heart Recovery Section */
const HeartPedestalArtwork: React.FC<{ empty?: boolean }> = ({ empty = false }) => (
  <svg viewBox="0 0 84 84" className="w-16 h-16 shrink-0 drop-shadow-[0_0_16px_rgba(236,72,153,0.65)]" aria-hidden="true">
    <defs>
      <radialGradient id="pedHeartGrad" cx="35%" cy="28%" r="72%">
        <stop offset="0%" stopColor={empty ? '#94A3B8' : '#FBCFE8'} />
        <stop offset="40%" stopColor={empty ? '#475569' : '#F43F5E'} />
        <stop offset="85%" stopColor={empty ? '#334155' : '#DB2777'} />
        <stop offset="100%" stopColor={empty ? '#1E293B' : '#831843'} />
      </radialGradient>
    </defs>
    {/* Glowing Neon Aura Rings */}
    <ellipse cx="42" cy="40" rx="34" ry="26" fill="none" stroke="#F472B6" strokeWidth="1.6" opacity="0.45" />
    <ellipse cx="42" cy="44" rx="28" ry="18" fill="none" stroke="#FDE047" strokeWidth="1.2" opacity="0.4" />
    {/* Golden Pedestal Box */}
    <path d="M22 52 L42 60 L62 52 L62 67 L42 75 L22 67 Z" fill="#B45309" stroke="#FDE047" strokeWidth="1.6" strokeLinejoin="round" />
    <path d="M22 52 L42 44 L62 52 L42 60 Z" fill="#FBBF24" stroke="#FEF9C3" strokeWidth="1.4" strokeLinejoin="round" />
    {/* Floating Glossy 3D Heart */}
    <path
      d="M42 52 C42 52 21 39 21 24.5 C21 17.5 26.8 12.5 33.2 12.5 C37.2 12.5 40.3 14.5 42 17.4 C43.7 14.5 46.8 12.5 50.8 12.5 C57.2 12.5 63 17.5 63 24.5 C63 39 42 52 42 52 Z"
      fill="url(#pedHeartGrad)"
      stroke={empty ? '#64748B' : '#FBCFE8'}
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
    {!empty && (
      <ellipse cx="32" cy="21" rx="5" ry="2.6" transform="rotate(-30 32 21)" fill="#FFFFFF" opacity="0.65" />
    )}
    {/* Sparkles */}
    <path d="M13 24 L15 19 L17 24 L22 26 L17 28 L15 33 L13 28 L8 26 Z" fill="#FBCFE8" />
    <path d="M70 20 L71.5 16 L73 20 L77 21.5 L73 23 L71.5 27 L70 23 L66 21.5 Z" fill="#FEF08A" />
  </svg>
);

/* Crowned Blue-Gold Chest Header Emblem for Treasure Vault */
const VaultHeaderChestArtwork: React.FC = () => (
  <svg viewBox="0 0 64 64" className="w-12 h-12 shrink-0 drop-shadow-[0_6px_14px_rgba(56,189,248,0.55)]" aria-hidden="true">
    <path d="M23 14 L26 6 L32 11 L38 6 L41 14 Z" fill="#FDE047" stroke="#FEF9C3" strokeWidth="1.2" strokeLinejoin="round" />
    <rect x="11" y="29" width="42" height="25" rx="5" fill="#1E3A8A" stroke="#FBBF24" strokeWidth="2" />
    <path d="M11 29 C11 19, 19 14, 32 14 C45 14, 53 19, 53 29 Z" fill="#0284C7" stroke="#FDE047" strokeWidth="2" />
    <rect x="19" y="15" width="5.5" height="39" fill="#F59E0B" />
    <rect x="39.5" y="15" width="5.5" height="39" fill="#F59E0B" />
    <rect x="26" y="24" width="12" height="12" rx="3" fill="#FDE047" stroke="#92400E" strokeWidth="1.3" />
    <polygon points="32,26 36,30 32,34 28,30" fill="#38BDF8" />
  </svg>
);

const DistinctChestArtwork: React.FC<{ chestId: 'normal' | 'ruby' | 'rare' }> = ({ chestId }) => {
  if (chestId === 'normal') {
    return (
      <svg viewBox="0 0 88 76" className="w-20 h-[68px] shrink-0 drop-shadow-[0_0_16px_rgba(56,189,248,0.6)]" aria-hidden="true">
        <defs>
          <linearGradient id="normLid" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#67E8F9" />
            <stop offset="50%" stopColor="#0284C7" />
            <stop offset="100%" stopColor="#1E3A8A" />
          </linearGradient>
          <linearGradient id="normBody" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#0EA5E9" />
            <stop offset="100%" stopColor="#0F172A" />
          </linearGradient>
        </defs>
        <ellipse cx="44" cy="65" rx="32" ry="6" fill="#38BDF8" opacity="0.35" />
        <rect x="12" y="33" width="64" height="30" rx="7" fill="url(#normBody)" stroke="#7DD3FC" strokeWidth="2.2" />
        <path d="M12 33 C12 20, 22 14, 44 14 C66 14, 76 20, 76 33 Z" fill="url(#normLid)" stroke="#BAE6FD" strokeWidth="2.2" />
        <rect x="22" y="15" width="7" height="48" rx="2" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1" />
        <rect x="59" y="15" width="7" height="48" rx="2" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1" />
        <rect x="35" y="25" width="18" height="17" rx="4" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.6" />
        <polygon points="44,28 49,33.5 44,39 39,33.5" fill="#22D3EE" />
      </svg>
    );
  }

  if (chestId === 'ruby') {
    return (
      <svg viewBox="0 0 88 76" className="w-20 h-[68px] shrink-0 drop-shadow-[0_0_16px_rgba(244,63,94,0.6)]" aria-hidden="true">
        <defs>
          <linearGradient id="rubyLid" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FB7185" />
            <stop offset="50%" stopColor="#E11D48" />
            <stop offset="100%" stopColor="#881337" />
          </linearGradient>
          <linearGradient id="rubyBody" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#BE123C" />
            <stop offset="100%" stopColor="#4C0519" />
          </linearGradient>
        </defs>
        <ellipse cx="44" cy="65" rx="32" ry="6" fill="#F43F5E" opacity="0.38" />
        <rect x="11" y="33" width="66" height="30" rx="7" fill="url(#rubyBody)" stroke="#FBBF24" strokeWidth="2.4" />
        <path d="M11 33 C11 20, 21 13, 44 13 C67 13, 77 20, 77 33 Z" fill="url(#rubyLid)" stroke="#FDE047" strokeWidth="2.4" />
        <rect x="21" y="14" width="7" height="49" rx="2" fill="#F59E0B" stroke="#FEF08A" strokeWidth="1" />
        <rect x="60" y="14" width="7" height="49" rx="2" fill="#F59E0B" stroke="#FEF08A" strokeWidth="1" />
        <circle cx="44" cy="34" r="10.5" fill="#FBBF24" stroke="#FEF08A" strokeWidth="1.6" />
        <path d="M44 27.5 L46 31.5 L50.5 32 L47.2 35 L48 39.5 L44 37.3 L40 39.5 L40.8 35 L37.5 32 L42 31.5 Z" fill="#E11D48" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 88 76" className="w-20 h-[68px] shrink-0 drop-shadow-[0_0_16px_rgba(245,158,11,0.6)]" aria-hidden="true">
      <defs>
        <linearGradient id="rareLid" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="45%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#C2410C" />
        </linearGradient>
        <linearGradient id="rareBody" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#EA580C" />
          <stop offset="100%" stopColor="#7C2D12" />
        </linearGradient>
      </defs>
      <ellipse cx="44" cy="65" rx="32" ry="6" fill="#F59E0B" opacity="0.4" />
      <rect x="12" y="33" width="64" height="30" rx="7" fill="url(#rareBody)" stroke="#FDE047" strokeWidth="2.4" />
      <path d="M12 33 C12 19, 22 13, 44 13 C66 13, 76 19, 76 33 Z" fill="url(#rareLid)" stroke="#FEF9C3" strokeWidth="2.4" />
      <rect x="22" y="14" width="6.5" height="49" rx="2" fill="#FEF08A" stroke="#B45309" strokeWidth="1" />
      <rect x="59.5" y="14" width="6.5" height="49" rx="2" fill="#FEF08A" stroke="#B45309" strokeWidth="1" />
      <rect x="35" y="25" width="18" height="17" rx="4" fill="#FEF08A" stroke="#B45309" strokeWidth="1.6" />
      <polygon points="44,28 49,33.5 44,39 39,33.5" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="1" />
    </svg>
  );
};

/* ---------- Distinct Day Color Themes (Days 1..6) ---------- */

const DAY_CARD_THEMES = [
  {
    border: 'border-emerald-400/75',
    bg: 'from-emerald-900/55 via-[#091820] to-[#060B16]',
    dayText: 'text-emerald-300',
    glow: 'shadow-[0_0_16px_rgba(16,185,129,0.28)]',
  },
  {
    border: 'border-amber-400/75',
    bg: 'from-amber-900/50 via-[#17120A] to-[#060B16]',
    dayText: 'text-amber-300',
    glow: 'shadow-[0_0_16px_rgba(245,158,11,0.24)]',
  },
  {
    border: 'border-blue-400/75',
    bg: 'from-blue-900/55 via-[#0A132C] to-[#060B16]',
    dayText: 'text-sky-300',
    glow: 'shadow-[0_0_16px_rgba(56,189,248,0.24)]',
  },
  {
    border: 'border-purple-400/75',
    bg: 'from-purple-900/55 via-[#150E2A] to-[#060B16]',
    dayText: 'text-purple-300',
    glow: 'shadow-[0_0_16px_rgba(168,85,247,0.24)]',
  },
  {
    border: 'border-fuchsia-400/75',
    bg: 'from-fuchsia-900/50 via-[#1F0B26] to-[#060B16]',
    dayText: 'text-pink-300',
    glow: 'shadow-[0_0_16px_rgba(236,72,153,0.25)]',
  },
  {
    border: 'border-cyan-400/75',
    bg: 'from-cyan-900/50 via-[#08192A] to-[#060B16]',
    dayText: 'text-cyan-300',
    glow: 'shadow-[0_0_16px_rgba(34,211,238,0.24)]',
  },
];

export const StoreScreen: React.FC<StoreScreenProps> = ({
  economy,
  nextHeartSec,
  onClaimDaily,
  onRefillHeartsByRuby,
  onOpenHeartRecovery,
  onBack,
}) => {
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const dailyClaimable = canClaimDailyReward(economy);
  const isHeartsFull = economy.hearts >= MAX_HEARTS;
  const hasEnoughRubiesForHeart = economy.rubies >= RUBY_HEART_REFILL_COST;
  const canRubyRefill = !isHeartsFull && hasEnoughRubiesForHeart;

  const daysOneToSix = WEEKLY_DAILY_REWARDS.slice(0, 6);
  const daySeven = WEEKLY_DAILY_REWARDS[6];

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  return (
    <div className="relative min-h-[100dvh] flex flex-col bg-[#050814] text-white max-w-md mx-auto overflow-x-hidden">
      {/* Futuristic Neon Bowling Arena Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 max-w-md mx-auto overflow-hidden z-0"
      >
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% -4%, rgba(56,189,248,0.3), transparent 45%), radial-gradient(circle at 90% 42%, rgba(236,72,153,0.2), transparent 44%), radial-gradient(circle at 12% 76%, rgba(245,158,11,0.12), transparent 45%), linear-gradient(180deg, #050814 0%, #09122B 52%, #050711 100%)',
          }}
        />
        {/* Perspective Bowling Lane Guide Lines */}
        <svg
          viewBox="0 0 400 840"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full opacity-25"
        >
          <line x1="120" y1="0" x2="15" y2="840" stroke="#38BDF8" strokeWidth="1.1" />
          <line x1="165" y1="0" x2="115" y2="840" stroke="#0EA5E9" strokeWidth="0.8" />
          <line x1="200" y1="0" x2="200" y2="840" stroke="#EC4899" strokeWidth="0.9" strokeDasharray="6 10" />
          <line x1="235" y1="0" x2="285" y2="840" stroke="#0EA5E9" strokeWidth="0.8" />
          <line x1="280" y1="0" x2="385" y2="840" stroke="#38BDF8" strokeWidth="1.1" />
        </svg>
        <span className="absolute top-24 left-6 w-1.5 h-1.5 rounded-full bg-cyan-300/65" />
        <span className="absolute top-60 right-8 w-1 h-1 rounded-full bg-pink-300/70" />
        <span className="absolute bottom-36 left-10 w-1 h-1 rounded-full bg-amber-300/65" />
      </div>

      {/* Header + Independent Currency HUD */}
      <header className="relative z-10 px-3 pt-2.5 pb-2.5 bg-gradient-to-b from-[#081028]/95 to-[#060B1B]/90 border-b border-cyan-400/35 shadow-[0_6px_22px_rgba(14,165,233,0.18)] space-y-2.5 shrink-0">
        <div className="flex items-center justify-between gap-2">
          {/* Neon Blue Capsule Back Button */}
          <button
            type="button"
            onClick={() => {
              soundFx.playTap();
              onBack();
            }}
            className="min-h-[40px] px-3.5 rounded-full bg-gradient-to-b from-sky-500/35 to-blue-900/75 hover:from-sky-400/45 hover:to-blue-800/80 text-white text-xs font-black border border-cyan-300/75 shadow-[0_0_14px_rgba(56,189,248,0.45),inset_0_1px_0_rgba(255,255,255,0.3)] active:scale-[0.97] flex items-center gap-1 cursor-pointer transition-all shrink-0"
          >
            <ArrowLeft className="w-4 h-4 stroke-[2.6]" />
            <span>戻る</span>
          </button>

          {/* Crown + SHOP & DAILY BONUS + Star-flanked ストア */}
          <div className="text-center min-w-0 flex-1">
            <svg viewBox="0 0 40 20" className="w-7 h-3.5 mx-auto mb-0.5 drop-shadow-[0_0_8px_rgba(251,191,36,0.75)]" aria-hidden="true">
              <path
                d="M4 18 L7 6 L14 11 L20 2 L26 11 L33 6 L36 18 Z"
                fill="#FBBF24"
                stroke="#FEF08A"
                strokeWidth="1.4"
                strokeLinejoin="round"
              />
            </svg>
            <div className="font-display font-black italic text-[11px] tracking-[0.12em] text-amber-300 uppercase leading-none drop-shadow-[0_0_8px_rgba(251,191,36,0.45)]">
              SHOP &amp; DAILY BONUS
            </div>
            <div className="flex items-center justify-center gap-1.5 mt-0.5">
              <span className="text-amber-300 text-xs" aria-hidden="true">★</span>
              <h1 className="font-black italic text-xl text-white tracking-wider leading-none drop-shadow-[0_2px_10px_rgba(56,189,248,0.5)]">
                ストア
              </h1>
              <span className="text-amber-300 text-xs" aria-hidden="true">★</span>
            </div>
          </div>

          <HeaderBowlingCornerArt />
        </div>

        {/* Independent 3-Slot Currency HUD Strip */}
        <div className="grid grid-cols-3 gap-1.5">
          {/* Coins HUD */}
          <div className="rounded-2xl bg-gradient-to-b from-[#1E1608]/95 to-[#090D1D]/95 border border-amber-400/65 px-2.5 py-1.5 flex items-center gap-1.5 min-w-0 shadow-[0_0_12px_rgba(245,158,11,0.22),inset_0_1px_0_rgba(253,224,71,0.25)]">
            <GoldCoinIcon className="w-6 h-6 shrink-0 drop-shadow-[0_0_6px_rgba(251,191,36,0.55)]" />
            <div className="min-w-0 leading-none">
              <div className="text-[10px] font-bold text-amber-200/85">コイン</div>
              <div className="font-display font-black text-sm text-amber-300 tabular-nums truncate mt-0.5">
                {economy.coins.toLocaleString()}
              </div>
            </div>
          </div>

          {/* Rubies HUD */}
          <div className="rounded-2xl bg-gradient-to-b from-[#240921]/95 to-[#090D1D]/95 border border-fuchsia-400/65 px-2.5 py-1.5 flex items-center gap-1.5 min-w-0 shadow-[0_0_12px_rgba(217,70,239,0.24),inset_0_1px_0_rgba(244,114,182,0.25)]">
            <RubyGemIcon className="w-6 h-6 shrink-0 drop-shadow-[0_0_6px_rgba(236,72,153,0.55)]" />
            <div className="min-w-0 leading-none">
              <div className="text-[10px] font-bold text-pink-200/85">ルビー</div>
              <div className="font-display font-black text-sm text-pink-300 tabular-nums truncate mt-0.5">
                {economy.rubies.toLocaleString()}
              </div>
            </div>
          </div>

          {/* Hearts HUD */}
          <button
            type="button"
            onClick={() => {
              soundFx.playTap();
              onOpenHeartRecovery();
            }}
            className="rounded-2xl bg-gradient-to-b from-[#2A0B20]/95 to-[#090D1D]/95 border border-pink-400/75 hover:border-pink-300 px-2.5 py-1.5 flex items-center justify-between gap-1 min-w-0 text-left shadow-[0_0_12px_rgba(244,63,94,0.26),inset_0_1px_0_rgba(251,113,133,0.25)] active:scale-[0.98] cursor-pointer transition-all"
          >
            <div className="flex items-center gap-1.5 min-w-0">
              <ArcadeHeartIcon
                className="w-6 h-6 shrink-0 drop-shadow-[0_0_6px_rgba(244,63,94,0.6)]"
                empty={economy.hearts === 0}
              />
              <div className="min-w-0 leading-none">
                <div className="font-display font-black text-sm text-white tabular-nums">
                  {economy.hearts}/{MAX_HEARTS}
                </div>
                <div className="font-display font-bold text-[10px] text-pink-200 tabular-nums truncate mt-0.5">
                  {isHeartsFull ? 'FULL' : formatCountdownMMSS(nextHeartSec)}
                </div>
              </div>
            </div>
            {!isHeartsFull && (
              <span className="w-4 h-4 rounded-md bg-pink-500/30 border border-pink-300/60 flex items-center justify-center text-pink-200 shrink-0">
                <Plus className="w-2.5 h-2.5 stroke-[3]" />
              </span>
            )}
          </button>
        </div>
      </header>

      {/* Main Scrollable Content */}
      <main className="relative z-10 flex-1 overflow-y-auto px-3 py-3.5 pb-10 space-y-4">
        {toastMsg && (
          <div className="rounded-2xl bg-gradient-to-r from-emerald-900/95 to-teal-900/95 border border-emerald-400/75 px-3.5 py-2.5 text-xs font-bold text-emerald-100 shadow-[0_0_18px_rgba(16,185,129,0.35)] flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-300 shrink-0" />
            <span>{toastMsg}</span>
          </div>
        )}

        {/* Section 1: Weekly Daily Rewards (Gold Glowing Frame + 4-Col Grid + Large DAY7) */}
        <section className="relative rounded-3xl bg-gradient-to-b from-[#1A1308]/95 via-[#0B1124]/95 to-[#060916]/95 border-2 border-amber-400/80 shadow-[0_0_26px_rgba(245,158,11,0.28),0_5px_0_#78350F] overflow-visible">
          {/* Gold Top Banner Header with Gift Box Pop-out */}
          <div className="rounded-t-[22px] bg-gradient-to-r from-amber-500/85 via-amber-600/70 to-amber-900/40 border-b border-amber-300/40 px-3 py-2 flex items-center gap-2">
            <div className="-mt-4 -mb-2 shrink-0">
              <DailyGiftBoxArtwork />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-black text-white leading-tight drop-shadow">
                デイリー報酬（週間リセット）
              </h2>
              <p className="text-[10px] sm:text-[11px] font-bold text-amber-100/90 leading-snug mt-0.5">
                7日目に近づくほど豪華に！1週間ごとにDay1へリセット
              </p>
            </div>
          </div>

          <div className="p-2.5 space-y-2.5">
            {/* 4-Column Weekly Grid: Row 1 = DAY1-4, Row 2 = DAY5, DAY6, DAY7 (col-span-2) */}
            <div className="grid grid-cols-4 gap-1.5">
              {daysOneToSix.map((item, idx) => {
                const isClaimedThisWeek = idx < economy.dailyStep;
                const isCurrent = idx === economy.dailyStep;
                const theme = DAY_CARD_THEMES[idx] ?? DAY_CARD_THEMES[0];

                return (
                  <div
                    key={item.day}
                    className={`relative rounded-xl p-1.5 min-h-[88px] border flex flex-col items-center justify-between text-center transition-all ${
                      isClaimedThisWeek
                        ? 'bg-gradient-to-b from-emerald-900/70 to-[#061216] border-emerald-400/85 shadow-[0_0_14px_rgba(16,185,129,0.35)]'
                        : isCurrent && dailyClaimable
                        ? 'bg-gradient-to-b from-amber-500/35 via-amber-900/45 to-[#090F1E] border-2 border-amber-300 shadow-[0_0_16px_rgba(251,191,36,0.5)]'
                        : isCurrent
                        ? `bg-gradient-to-b ${theme.bg} border-sky-300/85 shadow-[0_0_14px_rgba(56,189,248,0.3)]`
                        : `bg-gradient-to-b ${theme.bg} ${theme.border} ${theme.glow}`
                    }`}
                  >
                    <div className="w-full flex items-center justify-between px-0.5">
                      <span
                        className={`font-display font-black italic text-[11px] ${
                          isClaimedThisWeek
                            ? 'text-emerald-300'
                            : isCurrent && dailyClaimable
                            ? 'text-amber-200'
                            : theme.dayText
                        }`}
                      >
                        DAY{item.day}
                      </span>

                      {isClaimedThisWeek && (
                        <span className="w-4 h-4 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center shadow-[0_0_8px_rgba(16,185,129,0.9)]">
                          <Check className="w-2.5 h-2.5 stroke-[3.5]" />
                        </span>
                      )}
                    </div>

                    <div className="my-0.5 flex items-center justify-center">
                      {item.coins > 0 && <GoldCoinIcon className="w-7 h-7" />}
                      {item.rubies > 0 && <RubyGemIcon className="w-7 h-7" />}
                    </div>

                    <div className="font-display font-black text-[10px] text-white leading-tight tabular-nums whitespace-nowrap">
                      {item.label}
                    </div>
                  </div>
                );
              })}

              {/* DAY 7 Large Double-Width Card (col-span-2) */}
              {daySeven && (() => {
                const isDay7Claimed = 6 < economy.dailyStep;
                const isDay7Current = economy.dailyStep === 6;

                return (
                  <div
                    className={`col-span-2 relative rounded-xl px-2.5 py-2 min-h-[88px] border-2 flex items-center justify-between gap-1 overflow-hidden ${
                      isDay7Claimed
                        ? 'bg-gradient-to-r from-emerald-950/80 to-slate-950 border-emerald-400/85 shadow-[0_0_18px_rgba(16,185,129,0.35)]'
                        : isDay7Current && dailyClaimable
                        ? 'bg-gradient-to-r from-amber-500/35 via-rose-900/60 to-amber-700/35 border-amber-300 shadow-[0_0_20px_rgba(251,191,36,0.5)]'
                        : 'bg-gradient-to-r from-[#381A08] via-[#4C1030] to-[#1D0C29] border-amber-300/85 shadow-[0_0_18px_rgba(245,158,11,0.3)]'
                    }`}
                  >
                    <div className="relative z-10 flex flex-col justify-between h-full min-w-0">
                      <div className="flex items-center gap-1">
                        <span className="font-display font-black italic text-sm text-amber-300 drop-shadow">
                          DAY{daySeven.day}
                        </span>
                        {isDay7Claimed && (
                          <span className="w-4 h-4 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center shadow">
                            <Check className="w-2.5 h-2.5 stroke-[3.5]" />
                          </span>
                        )}
                      </div>
                      <div className="font-display font-black text-xs text-white leading-tight tabular-nums whitespace-nowrap">
                        {daySeven.label}
                      </div>
                    </div>

                    <div className="-mr-1.5 -my-1 shrink-0">
                      <Day7GrandChestArtwork />
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Bottom Action / Claimed Status Bar */}
            {dailyClaimable ? (
              <button
                type="button"
                onClick={() => {
                  const res = onClaimDaily();
                  if (!res) return;
                  soundFx.playCoinGain();
                  showToast(`DAY ${res.day} 報酬（${res.label}）を受け取りました！`);
                }}
                className="w-full min-h-[46px] px-4 rounded-full bg-gradient-to-b from-amber-300 via-amber-400 to-amber-600 hover:from-amber-200 hover:to-amber-500 text-slate-950 font-black text-xs sm:text-sm border border-amber-100/85 shadow-[0_4px_0_#92400E,0_0_20px_rgba(251,191,36,0.48)] active:translate-y-[2px] active:shadow-[0_2px_0_#92400E] flex items-center justify-center gap-2 cursor-pointer transition-all"
              >
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>本日の報酬（DAY {economy.dailyStep + 1}）を受け取る</span>
              </button>
            ) : (
              <div className="w-full min-h-[42px] px-3 rounded-full bg-[#060B18]/90 border border-slate-700/80 flex items-center justify-center gap-2 text-xs font-bold text-slate-300">
                <Sparkles className="w-4 h-4 text-slate-400 shrink-0" />
                <span>本日の報酬は受取済み（明日また受け取れます）</span>
              </div>
            )}
          </div>
        </section>

        {/* Section 2: Heart Full Recovery (Pink & Magenta Horizontal Panel) */}
        <section className="relative rounded-3xl bg-gradient-to-r from-[#450A38]/95 via-[#250B31]/95 to-[#0D1029]/95 border-2 border-pink-400/75 p-3 shadow-[0_0_26px_rgba(236,72,153,0.3),0_5px_0_#831843]">
          <div className="flex items-center gap-2.5">
            <HeartPedestalArtwork empty={economy.hearts === 0} />

            <div className="flex-1 min-w-0 space-y-2">
              <div>
                <h2 className="text-base font-black text-white leading-tight drop-shadow">
                  ハート全回復
                </h2>
                <p className="text-xs font-bold text-pink-100/90 tabular-nums mt-0.5">
                  現在 {economy.hearts}/{MAX_HEARTS} ·{' '}
                  {isHeartsFull ? '満タン' : `次回復 ${formatCountdownMMSS(nextHeartSec)}`}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!canRubyRefill}
                  onClick={() => {
                    const ok = onRefillHeartsByRuby();
                    if (ok) {
                      soundFx.playHeartRefill();
                      showToast('ルビーでハートを7/7に全回復しました！');
                    }
                  }}
                  className={`flex-1 min-h-[42px] px-2.5 rounded-full font-black text-[11px] sm:text-xs flex items-center justify-center gap-1.5 transition-all ${
                    canRubyRefill
                      ? 'bg-gradient-to-b from-pink-400 via-rose-500 to-fuchsia-700 hover:from-pink-300 hover:to-fuchsia-600 text-white border border-pink-200/75 shadow-[0_3px_0_#831843,0_0_16px_rgba(236,72,153,0.45)] active:translate-y-[1px] cursor-pointer'
                      : 'bg-slate-900/85 text-slate-400 border border-slate-700/80 cursor-not-allowed'
                  }`}
                >
                  <RubyGemIcon className="w-4 h-4 shrink-0" />
                  <span className="truncate">ルビーでハート全回復（7/7）</span>
                </button>

                <button
                  type="button"
                  disabled={!canRubyRefill}
                  onClick={() => {
                    const ok = onRefillHeartsByRuby();
                    if (ok) {
                      soundFx.playHeartRefill();
                      showToast('ルビーでハートを7/7に全回復しました！');
                    }
                  }}
                  className={`min-h-[42px] px-3 rounded-full font-display font-black text-xs tabular-nums shrink-0 transition-all ${
                    canRubyRefill
                      ? 'bg-gradient-to-b from-sky-400 to-blue-600 text-white border border-cyan-200/80 shadow-[0_0_14px_rgba(56,189,248,0.5)] cursor-pointer'
                      : 'bg-slate-900/90 text-sky-200/60 border border-cyan-500/40 cursor-not-allowed'
                  }`}
                >
                  {RUBY_HEART_REFILL_COST} ルビー
                </button>
              </div>
            </div>
          </div>

          {economy.hearts === 0 && (
            <button
              type="button"
              onClick={() => {
                soundFx.playTap();
                onOpenHeartRecovery();
              }}
              className="mt-2.5 w-full min-h-[44px] px-4 rounded-full bg-gradient-to-b from-amber-300 to-amber-600 hover:from-amber-200 hover:to-amber-500 text-slate-950 font-black text-xs sm:text-sm border border-amber-100/75 shadow-[0_3px_0_#92400E,0_0_16px_rgba(245,158,11,0.4)] active:translate-y-[1px] flex items-center justify-between gap-2 cursor-pointer transition-all"
            >
              <span className="flex items-center gap-2">
                <Tv className="w-4 h-4 shrink-0" />
                <span>広告を見てハート全回復（0→7）</span>
              </span>
              <span className="font-display font-black text-xs">無料</span>
            </button>
          )}
        </section>

        {/* Section 3: Treasure Chest Lineup (Electric Blue Frame + Compact Cards) */}
        <section className="relative rounded-3xl bg-gradient-to-b from-[#0E1E44]/95 via-[#081026]/95 to-[#050814]/95 border-2 border-cyan-400/65 p-3 space-y-2.5 shadow-[0_0_26px_rgba(34,211,238,0.22),0_5px_0_#0C4A6E]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="-mt-4 -ml-1 shrink-0">
                <VaultHeaderChestArtwork />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-black text-white leading-tight drop-shadow">
                  宝箱ラインナップ
                </h2>
                <p className="text-[10px] font-bold text-cyan-100/80 leading-snug mt-0.5">
                  今後のアップデートで装備ギアが排出予定（現在は表示のみ）
                </p>
              </div>
            </div>

            <span className="px-3 py-1.5 rounded-full bg-gradient-to-b from-sky-500/35 to-blue-900/80 border border-cyan-300/75 font-display font-black text-[10px] tracking-wider text-white shadow-[0_0_12px_rgba(56,189,248,0.45)] shrink-0">
              PREVIEW
            </span>
          </div>

          <div className="space-y-2.5">
            {STORE_CHESTS.map((chest) => {
              const chestStyle =
                chest.id === 'normal'
                  ? {
                      cardBg: 'from-sky-950/80 via-[#08142C] to-[#060916]',
                      border: 'border-cyan-400/65',
                      subtitleColor: 'text-cyan-300',
                      priceColor: 'text-cyan-300',
                    }
                  : chest.id === 'ruby'
                  ? {
                      cardBg: 'from-rose-950/75 via-[#200B1E] to-[#080713]',
                      border: 'border-rose-400/70',
                      subtitleColor: 'text-pink-300',
                      priceColor: 'text-pink-300',
                    }
                  : {
                      cardBg: 'from-amber-950/75 via-[#241408] to-[#090814]',
                      border: 'border-amber-400/75',
                      subtitleColor: 'text-amber-300',
                      priceColor: 'text-amber-300',
                    };

              return (
                <div
                  key={chest.id}
                  className={`rounded-2xl bg-gradient-to-r ${chestStyle.cardBg} border ${chestStyle.border} px-2.5 py-2.5 flex items-center justify-between gap-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]`}
                >
                  {/* Left: Chest Illustration + Name + Description */}
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <DistinctChestArtwork chestId={chest.id} />
                    <div className="min-w-0">
                      <div
                        className={`font-display font-black text-[10px] tracking-wider uppercase ${chestStyle.subtitleColor}`}
                      >
                        {chest.subtitle}
                      </div>
                      <div className="text-sm font-black text-white leading-tight">
                        {chest.name}
                      </div>
                      <p className="text-[10px] text-slate-300 leading-snug mt-0.5">
                        {chest.description}
                      </p>
                    </div>
                  </div>

                  {/* Right: Price + Disabled Preview Button */}
                  <div className="shrink-0 flex flex-col items-end gap-1.5">
                    <div
                      className={`font-display font-black text-xs sm:text-sm tabular-nums ${chestStyle.priceColor}`}
                    >
                      {chest.priceLabel}
                    </div>
                    <button
                      type="button"
                      disabled
                      aria-disabled="true"
                      className="min-h-[34px] px-2.5 rounded-full bg-slate-900/90 border border-slate-600/80 text-[10px] font-bold text-slate-300 flex items-center gap-1 cursor-not-allowed"
                    >
                      <Lock className="w-3 h-3 text-slate-400 shrink-0" />
                      <span>表示のみ</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
};
