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
import { createEnemyModel } from './characters';
import { RingInstanceData } from './world';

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
    fogHex: 0x265c8a,
    fogDensity: 0.0012,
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
    fogHex: 0x140b2c,
    fogDensity: 0.0018,
    showOcean: false,
    nextStageId: 'portal_1_3',
  },
  {
    id: 'portal_1_3',
    code: '1-3',
    title: 'Speed Highway · 3D',
    subtitle: '3D Мегаполис · Двухуровневая магистраль, небоскрёбы и воздушные цепочки',
    projection: '3d',
    sRankTime: 59,
    sRankMinRedRings: 3,
    aRankTime: 85,
    bRankTime: 118,
    accentHex: 0xfbbf24,
    fogHex: 0x070d20,
    fogDensity: 0.0016,
    showOcean: false,
    nextStageId: 'portal_1_4',
  },
  {
    id: 'portal_1_4',
    code: '1-4',
    title: 'Sky Sanctuary · 2D',
    subtitle: '2D Классика · Долгий путь сквозь облачные храмы, пружины и верхние ярусы',
    projection: '2d',
    zones2D: [{ zMax: 40, zMin: -1380, laneX: 0 }],
    sRankTime: 54,
    sRankMinRedRings: 3,
    aRankTime: 78,
    bRankTime: 108,
    accentHex: 0x38bdf8,
    fogHex: 0x1e3f66,
    fogDensity: 0.001,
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
    nextStageId: null,
  },
];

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
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGreenHillTopTexture(): THREE.CanvasTexture {
  return makeCanvasTex(1024, (ctx, s) => {
    ctx.fillStyle = '#1ca644';
    ctx.fillRect(0, 0, s, s);
    const cell = s / 8;
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? '#24bd4f' : '#18963c';
        ctx.fillRect(x * cell, y * cell, cell, cell);
      }
    }
    // High-res grass blade detail & clover highlights
    for (let i = 0; i < 6000; i++) {
      const gx = ((i * 733) % s);
      const gy = ((i * 499) % s);
      ctx.fillStyle = i % 3 === 0 ? 'rgba(134, 239, 172, 0.22)' : 'rgba(20, 83, 45, 0.18)';
      ctx.fillRect(gx, gy, 3, 7);
    }
    // Detailed dirt path down the center with pebble texture
    ctx.fillStyle = '#925824';
    ctx.fillRect(s * 0.30, 0, s * 0.40, s);
    ctx.fillStyle = '#c48344';
    ctx.fillRect(s * 0.34, 0, s * 0.32, s);
    for (let i = 0; i < 900; i++) {
      const px = s * 0.33 + ((i * 211) % Math.floor(s * 0.34));
      const py = (i * 397) % s;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(120, 53, 15, 0.25)' : 'rgba(253, 224, 71, 0.12)';
      ctx.fillRect(px, py, 4, 4);
    }
  });
}

function createGreenHillEarthTexture(): THREE.CanvasTexture {
  return makeCanvasTex(1024, (ctx, s) => {
    const cell = s / 4;
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? '#783c17' : '#b86827';
        ctx.fillRect(x * cell, y * cell, cell, cell);
      }
    }
    for (let i = 0; i < 2400; i++) {
      const rx = (i * 313) % s;
      const ry = (i * 617) % s;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(45, 22, 6, 0.22)' : 'rgba(245, 158, 11, 0.12)';
      ctx.fillRect(rx, ry, 5, 5);
    }
    // Lush overhang grass strip on top
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(0, 0, s, 96);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(0, 0, s, 68);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(0, 96, s, 20);
  });
}

function createChemicalDeckTexture(): THREE.CanvasTexture {
  return makeCanvasTex(1024, (ctx, s) => {
    ctx.fillStyle = '#151936';
    ctx.fillRect(0, 0, s, s);
    // Brushed alloy grid tiles
    for (let y = 0; y < s; y += 128) {
      for (let x = 0; x < s; x += 128) {
        ctx.fillStyle = ((x + y) / 128) % 2 === 0 ? '#192044' : '#131833';
        ctx.fillRect(x + 3, y + 3, 122, 122);
      }
    }
    ctx.strokeStyle = '#313c78';
    ctx.lineWidth = 6;
    for (let i = 0; i <= s; i += 128) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, s);
      ctx.moveTo(0, i);
      ctx.lineTo(s, i);
      ctx.stroke();
    }
    // Neon magenta micro-traces
    ctx.fillStyle = 'rgba(232, 121, 249, 0.25)';
    ctx.fillRect(s * 0.485, 0, s * 0.03, s);
    // Yellow/black industrial hazard side strips
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, 0, 76, s);
    ctx.fillRect(s - 76, 0, 76, s);
    ctx.fillStyle = '#0f172a';
    for (let y = -128; y < s + 128; y += 96) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(76, y + 48);
      ctx.lineTo(76, y + 96);
      ctx.lineTo(0, y + 48);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(s - 76, y);
      ctx.lineTo(s, y + 48);
      ctx.lineTo(s, y + 96);
      ctx.lineTo(s - 76, y + 48);
      ctx.fill();
    }
  });
}

function createHighwayRoadTexture(): THREE.CanvasTexture {
  return makeCanvasTex(1024, (ctx, s) => {
    ctx.fillStyle = '#141926';
    ctx.fillRect(0, 0, s, s);
    // Fine 1024px asphalt aggregate
    for (let i = 0; i < 4200; i++) {
      ctx.fillStyle = i % 3 === 0 ? '#1e2639' : '#0f1420';
      ctx.fillRect((i * 173) % s, (i * 311) % s, 3, 3);
    }
    // Road side white shoulders & cyan reflectors
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(36, 0, 26, s);
    ctx.fillRect(s - 62, 0, 26, s);
    ctx.fillStyle = '#38bdf8';
    for (let y = 24; y < s; y += 128) {
      ctx.fillRect(42, y, 14, 34);
      ctx.fillRect(s - 56, y, 14, 34);
    }
    // Double yellow highway center dashed stripes
    ctx.fillStyle = '#fbbf24';
    for (let y = 24; y < s; y += 160) {
      ctx.fillRect(s / 2 - 22, y, 14, 92);
      ctx.fillRect(s / 2 + 8, y, 14, 92);
    }
  });
}

function createSkyscraperWindowTexture(): THREE.CanvasTexture {
  return makeCanvasTex(1024, (ctx, s) => {
    ctx.fillStyle = '#090f21';
    ctx.fillRect(0, 0, s, s);
    for (let y = 24; y < s - 16; y += 48) {
      for (let x = 24; x < s - 16; x += 56) {
        const lit = ((x * 13 + y * 29) % 7) > 1;
        if (!lit) continue;
        ctx.fillStyle = ((x + y) % 5 === 0) ? '#38bdf8' : '#fde047';
        ctx.fillRect(x, y, 36, 26);
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(x, y, 36, 6);
      }
    }
  });
}

function createSkySanctuaryTexture(): THREE.CanvasTexture {
  return makeCanvasTex(1024, (ctx, s) => {
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 0, s, s);
    const tile = s / 4;
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? '#f1f5f9' : '#cbd5e1';
        ctx.fillRect(x * tile + 4, y * tile + 4, tile - 8, tile - 8);
      }
    }
    // Golden temple trim & ancient emerald moss
    ctx.fillStyle = '#eab308';
    ctx.fillRect(0, 0, 56, s);
    ctx.fillRect(s - 56, 0, 56, s);
    ctx.fillStyle = '#10b981';
    ctx.fillRect(0, 0, s, 44);
    for (let i = 0; i < 1600; i++) {
      ctx.fillStyle = 'rgba(100, 116, 139, 0.14)';
      ctx.fillRect((i * 257) % s, (i * 541) % s, 5, 5);
    }
  });
}

function createRooftopRunTexture(): THREE.CanvasTexture {
  return makeCanvasTex(1024, (ctx, s) => {
    ctx.fillStyle = '#9a3412';
    ctx.fillRect(0, 0, s, s);
    const rowH = 64;
    const colW = 128;
    for (let y = 0; y < s; y += rowH) {
      const offset = (y / rowH) % 2 === 0 ? 0 : colW * 0.5;
      for (let x = -colW; x < s + colW; x += colW) {
        ctx.fillStyle = ((x + y) % 256 === 0) ? '#c2410c' : '#b45309';
        ctx.fillRect(x + offset + 3, y + 3, colW - 6, rowH - 6);
      }
    }
    // Cream stone edge borders
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(0, 0, 64, s);
    ctx.fillRect(s - 64, 0, 64, s);
  });
}

function createCrisisCityTexture(): THREE.CanvasTexture {
  return makeCanvasTex(1024, (ctx, s) => {
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(0, 0, s, s);
    // Cracked magma-lit asphalt
    for (let i = 0; i < 2600; i++) {
      ctx.fillStyle = i % 3 === 0 ? '#292524' : '#0c0a09';
      ctx.fillRect((i * 193) % s, (i * 421) % s, 4, 4);
    }
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 4;
    for (let i = 0; i < 14; i++) {
      ctx.beginPath();
      const sx = (i * 179) % s;
      const sy = (i * 251) % s;
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + 65, sy + 95);
      ctx.lineTo(sx + 20, sy + 185);
      ctx.stroke();
    }
    ctx.fillStyle = '#f97316';
    ctx.fillRect(28, 0, 18, s);
    ctx.fillRect(s - 46, 0, 18, s);
  });
}

export function buildCyberStage(
  scene: THREE.Scene,
  stageId: string,
  textures: ProceduralTextures
): CyberStageInstance {
  const meta = CYBER_STAGES.find((s) => s.id === stageId) ?? CYBER_STAGES[0];
  const group = new THREE.Group();
  scene.add(group);

  const disposableTextures: THREE.Texture[] = [];
  const accentColor = new THREE.Color(meta.accentHex);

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

  // Choose Stage-Specific 1024px Surface Textures
  let topTex: THREE.CanvasTexture;
  let sideTex: THREE.CanvasTexture | null = null;
  if (stageId === 'portal_1_1') {
    topTex = createGreenHillTopTexture();
    sideTex = createGreenHillEarthTexture();
    disposableTextures.push(topTex, sideTex);
  } else if (stageId === 'portal_1_2') {
    topTex = createChemicalDeckTexture();
    disposableTextures.push(topTex);
  } else if (stageId === 'portal_1_4') {
    topTex = createSkySanctuaryTexture();
    disposableTextures.push(topTex);
  } else if (stageId === 'portal_1_5') {
    topTex = createRooftopRunTexture();
    disposableTextures.push(topTex);
  } else if (stageId === 'portal_1_6') {
    topTex = createCrisisCityTexture();
    disposableTextures.push(topTex);
  } else {
    topTex = createHighwayRoadTexture();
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

  // Platform / Slope Deck Builder
  const addDeck = (x: number, zCenter: number, width: number, length: number, yBack: number, yFront = yBack) => {
    const halfX = width * 0.5;
    const halfZ = length * 0.5;
    decks.push({ x, z: zCenter, halfX, halfZ, yBack, yFront });

    const dy = yFront - yBack;
    const slopeLen = Math.hypot(length, dy);
    const pitch = Math.atan2(dy, length);
    const thickness = stageId === 'portal_1_1' ? 3.2 : 1.4;

    const topClone = topTex.clone();
    topClone.needsUpdate = true;
    topClone.repeat.set(1, Math.max(1, Math.round(slopeLen / 8)));
    disposableTextures.push(topClone);

    const topMat = new THREE.MeshStandardMaterial({
      map: topClone,
      roughness: stageId === 'portal_1_1' ? 0.78 : 0.38,
      metalness: stageId === 'portal_1_1' ? 0.05 : 0.35,
    });

    const posY = (yBack + yFront) * 0.5 - thickness * 0.5 * Math.cos(pitch);
    const posZ = zCenter - thickness * 0.5 * Math.sin(pitch);

    if (stageId === 'portal_1_1' && sideTex) {
      const sideClone = sideTex.clone();
      sideClone.needsUpdate = true;
      sideClone.repeat.set(Math.max(1, Math.round(slopeLen / 6)), 1);
      disposableTextures.push(sideClone);
      const sideMat = new THREE.MeshStandardMaterial({ map: sideClone, roughness: 0.85, metalness: 0.05 });
      const materials = [sideMat, sideMat, topMat, sideMat, sideMat, sideMat];
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, thickness, slopeLen), materials);
      mesh.position.set(x, posY, posZ);
      mesh.rotation.x = pitch;
      mesh.receiveShadow = true;
      mesh.castShadow = true;
      group.add(mesh);
    } else {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, thickness, slopeLen), topMat);
      mesh.position.set(x, posY, posZ);
      mesh.rotation.x = pitch;
      mesh.receiveShadow = true;
      mesh.castShadow = true;
      group.add(mesh);

      // Guardrails
      [-halfX + 0.16, halfX - 0.16].forEach((ox) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, slopeLen), neonTrimMat);
        rail.position.set(x + ox, (yBack + yFront) * 0.5 + 0.12, zCenter);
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
    // -------- STAGE 1-1: GREEN HILL · 3D (~1,340m) --------
    const palmTrunkMat = new THREE.MeshStandardMaterial({ color: 0x8b4513, roughness: 0.88 });
    const palmLeafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.65 });
    const totemRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.6 });
    const totemGoldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.55 });

    const addPalmTree = (px: number, py: number, pz: number, scale = 1) => {
      const palm = new THREE.Group();
      palm.position.set(px, py, pz);
      palm.scale.setScalar(scale);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.45, 7.5, 8), palmTrunkMat);
      trunk.position.y = 3.75;
      trunk.rotation.z = (px > 0 ? -1 : 1) * 0.08;
      palm.add(trunk);

      const crown = new THREE.Group();
      crown.position.set((px > 0 ? -1 : 1) * 0.3, 7.4, 0);
      for (let f = 0; f < 6; f++) {
        const a = (f / 6) * Math.PI * 2;
        const frond = new THREE.Mesh(new THREE.ConeGeometry(0.65, 3.8, 5), palmLeafMat);
        frond.position.set(Math.cos(a) * 1.4, -0.35, Math.sin(a) * 1.4);
        frond.rotation.z = -Math.PI * 0.42;
        frond.rotation.y = -a;
        crown.add(frond);
      }
      palm.add(crown);
      group.add(palm);
      animatedObjects.push({ mesh: crown, kind: 'palm', baseY: 7.4, phase: pz * 0.2 });
    };

    const addTotemArch = (tz: number, ty: number) => {
      const g = new THREE.Group();
      g.position.set(0, ty, tz);
      [-8.5, 8.5].forEach((tx) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.05, 11, 10), palmTrunkMat);
        post.position.set(tx, 5.5, 0);
        const band1 = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 1.4, 10), totemRedMat);
        band1.position.set(tx, 4.2, 0);
        const band2 = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 1.2, 10), totemGoldMat);
        band2.position.set(tx, 7.8, 0);
        g.add(post, band1, band2);
      });
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(20, 1.6, 2.2), totemRedMat);
      lintel.position.set(0, 10.6, 0);
      g.add(lintel);
      group.add(g);
    };

    // Scenic Green Hill checkered peaks along full 1,380m valley
    const peakMat = new THREE.MeshStandardMaterial({ map: sideTex!, roughness: 0.85 });
    for (let i = 0; i < 36; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const pk = new THREE.Mesh(new THREE.ConeGeometry(24 + (i % 3) * 8, 38 + (i % 4) * 14, 6), peakMat);
      pk.position.set(side * (48 + (i % 3) * 18), -6, -24 - i * 38);
      group.add(pk);
    }

    // Segment 1: Opening Emerald Bridge (+12..-68)
    addDeck(0, -28, 13, 80, 0, 0);
    addTotemArch(-14, 0);
    addPalmTree(-8, -0.5, -8, 1.05);
    addPalmTree(8.5, -0.5, -28, 1.15);
    addPalmTree(-8.5, -0.5, -48, 1.0);
    addBoostPad('1_1_bp1', 0, 0, -4, 0, -1, 52);
    addBoostPad('1_1_bp2', 0, 0, -38, 0, -1, 54);
    pushRingLine(0, 1.2, -8, 0, 1.2, -56, 10);
    addCrate('1_1_c1', -2, 0, -22);
    addCrate('1_1_c2', 0, 0, -22);
    addCrate('1_1_c3', 2, 0, -22);

    // Ramp 1 -> Dash Ring -> Upper Cliffside Plateau (-84..-176)
    addCurvedRamp('1_1_ramp1', 0, 0, -54, 9.5, 11);
    addDashRing('1_1_dr1', 0, 13.5, -72, 0, 0.2, -1, 56);
    addRedRing(1, 0, 14.5, -79);

    addDeck(0, -130, 13, 92, 10, 10);
    checkpoints.push(new THREE.Vector3(0, 10.2, -92));
    addTotemArch(-110, 10);
    addPalmTree(-8, 9.5, -118, 1.1);
    addPalmTree(8, 9.5, -152, 1.1);
    addBoostPad('1_1_bp3', 0, 10, -104, 0, -1, 54);
    addEnemy('1_1_e1', -2.5, 11.2, -132);
    addEnemy('1_1_e2', 2.5, 11.2, -142);
    pushRingLine(-2, 11.2, -112, 2, 11.2, -162, 10);

    // Spring -> Sky Grind Rail over Emerald Waterfall Gorge (-172..-270)
    addSpring('1_1_sp1', 0, 10, -170, 0, 35, -24);
    addRail('1_1_rail1', [
      [0, 18.5, -186],
      [-6, 21.0, -214],
      [5, 19.0, -242],
      [0, 15.0, -268],
    ]);
    pushRingLine(-5, 22.0, -210, 4, 20.0, -240, 8);
    addRedRing(2, -6, 22.8, -214);

    // Segment 3: Sloped Emerald Gorge & Aerial Badnik Bridge (-264..-434)
    addDeck(0, -324, 13, 120, 13.5, 4);
    checkpoints.push(new THREE.Vector3(0, 13.7, -272));
    addPalmTree(-8, 10, -292, 1.1);
    addPalmTree(8, 7, -340, 1.0);
    addBoostPad('1_1_bp4', 0, 12.1, -286, 0, -1, 54);
    addBoostPad('1_1_bp5', 0, 6.2, -356, 0, -1, 54);
    pushRingLine(0, 10, -304, 0, 5.5, -372, 9);

    addEnemy('1_1_e3', 0, 7.5, -396);
    addEnemy('1_1_e4', 0, 8.5, -410);
    addEnemy('1_1_e5', 0, 9.5, -424);

    // Segment 4: Dual-Tier Green Hill Canyon (-434..-594)
    addDeck(0, -514, 14, 160, 4, 4);
    checkpoints.push(new THREE.Vector3(0, 4.2, -444));
    addBoostPad('1_1_bp6', 0, 4, -460, 0, -1, 54);
    addCurvedRamp('1_1_ramp2', 0, 4, -472, 9.5, 11);
    addDeck(0, -540, 11, 108, 15, 15);
    addTotemArch(-510, 15);
    addRedRing(3, 0, 17.2, -538);
    addEnemy('1_1_e6', -2.5, 5.2, -518);
    addEnemy('1_1_e7', 2.5, 5.2, -536);
    pushRingLine(0, 16.2, -500, 0, 16.2, -578, 10);

    // Spring 2 -> Twin Valley Grind Rail (-590..-768)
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
    addDeck(0, -845, 14, 170, 12, 18);
    checkpoints.push(new THREE.Vector3(0, 12.2, -772));
    addPalmTree(-8, 13, -792, 1.1);
    addPalmTree(8, 15, -860, 1.15);
    addBoostPad('1_1_bp7', 0, 13.0, -790, 0, -1, 54);
    addCrate('1_1_c4', -2, 14.6, -835);
    addCrate('1_1_c5', 0, 14.6, -835);
    addCrate('1_1_c6', 2, 14.6, -835);
    addEnemy('1_1_e8', 0, 16.8, -878, 'shield_guardian');
    addRedRing(4, 0, 19.2, -895);

    // Curved Ramp 3 -> High Dash Canyon -> 4-Badnik Homing Bridge (-916..-1052)
    addCurvedRamp('1_1_ramp3', 0, 18, -914, 10, 12);
    addDashRing('1_1_dr3', 0, 32, -938, 0, 0.12, -1, 58);
    addDashRing('1_1_dr4', 0, 32.5, -966, 0, 0.05, -1, 58);
    addEnemy('1_1_e9', 0, 29, -990);
    addEnemy('1_1_e10', 0, 29, -1006);
    addEnemy('1_1_e11', 0, 29, -1022);
    addEnemy('1_1_e12', 0, 28, -1038);
    addRedRing(5, 0, 31.8, -1014);

    // Segment 6: Grand Green Hill Final Causeway (-1048..-1348)
    addDeck(0, -1198, 15, 300, 22, 6);
    checkpoints.push(new THREE.Vector3(0, 21.8, -1060));
    addTotemArch(-1120, 18);
    addTotemArch(-1325, 7);
    addPalmTree(-8.5, 16, -1140, 1.15);
    addPalmTree(8.5, 12, -1210, 1.15);
    addPalmTree(-8.5, 6.5, -1320, 1.2);
    addPalmTree(8.5, 6.5, -1320, 1.2);
    addBoostPad('1_1_bp8', 0, 20.5, -1078, 0, -1, 56);
    addBoostPad('1_1_bp9', 0, 14.5, -1188, 0, -1, 58);
    addBoostPad('1_1_bp10', 0, 8.2, -1300, 0, -1, 56);
    pushRingLine(0, 18.5, -1110, 0, 9.5, -1290, 16);
    goalPos = new THREE.Vector3(0, 8.8, -1338);
  } else if (stageId === 'portal_1_2') {
    // -------- STAGE 1-2: CHEMICAL PLANT · 3D (~1,390m) --------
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

    const mackPool = new THREE.Mesh(new THREE.PlaneGeometry(540, 1620), mackLiquidMat);
    mackPool.rotation.x = -Math.PI / 2;
    mackPool.position.set(0, -14, -710);
    group.add(mackPool);

    for (let i = 0; i < 36; i++) {
      const z = -16 - i * 38;
      const side = i % 2 === 0 ? -1 : 1;
      const vat = new THREE.Mesh(
        new THREE.CylinderGeometry(4.5, 4.8, 42, 16),
        i % 3 === 0 ? tankGlassMat : chemPipeMat
      );
      vat.position.set(side * 23, 5, z);
      group.add(vat);

      const glowRing = new THREE.Mesh(new THREE.TorusGeometry(4.9, 0.35, 8, 24), neonTrimMat);
      glowRing.rotation.x = Math.PI / 2;
      glowRing.position.set(side * 23, 18, z);
      group.add(glowRing);

      if (i % 2 === 0) {
        const pipe = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 48, 12), chemPipeMat);
        pipe.rotation.z = Math.PI / 2;
        pipe.position.set(0, 28 + (i % 3) * 6, z);
        group.add(pipe);
      }

      const bubble = new THREE.Mesh(new THREE.SphereGeometry(1.4, 12, 12), mackLiquidMat);
      bubble.position.set(side * 14, -10, z - 8);
      group.add(bubble);
      animatedObjects.push({ mesh: bubble, kind: 'bubble', baseY: -10, phase: i * 1.1 });
    }

    // Segment 1: Refinery Entrance (+11..-55)
    addDeck(0, -22, 13, 66, 0, 0);
    addBoostPad('1_2_bp1', 0, 0, -6, 0, -1, 52);
    pushRingLine(0, 1.2, -10, 0, 1.2, -44, 8);

    addSpring('1_2_sp1', 0, 0, -50, 0, 38, -24);
    addDashRing('1_2_dr1', 0, 14, -68, 0, 0.22, -1, 56);

    // Segment 2: 90° Chemical Reactor Tower 1 (-80..-146)
    addDeck(0, -113, 14, 66, 12, 12);
    checkpoints.push(new THREE.Vector3(0, 12.2, -88));
    addVerticalTower('1_2_tower1', 0, 12, -114, 4.6, 20);
    addRail('1_2_rail_bypass', [
      [-6, 13.2, -98],
      [-9, 22.0, -114],
      [-4, 33.0, -128],
      [0, 33.2, -140],
    ]);
    addRedRing(1, 0, 34.8, -114);

    // Segment 3: Sloped Pipeline Deck (-138..-246)
    addDeck(0, -192, 13, 108, 32, 20);
    checkpoints.push(new THREE.Vector3(0, 31.8, -144));
    addBoostPad('1_2_bp2', 0, 30.8, -152, 0, -1, 54);
    addCrate('1_2_c1', -2.5, 25.5, -195);
    addCrate('1_2_c2', 0, 25.5, -195);
    addCrate('1_2_c3', 2.5, 25.5, -195);
    pushRingLine(0, 30, -162, 0, 22, -234, 10);

    // Segment 4: Twisted Pipe Grind Rail (-242..-374)
    addRail('1_2_rail_spiral', [
      [0, 20.8, -242],
      [12, 22.0, -274],
      [0, 19.0, -308],
      [-12, 17.5, -340],
      [0, 16.0, -372],
    ]);
    addRedRing(2, 0, 21.0, -308);

    // Segment 5: Mid Chemical Processing Deck (-366..-530)
    addDeck(0, -448, 14, 164, 14, 14);
    checkpoints.push(new THREE.Vector3(0, 14.2, -378));
    addBoostPad('1_2_bp3', 0, 14, -390, 0, -1, 54);
    addEnemy('1_2_e1', -2.5, 15.2, -432, 'shield_guardian');
    addEnemy('1_2_e2', 2.5, 15.2, -468);
    addBoostPad('1_2_bp4', 0, 14, -496, 0, -1, 56);

    // Curved Ramp -> Upper Synthesis Bridge (-518..-718)
    addCurvedRamp('1_2_ramp1', 0, 14, -516, 10, 12);
    addDashRing('1_2_dr2', 0, 28, -538, 0, 0.16, -1, 58);
    addDeck(0, -636, 13, 160, 26, 18);
    checkpoints.push(new THREE.Vector3(0, 25.8, -564));
    addBoostPad('1_2_bp5', 0, 24.8, -578, 0, -1, 54);
    addEnemy('1_2_e3', 0, 22.0, -640);
    addRedRing(3, 0, 24.2, -640);
    pushRingLine(0, 25, -588, 0, 19.5, -698, 12);

    // Twin Parallel Grind Rails over Mega Mack Abyss (-714..-876)
    addRail('1_2_rail_left', [
      [-4, 18.8, -714],
      [-8, 20.5, -758],
      [-8, 19.0, -824],
      [-3, 16.8, -874],
    ]);
    addRail('1_2_rail_right', [
      [4, 18.8, -714],
      [8, 20.5, -758],
      [8, 19.0, -824],
      [3, 16.8, -874],
    ]);
    addRedRing(4, 8, 21.8, -792);

    // Segment 6: Second Reactor Tower 90° Climb (-868..-1032)
    addDeck(0, -950, 14, 164, 16, 16);
    checkpoints.push(new THREE.Vector3(0, 16.2, -882));
    addBoostPad('1_2_bp6', 0, 16, -898, 0, -1, 54);
    addVerticalTower('1_2_tower2', 0, 16, -952, 5.0, 22);
    addRail('1_2_rail_bypass2', [
      [6, 17.2, -934],
      [9, 27.0, -952],
      [4, 38.0, -968],
      [0, 38.2, -982],
    ]);
    addRedRing(5, 0, 40.2, -952);

    // Segment 7: Upper Exit Pipeline + Lower Catch Deck (-978..-1180)
    addDeck(0, -1079, 13, 202, 38, 22);
    checkpoints.push(new THREE.Vector3(0, 37.8, -988));
    addDeck(0, -1104, 14, 152, 16, 16);
    addBoostPad('1_2_bp7', 0, 36.2, -1002, 0, -1, 56);
    addBoostPad('1_2_bp8', 0, 16, -1042, 0, -1, 56);
    pushRingLine(0, 36.5, -1012, 0, 24.5, -1158, 14);

    // Final Spring -> Homing Chain -> Refinery Finale (-1174..-1400)
    addSpring('1_2_sp2', 0, 22, -1174, 0, 34, -22);
    addEnemy('1_2_e_air1', 0, 28, -1194);
    addEnemy('1_2_e_air2', 0, 28, -1210);
    addEnemy('1_2_e_air3', 0, 26, -1226);

    addDeck(0, -1318, 15, 164, 20, 20);
    checkpoints.push(new THREE.Vector3(0, 20.2, -1246));
    addBoostPad('1_2_bp9', 0, 20, -1260, 0, -1, 56);
    addEnemy('1_2_e4', 0, 21.2, -1322, 'shield_guardian');
    addBoostPad('1_2_bp10', 0, 20, -1356, 0, -1, 56);
    goalPos = new THREE.Vector3(0, 22.8, -1388);
  } else if (stageId === 'portal_1_3') {
    // -------- STAGE 1-3: SPEED HIGHWAY · 3D (~1,470m) --------
    const bldgTex = createSkyscraperWindowTexture();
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
      const w = 14 + (i % 3) * 6;
      const d = 16 + (i % 4) * 5;
      const h = 75 + (i % 5) * 26;
      const bx = side * (25 + (i % 3) * 14);
      const bz = -12 - i * 25;
      const sky = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bldgMat);
      sky.position.set(bx, h * 0.5 - 48, bz);
      group.add(sky);
    }

    const addGantrySign = (gz: number, gy: number) => {
      const g = new THREE.Group();
      g.position.set(0, gy, gz);
      [-7.2, 7.2].forEach((px) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.6, 8, 0.6), stoneMat);
        leg.position.set(px, 4, 0);
        g.add(leg);
      });
      const sign = new THREE.Mesh(new THREE.BoxGeometry(15.5, 2.2, 0.7), neonTrimMat);
      sign.position.set(0, 7.8, 0);
      g.add(sign);
      group.add(g);
    };

    const cityGrid = new THREE.GridHelper(1800, 120, 0x38bdf8, 0x0f172a);
    cityGrid.position.set(0, -45, -750);
    group.add(cityGrid);

    // Segment 1: Downtown Expressway (+12..-68)
    addDeck(0, -28, 14, 80, 0, 0);
    addGantrySign(-16, 0);
    addBoostPad('1_3_bp1', 0, 0, -4, 0, -1, 54);
    addBoostPad('1_3_bp2', 0, 0, -32, 0, -1, 56);
    pushRingLine(0, 1.2, -10, 0, 1.2, -56, 10);

    // Segment 2: Dual-Tier Split Highway (-66..-168)
    addDeck(0, -117, 12, 102, 0, 0);
    addEnemy('1_3_e_low1', 0, 1.2, -106);
    addEnemy('1_3_e_low2', 0, 1.2, -134);
    addRedRing(1, 0, 2.2, -120);

    addCurvedRamp('1_3_ramp1', 0, 0, -56, 9.0, 12);
    addDeck(0, -126, 11, 76, 12, 12);
    checkpoints.push(new THREE.Vector3(0, 12.2, -96));
    addGantrySign(-112, 12);
    addBoostPad('1_3_bp3', 0, 12, -104, 0, -1, 56);

    // Spring -> Dash Ring -> 3-Badnik Aerial Skybridge (-164..-216)
    addSpring('1_3_sp1', 0, 0, -162, 0, 39, -20);
    addDashRing('1_3_dr1', 0, 15, -172, 0, 0.16, -1, 58);
    addEnemy('1_3_e_air1', 0, 15, -188);
    addEnemy('1_3_e_air2', 0, 16, -202);
    addEnemy('1_3_e_air3', 0, 17, -216);

    // Segment 3: Highway Descent (-222..-342)
    addDeck(0, -282, 14, 120, 12, 4);
    checkpoints.push(new THREE.Vector3(0, 12.0, -230));
    addBoostPad('1_3_bp4', 0, 10.6, -242, 0, -1, 56);
    addCrate('1_3_c1', -2, 7.6, -286);
    addCrate('1_3_c2', 0, 7.6, -286);
    addCrate('1_3_c3', 2, 7.6, -286);
    addRedRing(2, 0, 9.5, -286);

    // Segment 4: Skyscraper Grind Rail 1 (-338..-480)
    addRail('1_3_rail1', [
      [0, 5.0, -338],
      [-8, 10.5, -376],
      [8, 12.5, -424],
      [0, 9.5, -478],
    ]);
    pushRingLine(-6, 11.5, -378, 6, 13.5, -426, 10);

    // Segment 5: Midtown Neon Overpass (-474..-658)
    addDeck(0, -566, 14, 184, 8, 8);
    checkpoints.push(new THREE.Vector3(0, 8.2, -484));
    addGantrySign(-520, 8);
    addBoostPad('1_3_bp5', 0, 8, -498, 0, -1, 56);
    addEnemy('1_3_e_mid1', -2.5, 9.2, -552);
    addEnemy('1_3_e_mid2', 2.5, 9.2, -578);
    addRedRing(3, 0, 10.2, -565);
    addBoostPad('1_3_bp6', 0, 8, -616, 0, -1, 58);

    // Curved Ramp 2 -> Upper Neon Monorail (-644..-830)
    addCurvedRamp('1_3_ramp2', 0, 8, -644, 10, 12);
    addDashRing('1_3_dr2', 0, 22, -666, 0, 0.14, -1, 58);
    addDeck(0, -750, 13, 160, 20, 12);
    checkpoints.push(new THREE.Vector3(0, 19.8, -678));
    addBoostPad('1_3_bp7', 0, 18.6, -692, 0, -1, 56);
    pushRingLine(0, 19, -704, 0, 13.5, -808, 12);

    // Spring 2 -> Twin Dash Rings -> Skyscraper Rail 2 (-824..-1046)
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
    addDeck(0, -1132, 14, 184, 18, 10);
    checkpoints.push(new THREE.Vector3(0, 17.8, -1052));
    addGantrySign(-1100, 15.4);
    addBoostPad('1_3_bp8', 0, 16.8, -1066, 0, -1, 56);
    addEnemy('1_3_e_fin1', 0, 14.5, -1134, 'shield_guardian');
    addBoostPad('1_3_bp9', 0, 11.2, -1198, 0, -1, 58);

    // 4-Enemy Aerial Homing Bridge (-1238..-1288)
    addEnemy('1_3_e_air4', 0, 18, -1238);
    addEnemy('1_3_e_air5', 0, 19, -1254);
    addEnemy('1_3_e_air6', 0, 19, -1270);
    addEnemy('1_3_e_air7', 0, 18, -1286);
    addRedRing(5, 0, 21.5, -1262);

    // Segment 7: Penthouse Grand Highway Finish (-1296..-1478)
    addDeck(0, -1387, 16, 182, 10, 8);
    checkpoints.push(new THREE.Vector3(0, 10.2, -1308));
    addGantrySign(-1445, 8);
    addBoostPad('1_3_bp10', 0, 9.5, -1332, 0, -1, 58);
    addBoostPad('1_3_bp11', 0, 8.6, -1418, 0, -1, 58);
    pushRingLine(0, 10.8, -1340, 0, 9.5, -1452, 12);
    goalPos = new THREE.Vector3(0, 10.8, -1466);
  } else if (stageId === 'portal_1_4') {
    // -------- STAGE 1-4: SKY SANCTUARY · 2D (~1,270m) --------
    const marbleMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45, metalness: 0.15 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3, metalness: 0.78 });
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xbae6fd,
      emissiveIntensity: 0.2,
      roughness: 0.92,
    });

    // Background-only scenery strictly at X < -6 so the +X side-view camera is NEVER obstructed!
    for (let i = 0; i < 42; i++) {
      const bz = -10 - i * 30;
      const bx = -14 - (i % 3) * 9;
      const by = -4 + (i % 4) * 6;
      const templeCol = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.35, 30, 10), marbleMat);
      templeCol.position.set(bx, by, bz);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.4, 4.2), goldMat);
      cap.position.set(bx, by + 15.5, bz);
      group.add(templeCol, cap);

      const cloud = new THREE.Mesh(new THREE.SphereGeometry(5.5 + (i % 3) * 2.2, 12, 10), cloudMat);
      cloud.scale.set(1.2, 0.52, 2.2);
      cloud.position.set(-22 - (i % 4) * 8, -14 + (i % 3) * 5, bz - 10);
      group.add(cloud);
    }

    // Segment 1: Marble Causeway (+12..-64)
    addDeck(0, -26, 5.6, 76, 0, 0);
    addBoostPad('1_4_bp1', 0, 0, -4, 0, -1, 48);
    pushRingLine(0, 1.2, -10, 0, 1.2, -48, 8);

    addSpring('1_4_sp1', 0, 0, -58, 0, 32, -16);
    addRedRing(1, 0, 11.5, -68);

    // Segment 2: Dual-Path Cloud Temple (-72..-174)
    addDeck(0, -123, 5.2, 102, 10, 10);
    checkpoints.push(new THREE.Vector3(0, 10.2, -80));
    addBoostPad('1_4_bp2', 0, 10, -90, 0, -1, 50);
    addEnemy('1_4_e1', 0, 11.4, -122);
    addEnemy('1_4_e2', 0, 11.4, -146);

    addDeck(0, -124, 5.4, 88, 2, 2);
    pushRingLine(0, 3.2, -92, 0, 3.2, -156, 9);

    // Sky Grind Rail 1 (-170..-272)
    addRail('1_4_rail1', [
      [0, 10.6, -170],
      [0, 15.5, -210],
      [0, 13.0, -242],
      [0, 10.2, -270],
    ]);
    pushRingLine(0, 16.5, -196, 0, 14.0, -250, 8);

    // Mid Sanctuary Plaza + Aerial Homing Chain (-266..-436)
    addDeck(0, -316, 5.6, 100, 9, 9);
    checkpoints.push(new THREE.Vector3(0, 9.2, -276));
    addBoostPad('1_4_bp3', 0, 9, -296, 0, -1, 50);
    addSpring('1_4_sp2', 0, 9, -360, 0, 30, -18);
    addDashRing('1_4_dr1', 0, 19.5, -378, 0, 0.14, -1, 52);
    addEnemy('1_4_e_air1', 0, 19.0, -398);
    addEnemy('1_4_e_air2', 0, 20.0, -414);
    addEnemy('1_4_e_air3', 0, 21.0, -430);
    addRedRing(2, 0, 23.2, -414);

    // Segment 3: Floating Acropolis Climb (-438..-582)
    addDeck(0, -510, 5.6, 144, 14, 18);
    checkpoints.push(new THREE.Vector3(0, 14.2, -448));
    addBoostPad('1_4_bp4', 0, 14.8, -468, 0, -1, 50);
    addCrate('1_4_c1', 0, 16.2, -518);
    addEnemy('1_4_e3', 0, 18.2, -548);
    addSpring('1_4_sp3', 0, 18, -576, 0, 32, -16);

    // Mid Stepping Stone -> Spring 4 -> High Cloud Grind Rail 2 (-596..-788)
    addDeck(0, -614, 5.6, 36, 24, 24);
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
    addDeck(0, -872, 5.4, 184, 22, 22);
    checkpoints.push(new THREE.Vector3(0, 22.2, -792));
    addBoostPad('1_4_bp5', 0, 22, -812, 0, -1, 52);
    addRedRing(4, 0, 24.4, -880);
    addEnemy('1_4_e4', 0, 23.4, -914);

    addDeck(0, -872, 5.6, 164, 12, 12);
    pushRingLine(0, 13.2, -810, 0, 13.2, -930, 10);

    // Spring 5 -> 4-Guardian Sky Chain (-956..-1030)
    addSpring('1_4_sp5', 0, 22, -958, 0, 28, -18);
    addEnemy('1_4_e_air4', 0, 25, -978);
    addEnemy('1_4_e_air5', 0, 25, -994);
    addEnemy('1_4_e_air6', 0, 24, -1010);
    addEnemy('1_4_e_air7', 0, 23, -1026);

    // Final Sanctuary Spire Runway (-1034..-1276)
    addDeck(0, -1155, 6.2, 242, 18, 12);
    checkpoints.push(new THREE.Vector3(0, 18.2, -1046));
    addBoostPad('1_4_bp6', 0, 17.4, -1068, 0, -1, 54);
    addBoostPad('1_4_bp7', 0, 14.5, -1180, 0, -1, 54);
    addRedRing(5, 0, 16.5, -1160);
    pushRingLine(0, 16.2, -1120, 0, 13.2, -1248, 14);
    goalPos = new THREE.Vector3(0, 14.8, -1264);
  } else if (stageId === 'portal_1_5') {
    // -------- STAGE 1-5: ROOFTOP RUN · 3D (~1,510m) --------
    const wallPlasterMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.72 });
    const roofTileMat = new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.65 });

    for (let i = 0; i < 58; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const bx = side * (23 + (i % 3) * 10);
      const bz = -16 - i * 26;
      const h = 40 + (i % 4) * 14;
      const body = new THREE.Mesh(new THREE.BoxGeometry(12, h, 14), wallPlasterMat);
      body.position.set(bx, h * 0.5 - 26, bz);
      const spire = new THREE.Mesh(new THREE.ConeGeometry(8.5, 11, 4), roofTileMat);
      spire.rotation.y = Math.PI / 4;
      spire.position.set(bx, h - 20.5, bz);
      group.add(body, spire);
    }

    // Segment 1: Main Terracotta Boulevard (+12..-78)
    addDeck(0, -33, 13, 90, 0, 0);
    addBoostPad('1_5_bp1', 0, 0, -4, 0, -1, 54);
    addBoostPad('1_5_bp2', 0, 0, -44, 0, -1, 56);
    pushRingLine(0, 1.2, -10, 0, 1.2, -58, 10);

    addCurvedRamp('1_5_ramp1', 0, 0, -68, 9.5, 11);
    addDashRing('1_5_dr1', 0, 14.5, -88, 0, 0.2, -1, 58);

    // Segment 2: Sloped Rooftop Promenade (-102..-226)
    addDeck(0, -164, 14, 124, 12, 6);
    checkpoints.push(new THREE.Vector3(0, 12.2, -112));
    addBoostPad('1_5_bp3', 0, 11.2, -124, 0, -1, 56);
    addCrate('1_5_c1', -2.2, 9.2, -160);
    addCrate('1_5_c2', 0, 9.2, -160);
    addCrate('1_5_c3', 2.2, 9.2, -160);
    addEnemy('1_5_e1', -2.5, 8.2, -190);
    addEnemy('1_5_e2', 2.5, 7.6, -202);
    addRedRing(1, 0, 9.4, -172);

    // Segment 3: Clocktower Winding Grind Rail (-222..-354)
    addVerticalTower('1_5_clock', 0, 6, -278, 4.8, 22);
    addRail('1_5_rail1', [
      [0, 7.2, -224],
      [-10, 14.0, -254],
      [-11, 21.0, -284],
      [0, 28.5, -314],
      [0, 24.5, -350],
    ]);
    addRedRing(2, -11, 22.8, -284);
    pushRingLine(-8, 15.5, -254, 0, 29.8, -314, 8);

    // Segment 4: Upper Rooftop Sprint + Homing Chain (-346..-536)
    addDeck(0, -421, 13, 150, 22, 14);
    checkpoints.push(new THREE.Vector3(0, 22.0, -356));
    addBoostPad('1_5_bp4', 0, 21.0, -368, 0, -1, 56);
    addBoostPad('1_5_bp5', 0, 15.8, -462, 0, -1, 56);
    addSpring('1_5_sp1', 0, 14, -492, 0, 32, -20);
    addEnemy('1_5_e_air1', 0, 23, -512);
    addEnemy('1_5_e_air2', 0, 24, -528);

    // Segment 5: Cathedral Ridge Deck (-536..-720)
    addDeck(0, -628, 14, 184, 16, 16);
    checkpoints.push(new THREE.Vector3(0, 16.2, -548));
    addBoostPad('1_5_bp6', 0, 16, -562, 0, -1, 56);
    addEnemy('1_5_e3', 0, 17.2, -624, 'shield_guardian');
    addCrate('1_5_c4', -2.4, 16, -660);
    addCrate('1_5_c5', 2.4, 16, -660);

    // Curved Ramp 2 -> Belltower Dash Ring -> Sky Grind Rail 2 (-708..-910)
    addCurvedRamp('1_5_ramp2', 0, 16, -706, 10, 12);
    addDashRing('1_5_dr2', 0, 30, -728, 0, 0.16, -1, 58);
    addRail('1_5_rail2', [
      [0, 27.5, -746],
      [10, 28.0, -794],
      [-10, 24.0, -850],
      [0, 20.0, -908],
    ]);
    addRedRing(3, 10, 29.8, -794);

    // Segment 6: Spagonia Grand Viaduct (-904..-1126)
    addDeck(0, -1015, 14, 222, 18, 10);
    checkpoints.push(new THREE.Vector3(0, 18.2, -916));
    addBoostPad('1_5_bp7', 0, 17.2, -932, 0, -1, 56);
    addEnemy('1_5_e4', -3, 15.0, -996);
    addEnemy('1_5_e5', 3, 14.5, -1016);
    addRedRing(4, 0, 16.2, -1020);
    addBoostPad('1_5_bp8', 0, 11.4, -1086, 0, -1, 58);

    // Spring 2 -> 4-Badnik Rooftop Aerial Chain (-1120..-1192)
    addSpring('1_5_sp2', 0, 10, -1120, 0, 34, -20);
    addEnemy('1_5_e_air3', 0, 22, -1140);
    addEnemy('1_5_e_air4', 0, 23, -1156);
    addEnemy('1_5_e_air5', 0, 24, -1172);
    addEnemy('1_5_e_air6', 0, 23, -1188);
    addRedRing(5, 0, 26.2, -1164);

    // Segment 7: Final Grand Belltower Terrace (-1196..-1518)
    addDeck(0, -1357, 16, 322, 18, 14);
    checkpoints.push(new THREE.Vector3(0, 18.2, -1208));
    checkpoints.push(new THREE.Vector3(0, 16.2, -1360));
    addBoostPad('1_5_bp9', 0, 17.6, -1230, 0, -1, 58);
    addBoostPad('1_5_bp10', 0, 15.8, -1368, 0, -1, 58);
    addBoostPad('1_5_bp11', 0, 14.4, -1468, 0, -1, 56);
    pushRingLine(0, 18.5, -1250, 0, 15.5, -1485, 16);
    goalPos = new THREE.Vector3(0, 16.8, -1506);
  } else {
    // -------- STAGE 1-6: CRISIS CITY FINALE (3D -> 2D HYBRID, ~1,570m) --------
    const ruinMat = new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.85, metalness: 0.25 });
    const magmaGlowMat = new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.8 });

    const magmaPlane = new THREE.Mesh(new THREE.PlaneGeometry(560, 1820), magmaGlowMat);
    magmaPlane.rotation.x = -Math.PI / 2;
    magmaPlane.position.set(0, -34, -810);
    group.add(magmaPlane);

    // Flanked 3D ruins in 3D section (z > -630), background-only (x < -8) in 2D section (z <= -630)!
    for (let i = 0; i < 64; i++) {
      const bz = -14 - i * 25;
      const h = 48 + (i % 4) * 16;
      const in2dSection = bz <= -630;
      const side = in2dSection ? -1 : i % 2 === 0 ? -1 : 1;
      const bx = side * (in2dSection ? 16 + (i % 3) * 10 : 23 + (i % 3) * 10);
      const bldg = new THREE.Mesh(new THREE.BoxGeometry(12, h, 14), ruinMat);
      bldg.position.set(bx, h * 0.5 - 30, bz);
      bldg.rotation.z = side * (0.06 + (i % 3) * 0.04);
      group.add(bldg);
    }

    // PART 1 (3D): Shattered Expressway (z: 12 .. -640)
    addDeck(0, -40, 14, 104, 0, 0);
    addBoostPad('1_6_bp1', 0, 0, -4, 0, -1, 56);
    addBoostPad('1_6_bp2', 0, 0, -52, 0, -1, 58);
    pushRingLine(0, 1.2, -10, 0, 1.2, -70, 10);

    addCurvedRamp('1_6_ramp1', 0, 0, -82, 10, 12);
    addDashRing('1_6_dr1', 0, 15, -104, 0, 0.16, -1, 60);
    addDeck(0, -176, 13, 120, 12, 8);
    checkpoints.push(new THREE.Vector3(0, 12.2, -124));
    addEnemy('1_6_e1', -2.5, 10.8, -176);
    addEnemy('1_6_e2', 2.5, 10.2, -190);
    addRedRing(1, 0, 12.4, -182);

    // 3D Burning Highway Grind Rail (-234..-366)
    addRail('1_6_rail_3d', [
      [0, 9.0, -234],
      [-9, 13.5, -276],
      [9, 14.5, -322],
      [0, 11.0, -364],
    ]);
    pushRingLine(-7, 14.5, -276, 7, 15.5, -322, 10);

    // 3D Shattered Overpass (-360..-524)
    addDeck(0, -442, 14, 164, 10, 14);
    checkpoints.push(new THREE.Vector3(0, 10.2, -372));
    addBoostPad('1_6_bp3', 0, 10.4, -386, 0, -1, 56);
    addEnemy('1_6_e3', 0, 13.2, -450, 'shield_guardian');
    addRedRing(2, 0, 15.5, -450);

    addCurvedRamp('1_6_ramp2', 0, 14, -512, 10, 12);
    addDashRing('1_6_dr2', 0, 28, -534, 0, 0.14, -1, 60);
    addDeck(0, -594, 12, 96, 22, 10);
    checkpoints.push(new THREE.Vector3(0, 21.8, -556));

    // PART 2 (2D MODE ENGAGED AT z <= -640): Narrow 2D Side-View Skyscraper Run!
    addDeck(0, -700, 5.6, 120, 10, 10);
    checkpoints.push(new THREE.Vector3(0, 10.2, -650));
    addBoostPad('1_6_bp4', 0, 10, -666, 0, -1, 52);
    addCrate('1_6_c1', 0, 10, -710);
    addSpring('1_6_sp1', 0, 10, -754, 0, 34, -18);

    // 2D Grinding Rail 1 over Burning Chasm (-770..-892)
    addRail('1_6_rail_2d_1', [
      [0, 19.0, -770],
      [0, 24.0, -830],
      [0, 19.0, -868],
      [0, 16.0, -890],
    ]);
    addRedRing(3, 0, 26.2, -830);
    pushRingLine(0, 25.2, -806, 0, 20.5, -868, 8);

    // 2D Ruined Truss Deck -> 3-Badnik Air Chain (-886..-1058)
    addDeck(0, -946, 5.6, 120, 15, 15);
    checkpoints.push(new THREE.Vector3(0, 15.2, -896));
    addBoostPad('1_6_bp5', 0, 15, -922, 0, -1, 52);
    addSpring('1_6_sp2', 0, 15, -1000, 0, 30, -20);
    addEnemy('1_6_e_air1', 0, 23.0, -1020);
    addEnemy('1_6_e_air2', 0, 24.0, -1036);
    addEnemy('1_6_e_air3', 0, 25.0, -1052);
    addRedRing(4, 0, 27.2, -1036);

    // 2D Magma Viaduct (-1062..-1244)
    addDeck(0, -1153, 5.8, 182, 18, 12);
    checkpoints.push(new THREE.Vector3(0, 18.2, -1074));
    addBoostPad('1_6_bp6', 0, 17.5, -1096, 0, -1, 54);
    addEnemy('1_6_e4', 0, 16.2, -1156);
    addEnemy('1_6_e5', 0, 14.5, -1202);
    addSpring('1_6_sp3', 0, 12, -1238, 0, 32, -18);

    // 2D High Skyscraper Rail 2 (-1254..-1394)
    addRail('1_6_rail_2d_2', [
      [0, 22.0, -1254],
      [0, 26.5, -1324],
      [0, 22.0, -1362],
      [0, 17.5, -1392],
    ]);
    addRedRing(5, 0, 28.5, -1324);

    // Final Collapse Skyscraper Runway (-1390..-1578)
    addDeck(0, -1484, 6.4, 188, 16, 16);
    checkpoints.push(new THREE.Vector3(0, 16.2, -1402));
    addBoostPad('1_6_bp7', 0, 16, -1426, 0, -1, 56);
    addBoostPad('1_6_bp8', 0, 16, -1518, 0, -1, 56);
    pushRingLine(0, 17.2, -1440, 0, 17.2, -1550, 12);
    goalPos = new THREE.Vector3(0, 18.8, -1566);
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
