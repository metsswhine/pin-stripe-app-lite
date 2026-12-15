import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  Bookmark,
  Check,
  ChevronRight,
  FolderOpen,
  Lock,
  RotateCcw,
  Shield,
  UserPlus,
} from 'lucide-react';
import {
  DECK_X_LIMIT,
  DECK_Y_MAX,
  DECK_Y_MIN,
  FORMATION_BG_IMAGE,
  FORMATION_PIN_IMAGE,
  FORMATION_PRESETS,
  createFormationFromPreset,
  getBallById,
  getPinRadius,
  loadTeamSetupFromStorage,
  saveTeamSetupToStorage,
} from '../data/pins';
import {
  evaluateFormationMetrics,
  resolvePinPlacement,
} from '../physics/bowlingPhysics';
import { soundFx } from '../audio/soundFx';
import { preloadPinCutouts, useCutoutImage } from '../utils/chromaKey';
import { BallTypeId, OpponentTeam, PinPosition, PinProfile, SavedTeamSetup } from '../types/game';
import { BallAvatar, PinInspectorCard, RankBadge } from './RankBadge';

interface FormationEditorProps {
  mode: 'HUB' | 'MATCH';
  pins: PinProfile[];
  positions: PinPosition[];
  round: number;
  selectedBallId: BallTypeId;
  opponentTeam?: OpponentTeam;
  benchPins?: PinProfile[];
  protectedPinId?: string;
  disableGlobalSave?: boolean;
  onSwapBenchPin?: (activePinId: string, benchPinId: string) => void;
  onRestoreSavedSetup?: (saved: SavedTeamSetup) => void;
  onOpenEquipment: () => void;
  onChangePositions: (next: PinPosition[]) => void;
  onConfirm: () => void;
  onBack?: () => void;
}

const BenchPinCard: React.FC<{
  pin: PinProfile;
  targetStarter: PinProfile;
  canSwap: boolean;
  onSwap: () => void;
}> = ({ pin, targetStarter, canSwap, onSwap }) => {
  const cutoutUrl = useCutoutImage(pin.imageUrl, pin.imageChroma ?? 'blue');

  return (
    <div className="rounded-xl bg-slate-950/85 border border-slate-800 p-2.5 flex items-center justify-between gap-2.5">
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-10 h-12 rounded-lg bg-slate-900 border border-slate-700 flex items-center justify-center p-0.5 shrink-0">
          {pin.imageUrl && (
            <img
              src={cutoutUrl ?? pin.imageUrl}
              alt={pin.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain"
            />
          )}
        </div>
        <div className="min-w-0">
          <div className="text-xs font-bold text-white truncate">{pin.name}</div>
          <div className="text-[10px] text-slate-400 truncate">{pin.role}</div>
          <div className="flex items-center gap-1 mt-1">
            <RankBadge rank={pin.size} size="sm" />
            <RankBadge rank={pin.weight} size="sm" />
            <RankBadge rank={pin.stability} size="sm" />
          </div>
        </div>
      </div>

      <button
        type="button"
        disabled={!canSwap}
        onClick={onSwap}
        className="min-h-[36px] px-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-bold text-[11px] flex items-center gap-1 shrink-0 cursor-pointer whitespace-nowrap"
      >
        <ArrowLeftRight className="w-3.5 h-3.5" />
        <span>{canSwap ? `#${targetStarter.number}と入替` : '固定枠'}</span>
      </button>
    </div>
  );
};

export const FormationEditor: React.FC<FormationEditorProps> = ({
  mode,
  pins,
  positions,
  round,
  selectedBallId,
  opponentTeam,
  benchPins,
  protectedPinId,
  disableGlobalSave = false,
  onSwapBenchPin,
  onRestoreSavedSetup,
  onOpenEquipment,
  onChangePositions,
  onConfirm,
  onBack,
}) => {
  const [selectedPinId, setSelectedPinId] = useState<string>(pins[0].id);
  const [draggingPinId, setDraggingPinId] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [hasSavedSlot, setHasSavedSlot] = useState<boolean>(() => loadTeamSetupFromStorage() !== null);

  const deckRef = useRef<HTMLDivElement | null>(null);
  const formationPinUrl = useCutoutImage(FORMATION_PIN_IMAGE, 'disc');

  React.useEffect(() => {
    const allPins = [...pins, ...(benchPins ?? [])];
    const byMode = new Map<string, Set<string>>();
    for (const p of allPins) {
      if (!p.imageUrl) continue;
      const m = p.imageChroma ?? 'blue';
      if (!byMode.has(m)) byMode.set(m, new Set());
      byMode.get(m)!.add(p.imageUrl);
    }
    byMode.forEach((urls, m) => {
      preloadPinCutouts(Array.from(urls), m as NonNullable<PinProfile['imageChroma']>).catch(() => {});
    });
  }, [pins, benchPins]);

  const pinMap = useMemo(() => new Map(pins.map((p) => [p.id, p])), [pins]);
  const selectedPin = pinMap.get(selectedPinId) ?? pins[0];
  const metrics = useMemo(() => evaluateFormationMetrics(positions, pins), [positions, pins]);
  const equippedBall = useMemo(() => getBallById(selectedBallId), [selectedBallId]);

  const showToast = (msg: string) => {
    setFeedbackMsg(msg);
    window.setTimeout(() => {
      setFeedbackMsg((prev) => (prev === msg ? null : prev));
    }, 2200);
  };

  const clientToDeckCoords = (clientX: number, clientY: number) => {
    const el = deckRef.current;
    if (!el) return { x: 0, y: 60 };
    const rect = el.getBoundingClientRect();
    const normX = (clientX - rect.left) / rect.width;
    const normY = (clientY - rect.top) / rect.height;
    const x = (normX - 0.5) * 96;
    const y = 14 + normY * 90;
    return { x, y };
  };

  const handlePinPointerDown = (e: React.PointerEvent, pinId: string) => {
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setSelectedPinId(pinId);
    setDraggingPinId(pinId);
    soundFx.playTap();
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!draggingPinId) return;
    const { x: rawX, y: rawY } = clientToDeckCoords(e.clientX, e.clientY);
    const resolved = resolvePinPlacement(draggingPinId, rawX, rawY, positions, pins);
    onChangePositions(
      positions.map((pos) =>
        pos.pinId === draggingPinId ? { ...pos, x: resolved.x, y: resolved.y } : pos
      )
    );
  };

  const handlePointerUp = () => {
    if (draggingPinId) {
      soundFx.playSnap();
      setDraggingPinId(null);
    }
  };

  const applyPreset = (presetIndex: number) => {
    const preset = FORMATION_PRESETS[presetIndex];
    if (!preset) return;
    soundFx.playTap();
    onChangePositions(createFormationFromPreset(pins, preset));
    showToast(`「${preset.name}」フォーメーションをセットしました`);
  };

  const handleSave = () => {
    soundFx.playSnap();
    saveTeamSetupToStorage(positions, selectedBallId, pins);
    setHasSavedSlot(true);
    showToast('陣形設定を保存しました（他モードへ引継ぎ）');
  };

  const handleLoad = () => {
    const saved = loadTeamSetupFromStorage();
    if (!saved) return;
    soundFx.playTap();
    if (onRestoreSavedSetup) {
      onRestoreSavedSetup(saved);
    } else {
      onChangePositions(saved.positions);
    }
    showToast('保存した設定を読み込みました');
  };

  const toPercent = (x: number, y: number) => {
    const leftPct = ((x + 48) / 96) * 100;
    const topPct = ((y - 14) / 90) * 100;
    return { leftPct, topPct };
  };

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#090F1D] text-white max-w-md mx-auto">
      {/* Compact Header */}
      <header className="px-3 pt-2.5 pb-2.5 flex items-center justify-between gap-2 bg-slate-950/90 border-b border-slate-800 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          {onBack && (
            <button
              type="button"
              onClick={() => {
                soundFx.playTap();
                onBack();
              }}
              aria-label="戻る"
              className="min-h-[38px] px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1 cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>戻る</span>
            </button>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-1 text-[11px] font-bold text-sky-400">
              <Shield className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                {mode === 'HUB'
                  ? 'チーム編成＆保存'
                  : opponentTeam
                  ? `R${round} · vs ${opponentTeam.name}`
                  : `ラウンド ${round} · 出撃準備`}
              </span>
            </div>
            <h1 className="text-sm font-bold text-white leading-tight truncate">
              フォーメーション設定
            </h1>
          </div>
        </div>

        <div className="text-right tabular-nums shrink-0">
          <div className="text-[10px] text-slate-400">前列強度 / 連鎖</div>
          <div className="text-xs font-bold text-amber-300">
            {metrics.frontArmorLabel} · {metrics.chainRiskLabel}
          </div>
        </div>
      </header>

      {/* Main Scrollable Workspace */}
      <div className="flex-1 overflow-y-auto px-3 py-2.5 space-y-2.5 bg-[#0D1528]">
        {/* Ball Status -> Navigate to Equipment Screen */}
        <button
          type="button"
          onClick={() => {
            soundFx.playTap();
            onOpenEquipment();
          }}
          className="w-full min-h-[52px] px-3 py-2 rounded-2xl bg-slate-900 border border-slate-700 hover:border-sky-400 shadow-[0_3px_0_#020617] flex items-center justify-between gap-3 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <BallAvatar ball={equippedBall} size="md" />
            <div className="text-left min-w-0">
              <div className="text-[10px] font-bold text-slate-400 leading-tight">
                現在の装備ボール
              </div>
              <div className="text-sm font-bold text-white truncate mt-0.5">
                {equippedBall.name}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 text-xs font-bold text-sky-400 whitespace-nowrap shrink-0">
            <span>装備画面へ</span>
            <ChevronRight className="w-4 h-4" />
          </div>
        </button>

        {/* Reference Formation Presets (基本 + Soccer) + Visible Save/Load Bar */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-slate-400 px-0.5">
              陣形プリセット
            </span>
            {!disableGlobalSave && (
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleSave}
                  className="min-h-[32px] px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold whitespace-nowrap shrink-0 flex items-center gap-1 active:scale-[0.97] cursor-pointer"
                >
                  <Bookmark className="w-3 h-3" />
                  <span>保存</span>
                </button>
                <button
                  type="button"
                  onClick={handleLoad}
                  disabled={!hasSavedSlot}
                  className="min-h-[32px] px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[11px] font-bold text-slate-100 whitespace-nowrap shrink-0 flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                >
                  <FolderOpen className="w-3 h-3 text-sky-400" />
                  <span>読込</span>
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-5 gap-1.5">
            {FORMATION_PRESETS.map((preset, idx) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(idx)}
                className="min-h-[36px] px-1 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-sky-400 font-display text-[11px] sm:text-xs font-bold text-white whitespace-nowrap flex items-center justify-center gap-0.5 active:scale-[0.97] transition-all cursor-pointer"
              >
                {idx === 0 && <RotateCcw className="w-3 h-3 shrink-0 text-sky-400" />}
                <span>{preset.shortName}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Toast Feedback */}
        {feedbackMsg && (
          <div className="text-xs font-bold text-emerald-200 bg-emerald-900/60 border border-emerald-500/50 rounded-xl px-3 py-1.5 flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5 shrink-0" />
            <span>{feedbackMsg}</span>
          </div>
        )}

        {/* Interactive Bowling Pin Deck */}
        <div className="bg-slate-900 border border-slate-700/80 rounded-2xl p-2 shadow-lg">
          <div className="flex items-center justify-between text-[11px] text-slate-400 px-1.5 pb-1.5">
            <span>ゴール / ピット側（奥）</span>
            <span className="text-amber-300 font-bold">ドラッグして移動 · タップで能力確認</span>
          </div>

          <div
            ref={deckRef}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="relative w-full aspect-[10/8] rounded-xl overflow-hidden touch-none-canvas border border-amber-900/40 select-none shadow-inner bg-[#2A1B10]"
          >
            <img
              src={FORMATION_BG_IMAGE}
              alt="フォーメーションコート"
              draggable={false}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none"
            />

            <div
              className="absolute border border-dashed border-amber-950/35 rounded-lg pointer-events-none"
              style={{
                left: `${((-DECK_X_LIMIT + 48) / 96) * 100}%`,
                right: `${100 - ((DECK_X_LIMIT + 48) / 96) * 100}%`,
                top: `${((DECK_Y_MIN - 14) / 90) * 100}%`,
                bottom: `${100 - ((DECK_Y_MAX - 14) / 90) * 100}%`,
              }}
            />

            {/* 10 Draggable Formation Pins using フォーメーション_ピン.jpg */}
            {positions.map((pos) => {
              const pin = pinMap.get(pos.pinId);
              if (!pin) return null;
              const isSelected = pin.id === selectedPinId;
              const isDragging = pin.id === draggingPinId;
              const { leftPct, topPct } = toPercent(pos.x, pos.y);
              const radius = getPinRadius(pin.size);
              const pxWidth = Math.round(radius * 6.8);
              const pxHeight = Math.round(radius * 10.6);

              return (
                <div
                  key={pin.id}
                  onPointerDown={(e) => handlePinPointerDown(e, pin.id)}
                  style={{
                    left: `${leftPct}%`,
                    top: `${topPct}%`,
                    width: `${pxWidth}px`,
                    height: `${pxHeight}px`,
                    transform: `translate(-50%, -50%) scale(${isDragging ? 1.18 : 1})`,
                  }}
                  className={`absolute flex items-center justify-center cursor-grab active:cursor-grabbing transition-transform duration-75 ${
                    isDragging ? 'z-30' : isSelected ? 'z-20' : 'z-10'
                  }`}
                >
                  {isSelected && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0.5 w-[82%] h-[28%] rounded-full border-2 border-blue-500 bg-sky-400/25 shadow-[0_0_12px_rgba(59,130,246,0.9)] pointer-events-none"
                    />
                  )}
                  <div
                    className={`relative w-full h-full flex items-center justify-center ${
                      isSelected
                        ? 'drop-shadow-[0_0_8px_rgba(59,130,246,0.95)]'
                        : 'drop-shadow-[0_3px_4px_rgba(0,0,0,0.55)]'
                    }`}
                  >
                    {formationPinUrl ? (
                      <img
                        src={formationPinUrl}
                        alt={`#${pin.number}`}
                        draggable={false}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain pointer-events-none select-none"
                      />
                    ) : (
                      <div className="w-[70%] h-[92%] rounded-full bg-white border-2 border-slate-300" />
                    )}
                    <span
                      className="absolute top-[60%] left-1/2 -translate-x-1/2 -translate-y-1/2 font-display font-black text-xs sm:text-sm text-slate-900 leading-none pointer-events-none"
                      style={{
                        textShadow:
                          '0 0 4px rgba(255,255,255,0.95), 0 1px 0 rgba(255,255,255,0.95)',
                      }}
                    >
                      {pin.number}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-center gap-1.5 text-[11px] font-bold text-amber-300 pt-1.5">
            <span>↑ ボールが飛んでくる方向（レーン手前） ↑</span>
          </div>
        </div>

        {/* Compact Selected Pin Ability Card (with 001..010 image on left) */}
        <PinInspectorCard pin={selectedPin} team="PLAYER" />

        {/* Baseball Lineup-style 10-Pin Roster Selector */}
        <div className="bg-white border border-slate-200 rounded-2xl p-2.5 text-slate-900">
          <div className="flex items-center justify-between px-1 pb-2">
            <span className="text-xs font-bold text-slate-800">スタメン 10本</span>
            <span className="font-display text-[10px] font-bold text-slate-500">
              SIZE · WEIGHT · STABILITY
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {pins.map((pin) => {
              const active = pin.id === selectedPinId;
              return (
                <button
                  key={pin.id}
                  type="button"
                  onClick={() => {
                    soundFx.playTap();
                    setSelectedPinId(pin.id);
                  }}
                  className={`min-h-[42px] px-2 py-1 rounded-xl border text-left flex items-center justify-between gap-1 transition-colors cursor-pointer ${
                    active
                      ? 'bg-blue-50 border-blue-500 ring-1 ring-blue-500'
                      : 'bg-slate-50/70 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1">
                      <span className="font-display font-black text-xs text-blue-700 tabular-nums">
                        {pin.number}
                      </span>
                      <span className="text-xs font-bold text-slate-900 truncate">{pin.name}</span>
                      {protectedPinId === pin.id && (
                        <span className="px-1 py-0.5 rounded bg-amber-400 text-slate-950 font-display font-black text-[8px] leading-none shrink-0">
                          MY
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-0.5 shrink-0">
                    <RankBadge rank={pin.size} size="sm" />
                    <RankBadge rank={pin.weight} size="sm" />
                    <RankBadge rank={pin.stability} size="sm" />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bench Member Swap Section (Tournament Mode or Saved Custom Players in HUB/Training) */}
        {benchPins && onSwapBenchPin ? (
          <div className="bg-slate-900 border border-emerald-500/35 rounded-2xl p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center text-emerald-400 shrink-0">
                  <UserPlus className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white truncate">
                    {disableGlobalSave
                      ? `控えベンチメンバー（${benchPins.length}名）`
                      : `保存された育成選手・控え（${benchPins.length}名）`}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">
                    {selectedPin.id === protectedPinId
                      ? 'マイプレイヤーは固定です。他のスタメンを選んで入替'
                      : `選択中 #${selectedPin.number} ${selectedPin.name} と入替可能`}
                  </div>
                </div>
              </div>
            </div>

            {benchPins.length === 0 ? (
              <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3 text-center text-xs text-slate-400">
                {disableGlobalSave
                  ? 'まだ控えメンバーはいません。大会で勝利して相手選手をスカウトしよう！'
                  : 'まだ控え選手はいません。Semi-Final勝利で保存した選手を入れ替えられます！'}
              </div>
            ) : (
              <div className="space-y-2">
                {benchPins.map((bp) => (
                  <BenchPinCard
                    key={bp.id}
                    pin={bp}
                    targetStarter={selectedPin}
                    canSwap={selectedPin.id !== protectedPinId}
                    onSwap={() => {
                      soundFx.playSnap();
                      onSwapBenchPin(selectedPin.id, bp.id);
                      setSelectedPinId(bp.id);
                      showToast(`${bp.name} をスタメン#${selectedPin.number}に入れ替えました！`);
                    }}
                  />
                ))}
              </div>
            )}
          </div>
        ) : (
          mode === 'HUB' && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                  <UserPlus className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white truncate">
                    控え・保存プレイヤー枠
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">
                    大会Semi-Final勝利で保存した育成選手をここで入替可能
                  </div>
                </div>
              </div>
              <span className="px-2 py-1 rounded-lg bg-slate-800 text-[10px] font-bold text-slate-400 flex items-center gap-1 shrink-0">
                <Lock className="w-3 h-3" />
                <span>未保存</span>
              </span>
            </div>
          )
        )}
      </div>

      {/* Bottom Sticky Primary CTA */}
      <div className="p-3 bg-slate-950 border-t border-slate-800 shrink-0">
        <button
          type="button"
          onClick={() => {
            soundFx.playSnap();
            if (!disableGlobalSave) {
              saveTeamSetupToStorage(positions, selectedBallId, pins);
            }
            onConfirm();
          }}
          className="w-full min-h-[52px] rounded-2xl bg-gradient-to-b from-blue-500 to-blue-700 hover:from-blue-400 hover:to-blue-600 text-white font-bold text-base shadow-[0_4px_0_#1E3A8A] active:translate-y-[2px] flex items-center justify-center transition-all cursor-pointer"
        >
          <span>
            {disableGlobalSave && mode === 'HUB'
              ? '大会編成を保存してトーナメントへ'
              : mode === 'HUB'
              ? 'チーム設定を保存してタイトルへ'
              : 'この陣形で決定！'}
          </span>
        </button>
      </div>
    </div>
  );
};
