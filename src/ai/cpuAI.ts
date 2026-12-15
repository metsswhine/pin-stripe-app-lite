import {
  BALL_TYPES,
  FORMATION_PRESETS,
  TRIANGLE_COORDS,
  getPinMass,
  getPinRestitution,
} from '../data/pins';
import { computeCpuEquipStats } from '../data/progression';
import { createSimulationState, stepPhysics } from '../physics/bowlingPhysics';
import {
  BallTypeId,
  OpponentTeam,
  PinPosition,
  PinProfile,
  RoundScore,
  ShotInput,
} from '../types/game';

/**
 * CPU Defense Strategy:
 * - Round 1: Always starts with the classic triangle formation ("基本").
 * - Round 2+: Uses the rival team's preferred soccer formations and assigns
 *   high-WEIGHT / high-STABILITY pins to exposed frontline/center slots.
 */
export function chooseCpuFormation(
  cpuPins: PinProfile[],
  round: number,
  history: RoundScore[],
  rivalTeam?: OpponentTeam
): { positions: PinPosition[]; strategyName: string } {
  if (round === 1) {
    return {
      positions: cpuPins.map((pin, i) => ({
        pinId: pin.id,
        x: TRIANGLE_COORDS[i].x,
        y: TRIANGLE_COORDS[i].y,
      })),
      strategyName: FORMATION_PRESETS[0].name,
    };
  }

  const lastRound = history[history.length - 1];
  const playerScoredHigh = (lastRound?.playerAttackKnocked ?? 0) >= 7;

  let presetIndex: number;
  if (playerScoredHigh) {
    presetIndex = round % 2 === 0 ? 3 : 2; // 3-4-2-1 or 4-2-3-1
  } else if (rivalTeam && rivalTeam.preferredPresets.length > 0) {
    presetIndex = rivalTeam.preferredPresets[(round - 1) % rivalTeam.preferredPresets.length];
  } else {
    presetIndex = ((round - 1) % (FORMATION_PRESETS.length - 1)) + 1;
  }

  const preset = FORMATION_PRESETS[presetIndex] ?? FORMATION_PRESETS[0];

  const sortedSlots = [...preset.positions]
    .map((pos, idx) => ({
      ...pos,
      idx,
      exposure: pos.y * 1.2 - Math.abs(pos.x) * 0.65,
    }))
    .sort((a, b) => b.exposure - a.exposure);

  const sortedPins = [...cpuPins].sort((a, b) => {
    const scoreA = getPinMass(a.weight) * 1.35 + (1 - getPinRestitution(a.stability)) * 2.4;
    const scoreB = getPinMass(b.weight) * 1.35 + (1 - getPinRestitution(b.stability)) * 2.4;
    return scoreB - scoreA;
  });

  const positions: PinPosition[] = sortedPins.map((pin, idx) => ({
    pinId: pin.id,
    x: sortedSlots[idx].x,
    y: sortedSlots[idx].y,
  }));

  return {
    positions,
    strategyName: preset.name,
  };
}

export function chooseCpuBall(round: number, rivalTeam?: OpponentTeam): BallTypeId {
  if (round === 1 && !rivalTeam) return 'normal';
  if (rivalTeam && rivalTeam.preferredBalls.length > 0) {
    return rivalTeam.preferredBalls[(round - 1) % rivalTeam.preferredBalls.length];
  }
  const pool: BallTypeId[] = ['balance', 'speed', 'curve', 'heavy'];
  return pool[(round - 1) % pool.length];
}

/**
 * CPU Offense Strategy:
 * Evaluates candidate shot positions & curve inputs against the player's actual pin placement,
 * then adds beginner-friendly human variance.
 */
export function computeCpuShot(
  playerPins: PinProfile[],
  playerPositions: PinPosition[],
  round: number,
  rivalTeam?: OpponentTeam
): ShotInput {
  const ballId = chooseCpuBall(round, rivalTeam);
  const ballProfile = BALL_TYPES.find((b) => b.id === ballId) ?? BALL_TYPES[0];
  const isBananaMaxCurve = rivalTeam?.id === 'bananas_united' && ballProfile.id === 'banana';
  const cpuEquipStats = computeCpuEquipStats(rivalTeam, round, ballProfile.id);
  const candidates: { shot: ShotInput; knocked: number }[] = [];

  const startXs = isBananaMaxCurve ? [-30, -22, -14, -6, 6, 14, 22, 30] : [-24, -12, 0, 12, 24];
  const curves = isBananaMaxCurve ? [-1.0, -0.82, -0.65, 0.65, 0.82, 1.0] : [-0.65, 0, 0.65];
  const angleFactors = isBananaMaxCurve ? [3.5, 8.0] : [4.0];
  const power = 0.76 + Math.min(0.12, round * 0.02);

  for (const startX of startXs) {
    for (const curve of curves) {
      for (const angleFactor of angleFactors) {
        const shot: ShotInput = {
          startX,
          angleDeg: -curve * angleFactor,
          power,
          curve,
          ballId: ballProfile.id,
          equipStats: cpuEquipStats,
        };
        const sim = createSimulationState(playerPins, playerPositions, shot);

        for (let step = 0; step < 84; step++) {
          stepPhysics(sim, 1 / 30);
          if (sim.settled) break;
        }

        const knocked = sim.pins.filter((p) => p.knocked).length;
        candidates.push({ shot, knocked });
      }
    }
  }

  candidates.sort((a, b) => b.knocked - a.knocked);

  const poolSize = Math.min(3, candidates.length);
  const chosen = candidates[Math.floor(Math.random() * poolSize)].shot;

  const jitterX = (Math.random() - 0.5) * (isBananaMaxCurve ? 5 : 8);
  const jitterCurve = (Math.random() - 0.5) * (isBananaMaxCurve ? 0.16 : 0.3);
  const jitterPower = (Math.random() - 0.5) * 0.14;
  const rawCurve = Math.max(-1, Math.min(1, chosen.curve + jitterCurve));
  const finalCurve = isBananaMaxCurve
    ? Math.sign(chosen.curve || 1) * Math.max(0.65, Math.abs(rawCurve))
    : rawCurve;

  return {
    startX: Math.max(-34, Math.min(34, chosen.startX + jitterX)),
    angleDeg: chosen.angleDeg,
    power: Math.max(0.55, Math.min(0.95, chosen.power + jitterPower)),
    curve: finalCurve,
    ballId: chosen.ballId,
    equipStats: cpuEquipStats,
  };
}
