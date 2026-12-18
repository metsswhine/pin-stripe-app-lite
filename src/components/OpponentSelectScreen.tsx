import React, { useState } from 'react';
import { ArrowLeft, Check, Globe2, Lock, Swords } from 'lucide-react';
import { RIVAL_TEAMS, TEAM_SLOTS_30, WORLD_MAP_IMAGE } from '../data/pins';
import { isTeamSkinUnlocked } from '../data/tournament';
import { soundFx } from '../audio/soundFx';
import { getCrestChromaMode, useCutoutImage } from '../utils/chromaKey';
import { OpponentTeam } from '../types/game';

interface OpponentSelectScreenProps {
  initialTeamId: string;
  unlockedTeamIds: string[];
  onConfirmTeam: (team: OpponentTeam) => void;
  onBack: () => void;
}

const TeamCrestThumb: React.FC<{ team: OpponentTeam; unlocked: boolean }> = ({ team, unlocked }) => {
  const chromaMode = getCrestChromaMode(team.crestChroma);
  const cutout = useCutoutImage(
    chromaMode ? team.crestImage : undefined,
    chromaMode ?? 'green'
  );
  const src = chromaMode ? cutout : team.crestImage;

  return (
    <div
      className={`w-full h-full overflow-hidden flex items-center justify-center ${
        chromaMode ? 'bg-slate-900' : ''
      }`}
    >
      {src ? (
        <img
          src={src}
          alt={unlocked ? team.name : 'SECRET TEAM'}
          referrerPolicy="no-referrer"
          className={`${
            chromaMode ? 'w-full h-full object-contain p-0.5' : 'w-full h-full object-cover'
          } ${unlocked ? '' : 'brightness-0 opacity-20'}`}
        />
      ) : (
        <div className="w-full h-full bg-slate-900/90" />
      )}
    </div>
  );
};

export const OpponentSelectScreen: React.FC<OpponentSelectScreenProps> = ({
  initialTeamId,
  unlockedTeamIds,
  onConfirmTeam,
  onBack,
}) => {
  const [selectedSlot, setSelectedSlot] = useState<number>(() => {
    const found = RIVAL_TEAMS.find((t) => t.id === initialTeamId);
    if (found && isTeamSkinUnlocked(found, unlockedTeamIds)) {
      return found.slotNumber;
    }
    return 1;
  });

  const activeSlotObj = TEAM_SLOTS_30.find((s) => s.slotNumber === selectedSlot);
  const selectedTeam = activeSlotObj?.team ?? null;
  const selectedTeamUnlocked = selectedTeam
    ? isTeamSkinUnlocked(selectedTeam, unlockedTeamIds)
    : false;
  const unlockedTeamsCount = RIVAL_TEAMS.filter((t) =>
    isTeamSkinUnlocked(t, unlockedTeamIds)
  ).length;

  const selectedChromaMode = selectedTeam
    ? getCrestChromaMode(selectedTeam.crestChroma)
    : undefined;

  const selectedCutoutUrl = useCutoutImage(
    selectedChromaMode ? selectedTeam?.crestImage : undefined,
    selectedChromaMode ?? 'green'
  );

  const selectedVisualSrc = selectedTeam
    ? selectedChromaMode
      ? selectedCutoutUrl
      : selectedTeam.crestImage
    : null;

  return (
    <div className="h-[100dvh] flex flex-col bg-[#090F1D] text-white max-w-md mx-auto overflow-hidden">
      {/* Top Bar */}
      <header className="px-3 py-2.5 flex items-center justify-between bg-slate-950/80 border-b border-slate-800/80 shrink-0">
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

        <div className="text-center">
          <div className="font-display text-[10px] font-bold tracking-widest text-sky-400">
            TRAINING MATCH
          </div>
          <h1 className="text-sm font-bold text-white leading-tight">対戦チーム選択</h1>
        </div>

        <div className="w-16 text-right font-display text-xs font-bold text-slate-400 tabular-nums">
          {String(selectedSlot).padStart(2, '0')} / 30
        </div>
      </header>

      {/* Top Hero Stage: World Map Furthest Background + Fighter Visual Behind Icon & Info */}
      <div className="relative h-[235px] sm:h-[250px] shrink-0 overflow-hidden border-b border-slate-800">
        {/* Layer 0: World Map Furthest Background */}
        <img
          src={WORLD_MAP_IMAGE}
          alt="World Tactical Map"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-65"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#090F1D] via-[#090F1D]/45 to-slate-950/70" />

        {/* Map Target Beacon */}
        {selectedTeam && selectedTeamUnlocked && (
          <div
            className="absolute z-[2] -translate-x-1/2 -translate-y-1/2 pointer-events-none"
            style={{ left: `${selectedTeam.mapX}%`, top: `${selectedTeam.mapY}%` }}
          >
            <span className="block w-7 h-7 rounded-full border-2 border-sky-400/80 animate-ping absolute -inset-1.5" />
            <span
              className="block w-3.5 h-3.5 rounded-full border-2 border-white shadow-lg"
              style={{ backgroundColor: selectedTeam.accentColor }}
            />
          </div>
        )}

        {/* Layer 1: Large Fighting-Game Team Character / Emblem Behind Foreground Icon & Info */}
        {selectedTeam && selectedTeamUnlocked && selectedVisualSrc && (
          <div className="absolute inset-0 z-[4] pointer-events-none overflow-hidden">
            <img
              src={selectedVisualSrc}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className={`absolute bottom-0 h-[98%] w-auto max-w-none drop-shadow-[0_10px_26px_rgba(0,0,0,0.85)] ${
                selectedChromaMode
                  ? 'right-[23%] translate-x-1/2 opacity-100'
                  : 'right-0 opacity-80 scale-105 rounded-l-3xl'
              }`}
            />
          </div>
        )}

        {/* Layer 2: Foreground Team Icon + Stats Overlay (No dark semi-transparent backdrop) */}
        {selectedTeam ? (
          <div className="relative z-10 h-full px-3.5 py-3 flex items-end justify-between gap-3">
            <div className="flex items-end gap-3 w-[78%] min-w-0">
              <div className="relative w-20 h-20 sm:w-22 sm:h-22 rounded-2xl overflow-hidden border-2 border-white/35 shadow-[0_8px_24px_rgba(0,0,0,0.75)] bg-slate-900/80 flex items-center justify-center shrink-0">
                {selectedVisualSrc && (
                  <img
                    src={selectedVisualSrc}
                    alt={selectedTeamUnlocked ? selectedTeam.name : 'SECRET TEAM'}
                    referrerPolicy="no-referrer"
                    className={`${
                      selectedChromaMode
                        ? 'w-full h-full object-contain p-0.5'
                        : 'w-full h-full object-cover'
                    } ${selectedTeamUnlocked ? '' : 'brightness-0 opacity-20'}`}
                  />
                )}
                {!selectedTeamUnlocked && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/55">
                    <Lock className="w-6 h-6 text-slate-300" />
                    <span className="font-display font-black text-[9px] tracking-wider text-slate-300 mt-0.5">
                      SECRET
                    </span>
                  </div>
                )}
                <div
                  className="absolute inset-x-0 bottom-0 h-1"
                  style={{
                    backgroundColor: selectedTeamUnlocked ? selectedTeam.accentColor : '#475569',
                  }}
                />
              </div>

              <div className="min-w-0 flex-1 pb-0.5 [text-shadow:0_2px_6px_rgba(0,0,0,0.95)]">
                <div className="flex items-center gap-1.5 text-[10px] font-display font-bold tracking-wider text-sky-300">
                  <Globe2 className="w-3 h-3 shrink-0 drop-shadow" />
                  <span className="truncate">
                    {selectedTeamUnlocked
                      ? `${selectedTeam.country} · ${selectedTeam.city}`
                      : 'SECRET · TOURNAMENT UNLOCK'}
                  </span>
                </div>
                <h2 className="font-display text-lg sm:text-xl font-black text-white leading-tight mt-0.5 truncate">
                  {selectedTeamUnlocked ? selectedTeam.name : 'SECRET TEAM'}
                </h2>
                <p className="text-[11px] font-bold text-amber-300 mt-0.5 truncate">
                  {selectedTeamUnlocked
                    ? selectedTeam.styleTag
                    : 'トーナメント大会で対戦すると解放されます'}
                </p>

                <div className="mt-2 space-y-1.5 text-[10px] font-display font-bold tabular-nums w-full">
                  <div className="flex items-center gap-2 w-full">
                    <span className="w-7 shrink-0 text-slate-200">ATK</span>
                    <div className="flex-1 min-w-0 h-1.5 bg-slate-900/75 rounded-full overflow-hidden ring-1 ring-white/15">
                      <div
                        className="h-full bg-sky-400 rounded-full"
                        style={{
                          width: `${selectedTeamUnlocked ? selectedTeam.attackRating * 10 : 0}%`,
                        }}
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-2 w-full">
                    <span className="w-7 shrink-0 text-slate-200">DEF</span>
                    <div className="flex-1 min-w-0 h-1.5 bg-slate-900/75 rounded-full overflow-hidden ring-1 ring-white/15">
                      <div
                        className="h-full bg-emerald-400 rounded-full"
                        style={{
                          width: `${selectedTeamUnlocked ? selectedTeam.defenseRating * 10 : 0}%`,
                        }}
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-2 w-full">
                    <span className="w-7 shrink-0 text-slate-200">CRV</span>
                    <div className="flex-1 min-w-0 h-1.5 bg-slate-900/75 rounded-full overflow-hidden ring-1 ring-white/15">
                      <div
                        className="h-full bg-purple-400 rounded-full"
                        style={{
                          width: `${selectedTeamUnlocked ? selectedTeam.curveRating * 10 : 0}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="relative z-10 h-full px-4 flex flex-col items-center justify-center text-center">
            <div className="w-14 h-14 rounded-2xl bg-slate-800/80 border border-slate-700 flex items-center justify-center mb-2 text-slate-400">
              <Lock className="w-6 h-6" />
            </div>
            <p className="font-display text-xs font-bold tracking-widest text-slate-400">
              SLOT {String(selectedSlot).padStart(2, '0')} · UNLOCKING SOON
            </p>
            <p className="text-sm font-bold text-slate-200 mt-1">
              今後のアップデートで強豪チームが参戦予定
            </p>
          </div>
        )}
      </div>

      {/* Middle 30-Slot Roster Grid (6 columns x 5 rows) */}
      <div className="flex-1 overflow-y-auto p-3 bg-[#0D1528]">
        <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 mb-2 px-0.5">
          <span>WORLD RIVAL SELECT（全30枠）</span>
          <span className="text-sky-400">
            解放 {unlockedTeamsCount}/{RIVAL_TEAMS.length}チーム
          </span>
        </div>

        <div className="grid grid-cols-6 gap-1.5">
          {TEAM_SLOTS_30.map((slot) => {
            const isSelected = slot.slotNumber === selectedSlot;
            const team = slot.team;
            const isUnlocked = team ? isTeamSkinUnlocked(team, unlockedTeamIds) : false;

            return (
              <button
                key={slot.slotNumber}
                type="button"
                onClick={() => {
                  soundFx.playTap();
                  setSelectedSlot(slot.slotNumber);
                }}
                className={`relative aspect-square rounded-xl overflow-hidden border transition-all cursor-pointer flex items-center justify-center ${
                  isSelected
                    ? 'border-sky-400 ring-2 ring-sky-400/50 scale-[1.03] z-10 shadow-lg'
                    : team && isUnlocked
                    ? 'border-slate-600 hover:border-slate-400 bg-slate-800'
                    : team
                    ? 'border-slate-800 bg-slate-950/90 hover:border-slate-600'
                    : 'border-slate-800 bg-slate-900/70 opacity-65 hover:opacity-90'
                }`}
              >
                {team ? (
                  <>
                    <TeamCrestThumb team={team} unlocked={isUnlocked} />
                    {!isUnlocked && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/45 pointer-events-none">
                        <Lock className="w-3.5 h-3.5 text-slate-300" />
                        <span className="font-display font-black text-[7px] tracking-wider text-slate-300 mt-0.5">
                          SECRET
                        </span>
                      </div>
                    )}
                    <span className="absolute top-0.5 left-0.5 px-1 rounded bg-slate-950/80 font-display text-[9px] font-black text-white tabular-nums">
                      {String(slot.slotNumber).padStart(2, '0')}
                    </span>
                    {isSelected && (
                      <span className="absolute bottom-0.5 right-0.5 w-4 h-4 rounded-full bg-sky-500 text-white flex items-center justify-center shadow">
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </span>
                    )}
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center text-slate-600">
                    <span className="font-display text-[10px] font-bold tabular-nums">
                      {String(slot.slotNumber).padStart(2, '0')}
                    </span>
                    <span className="text-[8px] font-bold tracking-tighter">BLANK</span>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Sticky Confirm CTA */}
      <div className="p-3 bg-slate-950 border-t border-slate-800 shrink-0">
        <button
          type="button"
          disabled={!selectedTeam || !selectedTeamUnlocked}
          onClick={() => {
            if (!selectedTeam || !selectedTeamUnlocked) return;
            soundFx.playSnap();
            onConfirmTeam(selectedTeam);
          }}
          className="w-full min-h-[54px] rounded-2xl bg-gradient-to-b from-blue-500 to-blue-700 hover:from-blue-400 hover:to-blue-600 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500 text-white font-bold text-base shadow-[0_4px_0_#1E3A8A] disabled:shadow-none active:translate-y-[2px] flex items-center justify-center gap-2 transition-all cursor-pointer"
        >
          {selectedTeam && !selectedTeamUnlocked ? (
            <Lock className="w-5 h-5" />
          ) : (
            <Swords className="w-5 h-5" />
          )}
          <span className="truncate">
            {!selectedTeam
              ? '参戦チームを選択してください'
              : selectedTeamUnlocked
              ? `対戦チーム決定（${selectedTeam.name}）`
              : 'トーナメントで対戦すると解放（SECRET）'}
          </span>
        </button>
      </div>
    </div>
  );
};
