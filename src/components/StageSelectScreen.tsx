import React, { useState } from 'react';
import { ArrowLeft, Check, Shuffle, Sparkles, Swords } from 'lucide-react';
import { ARENA_STAGES } from '../data/pins';
import { soundFx } from '../audio/soundFx';
import { ArenaStageId, OpponentTeam } from '../types/game';

interface StageSelectScreenProps {
  initialStageId: ArenaStageId;
  opponentTeam: OpponentTeam;
  onConfirmStage: (stageId: ArenaStageId) => void;
  onBack: () => void;
}

export const StageSelectScreen: React.FC<StageSelectScreenProps> = ({
  initialStageId,
  opponentTeam,
  onConfirmStage,
  onBack,
}) => {
  const [selectedId, setSelectedId] = useState<ArenaStageId>(initialStageId);
  const selectedStage = ARENA_STAGES.find((s) => s.id === selectedId) ?? ARENA_STAGES[0];

  const handleRandom = () => {
    soundFx.playTap();
    const others = ARENA_STAGES.filter((s) => s.id !== selectedId);
    const pick = others[Math.floor(Math.random() * others.length)] ?? ARENA_STAGES[0];
    setSelectedId(pick.id);
  };

  return (
    <div className="h-[100dvh] flex flex-col bg-[#070B16] text-white max-w-md mx-auto overflow-hidden select-none">
      {/* Top Bar */}
      <header className="px-3 py-2.5 flex items-center justify-between bg-slate-950/90 border-b border-slate-800/80 shrink-0">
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

        <div className="text-center min-w-0 px-2">
          <div className="font-display text-[10px] font-bold tracking-[0.2em] text-sky-400">
            STAGE SELECT
          </div>
          <h1 className="text-sm font-bold text-white leading-tight truncate">
            スタジアム選択
          </h1>
        </div>

        <button
          type="button"
          onClick={handleRandom}
          className="min-h-[38px] px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-amber-300 flex items-center gap-1 cursor-pointer shrink-0"
        >
          <Shuffle className="w-3.5 h-3.5" />
          <span>ランダム</span>
        </button>
      </header>

      {/* Hero Stage Preview */}
      <div className="relative flex-1 min-h-0 overflow-hidden bg-slate-950">
        {/* Cropped Top-Anchored Arena Image (excludes baked-in bottom text pill) */}
        <img
          key={selectedStage.id}
          src={selectedStage.imageUrl}
          alt={selectedStage.name}
          referrerPolicy="no-referrer"
          className={`w-full h-full object-cover transition-opacity duration-300 ${
            selectedStage.cropBottomRatio < 1
              ? 'object-top scale-[1.07] origin-top'
              : 'object-center'
          }`}
        />

        {/* Subtle Animated Stadium Spotlight Sweeps */}
        <div
          className="absolute inset-0 pointer-events-none opacity-45"
          style={{
            background: `radial-gradient(circle at 50% 18%, ${selectedStage.accentColor}40, transparent 58%)`,
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#070B16] via-[#070B16]/25 to-slate-950/60 pointer-events-none" />

        {/* Live Jumbotron Cover for Wood Classic */}
        {selectedStage.hasGreenJumbotron && (
          <div
            className="
              absolute left-1/2 -translate-x-1/2 top-[15.5%] w-[44%] h-[9.5%]
              rounded-md bg-slate-950/95 border border-amber-400/70
              shadow-[0_0_18px_rgba(245,158,11,0.45)]
              flex flex-col items-center justify-center pointer-events-none
            "
          >
            <span className="font-display font-black text-[8px] tracking-wide text-amber-300 whitespace-nowrap">
              BowlingBattleStadium LIVE
            </span>
            <span className="text-[8px] font-bold text-sky-300">
              MAIN ARENA READY
            </span>
          </div>
        )}

        {/* Top Matchup Pill */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
          <div className="px-2.5 py-1 rounded-lg bg-slate-950/80 border border-white/15 backdrop-blur-xs flex items-center gap-1.5 text-[11px] font-bold">
            <Swords className="w-3.5 h-3.5 text-rose-400" />
            <span className="text-slate-300">vs</span>
            <span className="text-white truncate max-w-[160px]">{opponentTeam.name}</span>
          </div>
          <div className="px-2.5 py-1 rounded-lg bg-slate-950/80 border border-white/15 backdrop-blur-xs text-[10px] font-display font-bold tracking-wider text-amber-300 flex items-center gap-1">
            <Sparkles className="w-3 h-3" />
            <span>ANIMATED CROWD</span>
          </div>
        </div>

        {/* Bottom Stage Title Overlay */}
        <div className="absolute inset-x-0 bottom-0 p-4 pointer-events-none">
          <div
            className="inline-block font-display text-[10px] font-black tracking-[0.2em] px-2 py-0.5 rounded bg-slate-950/85 border mb-1.5"
            style={{
              color: selectedStage.accentColor,
              borderColor: `${selectedStage.accentColor}66`,
            }}
          >
            {selectedStage.tag}
          </div>
          <h2 className="font-display font-black text-2xl sm:text-3xl tracking-tight text-white leading-none [text-shadow:0_2px_10px_rgba(0,0,0,0.95)]">
            {selectedStage.name}
          </h2>
          <p className="text-xs font-bold text-slate-200 mt-1 [text-shadow:0_1px_6px_rgba(0,0,0,0.95)]">
            {selectedStage.subtitle} · 観客＆照明エフェクト搭載
          </p>
        </div>
      </div>

      {/* Stage Thumbnail Selector */}
      <div className="px-3 pt-2 pb-2 bg-[#0B1120] border-t border-slate-800/90 shrink-0">
        <div className="grid grid-cols-4 gap-1.5">
          {ARENA_STAGES.map((stage, idx) => {
            const active = stage.id === selectedId;
            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => {
                  soundFx.playTap();
                  setSelectedId(stage.id);
                }}
                className={`relative aspect-[4/4.6] rounded-xl overflow-hidden border-2 transition-all cursor-pointer group ${
                  active
                    ? 'scale-[1.03] shadow-[0_0_18px_rgba(56,189,248,0.45)]'
                    : 'border-slate-700/80 opacity-75 hover:opacity-100'
                }`}
                style={{
                  borderColor: active ? stage.accentColor : undefined,
                }}
              >
                <img
                  src={stage.imageUrl}
                  alt={stage.name}
                  referrerPolicy="no-referrer"
                  className={`w-full h-full object-cover ${
                    stage.cropBottomRatio < 1
                      ? 'object-top scale-[1.1] origin-top'
                      : 'object-center'
                  }`}
                />
                {stage.hasGreenJumbotron && (
                  <div className="absolute left-1/2 -translate-x-1/2 top-[15%] w-[48%] h-[11%] rounded-[2px] bg-slate-950 border border-amber-400/60" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-slate-950/30" />

                <span className="absolute top-1 left-1 px-1 rounded bg-slate-950/85 font-display text-[9px] font-black text-slate-200">
                  0{idx + 1}
                </span>

                {active && (
                  <span
                    className="absolute top-1 right-1 w-4 h-4 rounded-full text-slate-950 flex items-center justify-center shadow"
                    style={{ backgroundColor: stage.accentColor }}
                  >
                    <Check className="w-2.5 h-2.5 stroke-[3.5]" />
                  </span>
                )}

                <div className="absolute inset-x-1 bottom-1 text-left">
                  <div className="font-display font-black text-[9px] leading-tight text-white truncate [text-shadow:0_1px_3px_rgba(0,0,0,0.95)]">
                    {stage.tag}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Confirm CTA */}
      <div className="p-3 bg-slate-950 border-t border-slate-800 shrink-0">
        <button
          type="button"
          onClick={() => {
            soundFx.playSnap();
            onConfirmStage(selectedStage.id);
          }}
          className="w-full min-h-[52px] rounded-2xl bg-gradient-to-b from-blue-500 to-blue-700 hover:from-blue-400 hover:to-blue-600 text-white font-bold text-base shadow-[0_4px_0_#1E3A8A] active:translate-y-[2px] flex items-center justify-center gap-2 transition-all cursor-pointer"
        >
          <span>このステージで試合へ進む！</span>
        </button>
      </div>
    </div>
  );
};
