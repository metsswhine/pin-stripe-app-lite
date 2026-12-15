import {
  BALL_RADIUS,
  BALL_START_Y,
  DECK_X_LIMIT,
  DECK_Y_MAX,
  DECK_Y_MIN,
  LANE_HALF_WIDTH,
  getBallById,
  getPinMass,
  getPinRadius,
  getPinRestitution,
  getPinStabilityThreshold,
} from '../data/pins';
import {
  ImpactSpark,
  PinPosition,
  PinProfile,
  PlayerEquipStats,
  ShotInput,
  SimPin,
  SimulationState,
} from '../types/game';

const MAX_ACTIVE_SPARKS = 140;
const MAX_SCATTER_SPARKS = 56;
const BANANA_COLORS = ['#FDE047', '#FACC15', '#FEF08A', '#FBBF24'];
const HEART_COLORS = ['#FB7185', '#F43F5E', '#EC4899', '#F472B6', '#FF4D7D', '#FBCFE8'];
const BONE_COLORS = ['#F8F6EE', '#EFECE0', '#E7E2D1'];
const IRON_EMBER_COLORS = ['#FEF08A', '#FACC15', '#FB923C', '#F97316', '#EF4444'];

function isEnergyBallId(ballId: string): boolean {
  return ballId === 'energy' || ballId === 'blue' || ballId === 'weakblue';
}

function spawnIronExplosion(
  sparks: ImpactSpark[],
  x: number,
  y: number,
  impulseMag: number,
  includeCoreBlast: boolean
): void {
  const radius = clamp(impulseMag / 28, 20, 34);
  if (includeCoreBlast && sparks.length < MAX_ACTIVE_SPARKS) {
    sparks.push({
      x,
      y,
      life: 1,
      maxLife: 1,
      color: '#F97316',
      radius,
      kind: 'iron_explosion',
    });
  }

  const smokeCount = includeCoreBlast ? 4 : 1;
  for (let i = 0; i < smokeCount && sparks.length < MAX_ACTIVE_SPARKS; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = 10 + Math.random() * 22;
    const maxLife = 0.72 + Math.random() * 0.35;
    sparks.push({
      x: x + (Math.random() - 0.5) * 6,
      y: y + (Math.random() - 0.5) * 6,
      z: 4 + Math.random() * 8,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 6,
      vz: 26 + Math.random() * 28,
      life: maxLife,
      maxLife,
      color: i % 2 === 0 ? '#334155' : '#1E293B',
      radius: (includeCoreBlast ? 8.5 : 5.5) + Math.random() * 5,
      kind: 'explosion_smoke',
    });
  }

  const emberCap = Math.min(MAX_ACTIVE_SPARKS, MAX_SCATTER_SPARKS + 24);
  const emberCount = includeCoreBlast ? 8 : 3;
  for (let i = 0; i < emberCount && sparks.length < emberCap; i++) {
    const ang = (Math.PI * 2 * i) / emberCount + (Math.random() - 0.5) * 0.6;
    const spd = 38 + Math.random() * 68;
    const maxLife = 0.55 + Math.random() * 0.35;
    sparks.push({
      x: x + (Math.random() - 0.5) * 4,
      y: y + (Math.random() - 0.5) * 4,
      z: 4 + Math.random() * 8,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 10,
      vz: 66 + Math.random() * 84,
      life: maxLife,
      maxLife,
      color: IRON_EMBER_COLORS[i % IRON_EMBER_COLORS.length],
      radius: 2.6 + Math.random() * 2.2,
      kind: 'explosion_ember',
    });
  }
}

function spawnBoneBurst(sparks: ImpactSpark[], x: number, y: number, count: number): void {
  const cap = Math.min(MAX_ACTIVE_SPARKS, MAX_SCATTER_SPARKS);
  const available = Math.max(0, cap - sparks.length);
  const actual = Math.min(count, available);
  for (let i = 0; i < actual; i++) {
    const angle = (Math.PI * 2 * i) / Math.max(1, actual) + (Math.random() - 0.5) * 0.7;
    const speed = 26 + Math.random() * 48;
    const maxLife = 0.95 + Math.random() * 0.4;
    sparks.push({
      x: x + (Math.random() - 0.5) * 4,
      y: y + (Math.random() - 0.5) * 4,
      z: 6 + Math.random() * 8,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 9,
      vz: 68 + Math.random() * 72,
      rot: Math.random() * Math.PI * 2,
      rotVel: (Math.random() < 0.5 ? -1 : 1) * (5.6 + Math.random() * 6.8),
      life: maxLife,
      maxLife,
      color: BONE_COLORS[i % BONE_COLORS.length],
      radius: 4.8 + Math.random() * 2.2,
      kind: 'bone_piece',
    });
  }
}

function spawnBananaBurst(sparks: ImpactSpark[], x: number, y: number, count: number): void {
  const cap = Math.min(MAX_ACTIVE_SPARKS, MAX_SCATTER_SPARKS);
  const available = Math.max(0, cap - sparks.length);
  const actual = Math.min(count, available);
  for (let i = 0; i < actual; i++) {
    const angle = (Math.PI * 2 * i) / Math.max(1, actual) + (Math.random() - 0.5) * 0.65;
    const speed = 28 + Math.random() * 54;
    const maxLife = 1.05 + Math.random() * 0.45;
    sparks.push({
      x: x + (Math.random() - 0.5) * 4,
      y: y + (Math.random() - 0.5) * 4,
      z: 6 + Math.random() * 9,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 10,
      vz: 72 + Math.random() * 82,
      rot: Math.random() * Math.PI * 2,
      rotVel: (Math.random() < 0.5 ? -1 : 1) * (6.2 + Math.random() * 7.2),
      life: maxLife,
      maxLife,
      color: BANANA_COLORS[i % BANANA_COLORS.length],
      radius: 5.5 + Math.random() * 2.8,
      kind: 'banana_piece',
    });
  }
}

function spawnHeartBurst(sparks: ImpactSpark[], x: number, y: number, count: number): void {
  const cap = Math.min(MAX_ACTIVE_SPARKS, MAX_SCATTER_SPARKS);
  const available = Math.max(0, cap - sparks.length);
  const actual = Math.min(count, available);
  for (let i = 0; i < actual; i++) {
    const angle = (Math.PI * 2 * i) / Math.max(1, actual) + (Math.random() - 0.5) * 0.7;
    const speed = 22 + Math.random() * 46;
    const maxLife = 1.1 + Math.random() * 0.5;
    sparks.push({
      x: x + (Math.random() - 0.5) * 5,
      y: y + (Math.random() - 0.5) * 5,
      z: 7 + Math.random() * 10,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 8,
      vz: 54 + Math.random() * 68,
      rot: (Math.random() - 0.5) * 0.9,
      rotVel: (Math.random() < 0.5 ? -1 : 1) * (2.6 + Math.random() * 3.8),
      life: maxLife,
      maxLife,
      color: HEART_COLORS[i % HEART_COLORS.length],
      radius: 4.6 + Math.random() * 3.2,
      kind: 'heart_piece',
    });
  }
}

export interface PhysicsCallbacks {
  onPinHit?: (intensity: number, isStable: boolean, pinId: string) => void;
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/**
 * Resolves valid non-overlapping placement inside the pin deck during formation drag.
 */
export function resolvePinPlacement(
  movingPinId: string,
  desiredX: number,
  desiredY: number,
  currentPositions: PinPosition[],
  profiles: PinProfile[]
): { x: number; y: number } {
  const profileMap = new Map(profiles.map((p) => [p.id, p]));
  const movingProfile = profileMap.get(movingPinId);
  const movingRadius = movingProfile ? getPinRadius(movingProfile.size) : 5.2;

  let x = clamp(desiredX, -DECK_X_LIMIT, DECK_X_LIMIT);
  let y = clamp(desiredY, DECK_Y_MIN, DECK_Y_MAX);

  for (let iter = 0; iter < 6; iter++) {
    for (const other of currentPositions) {
      if (other.pinId === movingPinId) continue;
      const otherProfile = profileMap.get(other.pinId);
      const otherRadius = otherProfile ? getPinRadius(otherProfile.size) : 5.2;
      const minDist = movingRadius + otherRadius + 2.4;

      const dx = x - other.x;
      const dy = y - other.y;
      const distSq = dx * dx + dy * dy;

      if (distSq < minDist * minDist) {
        const dist = Math.sqrt(distSq);
        if (dist < 0.001) {
          x += minDist * 0.7;
          y -= minDist * 0.7;
        } else {
          const push = minDist - dist;
          x += (dx / dist) * push;
          y += (dy / dist) * push;
        }
        x = clamp(x, -DECK_X_LIMIT, DECK_X_LIMIT);
        y = clamp(y, DECK_Y_MIN, DECK_Y_MAX);
      }
    }
  }

  return { x, y };
}

/**
 * Computes lateral curve acceleration from Glove curve stat (0..100) and normalized drag curve input (-1..1).
 * Unequipped (0) still gives a gentle baseline curve so aiming remains playable.
 */
export function getCurveAcceleration(curveStat: number, curveInput: number): number {
  const norm = clamp(curveStat, 0, 100) / 100;
  const maxAccel = 22 + norm * 165;
  return clamp(curveInput, -1, 1) * maxAccel;
}

export function getSpeedMultiplierFromStat(speedStat: number): number {
  const norm = clamp(speedStat, 0, 100) / 100;
  return 0.84 + norm * 0.48; // 0 -> 0.84 (weakest baseline), 100 -> 1.32
}

export function createSimulationState(
  profiles: PinProfile[],
  positions: PinPosition[],
  shot: ShotInput
): SimulationState {
  const posMap = new Map(positions.map((p) => [p.pinId, p]));
  const ballProfile = getBallById(shot.ballId);
  const stats: PlayerEquipStats = {
    power: clamp(shot.equipStats?.power ?? 0, 0, 100),
    curve: clamp(shot.equipStats?.curve ?? 0, 0, 100),
    speed: clamp(shot.equipStats?.speed ?? 0, 0, 100),
  };

  const pins: SimPin[] = profiles.map((profile) => {
    const pos = posMap.get(profile.id) ?? { pinId: profile.id, x: 0, y: 60 };
    return {
      profile,
      x: pos.x,
      y: pos.y,
      vx: 0,
      vy: 0,
      radius: getPinRadius(profile.size),
      mass: getPinMass(profile.weight),
      restitution: getPinRestitution(profile.stability),
      stabilityThreshold: getPinStabilityThreshold(profile.weight, profile.size, profile.stability),
      knocked: false,
      fallProgress: 0,
      fallAngle: 0,
      spinVel: 0,
      hitFlash: 0,
      hitCount: 0,
    };
  });

  const clampedPower = clamp(shot.power, 0.35, 1.0);

  // SPEED stat (Shoes, 0..100) increases ball launch velocity
  const speedMultiplier = getSpeedMultiplierFromStat(stats.speed);
  const speed = (180 + clampedPower * 180) * speedMultiplier;
  const rad = (clamp(shot.angleDeg, -22, 22) * Math.PI) / 180;

  // POWER stat (Arm Supporter, 0..100) increases ball mass, push force, knockdown & drive-through momentum
  const powerNorm = stats.power / 100;
  const ballMass = 5.4 + powerNorm * 5.2; // 0 -> 5.4, 100 -> 10.6
  const heavyPush = 0.82 + powerNorm * 0.62; // 0 -> 0.82, 100 -> 1.44
  const knockBonus = 0.86 + powerNorm * 0.36 + (stats.speed / 100) * 0.1; // Weakest baseline at 0 -> 0.86
  const heavyMomentumRetain = clamp(0.74 + powerNorm * 0.24, 0.74, 0.98);

  const curveAccel = getCurveAcceleration(stats.curve, shot.curve);

  const clampedStartX = clamp(
    shot.startX,
    -LANE_HALF_WIDTH + BALL_RADIUS + 1,
    LANE_HALF_WIDTH - BALL_RADIUS - 1
  );

  return {
    ball: {
      profile: ballProfile,
      stats,
      x: clampedStartX,
      y: BALL_START_Y,
      vx: Math.sin(rad) * speed,
      vy: -Math.cos(rad) * speed,
      curveAccel,
      knockBonus,
      heavyPush,
      heavyMomentumRetain,
      radius: BALL_RADIUS,
      mass: ballMass,
      inGutter: false,
      rotation: 0,
      trail:
        isEnergyBallId(ballProfile.id) || ballProfile.id === 'tekyu'
          ? [{ x: clampedStartX, y: BALL_START_Y }]
          : [],
    },
    pins,
    sparks: [],
    elapsed: 0,
    settled: false,
    pinsHitInShot: new Set<string>(),
  };
}

export function stepPhysics(
  state: SimulationState,
  dt: number,
  callbacks?: PhysicsCallbacks
): void {
  if (state.settled) return;

  const subSteps = 4;
  const subDt = dt / subSteps;
  state.elapsed += dt;

  for (let s = 0; s < subSteps; s++) {
    const { ball, pins } = state;

    // Apply curve acceleration on the lane before hitting the rear pit
    if (!ball.inGutter && ball.y > 24 && Math.abs(ball.vy) > 60) {
      ball.vx += ball.curveAccel * subDt;
    }

    // 1. Move ball
    ball.x += ball.vx * subDt;
    ball.y += ball.vy * subDt;
    ball.rotation += Math.hypot(ball.vx, ball.vy) * subDt * 0.14;

    const ballFriction = ball.inGutter ? 0.996 : 0.9985;
    ball.vx *= ballFriction;
    ball.vy *= ballFriction;

    // Check gutter entry
    if (!ball.inGutter && ball.y > 10 && Math.abs(ball.x) > LANE_HALF_WIDTH - ball.radius * 0.35) {
      ball.inGutter = true;
      ball.vx = 0;
      ball.curveAccel = 0;
    }

    if (ball.inGutter) {
      const gutterX = ball.x < 0 ? -(LANE_HALF_WIDTH + 5) : LANE_HALF_WIDTH + 5;
      ball.x += (gutterX - ball.x) * 0.35;
      ball.vx = 0;
    }

    // 2. Ball vs Pins collisions
    if (!ball.inGutter && ball.y > -20) {
      for (const pin of pins) {
        if (pin.knocked && pin.fallProgress > 0.75) continue;

        const dx = pin.x - ball.x;
        const dy = pin.y - ball.y;
        const minDist = ball.radius + pin.radius;
        const distSq = dx * dx + dy * dy;

        if (distSq < minDist * minDist && distSq > 0.0001) {
          const dist = Math.sqrt(distSq);
          const nx = dx / dist;
          const ny = dy / dist;

          const overlap = minDist - dist;
          const totalInvMass = 1 / ball.mass + 1 / pin.mass;
          ball.x -= nx * overlap * ((1 / ball.mass) / totalInvMass);
          ball.y -= ny * overlap * ((1 / ball.mass) / totalInvMass);
          pin.x += nx * overlap * ((1 / pin.mass) / totalInvMass);
          pin.y += ny * overlap * ((1 / pin.mass) / totalInvMass);

          const rvx = pin.vx - ball.vx;
          const rvy = pin.vy - ball.vy;
          const velAlongNormal = rvx * nx + rvy * ny;

          if (velAlongNormal < 0) {
            const e = clamp(0.12 + pin.restitution * 0.96, 0.28, 1.04);
            const j = (-(1 + e) * velAlongNormal) / totalInvMass;

            const impulseX = j * nx;
            const impulseY = j * ny;

            // Arm Supporter POWER keeps more forward drive through pins
            const heavyMomentumRetain = ball.heavyMomentumRetain;
            ball.vx -= (impulseX / ball.mass) * (1.15 - heavyMomentumRetain * 0.35);
            ball.vy -= (impulseY / ball.mass) * (1.15 - heavyMomentumRetain * 0.35);

            // High STABILITY (S/A) absorbs extra ball energy
            if (pin.profile.stability === 'S') {
              ball.vx *= 0.76;
              ball.vy *= 0.78;
            } else if (pin.profile.stability === 'A') {
              ball.vx *= 0.85;
              ball.vy *= 0.86;
            }

            // HEAVY ball & lively restitution launch struck pins far out of the lane
            const launchScale = (0.96 + pin.restitution * 0.52) * ball.heavyPush;
            pin.vx += (impulseX / pin.mass) * launchScale;
            pin.vy += (impulseY / pin.mass) * launchScale;

            // SIZE increases glancing torque; SPEED ball gives knockdown bonus
            const sizeTorqueBonus =
              pin.profile.size === 'S'
                ? 1.15
                : pin.profile.size === 'A'
                ? 1.10
                : pin.profile.size === 'B'
                ? 1.05
                : 1.0;
            const knockForce = Math.abs(j) * sizeTorqueBonus * ball.knockBonus;

            pin.hitFlash = 1;
            pin.hitCount += 1;

            if (!pin.knocked && knockForce >= pin.stabilityThreshold) {
              pin.knocked = true;
              pin.fallAngle = Math.atan2(ny, nx);
              pin.spinVel = nx * -ny * 14 + (Math.random() - 0.5) * 8;
            } else if (!pin.knocked) {
              pin.vx *= 0.32;
              pin.vy *= 0.32;
            }

            if (!state.pinsHitInShot.has(pin.profile.id)) {
              state.pinsHitInShot.add(pin.profile.id);
            }

            const hitX = ball.x + nx * ball.radius;
            const hitY = ball.y + ny * ball.radius;
            const ballId = ball.profile.id;
            const isEnergy = isEnergyBallId(ballId);
            const isIron = ballId === 'tekyu';
            const energyBlastColor =
              ballId === 'blue' ? '#38BDF8' : ballId === 'weakblue' ? '#BAE6FD' : '#F59E0B';
            const energyRadiusScale = ballId === 'weakblue' ? 0.78 : 1;

            if (isIron) {
              spawnIronExplosion(state.sparks, hitX, hitY, Math.abs(j), true);
            } else {
              state.sparks.push({
                x: hitX,
                y: hitY,
                life: 1,
                color: isEnergy
                  ? energyBlastColor
                  : ballId === 'banana'
                  ? '#FACC15'
                  : ballId === 'heart'
                  ? '#F472B6'
                  : ballId === 'skul'
                  ? '#E2E8F0'
                  : pin.profile.stability === 'S' || pin.profile.stability === 'A'
                  ? '#38BDF8'
                  : '#F59E0B',
                radius: isEnergy
                  ? clamp(Math.abs(j) / 26, 18, 32) * energyRadiusScale
                  : clamp(Math.abs(j) / 60, 4, 15),
                kind: isEnergy ? 'energy_blast' : 'standard',
              });
              if (ballId === 'banana') {
                spawnBananaBurst(state.sparks, hitX, hitY, 4);
              } else if (ballId === 'heart') {
                spawnHeartBurst(state.sparks, hitX, hitY, 5);
              } else if (ballId === 'skul') {
                spawnBoneBurst(state.sparks, hitX, hitY, 3);
              }
            }

            callbacks?.onPinHit?.(
              clamp(Math.abs(j) / 650, 0.15, 1),
              pin.profile.stability === 'S' || pin.profile.stability === 'A',
              pin.profile.id
            );
          }
        }
      }
    }

    // 3. Pin vs Pin collisions (chain reactions)
    for (let i = 0; i < pins.length; i++) {
      for (let k = i + 1; k < pins.length; k++) {
        const a = pins[i];
        const b = pins[k];

        const aSpeed = Math.hypot(a.vx, a.vy);
        const bSpeed = Math.hypot(b.vx, b.vy);
        if (aSpeed < 8 && bSpeed < 8) continue;

        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const minDist = a.radius + b.radius;
        const distSq = dx * dx + dy * dy;

        if (distSq < minDist * minDist && distSq > 0.0001) {
          const dist = Math.sqrt(distSq);
          const nx = dx / dist;
          const ny = dy / dist;

          const overlap = minDist - dist;
          const invMassSum = 1 / a.mass + 1 / b.mass;
          a.x -= nx * overlap * ((1 / a.mass) / invMassSum);
          a.y -= ny * overlap * ((1 / a.mass) / invMassSum);
          b.x += nx * overlap * ((1 / b.mass) / invMassSum);
          b.y += ny * overlap * ((1 / b.mass) / invMassSum);

          const rvx = b.vx - a.vx;
          const rvy = b.vy - a.vy;
          const velAlongNormal = rvx * nx + rvy * ny;

          if (velAlongNormal < 0) {
            const e = clamp((a.restitution + b.restitution) * 0.5 + 0.16, 0.35, 0.98);
            const j = (-(1 + e) * velAlongNormal) / invMassSum;

            const ix = j * nx;
            const iy = j * ny;
            const scatterBoost = 1.14;

            a.vx -= (ix / a.mass) * scatterBoost;
            a.vy -= (iy / a.mass) * scatterBoost;
            b.vx += (ix / b.mass) * scatterBoost;
            b.vy += (iy / b.mass) * scatterBoost;

            if (!b.knocked && Math.abs(j) * 1.15 >= b.stabilityThreshold) {
              b.knocked = true;
              b.fallAngle = Math.atan2(ny, nx);
              b.spinVel = (Math.random() - 0.5) * 12;
              b.hitFlash = 1;
              callbacks?.onPinHit?.(
                clamp(Math.abs(j) / 500, 0.12, 0.8),
                b.profile.stability === 'S' || b.profile.stability === 'A',
                b.profile.id
              );
            }
            if (!a.knocked && Math.abs(j) * 1.15 >= a.stabilityThreshold) {
              a.knocked = true;
              a.fallAngle = Math.atan2(-ny, -nx);
              a.spinVel = (Math.random() - 0.5) * 12;
              a.hitFlash = 1;
              callbacks?.onPinHit?.(
                clamp(Math.abs(j) / 500, 0.12, 0.8),
                a.profile.stability === 'S' || a.profile.stability === 'A',
                a.profile.id
              );
            }

            if (Math.abs(j) > 90) {
              const midX = (a.x + b.x) * 0.5;
              const midY = (a.y + b.y) * 0.5;
              const ballId = ball.profile.id;
              const isEnergy = isEnergyBallId(ballId);
              const isIron = ballId === 'tekyu';
              const isBlueEnergy = ballId === 'blue' || ballId === 'weakblue';
              if (isIron) {
                spawnIronExplosion(state.sparks, midX, midY, Math.abs(j), false);
              } else {
                state.sparks.push({
                  x: midX,
                  y: midY,
                  life: isEnergy ? 0.95 : 0.8,
                  color: isEnergy
                    ? isBlueEnergy
                      ? state.sparks.length % 3 === 0
                        ? '#E0F2FE'
                        : '#38BDF8'
                      : state.sparks.length % 3 === 0
                      ? '#38BDF8'
                      : '#FBBF24'
                    : ballId === 'heart'
                    ? '#F472B6'
                    : ballId === 'skul'
                    ? '#F1F5F9'
                    : '#FBBF24',
                  radius: isEnergy ? (ballId === 'weakblue' ? 8.5 : 11) : 6,
                  kind: 'standard',
                });
                if (ballId === 'banana') {
                  spawnBananaBurst(state.sparks, midX, midY, 1);
                } else if (ballId === 'heart') {
                  spawnHeartBurst(state.sparks, midX, midY, 1);
                } else if (ballId === 'skul' && state.sparks.length % 2 === 0) {
                  spawnBoneBurst(state.sparks, midX, midY, 1);
                }
              }
            }
          }
        }
      }
    }

    // 4. Pin friction damping, off-lane flight & falling animation
    for (const pin of pins) {
      pin.x += pin.vx * subDt;
      pin.y += pin.vy * subDt;

      const isFarOut = Math.abs(pin.x) > LANE_HALF_WIDTH + 34 || pin.y < -14;
      const frictionRate = !pin.knocked
        ? 12.0
        : isFarOut
        ? 5.8
        : 2.35 - pin.restitution * 0.85;
      const damping = Math.exp(-frictionRate * subDt);
      pin.vx *= damping;
      pin.vy *= damping;

      if (pin.knocked) {
        // Knocked pins can fly freely off the lane/gutters; only soft-bound far off-screen
        if (pin.y < -18) {
          pin.y = -18;
          pin.vy *= -0.45;
        }
        const outerLimit = LANE_HALF_WIDTH + 52;
        if (Math.abs(pin.x) > outerLimit) {
          pin.x = Math.sign(pin.x) * outerLimit;
          pin.vx *= -0.35;
        }
      } else {
        // Standing pins remain inside the lane
        if (pin.y < 6) {
          pin.y = 6;
          pin.vy *= -0.25;
        }
        if (Math.abs(pin.x) > LANE_HALF_WIDTH - 1) {
          pin.x = Math.sign(pin.x) * (LANE_HALF_WIDTH - 1);
          pin.vx *= -0.3;
        }
      }

      if (pin.knocked && pin.fallProgress < 1) {
        pin.fallProgress = Math.min(1, pin.fallProgress + subDt * 2.8);
        pin.fallAngle += pin.spinVel * subDt;
      }

      if (pin.hitFlash > 0) {
        pin.hitFlash = Math.max(0, pin.hitFlash - subDt * 2.5);
      }
    }
  }

  if (state.ball.y > -10) {
    state.ball.trail.push({ x: state.ball.x, y: state.ball.y });
    const ballId = state.ball.profile.id;
    const maxTrailLen = isEnergyBallId(ballId)
      ? 240
      : ballId === 'tekyu'
      ? 38
      : 22;
    if (state.ball.trail.length > maxTrailLen) {
      state.ball.trail.shift();
    }
  }

  for (let i = state.sparks.length - 1; i >= 0; i--) {
    const sp = state.sparks[i];
    if (sp.kind === 'banana_piece' || sp.kind === 'bone_piece') {
      sp.x += (sp.vx ?? 0) * dt;
      sp.y += (sp.vy ?? 0) * dt;
      sp.z = (sp.z ?? 0) + (sp.vz ?? 0) * dt;
      sp.vz = (sp.vz ?? 0) - 235 * dt;
      if (sp.z <= 0) {
        sp.z = 0;
        if ((sp.vz ?? 0) < -28) {
          sp.vz = Math.abs(sp.vz ?? 0) * 0.42;
          sp.vx = (sp.vx ?? 0) * 0.78;
          sp.vy = (sp.vy ?? 0) * 0.78;
        } else {
          sp.vz = 0;
          sp.vx = (sp.vx ?? 0) * 0.86;
          sp.vy = (sp.vy ?? 0) * 0.86;
          sp.rotVel = (sp.rotVel ?? 0) * 0.86;
        }
      }
      sp.rot = (sp.rot ?? 0) + (sp.rotVel ?? 0) * dt;
      sp.life -= dt;
    } else if (sp.kind === 'heart_piece') {
      const drag = Math.exp(-1.35 * dt);
      sp.vx = (sp.vx ?? 0) * drag;
      sp.vy = (sp.vy ?? 0) * drag;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.z = Math.max(0, (sp.z ?? 0) + (sp.vz ?? 0) * dt);
      sp.vz = (sp.vz ?? 0) - 96 * dt;
      sp.rot = (sp.rot ?? 0) + (sp.rotVel ?? 0) * dt;
      sp.life -= dt;
    } else if (sp.kind === 'explosion_ember') {
      const drag = Math.exp(-1.2 * dt);
      sp.vx = (sp.vx ?? 0) * drag;
      sp.vy = (sp.vy ?? 0) * drag;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.z = (sp.z ?? 0) + (sp.vz ?? 0) * dt;
      sp.vz = (sp.vz ?? 0) - 260 * dt;
      if (sp.z <= 0) {
        sp.z = 0;
        sp.vz = Math.abs(sp.vz ?? 0) * 0.38;
      }
      sp.life -= dt;
    } else if (sp.kind === 'explosion_smoke') {
      const drag = Math.exp(-2.4 * dt);
      sp.vx = (sp.vx ?? 0) * drag;
      sp.vy = (sp.vy ?? 0) * drag;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.z = (sp.z ?? 0) + (sp.vz ?? 0) * dt;
      sp.life -= dt;
    } else {
      const decayRate =
        sp.kind === 'iron_explosion' ? 1.95 : sp.kind === 'energy_blast' ? 1.75 : 3.2;
      sp.life -= dt * decayRate;
    }
    if (sp.life <= 0) {
      state.sparks.splice(i, 1);
    }
  }

  const ballDone =
    state.ball.y < -18 ||
    (Math.hypot(state.ball.vx, state.ball.vy) < 12 && state.elapsed > 0.7);
  const pinsSettled = state.pins.every(
    (p) =>
      (!p.knocked || p.fallProgress >= 0.98) &&
      (Math.hypot(p.vx, p.vy) < 12 ||
        Math.abs(p.x) > LANE_HALF_WIDTH + 45 ||
        p.y < -16)
  );

  if ((ballDone && pinsSettled && state.elapsed > 0.9) || state.elapsed > 4.6) {
    for (const pin of state.pins) {
      if (pin.knocked) pin.fallProgress = 1;
    }
    state.settled = true;
  }
}

export interface FormationDefenseSummary {
  avgSpacing: number;
  frontArmorLabel: string;
  chainRiskLabel: string;
  spreadScore: number;
}

export function evaluateFormationMetrics(
  positions: PinPosition[],
  profiles: PinProfile[]
): FormationDefenseSummary {
  const profileMap = new Map(profiles.map((p) => [p.id, p]));
  let minPairSum = 0;
  let closePairs = 0;
  let frontStability = 0;
  let frontCount = 0;

  for (let i = 0; i < positions.length; i++) {
    const a = positions[i];
    const profA = profileMap.get(a.pinId);
    if (a.y >= 62 && profA) {
      frontStability +=
        getPinStabilityThreshold(profA.weight, profA.size, profA.stability) +
        (1 - getPinRestitution(profA.stability)) * 80;
      frontCount++;
    }

    let nearest = 999;
    for (let j = 0; j < positions.length; j++) {
      if (i === j) continue;
      const b = positions[j];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d < nearest) nearest = d;
      if (i < j && d < 18.5) closePairs++;
    }
    minPairSum += nearest;
  }

  const avgSpacing = minPairSum / Math.max(1, positions.length);
  const spreadScore = Math.round(clamp(((avgSpacing - 14) / 14) * 100, 15, 98));
  const avgFront = frontCount > 0 ? frontStability / frontCount : 170;

  const frontArmorLabel = avgFront >= 265 ? '鉄壁' : avgFront >= 210 ? '堅実' : '標準';
  const chainRiskLabel = closePairs <= 2 ? '低（分散）' : closePairs <= 6 ? '中（標準）' : '高（密集）';

  return {
    avgSpacing: Math.round(avgSpacing * 10) / 10,
    frontArmorLabel,
    chainRiskLabel,
    spreadScore,
  };
}
