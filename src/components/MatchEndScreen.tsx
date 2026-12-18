import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Award, Coins, Flame, Gem, Home, KeyRound, PlayCircle, RotateCcw, SkipForward, Sparkles, Trophy, Tv } from 'lucide-react';
import { soundFx } from '../audio/soundFx';
import { PLAYER_TEAM_CHROMA, PLAYER_TEAM_CREST } from '../data/pins';
import { ArenaStage, MatchOutcomeDetail, MatchRewardResult, OpponentTeam, RoundScore, TeamSide } from '../types/game';
import { getCrestChromaMode, useCutoutImage } from '../utils/chromaKey';
import { Scoreboard } from './Scoreboard';
import { ChestArtwork } from './GearVisuals';

interface MatchEndScreenProps {
  rounds: RoundScore[];
  playerWins: number;
  cpuWins: number;
  draws: number;
  matchWinner: TeamSide | 'DRAW';
  decidedByTiebreaker: boolean;
  outcomeDetail?: MatchOutcomeDetail;
  opponentTeam: OpponentTeam;
  stage?: ArenaStage;
  matchMode?: 'TRAINING' | 'TOURNAMENT';
  tournamentMatchNumber?: number;
  pendingTournamentGoldChests?: number;
  matchReward?: MatchRewardResult | null;
  onOpenTournamentGoldChest?: () => void;
  onTournamentProceed?: () => void;
  onTournamentRetry?: () => void;
  onTournamentGameOverExit?: () => void;
  onPlayAgain: () => void;
  onBackToTitle: () => void;
}

interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  rot: number;
  vRot: number;
  color: string;
  alpha: number;
}

const CONFETTI_COLORS = ['#FACC15', '#38BDF8', '#FFFFFF', '#FB923C', '#34D399', '#F472B6'];

export const MatchEndScreen: React.FC<MatchEndScreenProps> = ({
  rounds,
  playerWins,
  cpuWins,
  draws,
  matchWinner,
  decidedByTiebreaker,
  outcomeDetail,
  opponentTeam,
  stage,
  matchMode = 'TRAINING',
  tournamentMatchNumber,
  pendingTournamentGoldChests = 0,
  matchReward = null,
  onOpenTournamentGoldChest,
  onTournamentProceed,
  onTournamentRetry,
  onTournamentGameOverExit,
  onPlayAgain,
  onBackToTitle,
}) => {
  const playedRounds = useMemo(
    () =>
      rounds.filter(
        (r) => r.winner !== null || r.playerAttackKnocked !== null || r.cpuAttackKnocked !== null
      ),
    [rounds]
  );

  const playerTotal = useMemo(
    () => playedRounds.reduce((acc, r) => acc + (r.playerAttackKnocked ?? 0), 0),
    [playedRounds]
  );
  const cpuTotal = useMemo(
    () => playedRounds.reduce((acc, r) => acc + (r.cpuAttackKnocked ?? 0), 0),
    [playedRounds]
  );

  const sortedPlayerScores = useMemo(
    () =>
      playedRounds
        .map((r) => r.playerAttackKnocked ?? 0)
        .sort((a, b) => b - a),
    [playedRounds]
  );
  const sortedCpuScores = useMemo(
    () =>
      playedRounds
        .map((r) => r.cpuAttackKnocked ?? 0)
        .sort((a, b) => b - a),
    [playedRounds]
  );

  const isWin = matchWinner === 'PLAYER';
  const isDraw = matchWinner === 'DRAW';
  const isTournamentGameOver = matchMode === 'TOURNAMENT' && !isWin;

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

  const [revealedCount, setRevealedCount] = useState<number>(0);
  const [showTiebreakerBeat, setShowTiebreakerBeat] = useState<boolean>(false);
  const [verdictRevealed, setVerdictRevealed] = useState<boolean>(false);
  const [adModalOpen, setAdModalOpen] = useState<boolean>(false);
  const [adSecondsLeft, setAdSecondsLeft] = useState<number>(4);

  useEffect(() => {
    if (!adModalOpen || adSecondsLeft <= 0) return;
    const timer = window.setTimeout(() => {
      setAdSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [adModalOpen, adSecondsLeft]);

  const confettiCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const verdictSoundPlayedRef = useRef<boolean>(false);

  // Staged sequence: reveal rounds one by one ("ドン！ドン！"), then slam WIN/LOSE from foreground
  useEffect(() => {
    verdictSoundPlayedRef.current = false;
    setRevealedCount(0);
    setShowTiebreakerBeat(false);
    setVerdictRevealed(false);

    if (playedRounds.length === 0) {
      setVerdictRevealed(true);
      soundFx.playMatchVerdict(matchWinner);
      return;
    }

    const timers: number[] = [];

    playedRounds.forEach((r, idx) => {
      const t = window.setTimeout(() => {
        setRevealedCount(idx + 1);
        soundFx.playRoundRevealStep(r.winner, idx);
      }, 360 + idx * 620);
      timers.push(t);
    });

    const afterRoundsMs = 360 + (playedRounds.length - 1) * 620 + 620;

    if (decidedByTiebreaker) {
      timers.push(
        window.setTimeout(() => {
          setShowTiebreakerBeat(true);
          soundFx.playTap();
        }, afterRoundsMs)
      );
      timers.push(
        window.setTimeout(() => {
          setShowTiebreakerBeat(false);
          setVerdictRevealed(true);
          if (!verdictSoundPlayedRef.current) {
            verdictSoundPlayedRef.current = true;
            soundFx.playMatchVerdict(matchWinner);
          }
        }, afterRoundsMs + 720)
      );
    } else {
      timers.push(
        window.setTimeout(() => {
          setVerdictRevealed(true);
          if (!verdictSoundPlayedRef.current) {
            verdictSoundPlayedRef.current = true;
            soundFx.playMatchVerdict(matchWinner);
          }
        }, afterRoundsMs)
      );
    }

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [playedRounds, decidedByTiebreaker, matchWinner]);

  const handleSkipReveal = () => {
    soundFx.playTap();
    setRevealedCount(playedRounds.length);
    setShowTiebreakerBeat(false);
    setVerdictRevealed(true);
    if (!verdictSoundPlayedRef.current) {
      verdictSoundPlayedRef.current = true;
      soundFx.playMatchVerdict(matchWinner);
    }
  };

  // Victory Confetti Cannon Canvas
  useEffect(() => {
    if (!verdictRevealed || !isWin) return;
    const canvas = confettiCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = canvas.clientWidth || 390;
    const height = canvas.clientHeight || 800;
    canvas.width = width * dpr;
    canvas.height = height * dpr;

    const pieces: ConfettiPiece[] = [];
    // Dual side-cannon initial burst
    for (let i = 0; i < 95; i++) {
      const fromLeft = i % 2 === 0;
      const angle = fromLeft
        ? -Math.PI * (0.18 + Math.random() * 0.34)
        : -Math.PI * (0.48 + Math.random() * 0.34);
      const speed = 260 + Math.random() * 340;
      pieces.push({
        x: fromLeft ? width * 0.08 : width * 0.92,
        y: height * (0.34 + Math.random() * 0.18),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        w: 6 + Math.random() * 6,
        h: 4 + Math.random() * 4,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 11,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        alpha: 1,
      });
    }

    let rafId = 0;
    let lastTs = performance.now();
    let elapsed = 0;

    const loop = (now: number) => {
      const dt = Math.min(0.033, Math.max(0.008, (now - lastTs) / 1000));
      lastTs = now;
      elapsed += dt;

      // Top gentle celebration flutter for first 2.5s
      if (elapsed < 2.6 && pieces.length < 155 && Math.random() < 0.45) {
        pieces.push({
          x: Math.random() * width,
          y: -12,
          vx: (Math.random() - 0.5) * 65,
          vy: 90 + Math.random() * 90,
          w: 6 + Math.random() * 5,
          h: 4 + Math.random() * 4,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 8,
          color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
          alpha: 0.95,
        });
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.save();
      ctx.scale(dpr, dpr);

      let alive = false;
      for (const p of pieces) {
        p.vy += 320 * dt;
        p.vx *= 0.985;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vRot * dt;
        if (elapsed > 3.2) {
          p.alpha = Math.max(0, p.alpha - dt * 0.55);
        }
        if (p.y < height + 30 && p.alpha > 0.02) {
          alive = true;
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.w * 0.5, -p.h * 0.5, p.w, p.h);
          ctx.restore();
        }
      }

      ctx.restore();
      if (alive || elapsed < 3.0) {
        rafId = requestAnimationFrame(loop);
      }
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [verdictRevealed, isWin]);

  // Live running tallies during round-by-round reveal
  const visibleRounds = playedRounds.slice(0, revealedCount);
  const livePlayerWins = visibleRounds.filter((r) => r.winner === 'PLAYER').length;
  const liveCpuWins = visibleRounds.filter((r) => r.winner === 'CPU').length;
  const liveDraws = visibleRounds.filter((r) => r.winner === 'DRAW').length;
  const livePlayerTotal = visibleRounds.reduce((acc, r) => acc + (r.playerAttackKnocked ?? 0), 0);
  const liveCpuTotal = visibleRounds.reduce((acc, r) => acc + (r.cpuAttackKnocked ?? 0), 0);

  // Match Highlights for bonus award pill
  const bestPlayerRound = useMemo(() => {
    if (playedRounds.length === 0) return null;
    return playedRounds.reduce((best, r) =>
      (r.playerAttackKnocked ?? 0) > (best.playerAttackKnocked ?? 0) ? r : best
    );
  }, [playedRounds]);

  const battleTag = useMemo(() => {
    const reason = outcomeDetail?.reason;
    if (reason === 'SUDDEN_DEATH') {
      const sdNum = (outcomeDetail?.suddenDeathRound ?? 6) - 5;
      return isWin ? `サドンデス第${sdNum}戦を制覇！` : `サドンデス第${sdNum}戦の末に惜敗…`;
    }
    if (reason === 'HIGH_SCORE_COUNT' && outcomeDetail?.decidingPinCount !== undefined) {
      const pCnt = outcomeDetail.playerPinCount ?? 0;
      const cCnt = outcomeDetail.cpuPinCount ?? 0;
      return isWin
        ? `${outcomeDetail.decidingPinCount}本倒した回数（${pCnt}回 vs ${cCnt}回）で勝利！`
        : `${outcomeDetail.decidingPinCount}本倒した回数（${pCnt}回 vs ${cCnt}回）で惜敗…`;
    }
    if (isWin) {
      if (cpuWins === 0 && playerWins >= 3) return 'ストレート完全勝利！';
      if (decidedByTiebreaker) return '総倒ピン差で激戦を制覇！';
      const trailedEarlier =
        playedRounds.length >= 3 && playedRounds[0]?.winner === 'CPU';
      if (trailedEarlier) return '見事な逆転勝利！';
      return '勝利のストライクフィニッシュ！';
    }
    if (isDraw) {
      return matchMode === 'TOURNAMENT'
        ? '完全互角の引き分け決着！'
        : '完全互角のドロー決着！（勝利数・総倒ピン・内訳すべて同数）';
    }
    if (decidedByTiebreaker) return '総倒ピン数であと一歩の惜敗…';
    if (playerWins >= 2) return 'フルセット級の接戦…あと一歩！';
    return '陣形・ボールを練り直してリベンジだ！';
  }, [outcomeDetail, isWin, isDraw, cpuWins, playerWins, decidedByTiebreaker, playedRounds, matchMode]);

  const pinSharePct = useMemo(() => {
    const sum = playerTotal + cpuTotal;
    if (sum <= 0) return 50;
    return Math.round((playerTotal / sum) * 100);
  }, [playerTotal, cpuTotal]);

  return (
    <div className="min-h-[100dvh] relative flex flex-col justify-between bg-[#060A15] text-white px-4 py-5 max-w-md mx-auto overflow-hidden select-none">
      {/* Subtle Arena Backdrop */}
      {stage?.imageUrl && (
        <img
          src={stage.imageUrl}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-top opacity-20 scale-105 pointer-events-none"
        />
      )}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: verdictRevealed
            ? isWin
              ? 'radial-gradient(circle at 50% 20%, rgba(250,204,21,0.20), transparent 55%), linear-gradient(180deg, rgba(6,10,21,0.72) 0%, rgba(6,10,21,0.96) 100%)'
              : isDraw
              ? 'radial-gradient(circle at 50% 20%, rgba(148,163,184,0.16), transparent 55%), linear-gradient(180deg, rgba(6,10,21,0.75) 0%, rgba(6,10,21,0.96) 100%)'
              : 'radial-gradient(circle at 50% 20%, rgba(225,29,72,0.22), transparent 55%), linear-gradient(180deg, rgba(6,10,21,0.78) 0%, rgba(6,10,21,0.97) 100%)'
            : 'linear-gradient(180deg, rgba(6,10,21,0.78) 0%, rgba(6,10,21,0.96) 100%)',
        }}
      />

      {/* Victory Confetti Cannon Layer */}
      {verdictRevealed && isWin && (
        <canvas
          ref={confettiCanvasRef}
          aria-hidden="true"
          className="absolute inset-0 w-full h-full pointer-events-none z-30"
        />
      )}

      <div className={`relative z-10 space-y-3.5 ${verdictRevealed ? 'animate-impact-recoil' : ''}`}>
        {/* Top Broadcast Bar + Skip */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-display font-bold tracking-widest text-slate-300">
            <span className="text-sky-400 font-black">BowlingBattleStadium</span>
            <span className="text-slate-600" aria-hidden="true">·</span>
            <span className="text-amber-300">OFFICIAL RESULT</span>
          </div>

          {!verdictRevealed && (
            <button
              type="button"
              onClick={handleSkipReveal}
              className="min-h-[32px] px-2.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 border border-white/15 text-[11px] font-bold text-slate-100 flex items-center gap-1 cursor-pointer"
            >
              <span>スキップ</span>
              <SkipForward className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Hero Verdict Card OR Live Anticipation Header */}
        {verdictRevealed ? (
          <div className="relative">
            {/* Impact shockwave burst ring */}
            <div
              aria-hidden="true"
              className={`animate-verdict-shockwave pointer-events-none absolute -inset-2 rounded-3xl border-2 ${
                isWin ? 'border-amber-300/70' : isDraw ? 'border-slate-300/50' : 'border-rose-500/70'
              }`}
            />

            <div
              className={`animate-verdict-doom relative rounded-3xl overflow-hidden px-5 py-5 text-white shadow-[0_22px_60px_rgba(0,0,0,0.8)] border-2 text-center ${
                isWin
                  ? 'bg-gradient-to-br from-blue-600 via-indigo-800 to-slate-950 border-amber-300/80'
                  : isDraw
                  ? 'bg-gradient-to-br from-slate-700 via-slate-800 to-slate-950 border-slate-400/60'
                  : 'bg-gradient-to-br from-rose-700 via-red-950 to-slate-950 border-rose-400/75'
              }`}
            >
              {/* Rotating golden sunburst behind WIN */}
              {isWin && (
                <div
                  aria-hidden="true"
                  className="animate-slow-spin pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[380px] h-[380px] opacity-20"
                  style={{
                    background:
                      'repeating-conic-gradient(from 0deg, rgba(250,204,21,0.55) 0deg 12deg, transparent 12deg 24deg)',
                  }}
                />
              )}

              {/* Team Crest Face-Off Pill */}
              <div className="relative flex items-center justify-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-xl overflow-hidden border border-sky-300/70 bg-slate-950 shadow-md">
                  {playerVisualSrc && (
                    <img
                      src={playerVisualSrc}
                      alt="MY TEAM"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain p-0.5"
                    />
                  )}
                </div>
                <span className="font-display font-black italic text-xs tracking-widest text-white/70">
                  VS
                </span>
                <div className="w-10 h-10 rounded-xl overflow-hidden border border-rose-300/70 bg-slate-950 shadow-md">
                  {opponentVisualSrc && (
                    <img
                      src={opponentVisualSrc}
                      alt={opponentTeam.name}
                      referrerPolicy="no-referrer"
                      className={`w-full h-full ${
                        opponentChromaMode ? 'object-contain p-0.5' : 'object-cover'
                      }`}
                    />
                  )}
                </div>
              </div>

              {/* Giant Foreground-Slammed WIN / LOSE / DRAW */}
              <div className="relative">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-display font-extrabold tracking-[0.2em] text-white/80 uppercase">
                  {isWin ? (
                    <Trophy className="w-3.5 h-3.5 text-amber-300" />
                  ) : (
                    <Award className="w-3.5 h-3.5 text-white/80" />
                  )}
                  <span>vs {opponentTeam.name}</span>
                </div>

                <h1
                  className={`font-display font-black italic ${
                    isTournamentGameOver ? 'text-5xl' : 'text-6xl'
                  } tracking-tight leading-none mt-1 drop-shadow-[0_8px_20px_rgba(0,0,0,0.85)] ${
                    isWin
                      ? 'text-transparent bg-clip-text bg-gradient-to-b from-yellow-200 via-amber-300 to-orange-400'
                      : isTournamentGameOver
                      ? 'text-transparent bg-clip-text bg-gradient-to-b from-rose-200 via-rose-400 to-red-600'
                      : isDraw
                      ? 'text-slate-100'
                      : 'text-transparent bg-clip-text bg-gradient-to-b from-rose-200 via-rose-400 to-red-600'
                  }`}
                >
                  {isWin
                    ? 'WIN!'
                    : isTournamentGameOver
                    ? 'GAME OVER'
                    : isDraw
                    ? 'DRAW'
                    : 'LOSE'}
                </h1>

                <div className="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-black/35 border border-white/15 text-xs font-bold text-white">
                  {isWin ? (
                    <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  ) : (
                    <Flame className="w-3.5 h-3.5 text-rose-300" />
                  )}
                  <span>
                    {isTournamentGameOver
                      ? outcomeDetail?.reason === 'HIGH_SCORE_COUNT'
                        ? `判定敗退（${outcomeDetail.decidingPinCount}本達成数差）· GAME OVER`
                        : outcomeDetail?.reason === 'SUDDEN_DEATH'
                        ? 'サドンデス敗退 · GAME OVER'
                        : 'トーナメント敗退 · GAME OVER'
                      : battleTag}
                  </span>
                </div>

                {outcomeDetail?.reason === 'HIGH_SCORE_COUNT' && (
                  <div className="mt-2.5 px-3 py-2 rounded-xl bg-black/35 border border-white/15 text-[11px] font-medium text-slate-100 leading-relaxed space-y-1 text-left">
                    <div className="font-bold text-amber-300">
                      同勝数＆総倒ピン同数（{playerTotal}本）→ 最多倒ピン判定
                    </div>
                    <p>
                      1ゲームごとの倒ピン数を10本から順に比較した結果、
                      <span className="font-bold text-amber-300">
                        「{outcomeDetail.decidingPinCount}本」を倒した回数（YOU {outcomeDetail.playerPinCount}回 vs CPU {outcomeDetail.cpuPinCount}回）
                      </span>
                      により勝敗が決定しました。
                    </p>
                    <div className="text-[10px] text-slate-300 tabular-nums pt-0.5">
                      YOU順：{sortedPlayerScores.join('・')} ／ CPU順：{sortedCpuScores.join('・')}
                    </div>
                  </div>
                )}

                {outcomeDetail?.reason === 'TOTAL_PINS' && (
                  <p className="mt-2.5 px-3 py-2 rounded-xl bg-black/35 border border-white/15 text-[11px] font-medium text-slate-100 leading-relaxed">
                    勝利数（{playerWins}勝-{cpuWins}勝）が同数のため、総倒ピン数（YOU {playerTotal}本 vs CPU {cpuTotal}本）で勝敗が決定しました。
                  </p>
                )}

                {outcomeDetail?.reason === 'SUDDEN_DEATH' && (
                  <p className="mt-2.5 px-3 py-2 rounded-xl bg-amber-950/55 border border-amber-400/35 text-[11px] font-medium text-amber-100 leading-relaxed">
                    5ラウンド終了時に完全同点だったためサドンデスへ突入し、サドンデス第{(outcomeDetail.suddenDeathRound ?? 6) - 5}戦（R{outcomeDetail.suddenDeathRound ?? 6}）で決着しました！
                  </p>
                )}

                {isDraw && (
                  <p className="mt-2.5 px-3 py-2 rounded-xl bg-slate-900/70 border border-slate-400/35 text-[11px] font-medium text-slate-200 leading-relaxed">
                    勝利数（{playerWins}勝-{cpuWins}勝）・総倒ピン数（{playerTotal}本-{cpuTotal}本）・各ゲームの倒ピン数内訳がすべて同じ完全同点のため、引き分け（DRAW）で終了しました。
                  </p>
                )}
              </div>

              {/* Final Score Strip */}
              <div className="relative mt-4 pt-3 border-t border-white/20 grid grid-cols-3 gap-2 tabular-nums">
                <div>
                  <div className="text-[10px] font-bold text-sky-200">YOU</div>
                  <div className="font-display font-black text-2xl">{playerWins}勝</div>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-white/70">DRAW</div>
                  <div className="font-display font-black text-2xl">{draws}分</div>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-rose-200">CPU</div>
                  <div className="font-display font-black text-2xl">{cpuWins}勝</div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Live Tally Header during Round-by-Round "ドン！ドン！" Sequence */
          <div className="rounded-3xl border border-slate-700/80 bg-slate-900/90 px-5 py-4 text-center shadow-xl">
            <div className="font-display text-[11px] font-extrabold tracking-[0.2em] text-amber-300 uppercase">
              {showTiebreakerBeat
                ? 'TOTAL PINS TIEBREAKER!'
                : `JUDGING ROUND ${Math.min(playedRounds.length, revealedCount + 1)} / ${playedRounds.length}`}
            </div>

            <div className="mt-2 flex items-center justify-center gap-5 tabular-nums">
              <div className="text-center">
                <div className="text-[10px] font-bold text-sky-300">YOU</div>
                <div className="font-display font-black text-4xl text-white">
                  {showTiebreakerBeat ? playerTotal : livePlayerWins}
                </div>
              </div>
              <div className="font-display font-black text-2xl text-slate-500">-</div>
              <div className="text-center">
                <div className="text-[10px] font-bold text-rose-300">CPU</div>
                <div className="font-display font-black text-4xl text-white">
                  {showTiebreakerBeat ? cpuTotal : liveCpuWins}
                </div>
              </div>
            </div>

            <div className="mt-1.5 text-[11px] font-bold text-slate-400 tabular-nums">
              {showTiebreakerBeat
                ? outcomeDetail?.reason === 'HIGH_SCORE_COUNT'
                  ? '総倒ピンも同数！各ゲームの倒ピン数（10本→0本）で判定中…'
                  : '同勝数！総倒ピン数で勝敗判定中…'
                : `現在 ${livePlayerWins}勝 - ${liveCpuWins}勝（${liveDraws}分） · 総倒ピン ${livePlayerTotal} - ${liveCpuTotal}`}
            </div>
          </div>
        )}

        {/* Earned Coins & Rubies Strip once Verdict Lands */}
        {verdictRevealed && matchReward && (matchReward.coins > 0 || matchReward.rubies > 0) && (
          <div className="rounded-2xl bg-gradient-to-r from-amber-500/15 via-slate-900/95 to-rose-500/15 border border-amber-400/45 px-3.5 py-2.5 flex items-center justify-between gap-2 shadow-lg">
            <div className="min-w-0">
              <div className="text-[10px] font-display font-black tracking-wider text-amber-300 uppercase">
                MATCH REWARD
              </div>
              <div className="text-xs font-bold text-slate-200 truncate">
                {matchReward.breakdown}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0 tabular-nums">
              {matchReward.coins > 0 && (
                <div className="flex items-center gap-1 rounded-lg bg-slate-950/85 border border-amber-400/35 px-2.5 py-1">
                  <Coins className="w-3.5 h-3.5 text-amber-400" />
                  <span className="font-display font-black text-xs text-amber-300">
                    +{matchReward.coins}
                  </span>
                </div>
              )}
              {matchReward.rubies > 0 && (
                <div className="flex items-center gap-1 rounded-lg bg-slate-950/85 border border-rose-400/35 px-2.5 py-1">
                  <Gem className="w-3.5 h-3.5 text-rose-400" />
                  <span className="font-display font-black text-xs text-rose-300">
                    +{matchReward.rubies}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Championship Gold Chest Reward on Match 5 Final Victory */}
        {verdictRevealed &&
          matchMode === 'TOURNAMENT' &&
          tournamentMatchNumber === 5 &&
          isWin && (
            <div className="rounded-2xl bg-gradient-to-r from-amber-500/25 via-yellow-500/15 to-amber-500/20 border-2 border-amber-300/80 px-3.5 py-2.5 flex items-center justify-between gap-2.5 shadow-lg">
              <div className="flex items-center gap-2.5 min-w-0">
                <ChestArtwork chestId="gold" className="w-11 h-10 shrink-0" />
                <div className="min-w-0">
                  <div className="font-display text-[10px] font-black tracking-wider text-amber-300 uppercase flex items-center gap-1">
                    <KeyRound className="w-3 h-3 shrink-0" />
                    <span>CHAMPIONSHIP KEY · 広告なし</span>
                  </div>
                  <div className="text-xs font-black text-white truncate">
                    優勝報酬：宝箱のカギ ×1 獲得！
                  </div>
                </div>
              </div>

              {pendingTournamentGoldChests > 0 && onOpenTournamentGoldChest ? (
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playSnap();
                    onOpenTournamentGoldChest();
                  }}
                  className="min-h-[36px] px-3 rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 hover:from-amber-200 hover:to-amber-400 text-slate-950 font-black text-xs shadow-[0_2px_0_#92400E] shrink-0 cursor-pointer whitespace-nowrap flex items-center gap-1"
                >
                  <KeyRound className="w-3.5 h-3.5 shrink-0" />
                  <span>宝箱のカギで開封</span>
                </button>
              ) : (
                <span className="px-2.5 py-1 rounded-lg bg-emerald-950/80 border border-emerald-400/50 text-[11px] font-black text-emerald-300 shrink-0">
                  開封済み ✓
                </span>
              )}
            </div>
          )}

        {/* Scoreboard once Verdict Lands */}
        {verdictRevealed && (
          <Scoreboard
            rounds={rounds}
            currentRound={playedRounds.length || 1}
            phase="MATCH_END"
            playerWins={playerWins}
            cpuWins={cpuWins}
          />
        )}

        {/* Sequential Round-by-Round Cards ("1個ずつドン、ドン！") */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5 space-y-2 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold text-slate-200 tracking-wide">
              ラウンド別リザルト（全{playedRounds.length}試合）
            </h2>
            <span className="text-[11px] font-bold text-slate-400 tabular-nums">
              総倒ピン YOU {livePlayerTotal} - {liveCpuTotal} CPU
            </span>
          </div>

          <div className="space-y-1.5">
            {playedRounds.map((r, idx) => {
              const isRevealed = idx < revealedCount;
              if (!isRevealed) {
                return (
                  <div
                    key={r.round}
                    className="h-[38px] rounded-xl border border-slate-800/80 bg-slate-950/60 px-3 flex items-center justify-between text-xs text-slate-600"
                  >
                    <span className="font-display font-bold">R{r.round}</span>
                    <span className="font-display tracking-widest text-[10px]">WAITING...</span>
                  </div>
                );
              }

              const rWin = r.winner === 'PLAYER';
              const rLose = r.winner === 'CPU';

              return (
                <div
                  key={r.round}
                  className={`animate-round-slam h-[40px] rounded-xl border px-3 flex items-center justify-between text-xs tabular-nums ${
                    rWin
                      ? 'bg-blue-950/55 border-sky-500/45'
                      : rLose
                      ? 'bg-rose-950/55 border-rose-500/45'
                      : 'bg-slate-800/75 border-slate-600/50'
                  }`}
                >
                  <span
                    className={`font-display font-black w-11 ${
                      r.round > 5 ? 'text-amber-300' : 'text-slate-300'
                    }`}
                  >
                    {r.round > 5 ? `SD${r.round - 5}` : `R${r.round}`}
                  </span>
                  <div className="flex items-center gap-2.5">
                    <span className="font-bold text-sky-300">
                      YOU {r.playerAttackKnocked ?? 0}本
                    </span>
                    <span className="text-slate-600">/</span>
                    <span className="font-bold text-rose-300">
                      CPU {r.cpuAttackKnocked ?? 0}本
                    </span>
                  </div>
                  <span
                    className={`font-display font-black text-[11px] px-2 py-0.5 rounded ${
                      rWin
                        ? 'bg-sky-500/25 text-sky-300'
                        : rLose
                        ? 'bg-rose-500/25 text-rose-300'
                        : 'bg-slate-700 text-slate-300'
                    }`}
                  >
                    {rWin ? 'WIN' : rLose ? 'LOSE' : 'DRAW'}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Match Dominance & Best Round Strip (shown with Verdict) */}
          {verdictRevealed && (
            <div className="pt-2 border-t border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-[11px] text-slate-300 tabular-nums">
                <span className="font-bold text-sky-300">YOU {playerTotal}本</span>
                {bestPlayerRound && (
                  <span className="text-amber-300 font-bold">
                    BEST: R{bestPlayerRound.round}（{bestPlayerRound.playerAttackKnocked ?? 0}本）
                  </span>
                )}
                <span className="font-bold text-rose-300">CPU {cpuTotal}本</span>
              </div>
              <div className="h-2 rounded-full bg-rose-500/60 overflow-hidden flex">
                <div
                  className="h-full bg-gradient-to-r from-sky-400 to-blue-500 transition-all duration-700"
                  style={{ width: `${pinSharePct}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Action Buttons (revealed cleanly with Verdict) */}
      <div
        className={`relative z-10 pt-4 space-y-2 transition-all duration-300 ${
          verdictRevealed
            ? 'opacity-100 translate-y-0'
            : 'opacity-0 translate-y-3 pointer-events-none'
        }`}
      >
        {matchMode === 'TOURNAMENT' ? (
          isWin ? (
            <>
              <button
                type="button"
                onClick={() => {
                  soundFx.playSnap();
                  onTournamentProceed?.();
                }}
                className="w-full min-h-[52px] rounded-2xl bg-gradient-to-b from-amber-400 to-amber-600 hover:from-amber-300 hover:to-amber-500 text-slate-950 font-black text-base shadow-[0_4px_0_#92400E] active:translate-y-[2px] flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap"
              >
                <Trophy className="w-5 h-5" />
                <span>
                  {tournamentMatchNumber === 5
                    ? '優勝特典を受け取る（強化＆スカウト）'
                    : '勝利特典を受け取る（強化＆スカウト）'}
                </span>
              </button>

              <button
                type="button"
                onClick={onBackToTitle}
                className="w-full min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Home className="w-4 h-4" />
                <span>タイトル画面へ戻る</span>
              </button>
            </>
          ) : (
            <>
              <div className="rounded-xl bg-rose-950/60 border border-rose-500/40 px-3 py-2 text-center text-[11px] font-bold text-rose-200">
                {(tournamentMatchNumber ?? 0) >= 4
                  ? '作成した選手の保存確認後、トーナメントの進行データはリセットされます'
                  : 'このままメニューへ戻るとトーナメントのセーブデータは消去されます'}
              </div>

              <button
                type="button"
                onClick={() => {
                  soundFx.playSnap();
                  setAdSecondsLeft(4);
                  setAdModalOpen(true);
                }}
                className="w-full min-h-[52px] rounded-2xl bg-gradient-to-b from-amber-400 to-amber-600 hover:from-amber-300 hover:to-amber-500 text-slate-950 font-black text-base shadow-[0_4px_0_#92400E] active:translate-y-[2px] flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap"
              >
                <Tv className="w-5 h-5" />
                <span>広告を見てリトライ</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundFx.playTap();
                  (onTournamentGameOverExit ?? onBackToTitle)();
                }}
                className="w-full min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Home className="w-4 h-4 text-rose-400" />
                <span>
                  {(tournamentMatchNumber ?? 0) >= 4
                    ? '次へ進む（選手保存確認・終了へ）'
                    : 'メニューへ戻る（セーブデータ消去）'}
                </span>
              </button>
            </>
          )
        ) : (
          <>
            <button
              type="button"
              onClick={onPlayAgain}
              className="w-full min-h-[50px] rounded-2xl bg-gradient-to-b from-blue-500 to-blue-700 hover:from-blue-400 hover:to-blue-600 text-white font-bold text-base shadow-[0_4px_0_#1E3A8A] active:translate-y-[2px] flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              <span>対戦相手を選び直して再戦</span>
            </button>

            <button
              type="button"
              onClick={onBackToTitle}
              className="w-full min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Home className="w-4 h-4" />
              <span>タイトル画面へ戻る</span>
            </button>
          </>
        )}
      </div>

      {/* Rewarded Ad Interstitial Modal for Tournament Retry */}
      {adModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-slate-900 border border-amber-400/50 p-5 shadow-2xl space-y-4 text-center">
            <div className="flex items-center justify-between text-[10px] font-display font-bold tracking-widest text-slate-400 uppercase">
              <span>SPONSORED AD</span>
              <span className="text-amber-300 tabular-nums">
                {adSecondsLeft > 0 ? `あと ${adSecondsLeft}秒` : 'REWARD READY'}
              </span>
            </div>

            <div className="rounded-2xl bg-gradient-to-br from-indigo-900 via-slate-900 to-amber-950/60 border border-white/15 p-5 space-y-2.5">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-400/20 border border-amber-300/50 flex items-center justify-center text-amber-300">
                <PlayCircle className="w-7 h-7" />
              </div>
              <div className="font-display font-black text-lg text-white">
                BowlingBattleStadium PRO GEAR
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                視聴完了で「{opponentTeam.name}」戦をセーブデータのままリトライできます！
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
                  soundFx.playSnap();
                  setAdModalOpen(false);
                  onTournamentRetry?.();
                }}
                className="w-full min-h-[48px] rounded-2xl bg-gradient-to-b from-emerald-400 to-emerald-600 hover:from-emerald-300 hover:to-emerald-500 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500 text-slate-950 font-black text-sm shadow-[0_4px_0_#065F46] disabled:shadow-none flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" />
                <span>
                  {adSecondsLeft > 0
                    ? `リトライ解放まで ${adSecondsLeft}秒...`
                    : 'リトライを開始する！'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundFx.playTap();
                  setAdModalOpen(false);
                }}
                className="w-full min-h-[40px] rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300 cursor-pointer"
              >
                閉じる
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
