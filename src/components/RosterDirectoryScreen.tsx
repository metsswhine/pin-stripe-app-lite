import React, { useState } from 'react';
import { AlertTriangle, ArrowLeft, ChevronRight, Lock, Trash2, Trophy, Users } from 'lucide-react';
import { PLAYER_PINS, PLAYER_TEAM_CHROMA, PLAYER_TEAM_CREST, RIVAL_TEAMS } from '../data/pins';
import {
  deleteSavedCustomPlayer,
  isTeamSkinUnlocked,
  loadSavedCustomPlayers,
} from '../data/tournament';
import { soundFx } from '../audio/soundFx';
import { getCrestChromaMode, useCutoutImage } from '../utils/chromaKey';
import { OpponentTeam, SavedCustomPlayer, TeamTier } from '../types/game';
import { PinInspectorCard } from './RankBadge';

interface RosterDirectoryScreenProps {
  unlockedTeamIds: string[];
  onBack: () => void;
  onSavedPlayersChanged?: (next: SavedCustomPlayer[]) => void;
}

const TIER_BADGE_STYLE: Record<TeamTier, string> = {
  特別: 'bg-amber-500/20 text-amber-300 border-amber-400/40',
  上位: 'bg-rose-500/20 text-rose-300 border-rose-400/40',
  中位: 'bg-sky-500/20 text-sky-300 border-sky-400/40',
  下位: 'bg-slate-700/70 text-slate-300 border-slate-500/40',
};

const TeamCrestIcon: React.FC<{
  team: OpponentTeam;
  unlocked?: boolean;
  className?: string;
}> = ({ team, unlocked = true, className = 'w-12 h-12' }) => {
  const chromaMode = getCrestChromaMode(team.crestChroma);
  const cutout = useCutoutImage(
    chromaMode ? team.crestImage : undefined,
    chromaMode ?? 'green'
  );
  const src = chromaMode ? cutout : team.crestImage;
  return (
    <div
      className={`relative ${className} rounded-xl overflow-hidden border border-slate-700/80 bg-slate-900 flex items-center justify-center shrink-0`}
    >
      {src && (
        <img
          src={src}
          alt={unlocked ? team.name : 'SECRET TEAM'}
          referrerPolicy="no-referrer"
          className={`${
            chromaMode ? 'w-full h-full object-contain p-0.5' : 'w-full h-full object-cover'
          } ${unlocked ? '' : 'brightness-0 opacity-20'}`}
        />
      )}
      {!unlocked && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-950/55">
          <Lock className="w-4 h-4 text-slate-300" />
        </div>
      )}
    </div>
  );
};

export const RosterDirectoryScreen: React.FC<RosterDirectoryScreenProps> = ({
  unlockedTeamIds,
  onBack,
  onSavedPlayersChanged,
}) => {
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  const [savedPlayers, setSavedPlayers] = useState<SavedCustomPlayer[]>(() =>
    loadSavedCustomPlayers()
  );
  const [pendingDeleteEntry, setPendingDeleteEntry] = useState<SavedCustomPlayer | null>(null);
  const myTeamCutout = useCutoutImage(PLAYER_TEAM_CREST, PLAYER_TEAM_CHROMA);
  const myTeamSrc = myTeamCutout;
  const rivalTeams = RIVAL_TEAMS.filter((t) => t.id !== 'the_pin');
  const unlockedRivalsCount = rivalTeams.filter((t) =>
    isTeamSkinUnlocked(t, unlockedTeamIds)
  ).length;

  const activeTeam =
    selectedTeamId && selectedTeamId !== 'player' && selectedTeamId !== 'saved'
      ? rivalTeams.find((t) => t.id === selectedTeamId) ?? null
      : null;

  const pins =
    selectedTeamId === 'player'
      ? PLAYER_PINS
      : activeTeam?.pins ?? PLAYER_PINS;
  const side = selectedTeamId === 'player' ? 'PLAYER' : 'CPU';

  const detailTitle =
    selectedTeamId === 'player'
      ? 'MY TEAM'
      : selectedTeamId === 'saved'
      ? '保存選手'
      : activeTeam?.name ?? 'メンバー一覧';

  const handleConfirmDeleteSaved = () => {
    if (!pendingDeleteEntry) return;
    soundFx.playTap();
    const next = deleteSavedCustomPlayer(pendingDeleteEntry.id);
    setSavedPlayers(next);
    onSavedPlayersChanged?.(next);
    setPendingDeleteEntry(null);
  };

  return (
    <div className="h-[100dvh] flex flex-col bg-[#090F1D] text-white max-w-md mx-auto overflow-hidden">
      <header className="px-3 py-3 flex items-center justify-between gap-2 bg-slate-950/80 border-b border-slate-800 shrink-0">
        <button
          type="button"
          onClick={() => {
            soundFx.playTap();
            if (selectedTeamId !== null) {
              setSelectedTeamId(null);
            } else {
              onBack();
            }
          }}
          className="min-h-[38px] px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1 cursor-pointer shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{selectedTeamId !== null ? 'チーム一覧' : '戻る'}</span>
        </button>

        <h1 className="text-sm font-bold text-white truncate">
          {selectedTeamId !== null ? detailTitle : '選手名鑑（チーム一覧）'}
        </h1>
        <div className="w-16 shrink-0" />
      </header>

      {selectedTeamId === null ? (
        /* Team List Only */
        <div className="flex-1 overflow-y-auto p-3 space-y-2.5 bg-[#0D1528]">
          {/* Player Team & Saved Custom Players */}
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => {
                soundFx.playTap();
                setSelectedTeamId('player');
              }}
              className="w-full p-2.5 rounded-2xl bg-slate-900/95 hover:bg-slate-800/95 border border-sky-500/45 flex items-center gap-3 text-left transition-colors cursor-pointer shadow-md"
            >
              <div className="w-12 h-12 rounded-xl overflow-hidden border border-sky-400/50 bg-slate-900 flex items-center justify-center shrink-0">
                {myTeamSrc && (
                  <img
                    src={myTeamSrc}
                    alt="MY TEAM"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain p-0.5"
                  />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-bold text-white truncate">MY TEAM</span>
                  <span className="px-1.5 py-0.5 rounded bg-sky-500/20 border border-sky-400/40 text-[9px] font-bold text-sky-300 shrink-0">
                    自チーム
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 truncate mt-0.5">
                  プレイヤー初期ロスター
                </div>
              </div>
              <div className="flex items-center gap-1 text-xs font-bold text-slate-300 shrink-0">
                <span>{PLAYER_PINS.length}名</span>
                <ChevronRight className="w-4 h-4 text-slate-500" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                soundFx.playTap();
                setSelectedTeamId('saved');
              }}
              className="w-full p-2.5 rounded-2xl bg-slate-900/95 hover:bg-slate-800/95 border border-amber-500/40 flex items-center gap-3 text-left transition-colors cursor-pointer shadow-md"
            >
              <div className="w-12 h-12 rounded-xl border border-amber-400/40 bg-amber-500/15 flex items-center justify-center text-amber-400 shrink-0">
                <Trophy className="w-6 h-6" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-bold text-white truncate">保存選手（育成）</span>
                </div>
                <div className="text-[11px] text-slate-400 truncate mt-0.5">
                  トーナメントで殿堂入りしたオリジナル選手
                </div>
              </div>
              <div className="flex items-center gap-1 text-xs font-bold text-amber-300 shrink-0">
                <span>{savedPlayers.length}名</span>
                <ChevronRight className="w-4 h-4 text-slate-500" />
              </div>
            </button>
          </div>

          <div className="pt-1 pb-0.5 px-1 flex items-center justify-between text-[11px] font-bold text-slate-400">
            <span className="flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-slate-400" />
              <span>ライバルチーム一覧</span>
            </span>
            <span className="text-sky-400 tabular-nums">
              {unlockedRivalsCount} / {rivalTeams.length}チーム解放
            </span>
          </div>

          {/* Rival Teams List */}
          <div className="space-y-2 pb-2">
            {rivalTeams.map((team) => {
              const unlocked = isTeamSkinUnlocked(team, unlockedTeamIds);
              return (
                <button
                  key={team.id}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => {
                    if (!unlocked) return;
                    soundFx.playTap();
                    setSelectedTeamId(team.id);
                  }}
                  className={`w-full p-2.5 rounded-2xl border flex items-center gap-3 text-left transition-colors shadow-sm ${
                    unlocked
                      ? 'bg-slate-900/90 hover:bg-slate-800/95 border-slate-800 hover:border-slate-600 cursor-pointer'
                      : 'bg-slate-900/50 border-slate-800/60 opacity-75 cursor-not-allowed'
                  }`}
                >
                  <TeamCrestIcon team={team} unlocked={unlocked} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-display text-[10px] font-black text-slate-400 tabular-nums shrink-0">
                        #{String(team.slotNumber).padStart(2, '0')}
                      </span>
                      <span className="text-sm font-bold text-white truncate">
                        {unlocked ? team.name : 'SECRET TEAM'}
                      </span>
                      {unlocked && team.tier && (
                        <span
                          className={`px-1.5 py-0.5 rounded border text-[9px] font-bold shrink-0 ${TIER_BADGE_STYLE[team.tier]}`}
                        >
                          {team.tier}
                        </span>
                      )}
                      {!unlocked && (
                        <span className="px-1.5 py-0.5 rounded border border-slate-700 bg-slate-800/90 text-[9px] font-display font-bold text-slate-400 shrink-0">
                          SECRET
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-400 truncate mt-0.5">
                      {unlocked
                        ? `${team.city} · ${team.styleTag}`
                        : 'トーナメント大会で対戦すると解放されます'}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-xs font-bold text-slate-300 shrink-0 tabular-nums">
                    {unlocked ? (
                      <>
                        <span>{team.pins.length}名</span>
                        <ChevronRight className="w-4 h-4 text-slate-500" />
                      </>
                    ) : (
                      <Lock className="w-4 h-4 text-slate-500" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        /* Selected Team Members List */
        <div className="flex-1 overflow-y-auto p-3 space-y-2 bg-[#0D1528]">
          {activeTeam && (
            <div className="rounded-2xl bg-slate-900/95 border border-slate-700/80 p-3 flex items-center gap-3 mb-1">
              <TeamCrestIcon team={activeTeam} className="w-12 h-12" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-bold text-white truncate">{activeTeam.name}</span>
                  {activeTeam.tier && (
                    <span
                      className={`px-1.5 py-0.5 rounded border text-[9px] font-bold shrink-0 ${TIER_BADGE_STYLE[activeTeam.tier]}`}
                    >
                      {activeTeam.tier}
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-slate-400 truncate mt-0.5">
                  {activeTeam.city} · {activeTeam.styleTag}（{activeTeam.pins.length}名）
                </div>
              </div>
            </div>
          )}

          {selectedTeamId === 'saved' ? (
            savedPlayers.length === 0 ? (
              <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-6 text-center space-y-2">
                <Trophy className="w-8 h-8 text-amber-400 mx-auto" />
                <div className="text-sm font-bold text-white">まだ保存された育成選手はいません</div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  トーナメント大会のSemi-Final（4回戦）に勝利すると、名前を付けて育てたマイプレイヤーがここに永久保存され、通常試合やチーム編成でも使えるようになります！
                </p>
              </div>
            ) : (
              savedPlayers.map((entry) => (
                <div key={entry.id} className="space-y-1">
                  <div className="flex items-center justify-between px-1 text-[10px] font-bold text-amber-300">
                    <span>
                      {entry.achievedRound >= 5 ? 'SEMI-FINAL WINNER' : `ROUND ${entry.achievedRound} CLEAR`}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        soundFx.playTap();
                        setPendingDeleteEntry(entry);
                      }}
                      className="min-h-[34px] px-2 rounded-lg inline-flex items-center gap-1 text-slate-400 hover:text-rose-400 hover:bg-slate-800/70 cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>削除</span>
                    </button>
                  </div>
                  <PinInspectorCard pin={entry.pin} team="PLAYER" compact />
                </div>
              ))
            )
          ) : (
            pins.map((pin) => <PinInspectorCard key={pin.id} pin={pin} team={side} compact />)
          )}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {pendingDeleteEntry && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-slate-900 border border-rose-500/45 p-5 shadow-2xl space-y-4 text-white">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-2xl bg-rose-500/15 border border-rose-500/40 flex items-center justify-center text-rose-400 shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-bold text-white leading-snug">
                  本当に削除しますか？
                </h2>
                <p className="text-xs font-bold text-amber-300 mt-0.5 truncate">
                  対象選手：{pendingDeleteEntry.pin.name}
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-rose-950/45 border border-rose-500/35 p-3.5 text-xs text-rose-100 leading-relaxed space-y-1">
              <p className="font-bold text-rose-300">ご注意</p>
              <p>
                一度削除した保存選手は元に戻すことができません。チーム編成（スタメン・控え）に登録されている場合も解除されます。
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  soundFx.playTap();
                  setPendingDeleteEntry(null);
                }}
                className="min-h-[46px] rounded-xl bg-slate-800 hover:bg-slate-700 text-sm font-bold text-slate-200 cursor-pointer"
              >
                キャンセル
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteSaved}
                className="min-h-[46px] rounded-xl bg-rose-600 hover:bg-rose-500 text-sm font-bold text-white shadow-[0_3px_0_#881337] active:translate-y-[1px] cursor-pointer"
              >
                削除する
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
