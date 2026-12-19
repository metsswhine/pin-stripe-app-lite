export type Rank = 'S' | 'A' | 'B' | 'C' | 'D' | 'E' | 'F';

export type TeamSide = 'PLAYER' | 'CPU';

export type BallTypeId =
  | 'normal'
  | 'speed'
  | 'curve'
  | 'heavy'
  | 'balance'
  | 'energy'
  | 'blue'
  | 'weakblue'
  | 'banana'
  | 'heart'
  | 'us'
  | 'ita'
  | 'fra'
  | 'jpn'
  | 'kor'
  | 'ger'
  | 'spa'
  | 'arg'
  | 'bra'
  | 'dino'
  | 'bani'
  | 'plane2'
  | 'plane'
  | 'frapan'
  | 'bro'
  | 'sabo'
  | 'saboten'
  | 'skul'
  | 'tekyu';

export interface SavedCustomPlayer {
  id: string;
  pin: PinProfile;
  achievedRound: number;
  savedAt: number;
}

export interface BallProfile {
  id: BallTypeId;
  name: string;
  tagline: string;
  trailDesc: string;
  effectTag: string;
  rarity: GearRarity;
  color: string;
  lightColor: string;
  darkColor: string;
  powerBonus: number;
  curveBonus: number;
  speedBonus: number;
  imageUrl?: string;
  imageChroma?:
    | 'green_ball'
    | 'green_sphere'
    | 'green_sphere_flip'
    | 'green_sphere_keep'
    | 'blue_sphere'
    | 'green_sprite'
    | 'dark_green_sprite'
    | 'blue_sprite'
    | 'blue_sprite_open'
    | 'green_heart'
    | 'green_energy';
}

export type EquipmentSlotType = 'ball' | 'armSupporter' | 'glove' | 'shoes';

export type GearSlotType = 'armSupporter' | 'glove' | 'shoes';

export type GearRarity = 'COMMON' | 'RARE' | 'EPIC' | 'LEGEND';

export type ChestTypeId = 'normal' | 'silver' | 'gold';

export type ChestOpenSource =
  | 'STORE_COIN'
  | 'STORE_RUBY'
  | 'STORE_AD'
  | 'STORE_KEY'
  | 'TOURNAMENT_WIN';

export interface DailyStoreState {
  dateKey: string;
  freeRubyClaimed: boolean;
  purchasedOfferKeys: string[];
  offerKeys?: string[];
}

export interface EquipmentStatsDelta {
  powerBonus: number;
  curveBonus: number;
  speedBonus: number;
}

export interface ChestDropTable {
  COMMON: number;
  RARE: number;
  EPIC: number;
  LEGEND: number;
}

export interface UnifiedEquipmentEntry {
  key: string; // e.g. 'ball:normal' or 'gear:arm_dino'
  category: EquipmentSlotType;
  id: string;
  name: string;
  description: string;
  rarity: GearRarity;
  accentColor: string;
  ball?: BallProfile;
  gear?: GearItem;
}

export interface ChestOpenResult {
  chestId: ChestTypeId;
  source: ChestOpenSource;
  entry: UnifiedEquipmentEntry;
  isDuplicate: boolean;
  ticketsAwarded: number;
  newLevel: number;
  totalTicketsAfter: number;
  openedAt: number;
}

export interface ChestHistoryEntry {
  id: string;
  chestId: ChestTypeId;
  source: ChestOpenSource;
  itemKey: string;
  itemName: string;
  category: EquipmentSlotType;
  rarity: GearRarity;
  isDuplicate: boolean;
  ticketsAwarded: number;
  openedAt: number;
}

export interface EquipmentInventoryState {
  ballLevels: Record<string, number>; // BallTypeId -> 1..5
  gearLevels: Record<string, number>; // GearItem.id -> 1..5
  upgradeTickets: number;
  pendingTournamentGoldChests: number;
  chestHistory: ChestHistoryEntry[];
}

export interface GearItem {
  id: string;
  slot: GearSlotType;
  name: string;
  description: string;
  rarity: GearRarity;
  powerBonus: number;
  curveBonus: number;
  speedBonus: number;
  accentColor: string;
  imageUrl?: string;
  imageChroma?: 'green' | 'green_soft' | 'green_shoe' | 'blue' | 'blue_soft' | 'blue_strong';
}

export interface EquippedLoadout {
  ballId: BallTypeId;
  armSupporterId: string | null;
  gloveId: string | null;
  shoesId: string | null;
}

export interface PlayerEquipStats {
  power: number; // 0..100 (Arm Supporter)
  curve: number; // 0..100 (Glove)
  speed: number; // 0..100 (Shoes)
}

export interface EconomyState {
  coins: number;
  rubies: number;
  hearts: number; // 0..7
  lastHeartRegenAt: number | null;
  dailyStep: number; // 0..6 (Day 1..Day 7, wraps back to 0 after Day 7 claimed)
  lastDailyClaimDate: string | null; // YYYY-MM-DD local date
}

export interface DailyRewardDef {
  day: number; // 1..7
  coins: number;
  rubies: number;
  rewardRarity?: 'COMMON' | 'RARE';
  label: string;
  highlight?: boolean;
}

export interface MatchRewardResult {
  coins: number;
  rubies: number;
  breakdown: string;
}

export type ArenaStageId =
  | 'wood_classic'
  | 'football_stadium'
  | 'cyber_bowl'
  | 'sumo_dohyo'
  | 'soccer_track'
  | 'f1_circuit'
  | 'space_cosmos'
  | 'desert_canyon';

export interface ArenaStage {
  id: ArenaStageId;
  name: string;
  subtitle: string;
  tag: string;
  accentColor: string;
  imageUrl: string;
  cropBottomRatio: number; // Portion of height kept from top to exclude baked-in caption pills
  hasGreenJumbotron?: boolean;
  crowdTheme: 'classic' | 'football' | 'cyber' | 'sumo' | 'racing' | 'space' | 'desert';
}

export interface PinProfile {
  id: string;
  number: number;
  name: string;
  role: string;
  stripeColor: string;
  imageUrl?: string;
  imageChroma?: 'blue' | 'green' | 'blue_soft' | 'blue_strong' | 'green_soft' | 'olive_soft' | 'navy_soft';
  size: Rank;      // SIZE: S(最大) 〜 F(最小)
  weight: Rank;    // WEIGHT: S(最重) 〜 F(最軽)
  stability: Rank; // STABILITY: S(最高安定・衝撃吸収) 〜 F(低安定・よく跳ねる)
}

export interface PinPosition {
  pinId: string;
  x: number; // -40 to +40 (lane center = 0)
  y: number; // 24 to 96 (0 = pit, 300 = foul line)
}

export interface FormationPreset {
  id: string;
  name: string;
  shortName: string;
  description: string;
  positions: { x: number; y: number }[];
}

export interface SavedTeamSetup {
  name: string;
  updatedAt: number;
  positions: PinPosition[];
  ballId: BallTypeId;
  activePinIds: string[]; // For future tournament-created player swaps
}

export type TeamTier = '特別' | '下位' | '中位' | '上位';

export interface OpponentTeam {
  id: string;
  slotNumber: number;
  tier?: TeamTier;
  name: string;
  country: string;
  city: string;
  styleTag: string;
  crestImage: string;
  crestChroma?:
    | 'blue'
    | 'blue_soft'
    | 'blue_strong'
    | 'blue_clean_p2'
    | 'green'
    | 'green_soft'
    | 'green_soft_zoom2x'
    | 'green_dino_team'
    | 'green_clean_p1'
    | 'green_clean_p2'
    | 'green_clean_k2'
    | 'none';
  accentColor: string;
  mapX: number; // % on world map
  mapY: number; // % on world map
  attackRating: number;  // 1..10
  defenseRating: number; // 1..10
  curveRating: number;   // 1..10
  preferredPresets: number[];
  preferredBalls: BallTypeId[];
  pins: PinProfile[];
}

export interface TeamSlot {
  slotNumber: number;
  team: OpponentTeam | null;
}

export interface ShotInput {
  startX: number;
  angleDeg: number;
  power: number;
  curve: number;
  ballId: BallTypeId;
  equipStats?: PlayerEquipStats;
}

export interface ShotOutcome {
  round: number;
  attacker: TeamSide;
  knockedPinIds: string[];
  knockedCount: number;
  shot: ShotInput;
}

export type RoundWinner = TeamSide | 'DRAW' | null;

export interface RoundScore {
  round: number;
  playerAttackKnocked: number | null;
  cpuAttackKnocked: number | null;
  winner: RoundWinner;
}

export type MatchTiebreakKind =
  | 'WINS'
  | 'TOTAL_PINS'
  | 'HIGH_SCORE_COUNT'
  | 'SUDDEN_DEATH'
  | 'EXACT_DRAW';

export interface MatchOutcomeDetail {
  winner: TeamSide | 'DRAW';
  tiebreaker: boolean;
  reason: MatchTiebreakKind;
  decidingPinCount?: number;
  playerPinCount?: number;
  cpuPinCount?: number;
  suddenDeathRound?: number;
}

export interface TournamentState {
  playerName: string;
  skinId: string;
  customPin: PinProfile;
  activePins: PinProfile[]; // Always 10 active starters
  benchPins: PinProfile[];  // Recruited pins waiting on bench
  positions: PinPosition[];
  ballId: BallTypeId;
  currentMatch: number; // 1..5 (6 = Champion)
  round1CandidateIds: string[];
  roundCandidateIds?: string[];
  defeatedTeamIds: string[];
  upgradePoints: number;
  pendingDraftTeamId: string | null;
  isEliminated?: boolean;
  isChampion?: boolean;
  championChestGranted?: boolean;
  savedGraduatedPlayerId?: string | null;
  pinSaveDecisionMade?: boolean;
}

export type GamePhase =
  | 'START'
  | 'TITLE'
  | 'EQUIPMENT'
  | 'STORE'
  | 'TOURNAMENT'
  | 'TOURNAMENT_CEREMONY'
  | 'TOURNAMENT_CREATE'
  | 'TOURNAMENT_BRACKET'
  | 'TOURNAMENT_FORMATION'
  | 'TOURNAMENT_REWARD'
  | 'DIRECTORY'
  | 'TEAM_SELECT'
  | 'FORMATION_HUB'
  | 'FORMATION'
  | 'STAGE_SELECT'
  | 'MATCH_INTRO'
  | 'PLAYER_AIM'
  | 'PLAYER_ROLLING'
  | 'PLAYER_REPLAY'
  | 'PLAYER_SHOT_RESULT'
  | 'CPU_THINKING'
  | 'CPU_ROLLING'
  | 'CPU_REPLAY'
  | 'CPU_SHOT_RESULT'
  | 'ROUND_SUMMARY'
  | 'MATCH_END';

export interface ReplayCameraState {
  active: boolean;
  mode?: 'hype' | 'comical' | 'pin_impact';
  zoom: number;
  focusX: number;
  focusY: number;
  focusLiftScale?: number;
  shake: number;
  slowMo: boolean;
  cutFlash?: number;
  anchorX?: number;
  anchorY?: number;
  sideYaw?: number;
  tiltRad?: number;
}

export interface SimPin {
  profile: PinProfile;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  mass: number;
  restitution: number;
  stabilityThreshold: number;
  knocked: boolean;
  fallProgress: number;
  fallAngle: number;
  spinVel: number;
  hitFlash: number;
  hitCount: number;
}

export interface SimBall {
  profile: BallProfile;
  stats: PlayerEquipStats;
  x: number;
  y: number;
  vx: number;
  vy: number;
  curveAccel: number;
  knockBonus: number;
  heavyPush: number;
  heavyMomentumRetain: number;
  radius: number;
  mass: number;
  inGutter: boolean;
  rotation: number;
  trail: { x: number; y: number }[];
}

export interface ImpactSpark {
  x: number;
  y: number;
  z?: number;
  vx?: number;
  vy?: number;
  vz?: number;
  rot?: number;
  rotVel?: number;
  life: number;
  maxLife?: number;
  color: string;
  radius: number;
  kind?:
    | 'standard'
    | 'energy_blast'
    | 'banana_piece'
    | 'heart_piece'
    | 'bone_piece'
    | 'iron_explosion'
    | 'explosion_ember'
    | 'explosion_smoke';
}

export interface SimulationState {
  ball: SimBall;
  pins: SimPin[];
  sparks: ImpactSpark[];
  elapsed: number;
  settled: boolean;
  pinsHitInShot: Set<string>;
}
