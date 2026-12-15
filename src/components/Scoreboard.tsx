import React from 'react';
import { GamePhase, RoundScore } from '../types/game';

interface ScoreboardProps {
  rounds: RoundScore[];
  currentRound: number;
  phase: GamePhase;
  playerWins: number;
  cpuWins: number;
}

export const Scoreboard: React.FC<ScoreboardProps> = ({
  rounds,
  currentRound,
  phase,
  playerWins,
  cpuWins,
}) => {
  const playerTotal = rounds.reduce((acc, r) => acc + (r.playerAttackKnocked ?? 0), 0);
  const cpuTotal = rounds.reduce((acc, r) => acc + (r.cpuAttackKnocked ?? 0), 0);

  const isPlayerHalf =
    phase === 'PLAYER_AIM' ||
    phase === 'PLAYER_ROLLING' ||
    phase === 'PLAYER_REPLAY' ||
    phase === 'PLAYER_SHOT_RESULT';
  const isCpuHalf =
    phase === 'CPU_THINKING' ||
    phase === 'CPU_ROLLING' ||
    phase === 'CPU_REPLAY' ||
    phase === 'CPU_SHOT_RESULT';

  const playedRoundNums = rounds
    .filter((r) => r.winner !== null || r.playerAttackKnocked !== null || r.cpuAttackKnocked !== null)
    .map((r) => r.round);
  const allActiveRoundNums = rounds.map((r) => r.round);
  const visibleRoundNums =
    phase === 'MATCH_END' && playedRoundNums.length > 0
      ? playedRoundNums
      : allActiveRoundNums.length >= 5
      ? allActiveRoundNums
      : [1, 2, 3, 4, 5];

  return (
    <div className="bg-slate-900 text-white rounded-xl border border-slate-700/80 shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-center border-collapse tabular-nums">
          <thead>
            <tr className="bg-slate-800/90 text-[11px] font-bold text-slate-300 border-b border-slate-700">
              <th className="text-left py-1 px-2.5 font-bold whitespace-nowrap">チーム</th>
              {visibleRoundNums.map((rNum) => {
                const isActive = rNum === currentRound && phase !== 'MATCH_END';
                const isSuddenDeath = rNum > 5;
                return (
                  <th
                    key={rNum}
                    className={`py-1 px-1.5 font-display whitespace-nowrap ${
                      isActive
                        ? 'text-amber-300 bg-slate-700/60'
                        : isSuddenDeath
                        ? 'text-amber-400'
                        : ''
                    }`}
                  >
                    {isSuddenDeath ? `SD${rNum - 5}` : `${rNum}R`}
                  </th>
                );
              })}
              <th className="py-1 px-2 font-bold text-amber-300 border-l border-slate-700 whitespace-nowrap">
                勝
              </th>
              <th className="py-1 px-2 font-bold text-slate-200 border-l border-slate-700/60 whitespace-nowrap">
                計
              </th>
            </tr>
          </thead>
          <tbody className="text-xs sm:text-sm">
            {/* Player Attack Row (表) */}
            <tr className="border-b border-slate-800">
              <td className="text-left py-1.5 px-2.5 whitespace-nowrap">
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-3.5 rounded-xs bg-blue-500 shrink-0" />
                  <span className="font-bold text-white text-xs">YOU</span>
                  {isPlayerHalf && (
                    <span className="text-[10px] font-bold text-blue-300 ml-0.5">攻</span>
                  )}
                </div>
              </td>
              {visibleRoundNums.map((rNum) => {
                const rec = rounds.find((r) => r.round === rNum);
                const val = rec?.playerAttackKnocked;
                const activeCell = rNum === currentRound && isPlayerHalf;
                const won = rec?.winner === 'PLAYER';
                return (
                  <td
                    key={rNum}
                    className={`py-1.5 px-1.5 font-display font-bold ${
                      activeCell
                        ? 'bg-blue-600/35 text-white ring-1 ring-inset ring-blue-400'
                        : won
                        ? 'text-blue-300'
                        : 'text-slate-200'
                    }`}
                  >
                    {val !== null && val !== undefined ? val : '-'}
                  </td>
                );
              })}
              <td className="py-1.5 px-2 font-display font-black text-amber-300 border-l border-slate-700 bg-slate-800/40">
                {playerWins}
              </td>
              <td className="py-1.5 px-2 font-display font-bold text-slate-300 border-l border-slate-800">
                {playerTotal}
              </td>
            </tr>

            {/* CPU Attack Row (裏) */}
            <tr>
              <td className="text-left py-1.5 px-2.5 whitespace-nowrap">
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-3.5 rounded-xs bg-rose-500 shrink-0" />
                  <span className="font-bold text-slate-100 text-xs">CPU</span>
                  {isCpuHalf && (
                    <span className="text-[10px] font-bold text-rose-300 ml-0.5">攻</span>
                  )}
                </div>
              </td>
              {visibleRoundNums.map((rNum) => {
                const rec = rounds.find((r) => r.round === rNum);
                const val = rec?.cpuAttackKnocked;
                const activeCell = rNum === currentRound && isCpuHalf;
                const won = rec?.winner === 'CPU';
                return (
                  <td
                    key={rNum}
                    className={`py-1.5 px-1.5 font-display font-bold ${
                      activeCell
                        ? 'bg-rose-600/35 text-white ring-1 ring-inset ring-rose-400'
                        : won
                        ? 'text-rose-300'
                        : 'text-slate-200'
                    }`}
                  >
                    {val !== null && val !== undefined ? val : '-'}
                  </td>
                );
              })}
              <td className="py-1.5 px-2 font-display font-black text-amber-300 border-l border-slate-700 bg-slate-800/40">
                {cpuWins}
              </td>
              <td className="py-1.5 px-2 font-display font-bold text-slate-300 border-l border-slate-800">
                {cpuTotal}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};
