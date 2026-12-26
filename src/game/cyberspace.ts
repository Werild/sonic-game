import * as THREE from 'three';
import {
  BoostPad,
  DashRing,
  DynamicProp,
  EnemyEntity,
  GrindRail,
  SolidCollider,
  SpringPad,
  VerticalSurface,
} from './types';
import { ProceduralTextures } from './shaders';
import { createEnemyModel, createTailsModel } from './characters';
import { RingInstanceData } from './world';
import {
  addFrontiersEternalHighwayScenery,
  addFrontiersGreenHillScenery,
  addFrontiersSkyMegastructures,
  addFrontiersSkySanctuaryScenery,
} from './cyberFrontiersProps';

export type CyberProjection = '3d' | '2d' | 'hybrid';

export interface CyberZone2D {
  zMax: number;
  zMin: number;
  laneX: number;
}

export interface CyberStageMeta {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  projection: CyberProjection;
  zones2D?: CyberZone2D[];
  sRankTime: number;
  sRankMinRedRings: number;
  aRankTime: number;
  bRankTime: number;
  accentHex: number;
  fogHex: number;
  fogDensity: number;
  showOcean: boolean;
  nextStageId: string | null;
}

export const CYBER_STAGES: CyberStageMeta[] = [
  {
    id: 'portal_1_1',
    code: '1-1',
    title: 'Green Hill · 3D',
    subtitle: '3D Классика · Длинный забег, пальмы, трамплины, каньоны и рельсы',
    projection: '3d',
    sRankTime: 55,
    sRankMinRedRings: 3,
    aRankTime: 80,
    bRankTime: 112,
    accentHex: 0x10b981,
    fogHex: 0xf2c994,
    fogDensity: 0.00062,
    showOcean: true,
    nextStageId: 'portal_1_2',
  },
  {
    id: 'portal_1_2',
    code: '1-2',
    title: 'Chemical Plant · 3D',
    subtitle: '3D Скорость · Двойные башни 90°, трубы, спиральные рельсы и реактор',
    projection: '3d',
    sRankTime: 57,
    sRankMinRedRings: 3,
    aRankTime: 82,
    bRankTime: 115,
    accentHex: 0xe879f9,
    fogHex: 0x1a0e36,
    fogDensity: 0.00095,
    showOcean: false,
    nextStageId: 'portal_1_3',
  },
  {
    id: 'portal_1_3',
    code: '1-3',
    title: 'Eternal Highway · 3D',
    subtitle: '3D Мегаполис · Мраморная эстакада, колоннады и скоростные рельсы',
    projection: '3d',
    sRankTime: 59,
    sRankMinRedRings: 3,
    aRankTime: 85,
    bRankTime: 118,
    accentHex: 0x38bdf8,
    fogHex: 0x8cc9f0,
    fogDensity: 0.00056,
    showOcean: false,
    nextStageId: 'portal_1_4',
  },
  {
    id: 'portal_1_4',
    code: '1-4',
    title: 'Sky Sanctuary · 2D',
    subtitle: '2D Классика · Золотые храмы, арочные башни и верхние ярусы',
    projection: '2d',
    zones2D: [{ zMax: 40, zMin: -1380, laneX: 0 }],
    sRankTime: 54,
    sRankMinRedRings: 3,
    aRankTime: 78,
    bRankTime: 108,
    accentHex: 0xfbbf24,
    fogHex: 0xf0be62,
    fogDensity: 0.00066,
    showOcean: false,
    nextStageId: 'portal_1_5',
  },
  {
    id: 'portal_1_5',
    code: '1-5',
    title: 'Rooftop Run · 3D',
    subtitle: '3D Спагония · Длинный бег по терракотовым крышам, башням и виадукам',
    projection: '3d',
    sRankTime: 60,
    sRankMinRedRings: 3,
    aRankTime: 86,
    bRankTime: 120,
    accentHex: 0xf97316,
    fogHex: 0x2c1b2e,
    fogDensity: 0.0011,
    showOcean: false,
    nextStageId: 'portal_1_6',
  },
  {
    id: 'portal_1_6',
    code: '1-6',
    title: 'Crisis City · 3D+2D',
    subtitle: 'Гибрид 3D→2D · Большой побег по разрушенному шоссе и 2D-руинам',
    projection: 'hybrid',
    zones2D: [{ zMax: -640, zMin: -1680, laneX: 0 }],
    sRankTime: 62,
    sRankMinRedRings: 3,
    aRankTime: 88,
    bRankTime: 124,
    accentHex: 0xef4444,
    fogHex: 0x220b10,
    fogDensity: 0.0014,
    showOcean: false,
    nextStageId: 'portal_1_7',
  },
  {
    id: 'portal_1_7',
    code: '1-7',
    title: 'Starfall Canyon · 3D',
    subtitle: '3D Каньон · Закатные утёсы, бирюзовые кристаллы, парные рельсы и трамплины',
    projection: '3d',
    sRankTime: 58,
    sRankMinRedRings: 3,
    aRankTime: 84,
    bRankTime: 118,
    accentHex: 0x2dd4bf,
    fogHex: 0x3b1d2e,
    fogDensity: 0.0011,
    showOcean: false,
    nextStageId: 'portal_1_8',
  },
  {
    id: 'portal_1_8',
    code: '1-8',
    title: 'Hyper Citadel · 3D+2D',
    subtitle: 'Гибрид 3D→2D · Финальный штурм орбитальной цитадели и побег по рельсам',
    projection: 'hybrid',
    zones2D: [{ zMax: -760, zMin: -1720, laneX: 0 }],
    sRankTime: 62,
    sRankMinRedRings: 3,
    aRankTime: 90,
    bRankTime: 126,
    accentHex: 0xa78bfa,
    fogHex: 0x0b1026,
    fogDensity: 0.0012,
    showOcean: false,
    nextStageId: null,
  },
];

export const RESCUE_STAGE_META: CyberStageMeta = {
  id: 'portal_rescue_tails',
  code: 'SOS',
  title: 'Кибер-Тюрьма · Спасение Тейлза',
  subtitle: 'Сюжетный уровень · Прорвись сквозь сбой к цифровой камере и освободи Тейлза!',
  projection: '3d',
  sRankTime: 28,
  sRankMinRedRings: 2,
  aRankTime: 42,
  bRankTime: 60,
  accentHex: 0x22d3ee,
  fogHex: 0x0a192f,
  fogDensity: 0.0009,
  showOcean: false,
  nextStageId: null,
};

export interface RedRingItem {
  id: string;
  index: number;
  position: THREE.Vector3;
  baseY: number;
  collected: boolean;
  mesh: THREE.Group;
}

export interface CyberDeck {
  x: number;
  z: number;
  halfX: number;
  halfZ: number;
  yBack: number;
  yFront: number;
}

export interface CyberStageInstance {
  meta: CyberStageMeta;
  group: THREE.Group;
  startPos: THREE.Vector3;
  startYaw: number;
  checkpoints: THREE.Vector3[];
  goalPos: THREE.Vector3;
  verticalSurfaces: VerticalSurface[];
  solidColliders: SolidCollider[];
  dynamicProps: DynamicProp[];
  grindRails: GrindRail[];
  springs: SpringPad[];
  dashRings: DashRing[];
  boostPads: BoostPad[];
  enemies: EnemyEntity[];
  rings: RingInstanceData[];
  ringInstancedMesh: THREE.InstancedMesh;
  redRings: RedRingItem[];
  is2DAt: (z: number) => { active: boolean; laneX: number };
  floorHeightAt: (x: number, z: number, curY?: number, prevY?: number) => number;
  floorNormalAt: (x: number, z: number, target?: THREE.Vector3) => THREE.Vector3;
  updateVisuals: (time: number, dt: number) => void;
  dispose: () => void;
}

function makeCanvasTex(size: number, draw: (ctx: CanvasRenderingContext2D, s: number) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  draw(ctx, size);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 16;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGreenHillTopTexture(size = 1024): THREE.CanvasTexture {
  return makeCanvasTex(size, (ctx, s) => {
    ctx.fillStyle = '#1ca644';
    ctx.fillRect(0, 0, s, s);
    const cell = s / 8;
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? '#24bd4f' : '#18963c';
        ctx.fillRect(x * cell, y * cell, cell, cell);
      }
    }
    const bladeCount = size >= 1024 ? 5200 : 1800;
    for (let i = 0; i < bladeCount; i++) {
      const gx = (i * 733) % s;
      const gy = (i * 499) % s;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(134, 239, 172, 0.22)' : 'rgba(20, 83, 45, 0.18)';
      ctx.fillRect(gx, gy, 3, 7);
    }
    // Detailed dirt path down the center with pebble texture
    ctx.fillStyle = '#925824';
    ctx.fillRect(s * 0.30, 0, s * 0.40, s);
    ctx.fillStyle = '#c48344';
    ctx.fillRect(s * 0.34, 0, s * 0.32, s);
    const pebbleCount = size >= 1024 ? 900 : 350;
    for (let i = 0; i < pebbleCount; i++) {
      const px = s * 0.33 + ((i * 211) % Math.floor(s * 0.34));
      const py = (i * 397) % s;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(120, 53, 15, 0.25)' : 'rgba(253, 224, 71, 0.12)';
      ctx.fillRect(px, py, 4, 4);
    }
  });
}

function createGreenHillEarthTexture(size = 1024): THREE.CanvasTexture {
  return makeCanvasTex(size, (ctx, s) => {
    // Iconic warm Sonic Frontiers amber/orange & burnt-sienna checkerboard rock
    const cell = s / 4;
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        const light = (x + y) % 2 === 0;
        ctx.fillStyle = light ? '#e07b28' : '#a64d14';
        ctx.fillRect(x * cell, y * cell, cell, cell);
        // Subtle bevel shading per checkerboard block
        ctx.fillStyle = light ? 'rgba(255, 224, 150, 0.22)' : 'rgba(62, 24, 5, 0.25)';
        ctx.fillRect(x * cell, y * cell, cell, cell * 0.14);
        ctx.fillStyle = 'rgba(40, 16, 4, 0.28)';
        ctx.fillRect(x * cell, (y + 1) * cell - cell * 0.1, cell, cell * 0.1);
      }
    }
    const gritCount = size >= 1024 ? 2200 : 800;
    for (let i = 0; i < gritCount; i++) {
      const rx = (i * 313) % s;
      const ry = (i * 617) % s;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(60, 26, 6, 0.22)' : 'rgba(253, 210, 120, 0.16)';
      ctx.fillRect(rx, ry, 5, 5);
    }
    // Thick lush emerald scalloped overhang grass cap on top
    ctx.fillStyle = '#1f9930';
    ctx.fillRect(0, 0, s, s * 0.13);
    ctx.fillStyle = '#40c947';
    ctx.fillRect(0, 0, s, s * 0.088);
    ctx.fillStyle = '#8ef05d';
    ctx.fillRect(0, 0, s, s * 0.025);
    // Scalloped hanging grass blades
    ctx.fillStyle = '#1f9930';
    const scallops = 16;
    const sw = s / scallops;
    for (let i = 0; i < scallops; i++) {
      ctx.beginPath();
      ctx.arc(i * sw + sw * 0.5, s * 0.13, sw * 0.52, 0, Math.PI);
      ctx.fill();
    }
  });
}

function createChemicalDeckTexture(size = 1024): THREE.CanvasTexture {
  return makeCanvasTex(size, (ctx, s) => {
    const step = s / 8;
    ctx.fillStyle = '#151936';
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += step) {
      for (let x = 0; x < s; x += step) {
        ctx.fillStyle = ((x + y) / step) % 2 === 0 ? '#192044' : '#131833';
        ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
      }
    }
    ctx.strokeStyle = '#313c78';
    ctx.lineWidth = Math.max(3, s / 170);
    for (let i = 0; i <= s; i += step) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, s);
      ctx.moveTo(0, i);
      ctx.lineTo(s, i);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(232, 121, 249, 0.25)';
    ctx.fillRect(s * 0.485, 0, s * 0.03, s);
    const hazW = s * 0.074;
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, 0, hazW, s);
    ctx.fillRect(s - hazW, 0, hazW, s);
    ctx.fillStyle = '#0f172a';
    const stripStep = s * 0.094;
    for (let y = -stripStep; y < s + stripStep; y += stripStep) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(hazW, y + stripStep * 0.5);
      ctx.lineTo(hazW, y + stripStep);
      ctx.lineTo(0, y + stripStep * 0.5);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(s - hazW, y);
      ctx.lineTo(s, y + stripStep * 0.5);
      ctx.lineTo(s, y + stripStep);
      ctx.lineTo(s - hazW, y + stripStep * 0.5);
      ctx.fill();
    }
  });
}

function createHighwayRoadTexture(size = 1024): THREE.CanvasTexture {
  // Sonic Frontiers Eternal Highway sunlit ivory-marble deck with glowing teal circuits & mossy gutters
  return makeCanvasTex(size, (ctx, s) => {
    ctx.fillStyle = '#e8eef2';
    ctx.fillRect(0, 0, s, s);
    // Subtle stone panel joints
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.26)';
    ctx.lineWidth = Math.max(2, s / 220);
    const tileY = s / 8;
    for (let y = 0; y < s; y += tileY) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(s, y);
      ctx.stroke();
    }
    // Recessed mossy-olive side channels
    ctx.fillStyle = '#4f6d3a';
    ctx.fillRect(s * 0.08, 0, s * 0.045, s);
    ctx.fillRect(s * 0.875, 0, s * 0.045, s);
    // Sleek glowing cyan/teal cyber circuit lines down center
    ctx.strokeStyle = '#0ea5e9';
    ctx.lineWidth = Math.max(3, s / 160);
    ctx.beginPath();
    ctx.moveTo(s * 0.5, 0);
    ctx.lineTo(s * 0.5, s);
    ctx.moveTo(s * 0.36, s * 0.15);
    ctx.lineTo(s * 0.36, s * 0.52);
    ctx.lineTo(s * 0.5, s * 0.52);
    ctx.moveTo(s * 0.64, s * 0.45);
    ctx.lineTo(s * 0.64, s * 0.88);
    ctx.lineTo(s * 0.5, s * 0.88);
    ctx.stroke();
    // Crisp dark metal outer curbs
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 0, s * 0.032, s);
    ctx.fillRect(s * 0.968, 0, s * 0.032, s);
  });
}

function createSkyscraperWindowTexture(size = 1024): THREE.CanvasTexture {
  return makeCanvasTex(size, (ctx, s) => {
    ctx.fillStyle = '#090f21';
    ctx.fillRect(0, 0, s, s);
    const stepY = s / 21;
    const stepX = s / 18;
    for (let y = stepY * 0.5; y < s - stepY * 0.3; y += stepY) {
      for (let x = stepX * 0.5; x < s - stepX * 0.3; x += stepX) {
        const lit = ((Math.round(x) * 13 + Math.round(y) * 29) % 7) > 1;
        if (!lit) continue;
        ctx.fillStyle = (Math.round(x + y) % 5 === 0) ? '#38bdf8' : '#fde047';
        ctx.fillRect(x, y, stepX * 0.65, stepY * 0.55);
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(x, y, stepX * 0.65, stepY * 0.13);
      }
    }
  });
}

function createSkySanctuaryTexture(size = 1024): THREE.CanvasTexture {
  return makeCanvasTex(size, (ctx, s) => {
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 0, s, s);
    const tile = s / 4;
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? '#f1f5f9' : '#cbd5e1';
        ctx.fillRect(x * tile + 3, y * tile + 3, tile - 6, tile - 6);
      }
    }
    ctx.fillStyle = '#eab308';
    ctx.fillRect(0, 0, s * 0.055, s);
    ctx.fillRect(s - s * 0.055, 0, s * 0.055, s);
    ctx.fillStyle = '#10b981';
    ctx.fillRect(0, 0, s, s * 0.043);
    const speckCount = size >= 1024 ? 1400 : 500;
    for (let i = 0; i < speckCount; i++) {
      ctx.fillStyle = 'rgba(100, 116, 139, 0.14)';
      ctx.fillRect((i * 257) % s, (i * 541) % s, 5, 5);
    }
  });
}

function createRooftopRunTexture(size = 1024): THREE.CanvasTexture {
  return makeCanvasTex(size, (ctx, s) => {
    ctx.fillStyle = '#9a3412';
    ctx.fillRect(0, 0, s, s);
    const rowH = s / 16;
    const colW = s / 8;
    for (let y = 0; y < s; y += rowH) {
      const offset = Math.round(y / rowH) % 2 === 0 ? 0 : colW * 0.5;
      for (let x = -colW; x < s + colW; x += colW) {
        ctx.fillStyle = (Math.round(x + y) % 256 === 0) ? '#c2410c' : '#b45309';
        ctx.fillRect(x + offset + 2, y + 2, colW - 4, rowH - 4);
      }
    }
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(0, 0, s * 0.062, s);
    ctx.fillRect(s - s * 0.062, 0, s * 0.062, s);
  });
}

function createCrisisCityTexture(size = 1024): THREE.CanvasTexture {
  return makeCanvasTex(size, (ctx, s) => {
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(0, 0, s, s);
    const gritCount = size >= 1024 ? 2200 : 800;
    for (let i = 0; i < gritCount; i++) {
      ctx.fillStyle = i % 3 === 0 ? '#292524' : '#0c0a09';
      ctx.fillRect((i * 193) % s, (i * 421) % s, 4, 4);
    }
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = Math.max(2, s / 256);
    for (let i = 0; i < 14; i++) {
      ctx.beginPath();
      const sx = (i * 179) % s;
      const sy = (i * 251) % s;
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + s * 0.064, sy + s * 0.093);
      ctx.lineTo(sx + s * 0.02, sy + s * 0.18);
      ctx.stroke();
    }
    ctx.fillStyle = '#f97316';
    ctx.fillRect(s * 0.027, 0, s * 0.018, s);
    ctx.fillRect(s - s * 0.045, 0, s * 0.018, s);
  });
}

function createStarfallCanyonTexture(size = 1024): THREE.CanvasTexture {
  return makeCanvasTex(size, (ctx, s) => {
    ctx.fillStyle = '#9a3f24';
    ctx.fillRect(0, 0, s, s);
    // Warm sandstone strata bands
    const bands = 12;
    for (let i = 0; i < bands; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(217, 119, 6, 0.24)' : 'rgba(124, 45, 18, 0.26)';
      ctx.fillRect(0, (i * s) / bands, s, s / bands);
    }
    const grit = size >= 1024 ? 2600 : 900;
    for (let i = 0; i < grit; i++) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(253, 186, 116, 0.16)' : 'rgba(67, 20, 7, 0.2)';
      ctx.fillRect((i * 233) % s, (i * 571) % s, 4, 4);
    }
    // Center racing lane with glowing teal edge markers
    ctx.fillStyle = 'rgba(120, 53, 15, 0.48)';
    ctx.fillRect(s * 0.28, 0, s * 0.44, s);
    ctx.fillStyle = '#2dd4bf';
    ctx.fillRect(s * 0.03, 0, s * 0.022, s);
    ctx.fillRect(s * 0.948, 0, s * 0.022, s);
    ctx.fillStyle = 'rgba(254, 240, 138, 0.55)';
    for (let y = 0; y < s; y += s / 8) {
      ctx.fillRect(s * 0.492, y, s * 0.016, s / 16);
    }
  });
}

function createHyperCitadelTexture(size = 1024): THREE.CanvasTexture {
  return makeCanvasTex(size, (ctx, s) => {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, s, s);
    const cell = s / 8;
    for (let y = 0; y < s; y += cell) {
      for (let x = 0; x < s; x += cell) {
        ctx.fillStyle = ((x + y) / cell) % 2 === 0 ? '#172038' : '#11182c';
        ctx.fillRect(x + 2, y + 2, cell - 4, cell - 4);
      }
    }
    ctx.strokeStyle = 'rgba(167, 139, 250, 0.4)';
    ctx.lineWidth = Math.max(2, s / 220);
    for (let i = 0; i <= s; i += cell) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, s);
      ctx.moveTo(0, i);
      ctx.lineTo(s, i);
      ctx.stroke();
    }
    // Luminous violet-cyan orbital speed chevrons
    ctx.fillStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.fillRect(s * 0.028, 0, s * 0.02, s);
    ctx.fillRect(s * 0.952, 0, s * 0.02, s);
    ctx.fillStyle = '#a78bfa';
    ctx.fillRect(s * 0.486, 0, s * 0.028, s);
  });
}

export function buildCyberStage(
  scene: THREE.Scene,
  rawStageId: string,
  textures: ProceduralTextures,
  compactMode = false
): CyberStageInstance {
  const stageId = rawStageId.replace(/^ares_/, '');
  const meta =
    stageId === RESCUE_STAGE_META.id
      ? RESCUE_STAGE_META
      : CYBER_STAGES.find((s) => s.id === stageId) ?? CYBER_STAGES[0];
  const group = new THREE.Group();
  scene.add(group);

  const disposableTextures: THREE.Texture[] = [];
  const accentColor = new THREE.Color(meta.accentHex);
  const texSize = compactMode ? 512 : 1024;

  const decks: CyberDeck[] = [];
  const verticalSurfaces: VerticalSurface[] = [];
  const solidColliders: SolidCollider[] = [];
  const dynamicProps: DynamicProp[] = [];
  const grindRails: GrindRail[] = [];
  const springs: SpringPad[] = [];
  const dashRings: DashRing[] = [];
  const boostPads: BoostPad[] = [];
  const enemies: EnemyEntity[] = [];
  const rings: RingInstanceData[] = [];
  const redRings: RedRingItem[] = [];
  const checkpoints: THREE.Vector3[] = [new THREE.Vector3(0, 0.2, 6)];
  const animatedObjects: { mesh: THREE.Object3D; kind: 'bubble' | 'arch' | 'palm'; baseY: number; phase: number }[] = [];
  let rescueCageOuter: THREE.Mesh | null = null;
  let rescueCageInner: THREE.Mesh | null = null;
  let rescueTailsMesh: THREE.Group | null = null;

  // Choose Stage-Specific Surface Textures (512px compact on mobile / 1024px desktop)
  let topTex: THREE.CanvasTexture;
  let sideTex: THREE.CanvasTexture | null = null;
  if (stageId === 'portal_1_1') {
    topTex = createGreenHillTopTexture(texSize);
    sideTex = createGreenHillEarthTexture(texSize);
    disposableTextures.push(topTex, sideTex);
  } else if (stageId === 'portal_1_2') {
    topTex = createChemicalDeckTexture(texSize);
    disposableTextures.push(topTex);
  } else if (stageId === 'portal_1_4') {
    topTex = createSkySanctuaryTexture(texSize);
    disposableTextures.push(topTex);
  } else if (stageId === 'portal_1_5') {
    topTex = createRooftopRunTexture(texSize);
    disposableTextures.push(topTex);
  } else if (stageId === 'portal_1_6') {
    topTex = createCrisisCityTexture(texSize);
    disposableTextures.push(topTex);
  } else if (stageId === 'portal_1_7') {
    topTex = createStarfallCanyonTexture(texSize);
    disposableTextures.push(topTex);
  } else if (stageId === 'portal_1_8' || stageId === RESCUE_STAGE_META.id) {
    topTex = createHyperCitadelTexture(texSize);
    disposableTextures.push(topTex);
  } else {
    topTex = createHighwayRoadTexture(texSize);
    disposableTextures.push(topTex);
  }

  const neonTrimMat = new THREE.MeshStandardMaterial({
    color: meta.accentHex,
    emissive: meta.accentHex,
    emissiveIntensity: 0.9,
    roughness: 0.2,
    metalness: 0.72,
  });
  const cyberWallMat = new THREE.MeshStandardMaterial({
    map: stageId === 'portal_1_1' ? sideTex! : textures.cyberWallAlbedo,
    emissiveMap: stageId === 'portal_1_1' ? undefined : textures.cyberWallEmissive,
    emissive: stageId === 'portal_1_1' ? new THREE.Color(0x000000) : accentColor,
    emissiveIntensity: stageId === 'portal_1_1' ? 0 : 0.78,
    roughness: stageId === 'portal_1_1' ? 0.7 : 0.32,
    metalness: stageId === 'portal_1_1' ? 0.12 : 0.62,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    map: textures.stoneAlbedo,
    roughness: 0.65,
    metalness: 0.3,
  });

  // Cached Multi-Repeat Deck Materials (avoids allocating redundant textures & draw state per wide deck)
  const topMatCache = new Map<string, THREE.MeshStandardMaterial>();
  const sideMatCache = new Map<string, THREE.MeshStandardMaterial>();
  const getTiledTopMat = (tilesX: number, tilesZ: number): THREE.MeshStandardMaterial => {
    const key = `${tilesX}_${tilesZ}`;
    let mat = topMatCache.get(key);
    if (!mat) {
      const t = topTex.clone();
      t.needsUpdate = true;
      t.repeat.set(tilesX, tilesZ);
      disposableTextures.push(t);
      mat = new THREE.MeshStandardMaterial({
        map: t,
        roughness: stageId === 'portal_1_1' ? 0.78 : 0.38,
        metalness: stageId === 'portal_1_1' ? 0.05 : 0.35,
      });
      topMatCache.set(key, mat);
    }
    return mat;
  };
  const getTiledSideMat = (tilesZ: number): THREE.MeshStandardMaterial => {
    const key = `s_${tilesZ}`;
    let mat = sideMatCache.get(key);
    if (!mat) {
      const t = sideTex!.clone();
      t.needsUpdate = true;
      t.repeat.set(tilesZ, 1);
      disposableTextures.push(t);
      mat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, metalness: 0.05 });
      sideMatCache.set(key, mat);
    }
    return mat;
  };

  // Platform / Slope Deck Builder
  const addDeck = (x: number, zCenter: number, width: number, length: number, yBack: number, yFront = yBack) => {
    const halfX = width * 0.5;
    const halfZ = length * 0.5;
    decks.push({ x, z: zCenter, halfX, halfZ, yBack, yFront });

    const dy = yFront - yBack;
    const slopeLen = Math.hypot(length, dy);
    const pitch = Math.atan2(dy, length);
    const thickness = stageId === 'portal_1_1' ? 3.2 : 1.4;

    const tilesX = Math.max(1, Math.round(width / 13));
    const tilesZ = Math.max(1, Math.round(slopeLen / 10));
    const topMat = getTiledTopMat(tilesX, tilesZ);

    const posY = (yBack + yFront) * 0.5 - thickness * 0.5 * Math.cos(pitch);
    const posZ = zCenter - thickness * 0.5 * Math.sin(pitch);

    if (stageId === 'portal_1_1' && sideTex) {
      const sideMat = getTiledSideMat(Math.max(1, Math.round(slopeLen / 8)));
      const materials = [sideMat, sideMat, topMat, sideMat, sideMat, sideMat];
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, thickness, slopeLen), materials);
      mesh.position.set(x, posY, posZ);
      mesh.rotation.x = pitch;
      mesh.receiveShadow = !compactMode;
      mesh.castShadow = !compactMode;
      group.add(mesh);
    } else {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, thickness, slopeLen), topMat);
      mesh.position.set(x, posY, posZ);
      mesh.rotation.x = pitch;
      mesh.receiveShadow = !compactMode;
      mesh.castShadow = false;
      group.add(mesh);

      // Guardrails along deck borders
      [-halfX + 0.18, halfX - 0.18].forEach((ox) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, slopeLen), neonTrimMat);
        rail.position.set(x + ox, (yBack + yFront) * 0.5 + 0.15, zCenter);
        rail.rotation.x = pitch;
        group.add(rail);
      });
    }
  };

  // Helper Builders
  const addBoostPad = (id: string, x: number, y: number, z: number, dirX = 0, dirZ = -1, speed = 52) => {
    const dir = new THREE.Vector3(dirX, 0, dirZ).normalize();
    const g = new THREE.Group();
    g.position.set(x, y + 0.08, z);
    g.lookAt(x + dir.x, y + 0.08, z + dir.z);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 4.4), stoneMat);
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(2.5, 0.18, 3.8),
      new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x00c8ff, emissiveIntensity: 0.95 })
    );
    g.add(frame, strip);
    group.add(g);

    boostPads.push({
      id,
      position: new THREE.Vector3(x, y + 0.2, z),
      direction: dir,
      speed,
      mesh: g,
      cooldown: 0,
    });
  };

  const springBaseMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.25 });
  const springCoilMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.75, roughness: 0.25 });
  const springPadMat = new THREE.MeshStandardMaterial({
    color: 0xff2a3a,
    emissive: 0xcc0011,
    emissiveIntensity: 0.65,
    roughness: 0.28,
  });
  const addSpring = (id: string, x: number, y: number, z: number, impX: number, impY: number, impZ: number) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.35, 0.35, 16), springBaseMat);
    base.position.y = 0.175;
    const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.38, 12), springCoilMat);
    coil.position.y = 0.44;
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.32, 0.3, 18), springPadMat);
    pad.name = 'springPad';
    pad.position.y = 0.62;
    const starTrim = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.09, 6, 16), springCoilMat);
    starTrim.rotation.x = Math.PI / 2;
    starTrim.position.y = 0.16;
    pad.add(starTrim);
    g.add(base, coil, pad);
    group.add(g);
    springs.push({
      id,
      position: new THREE.Vector3(x, y + 0.62, z),
      impulse: new THREE.Vector3(impX, impY, impZ),
      mesh: g,
      cooldown: 0,
    });
  };

  const dashRingMat = new THREE.MeshStandardMaterial({
    color: 0xffc824,
    emissive: 0xee7700,
    emissiveIntensity: 0.72,
    metalness: 0.75,
    roughness: 0.2,
  });
  const addDashRing = (
    id: string,
    x: number,
    y: number,
    z: number,
    dirX: number,
    dirY: number,
    dirZ: number,
    speed = 58
  ) => {
    const dir = new THREE.Vector3(dirX, dirY, dirZ).normalize();
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.lookAt(x + dir.x, y + dir.y, z + dir.z);
    g.add(new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.24, 12, 28), dashRingMat));
    group.add(g);
    dashRings.push({
      id,
      position: new THREE.Vector3(x, y, z),
      direction: dir,
      speed,
      mesh: g,
      cooldown: 0,
    });
  };

  const addCurvedRamp = (id: string, x: number, y: number, z: number, width: number, radius: number) => {
    const dir = new THREE.Vector3(0, 0, -1);
    const angle = Math.atan2(dir.x, dir.z);
    const shape = new THREE.Shape();
    const steps = 24;
    shape.moveTo(0, 0);
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * (Math.PI / 2);
      shape.lineTo(Math.sin(t) * radius, radius - Math.cos(t) * radius);
    }
    shape.lineTo(radius + 1.5, radius);
    shape.lineTo(radius + 1.5, 0);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: width,
      bevelEnabled: false,
    });
    geo.translate(0, 0, -width / 2);
    geo.rotateY(-Math.PI / 2);

    const mesh = new THREE.Mesh(geo, cyberWallMat);
    mesh.position.set(x, y - 0.15, z);
    mesh.rotation.y = angle;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);

    verticalSurfaces.push({
      id,
      kind: 'curved_ramp',
      position: new THREE.Vector3(x, y - 0.15, z),
      rampDir: dir,
      rampWidth: width,
      rampRadius: radius,
    });
  };

  const addVerticalTower = (id: string, x: number, y: number, z: number, radius: number, height: number) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 1.04, height, 20), cyberWallMat);
    shaft.position.y = height / 2;
    const deck = new THREE.Mesh(new THREE.CylinderGeometry(radius + 2.5, radius + 1.2, 1.2, 20), stoneMat);
    deck.position.y = height + 0.6;
    const halo = new THREE.Mesh(new THREE.TorusGeometry(radius + 2.4, 0.22, 10, 32), neonTrimMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.y = height + 1.1;
    g.add(shaft, deck, halo);
    group.add(g);

    verticalSurfaces.push({
      id,
      kind: 'cylinder_tower',
      position: new THREE.Vector3(x, y, z),
      radius: radius + 0.2,
      height: height + 1.2,
    });
    solidColliders.push({
      id: id + '_solid',
      kind: 'cylinder',
      x,
      z,
      radius: radius + 0.25,
      minY: y - 1,
      maxY: y + height + 1.1,
      walkableTop: true,
    });
  };

  const railMat = new THREE.MeshStandardMaterial({
    color: 0x00e5ff,
    emissive: 0x0099dd,
    emissiveIntensity: 0.9,
    roughness: 0.2,
    metalness: 0.85,
  });
  const addRail = (id: string, pts: [number, number, number][]) => {
    const vectors = pts.map(([px, py, pz]) => new THREE.Vector3(px, py, pz));
    const curve = new THREE.CatmullRomCurve3(vectors);
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, 0.24, 8, false), railMat);
    group.add(mesh);
    grindRails.push({ id, curve, length: curve.getLength() });
  };

  const crateGeo = new THREE.BoxGeometry(1.3, 1.3, 1.3);
  const crateMat = new THREE.MeshStandardMaterial({
    map: textures.cyberWallAlbedo,
    emissiveMap: textures.cyberWallEmissive,
    emissive: accentColor,
    emissiveIntensity: 0.5,
    roughness: 0.35,
    metalness: 0.5,
  });
  const addCrate = (id: string, x: number, y: number, z: number) => {
    const mesh = new THREE.Mesh(crateGeo, crateMat);
    mesh.position.set(x, y + 0.65, z);
    mesh.castShadow = true;
    group.add(mesh);
    dynamicProps.push({
      id,
      position: new THREE.Vector3(x, y + 0.65, z),
      velocity: new THREE.Vector3(),
      rotVel: new THREE.Vector3(),
      radius: 0.9,
      broken: false,
      respawnTimer: 0,
      homePos: new THREE.Vector3(x, y + 0.65, z),
      mesh,
    });
  };

  const addEnemy = (id: string, x: number, y: number, z: number, kind: 'soldier' | 'shield_guardian' = 'soldier') => {
    const mesh = createEnemyModel(kind);
    mesh.position.set(x, y, z);
    group.add(mesh);
    enemies.push({
      id,
      kind,
      position: new THREE.Vector3(x, y, z),
      homePosition: new THREE.Vector3(x, y, z),
      velocity: new THREE.Vector3(),
      hp: kind === 'shield_guardian' ? 35 : 18,
      maxHp: kind === 'shield_guardian' ? 35 : 18,
      shielded: kind === 'shield_guardian',
      alive: true,
      hitFlash: 0,
      attackTimer: 0,
      stunTimer: 0,
      mesh,
      radius: kind === 'shield_guardian' ? 2.1 : 1.3,
      height: 2.2,
    });
  };

  const pushRingLine = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, count: number) => {
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0 : i / (count - 1);
      const rx = THREE.MathUtils.lerp(x0, x1, t);
      const ry = THREE.MathUtils.lerp(y0, y1, t);
      const rz = THREE.MathUtils.lerp(z0, z1, t);
      rings.push({
        position: new THREE.Vector3(rx, ry, rz),
        collected: false,
        respawnTimer: 0,
        baseY: ry,
      });
    }
  };

  const redRingMat = new THREE.MeshPhysicalMaterial({
    color: 0xff1e42,
    emissive: 0xd90429,
    emissiveIntensity: 0.95,
    roughness: 0.14,
    metalness: 0.5,
    clearcoat: 1.0,
  });
  const addRedRing = (index: number, x: number, y: number, z: number) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const outer = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.22, 10, 24), redRingMat);
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), redRingMat);
    g.add(outer, star);
    group.add(g);
    redRings.push({
      id: `red_ring_${index}`,
      index,
      position: new THREE.Vector3(x, y, z),
      baseY: y,
      collected: false,
      mesh: g,
    });
  };

  // ================== ~1-MINUTE CLASSIC CYBER SPACE STAGE LAYOUTS ==================
  let goalPos = new THREE.Vector3(0, 0, -1338);

  if (stageId === 'portal_1_1') {
    // -------- STAGE 1-1: GREEN HILL · COHESIVE FRONTIERS VALLEY (~1,340m) --------
    const palmTrunkMat = new THREE.MeshStandardMaterial({ color: 0x8b4513, roughness: 0.88 });
    const palmLeafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.65 });
    const totemRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.6 });
    const totemGoldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.55 });

    const addPalmTree = (px: number, py: number, pz: number, scale = 1) => {
      const palm = new THREE.Group();
      palm.position.set(px, py, pz);
      palm.scale.setScalar(scale);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.52, 8.2, 8), palmTrunkMat);
      trunk.position.y = 4.1;
      trunk.rotation.z = (px > 0 ? -1 : 1) * 0.08;
      palm.add(trunk);

      const crown = new THREE.Group();
      crown.position.set((px > 0 ? -1 : 1) * 0.3, 8.0, 0);
      for (let f = 0; f < 6; f++) {
        const a = (f / 6) * Math.PI * 2;
        const frond = new THREE.Mesh(new THREE.ConeGeometry(0.7, 4.2, 5), palmLeafMat);
        frond.position.set(Math.cos(a) * 1.5, -0.35, Math.sin(a) * 1.5);
        frond.rotation.z = -Math.PI * 0.42;
        frond.rotation.y = -a;
        crown.add(frond);
      }
      palm.add(crown);
      group.add(palm);
      animatedObjects.push({ mesh: crown, kind: 'palm', baseY: 8.0, phase: pz * 0.2 });
    };

    const addTotemArch = (tz: number, ty: number) => {
      const g = new THREE.Group();
      g.position.set(0, ty, tz);
      [-15.5, 15.5].forEach((tx) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.35, 13.5, 10), palmTrunkMat);
        post.position.set(tx, 6.75, 0);
        const band1 = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.32, 1.6, 10), totemRedMat);
        band1.position.set(tx, 5.0, 0);
        const band2 = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.32, 1.4, 10), totemGoldMat);
        band2.position.set(tx, 9.5, 0);
        g.add(post, band1, band2);
      });
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(35, 1.9, 2.6), totemRedMat);
      lintel.position.set(0, 13.2, 0);
      g.add(lintel);
      group.add(g);
    };

    // Scenic Green Hill checkered peaks & wide loop arches framing the cohesive valley
    const peakMat = new THREE.MeshStandardMaterial({ map: sideTex!, roughness: 0.85 });
    for (let i = 0; i < 36; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const pk = new THREE.Mesh(new THREE.ConeGeometry(28 + (i % 3) * 10, 44 + (i % 4) * 14, 6), peakMat);
      pk.position.set(side * (62 + (i % 3) * 20), -6, -24 - i * 38);
      group.add(pk);
    }

    // Segment 1: Wide Opening Emerald Valley (+12..-90)
    addDeck(0, -39, 28, 102, 0, 0);
    addTotemArch(-14, 0);
    addPalmTree(-13.5, -0.5, -8, 1.1);
    addPalmTree(13.5, -0.5, -28, 1.2);
    addPalmTree(-13.5, -0.5, -52, 1.05);
    addPalmTree(13.5, -0.5, -72, 1.15);
    addBoostPad('1_1_bp1', 0, 0, -4, 0, -1, 52);
    addBoostPad('1_1_bp2', -6, 0, -38, 0, -1, 54);
    addBoostPad('1_1_bp2b', 6, 0, -38, 0, -1, 54);
    pushRingLine(0, 1.2, -8, 0, 1.2, -56, 10);
    addCrate('1_1_c1', -3, 0, -22);
    addCrate('1_1_c2', 0, 0, -22);
    addCrate('1_1_c3', 3, 0, -22);

    // Ramp 1 -> Sloped Connector + Upper Cliffside Plateau (-54..-178)
    addDeck(0, -76, 26, 36, 0, 10); // Cohesive wide hillside slope alongside the jump ramp
    addCurvedRamp('1_1_ramp1', 0, 0, -54, 12, 11);
    addDashRing('1_1_dr1', 0, 13.5, -72, 0, 0.2, -1, 56);
    addRedRing(1, 0, 14.5, -79);

    addDeck(0, -133, 28, 86, 10, 10);
    checkpoints.push(new THREE.Vector3(0, 10.2, -92));
    addTotemArch(-110, 10);
    addPalmTree(-13.5, 9.5, -118, 1.15);
    addPalmTree(13.5, 9.5, -152, 1.15);
    addBoostPad('1_1_bp3', 0, 10, -104, 0, -1, 54);
    addEnemy('1_1_e1', -5, 11.2, -132);
    addEnemy('1_1_e2', 5, 11.2, -142);
    pushRingLine(-3, 11.2, -112, 3, 11.2, -162, 10);

    // Cohesive Emerald Waterfall Canyon Floor (-170..-270) beneath the Sky Grind Rail high route!
    addDeck(0, -220, 26, 102, 10, 13.5);
    addBoostPad('1_1_bp3_low', 6, 11.6, -218, 0, -1, 56);
    addSpring('1_1_sp1', 0, 10, -170, 0, 35, -24);
    addRail('1_1_rail1', [
      [0, 18.5, -186],
      [-6, 21.0, -214],
      [5, 19.0, -242],
      [0, 15.0, -268],
    ]);
    pushRingLine(-5, 22.0, -210, 4, 20.0, -240, 8);
    addRedRing(2, -6, 22.8, -214);

    // Segment 3: Sloped Emerald Gorge & Wide Lower Meadow Bridge (-264..-442)
    addDeck(0, -352, 28, 176, 13.5, 4);
    checkpoints.push(new THREE.Vector3(0, 13.7, -272));
    addPalmTree(-13.5, 10, -292, 1.1);
    addPalmTree(13.5, 7, -340, 1.05);
    addBoostPad('1_1_bp4', 0, 12.6, -286, 0, -1, 54);
    addBoostPad('1_1_bp5', 0, 8.6, -356, 0, -1, 56);
    pushRingLine(0, 11.2, -304, 0, 7.6, -372, 9);

    addEnemy('1_1_e3', 0, 7.5, -396);
    addEnemy('1_1_e4', 0, 8.5, -410);
    addEnemy('1_1_e5', 0, 9.5, -424);

    // Segment 4: Dual-Tier Wide Green Hill Canyon (-434..-594)
    addDeck(0, -514, 30, 160, 4, 4);
    checkpoints.push(new THREE.Vector3(0, 4.2, -444));
    addBoostPad('1_1_bp6', -5, 4, -460, 0, -1, 54);
    addBoostPad('1_1_bp6b', 5, 4, -460, 0, -1, 54);
    addCurvedRamp('1_1_ramp2', 0, 4, -472, 12, 11);
    addDeck(0, -540, 18, 108, 15, 15);
    addTotemArch(-510, 15);
    addRedRing(3, 0, 17.2, -538);
    addEnemy('1_1_e6', -6, 5.2, -518);
    addEnemy('1_1_e7', 6, 5.2, -536);
    pushRingLine(0, 16.2, -500, 0, 16.2, -578, 10);

    // Cohesive Twin Valley Floor + Canyon Bridge (-588..-768) under high grind rail
    addDeck(0, -678, 26, 180, 4, 12);
    addBoostPad('1_1_bp6_low', 0, 7.5, -674, 0, -1, 58);
    addSpring('1_1_sp2', 0, 4, -588, 0, 38, -24);
    addDashRing('1_1_dr2', 0, 20, -610, 0, 0.16, -1, 56);
    addRail('1_1_rail2', [
      [0, 18.0, -628],
      [8, 19.5, -664],
      [-8, 17.5, -708],
      [0, 14.5, -764],
    ]);
    pushRingLine(6, 20.5, -660, -6, 18.5, -708, 10);

    // Segment 5: Uphill Emerald Ridge & Guardian Plaza (-760..-930)
    addDeck(0, -845, 30, 170, 12, 18);
    checkpoints.push(new THREE.Vector3(0, 12.2, -772));
    addPalmTree(-14, 13, -792, 1.15);
    addPalmTree(14, 15, -860, 1.2);
    addBoostPad('1_1_bp7', 0, 13.0, -790, 0, -1, 54);
    addCrate('1_1_c4', -3, 14.6, -835);
    addCrate('1_1_c5', 0, 14.6, -835);
    addCrate('1_1_c6', 3, 14.6, -835);
    addEnemy('1_1_e8', 0, 16.8, -878, 'shield_guardian');
    addRedRing(4, 0, 19.2, -895);

    // Cohesive Ramp Ascent Deck + High Dash Canyon (-914..-1052)
    addDeck(0, -984, 24, 136, 18, 22);
    addCurvedRamp('1_1_ramp3', 0, 18, -914, 12, 12);
    addDashRing('1_1_dr3', 0, 32, -938, 0, 0.12, -1, 58);
    addDashRing('1_1_dr4', 0, 32.5, -966, 0, 0.05, -1, 58);
    addEnemy('1_1_e9', 0, 29, -990);
    addEnemy('1_1_e10', 0, 29, -1006);
    addEnemy('1_1_e11', 0, 29, -1022);
    addEnemy('1_1_e12', 0, 28, -1038);
    addRedRing(5, 0, 31.8, -1014);

    // Segment 6: Grand Green Hill Final Causeway (-1048..-1356)
    addDeck(0, -1202, 32, 308, 22, 6);
    checkpoints.push(new THREE.Vector3(0, 21.8, -1060));
    addTotemArch(-1120, 18);
    addTotemArch(-1325, 7);
    addPalmTree(-14.5, 16, -1140, 1.15);
    addPalmTree(14.5, 12, -1210, 1.15);
    addPalmTree(-14.5, 6.5, -1320, 1.25);
    addPalmTree(14.5, 6.5, -1320, 1.25);
    addBoostPad('1_1_bp8', 0, 20.5, -1078, 0, -1, 56);
    addBoostPad('1_1_bp9', -6, 14.5, -1188, 0, -1, 58);
    addBoostPad('1_1_bp9b', 6, 14.5, -1188, 0, -1, 58);
    addBoostPad('1_1_bp10', 0, 8.2, -1300, 0, -1, 56);
    pushRingLine(0, 18.5, -1110, 0, 9.5, -1290, 16);
    goalPos = new THREE.Vector3(0, 8.8, -1338);
  } else if (stageId === 'portal_1_2') {
    // -------- STAGE 1-2: CHEMICAL PLANT · WIDE COHESIVE COMPLEX (~1,390m) --------
    const chemPipeMat = new THREE.MeshStandardMaterial({
      color: 0x3b0764,
      emissive: 0xa855f7,
      emissiveIntensity: 0.45,
      metalness: 0.72,
      roughness: 0.25,
    });
    const mackLiquidMat = new THREE.MeshBasicMaterial({
      color: 0xd946ef,
      transparent: true,
      opacity: 0.72,
    });
    const tankGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0x06b6d4,
      emissive: 0x0891b2,
      emissiveIntensity: 0.55,
      roughness: 0.12,
      metalness: 0.2,
      transparent: true,
      opacity: 0.78,
    });

    const mackPool = new THREE.Mesh(new THREE.PlaneGeometry(580, 1640), mackLiquidMat);
    mackPool.rotation.x = -Math.PI / 2;
    mackPool.position.set(0, -14, -710);
    group.add(mackPool);

    for (let i = 0; i < 36; i++) {
      const z = -16 - i * 38;
      const side = i % 2 === 0 ? -1 : 1;
      const vat = new THREE.Mesh(
        new THREE.CylinderGeometry(5.2, 5.6, 46, 14),
        i % 3 === 0 ? tankGlassMat : chemPipeMat
      );
      vat.position.set(side * 31, 5, z);
      group.add(vat);

      const glowRing = new THREE.Mesh(new THREE.TorusGeometry(5.7, 0.36, 8, 22), neonTrimMat);
      glowRing.rotation.x = Math.PI / 2;
      glowRing.position.set(side * 31, 19, z);
      group.add(glowRing);

      if (i % 2 === 0) {
        const pipe = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 64, 10), chemPipeMat);
        pipe.rotation.z = Math.PI / 2;
        pipe.position.set(0, 31 + (i % 3) * 6, z);
        group.add(pipe);
      }

      const bubble = new THREE.Mesh(new THREE.SphereGeometry(1.45, 10, 10), mackLiquidMat);
      bubble.position.set(side * 19, -10, z - 8);
      group.add(bubble);
      animatedObjects.push({ mesh: bubble, kind: 'bubble', baseY: -10, phase: i * 1.1 });
    }

    // Segment 1: Refinery Grand Entrance (+12..-86)
    addDeck(0, -37, 26, 98, 0, 12);
    addBoostPad('1_2_bp1', 0, 0.5, -6, 0, -1, 52);
    pushRingLine(0, 2.2, -10, 0, 9.5, -56, 9);

    addSpring('1_2_sp1', 0, 7.6, -50, 0, 36, -24);
    addDashRing('1_2_dr1', 0, 16, -68, 0, 0.2, -1, 56);

    // Segment 2: 90° Chemical Reactor Tower 1 (-80..-146)
    addDeck(0, -113, 28, 66, 12, 12);
    checkpoints.push(new THREE.Vector3(0, 12.2, -88));
    addVerticalTower('1_2_tower1', 0, 12, -114, 6.2, 20);
    addRail('1_2_rail_bypass', [
      [-8, 13.2, -98],
      [-11, 22.0, -114],
      [-5, 33.0, -128],
      [0, 33.2, -140],
    ]);
    addRedRing(1, 0, 34.8, -114);

    // Segment 3: Sloped Pipeline Deck (-138..-246)
    addDeck(0, -192, 26, 108, 32, 20);
    checkpoints.push(new THREE.Vector3(0, 31.8, -144));
    addBoostPad('1_2_bp2', 0, 30.8, -152, 0, -1, 54);
    addCrate('1_2_c1', -3.5, 25.5, -195);
    addCrate('1_2_c2', 0, 25.5, -195);
    addCrate('1_2_c3', 3.5, 25.5, -195);
    pushRingLine(0, 30, -162, 0, 22, -234, 10);

    // Segment 4: Cohesive Lower Duct + Twisted Pipe Grind Rail (-242..-374)
    addDeck(0, -308, 24, 132, 20, 14);
    addBoostPad('1_2_bp2_low', 6, 17, -308, 0, -1, 56);
    addRail('1_2_rail_spiral', [
      [0, 21.2, -242],
      [12, 22.5, -274],
      [0, 19.5, -308],
      [-12, 18.0, -340],
      [0, 16.5, -372],
    ]);
    addRedRing(2, 0, 21.5, -308);

    // Segment 5: Mid Chemical Processing Deck (-366..-530)
    addDeck(0, -448, 28, 164, 14, 14);
    checkpoints.push(new THREE.Vector3(0, 14.2, -378));
    addBoostPad('1_2_bp3', 0, 14, -390, 0, -1, 54);
    addEnemy('1_2_e1', -5, 15.2, -432, 'shield_guardian');
    addEnemy('1_2_e2', 5, 15.2, -468);
    addBoostPad('1_2_bp4', 0, 14, -496, 0, -1, 56);

    // Curved Ramp + Connector Slope -> Upper Synthesis Bridge (-516..-718)
    addDeck(0, -540, 24, 48, 14, 26);
    addCurvedRamp('1_2_ramp1', 0, 14, -516, 12, 12);
    addDashRing('1_2_dr2', 0, 28, -538, 0, 0.16, -1, 58);
    addDeck(0, -636, 26, 160, 26, 18);
    checkpoints.push(new THREE.Vector3(0, 25.8, -564));
    addBoostPad('1_2_bp5', 0, 24.8, -578, 0, -1, 54);
    addEnemy('1_2_e3', 0, 22.0, -640);
    addRedRing(3, 0, 24.2, -640);
    pushRingLine(0, 25, -588, 0, 19.5, -698, 12);

    // Cohesive Twin Pipe Viaduct + Parallel High Rails (-714..-876)
    addDeck(0, -795, 24, 160, 18, 16);
    addBoostPad('1_2_bp5_low', 0, 17, -795, 0, -1, 58);
    addRail('1_2_rail_left', [
      [-5, 19.2, -714],
      [-9, 21.0, -758],
      [-9, 19.5, -824],
      [-4, 17.2, -874],
    ]);
    addRail('1_2_rail_right', [
      [5, 19.2, -714],
      [9, 21.0, -758],
      [9, 19.5, -824],
      [4, 17.2, -874],
    ]);
    addRedRing(4, 9, 22.2, -792);

    // Segment 6: Second Reactor Tower 90° Climb (-868..-1032)
    addDeck(0, -950, 28, 164, 16, 16);
    checkpoints.push(new THREE.Vector3(0, 16.2, -882));
    addBoostPad('1_2_bp6', 0, 16, -898, 0, -1, 54);
    addVerticalTower('1_2_tower2', 0, 16, -952, 6.4, 22);
    addRail('1_2_rail_bypass2', [
      [8, 17.2, -934],
      [11, 27.0, -952],
      [5, 38.0, -968],
      [0, 38.2, -982],
    ]);
    addRedRing(5, 0, 40.2, -952);

    // Segment 7: Upper Exit Pipeline + Wide Lower Catch Deck (-978..-1180)
    addDeck(0, -1079, 24, 202, 38, 22);
    checkpoints.push(new THREE.Vector3(0, 37.8, -988));
    addDeck(0, -1104, 28, 152, 16, 16);
    addBoostPad('1_2_bp7', 0, 36.2, -1002, 0, -1, 56);
    addBoostPad('1_2_bp8', 0, 16, -1042, 0, -1, 56);
    pushRingLine(0, 36.5, -1012, 0, 24.5, -1158, 14);

    // Final Connected Slope + Air Homing Bridge -> Refinery Finale (-1174..-1406)
    addDeck(0, -1210, 24, 72, 22, 20);
    addSpring('1_2_sp2', 0, 22, -1174, 0, 34, -22);
    addEnemy('1_2_e_air1', 0, 28, -1194);
    addEnemy('1_2_e_air2', 0, 28, -1210);
    addEnemy('1_2_e_air3', 0, 26, -1226);

    addDeck(0, -1321, 30, 170, 20, 20);
    checkpoints.push(new THREE.Vector3(0, 20.2, -1246));
    addBoostPad('1_2_bp9', 0, 20, -1260, 0, -1, 56);
    addEnemy('1_2_e4', 0, 21.2, -1322, 'shield_guardian');
    addBoostPad('1_2_bp10', 0, 20, -1356, 0, -1, 56);
    goalPos = new THREE.Vector3(0, 22.8, -1388);
  } else if (stageId === 'portal_1_3') {
    // -------- STAGE 1-3: SPEED HIGHWAY · WIDE FRONTIERS METROPOLIS (~1,470m) --------
    const bldgTex = createSkyscraperWindowTexture(texSize);
    disposableTextures.push(bldgTex);
    const bldgMat = new THREE.MeshStandardMaterial({
      map: bldgTex,
      emissiveMap: bldgTex,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.45,
      roughness: 0.3,
      metalness: 0.6,
    });

    for (let i = 0; i < 60; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const w = 16 + (i % 3) * 6;
      const d = 16 + (i % 4) * 5;
      const h = 82 + (i % 5) * 28;
      const bx = side * (36 + (i % 3) * 16);
      const bz = -12 - i * 25;
      const sky = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bldgMat);
      sky.position.set(bx, h * 0.5 - 48, bz);
      group.add(sky);
    }

    const addGantrySign = (gz: number, gy: number) => {
      const g = new THREE.Group();
      g.position.set(0, gy, gz);
      [-14.5, 14.5].forEach((px) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.85, 9.5, 0.85), stoneMat);
        leg.position.set(px, 4.75, 0);
        g.add(leg);
      });
      const sign = new THREE.Mesh(new THREE.BoxGeometry(31, 2.4, 0.8), neonTrimMat);
      sign.position.set(0, 9.2, 0);
      g.add(sign);
      group.add(g);
    };

    const cityGrid = new THREE.GridHelper(1800, 120, 0x38bdf8, 0x0f172a);
    cityGrid.position.set(0, -45, -750);
    group.add(cityGrid);

    // Segment 1: Wide Downtown 6-Lane Expressway (+12..-68)
    addDeck(0, -28, 32, 80, 0, 0);
    addGantrySign(-16, 0);
    addBoostPad('1_3_bp1', -6, 0, -4, 0, -1, 54);
    addBoostPad('1_3_bp1b', 6, 0, -4, 0, -1, 54);
    addBoostPad('1_3_bp2', 0, 0, -32, 0, -1, 56);
    pushRingLine(0, 1.2, -10, 0, 1.2, -56, 10);

    // Segment 2: Dual-Tier Split Freeway (-66..-168)
    addDeck(0, -117, 30, 102, 0, 0);
    addEnemy('1_3_e_low1', -5, 1.2, -106);
    addEnemy('1_3_e_low2', 5, 1.2, -134);
    addRedRing(1, 0, 2.2, -120);

    addCurvedRamp('1_3_ramp1', 0, 0, -56, 12, 12);
    addDeck(0, -126, 20, 76, 12, 12);
    checkpoints.push(new THREE.Vector3(0, 12.2, -96));
    addGantrySign(-112, 12);
    addBoostPad('1_3_bp3', 0, 12, -104, 0, -1, 56);

    // Lower Connecting Freeway Ramp + High Aerial Skybridge (-162..-226)
    addDeck(0, -194, 28, 64, 0, 12);
    addSpring('1_3_sp1', 0, 0, -162, 0, 39, -20);
    addDashRing('1_3_dr1', 0, 15, -172, 0, 0.16, -1, 58);
    addEnemy('1_3_e_air1', 0, 15, -188);
    addEnemy('1_3_e_air2', 0, 16, -202);
    addEnemy('1_3_e_air3', 0, 17, -216);

    // Segment 3: Highway Descent (-222..-342)
    addDeck(0, -282, 30, 120, 12, 4);
    checkpoints.push(new THREE.Vector3(0, 12.0, -230));
    addBoostPad('1_3_bp4', 0, 10.6, -242, 0, -1, 56);
    addCrate('1_3_c1', -3, 7.6, -286);
    addCrate('1_3_c2', 0, 7.6, -286);
    addCrate('1_3_c3', 3, 7.6, -286);
    addRedRing(2, 0, 9.5, -286);

    // Segment 4: Cohesive Lower Highway + Skyscraper Grind Rail 1 (-338..-480)
    addDeck(0, -409, 28, 142, 4, 8);
    addBoostPad('1_3_bp4_low', 0, 6.0, -408, 0, -1, 56);
    addRail('1_3_rail1', [
      [0, 5.2, -338],
      [-9, 10.8, -376],
      [9, 12.8, -424],
      [0, 9.8, -478],
    ]);
    pushRingLine(-7, 11.8, -378, 7, 13.8, -426, 10);

    // Segment 5: Midtown Wide Neon Overpass (-474..-658)
    addDeck(0, -566, 32, 184, 8, 8);
    checkpoints.push(new THREE.Vector3(0, 8.2, -484));
    addGantrySign(-520, 8);
    addBoostPad('1_3_bp5', 0, 8, -498, 0, -1, 56);
    addEnemy('1_3_e_mid1', -6, 9.2, -552);
    addEnemy('1_3_e_mid2', 6, 9.2, -578);
    addRedRing(3, 0, 10.2, -565);
    addBoostPad('1_3_bp6', 0, 8, -616, 0, -1, 58);

    // Curved Ramp 2 + Connector Deck -> Upper Neon Monorail (-644..-830)
    addDeck(0, -662, 26, 36, 8, 20);
    addCurvedRamp('1_3_ramp2', 0, 8, -644, 12, 12);
    addDashRing('1_3_dr2', 0, 22, -666, 0, 0.14, -1, 58);
    addDeck(0, -750, 28, 160, 20, 12);
    checkpoints.push(new THREE.Vector3(0, 19.8, -678));
    addBoostPad('1_3_bp7', 0, 18.6, -692, 0, -1, 56);
    pushRingLine(0, 19, -704, 0, 13.5, -808, 12);

    // Cohesive Lower Skyway + Twin Dash Rings -> Skyscraper Rail 2 (-824..-1046)
    addDeck(0, -935, 28, 222, 12, 18);
    addBoostPad('1_3_bp7_low', 0, 15.0, -936, 0, -1, 58);
    addSpring('1_3_sp2', 0, 12, -824, 0, 36, -22);
    addDashRing('1_3_dr3', 0, 25, -844, 0, 0.14, -1, 58);
    addDashRing('1_3_dr4', 0, 26, -868, 0, 0.08, -1, 58);
    addRail('1_3_rail2', [
      [0, 24.5, -886],
      [9, 25.0, -936],
      [-9, 22.0, -990],
      [0, 18.5, -1044],
    ]);
    addRedRing(4, 9, 26.8, -936);

    // Segment 6: Clockwork Metropolis Sprint (-1040..-1224)
    addDeck(0, -1132, 30, 184, 18, 10);
    checkpoints.push(new THREE.Vector3(0, 17.8, -1052));
    addGantrySign(-1100, 15.4);
    addBoostPad('1_3_bp8', 0, 16.8, -1066, 0, -1, 56);
    addEnemy('1_3_e_fin1', 0, 14.5, -1134, 'shield_guardian');
    addBoostPad('1_3_bp9', 0, 11.2, -1198, 0, -1, 58);

    // Connected Bridge + 4-Enemy Aerial Homing Chain (-1220..-1300)
    addDeck(0, -1260, 26, 80, 10, 10);
    addEnemy('1_3_e_air4', 0, 18, -1238);
    addEnemy('1_3_e_air5', 0, 19, -1254);
    addEnemy('1_3_e_air6', 0, 19, -1270);
    addEnemy('1_3_e_air7', 0, 18, -1286);
    addRedRing(5, 0, 21.5, -1262);

    // Segment 7: Penthouse Grand Highway Finish (-1296..-1480)
    addDeck(0, -1388, 34, 184, 10, 8);
    checkpoints.push(new THREE.Vector3(0, 10.2, -1308));
    addGantrySign(-1445, 8);
    addBoostPad('1_3_bp10', -6, 9.5, -1332, 0, -1, 58);
    addBoostPad('1_3_bp10b', 6, 9.5, -1332, 0, -1, 58);
    addBoostPad('1_3_bp11', 0, 8.6, -1418, 0, -1, 58);
    pushRingLine(0, 10.8, -1340, 0, 9.5, -1452, 12);
    goalPos = new THREE.Vector3(0, 10.8, -1466);
  } else if (stageId === 'portal_1_4') {
    // -------- STAGE 1-4: SKY SANCTUARY · 2D COHESIVE TEMPLE (~1,270m) --------
    const marbleMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45, metalness: 0.15 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3, metalness: 0.78 });
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xbae6fd,
      emissiveIntensity: 0.2,
      roughness: 0.92,
    });

    // Background-only scenery strictly at X < -8 so the +X side-view camera is NEVER obstructed!
    for (let i = 0; i < 42; i++) {
      const bz = -10 - i * 30;
      const bx = -15 - (i % 3) * 9;
      const by = -4 + (i % 4) * 6;
      const templeCol = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.35, 30, 10), marbleMat);
      templeCol.position.set(bx, by, bz);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.4, 4.2), goldMat);
      cap.position.set(bx, by + 15.5, bz);
      group.add(templeCol, cap);

      const cloud = new THREE.Mesh(new THREE.SphereGeometry(5.5 + (i % 3) * 2.2, 10, 8), cloudMat);
      cloud.scale.set(1.2, 0.52, 2.2);
      cloud.position.set(-24 - (i % 4) * 8, -14 + (i % 3) * 5, bz - 10);
      group.add(cloud);
    }

    // Segment 1: Marble Causeway (+12..-76)
    addDeck(0, -32, 7.6, 88, 0, 2);
    addBoostPad('1_4_bp1', 0, 0.4, -4, 0, -1, 48);
    pushRingLine(0, 1.4, -10, 0, 2.4, -48, 8);

    addSpring('1_4_sp1', 0, 1.6, -58, 0, 32, -16);
    addRedRing(1, 0, 11.5, -68);

    // Segment 2: Dual-Path Cloud Temple (-72..-174)
    addDeck(0, -123, 7.2, 102, 10, 10);
    checkpoints.push(new THREE.Vector3(0, 10.2, -80));
    addBoostPad('1_4_bp2', 0, 10, -90, 0, -1, 50);
    addEnemy('1_4_e1', 0, 11.4, -122);
    addEnemy('1_4_e2', 0, 11.4, -146);

    addDeck(0, -124, 7.6, 102, 2, 2);
    pushRingLine(0, 3.2, -92, 0, 3.2, -156, 9);

    // Connected Lower Sanctuary Bridge + Sky Grind Rail 1 (-170..-272)
    addDeck(0, -221, 7.2, 102, 2, 9);
    addRail('1_4_rail1', [
      [0, 10.6, -170],
      [0, 15.5, -210],
      [0, 13.0, -242],
      [0, 10.2, -270],
    ]);
    pushRingLine(0, 16.5, -196, 0, 14.0, -250, 8);

    // Mid Sanctuary Plaza + Connected Lower Span + Aerial Homing Chain (-266..-438)
    addDeck(0, -352, 7.6, 172, 9, 14);
    checkpoints.push(new THREE.Vector3(0, 9.2, -276));
    addBoostPad('1_4_bp3', 0, 9.4, -296, 0, -1, 50);
    addSpring('1_4_sp2', 0, 11.8, -360, 0, 30, -18);
    addDashRing('1_4_dr1', 0, 20.5, -378, 0, 0.14, -1, 52);
    addEnemy('1_4_e_air1', 0, 19.0, -398);
    addEnemy('1_4_e_air2', 0, 20.0, -414);
    addEnemy('1_4_e_air3', 0, 21.0, -430);
    addRedRing(2, 0, 23.2, -414);

    // Segment 3: Floating Acropolis Climb (-438..-582)
    addDeck(0, -510, 7.6, 144, 14, 18);
    checkpoints.push(new THREE.Vector3(0, 14.2, -448));
    addBoostPad('1_4_bp4', 0, 14.8, -468, 0, -1, 50);
    addCrate('1_4_c1', 0, 16.2, -518);
    addEnemy('1_4_e3', 0, 18.2, -548);
    addSpring('1_4_sp3', 0, 18, -576, 0, 32, -16);

    // Lower Connecting Bridge + Mid Stepping Stone + Cloud Rail 2 (-578..-788)
    addDeck(0, -682, 7.2, 208, 12, 12);
    addDeck(0, -614, 7.2, 42, 24, 24);
    addSpring('1_4_sp4', 0, 24, -626, 0, 28, -18);
    addRail('1_4_rail2', [
      [0, 28.0, -644],
      [0, 30.5, -692],
      [0, 27.0, -740],
      [0, 23.0, -786],
    ]);
    addRedRing(3, 0, 32.5, -714);
    pushRingLine(0, 31.5, -678, 0, 28.0, -748, 9);

    // Segment 4: Dual-Tier Ancient Temple Ruins (-780..-964)
    addDeck(0, -872, 7.2, 184, 22, 22);
    checkpoints.push(new THREE.Vector3(0, 22.2, -792));
    addBoostPad('1_4_bp5', 0, 22, -812, 0, -1, 52);
    addRedRing(4, 0, 24.4, -880);
    addEnemy('1_4_e4', 0, 23.4, -914);

    addDeck(0, -872, 7.6, 180, 12, 12);
    pushRingLine(0, 13.2, -810, 0, 13.2, -930, 10);

    // Connected Bridge + Spring 5 -> 4-Guardian Sky Chain (-956..-1038)
    addDeck(0, -996, 7.2, 82, 12, 18);
    addSpring('1_4_sp5', 0, 22, -958, 0, 28, -18);
    addEnemy('1_4_e_air4', 0, 25, -978);
    addEnemy('1_4_e_air5', 0, 25, -994);
    addEnemy('1_4_e_air6', 0, 24, -1010);
    addEnemy('1_4_e_air7', 0, 23, -1026);

    // Final Sanctuary Spire Runway (-1034..-1276)
    addDeck(0, -1155, 8.0, 242, 18, 12);
    checkpoints.push(new THREE.Vector3(0, 18.2, -1046));
    addBoostPad('1_4_bp6', 0, 17.4, -1068, 0, -1, 54);
    addBoostPad('1_4_bp7', 0, 14.5, -1180, 0, -1, 54);
    addRedRing(5, 0, 16.5, -1160);
    pushRingLine(0, 16.2, -1120, 0, 13.2, -1248, 14);
    goalPos = new THREE.Vector3(0, 14.8, -1264);
  } else if (stageId === 'portal_1_5') {
    // -------- STAGE 1-5: ROOFTOP RUN · WIDE COHESIVE SPAGONIA (~1,510m) --------
    const wallPlasterMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.72 });
    const roofTileMat = new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.65 });

    for (let i = 0; i < 58; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const bx = side * (31 + (i % 3) * 12);
      const bz = -16 - i * 26;
      const h = 44 + (i % 4) * 14;
      const body = new THREE.Mesh(new THREE.BoxGeometry(14, h, 15), wallPlasterMat);
      body.position.set(bx, h * 0.5 - 26, bz);
      const spire = new THREE.Mesh(new THREE.ConeGeometry(9.5, 12, 4), roofTileMat);
      spire.rotation.y = Math.PI / 4;
      spire.position.set(bx, h - 20, bz);
      group.add(body, spire);
    }

    // Segment 1: Main Wide Terracotta Boulevard (+12..-102)
    addDeck(0, -35, 28, 94, 0, 0);
    addDeck(0, -90, 26, 26, 0, 12);
    addBoostPad('1_5_bp1', 0, 0, -4, 0, -1, 54);
    addBoostPad('1_5_bp2', 0, 0, -44, 0, -1, 56);
    pushRingLine(0, 1.2, -10, 0, 1.2, -58, 10);

    addCurvedRamp('1_5_ramp1', 0, 0, -68, 12, 11);
    addDashRing('1_5_dr1', 0, 14.5, -88, 0, 0.2, -1, 58);

    // Segment 2: Wide Sloped Rooftop Promenade (-102..-226)
    addDeck(0, -164, 28, 124, 12, 6);
    checkpoints.push(new THREE.Vector3(0, 12.2, -112));
    addBoostPad('1_5_bp3', 0, 11.2, -124, 0, -1, 56);
    addCrate('1_5_c1', -3, 9.2, -160);
    addCrate('1_5_c2', 0, 9.2, -160);
    addCrate('1_5_c3', 3, 9.2, -160);
    addEnemy('1_5_e1', -5, 8.2, -190);
    addEnemy('1_5_e2', 5, 7.6, -202);
    addRedRing(1, 0, 9.4, -172);

    // Segment 3: Lower Plaza Bridge + Clocktower Winding Grind Rail (-222..-354)
    addDeck(0, -288, 26, 132, 6, 22);
    addVerticalTower('1_5_clock', 0, 6, -278, 6.2, 22);
    addRail('1_5_rail1', [
      [0, 7.4, -224],
      [-10, 14.0, -254],
      [-11, 21.0, -284],
      [0, 28.5, -314],
      [0, 24.5, -350],
    ]);
    addRedRing(2, -11, 22.8, -284);
    pushRingLine(-8, 15.5, -254, 0, 29.8, -314, 8);

    // Segment 4: Upper Rooftop Sprint + Connected Viaduct (-346..-540)
    addDeck(0, -421, 28, 150, 22, 14);
    addDeck(0, -516, 26, 48, 14, 16);
    checkpoints.push(new THREE.Vector3(0, 22.0, -356));
    addBoostPad('1_5_bp4', 0, 21.0, -368, 0, -1, 56);
    addBoostPad('1_5_bp5', 0, 15.8, -462, 0, -1, 56);
    addSpring('1_5_sp1', 0, 14, -492, 0, 32, -20);
    addEnemy('1_5_e_air1', 0, 23, -512);
    addEnemy('1_5_e_air2', 0, 24, -528);

    // Segment 5: Cathedral Wide Ridge Deck (-536..-720)
    addDeck(0, -628, 30, 184, 16, 16);
    checkpoints.push(new THREE.Vector3(0, 16.2, -548));
    addBoostPad('1_5_bp6', 0, 16, -562, 0, -1, 56);
    addEnemy('1_5_e3', 0, 17.2, -624, 'shield_guardian');
    addCrate('1_5_c4', -3.5, 16, -660);
    addCrate('1_5_c5', 3.5, 16, -660);

    // Lower Belltower Arch Viaduct + Sky Grind Rail 2 (-706..-910)
    addDeck(0, -808, 26, 204, 16, 18);
    addBoostPad('1_5_bp6_low', 0, 17.0, -808, 0, -1, 58);
    addCurvedRamp('1_5_ramp2', 0, 16, -706, 12, 12);
    addDashRing('1_5_dr2', 0, 30, -728, 0, 0.16, -1, 58);
    addRail('1_5_rail2', [
      [0, 27.5, -746],
      [10, 28.0, -794],
      [-10, 24.0, -850],
      [0, 20.0, -908],
    ]);
    addRedRing(3, 10, 29.8, -794);

    // Segment 6: Spagonia Grand Viaduct (-904..-1126)
    addDeck(0, -1015, 30, 222, 18, 10);
    checkpoints.push(new THREE.Vector3(0, 18.2, -916));
    addBoostPad('1_5_bp7', 0, 17.2, -932, 0, -1, 56);
    addEnemy('1_5_e4', -5, 15.0, -996);
    addEnemy('1_5_e5', 5, 14.5, -1016);
    addRedRing(4, 0, 16.2, -1020);
    addBoostPad('1_5_bp8', 0, 11.4, -1086, 0, -1, 58);

    // Connected Bridge + Spring 2 -> 4-Badnik Rooftop Aerial Chain (-1120..-1204)
    addDeck(0, -1160, 26, 80, 10, 18);
    addSpring('1_5_sp2', 0, 10, -1120, 0, 34, -20);
    addEnemy('1_5_e_air3', 0, 22, -1140);
    addEnemy('1_5_e_air4', 0, 23, -1156);
    addEnemy('1_5_e_air5', 0, 24, -1172);
    addEnemy('1_5_e_air6', 0, 23, -1188);
    addRedRing(5, 0, 26.2, -1164);

    // Segment 7: Final Grand Belltower Terrace (-1196..-1520)
    addDeck(0, -1358, 32, 324, 18, 14);
    checkpoints.push(new THREE.Vector3(0, 18.2, -1208));
    checkpoints.push(new THREE.Vector3(0, 16.2, -1360));
    addBoostPad('1_5_bp9', 0, 17.6, -1230, 0, -1, 58);
    addBoostPad('1_5_bp10', -6, 15.8, -1368, 0, -1, 58);
    addBoostPad('1_5_bp10b', 6, 15.8, -1368, 0, -1, 58);
    addBoostPad('1_5_bp11', 0, 14.4, -1468, 0, -1, 56);
    pushRingLine(0, 18.5, -1250, 0, 15.5, -1485, 16);
    goalPos = new THREE.Vector3(0, 16.8, -1506);
  } else if (stageId === 'portal_1_6') {
    // -------- STAGE 1-6: CRISIS CITY FINALE (3D->2D HYBRID COHESIVE RUN, ~1,570m) --------
    const ruinMat = new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.85, metalness: 0.25 });
    const magmaGlowMat = new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.8 });

    const magmaPlane = new THREE.Mesh(new THREE.PlaneGeometry(580, 1840), magmaGlowMat);
    magmaPlane.rotation.x = -Math.PI / 2;
    magmaPlane.position.set(0, -34, -810);
    group.add(magmaPlane);

    // Wide flanked 3D ruins in 3D section (z > -630), strictly background (x < -10) in 2D section!
    for (let i = 0; i < 64; i++) {
      const bz = -14 - i * 25;
      const h = 48 + (i % 4) * 16;
      const in2dSection = bz <= -630;
      const side = in2dSection ? -1 : i % 2 === 0 ? -1 : 1;
      const bx = side * (in2dSection ? 17 + (i % 3) * 10 : 33 + (i % 3) * 12);
      const bldg = new THREE.Mesh(new THREE.BoxGeometry(13, h, 14), ruinMat);
      bldg.position.set(bx, h * 0.5 - 30, bz);
      bldg.rotation.z = side * (0.06 + (i % 3) * 0.04);
      group.add(bldg);
    }

    // PART 1 (3D): Wide Shattered Expressway (z: 12 .. -640)
    addDeck(0, -40, 30, 104, 0, 0);
    addDeck(0, -104, 26, 36, 0, 12);
    addBoostPad('1_6_bp1', 0, 0, -4, 0, -1, 56);
    addBoostPad('1_6_bp2', 0, 0, -52, 0, -1, 58);
    pushRingLine(0, 1.2, -10, 0, 1.2, -70, 10);

    addCurvedRamp('1_6_ramp1', 0, 0, -82, 12, 12);
    addDashRing('1_6_dr1', 0, 15, -104, 0, 0.16, -1, 60);
    addDeck(0, -176, 28, 120, 12, 8);
    checkpoints.push(new THREE.Vector3(0, 12.2, -124));
    addEnemy('1_6_e1', -5, 10.8, -176);
    addEnemy('1_6_e2', 5, 10.2, -190);
    addRedRing(1, 0, 12.4, -182);

    // Cohesive Fractured Underdeck + 3D Burning Highway Grind Rail (-234..-366)
    addDeck(0, -300, 26, 132, 8, 10);
    addBoostPad('1_6_bp2_low', 0, 9.0, -300, 0, -1, 56);
    addRail('1_6_rail_3d', [
      [0, 9.0, -234],
      [-9, 13.5, -276],
      [9, 14.5, -322],
      [0, 11.0, -364],
    ]);
    pushRingLine(-7, 14.5, -276, 7, 15.5, -322, 10);

    // 3D Shattered Overpass (-360..-524)
    addDeck(0, -442, 28, 164, 10, 14);
    checkpoints.push(new THREE.Vector3(0, 10.2, -372));
    addBoostPad('1_6_bp3', 0, 10.4, -386, 0, -1, 56);
    addEnemy('1_6_e3', 0, 13.2, -450, 'shield_guardian');
    addRedRing(2, 0, 15.5, -450);

    addDeck(0, -532, 24, 36, 14, 22);
    addCurvedRamp('1_6_ramp2', 0, 14, -512, 12, 12);
    addDashRing('1_6_dr2', 0, 28, -534, 0, 0.14, -1, 60);
    addDeck(0, -594, 24, 96, 22, 10);
    checkpoints.push(new THREE.Vector3(0, 21.8, -556));

    // PART 2 (2D MODE ENGAGED AT z <= -640): Cohesive 2D Side-View Skyscraper Run!
    addDeck(0, -700, 7.6, 120, 10, 10);
    checkpoints.push(new THREE.Vector3(0, 10.2, -650));
    addBoostPad('1_6_bp4', 0, 10, -666, 0, -1, 52);
    addCrate('1_6_c1', 0, 10, -710);
    addSpring('1_6_sp1', 0, 10, -754, 0, 34, -18);

    // Connected Lower Ruin Truss + 2D Grinding Rail 1 (-760..-892)
    addDeck(0, -826, 7.2, 132, 10, 15);
    addRail('1_6_rail_2d_1', [
      [0, 19.0, -770],
      [0, 24.0, -830],
      [0, 19.0, -868],
      [0, 16.0, -890],
    ]);
    addRedRing(3, 0, 26.2, -830);
    pushRingLine(0, 25.2, -806, 0, 20.5, -868, 8);

    // 2D Ruined Truss Deck -> Lower Safety Deck -> 3-Badnik Air Chain (-886..-1064)
    addDeck(0, -946, 7.6, 120, 15, 15);
    addDeck(0, -1034, 7.2, 62, 15, 18);
    checkpoints.push(new THREE.Vector3(0, 15.2, -896));
    addBoostPad('1_6_bp5', 0, 15, -922, 0, -1, 52);
    addSpring('1_6_sp2', 0, 15, -1000, 0, 30, -20);
    addEnemy('1_6_e_air1', 0, 23.0, -1020);
    addEnemy('1_6_e_air2', 0, 24.0, -1036);
    addEnemy('1_6_e_air3', 0, 25.0, -1052);
    addRedRing(4, 0, 27.2, -1036);

    // 2D Magma Viaduct (-1062..-1244)
    addDeck(0, -1153, 7.8, 182, 18, 12);
    checkpoints.push(new THREE.Vector3(0, 18.2, -1074));
    addBoostPad('1_6_bp6', 0, 17.5, -1096, 0, -1, 54);
    addEnemy('1_6_e4', 0, 16.2, -1156);
    addEnemy('1_6_e5', 0, 14.5, -1202);
    addSpring('1_6_sp3', 0, 12, -1238, 0, 32, -18);

    // Connected Lower Girder + 2D High Skyscraper Rail 2 (-1244..-1394)
    addDeck(0, -1318, 7.4, 148, 12, 16);
    addRail('1_6_rail_2d_2', [
      [0, 22.0, -1254],
      [0, 26.5, -1324],
      [0, 22.0, -1362],
      [0, 17.5, -1392],
    ]);
    addRedRing(5, 0, 28.5, -1324);

    // Final Collapse Skyscraper Runway (-1390..-1578)
    addDeck(0, -1484, 8.2, 188, 16, 16);
    checkpoints.push(new THREE.Vector3(0, 16.2, -1402));
    addBoostPad('1_6_bp7', 0, 16, -1426, 0, -1, 56);
    addBoostPad('1_6_bp8', 0, 16, -1518, 0, -1, 56);
    pushRingLine(0, 17.2, -1440, 0, 17.2, -1550, 12);
    goalPos = new THREE.Vector3(0, 18.8, -1566);
  } else if (stageId === 'portal_1_7') {
    // -------- STAGE 1-7: STARFALL CANYON · 3D (~1,520m) --------
    const mesaMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.9 });
    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0x2dd4bf,
      emissive: 0x0d9488,
      emissiveIntensity: 0.85,
      roughness: 0.18,
      metalness: 0.45,
    });
    const canyonFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(640, 1760),
      new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.95 })
    );
    canyonFloor.rotation.x = -Math.PI / 2;
    canyonFloor.position.set(0, -28, -760);
    group.add(canyonFloor);

    // Dramatic red-rock mesas & glowing turquoise starfall crystals lining the gorge
    for (let i = 0; i < 42; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const mz = -16 - i * 36;
      const mh = 34 + (i % 4) * 18;
      const mesa = new THREE.Mesh(
        new THREE.CylinderGeometry(12 + (i % 3) * 5, 22 + (i % 3) * 7, mh, 7),
        mesaMat
      );
      mesa.position.set(side * (44 + (i % 3) * 18), mh * 0.5 - 28, mz);
      group.add(mesa);

      if (i % 3 === 0) {
        const spire = new THREE.Mesh(new THREE.OctahedronGeometry(4.2 + (i % 2) * 2.1, 0), crystalMat);
        spire.position.set(side * 29, 8 + (i % 3) * 5, mz - 10);
        spire.scale.set(0.8, 2.2, 0.8);
        spire.rotation.z = side * -0.22;
        group.add(spire);
        animatedObjects.push({ mesh: spire, kind: 'bubble', baseY: 5 + (i % 3) * 3, phase: i * 0.7 });
      }
    }

    // Segment 1: Wide Sunset Gorge Entrance (+12..-120)
    addDeck(0, -54, 30, 132, 0, 4);
    addBoostPad('1_7_bp1', 0, 0.2, -6, 0, -1, 56);
    addBoostPad('1_7_bp2', -6, 1.8, -56, 0, -1, 58);
    addBoostPad('1_7_bp2b', 6, 1.8, -56, 0, -1, 58);
    pushRingLine(0, 2.0, -14, 0, 4.2, -96, 12);

    // Segment 2: Curved Canyon Launch + High Plateau (-112..-278)
    addDeck(0, -138, 26, 56, 4, 16);
    addCurvedRamp('1_7_ramp1', 0, 4, -108, 12, 12);
    addDashRing('1_7_dr1', 0, 18, -132, 0, 0.14, -1, 60);
    addRedRing(1, 0, 20.5, -140);

    addDeck(0, -220, 30, 118, 16, 16);
    checkpoints.push(new THREE.Vector3(0, 16.2, -170));
    addBoostPad('1_7_bp3', 0, 16, -184, 0, -1, 58);
    addEnemy('1_7_e1', -5, 17.2, -222);
    addEnemy('1_7_e2', 5, 17.2, -240);
    addCrate('1_7_c1', -3, 16, -206);
    addCrate('1_7_c2', 0, 16, -206);
    addCrate('1_7_c3', 3, 16, -206);

    // Segment 3: Twin Split Starfall Rails Over Red Ravine (-274..-456)
    addDeck(0, -365, 24, 182, 16, 10);
    addBoostPad('1_7_bp3_low', 0, 13.0, -364, 0, -1, 58);
    addRail('1_7_rail_l', [
      [-6, 17.4, -274],
      [-11, 21.5, -326],
      [-10, 19.0, -398],
      [-5, 12.2, -454],
    ]);
    addRail('1_7_rail_r', [
      [6, 17.4, -274],
      [11, 21.5, -326],
      [10, 19.0, -398],
      [5, 12.2, -454],
    ]);
    pushRingLine(-10.5, 22.5, -326, -10, 20.0, -396, 8);
    pushRingLine(10.5, 22.5, -326, 10, 20.0, -396, 8);
    addRedRing(2, 11, 23.0, -342);

    // Segment 4: Crystal Archway Terrace & Guardian Duel (-450..-650)
    addDeck(0, -550, 32, 200, 10, 18);
    checkpoints.push(new THREE.Vector3(0, 10.2, -464));
    addBoostPad('1_7_bp4', 0, 11.4, -482, 0, -1, 56);
    addEnemy('1_7_e3', 0, 15.2, -554, 'shield_guardian');
    addBoostPad('1_7_bp5', 0, 16.4, -606, 0, -1, 60);

    // Segment 5: Aerial Spring & Homing Badnik Bridge (-644..-780)
    addDeck(0, -712, 26, 136, 18, 22);
    addSpring('1_7_sp1', 0, 18, -648, 0, 36, -24);
    addDashRing('1_7_dr2', 0, 29, -672, 0, 0.12, -1, 62);
    addEnemy('1_7_e_air1', 0, 28.5, -700);
    addEnemy('1_7_e_air2', 0, 28.5, -718);
    addEnemy('1_7_e_air3', 0, 27.5, -736);
    addRedRing(3, 0, 31.5, -718);

    // Segment 6: Vertical Sandstone Pillar & High Express (-774..-1020)
    addDeck(0, -897, 30, 246, 22, 12);
    checkpoints.push(new THREE.Vector3(0, 22.2, -786));
    addVerticalTower('1_7_tower1', 0, 20, -836, 6.2, 20);
    addRail('1_7_rail_bypass', [
      [8, 21.2, -818],
      [11, 30.0, -836],
      [5, 40.5, -854],
      [0, 40.8, -870],
    ]);
    addDeck(0, -942, 20, 148, 40, 24);
    addBoostPad('1_7_bp6', 0, 38.2, -888, 0, -1, 60);
    addRedRing(4, 0, 33.8, -948);
    pushRingLine(0, 34.5, -908, 0, 25.5, -1006, 12);

    // Segment 7: Winding Starfall Rail Descent (-1014..-1240)
    addDeck(0, -1127, 28, 226, 24, 14);
    checkpoints.push(new THREE.Vector3(0, 23.8, -1026));
    addBoostPad('1_7_bp7', 0, 22.8, -1042, 0, -1, 58);
    addRail('1_7_rail_finale', [
      [0, 25.0, -1056],
      [-9, 24.5, -1104],
      [9, 21.0, -1158],
      [-6, 17.5, -1202],
      [0, 15.5, -1236],
    ]);
    addRedRing(5, 9, 23.2, -1158);

    // Segment 8: Final Sunset Sprint to Goal Ring (-1232..-1538)
    addDeck(0, -1385, 32, 306, 14, 10);
    checkpoints.push(new THREE.Vector3(0, 14.2, -1246));
    addBoostPad('1_7_bp8', -6, 13.4, -1272, 0, -1, 60);
    addBoostPad('1_7_bp8b', 6, 13.4, -1272, 0, -1, 60);
    addBoostPad('1_7_bp9', 0, 11.4, -1392, 0, -1, 62);
    addEnemy('1_7_e4', 0, 12.2, -1440, 'shield_guardian');
    pushRingLine(0, 14.8, -1290, 0, 11.4, -1488, 16);
    goalPos = new THREE.Vector3(0, 12.8, -1520);
  } else if (stageId === 'portal_1_8') {
    // -------- STAGE 1-8: HYPER CITADEL · HYBRID 3D → 2D (~1,640m) --------
    const citadelPillarMat = new THREE.MeshStandardMaterial({
      color: 0x1e1b4b,
      emissive: 0x4c1d95,
      emissiveIntensity: 0.35,
      metalness: 0.78,
      roughness: 0.28,
    });
    const energyCoreMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x6366f1,
      emissiveIntensity: 1.0,
      roughness: 0.15,
      metalness: 0.5,
    });

    const orbitalGrid = new THREE.GridHelper(2000, 120, 0xa78bfa, 0x1e1b4b);
    orbitalGrid.position.set(0, -40, -840);
    group.add(orbitalGrid);

    for (let i = 0; i < 48; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const pz = -18 - i * 35;
      const colH = 72 + (i % 5) * 24;
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(10, colH, 10), citadelPillarMat);
      pillar.position.set(side * (34 + (i % 3) * 14), colH * 0.5 - 38, pz);
      group.add(pillar);

      if (i % 4 === 0) {
        const ringArch = new THREE.Mesh(new THREE.TorusGeometry(28, 0.9, 8, 32), energyCoreMat);
        ringArch.position.set(0, 16 + (i % 3) * 6, pz);
        group.add(ringArch);
      }
    }

    // PART 1 (3D): Orbital Citadel Causeway (z: 12 .. -760)
    addDeck(0, -64, 32, 152, 0, 8);
    addBoostPad('1_8_bp1', 0, 0.2, -6, 0, -1, 58);
    addBoostPad('1_8_bp2', -6, 3.0, -58, 0, -1, 60);
    addBoostPad('1_8_bp2b', 6, 3.0, -58, 0, -1, 60);
    pushRingLine(0, 2.2, -16, 0, 7.6, -112, 12);

    // 3D Curved Launch + Upper Citadel Skydeck (-128..-292)
    addDeck(0, -158, 28, 60, 8, 20);
    addCurvedRamp('1_8_ramp1', 0, 8, -126, 12, 12);
    addDashRing('1_8_dr1', 0, 22, -150, 0, 0.16, -1, 62);
    addRedRing(1, 0, 24.5, -158);

    addDeck(0, -242, 30, 114, 20, 18);
    checkpoints.push(new THREE.Vector3(0, 20.2, -196));
    addEnemy('1_8_e1', -6, 20.5, -238);
    addEnemy('1_8_e2', 6, 20.2, -256);
    addBoostPad('1_8_bp3', 0, 19.2, -278, 0, -1, 60);

    // 3D Double Orbital Rail Gap (-296..-476)
    addDeck(0, -386, 26, 180, 18, 14);
    addRail('1_8_rail_3d_l', [
      [-6, 19.2, -296],
      [-11, 24.0, -346],
      [-10, 22.0, -420],
      [-4, 15.8, -474],
    ]);
    addRail('1_8_rail_3d_r', [
      [6, 19.2, -296],
      [11, 24.0, -346],
      [10, 22.0, -420],
      [4, 15.8, -474],
    ]);
    addRedRing(2, -11, 26.2, -356);

    // 3D Reactor Tower Climb (-472..-760)
    addDeck(0, -616, 30, 288, 14, 20);
    checkpoints.push(new THREE.Vector3(0, 14.2, -486));
    addVerticalTower('1_8_tower1', 0, 15, -540, 6.4, 22);
    addRail('1_8_rail_bypass', [
      [-8, 16.5, -522],
      [-12, 27.0, -540],
      [-5, 38.5, -558],
      [0, 38.8, -576],
    ]);
    addDeck(0, -640, 20, 128, 38, 22);
    addBoostPad('1_8_bp4', 0, 36.2, -592, 0, -1, 62);
    addEnemy('1_8_e3', 0, 21.0, -708, 'shield_guardian');

    // PART 2 (2D MODE ENGAGED AT z <= -760): Side-Scrolling Orbital Escape!
    addDeck(0, -840, 8.2, 164, 20, 16);
    checkpoints.push(new THREE.Vector3(0, 20.2, -772));
    addBoostPad('1_8_bp5', 0, 19.2, -792, 0, -1, 56);
    addCrate('1_8_c1', 0, 18.2, -846);
    addSpring('1_8_sp1', 0, 16.2, -914, 0, 35, -20);

    // 2D High Skyrail + Safety Walkway (-918..-1090)
    addDeck(0, -1004, 7.6, 172, 16, 20);
    addRail('1_8_rail_2d_1', [
      [0, 25.0, -928],
      [0, 29.5, -1002],
      [0, 24.5, -1052],
      [0, 21.5, -1088],
    ]);
    addRedRing(3, 0, 31.8, -1002);
    pushRingLine(0, 30.2, -966, 0, 25.5, -1052, 9);

    // 2D Homing Chain Over Core Chasm (-1086..-1254)
    addDeck(0, -1170, 7.8, 168, 20, 18);
    checkpoints.push(new THREE.Vector3(0, 20.2, -1096));
    addSpring('1_8_sp2', 0, 19.8, -1122, 0, 32, -20);
    addEnemy('1_8_e_air1', 0, 28.0, -1152);
    addEnemy('1_8_e_air2', 0, 29.0, -1172);
    addEnemy('1_8_e_air3', 0, 29.5, -1192);
    addEnemy('1_8_e_air4', 0, 28.0, -1212);
    addRedRing(4, 0, 31.5, -1182);

    // 2D Final Ascent Rail (-1250..-1438)
    addDeck(0, -1344, 7.8, 188, 18, 22);
    checkpoints.push(new THREE.Vector3(0, 18.2, -1262));
    addBoostPad('1_8_bp6', 0, 18.6, -1282, 0, -1, 58);
    addSpring('1_8_sp3', 0, 19.8, -1312, 0, 32, -18);
    addRail('1_8_rail_2d_2', [
      [0, 27.5, -1324],
      [0, 31.0, -1382],
      [0, 26.5, -1418],
      [0, 23.0, -1436],
    ]);
    addRedRing(5, 0, 33.2, -1382);

    // 2D Grand Orbital Finish Runway (-1434..-1656)
    addDeck(0, -1545, 8.6, 222, 22, 22);
    checkpoints.push(new THREE.Vector3(0, 22.2, -1448));
    addBoostPad('1_8_bp7', 0, 22, -1468, 0, -1, 60);
    addBoostPad('1_8_bp8', 0, 22, -1560, 0, -1, 62);
    pushRingLine(0, 23.2, -1484, 0, 23.2, -1616, 14);
    goalPos = new THREE.Vector3(0, 24.8, -1638);
  } else if (stageId === RESCUE_STAGE_META.id) {
    // -------- STORY STAGE: CYBER PRISON — RESCUE TAILS (~680m high-speed 3D dash) --------
    // Segment 1: Breach Highway
    addDeck(0, -68, 22, 168, 0, 2);
    addBoostPad('rescue_bp1', 0, 0.1, -18, 0, -1, 58);
    addBoostPad('rescue_bp2', -4.5, 0.7, -72, 0, -1, 60);
    addBoostPad('rescue_bp2b', 4.5, 0.7, -72, 0, -1, 60);
    pushRingLine(0, 1.3, -26, 0, 2.4, -124, 12);
    addEnemy('rescue_e1', -4.5, 1.8, -110);
    addEnemy('rescue_e2', 4.5, 1.8, -124);

    // Segment 2: Ascending Cyber Jump + Twin Grind Rail Over Digital Abyss
    addCurvedRamp('rescue_ramp1', 0, 2.0, -142, 11, 10);
    addDeck(0, -238, 20, 178, 2, 10);
    addSpring('rescue_sp1', 0, 2.2, -158, 0, 34, -22);
    addDashRing('rescue_dr1', 0, 16.5, -182, 0, 0.1, -1, 58);
    addRail('rescue_rail1', [
      [0, 14.5, -198],
      [-6.5, 16.5, -236],
      [6.5, 15.5, -274],
      [0, 13.0, -310],
    ]);
    pushRingLine(-5, 17.5, -230, 5, 16.5, -274, 9);
    addRedRing(0, -6.5, 19.0, -236);

    // Segment 3: Mid-Core Firewall Plaza (Checkpoint + Shield Guardian)
    addDeck(0, -388, 28, 160, 10, 14);
    checkpoints.push(new THREE.Vector3(0, 10.6, -322));
    addBoostPad('rescue_bp3', 0, 10.8, -340, 0, -1, 58);
    addEnemy('rescue_e3', 0, 12.6, -396, 'shield_guardian');
    addEnemy('rescue_e4', -6.5, 12.8, -414);
    addEnemy('rescue_e5', 6.5, 12.8, -414);
    addRedRing(1, 0, 15.0, -400);

    // Segment 4: Final Prison Causeway — Straight toward Tails' Digital Cell!
    addDeck(0, -566, 30, 212, 14, 16);
    checkpoints.push(new THREE.Vector3(0, 14.5, -472));
    addBoostPad('rescue_bp4', 0, 14.6, -490, 0, -1, 62);
    addBoostPad('rescue_bp5', -5, 15.2, -552, 0, -1, 62);
    addBoostPad('rescue_bp5b', 5, 15.2, -552, 0, -1, 62);
    addDashRing('rescue_dr2', 0, 18.0, -594, 0, 0.04, -1, 60);
    pushRingLine(0, 16.0, -502, 0, 17.4, -622, 14);
    addRedRing(2, 0, 19.2, -578);

    // Final Rescue Sanctuary Platform around Goal (wide & deep so boosting/jumping never overshoots)
    addDeck(0, -696, 48, 128, 16, 16);
    goalPos = new THREE.Vector3(0, 18.0, -666);

    // Iconic 3D Tails trapped inside glowing Digital Prison Cube at Goal!
    const prisonGroup = new THREE.Group();
    prisonGroup.position.set(0, 16.05, -666);

    const prisonBase = new THREE.Mesh(
      new THREE.CylinderGeometry(5.6, 6.2, 0.35, 32),
      new THREE.MeshBasicMaterial({
        color: 0xec4899,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    prisonBase.position.y = 0.12;
    prisonGroup.add(prisonBase);

    const tailsPrisoner = createTailsModel(textures);
    tailsPrisoner.scale.setScalar(1.18);
    tailsPrisoner.position.set(0, 0.3, 0);
    prisonGroup.add(tailsPrisoner);
    rescueTailsMesh = tailsPrisoner;

    const cageOuter = new THREE.Mesh(
      new THREE.TorusGeometry(4.6, 0.22, 12, 48),
      new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    cageOuter.position.y = 2.0;
    prisonGroup.add(cageOuter);
    rescueCageOuter = cageOuter;

    const cageInner = new THREE.Mesh(
      new THREE.TorusGeometry(3.4, 0.16, 10, 40),
      new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    cageInner.position.y = 2.0;
    cageInner.rotation.x = Math.PI * 0.35;
    prisonGroup.add(cageInner);
    rescueCageInner = cageInner;

    const prismShell = new THREE.Mesh(
      new THREE.IcosahedronGeometry(3.1, 1),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        wireframe: true,
        transparent: true,
        opacity: 0.5,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    prismShell.position.y = 2.0;
    prisonGroup.add(prismShell);

    const beaconPillar = new THREE.Mesh(
      new THREE.CylinderGeometry(1.9, 2.8, 56, 20, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.14,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    beaconPillar.position.y = 28;
    prisonGroup.add(beaconPillar);

    group.add(prisonGroup);
  }

  // ---- Sonic Frontiers Architectural & Atmospheric Stage Dressing ----
  if (stageId === 'portal_1_1') {
    addFrontiersGreenHillScenery(group, sideTex!, compactMode);
  } else if (stageId === 'portal_1_3') {
    addFrontiersEternalHighwayScenery(group, compactMode);
  } else if (stageId === 'portal_1_4') {
    addFrontiersSkySanctuaryScenery(group, compactMode);
  } else if (stageId === 'portal_1_2') {
    addFrontiersSkyMegastructures(group, {
      blockColor: 0x3b1d66,
      blockEmissive: 0xd946ef,
      ribbonColor: 0xa855f7,
      ribbonEmissive: 0x22d3ee,
      lengthZ: 1500,
      compactMode,
      seed: 222,
    });
  } else if (stageId === 'portal_1_5') {
    addFrontiersSkyMegastructures(group, {
      blockColor: 0x9a4d34,
      blockEmissive: 0xf97316,
      ribbonColor: 0xfde68a,
      ribbonEmissive: 0xf59e0b,
      lengthZ: 1620,
      compactMode,
      seed: 555,
    });
  } else if (stageId === 'portal_1_6') {
    addFrontiersSkyMegastructures(group, {
      blockColor: 0x4b1d24,
      blockEmissive: 0xef4444,
      ribbonColor: 0xfca5a5,
      ribbonEmissive: 0xf97316,
      lengthZ: 1700,
      compactMode,
      seed: 666,
    });
  } else if (stageId === 'portal_1_7') {
    addFrontiersSkyMegastructures(group, {
      blockColor: 0x7c3f58,
      blockEmissive: 0x2dd4bf,
      ribbonColor: 0xfed7aa,
      ribbonEmissive: 0x14b8a6,
      lengthZ: 1700,
      compactMode,
      seed: 777,
    });
  } else {
    addFrontiersSkyMegastructures(group, {
      blockColor: 0x1e295b,
      blockEmissive: 0x818cf8,
      ribbonColor: 0xc4b5fd,
      ribbonEmissive: 0x38bdf8,
      lengthZ: 1800,
      compactMode,
      seed: 888,
    });
  }

  // Iconic Golden Goal Ring Monument
  const goalGroup = new THREE.Group();
  goalGroup.position.copy(goalPos);
  const goalOuter = new THREE.Mesh(
    new THREE.TorusGeometry(3.5, 0.38, 14, 36),
    new THREE.MeshStandardMaterial({
      color: 0xffd700,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.9,
      metalness: 0.85,
      roughness: 0.18,
    })
  );
  const goalInner = new THREE.Mesh(new THREE.TorusGeometry(2.65, 0.16, 10, 32), neonTrimMat);
  const goalField = new THREE.Mesh(
    new THREE.CircleGeometry(2.55, 28),
    new THREE.MeshBasicMaterial({
      color: meta.accentHex,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
    })
  );
  goalGroup.add(goalOuter, goalInner, goalField);
  group.add(goalGroup);

  // Instanced Rings Mesh
  const ringGeom = new THREE.TorusGeometry(0.65, 0.16, 10, 20);
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xffd700,
    emissive: 0xdd8800,
    emissiveIntensity: 0.45,
    metalness: 0.9,
    roughness: 0.2,
  });
  const ringInstancedMesh = new THREE.InstancedMesh(ringGeom, ringMat, Math.max(1, rings.length));
  ringInstancedMesh.frustumCulled = false;
  group.add(ringInstancedMesh);

  const is2DAt = (z: number): { active: boolean; laneX: number } => {
    if (!meta.zones2D) return { active: false, laneX: 0 };
    for (let i = 0; i < meta.zones2D.length; i++) {
      const zone = meta.zones2D[i];
      if (z <= zone.zMax && z >= zone.zMin) {
        return { active: true, laneX: zone.laneX };
      }
    }
    return { active: false, laneX: 0 };
  };

  // Analytical Cyber Platform Floor Sampler (supports overlapping tiers + slopes + void gaps + anti-tunneling prevY)
  const floorHeightAt = (x: number, z: number, curY?: number, prevY?: number): number => {
    let bestY = -80;
    const topLimit = curY === undefined ? undefined : Math.max(curY, prevY ?? curY) + 3.0;
    for (let i = 0; i < decks.length; i++) {
      const d = decks[i];
      if (Math.abs(x - d.x) <= d.halfX + 0.36 && Math.abs(z - d.z) <= d.halfZ + 0.36) {
        const t = THREE.MathUtils.clamp((d.z + d.halfZ - z) / (d.halfZ * 2), 0, 1);
        const surfY = THREE.MathUtils.lerp(d.yBack, d.yFront, t);
        if (topLimit === undefined || surfY <= topLimit) {
          if (surfY > bestY) bestY = surfY;
        }
      }
    }
    return bestY;
  };

  const floorNormalAt = (x: number, z: number, target = new THREE.Vector3()): THREE.Vector3 => {
    for (let i = 0; i < decks.length; i++) {
      const d = decks[i];
      if (Math.abs(x - d.x) <= d.halfX + 0.15 && Math.abs(z - d.z) <= d.halfZ + 0.15) {
        const dy = d.yFront - d.yBack;
        if (Math.abs(dy) > 0.05) {
          const slope = dy / (d.halfZ * 2);
          return target.set(0, 1, slope).normalize();
        }
      }
    }
    return target.set(0, 1, 0);
  };

  const dummyRing = new THREE.Object3D();
  const updateVisuals = (time: number, dt: number) => {
    for (let i = 0; i < rings.length; i++) {
      const r = rings[i];
      if (r.collected) {
        dummyRing.position.set(0, -500, 0);
        dummyRing.scale.setScalar(0.001);
      } else {
        dummyRing.position.set(r.position.x, r.baseY + Math.sin(time * 3.5 + i) * 0.16, r.position.z);
        dummyRing.rotation.set(0, time * 2.8 + i * 0.3, 0);
        dummyRing.scale.setScalar(1);
      }
      dummyRing.updateMatrix();
      ringInstancedMesh.setMatrixAt(i, dummyRing.matrix);
    }
    ringInstancedMesh.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < redRings.length; i++) {
      const rr = redRings[i];
      if (rr.collected) continue;
      rr.mesh.rotation.y += dt * 2.4;
      rr.mesh.position.y = rr.baseY + Math.sin(time * 3 + i) * 0.25;
    }

    goalOuter.rotation.z += dt * 1.4;
    goalInner.rotation.z -= dt * 2.2;
    if (rescueCageOuter) {
      rescueCageOuter.rotation.y += dt * 1.65;
      rescueCageOuter.rotation.x += dt * 0.8;
    }
    if (rescueCageInner) {
      rescueCageInner.rotation.z -= dt * 2.1;
      rescueCageInner.rotation.y += dt * 1.1;
    }
    if (rescueTailsMesh) {
      rescueTailsMesh.position.y = 0.35 + Math.sin(time * 2.8) * 0.22;
      rescueTailsMesh.rotation.y = Math.sin(time * 1.2) * 0.35;
      const tailsPart = rescueTailsMesh.getObjectByName('twinTails');
      if (tailsPart) tailsPart.rotation.z = Math.sin(time * 7.5) * 0.34;
    }

    for (let i = 0; i < animatedObjects.length; i++) {
      const ao = animatedObjects[i];
      if (ao.kind === 'palm') {
        ao.mesh.rotation.z = Math.sin(time * 1.8 + ao.phase) * 0.07;
      } else if (ao.kind === 'bubble') {
        ao.mesh.position.y = ao.baseY + ((time * 4.5 + ao.phase * 5) % 24);
      }
    }

    for (const sp of springs) {
      if (sp.cooldown > 0) sp.cooldown = Math.max(0, sp.cooldown - dt);
      const pad = sp.mesh.getObjectByName('springPad');
      if (pad) {
        pad.position.y = sp.cooldown > 0 ? 0.62 + Math.sin((sp.cooldown / 0.35) * Math.PI) * 0.55 : 0.62;
      }
    }
    for (const dr of dashRings) {
      if (dr.cooldown > 0) dr.cooldown -= dt;
      dr.mesh.rotation.z += dt * 2.4;
    }
    for (const bp of boostPads) {
      if (bp.cooldown > 0) bp.cooldown -= dt;
    }
  };

  const dispose = () => {
    scene.remove(group);
    group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.geometry?.dispose();
        if (Array.isArray(m.material)) {
          m.material.forEach((mat) => mat.dispose());
        } else {
          m.material?.dispose();
        }
      }
    });
    disposableTextures.forEach((t) => t.dispose());
  };

  return {
    meta,
    group,
    startPos: new THREE.Vector3(0, 0.2, 6),
    startYaw: Math.PI,
    checkpoints,
    goalPos,
    verticalSurfaces,
    solidColliders,
    dynamicProps,
    grindRails,
    springs,
    dashRings,
    boostPads,
    enemies,
    rings,
    ringInstancedMesh,
    redRings,
    is2DAt,
    floorHeightAt,
    floorNormalAt,
    updateVisuals,
    dispose,
  };
}

/**
 * Builds a complete, standalone Classic Stage 1-1 ("Green Hill · 3D") valley
 * backdrop with authentic emerald/dirt checkered decks, layered amber-earth
 * checkerboard cliffs, floating palm islands, totem arches, vertical loops,
 * golden rings, and sunlit horizon for the Ending Cutscene & Comic Epilogue.
 */
export function buildClassicGreenHillBackdropGroup(compactMode: boolean): {
  group: THREE.Group;
  dispose: () => void;
} {
  const group = new THREE.Group();
  const texSize = compactMode ? 512 : 1024;
  const topTex = createGreenHillTopTexture(texSize);
  const sideTex = createGreenHillEarthTexture(texSize);
  const disposableTextures: THREE.Texture[] = [topTex, sideTex];

  const makeTopMat = (repX: number, repZ: number) => {
    const t = topTex.clone();
    t.needsUpdate = true;
    t.repeat.set(repX, repZ);
    disposableTextures.push(t);
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.78, metalness: 0.05 });
  };
  const makeSideMat = (repZ: number) => {
    const t = sideTex.clone();
    t.needsUpdate = true;
    t.repeat.set(repZ, 1);
    disposableTextures.push(t);
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, metalness: 0.05 });
  };

  const addClassicDeck = (x: number, zCenter: number, w: number, len: number, y: number, thickness = 6.5) => {
    const topMat = makeTopMat(Math.max(1, Math.round(w / 14)), Math.max(1, Math.round(len / 12)));
    const sideMat = makeSideMat(Math.max(1, Math.round(len / 10)));
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, thickness, len),
      [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]
    );
    mesh.position.set(x, y - thickness * 0.5, zCenter);
    group.add(mesh);
  };

  // Classic 1-1 emerald valley runway & elevated island plateaus over the turquoise sea
  addClassicDeck(0, -140, 32, 340, 4.0, 8.0);
  addClassicDeck(0, -430, 30, 260, 12.0, 10.0);
  addClassicDeck(0, -720, 34, 320, 8.5, 9.0);
  addClassicDeck(-52, -260, 22, 110, 14.0, 12.0);
  addClassicDeck(54, -520, 24, 130, 18.0, 12.0);

  // Totem arches & palm trees directly framing the classic Green Hill path
  const palmTrunkMat = new THREE.MeshStandardMaterial({ color: 0x8b4513, roughness: 0.88 });
  const palmLeafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.65, side: THREE.DoubleSide });
  const totemRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.6 });
  const totemGoldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.55 });

  for (const [tz, ty] of [
    [-40, 4.0],
    [-325, 12.0],
    [-610, 8.5],
  ] as Array<[number, number]>) {
    const g = new THREE.Group();
    g.position.set(0, ty, tz);
    for (const tx of [-14.5, 14.5]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.35, 14.0, 10), palmTrunkMat);
      post.position.set(tx, 7.0, 0);
      const b1 = new THREE.Mesh(new THREE.CylinderGeometry(1.34, 1.34, 1.7, 10), totemRedMat);
      b1.position.set(tx, 5.2, 0);
      const b2 = new THREE.Mesh(new THREE.CylinderGeometry(1.34, 1.34, 1.5, 10), totemGoldMat);
      b2.position.set(tx, 9.8, 0);
      g.add(post, b1, b2);
    }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(33, 2.0, 2.6), totemRedMat);
    lintel.position.set(0, 13.8, 0);
    g.add(lintel);
    group.add(g);
  }

  for (const [px, py, pz, sc] of [
    [-13.5, 4.0, -18, 1.15],
    [13.5, 4.0, -64, 1.2],
    [-13.2, 4.0, -195, 1.1],
    [13.0, 12.0, -355, 1.25],
    [-13.0, 12.0, -490, 1.15],
    [14.0, 8.5, -660, 1.22],
  ] as Array<[number, number, number, number]>) {
    const palm = new THREE.Group();
    palm.position.set(px, py, pz);
    palm.scale.setScalar(sc);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.52, 8.4, 8), palmTrunkMat);
    trunk.position.y = 4.2;
    trunk.rotation.z = (px > 0 ? -1 : 1) * 0.08;
    palm.add(trunk);
    const crown = new THREE.Group();
    crown.position.set((px > 0 ? -1 : 1) * 0.35, 8.2, 0);
    for (let f = 0; f < 6; f++) {
      const a = (f / 6) * Math.PI * 2;
      const frond = new THREE.Mesh(new THREE.ConeGeometry(0.75, 4.4, 5), palmLeafMat);
      frond.position.set(Math.cos(a) * 1.55, -0.35, Math.sin(a) * 1.55);
      frond.rotation.z = -Math.PI * 0.42;
      frond.rotation.y = -a;
      crown.add(frond);
    }
    palm.add(crown);
    group.add(palm);
  }

  // Iconic giant Green Hill vertical checkerboard loop-de-loops over the central valley
  const loopTex = sideTex.clone();
  loopTex.needsUpdate = true;
  loopTex.repeat.set(8, 1);
  disposableTextures.push(loopTex);
  const loopMat = new THREE.MeshStandardMaterial({ map: loopTex, roughness: 0.72, metalness: 0.06 });
  for (const [lx, ly, lz, lr, rotY] of [
    [0, 24, -145, 22, 0.14],
    [4, 30, -395, 25, -0.18],
    [-4, 28, -685, 24, 0.12],
  ] as Array<[number, number, number, number, number]>) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(lr, 3.2, 12, 40), loopMat);
    loop.position.set(lx, ly, lz);
    loop.rotation.y = rotY;
    group.add(loop);
  }

  // Sparkling golden rings along the Green Hill flight line
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.85,
    roughness: 0.18,
    metalness: 0.85,
  });
  const ringGeo = new THREE.TorusGeometry(1.1, 0.22, 10, 20);
  for (let i = 0; i < 18; i++) {
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.set(Math.sin(i * 0.55) * 6, 18 + Math.sin(i * 0.45) * 6, -45 - i * 38);
    group.add(ring);
  }

  // Scenic Green Hill checkerboard mountain cones framing the far valley flanks
  const peakMat = new THREE.MeshStandardMaterial({ map: sideTex, roughness: 0.85 });
  for (let i = 0; i < 20; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const pk = new THREE.Mesh(new THREE.ConeGeometry(28 + (i % 3) * 10, 46 + (i % 4) * 14, 6), peakMat);
    pk.position.set(side * (72 + (i % 3) * 22), -4, -30 - i * 44);
    group.add(pk);
  }

  // Reuse full Frontiers Green Hill 1-1 scenery (floating palm islands, tiered cliffs, flowers, golden structures)
  addFrontiersGreenHillScenery(group, sideTex, compactMode);

  // Warm golden dawn horizon sun behind the Classic Green Hill valley
  const sunDisk = new THREE.Mesh(
    new THREE.CircleGeometry(42, 32),
    new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.9, fog: false })
  );
  sunDisk.position.set(20, 74, -880);
  group.add(sunDisk);

  const dispose = () => {
    group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.geometry?.dispose();
        if (Array.isArray(m.material)) {
          m.material.forEach((mat) => mat.dispose());
        } else {
          m.material?.dispose();
        }
      }
    });
    disposableTextures.forEach((t) => t.dispose());
  };

  return { group, dispose };
}

