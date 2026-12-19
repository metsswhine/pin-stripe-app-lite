import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  RotateCcw,
  Settings2,
  Shield,
  SkipForward,
  Swords,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { chooseCpuFormation, computeCpuShot } from './ai/cpuAI';
import { soundFx } from './audio/soundFx';
import { BowlingLaneCanvas } from './components/BowlingLaneCanvas';
import { ChestOpeningModal } from './components/ChestOpeningModal';
import { CustomPinSaveModal } from './components/CustomPinSaveModal';
import { DailyRewardModal } from './components/DailyRewardModal';
import { EquipmentScreen } from './components/EquipmentScreen';
import { FormationEditor } from './components/FormationEditor';
import { HeartRecoveryModal } from './components/HeartRecoveryModal';
import { MatchBroadcastIntro } from './components/MatchBroadcastIntro';
import { MatchEndScreen } from './components/MatchEndScreen';
import { OpponentSelectScreen } from './components/OpponentSelectScreen';
import { BallAvatar, PinInspectorCard } from './components/RankBadge';
import { RosterDirectoryScreen } from './components/RosterDirectoryScreen';
import { RulesModal } from './components/RulesModal';
import { Scoreboard } from './components/Scoreboard';
import { StageSelectScreen } from './components/StageSelectScreen';
import { StartScreen } from './components/StartScreen';
import { StoreScreen } from './components/StoreScreen';
import { TitleScreen } from './components/TitleScreen';
import { TournamentBracketScreen } from './components/TournamentBracketScreen';
import { TournamentCeremonyTitle } from './components/TournamentCeremonyTitle';
import { TournamentPlayerCreator } from './components/TournamentPlayerCreator';
import { TournamentRewardScreen } from './components/TournamentRewardScreen';
import { TournamentScreen } from './components/TournamentScreen';
import { WelcomeGiftModal } from './components/WelcomeGiftModal';
import {
  BALL_TYPES,
  FORMATION_PIN_IMAGE,
  PLAYER_PINS,
  PLAYER_TEAM_CHROMA,
  PLAYER_TEAM_CREST,
  RIVAL_TEAMS,
  createDefaultFormation,
  getBallById,
  getStageById,
  loadTeamSetupFromStorage,
} from './data/pins';
import {
  GEAR_CATALOG,
  addCurrencies,
  addPendingTournamentGoldChest,
  applyHeartRegen,
  buyDailyRandomOffer,
  buyStoreUpgradeTicket,
  calculateMatchReward,
  canClaimDailyReward,
  claimDailyReward,
  claimStoreFreeRubies,
  claimWelcomeGift,
  computePlayerEquipStats,
  consumeHeart,
  getDailyRandomShopOffers,
  getLocalDateKey,
  getNextHeartCountdownSec,
  isEquipmentOwned,
  loadDailyStoreState,
  loadEconomyState,
  loadEquipmentInventory,
  loadEquippedLoadout,
  loadWelcomeGiftClaimed,
  openChestRoll,
  openPendingTournamentGoldChest,
  refillHeartsByAd,
  refillHeartsByRuby,
  saveEconomyState,
  saveEquippedLoadout,
  spendCurrencies,
  upgradeEquipmentItem,
} from './data/progression';
import {
  TOURNAMENT_POINTS_PER_WIN,
  clearTournamentState,
  createInitialTournamentState,
  getCandidatesForMatch,
  loadSavedCustomPlayers,
  loadTournamentState,
  loadUnlockedTournamentTeamIds,
  saveGraduatedCustomPlayer,
  saveTournamentState,
  unlockTournamentTeamId,
} from './data/tournament';
import {
  clamp,
  createSimulationState,
  stepPhysics,
} from './physics/bowlingPhysics';
import {
  ArenaStageId,
  BallTypeId,
  ChestOpenResult,
  ChestTypeId,
  EconomyState,
  EquipmentInventoryState,
  EquipmentSlotType,
  EquippedLoadout,
  GamePhase,
  GearSlotType,
  MatchOutcomeDetail,
  MatchRewardResult,
  OpponentTeam,
  PinPosition,
  PinProfile,
  ReplayCameraState,
  RoundScore,
  RoundWinner,
  SavedCustomPlayer,
  SavedTeamSetup,
  ShotInput,
  SimulationState,
  TeamSide,
  TournamentState,
  UnifiedEquipmentEntry,
} from './types/game';
import { getCrestChromaMode, preloadCutoutPairs } from './utils/chromaKey';

function createInitialRounds(): RoundScore[] {
  return [1, 2, 3, 4, 5].map((round) => ({
    round,
    playerAttackKnocked: null,
    cpuAttackKnocked: null,
    winner: null,
  }));
}

function cloneSimFrame(s: SimulationState): SimulationState {
  return {
    ball: {
      ...s.ball,
      trail: s.ball.trail.map((pt) => ({ ...pt })),
    },
    pins: s.pins.map((p) => ({ ...p })),
    sparks: s.sparks.map((sp) => ({ ...sp })),
    elapsed: s.elapsed,
    settled: s.settled,
    pinsHitInShot: new Set(s.pinsHitInShot),
  };
}

function resolveTrainingRoster(
  activePinIds: string[] | undefined,
  savedCustomPlayers: SavedCustomPlayer[]
): PinProfile[] {
  if (!activePinIds || activePinIds.length !== 10) return PLAYER_PINS;
  const pool = new Map<string, PinProfile>();
  for (const p of PLAYER_PINS) pool.set(p.id, p);
  for (const entry of savedCustomPlayers) pool.set(entry.pin.id, entry.pin);

  const resolved: PinProfile[] = [];
  const usedIds = new Set<string>();
  for (let i = 0; i < 10; i++) {
    const candidate = pool.get(activePinIds[i]);
    if (candidate && !usedIds.has(candidate.id)) {
      resolved.push({ ...candidate, number: i + 1 });
      usedIds.add(candidate.id);
    } else {
      const fallback = PLAYER_PINS.find((p) => !usedIds.has(p.id)) ?? PLAYER_PINS[i];
      resolved.push({ ...fallback, number: i + 1 });
      usedIds.add(fallback.id);
    }
  }
  return resolved;
}

export default function App() {
  const [phase, setPhase] = useState<GamePhase>('START');
  const [rulesOpen, setRulesOpen] = useState<boolean>(false);

  const [currentRound, setCurrentRound] = useState<number>(1);
  const [rounds, setRounds] = useState<RoundScore[]>(createInitialRounds);

  const [savedCustomPlayers, setSavedCustomPlayers] = useState<SavedCustomPlayer[]>(() =>
    loadSavedCustomPlayers()
  );
  const [trainingPins, setTrainingPins] = useState<PinProfile[]>(() => {
    const saved = loadTeamSetupFromStorage();
    return resolveTrainingRoster(saved?.activePinIds, loadSavedCustomPlayers());
  });

  // Load persisted Master Team formation & ball setup so edits carry across modes
  const [playerPositions, setPlayerPositions] = useState<PinPosition[]>(() => {
    const saved = loadTeamSetupFromStorage();
    const initialRoster = resolveTrainingRoster(saved?.activePinIds, loadSavedCustomPlayers());
    if (saved && saved.positions.every((pos) => initialRoster.some((p) => p.id === pos.pinId))) {
      return saved.positions;
    }
    return createDefaultFormation(initialRoster);
  });
  const [loadout, setLoadout] = useState<EquippedLoadout>(() =>
    loadEquippedLoadout(loadTeamSetupFromStorage()?.ballId)
  );
  const [inventory, setInventory] = useState<EquipmentInventoryState>(() =>
    loadEquipmentInventory()
  );
  const [selectedBallId, setSelectedBallId] = useState<BallTypeId>(() =>
    loadEquippedLoadout(loadTeamSetupFromStorage()?.ballId).ballId
  );

  const [economy, setEconomy] = useState<EconomyState>(() => loadEconomyState());
  const [dailyStore, setDailyStore] = useState(() =>
    loadDailyStoreState(Date.now(), loadEquipmentInventory())
  );
  const [welcomeGiftClaimed, setWelcomeGiftClaimed] = useState<boolean>(() =>
    loadWelcomeGiftClaimed()
  );
  const [welcomeGiftModalOpen, setWelcomeGiftModalOpen] = useState<boolean>(false);
  const [dailyRewardModalOpen, setDailyRewardModalOpen] = useState<boolean>(false);
  const [dailyModalDismissedDate, setDailyModalDismissedDate] = useState<string | null>(null);
  const [nextHeartSec, setNextHeartSec] = useState<number>(() =>
    getNextHeartCountdownSec(loadEconomyState())
  );
  const [heartModalBlockedLabel, setHeartModalBlockedLabel] = useState<string | null | undefined>(
    undefined
  );
  const [chestModal, setChestModal] = useState<{
    chestId: ChestTypeId;
    mode: 'AD_WATCH' | 'OPEN_RESULT';
    result: ChestOpenResult | null;
    adRewardTitle?: string;
  } | null>(null);
  const [customPinSaveModal, setCustomPinSaveModal] = useState<{
    customPin: PinProfile;
    achievedRound: number;
    mode: 'POST_DEFEAT' | 'POST_CHAMPION';
    source: 'MATCH_END_DEFEAT' | 'MATCH_END_CHAMPION_EXIT' | 'CHAMPION_BRACKET';
  } | null>(null);
  const [equipmentReturnPhase, setEquipmentReturnPhase] = useState<GamePhase>('TITLE');
  const [lastMatchReward, setLastMatchReward] = useState<MatchRewardResult | null>(null);

  const [selectedOpponent, setSelectedOpponent] = useState<OpponentTeam>(RIVAL_TEAMS[0]);
  const [cpuPositions, setCpuPositions] = useState<PinPosition[]>(() =>
    createDefaultFormation(RIVAL_TEAMS[0].pins)
  );
  const [cpuStrategyName, setCpuStrategyName] = useState<string>('基本');

  const [ballStartX, setBallStartX] = useState<number>(0);
  const [simState, setSimState] = useState<SimulationState | null>(null);
  const [lastShotKnocked, setLastShotKnocked] = useState<number>(0);
  const [inspectedCpuPin, setInspectedCpuPin] = useState<PinProfile | null>(null);
  const [muted, setMuted] = useState<boolean>(false);
  const [hasPlayedMatchIntro, setHasPlayedMatchIntro] = useState<boolean>(false);
  const [selectedStageId, setSelectedStageId] = useState<ArenaStageId>('wood_classic');
  const [topInningBannerRound, setTopInningBannerRound] = useState<number | null>(null);

  const [matchMode, setMatchMode] = useState<'TRAINING' | 'TOURNAMENT'>('TRAINING');
  const [tournamentState, setTournamentState] = useState<TournamentState | null>(() =>
    loadTournamentState()
  );
  const [unlockedTeamIds, setUnlockedTeamIds] = useState<string[]>(() =>
    loadUnlockedTournamentTeamIds()
  );

  const [replayCamera, setReplayCamera] = useState<ReplayCameraState | null>(null);
  const [replayMode, setReplayMode] = useState<'hype' | 'comical' | 'pin_impact'>('hype');
  const [replayKnockedLive, setReplayKnockedLive] = useState<number>(0);
  const [replayTargetPin, setReplayTargetPin] = useState<{ number: number; name: string } | null>(
    null
  );
  const [replayShowBumper, setReplayShowBumper] = useState<boolean>(false);
  const [replayAttacker, setReplayAttacker] = useState<TeamSide>('PLAYER');
  const [canReplayLastShot, setCanReplayLastShot] = useState<boolean>(false);

  const simRef = useRef<SimulationState | null>(null);
  const rafRef = useRef<number | null>(null);
  const replayRafRef = useRef<number | null>(null);
  const replayBumperTimerRef = useRef<number | null>(null);
  const recordedFramesRef = useRef<SimulationState[]>([]);
  const lastFrameTimeRef = useRef<number>(0);
  const announcedTopRoundRef = useRef<number>(0);

  const equippedBall = useMemo(() => getBallById(selectedBallId), [selectedBallId]);
  const playerEquipStats = useMemo(
    () => computePlayerEquipStats(loadout, inventory),
    [loadout, inventory]
  );
  const todayDateKey = getLocalDateKey();
  const dailyOffers = useMemo(
    () => getDailyRandomShopOffers(inventory, dailyStore.offerKeys),
    [todayDateKey, dailyStore.offerKeys, inventory]
  );
  const hasClaimableDaily = useMemo(() => canClaimDailyReward(economy), [economy]);

  // Eagerly preload & chroma-key team crests, chests, gear, balls, and pins at startup
  useEffect(() => {
    const priorityItems = [
      { url: PLAYER_TEAM_CREST, mode: PLAYER_TEAM_CHROMA },
      ...RIVAL_TEAMS.map((team) => ({
        url: team.crestImage,
        mode: getCrestChromaMode(team.crestChroma),
      })),
      { url: FORMATION_PIN_IMAGE, mode: 'disc' as const },
      { url: '/assets/aistudio/box_ノーマル.jpg', mode: 'green_soft' as const },
      { url: '/assets/aistudio/box_シルバー.jpg', mode: 'green_soft' as const },
      { url: '/assets/aistudio/box_ゴールド.jpg', mode: 'green_soft' as const },
    ];

    const secondaryItems = [
      ...BALL_TYPES.map((b) => ({
        url: b.imageUrl,
        mode: b.imageChroma ?? ('green_ball' as const),
      })),
      ...GEAR_CATALOG.map((g) => ({
        url: g.imageUrl,
        mode: g.imageChroma ?? ('green_soft' as const),
      })),
      ...PLAYER_PINS.map((p) => ({
        url: p.imageUrl,
        mode: p.imageChroma ?? ('blue' as const),
      })),
    ];

    preloadCutoutPairs(priorityItems, 4)
      .then(() => preloadCutoutPairs(secondaryItems, 4))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (phase !== 'TITLE') return;
    if (!welcomeGiftClaimed) {
      setWelcomeGiftModalOpen(true);
      return;
    }
    if (
      !welcomeGiftModalOpen &&
      hasClaimableDaily &&
      dailyModalDismissedDate !== todayDateKey
    ) {
      setDailyRewardModalOpen(true);
    }
  }, [
    phase,
    welcomeGiftClaimed,
    welcomeGiftModalOpen,
    hasClaimableDaily,
    dailyModalDismissedDate,
    todayDateKey,
  ]);

  useEffect(() => {
    if (phase === 'STORE') {
      setDailyStore(loadDailyStoreState(Date.now(), inventory));
    }
  }, [phase, inventory]);

  useEffect(() => {
    if (
      phase === 'TOURNAMENT_BRACKET' &&
      tournamentState &&
      tournamentState.currentMatch >= 6 &&
      !tournamentState.pinSaveDecisionMade &&
      !customPinSaveModal
    ) {
      setCustomPinSaveModal({
        customPin: tournamentState.customPin,
        achievedRound: 6,
        mode: 'POST_CHAMPION',
        source: 'CHAMPION_BRACKET',
      });
    }
  }, [phase, tournamentState, customPinSaveModal]);
  const activeStage = useMemo(() => getStageById(selectedStageId), [selectedStageId]);
  const activePlayerPins = useMemo(
    () => (matchMode === 'TOURNAMENT' && tournamentState ? tournamentState.activePins : trainingPins),
    [matchMode, tournamentState, trainingPins]
  );
  const trainingBenchPins = useMemo(() => {
    if (savedCustomPlayers.length === 0) return [];
    const activeIds = new Set(trainingPins.map((p) => p.id));
    return [...PLAYER_PINS, ...savedCustomPlayers.map((s) => s.pin)].filter(
      (p) => !activeIds.has(p.id)
    );
  }, [savedCustomPlayers, trainingPins]);

  const { playerWins, cpuWins, draws } = useMemo(() => {
    let pw = 0;
    let cw = 0;
    let d = 0;
    for (const r of rounds) {
      if (r.winner === 'PLAYER') pw++;
      else if (r.winner === 'CPU') cw++;
      else if (r.winner === 'DRAW') d++;
    }
    return { playerWins: pw, cpuWins: cw, draws: d };
  }, [rounds]);

  const matchOutcome = useMemo((): MatchOutcomeDetail => {
    const completedRounds = rounds.filter(
      (r) =>
        r.winner !== null &&
        r.playerAttackKnocked !== null &&
        r.cpuAttackKnocked !== null
    );
    const hasSuddenDeathPlayed = completedRounds.some((r) => r.round > 5);

    if (playerWins > cpuWins) {
      return hasSuddenDeathPlayed
        ? {
            winner: 'PLAYER',
            tiebreaker: true,
            reason: 'SUDDEN_DEATH',
            suddenDeathRound: completedRounds[completedRounds.length - 1]?.round,
          }
        : { winner: 'PLAYER', tiebreaker: false, reason: 'WINS' };
    }
    if (cpuWins > playerWins) {
      return hasSuddenDeathPlayed
        ? {
            winner: 'CPU',
            tiebreaker: true,
            reason: 'SUDDEN_DEATH',
            suddenDeathRound: completedRounds[completedRounds.length - 1]?.round,
          }
        : { winner: 'CPU', tiebreaker: false, reason: 'WINS' };
    }

    const pTotal = completedRounds.reduce((acc, r) => acc + (r.playerAttackKnocked ?? 0), 0);
    const cTotal = completedRounds.reduce((acc, r) => acc + (r.cpuAttackKnocked ?? 0), 0);
    if (pTotal > cTotal) return { winner: 'PLAYER', tiebreaker: true, reason: 'TOTAL_PINS' };
    if (cTotal > pTotal) return { winner: 'CPU', tiebreaker: true, reason: 'TOTAL_PINS' };

    // Tiebreaker 2: Compare single-game knocked pin counts from 10 down to 0 (e.g. 74899 vs 84898 -> 9 pins x2 vs x1)
    for (let pinScore = 10; pinScore >= 0; pinScore--) {
      const pCount = completedRounds.filter((r) => (r.playerAttackKnocked ?? 0) === pinScore).length;
      const cCount = completedRounds.filter((r) => (r.cpuAttackKnocked ?? 0) === pinScore).length;
      if (pCount !== cCount) {
        return {
          winner: pCount > cCount ? 'PLAYER' : 'CPU',
          tiebreaker: true,
          reason: 'HIGH_SCORE_COUNT',
          decidingPinCount: pinScore,
          playerPinCount: pCount,
          cpuPinCount: cCount,
        };
      }
    }

    return { winner: 'DRAW', tiebreaker: true, reason: 'EXACT_DRAW' };
  }, [playerWins, cpuWins, rounds]);

  const stopReplayLoop = useCallback(() => {
    if (replayRafRef.current !== null) {
      cancelAnimationFrame(replayRafRef.current);
      replayRafRef.current = null;
    }
    if (replayBumperTimerRef.current !== null) {
      window.clearTimeout(replayBumperTimerRef.current);
      replayBumperTimerRef.current = null;
    }
    setReplayCamera(null);
    setReplayShowBumper(false);
    setReplayTargetPin(null);
  }, []);

  const stopAnimLoop = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    stopReplayLoop();
  }, [stopReplayLoop]);

  useEffect(() => {
    return () => stopAnimLoop();
  }, [stopAnimLoop]);

  // Live 5-minute Heart Regeneration Timer
  useEffect(() => {
    const syncHearts = () => {
      const now = Date.now();
      setEconomy((prev) => {
        const regened = applyHeartRegen(prev, now);
        if (regened !== prev) {
          saveEconomyState(regened);
        }
        setNextHeartSec(getNextHeartCountdownSec(regened, now));
        return regened;
      });
    };
    syncHearts();
    const timer = window.setInterval(syncHearts, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const updateEquippedBall = useCallback((ballId: BallTypeId) => {
    setSelectedBallId(ballId);
    setLoadout((prev) => {
      const next: EquippedLoadout = { ...prev, ballId };
      saveEquippedLoadout(next);
      return next;
    });
  }, []);

  const updateEquippedGear = useCallback((slot: GearSlotType, gearId: string | null) => {
    setLoadout((prev) => {
      const next: EquippedLoadout =
        slot === 'armSupporter'
          ? { ...prev, armSupporterId: gearId }
          : slot === 'glove'
          ? { ...prev, gloveId: gearId }
          : { ...prev, shoesId: gearId };
      saveEquippedLoadout(next);
      return next;
    });
  }, []);

  const handleUpgradeEquipment = useCallback(
    (category: EquipmentSlotType, id: string) => {
      const upgraded = upgradeEquipmentItem(inventory, category, id);
      if (!upgraded) return null;
      setInventory(upgraded.nextInventory);
      return {
        previousLevel: upgraded.previousLevel,
        newLevel: upgraded.newLevel,
        spentTickets: upgraded.spentTickets,
      };
    },
    [inventory]
  );

  const handleBuySilverChest = useCallback(() => {
    const nextEconomy = spendCurrencies(economy, 0, 50);
    if (!nextEconomy) return;
    setEconomy(nextEconomy);

    const { nextInventory, result } = openChestRoll(inventory, 'silver', 'STORE_RUBY');
    setInventory(nextInventory);
    setChestModal({
      chestId: 'silver',
      mode: 'OPEN_RESULT',
      result,
    });
  }, [economy, inventory]);

  const handleWatchAdForChest = useCallback((chestId: 'silver' | 'gold') => {
    setChestModal({
      chestId,
      mode: 'AD_WATCH',
      result: null,
      adRewardTitle:
        chestId === 'silver'
          ? 'SILVER CHEST SPONSORED REWARD'
          : 'GOLD CHEST SPONSORED REWARD',
    });
  }, []);

  const handleOpenPendingTournamentGoldChest = useCallback(() => {
    const opened = openPendingTournamentGoldChest(inventory);
    if (!opened) return;
    setInventory(opened.nextInventory);
    setChestModal({
      chestId: 'gold',
      mode: 'OPEN_RESULT',
      result: opened.result,
    });
  }, [inventory]);

  const handleEquipObtainedEntry = useCallback(
    (entry: UnifiedEquipmentEntry) => {
      if (entry.category === 'ball') {
        const nextBallId = entry.id as BallTypeId;
        updateEquippedBall(nextBallId);
        if (tournamentState && matchMode === 'TOURNAMENT') {
          const nextState: TournamentState = { ...tournamentState, ballId: nextBallId };
          saveTournamentState(nextState);
          setTournamentState(nextState);
        }
      } else {
        updateEquippedGear(entry.category, entry.id);
      }
    },
    [matchMode, tournamentState, updateEquippedBall, updateEquippedGear]
  );

  const handleEquipChestResult = useCallback(
    (res: ChestOpenResult) => {
      if (res.entry.category === 'ball') {
        const nextBallId = res.entry.id as BallTypeId;
        if (!isEquipmentOwned(inventory, 'ball', nextBallId)) return;
      }
      handleEquipObtainedEntry(res.entry);
    },
    [handleEquipObtainedEntry, inventory]
  );

  const openEquipmentScreen = useCallback((returnTo: GamePhase) => {
    setEquipmentReturnPhase(returnTo);
    setPhase('EQUIPMENT');
  }, []);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundFx.setMuted(next);
  };

  // Training Game Entry -> Check Heart availability, then Fighting-game Opponent Select
  const handleEnterTrainingSelect = () => {
    const regened = applyHeartRegen(economy);
    if (regened.hearts <= 0) {
      setHeartModalBlockedLabel('トレーニングゲーム');
      return;
    }
    stopAnimLoop();
    setLastMatchReward(null);
    setMatchMode('TRAINING');
    setPhase('TEAM_SELECT');
  };

  // After choosing Opponent Team in Training -> Carry saved formation/ball into Formation & Ball Check
  const handleOpponentConfirmed = (team: OpponentTeam) => {
    setMatchMode('TRAINING');
    setLastMatchReward(null);
    setSelectedOpponent(team);
    setRounds(createInitialRounds());
    setCurrentRound(1);

    const saved = loadTeamSetupFromStorage();
    if (saved) {
      const nextRoster = resolveTrainingRoster(saved.activePinIds, savedCustomPlayers);
      setTrainingPins(nextRoster);
      setPlayerPositions(
        saved.positions.every((pos) => nextRoster.some((p) => p.id === pos.pinId))
          ? saved.positions
          : createDefaultFormation(nextRoster)
      );
      updateEquippedBall(saved.ballId);
    } else {
      setTrainingPins(PLAYER_PINS);
      setPlayerPositions(createDefaultFormation(PLAYER_PINS));
    }

    const cpuSetup = chooseCpuFormation(team.pins, 1, [], team);
    setCpuPositions(cpuSetup.positions);
    setCpuStrategyName(cpuSetup.strategyName);
    setBallStartX(0);
    setSimState(null);
    simRef.current = null;
    recordedFramesRef.current = [];
    setCanReplayLastShot(false);
    setInspectedCpuPin(null);
    setHasPlayedMatchIntro(false);
    announcedTopRoundRef.current = 0;
    setTopInningBannerRound(null);
    setPhase('FORMATION');
  };

  // Create new Tournament save from Player Creator (consumes 1 Heart for the whole Tournament run)
  const handleCreateTournamentPlayer = (playerName: string, skinSource: PinProfile) => {
    const spent = consumeHeart(economy);
    if (!spent) {
      setHeartModalBlockedLabel('トーナメント大会');
      return;
    }
    setEconomy(spent);
    setNextHeartSec(getNextHeartCountdownSec(spent));

    const next = createInitialTournamentState(playerName, skinSource);
    next.ballId = loadout.ballId;
    saveTournamentState(next);
    setTournamentState(next);
    setPlayerPositions(next.positions);
    updateEquippedBall(next.ballId);
    setPhase('TOURNAMENT_BRACKET');
  };

  // Start a Tournament Match against selected opponent (unlocks Mid/Upper skins upon encounter)
  const handleSelectTournamentOpponent = (team: OpponentTeam) => {
    if (!tournamentState) return;
    stopAnimLoop();
    setMatchMode('TOURNAMENT');

    if (tournamentState.isEliminated) {
      const revived: TournamentState = { ...tournamentState, isEliminated: false };
      saveTournamentState(revived);
      setTournamentState(revived);
    }

    const nextUnlocked = unlockTournamentTeamId(team.id);
    setUnlockedTeamIds(nextUnlocked);

    setSelectedOpponent(team);
    setRounds(createInitialRounds());
    setCurrentRound(1);
    setPlayerPositions(tournamentState.positions);
    setSelectedBallId(tournamentState.ballId);

    const cpuSetup = chooseCpuFormation(team.pins, 1, [], team);
    setCpuPositions(cpuSetup.positions);
    setCpuStrategyName(cpuSetup.strategyName);
    setBallStartX(0);
    setSimState(null);
    simRef.current = null;
    recordedFramesRef.current = [];
    setCanReplayLastShot(false);
    setInspectedCpuPin(null);
    setHasPlayedMatchIntro(false);
    announcedTopRoundRef.current = 0;
    setTopInningBannerRound(null);
    setPhase('FORMATION');
  };

  // Swap a starter pin (slots 2..10) with a recruited bench pin inside Tournament Mode
  const handleSwapTournamentBenchPin = (activePinId: string, benchPinId: string) => {
    if (!tournamentState) return;
    if (activePinId === tournamentState.customPin.id) return;
    const activeIdx = tournamentState.activePins.findIndex((p) => p.id === activePinId);
    const benchIdx = tournamentState.benchPins.findIndex((p) => p.id === benchPinId);
    if (activeIdx < 0 || benchIdx < 0) return;

    const outgoingStarter = tournamentState.activePins[activeIdx];
    const incomingBench = tournamentState.benchPins[benchIdx];

    const updatedActive = [...tournamentState.activePins];
    updatedActive[activeIdx] = {
      ...incomingBench,
      number: outgoingStarter.number,
    };

    const updatedBench = [...tournamentState.benchPins];
    updatedBench[benchIdx] = outgoingStarter;

    const updatedPositions = tournamentState.positions.map((pos) =>
      pos.pinId === activePinId ? { ...pos, pinId: incomingBench.id } : pos
    );

    const nextState: TournamentState = {
      ...tournamentState,
      activePins: updatedActive,
      benchPins: updatedBench,
      positions: updatedPositions,
    };
    saveTournamentState(nextState);
    setTournamentState(nextState);
    setPlayerPositions(updatedPositions);
  };

  // Swap a starter pin (slots 1..10) with a saved custom player or benched MY TEAM pin in HUB / Training
  const handleSwapTrainingBenchPin = (activePinId: string, benchPinId: string) => {
    const activeIdx = trainingPins.findIndex((p) => p.id === activePinId);
    const pool = [...PLAYER_PINS, ...savedCustomPlayers.map((s) => s.pin)];
    const incomingBench = pool.find((p) => p.id === benchPinId);
    if (activeIdx < 0 || !incomingBench) return;

    const outgoingStarter = trainingPins[activeIdx];
    const updatedActive = [...trainingPins];
    updatedActive[activeIdx] = {
      ...incomingBench,
      number: outgoingStarter.number,
    };

    const updatedPositions = playerPositions.map((pos) =>
      pos.pinId === activePinId ? { ...pos, pinId: incomingBench.id } : pos
    );

    setTrainingPins(updatedActive);
    setPlayerPositions(updatedPositions);
  };

  const handleRestoreTrainingSavedSetup = (saved: SavedTeamSetup) => {
    const nextRoster = resolveTrainingRoster(saved.activePinIds, savedCustomPlayers);
    setTrainingPins(nextRoster);
    setPlayerPositions(
      saved.positions.every((pos) => nextRoster.some((p) => p.id === pos.pinId))
        ? saved.positions
        : createDefaultFormation(nextRoster)
    );
    updateEquippedBall(saved.ballId);
  };

  const handleSavedPlayersChanged = (nextSaved: SavedCustomPlayer[]) => {
    setSavedCustomPlayers(nextSaved);
    const nextRoster = resolveTrainingRoster(
      trainingPins.map((p) => p.id),
      nextSaved
    );
    setTrainingPins(nextRoster);
    setPlayerPositions((prev) =>
      prev.map((pos, idx) =>
        nextRoster.some((p) => p.id === pos.pinId)
          ? pos
          : { ...pos, pinId: nextRoster[idx]?.id ?? pos.pinId }
      )
    );
  };

  const handleUpdateTournamentSetup = (nextPositions: PinPosition[], nextBallId: BallTypeId) => {
    setPlayerPositions(nextPositions);
    updateEquippedBall(nextBallId);
    if (tournamentState) {
      const nextState: TournamentState = {
        ...tournamentState,
        positions: nextPositions,
        ballId: nextBallId,
      };
      saveTournamentState(nextState);
      setTournamentState(nextState);
    }
  };

  const handleConfirmMatchFormation = () => {
    setBallStartX(0);
    setSimState(null);
    simRef.current = null;
    setInspectedCpuPin(null);
    if (matchMode === 'TOURNAMENT') {
      if (tournamentState) {
        const synced: TournamentState = {
          ...tournamentState,
          positions: playerPositions,
          ballId: selectedBallId,
        };
        saveTournamentState(synced);
        setTournamentState(synced);
      }
      if (!hasPlayedMatchIntro) {
        setSelectedStageId('wood_classic');
        setHasPlayedMatchIntro(true);
        setPhase('MATCH_INTRO');
      } else {
        setPhase('PLAYER_AIM');
      }
      return;
    }

    if (!hasPlayedMatchIntro) {
      setPhase('STAGE_SELECT');
    } else {
      setPhase('PLAYER_AIM');
    }
  };

  const handleStageConfirmed = (stageId: ArenaStageId) => {
    const spent = consumeHeart(economy);
    if (!spent) {
      setHeartModalBlockedLabel('トレーニングゲーム');
      return;
    }
    setEconomy(spent);
    setNextHeartSec(getNextHeartCountdownSec(spent));

    setSelectedStageId(stageId);
    setHasPlayedMatchIntro(true);
    setPhase('MATCH_INTRO');
  };

  const handleBroadcastComplete = useCallback(() => {
    setPhase('PLAYER_AIM');
  }, []);

  const enterShotResult = useCallback(
    (attacker: TeamSide, knockedCount: number) => {
      stopReplayLoop();
      const frames = recordedFramesRef.current;
      if (frames.length > 0) {
        setSimState(frames[frames.length - 1]);
      }
      if (knockedCount >= 8) {
        soundFx.playBigKnockCelebration(knockedCount);
      }
      setPhase(attacker === 'PLAYER' ? 'PLAYER_SHOT_RESULT' : 'CPU_SHOT_RESULT');
    },
    [stopReplayLoop]
  );

  const startReplaySequence = useCallback(
    (attacker: TeamSide, knockedCount: number, mode: 'hype' | 'comical' = 'hype') => {
      const frames = recordedFramesRef.current;
      if (frames.length < 4) {
        enterShotResult(attacker, knockedCount);
        return;
      }

      stopReplayLoop();
      const isComical = mode === 'comical';
      setReplayMode(mode);
      setReplayAttacker(attacker);
      setReplayKnockedLive(0);
      setReplayShowBumper(!isComical);
      setPhase(attacker === 'PLAYER' ? 'PLAYER_REPLAY' : 'CPU_REPLAY');

      if (isComical) {
        soundFx.playComicalReplayCue();
      } else {
        soundFx.playReplayTransition();
        replayBumperTimerRef.current = window.setTimeout(() => {
          setReplayShowBumper(false);
        }, 460);
      }

      const firstHitIdx = Math.max(
        0,
        frames.findIndex((f) => f.pinsHitInShot.size > 0)
      );

      // Compute tight focal center on knocked pins (comical zooms closer onto fallen/colliding pins)
      const finalFrame = frames[frames.length - 1];
      const knockedPins = finalFrame.pins.filter((p) => p.knocked);
      const struckPins =
        isComical && knockedPins.length > 0
          ? knockedPins
          : finalFrame.pins.filter(
              (p) => p.knocked || finalFrame.pinsHitInShot.has(p.profile.id)
            );
      const avgImpactX =
        struckPins.length > 0
          ? struckPins.reduce((acc, p) => acc + p.x, 0) / struckPins.length
          : 0;
      const avgImpactY =
        struckPins.length > 0
          ? struckPins.reduce((acc, p) => acc + p.y, 0) / struckPins.length
          : 58;
      const targetFocusX = isComical
        ? clamp(avgImpactX * 0.72, -34, 34)
        : clamp(avgImpactX * 0.45, -22, 22);
      const targetFocusY = isComical
        ? clamp(avgImpactY - 4, 28, 92)
        : 58;

      const findPinImpactClip = () => {
        if (knockedCount < 8) return null;
        const finalKnockedIds = new Set(
          finalFrame.pins.filter((p) => p.knocked).map((p) => p.profile.id)
        );
        if (finalKnockedIds.size === 0) return null;

        let chosenIdx = -1;
        let chosenPin: SimulationState['pins'][number] | null = null;

        const pickClosest = (candidates: SimulationState['pins'], f: SimulationState) => {
          let best = candidates[0];
          let bestDist = Infinity;
          for (const c of candidates) {
            const d = Math.hypot(c.x - f.ball.x, c.y - f.ball.y);
            if (d < bestDist) {
              bestDist = d;
              best = c;
            }
          }
          return best;
        };

        // Pass 1: exact frame where the ball directly hits and knocks a pin
        for (let i = 0; i < frames.length; i++) {
          const f = frames[i];
          const hits = f.pins.filter(
            (p) => finalKnockedIds.has(p.profile.id) && f.pinsHitInShot.has(p.profile.id) && p.knocked
          );
          if (hits.length > 0) {
            chosenIdx = i;
            chosenPin = pickClosest(hits, f);
            break;
          }
        }

        // Pass 2: earliest frame of direct ball contact with a knocked pin
        if (chosenIdx < 0 || !chosenPin) {
          for (let i = 0; i < frames.length; i++) {
            const f = frames[i];
            const hits = f.pins.filter(
              (p) => finalKnockedIds.has(p.profile.id) && f.pinsHitInShot.has(p.profile.id)
            );
            if (hits.length > 0) {
              chosenIdx = i;
              chosenPin = pickClosest(hits, f);
              break;
            }
          }
        }

        // Pass 3: fallback to earliest knocked pin
        if (chosenIdx < 0 || !chosenPin) {
          for (let i = 0; i < frames.length; i++) {
            const f = frames[i];
            const hits = f.pins.filter((p) => finalKnockedIds.has(p.profile.id) && p.knocked);
            if (hits.length > 0) {
              chosenIdx = i;
              chosenPin = pickClosest(hits, f);
              break;
            }
          }
        }

        if (chosenIdx < 0 || !chosenPin) return null;

        const hitElapsed = frames[chosenIdx].elapsed;
        const clipStartElapsed = Math.max(frames[0].elapsed, hitElapsed - 0.09);
        const clipEndElapsed = Math.min(finalFrame.elapsed, hitElapsed + 0.23);

        let startIdx = chosenIdx;
        while (startIdx > 0 && frames[startIdx - 1].elapsed >= clipStartElapsed) {
          startIdx--;
        }
        startIdx = Math.min(startIdx, Math.max(0, chosenIdx - 4));

        let endIdx = chosenIdx;
        while (endIdx < frames.length - 1 && frames[endIdx + 1].elapsed <= clipEndElapsed) {
          endIdx++;
        }
        endIdx = Math.max(endIdx, Math.min(frames.length - 1, chosenIdx + 6));

        if (endIdx <= startIdx) return null;

        return {
          targetPinId: chosenPin.profile.id,
          targetPinNumber: chosenPin.profile.number,
          targetPinName: chosenPin.profile.name,
          hitIdx: chosenIdx,
          startIdx,
          endIdx,
          hitElapsed,
          clipStartElapsed: frames[startIdx].elapsed,
          clipEndElapsed: frames[endIdx].elapsed,
        };
      };

      const pinImpactClip = !isComical ? findPinImpactClip() : null;

      const interpolateSimFrame = (
        a: SimulationState,
        b: SimulationState,
        t: number
      ): SimulationState => {
        if (t <= 0.001) return a;
        if (t >= 0.999) return b;
        const lerp = (v0: number, v1: number) => v0 + (v1 - v0) * t;
        const ballX = lerp(a.ball.x, b.ball.x);
        const ballY = lerp(a.ball.y, b.ball.y);
        return {
          ...a,
          elapsed: lerp(a.elapsed, b.elapsed),
          ball: {
            ...a.ball,
            x: ballX,
            y: ballY,
            vx: lerp(a.ball.vx, b.ball.vx),
            vy: lerp(a.ball.vy, b.ball.vy),
            rotation: lerp(a.ball.rotation, b.ball.rotation),
            trail: a.ball.trail ? [...a.ball.trail, { x: ballX, y: ballY }] : a.ball.trail,
          },
          pins: a.pins.map((pa, idx) => {
            const pb = b.pins[idx] ?? pa;
            const becameKnocked = !pa.knocked && pb.knocked;
            return {
              ...pa,
              x: lerp(pa.x, pb.x),
              y: lerp(pa.y, pb.y),
              vx: lerp(pa.vx, pb.vx),
              vy: lerp(pa.vy, pb.vy),
              knocked: becameKnocked ? t > 0.12 : pa.knocked || pb.knocked,
              fallProgress: lerp(pa.fallProgress, pb.fallProgress),
              fallAngle: becameKnocked ? pb.fallAngle : t < 0.5 ? pa.fallAngle : pb.fallAngle,
              hitFlash: lerp(pa.hitFlash, pb.hitFlash),
            };
          }),
          sparks: t < 0.5 ? a.sparks : b.sparks,
        };
      };

      const startPinImpactAngle = (clip: NonNullable<typeof pinImpactClip>) => {
        setReplayMode('pin_impact');
        setReplayTargetPin({ number: clip.targetPinNumber, name: clip.targetPinName });
        setReplayShowBumper(true);
        soundFx.playReplayAngleCut();
        if (replayBumperTimerRef.current !== null) {
          window.clearTimeout(replayBumperTimerRef.current);
        }
        replayBumperTimerRef.current = window.setTimeout(() => {
          setReplayShowBumper(false);
        }, 340);

        const impactFrame = frames[clip.hitIdx];
        const impactPin =
          impactFrame.pins.find((p) => p.profile.id === clip.targetPinId) ?? impactFrame.pins[0];
        const anchorX = impactPin.x;
        const anchorY = impactPin.y;
        // Position side-line telephoto camera so the ball sweeps cleanly across screen into the pin
        const sideSign = impactFrame.ball.x <= anchorX ? 1 : -1;
        const sideYaw = sideSign * 1.36;
        const tiltRad = sideSign * -0.052;

        let simTime = clip.clipStartElapsed;
        let frameCursor = clip.startIdx;
        let cutFlash = 1.0;
        let impactShake = 0;
        let impactSfxPlayed = false;
        let impactHold = 0;
        let lastImpactTs = performance.now();

        const pinImpactTick = (now: number) => {
          const dt = Math.min(0.05, Math.max(0.008, (now - lastImpactTs) / 1000));
          lastImpactTs = now;

          cutFlash = Math.max(0, cutFlash - dt * 6.5);

          const isPreApproach = simTime < clip.hitElapsed - 0.025;
          const isImpactSlowMo =
            simTime >= clip.hitElapsed - 0.025 && simTime <= clip.hitElapsed + 0.13;
          const slowRate = isPreApproach ? 0.22 : isImpactSlowMo ? 0.075 : 0.15;

          if (simTime < clip.clipEndElapsed) {
            simTime = Math.min(clip.clipEndElapsed, simTime + dt * slowRate);
          } else {
            impactHold += dt;
            if (impactHold >= 0.26) {
              enterShotResult(attacker, knockedCount);
              return;
            }
          }

          while (frameCursor < clip.endIdx && frames[frameCursor + 1].elapsed <= simTime) {
            frameCursor++;
          }
          const frameA = frames[frameCursor];
          const frameB = frames[Math.min(clip.endIdx, frameCursor + 1)];
          const span = Math.max(0.0001, frameB.elapsed - frameA.elapsed);
          const alpha = frameB === frameA ? 0 : clamp((simTime - frameA.elapsed) / span, 0, 1);
          const frame = interpolateSimFrame(frameA, frameB, alpha);

          const targetPin =
            frame.pins.find((p) => p.profile.id === clip.targetPinId) ?? frame.pins[0];

          if (simTime >= clip.hitElapsed && !impactSfxPlayed) {
            impactSfxPlayed = true;
            impactShake = 0.85;
            soundFx.playPinHit(0.95, false);
            const replayBallId = frame.ball.profile.id;
            if (replayBallId === 'energy' || replayBallId === 'blue' || replayBallId === 'weakblue') {
              soundFx.playEnergyImpact(replayBallId === 'weakblue' ? 0.56 : 0.88);
            } else if (replayBallId === 'tekyu') {
              soundFx.playIronExplosion(0.92);
            }
          } else {
            impactShake = Math.max(0, impactShake - dt * 3.8);
          }

          const preWeight = clamp((clip.hitElapsed - simTime) / 0.09, 0, 1) * 0.18;
          const focusX = targetPin.x + (frame.ball.x - targetPin.x) * preWeight;
          const focusY = targetPin.y + (frame.ball.y - targetPin.y) * preWeight;
          const totalProg = clamp(
            (simTime - clip.clipStartElapsed) /
              Math.max(0.01, clip.clipEndElapsed - clip.clipStartElapsed),
            0,
            1
          );
          const zoom = 1.08 + Math.sin(Math.min(1, totalProg * 1.15) * (Math.PI * 0.5)) * 0.18;

          setSimState(frame);
          setReplayCamera({
            active: true,
            mode: 'pin_impact',
            zoom,
            focusX,
            focusY,
            focusLiftScale: 10.5,
            shake: impactShake,
            slowMo: simTime >= clip.hitElapsed - 0.025 && simTime <= clip.hitElapsed + 0.18,
            cutFlash,
            anchorX,
            anchorY,
            sideYaw,
            tiltRad,
          });

          replayRafRef.current = requestAnimationFrame(pinImpactTick);
        };

        replayRafRef.current = requestAnimationFrame(pinImpactTick);
      };

      let cursor = 0;
      let prevKnocked = 0;
      let shakeVal = 0;
      let holdElapsed = 0;
      let lastTs = performance.now();

      const replayTick = (now: number) => {
        const dt = Math.min(0.05, Math.max(0.008, (now - lastTs) / 1000));
        lastTs = now;

        const impactEndOffset = isComical ? 30 : 52;
        const isNearImpact =
          cursor >= Math.max(0, firstHitIdx - 4) && cursor <= firstHitIdx + impactEndOffset;
        const speedMultiplier = isComical
          ? cursor < Math.max(0, firstHitIdx - 3)
            ? 1.0
            : isNearImpact
            ? 0.48
            : 0.85
          : cursor < Math.max(0, firstHitIdx - 4)
          ? 0.85
          : isNearImpact
          ? 0.36
          : 0.65;

        if (cursor < frames.length - 1) {
          cursor = Math.min(frames.length - 1, cursor + (dt / 0.0166) * speedMultiplier);
        } else {
          holdElapsed += dt;
          const endHoldTarget = isComical ? 0.24 : pinImpactClip ? 0.22 : 0.42;
          if (holdElapsed >= endHoldTarget) {
            if (pinImpactClip) {
              startPinImpactAngle(pinImpactClip);
            } else {
              enterShotResult(attacker, knockedCount);
            }
            return;
          }
        }

        const idx = Math.min(frames.length - 1, Math.floor(cursor));
        const frame = frames[idx];
        const knockedNow = frame.pins.filter((p) => p.knocked).length;

        if (knockedNow > prevKnocked) {
          prevKnocked = knockedNow;
          setReplayKnockedLive(knockedNow);
          shakeVal = isComical ? 0.8 : 1.0;
          if (isComical) {
            soundFx.playComicalBonk();
          } else {
            soundFx.playPinHit(0.7, false);
          }
          const replayBallId = frame.ball.profile.id;
          if (replayBallId === 'energy' || replayBallId === 'blue' || replayBallId === 'weakblue') {
            soundFx.playEnergyImpact(replayBallId === 'weakblue' ? 0.56 : 0.85);
          } else if (replayBallId === 'tekyu') {
            soundFx.playIronExplosion(0.85);
          }
        } else {
          shakeVal = Math.max(0, shakeVal - dt * (isComical ? 4.5 : 3.6));
        }

        const impactBlend = clamp((cursor - Math.max(0, firstHitIdx - 8)) / 14, 0, 1);
        const ballFocusX = clamp(frame.ball.x * (isComical ? 0.65 : 0.42), -34, 34);
        const focusX = ballFocusX + (targetFocusX - ballFocusX) * impactBlend;
        const rawBallFocusY = clamp(frame.ball.y * 0.48 + 26, 52, 98);
        const focusY = rawBallFocusY + (targetFocusY - rawBallFocusY) * impactBlend;

        const zoomPeak = isComical
          ? isNearImpact
            ? 2.62
            : cursor < firstHitIdx
            ? 2.24
            : 2.45
          : isNearImpact
          ? 2.16
          : cursor < firstHitIdx
          ? 1.84
          : 1.94;

        setSimState(frame);
        setReplayCamera({
          active: true,
          mode,
          zoom: zoomPeak,
          focusX,
          focusY,
          shake: shakeVal,
          slowMo: isNearImpact,
        });

        replayRafRef.current = requestAnimationFrame(replayTick);
      };

      replayRafRef.current = requestAnimationFrame(replayTick);
    },
    [enterShotResult, stopReplayLoop]
  );

  const runShotSimulation = useCallback(
    (
      defendingPins: PinProfile[],
      defendingPositions: PinPosition[],
      shot: ShotInput,
      attacker: TeamSide
    ) => {
      stopAnimLoop();
      setCanReplayLastShot(false);
      const initial = createSimulationState(defendingPins, defendingPositions, shot);
      simRef.current = initial;
      const rawFrames: SimulationState[] = [cloneSimFrame(initial)];
      recordedFramesRef.current = [];
      setSimState({ ...initial });
      setPhase(attacker === 'PLAYER' ? 'PLAYER_ROLLING' : 'CPU_ROLLING');
      lastFrameTimeRef.current = performance.now();

      const tick = (now: number) => {
        const currentSim = simRef.current;
        if (!currentSim) return;

        const dt = Math.min(0.033, Math.max(0.008, (now - lastFrameTimeRef.current) / 1000));
        lastFrameTimeRef.current = now;

        stepPhysics(currentSim, dt, {
          onPinHit: (intensity, isStable) => {
            soundFx.playPinHit(intensity, isStable);
            if (shot.ballId === 'energy' || shot.ballId === 'blue' || shot.ballId === 'weakblue') {
              soundFx.playEnergyImpact(shot.ballId === 'weakblue' ? intensity * 0.65 : intensity);
            } else if (shot.ballId === 'tekyu') {
              soundFx.playIronExplosion(intensity);
            }
          },
        });

        rawFrames.push(cloneSimFrame(currentSim));
        setSimState({ ...currentSim });

        if (!currentSim.settled) {
          rafRef.current = requestAnimationFrame(tick);
        } else {
          rafRef.current = null;
          const knockedCount = currentSim.pins.filter((p) => p.knocked).length;
          setLastShotKnocked(knockedCount);

          const isHypeReplay = knockedCount >= 8;
          const isComicalReplay = knockedCount >= 4 && knockedCount <= 7;

          if (isComicalReplay) {
            // Trim closely around ball-pin impact for snappy comical close-up
            const firstContactIdx = rawFrames.findIndex((f) => f.pinsHitInShot.size > 0);
            const enterDeckIdx = rawFrames.findIndex((f) => f.ball.y <= 130);
            const anchorIdx = firstContactIdx >= 0 ? firstContactIdx : Math.max(0, enterDeckIdx);
            const trimStart = Math.max(0, anchorIdx - 9);
            const trimEnd = Math.min(rawFrames.length, anchorIdx + 62);
            recordedFramesRef.current = rawFrames.slice(trimStart, trimEnd);
          } else {
            const enterDeckIdx = rawFrames.findIndex(
              (f) => f.ball.y <= 156 || f.pinsHitInShot.size > 0
            );
            const trimStart = enterDeckIdx > 4 ? enterDeckIdx - 4 : 0;
            recordedFramesRef.current = rawFrames.slice(trimStart);
          }

          setCanReplayLastShot(isHypeReplay && recordedFramesRef.current.length >= 4);

          if (attacker === 'PLAYER') {
            setRounds((prev) =>
              prev.map((r) =>
                r.round === currentRound
                  ? { ...r, playerAttackKnocked: knockedCount }
                  : r
              )
            );
          } else {
            setRounds((prev) =>
              prev.map((r) => {
                if (r.round !== currentRound) return r;
                const pScore = r.playerAttackKnocked ?? 0;
                const cScore = knockedCount;
                const winner: RoundWinner =
                  pScore > cScore ? 'PLAYER' : cScore > pScore ? 'CPU' : 'DRAW';
                return { ...r, cpuAttackKnocked: cScore, winner };
              })
            );
          }

          if (isHypeReplay && recordedFramesRef.current.length >= 4) {
            startReplaySequence(attacker, knockedCount, 'hype');
          } else if (isComicalReplay && recordedFramesRef.current.length >= 4) {
            startReplaySequence(attacker, knockedCount, 'comical');
          } else {
            enterShotResult(attacker, knockedCount);
          }
        }
      };

      rafRef.current = requestAnimationFrame(tick);
    },
    [currentRound, enterShotResult, startReplaySequence, stopAnimLoop]
  );

  const handlePlayerLaunchShot = (shot: ShotInput) => {
    setInspectedCpuPin(null);
    runShotSimulation(selectedOpponent.pins, cpuPositions, shot, 'PLAYER');
  };

  const handleProceedToCpuTurn = () => {
    soundFx.playTap();
    stopReplayLoop();
    recordedFramesRef.current = [];
    setCanReplayLastShot(false);
    setSimState(null);
    simRef.current = null;
    setPhase('CPU_THINKING');
  };

  useEffect(() => {
    if (phase !== 'PLAYER_AIM') {
      setTopInningBannerRound(null);
      return;
    }
    if (announcedTopRoundRef.current === currentRound) return;

    announcedTopRoundRef.current = currentRound;
    setTopInningBannerRound(currentRound);
    soundFx.playInningCutIn(true);

    const timer = window.setTimeout(() => {
      setTopInningBannerRound(null);
    }, 1350);

    return () => window.clearTimeout(timer);
  }, [phase, currentRound]);

  useEffect(() => {
    if (phase !== 'CPU_THINKING') return;
    soundFx.playInningCutIn(false);
    const timer = window.setTimeout(() => {
      const cpuShot = computeCpuShot(activePlayerPins, playerPositions, currentRound, selectedOpponent);
      soundFx.playRollRelease(cpuShot.power);
      runShotSimulation(activePlayerPins, playerPositions, cpuShot, 'CPU');
    }, 1450);

    return () => window.clearTimeout(timer);
  }, [phase, activePlayerPins, playerPositions, currentRound, selectedOpponent, runShotSimulation]);

  const handleFinishRoundTurn = () => {
    const rec = rounds.find((r) => r.round === currentRound);
    if (rec?.winner === 'PLAYER') soundFx.playRoundResult('WIN');
    else if (rec?.winner === 'CPU') soundFx.playRoundResult('LOSE');
    else soundFx.playRoundResult('DRAW');

    const isMatchDecided =
      playerWins >= 3 ||
      cpuWins >= 3 ||
      (currentRound >= 5 && (matchOutcome.winner !== 'DRAW' || matchMode !== 'TOURNAMENT'));

    if (isMatchDecided) {
      const reward = calculateMatchReward(
        matchMode,
        tournamentState?.currentMatch ?? 1,
        playerWins,
        cpuWins,
        draws,
        matchOutcome.winner
      );
      setLastMatchReward(reward);
      setEconomy((prev) => addCurrencies(prev, reward.coins, reward.rubies));

      // Grant Tournament Championship Gold Chest strictly once per Final victory (ad-free)
      if (
        matchMode === 'TOURNAMENT' &&
        matchOutcome.winner === 'PLAYER' &&
        tournamentState &&
        tournamentState.currentMatch === 5 &&
        !tournamentState.championChestGranted
      ) {
        setInventory((prev) => addPendingTournamentGoldChest(prev, 1));
        const championed: TournamentState = {
          ...tournamentState,
          isChampion: true,
          championChestGranted: true,
          isEliminated: false,
        };
        saveTournamentState(championed);
        setTournamentState(championed);
      }

      setPhase('MATCH_END');
    } else {
      setPhase('ROUND_SUMMARY');
    }
  };

  useEffect(() => {
    if (
      phase === 'MATCH_END' &&
      matchMode === 'TOURNAMENT' &&
      matchOutcome.winner !== 'PLAYER' &&
      tournamentState &&
      !tournamentState.isEliminated
    ) {
      const eliminatedState: TournamentState = {
        ...tournamentState,
        isEliminated: true,
      };
      saveTournamentState(eliminatedState);
      setTournamentState(eliminatedState);
    }
  }, [phase, matchMode, matchOutcome.winner, tournamentState]);

  const advanceToNextRound = (editFormationFirst: boolean) => {
    soundFx.playTap();
    const nextRound = currentRound + 1;
    setRounds((prev) =>
      prev.some((r) => r.round === nextRound)
        ? prev
        : [
            ...prev,
            {
              round: nextRound,
              playerAttackKnocked: null,
              cpuAttackKnocked: null,
              winner: null,
            },
          ]
    );
    setCurrentRound(nextRound);
    const completedHistory = rounds.filter((r) => r.round <= currentRound);
    const nextCpu = chooseCpuFormation(selectedOpponent.pins, nextRound, completedHistory, selectedOpponent);
    setCpuPositions(nextCpu.positions);
    setCpuStrategyName(nextCpu.strategyName);
    stopReplayLoop();
    recordedFramesRef.current = [];
    setCanReplayLastShot(false);
    setSimState(null);
    simRef.current = null;
    setBallStartX(0);
    setInspectedCpuPin(null);
    setPhase(editFormationFirst ? 'FORMATION' : 'PLAYER_AIM');
  };

  return (
    <>
      {phase === 'START' && <StartScreen onStart={() => setPhase('TITLE')} />}

      {phase === 'TITLE' && (
        <TitleScreen
          economy={economy}
          nextHeartSec={nextHeartSec}
          onStartTraining={handleEnterTrainingSelect}
          onOpenTournament={() => setPhase('TOURNAMENT')}
          onOpenEquipment={() => openEquipmentScreen('TITLE')}
          onOpenStore={() => setPhase('STORE')}
          onOpenFormationHub={() => {
            const saved = loadTeamSetupFromStorage();
            const nextRoster = resolveTrainingRoster(saved?.activePinIds, savedCustomPlayers);
            setTrainingPins(nextRoster);
            if (saved && saved.positions.every((pos) => nextRoster.some((p) => p.id === pos.pinId))) {
              setPlayerPositions(saved.positions);
              updateEquippedBall(saved.ballId);
            }
            setPhase('FORMATION_HUB');
          }}
          onOpenDirectory={() => setPhase('DIRECTORY')}
          onOpenHeartRecovery={() => setHeartModalBlockedLabel(null)}
          onOpenRules={() => setRulesOpen(true)}
        />
      )}

      {phase === 'EQUIPMENT' && (
        <EquipmentScreen
          loadout={loadout}
          inventory={inventory}
          economy={economy}
          nextHeartSec={nextHeartSec}
          onSelectBall={(ballId) => {
            updateEquippedBall(ballId);
            if (
              tournamentState &&
              (matchMode === 'TOURNAMENT' || equipmentReturnPhase === 'TOURNAMENT_FORMATION')
            ) {
              const nextState: TournamentState = { ...tournamentState, ballId };
              saveTournamentState(nextState);
              setTournamentState(nextState);
            }
          }}
          onSelectGear={updateEquippedGear}
          onUpgradeEquipment={handleUpgradeEquipment}
          onOpenHeartRecovery={() => setHeartModalBlockedLabel(null)}
          onBack={() => setPhase(equipmentReturnPhase)}
        />
      )}

      {phase === 'STORE' && (
        <StoreScreen
          economy={economy}
          inventory={inventory}
          dailyStore={dailyStore}
          dailyOffers={dailyOffers}
          nextHeartSec={nextHeartSec}
          onClaimStoreFreeRubies={() => {
            const res = claimStoreFreeRubies(economy, dailyStore);
            if (!res) return false;
            setEconomy(res.nextEconomy);
            setDailyStore(res.nextDailyStore);
            return true;
          }}
          onBuyUpgradeTicket={() => {
            const res = buyStoreUpgradeTicket(economy, inventory);
            if (!res) return false;
            setEconomy(res.nextEconomy);
            setInventory(res.nextInventory);
            return true;
          }}
          onBuyDailyOffer={(entry) => {
            const res = buyDailyRandomOffer(economy, inventory, dailyStore, entry);
            if (!res) return null;
            setEconomy(res.nextEconomy);
            setInventory(res.nextInventory);
            setDailyStore(res.nextDailyStore);
            return {
              isDuplicate: res.isDuplicate,
              ticketsAwarded: res.ticketsAwarded,
            };
          }}
          onRefillHeartsByRuby={() => {
            const next = refillHeartsByRuby(economy);
            if (!next) return false;
            setEconomy(next);
            setNextHeartSec(0);
            return true;
          }}
          onOpenHeartRecovery={() => setHeartModalBlockedLabel(null)}
          onBuySilverChest={handleBuySilverChest}
          onWatchAdForChest={handleWatchAdForChest}
          onOpenGoldChestWithKey={handleOpenPendingTournamentGoldChest}
          onBack={() => setPhase('TITLE')}
        />
      )}

      {phase === 'TOURNAMENT' && (
        <TournamentScreen
          onBack={() => setPhase('TITLE')}
          onProceedToTournament={() => setPhase('TOURNAMENT_CEREMONY')}
        />
      )}

      {phase === 'TOURNAMENT_CEREMONY' && (
        <TournamentCeremonyTitle
          savedTournament={
            tournamentState && !tournamentState.isEliminated ? tournamentState : null
          }
          onStartNew={() => {
            const regened = applyHeartRegen(economy);
            if (regened.hearts <= 0) {
              setHeartModalBlockedLabel('トーナメント大会');
              return;
            }
            setPhase('TOURNAMENT_CREATE');
          }}
          onContinue={() => {
            if (!tournamentState) return;
            setMatchMode('TOURNAMENT');
            setPlayerPositions(tournamentState.positions);
            updateEquippedBall(tournamentState.ballId);
            if (tournamentState.pendingDraftTeamId && tournamentState.upgradePoints > 0) {
              const pendingTeam = RIVAL_TEAMS.find(
                (t) => t.id === tournamentState.pendingDraftTeamId
              );
              if (pendingTeam) {
                setSelectedOpponent(pendingTeam);
                setPhase('TOURNAMENT_REWARD');
                return;
              }
            }
            setPhase('TOURNAMENT_BRACKET');
          }}
          onBack={() => setPhase('TOURNAMENT')}
        />
      )}

      {phase === 'TOURNAMENT_CREATE' && (
        <TournamentPlayerCreator
          unlockedTeamIds={unlockedTeamIds}
          onConfirm={handleCreateTournamentPlayer}
          onBack={() => setPhase('TOURNAMENT_CEREMONY')}
        />
      )}

      {phase === 'TOURNAMENT_BRACKET' && tournamentState && (
        <TournamentBracketScreen
          tournament={tournamentState}
          pendingTournamentGoldChests={inventory.pendingTournamentGoldChests}
          onSelectOpponent={handleSelectTournamentOpponent}
          onOpenFormation={() => {
            setPlayerPositions(tournamentState.positions);
            updateEquippedBall(tournamentState.ballId);
            setPhase('TOURNAMENT_FORMATION');
          }}
          onOpenPendingGoldChest={handleOpenPendingTournamentGoldChest}
          onRestartTournament={() => {
            const regened = applyHeartRegen(economy);
            if (regened.hearts <= 0) {
              setHeartModalBlockedLabel('トーナメント大会');
              return;
            }
            clearTournamentState();
            setTournamentState(null);
            setPhase('TOURNAMENT_CREATE');
          }}
          onBackToTitle={() => {
            setMatchMode('TRAINING');
            setPhase('TITLE');
          }}
        />
      )}

      {phase === 'TOURNAMENT_FORMATION' && tournamentState && (
        <FormationEditor
          mode="HUB"
          pins={tournamentState.activePins}
          positions={tournamentState.positions}
          round={tournamentState.currentMatch}
          selectedBallId={tournamentState.ballId}
          benchPins={tournamentState.benchPins}
          protectedPinId={tournamentState.customPin.id}
          disableGlobalSave
          onSwapBenchPin={handleSwapTournamentBenchPin}
          onOpenEquipment={() => openEquipmentScreen('TOURNAMENT_FORMATION')}
          onChangePositions={(next) => handleUpdateTournamentSetup(next, tournamentState.ballId)}
          onConfirm={() => setPhase('TOURNAMENT_BRACKET')}
          onBack={() => setPhase('TOURNAMENT_BRACKET')}
        />
      )}

      {phase === 'TOURNAMENT_REWARD' && tournamentState && (
        <TournamentRewardScreen
          tournament={tournamentState}
          defeatedTeam={
            RIVAL_TEAMS.find((t) => t.id === tournamentState.pendingDraftTeamId) ??
            selectedOpponent
          }
          onConfirmRewards={({ nextCustomPin, recruitedPin }) => {
            const defeatedId = tournamentState.pendingDraftTeamId ?? selectedOpponent.id;
            const updatedActivePins = tournamentState.activePins.map((p) =>
              p.id === nextCustomPin.id ? { ...nextCustomPin, number: p.number } : p
            );
            const nextMatch = tournamentState.currentMatch + 1;
            const nextDefeated = tournamentState.defeatedTeamIds.includes(defeatedId)
              ? tournamentState.defeatedTeamIds
              : [...tournamentState.defeatedTeamIds, defeatedId];
            const nextCandidates =
              nextMatch <= 5 ? getCandidatesForMatch(nextMatch, nextDefeated) : [];
            const nextState: TournamentState = {
              ...tournamentState,
              customPin: nextCustomPin,
              activePins: updatedActivePins,
              benchPins: [...tournamentState.benchPins, recruitedPin],
              defeatedTeamIds: nextDefeated,
              roundCandidateIds: nextCandidates,
              upgradePoints: 0,
              pendingDraftTeamId: null,
              currentMatch: nextMatch,
              isEliminated: false,
              isChampion: nextMatch >= 6 ? true : tournamentState.isChampion,
              savedGraduatedPlayerId: tournamentState.savedGraduatedPlayerId ?? null,
              pinSaveDecisionMade: tournamentState.pinSaveDecisionMade ?? false,
            };
            saveTournamentState(nextState);
            setTournamentState(nextState);
            setPhase('TOURNAMENT_BRACKET');
            if (nextMatch >= 6 && !nextState.pinSaveDecisionMade) {
              setCustomPinSaveModal({
                customPin: nextCustomPin,
                achievedRound: 6,
                mode: 'POST_CHAMPION',
                source: 'CHAMPION_BRACKET',
              });
            }
          }}
        />
      )}

      {phase === 'DIRECTORY' && (
        <RosterDirectoryScreen
          unlockedTeamIds={unlockedTeamIds}
          onBack={() => setPhase('TITLE')}
          onSavedPlayersChanged={handleSavedPlayersChanged}
        />
      )}

      {phase === 'TEAM_SELECT' && (
        <OpponentSelectScreen
          initialTeamId={selectedOpponent.id}
          unlockedTeamIds={unlockedTeamIds}
          onConfirmTeam={handleOpponentConfirmed}
          onBack={() => setPhase('TITLE')}
        />
      )}

      {phase === 'FORMATION_HUB' && (
        <FormationEditor
          mode="HUB"
          pins={trainingPins}
          positions={playerPositions}
          round={1}
          selectedBallId={selectedBallId}
          benchPins={savedCustomPlayers.length > 0 ? trainingBenchPins : undefined}
          onSwapBenchPin={savedCustomPlayers.length > 0 ? handleSwapTrainingBenchPin : undefined}
          onRestoreSavedSetup={handleRestoreTrainingSavedSetup}
          onOpenEquipment={() => openEquipmentScreen('FORMATION_HUB')}
          onChangePositions={setPlayerPositions}
          onConfirm={() => setPhase('TITLE')}
          onBack={() => setPhase('TITLE')}
        />
      )}

      {phase === 'FORMATION' && (
        <FormationEditor
          mode="MATCH"
          pins={activePlayerPins}
          positions={playerPositions}
          round={currentRound}
          selectedBallId={selectedBallId}
          opponentTeam={selectedOpponent}
          benchPins={
            matchMode === 'TOURNAMENT'
              ? tournamentState?.benchPins
              : savedCustomPlayers.length > 0
              ? trainingBenchPins
              : undefined
          }
          protectedPinId={
            matchMode === 'TOURNAMENT' ? tournamentState?.customPin.id : undefined
          }
          disableGlobalSave={matchMode === 'TOURNAMENT'}
          onSwapBenchPin={
            matchMode === 'TOURNAMENT'
              ? handleSwapTournamentBenchPin
              : savedCustomPlayers.length > 0
              ? handleSwapTrainingBenchPin
              : undefined
          }
          onRestoreSavedSetup={
            matchMode === 'TRAINING' ? handleRestoreTrainingSavedSetup : undefined
          }
          onOpenEquipment={() => openEquipmentScreen('FORMATION')}
          onChangePositions={(next) =>
            matchMode === 'TOURNAMENT'
              ? handleUpdateTournamentSetup(next, selectedBallId)
              : setPlayerPositions(next)
          }
          onConfirm={handleConfirmMatchFormation}
          onBack={
            currentRound === 1
              ? () =>
                  setPhase(matchMode === 'TOURNAMENT' ? 'TOURNAMENT_BRACKET' : 'TEAM_SELECT')
              : undefined
          }
        />
      )}

      {phase === 'STAGE_SELECT' && (
        <StageSelectScreen
          initialStageId={selectedStageId}
          opponentTeam={selectedOpponent}
          onConfirmStage={handleStageConfirmed}
          onBack={() => setPhase('FORMATION')}
        />
      )}

      {phase === 'MATCH_INTRO' && (
        <MatchBroadcastIntro
          round={currentRound}
          tournamentMatchNumber={
            matchMode === 'TOURNAMENT' && tournamentState
              ? tournamentState.currentMatch
              : undefined
          }
          stage={activeStage}
          playerPins={activePlayerPins}
          playerPositions={playerPositions}
          selectedBallId={selectedBallId}
          opponentTeam={selectedOpponent}
          cpuPositions={cpuPositions}
          cpuStrategyName={cpuStrategyName}
          onComplete={handleBroadcastComplete}
        />
      )}

      {phase === 'MATCH_END' && (
        <MatchEndScreen
          rounds={rounds}
          playerWins={playerWins}
          cpuWins={cpuWins}
          draws={draws}
          matchWinner={matchOutcome.winner}
          decidedByTiebreaker={matchOutcome.tiebreaker}
          outcomeDetail={matchOutcome}
          opponentTeam={selectedOpponent}
          stage={activeStage}
          matchMode={matchMode}
          tournamentMatchNumber={
            matchMode === 'TOURNAMENT' && tournamentState
              ? tournamentState.currentMatch
              : undefined
          }
          pendingTournamentGoldChests={inventory.pendingTournamentGoldChests}
          matchReward={lastMatchReward}
          onOpenTournamentGoldChest={handleOpenPendingTournamentGoldChest}
          onTournamentProceed={() => {
            if (matchOutcome.winner === 'PLAYER' && tournamentState) {
              const nextState: TournamentState = {
                ...tournamentState,
                upgradePoints:
                  tournamentState.upgradePoints > 0
                    ? tournamentState.upgradePoints
                    : TOURNAMENT_POINTS_PER_WIN,
                pendingDraftTeamId: selectedOpponent.id,
                isEliminated: false,
              };
              saveTournamentState(nextState);
              setTournamentState(nextState);
              setPhase('TOURNAMENT_REWARD');
            } else {
              setPhase('TOURNAMENT_BRACKET');
            }
          }}
          onTournamentRetry={() => handleSelectTournamentOpponent(selectedOpponent)}
          onTournamentGameOverExit={() => {
            if (
              tournamentState &&
              tournamentState.currentMatch >= 4 &&
              !tournamentState.pinSaveDecisionMade
            ) {
              setCustomPinSaveModal({
                customPin: tournamentState.customPin,
                achievedRound: tournamentState.currentMatch,
                mode: 'POST_DEFEAT',
                source: 'MATCH_END_DEFEAT',
              });
              return;
            }
            clearTournamentState();
            setTournamentState(null);
            setMatchMode('TRAINING');
            setPhase('TITLE');
          }}
          onPlayAgain={handleEnterTrainingSelect}
          onBackToTitle={() => {
            soundFx.playTap();
            if (
              matchMode === 'TOURNAMENT' &&
              tournamentState &&
              tournamentState.currentMatch === 5 &&
              matchOutcome.winner === 'PLAYER' &&
              !tournamentState.pinSaveDecisionMade
            ) {
              setCustomPinSaveModal({
                customPin: tournamentState.customPin,
                achievedRound: 6,
                mode: 'POST_CHAMPION',
                source: 'MATCH_END_CHAMPION_EXIT',
              });
              return;
            }
            setMatchMode('TRAINING');
            setPhase('TITLE');
          }}
        />
      )}

      {/* Active Match Screen */}
      {phase !== 'TITLE' &&
        phase !== 'EQUIPMENT' &&
        phase !== 'STORE' &&
        phase !== 'TOURNAMENT' &&
        phase !== 'TOURNAMENT_CEREMONY' &&
        phase !== 'TOURNAMENT_CREATE' &&
        phase !== 'TOURNAMENT_BRACKET' &&
        phase !== 'TOURNAMENT_FORMATION' &&
        phase !== 'TOURNAMENT_REWARD' &&
        phase !== 'DIRECTORY' &&
        phase !== 'TEAM_SELECT' &&
        phase !== 'FORMATION_HUB' &&
        phase !== 'FORMATION' &&
        phase !== 'STAGE_SELECT' &&
        phase !== 'MATCH_INTRO' &&
        phase !== 'MATCH_END' && (() => {
          const isPlayerAttackSide =
            phase === 'PLAYER_AIM' ||
            phase === 'PLAYER_ROLLING' ||
            phase === 'PLAYER_REPLAY' ||
            phase === 'PLAYER_SHOT_RESULT';
          const defendingTeam: TeamSide = isPlayerAttackSide ? 'CPU' : 'PLAYER';
          const activePins = defendingTeam === 'CPU' ? selectedOpponent.pins : activePlayerPins;
          const activePositions = defendingTeam === 'CPU' ? cpuPositions : playerPositions;
          const activeRoundRecord = rounds.find((r) => r.round === currentRound);

          return (
            <div className="h-[100dvh] flex flex-col bg-[#090F1D] text-white max-w-md mx-auto overflow-hidden">
              <header className="px-3 pt-2.5 pb-2 flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-display font-black text-sm tracking-tight text-white whitespace-nowrap truncate">
                    BowlingBattleStadium
                  </span>
                  <span
                    className={`text-xs font-bold whitespace-nowrap ${
                      currentRound > 5 ? 'text-amber-300' : 'text-sky-400'
                    }`}
                  >
                    {currentRound > 5 ? `サドンデス SD${currentRound - 5}` : `R${currentRound}/5`}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {phase === 'PLAYER_AIM' && (
                    <button
                      type="button"
                      onClick={() => {
                        soundFx.playTap();
                        setPhase('FORMATION');
                      }}
                      className="min-h-[36px] px-2.5 rounded-lg bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1 cursor-pointer"
                    >
                      <Settings2 className="w-3.5 h-3.5 text-sky-400" />
                      <span>編成・ボール</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playTap();
                      setRulesOpen(true);
                    }}
                    aria-label="試合ルール"
                    className="min-h-[36px] min-w-[36px] rounded-lg bg-slate-800 border border-slate-700 text-amber-400 flex items-center justify-center cursor-pointer"
                  >
                    <HelpCircle className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-label={muted ? 'サウンドをオン' : 'サウンドをミュート'}
                    className="min-h-[36px] min-w-[36px] rounded-lg bg-slate-800 border border-slate-700 text-slate-200 flex items-center justify-center cursor-pointer"
                  >
                    {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  </button>
                </div>
              </header>

              <div className="px-3 pb-2 shrink-0">
                <Scoreboard
                  rounds={rounds}
                  currentRound={currentRound}
                  phase={phase}
                  playerWins={playerWins}
                  cpuWins={cpuWins}
                />
              </div>

              <div className="px-3 pb-2 shrink-0 flex items-center justify-between text-xs gap-2">
                <div
                  className={`font-bold flex items-center gap-1.5 min-w-0 truncate ${
                    isPlayerAttackSide ? 'text-sky-300' : 'text-rose-300'
                  }`}
                >
                  {isPlayerAttackSide ? (
                    <>
                      <Swords className="w-4 h-4 shrink-0" />
                      <span className="truncate">
                        {currentRound > 5 ? `サドンデス${currentRound - 5}表` : `${currentRound}回表`}：攻撃（vs {selectedOpponent.name} · {cpuStrategyName}）
                      </span>
                    </>
                  ) : (
                    <>
                      <Shield className="w-4 h-4 shrink-0" />
                      <span className="truncate">
                        {currentRound > 5 ? `サドンデス${currentRound - 5}裏` : `${currentRound}回裏`}：守備（{selectedOpponent.name}の攻撃）
                      </span>
                    </>
                  )}
                </div>

                {isPlayerAttackSide && (
                  <div className="flex items-center gap-1 shrink-0 text-[11px] font-bold text-slate-200">
                    <BallAvatar ball={equippedBall} size="xs" />
                    <span>{equippedBall.name}</span>
                  </div>
                )}
              </div>

              <div className="relative flex-1 px-3 pb-2 min-h-0">
                <BowlingLaneCanvas
                  defendingTeam={defendingTeam}
                  stage={activeStage}
                  pins={activePins}
                  positions={activePositions}
                  simulation={simState}
                  replayCamera={
                    phase === 'PLAYER_REPLAY' || phase === 'CPU_REPLAY' ? replayCamera : null
                  }
                  canAim={phase === 'PLAYER_AIM'}
                  startX={ballStartX}
                  selectedBallId={selectedBallId}
                  playerEquipStats={playerEquipStats}
                  onChangeStartX={setBallStartX}
                  onLaunchShot={handlePlayerLaunchShot}
                  onInspectPin={(pin) => setInspectedCpuPin(pin)}
                />

                {inspectedCpuPin && phase === 'PLAYER_AIM' && (
                  <div className="absolute top-3 left-5 right-5 z-20 shadow-xl">
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setInspectedCpuPin(null)}
                        aria-label="閉じる"
                        className="absolute -top-2 -right-2 w-8 h-8 rounded-full bg-slate-900 border border-slate-700 text-white flex items-center justify-center shadow-md z-10 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                      <PinInspectorCard pin={inspectedCpuPin} team="CPU" compact />
                    </div>
                  </div>
                )}

                {topInningBannerRound !== null && phase === 'PLAYER_AIM' && (
                  <button
                    type="button"
                    onClick={() => setTopInningBannerRound(null)}
                    aria-label="Skip round cut-in"
                    className="absolute inset-x-3 top-1/2 -translate-y-1/2 z-30 text-left cursor-pointer focus:outline-none"
                  >
                    <div className="relative overflow-hidden rounded-2xl border border-sky-400/60 bg-gradient-to-r from-slate-950/95 via-blue-950/95 to-slate-950/95 px-5 py-4 shadow-[0_14px_40px_rgba(2,132,199,0.45)] animate-inning-slam">
                      <div className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-sky-300/25 to-transparent -skew-x-12 animate-inning-streak" />
                      <div className="absolute left-0 inset-y-0 w-1.5 bg-gradient-to-b from-sky-300 via-blue-500 to-cyan-400" />
                      <div className="relative pl-2 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 font-display text-[11px] font-extrabold tracking-[0.2em] text-sky-300 uppercase">
                            <Swords className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              {topInningBannerRound > 5
                                ? `SUDDEN DEATH ${topInningBannerRound - 5} · TOP HALF`
                                : `INNING ${topInningBannerRound} · TOP HALF`}
                            </span>
                          </div>
                          <div className="font-display font-black text-3xl tracking-tight text-white italic leading-none mt-1 drop-shadow">
                            {topInningBannerRound > 5
                              ? `SUDDEN DEATH`
                              : topInningBannerRound === 5
                              ? 'FINAL ROUND'
                              : `ROUND ${topInningBannerRound}`}
                          </div>
                          <div className="mt-2 inline-flex items-center gap-1.5 rounded bg-sky-500/20 border border-sky-400/40 px-2 py-0.5 font-display text-[11px] font-extrabold tracking-wider text-sky-200 uppercase">
                            <span>YOUR ATTACK · TAKE YOUR SHOT!</span>
                          </div>
                        </div>
                        <div className="shrink-0 text-right font-display tabular-nums">
                          <div className="text-[10px] font-bold tracking-widest text-slate-400 uppercase">
                            SCORE
                          </div>
                          <div className="text-xl font-black text-white mt-0.5">
                            <span className="text-sky-400">{playerWins}</span>
                            <span className="text-slate-500 mx-1">-</span>
                            <span className="text-rose-400">{cpuWins}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </button>
                )}

                {phase === 'CPU_THINKING' && (
                  <div className="absolute inset-x-3 top-1/2 -translate-y-1/2 z-30 pointer-events-none">
                    <div className="relative overflow-hidden rounded-2xl border border-rose-400/60 bg-gradient-to-r from-slate-950/95 via-rose-950/95 to-slate-950/95 px-5 py-4 shadow-[0_14px_40px_rgba(225,29,72,0.45)] animate-inning-slam">
                      <div className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-rose-300/25 to-transparent -skew-x-12 animate-inning-streak" />
                      <div className="absolute left-0 inset-y-0 w-1.5 bg-gradient-to-b from-rose-300 via-rose-500 to-amber-400" />
                      <div className="relative pl-2 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 font-display text-[11px] font-extrabold tracking-[0.2em] text-rose-300 uppercase">
                            <Shield className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              {currentRound > 5
                                ? `SUDDEN DEATH ${currentRound - 5} · BOTTOM HALF`
                                : `INNING ${currentRound} · BOTTOM HALF`}
                            </span>
                          </div>
                          <div className="font-display font-black text-3xl tracking-tight text-white italic leading-none mt-1 drop-shadow">
                            {currentRound > 5
                              ? 'SUDDEN DEATH'
                              : currentRound === 5
                              ? 'FINAL ROUND'
                              : `ROUND ${currentRound}`}
                          </div>
                          <div className="mt-2 inline-flex items-center gap-1.5 rounded bg-rose-500/20 border border-rose-400/40 px-2 py-0.5 font-display text-[11px] font-extrabold tracking-wider text-rose-200 uppercase truncate max-w-full">
                            <span className="truncate">CPU ATTACK · {selectedOpponent.name}</span>
                          </div>
                          <p className="font-display text-[10px] font-bold tracking-widest text-slate-300 mt-1.5 uppercase">
                            ANALYZING YOUR FORMATION...
                          </p>
                        </div>
                        <div className="shrink-0 text-right font-display tabular-nums">
                          <div className="text-[10px] font-bold tracking-widest text-slate-400 uppercase">
                            SCORE
                          </div>
                          <div className="text-xl font-black text-white mt-0.5">
                            <span className="text-sky-400">{playerWins}</span>
                            <span className="text-slate-500 mx-1">-</span>
                            <span className="text-rose-400">{cpuWins}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {(phase === 'PLAYER_REPLAY' || phase === 'CPU_REPLAY') && (
                  <div className="absolute inset-0 z-30 pointer-events-none flex flex-col justify-between p-3">
                    {replayMode === 'comical' ? (
                      <>
                        {/* Modest Comical Close-Up Top Bar */}
                        <div className="flex items-start justify-between gap-2 pt-0.5">
                          <div className="inline-flex items-center gap-1.5 rounded-lg bg-slate-950/75 border border-amber-300/35 px-2.5 py-1 shadow-md backdrop-blur-xs">
                            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                            <span className="font-display font-extrabold text-[10px] tracking-[0.14em] text-amber-200 uppercase">
                              PIN CAM · IMPACT
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              soundFx.playTap();
                              enterShotResult(replayAttacker, lastShotKnocked);
                            }}
                            className="pointer-events-auto min-h-[34px] px-2.5 rounded-lg bg-slate-950/75 hover:bg-slate-800 border border-white/15 text-xs font-bold text-slate-100 flex items-center gap-1 shadow-md cursor-pointer"
                          >
                            <span>スキップ</span>
                            <SkipForward className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {/* Subtle bottom-left mini tag (no hype score celebration) */}
                        <div className="flex justify-start pb-0.5">
                          <div className="inline-flex items-center gap-2 rounded-lg bg-slate-950/75 border border-white/15 px-2.5 py-1 text-[11px] font-bold text-slate-200 shadow-md">
                            <span
                              className={`w-1.5 h-3.5 rounded-full ${
                                replayAttacker === 'PLAYER' ? 'bg-sky-400' : 'bg-rose-400'
                              }`}
                            />
                            <span className="font-display tracking-wide">
                              {replayAttacker === 'PLAYER' ? 'YOUR SHOT' : selectedOpponent.name}
                            </span>
                          </div>
                        </div>
                      </>
                    ) : replayMode === 'pin_impact' ? (
                      <>
                        {/* Angle 2 Soccer-Style Goal Close-Up Top Bug & Skip */}
                        <div className="flex items-start justify-between gap-2 pt-1">
                          <div className="inline-flex items-center gap-2 rounded-lg bg-slate-950/90 border border-amber-400/50 px-2.5 py-1.5 shadow-lg backdrop-blur-xs">
                            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse shadow-[0_0_8px_#FBBF24]" />
                            <div className="leading-none">
                              <div className="font-display font-black text-[11px] tracking-[0.16em] text-white uppercase">
                                IMPACT CAM · ANGLE 2
                              </div>
                              <div className="font-display font-bold text-[9px] tracking-widest text-amber-300 uppercase mt-0.5">
                                SUPER SLOW-MO · SIDE CAM
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              soundFx.playTap();
                              enterShotResult(replayAttacker, lastShotKnocked);
                            }}
                            className="pointer-events-auto min-h-[36px] px-3 rounded-lg bg-slate-950/85 hover:bg-slate-800 border border-white/20 text-xs font-bold text-white flex items-center gap-1 shadow-lg cursor-pointer"
                          >
                            <span>スキップ</span>
                            <SkipForward className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {/* Brief Angle-Cut Wipe (kept clear of center impact zone) */}
                        {replayShowBumper && (
                          <div className="mt-2 mb-auto flex items-center justify-center">
                            <div className="animate-replay-bumper px-4 py-1.5 rounded-lg bg-gradient-to-r from-amber-500 via-yellow-300 to-orange-500 border-2 border-white shadow-[0_0_24px_rgba(251,191,36,0.85)]">
                              <span className="font-display font-black italic text-lg tracking-wider text-slate-950">
                                ANGLE 2 · SIDE CAM
                              </span>
                            </div>
                          </div>
                        )}

                        {/* Bottom TV Lower-Third Chyron for Target Pin */}
                        <div className="pb-1">
                          <div
                            className={`rounded-xl border px-3.5 py-2 bg-slate-950/90 backdrop-blur-xs shadow-xl flex items-center justify-between gap-3 ${
                              replayAttacker === 'PLAYER'
                                ? 'border-sky-400/60'
                                : 'border-rose-400/60'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div
                                className={`w-1.5 h-8 rounded-full shrink-0 ${
                                  replayAttacker === 'PLAYER' ? 'bg-sky-400' : 'bg-rose-500'
                                }`}
                              />
                              <div className="min-w-0">
                                <div className="font-display font-extrabold text-[10px] tracking-[0.18em] text-amber-300 uppercase">
                                  DIRECT IMPACT · SIDE ANGLE
                                </div>
                                <div className="font-display font-black text-sm text-white truncate">
                                  {replayTargetPin
                                    ? `#${replayTargetPin.number} ${replayTargetPin.name}`
                                    : replayAttacker === 'PLAYER'
                                    ? 'MY TEAM'
                                    : selectedOpponent.name}
                                </div>
                              </div>
                            </div>

                            <div className="text-right shrink-0">
                              <div className="inline-flex items-center rounded-md bg-amber-400/15 border border-amber-400/40 px-2 py-0.5 font-display font-black text-[10px] tracking-widest text-amber-300 uppercase">
                                0.08x SLOW-MO
                              </div>
                            </div>
                          </div>
                        </div>
                      </>
                    ) : (
                      <>
                        {/* Top TV Broadcast Replay Bug & Skip */}
                        <div className="flex items-start justify-between gap-2 pt-1">
                          <div className="inline-flex items-center gap-2 rounded-lg bg-slate-950/85 border border-white/20 px-2.5 py-1.5 shadow-lg backdrop-blur-xs">
                            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse shadow-[0_0_8px_#F43F5E]" />
                            <div className="leading-none">
                              <div className="font-display font-black text-[11px] tracking-[0.16em] text-white uppercase">
                                INSTANT REPLAY
                              </div>
                              <div className="font-display font-bold text-[9px] tracking-widest text-amber-300 uppercase mt-0.5">
                                SLOW-MO · PIN DECK CLOSE-UP
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              soundFx.playTap();
                              enterShotResult(replayAttacker, lastShotKnocked);
                            }}
                            className="pointer-events-auto min-h-[36px] px-3 rounded-lg bg-slate-950/85 hover:bg-slate-800 border border-white/20 text-xs font-bold text-white flex items-center gap-1 shadow-lg cursor-pointer"
                          >
                            <span>スキップ</span>
                            <SkipForward className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {/* Brief Broadcast Wipe Bumper */}
                        {replayShowBumper && (
                          <div className="my-auto flex items-center justify-center">
                            <div className="animate-replay-bumper px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 via-yellow-400 to-orange-500 border-2 border-white shadow-[0_0_32px_rgba(245,158,11,0.8)]">
                              <span className="font-display font-black italic text-3xl tracking-wider text-slate-950">
                                REPLAY
                              </span>
                            </div>
                          </div>
                        )}

                        {/* Bottom TV Lower-Third Chyron */}
                        <div className="pb-1">
                          <div
                            className={`rounded-xl border px-3.5 py-2.5 bg-slate-950/90 backdrop-blur-xs shadow-xl flex items-center justify-between gap-3 ${
                              replayAttacker === 'PLAYER'
                                ? 'border-sky-400/50'
                                : 'border-rose-400/50'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div
                                className={`w-1.5 h-9 rounded-full shrink-0 ${
                                  replayAttacker === 'PLAYER' ? 'bg-sky-400' : 'bg-rose-500'
                                }`}
                              />
                              <div className="min-w-0">
                                <div
                                  className={`font-display font-extrabold text-[10px] tracking-[0.18em] uppercase ${
                                    replayAttacker === 'PLAYER' ? 'text-sky-300' : 'text-rose-300'
                                  }`}
                                >
                                  {replayAttacker === 'PLAYER'
                                    ? `${currentRound > 5 ? `SUDDEN DEATH ${currentRound - 5}` : `ROUND ${currentRound}`} · YOUR ATTACK`
                                    : `${currentRound > 5 ? `SUDDEN DEATH ${currentRound - 5}` : `ROUND ${currentRound}`} · CPU ATTACK`}
                                </div>
                                <div className="font-display font-black text-sm text-white truncate">
                                  {replayAttacker === 'PLAYER' ? 'MY TEAM' : selectedOpponent.name}
                                </div>
                              </div>
                            </div>

                            <div className="text-right shrink-0 tabular-nums">
                              <div className="font-display text-[9px] font-bold tracking-widest text-slate-400 uppercase">
                                KNOCKED
                              </div>
                              <div className="font-display font-black text-2xl leading-none text-amber-300">
                                {replayKnockedLive}
                                <span className="text-xs text-slate-400 ml-0.5">/10</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                )}

                {(phase === 'PLAYER_SHOT_RESULT' || phase === 'CPU_SHOT_RESULT') && (() => {
                  const isPlayerResult = phase === 'PLAYER_SHOT_RESULT';
                  const isBigHit = lastShotKnocked >= 8;

                  if (isBigHit) {
                    const isStrike = lastShotKnocked === 10;
                    const headline = isStrike
                      ? 'PERFECT STRIKE!!'
                      : lastShotKnocked === 9
                      ? 'GREAT 9 PINS!!'
                      : 'NICE BREAK!!';

                    return (
                      <div className="absolute inset-0 z-30 bg-slate-950/55 backdrop-blur-[2px] flex items-center justify-center p-4">
                        <div
                          className={`animate-result-zoom relative w-full rounded-3xl overflow-hidden border-2 p-5 text-white shadow-[0_20px_50px_rgba(0,0,0,0.75)] ${
                            isStrike
                              ? 'bg-gradient-to-b from-amber-500/25 via-slate-900/95 to-slate-950 border-amber-400'
                              : isPlayerResult
                              ? 'bg-gradient-to-b from-sky-500/25 via-slate-900/95 to-slate-950 border-sky-400'
                              : 'bg-gradient-to-b from-rose-500/25 via-slate-900/95 to-slate-950 border-rose-400'
                          }`}
                        >
                          {/* Broadcast top ribbon */}
                          <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                            <span
                              className={`font-display tracking-[0.16em] uppercase ${
                                isPlayerResult ? 'text-sky-300' : 'text-rose-300'
                              }`}
                            >
                              {isPlayerResult
                                ? `${currentRound > 5 ? `サドンデス${currentRound - 5}表` : `${currentRound}回表`} · YOUR ATTACK`
                                : `${currentRound > 5 ? `サドンデス${currentRound - 5}裏` : `${currentRound}回裏`} · ${selectedOpponent.name}`}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded font-display font-black tracking-wider text-[10px] ${
                                isStrike
                                  ? 'bg-amber-400 text-slate-950'
                                  : isPlayerResult
                                  ? 'bg-sky-400 text-slate-950'
                                  : 'bg-rose-400 text-slate-950'
                              }`}
                            >
                              BIG HIT!
                            </span>
                          </div>

                          {/* Giant Zoomed Pin Count Showcase */}
                          <div className="mt-3 mb-3 text-center">
                            <div
                              className={`font-display font-black italic text-xl tracking-wider ${
                                isStrike
                                  ? 'text-amber-300'
                                  : isPlayerResult
                                  ? 'text-sky-300'
                                  : 'text-rose-300'
                              }`}
                            >
                              {headline}
                            </div>

                            <div className="animate-result-score flex items-baseline justify-center gap-1.5 mt-1">
                              <span
                                className={`font-display font-black italic text-7xl leading-none tabular-nums drop-shadow-[0_6px_18px_rgba(0,0,0,0.65)] ${
                                  isStrike
                                    ? 'text-amber-300'
                                    : 'text-white'
                                }`}
                              >
                                {lastShotKnocked}
                              </span>
                              <span className="font-bold text-xl text-slate-200">本 倒した！</span>
                            </div>

                            {/* 10-Pin Visual Knocked Indicator */}
                            <div className="mt-3 flex items-center justify-center gap-1.5" aria-hidden="true">
                              {Array.from({ length: 10 }, (_, idx) => {
                                const knocked = idx < lastShotKnocked;
                                return (
                                  <span
                                    key={idx}
                                    className={`w-3.5 h-3.5 rounded-full border transition-all ${
                                      knocked
                                        ? isStrike
                                          ? 'bg-amber-400 border-amber-200 shadow-[0_0_8px_rgba(251,191,36,0.85)]'
                                          : isPlayerResult
                                          ? 'bg-sky-400 border-sky-200 shadow-[0_0_8px_rgba(56,189,248,0.85)]'
                                          : 'bg-rose-400 border-rose-200 shadow-[0_0_8px_rgba(251,113,133,0.85)]'
                                        : 'bg-slate-800 border-slate-600'
                                    }`}
                                  />
                                );
                              })}
                            </div>
                          </div>

                          {/* Actions */}
                          <div className="flex items-center gap-2 pt-2">
                            {canReplayLastShot && (
                              <button
                                type="button"
                                onClick={() => {
                                  soundFx.playTap();
                                  startReplaySequence(
                                    isPlayerResult ? 'PLAYER' : 'CPU',
                                    lastShotKnocked
                                  );
                                }}
                                className="min-h-[48px] px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 font-bold text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                              >
                                <RotateCcw className="w-4 h-4 text-amber-300" />
                                <span>リプレイ</span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={
                                isPlayerResult ? handleProceedToCpuTurn : handleFinishRoundTurn
                              }
                              className="flex-1 min-h-[48px] px-4 rounded-xl bg-gradient-to-b from-blue-500 to-blue-700 hover:from-blue-400 hover:to-blue-600 text-white font-bold text-sm flex items-center justify-center gap-1.5 shadow-[0_4px_0_#1E3A8A] active:translate-y-[1px] cursor-pointer whitespace-nowrap"
                            >
                              <span>{isPlayerResult ? '守備へ' : '結果へ'}</span>
                              <ArrowRight className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div className="absolute inset-x-5 bottom-4 bg-white/95 backdrop-blur-xs border border-slate-200 text-slate-900 rounded-2xl p-4 shadow-xl">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-xs font-bold text-slate-500">
                            {isPlayerResult
                              ? `${currentRound > 5 ? `サドンデス${currentRound - 5}表` : `${currentRound}回表`} · あなたの投球結果`
                              : `${currentRound > 5 ? `サドンデス${currentRound - 5}裏` : `${currentRound}回裏`} · ${selectedOpponent.name}の結果`}
                          </div>
                          <div className="flex items-baseline gap-2 mt-0.5">
                            <span className="font-display font-black text-3xl text-slate-900 tabular-nums">
                              {lastShotKnocked}
                            </span>
                            <span className="text-sm font-bold text-slate-700">本 倒した！</span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={
                            isPlayerResult ? handleProceedToCpuTurn : handleFinishRoundTurn
                          }
                          className="min-h-[48px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm flex items-center gap-1.5 shadow-sm cursor-pointer whitespace-nowrap"
                        >
                          <span>{isPlayerResult ? '守備へ' : '結果へ'}</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })()}

                {phase === 'ROUND_SUMMARY' && activeRoundRecord && (() => {
                  const isEnteringSuddenDeath =
                    currentRound >= 5 && matchMode === 'TOURNAMENT' && matchOutcome.winner === 'DRAW';
                  return (
                    <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 z-30">
                      <div className="w-full bg-slate-900 border border-slate-700 text-white rounded-3xl p-5 shadow-2xl space-y-4">
                        <div className="text-center">
                          <p className="text-xs font-bold text-slate-400">
                            {currentRound > 5
                              ? `サドンデス第${currentRound - 5}戦 終了`
                              : `ラウンド ${currentRound} 終了`}
                          </p>
                          <h2
                            className={`font-display font-black text-2xl mt-1 ${
                              activeRoundRecord.winner === 'PLAYER'
                                ? 'text-sky-400'
                                : activeRoundRecord.winner === 'CPU'
                                ? 'text-rose-400'
                                : 'text-slate-200'
                            }`}
                          >
                            {activeRoundRecord.winner === 'PLAYER'
                              ? 'ROUND WIN!'
                              : activeRoundRecord.winner === 'CPU'
                              ? 'ROUND LOSE'
                              : 'ROUND DRAW'}
                          </h2>
                        </div>

                        <div className="grid grid-cols-2 gap-3 text-center tabular-nums">
                          <div className="bg-blue-950/60 rounded-2xl p-3 border border-blue-500/30">
                            <div className="text-xs font-bold text-sky-300">あなたの攻撃</div>
                            <div className="font-display font-black text-2xl text-white mt-0.5">
                              {activeRoundRecord.playerAttackKnocked ?? 0}本
                            </div>
                          </div>
                          <div className="bg-rose-950/60 rounded-2xl p-3 border border-rose-500/30">
                            <div className="text-xs font-bold text-rose-300">相手の攻撃</div>
                            <div className="font-display font-black text-2xl text-white mt-0.5">
                              {activeRoundRecord.cpuAttackKnocked ?? 0}本
                            </div>
                          </div>
                        </div>

                        {isEnteringSuddenDeath ? (
                          <div className="rounded-2xl bg-amber-950/65 border border-amber-400/50 p-3 text-center space-y-1">
                            <div className="font-display font-black text-xs tracking-wider text-amber-300 uppercase">
                              SUDDEN DEATH · 延長サドンデス突入！
                            </div>
                            <p className="text-[11px] text-amber-100 leading-relaxed">
                              勝利数・総倒ピン数・各ゲームの倒ピン数内訳がすべて同点のため、勝敗が決まるまで1ゲームずつサドンデスを実施します！
                            </p>
                          </div>
                        ) : (
                          <div className="text-center text-xs font-bold text-slate-300 tabular-nums">
                            現在：{playerWins}勝 - {cpuWins}勝（{draws}分） · 先に3勝で勝利
                          </div>
                        )}

                        <div className="space-y-2 pt-1">
                          <button
                            type="button"
                            onClick={() => advanceToNextRound(false)}
                            className={`w-full min-h-[48px] rounded-2xl font-bold text-sm flex items-center justify-center gap-1.5 cursor-pointer ${
                              isEnteringSuddenDeath
                                ? 'bg-gradient-to-b from-amber-400 to-amber-600 text-slate-950 font-black shadow-[0_4px_0_#92400E]'
                                : 'bg-gradient-to-b from-blue-500 to-blue-700 text-white shadow-[0_4px_0_#1E3A8A]'
                            }`}
                          >
                            <span>
                              {isEnteringSuddenDeath
                                ? `サドンデス第${currentRound - 4}戦へ（1投勝負）`
                                : `このまま第${currentRound + 1}ラウンドへ`}
                            </span>
                            <ArrowRight className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => advanceToNextRound(true)}
                            className="w-full min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Settings2 className="w-4 h-4" />
                            <span>陣形・ボールを変更する</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {phase === 'PLAYER_AIM' && (
                <div className="px-3 pb-3 pt-1.5 bg-slate-950 border-t border-slate-800 shrink-0">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label="左へ移動"
                      onClick={() => setBallStartX((x) => clamp(x - 6, -34, 34))}
                      className="min-h-[44px] min-w-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-200 cursor-pointer"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>

                    <div className="flex-1">
                      <div className="flex justify-between text-[11px] font-bold text-slate-300 mb-1 tabular-nums">
                        <span>立ち位置（横スライド）</span>
                        <span className="text-sky-300">
                          {ballStartX === 0
                            ? '中央'
                            : ballStartX < 0
                            ? `左 ${Math.abs(Math.round(ballStartX))}`
                            : `右 ${Math.round(ballStartX)}`}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-34}
                        max={34}
                        step={1}
                        value={ballStartX}
                        onChange={(e) => setBallStartX(Number(e.target.value))}
                        className="w-full accent-blue-500 h-2 bg-slate-800 rounded-lg cursor-pointer"
                      />
                    </div>

                    <button
                      type="button"
                      aria-label="右へ移動"
                      onClick={() => setBallStartX((x) => clamp(x + 6, -34, 34))}
                      className="min-h-[44px] min-w-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-200 cursor-pointer"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })()}

      {chestModal && (
        <ChestOpeningModal
          chestId={chestModal.chestId}
          mode={chestModal.mode}
          result={chestModal.result}
          adRewardTitle={chestModal.adRewardTitle}
          onAdCompleted={() => {
            const { nextInventory, result } = openChestRoll(
              inventory,
              chestModal.chestId,
              'STORE_AD'
            );
            setInventory(nextInventory);
            return result;
          }}
          onEquipObtained={handleEquipChestResult}
          onClose={() => setChestModal(null)}
        />
      )}

      {customPinSaveModal && (
        <CustomPinSaveModal
          customPin={customPinSaveModal.customPin}
          achievedRound={customPinSaveModal.achievedRound}
          mode={customPinSaveModal.mode}
          onSavePlayer={() => {
            const { savedEntry, allSaved } = saveGraduatedCustomPlayer(
              customPinSaveModal.customPin,
              customPinSaveModal.achievedRound,
              tournamentState?.savedGraduatedPlayerId
            );
            setSavedCustomPlayers(allSaved);
            if (tournamentState) {
              const updated: TournamentState = {
                ...tournamentState,
                savedGraduatedPlayerId: savedEntry.id,
                pinSaveDecisionMade: true,
              };
              if (customPinSaveModal.mode === 'POST_CHAMPION') {
                saveTournamentState(updated);
              }
              setTournamentState(updated);
            }
          }}
          onSkipSave={() => {
            if (tournamentState) {
              const updated: TournamentState = {
                ...tournamentState,
                pinSaveDecisionMade: true,
              };
              if (customPinSaveModal.mode === 'POST_CHAMPION') {
                saveTournamentState(updated);
              }
              setTournamentState(updated);
            }
          }}
          onGoHome={() => {
            if (customPinSaveModal.mode === 'POST_DEFEAT') {
              clearTournamentState();
              setTournamentState(null);
            }
            setCustomPinSaveModal(null);
            setMatchMode('TRAINING');
            setPhase('TITLE');
          }}
          onRestartTournament={() => {
            setCustomPinSaveModal(null);
            const regened = applyHeartRegen(economy);
            clearTournamentState();
            setTournamentState(null);
            if (regened.hearts <= 0) {
              setMatchMode('TRAINING');
              setPhase('TITLE');
              setHeartModalBlockedLabel('トーナメント大会');
              return;
            }
            setPhase('TOURNAMENT_CREATE');
          }}
          onContinueChampion={
            customPinSaveModal.source === 'CHAMPION_BRACKET'
              ? () => setCustomPinSaveModal(null)
              : undefined
          }
        />
      )}

      {welcomeGiftModalOpen && (
        <WelcomeGiftModal
          onClaim={() => {
            const res = claimWelcomeGift(inventory, economy);
            setInventory(res.nextInventory);
            setEconomy(res.nextEconomy);
            setWelcomeGiftClaimed(true);
            return {
              entry: res.entry,
              isDuplicate: res.isDuplicate,
              ticketsAwarded: res.ticketsAwarded,
              rubiesAwarded: res.rubiesAwarded,
            };
          }}
          onEquipObtained={handleEquipObtainedEntry}
          onClose={() => setWelcomeGiftModalOpen(false)}
        />
      )}

      {dailyRewardModalOpen && !welcomeGiftModalOpen && (
        <DailyRewardModal
          economy={economy}
          onClaim={() => {
            const res = claimDailyReward(economy, inventory);
            if (!res) return null;
            setEconomy(res.nextState);
            setInventory(res.nextInventory);
            return res;
          }}
          onEquipObtained={handleEquipObtainedEntry}
          onClose={() => {
            setDailyRewardModalOpen(false);
            setDailyModalDismissedDate(todayDateKey);
          }}
        />
      )}

      {heartModalBlockedLabel !== undefined && (
        <HeartRecoveryModal
          economy={economy}
          nextHeartSec={nextHeartSec}
          blockedActionLabel={heartModalBlockedLabel ?? undefined}
          onRefillByAd={() => {
            const next = refillHeartsByAd(economy);
            setEconomy(next);
            setNextHeartSec(0);
          }}
          onRefillByRuby={() => {
            const next = refillHeartsByRuby(economy);
            if (!next) return;
            setEconomy(next);
            setNextHeartSec(0);
          }}
          onOpenStore={() => {
            setHeartModalBlockedLabel(undefined);
            setPhase('STORE');
          }}
          onClose={() => setHeartModalBlockedLabel(undefined)}
        />
      )}

      {rulesOpen && <RulesModal onClose={() => setRulesOpen(false)} />}
    </>
  );
}
