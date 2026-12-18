import React, { useEffect, useRef, useState } from 'react';
import {
  BALL_RADIUS,
  BALL_START_Y,
  BALL_TYPES,
  LANE_HALF_WIDTH,
  LANE_LENGTH,
  getBallById,
  getPinRadius,
} from '../data/pins';
import { clamp, getCurveAcceleration, getSpeedMultiplierFromStat } from '../physics/bowlingPhysics';
import { soundFx } from '../audio/soundFx';
import { getCachedCutout, loadCutoutAsset, preloadPinCutouts } from '../utils/chromaKey';
import {
  ArenaStage,
  BallProfile,
  BallTypeId,
  PinPosition,
  PinProfile,
  PlayerEquipStats,
  ReplayCameraState,
  ShotInput,
  SimPin,
  SimulationState,
  TeamSide,
} from '../types/game';

interface BowlingLaneCanvasProps {
  defendingTeam: TeamSide;
  stage: ArenaStage;
  pins: PinProfile[];
  positions: PinPosition[];
  simulation: SimulationState | null;
  replayCamera?: ReplayCameraState | null;
  canAim: boolean;
  startX: number;
  selectedBallId: BallTypeId;
  playerEquipStats?: PlayerEquipStats;
  onChangeStartX: (x: number) => void;
  onLaunchShot: (shot: ShotInput) => void;
  onInspectPin?: (pin: PinProfile) => void;
}

interface PullState {
  active: boolean;
  originClientX: number;
  originClientY: number;
  currentClientX: number;
  currentClientY: number;
  curve: number;
  power: number;
  readyToFire: boolean;
}

const INITIAL_PULL: PullState = {
  active: false,
  originClientX: 0,
  originClientY: 0,
  currentClientX: 0,
  currentClientY: 0,
  curve: 0,
  power: 0,
  readyToFire: false,
};

interface StageDrawRect {
  srcW: number;
  srcH: number;
  drawX: number;
  drawY: number;
  drawW: number;
  drawH: number;
}

// Precomputed deterministic spectator anchor slots on left/right bleachers (in original 0..1 image coords)
const SPECTATOR_SLOTS = Array.from({ length: 14 }, (_, i) => {
  const row = i % 5; // 0 (back) .. 4 (front)
  const col = Math.floor(i / 5); // 0..2
  const v = 0.345 + row * 0.062 + col * 0.015;
  const uLeft = 0.045 + col * 0.062 + (row % 2) * 0.018;
  const uRight = 1 - uLeft;
  const scale = 0.65 + row * 0.14;
  return { i, row, v, uLeft, uRight, scale };
});

export const BowlingLaneCanvas: React.FC<BowlingLaneCanvasProps> = ({
  defendingTeam,
  stage,
  pins,
  positions,
  simulation,
  replayCamera = null,
  canAim,
  startX,
  selectedBallId,
  playerEquipStats = { power: 0, curve: 0, speed: 0 },
  onChangeStartX,
  onLaunchShot,
  onInspectPin,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pullRef = useRef<PullState>(INITIAL_PULL);
  const stageImgRef = useRef<HTMLImageElement | null>(null);
  const stageImgUrlRef = useRef<string>('');

  const [pullHud, setPullHud] = useState<{
    active: boolean;
    power: number;
    curve: number;
    ready: boolean;
  }>({
    active: false,
    power: 0,
    curve: 0,
    ready: false,
  });
  const [resizeTick, setResizeTick] = useState(0);
  const [spritesReadyTick, setSpritesReadyTick] = useState(0);

  const pinHitboxesRef = useRef<{ pin: PinProfile; cx: number; cy: number; r: number }[]>([]);

  // Latest render snapshot kept in ref so 60fps ambient animation never triggers React re-renders
  const latestRef = useRef({
    defendingTeam,
    stage,
    pins,
    positions,
    simulation,
    replayCamera,
    canAim,
    startX,
    selectedBallId,
    playerEquipStats,
    resizeTick,
    spritesReadyTick,
  });
  latestRef.current = {
    defendingTeam,
    stage,
    pins,
    positions,
    simulation,
    replayCamera,
    canAim,
    startX,
    selectedBallId,
    playerEquipStats,
    resizeTick,
    spritesReadyTick,
  };

  // Preload ball cutouts once using each ball's matching chroma mode
  useEffect(() => {
    const ballEntries = BALL_TYPES.filter(
      (b): b is BallProfile & { imageUrl: string } => Boolean(b.imageUrl)
    );
    if (ballEntries.length === 0) return;
    let active = true;
    Promise.all(
      ballEntries.map((b) => loadCutoutAsset(b.imageUrl, b.imageChroma ?? 'green_ball'))
    ).then(() => {
      if (active) setSpritesReadyTick((t) => t + 1);
    });
    return () => {
      active = false;
    };
  }, []);

  // Preload active stadium background image
  useEffect(() => {
    if (stageImgUrlRef.current === stage.imageUrl && stageImgRef.current?.complete) {
      return;
    }
    let active = true;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!active) return;
      stageImgRef.current = img;
      stageImgUrlRef.current = stage.imageUrl;
      setSpritesReadyTick((t) => t + 1);
    };
    img.src = stage.imageUrl;
    return () => {
      active = false;
    };
  }, [stage.imageUrl]);

  // Preload chroma-keyed pin sprites for the defending team
  useEffect(() => {
    const blueUrls = pins
      .filter((p) => p.imageUrl && (p.imageChroma ?? 'blue') === 'blue')
      .map((p) => p.imageUrl as string);
    const blueSoftUrls = pins
      .filter((p) => p.imageUrl && p.imageChroma === 'blue_soft')
      .map((p) => p.imageUrl as string);
    const blueStrongUrls = pins
      .filter((p) => p.imageUrl && p.imageChroma === 'blue_strong')
      .map((p) => p.imageUrl as string);
    const greenUrls = pins
      .filter((p) => p.imageUrl && p.imageChroma === 'green')
      .map((p) => p.imageUrl as string);
    const greenSoftUrls = pins
      .filter((p) => p.imageUrl && p.imageChroma === 'green_soft')
      .map((p) => p.imageUrl as string);
    const oliveSoftUrls = pins
      .filter((p) => p.imageUrl && p.imageChroma === 'olive_soft')
      .map((p) => p.imageUrl as string);
    const navySoftUrls = pins
      .filter((p) => p.imageUrl && p.imageChroma === 'navy_soft')
      .map((p) => p.imageUrl as string);
    if (
      blueUrls.length === 0 &&
      blueSoftUrls.length === 0 &&
      blueStrongUrls.length === 0 &&
      greenUrls.length === 0 &&
      greenSoftUrls.length === 0 &&
      oliveSoftUrls.length === 0 &&
      navySoftUrls.length === 0
    ) {
      return;
    }

    let active = true;
    Promise.all([
      blueUrls.length > 0 ? preloadPinCutouts(blueUrls, 'blue') : Promise.resolve(),
      blueSoftUrls.length > 0 ? preloadPinCutouts(blueSoftUrls, 'blue_soft') : Promise.resolve(),
      blueStrongUrls.length > 0 ? preloadPinCutouts(blueStrongUrls, 'blue_strong') : Promise.resolve(),
      greenUrls.length > 0 ? preloadPinCutouts(greenUrls, 'green') : Promise.resolve(),
      greenSoftUrls.length > 0 ? preloadPinCutouts(greenSoftUrls, 'green_soft') : Promise.resolve(),
      oliveSoftUrls.length > 0 ? preloadPinCutouts(oliveSoftUrls, 'olive_soft') : Promise.resolve(),
      navySoftUrls.length > 0 ? preloadPinCutouts(navySoftUrls, 'navy_soft') : Promise.resolve(),
    ]).then(() => {
      if (active) setSpritesReadyTick((t) => t + 1);
    });
    return () => {
      active = false;
    };
  }, [pins]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      setResizeTick((t) => t + 1);
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  // Continuous 60fps Canvas Render Loop (animated crowd, spotlights, jumbotron, physics, balls & pins)
  useEffect(() => {
    let rafId = 0;

    const drawFrame = (nowMs: number) => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) {
        rafId = requestAnimationFrame(drawFrame);
        return;
      }

      const {
        defendingTeam: curDefTeam,
        stage: curStage,
        pins: curPins,
        positions: curPositions,
        simulation: curSim,
        replayCamera: curReplayCam,
        canAim: curCanAim,
        startX: curStartX,
        selectedBallId: curBallId,
        playerEquipStats: curEquipStats,
      } = latestRef.current;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = container.getBoundingClientRect();
      const width = Math.max(280, Math.round(rect.width));
      const height = Math.max(320, Math.round(rect.height));

      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        rafId = requestAnimationFrame(drawFrame);
        return;
      }

      const timeSec = nowMs * 0.001;
      const equippedBall = getBallById(curBallId);
      const stageImg = stageImgRef.current;
      const hasStageImg = Boolean(
        stageImg && stageImg.complete && stageImg.naturalWidth > 0 && stageImgUrlRef.current === curStage.imageUrl
      );

      // Compute cropped cover placement so the photo lane aligns identically across screen ratios
      let imgLayout: StageDrawRect | null = null;
      if (hasStageImg && stageImg) {
        const srcW = stageImg.naturalWidth;
        const srcH = stageImg.naturalHeight * curStage.cropBottomRatio;
        const coverScale = Math.max(width / srcW, height / srcH);
        const drawW = srcW * coverScale;
        const drawH = srcH * coverScale;
        const drawX = (width - drawW) * 0.5;
        const drawY = Math.min(0, (height - drawH) * 0.68);
        imgLayout = { srcW, srcH, drawX, drawY, drawW, drawH };
      }

      // Map original image normalized (u, vOrig) -> canvas pixels
      const uvToCanvas = (u: number, vOrig: number): { cx: number; cy: number } => {
        if (imgLayout) {
          const vCropped = vOrig / curStage.cropBottomRatio;
          return {
            cx: imgLayout.drawX + u * imgLayout.drawW,
            cy: imgLayout.drawY + vCropped * imgLayout.drawH,
          };
        }
        return { cx: u * width, cy: vOrig * height };
      };

      const isPinImpactSideCam = Boolean(
        curReplayCam?.active &&
          curReplayCam.mode === 'pin_impact' &&
          typeof curReplayCam.sideYaw === 'number'
      );
      const sideYaw = curReplayCam?.sideYaw ?? 1.36;
      const sideAnchorX = curReplayCam?.anchorX ?? 0;
      const sideAnchorY = curReplayCam?.anchorY ?? 58;
      const sideHorizonY = height * 0.42;
      const sideGroundY = height * 0.77;
      const sidePxPerUnit = Math.min(width, height) * 0.0245;

      // Perspective projection matching either the 4 front-on stadium templates or the Angle-2 side camera
      const project = (
        wx: number,
        wy: number
      ): { sx: number; sy: number; scale: number; halfLanePx: number; cz: number } => {
        if (isPinImpactSideCam) {
          const dx = wx - sideAnchorX;
          const dy = wy - sideAnchorY;
          const cosY = Math.cos(sideYaw);
          const sinY = Math.sin(sideYaw);
          const cx = dx * cosY - dy * sinY;
          const cz = dx * sinY + dy * cosY;
          const depthDenom = Math.max(0.42, 1 + cz * 0.0115);
          const depthScale = clamp(1 / depthDenom, 0.25, 2.25);
          const sx = width * 0.5 + cx * sidePxPerUnit * depthScale;
          const sy = sideHorizonY + (sideGroundY - sideHorizonY) * depthScale;
          const halfLanePx = LANE_HALF_WIDTH * sidePxPerUnit * depthScale;
          return { sx, sy, scale: depthScale, halfLanePx, cz };
        }

        const t = clamp(wy / LANE_LENGTH, -0.15, 1.15);
        const depth = Math.pow(Math.max(0, t), 1.05);
        const vOrig = 0.33 + depth * (0.90 - 0.33);
        const uHalf = 0.19 + depth * (0.43 - 0.19);
        const u = 0.5 + (wx / LANE_HALF_WIDTH) * uHalf;
        const pt = uvToCanvas(u, vOrig);
        const laneWRef = imgLayout ? imgLayout.drawW : width;
        const halfLanePx = uHalf * laneWRef;
        const scale = 0.44 + depth * 0.56;
        return { sx: pt.cx, sy: pt.cy, scale, halfLanePx, cz: wy };
      };

      const knockedInSim = curSim ? curSim.pins.filter((p) => p.knocked).length : 0;
      const isActionHot = Boolean(curSim && (!curSim.settled || knockedInSim > 0));
      const crowdEnergy = isActionHot ? 1.85 : 1.0;

      const energyBlastPeak = curSim
        ? curSim.sparks.reduce(
            (mx, s) => (s.kind === 'energy_blast' ? Math.max(mx, s.life) : mx),
            0
          )
        : 0;
      const ironExplosionPeak = curSim
        ? curSim.sparks.reduce(
            (mx, s) => (s.kind === 'iron_explosion' ? Math.max(mx, s.life) : mx),
            0
          )
        : 0;
      const impactShakePeak = Math.max(energyBlastPeak, ironExplosionPeak);

      ctx.save();
      ctx.scale(dpr, dpr);

      // Apply TV Close-Up Replay camera zoom & tracking (plus live energy/iron detonation shake)
      ctx.save();
      if (curReplayCam && curReplayCam.active && curReplayCam.zoom > 1) {
        const z = clamp(curReplayCam.zoom, 1, 5.2);
        const focusPt = project(curReplayCam.focusX, curReplayCam.focusY);
        const liftScaleFactor = focusPt.halfLanePx / LANE_HALF_WIDTH;
        const focusLiftPx = (curReplayCam.focusLiftScale ?? 0) * liftScaleFactor;
        const minCx = width / (2 * z);
        const maxCx = width - minCx;
        const minCy = height / (2 * z);
        const maxCy = height - minCy;
        const impactShakeBoost = impactShakePeak > 0.28 ? impactShakePeak * 0.92 : 0;
        const totalShake = curReplayCam.shake + impactShakeBoost;
        const shakeX = totalShake > 0 ? Math.sin(timeSec * 68) * 5.0 * totalShake : 0;
        const shakeY = totalShake > 0 ? Math.cos(timeSec * 56) * 4.0 * totalShake : 0;
        const camX = clamp(focusPt.sx, minCx, maxCx) + shakeX;
        const camY = clamp(focusPt.sy - focusLiftPx, minCy, maxCy) + shakeY;

        ctx.translate(width * 0.5, height * 0.5);
        if (curReplayCam.tiltRad) {
          ctx.rotate(curReplayCam.tiltRad);
        }
        ctx.scale(z, z);
        ctx.translate(-camX, -camY);
      } else if (impactShakePeak > 0.25) {
        const liveShake = (impactShakePeak - 0.25) / 0.75;
        ctx.translate(
          Math.sin(timeSec * 82) * (ironExplosionPeak > energyBlastPeak ? 6.5 : 5.5) * liveShake,
          Math.cos(timeSec * 67) * (ironExplosionPeak > energyBlastPeak ? 5.2 : 4.5) * liveShake
        );
      }

      // 1. Stadium Background (Side-Angle Telephoto Backdrop vs Cropped Lane Image)
      if (isPinImpactSideCam) {
        // Full-bleed arena backdrop so camera tilt/shake never reveals bare edges
        const skyGrad = ctx.createLinearGradient(0, -height * 0.2, 0, sideHorizonY + 40);
        if (curStage.id === 'cyber_bowl') {
          skyGrad.addColorStop(0, '#04091A');
          skyGrad.addColorStop(0.65, '#0F172A');
          skyGrad.addColorStop(1, '#164E63');
        } else if (curStage.id === 'football_stadium' || curStage.id === 'soccer_track') {
          skyGrad.addColorStop(0, '#071318');
          skyGrad.addColorStop(0.65, '#0F291E');
          skyGrad.addColorStop(1, '#14532D');
        } else if (curStage.id === 'f1_circuit') {
          skyGrad.addColorStop(0, '#09090B');
          skyGrad.addColorStop(0.65, '#18181B');
          skyGrad.addColorStop(1, '#3F1D20');
        } else if (curStage.id === 'space_cosmos') {
          skyGrad.addColorStop(0, '#03010C');
          skyGrad.addColorStop(0.65, '#1E1B4B');
          skyGrad.addColorStop(1, '#4C1D95');
        } else if (curStage.id === 'sumo_dohyo') {
          skyGrad.addColorStop(0, '#14080A');
          skyGrad.addColorStop(0.65, '#2B1115');
          skyGrad.addColorStop(1, '#451A03');
        } else if (curStage.id === 'desert_canyon') {
          skyGrad.addColorStop(0, '#070B1E');
          skyGrad.addColorStop(0.65, '#1B1C3A');
          skyGrad.addColorStop(1, '#4A251B');
        } else {
          skyGrad.addColorStop(0, '#070B16');
          skyGrad.addColorStop(0.65, '#171E31');
          skyGrad.addColorStop(1, '#29201B');
        }
        ctx.fillStyle = skyGrad;
        ctx.fillRect(-width, -height, width * 3, height * 3);

        // Out-of-focus telephoto stadium crowd bokeh & floodlights
        const bokehSpecs = [
          { x: 0.14, y: 0.24, r: 22, c: '253, 224, 71' },
          { x: 0.28, y: 0.19, r: 16, c: '255, 255, 255' },
          {
            x: 0.44,
            y: 0.27,
            r: 26,
            c:
              curStage.crowdTheme === 'cyber'
                ? '34, 211, 238'
                : curStage.crowdTheme === 'space'
                ? '192, 132, 252'
                : '251, 146, 60',
          },
          { x: 0.62, y: 0.21, r: 19, c: '255, 255, 255' },
          {
            x: 0.78,
            y: 0.25,
            r: 24,
            c:
              curStage.crowdTheme === 'cyber' || curStage.crowdTheme === 'space'
                ? '244, 114, 182'
                : '250, 204, 21',
          },
          { x: 0.89, y: 0.31, r: 17, c: '148, 163, 184' },
          { x: 0.21, y: 0.35, r: 13, c: curStage.crowdTheme === 'football' ? '74, 222, 128' : '56, 189, 248' },
          { x: 0.54, y: 0.34, r: 15, c: '253, 224, 71' },
        ];
        for (let bi = 0; bi < bokehSpecs.length; bi++) {
          const bk = bokehSpecs[bi];
          const bx = bk.x * width;
          const by = bk.y * height;
          const pulse = 0.78 + 0.22 * Math.sin(timeSec * 3.2 + bi * 1.4);
          const bg = ctx.createRadialGradient(bx, by, 0, bx, by, bk.r);
          bg.addColorStop(0, `rgba(${bk.c}, ${0.32 * pulse})`);
          bg.addColorStop(0.55, `rgba(${bk.c}, ${0.14 * pulse})`);
          bg.addColorStop(1, `rgba(${bk.c}, 0)`);
          ctx.fillStyle = bg;
          ctx.beginPath();
          ctx.arc(bx, by, bk.r, 0, Math.PI * 2);
          ctx.fill();
        }

        // Far-side lane edge perspective projection
        const farSign = sideYaw >= 0 ? 1 : -1;
        const farWallX = farSign * LANE_HALF_WIDTH;
        const pFarFront = project(farWallX, 220);
        const pFarBack = project(farWallX, 12);
        const leftFar = pFarFront.sx <= pFarBack.sx ? pFarFront : pFarBack;
        const rightFar = pFarFront.sx <= pFarBack.sx ? pFarBack : pFarFront;

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(leftFar.sx - width * 0.8, leftFar.sy);
        ctx.lineTo(leftFar.sx, leftFar.sy);
        ctx.lineTo(rightFar.sx, rightFar.sy);
        ctx.lineTo(rightFar.sx + width * 0.8, rightFar.sy);
        ctx.lineTo(rightFar.sx + width * 0.8, height * 1.8);
        ctx.lineTo(leftFar.sx - width * 0.8, height * 1.8);
        ctx.closePath();

        const floorGrad = ctx.createLinearGradient(0, sideHorizonY, 0, height * 1.15);
        if (curStage.id === 'football_stadium' || curStage.id === 'soccer_track') {
          floorGrad.addColorStop(0, '#14532D');
          floorGrad.addColorStop(0.45, '#166534');
          floorGrad.addColorStop(1, '#052E16');
        } else if (curStage.id === 'f1_circuit') {
          floorGrad.addColorStop(0, '#18181B');
          floorGrad.addColorStop(0.5, '#27272A');
          floorGrad.addColorStop(1, '#09090B');
        } else if (curStage.id === 'space_cosmos') {
          floorGrad.addColorStop(0, '#1E1B4B');
          floorGrad.addColorStop(0.5, '#312E81');
          floorGrad.addColorStop(1, '#09071A');
        } else if (curStage.id === 'cyber_bowl') {
          floorGrad.addColorStop(0, '#0F172A');
          floorGrad.addColorStop(0.5, '#1E293B');
          floorGrad.addColorStop(1, '#020617');
        } else if (curStage.id === 'sumo_dohyo') {
          floorGrad.addColorStop(0, '#92400E');
          floorGrad.addColorStop(0.5, '#B45309');
          floorGrad.addColorStop(1, '#451A03');
        } else if (curStage.id === 'desert_canyon') {
          floorGrad.addColorStop(0, '#9A7B56');
          floorGrad.addColorStop(0.5, '#C29B6B');
          floorGrad.addColorStop(1, '#5C4328');
        } else {
          floorGrad.addColorStop(0, '#9A6B3B');
          floorGrad.addColorStop(0.45, '#C88D55');
          floorGrad.addColorStop(1, '#6B421B');
        }
        ctx.fillStyle = floorGrad;
        ctx.fill();
        ctx.clip();

        // Perspective lane boards / yard stripes / cyber grid lines
        const boardXs = [-36, -24, -12, 0, 12, 24, 36];
        for (const bx of boardXs) {
          const b0 = project(bx, 12);
          const b1 = project(bx, 200);
          ctx.strokeStyle =
            curStage.id === 'cyber_bowl' || curStage.id === 'space_cosmos'
              ? bx === 0
                ? 'rgba(34, 211, 238, 0.45)'
                : 'rgba(168, 85, 247, 0.22)'
              : curStage.id === 'f1_circuit'
              ? bx === 0
                ? 'rgba(255, 255, 255, 0.35)'
                : 'rgba(239, 68, 68, 0.16)'
              : curStage.id === 'desert_canyon'
              ? bx === 0
                ? 'rgba(186, 230, 253, 0.38)'
                : 'rgba(249, 115, 22, 0.16)'
              : curStage.id === 'football_stadium' || curStage.id === 'soccer_track'
              ? bx === 0
                ? 'rgba(255, 255, 255, 0.25)'
                : 'rgba(134, 239, 172, 0.12)'
              : bx === 0
              ? 'rgba(255, 255, 255, 0.24)'
              : 'rgba(69, 26, 3, 0.22)';
          ctx.lineWidth = bx === 0 ? 2.4 : 1.3;
          ctx.beginPath();
          ctx.moveTo(b0.sx, b0.sy);
          ctx.lineTo(b1.sx, b1.sy);
          ctx.stroke();
        }

        // Cross-lane yard / foul-zone markers
        for (let wy = 24; wy <= 160; wy += 22) {
          const m0 = project(farWallX, wy);
          const m1 = project(-farWallX * 0.5, wy);
          ctx.strokeStyle =
            curStage.id === 'cyber_bowl' || curStage.id === 'space_cosmos'
              ? 'rgba(244, 114, 182, 0.22)'
              : curStage.id === 'desert_canyon'
              ? 'rgba(249, 115, 22, 0.24)'
              : curStage.id === 'football_stadium' || curStage.id === 'soccer_track' || curStage.id === 'f1_circuit'
              ? 'rgba(255, 255, 255, 0.22)'
              : 'rgba(255, 255, 255, 0.08)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(m0.sx, m0.sy);
          ctx.lineTo(m1.sx, m1.sy);
          ctx.stroke();
        }
        ctx.restore();

        // Far gutter rail glow line separating lane deck from arena background
        ctx.strokeStyle =
          curStage.id === 'cyber_bowl'
            ? 'rgba(34, 211, 238, 0.72)'
            : curStage.id === 'space_cosmos'
            ? 'rgba(192, 132, 252, 0.78)'
            : curStage.id === 'f1_circuit'
            ? 'rgba(239, 68, 68, 0.7)'
            : curStage.id === 'desert_canyon'
            ? 'rgba(249, 115, 22, 0.72)'
            : curStage.id === 'football_stadium' || curStage.id === 'soccer_track'
            ? 'rgba(74, 222, 128, 0.6)'
            : 'rgba(251, 191, 36, 0.45)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(leftFar.sx - width * 0.8, leftFar.sy);
        ctx.lineTo(leftFar.sx, leftFar.sy);
        ctx.lineTo(rightFar.sx, rightFar.sy);
        ctx.lineTo(rightFar.sx + width * 0.8, rightFar.sy);
        ctx.stroke();

        // Dramatic overhead hero spotlight shining onto the target pin
        const spotPt = project(sideAnchorX, sideAnchorY);
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        const coneGrad = ctx.createLinearGradient(spotPt.sx, sideHorizonY - 120, spotPt.sx, spotPt.sy + 20);
        coneGrad.addColorStop(0, 'rgba(255, 255, 255, 0.16)');
        coneGrad.addColorStop(0.65, 'rgba(253, 224, 71, 0.08)');
        coneGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = coneGrad;
        ctx.beginPath();
        ctx.moveTo(spotPt.sx - 28, sideHorizonY - 120);
        ctx.lineTo(spotPt.sx + 28, sideHorizonY - 120);
        ctx.lineTo(spotPt.sx + 110, spotPt.sy + 20);
        ctx.lineTo(spotPt.sx - 110, spotPt.sy + 20);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else if (hasStageImg && stageImg && imgLayout) {
        ctx.drawImage(
          stageImg,
          0,
          0,
          imgLayout.srcW,
          imgLayout.srcH,
          imgLayout.drawX,
          imgLayout.drawY,
          imgLayout.drawW,
          imgLayout.drawH
        );

        // 1A. Animated Bleacher Photo-Slice Wave (makes the real 3D crowd physically bounce!)
        if (curStage.crowdTheme !== 'space') {
          const waveBands = 5;
          const origH = stageImg.naturalHeight;
          const origW = stageImg.naturalWidth;
          for (let b = 0; b < waveBands; b++) {
            const v0 = 0.335 + b * 0.072;
            const v1 = v0 + 0.072;
            const sy = v0 * origH;
            const sh = (v1 - v0) * origH;

            // Left bleachers slice
            const bobL = Math.sin(timeSec * (5.2 * crowdEnergy) + b * 1.15) * (1.8 * crowdEnergy);
            const dstL0 = uvToCanvas(0, v0);
            const dstL1 = uvToCanvas(0.245, v1);
            ctx.save();
            ctx.beginPath();
            ctx.rect(dstL0.cx, dstL0.cy - 4, dstL1.cx - dstL0.cx, dstL1.cy - dstL0.cy + 8);
            ctx.clip();
            ctx.drawImage(
              stageImg,
              0,
              sy,
              origW * 0.245,
              sh,
              dstL0.cx,
              dstL0.cy + bobL,
              dstL1.cx - dstL0.cx,
              dstL1.cy - dstL0.cy
            );
            ctx.restore();

            // Right bleachers slice
            const bobR = Math.sin(timeSec * (5.2 * crowdEnergy) + b * 1.15 + 1.8) * (1.8 * crowdEnergy);
            const dstR0 = uvToCanvas(0.755, v0);
            const dstR1 = uvToCanvas(1, v1);
            ctx.save();
            ctx.beginPath();
            ctx.rect(dstR0.cx, dstR0.cy - 4, dstR1.cx - dstR0.cx, dstR1.cy - dstR0.cy + 8);
            ctx.clip();
            ctx.drawImage(
              stageImg,
              origW * 0.755,
              sy,
              origW * 0.245,
              sh,
              dstR0.cx,
              dstR0.cy + bobR,
              dstR1.cx - dstR0.cx,
              dstR1.cy - dstR0.cy
            );
            ctx.restore();
          }
        }
      } else {
        const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
        bgGrad.addColorStop(0, '#0F172A');
        bgGrad.addColorStop(1, '#1E293B');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, width, height);
      }

      // 1B. Live LED Jumbotron Overlay (replaces the green screen on Wood Classic & adds live telemetry)
      if (!isPinImpactSideCam && curStage.hasGreenJumbotron) {
        const jbTL = uvToCanvas(0.264, 0.171);
        const jbBR = uvToCanvas(0.736, 0.264);
        const jw = jbBR.cx - jbTL.cx;
        const jh = jbBR.cy - jbTL.cy;

        const jbGrad = ctx.createLinearGradient(jbTL.cx, jbTL.cy, jbTL.cx, jbBR.cy);
        jbGrad.addColorStop(0, '#090F1E');
        jbGrad.addColorStop(1, '#172554');
        ctx.fillStyle = jbGrad;
        ctx.fillRect(jbTL.cx, jbTL.cy, jw, jh);

        ctx.strokeStyle = knockedInSim === 10 ? '#FACC15' : '#38BDF8';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(jbTL.cx + 1, jbTL.cy + 1, jw - 2, jh - 2);

        // Moving LED ticker sheen
        const sweepX = jbTL.cx + ((timeSec * 70) % (jw + 40)) - 20;
        const sheen = ctx.createLinearGradient(sweepX - 18, 0, sweepX + 18, 0);
        sheen.addColorStop(0, 'rgba(56,189,248,0)');
        sheen.addColorStop(0.5, 'rgba(56,189,248,0.22)');
        sheen.addColorStop(1, 'rgba(56,189,248,0)');
        ctx.fillStyle = sheen;
        ctx.fillRect(jbTL.cx + 2, jbTL.cy + 2, jw - 4, jh - 4);

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = knockedInSim === 10 ? '#FDE047' : '#38BDF8';
        ctx.font = `900 ${Math.max(7, Math.round(jh * 0.19))}px Outfit, sans-serif`;
        ctx.fillText(
          knockedInSim === 10
            ? '★ STRIKE!! ★'
            : curSim
            ? `KNOCKED: ${knockedInSim} / 10`
            : 'BowlingBattleStadium LIVE',
          jbTL.cx + jw * 0.5,
          jbTL.cy + jh * 0.36
        );

        ctx.fillStyle = curDefTeam === 'CPU' ? '#FDA4AF' : '#93C5FD';
        ctx.font = `800 ${Math.max(7, Math.round(jh * 0.19))}px Outfit, sans-serif`;
        ctx.fillText(
          curDefTeam === 'CPU' ? 'YOUR ATTACK' : 'DEFENSE TURN',
          jbTL.cx + jw * 0.5,
          jbTL.cy + jh * 0.72
        );
      }

      // 1C. Animated Cheering Crowd Props (Glowsticks / Pennants / Fans) + Camera Flashes
      if (!isPinImpactSideCam && curStage.crowdTheme !== 'space') for (const slot of SPECTATOR_SLOTS) {
        for (const isLeft of [true, false]) {
          const u = isLeft ? slot.uLeft : slot.uRight;
          const pt = uvToCanvas(u, slot.v);
          const sway = Math.sin(timeSec * (5.8 * crowdEnergy) + slot.i * 0.9 + (isLeft ? 0 : 2.1));
          const jumpY = Math.abs(Math.sin(timeSec * (4.4 * crowdEnergy) + slot.i * 1.3)) * (2.6 * crowdEnergy);
          const px = pt.cx;
          const py = pt.cy - jumpY;

          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(sway * 0.42);
          ctx.scale(slot.scale, slot.scale);

          if (curStage.crowdTheme === 'cyber') {
            // Neon glowsticks
            ctx.strokeStyle = (slot.i + (isLeft ? 0 : 1)) % 2 === 0 ? '#22D3EE' : '#F472B6';
            ctx.lineWidth = 2.6;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(0, 3);
            ctx.lineTo(0, -10);
            ctx.stroke();
            ctx.fillStyle = 'rgba(255,255,255,0.85)';
            ctx.beginPath();
            ctx.arc(0, -10, 1.5, 0, Math.PI * 2);
            ctx.fill();
          } else if (curStage.crowdTheme === 'sumo') {
            // Traditional folding fans (sensu)
            ctx.fillStyle = (slot.i + (isLeft ? 0 : 1)) % 2 === 0 ? '#FBBF24' : '#EC4899';
            ctx.beginPath();
            ctx.moveTo(0, 2);
            ctx.arc(0, 2, 10, -Math.PI * 0.78, -Math.PI * 0.22);
            ctx.closePath();
            ctx.fill();
          } else if (curStage.crowdTheme === 'football' || curStage.crowdTheme === 'racing') {
            // Team waving pennants / racing flags
            ctx.strokeStyle = '#E2E8F0';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(0, 4);
            ctx.lineTo(0, -11);
            ctx.stroke();
            ctx.fillStyle =
              curStage.crowdTheme === 'racing'
                ? isLeft
                  ? '#EF4444'
                  : '#FACC15'
                : isLeft
                ? '#38BDF8'
                : '#FACC15';
            ctx.beginPath();
            ctx.moveTo(0, -11);
            ctx.lineTo(isLeft ? 10 : -10, -7.5);
            ctx.lineTo(0, -4);
            ctx.closePath();
            ctx.fill();
          } else if (curStage.crowdTheme === 'desert') {
            // Canyon night glow sticks
            ctx.strokeStyle = isLeft ? '#FB923C' : '#4ADE80';
            ctx.lineWidth = 2.6;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(0, 3);
            ctx.lineTo(0, -9);
            ctx.stroke();
          } else {
            // Classic arena cheer sticks / waving foam hands
            ctx.strokeStyle = isLeft ? '#60A5FA' : '#FB7185';
            ctx.lineWidth = 3;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(0, 3);
            ctx.lineTo(0, -8);
            ctx.stroke();
          }
          ctx.restore();

          // Random stadium camera flash sparkle
          const flashPulse = Math.pow(
            Math.max(0, Math.sin(timeSec * (isActionHot ? 5.8 : 2.9) + slot.i * 19.7 + (isLeft ? 3.1 : 8.4))),
            24
          );
          if (flashPulse > 0.25) {
            ctx.save();
            ctx.globalAlpha = Math.min(0.95, flashPulse * 1.1);
            const rFlash = (7 + flashPulse * 8) * slot.scale;
            const fg = ctx.createRadialGradient(pt.cx, pt.cy - 4, 0, pt.cx, pt.cy - 4, rFlash);
            fg.addColorStop(0, '#FFFFFF');
            fg.addColorStop(0.35, 'rgba(254, 240, 138, 0.85)');
            fg.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.fillStyle = fg;
            ctx.beginPath();
            ctx.arc(pt.cx, pt.cy - 4, rFlash, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }
      }

      // 1D. Sweeping Volumetric Spotlights from Upper Truss
      if (!isPinImpactSideCam) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (let s = 0; s < 2; s++) {
        const origin = uvToCanvas(s === 0 ? 0.30 : 0.70, 0.08);
        const targetX = width * (0.5 + Math.sin(timeSec * 0.9 + s * 2.4) * 0.34);
        const targetY = height * 0.65;
        const beamGrad = ctx.createLinearGradient(origin.cx, origin.cy, targetX, targetY);
        beamGrad.addColorStop(
          0,
          curStage.crowdTheme === 'cyber'
            ? s === 0
              ? 'rgba(34,211,238,0.18)'
              : 'rgba(244,114,182,0.18)'
            : 'rgba(255,255,255,0.11)'
        );
        beamGrad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(origin.cx - 8, origin.cy);
        ctx.lineTo(origin.cx + 8, origin.cy);
        ctx.lineTo(targetX + 58, targetY);
        ctx.lineTo(targetX - 58, targetY);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      }

      // 1E. Subtle Floating Arena Dust / Confetti / Cyber Sparks
      ctx.save();
      for (let m = 0; m < 16; m++) {
        const mx = ((Math.sin(m * 13.7 + timeSec * 0.35) * 0.5 + 0.5) * width);
        const my = ((1 - ((timeSec * 0.08 + m * 0.19) % 1)) * height * 0.72);
        const mAlpha = 0.25 + 0.25 * Math.sin(timeSec * 3 + m);
        ctx.fillStyle =
          curStage.crowdTheme === 'cyber'
            ? m % 2 === 0
              ? `rgba(34,211,238,${mAlpha})`
              : `rgba(244,114,182,${mAlpha})`
            : `rgba(253,224,71,${mAlpha * 0.8})`;
        ctx.beginPath();
        ctx.arc(mx, my, m % 3 === 0 ? 2 : 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 2. Subtle Defense Zone Indicator on Lane Deck
      if (!isPinImpactSideCam) {
        const deckTL = project(-LANE_HALF_WIDTH, 18);
        const deckTR = project(LANE_HALF_WIDTH, 18);
        const deckBR = project(LANE_HALF_WIDTH, 102);
        const deckBL = project(-LANE_HALF_WIDTH, 102);
        ctx.fillStyle =
          curDefTeam === 'CPU' ? 'rgba(239, 68, 68, 0.06)' : 'rgba(59, 130, 246, 0.08)';
        ctx.beginPath();
        ctx.moveTo(deckTL.sx, deckTL.sy);
        ctx.lineTo(deckTR.sx, deckTR.sy);
        ctx.lineTo(deckBR.sx, deckBR.sy);
        ctx.lineTo(deckBL.sx, deckBL.sy);
        ctx.closePath();
        ctx.fill();
      }

      // 3. Curved Parabolic Trajectory Guide
      const pull = pullRef.current;
      if (curCanAim && pull.active && pull.readyToFire) {
        const speedMultiplier = getSpeedMultiplierFromStat(curEquipStats.speed);
        const speed = (180 + pull.power * 180) * speedMultiplier;
        const launchAngleRad = ((-pull.curve * 4) * Math.PI) / 180;
        const vx0 = Math.sin(launchAngleRad) * speed;
        const vy0 = -Math.cos(launchAngleRad) * speed;
        const curveAccel = getCurveAcceleration(curEquipStats.curve, pull.curve);

        const previewMaxT = 0.45 + pull.power * 0.55;
        const steps = 20;

        ctx.save();
        ctx.strokeStyle = equippedBall.color;
        ctx.lineWidth = 3.5;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();

        let lastPt = project(curStartX, BALL_START_Y);
        ctx.moveTo(lastPt.sx, lastPt.sy);

        for (let i = 1; i <= steps; i++) {
          const t = (i / steps) * previewMaxT;
          const wx = curStartX + vx0 * t + 0.5 * curveAccel * t * t;
          const wy = BALL_START_Y + vy0 * t;
          if (wy < 26) break;
          const pt = project(clamp(wx, -LANE_HALF_WIDTH, LANE_HALF_WIDTH), wy);
          ctx.lineTo(pt.sx, pt.sy);
          lastPt = pt;
        }

        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = `${equippedBall.color}38`;
        ctx.beginPath();
        ctx.arc(lastPt.sx, lastPt.sy, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = equippedBall.color;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      } else if (curCanAim) {
        const pStart = project(curStartX, BALL_START_Y);
        const pMid = project(curStartX, 175);
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 6]);
        ctx.beginPath();
        ctx.moveTo(pStart.sx, pStart.sy);
        ctx.lineTo(pMid.sx, pMid.sy);
        ctx.stroke();
        ctx.restore();
      }

      // 4. Pins Rendering (back-to-front)
      const renderPins: {
        profile: PinProfile;
        x: number;
        y: number;
        radius: number;
        knocked: boolean;
        fallProgress: number;
        fallAngle: number;
        hitFlash: number;
      }[] = curSim
        ? curSim.pins.map((sp: SimPin) => ({
            profile: sp.profile,
            x: sp.x,
            y: sp.y,
            radius: sp.radius,
            knocked: sp.knocked,
            fallProgress: sp.fallProgress,
            fallAngle: sp.fallAngle,
            hitFlash: sp.hitFlash,
          }))
        : curPositions.map((pos) => {
            const prof = curPins.find((p) => p.id === pos.pinId) ?? curPins[0];
            return {
              profile: prof,
              x: pos.x,
              y: pos.y,
              radius: getPinRadius(prof.size),
              knocked: false,
              fallProgress: 0,
              fallAngle: 0,
              hitFlash: 0,
            };
          });

      const ballX = curSim ? curSim.ball.x : curStartX;
      const ballY = curSim ? curSim.ball.y : BALL_START_Y;
      const ballSideProj = isPinImpactSideCam && ballY > -20 ? project(ballX, ballY) : null;

      if (isPinImpactSideCam) {
        renderPins.sort((a, b) => project(b.x, b.y).cz - project(a.x, a.y).cz);
      } else {
        renderPins.sort((a, b) => a.y - b.y);
      }

      const newHitboxes: { pin: PinProfile; cx: number; cy: number; r: number }[] = [];
      const teamStripe = curDefTeam === 'CPU' ? '#DC2626' : '#2563EB';
      const frontPinsAfterBall: typeof renderPins = [];

      const drawPinEntity = (pin: (typeof renderPins)[number]) => {
        const p = project(pin.x, pin.y);
        const scaleFactor = p.halfLanePx / LANE_HALF_WIDTH;
        const baseR = pin.radius * scaleFactor;
        const pinHeight = baseR * 5.22;

        newHitboxes.push({
          pin: pin.profile,
          cx: p.sx,
          cy: p.sy - pinHeight * 0.45,
          r: Math.max(18, baseR * 2.1),
        });

        const airArc = pin.knocked
          ? Math.sin(Math.min(1, pin.fallProgress * 1.12) * Math.PI) * baseR * 2.2
          : 0;
        const offLaneFade =
          pin.knocked && (Math.abs(pin.x) > LANE_HALF_WIDTH + 38 || pin.y < -10)
            ? 0.45
            : 1;

        const shadowScale = pin.knocked ? Math.max(0.55, 1 - airArc / (baseR * 3.5)) : 1;
        ctx.fillStyle = pin.knocked ? 'rgba(15, 23, 42, 0.20)' : 'rgba(15, 23, 42, 0.38)';
        ctx.beginPath();
        ctx.ellipse(
          p.sx,
          p.sy + 1,
          baseR * 1.15 * shadowScale,
          baseR * 0.48 * shadowScale,
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();

        ctx.save();
        ctx.translate(p.sx, p.sy - airArc);

        if (pin.knocked) {
          const tilt = pin.fallProgress * (Math.PI * 0.52);
          const worldDirX = Math.cos(pin.fallAngle);
          const worldDirY = Math.sin(pin.fallAngle);
          const screenFallAngle = isPinImpactSideCam
            ? Math.atan2(
                worldDirX * Math.sin(sideYaw) + worldDirY * Math.cos(sideYaw),
                worldDirX * Math.cos(sideYaw) - worldDirY * Math.sin(sideYaw)
              )
            : pin.fallAngle;
          const dirX = Math.cos(screenFallAngle);
          const spinKick = Math.sin(screenFallAngle) * pin.fallProgress * 0.65;
          ctx.rotate(dirX * tilt + spinKick);
          ctx.globalAlpha = (1 - pin.fallProgress * 0.32) * offLaneFade;
        } else if (pin.hitFlash > 0) {
          ctx.rotate(Math.sin(pin.hitFlash * 24) * 0.14 * pin.hitFlash);
        }

        const spriteCutout = getCachedCutout(
          pin.profile.imageUrl,
          pin.profile.imageChroma ?? 'blue'
        );

        if (spriteCutout) {
          const aspect = spriteCutout.width / Math.max(1, spriteCutout.height);
          const drawH = pinHeight * 1.12;
          const drawW = drawH * aspect;
          ctx.drawImage(spriteCutout.canvas, -drawW * 0.5, -drawH + baseR * 0.15, drawW, drawH);

          ctx.fillStyle = teamStripe;
          ctx.beginPath();
          ctx.arc(0, -baseR * 0.32, Math.max(5.5, baseR * 0.48), 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.font = `900 ${Math.max(7, Math.round(baseR * 0.72))}px Outfit, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(pin.profile.number), 0, -baseR * 0.31);
        } else {
          const wBody = baseR * 1.12;
          const wNeck = baseR * 0.55;
          const wHead = baseR * 0.7;

          ctx.beginPath();
          ctx.moveTo(-wBody * 0.7, 0);
          ctx.bezierCurveTo(-wBody * 1.15, -pinHeight * 0.25, -wBody * 1.05, -pinHeight * 0.52, -wNeck, -pinHeight * 0.68);
          ctx.bezierCurveTo(-wNeck * 0.85, -pinHeight * 0.78, -wHead, -pinHeight * 0.86, -wHead * 0.75, -pinHeight * 0.94);
          ctx.quadraticCurveTo(0, -pinHeight * 1.04, wHead * 0.75, -pinHeight * 0.94);
          ctx.bezierCurveTo(wHead, -pinHeight * 0.86, wNeck * 0.85, -pinHeight * 0.78, wNeck, -pinHeight * 0.68);
          ctx.bezierCurveTo(wBody * 1.05, -pinHeight * 0.52, wBody * 1.15, -pinHeight * 0.25, wBody * 0.7, 0);
          ctx.closePath();

          ctx.fillStyle = pin.hitFlash > 0.2 ? '#FEF3C7' : '#FFFFFF';
          ctx.fill();
          ctx.strokeStyle = '#94A3B8';
          ctx.lineWidth = 1;
          ctx.stroke();

          ctx.fillStyle = teamStripe;
          ctx.fillRect(-wNeck * 0.95, -pinHeight * 0.72, wNeck * 1.9, Math.max(2, pinHeight * 0.065));

          ctx.fillStyle = pin.profile.stripeColor;
          ctx.fillRect(-wNeck * 1.02, -pinHeight * 0.62, wNeck * 2.04, Math.max(1.5, pinHeight * 0.045));

          ctx.fillStyle = '#0F172A';
          ctx.font = `900 ${Math.max(8, Math.round(baseR * 1.45))}px Outfit, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(pin.profile.number), 0, -pinHeight * 0.31);
        }

        ctx.restore();
      };

      for (const pin of renderPins) {
        if (ballSideProj && project(pin.x, pin.y).cz < ballSideProj.cz) {
          frontPinsAfterBall.push(pin);
          continue;
        }
        drawPinEntity(pin);
      }

      pinHitboxesRef.current = newHitboxes;

      // 5. Impact Sparks, Explosive Energy Detonations & Comical Collision Starbursts
      if (curSim) {
        for (let sIdx = 0; sIdx < curSim.sparks.length; sIdx++) {
          const sp = curSim.sparks[sIdx];
          const pt = project(sp.x, sp.y);

          if (sp.kind === 'energy_blast') {
            const life = clamp(sp.life, 0, 1);
            const progress = 1 - life;
            const scaleFactor = pt.halfLanePx / LANE_HALF_WIDTH;
            const baseBurst = sp.radius * scaleFactor;
            const cy = pt.sy - baseBurst * 0.35;
            const isBlueBlast = sp.color === '#38BDF8';
            const isWeakBlueBlast = sp.color === '#BAE6FD';
            const cBright = isWeakBlueBlast
              ? '224, 242, 254'
              : isBlueBlast
              ? '186, 230, 253'
              : '254, 240, 138';
            const cMain = isWeakBlueBlast
              ? '125, 211, 252'
              : isBlueBlast
              ? '56, 189, 248'
              : '245, 158, 11';
            const cOuter = isWeakBlueBlast
              ? '56, 189, 248'
              : isBlueBlast
              ? '37, 99, 235'
              : '234, 88, 12';
            const cAccent = isWeakBlueBlast
              ? '240, 249, 255'
              : isBlueBlast
              ? '96, 165, 250'
              : '56, 189, 248';
            const cCore = isBlueBlast || isWeakBlueBlast ? '240, 249, 255' : '255, 251, 235';
            const intensityMul = isWeakBlueBlast ? 0.8 : 1;

            ctx.save();
            ctx.globalCompositeOperation = 'lighter';

            // 1. Expanding plasma fireball dome
            const domeR = baseBurst * (0.98 + progress * 2.15);
            const domeGrad = ctx.createRadialGradient(pt.sx, cy, 0, pt.sx, cy, domeR);
            domeGrad.addColorStop(0, `rgba(255, 255, 255, ${life * 0.98 * intensityMul})`);
            domeGrad.addColorStop(0.28, `rgba(${cBright}, ${life * 0.9 * intensityMul})`);
            domeGrad.addColorStop(0.6, `rgba(${cMain}, ${life * 0.58 * intensityMul})`);
            domeGrad.addColorStop(0.84, `rgba(${cOuter}, ${life * 0.28 * intensityMul})`);
            domeGrad.addColorStop(1, `rgba(${cOuter}, 0)`);
            ctx.fillStyle = domeGrad;
            ctx.beginPath();
            ctx.arc(pt.sx, cy, domeR, 0, Math.PI * 2);
            ctx.fill();

            // 2. Outer shock ring + accent lightning ring + incandescent core ring
            const outerRingR = baseBurst * (0.5 + progress * 3.15);
            ctx.strokeStyle = `rgba(${cMain}, ${life * 0.92 * intensityMul})`;
            ctx.lineWidth = Math.max(1.5, 5.5 * life);
            ctx.beginPath();
            ctx.arc(pt.sx, cy, outerRingR, 0, Math.PI * 2);
            ctx.stroke();

            const lightningRingR = baseBurst * (0.42 + progress * 2.65);
            ctx.strokeStyle = `rgba(${cAccent}, ${life * 0.78 * intensityMul})`;
            ctx.lineWidth = Math.max(1.2, 2.8 * life);
            ctx.beginPath();
            ctx.arc(pt.sx, cy, lightningRingR, 0, Math.PI * 2);
            ctx.stroke();

            const innerRingR = baseBurst * (0.3 + progress * 2.05);
            ctx.strokeStyle = `rgba(${cCore}, ${life * 0.95 * intensityMul})`;
            ctx.lineWidth = Math.max(1.2, 3.2 * life);
            ctx.beginPath();
            ctx.arc(pt.sx, cy, innerRingR, 0, Math.PI * 2);
            ctx.stroke();

            // 3. Sharp anime starburst spikes radiating from impact point
            const spikes = 12;
            const spikeRot = (sIdx % 5) * 0.4 + progress * 0.25;
            ctx.save();
            ctx.translate(pt.sx, cy);
            ctx.rotate(spikeRot);
            ctx.beginPath();
            for (let k = 0; k < spikes * 2; k++) {
              const isTip = k % 2 === 0;
              const r = isTip
                ? baseBurst * (1.25 + progress * 2.25) * (k % 4 === 0 ? 1.2 : 0.88)
                : baseBurst * (0.25 + progress * 0.25);
              const ang = (k * Math.PI) / spikes;
              const rx = Math.cos(ang) * r;
              const ry = Math.sin(ang) * r;
              if (k === 0) ctx.moveTo(rx, ry);
              else ctx.lineTo(rx, ry);
            }
            ctx.closePath();
            ctx.fillStyle = `rgba(${cBright}, ${life * 0.72 * intensityMul})`;
            ctx.fill();
            ctx.restore();

            // 4. Outward-flying plasma shards & lightning streaks
            for (let sh = 0; sh < 12; sh++) {
              const ang = (sh / 12) * Math.PI * 2 + (sIdx % 7) * 0.37;
              const dist = baseBurst * (0.45 + progress * (2.6 + (sh % 3) * 0.7));
              const tailDist = Math.max(0, dist - baseBurst * (0.55 * life + 0.2));
              const x1 = pt.sx + Math.cos(ang) * tailDist;
              const y1 = cy + Math.sin(ang) * tailDist;
              const x2 = pt.sx + Math.cos(ang) * dist;
              const y2 = cy + Math.sin(ang) * dist;
              ctx.strokeStyle =
                sh % 3 === 0
                  ? `rgba(255, 255, 255, ${life * 0.96 * intensityMul})`
                  : sh % 3 === 1
                  ? `rgba(${cMain}, ${life * 0.92 * intensityMul})`
                  : `rgba(${cAccent}, ${life * 0.88 * intensityMul})`;
              ctx.lineWidth = Math.max(1.4, (sh % 3 === 0 ? 3.1 : 2.1) * life);
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(x1, y1);
              ctx.lineTo(x2, y2);
              ctx.stroke();
            }

            ctx.restore();
          } else if (sp.kind === 'iron_explosion') {
            const life = clamp(sp.life, 0, 1);
            const progress = 1 - life;
            const scaleFactor = pt.halfLanePx / LANE_HALF_WIDTH;
            const baseBurst = sp.radius * scaleFactor;
            const cy = pt.sy - baseBurst * 0.38;

            // Scorched crater shadow on lane wood
            ctx.save();
            ctx.globalAlpha = life * 0.42;
            const scorchR = baseBurst * (0.9 + progress * 1.4);
            const scorchGrad = ctx.createRadialGradient(pt.sx, pt.sy, 0, pt.sx, pt.sy, scorchR);
            scorchGrad.addColorStop(0, 'rgba(15, 23, 42, 0.85)');
            scorchGrad.addColorStop(0.55, 'rgba(67, 20, 7, 0.45)');
            scorchGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
            ctx.fillStyle = scorchGrad;
            ctx.beginPath();
            ctx.ellipse(pt.sx, pt.sy, scorchR, scorchR * 0.46, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            ctx.save();
            ctx.globalCompositeOperation = 'lighter';

            // 1. Intense fiery explosion dome
            const domeR = baseBurst * (0.95 + progress * 2.1);
            const fireGrad = ctx.createRadialGradient(pt.sx, cy, 0, pt.sx, cy, domeR);
            fireGrad.addColorStop(0, `rgba(255, 255, 255, ${life * 0.96})`);
            fireGrad.addColorStop(0.24, `rgba(254, 240, 138, ${life * 0.92})`);
            fireGrad.addColorStop(0.52, `rgba(249, 115, 22, ${life * 0.72})`);
            fireGrad.addColorStop(0.8, `rgba(220, 38, 38, ${life * 0.38})`);
            fireGrad.addColorStop(1, 'rgba(153, 27, 27, 0)');
            ctx.fillStyle = fireGrad;
            ctx.beginPath();
            ctx.arc(pt.sx, cy, domeR, 0, Math.PI * 2);
            ctx.fill();

            // 2. Concussive shockwave blast rings
            const outerWaveR = baseBurst * (0.45 + progress * 3.0);
            ctx.strokeStyle = `rgba(251, 146, 60, ${life * 0.88})`;
            ctx.lineWidth = Math.max(1.8, 5.8 * life);
            ctx.beginPath();
            ctx.arc(pt.sx, cy, outerWaveR, 0, Math.PI * 2);
            ctx.stroke();

            const innerWaveR = baseBurst * (0.3 + progress * 2.1);
            ctx.strokeStyle = `rgba(254, 240, 138, ${life * 0.95})`;
            ctx.lineWidth = Math.max(1.2, 3.2 * life);
            ctx.beginPath();
            ctx.arc(pt.sx, cy, innerWaveR, 0, Math.PI * 2);
            ctx.stroke();

            // 3. Jagged blast star polygon
            const spikes = 10;
            ctx.save();
            ctx.translate(pt.sx, cy);
            ctx.rotate((sIdx % 5) * 0.5 + progress * 0.2);
            ctx.beginPath();
            for (let k = 0; k < spikes * 2; k++) {
              const isTip = k % 2 === 0;
              const r = isTip
                ? baseBurst * (1.1 + progress * 1.95) * (k % 4 === 0 ? 1.18 : 0.85)
                : baseBurst * (0.32 + progress * 0.35);
              const ang = (k * Math.PI) / spikes;
              const rx = Math.cos(ang) * r;
              const ry = Math.sin(ang) * r;
              if (k === 0) ctx.moveTo(rx, ry);
              else ctx.lineTo(rx, ry);
            }
            ctx.closePath();
            ctx.fillStyle = `rgba(253, 224, 71, ${life * 0.72})`;
            ctx.fill();
            ctx.restore();

            ctx.restore();
          } else if (sp.kind === 'banana_piece') {
            const maxL = sp.maxLife ?? 1.25;
            const norm = clamp(sp.life / maxL, 0, 1);
            const alpha = norm < 0.28 ? norm / 0.28 : 1;
            const scaleFactor = pt.halfLanePx / LANE_HALF_WIDTH;
            const liftPx = (sp.z ?? 0) * scaleFactor * 0.92;
            const sz = Math.max(7.5, sp.radius * scaleFactor * 1.56);

            ctx.save();
            // Subtle floor shadow under airborne banana
            ctx.globalAlpha = alpha * clamp(0.32 - (sp.z ?? 0) * 0.0022, 0.06, 0.32);
            ctx.fillStyle = '#0F172A';
            ctx.beginPath();
            ctx.ellipse(pt.sx, pt.sy + 2, sz * 0.72, sz * 0.24, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.globalAlpha = alpha;
            ctx.translate(pt.sx, pt.sy - liftPx);
            ctx.rotate(sp.rot ?? 0);

            // Woody squared-off stem stalk at the tapered neck end
            ctx.beginPath();
            ctx.moveTo(-sz * 1.1, -sz * 0.66);
            ctx.lineTo(-sz * 0.92, -sz * 0.74);
            ctx.lineTo(-sz * 0.78, -sz * 0.42);
            ctx.lineTo(-sz * 0.96, -sz * 0.34);
            ctx.closePath();
            ctx.fillStyle = '#6B3F12';
            ctx.fill();
            ctx.lineWidth = Math.max(1, sz * 0.09);
            ctx.strokeStyle = '#451A03';
            ctx.lineJoin = 'round';
            ctx.stroke();

            // Dark flat cut surface at end of stalk
            ctx.fillStyle = '#3B1806';
            ctx.beginPath();
            ctx.ellipse(-sz * 1.01, -sz * 0.7, sz * 0.11, sz * 0.055, -0.4, 0, Math.PI * 2);
            ctx.fill();

            // Asymmetric plump banana silhouette path helper
            const traceBananaBody = () => {
              ctx.beginPath();
              ctx.moveTo(-sz * 0.95, -sz * 0.4);
              // Full, rounded outer lower belly sweeping across center-right
              ctx.bezierCurveTo(-sz * 0.88, sz * 0.36, -sz * 0.16, sz * 0.88, sz * 0.56, sz * 0.55);
              // Gentle taper upward to the rounded blossom tip
              ctx.bezierCurveTo(sz * 0.88, sz * 0.4, sz * 1.05, sz * 0.04, sz * 0.99, -sz * 0.18);
              ctx.quadraticCurveTo(sz * 0.95, -sz * 0.29, sz * 0.83, -sz * 0.2);
              // Concave upper curve keeping a generous chunky waist
              ctx.bezierCurveTo(sz * 0.54, sz * 0.14, -sz * 0.14, sz * 0.24, -sz * 0.56, -sz * 0.15);
              // Distinct tapered banana neck flowing up to stalk collar
              ctx.bezierCurveTo(-sz * 0.72, -sz * 0.3, -sz * 0.75, -sz * 0.41, -sz * 0.79, -sz * 0.46);
              ctx.closePath();
            };

            traceBananaBody();
            const bGrad = ctx.createLinearGradient(-sz * 0.18, -sz * 0.34, sz * 0.16, sz * 0.76);
            bGrad.addColorStop(0, '#FEF9C3');
            bGrad.addColorStop(0.36, sp.color);
            bGrad.addColorStop(0.74, '#FACC15');
            bGrad.addColorStop(1, '#CA8A04');
            ctx.fillStyle = bGrad;
            ctx.fill();

            // Interior shading clipped cleanly to banana peel
            ctx.save();
            traceBananaBody();
            ctx.clip();

            // Slight fresh yellow-green tint right beneath the stem neck
            const neckTint = ctx.createRadialGradient(
              -sz * 0.84,
              -sz * 0.36,
              sz * 0.04,
              -sz * 0.84,
              -sz * 0.36,
              sz * 0.42
            );
            neckTint.addColorStop(0, 'rgba(132, 204, 22, 0.62)');
            neckTint.addColorStop(1, 'rgba(132, 204, 22, 0)');
            ctx.fillStyle = neckTint;
            ctx.fillRect(-sz * 1.2, -sz * 0.8, sz * 0.9, sz * 0.9);

            // Lower shaded angular peel plane below longitudinal ridge
            ctx.beginPath();
            ctx.moveTo(-sz * 0.86, -sz * 0.3);
            ctx.bezierCurveTo(-sz * 0.46, sz * 0.32, sz * 0.28, sz * 0.46, sz * 0.92, -sz * 0.14);
            ctx.lineTo(sz * 1.15, sz * 0.95);
            ctx.lineTo(-sz * 1.15, sz * 0.95);
            ctx.closePath();
            ctx.fillStyle = 'rgba(180, 118, 6, 0.24)';
            ctx.fill();

            // Faint warm-brown blush right before the dark blossom tip
            const tipTint = ctx.createRadialGradient(
              sz * 0.95,
              -sz * 0.19,
              0,
              sz * 0.95,
              -sz * 0.19,
              sz * 0.22
            );
            tipTint.addColorStop(0, 'rgba(120, 53, 15, 0.58)');
            tipTint.addColorStop(1, 'rgba(120, 53, 15, 0)');
            ctx.fillStyle = tipTint;
            ctx.fillRect(sz * 0.65, -sz * 0.48, sz * 0.5, sz * 0.55);

            ctx.restore();

            // Signature longitudinal peel ridge crease + sunlit glossy edge above it
            ctx.beginPath();
            ctx.moveTo(-sz * 0.72, -sz * 0.16);
            ctx.bezierCurveTo(-sz * 0.3, sz * 0.34, sz * 0.32, sz * 0.44, sz * 0.82, -sz * 0.08);
            ctx.strokeStyle = 'rgba(161, 98, 7, 0.58)';
            ctx.lineWidth = Math.max(0.85, sz * 0.075);
            ctx.lineCap = 'round';
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(-sz * 0.58, -sz * 0.09);
            ctx.bezierCurveTo(-sz * 0.2, sz * 0.24, sz * 0.32, sz * 0.32, sz * 0.72, -sz * 0.09);
            ctx.strokeStyle = 'rgba(255, 253, 232, 0.85)';
            ctx.lineWidth = Math.max(0.95, sz * 0.09);
            ctx.lineCap = 'round';
            ctx.stroke();

            // Crisp warm-brown peel contour outline
            traceBananaBody();
            ctx.lineWidth = Math.max(1.15, sz * 0.105);
            ctx.strokeStyle = '#713F12';
            ctx.lineJoin = 'round';
            ctx.stroke();

            // Distinct tiny dark brown blossom nub at tip
            ctx.fillStyle = '#451A03';
            ctx.beginPath();
            ctx.ellipse(sz * 0.97, -sz * 0.2, Math.max(1.2, sz * 0.095), Math.max(0.9, sz * 0.065), 0.7, 0, Math.PI * 2);
            ctx.fill();

            ctx.restore();
          } else if (sp.kind === 'heart_piece') {
            const maxL = sp.maxLife ?? 1.3;
            const norm = clamp(sp.life / maxL, 0, 1);
            const popIn = norm > 0.88 ? 0.65 + ((1 - norm) / 0.12) * 0.45 : 1;
            const alpha = norm < 0.32 ? norm / 0.32 : 1;
            const scaleFactor = pt.halfLanePx / LANE_HALF_WIDTH;
            const liftPx = (sp.z ?? 0) * scaleFactor * 0.96;
            const sz = Math.max(5.5, sp.radius * scaleFactor * 1.18) * popIn;

            ctx.save();
            ctx.translate(pt.sx, pt.sy - liftPx);
            ctx.rotate(sp.rot ?? 0);

            // Soft rosy radiant glow behind each scattered heart
            ctx.globalAlpha = alpha * 0.42;
            const glow = ctx.createRadialGradient(0, 0, sz * 0.1, 0, 0, sz * 1.45);
            glow.addColorStop(0, sp.color);
            glow.addColorStop(1, 'rgba(244, 63, 94, 0)');
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(0, 0, sz * 1.45, 0, Math.PI * 2);
            ctx.fill();

            // Plump glossy heart silhouette
            ctx.globalAlpha = alpha;
            ctx.beginPath();
            ctx.moveTo(0, sz * 0.86);
            ctx.bezierCurveTo(-sz * 1.15, sz * 0.22, -sz * 1.12, -sz * 0.82, -sz * 0.48, -sz * 0.82);
            ctx.bezierCurveTo(-sz * 0.14, -sz * 0.82, 0, -sz * 0.46, 0, -sz * 0.38);
            ctx.bezierCurveTo(0, -sz * 0.46, sz * 0.14, -sz * 0.82, sz * 0.48, -sz * 0.82);
            ctx.bezierCurveTo(sz * 1.12, -sz * 0.82, sz * 1.15, sz * 0.22, 0, sz * 0.86);
            ctx.closePath();

            const hGrad = ctx.createRadialGradient(-sz * 0.12, -sz * 0.08, sz * 0.06, 0, 0, sz * 1.05);
            hGrad.addColorStop(0, '#FFE4EC');
            hGrad.addColorStop(0.42, sp.color);
            hGrad.addColorStop(1, '#BE123C');
            ctx.fillStyle = hGrad;
            ctx.fill();
            ctx.lineWidth = Math.max(0.9, sz * 0.1);
            ctx.strokeStyle = 'rgba(255, 228, 236, 0.88)';
            ctx.stroke();

            // Glossy lobe highlight dot
            ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
            ctx.beginPath();
            ctx.ellipse(-sz * 0.44, -sz * 0.42, sz * 0.2, sz * 0.11, -0.55, 0, Math.PI * 2);
            ctx.fill();

            ctx.restore();
          } else if (sp.kind === 'bone_piece') {
            const maxL = sp.maxLife ?? 1.15;
            const norm = clamp(sp.life / maxL, 0, 1);
            const alpha = norm < 0.28 ? norm / 0.28 : 1;
            const scaleFactor = pt.halfLanePx / LANE_HALF_WIDTH;
            const liftPx = (sp.z ?? 0) * scaleFactor * 0.92;
            const sz = Math.max(6.2, sp.radius * scaleFactor * 1.42);

            ctx.save();
            // Subtle floor shadow under tumbling bone
            ctx.globalAlpha = alpha * clamp(0.3 - (sp.z ?? 0) * 0.0022, 0.06, 0.3);
            ctx.fillStyle = '#0F172A';
            ctx.beginPath();
            ctx.ellipse(pt.sx, pt.sy + 2, sz * 0.78, sz * 0.22, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.globalAlpha = alpha;
            ctx.translate(pt.sx, pt.sy - liftPx);
            ctx.rotate(sp.rot ?? 0);

            const halfLen = sz * 0.68;
            const shaftH = sz * 0.22;
            const knobR = sz * 0.25;
            const knobOffY = sz * 0.19;

            const traceBone = (expand: number) => {
              const r = knobR + expand;
              ctx.beginPath();
              ctx.roundRect(
                -halfLen - expand,
                -shaftH - expand,
                (halfLen + expand) * 2,
                (shaftH + expand) * 2,
                shaftH * 0.85
              );
              const knobs: [number, number][] = [
                [-halfLen, -knobOffY],
                [-halfLen, knobOffY],
                [halfLen, -knobOffY],
                [halfLen, knobOffY],
              ];
              for (const [kx, ky] of knobs) {
                ctx.moveTo(kx + r, ky);
                ctx.arc(kx, ky, r, 0, Math.PI * 2);
              }
              ctx.fill();
            };

            // Dark crisp outline drawn underneath bone fills
            ctx.fillStyle = '#475569';
            traceBone(0.95);

            // Warm ivory bone body & paired joint knobs
            ctx.fillStyle = sp.color;
            traceBone(0);

            // Highlight streak along upper shaft ridge
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
            ctx.lineWidth = Math.max(0.85, sz * 0.095);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-halfLen * 0.72, -shaftH * 0.36);
            ctx.lineTo(halfLen * 0.72, -shaftH * 0.36);
            ctx.stroke();

            ctx.restore();
          } else if (sp.kind === 'explosion_smoke') {
            const maxL = sp.maxLife ?? 0.85;
            const norm = clamp(sp.life / maxL, 0, 1);
            const progress = 1 - norm;
            const scaleFactor = pt.halfLanePx / LANE_HALF_WIDTH;
            const liftPx = (sp.z ?? 0) * scaleFactor * 0.9;
            const r = Math.max(4, sp.radius * scaleFactor * (0.8 + progress * 1.65));

            ctx.save();
            ctx.globalAlpha = norm * 0.55;
            const sGrad = ctx.createRadialGradient(pt.sx, pt.sy - liftPx, 0, pt.sx, pt.sy - liftPx, r);
            sGrad.addColorStop(0, sp.color);
            sGrad.addColorStop(0.65, 'rgba(30, 41, 59, 0.65)');
            sGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
            ctx.fillStyle = sGrad;
            ctx.beginPath();
            ctx.arc(pt.sx, pt.sy - liftPx, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          } else if (sp.kind === 'explosion_ember') {
            const maxL = sp.maxLife ?? 0.7;
            const norm = clamp(sp.life / maxL, 0, 1);
            const scaleFactor = pt.halfLanePx / LANE_HALF_WIDTH;
            const liftPx = (sp.z ?? 0) * scaleFactor * 0.92;
            const sz = Math.max(2, sp.radius * scaleFactor * 1.15);

            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = Math.min(1, norm * 1.35);
            const sx = pt.sx;
            const sy = pt.sy - liftPx;
            const tailX = sx - (sp.vx ?? 0) * scaleFactor * 0.04;
            const tailY = sy - (sp.vy ?? 0) * scaleFactor * 0.04 + (sp.vz ?? 0) * scaleFactor * 0.03;
            ctx.strokeStyle = sp.color;
            ctx.lineWidth = Math.max(1.5, sz * 0.85);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(tailX, tailY);
            ctx.lineTo(sx, sy);
            ctx.stroke();

            ctx.fillStyle = '#FFFBEB';
            ctx.beginPath();
            ctx.arc(sx, sy, sz * 0.65, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          } else {
            ctx.save();
            ctx.globalAlpha = Math.max(0, sp.life);
            ctx.strokeStyle = sp.color;
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(pt.sx, pt.sy, sp.radius * (1.8 - sp.life), 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
        }

        if (curReplayCam?.active && curReplayCam.mode === 'comical') {
          for (const pin of renderPins) {
            if (pin.hitFlash <= 0.18) continue;
            const p = project(pin.x, pin.y);
            const scaleFactor = p.halfLanePx / LANE_HALF_WIDTH;
            const baseR = pin.radius * scaleFactor;
            const burstR = baseR * (1.45 + (1 - pin.hitFlash) * 1.1);
            const cx = p.sx;
            const cy = p.sy - baseR * 2.4;

            ctx.save();
            ctx.globalAlpha = Math.min(0.95, pin.hitFlash * 1.2);
            ctx.translate(cx, cy);
            ctx.rotate((1 - pin.hitFlash) * 0.7);
            ctx.beginPath();
            const spikes = 8;
            for (let i = 0; i < spikes * 2; i++) {
              const r = i % 2 === 0 ? burstR : burstR * 0.48;
              const ang = (i * Math.PI) / spikes;
              const sx = Math.cos(ang) * r;
              const sy = Math.sin(ang) * r;
              if (i === 0) ctx.moveTo(sx, sy);
              else ctx.lineTo(sx, sy);
            }
            ctx.closePath();
            ctx.fillStyle = '#FEF08A';
            ctx.fill();
            ctx.lineWidth = 1.6;
            ctx.strokeStyle = '#EA580C';
            ctx.stroke();
            ctx.restore();
          }
        }
      }

      // 6. Ball Trail & 3D Ball Sprite / Gradient Sphere
      const activeBallProf = curSim ? curSim.ball.profile : equippedBall;
      const isCpuBall = Boolean(curSim && curDefTeam === 'PLAYER');
      const isGoldEnergy = activeBallProf.id === 'energy';
      const isBlueEnergy = activeBallProf.id === 'blue';
      const isWeakBlueEnergy = activeBallProf.id === 'weakblue';
      const isEnergyBlast = isGoldEnergy || isBlueEnergy || isWeakBlueEnergy;
      const energyPalette = isWeakBlueEnergy
        ? {
            outer: '56, 189, 248',
            main: '125, 211, 252',
            bright: '224, 242, 254',
            core: '240, 249, 255',
            arcA: '240, 249, 255',
            arcB: '125, 211, 252',
            emberA: '186, 230, 253',
            emberB: '125, 211, 252',
            widthMul: 0.72,
            auraMul: 0.78,
            alphaMul: 0.8,
          }
        : isBlueEnergy
        ? {
            outer: '37, 99, 235',
            main: '56, 189, 248',
            bright: '186, 230, 253',
            core: '240, 249, 255',
            arcA: '186, 230, 253',
            arcB: '96, 165, 250',
            emberA: '56, 189, 248',
            emberB: '147, 197, 253',
            widthMul: 1,
            auraMul: 1,
            alphaMul: 1,
          }
        : {
            outer: '234, 88, 12',
            main: '251, 191, 36',
            bright: '254, 240, 138',
            core: '255, 251, 235',
            arcA: '56, 189, 248',
            arcB: '255, 247, 205',
            emberA: '252, 211, 77',
            emberB: '125, 211, 252',
            widthMul: 1,
            auraMul: 1,
            alphaMul: 1,
          };
      const isBananaBall = activeBallProf.id === 'banana';
      const isHeartBall = activeBallProf.id === 'heart';
      const isIronBall = activeBallProf.id === 'tekyu';
      const isOrganicBall =
        isBananaBall ||
        isHeartBall ||
        activeBallProf.id === 'skul' ||
        activeBallProf.id === 'sabo' ||
        activeBallProf.id === 'saboten' ||
        activeBallProf.id === 'bro' ||
        activeBallProf.id === 'frapan' ||
        activeBallProf.id === 'bani' ||
        activeBallProf.id === 'dino';
      const hasSignatureTheme = isEnergyBlast || isOrganicBall || isIronBall;
      const ballColor =
        isCpuBall && !hasSignatureTheme
          ? { main: '#DC2626', light: '#FCA5A5', dark: '#7F1D1D' }
          : {
              main: activeBallProf.color,
              light: activeBallProf.lightColor,
              dark: activeBallProf.darkColor,
            };

      if (curSim && curSim.ball.trail.length > 0) {
        if (isEnergyBlast) {
          // ONE continuous, thick, glowing Ki energy beam ribbon from launch origin to energy orb
          const rawWorldPts = [...curSim.ball.trail, { x: ballX, y: ballY }];
          const projectedPts: { sx: number; sy: number; r: number }[] = [];
          for (const wPt of rawWorldPts) {
            if (wPt.y < -16) continue;
            const p = project(wPt.x, wPt.y);
            const r = BALL_RADIUS * (p.halfLanePx / LANE_HALF_WIDTH);
            const prev = projectedPts[projectedPts.length - 1];
            if (!prev || Math.hypot(p.sx - prev.sx, p.sy - prev.sy) >= 1.5) {
              projectedPts.push({ sx: p.sx, sy: p.sy, r });
            }
          }

          if (projectedPts.length >= 2) {
            const drawBeamRibbon = (widthScale: number, fillStyle: string) => {
              const leftPts: { x: number; y: number }[] = [];
              const rightPts: { x: number; y: number }[] = [];

              for (let i = 0; i < projectedPts.length; i++) {
                const prev = projectedPts[Math.max(0, i - 1)];
                const next = projectedPts[Math.min(projectedPts.length - 1, i + 1)];
                let dx = next.sx - prev.sx;
                let dy = next.sy - prev.sy;
                const len = Math.hypot(dx, dy) || 1;
                dx /= len;
                dy /= len;
                const nx = -dy;
                const ny = dx;
                const halfW = projectedPts[i].r * widthScale;
                leftPts.push({
                  x: projectedPts[i].sx + nx * halfW,
                  y: projectedPts[i].sy + ny * halfW,
                });
                rightPts.push({
                  x: projectedPts[i].sx - nx * halfW,
                  y: projectedPts[i].sy - ny * halfW,
                });
              }

              ctx.fillStyle = fillStyle;
              ctx.beginPath();
              ctx.moveTo(leftPts[0].x, leftPts[0].y);
              for (let i = 1; i < leftPts.length; i++) {
                ctx.lineTo(leftPts[i].x, leftPts[i].y);
              }
              for (let i = rightPts.length - 1; i >= 0; i--) {
                ctx.lineTo(rightPts[i].x, rightPts[i].y);
              }
              ctx.closePath();
              ctx.fill();

              // Smooth rounded cap at firing origin
              const startPt = projectedPts[0];
              ctx.beginPath();
              ctx.arc(startPt.sx, startPt.sy, startPt.r * widthScale, 0, Math.PI * 2);
              ctx.fill();
            };

            const beamFlicker = 1 + Math.sin(timeSec * 30) * 0.05;
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';

            // Layer 1: Wide outer plasma aura beam
            drawBeamRibbon(
              1.55 * beamFlicker * energyPalette.widthMul,
              `rgba(${energyPalette.outer}, ${0.44 * energyPalette.alphaMul})`
            );
            // Layer 2: Solid radiant main beam shaft
            drawBeamRibbon(
              0.95 * beamFlicker * energyPalette.widthMul,
              `rgba(${energyPalette.main}, ${0.88 * energyPalette.alphaMul})`
            );
            // Layer 3: Blinding white-hot inner plasma core
            drawBeamRibbon(
              0.45 * beamFlicker * energyPalette.widthMul,
              `rgba(${energyPalette.core}, ${0.96 * energyPalette.alphaMul})`
            );

            // Layer 4: Twin crackling electric arcs weaving along the shaft
            const drawCracklingArc = (strokeStyle: string, phaseOffset: number, ampScale: number) => {
              ctx.strokeStyle = strokeStyle;
              ctx.lineWidth = Math.max(
                1.2,
                projectedPts[projectedPts.length - 1].r * 0.15 * energyPalette.widthMul
              );
              ctx.lineCap = 'round';
              ctx.lineJoin = 'round';
              ctx.beginPath();
              for (let i = 0; i < projectedPts.length; i += 2) {
                const ptCur = projectedPts[i];
                const prev = projectedPts[Math.max(0, i - 1)];
                const next = projectedPts[Math.min(projectedPts.length - 1, i + 1)];
                let dx = next.sx - prev.sx;
                let dy = next.sy - prev.sy;
                const len = Math.hypot(dx, dy) || 1;
                dx /= len;
                dy /= len;
                const nx = -dy;
                const ny = dx;
                const wave = Math.sin(i * 1.15 - timeSec * 36 + phaseOffset);
                const jitter = Math.cos(i * 2.7 + timeSec * 52 + phaseOffset) * 0.35;
                const offset = (wave + jitter) * ptCur.r * ampScale * energyPalette.widthMul;
                const px = ptCur.sx + nx * offset;
                const py = ptCur.sy + ny * offset;
                if (i === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
              }
              ctx.stroke();
            };
            drawCracklingArc(`rgba(${energyPalette.arcA}, ${0.88 * energyPalette.alphaMul})`, 0, 0.92);
            drawCracklingArc(
              `rgba(${energyPalette.arcB}, ${0.9 * energyPalette.alphaMul})`,
              Math.PI,
              0.62
            );

            // Firing muzzle glow at launch origin
            const originPt = projectedPts[0];
            const muzzleR = originPt.r * 2.15 * energyPalette.auraMul;
            const muzzleGrad = ctx.createRadialGradient(
              originPt.sx,
              originPt.sy,
              0,
              originPt.sx,
              originPt.sy,
              muzzleR
            );
            muzzleGrad.addColorStop(0, `rgba(255, 255, 255, ${0.94 * energyPalette.alphaMul})`);
            muzzleGrad.addColorStop(
              0.38,
              `rgba(${energyPalette.main}, ${0.72 * energyPalette.alphaMul})`
            );
            muzzleGrad.addColorStop(
              0.75,
              `rgba(${energyPalette.outer}, ${0.3 * energyPalette.alphaMul})`
            );
            muzzleGrad.addColorStop(1, `rgba(${energyPalette.outer}, 0)`);
            ctx.fillStyle = muzzleGrad;
            ctx.beginPath();
            ctx.arc(originPt.sx, originPt.sy, muzzleR, 0, Math.PI * 2);
            ctx.fill();

            ctx.restore();
          }
        } else if (curSim.ball.trail.length > 1) {
          ctx.save();
          const trailLen = curSim.ball.trail.length;
          for (let i = 1; i < trailLen; i++) {
            const prev = project(curSim.ball.trail[i - 1].x, curSim.ball.trail[i - 1].y);
            const curr = project(curSim.ball.trail[i].x, curSim.ball.trail[i].y);
            const ratio = i / trailLen;
            ctx.strokeStyle = isIronBall ? '#1E293B' : ballColor.main;
            ctx.globalAlpha = ratio * (isIronBall ? 0.62 : isBananaBall || isHeartBall ? 0.52 : 0.38);
            ctx.lineWidth = Math.max(
              2,
              BALL_RADIUS * (isIronBall ? 1.32 : isBananaBall || isHeartBall ? 1.25 : 1.1) * curr.scale
            );
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(prev.sx, prev.sy);
            ctx.lineTo(curr.sx, curr.sy);
            ctx.stroke();

            if (isIronBall) {
              // Inner molten steel core streak + flying orange friction sparks
              ctx.strokeStyle = '#64748B';
              ctx.globalAlpha = ratio * 0.45;
              ctx.lineWidth = Math.max(1.2, BALL_RADIUS * 0.46 * curr.scale);
              ctx.beginPath();
              ctx.moveTo(prev.sx, prev.sy);
              ctx.lineTo(curr.sx, curr.sy);
              ctx.stroke();

              if (i % 4 === 0) {
                const gs = Math.max(1.8, BALL_RADIUS * 0.25 * curr.scale);
                const driftX = Math.sin(i * 2.7 + timeSec * 18) * BALL_RADIUS * curr.scale * 0.9;
                const driftY = Math.cos(i * 1.9 + timeSec * 14) * gs * 0.9;
                ctx.save();
                ctx.globalCompositeOperation = 'lighter';
                ctx.globalAlpha = ratio * 0.88;
                ctx.fillStyle = i % 8 === 0 ? '#FEF08A' : '#F97316';
                ctx.beginPath();
                ctx.arc(curr.sx + driftX, curr.sy + driftY, gs, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
              }
            } else if (isHeartBall && i % 7 === 0) {
              const hs = Math.max(3, BALL_RADIUS * 0.46 * curr.scale);
              const driftX = Math.sin(i * 1.9 + timeSec * 8) * hs * 1.3;
              const driftY = -Math.abs(Math.cos(i * 1.4)) * hs * 1.2;
              ctx.save();
              ctx.globalAlpha = ratio * 0.7;
              ctx.translate(curr.sx + driftX, curr.sy + driftY);
              ctx.fillStyle = i % 14 === 0 ? '#FBCFE8' : '#F472B6';
              ctx.beginPath();
              ctx.moveTo(0, hs * 0.8);
              ctx.bezierCurveTo(-hs, hs * 0.2, -hs, -hs * 0.75, -hs * 0.45, -hs * 0.75);
              ctx.bezierCurveTo(-hs * 0.12, -hs * 0.75, 0, -hs * 0.4, 0, -hs * 0.32);
              ctx.bezierCurveTo(0, -hs * 0.4, hs * 0.12, -hs * 0.75, hs * 0.45, -hs * 0.75);
              ctx.bezierCurveTo(hs, -hs * 0.75, hs, hs * 0.2, 0, hs * 0.8);
              ctx.closePath();
              ctx.fill();
              ctx.restore();
            } else if (isBananaBall && i % 6 === 0) {
              const gs = Math.max(2, BALL_RADIUS * 0.32 * curr.scale);
              const driftX = Math.cos(i * 2.1 + timeSec * 10) * gs * 1.8;
              ctx.fillStyle = i % 12 === 0 ? '#FEF9C3' : '#FACC15';
              ctx.globalAlpha = ratio * 0.76;
              ctx.beginPath();
              ctx.arc(curr.sx + driftX, curr.sy - gs * 0.6, gs, 0, Math.PI * 2);
              ctx.fill();
            }
          }
          ctx.restore();
        }
      }

      if (ballY > -20) {
        const bp = project(ballX, ballY);
        const scaleFactor = bp.halfLanePx / LANE_HALF_WIDTH;
        const bR = BALL_RADIUS * scaleFactor;

        if (isEnergyBlast) {
          // Warm golden-amber floor light reflection beneath hovering plasma orb
          const floorGlow = ctx.createRadialGradient(bp.sx, bp.sy + bR * 0.52, 0, bp.sx, bp.sy + bR * 0.52, bR * 1.8);
          floorGlow.addColorStop(0, 'rgba(245, 158, 11, 0.52)');
          floorGlow.addColorStop(0.6, 'rgba(234, 88, 12, 0.22)');
          floorGlow.addColorStop(1, 'rgba(234, 88, 12, 0)');
          ctx.fillStyle = floorGlow;
          ctx.beginPath();
          ctx.ellipse(bp.sx, bp.sy + bR * 0.52, bR * 1.65, bR * 0.65, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
          ctx.beginPath();
          ctx.ellipse(bp.sx + 2, bp.sy + bR * 0.48, bR * 1.08, bR * 0.45, 0, 0, Math.PI * 2);
          ctx.fill();
          if (isHeartBall) {
            const pinkGlow = ctx.createRadialGradient(bp.sx, bp.sy + bR * 0.48, 0, bp.sx, bp.sy + bR * 0.48, bR * 1.45);
            pinkGlow.addColorStop(0, 'rgba(244, 63, 94, 0.4)');
            pinkGlow.addColorStop(1, 'rgba(244, 63, 94, 0)');
            ctx.fillStyle = pinkGlow;
            ctx.beginPath();
            ctx.ellipse(bp.sx, bp.sy + bR * 0.48, bR * 1.45, bR * 0.56, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        if (curCanAim && pull.active) {
          const pullDx = pull.currentClientX - pull.originClientX;
          const pullDy = Math.max(0, pull.currentClientY - pull.originClientY);
          const drawDx = clamp(pullDx * 0.45, -45, 45);
          const drawDy = clamp(pullDy * 0.4, 0, 38);

          if (pull.readyToFire) {
            ctx.strokeStyle = isEnergyBlast ? '#FCD34D' : ballColor.main;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(bp.sx, bp.sy);
            ctx.lineTo(bp.sx + drawDx, bp.sy + drawDy);
            ctx.stroke();
          }

          ctx.strokeStyle = pull.power > 0.85 ? (isEnergyBlast ? '#FFFFFF' : '#DC2626') : ballColor.main;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(bp.sx, bp.sy, bR + 7, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pull.power);
          ctx.stroke();
        }

        const ballCutout = getCachedCutout(
          activeBallProf.imageUrl,
          activeBallProf.imageChroma ?? 'green_ball'
        );
        if (isEnergyBlast) {
          const chargeBoost = curCanAim && pull.active ? 1 + pull.power * 0.35 : 1;
          const pulse = 1 + Math.sin(timeSec * 16) * 0.07;
          const auraR = bR * 2.15 * energyPalette.auraMul * pulse * chargeBoost;

          ctx.save();
          ctx.globalCompositeOperation = 'lighter';

          // Wide radiant plasma aura matching ball color
          const auraGrad = ctx.createRadialGradient(bp.sx, bp.sy, bR * 0.15, bp.sx, bp.sy, auraR);
          auraGrad.addColorStop(0, `rgba(255, 255, 255, ${0.92 * energyPalette.alphaMul})`);
          auraGrad.addColorStop(
            0.28,
            `rgba(${energyPalette.bright}, ${0.8 * energyPalette.alphaMul})`
          );
          auraGrad.addColorStop(0.58, `rgba(${energyPalette.main}, ${0.5 * energyPalette.alphaMul})`);
          auraGrad.addColorStop(
            0.84,
            `rgba(${energyPalette.outer}, ${0.22 * energyPalette.alphaMul})`
          );
          auraGrad.addColorStop(1, `rgba(${energyPalette.outer}, 0)`);
          ctx.fillStyle = auraGrad;
          ctx.beginPath();
          ctx.arc(bp.sx, bp.sy, auraR, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          if (ballCutout) {
            const drawR = bR * (isWeakBlueEnergy ? 1.38 : 1.52) * pulse * chargeBoost;
            ctx.save();
            ctx.translate(bp.sx, bp.sy);
            const rot = curSim ? curSim.ball.rotation * 0.42 : timeSec * 1.1;
            ctx.rotate(rot);
            ctx.drawImage(ballCutout.canvas, -drawR, -drawR, drawR * 2, drawR * 2);
            ctx.restore();
          } else {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const coreR = bR * 1.05 * pulse;
            const coreGrad = ctx.createRadialGradient(bp.sx, bp.sy, 0, bp.sx, bp.sy, coreR);
            coreGrad.addColorStop(0, '#FFFFFF');
            coreGrad.addColorStop(0.45, `rgba(${energyPalette.bright}, 1)`);
            coreGrad.addColorStop(0.82, `rgba(${energyPalette.main}, 1)`);
            coreGrad.addColorStop(1, `rgba(${energyPalette.outer}, 0.2)`);
            ctx.fillStyle = coreGrad;
            ctx.beginPath();
            ctx.arc(bp.sx, bp.sy, coreR, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          // Orbiting incandescent embers & crackling electric rim arcs
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const sparkCount = isWeakBlueEnergy ? 6 : 9;
          for (let f = 0; f < sparkCount; f++) {
            const phase = timeSec * (6.5 + (f % 3) * 2.1) + f * 1.17;
            const orbitDist =
              bR *
              (0.94 + ((Math.sin(timeSec * 11 + f * 2.3) + 1) * 0.5) * 0.72) *
              energyPalette.auraMul *
              chargeBoost;
            const fx = bp.sx + Math.cos(phase) * orbitDist;
            const fy = bp.sy + Math.sin(phase) * orbitDist;
            const fRadius = Math.max(
              1.1,
              bR * (f % 3 === 0 ? 0.14 : 0.1) * energyPalette.auraMul
            );
            ctx.fillStyle =
              f % 3 === 0
                ? `rgba(255, 255, 255, ${0.92 * energyPalette.alphaMul})`
                : f % 3 === 1
                ? `rgba(${energyPalette.emberA}, ${0.9 * energyPalette.alphaMul})`
                : `rgba(${energyPalette.emberB}, ${0.88 * energyPalette.alphaMul})`;
            ctx.beginPath();
            ctx.arc(fx, fy, fRadius, 0, Math.PI * 2);
            ctx.fill();
          }

          const arcCount = isWeakBlueEnergy ? 2 : 3;
          for (let a = 0; a < arcCount; a++) {
            const startAng = timeSec * (8 + a * 3) + a * 2.1;
            ctx.strokeStyle =
              a % 2 === 0
                ? `rgba(${energyPalette.arcA}, ${0.72 * energyPalette.alphaMul})`
                : `rgba(${energyPalette.bright}, ${0.78 * energyPalette.alphaMul})`;
            ctx.lineWidth = Math.max(1.1, bR * 0.1);
            ctx.beginPath();
            ctx.arc(
              bp.sx,
              bp.sy,
              bR * (1.16 + a * 0.15) * energyPalette.auraMul * chargeBoost,
              startAng,
              startAng + 0.8
            );
            ctx.stroke();
          }

          ctx.restore();
        } else if (ballCutout) {
          const drawScale = isHeartBall
            ? 1.24
            : isBananaBall
            ? 1.18
            : activeBallProf.id === 'sabo' || activeBallProf.id === 'saboten'
            ? 1.12
            : activeBallProf.id === 'dino' ||
              activeBallProf.id === 'bani' ||
              activeBallProf.id === 'skul' ||
              activeBallProf.id === 'bro'
            ? 1.08
            : activeBallProf.id === 'frapan'
            ? 1.04
            : 1;
          const drawR = bR * drawScale;

          if (isHeartBall) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const heartAura = ctx.createRadialGradient(bp.sx, bp.sy, bR * 0.2, bp.sx, bp.sy, bR * 1.55);
            heartAura.addColorStop(0, 'rgba(251, 113, 133, 0.42)');
            heartAura.addColorStop(1, 'rgba(236, 72, 153, 0)');
            ctx.fillStyle = heartAura;
            ctx.beginPath();
            ctx.arc(bp.sx, bp.sy, bR * 1.55, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          ctx.save();
          ctx.translate(bp.sx, bp.sy);
          const rot = isHeartBall
            ? curSim
              ? Math.sin(curSim.elapsed * 16) * 0.26
              : Math.sin(timeSec * 3.2) * 0.08
            : curSim
            ? curSim.ball.rotation * (isBananaBall ? 0.45 : 0.35)
            : 0;
          const heartPulse = isHeartBall ? 1 + Math.sin(timeSec * (curSim ? 14 : 4)) * 0.045 : 1;
          ctx.scale(heartPulse, heartPulse);
          ctx.rotate(rot);
          ctx.drawImage(ballCutout.canvas, -drawR, -drawR, drawR * 2, drawR * 2);
          ctx.restore();

          if (isCpuBall && !isOrganicBall && !isIronBall) {
            ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(bp.sx, bp.sy, bR + 1.5, 0, Math.PI * 2);
            ctx.stroke();
          }
        } else {
          const ballGrad = ctx.createRadialGradient(
            bp.sx - bR * 0.32,
            bp.sy - bR * 0.35,
            bR * 0.12,
            bp.sx,
            bp.sy,
            bR
          );
          ballGrad.addColorStop(0, ballColor.light);
          ballGrad.addColorStop(0.55, ballColor.main);
          ballGrad.addColorStop(1, ballColor.dark);

          ctx.fillStyle = ballGrad;
          ctx.beginPath();
          ctx.arc(bp.sx, bp.sy, bR, 0, Math.PI * 2);
          ctx.fill();

          const rot = curSim ? curSim.ball.rotation : 0;
          ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
          const hx1 = bp.sx + Math.cos(rot - 0.5) * bR * 0.32;
          const hy1 = bp.sy + Math.sin(rot - 0.5) * bR * 0.32;
          const hx2 = bp.sx + Math.cos(rot + 0.3) * bR * 0.32;
          const hy2 = bp.sy + Math.sin(rot + 0.3) * bR * 0.32;
          ctx.beginPath();
          ctx.arc(hx1, hy1, Math.max(1.5, bR * 0.11), 0, Math.PI * 2);
          ctx.arc(hx2, hy2, Math.max(1.5, bR * 0.11), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      for (const frontPin of frontPinsAfterBall) {
        drawPinEntity(frontPin);
      }

      ctx.restore(); // End world/replay camera transform

      // Brief flash overlay when energy beam or iron ball detonates on pins
      if (energyBlastPeak > 0.35) {
        const flashAlpha =
          Math.min(0.32, (energyBlastPeak - 0.35) * 0.52) *
          (isWeakBlueEnergy ? 0.58 : 1);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = `rgba(${energyPalette.bright}, ${flashAlpha})`;
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
      } else if (ironExplosionPeak > 0.45) {
        const flashAlpha = Math.min(0.28, (ironExplosionPeak - 0.45) * 0.48);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = `rgba(251, 146, 60, ${flashAlpha})`;
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
      }

      // 7. Replay Post-Processing (Hype TV Broadcast vs 1-Pin Impact Close-Up vs Comical)
      if (curReplayCam && curReplayCam.active) {
        const isComical = curReplayCam.mode === 'comical';
        const isPinImpact = curReplayCam.mode === 'pin_impact';

        const vig = ctx.createRadialGradient(
          width * 0.5,
          height * 0.5,
          width * (isComical ? 0.34 : isPinImpact ? 0.2 : 0.25),
          width * 0.5,
          height * 0.5,
          Math.max(width, height) * (isPinImpact ? 0.68 : 0.74)
        );
        vig.addColorStop(0, 'rgba(0,0,0,0)');
        vig.addColorStop(
          1,
          isComical
            ? 'rgba(15,23,42,0.26)'
            : isPinImpact
            ? 'rgba(2,6,23,0.58)'
            : 'rgba(2,6,23,0.46)'
        );
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, width, height);

        if (!isComical) {
          // Subtle broadcast scanlines
          ctx.fillStyle = 'rgba(255,255,255,0.03)';
          for (let sy = 0; sy < height; sy += 4) {
            ctx.fillRect(0, sy, width, 1);
          }

          // Dramatic edge speed lines during slow-mo impact
          if (curReplayCam.slowMo) {
            ctx.save();
            ctx.strokeStyle = isPinImpact
              ? 'rgba(253, 224, 71, 0.24)'
              : 'rgba(255, 255, 255, 0.16)';
            ctx.lineWidth = isPinImpact ? 1.8 : 1.4;
            const lineCount = isPinImpact ? 16 : 12;
            for (let i = 0; i < lineCount; i++) {
              const ang = (i / lineCount) * Math.PI * 2 + timeSec * 0.4;
              const rInner =
                Math.min(width, height) *
                ((isPinImpact ? 0.36 : 0.42) + ((i * 7) % 5) * 0.03);
              const rOuter = Math.max(width, height) * 0.78;
              ctx.beginPath();
              ctx.moveTo(width * 0.5 + Math.cos(ang) * rInner, height * 0.5 + Math.sin(ang) * rInner);
              ctx.lineTo(width * 0.5 + Math.cos(ang) * rOuter, height * 0.5 + Math.sin(ang) * rOuter);
              ctx.stroke();
            }
            ctx.restore();
          }

          // Cinematic letterbox bars
          const barH = Math.round(height * (isPinImpact ? 0.068 : 0.055));
          ctx.fillStyle = 'rgba(2, 6, 23, 0.9)';
          ctx.fillRect(0, 0, width, barH);
          ctx.fillRect(0, height - barH, width, barH);
        }

        if (curReplayCam.cutFlash && curReplayCam.cutFlash > 0.01) {
          ctx.save();
          ctx.fillStyle = `rgba(255, 255, 255, ${clamp(curReplayCam.cutFlash * 0.62, 0, 0.62)})`;
          ctx.fillRect(0, 0, width, height);
          ctx.restore();
        }
      }

      ctx.restore();
      rafId = requestAnimationFrame(drawFrame);
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const localX = e.clientX - rect.left;
    const localY = e.clientY - rect.top;

    if (canAim && onInspectPin && localY < rect.height * 0.62) {
      for (const hb of pinHitboxesRef.current) {
        const d = Math.hypot(localX - hb.cx, localY - hb.cy);
        if (d <= hb.r) {
          soundFx.playTap();
          onInspectPin(hb.pin);
          return;
        }
      }
    }

    if (!canAim) return;

    canvas.setPointerCapture(e.pointerId);
    pullRef.current = {
      active: true,
      originClientX: e.clientX,
      originClientY: e.clientY,
      currentClientX: e.clientX,
      currentClientY: e.clientY,
      curve: 0,
      power: 0,
      readyToFire: false,
    };
    setPullHud({ active: true, power: 0, curve: 0, ready: false });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!canAim || !pullRef.current.active) return;

    const dx = e.clientX - pullRef.current.originClientX;
    const dy = e.clientY - pullRef.current.originClientY;

    const pullDist = Math.max(0, dy);
    const maxPull = 125;
    const readyToFire = pullDist >= 22;
    const power = readyToFire ? clamp(0.35 + ((pullDist - 22) / (maxPull - 22)) * 0.65, 0.35, 1.0) : 0;
    const curve = clamp(dx / 95, -1, 1);

    pullRef.current = {
      ...pullRef.current,
      currentClientX: e.clientX,
      currentClientY: e.clientY,
      curve,
      power,
      readyToFire,
    };

    setPullHud({
      active: true,
      power,
      curve,
      ready: readyToFire,
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!pullRef.current.active) return;
    const { readyToFire, curve, power } = pullRef.current;
    pullRef.current = INITIAL_PULL;
    setPullHud({ active: false, power: 0, curve: 0, ready: false });

    if (canAim && readyToFire) {
      if (selectedBallId === 'energy' || selectedBallId === 'blue' || selectedBallId === 'weakblue') {
        soundFx.playEnergyBlastRelease(selectedBallId === 'weakblue' ? power * 0.72 : power);
      } else {
        soundFx.playRollRelease(power);
      }
      onLaunchShot({
        startX,
        angleDeg: -curve * 4,
        power,
        curve,
        ballId: selectedBallId,
        equipStats: playerEquipStats,
      });
    } else if (canAim) {
      const canvas = canvasRef.current;
      if (canvas) {
        const rect = canvas.getBoundingClientRect();
        const localX = e.clientX - rect.left;
        const localY = e.clientY - rect.top;
        if (localY >= rect.height * 0.65) {
          const norm = (localX - rect.width * 0.5) / (rect.width * 0.4);
          onChangeStartX(clamp(norm * 36, -34, 34));
        }
      }
    }
  };

  const curvePct = Math.round(Math.abs(pullHud.curve) * 100);
  const curveLabel =
    curvePct < 8 ? 'ストレート' : pullHud.curve < 0 ? `左カーブ ${curvePct}%` : `右カーブ ${curvePct}%`;

  return (
    <div ref={containerRef} className="relative w-full h-full min-h-[320px] select-none">
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="w-full h-full block touch-none-canvas rounded-2xl cursor-crosshair"
      />

      {canAim && pullHud.active && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 pointer-events-none bg-slate-900/90 text-white px-3.5 py-1.5 rounded-xl text-xs font-bold tabular-nums shadow-lg whitespace-nowrap">
          {pullHud.ready ? (
            <span>
              パワー {Math.round(pullHud.power * 100)}% · {curveLabel}
            </span>
          ) : (
            <span className="text-amber-300">下へ引っ張って、左右スライドでカーブ！</span>
          )}
        </div>
      )}

      {canAim && !pullHud.active && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 pointer-events-none bg-slate-900/80 text-white px-3 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap border border-white/10">
          下にドラッグして投球 · 左右スライドでカーブ
        </div>
      )}
    </div>
  );
};
