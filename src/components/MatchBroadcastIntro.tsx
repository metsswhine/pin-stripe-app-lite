import React, { useEffect, useMemo, useState } from 'react';
import { ChevronRight, Shield, SkipForward } from 'lucide-react';
import {
  DECK_X_LIMIT,
  DECK_Y_MAX,
  DECK_Y_MIN,
  FORMATION_PIN_IMAGE,
  PIN_SPRITE_IMAGES,
  PLAYER_TEAM_CHROMA,
  PLAYER_TEAM_CREST,
  getBallById,
  getPinRadius,
} from '../data/pins';
import { soundFx } from '../audio/soundFx';
import { getCrestChromaMode, preloadPinCutouts, useCutoutImage } from '../utils/chromaKey';
import { getTournamentMatchMeta } from '../data/tournament';
import { ArenaStage, BallTypeId, OpponentTeam, PinPosition, PinProfile, TeamSide } from '../types/game';
import { BallAvatar, RankBadge } from './RankBadge';

type IntroStage =
  | 'TOURNAMENT_TITLE'
  | 'VS'
  | 'PLAYER_TOP5'
  | 'PLAYER_BOTTOM5'
  | 'CPU_TOP5'
  | 'CPU_BOTTOM5';

const BASE_STAGE_ORDER: IntroStage[] = [
  'VS',
  'PLAYER_TOP5',
  'PLAYER_BOTTOM5',
  'CPU_TOP5',
  'CPU_BOTTOM5',
];

interface MatchBroadcastIntroProps {
  round: number;
  tournamentMatchNumber?: number;
  stage: ArenaStage;
  playerPins: PinProfile[];
  playerPositions: PinPosition[];
  selectedBallId: BallTypeId;
  opponentTeam: OpponentTeam;
  cpuPositions: PinPosition[];
  cpuStrategyName: string;
  onComplete: () => void;
}

function splitFormationTopAndBottom(
  positions: PinPosition[],
  pins: PinProfile[]
): { top5: { pos: PinPosition; pin: PinProfile }[]; bottom5: { pos: PinPosition; pin: PinProfile }[] } {
  const pinMap = new Map(pins.map((p) => [p.id, p]));
  const combined = positions
    .map((pos) => {
      const pin = pinMap.get(pos.pinId);
      return pin ? { pos, pin } : null;
    })
    .filter((item): item is { pos: PinPosition; pin: PinProfile } => item !== null);

  // Visual top-to-bottom on formation diagram (smaller y = closer to top/pit, tie-break left-to-right)
  const sorted = [...combined].sort((a, b) => {
    if (Math.abs(a.pos.y - b.pos.y) > 2.2) {
      return a.pos.y - b.pos.y;
    }
    return a.pos.x - b.pos.x;
  });

  return {
    top5: sorted.slice(0, 5),
    bottom5: sorted.slice(5, 10),
  };
}

const BroadcastPinPortrait: React.FC<{ pin: PinProfile; side: TeamSide }> = ({ pin, side }) => {
  const cutoutUrl = useCutoutImage(pin.imageUrl, pin.imageChroma ?? 'blue');
  const teamAccent = side === 'PLAYER' ? '#2563EB' : '#DC2626';

  if (pin.imageUrl) {
    return (
      <div className="relative w-[58px] h-[68px] flex items-center justify-center shrink-0">
        {cutoutUrl && (
          <img
            src={cutoutUrl}
            alt={pin.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-contain object-center scale-105 origin-center drop-shadow-[0_4px_10px_rgba(0,0,0,0.65)]"
          />
        )}
      </div>
    );
  }

  return (
    <div className="relative w-[58px] h-[68px] flex items-center justify-center shrink-0">
      <svg viewBox="0 0 36 56" className="w-10 h-14 drop-shadow-[0_4px_8px_rgba(0,0,0,0.65)]" aria-hidden="true">
        <path
          d="M18 3 C14 3 12 6.5 12 10.5 C12 13.5 13.5 15.5 14 18 C11 23 8 29 8 38 C8 46.5 11.5 52 18 52 C24.5 52 28 46.5 28 38 C28 29 25 23 22 18 C22.5 15.5 24 13.5 24 10.5 C24 6.5 22 3 18 3 Z"
          fill="#F8FAFC"
          stroke="#94A3B8"
          strokeWidth="1.5"
        />
        <rect x="13.2" y="15.5" width="9.6" height="2.6" rx="1" fill={teamAccent} />
        <rect x="12.6" y="19.2" width="10.8" height="2" rx="1" fill={pin.stripeColor} />
      </svg>
      <span className="absolute bottom-3 font-display font-black text-[11px] text-slate-900 leading-none">
        {pin.number}
      </span>
    </div>
  );
};

export const MatchBroadcastIntro: React.FC<MatchBroadcastIntroProps> = ({
  round,
  tournamentMatchNumber,
  stage: arenaStage,
  playerPins,
  playerPositions,
  selectedBallId,
  opponentTeam,
  cpuPositions,
  cpuStrategyName,
  onComplete,
}) => {
  const stageOrder = useMemo<IntroStage[]>(
    () => (tournamentMatchNumber ? ['TOURNAMENT_TITLE', ...BASE_STAGE_ORDER] : BASE_STAGE_ORDER),
    [tournamentMatchNumber]
  );
  const [stage, setStage] = useState<IntroStage>(() =>
    tournamentMatchNumber ? 'TOURNAMENT_TITLE' : 'VS'
  );
  const [fadingOutStage, setFadingOutStage] = useState<IntroStage | null>(null);
  const rightFadingOut = fadingOutStage === stage;
  const tournamentMeta = useMemo(
    () => (tournamentMatchNumber ? getTournamentMatchMeta(tournamentMatchNumber) : null),
    [tournamentMatchNumber]
  );

  const formationPinUrl = useCutoutImage(FORMATION_PIN_IMAGE, 'disc');
  const playerCutoutUrl = useCutoutImage(PLAYER_TEAM_CREST, PLAYER_TEAM_CHROMA);
  const playerVisualSrc = playerCutoutUrl;
  const opponentChromaMode = getCrestChromaMode(opponentTeam.crestChroma);
  const opponentCutoutUrl = useCutoutImage(
    opponentChromaMode ? opponentTeam.crestImage : undefined,
    opponentChromaMode ?? 'green'
  );
  const opponentVisualSrc = opponentChromaMode
    ? opponentCutoutUrl
    : opponentTeam.crestImage;

  const equippedBall = useMemo(() => getBallById(selectedBallId), [selectedBallId]);

  const playerSplit = useMemo(
    () => splitFormationTopAndBottom(playerPositions, playerPins),
    [playerPositions, playerPins]
  );

  const cpuSplit = useMemo(
    () => splitFormationTopAndBottom(cpuPositions, opponentTeam.pins),
    [cpuPositions, opponentTeam.pins]
  );

  // Preload pin cutouts for both teams immediately so lineup portraits appear cleanly
  useEffect(() => {
    const allPins = [...playerPins, ...opponentTeam.pins];
    const blueUrls = Array.from(
      new Set([
        ...PIN_SPRITE_IMAGES,
        ...allPins
          .filter((p) => p.imageUrl && (p.imageChroma ?? 'blue') === 'blue')
          .map((p) => p.imageUrl as string),
      ])
    );
    const blueSoftUrls = Array.from(
      new Set(
        allPins
          .filter((p) => p.imageUrl && p.imageChroma === 'blue_soft')
          .map((p) => p.imageUrl as string)
      )
    );
    const blueStrongUrls = Array.from(
      new Set(
        allPins
          .filter((p) => p.imageUrl && p.imageChroma === 'blue_strong')
          .map((p) => p.imageUrl as string)
      )
    );
    const greenUrls = Array.from(
      new Set(
        allPins
          .filter((p) => p.imageUrl && p.imageChroma === 'green')
          .map((p) => p.imageUrl as string)
      )
    );
    const greenSoftUrls = Array.from(
      new Set(
        allPins
          .filter((p) => p.imageUrl && p.imageChroma === 'green_soft')
          .map((p) => p.imageUrl as string)
      )
    );
    const oliveSoftUrls = Array.from(
      new Set(
        allPins
          .filter((p) => p.imageUrl && p.imageChroma === 'olive_soft')
          .map((p) => p.imageUrl as string)
      )
    );
    const navySoftUrls = Array.from(
      new Set(
        allPins
          .filter((p) => p.imageUrl && p.imageChroma === 'navy_soft')
          .map((p) => p.imageUrl as string)
      )
    );
    if (blueUrls.length > 0) preloadPinCutouts(blueUrls, 'blue').catch(() => {});
    if (blueSoftUrls.length > 0) preloadPinCutouts(blueSoftUrls, 'blue_soft').catch(() => {});
    if (blueStrongUrls.length > 0) preloadPinCutouts(blueStrongUrls, 'blue_strong').catch(() => {});
    if (greenUrls.length > 0) preloadPinCutouts(greenUrls, 'green').catch(() => {});
    if (greenSoftUrls.length > 0) preloadPinCutouts(greenSoftUrls, 'green_soft').catch(() => {});
    if (oliveSoftUrls.length > 0) preloadPinCutouts(oliveSoftUrls, 'olive_soft').catch(() => {});
    if (navySoftUrls.length > 0) preloadPinCutouts(navySoftUrls, 'navy_soft').catch(() => {});
  }, [playerPins, opponentTeam.pins]);

  // Broadcast audio + timed auto-progression
  useEffect(() => {
    setFadingOutStage(null);

    if (stage === 'TOURNAMENT_TITLE') {
      soundFx.playTournamentTitleSlam();
      const t = window.setTimeout(() => {
        setStage('VS');
      }, 2550);
      return () => window.clearTimeout(t);
    }

    if (stage === 'VS') {
      soundFx.playBroadcastVsImpact();
      const t = window.setTimeout(() => {
        setStage('PLAYER_TOP5');
      }, 2650);
      return () => window.clearTimeout(t);
    }

    soundFx.playBroadcastLineupPulse();

    if (stage === 'PLAYER_TOP5') {
      const fadeTimer = window.setTimeout(() => setFadingOutStage('PLAYER_TOP5'), 2450);
      const nextTimer = window.setTimeout(() => setStage('PLAYER_BOTTOM5'), 2790);
      return () => {
        window.clearTimeout(fadeTimer);
        window.clearTimeout(nextTimer);
      };
    }

    if (stage === 'PLAYER_BOTTOM5') {
      const fadeTimer = window.setTimeout(() => setFadingOutStage('PLAYER_BOTTOM5'), 2450);
      const nextTimer = window.setTimeout(() => setStage('CPU_TOP5'), 2790);
      return () => {
        window.clearTimeout(fadeTimer);
        window.clearTimeout(nextTimer);
      };
    }

    if (stage === 'CPU_TOP5') {
      const fadeTimer = window.setTimeout(() => setFadingOutStage('CPU_TOP5'), 2450);
      const nextTimer = window.setTimeout(() => setStage('CPU_BOTTOM5'), 2790);
      return () => {
        window.clearTimeout(fadeTimer);
        window.clearTimeout(nextTimer);
      };
    }

    if (stage === 'CPU_BOTTOM5') {
      const finishTimer = window.setTimeout(() => {
        onComplete();
      }, 2700);
      return () => window.clearTimeout(finishTimer);
    }
  }, [stage, onComplete]);

  const handleAdvanceStep = () => {
    soundFx.playTap();
    const idx = stageOrder.indexOf(stage);
    if (idx === -1 || idx >= stageOrder.length - 1) {
      onComplete();
      return;
    }
    setStage(stageOrder[idx + 1]);
  };

  const stageIndex = stageOrder.indexOf(stage);
  const isPlayerStage = stage === 'PLAYER_TOP5' || stage === 'PLAYER_BOTTOM5';
  const isTopGroup = stage === 'PLAYER_TOP5' || stage === 'CPU_TOP5';

  const activeSide: TeamSide = isPlayerStage ? 'PLAYER' : 'CPU';
  const activePositions = isPlayerStage ? playerPositions : cpuPositions;
  const activePins = isPlayerStage ? playerPins : opponentTeam.pins;
  const activePinMap = useMemo(
    () => new Map(activePins.map((p) => [p.id, p])),
    [activePins]
  );

  const activeItems =
    stage === 'PLAYER_TOP5'
      ? playerSplit.top5
      : stage === 'PLAYER_BOTTOM5'
      ? playerSplit.bottom5
      : stage === 'CPU_TOP5'
      ? cpuSplit.top5
      : cpuSplit.bottom5;

  const activeIds = useMemo(
    () => new Set(activeItems.map((item) => item.pin.id)),
    [activeItems]
  );

  const toPercent = (x: number, y: number) => {
    const leftPct = ((x + 48) / 96) * 100;
    const topPct = ((y - 14) / 90) * 100;
    return { leftPct, topPct };
  };

  return (
    <div className="h-[100dvh] flex flex-col bg-[#050914] text-white max-w-md mx-auto overflow-hidden relative select-none">
      {/* Subtle Stadium Broadcast Backdrop */}
      <img
        src={arenaStage.imageUrl}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-top opacity-25 scale-105 pointer-events-none"
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 18%, rgba(56,189,248,0.16), transparent 55%), linear-gradient(180deg, rgba(5,9,20,0.72) 0%, rgba(5,9,20,0.92) 100%)',
        }}
      />

      {/* Top TV Broadcast Bar */}
      <header className="relative z-20 px-3 pt-2.5 pb-2 flex items-center justify-between border-b border-white/10 bg-slate-950/75 backdrop-blur-xs shrink-0">
        <div className="flex items-center gap-2 text-xs font-display font-bold tracking-wider text-slate-200 min-w-0">
          <span className="text-sky-400 font-black shrink-0 text-[11px] tracking-wide">BowlingBattleStadium LIVE</span>
          <span className="text-slate-600" aria-hidden="true">·</span>
          <span className="tabular-nums text-amber-300 truncate">
            {tournamentMeta ? tournamentMeta.eng : `ROUND ${round}`}
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            soundFx.playTap();
            onComplete();
          }}
          className="min-h-[36px] px-3 rounded-lg bg-slate-800/90 hover:bg-slate-700 border border-white/15 text-xs font-bold text-slate-100 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
        >
          <span>スキップ</span>
          <SkipForward className="w-3.5 h-3.5" />
        </button>
      </header>

      {/* Main Broadcast Stage */}
      {stage === 'TOURNAMENT_TITLE' && tournamentMeta ? (
        <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-5 py-6 overflow-hidden animate-impact-recoil">
          {/* Spinning Dramatic Broadcast Rays */}
          <div
            className="animate-slow-spin absolute w-[520px] h-[520px] rounded-full opacity-35 pointer-events-none"
            style={{
              background:
                'repeating-conic-gradient(from 0deg, rgba(251,191,36,0.28) 0deg 10deg, transparent 10deg 26deg)',
            }}
          />

          {/* Expanding Shockwave Ring */}
          <div className="animate-verdict-shockwave absolute w-56 h-56 rounded-full border-4 border-amber-300/75 pointer-events-none" />

          {/* Diagonal Speed Accent Streaks */}
          <div className="pointer-events-none absolute inset-x-0 top-[28%] h-px bg-gradient-to-r from-transparent via-amber-400/70 to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-[28%] h-px bg-gradient-to-r from-transparent via-sky-400/70 to-transparent" />

          <div className="relative z-10 text-center w-full space-y-4">
            <div className="animate-tournament-subtitle font-display text-[10px] font-black tracking-[0.18em] text-amber-300 uppercase">
              BowlingBattleStadium TOURNAMENT · MATCH {tournamentMeta.round}
            </div>

            <div className="animate-tournament-stage-slam py-2">
              <div className="inline-block px-6 py-3 rounded-2xl bg-gradient-to-b from-amber-300 via-amber-400 to-orange-600 border-2 border-white shadow-[0_0_50px_rgba(245,158,11,0.75)]">
                <h1 className="font-display font-black italic text-5xl sm:text-6xl tracking-tight text-slate-950 leading-none drop-shadow-xs">
                  {tournamentMeta.title}
                </h1>
              </div>
            </div>

            <div className="animate-tournament-subtitle font-display font-extrabold text-sm tracking-[0.26em] text-sky-300 uppercase">
              {tournamentMeta.subtitle}
            </div>

            <div className="mt-4 mx-auto max-w-xs rounded-2xl bg-slate-950/85 border border-white/15 px-4 py-2.5 shadow-xl flex items-center justify-center gap-3">
              <span className="font-display font-black text-xs text-sky-300">MY TEAM</span>
              <span className="font-display font-black italic text-sm text-amber-400">VS</span>
              <span className="font-display font-black text-xs text-rose-300 truncate">
                {opponentTeam.name}
              </span>
            </div>
          </div>
        </main>
      ) : stage === 'VS' ? (
        <main className="relative z-10 flex-1 flex flex-col justify-between px-4 py-4 overflow-hidden">
          <div className="text-center">
            <div className="font-display text-[11px] font-bold tracking-[0.22em] text-sky-300">
              OFFICIAL MATCH BROADCAST
            </div>
            <h1 className="font-display font-black text-xl tracking-tight text-white mt-0.5">
              スターティング・マッチアップ
            </h1>
          </div>

          {/* TV Broadcast VS Face-off */}
          <div className="relative flex-1 flex flex-col justify-center gap-3 my-2">
            {/* Home / Player Team Banner */}
            <div className="animate-broadcast-left relative rounded-2xl overflow-hidden border border-sky-400/40 bg-gradient-to-r from-blue-950/95 via-blue-900/80 to-slate-900/90 shadow-[0_14px_34px_rgba(37,99,235,0.35)] p-3.5 flex items-center gap-3.5">
              <div className="relative w-24 h-24 rounded-2xl overflow-hidden border-2 border-sky-300/60 bg-slate-950 shadow-lg shrink-0 flex items-center justify-center">
                {playerVisualSrc && (
                  <img
                    src={playerVisualSrc}
                    alt="MY TEAM"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain p-1"
                  />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-display text-[11px] font-bold tracking-widest text-sky-300">
                  HOME · YOUR TEAM
                </div>
                <div className="font-display font-black text-2xl text-white leading-tight truncate mt-0.5">
                  MY TEAM
                </div>
                <div className="text-xs font-bold text-blue-100/90 mt-1 flex items-center gap-1.5">
                  <BallAvatar ball={equippedBall} size="xs" />
                  <span className="truncate">
                    使用ボール：{equippedBall.name} · {equippedBall.effectTag}
                  </span>
                </div>
              </div>
            </div>

            {/* Center Slanted VS Emblem */}
            <div className="relative z-20 flex items-center justify-center -my-5 pointer-events-none">
              <div className="absolute inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-amber-400/85 to-transparent" />
              <div className="animate-broadcast-vs px-5 py-1.5 rounded-xl bg-gradient-to-b from-amber-400 via-amber-500 to-orange-600 border-2 border-white shadow-[0_0_30px_rgba(245,158,11,0.75)]">
                <span className="font-display font-black italic text-4xl tracking-tighter text-slate-950 leading-none block">
                  VS
                </span>
              </div>
            </div>

            {/* Away / Opponent Team Banner */}
            <div className="animate-broadcast-right relative rounded-2xl overflow-hidden border border-rose-400/40 bg-gradient-to-l from-rose-950/95 via-slate-900/90 to-slate-950/95 shadow-[0_14px_34px_rgba(225,29,72,0.3)] p-3.5 flex items-center justify-between gap-3.5">
              <div className="min-w-0 flex-1 text-right">
                <div className="font-display text-[11px] font-bold tracking-widest text-rose-300">
                  AWAY · {opponentTeam.country} / {opponentTeam.city}
                </div>
                <div className="font-display font-black text-xl sm:text-2xl text-white leading-tight truncate mt-0.5">
                  {opponentTeam.name}
                </div>
                <div className="text-xs font-bold text-amber-300 mt-1 truncate">
                  {opponentTeam.styleTag} · 戦術「{cpuStrategyName}」
                </div>
              </div>
              <div className="relative w-24 h-24 rounded-2xl overflow-hidden border-2 border-rose-300/60 bg-slate-950 shadow-lg shrink-0">
                {opponentVisualSrc && (
                  <img
                    src={opponentVisualSrc}
                    alt={opponentTeam.name}
                    referrerPolicy="no-referrer"
                    className={`w-full h-full ${
                      opponentChromaMode ? 'object-contain p-1' : 'object-cover'
                    }`}
                  />
                )}
              </div>
            </div>
          </div>

          <div className="text-center text-xs font-bold text-slate-300">
            会場：<span className="font-display text-amber-300">{arenaStage.name}</span> · {arenaStage.subtitle}
          </div>
        </main>
      ) : (
        <main className="relative z-10 flex-1 flex flex-col min-h-0 overflow-hidden">
          {/* Team Broadcast Chyron Banner */}
          <div
            className={`px-3 py-2 border-b flex items-center justify-between gap-2 shrink-0 transition-colors duration-300 ${
              isPlayerStage
                ? 'bg-gradient-to-r from-blue-900/90 via-blue-800/70 to-slate-900/90 border-sky-400/35'
                : 'bg-gradient-to-r from-rose-900/90 via-rose-800/70 to-slate-900/90 border-rose-400/35'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-lg border border-white/25 bg-slate-950 shrink-0 overflow-hidden">
                {(isPlayerStage ? playerVisualSrc : opponentVisualSrc) && (
                  <img
                    src={(isPlayerStage ? playerVisualSrc : opponentVisualSrc) as string}
                    alt=""
                    referrerPolicy="no-referrer"
                    className={`w-full h-full ${
                      isPlayerStage || opponentChromaMode
                        ? 'object-contain p-0.5'
                        : 'object-cover'
                    }`}
                  />
                )}
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-display font-bold tracking-widest text-white/80">
                  {isPlayerStage ? 'HOME FORMATION' : `AWAY FORMATION · ${cpuStrategyName}`}
                </div>
                <h2 className="font-display font-black text-base text-white leading-tight truncate">
                  {isPlayerStage ? 'MY TEAM' : opponentTeam.name}
                </h2>
              </div>
            </div>

            <div className="text-right shrink-0">
              <div className="font-display text-[10px] font-bold tracking-wider text-amber-300">
                {isTopGroup ? 'LINEUP 01 - 05' : 'LINEUP 06 - 10'}
              </div>
              <div className="text-xs font-bold text-white">
                {isTopGroup ? '前方5選手' : '後方5選手'}
              </div>
            </div>
          </div>

          {/* Soccer-Broadcast Split Stage: Left Formation Pitch / Right 5 Players */}
          <div className="flex-1 grid grid-cols-12 gap-2.5 px-3 py-2.5 min-h-0">
            {/* Left Column: Tactical Formation Diagram (always visible, lights up 5 active pins) */}
            <div className="col-span-5 flex flex-col min-h-0">
              <div className="flex-1 relative rounded-2xl overflow-hidden border border-white/15 bg-gradient-to-b from-slate-900/95 via-[#0B1D36] to-slate-950/95 shadow-inner">
                {/* Tactical Pitch / Lane Markings */}
                <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-transparent via-white/30 to-transparent" />
                <div className="absolute inset-y-0 left-1/2 w-px bg-white/10" />
                <div className="absolute inset-x-2 top-1/2 h-px bg-white/10" />
                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 rounded-full border border-white/10" />

                {/* Boundary Box */}
                <div
                  className="absolute border border-dashed border-white/20 rounded-lg pointer-events-none"
                  style={{
                    left: `${((-DECK_X_LIMIT + 48) / 96) * 100}%`,
                    right: `${100 - ((DECK_X_LIMIT + 48) / 96) * 100}%`,
                    top: `${((DECK_Y_MIN - 14) / 90) * 100}%`,
                    bottom: `${100 - ((DECK_Y_MAX - 14) / 90) * 100}%`,
                  }}
                />

                <div className="absolute top-1.5 inset-x-0 text-center text-[9px] font-display font-bold tracking-wider text-slate-400">
                  PIT / GOAL
                </div>

                {/* All 10 Formation Nodes */}
                {activePositions.map((pos) => {
                  const pin = activePinMap.get(pos.pinId);
                  if (!pin) return null;
                  const isLit = activeIds.has(pin.id);
                  const { leftPct, topPct } = toPercent(pos.x, pos.y);
                  const baseWidth = Math.round(getPinRadius(pin.size) * 3.8);
                  const baseHeight = Math.round(getPinRadius(pin.size) * 5.8);

                  return (
                    <div
                      key={pin.id}
                      style={{
                        left: `${leftPct}%`,
                        top: `${topPct}%`,
                        width: `${baseWidth}px`,
                        height: `${baseHeight}px`,
                        transform: `translate(-50%, -50%) scale(${isLit ? 1.15 : 0.86})`,
                      }}
                      className={`absolute transition-all duration-300 ease-out flex items-center justify-center ${
                        isLit ? 'z-20 opacity-100' : 'z-10 opacity-30'
                      }`}
                    >
                      {isLit && (
                        <span
                          className={`animate-broadcast-ring absolute bottom-0 w-full h-[38%] rounded-full border-2 ${
                            isPlayerStage ? 'border-sky-300' : 'border-rose-400'
                          }`}
                        />
                      )}

                      <div
                        className={`relative w-full h-full flex items-center justify-center transition-all duration-300 ${
                          isLit
                            ? isPlayerStage
                              ? 'drop-shadow-[0_0_10px_rgba(56,189,248,0.95)]'
                              : 'drop-shadow-[0_0_10px_rgba(251,113,133,0.95)]'
                            : ''
                        }`}
                      >
                        {formationPinUrl ? (
                          <img
                            src={formationPinUrl}
                            alt=""
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <div className="w-[75%] h-[92%] rounded-full bg-white border border-slate-300" />
                        )}
                        <span
                          className="absolute top-[60%] left-1/2 -translate-x-1/2 -translate-y-1/2 font-display font-black text-[9.5px] text-slate-900 leading-none"
                          style={{
                            textShadow: '0 0 3px rgba(255,255,255,0.95)',
                          }}
                        >
                          {pin.number}
                        </span>
                      </div>

                      {isLit && (
                        <span className="absolute -bottom-3.5 left-1/2 -translate-x-1/2 font-display font-bold text-[8px] text-white whitespace-nowrap [text-shadow:0_1px_3px_rgba(0,0,0,0.95)]">
                          {pin.name}
                        </span>
                      )}
                    </div>
                  );
                })}

                <div className="absolute bottom-1.5 inset-x-0 text-center text-[9px] font-bold text-amber-300/90">
                  ↑ 投球側
                </div>
              </div>

              <div className="mt-1.5 flex items-center justify-center gap-1 text-[10px] font-bold text-slate-300">
                <Shield className={`w-3 h-3 ${isPlayerStage ? 'text-sky-400' : 'text-rose-400'}`} />
                <span>{isTopGroup ? '上位5名ハイライト' : '残り5名ハイライト'}</span>
              </div>
            </div>

            {/* Right Column: 5 Highlighted Players (fades out cleanly before swapping to next 5) */}
            <div
              key={stage}
              className={`col-span-7 flex flex-col justify-between gap-1.5 min-h-0 transition-all duration-300 ease-out ${
                rightFadingOut ? 'opacity-0 translate-x-3' : 'opacity-100 translate-x-0'
              }`}
            >
              {activeItems.map(({ pin }, idx) => (
                <div
                  key={pin.id}
                  style={{ animationDelay: `${idx * 65}ms` }}
                  className={`animate-broadcast-card flex-1 min-h-0 rounded-xl border px-2 py-1 flex items-center gap-1.5 shadow-md ${
                    isPlayerStage
                      ? 'bg-slate-900/90 border-sky-400/35'
                      : 'bg-slate-900/90 border-rose-400/35'
                  }`}
                >
                  <BroadcastPinPortrait pin={pin} side={activeSide} />

                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-1">
                      <span
                        className={`font-display font-black text-xs tabular-nums ${
                          isPlayerStage ? 'text-sky-300' : 'text-rose-300'
                        }`}
                      >
                        #{pin.number}
                      </span>
                      <span className="font-bold text-sm text-white truncate">{pin.name}</span>
                    </div>
                    <div className="text-[10px] font-bold text-slate-400 truncate">
                      {pin.role}
                    </div>
                    <div className="flex items-center gap-0.5 mt-1">
                      <span className="text-[9px] font-display font-bold text-slate-400 mr-0.5">
                        SZ/WT/ST
                      </span>
                      <RankBadge rank={pin.size} size="sm" />
                      <RankBadge rank={pin.weight} size="sm" />
                      <RankBadge rank={pin.stability} size="sm" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </main>
      )}

      {/* Bottom Broadcast Timeline & Advance Control */}
      <footer className="relative z-20 px-3 py-2.5 bg-slate-950/85 border-t border-white/10 flex items-center justify-between gap-3 shrink-0">
        <div className="flex-1 flex items-center gap-1.5" aria-hidden="true">
          {stageOrder.map((s, idx) => (
            <div
              key={s}
              className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
                idx < stageIndex
                  ? 'bg-sky-500'
                  : idx === stageIndex
                  ? 'bg-amber-400'
                  : 'bg-slate-800'
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={handleAdvanceStep}
          className="min-h-[40px] px-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
        >
          <span>{stage === 'CPU_BOTTOM5' ? '試合開始' : '次へ'}</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </footer>
    </div>
  );
};
