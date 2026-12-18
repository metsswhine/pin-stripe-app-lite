import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  KeyRound,
  Lock,
  Settings2,
  Swords,
  Trophy,
  Users,
} from 'lucide-react';
import { RIVAL_TEAMS } from '../data/pins';
import { TOURNAMENT_MATCH_META, getCandidatesForMatch, getTournamentMatchMeta } from '../data/tournament';
import { soundFx } from '../audio/soundFx';
import { getCrestChromaMode, preloadPinCutouts, useCutoutImage } from '../utils/chromaKey';
import { OpponentTeam, PinProfile, TournamentState } from '../types/game';
import { RankBadge } from './RankBadge';
import { ChestArtwork } from './GearVisuals';

interface TournamentBracketScreenProps {
  tournament: TournamentState;
  pendingTournamentGoldChests: number;
  onSelectOpponent: (team: OpponentTeam) => void;
  onOpenFormation: () => void;
  onOpenPendingGoldChest: () => void;
  onRestartTournament: () => void;
  onBackToTitle: () => void;
}

const RatingMeterBar: React.FC<{ label: string; value: number; colorClass: string }> = ({
  label,
  value,
  colorClass,
}) => (
  <div className="flex items-center gap-1.5">
    <span className="font-display font-extrabold text-[9px] text-slate-400 w-7 shrink-0">
      {label}
    </span>
    <div className="flex items-center gap-0.5 flex-1" aria-hidden="true">
      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((step) => (
        <span
          key={step}
          className={`h-1.5 flex-1 rounded-[1px] ${step <= value ? colorClass : 'bg-slate-800'}`}
        />
      ))}
    </div>
  </div>
);

const CandidateTeamCard: React.FC<{
  team: OpponentTeam;
  selected: boolean;
  onSelect: () => void;
}> = ({ team, selected, onSelect }) => {
  const chromaMode = getCrestChromaMode(team.crestChroma);
  const cutoutUrl = useCutoutImage(chromaMode ? team.crestImage : undefined, chromaMode ?? 'green');
  const crestSrc = chromaMode ? cutoutUrl : team.crestImage;

  return (
    <button
      type="button"
      onClick={() => {
        soundFx.playTap();
        onSelect();
      }}
      className={`w-full text-left rounded-2xl p-3 border transition-all flex items-center gap-3 cursor-pointer ${
        selected
          ? 'bg-amber-500/15 border-amber-400 ring-2 ring-amber-400/60 shadow-lg'
          : 'bg-slate-900/90 border-slate-800 hover:border-sky-400/70'
      }`}
    >
      <div className="w-16 h-16 rounded-xl bg-slate-950 border border-slate-700 overflow-hidden flex items-center justify-center shrink-0">
        {crestSrc && (
          <img
            src={crestSrc}
            alt={team.name}
            referrerPolicy="no-referrer"
            className={chromaMode ? 'w-full h-full object-contain p-0.5' : 'w-full h-full object-cover'}
          />
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <div className="font-display font-black text-sm text-white truncate">{team.name}</div>
          <span className="font-display text-[10px] font-bold text-slate-400 shrink-0">
            {team.country}
          </span>
        </div>
        <p className="text-[11px] text-slate-400 truncate mt-0.5">{team.styleTag}</p>
        <div className="mt-1.5 space-y-1">
          <RatingMeterBar label="ATK" value={team.attackRating} colorClass="bg-rose-400" />
          <RatingMeterBar label="DEF" value={team.defenseRating} colorClass="bg-sky-400" />
          <RatingMeterBar label="CRV" value={team.curveRating} colorClass="bg-violet-400" />
        </div>
      </div>
    </button>
  );
};

export const TournamentBracketScreen: React.FC<TournamentBracketScreenProps> = ({
  tournament,
  pendingTournamentGoldChests,
  onSelectOpponent,
  onOpenFormation,
  onOpenPendingGoldChest,
  onRestartTournament,
  onBackToTitle,
}) => {
  const activeMatchMeta = getTournamentMatchMeta(tournament.currentMatch);

  const candidates = useMemo(() => {
    const rawIds =
      tournament.roundCandidateIds && tournament.roundCandidateIds.length > 0
        ? tournament.roundCandidateIds
        : tournament.currentMatch === 1
        ? tournament.round1CandidateIds
        : getCandidatesForMatch(tournament.currentMatch, tournament.defeatedTeamIds);

    const mapped = rawIds
      .map((id) => RIVAL_TEAMS.find((t) => t.id === id))
      .filter((t): t is OpponentTeam => Boolean(t));
    if (mapped.length > 0) return mapped;
    return RIVAL_TEAMS.slice(0, 5);
  }, [
    tournament.roundCandidateIds,
    tournament.round1CandidateIds,
    tournament.currentMatch,
    tournament.defeatedTeamIds,
  ]);

  const [selectedTeamId, setSelectedTeamId] = useState<string>(candidates[0]?.id ?? '');

  useEffect(() => {
    if (!candidates.some((c) => c.id === selectedTeamId) && candidates[0]) {
      setSelectedTeamId(candidates[0].id);
    }
  }, [candidates, selectedTeamId]);

  useEffect(() => {
    const byMode = new Map<string, Set<string>>();
    for (const c of candidates) {
      const m = getCrestChromaMode(c.crestChroma);
      if (!m) continue;
      if (!byMode.has(m)) byMode.set(m, new Set());
      byMode.get(m)!.add(c.crestImage);
    }
    byMode.forEach((urls, m) => {
      preloadPinCutouts(Array.from(urls), m as NonNullable<PinProfile['imageChroma']>).catch(
        () => {}
      );
    });
  }, [candidates]);

  const selectedTeam = useMemo(
    () => candidates.find((c) => c.id === selectedTeamId) ?? candidates[0],
    [candidates, selectedTeamId]
  );

  const playerCutout = useCutoutImage(
    tournament.customPin.imageUrl,
    tournament.customPin.imageChroma ?? 'blue'
  );

  const defeatedTeams = useMemo(
    () =>
      tournament.defeatedTeamIds
        .map((id) => RIVAL_TEAMS.find((t) => t.id === id))
        .filter((t): t is OpponentTeam => Boolean(t)),
    [tournament.defeatedTeamIds]
  );

  const isPlayableRound = tournament.currentMatch <= 5;

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#090F1D] text-white max-w-md mx-auto">
      <header className="px-3 py-3 flex items-center justify-between bg-slate-950/90 border-b border-slate-800 shrink-0">
        <button
          type="button"
          onClick={() => {
            soundFx.playTap();
            onBackToTitle();
          }}
          className="min-h-[38px] px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1 cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>タイトル</span>
        </button>

        <div className="text-center">
          <div className="font-display text-[9px] font-black tracking-[0.12em] text-amber-300 uppercase">
            WORLD BowlingBattleStadium CUP
          </div>
          <h1 className="font-display text-sm font-black text-white leading-tight">
            {tournament.currentMatch <= 5
              ? `${activeMatchMeta.title} · Tournament`
              : 'Champion'}
          </h1>
        </div>

        <button
          type="button"
          onClick={() => {
            soundFx.playTap();
            onOpenFormation();
          }}
          className="min-h-[38px] px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-sky-300 flex items-center gap-1 cursor-pointer whitespace-nowrap"
        >
          <Settings2 className="w-3.5 h-3.5" />
          <span>編成</span>
        </button>
      </header>

      <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5">
        {/* 5-Match Championship Ladder */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-slate-300">
            <div className="flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
              <span>トーナメント勝ち抜き表（全5試合）</span>
            </div>
            <span className="font-display text-[11px] text-amber-300 tabular-nums">
              {Math.min(tournament.currentMatch, 5)} / 5
            </span>
          </div>

          <div className="grid grid-cols-5 gap-1.5">
            {TOURNAMENT_MATCH_META.map((item, idx) => {
              const isCleared = item.round < tournament.currentMatch;
              const isCurrent = item.round === tournament.currentMatch;
              const defeated = defeatedTeams[idx];

              return (
                <div
                  key={item.round}
                  className={`rounded-xl p-1.5 border text-center flex flex-col justify-between min-h-[72px] ${
                    isCleared
                      ? 'bg-emerald-950/60 border-emerald-500/50'
                      : isCurrent
                      ? 'bg-amber-500/20 border-amber-400 ring-1 ring-amber-400/50'
                      : 'bg-slate-950/70 border-slate-800 text-slate-500'
                  }`}
                >
                  <div className="font-display font-black text-[9px] tracking-wider uppercase text-slate-400">
                    M{item.round}
                  </div>
                  <div
                    className={`font-display font-black leading-tight ${
                      item.round === 3 || item.round === 4 ? 'text-[10px]' : 'text-[11px]'
                    } ${
                      isCleared
                        ? 'text-emerald-300'
                        : isCurrent
                        ? 'text-amber-200'
                        : 'text-slate-500'
                    }`}
                  >
                    {item.title}
                  </div>
                  <div className="flex items-center justify-center pt-1">
                    {isCleared ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    ) : isCurrent ? (
                      <Swords className="w-3.5 h-3.5 text-amber-300" />
                    ) : (
                      <Lock className="w-3 h-3 text-slate-600" />
                    )}
                  </div>
                  {defeated && (
                    <div className="text-[8px] font-bold text-emerald-200 truncate mt-0.5">
                      {defeated.name}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <p className="mt-2.5 text-[10px] text-slate-400 leading-snug">
            ※ 勝利数・総倒ピン数が同数の場合は各ゲームの倒ピン数（10本→0本）の回数で判定し、完全同点なら決着まで1ゲームずつサドンデスを実施します。
          </p>
        </div>

        {/* My Player & Squad Status */}
        <div className="rounded-2xl bg-gradient-to-br from-slate-900 to-blue-950/50 border border-sky-500/35 p-3 flex items-center gap-3">
          <div className="w-14 h-16 rounded-xl bg-slate-950 border border-slate-700 flex items-center justify-center p-1 shrink-0">
            {tournament.customPin.imageUrl && playerCutout && (
              <img
                src={playerCutout}
                alt={tournament.playerName}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
              />
            )}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <div className="font-bold text-sm text-white truncate">{tournament.playerName}</div>
              <div className="flex items-center gap-1 text-[10px] font-bold text-sky-300 shrink-0 tabular-nums">
                <Users className="w-3 h-3" />
                <span>スタメン10 · 控え{tournament.benchPins.length}</span>
              </div>
            </div>
            <div className="flex items-center gap-2 mt-1.5">
              <div className="flex items-center gap-1 text-[10px] text-slate-300">
                <span className="font-display font-bold">SZ</span>
                <RankBadge rank={tournament.customPin.size} size="sm" />
              </div>
              <div className="flex items-center gap-1 text-[10px] text-slate-300">
                <span className="font-display font-bold">WT</span>
                <RankBadge rank={tournament.customPin.weight} size="sm" />
              </div>
              <div className="flex items-center gap-1 text-[10px] text-slate-300">
                <span className="font-display font-bold">ST</span>
                <RankBadge rank={tournament.customPin.stability} size="sm" />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              soundFx.playTap();
              onOpenFormation();
            }}
            className="min-h-[38px] px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[11px] font-bold text-white flex items-center gap-1 shrink-0 cursor-pointer whitespace-nowrap"
          >
            <Settings2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>編成・入替</span>
          </button>
        </div>

        {/* Opponent Picker for Round 1..4 & Final (Match 5) */}
        {isPlayableRound ? (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <div>
                <h2 className="text-sm font-black text-white">
                  {activeMatchMeta.title} · 対戦チームを選択
                </h2>
                <p className="text-[11px] text-slate-400">{activeMatchMeta.poolDesc}</p>
              </div>
              <span className="font-display text-[10px] font-bold text-sky-300 tabular-nums shrink-0">
                {candidates.length} TEAMS
              </span>
            </div>

            {tournament.currentMatch === 4 && (
              <div className="rounded-xl bg-amber-500/10 border border-amber-400/35 px-3 py-2 text-[11px] font-bold text-amber-200">
                Semi-Final 到達！大会終了時に「{tournament.playerName}」を保存できるようになります！
              </div>
            )}

            {tournament.currentMatch === 5 && (
              <div className="rounded-2xl bg-gradient-to-r from-amber-500/20 via-yellow-500/10 to-slate-900 border border-amber-400/55 px-3 py-2.5 flex items-center gap-2.5">
                <ChestArtwork chestId="gold" className="w-10 h-9 shrink-0" />
                <div className="text-[11px] leading-snug text-amber-100">
                  <div className="font-black text-amber-300">
                    決勝戦 FINAL！優勝で「宝箱のカギ ×1」獲得！
                  </div>
                  <div>広告視聴なしで即開封可能（1大会1回限定 · 途中敗退時は獲得不可）</div>
                </div>
              </div>
            )}

            <div className="space-y-2">
              {candidates.map((team) => (
                <CandidateTeamCard
                  key={team.id}
                  team={team}
                  selected={selectedTeam?.id === team.id}
                  onSelect={() => setSelectedTeamId(team.id)}
                />
              ))}
            </div>
          </div>
        ) : (
          /* Tournament Champion Showcase (Match 5 Cleared -> currentMatch === 6) */
          <div className="rounded-2xl bg-gradient-to-b from-amber-950/45 via-slate-900 to-slate-950 border-2 border-amber-400/65 p-4 space-y-3 shadow-[0_12px_36px_rgba(245,158,11,0.2)]">
            <div className="flex items-center gap-2.5">
              <div className="w-11 h-11 rounded-xl bg-amber-400/25 border border-amber-300/65 flex items-center justify-center text-amber-300 shrink-0">
                <Trophy className="w-6 h-6" />
              </div>
              <div>
                <div className="font-display text-[10px] font-black tracking-[0.18em] text-amber-300 uppercase">
                  WORLD BowlingBattleStadium CUP · CHAMPION
                </div>
                <h2 className="text-base font-black text-white">
                  全5試合制覇！トーナメント完全優勝！
                </h2>
              </div>
            </div>

            {pendingTournamentGoldChests > 0 && (
              <div className="rounded-2xl bg-gradient-to-r from-amber-500/25 via-yellow-500/15 to-amber-500/20 border-2 border-amber-300 p-3 space-y-2.5">
                <div className="flex items-center gap-3">
                  <ChestArtwork chestId="gold" className="w-12 h-11 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="font-display text-[10px] font-black tracking-wider text-amber-300 uppercase flex items-center gap-1">
                      <KeyRound className="w-3 h-3 shrink-0" />
                      <span>CHAMPIONSHIP KEY · 広告なし</span>
                    </div>
                    <div className="text-sm font-black text-white">
                      優勝報酬：宝箱のカギ ×{pendingTournamentGoldChests}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playSnap();
                    onOpenPendingGoldChest();
                  }}
                  className="w-full min-h-[44px] rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 hover:from-amber-200 hover:to-amber-400 text-slate-950 font-black text-sm shadow-[0_3px_0_#92400E] cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <KeyRound className="w-4 h-4 shrink-0" />
                  <span>宝箱のカギでゴールド宝箱を開封する！</span>
                </button>
              </div>
            )}

            <div className="rounded-xl bg-emerald-950/50 border border-emerald-500/40 px-3 py-2.5 text-xs text-emerald-100 leading-relaxed">
              {tournament.savedGraduatedPlayerId ? (
                <>
                  <span className="font-bold text-emerald-300">「{tournament.playerName}」</span>
                  を保存しました！今後も「フォーメーション設定」や「選手名鑑」からいつでも活躍させられます。
                </>
              ) : (
                <>
                  <span className="font-bold text-emerald-300">「{tournament.playerName}」</span>
                  での完全制覇を達成しました！
                </>
              )}
            </div>

            {tournament.benchPins.length > 0 && (
              <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-2.5 space-y-1.5">
                <div className="text-[11px] font-bold text-emerald-300">
                  制覇メンバー・ベンチ（{tournament.benchPins.length}名）
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {tournament.benchPins.map((bp) => (
                    <span
                      key={bp.id}
                      className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs font-bold text-slate-100"
                    >
                      {bp.name}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  soundFx.playTap();
                  onRestartTournament();
                }}
                className="min-h-[42px] px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 cursor-pointer whitespace-nowrap"
              >
                Round 1 から新挑戦
              </button>
              <button
                type="button"
                onClick={() => {
                  soundFx.playTap();
                  onBackToTitle();
                }}
                className="min-h-[42px] px-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white cursor-pointer whitespace-nowrap"
              >
                タイトル画面へ戻る
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Sticky CTA */}
      {isPlayableRound && selectedTeam && (
        <div className="p-3.5 bg-slate-950 border-t border-slate-800 shrink-0">
          <button
            type="button"
            onClick={() => {
              soundFx.playSnap();
              onSelectOpponent(selectedTeam);
            }}
            className="w-full min-h-[52px] rounded-2xl bg-gradient-to-b from-blue-500 to-blue-700 hover:from-blue-400 hover:to-blue-600 border-t border-white/35 text-white font-bold text-base shadow-[0_5px_0_#1E3A8A] active:translate-y-[2px] flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap"
          >
            <Swords className="w-5 h-5" />
            <span>vs {selectedTeam.name} · 試合準備へ</span>
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      )}
    </div>
  );
};
