import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Check, ChevronRight, Lock, Sparkles, User } from 'lucide-react';
import { PLAYER_PINS, PLAYER_TEAM_CHROMA, PLAYER_TEAM_CREST, RIVAL_TEAMS } from '../data/pins';
import { isTeamSkinUnlocked } from '../data/tournament';
import { soundFx } from '../audio/soundFx';
import { getCrestChromaMode, preloadPinCutouts, useCutoutImage } from '../utils/chromaKey';
import { OpponentTeam, PinProfile } from '../types/game';
import { RankBadge } from './RankBadge';

interface TournamentPlayerCreatorProps {
  unlockedTeamIds: string[];
  onConfirm: (playerName: string, skinSource: PinProfile) => void;
  onBack: () => void;
}

interface SkinGroup {
  id: string;
  label: string;
  crestImage: string;
  crestChroma?: OpponentTeam['crestChroma'];
  unlocked: boolean;
  pins: PinProfile[];
}

const TeamSkinCard: React.FC<{
  group: SkinGroup;
  hasSelectedSkin: boolean;
  onOpen: () => void;
}> = ({ group, hasSelectedSkin, onOpen }) => {
  const chromaMode = getCrestChromaMode(group.crestChroma);
  const cutout = useCutoutImage(chromaMode ? group.crestImage : undefined, chromaMode ?? 'green');
  const crestSrc = chromaMode ? cutout : group.crestImage;

  return (
    <button
      type="button"
      disabled={!group.unlocked}
      onClick={() => {
        if (!group.unlocked) return;
        soundFx.playTap();
        onOpen();
      }}
      className={`relative rounded-xl border overflow-hidden flex flex-col text-left transition-all ${
        !group.unlocked
          ? 'bg-slate-950/90 border-slate-800/80 cursor-not-allowed'
          : hasSelectedSkin
          ? 'bg-amber-500/15 border-amber-400 ring-2 ring-amber-400/60 shadow-md cursor-pointer'
          : 'bg-slate-950/80 border-slate-800 hover:border-sky-400 cursor-pointer'
      }`}
    >
      <div className="relative aspect-square w-full bg-slate-900/90 overflow-hidden flex items-center justify-center">
        {crestSrc && (
          <img
            src={crestSrc}
            alt={group.unlocked ? group.label : 'SECRET TEAM'}
            referrerPolicy="no-referrer"
            className={`${
              chromaMode ? 'w-full h-full object-contain p-0.5' : 'w-full h-full object-cover'
            } ${group.unlocked ? '' : 'brightness-0 opacity-20'}`}
          />
        )}

        {!group.unlocked && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/55">
            <Lock className="w-4 h-4 text-slate-400" />
            <span className="font-display font-black text-[9px] tracking-wider text-slate-400 mt-0.5">
              SECRET
            </span>
          </div>
        )}

        {group.unlocked && hasSelectedSkin && (
          <span className="absolute top-1 right-1 w-4 h-4 rounded bg-amber-400 text-slate-950 flex items-center justify-center shadow">
            <Check className="w-3 h-3 stroke-[3]" />
          </span>
        )}
      </div>

      <div className="px-1.5 py-1.5 flex items-center justify-between gap-1 bg-slate-950/90">
        <span className="font-display font-bold text-[10px] text-slate-100 truncate">
          {group.unlocked ? group.label : 'SECRET'}
        </span>
        {group.unlocked && <ChevronRight className="w-3 h-3 text-slate-500 shrink-0" />}
      </div>
    </button>
  );
};

const RosterPinOptionCard: React.FC<{
  pin: PinProfile;
  selected: boolean;
  onSelect: () => void;
}> = ({ pin, selected, onSelect }) => {
  const cutoutUrl = useCutoutImage(pin.imageUrl, pin.imageChroma ?? 'blue');

  return (
    <button
      type="button"
      onClick={() => {
        soundFx.playTap();
        onSelect();
      }}
      className={`rounded-xl border p-2 flex items-center gap-2.5 text-left transition-all cursor-pointer ${
        selected
          ? 'bg-amber-500/20 border-amber-400 ring-2 ring-amber-400/70 shadow-md'
          : 'bg-slate-950/80 border-slate-800 hover:border-sky-400'
      }`}
    >
      <div className="w-12 h-14 rounded-lg bg-slate-900 border border-slate-700 flex items-center justify-center p-1 shrink-0 relative">
        {pin.imageUrl && cutoutUrl && (
          <img
            src={cutoutUrl}
            alt={pin.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-contain"
          />
        )}
        {selected && (
          <span className="absolute -top-1 -right-1 w-4 h-4 rounded bg-amber-400 text-slate-950 flex items-center justify-center shadow">
            <Check className="w-3 h-3 stroke-[3]" />
          </span>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="font-display font-black text-[10px] text-sky-300 tabular-nums">
          #{pin.number}
        </div>
        <div className="text-xs font-bold text-white truncate">{pin.name}</div>
        <div className="text-[10px] text-slate-400 truncate">{pin.role}</div>
      </div>
    </button>
  );
};

export const TournamentPlayerCreator: React.FC<TournamentPlayerCreatorProps> = ({
  unlockedTeamIds,
  onConfirm,
  onBack,
}) => {
  const [playerName, setPlayerName] = useState<string>('ROOKIE');
  const [selectedSkin, setSelectedSkin] = useState<PinProfile>(PLAYER_PINS[0]);
  const [viewingGroupId, setViewingGroupId] = useState<string | null>(null);

  const skinGroups = useMemo<SkinGroup[]>(() => {
    const baseGroup: SkinGroup = {
      id: 'player_base',
      label: 'MY TEAM',
      crestImage: PLAYER_TEAM_CREST,
      crestChroma: PLAYER_TEAM_CHROMA,
      unlocked: true,
      pins: PLAYER_PINS,
    };

    const rivalGroups: SkinGroup[] = RIVAL_TEAMS.filter((team) => team.id !== 'the_pin').map(
      (team) => ({
        id: team.id,
        label: team.name,
        crestImage: team.crestImage,
        crestChroma: team.crestChroma,
        unlocked: isTeamSkinUnlocked(team, unlockedTeamIds),
        pins: team.pins,
      })
    );

    return [baseGroup, ...rivalGroups];
  }, [unlockedTeamIds]);

  const activeGroup = useMemo(
    () => skinGroups.find((g) => g.id === viewingGroupId) ?? null,
    [skinGroups, viewingGroupId]
  );

  // Preload team crests in Step 1, or active team's 10 pins in Step 2
  useEffect(() => {
    if (!activeGroup) {
      const byMode = new Map<string, Set<string>>();
      for (const g of skinGroups) {
        const mode = getCrestChromaMode(g.crestChroma);
        if (!mode) continue;
        if (!byMode.has(mode)) byMode.set(mode, new Set());
        byMode.get(mode)!.add(g.crestImage);
      }
      byMode.forEach((urls, mode) => {
        preloadPinCutouts(Array.from(urls), mode as NonNullable<PinProfile['imageChroma']>).catch(
          () => {}
        );
      });
    } else {
      const byMode = new Map<string, Set<string>>();
      for (const pin of activeGroup.pins) {
        if (!pin.imageUrl) continue;
        const mode = pin.imageChroma ?? 'blue';
        if (!byMode.has(mode)) byMode.set(mode, new Set());
        byMode.get(mode)!.add(pin.imageUrl);
      }
      byMode.forEach((urls, mode) => {
        preloadPinCutouts(Array.from(urls), mode as NonNullable<PinProfile['imageChroma']>).catch(
          () => {}
        );
      });
    }
  }, [skinGroups, activeGroup]);

  const previewCutout = useCutoutImage(selectedSkin.imageUrl, selectedSkin.imageChroma ?? 'blue');
  const unlockedCount = skinGroups.filter((g) => g.unlocked).length;

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#090F1D] text-white max-w-md mx-auto">
      <header className="px-3 py-3 flex items-center justify-between bg-slate-950/90 border-b border-slate-800 shrink-0">
        <button
          type="button"
          onClick={() => {
            soundFx.playTap();
            onBack();
          }}
          className="min-h-[38px] px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1 cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>戻る</span>
        </button>

        <h1 className="text-sm font-bold text-white">マイプレイヤー作成</h1>
        <div className="w-14" />
      </header>

      <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5">
        {/* Live Player Card Preview */}
        <div className="rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-blue-950/60 border border-amber-400/40 p-3.5 flex items-center gap-3.5 shadow-lg">
          <div className="w-20 h-24 rounded-xl bg-slate-950/80 border border-slate-700 flex items-center justify-center p-1.5 shrink-0">
            {selectedSkin.imageUrl && previewCutout && (
              <img
                src={previewCutout}
                alt={playerName || 'ROOKIE'}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.75)]"
              />
            )}
          </div>

          <div className="flex-1 min-w-0">
            <div className="font-display font-black text-[10px] tracking-[0.16em] text-amber-300 uppercase">
              TOURNAMENT ROOKIE · #1
            </div>
            <div className="text-lg font-black text-white truncate mt-0.5">
              {playerName.trim() || 'ROOKIE'}
            </div>

            <div className="mt-2 grid grid-cols-3 gap-1.5">
              <div className="rounded-lg bg-slate-950/80 border border-slate-800 px-2 py-1 text-center">
                <div className="font-display text-[9px] font-bold text-slate-400">SIZE</div>
                <div className="mt-0.5 flex justify-center">
                  <RankBadge rank="F" size="sm" />
                </div>
              </div>
              <div className="rounded-lg bg-slate-950/80 border border-slate-800 px-2 py-1 text-center">
                <div className="font-display text-[9px] font-bold text-slate-400">WEIGHT</div>
                <div className="mt-0.5 flex justify-center">
                  <RankBadge rank="F" size="sm" />
                </div>
              </div>
              <div className="rounded-lg bg-slate-950/80 border border-slate-800 px-2 py-1 text-center">
                <div className="font-display text-[9px] font-bold text-slate-400">STABILITY</div>
                <div className="mt-0.5 flex justify-center">
                  <RankBadge rank="F" size="sm" />
                </div>
              </div>
            </div>
            <p className="text-[10px] text-slate-400 mt-1.5">
              初期能力はオールF。大会で勝利して強化しよう！
            </p>
          </div>
        </div>

        {/* Name Input */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3 space-y-2">
          <label
            htmlFor="tournament-player-name"
            className="flex items-center gap-1.5 text-xs font-bold text-slate-200"
          >
            <User className="w-3.5 h-3.5 text-sky-400" />
            <span>プレイヤー名（最大14文字）</span>
          </label>
          <input
            id="tournament-player-name"
            type="text"
            maxLength={14}
            value={playerName}
            onChange={(e) => setPlayerName(e.target.value)}
            placeholder="ROOKIE"
            className="w-full min-h-[42px] px-3 rounded-xl bg-slate-950 border border-slate-700 focus:border-amber-400 focus:outline-none text-sm font-bold text-white"
          />
        </div>

        {/* Two-Step Skin Selector: Team Cards first -> Tap to view 10 pins -> Back button */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3 space-y-3">
          {!activeGroup ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span>スキン選択 · チームを選ぶ</span>
                </div>
                <span className="font-display text-[11px] font-bold text-sky-300 tabular-nums">
                  解放 {unlockedCount}/{skinGroups.length}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 leading-snug">
                チームをタップすると10人の選手が表示されます（中位・上位は大会対戦で解放）
              </p>

              <div className="grid grid-cols-3 gap-2">
                {skinGroups.map((group) => (
                  <TeamSkinCard
                    key={group.id}
                    group={group}
                    hasSelectedSkin={group.pins.some((p) => p.id === selectedSkin.id)}
                    onOpen={() => setViewingGroupId(group.id)}
                  />
                ))}
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playTap();
                    setViewingGroupId(null);
                  }}
                  className="min-h-[34px] px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-100 flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>チーム一覧に戻る</span>
                </button>

                <span className="font-display font-black text-xs text-amber-300 truncate">
                  {activeGroup.label}（10人）
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {activeGroup.pins.map((pin) => (
                  <RosterPinOptionCard
                    key={pin.id}
                    pin={pin}
                    selected={selectedSkin.id === pin.id}
                    onSelect={() => setSelectedSkin(pin)}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Bottom OK Button */}
      <div className="p-3.5 bg-slate-950 border-t border-slate-800 shrink-0">
        <button
          type="button"
          onClick={() => {
            soundFx.playSnap();
            onConfirm(playerName.trim() || 'ROOKIE', selectedSkin);
          }}
          className="w-full min-h-[52px] rounded-2xl bg-gradient-to-b from-amber-400 to-amber-600 hover:from-amber-300 hover:to-amber-500 border-t border-white/40 text-slate-950 font-display font-black text-lg tracking-wider shadow-[0_5px_0_#92400E] active:translate-y-[2px] flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap"
        >
          <Check className="w-5 h-5 stroke-[3]" />
          <span>OK</span>
        </button>
      </div>
    </div>
  );
};
