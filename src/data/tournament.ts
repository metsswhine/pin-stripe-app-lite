import {
  PLAYER_PINS,
  RIVAL_TEAMS,
  createDefaultFormation,
  loadTeamSetupFromStorage,
} from './pins';
import {
  OpponentTeam,
  PinProfile,
  Rank,
  SavedCustomPlayer,
  TournamentState,
} from '../types/game';

export const CEREMONY_WIDE_IMAGE = '/assets/aistudio/file_00000000ad8082068ca3498d5cd0f97e_03d97cf2.jpg';
export const CEREMONY_MARCH_IMAGE = '/assets/aistudio/file_000000007a2c8206b2c25c9d956f0640_0f0081da.jpg';
export const CEREMONY_CLOSEUP_IMAGE = '/assets/aistudio/file_0000000057ec8206861a0279658df953_e6ca251c.jpg';

const TOURNAMENT_SAVE_KEY = 'pin_strike_tournament_save_v1';
const TOURNAMENT_UNLOCKED_TEAMS_KEY = 'pin_strike_tournament_unlocked_teams_v1';
const TOURNAMENT_SAVED_PLAYERS_KEY = 'pin_strike_saved_players_v1';

export const TOURNAMENT_POINTS_PER_WIN = 3;

export const SEMI_FINAL_BOSS_IDS = [
  'shogun_samurai',
  'iron_crusaders',
  'bronze_titans',
] as const;

export const FINAL_BOSS_IDS = ['jurassic_dinosaurs'] as const;

export interface TournamentMatchMeta {
  round: number;
  title: string;
  eng: string;
  subtitle: string;
  poolDesc: string;
}

export const TOURNAMENT_MATCH_META: TournamentMatchMeta[] = [
  {
    round: 1,
    title: 'Round 1',
    eng: 'ROUND 1',
    subtitle: 'OPENING BATTLE',
    poolDesc: '下位グループからランダム選出された5チーム',
  },
  {
    round: 2,
    title: 'Round 2',
    eng: 'ROUND 2',
    subtitle: 'MID-TIER CLASH',
    poolDesc: '中位グループからランダム選出された5チーム（上位なし）',
  },
  {
    round: 3,
    title: 'QuarterFinal',
    eng: 'QUARTERFINAL',
    subtitle: 'ELITE CONTENDERS',
    poolDesc: '侍・騎士・銅像・恐竜を除く上位＆実力派からランダム選出された5チーム',
  },
  {
    round: 4,
    title: 'Semi-Final',
    eng: 'SEMI-FINAL',
    subtitle: 'THE BIG THREE',
    poolDesc: '「侍」「騎士」「銅像」の3チームから対戦相手を選択',
  },
  {
    round: 5,
    title: 'Final',
    eng: 'FINAL',
    subtitle: 'GRAND CHAMPIONSHIP',
    poolDesc: '優勝決定戦！最強「JURASSIC DINOS」を倒して宝箱のカギを獲得しよう',
  },
];

export function getTournamentMatchMeta(round: number): TournamentMatchMeta {
  return TOURNAMENT_MATCH_META.find((m) => m.round === round) ?? TOURNAMENT_MATCH_META[0];
}

export const ASCENDING_RANKS: Rank[] = ['F', 'E', 'D', 'C', 'B', 'A', 'S'];

export function rankToStep(rank: Rank): number {
  const idx = ASCENDING_RANKS.indexOf(rank);
  return idx >= 0 ? idx : 0;
}

export function stepToRank(step: number): Rank {
  const clamped = Math.max(0, Math.min(ASCENDING_RANKS.length - 1, step));
  return ASCENDING_RANKS[clamped];
}

export function upgradeRank(rank: Rank, delta = 1): Rank {
  return stepToRank(rankToStep(rank) + delta);
}

export function canUpgradeRank(rank: Rank): boolean {
  return rankToStep(rank) < ASCENDING_RANKS.length - 1;
}

export function loadUnlockedTournamentTeamIds(): string[] {
  try {
    const raw = localStorage.getItem(TOURNAMENT_UNLOCKED_TEAMS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function unlockTournamentTeamId(teamId: string): string[] {
  const current = loadUnlockedTournamentTeamIds();
  if (current.includes(teamId)) return current;
  const next = [...current, teamId];
  try {
    localStorage.setItem(TOURNAMENT_UNLOCKED_TEAMS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}

export function isTeamSkinUnlocked(team: OpponentTeam, unlockedIds: string[]): boolean {
  if (team.tier === '中位' || team.tier === '上位') {
    return unlockedIds.includes(team.id);
  }
  return true;
}

// Persistent Hall-of-Fame / Saved Custom Players unlocked upon winning Round 4 (Semi-Final).
// Kept separate from TOURNAMENT_SAVE_KEY so subsequent losses never erase saved players.
export function loadSavedCustomPlayers(): SavedCustomPlayer[] {
  try {
    const raw = localStorage.getItem(TOURNAMENT_SAVED_PLAYERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedCustomPlayer =>
        Boolean(item && typeof item.id === 'string' && item.pin && typeof item.pin.name === 'string')
    );
  } catch {
    return [];
  }
}

export function saveGraduatedCustomPlayer(
  customPin: PinProfile,
  achievedRound: number,
  existingSavedId?: string | null
): { savedEntry: SavedCustomPlayer; allSaved: SavedCustomPlayer[] } {
  const current = loadSavedCustomPlayers();
  const id = existingSavedId || `grad_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const entry: SavedCustomPlayer = {
    id,
    pin: {
      ...customPin,
      id,
      role: achievedRound >= 6 ? 'TOURNAMENT CHAMPION' : achievedRound >= 5 ? 'FINALIST' : 'SEMI-FINALIST',
    },
    achievedRound,
    savedAt: Date.now(),
  };

  const existingIdx = current.findIndex((item) => item.id === id);
  const next =
    existingIdx >= 0
      ? current.map((item, idx) => (idx === existingIdx ? entry : item))
      : [entry, ...current];

  try {
    localStorage.setItem(TOURNAMENT_SAVED_PLAYERS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }

  return { savedEntry: entry, allSaved: next };
}

export function deleteSavedCustomPlayer(id: string): SavedCustomPlayer[] {
  const current = loadSavedCustomPlayers();
  const next = current.filter((item) => item.id !== id);
  try {
    localStorage.setItem(TOURNAMENT_SAVED_PLAYERS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}

export function saveTournamentState(state: TournamentState): void {
  try {
    localStorage.setItem(TOURNAMENT_SAVE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors
  }
}

export function loadTournamentState(): TournamentState | null {
  try {
    const raw = localStorage.getItem(TOURNAMENT_SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as TournamentState;
    if (
      !parsed ||
      parsed.isEliminated ||
      !parsed.customPin ||
      !Array.isArray(parsed.activePins) ||
      parsed.activePins.length !== 10 ||
      !Array.isArray(parsed.positions) ||
      parsed.positions.length !== 10
    ) {
      if (parsed?.isEliminated) {
        localStorage.removeItem(TOURNAMENT_SAVE_KEY);
      }
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearTournamentState(): void {
  try {
    localStorage.removeItem(TOURNAMENT_SAVE_KEY);
  } catch {
    // Ignore storage errors
  }
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function getCandidatesForMatch(
  matchNumber: number,
  defeatedTeamIds: string[]
): string[] {
  const notDefeated = (t: OpponentTeam) => !defeatedTeamIds.includes(t.id);
  const isSemiBoss = (t: OpponentTeam) =>
    (SEMI_FINAL_BOSS_IDS as readonly string[]).includes(t.id);
  const isFinalBoss = (t: OpponentTeam) =>
    (FINAL_BOSS_IDS as readonly string[]).includes(t.id);

  // Round 1: 5 random Lower-tier teams
  if (matchNumber === 1) {
    const lowerPool = RIVAL_TEAMS.filter((t) => t.tier === '下位' && notDefeated(t));
    const fallback = lowerPool.length >= 5 ? lowerPool : RIVAL_TEAMS.filter((t) => t.tier === '下位');
    return shuffleArray(fallback).slice(0, 5).map((t) => t.id);
  }

  // Round 2: Strictly 5 random Mid-tier teams (NO Upper-tier teams)
  if (matchNumber === 2) {
    const midPool = RIVAL_TEAMS.filter((t) => t.tier === '中位' && notDefeated(t));
    const fallback = midPool.length >= 5 ? midPool : RIVAL_TEAMS.filter((t) => t.tier === '中位');
    return shuffleArray(fallback).slice(0, 5).map((t) => t.id);
  }

  // Round 3 (QuarterFinal): Upper-tier excluding Semi/Final bosses (+ strongest undefeated Mid-tier to reach 5)
  if (matchNumber === 3) {
    const upperNonBoss = RIVAL_TEAMS.filter(
      (t) => t.tier === '上位' && !isSemiBoss(t) && !isFinalBoss(t) && notDefeated(t)
    );
    const strongMidPool = RIVAL_TEAMS.filter(
      (t) => t.tier === '中位' && notDefeated(t)
    ).sort(
      (a, b) =>
        b.attackRating + b.defenseRating + b.curveRating - (a.attackRating + a.defenseRating + a.curveRating)
    );

    const upperPick = shuffleArray(upperNonBoss);
    const neededFromMid = Math.max(0, 5 - upperPick.length);
    const topMidWindow = strongMidPool.slice(0, Math.max(neededFromMid + 3, 7));
    const midPick = shuffleArray(topMidWindow).slice(0, neededFromMid);
    const combined = shuffleArray([...upperPick, ...midPick]);

    if (combined.length >= 5) {
      return combined.slice(0, 5).map((t) => t.id);
    }

    const fallback = shuffleArray(
      RIVAL_TEAMS.filter(
        (t) =>
          t.tier !== '特別' &&
          !isSemiBoss(t) &&
          !isFinalBoss(t) &&
          !combined.some((c) => c.id === t.id)
      )
    );
    return [...combined, ...fallback].slice(0, 5).map((t) => t.id);
  }

  // Round 4 (Semi-Final): Strictly Samurai, Knights, and Bronze Titans (3 teams)
  if (matchNumber === 4) {
    return SEMI_FINAL_BOSS_IDS.filter((id) => RIVAL_TEAMS.some((t) => t.id === id));
  }

  // Round 5 (Final): Grand Championship vs Jurassic Dinosaurs (with fallback to strongest undefeated)
  if (matchNumber === 5) {
    const finalBosses = FINAL_BOSS_IDS.filter((id) => RIVAL_TEAMS.some((t) => t.id === id));
    if (finalBosses.length > 0) return finalBosses;
    const strongest = [...RIVAL_TEAMS]
      .sort(
        (a, b) =>
          b.attackRating + b.defenseRating + b.curveRating - (a.attackRating + a.defenseRating + a.curveRating)
      )
      .slice(0, 1)
      .map((t) => t.id);
    return strongest;
  }

  return [];
}

export function getRound1LowerTierCandidates(): string[] {
  return getCandidatesForMatch(1, []);
}

export function createInitialTournamentState(
  playerName: string,
  skinSource: PinProfile
): TournamentState {
  const cleanName = playerName.trim() || 'ROOKIE';
  const customPin: PinProfile = {
    id: 'custom_player',
    number: 1,
    name: cleanName,
    role: 'MY PLAYER',
    stripeColor: '#F59E0B',
    imageUrl: skinSource.imageUrl,
    imageChroma: skinSource.imageChroma ?? 'blue',
    size: 'F',
    weight: 'F',
    stability: 'F',
  };

  const activePins: PinProfile[] = [customPin, ...PLAYER_PINS.slice(1)];
  const savedSetup = loadTeamSetupFromStorage();
  const round1Ids = getCandidatesForMatch(1, []);

  return {
    playerName: cleanName,
    skinId: skinSource.id,
    customPin,
    activePins,
    benchPins: [],
    positions: createDefaultFormation(activePins),
    ballId: savedSetup?.ballId ?? 'normal',
    currentMatch: 1,
    round1CandidateIds: round1Ids,
    roundCandidateIds: round1Ids,
    defeatedTeamIds: [],
    upgradePoints: 0,
    pendingDraftTeamId: null,
    isEliminated: false,
    isChampion: false,
    championChestGranted: false,
    savedGraduatedPlayerId: null,
    pinSaveDecisionMade: false,
  };
}
