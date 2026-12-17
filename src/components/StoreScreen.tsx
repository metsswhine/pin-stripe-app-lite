import React, { useId, useState } from 'react';
import {
  ArrowLeft,
  Check,
  History,
  Info,
  KeyRound,
  Plus,
  Sparkles,
  Tv,
  X,
} from 'lucide-react';
import { soundFx } from '../audio/soundFx';
import {
  CHEST_DROP_TABLES,
  MAX_HEARTS,
  RARITY_META,
  STORE_CHESTS,
  STORE_DAILY_OFFER_RUBY_PRICE,
  STORE_FREE_DAILY_RUBIES,
  STORE_TICKET_COIN_PRICE,
  formatCountdownMMSS,
  getRubyHeartRefillCost,
  isEquipmentOwned,
} from '../data/progression';
import {
  ChestTypeId,
  DailyStoreState,
  EconomyState,
  EquipmentInventoryState,
  UnifiedEquipmentEntry,
} from '../types/game';
import {
  CATEGORY_LABELS,
  ChestArtwork,
  EquipmentEntryVisual,
  UpgradeTicketIcon,
} from './GearVisuals';

interface StoreScreenProps {
  economy: EconomyState;
  inventory: EquipmentInventoryState;
  dailyStore: DailyStoreState;
  dailyOffers: UnifiedEquipmentEntry[];
  nextHeartSec: number;
  onClaimStoreFreeRubies: () => boolean;
  onBuyUpgradeTicket: () => boolean;
  onBuyDailyOffer: (entry: UnifiedEquipmentEntry) => {
    isDuplicate: boolean;
    ticketsAwarded: number;
  } | null;
  onRefillHeartsByRuby: () => boolean;
  onOpenHeartRecovery: () => void;
  onBuySilverChest: () => void;
  onWatchAdForChest: (chestId: 'silver' | 'gold') => void;
  onOpenGoldChestWithKey: () => void;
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
    <circle cx="48" cy="48" r="21" fill="url(#hdrBall)" stroke="#7DD3FC" strokeWidth="2" />
    <ellipse cx="40" cy="38" rx="7.5" ry="3.8" transform="rotate(-24 40 38)" fill="#FFFFFF" opacity="0.4" />
    <circle cx="44" cy="39" r="2.3" fill="#040814" stroke="#60A5FA" strokeWidth="0.9" />
    <circle cx="52" cy="38" r="2.3" fill="#040814" stroke="#60A5FA" strokeWidth="0.9" />
    <circle cx="49" cy="46" r="2.6" fill="#040814" stroke="#60A5FA" strokeWidth="0.9" />
  </svg>
);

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
    <ellipse cx="42" cy="40" rx="34" ry="26" fill="none" stroke="#F472B6" strokeWidth="1.6" opacity="0.45" />
    <ellipse cx="42" cy="44" rx="28" ry="18" fill="none" stroke="#FDE047" strokeWidth="1.2" opacity="0.4" />
    <path d="M22 52 L42 60 L62 52 L62 67 L42 75 L22 67 Z" fill="#B45309" stroke="#FDE047" strokeWidth="1.6" strokeLinejoin="round" />
    <path d="M22 52 L42 44 L62 52 L42 60 Z" fill="#FBBF24" stroke="#FEF9C3" strokeWidth="1.4" strokeLinejoin="round" />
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
    <path d="M13 24 L15 19 L17 24 L22 26 L17 28 L15 33 L13 28 L8 26 Z" fill="#FBCFE8" />
    <path d="M70 20 L71.5 16 L73 20 L77 21.5 L73 23 L71.5 27 L70 23 L66 21.5 Z" fill="#FEF08A" />
  </svg>
);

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

function formatDropSummary(chestId: ChestTypeId): string {
  const t = CHEST_DROP_TABLES[chestId];
  const parts: string[] = [];
  if (t.LEGEND > 0) parts.push(`LEGEND ${t.LEGEND}%`);
  if (t.EPIC > 0) parts.push(`EPIC ${t.EPIC}%`);
  if (t.RARE > 0) parts.push(`RARE ${t.RARE}%`);
  if (t.COMMON > 0) parts.push(`COMMON ${t.COMMON}%`);
  return parts.join(' · ');
}

export const StoreScreen: React.FC<StoreScreenProps> = ({
  economy,
  inventory,
  dailyStore,
  dailyOffers,
  nextHeartSec,
  onClaimStoreFreeRubies,
  onBuyUpgradeTicket,
  onBuyDailyOffer,
  onRefillHeartsByRuby,
  onOpenHeartRecovery,
  onBuySilverChest,
  onWatchAdForChest,
  onOpenGoldChestWithKey,
  onBack,
}) => {
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [infoModalTab, setInfoModalTab] = useState<'rates' | 'history' | null>(null);

  const isHeartsFull = economy.hearts >= MAX_HEARTS;
  const rubyHeartCost = getRubyHeartRefillCost(economy.hearts);
  const hasEnoughRubiesForHeart = economy.rubies >= rubyHeartCost;
  const canRubyRefill = !isHeartsFull && rubyHeartCost > 0 && hasEnoughRubiesForHeart;
  const canBuyTicket = economy.coins >= STORE_TICKET_COIN_PRICE;
  const canAffordSilverRuby = economy.rubies >= 50;
  const goldKeysCount = inventory.pendingTournamentGoldChests;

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
      </div>

      {/* Header + Currency HUD */}
      <header className="relative z-10 px-3 pt-2.5 pb-2.5 bg-gradient-to-b from-[#081028]/95 to-[#060B1B]/90 border-b border-cyan-400/35 shadow-[0_6px_22px_rgba(14,165,233,0.18)] space-y-2.5 shrink-0">
        <div className="flex items-center justify-between gap-2">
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
              NEON ARCADE SHOP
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

        {/* 3-Slot Currency HUD Strip */}
        <div className="grid grid-cols-3 gap-1.5">
          <div className="rounded-2xl bg-gradient-to-b from-[#1E1608]/95 to-[#090D1D]/95 border border-amber-400/65 px-2.5 py-1.5 flex items-center gap-1.5 min-w-0 shadow-[0_0_12px_rgba(245,158,11,0.22),inset_0_1px_0_rgba(253,224,71,0.25)]">
            <GoldCoinIcon className="w-6 h-6 shrink-0 drop-shadow-[0_0_6px_rgba(251,191,36,0.55)]" />
            <div className="min-w-0 leading-none">
              <div className="text-[10px] font-bold text-amber-200/85">コイン</div>
              <div className="font-display font-black text-sm text-amber-300 tabular-nums truncate mt-0.5">
                {economy.coins.toLocaleString()}
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-b from-[#240921]/95 to-[#090D1D]/95 border border-fuchsia-400/65 px-2.5 py-1.5 flex items-center gap-1.5 min-w-0 shadow-[0_0_12px_rgba(217,70,239,0.24),inset_0_1px_0_rgba(244,114,182,0.25)]">
            <RubyGemIcon className="w-6 h-6 shrink-0 drop-shadow-[0_0_6px_rgba(236,72,153,0.55)]" />
            <div className="min-w-0 leading-none">
              <div className="text-[10px] font-bold text-pink-200/85">ルビー</div>
              <div className="font-display font-black text-sm text-pink-300 tabular-nums truncate mt-0.5">
                {economy.rubies.toLocaleString()}
              </div>
            </div>
          </div>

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

        {/* Section 1: Daily 4-Slot Featured Shop */}
        <section className="relative rounded-3xl bg-gradient-to-b from-[#171136]/95 via-[#0B1126]/95 to-[#050814]/95 border-2 border-fuchsia-400/75 p-2.5 space-y-2.5 shadow-[0_0_26px_rgba(232,121,249,0.22),0_5px_0_#581C87]">
          <div className="flex items-center justify-between gap-2 px-0.5">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
                <h2 className="text-sm sm:text-base font-black text-white leading-tight drop-shadow">
                  本日のラインナップ
                </h2>
              </div>
              <p className="text-[10px] font-bold text-fuchsia-200/80 leading-snug mt-0.5">
                装備・ボールは日替わり更新 · 所持済みはチケット変換
              </p>
            </div>
            <div className="px-2 py-1 rounded-xl bg-slate-950/90 border border-cyan-400/50 flex items-center gap-1 shrink-0">
              <UpgradeTicketIcon className="w-4 h-4" />
              <span className="font-display font-black text-xs text-cyan-200 tabular-nums">
                {inventory.upgradeTickets}
              </span>
            </div>
          </div>

          {/* 4-Column Side-by-Side Offer Grid */}
          <div className="grid grid-cols-4 gap-1.5">
            {/* Slot 1: Free 15 Rubies */}
            <div
              className={`rounded-2xl p-1.5 border flex flex-col items-center justify-between gap-1.5 text-center min-h-[138px] ${
                dailyStore.freeRubyClaimed
                  ? 'bg-slate-950/80 border-slate-700/80 opacity-70'
                  : 'bg-gradient-to-b from-pink-950/80 via-[#1D0B26] to-[#080B18] border-pink-400/85 shadow-[0_0_14px_rgba(236,72,153,0.3)]'
              }`}
            >
              <span className="px-1.5 py-0.5 rounded bg-pink-500/25 border border-pink-300/50 font-display font-black text-[8.5px] text-pink-200 tracking-wider">
                FREE
              </span>

              <div className="w-10 h-10 rounded-xl bg-slate-950/75 border border-pink-300/30 flex items-center justify-center shrink-0">
                <RubyGemIcon className="w-7 h-7" />
              </div>

              <div className="text-[10.5px] font-black text-white leading-tight">
                {STORE_FREE_DAILY_RUBIES}ルビー
              </div>

              <button
                type="button"
                disabled={dailyStore.freeRubyClaimed}
                onClick={() => {
                  const ok = onClaimStoreFreeRubies();
                  if (!ok) return;
                  soundFx.playCoinGain();
                  showToast(`${STORE_FREE_DAILY_RUBIES}ルビーを無料で受け取りました！`);
                }}
                className={`w-full min-h-[32px] px-1 rounded-xl font-black text-[10.5px] flex items-center justify-center transition-all ${
                  dailyStore.freeRubyClaimed
                    ? 'bg-slate-800 text-slate-400 border border-slate-700 cursor-not-allowed'
                    : 'bg-gradient-to-b from-emerald-300 to-teal-500 hover:from-emerald-200 hover:to-teal-400 text-slate-950 shadow-[0_2px_0_#065F46] cursor-pointer active:translate-y-[1px]'
                }`}
              >
                {dailyStore.freeRubyClaimed ? '受取済' : '無料'}
              </button>
            </div>

            {/* Slot 2: Upgrade Ticket (700 Coins) */}
            <div className="rounded-2xl p-1.5 border bg-gradient-to-b from-cyan-950/75 via-[#0B1730] to-[#070B18] border-cyan-400/80 shadow-[0_0_14px_rgba(34,211,238,0.24)] flex flex-col items-center justify-between gap-1.5 text-center min-h-[138px]">
              <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 border border-cyan-300/45 font-display font-black text-[8.5px] text-cyan-200 tracking-wider">
                TICKET
              </span>

              <div className="w-10 h-10 rounded-xl bg-slate-950/75 border border-cyan-300/30 flex items-center justify-center shrink-0">
                <UpgradeTicketIcon className="w-7 h-7" />
              </div>

              <div className="text-[10px] font-black text-white leading-tight">
                強化チケット
              </div>

              <button
                type="button"
                disabled={!canBuyTicket}
                onClick={() => {
                  const ok = onBuyUpgradeTicket();
                  if (!ok) return;
                  soundFx.playCoinGain();
                  showToast('強化チケット ×1 を購入しました！');
                }}
                className={`w-full min-h-[32px] px-1 rounded-xl font-display font-black text-[10px] tabular-nums flex items-center justify-center gap-0.5 transition-all ${
                  canBuyTicket
                    ? 'bg-gradient-to-b from-amber-300 to-amber-500 hover:from-amber-200 hover:to-amber-400 text-slate-950 shadow-[0_2px_0_#92400E] cursor-pointer active:translate-y-[1px]'
                    : 'bg-slate-900 text-slate-500 border border-slate-700 cursor-not-allowed'
                }`}
              >
                <GoldCoinIcon className="w-3.5 h-3.5 shrink-0" />
                <span>{STORE_TICKET_COIN_PRICE}</span>
              </button>
            </div>

            {/* Slots 3 & 4: Two Daily Rotating Random Common/Rare Items (100 Rubies each) */}
            {dailyOffers.map((entry) => {
              const isPurchased = dailyStore.purchasedOfferKeys.includes(entry.key);
              const isOwned = isEquipmentOwned(inventory, entry.category, entry.id);
              const canAfford = !isPurchased && economy.rubies >= STORE_DAILY_OFFER_RUBY_PRICE;
              const rarityMeta = RARITY_META[entry.rarity];

              return (
                <div
                  key={entry.key}
                  className={`rounded-2xl p-1.5 border flex flex-col items-center justify-between gap-1 text-center min-h-[138px] ${
                    isPurchased
                      ? 'bg-slate-950/80 border-slate-700/80 opacity-70'
                      : entry.rarity === 'RARE'
                      ? 'bg-gradient-to-b from-sky-950/85 via-[#0B1732] to-[#070B18] border-sky-400/80 shadow-[0_0_14px_rgba(56,189,248,0.24)]'
                      : 'bg-gradient-to-b from-slate-800/75 via-[#0E1529] to-[#070B18] border-slate-400/70'
                  }`}
                >
                  <div className="w-full flex items-center justify-center gap-0.5">
                    <span
                      className={`px-1 py-0.5 rounded font-display font-black text-[8px] leading-none border ${rarityMeta.bgClass} ${rarityMeta.borderClass} ${rarityMeta.textClass}`}
                    >
                      {rarityMeta.shortLabel}
                    </span>
                    {isOwned && !isPurchased && (
                      <span className="px-1 py-0.5 rounded bg-cyan-950/90 border border-cyan-400/50 text-[7.5px] font-black text-cyan-200 leading-none">
                        所持
                      </span>
                    )}
                  </div>

                  <div className="w-10 h-10 rounded-xl bg-slate-950/80 border border-white/10 flex items-center justify-center shrink-0 overflow-hidden">
                    <EquipmentEntryVisual entry={entry} size="sm" />
                  </div>

                  <div className="w-full px-0.5">
                    <div className="text-[9.5px] font-black text-white leading-tight line-clamp-2">
                      {entry.name}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => {
                      const res = onBuyDailyOffer(entry);
                      if (!res) return;
                      soundFx.playEquip();
                      if (res.isDuplicate) {
                        showToast(
                          `${entry.name}（所持済み）を強化チケット +${res.ticketsAwarded}枚に変換しました！`
                        );
                      } else {
                        showToast(`${entry.name} を獲得しました！`);
                      }
                    }}
                    className={`w-full min-h-[32px] px-1 rounded-xl font-display font-black text-[10px] tabular-nums flex items-center justify-center gap-0.5 transition-all ${
                      isPurchased
                        ? 'bg-slate-800 text-slate-400 border border-slate-700 cursor-not-allowed'
                        : canAfford
                        ? 'bg-gradient-to-b from-fuchsia-400 via-pink-500 to-rose-600 hover:from-fuchsia-300 hover:to-rose-500 text-white shadow-[0_2px_0_#831843] cursor-pointer active:translate-y-[1px]'
                        : 'bg-slate-900 text-slate-500 border border-slate-700 cursor-not-allowed'
                    }`}
                  >
                    {isPurchased ? (
                      <span>購入済</span>
                    ) : (
                      <>
                        <RubyGemIcon className="w-3.5 h-3.5 shrink-0" />
                        <span>{STORE_DAILY_OFFER_RUBY_PRICE}</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* Section 2: Treasure Chest Lineup (Silver & Gold only) */}
        <section className="relative rounded-3xl bg-gradient-to-b from-[#0E1E44]/95 via-[#081026]/95 to-[#050814]/95 border-2 border-cyan-400/75 p-3 space-y-2.5 shadow-[0_0_26px_rgba(34,211,238,0.22),0_5px_0_#0C4A6E]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="-mt-4 -ml-1 shrink-0">
                <VaultHeaderChestArtwork />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-black text-white leading-tight drop-shadow">
                  宝箱ラインナップ
                </h2>
                <p className="text-[10px] font-bold text-cyan-100/85 leading-snug mt-0.5">
                  重複装備は強化チケットに変換 · 優勝で宝箱のカギGET！
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <div className="px-2 py-1 rounded-xl bg-slate-950/90 border border-amber-400/60 flex items-center gap-1">
                <KeyRound className="w-3.5 h-3.5 text-amber-300" />
                <span className="font-display font-black text-xs text-amber-200 tabular-nums">
                  {goldKeysCount}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            {STORE_CHESTS.map((chest) => {
              const isSilver = chest.id === 'silver';

              const chestStyle = isSilver
                ? {
                    cardBg: 'from-slate-800/80 via-[#17122B] to-[#080713]',
                    border: 'border-slate-300/75',
                    subtitleColor: 'text-purple-300',
                  }
                : {
                    cardBg: 'from-amber-600/30 via-[#281607] to-[#0D0906]',
                    border: 'border-2 border-amber-300 shadow-[0_0_22px_rgba(251,191,36,0.34)]',
                    subtitleColor: 'text-amber-300',
                  };

              return (
                <div
                  key={chest.id}
                  className={`rounded-2xl bg-gradient-to-r ${chestStyle.cardBg} border ${chestStyle.border} px-3 py-2.5 space-y-2.5`}
                >
                  <div className="flex items-center gap-2.5">
                    <ChestArtwork chestId={chest.id} className="w-16 h-14" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <span
                          className={`font-display font-black text-[10px] tracking-wider uppercase ${chestStyle.subtitleColor}`}
                        >
                          {chest.subtitle}
                        </span>
                        {!isSilver && (
                          <span className="font-display font-black text-[9.5px] text-amber-200">
                            ★ EPIC以上確定
                          </span>
                        )}
                      </div>
                      <div className="text-sm font-black text-white leading-tight">
                        {chest.name}
                      </div>
                      <p className="text-[10px] text-slate-300 leading-snug mt-0.5">
                        {chest.description}
                      </p>
                    </div>
                  </div>

                  {/* Dual Action Buttons per Chest */}
                  {isSilver ? (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          soundFx.playSnap();
                          onWatchAdForChest('silver');
                        }}
                        className="min-h-[42px] px-2.5 rounded-xl bg-gradient-to-b from-purple-300 via-fuchsia-400 to-purple-600 hover:from-purple-200 hover:to-purple-500 text-slate-950 font-black text-xs shadow-[0_3px_0_#581C87] flex items-center justify-center gap-1.5 cursor-pointer active:translate-y-[1px] transition-all"
                      >
                        <Tv className="w-3.5 h-3.5 shrink-0" />
                        <span>広告閲覧</span>
                      </button>

                      <button
                        type="button"
                        disabled={!canAffordSilverRuby}
                        onClick={() => {
                          soundFx.playSnap();
                          onBuySilverChest();
                        }}
                        className={`min-h-[42px] px-2.5 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 transition-all ${
                          canAffordSilverRuby
                            ? 'bg-gradient-to-b from-fuchsia-400 via-pink-500 to-rose-600 hover:from-fuchsia-300 hover:to-rose-500 text-white shadow-[0_3px_0_#831843] cursor-pointer active:translate-y-[1px]'
                            : 'bg-slate-900 text-slate-500 border border-slate-700 cursor-not-allowed'
                        }`}
                      >
                        <RubyGemIcon className="w-4 h-4 shrink-0" />
                        <span className="font-display tabular-nums">50ルビー</span>
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          soundFx.playSnap();
                          onWatchAdForChest('gold');
                        }}
                        className="min-h-[42px] px-2.5 rounded-xl bg-gradient-to-b from-amber-300 via-amber-400 to-amber-600 hover:from-amber-200 hover:to-amber-500 text-slate-950 font-black text-xs shadow-[0_3px_0_#92400E] flex items-center justify-center gap-1.5 cursor-pointer active:translate-y-[1px] transition-all"
                      >
                        <Tv className="w-3.5 h-3.5 shrink-0" />
                        <span>広告閲覧</span>
                      </button>

                      <button
                        type="button"
                        disabled={goldKeysCount <= 0}
                        onClick={() => {
                          soundFx.playSnap();
                          onOpenGoldChestWithKey();
                        }}
                        className={`min-h-[42px] px-2.5 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 transition-all ${
                          goldKeysCount > 0
                            ? 'bg-gradient-to-b from-yellow-200 via-amber-300 to-amber-500 hover:from-yellow-100 hover:to-amber-400 text-slate-950 border border-amber-100 shadow-[0_3px_0_#92400E,0_0_14px_rgba(251,191,36,0.45)] cursor-pointer active:translate-y-[1px]'
                            : 'bg-slate-900 text-slate-500 border border-slate-700 cursor-not-allowed'
                        }`}
                      >
                        <KeyRound className="w-4 h-4 shrink-0" />
                        <span>宝箱のカギ</span>
                        <span className="font-display text-[11px] tabular-nums opacity-85">
                          ({goldKeysCount})
                        </span>
                      </button>
                    </div>
                  )}

                  <div className="pt-1 border-t border-white/10 font-display text-[9.5px] font-bold text-slate-300 tabular-nums truncate">
                    排出率：{formatDropSummary(chest.id)}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Drop Table & Chest History Modal Triggers */}
          <div className="grid grid-cols-2 gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => {
                soundFx.playTap();
                setInfoModalTab('rates');
              }}
              className="min-h-[38px] rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-sky-200 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Info className="w-3.5 h-3.5 text-sky-400" />
              <span>排出確率の詳細</span>
            </button>
            <button
              type="button"
              onClick={() => {
                soundFx.playTap();
                setInfoModalTab('history');
              }}
              className="min-h-[38px] rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <History className="w-3.5 h-3.5 text-amber-400" />
              <span>獲得履歴（{inventory.chestHistory.length}）</span>
            </button>
          </div>
        </section>

        {/* Section 3: Heart Full Recovery */}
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
                  {isHeartsFull ? '満タン' : `${rubyHeartCost} ルビー`}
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
      </main>

      {/* Drop Rates & Chest History Modal */}
      {infoModalTab && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full max-w-md bg-[#0B1224] border border-slate-700 rounded-t-3xl sm:rounded-3xl max-h-[82dvh] flex flex-col shadow-2xl overflow-hidden text-white">
            <div className="px-4 py-3 bg-slate-950 border-b border-slate-800 flex items-center justify-between shrink-0">
              <h3 className="text-base font-black">
                {infoModalTab === 'rates' ? '宝箱の排出確率・変換ルール' : '宝箱 獲得履歴'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  soundFx.playTap();
                  setInfoModalTab(null);
                }}
                aria-label="閉じる"
                className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {infoModalTab === 'rates' ? (
                <>
                  {STORE_CHESTS.map((chest) => {
                    const t = CHEST_DROP_TABLES[chest.id];
                    return (
                      <div
                        key={chest.id}
                        className="rounded-2xl bg-slate-900 border border-slate-800 p-3 space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-black text-sm text-white">{chest.name}</span>
                          <span className="font-display text-xs font-bold text-slate-300">
                            {chest.priceLabel}
                          </span>
                        </div>
                        <div className="grid grid-cols-4 gap-1.5 text-center tabular-nums">
                          {(['COMMON', 'RARE', 'EPIC', 'LEGEND'] as const).map((r) => (
                            <div
                              key={r}
                              className="rounded-lg bg-slate-950 border border-slate-800 py-1.5"
                            >
                              <div className={`font-display text-[9px] font-black ${RARITY_META[r].textClass}`}>
                                {r}
                              </div>
                              <div className="font-display text-xs font-black text-white mt-0.5">
                                {t[r]}%
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}

                  <div className="rounded-2xl bg-sky-950/40 border border-sky-400/40 p-3 text-xs text-slate-200 space-y-1.5 leading-relaxed">
                    <div className="font-black text-cyan-300 flex items-center gap-1.5">
                      <UpgradeTicketIcon className="w-4 h-4" />
                      <span>重複装備の変換＆レベル強化</span>
                    </div>
                    <p>
                      すでに所持している装備が排出されると、自動で「強化チケット」に変換されます（COMMON: 1枚 / RARE: 2枚 / EPIC: 3枚 / LEGEND: 5枚）。
                    </p>
                    <p>
                      強化チケットを消費して装備のレベルを最大Lv.5まで上げることができます（Lv1→2: 1枚 / Lv2→3: 2枚 / Lv3→4: 3枚 / Lv4→5: 4枚）。
                    </p>
                  </div>
                </>
              ) : inventory.chestHistory.length === 0 ? (
                <div className="rounded-2xl bg-slate-900 border border-dashed border-slate-700 p-6 text-center text-xs font-bold text-slate-400">
                  まだ宝箱の開封履歴はありません。
                </div>
              ) : (
                <div className="space-y-2">
                  {inventory.chestHistory.map((h) => (
                    <div
                      key={h.id}
                      className="rounded-xl bg-slate-900 border border-slate-800 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-white truncate">
                          {h.itemName}
                          <span className={`ml-1.5 font-display text-[10px] ${RARITY_META[h.rarity].textClass}`}>
                            {h.rarity}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {CATEGORY_LABELS[h.category]} ·{' '}
                          {h.chestId === 'gold'
                            ? 'ゴールド宝箱'
                            : h.chestId === 'silver'
                            ? 'シルバー宝箱'
                            : 'ノーマル宝箱'}
                        </div>
                      </div>
                      <span
                        className={`font-display font-black text-[11px] shrink-0 tabular-nums ${
                          h.isDuplicate ? 'text-cyan-300' : 'text-emerald-300'
                        }`}
                      >
                        {h.isDuplicate ? `重複→チケット+${h.ticketsAwarded}` : 'NEW!'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
