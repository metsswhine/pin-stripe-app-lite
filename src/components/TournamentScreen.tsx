import React, { useState } from 'react';
import { ArrowLeft, Trophy } from 'lucide-react';
import { soundFx } from '../audio/soundFx';

interface TournamentScreenProps {
  onBack: () => void;
  onProceedToTournament: () => void;
}

const TOURNAMENT_BASE_IMAGE =
  '/assets/aistudio/file_00000000a06c820686c8ee12a3669513_7dd80f5d.jpg';

const LaurelWing: React.FC<{ flip?: boolean }> = ({ flip = false }) => (
  <svg
    viewBox="0 0 36 52"
    className={`w-[6.4cqw] h-[9.2cqw] shrink-0 drop-shadow-[0_0_8px_rgba(251,191,36,0.8)] ${
      flip ? '-scale-x-100' : ''
    }`}
    aria-hidden="true"
  >
    <path
      d="M28 48 C13 40, 8 24, 15 6"
      fill="none"
      stroke="#F59E0B"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
    {[
      { cx: 14, cy: 10, r: -42 },
      { cx: 11, cy: 19, r: -55 },
      { cx: 11, cy: 29, r: -68 },
      { cx: 15, cy: 38, r: -82 },
      { cx: 22, cy: 44, r: -102 },
      { cx: 20, cy: 14, r: 22 },
      { cx: 18, cy: 24, r: 10 },
      { cx: 20, cy: 33, r: -6 },
    ].map((leaf, i) => (
      <ellipse
        key={i}
        cx={leaf.cx}
        cy={leaf.cy}
        rx="5.4"
        ry="2.6"
        transform={`rotate(${leaf.r} ${leaf.cx} ${leaf.cy})`}
        fill="#FDE047"
        stroke="#B45309"
        strokeWidth="0.9"
      />
    ))}
  </svg>
);

export const TournamentScreen: React.FC<TournamentScreenProps> = ({
  onBack,
  onProceedToTournament,
}) => {
  const [imgError, setImgError] = useState(false);

  return (
    <div className="min-h-[100dvh] w-full bg-[#020822] flex flex-col items-center justify-start overflow-x-hidden">
      <div className="@container relative w-full max-w-md aspect-[941/1672] bg-[#04103B] text-white overflow-hidden shadow-[0_0_48px_rgba(37,99,235,0.3)] shrink-0">
        {/* Neon Blue 3D Floating Back Button */}
        <button
          type="button"
          onClick={() => {
            soundFx.playTap();
            onBack();
          }}
          className="absolute top-[1.8%] left-[2.6%] z-30 min-h-[36px] px-3 rounded-xl bg-gradient-to-b from-sky-400 to-blue-700 hover:from-sky-300 hover:to-blue-600 border border-cyan-200/85 text-xs font-black text-white flex items-center gap-1 shadow-[0_3px_0_#1E3A8A,0_0_14px_rgba(56,189,248,0.65)] active:translate-y-[1px] cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
          <span>戻る</span>
        </button>

        {!imgError ? (
          <>
            {/* Base Tournament Visual */}
            <img
              src={TOURNAMENT_BASE_IMAGE}
              alt="WORLD BowlingBattleStadium CUP 全5試合を勝ち抜く育成トーナメント"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover block select-none"
            />

            {/* Clean Typography Overlay: RULE 01 Body */}
            <div className="absolute top-[42.3%] left-[26.6%] w-[44.6%] h-[8.1%] z-10 rounded-md bg-gradient-to-br from-[#01114c] via-[#011351] to-[#021c62] shadow-[0_0_8px_4px_#011351] flex items-center px-[1cqw]">
              <p className="text-[2.38cqw] font-bold text-white leading-[1.36] tracking-[-0.01em]">
                Round 1からFinalまで
                <span className="text-amber-300 font-black">全5戦</span>。
                各ラウンド5チーム（準決勝は3強）から対戦相手を選んで勝負します。
                4回戦勝利で育成選手の
                <span className="text-amber-300 font-black">永久保存</span>
                解放！
              </p>
            </div>

            {/* Clean Typography Overlay: REWARD 01 Body */}
            <div className="absolute top-[57.6%] left-[26.6%] w-[45.8%] h-[7.0%] z-10 rounded-md bg-gradient-to-br from-[#0e0f52] via-[#091258] to-[#021f74] shadow-[0_0_8px_4px_#081359] flex items-center px-[1cqw]">
              <p className="text-[2.36cqw] font-bold text-white leading-[1.4] tracking-[-0.01em]">
                最初は全能力「F」からスタート。
                試合に勝つたびに強化ポイントを獲得でき、
                SIZE・WEIGHT・STABILITYを自由に強化可能！
              </p>
            </div>

            {/* Clean Typography Overlay: REWARD 02 Body */}
            <div className="absolute top-[73.1%] left-[37.6%] w-[53.6%] h-[7.2%] z-10 rounded-md bg-gradient-to-r from-[#1a284b] via-[#062451] to-[#01325b] shadow-[0_0_8px_4px_#082550] flex items-center px-[1cqw]">
              <p className="text-[2.42cqw] font-bold text-white leading-[1.42]">
                倒した相手チームから好きなピンを1体仲間にできる。
                10本を超えた仲間はベンチに入り、
                次戦前のフォーメーション画面で交代可能。
              </p>
            </div>
          </>
        ) : (
          /* Fallback layout if base image fails to load */
          <div className="w-full h-full flex flex-col justify-between bg-gradient-to-b from-[#081C61] via-[#0B1248] to-[#040D33] px-4 pt-16 pb-28">
            <div className="text-center space-y-1">
              <Trophy className="w-12 h-12 text-amber-300 mx-auto" />
              <div className="font-display font-black italic text-2xl text-amber-300 arcade-outline-banner">
                WORLD BowlingBattleStadium CUP
              </div>
              <h1 className="text-lg font-black text-white">
                全5試合を勝ち抜く育成トーナメント！
              </h1>
            </div>
            <div className="space-y-3 text-xs font-bold text-white/95">
              <div className="rounded-2xl bg-[#07267A] border-2 border-cyan-300 p-3">
                <div className="text-sm font-black text-amber-300">全5試合・勝ち抜きトーナメント</div>
                <p className="mt-1">Round 1からFinalまで全5戦。4回戦勝利で育成選手の永久保存が解放！</p>
              </div>
              <div className="rounded-2xl bg-[#3D1085] border-2 border-fuchsia-300 p-3">
                <div className="text-sm font-black text-amber-300">勝利ごとにマイプレイヤー強化</div>
                <p className="mt-1">最初は全能力「F」。勝利ごとにSIZE・WEIGHT・STABILITYを自由に強化！</p>
              </div>
              <div className="rounded-2xl bg-[#055256] border-2 border-emerald-300 p-3">
                <div className="text-sm font-black text-amber-300">勝利チームから1人をスカウト</div>
                <p className="mt-1">倒した相手から1体スカウト可能。10本を超えた仲間はベンチで交代！</p>
              </div>
            </div>
          </div>
        )}

        {/* Bottom Checkered Arena Action Zone */}
        <footer className="absolute inset-x-0 bottom-0 h-[16.8%] z-20 flex flex-col items-center justify-center gap-[2.2cqw] px-[6%] pb-[2.2%]">
          <div className="flex items-center justify-center gap-[1.5cqw]">
            <LaurelWing />
            <p className="font-black italic -skew-x-6 text-[4.6cqw] leading-none tracking-tight text-white arcade-outline-banner whitespace-nowrap">
              <span className="text-amber-300">最強</span>
              <span className="text-[3.7cqw] mx-[0.4cqw]">の</span>
              <span className="font-display text-[6.1cqw] text-amber-300">10本</span>
              <span className="ml-[0.4cqw]">を作り上げろ！</span>
            </p>
            <LaurelWing flip />
          </div>

          <button
            type="button"
            onClick={() => {
              soundFx.playSnap();
              onProceedToTournament();
            }}
            className="relative w-full max-w-[82%] h-[13.6cqw] min-h-[48px] rounded-full bg-gradient-to-b from-[#FEF08A] via-[#FBBF24] to-[#EA7A00] hover:from-[#FEF9C3] hover:via-[#FCD34D] hover:to-[#F59E0B] border-[3px] border-[#FFFBEB] shadow-[0_6px_0_#92400E,0_0_26px_rgba(251,191,36,0.75),inset_0_-4px_10px_rgba(180,83,9,0.5)] active:translate-y-[3px] active:scale-[0.985] flex items-center justify-center overflow-hidden cursor-pointer transition-all whitespace-nowrap"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-4 top-1 h-[44%] rounded-full bg-gradient-to-b from-white/75 via-white/30 to-transparent"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-[2px] rounded-full border border-amber-500/70"
            />
            <span className="relative z-10 font-black text-[5.4cqw] tracking-wider text-[#3B1702] arcade-outline-cta">
              大会にエントリー！
            </span>
          </button>
        </footer>
      </div>
    </div>
  );
};
