import { useEffect, useState } from 'react';

export type ChromaMode =
  | 'blue'
  | 'blue_soft'
  | 'blue_strong'
  | 'blue_clean_p2'
  | 'green'
  | 'green_soft'
  | 'green_shoe'
  | 'green_soft_zoom2x'
  | 'green_dino_team'
  | 'olive_soft'
  | 'navy_soft'
  | 'green_clean_p1'
  | 'green_clean_p2'
  | 'green_clean_k2'
  | 'disc'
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

export interface CutoutAsset {
  dataUrl: string;
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
}

const assetCache = new Map<string, CutoutAsset>();
const pendingCache = new Map<string, Promise<CutoutAsset | null>>();

function processBlueSoftBackground(data: Uint8ClampedArray, srcW: number, srcH: number): void {
  const sampleCorners = [
    [4, 4],
    [Math.max(0, srcW - 5), 4],
    [4, Math.max(0, srcH - 5)],
    [Math.max(0, srcW - 5), Math.max(0, srcH - 5)],
  ];
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  for (const [sx, sy] of sampleCorners) {
    const idx = (sy * srcW + sx) * 4;
    sumR += data[idx];
    sumG += data[idx + 1];
    sumB += data[idx + 2];
  }
  const bgR = sumR / sampleCorners.length;
  const bgG = sumG / sampleCorners.length;
  const bgB = sumB / sampleCorners.length;

  const total = srcW * srcH;
  const isBg = new Uint8Array(total);
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const matchesBg = (idx4: number): boolean => {
    const r = data[idx4];
    const g = data[idx4 + 1];
    const b = data[idx4 + 2];
    const dist = Math.hypot(r - bgR, g - bgG, b - bgB);
    return dist < 62 && b > g + 26 && b > r + 40;
  };

  const tryPush = (px: number, py: number) => {
    const p = py * srcW + px;
    if (visited[p]) return;
    visited[p] = 1;
    if (matchesBg(p * 4)) {
      isBg[p] = 1;
      queue[tail++] = p;
    }
  };

  for (let x = 0; x < srcW; x++) {
    tryPush(x, 0);
    tryPush(x, srcH - 1);
  }
  for (let y = 1; y < srcH - 1; y++) {
    tryPush(0, y);
    tryPush(srcW - 1, y);
  }

  while (head < tail) {
    const p = queue[head++];
    const x = p % srcW;
    const y = (p - x) / srcW;
    if (x > 0) tryPush(x - 1, y);
    if (x + 1 < srcW) tryPush(x + 1, y);
    if (y > 0) tryPush(x, y - 1);
    if (y + 1 < srcH) tryPush(x, y + 1);
  }

  // Clear enclosed ultra-bright chroma-green holes (e.g. between bent arms and torso) without touching dark flag stripes
  for (let p = 0; p < total; p++) {
    if (isBg[p]) continue;
    const idx4 = p * 4;
    const r = data[idx4];
    const g = data[idx4 + 1];
    const b = data[idx4 + 2];
    const maxRB = Math.max(r, b);
    if (g - maxRB > 135 && g > 195 && r < 60 && b < 60) {
      isBg[p] = 1;
    }
  }

  for (let y = 0; y < srcH; y++) {
    for (let x = 0; x < srcW; x++) {
      const p = y * srcW + x;
      const idx4 = p * 4;
      if (isBg[p]) {
        data[idx4 + 3] = 0;
        continue;
      }
      // Subtle anti-aliased fringe cleanup on pixels directly touching removed background
      const touchesBg =
        (x > 0 && isBg[p - 1]) ||
        (x + 1 < srcW && isBg[p + 1]) ||
        (y > 0 && isBg[p - srcW]) ||
        (y + 1 < srcH && isBg[p + srcW]);
      if (touchesBg) {
        const r = data[idx4];
        const g = data[idx4 + 1];
        const b = data[idx4 + 2];
        const maxRG = Math.max(r, g);
        if (b > maxRG + 24) {
          const dist = Math.hypot(r - bgR, g - bgG, b - bgB);
          if (dist < 90) {
            data[idx4 + 3] = Math.round(Math.min(255, Math.max(40, (dist / 90) * 235)));
            data[idx4 + 2] = Math.min(b, maxRG + 18);
          }
        }
      }
    }
  }
}

function processBlueStrongBackground(data: Uint8ClampedArray, srcW: number, srcH: number): void {
  const total = srcW * srcH;
  const isBg = new Uint8Array(total);
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const matchesBlueBackdrop = (idx4: number): boolean => {
    const r = data[idx4];
    const g = data[idx4 + 1];
    const b = data[idx4 + 2];
    return (
      (b > 52 && b > g + 12 && b > r + 36 && r < 110) ||
      (b > 165 && b - r > 85 && b > g + 18)
    );
  };

  const tryPush = (px: number, py: number) => {
    const p = py * srcW + px;
    if (visited[p]) return;
    visited[p] = 1;
    if (matchesBlueBackdrop(p * 4)) {
      isBg[p] = 1;
      queue[tail++] = p;
    }
  };

  for (let x = 0; x < srcW; x++) {
    tryPush(x, 0);
    tryPush(x, srcH - 1);
  }
  for (let y = 1; y < srcH - 1; y++) {
    tryPush(0, y);
    tryPush(srcW - 1, y);
  }

  while (head < tail) {
    const p = queue[head++];
    const x = p % srcW;
    const y = (p - x) / srcW;
    if (x > 0) tryPush(x - 1, y);
    if (x + 1 < srcW) tryPush(x + 1, y);
    if (y > 0) tryPush(x, y - 1);
    if (y + 1 < srcH) tryPush(x, y + 1);
  }

  // Clear enclosed vivid studio-blue holes (e.g. between bent arms and torso) without touching dark navy flag details
  for (let p = 0; p < total; p++) {
    if (isBg[p]) continue;
    const idx4 = p * 4;
    const r = data[idx4];
    const g = data[idx4 + 1];
    const b = data[idx4 + 2];
    if (b - r > 125 && b - g > 40 && b > 155 && r < 40) {
      isBg[p] = 1;
    }
  }

  for (let y = 0; y < srcH; y++) {
    for (let x = 0; x < srcW; x++) {
      const p = y * srcW + x;
      const idx4 = p * 4;
      if (isBg[p]) {
        data[idx4 + 3] = 0;
        continue;
      }

      const touchesBg1 =
        (x > 0 && isBg[p - 1]) ||
        (x + 1 < srcW && isBg[p + 1]) ||
        (y > 0 && isBg[p - srcW]) ||
        (y + 1 < srcH && isBg[p + srcW]);

      if (touchesBg1) {
        const r = data[idx4];
        const g = data[idx4 + 1];
        const b = data[idx4 + 2];
        const maxRG = Math.max(r, g);
        const dom = b - maxRG;
        if (dom > 14 && r < 155) {
          data[idx4 + 3] = Math.round(Math.max(0, 255 * (1 - (dom - 12) / 34)));
          data[idx4 + 2] = Math.min(b, maxRG + 4);
        } else if (dom > 6 && r < 155) {
          data[idx4 + 2] = Math.min(b, maxRG + 6);
        }
        continue;
      }

      const touchesBg2 =
        (x > 1 && isBg[p - 2]) ||
        (x + 2 < srcW && isBg[p + 2]) ||
        (y > 1 && isBg[p - srcW * 2]) ||
        (y + 2 < srcH && isBg[p + srcW * 2]);

      if (touchesBg2) {
        const r = data[idx4];
        const g = data[idx4 + 1];
        const b = data[idx4 + 2];
        const maxRG = Math.max(r, g);
        const dom = b - maxRG;
        if (dom > 18 && r < 145) {
          data[idx4 + 3] = Math.round(Math.max(110, 255 * (1 - (dom - 16) / 60)));
          data[idx4 + 2] = Math.min(b, maxRG + 10);
        }
      }
    }
  }
}

function processGreenSoftBackground(data: Uint8ClampedArray, srcW: number, srcH: number): void {
  const total = srcW * srcH;
  const isBg = new Uint8Array(total);
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const matchesGreenBg = (idx4: number): boolean => {
    const r = data[idx4];
    const g = data[idx4 + 1];
    const b = data[idx4 + 2];
    const maxRB = Math.max(r, b);
    return g - maxRB > 44 && g > 70 && r < 96 && b < 96;
  };

  const tryPush = (px: number, py: number) => {
    const p = py * srcW + px;
    if (visited[p]) return;
    visited[p] = 1;
    if (matchesGreenBg(p * 4)) {
      isBg[p] = 1;
      queue[tail++] = p;
    }
  };

  for (let x = 0; x < srcW; x++) {
    tryPush(x, 0);
    tryPush(x, srcH - 1);
  }
  for (let y = 1; y < srcH - 1; y++) {
    tryPush(0, y);
    tryPush(srcW - 1, y);
  }

  while (head < tail) {
    const p = queue[head++];
    const x = p % srcW;
    const y = (p - x) / srcW;
    if (x > 0) tryPush(x - 1, y);
    if (x + 1 < srcW) tryPush(x + 1, y);
    if (y > 0) tryPush(x, y - 1);
    if (y + 1 < srcH) tryPush(x, y + 1);
  }

  // Clear enclosed ultra-bright chroma-green holes (e.g. between bent arms and torso) without touching dark flag stripes
  for (let p = 0; p < total; p++) {
    if (isBg[p]) continue;
    const idx4 = p * 4;
    const r = data[idx4];
    const g = data[idx4 + 1];
    const b = data[idx4 + 2];
    const maxRB = Math.max(r, b);
    if (g - maxRB > 135 && g > 195 && r < 60 && b < 60) {
      isBg[p] = 1;
    }
  }

  for (let y = 0; y < srcH; y++) {
    for (let x = 0; x < srcW; x++) {
      const p = y * srcW + x;
      const idx4 = p * 4;
      if (isBg[p]) {
        data[idx4 + 3] = 0;
        continue;
      }
      const touchesBg =
        (x > 0 && isBg[p - 1]) ||
        (x + 1 < srcW && isBg[p + 1]) ||
        (y > 0 && isBg[p - srcW]) ||
        (y + 1 < srcH && isBg[p + srcW]);
      if (touchesBg) {
        const r = data[idx4];
        const g = data[idx4 + 1];
        const b = data[idx4 + 2];
        const maxRB = Math.max(r, b);
        const dom = g - maxRB;
        if (dom > 45 && g > 95) {
          data[idx4 + 3] = Math.round(Math.max(40, 255 * (1 - (dom - 45) / 35)));
          data[idx4 + 1] = Math.min(g, maxRB + 22);
        }
      }
    }
  }
}

function processGreenShoeBackground(data: Uint8ClampedArray, srcW: number, srcH: number): void {
  const { bgR, bgG, bgB } = sampleCornerBackground(data, srcW, srcH);
  const total = srcW * srcH;
  const isBg = new Uint8Array(total);
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const matchesGreenBackdrop = (idx4: number, y: number): boolean => {
    const r = data[idx4];
    const g = data[idx4 + 1];
    const b = data[idx4 + 2];
    const maxRB = Math.max(r, b);
    const excess = g - maxRB;

    // Bright & mid studio green backdrop
    if (excess > 18 && g > 48 && g > r + 18 && g > b + 15 && r < 145 && b < 150) {
      return true;
    }

    // Connected dark-green studio floor shadow beneath/around soles
    const dist = Math.hypot(r - bgR, g - bgG, b - bgB);
    if (excess > 9 && g > r + 10 && g > b + 8 && g > 28 && r < 105 && b < 105 && dist < 155) {
      return true;
    }

    // Softer contact shadow gradient in the lower half of the studio floor
    if (y > srcH * 0.45 && excess > 6 && g > r + 7 && g > b + 6 && r < 92 && b < 96) {
      return true;
    }

    return false;
  };

  const tryPush = (px: number, py: number) => {
    const p = py * srcW + px;
    if (visited[p]) return;
    visited[p] = 1;
    if (matchesGreenBackdrop(p * 4, py)) {
      isBg[p] = 1;
      queue[tail++] = p;
    }
  };

  for (let x = 0; x < srcW; x++) {
    tryPush(x, 0);
    tryPush(x, srcH - 1);
  }
  for (let y = 1; y < srcH - 1; y++) {
    tryPush(0, y);
    tryPush(srcW - 1, y);
  }

  while (head < tail) {
    const p = queue[head++];
    const x = p % srcW;
    const y = (p - x) / srcW;
    if (x > 0) tryPush(x - 1, y);
    if (x + 1 < srcW) tryPush(x + 1, y);
    if (y > 0) tryPush(x, y - 1);
    if (y + 1 < srcH) tryPush(x, y + 1);
  }

  // Clear enclosed green holes (e.g. gaps between bunny ears, laces, or shoe collars)
  for (let p = 0; p < total; p++) {
    if (isBg[p]) continue;
    const idx4 = p * 4;
    const r = data[idx4];
    const g = data[idx4 + 1];
    const b = data[idx4 + 2];
    const maxRB = Math.max(r, b);
    if (g - maxRB > 26 && g > r + 26 && g > b + 22 && r < 118 && b < 126) {
      isBg[p] = 1;
    }
  }

  const edgeRing1 = new Uint8Array(total);
  for (let y = 0; y < srcH; y++) {
    for (let x = 0; x < srcW; x++) {
      const p = y * srcW + x;
      const idx4 = p * 4;
      if (isBg[p]) {
        data[idx4 + 3] = 0;
        continue;
      }

      const touchesBg1 =
        (x > 0 && isBg[p - 1]) ||
        (x + 1 < srcW && isBg[p + 1]) ||
        (y > 0 && isBg[p - srcW]) ||
        (y + 1 < srcH && isBg[p + srcW]);

      const r = data[idx4];
      const g = data[idx4 + 1];
      const b = data[idx4 + 2];
      const maxRB = Math.max(r, b);
      const dom = g - maxRB;

      if (touchesBg1) {
        edgeRing1[p] = 1;
        if (dom > 2) {
          data[idx4 + 3] =
            dom > 14 ? 0 : Math.round(Math.max(16, 255 * Math.max(0, 1 - (dom - 2) / 13)));
          data[idx4 + 1] = Math.min(g, maxRB);
        }
      } else if (dom > 2) {
        // Clamp green bounce on neutral soles/laces without affecting yellow/brown/red/blue tones
        data[idx4 + 1] = Math.min(g, maxRB + (y > srcH * 0.5 ? 1 : 2));
      }
    }
  }

  // Second fringe ring to soften any remaining anti-aliased edge step
  for (let y = 1; y < srcH - 1; y++) {
    for (let x = 1; x < srcW - 1; x++) {
      const p = y * srcW + x;
      if (isBg[p] || edgeRing1[p]) continue;
      if (edgeRing1[p - 1] || edgeRing1[p + 1] || edgeRing1[p - srcW] || edgeRing1[p + srcW]) {
        const idx4 = p * 4;
        const r = data[idx4];
        const g = data[idx4 + 1];
        const b = data[idx4 + 2];
        const maxRB = Math.max(r, b);
        const dom = g - maxRB;
        if (dom > 8) {
          data[idx4 + 3] = Math.round(Math.max(110, 255 * Math.max(0, 1 - (dom - 8) / 26)));
          data[idx4 + 1] = Math.min(g, maxRB);
        }
      }
    }
  }
}

function processGreenDinoTeamBackground(data: Uint8ClampedArray, srcW: number, srcH: number): void {
  const total = srcW * srcH;
  const isBg = new Uint8Array(total);
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const matchesGreenBg = (idx4: number): boolean => {
    const r = data[idx4];
    const g = data[idx4 + 1];
    const b = data[idx4 + 2];
    const maxRB = Math.max(r, b);
    const excess = g - maxRB;
    return (excess > 11 && g > 42 && r < 165 && b < 165) || (excess > 18 && g > 60);
  };

  const tryPush = (px: number, py: number) => {
    const p = py * srcW + px;
    if (visited[p]) return;
    visited[p] = 1;
    if (matchesGreenBg(p * 4)) {
      isBg[p] = 1;
      queue[tail++] = p;
    }
  };

  for (let x = 0; x < srcW; x++) {
    tryPush(x, 0);
    tryPush(x, srcH - 1);
  }
  for (let y = 1; y < srcH - 1; y++) {
    tryPush(0, y);
    tryPush(srcW - 1, y);
  }

  while (head < tail) {
    const p = queue[head++];
    const x = p % srcW;
    const y = (p - x) / srcW;
    if (x > 0) tryPush(x - 1, y);
    if (x + 1 < srcW) tryPush(x + 1, y);
    if (y > 0) tryPush(x, y - 1);
    if (y + 1 < srcH) tryPush(x, y + 1);
  }

  // Clear enclosed green-screen pockets (e.g. between teeth, saliva strands, and jaw)
  for (let p = 0; p < total; p++) {
    if (isBg[p]) continue;
    const idx4 = p * 4;
    const r = data[idx4];
    const g = data[idx4 + 1];
    const b = data[idx4 + 2];
    const maxRB = Math.max(r, b);
    const excess = g - maxRB;
    if ((excess > 15 && g > 48 && r < 165 && b < 165) || (excess > 20 && g > 65)) {
      isBg[p] = 1;
    }
  }

  for (let y = 0; y < srcH; y++) {
    for (let x = 0; x < srcW; x++) {
      const p = y * srcW + x;
      const idx4 = p * 4;
      if (isBg[p]) {
        data[idx4 + 3] = 0;
        continue;
      }

      const r = data[idx4];
      const g = data[idx4 + 1];
      const b = data[idx4 + 2];
      const maxRB = Math.max(r, b);
      const minRB = Math.min(r, b);
      const excess = g - maxRB;

      const touchesBg1 =
        (x > 0 && isBg[p - 1]) ||
        (x + 1 < srcW && isBg[p + 1]) ||
        (y > 0 && isBg[p - srcW]) ||
        (y + 1 < srcH && isBg[p + srcW]);

      const touchesBg2 =
        !touchesBg1 &&
        ((x > 1 && isBg[p - 2]) ||
          (x + 2 < srcW && isBg[p + 2]) ||
          (y > 1 && isBg[p - srcW * 2]) ||
          (y + 2 < srcH && isBg[p + srcW * 2]));

      // Soft breath mist over green screen: smoothly fade alpha and neutralize green cast
      if (minRB > 95 && excess > 3) {
        const t = Math.max(0, Math.min(1, 1 - (excess - 3) / 16));
        data[idx4 + 3] = Math.round(255 * Math.pow(t, 1.35));
        data[idx4 + 1] = Math.min(g, maxRB);
      } else if (touchesBg1) {
        if (excess > 2) {
          data[idx4 + 3] = Math.round(Math.max(0, 255 * Math.max(0, 1 - (excess - 2) / 14)));
        }
        data[idx4 + 1] = Math.min(g, maxRB);
      } else if (touchesBg2) {
        if (excess > 5) {
          data[idx4 + 3] = Math.round(Math.max(120, 255 * Math.max(0, 1 - (excess - 5) / 18)));
        }
        data[idx4 + 1] = Math.min(g, maxRB + 1);
      } else if (excess > 2) {
        // Global green bounce despill across silhouette without altering brown/amber/ivory tones
        data[idx4 + 1] = maxRB + 2;
      }
    }
  }
}

function processOliveSoftBackground(data: Uint8ClampedArray, srcW: number, srcH: number): void {
  const sampleCorners = [
    [4, 4],
    [Math.max(0, srcW - 5), 4],
    [4, Math.max(0, srcH - 5)],
    [Math.max(0, srcW - 5), Math.max(0, srcH - 5)],
  ];
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  for (const [sx, sy] of sampleCorners) {
    const idx = (sy * srcW + sx) * 4;
    sumR += data[idx];
    sumG += data[idx + 1];
    sumB += data[idx + 2];
  }
  const bgR = sumR / sampleCorners.length;
  const bgG = sumG / sampleCorners.length;
  const bgB = sumB / sampleCorners.length;

  const total = srcW * srcH;
  const isBg = new Uint8Array(total);
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const matchesBg = (idx4: number): boolean => {
    const r = data[idx4];
    const g = data[idx4 + 1];
    const b = data[idx4 + 2];
    const dist = Math.hypot(r - bgR, g - bgG, b - bgB);
    return dist < 42 && g > r + 12 && g > b + 32;
  };

  const tryPush = (px: number, py: number) => {
    const p = py * srcW + px;
    if (visited[p]) return;
    visited[p] = 1;
    if (matchesBg(p * 4)) {
      isBg[p] = 1;
      queue[tail++] = p;
    }
  };

  for (let x = 0; x < srcW; x++) {
    tryPush(x, 0);
    tryPush(x, srcH - 1);
  }
  for (let y = 1; y < srcH - 1; y++) {
    tryPush(0, y);
    tryPush(srcW - 1, y);
  }

  while (head < tail) {
    const p = queue[head++];
    const x = p % srcW;
    const y = (p - x) / srcW;
    if (x > 0) tryPush(x - 1, y);
    if (x + 1 < srcW) tryPush(x + 1, y);
    if (y > 0) tryPush(x, y - 1);
    if (y + 1 < srcH) tryPush(x, y + 1);
  }

  // Also clear enclosed olive-green holes (e.g. between arms and torso) matching exact BG tone
  for (let p = 0; p < total; p++) {
    if (isBg[p]) continue;
    const idx4 = p * 4;
    const r = data[idx4];
    const g = data[idx4 + 1];
    const b = data[idx4 + 2];
    const dist = Math.hypot(r - bgR, g - bgG, b - bgB);
    if (dist < 22 && g > r + 16 && g > b + 38) {
      isBg[p] = 1;
    }
  }

  for (let y = 0; y < srcH; y++) {
    for (let x = 0; x < srcW; x++) {
      const p = y * srcW + x;
      const idx4 = p * 4;
      if (isBg[p]) {
        data[idx4 + 3] = 0;
        continue;
      }
      const touchesBg =
        (x > 0 && isBg[p - 1]) ||
        (x + 1 < srcW && isBg[p + 1]) ||
        (y > 0 && isBg[p - srcW]) ||
        (y + 1 < srcH && isBg[p + srcW]);
      if (touchesBg) {
        const r = data[idx4];
        const g = data[idx4 + 1];
        const b = data[idx4 + 2];
        if (g > r + 6 && g > b + 20) {
          const dist = Math.hypot(r - bgR, g - bgG, b - bgB);
          if (dist < 64) {
            data[idx4 + 3] = Math.round(Math.min(255, Math.max(40, (dist / 64) * 235)));
            data[idx4 + 1] = Math.min(g, Math.max(r, b) + 14);
          }
        }
      }
    }
  }
}

function processNavySoftBackground(data: Uint8ClampedArray, srcW: number, srcH: number): void {
  const sampleCorners = [
    [4, 4],
    [Math.max(0, srcW - 5), 4],
    [4, Math.max(0, srcH - 5)],
    [Math.max(0, srcW - 5), Math.max(0, srcH - 5)],
  ];
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  for (const [sx, sy] of sampleCorners) {
    const idx = (sy * srcW + sx) * 4;
    sumR += data[idx];
    sumG += data[idx + 1];
    sumB += data[idx + 2];
  }
  const bgR = sumR / sampleCorners.length;
  const bgG = sumG / sampleCorners.length;
  const bgB = sumB / sampleCorners.length;

  const total = srcW * srcH;
  const isBg = new Uint8Array(total);
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const matchesBg = (idx4: number): boolean => {
    const r = data[idx4];
    const g = data[idx4 + 1];
    const b = data[idx4 + 2];
    const dist = Math.hypot(r - bgR, g - bgG, b - bgB);
    return dist < 48 && b > g + 22 && b > r + 36;
  };

  const tryPush = (px: number, py: number) => {
    const p = py * srcW + px;
    if (visited[p]) return;
    visited[p] = 1;
    if (matchesBg(p * 4)) {
      isBg[p] = 1;
      queue[tail++] = p;
    }
  };

  for (let x = 0; x < srcW; x++) {
    tryPush(x, 0);
    tryPush(x, srcH - 1);
  }
  for (let y = 1; y < srcH - 1; y++) {
    tryPush(0, y);
    tryPush(srcW - 1, y);
  }

  while (head < tail) {
    const p = queue[head++];
    const x = p % srcW;
    const y = (p - x) / srcW;
    if (x > 0) tryPush(x - 1, y);
    if (x + 1 < srcW) tryPush(x + 1, y);
    if (y > 0) tryPush(x, y - 1);
    if (y + 1 < srcH) tryPush(x, y + 1);
  }

  // Clear enclosed navy-blue holes (e.g. inside bow/bowstring arc)
  for (let p = 0; p < total; p++) {
    if (isBg[p]) continue;
    const idx4 = p * 4;
    const r = data[idx4];
    const g = data[idx4 + 1];
    const b = data[idx4 + 2];
    const dist = Math.hypot(r - bgR, g - bgG, b - bgB);
    if (dist < 24 && b > g + 26 && b > r + 42) {
      isBg[p] = 1;
    }
  }

  for (let y = 0; y < srcH; y++) {
    for (let x = 0; x < srcW; x++) {
      const p = y * srcW + x;
      const idx4 = p * 4;
      if (isBg[p]) {
        data[idx4 + 3] = 0;
        continue;
      }
      const touchesBg =
        (x > 0 && isBg[p - 1]) ||
        (x + 1 < srcW && isBg[p + 1]) ||
        (y > 0 && isBg[p - srcW]) ||
        (y + 1 < srcH && isBg[p + srcW]);
      if (touchesBg) {
        const r = data[idx4];
        const g = data[idx4 + 1];
        const b = data[idx4 + 2];
        const maxRG = Math.max(r, g);
        if (b > maxRG + 18) {
          const dist = Math.hypot(r - bgR, g - bgG, b - bgB);
          if (dist < 72) {
            data[idx4 + 3] = Math.round(Math.min(255, Math.max(40, (dist / 72) * 235)));
            data[idx4 + 2] = Math.min(b, maxRG + 16);
          }
        }
      }
    }
  }
}

function sampleCornerBackground(data: Uint8ClampedArray, srcW: number, srcH: number): {
  bgR: number;
  bgG: number;
  bgB: number;
} {
  const sampleCorners = [
    [6, 6],
    [Math.max(0, srcW - 7), 6],
    [6, Math.max(0, srcH - 7)],
    [Math.max(0, srcW - 7), Math.max(0, srcH - 7)],
    [Math.floor(srcW * 0.12), 6],
    [Math.floor(srcW * 0.88), 6],
  ];
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  for (const [sx, sy] of sampleCorners) {
    const idx = (sy * srcW + sx) * 4;
    sumR += data[idx];
    sumG += data[idx + 1];
    sumB += data[idx + 2];
  }
  const n = sampleCorners.length;
  return { bgR: sumR / n, bgG: sumG / n, bgB: sumB / n };
}

function cropCenteredSquare(
  work: HTMLCanvasElement,
  srcW: number,
  srcH: number,
  minX: number,
  minY: number,
  maxX: number,
  maxY: number,
  padRatio: number
): CutoutAsset {
  const bw = maxX - minX + 1;
  const bh = maxY - minY + 1;
  const maxDim = Math.max(bw, bh);
  const pad = Math.max(2, Math.round(maxDim * padRatio));
  const cx = (minX + maxX + 1) * 0.5;
  const cy = (minY + maxY + 1) * 0.5;
  const side = Math.max(32, Math.round(maxDim + pad * 2));

  const trimmed = document.createElement('canvas');
  trimmed.width = side;
  trimmed.height = side;
  const tCtx = trimmed.getContext('2d');
  if (tCtx) {
    const srcLeft = cx - side * 0.5;
    const srcTop = cy - side * 0.5;
    const clampedLeft = Math.max(0, srcLeft);
    const clampedTop = Math.max(0, srcTop);
    const clampedRight = Math.min(srcW, srcLeft + side);
    const clampedBottom = Math.min(srcH, srcTop + side);
    const drawW = Math.max(0, clampedRight - clampedLeft);
    const drawH = Math.max(0, clampedBottom - clampedTop);
    if (drawW > 0 && drawH > 0) {
      tCtx.drawImage(
        work,
        clampedLeft,
        clampedTop,
        drawW,
        drawH,
        clampedLeft - srcLeft,
        clampedTop - srcTop,
        drawW,
        drawH
      );
    }
  }

  return {
    dataUrl: trimmed.toDataURL('image/png'),
    canvas: trimmed,
    width: side,
    height: side,
  };
}

/**
 * Flood-fill green screen remover for organic non-circular ball props (e.g. banana bunch).
 * Removes emerald studio background and its dark green floor shadow while keeping ripe yellow
 * bodies and slightly greenish-yellow interior stems intact.
 */
function processGreenSpriteBackground(data: Uint8ClampedArray, srcW: number, srcH: number): void {
  const total = srcW * srcH;
  const isBg = new Uint8Array(total);
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const matchesBg = (idx4: number): boolean => {
    const r = data[idx4];
    const g = data[idx4 + 1];
    const b = data[idx4 + 2];
    const maxRB = Math.max(r, b);
    return (
      (g - maxRB > 16 && g > r + 24 && r < 108 && b < 132) ||
      (g > r + 28 && g > b + 12 && r < 92 && b < 120)
    );
  };

  const tryPush = (px: number, py: number) => {
    const p = py * srcW + px;
    if (visited[p]) return;
    visited[p] = 1;
    if (matchesBg(p * 4)) {
      isBg[p] = 1;
      queue[tail++] = p;
    }
  };

  for (let x = 0; x < srcW; x++) {
    tryPush(x, 0);
    tryPush(x, srcH - 1);
  }
  for (let y = 1; y < srcH - 1; y++) {
    tryPush(0, y);
    tryPush(srcW - 1, y);
  }

  while (head < tail) {
    const p = queue[head++];
    const x = p % srcW;
    const y = (p - x) / srcW;
    if (x > 0) tryPush(x - 1, y);
    if (x + 1 < srcW) tryPush(x + 1, y);
    if (y > 0) tryPush(x, y - 1);
    if (y + 1 < srcH) tryPush(x, y + 1);
  }

  // Clear isolated vivid emerald gaps that might be enclosed along bumpy outer contours
  for (let p = 0; p < total; p++) {
    if (isBg[p]) continue;
    const idx4 = p * 4;
    const r = data[idx4];
    const g = data[idx4 + 1];
    const b = data[idx4 + 2];
    const maxRB = Math.max(r, b);
    if (g - maxRB > 48 && g > 90 && r < 78) {
      isBg[p] = 1;
    }
  }

  const edgeRing1 = new Uint8Array(total);
  for (let y = 0; y < srcH; y++) {
    for (let x = 0; x < srcW; x++) {
      const p = y * srcW + x;
      if (isBg[p]) {
        data[p * 4 + 3] = 0;
        continue;
      }
      const touchesBg =
        (x > 0 && isBg[p - 1]) ||
        (x + 1 < srcW && isBg[p + 1]) ||
        (y > 0 && isBg[p - srcW]) ||
        (y + 1 < srcH && isBg[p + srcW]);
      if (touchesBg) {
        edgeRing1[p] = 1;
        const idx4 = p * 4;
        const r = data[idx4];
        const g = data[idx4 + 1];
        const b = data[idx4 + 2];
        const maxRB = Math.max(r, b);
        const dom = g - maxRB;
        if (dom > 6) {
          data[idx4 + 3] = Math.round(Math.max(24, 255 * Math.max(0, 1 - (dom - 6) / 26)));
          data[idx4 + 1] = Math.min(g, maxRB + 4);
        }
      }
    }
  }

  // Second subtle despill pixel pass to erase green bounce reflection right on outer edge
  for (let y = 1; y < srcH - 1; y++) {
    for (let x = 1; x < srcW - 1; x++) {
      const p = y * srcW + x;
      if (isBg[p] || edgeRing1[p]) continue;
      if (edgeRing1[p - 1] || edgeRing1[p + 1] || edgeRing1[p - srcW] || edgeRing1[p + srcW]) {
        const idx4 = p * 4;
        const r = data[idx4];
        const g = data[idx4 + 1];
        const b = data[idx4 + 2];
        const maxRB = Math.max(r, b);
        if (g > maxRB + 6) {
          data[idx4 + 1] = Math.min(g, maxRB + 6);
        }
      }
    }
  }
}

/**
 * Flood-fill royal/navy blue-screen remover for organic non-circular ball sprites
 * (e.g. broccoli, golden-barrel cactus, artisan French boule bread).
 */
function processBlueSpriteBackground(
  data: Uint8ClampedArray,
  srcW: number,
  srcH: number,
  clearEnclosedSpines: boolean
): void {
  const total = srcW * srcH;
  const isBg = new Uint8Array(total);
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const matchesBg = (idx4: number, y: number): boolean => {
    const r = data[idx4];
    const g = data[idx4 + 1];
    const b = data[idx4 + 2];
    const maxRG = Math.max(r, g);
    if (b - maxRG > 20 && b > 52 && r < 105) return true;
    // Handle soft darker navy cast floor shadows in the bottom strip
    if (y > srcH * 0.74 && b - maxRG > 12 && b > r + 20 && r < 68 && g < 112) return true;
    return false;
  };

  const tryPush = (px: number, py: number) => {
    const p = py * srcW + px;
    if (visited[p]) return;
    visited[p] = 1;
    if (matchesBg(p * 4, py)) {
      isBg[p] = 1;
      queue[tail++] = p;
    }
  };

  for (let x = 0; x < srcW; x++) {
    tryPush(x, 0);
    tryPush(x, srcH - 1);
  }
  for (let y = 1; y < srcH - 1; y++) {
    tryPush(0, y);
    tryPush(srcW - 1, y);
  }

  while (head < tail) {
    const p = queue[head++];
    const x = p % srcW;
    const y = (p - x) / srcW;
    if (x > 0) tryPush(x - 1, y);
    if (x + 1 < srcW) tryPush(x + 1, y);
    if (y > 0) tryPush(x, y - 1);
    if (y + 1 < srcH) tryPush(x, y + 1);
  }

  // Clear blue gaps enclosed between crossing yellow cactus spines (or stark studio slits)
  for (let p = 0; p < total; p++) {
    if (isBg[p]) continue;
    const idx4 = p * 4;
    const r = data[idx4];
    const g = data[idx4 + 1];
    const b = data[idx4 + 2];
    const maxRG = Math.max(r, g);
    if (clearEnclosedSpines) {
      if (b - maxRG > 26 && b > 68 && r < 116) {
        isBg[p] = 1;
      }
    } else if (b - maxRG > 56 && b > 105 && r < 76) {
      isBg[p] = 1;
    }
  }

  const edgeRing1 = new Uint8Array(total);
  for (let y = 0; y < srcH; y++) {
    for (let x = 0; x < srcW; x++) {
      const p = y * srcW + x;
      if (isBg[p]) {
        data[p * 4 + 3] = 0;
        continue;
      }
      const touchesBg =
        (x > 0 && isBg[p - 1]) ||
        (x + 1 < srcW && isBg[p + 1]) ||
        (y > 0 && isBg[p - srcW]) ||
        (y + 1 < srcH && isBg[p + srcW]);
      if (touchesBg) {
        edgeRing1[p] = 1;
        const idx4 = p * 4;
        const r = data[idx4];
        const g = data[idx4 + 1];
        const b = data[idx4 + 2];
        const maxRG = Math.max(r, g);
        const dom = b - maxRG;
        if (dom > 4) {
          data[idx4 + 3] = Math.round(Math.max(20, 255 * Math.max(0, 1 - (dom - 4) / 26)));
          data[idx4 + 2] = Math.min(b, maxRG + 2);
        }
      }
    }
  }

  // Second pass suppresses soft royal-blue wrap along spine tips and rough crusts
  for (let y = 1; y < srcH - 1; y++) {
    for (let x = 1; x < srcW - 1; x++) {
      const p = y * srcW + x;
      if (isBg[p] || edgeRing1[p]) continue;
      if (edgeRing1[p - 1] || edgeRing1[p + 1] || edgeRing1[p - srcW] || edgeRing1[p + srcW]) {
        const idx4 = p * 4;
        const r = data[idx4];
        const g = data[idx4 + 1];
        const b = data[idx4 + 2];
        const maxRG = Math.max(r, g);
        if (b > maxRG + 5) {
          data[idx4 + 2] = Math.min(b, maxRG + 4);
        }
      }
    }
  }
}

/**
 * Corner-sampled border flood-fill for matte dark forest-green backdrops (e.g. dino ball).
 * Never punches interior holes so olive scales and the central green slit eye remain intact.
 */
function processDarkGreenSpriteBackground(data: Uint8ClampedArray, srcW: number, srcH: number): void {
  const { bgR, bgG, bgB } = sampleCornerBackground(data, srcW, srcH);
  const total = srcW * srcH;
  const isBg = new Uint8Array(total);
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const matchesBg = (idx4: number, y: number): boolean => {
    const r = data[idx4];
    const g = data[idx4 + 1];
    const b = data[idx4 + 2];
    const dist = Math.hypot(r - bgR, g - bgG, b - bgB);
    if (dist < 38 && g >= r + 11 && g >= b + 12) return true;
    // Soft dark-green contact floor gradient directly below the lower contour
    if (y > srcH * 0.83 && dist < 44 && g >= r + 5 && g >= b + 6 && g <= bgG + 12) return true;
    return false;
  };

  const tryPush = (px: number, py: number) => {
    const p = py * srcW + px;
    if (visited[p]) return;
    visited[p] = 1;
    if (matchesBg(p * 4, py)) {
      isBg[p] = 1;
      queue[tail++] = p;
    }
  };

  for (let x = 0; x < srcW; x++) {
    tryPush(x, 0);
    tryPush(x, srcH - 1);
  }
  for (let y = 1; y < srcH - 1; y++) {
    tryPush(0, y);
    tryPush(srcW - 1, y);
  }

  while (head < tail) {
    const p = queue[head++];
    const x = p % srcW;
    const y = (p - x) / srcW;
    if (x > 0) tryPush(x - 1, y);
    if (x + 1 < srcW) tryPush(x + 1, y);
    if (y > 0) tryPush(x, y - 1);
    if (y + 1 < srcH) tryPush(x, y + 1);
  }

  for (let y = 0; y < srcH; y++) {
    for (let x = 0; x < srcW; x++) {
      const p = y * srcW + x;
      if (isBg[p]) {
        data[p * 4 + 3] = 0;
        continue;
      }
      const touchesBg =
        (x > 0 && isBg[p - 1]) ||
        (x + 1 < srcW && isBg[p + 1]) ||
        (y > 0 && isBg[p - srcW]) ||
        (y + 1 < srcH && isBg[p + srcW]);
      if (touchesBg) {
        const idx4 = p * 4;
        const r = data[idx4];
        const g = data[idx4 + 1];
        const b = data[idx4 + 2];
        const maxRB = Math.max(r, b);
        const dist = Math.hypot(r - bgR, g - bgG, b - bgB);
        if (g > maxRB + 5 && dist < 56) {
          data[idx4 + 3] = Math.round(Math.min(255, Math.max(28, ((dist - 22) / 34) * 240)));
          data[idx4 + 1] = Math.min(g, maxRB + 6);
        }
      }
    }
  }
}

/**
 * Fits a razor-crisp anti-aliased circle to a spherical ball detected via border flood-fill,
 * protecting same-hue interior surfaces (e.g. Brazil's dark green enamel or Italy's blue crest).
 */
function processFittedSphereCutout(
  work: HTMLCanvasElement,
  data: Uint8ClampedArray,
  srcW: number,
  srcH: number,
  keyColor: 'green' | 'blue',
  preserveRimHue: boolean,
  flipX = false
): CutoutAsset | null {
  const { bgR, bgG, bgB } = sampleCornerBackground(data, srcW, srcH);
  const total = srcW * srcH;
  const isBg = new Uint8Array(total);
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const matchesBg = (idx4: number): boolean => {
    const r = data[idx4];
    const g = data[idx4 + 1];
    const b = data[idx4 + 2];
    if (keyColor === 'blue') {
      const maxRG = Math.max(r, g);
      return b - maxRG > 26 && b > 52 && r < 112;
    }
    const maxRB = Math.max(r, b);
    const dist = Math.hypot(r - bgR, g - bgG, b - bgB);
    if (preserveRimHue) {
      return g - maxRB > 56 && dist < 68;
    }
    return g - maxRB > 46 && dist < 96;
  };

  const tryPush = (px: number, py: number) => {
    const p = py * srcW + px;
    if (visited[p]) return;
    visited[p] = 1;
    if (matchesBg(p * 4)) {
      isBg[p] = 1;
      queue[tail++] = p;
    }
  };

  for (let x = 0; x < srcW; x++) {
    tryPush(x, 0);
    tryPush(x, srcH - 1);
  }
  for (let y = 1; y < srcH - 1; y++) {
    tryPush(0, y);
    tryPush(srcW - 1, y);
  }

  while (head < tail) {
    const p = queue[head++];
    const x = p % srcW;
    const y = (p - x) / srcW;
    if (x > 0) tryPush(x - 1, y);
    if (x + 1 < srcW) tryPush(x + 1, y);
    if (y > 0) tryPush(x, y - 1);
    if (y + 1 < srcH) tryPush(x, y + 1);
  }

  // Locate clean horizontal equator bounds well above studio cast floor shadows
  const eqStartY = Math.floor(srcH * 0.14);
  const eqEndY = Math.floor(srcH * 0.72);
  let minX = srcW;
  let maxX = 0;
  for (let y = eqStartY; y <= eqEndY; y++) {
    for (let x = 2; x < srcW - 2; x++) {
      if (!isBg[y * srcW + x]) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
      }
    }
  }
  if (maxX <= minX + 16) return null;

  const diameter = maxX - minX + 1;
  const radius = diameter * 0.5;
  const cx = (minX + maxX + 1) * 0.5;

  // Locate top pole near the vertical meridian to resist any side reflection artifacts
  const poleHalfSpan = Math.max(8, Math.round(radius * 0.34));
  const poleMinX = Math.max(0, Math.floor(cx - poleHalfSpan));
  const poleMaxX = Math.min(srcW - 1, Math.ceil(cx + poleHalfSpan));
  let minY = srcH;
  for (let y = 2; y < eqEndY; y++) {
    let fgRun = 0;
    for (let x = poleMinX; x <= poleMaxX; x++) {
      if (!isBg[y * srcW + x]) {
        fgRun++;
        if (fgRun >= 4) {
          minY = y;
          break;
        }
      } else {
        fgRun = 0;
      }
    }
    if (minY < srcH) break;
  }
  if (minY >= srcH) return null;

  const cy = minY + radius;
  const size = Math.max(32, Math.round(diameter));
  const trimmed = document.createElement('canvas');
  trimmed.width = size;
  trimmed.height = size;
  const tCtx = trimmed.getContext('2d');
  if (!tCtx) return null;

  const srcLeft = cx - radius;
  const srcTop = cy - radius;
  const clampedLeft = Math.max(0, srcLeft);
  const clampedTop = Math.max(0, srcTop);
  const clampedRight = Math.min(srcW, srcLeft + diameter);
  const clampedBottom = Math.min(srcH, srcTop + diameter);
  const drawW = Math.max(0, clampedRight - clampedLeft);
  const drawH = Math.max(0, clampedBottom - clampedTop);
  if (drawW > 0 && drawH > 0) {
    tCtx.save();
    if (flipX) {
      tCtx.translate(size, 0);
      tCtx.scale(-1, 1);
    }
    tCtx.drawImage(
      work,
      clampedLeft,
      clampedTop,
      drawW,
      drawH,
      clampedLeft - srcLeft,
      clampedTop - srcTop,
      drawW,
      drawH
    );
    tCtx.restore();
  }

  const tData = tCtx.getImageData(0, 0, size, size);
  const td = tData.data;
  const half = size * 0.5;
  const outerCut = half - 1.1;
  const featherStart = outerCut - 1.6;
  const despillStart = preserveRimHue ? outerCut - 1.4 : outerCut - 3.6;

  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const pIdx = (py * size + px) * 4;
      const d = Math.hypot(px + 0.5 - half, py + 0.5 - half);
      if (d >= outerCut) {
        td[pIdx + 3] = 0;
        continue;
      }
      if (d > despillStart) {
        const r = td[pIdx];
        const g = td[pIdx + 1];
        const b = td[pIdx + 2];
        if (keyColor === 'blue') {
          const maxRG = Math.max(r, g);
          if (b > maxRG + 6) {
            td[pIdx + 2] = Math.min(b, maxRG + 6);
          }
        } else {
          const maxRB = Math.max(r, b);
          const allowance = preserveRimHue ? 52 : 6;
          if (g > maxRB + allowance) {
            td[pIdx + 1] = Math.min(g, maxRB + allowance);
          }
        }
      }
      if (d > featherStart) {
        const fade = Math.max(0, Math.min(1, (outerCut - d) / (outerCut - featherStart)));
        td[pIdx + 3] = Math.round(255 * fade);
      } else {
        td[pIdx + 3] = 255;
      }
    }
  }
  tCtx.putImageData(tData, 0, 0);

  return {
    dataUrl: trimmed.toDataURL('image/png'),
    canvas: trimmed,
    width: size,
    height: size,
  };
}

/**
 * Dark forest green background removal with color decontamination for the luminous pink heart ball.
 */
function processGreenHeartBackground(data: Uint8ClampedArray, srcW: number, srcH: number): void {
  const { bgR, bgG, bgB } = sampleCornerBackground(data, srcW, srcH);
  const total = srcW * srcH;
  const lowThresh = 72;
  const highThresh = 166;
  const invSpan = 1 / (highThresh - lowThresh);

  for (let p = 0; p < total; p++) {
    const idx4 = p * 4;
    const r = data[idx4];
    const g = data[idx4 + 1];
    const b = data[idx4 + 2];
    const maxRB = Math.max(r, b);

    if (r > 210 && b > 185) {
      data[idx4 + 3] = 255;
      continue;
    }

    if (g > maxRB + 6) {
      data[idx4 + 3] = 0;
      continue;
    }

    const pinkness =
      (r - bgR) + Math.max(0, b - bgB) * 0.45 - Math.max(0, g - bgG) * 1.05;

    if (pinkness <= lowThresh) {
      data[idx4 + 3] = 0;
    } else if (pinkness >= highThresh) {
      data[idx4 + 3] = 255;
    } else {
      const t = (pinkness - lowThresh) * invSpan;
      const a = Math.pow(t, 1.35);
      const safeA = Math.max(0.22, a);
      data[idx4] = Math.min(255, Math.max(0, Math.round((r - bgR * (1 - a)) / safeA)));
      data[idx4 + 1] = Math.min(255, Math.max(0, Math.round((g - bgG * (1 - a)) / safeA)));
      data[idx4 + 2] = Math.min(255, Math.max(0, Math.round((b - bgB * (1 - a)) / safeA)));
      data[idx4 + 3] = Math.round(255 * a);
    }
  }
}

/**
 * Luminous golden-plasma + electric cyan-lightning green-screen matte & decontamination.
 * Preserves gold, orange, white-hot cores, and sky-blue/cyan arcs (all satisfy g <= max(r, b)).
 */
function processGreenEnergyBackground(data: Uint8ClampedArray, srcW: number, srcH: number): void {
  const { bgR, bgG, bgB } = sampleCornerBackground(data, srcW, srcH);
  const bgExcess = Math.max(60, bgG - Math.max(bgR, bgB));
  const cutHigh = bgExcess * 0.78;
  const cutLow = 8;
  const invSpan = 1 / Math.max(28, cutHigh - cutLow);
  const total = srcW * srcH;

  for (let p = 0; p < total; p++) {
    const idx4 = p * 4;
    const r = data[idx4];
    const g = data[idx4 + 1];
    const b = data[idx4 + 2];
    const maxRB = Math.max(r, b);
    const excess = g - maxRB;

    if (excess >= cutHigh) {
      data[idx4 + 3] = 0;
    } else if (excess <= cutLow) {
      if (g > maxRB) {
        data[idx4 + 1] = maxRB;
      }
      data[idx4 + 3] = 255;
    } else {
      const t = 1 - (excess - cutLow) * invSpan;
      const a = Math.pow(t, 1.28);
      const safeA = Math.max(0.24, a);
      const outR = Math.min(255, Math.max(0, Math.round((r - bgR * (1 - a)) / safeA)));
      const outB = Math.min(255, Math.max(0, Math.round((b - bgB * (1 - a)) / safeA)));
      const outMaxRB = Math.max(outR, outB);
      const rawG = Math.min(255, Math.max(0, Math.round((g - bgG * (1 - a)) / safeA)));
      data[idx4] = outR;
      data[idx4 + 1] = Math.min(rawG, outMaxRB);
      data[idx4 + 2] = outB;
      data[idx4 + 3] = Math.round(255 * a);
    }
  }
}

function processChromaCanvas(img: HTMLImageElement, mode: ChromaMode): CutoutAsset {
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;

  const work = document.createElement('canvas');
  work.width = srcW;
  work.height = srcH;
  const ctx = work.getContext('2d');
  if (!ctx) {
    return { dataUrl: img.src, canvas: work, width: srcW, height: srcH };
  }

  ctx.drawImage(img, 0, 0);
  const imageData = ctx.getImageData(0, 0, srcW, srcH);
  const data = imageData.data;

  let minX = srcW;
  let minY = srcH;
  let maxX = 0;
  let maxY = 0;

  if (mode === 'green_ball') {
    // Detect clean sphere bounds from the upper 78% (away from floor shadow and teal swirls)
    const scanLimitY = Math.floor(srcH * 0.78);
    for (let y = 0; y < scanLimitY; y++) {
      for (let x = 0; x < srcW; x++) {
        const idx = (y * srcW + x) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        const maxRB = Math.max(r, b);
        const isGreenBg = g - maxRB > 26 && g > 68;
        if (!isGreenBg) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (maxX > minX && maxY > minY) {
      const diameter = maxX - minX + 1;
      const radius = diameter * 0.5;
      const cx = (minX + maxX) * 0.5;
      const cy = minY + radius;
      const size = Math.max(32, Math.round(diameter));

      const trimmed = document.createElement('canvas');
      trimmed.width = size;
      trimmed.height = size;
      const tCtx = trimmed.getContext('2d');
      if (tCtx) {
        tCtx.drawImage(
          work,
          Math.max(0, cx - radius),
          Math.max(0, cy - radius),
          diameter,
          diameter,
          0,
          0,
          size,
          size
        );
        const tData = tCtx.getImageData(0, 0, size, size);
        const td = tData.data;
        const half = size * 0.5;
        for (let py = 0; py < size; py++) {
          for (let px = 0; px < size; px++) {
            const pIdx = (py * size + px) * 4;
            const d = Math.hypot(px + 0.5 - half, py + 0.5 - half);
            if (d > half - 0.8) {
              td[pIdx + 3] = 0;
            } else {
              // Keep full solid sphere inside, gently feather & despill only the outermost 2.2px rim
              if (d > half - 3.0) {
                const maxRB = Math.max(td[pIdx], td[pIdx + 2]);
                if (td[pIdx + 1] > maxRB + 6) {
                  td[pIdx + 1] = Math.min(td[pIdx + 1], maxRB + 6);
                }
              }
              if (d > half - 2.3) {
                const fade = Math.max(0, Math.min(1, (half - 0.8 - d) / 1.5));
                td[pIdx + 3] = Math.round(255 * fade);
              } else {
                td[pIdx + 3] = 255;
              }
            }
          }
        }
        tCtx.putImageData(tData, 0, 0);
      }

      return {
        dataUrl: trimmed.toDataURL('image/png'),
        canvas: trimmed,
        width: size,
        height: size,
      };
    }
  }

  if (
    mode === 'green_sphere' ||
    mode === 'green_sphere_flip' ||
    mode === 'green_sphere_keep' ||
    mode === 'blue_sphere'
  ) {
    const fitted = processFittedSphereCutout(
      work,
      data,
      srcW,
      srcH,
      mode === 'blue_sphere' ? 'blue' : 'green',
      mode === 'green_sphere_keep',
      mode === 'green_sphere_flip'
    );
    if (fitted) return fitted;
  }

  if (
    mode === 'green_sprite' ||
    mode === 'dark_green_sprite' ||
    mode === 'blue_sprite' ||
    mode === 'blue_sprite_open' ||
    mode === 'green_heart' ||
    mode === 'green_energy'
  ) {
    if (mode === 'green_sprite') {
      processGreenSpriteBackground(data, srcW, srcH);
    } else if (mode === 'dark_green_sprite') {
      processDarkGreenSpriteBackground(data, srcW, srcH);
    } else if (mode === 'blue_sprite' || mode === 'blue_sprite_open') {
      processBlueSpriteBackground(data, srcW, srcH, mode === 'blue_sprite_open');
    } else if (mode === 'green_heart') {
      processGreenHeartBackground(data, srcW, srcH);
    } else {
      processGreenEnergyBackground(data, srcW, srcH);
    }
    ctx.putImageData(imageData, 0, 0);

    const alphaThreshold = mode === 'green_heart' ? 170 : mode === 'green_energy' ? 120 : 48;
    for (let y = 0; y < srcH; y++) {
      for (let x = 0; x < srcW; x++) {
        if (data[(y * srcW + x) * 4 + 3] > alphaThreshold) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (maxX > minX && maxY > minY) {
      const padRatio =
        mode === 'green_heart'
          ? 0.08
          : mode === 'green_energy'
          ? 0.05
          : mode === 'blue_sprite_open'
          ? 0.03
          : 0.04;
      return cropCenteredSquare(work, srcW, srcH, minX, minY, maxX, maxY, padRatio);
    }
    return { dataUrl: work.toDataURL('image/png'), canvas: work, width: srcW, height: srcH };
  }

  if (
    mode === 'blue_soft' ||
    mode === 'blue_strong' ||
    mode === 'green_soft' ||
    mode === 'green_shoe' ||
    mode === 'green_soft_zoom2x' ||
    mode === 'green_dino_team' ||
    mode === 'olive_soft' ||
    mode === 'navy_soft'
  ) {
    if (mode === 'blue_soft') {
      processBlueSoftBackground(data, srcW, srcH);
    } else if (mode === 'blue_strong') {
      processBlueStrongBackground(data, srcW, srcH);
    } else if (mode === 'green_shoe') {
      processGreenShoeBackground(data, srcW, srcH);
    } else if (mode === 'green_soft' || mode === 'green_soft_zoom2x') {
      processGreenSoftBackground(data, srcW, srcH);
    } else if (mode === 'green_dino_team') {
      processGreenDinoTeamBackground(data, srcW, srcH);
    } else if (mode === 'olive_soft') {
      processOliveSoftBackground(data, srcW, srcH);
    } else {
      processNavySoftBackground(data, srcW, srcH);
    }
    const trimThresh = mode === 'green_dino_team' ? 140 : mode === 'green_shoe' ? 110 : 18;
    for (let y = 0; y < srcH; y++) {
      for (let x = 0; x < srcW; x++) {
        const alpha = data[(y * srcW + x) * 4 + 3];
        if (alpha > trimThresh) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
  } else {
    for (let y = 0; y < srcH; y++) {
      for (let x = 0; x < srcW; x++) {
        const idx = (y * srcW + x) * 4;
        let r = data[idx];
        let g = data[idx + 1];
        let b = data[idx + 2];
        let alpha = 255;

        if (mode === 'green_clean_p1' && x < srcW * 0.24 && y < srcH * 0.26) {
          alpha = 0;
        } else if (
          (mode === 'green_clean_p2' || mode === 'blue_clean_p2') &&
          x > srcW * 0.77 &&
          y < srcH * 0.25
        ) {
          alpha = 0;
        } else if (mode === 'green_clean_k2' && x > srcW * 0.795 && y < srcH * 0.25) {
          alpha = 0;
        } else if (mode === 'blue' || mode === 'blue_clean_p2') {
          const maxRG = Math.max(r, g);
          const dom = b - maxRG;
          if (dom > 90 && b > 110) {
            alpha = 0;
          } else if (dom > 35 && b > 85) {
            alpha = Math.round(255 * (1 - (dom - 35) / 55));
            // Despill blue fringe
            b = Math.min(b, maxRG + 10);
          }
        } else if (
          mode === 'green' ||
          mode === 'green_clean_p1' ||
          mode === 'green_clean_p2' ||
          mode === 'green_clean_k2'
        ) {
          const maxRB = Math.max(r, b);
          const dom = g - maxRB;
          if (dom > 88 && g > 140 && r < 125 && b < 125) {
            alpha = 0;
          } else if (dom > 52 && g > 118 && r < 140 && b < 140) {
            alpha = Math.round(255 * (1 - (dom - 52) / 36));
            // Despill pure chroma fringe without dulling olive greens
            g = Math.min(g, maxRB + 38);
          }
        } else if (mode === 'disc') {
          const maxRG = Math.max(r, g);
          const dom = b - maxRG;
          if (dom > 45 && b > 80) {
            alpha = 0;
          } else if (dom > 18 && b > 60) {
            alpha = Math.round(255 * (1 - (dom - 18) / 27));
            b = Math.min(b, maxRG + 6);
          }
        }

        data[idx] = r;
        data[idx + 1] = g;
        data[idx + 2] = b;
        data[idx + 3] = alpha;

        if (alpha > 18) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);

  if (maxX <= minX || maxY <= minY) {
    return { dataUrl: work.toDataURL('image/png'), canvas: work, width: srcW, height: srcH };
  }

  if (mode === 'green_soft_zoom2x') {
    const origH = maxY - minY + 1;
    const zoomTop = minY + Math.round(origH * 0.22);
    const zoomH = Math.max(16, Math.round(origH / 1.7));
    minY = Math.max(0, Math.min(srcH - 1, zoomTop));
    maxY = Math.min(srcH - 1, minY + zoomH - 1);

    let zMinX = srcW;
    let zMaxX = 0;
    for (let y = minY; y <= maxY; y++) {
      for (let x = 0; x < srcW; x++) {
        if (data[(y * srcW + x) * 4 + 3] > 18) {
          if (x < zMinX) zMinX = x;
          if (x > zMaxX) zMaxX = x;
        }
      }
    }
    if (zMaxX > zMinX) {
      minX = zMinX;
      maxX = zMaxX;
    }
  }

  if (mode === 'green_shoe') {
    return cropCenteredSquare(work, srcW, srcH, minX, minY, maxX, maxY, 0.06);
  }

  if (mode === 'green_dino_team') {
    const bh = maxY - minY + 1;
    const headMaxX = Math.min(maxX, Math.round(minX + bh * 0.88));
    return cropCenteredSquare(work, srcW, srcH, minX, minY, headMaxX, maxY, 0.05);
  }

  const pad = 2;
  const cx = Math.max(0, minX - pad);
  const cy = Math.max(0, minY - pad);
  const cw = Math.min(srcW - cx, maxX - minX + 1 + pad * 2);
  const ch = Math.min(srcH - cy, maxY - minY + 1 + pad * 2);

  const trimmed = document.createElement('canvas');
  trimmed.width = cw;
  trimmed.height = ch;
  const tCtx = trimmed.getContext('2d');
  if (tCtx) {
    tCtx.drawImage(work, cx, cy, cw, ch, 0, 0, cw, ch);
  }

  return {
    dataUrl: trimmed.toDataURL('image/png'),
    canvas: trimmed,
    width: cw,
    height: ch,
  };
}

export function getCachedCutout(url: string | undefined, mode: ChromaMode): CutoutAsset | null {
  if (!url) return null;
  return assetCache.get(`${mode}:${url}`) ?? null;
}

export function loadCutoutAsset(url: string, mode: ChromaMode): Promise<CutoutAsset | null> {
  const key = `${mode}:${url}`;
  const existing = assetCache.get(key);
  if (existing) return Promise.resolve(existing);

  const inflight = pendingCache.get(key);
  if (inflight) return inflight;

  const promise = new Promise<CutoutAsset | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const asset = processChromaCanvas(img, mode);
        assetCache.set(key, asset);
        resolve(asset);
      } catch {
        resolve(null);
      } finally {
        pendingCache.delete(key);
      }
    };
    img.onerror = () => {
      pendingCache.delete(key);
      resolve(null);
    };
    img.src = url;
  });

  pendingCache.set(key, promise);
  return promise;
}

export function useCutoutImage(url: string | undefined, mode: ChromaMode): string | null {
  const [dataUrl, setDataUrl] = useState<string | null>(() => {
    const cached = getCachedCutout(url, mode);
    return cached ? cached.dataUrl : null;
  });

  useEffect(() => {
    if (!url) {
      setDataUrl(null);
      return;
    }
    const cached = getCachedCutout(url, mode);
    if (cached) {
      setDataUrl(cached.dataUrl);
      return;
    }
    setDataUrl(null);
    let mounted = true;
    loadCutoutAsset(url, mode).then((asset) => {
      if (mounted && asset) {
        setDataUrl(asset.dataUrl);
      }
    });
    return () => {
      mounted = false;
    };
  }, [url, mode]);

  return dataUrl;
}

export function preloadPinCutouts(urls: string[], mode: ChromaMode): Promise<void> {
  return Promise.all(urls.map((u) => loadCutoutAsset(u, mode))).then(() => undefined);
}

export async function preloadCutoutPairs(
  items: Array<{ url?: string; mode?: ChromaMode }>,
  concurrency = 4
): Promise<void> {
  const unique: Array<{ url: string; mode: ChromaMode }> = [];
  const seen = new Set<string>();
  for (const item of items) {
    if (!item.url || !item.mode) continue;
    const key = `${item.mode}:${item.url}`;
    if (seen.has(key) || assetCache.has(key)) continue;
    seen.add(key);
    unique.push({ url: item.url, mode: item.mode });
  }
  if (unique.length === 0) return;

  let cursor = 0;
  const workerCount = Math.min(concurrency, unique.length);
  await Promise.all(
    Array.from({ length: workerCount }, async () => {
      while (cursor < unique.length) {
        const next = unique[cursor++];
        await loadCutoutAsset(next.url, next.mode);
      }
    })
  );
}

export function getCrestChromaMode(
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
    | 'none'
): ChromaMode | undefined {
  if (
    crestChroma === 'blue' ||
    crestChroma === 'blue_soft' ||
    crestChroma === 'blue_strong' ||
    crestChroma === 'blue_clean_p2' ||
    crestChroma === 'green' ||
    crestChroma === 'green_soft' ||
    crestChroma === 'green_soft_zoom2x' ||
    crestChroma === 'green_dino_team' ||
    crestChroma === 'green_clean_p1' ||
    crestChroma === 'green_clean_p2' ||
    crestChroma === 'green_clean_k2'
  ) {
    return crestChroma;
  }
  return undefined;
}
