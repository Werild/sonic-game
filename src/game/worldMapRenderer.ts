import {
  ARES_COMBINED_OFFSET_Z,
  aresGroundHeightAt,
  groundHeightAt,
  HYPER_BRIDGE_END_Z,
  HYPER_BRIDGE_HALF_WIDTH,
  HYPER_BRIDGE_START_Z,
  SKY_ARENA_COMBINED_Z,
  SKY_ARENA_KRONOS_Z,
  SKY_ARENA_RADIUS,
} from './world';

export interface WorldMapBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  width: number;
  height: number;
}

export interface WorldMapAsset {
  canvas: HTMLCanvasElement;
  bounds: WorldMapBounds;
}

const KRONOS_BOUNDS: WorldMapBounds = {
  minX: -1450,
  maxX: 1450,
  minZ: -1450,
  maxZ: 1450,
  width: 2900,
  height: 2900,
};

const COMBINED_BOUNDS: WorldMapBounds = {
  minX: -1450,
  maxX: 1450,
  minZ: -4150,
  maxZ: 1400,
  width: 2900,
  height: 5550,
};

export function getWorldMapBounds(isCombinedWorld: boolean): WorldMapBounds {
  return isCombinedWorld ? COMBINED_BOUNDS : KRONOS_BOUNDS;
}

// Fast deterministic value noise for natural forest canopy, sand ripples, and rock grain
function hash2D(ix: number, iz: number): number {
  const s = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function smoothNoise(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2D(ix, iz);
  const b = hash2D(ix + 1, iz);
  const c = hash2D(ix, iz + 1);
  const d = hash2D(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

function fbm(x: number, z: number): number {
  return (
    smoothNoise(x, z) * 0.55 +
    smoothNoise(x * 2.13 + 17.3, z * 2.13 - 9.1) * 0.3 +
    smoothNoise(x * 4.41 - 5.2, z * 4.41 + 11.8) * 0.15
  );
}

function clampByte(n: number): number {
  return n < 0 ? 0 : n > 255 ? 255 : Math.round(n);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// Compute terrain height and zone blend factor for pixel shading
function sampleSurface(x: number, z: number, isCombinedWorld: boolean): { h: number; aresBlend: number; localZ: number } {
  if (!isCombinedWorld) {
    return { h: groundHeightAt(x, z), aresBlend: 0, localZ: z };
  }
  const splitZ = ARES_COMBINED_OFFSET_Z * 0.5;
  const localAresZ = z - ARES_COMBINED_OFFSET_Z;
  if (z > splitZ + 380) {
    return { h: groundHeightAt(x, z), aresBlend: 0, localZ: z };
  }
  if (z < splitZ - 380) {
    return { h: aresGroundHeightAt(x, localAresZ), aresBlend: 1, localZ: localAresZ };
  }
  const hk = groundHeightAt(x, z);
  const ha = aresGroundHeightAt(x, localAresZ);
  // Keep ocean open between the two islands rather than blending artificial height ridges
  const blend = smoothstep(splitZ + 380, splitZ - 380, z);
  return {
    h: Math.max(hk, ha),
    aresBlend: ha > hk ? 1 : blend,
    localZ: ha > hk ? localAresZ : z,
  };
}

// Draw architectural landmarks (roads, city blocks, ruined towers, Hyper-Bridge, Sky Arena, loops) on top of terrain
function drawLandmarksOverlay(
  ctx: CanvasRenderingContext2D,
  bounds: WorldMapBounds,
  pxW: number,
  pxH: number,
  isCombinedWorld: boolean
): void {
  const toX = (wx: number) => ((wx - bounds.minX) / bounds.width) * pxW;
  const toY = (wz: number) => ((wz - bounds.minZ) / bounds.height) * pxH;
  const mToPx = pxW / bounds.width;

  // --- Kronos Island subtle ancient stone roads & citadel ruins ---
  const drawRoadPath = (pts: Array<[number, number]>, widthM: number, color: string) => {
    if (pts.length < 2) return;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(toX(pts[0][0]), toY(pts[0][1]));
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(toX(pts[i][0]), toY(pts[i][1]));
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1.2, widthM * mToPx);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();
  };

  // Ancient sandy-stone paths radiating from Spawn Camp (0, 48)
  drawRoadPath(
    [
      [0, 125],
      [0, 48],
      [-6, -32],
      [0, -158],
      [0, -325],
      [0, -680],
      [0, HYPER_BRIDGE_START_Z],
    ],
    14,
    'rgba(218, 206, 178, 0.36)'
  );
  drawRoadPath(
    [
      [0, 48],
      [54, 34],
      [102, 18],
      [182, 18],
      [245, 18],
      [420, 90],
      [620, 180],
    ],
    11,
    'rgba(214, 202, 174, 0.30)'
  );
  drawRoadPath(
    [
      [0, 48],
      [-56, 32],
      [-105, 16],
      [-190, 20],
      [-250, 22],
      [-450, 75],
      [-620, 140],
    ],
    11,
    'rgba(214, 202, 174, 0.30)'
  );

  // Kronos Citadel stone ring plateau
  ctx.save();
  ctx.beginPath();
  ctx.arc(toX(0), toY(-158), Math.max(4, 34 * mToPx), 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(182, 186, 178, 0.38)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(241, 245, 249, 0.45)';
  ctx.lineWidth = Math.max(0.8, 2 * mToPx);
  ctx.stroke();

  // Kronos Speed Loop arches
  [
    [-45, -95],
    [45, -280],
  ].forEach(([lx, lz]) => {
    ctx.beginPath();
    ctx.arc(toX(lx), toY(lz), Math.max(3, 14 * mToPx), 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.8)';
    ctx.lineWidth = Math.max(1.4, 3.2 * mToPx);
    ctx.stroke();
  });

  // Kronos Eastern & Western Ruins footprints
  const drawRuinsCluster = (cx: number, cz: number, count: number, spread: number, color: string) => {
    ctx.fillStyle = color;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + hash2D(cx, i) * 0.6;
      const d = (0.3 + hash2D(cz, i) * 0.7) * spread;
      const w = (10 + hash2D(i, cx) * 14) * mToPx;
      const h = (10 + hash2D(i, cz) * 14) * mToPx;
      ctx.fillRect(toX(cx + Math.cos(a) * d) - w * 0.5, toY(cz + Math.sin(a) * d) - h * 0.5, w, h);
    }
  };
  drawRuinsCluster(102, 18, 6, 36, 'rgba(214, 211, 200, 0.55)');
  drawRuinsCluster(-105, 16, 6, 38, 'rgba(214, 211, 200, 0.55)');
  drawRuinsCluster(205, -195, 5, 34, 'rgba(203, 213, 225, 0.45)');
  drawRuinsCluster(-205, -195, 5, 34, 'rgba(203, 213, 225, 0.45)');
  drawRuinsCluster(0, -680, 7, 52, 'rgba(148, 163, 184, 0.48)');
  ctx.restore();

  // --- Ares Ruined City District Footprints & Avenues (combined world) ---
  if (isCombinedWorld) {
    const az = ARES_COMBINED_OFFSET_Z;
    // Central avenues (overgrown asphalt)
    drawRoadPath(
      [
        [0, HYPER_BRIDGE_END_Z],
        [0, az + 265],
        [0, az + 48],
        [0, az - 165],
        [0, az - 325],
      ],
      22,
      'rgba(58, 64, 72, 0.78)'
    );
    drawRoadPath(
      [
        [-260, az + 15],
        [0, az + 48],
        [260, az + 15],
      ],
      16,
      'rgba(58, 64, 72, 0.68)'
    );
    drawRoadPath(
      [
        [-150, az - 75],
        [0, az - 165],
        [140, az - 60],
      ],
      14,
      'rgba(58, 64, 72, 0.62)'
    );

    // Ruined skyscraper rooftop footprints with slight shadow cast SE
    ctx.save();
    for (let ring = 0; ring < 4; ring++) {
      const blocks = 8 + ring * 5;
      const baseR = 52 + ring * 68;
      for (let i = 0; i < blocks; i++) {
        const ang = (i / blocks) * Math.PI * 2 + ring * 0.41;
        const jitter = (hash2D(ring * 13, i * 7) - 0.5) * 32;
        const bx = Math.cos(ang) * (baseR + jitter);
        const bz = az + Math.sin(ang) * (baseR + jitter) * 0.92;
        // Skip central bridge landing avenue
        if (Math.abs(bx) < 28 && bz > az + 40 && bz < HYPER_BRIDGE_END_Z + 120) continue;
        // Skip canal center
        const localZ = bz - az;
        const canalZ = 158 + Math.sin(bx * 0.018) * 26;
        if (Math.abs(localZ - canalZ) < 18) continue;

        const w = Math.max(1.8, (14 + hash2D(i, ring + 1) * 18) * mToPx);
        const h = Math.max(1.8, (14 + hash2D(ring + 2, i) * 18) * mToPx);
        const px = toX(bx);
        const py = toY(bz);

        // Soft cast shadow SE (matching NW sun)
        ctx.fillStyle = 'rgba(10, 15, 22, 0.42)';
        ctx.fillRect(px - w * 0.5 + 1.8, py - h * 0.5 + 1.8, w, h);

        // Concrete weathered roof
        const mossTint = hash2D(i * 3, ring * 5) > 0.58;
        ctx.fillStyle = mossTint ? 'rgba(92, 114, 88, 0.82)' : 'rgba(100, 110, 122, 0.84)';
        ctx.fillRect(px - w * 0.5, py - h * 0.5, w, h);

        // Subtle roof parapet highlight
        ctx.strokeStyle = 'rgba(203, 213, 225, 0.32)';
        ctx.lineWidth = 0.6;
        ctx.strokeRect(px - w * 0.5, py - h * 0.5, w, h);
      }
    }

    // Ares Wyvern Citadel Ring
    ctx.beginPath();
    ctx.arc(toX(0), toY(az - 165), Math.max(4.5, 36 * mToPx), 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(71, 85, 105, 0.72)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(244, 114, 182, 0.58)';
    ctx.lineWidth = Math.max(0.9, 2.5 * mToPx);
    ctx.stroke();

    // --- Hyper-Bridge Viaduct (exact world Z span) ---
    const bx = toX(0);
    const byStart = toY(HYPER_BRIDGE_START_Z);
    const byEnd = toY(HYPER_BRIDGE_END_Z);
    const bw = Math.max(4.5, HYPER_BRIDGE_HALF_WIDTH * 2 * mToPx);
    // Bridge water shadow
    ctx.fillStyle = 'rgba(6, 22, 42, 0.52)';
    ctx.fillRect(bx - bw * 0.5 + 3, byEnd, bw, byStart - byEnd);
    // Steel roadbed
    ctx.fillStyle = '#334155';
    ctx.fillRect(bx - bw * 0.5, byEnd, bw, byStart - byEnd);
    // Center dashed lane & cyan/pink side guardrails
    ctx.fillStyle = 'rgba(226, 232, 240, 0.55)';
    ctx.fillRect(bx - 0.6, byEnd, 1.2, byStart - byEnd);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.9)';
    ctx.fillRect(bx - bw * 0.5, byEnd, 1.2, byStart - byEnd);
    ctx.fillStyle = 'rgba(244, 114, 182, 0.9)';
    ctx.fillRect(bx + bw * 0.5 - 1.2, byEnd, 1.2, byStart - byEnd);

    // Bridge suspension pylons
    for (let i = 1; i <= 4; i++) {
      const t = i / 5;
      const py = lerp(byStart, byEnd, t);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(bx - bw * 0.72, py - 1.6, bw * 1.44, 3.2);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(bx - bw * 0.72, py - 1, 2.2, 2);
      ctx.fillRect(bx + bw * 0.72 - 2.2, py - 1, 2.2, 2);
    }
    ctx.restore();
  }

  // --- Floating Sky Arena Coliseum (glass deck at 148m) ---
  const arenaZ = isCombinedWorld ? SKY_ARENA_COMBINED_Z : SKY_ARENA_KRONOS_Z;
  const ax = toX(0);
  const ay = toY(arenaZ);
  const ar = Math.max(5.5, SKY_ARENA_RADIUS * mToPx);
  ctx.save();
  // High altitude shadow
  ctx.beginPath();
  ctx.arc(ax + 2.5, ay + 2.5, ar * 1.05, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.fill();
  // Frosted glass arena floor
  ctx.beginPath();
  ctx.arc(ax, ay, ar, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(186, 230, 253, 0.55)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(253, 164, 175, 0.9)';
  ctx.lineWidth = Math.max(1.2, 2.8 * mToPx);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(ax, ay, ar * 0.58, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.lineWidth = 0.8;
  ctx.stroke();
  ctx.restore();
}

const mapCache = new Map<string, WorldMapAsset>();

export function getWorldSurfaceMap(isCombinedWorld: boolean): WorldMapAsset {
  const key = isCombinedWorld ? 'combined' : 'kronos';
  const existing = mapCache.get(key);
  if (existing) return existing;

  const bounds = getWorldMapBounds(isCombinedWorld);
  const pxW = isCombinedWorld ? 512 : 600;
  const pxH = isCombinedWorld ? Math.round((bounds.height / bounds.width) * pxW) : 600;

  const canvas = document.createElement('canvas');
  canvas.width = pxW;
  canvas.height = pxH;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(pxW, pxH);
  const data = img.data;

  // Sun vector from Northwest for crisp natural topographic relief shading
  const sunX = -0.62;
  const sunY = 0.58;
  const sunZ = -0.52;
  const stepX = bounds.width / pxW;
  const stepZ = bounds.height / pxH;
  const eps = Math.max(4, stepX * 1.15);

  for (let py = 0; py < pxH; py++) {
    const wz = bounds.minZ + ((py + 0.5) / pxH) * bounds.height;
    for (let px = 0; px < pxW; px++) {
      const wx = bounds.minX + ((px + 0.5) / pxW) * bounds.width;
      const { h, aresBlend, localZ } = sampleSurface(wx, wz, isCombinedWorld);

      // Finite-difference normal for realistic sunlit mountain & valley shading
      const hL = sampleSurface(wx - eps, wz, isCombinedWorld).h;
      const hR = sampleSurface(wx + eps, wz, isCombinedWorld).h;
      const hU = sampleSurface(wx, wz - eps, isCombinedWorld).h;
      const hD = sampleSurface(wx, wz + eps, isCombinedWorld).h;

      const nx = hL - hR;
      const ny = eps * 2.0;
      const nz = hU - hD;
      const invLen = 1 / Math.hypot(nx, ny, nz);
      const nnx = nx * invLen;
      const nny = ny * invLen;
      const nnz = nz * invLen;

      const ndotl = Math.max(0, nnx * sunX + nny * sunY + nnz * sunZ);
      const slope = 1 - nny; // 0 = flat, >0.22 = steep cliff/rock
      const texN = fbm(wx * 0.011, wz * 0.011);
      const detailN = smoothNoise(wx * 0.048, wz * 0.048);

      let r = 0;
      let g = 0;
      let b = 0;

      // Water level is 0.0 (ocean) and coastal shallows up to +0.55
      if (h <= 0.15) {
        const depth = Math.min(1, Math.max(0, -h / 10.5));
        // Turquoise lagoon shallows fading into rich sapphire ocean
        const wave = (Math.sin(wx * 0.065 + wz * 0.045) * 0.5 + 0.5) * 0.08 * (1 - depth);
        if (depth < 0.22) {
          const t = depth / 0.22;
          r = lerp(56, 26, t);
          g = lerp(189, 134, t);
          b = lerp(212, 182, t);
        } else {
          const t = (depth - 0.22) / 0.78;
          r = lerp(26, 11, t);
          g = lerp(134, 58, t);
          b = lerp(182, 112, t);
        }
        // Subtle foam along the shoreline
        if (h > -0.55) {
          const foam = smoothstep(-0.55, 0.12, h) * (0.45 + 0.55 * detailN);
          r = lerp(r, 224, foam * 0.55);
          g = lerp(g, 245, foam * 0.55);
          b = lerp(b, 255, foam * 0.55);
        }
        // Flooded Ares canal has a deeper emerald-teal tint
        if (aresBlend > 0.5) {
          const canalDist = Math.abs(localZ - (158 + Math.sin(wx * 0.018) * 26));
          if (canalDist < 22) {
            r = lerp(r, 22, 0.45);
            g = lerp(g, 118, 0.45);
            b = lerp(b, 132, 0.45);
          }
        }
        r *= 1 + wave;
        g *= 1 + wave;
        b *= 1 + wave;
      } else {
        // Land surface: blend real Kronos emerald biome & Ares overgrown urban jungle biome
        const beach = 1 - smoothstep(0.5, 2.35, h);
        const cliff = smoothstep(0.14, 0.38, slope);
        const highland = smoothstep(13, 27, h);

        // Kronos lush grassy meadows + woodland patches
        const forestPatch = smoothstep(0.46, 0.78, texN + detailN * 0.18);
        let kr = lerp(96, 52, forestPatch);
        let kg = lerp(168, 122, forestPatch);
        let kb = lerp(84, 56, forestPatch);

        // Kronos sunlit golden-green ridges / rocky highlands
        if (highland > 0) {
          kr = lerp(kr, 128, highland * 0.48);
          kg = lerp(kg, 152, highland * 0.38);
          kb = lerp(kb, 118, highland * 0.55);
        }
        if (cliff > 0) {
          kr = lerp(kr, 112, cliff * 0.78);
          kg = lerp(kg, 116, cliff * 0.78);
          kb = lerp(kb, 120, cliff * 0.78);
        }

        // Ares overgrown mossy concrete & jungle canopy
        let ar = lerp(82, 64, forestPatch);
        let ag = lerp(108, 116, forestPatch);
        let ab = lerp(84, 72, forestPatch);
        // Inner urban grid shows cooler weathered asphalt/concrete tones
        const cityDist = Math.hypot(wx, localZ);
        const urbanCore = 1 - smoothstep(180, 420, cityDist);
        ar = lerp(ar, 92 + detailN * 18, urbanCore * 0.52);
        ag = lerp(ag, 98 + detailN * 16, urbanCore * 0.52);
        ab = lerp(ab, 96 + detailN * 18, urbanCore * 0.52);
        if (cliff > 0) {
          ar = lerp(ar, 78, cliff * 0.72);
          ag = lerp(ag, 82, cliff * 0.72);
          ab = lerp(ab, 88, cliff * 0.72);
        }

        r = lerp(kr, ar, aresBlend);
        g = lerp(kg, ag, aresBlend);
        b = lerp(kb, ab, aresBlend);

        // Warm coastal sand beaches
        if (beach > 0) {
          const sandR = 216 + detailN * 16;
          const sandG = 200 + detailN * 14;
          const sandB = 152 + detailN * 14;
          r = lerp(r, sandR, beach * 0.92);
          g = lerp(g, sandG, beach * 0.92);
          b = lerp(b, sandB, beach * 0.92);
        }

        // Natural hillshade lighting from NW sun + warm sky ambient fill
        const shade = 0.62 + ndotl * 0.58;
        r *= shade;
        g *= shade;
        b *= shade;

        // Subtle topographic elevation contour lines every 6m
        const mod = h % 6;
        if (mod < 0.28 && h > 2.2) {
          const contourStrength = 0.16;
          r = lerp(r, 24, contourStrength);
          g = lerp(g, 38, contourStrength);
          b = lerp(b, 32, contourStrength);
        }
      }

      const idx = (py * pxW + px) * 4;
      data[idx] = clampByte(r);
      data[idx + 1] = clampByte(g);
      data[idx + 2] = clampByte(b);
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  drawLandmarksOverlay(ctx, bounds, pxW, pxH, isCombinedWorld);

  const asset: WorldMapAsset = { canvas, bounds };
  mapCache.set(key, asset);
  return asset;
}

/**
 * Draws a crisp cropped region of the real baked terrain surface onto a target 2D canvas.
 * Center `(centerX, centerZ)` is mapped to the center of the canvas with `viewSpanX / viewSpanZ` meters.
 */
export function drawWorldSurfaceViewport(
  ctx: CanvasRenderingContext2D,
  targetW: number,
  targetH: number,
  centerX: number,
  centerZ: number,
  viewSpanX: number,
  viewSpanZ: number,
  isCombinedWorld: boolean
): void {
  const { canvas: src, bounds } = getWorldSurfaceMap(isCombinedWorld);

  // Fill outer frame with matching deep ocean color if zoomed out past bounds
  ctx.fillStyle = '#0b3a70';
  ctx.fillRect(0, 0, targetW, targetH);

  const worldLeft = centerX - viewSpanX * 0.5;
  const worldTop = centerZ - viewSpanZ * 0.5;

  const srcX = ((worldLeft - bounds.minX) / bounds.width) * src.width;
  const srcY = ((worldTop - bounds.minZ) / bounds.height) * src.height;
  const srcW = (viewSpanX / bounds.width) * src.width;
  const srcH = (viewSpanZ / bounds.height) * src.height;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src, srcX, srcY, srcW, srcH, 0, 0, targetW, targetH);
}
