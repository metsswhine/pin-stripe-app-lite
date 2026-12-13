import React, { useId } from 'react';
import {
  BookOpen,
  ChevronRight,
  Play,
  Settings,
  Shield,
  ShoppingBag,
  SlidersHorizontal,
  Swords,
  Trophy,
} from 'lucide-react';
import { MAX_HEARTS, formatCountdownMMSS } from '../data/progression';
import { soundFx } from '../audio/soundFx';
import { EconomyState } from '../types/game';

interface TitleScreenProps {
  economy: EconomyState;
  nextHeartSec: number;
  hasClaimableDaily: boolean;
  onStartTraining: () => void;
  onOpenTournament: () => void;
  onOpenEquipment: () => void;
  onOpenStore: () => void;
  onOpenFormationHub: () => void;
  onOpenDirectory: () => void;
  onOpenHeartRecovery: () => void;
  onOpenRules: () => void;
}

/* ---------- High-Craft Neon Arcade Icons & Illustrations ---------- */

const GoldCoinIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => {
  const uid = useId();
  const rimId = `home-coin-rim-${uid}`;
  const faceId = `home-coin-face-${uid}`;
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
      <circle cx="24" cy="24" r="21" fill={`url(#${rimId})`} stroke="#FEF3C7" strokeWidth="1.5" />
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
  const bodyId = `home-ruby-${uid}`;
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
  const glowId = `home-heart-${uid}`;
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


const CupLaurelCrest: React.FC = () => (
  <svg viewBox="0 0 80 54" className="w-16 h-11 shrink-0" aria-hidden="true">
    <path
      d="M22 44 C11 38, 8 24, 14 12 M25 41 C17 35, 15 25, 19 16"
      fill="none"
      stroke="#FEF08A"
      strokeWidth="3.2"
      strokeLinecap="round"
    />
    <path
      d="M58 44 C69 38, 72 24, 66 12 M55 41 C63 35, 65 25, 61 16"
      fill="none"
      stroke="#FEF08A"
      strokeWidth="3.2"
      strokeLinecap="round"
    />
    <text
      x="40"
      y="32"
      textAnchor="middle"
      fill="#FFFBEB"
      fontSize="16"
      fontWeight="900"
      fontFamily="Outfit, sans-serif"
      letterSpacing="1"
    >
      CUP
    </text>
  </svg>
);

export const TitleScreen: React.FC<TitleScreenProps> = ({
  economy,
  nextHeartSec,
  hasClaimableDaily,
  onStartTraining,
  onOpenTournament,
  onOpenEquipment,
  onOpenStore,
  onOpenFormationHub,
  onOpenDirectory,
  onOpenHeartRecovery,
  onOpenRules,
}) => {
  const isHeartsFull = economy.hearts >= MAX_HEARTS;

  return (
    <div className="relative min-h-[100dvh] flex flex-col justify-between bg-[#050814] text-white max-w-md mx-auto overflow-x-hidden">
      {/* Full-Screen Neon Bowling Arena Artwork Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 max-w-md mx-auto overflow-hidden z-0"
      >
        <img
          src="/assets/aistudio/file_00000000d29c82068a08dce104ce5bfa_092c2371.jpg"
          alt="Bowling Battle Stadium"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-top"
        />
        {/* Top Scrim for HUD Readability */}
        <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#040712]/72 via-[#040712]/28 to-transparent" />
        {/* Bottom Scrim for Action Buttons Readability */}
        <div className="absolute inset-x-0 bottom-0 h-[46%] bg-gradient-to-t from-[#040712]/88 via-[#040712]/46 to-transparent" />
      </div>

      {/* Main Content Container */}
      <div className="relative z-10 flex-1 flex flex-col justify-between px-3.5 pt-2.5 pb-4 gap-2.5">
        {/* 1. Top Header & Independent Currency HUD Panels */}
        <header className="space-y-2 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div className="font-display font-black italic text-xs sm:text-sm tracking-[0.14em] text-cyan-300 drop-shadow-[0_0_10px_rgba(56,189,248,0.55)] truncate">
              NEXT-GEN SPORTS STRATEGY
            </div>

            <button
              type="button"
              onClick={() => {
                soundFx.playTap();
                onOpenRules();
              }}
              className="min-h-[40px] px-3.5 rounded-xl bg-gradient-to-b from-sky-400 to-blue-700 hover:from-sky-300 hover:to-blue-600 border border-cyan-200/65 text-xs font-black text-white flex items-center gap-1.5 shadow-[0_3px_0_#1E3A8A,0_0_16px_rgba(56,189,248,0.45)] active:translate-y-[1px] cursor-pointer transition-all shrink-0"
            >
              <Settings className="w-4 h-4 text-amber-300 shrink-0" />
              <span>試合ルール</span>
            </button>
          </div>

          {/* Independent 3D HUD Panels (Coins: Gold, Rubies: Magenta, Hearts: Pink) */}
          <div className="grid grid-cols-3 gap-1.5">
            {/* Coins HUD */}
            <div className="rounded-2xl bg-gradient-to-b from-[#1E1608]/95 to-[#090D1D]/95 border border-amber-400/65 px-2 py-2 flex items-center gap-1.5 min-w-0 shadow-[0_0_14px_rgba(245,158,11,0.22),inset_0_1px_0_rgba(253,224,71,0.25)]">
              <GoldCoinIcon className="w-6 h-6 shrink-0 drop-shadow-[0_0_6px_rgba(251,191,36,0.55)]" />
              <div className="min-w-0 leading-none">
                <div className="text-[10px] font-bold text-amber-200/85">コイン</div>
                <div className="font-display font-black text-sm text-amber-300 tabular-nums truncate mt-0.5">
                  {economy.coins.toLocaleString()}
                </div>
              </div>
            </div>

            {/* Rubies HUD */}
            <div className="rounded-2xl bg-gradient-to-b from-[#240921]/95 to-[#090D1D]/95 border border-fuchsia-400/65 px-2 py-2 flex items-center gap-1.5 min-w-0 shadow-[0_0_14px_rgba(217,70,239,0.24),inset_0_1px_0_rgba(244,114,182,0.25)]">
              <RubyGemIcon className="w-6 h-6 shrink-0 drop-shadow-[0_0_6px_rgba(236,72,153,0.55)]" />
              <div className="min-w-0 leading-none">
                <div className="text-[10px] font-bold text-pink-200/85">ルビー</div>
                <div className="font-display font-black text-sm text-pink-300 tabular-nums truncate mt-0.5">
                  {economy.rubies.toLocaleString()}
                </div>
              </div>
            </div>

            {/* Hearts HUD (Tap opens Heart Recovery Modal) */}
            <button
              type="button"
              onClick={() => {
                soundFx.playTap();
                onOpenHeartRecovery();
              }}
              className="rounded-2xl bg-gradient-to-b from-[#2A0B20]/95 to-[#090D1D]/95 border border-pink-400/70 hover:border-pink-300 px-2 py-2 flex items-center gap-1.5 min-w-0 text-left shadow-[0_0_14px_rgba(244,63,94,0.26),inset_0_1px_0_rgba(251,113,133,0.25)] active:scale-[0.98] cursor-pointer transition-all"
            >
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
            </button>
          </div>
        </header>

        {/* 2. Open Showcase Window for Background Visual + Tagline */}
        <section className="flex-1 min-h-[190px] sm:min-h-[225px] flex flex-col justify-end">
          <div className="flex justify-start">
            <div className="inline-block -skew-x-10 bg-gradient-to-r from-blue-600/95 via-sky-500/90 to-cyan-500/85 border border-cyan-200/75 px-3 py-1 shadow-[0_0_14px_rgba(56,189,248,0.55)]">
              <p className="skew-x-10 text-[11px] font-black text-white tracking-wide whitespace-nowrap">
                ボウリング × フォーメーション戦略対戦
              </p>
            </div>
          </div>
        </section>

        {/* 3. Main Game Modes & 2x2 Submenu Grid */}
        <main className="flex flex-col gap-2.5 shrink-0">
          {/* Primary CTA: Training Game (Vivid Neon Blue) */}
          <button
            type="button"
            onClick={() => {
              soundFx.playSnap();
              onStartTraining();
            }}
            className="w-full min-h-[68px] px-3.5 py-2.5 rounded-2xl bg-gradient-to-r from-blue-600 via-sky-500 to-blue-600 hover:from-sky-500 hover:to-blue-500 border-2 border-cyan-200/75 text-white shadow-[0_5px_0_#1E3A8A,0_0_22px_rgba(56,189,248,0.52)] active:translate-y-[2px] active:scale-[0.99] flex items-center justify-between gap-2.5 transition-all cursor-pointer"
          >
            <div className="flex items-center gap-3 text-left min-w-0">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-b from-sky-300/35 to-blue-900/60 border border-cyan-200/60 flex items-center justify-center shadow-[inset_0_1px_0_rgba(255,255,255,0.4)] shrink-0">
                <Swords className="w-6 h-6 text-white drop-shadow" />
              </div>
              <div className="min-w-0">
                <div className="font-black text-base sm:text-[17px] leading-tight truncate drop-shadow-xs">
                  トレーニングゲーム
                </div>
                <div className="text-[11px] font-bold text-cyan-50/90 mt-1 truncate">
                  対戦チームを選んで5ラウンド勝負（ハート1消費）
                </div>
              </div>
            </div>

            <div className="px-3 py-2 rounded-xl bg-[#07265E]/80 border border-cyan-200/70 shadow-[0_0_12px_rgba(56,189,248,0.45)] flex items-center gap-1 shrink-0">
              <span className="font-display font-black text-xs tracking-wider text-white">
                PLAY
              </span>
              <Play className="w-3.5 h-3.5 text-cyan-300 fill-cyan-300" />
            </div>
          </button>

          {/* Secondary Mode: Tournament Cup (Gold 3D Panel + CUP Laurel) */}
          <button
            type="button"
            onClick={() => {
              soundFx.playTap();
              onOpenTournament();
            }}
            className="w-full min-h-[64px] px-3.5 py-2.5 rounded-2xl bg-gradient-to-r from-amber-300 via-amber-500 to-amber-600 hover:from-amber-200 hover:to-amber-500 border-2 border-amber-100/80 text-slate-950 shadow-[0_5px_0_#92400E,0_0_20px_rgba(245,158,11,0.42)] active:translate-y-[2px] active:scale-[0.99] flex items-center justify-between gap-2.5 transition-all cursor-pointer"
          >
            <div className="flex items-center gap-3 text-left min-w-0">
              <div className="w-11 h-11 rounded-xl bg-amber-950/20 border border-amber-900/35 flex items-center justify-center shrink-0">
                <Trophy className="w-6 h-6 text-amber-950" />
              </div>
              <div className="min-w-0">
                <div className="font-black text-base sm:text-[17px] leading-tight text-slate-950 truncate">
                  トーナメント大会
                </div>
                <div className="text-[11px] font-extrabold text-amber-950/85 mt-1 truncate">
                  参加ハート1個でクリア・敗退まで挑戦可能
                </div>
              </div>
            </div>

            <CupLaurelCrest />
          </button>

          {/* 4 Submenus in 2x2 Neon Grid */}
          <div className="grid grid-cols-2 gap-2.5">
            {/* 1. Equipment (Purple) */}
            <button
              type="button"
              onClick={() => {
                soundFx.playTap();
                onOpenEquipment();
              }}
              className="min-h-[62px] px-2.5 sm:px-3 py-2.5 rounded-2xl bg-gradient-to-br from-purple-700/90 via-indigo-900/95 to-[#150E2F] hover:from-purple-600 hover:to-indigo-900 border border-purple-400/75 shadow-[0_4px_0_#3B0764,0_0_16px_rgba(168,85,247,0.32)] active:translate-y-[2px] text-left flex items-center justify-between gap-1.5 transition-all cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-purple-500/25 border border-purple-300/55 flex items-center justify-center shrink-0">
                  <Shield className="w-5 h-5 text-purple-200" />
                </div>
                <div className="min-w-0">
                  <div className="font-black text-sm text-white leading-tight">装備</div>
                  <div className="text-[10px] font-bold text-purple-200/85 mt-0.5 truncate">
                    ギア＆ボール設定
                  </div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-purple-200/80 shrink-0" />
            </button>

            {/* 2. Store (Magenta / Pink) */}
            <button
              type="button"
              onClick={() => {
                soundFx.playTap();
                onOpenStore();
              }}
              className="relative min-h-[62px] px-2.5 sm:px-3 py-2.5 rounded-2xl bg-gradient-to-br from-pink-600/90 via-rose-800/95 to-[#2D081D] hover:from-pink-500 hover:to-rose-800 border border-pink-400/80 shadow-[0_4px_0_#831843,0_0_16px_rgba(236,72,153,0.34)] active:translate-y-[2px] text-left flex items-center justify-between gap-1.5 transition-all cursor-pointer"
            >
              {hasClaimableDaily && (
                <span className="absolute -top-2 right-2.5 px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-display font-black text-[9px] tracking-wider shadow-[0_0_10px_rgba(251,191,36,0.75)]">
                  DAILY!
                </span>
              )}
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-pink-500/25 border border-pink-200/55 flex items-center justify-center shrink-0">
                  <ShoppingBag className="w-5 h-5 text-pink-100" />
                </div>
                <div className="min-w-0">
                  <div className="font-black text-sm text-white leading-tight">ストア</div>
                  <div className="text-[10px] font-bold text-pink-100/85 mt-0.5 truncate">
                    報酬・宝箱・回復
                  </div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-pink-200/80 shrink-0" />
            </button>

            {/* 3. Formation (Emerald / Cyan) */}
            <button
              type="button"
              onClick={() => {
                soundFx.playTap();
                onOpenFormationHub();
              }}
              className="min-h-[62px] px-2.5 sm:px-3 py-2.5 rounded-2xl bg-gradient-to-br from-emerald-600/85 via-teal-900/95 to-[#062127] hover:from-emerald-500 hover:to-teal-900 border border-cyan-300/70 shadow-[0_4px_0_#064E3B,0_0_16px_rgba(20,184,166,0.3)] active:translate-y-[2px] text-left flex items-center justify-between gap-1.5 transition-all cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-emerald-400/20 border border-cyan-200/50 flex items-center justify-center shrink-0">
                  <SlidersHorizontal className="w-5 h-5 text-cyan-200" />
                </div>
                <div className="min-w-0">
                  <div className="font-black text-xs sm:text-[13px] text-white leading-tight truncate">
                    フォーメーション
                  </div>
                  <div className="text-[10px] font-bold text-cyan-100/85 mt-0.5 truncate">
                    陣形保存・入替
                  </div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-cyan-200/80 shrink-0" />
            </button>

            {/* 4. Directory (Blue) */}
            <button
              type="button"
              onClick={() => {
                soundFx.playTap();
                onOpenDirectory();
              }}
              className="min-h-[62px] px-2.5 sm:px-3 py-2.5 rounded-2xl bg-gradient-to-br from-sky-600/90 via-blue-900/95 to-[#09183A] hover:from-sky-500 hover:to-blue-800 border border-sky-400/75 shadow-[0_4px_0_#1E3A8A,0_0_16px_rgba(56,189,248,0.3)] active:translate-y-[2px] text-left flex items-center justify-between gap-1.5 transition-all cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-sky-400/20 border border-sky-200/50 flex items-center justify-center shrink-0">
                  <BookOpen className="w-5 h-5 text-sky-100" />
                </div>
                <div className="min-w-0">
                  <div className="font-black text-sm text-white leading-tight">選手名鑑</div>
                  <div className="text-[10px] font-bold text-sky-100/85 mt-0.5 truncate">
                    全ピンの能力一覧
                  </div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-sky-200/80 shrink-0" />
            </button>
          </div>
        </main>
      </div>
    </div>
  );
};
