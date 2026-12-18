import React, { useEffect, useState } from 'react';
import { ArrowLeft, Play, RotateCw, SkipForward, Trophy } from 'lucide-react';
import {
  CEREMONY_CLOSEUP_IMAGE,
  CEREMONY_MARCH_IMAGE,
  CEREMONY_WIDE_IMAGE,
} from '../data/tournament';
import { soundFx } from '../audio/soundFx';
import { TournamentState } from '../types/game';

interface TournamentCeremonyTitleProps {
  savedTournament: TournamentState | null;
  onStartNew: () => void;
  onContinue: () => void;
  onBack: () => void;
}

const CEREMONY_CUTS = [
  {
    image: CEREMONY_WIDE_IMAGE,
    angleTag: 'CAM 01 · OPENING LINEUP',
    caption: 'GRAND OPENING CEREMONY',
    sub: 'ALL CHALLENGERS ON THE ARENA DECK',
    animClass: 'animate-ceremony-a',
  },
  {
    image: CEREMONY_MARCH_IMAGE,
    angleTag: 'CAM 02 · CHAMPIONSHIP LANE',
    caption: 'THE STAGE IS SET',
    sub: 'ROAD TO THE GOLDEN CROWN',
    animClass: 'animate-ceremony-b',
  },
  {
    image: CEREMONY_CLOSEUP_IMAGE,
    angleTag: 'CAM 03 · MARCH PARADE',
    caption: 'ALL RIVALS READY',
    sub: 'WHO WILL CLAIM THE CUP?',
    animClass: 'animate-ceremony-c',
  },
] as const;

const CUT_DURATION_MS = 1600;

export const TournamentCeremonyTitle: React.FC<TournamentCeremonyTitleProps> = ({
  savedTournament,
  onStartNew,
  onContinue,
  onBack,
}) => {
  const [cutIndex, setCutIndex] = useState<number>(0); // 0, 1, 2 -> then 3 = Title Screen
  const isTitlePhase = cutIndex >= CEREMONY_CUTS.length;

  // Preload all 3 ceremony artworks immediately for seamless flash-cut playback
  useEffect(() => {
    CEREMONY_CUTS.forEach((cut) => {
      const preload = new Image();
      preload.referrerPolicy = 'no-referrer';
      preload.src = cut.image;
    });
  }, []);

  useEffect(() => {
    if (isTitlePhase) {
      soundFx.playTournamentTitleSlam();
      return;
    }

    soundFx.playCeremonyCut(cutIndex);
    const timer = window.setTimeout(() => {
      setCutIndex((prev) => prev + 1);
    }, CUT_DURATION_MS);

    return () => window.clearTimeout(timer);
  }, [cutIndex, isTitlePhase]);

  const handleSkip = () => {
    soundFx.playTap();
    setCutIndex(CEREMONY_CUTS.length);
  };

  if (!isTitlePhase) {
    const activeCut = CEREMONY_CUTS[cutIndex];

    return (
      <div className="min-h-[100dvh] w-full bg-black">
        <div className="relative h-[100dvh] max-w-md mx-auto bg-black text-white overflow-hidden select-none">
          {/* Close-Up Sliding Ceremony Cut */}
          <img
            key={cutIndex}
            src={activeCut.image}
            alt={activeCut.caption}
            referrerPolicy="no-referrer"
            className={`absolute inset-0 w-full h-full object-cover object-center ${activeCut.animClass}`}
          />

          {/* Quick Broadcast Flash on Cut Change */}
          <div
            key={`flash-${cutIndex}`}
            aria-hidden="true"
            className="animate-ceremony-flash absolute inset-0 bg-white pointer-events-none z-30"
          />

          {/* Focused Top & Bottom Edge Scrims for Crisp Overlay Readability */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/75 via-black/25 to-transparent pointer-events-none z-10"
          />
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-black/92 via-black/48 to-transparent pointer-events-none z-10"
          />

          {/* Subtle Cinematic Letterbox Hairlines */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-cyan-400 via-amber-300 to-fuchsia-400 pointer-events-none z-20"
          />

          {/* Top Broadcast Tag & Skip */}
          <div className="relative z-30 p-4 flex items-center justify-between gap-2">
            <div className="font-display font-black text-[11px] tracking-[0.18em] text-amber-300 drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] uppercase">
              {activeCut.angleTag}
            </div>

            <button
              type="button"
              onClick={handleSkip}
              className="min-h-[36px] px-3 rounded-lg bg-slate-950/80 hover:bg-slate-800 border border-white/30 text-xs font-bold text-white flex items-center gap-1 cursor-pointer whitespace-nowrap backdrop-blur-xs"
            >
              <span>SKIP</span>
              <SkipForward className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Lower-Third Stadium Chyron */}
          <div className="absolute inset-x-4 bottom-6 z-30 space-y-1.5">
            <div className="font-display font-black text-[11px] tracking-[0.2em] text-amber-300 drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] uppercase">
              OPENING CEREMONY · {cutIndex + 1} / {CEREMONY_CUTS.length}
            </div>
            <h2 className="font-display font-black italic text-3xl tracking-tight text-white drop-shadow-[0_4px_14px_rgba(0,0,0,0.95)]">
              {activeCut.caption}
            </h2>
            <p className="font-display font-bold text-xs tracking-[0.16em] text-sky-300 drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] uppercase">
              {activeCut.sub}
            </p>

            {/* 3-Segment Cut Progress Bar */}
            <div className="grid grid-cols-3 gap-1.5 pt-1.5">
              {CEREMONY_CUTS.map((_, idx) => (
                <div
                  key={idx}
                  className={`h-1 rounded-sm transition-colors ${
                    idx <= cutIndex ? 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.75)]' : 'bg-white/25'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] w-full bg-[#070B16]">
      <div className="relative min-h-[100dvh] max-w-md mx-auto bg-[#070B16] text-white flex flex-col justify-between overflow-hidden select-none">
        {/* Flash entry from the 3rd close-up slide */}
        <div
          aria-hidden="true"
          className="animate-ceremony-flash absolute inset-0 bg-white pointer-events-none z-30"
        />

        {/* Stadium Backdrop */}
        <img
          src={CEREMONY_WIDE_IMAGE}
          alt="Tournament Stadium"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-50 scale-102 pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#060B1E]/72 via-[#070B16]/52 to-[#060B1E]/95 pointer-events-none"
        />

        {/* Top Back Button */}
        <header className="relative z-10 p-3 flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              soundFx.playTap();
              onBack();
            }}
            className="min-h-[38px] px-2.5 rounded-xl bg-slate-900/85 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>戻る</span>
          </button>

          <span className="font-display font-black text-[11px] tracking-[0.2em] text-amber-300 uppercase">
            5-MATCH CHAMPIONSHIP
          </span>
        </header>

        {/* Dramatic Slammed Tournament Title */}
        <div className="relative z-10 px-5 flex-1 flex flex-col items-center justify-center text-center">
          <div className="animate-verdict-doom space-y-3">
            <div className="w-20 h-20 mx-auto rounded-2xl bg-gradient-to-b from-amber-300 via-amber-500 to-orange-600 border-2 border-yellow-100/80 shadow-[0_14px_36px_rgba(245,158,11,0.55)] flex items-center justify-center text-slate-950">
              <Trophy className="w-10 h-10 stroke-[2.2]" />
            </div>

            <div className="space-y-1">
              <div className="font-display font-black text-[11px] tracking-[0.2em] text-sky-300 uppercase">
                BowlingBattleStadium OFFICIAL TOURNAMENT
              </div>
              <h1 className="font-display font-black italic text-5xl leading-[0.94] tracking-tight text-transparent bg-clip-text bg-gradient-to-b from-yellow-100 via-amber-300 to-orange-500 drop-shadow-[0_10px_24px_rgba(0,0,0,0.9)]">
                WORLD CUP
              </h1>
              <p className="text-xs font-bold text-slate-200 pt-1">
                トーナメント大会 · 頂点を目指す全5試合
              </p>
            </div>
          </div>
        </div>

        {/* START & CONTINUE Buttons */}
        <div className="relative z-10 p-5 space-y-3">
          {savedTournament && (
            <button
              type="button"
              onClick={() => {
                soundFx.playSnap();
                onContinue();
              }}
              className="w-full min-h-[60px] px-5 rounded-2xl bg-gradient-to-b from-sky-400 to-blue-700 hover:from-sky-300 hover:to-blue-600 border-t border-white/40 text-white shadow-[0_6px_0_#1E3A8A,0_12px_28px_rgba(37,99,235,0.4)] active:translate-y-[2px] flex items-center justify-between transition-all cursor-pointer"
            >
              <div className="flex items-center gap-3 text-left">
                <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                  <RotateCw className="w-5 h-5 text-white" />
                </div>
                <div>
                  <div className="font-display font-black text-xl tracking-wider leading-none">
                    CONTINUE
                  </div>
                  <div className="text-[11px] font-bold text-blue-100 mt-1 tabular-nums">
                    {savedTournament.playerName} · MATCH {savedTournament.currentMatch} / 5
                  </div>
                </div>
              </div>
              <span className="font-display font-black text-xs tracking-widest text-sky-100 whitespace-nowrap">
                RESUME
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              soundFx.playSnap();
              onStartNew();
            }}
            className="w-full min-h-[60px] px-5 rounded-2xl bg-gradient-to-b from-amber-400 to-amber-600 hover:from-amber-300 hover:to-amber-500 border-t border-white/45 text-slate-950 shadow-[0_6px_0_#92400E,0_12px_28px_rgba(245,158,11,0.35)] active:translate-y-[2px] flex items-center justify-between transition-all cursor-pointer"
          >
            <div className="flex items-center gap-3 text-left">
              <div className="w-10 h-10 rounded-xl bg-slate-950/15 flex items-center justify-center shrink-0">
                <Play className="w-5 h-5 fill-slate-950 text-slate-950" />
              </div>
              <div>
                <div className="font-display font-black text-xl tracking-wider leading-none">
                  START
                </div>
                <div className="text-[11px] font-bold text-slate-900/80 mt-1">
                  {savedTournament ? '新しく選手を作成して1回戦から開始' : '選手を作成して大会に挑戦'}
                </div>
              </div>
            </div>
            <span className="font-display font-black text-xs tracking-widest text-slate-950/80 whitespace-nowrap">
              NEW CUP
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
