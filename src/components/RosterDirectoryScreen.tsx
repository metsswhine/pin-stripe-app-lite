import React, { useState } from 'react';
import { AlertTriangle, ArrowLeft, Trash2, Trophy } from 'lucide-react';
import { PLAYER_PINS, RIVAL_TEAMS } from '../data/pins';
import { deleteSavedCustomPlayer, loadSavedCustomPlayers } from '../data/tournament';
import { soundFx } from '../audio/soundFx';
import { getCrestChromaMode, useCutoutImage } from '../utils/chromaKey';
import { OpponentTeam, SavedCustomPlayer } from '../types/game';
import { PinInspectorCard } from './RankBadge';

interface RosterDirectoryScreenProps {
  onBack: () => void;
  onSavedPlayersChanged?: (next: SavedCustomPlayer[]) => void;
}

const TeamTabIcon: React.FC<{ team: OpponentTeam }> = ({ team }) => {
  const chromaMode = getCrestChromaMode(team.crestChroma);
  const cutout = useCutoutImage(
    chromaMode ? team.crestImage : undefined,
    chromaMode ?? 'green'
  );
  const src = chromaMode ? cutout ?? team.crestImage : team.crestImage;
  return (
    <img
      src={src}
      alt=""
      referrerPolicy="no-referrer"
      className="w-4 h-4 rounded-sm object-contain bg-slate-900"
    />
  );
};

export const RosterDirectoryScreen: React.FC<RosterDirectoryScreenProps> = ({
  onBack,
  onSavedPlayersChanged,
}) => {
  const [tab, setTab] = useState<string>('player');
  const [savedPlayers, setSavedPlayers] = useState<SavedCustomPlayer[]>(() =>
    loadSavedCustomPlayers()
  );
  const [pendingDeleteEntry, setPendingDeleteEntry] = useState<SavedCustomPlayer | null>(null);

  const activeTeam = RIVAL_TEAMS.find((t) => t.id === tab);
  const pins = tab === 'player' ? PLAYER_PINS : activeTeam?.pins ?? PLAYER_PINS;
  const side = tab === 'player' ? 'PLAYER' : 'CPU';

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
      <header className="px-3 py-3 flex items-center justify-between bg-slate-950/80 border-b border-slate-800 shrink-0">
        <button
          type="button"
          onClick={() => {
            soundFx.playTap();
            onBack();
          }}
          className="min-h-[38px] px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>戻る</span>
        </button>

        <h1 className="text-sm font-bold text-white">選手名鑑（ピン図鑑）</h1>
        <div className="w-14" />
      </header>

      {/* Team Filter Tabs */}
      <div className="px-3 py-2.5 bg-slate-900/90 border-b border-slate-800 flex items-center gap-1.5 overflow-x-auto shrink-0">
        <button
          type="button"
          onClick={() => {
            soundFx.playTap();
            setTab('player');
          }}
          className={`min-h-[36px] px-3 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
            tab === 'player'
              ? 'bg-blue-600 text-white'
              : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
          }`}
        >
          MY TEAM (10)
        </button>
        <button
          type="button"
          onClick={() => {
            soundFx.playTap();
            setTab('saved');
          }}
          className={`min-h-[36px] px-3 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 flex items-center gap-1 cursor-pointer transition-colors ${
            tab === 'saved'
              ? 'bg-amber-500 text-slate-950'
              : 'bg-slate-800 text-amber-300 hover:bg-slate-700'
          }`}
        >
          <Trophy className="w-3.5 h-3.5" />
          <span>保存選手 ({savedPlayers.length})</span>
        </button>
        {RIVAL_TEAMS.map((team) => (
          <button
            key={team.id}
            type="button"
            onClick={() => {
              soundFx.playTap();
              setTab(team.id);
            }}
            className={`min-h-[36px] px-3 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer transition-colors ${
              tab === team.id
                ? 'bg-rose-600 text-white'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <TeamTabIcon team={team} />
            <span>{team.name}</span>
          </button>
        ))}
      </div>

      {/* Pin Cards List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2 bg-[#0D1528]">
        {tab === 'saved' ? (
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
