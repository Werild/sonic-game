import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  BoostPad,
  CollectibleItem,
  CyberPortal,
  CyloopObelisk,
  DashRing,
  DynamicProp,
  EnemyEntity,
  GrindRail,
  LostKoco,
  NpcEntity,
  SolidCollider,
  SpeedGate,
  SpringPad,
  VerticalSurface,
} from './types';
import { WORLD_ACTIVITY_DEFS } from './worldActivities';
import {
  createEnemyModel,
  createKocoModel,
  createSageModel,
  createTailsModel,
  createWyvernModel,
} from './characters';
import { createGrassBladeMaterial, createTreeFoliageMaterial, ProceduralTextures } from './shaders';

// Analytical smooth 5x-expanded Kronos Island heightfield (~3,000m x 3,000m open world, ~5x area)
export function groundHeightAt(x: number, z: number): number {
  const r = Math.hypot(x, z);

  // Outer coastal shoreline falloff (~5x surface area compared to previous 465..580 radius)
  const islandMask = 1.0 - THREE.MathUtils.smoothstep(r, 1050, 1280);

  // Natural highland ridges, rolling meadows & gentle valleys
  const hills =
    Math.sin(x * 0.012) * Math.cos(z * 0.012) * 6.4 +
    Math.sin(x * 0.029 + 1.2) * Math.sin(z * 0.026 - 0.5) * 2.8 +
    Math.cos((x + z) * 0.0085) * 4.5;

  // 1. Flat Spawn Camp Valley around (0, 48)
  const startDist = Math.hypot(x - 0, z - 48);
  const startFlat = 1.0 - THREE.MathUtils.smoothstep(startDist, 20, 45);

  // 2. Northern Titan Citadel Plateau around (0, -158)
  const citadelDist = Math.hypot(x - 0, z + 158);
  const citadelPlateau = (1.0 - THREE.MathUtils.smoothstep(citadelDist, 28, 54)) * 18.5;

  // 3. Eastern Temple Ruins Plateau around (102, 18)
  const eastDist = Math.hypot(x - 102, z - 18);
  const eastPlateau = (1.0 - THREE.MathUtils.smoothstep(eastDist, 22, 42)) * 8.5;

  // 4. Western Waterfall Ridge around (-105, 16)
  const westDist = Math.hypot(x + 105, z - 16);
  const westPlateau = (1.0 - THREE.MathUtils.smoothstep(westDist, 22, 44)) * 10.0;

  // 5. Southern Coastal Overlook Ridge around (0, 125)
  const southDist = Math.hypot(x, z - 125);
  const southFlat = 1.0 - THREE.MathUtils.smoothstep(southDist, 18, 38);

  // 6. Mid-ring Regions
  const farNorthDist = Math.hypot(x, z + 325);
  const farNorthRidge = (1.0 - THREE.MathUtils.smoothstep(farNorthDist, 32, 74)) * 15.0;

  const farEastDist = Math.hypot(x - 245, z - 18);
  const farEastPlateau = (1.0 - THREE.MathUtils.smoothstep(farEastDist, 30, 68)) * 9.5;

  const farWestDist = Math.hypot(x + 250, z - 22);
  const farWestPlateau = (1.0 - THREE.MathUtils.smoothstep(farWestDist, 30, 72)) * 12.0;

  const southCapeDist = Math.hypot(x, z - 275);
  const southCapePlateau = (1.0 - THREE.MathUtils.smoothstep(southCapeDist, 26, 62)) * 7.5;

  const neBastionDist = Math.hypot(x - 205, z + 195);
  const neBastion = (1.0 - THREE.MathUtils.smoothstep(neBastionDist, 24, 56)) * 11.5;

  const nwBastionDist = Math.hypot(x + 205, z + 195);
  const nwBastion = (1.0 - THREE.MathUtils.smoothstep(nwBastionDist, 24, 56)) * 11.5;

  // 7. Vast 5x Outer Horizon Biomes (r = 550..980m)
  const northObsidianDist = Math.hypot(x, z + 680);
  const northObsidianRidge = (1.0 - THREE.MathUtils.smoothstep(northObsidianDist, 55, 130)) * 22.0;

  const eastDawnDist = Math.hypot(x - 620, z - 180);
  const eastDawnPlateau = (1.0 - THREE.MathUtils.smoothstep(eastDawnDist, 50, 120)) * 14.0;

  const eastWindDist = Math.hypot(x - 480, z + 260);
  const eastWindPlateau = (1.0 - THREE.MathUtils.smoothstep(eastWindDist, 45, 110)) * 12.5;

  const nwPineDist = Math.hypot(x + 480, z + 420);
  const nwPinePlateau = (1.0 - THREE.MathUtils.smoothstep(nwPineDist, 50, 120)) * 13.5;

  const westStormDist = Math.hypot(x + 620, z - 140);
  const westStormPlateau = (1.0 - THREE.MathUtils.smoothstep(westStormDist, 48, 115)) * 16.0;

  const swBeaconDist = Math.hypot(x + 440, z - 560);
  const swBeaconPlateau = (1.0 - THREE.MathUtils.smoothstep(swBeaconDist, 42, 100)) * 11.0;

  const seArchDist = Math.hypot(x - 360, z - 580);
  const seArchPlateau = (1.0 - THREE.MathUtils.smoothstep(seArchDist, 45, 105)) * 9.0;

  const baseH =
    5.0 +
    hills * (1.0 - startFlat * 0.85 - southFlat * 0.6) +
    citadelPlateau +
    eastPlateau +
    westPlateau +
    farNorthRidge +
    farEastPlateau +
    farWestPlateau +
    southCapePlateau +
    neBastion +
    nwBastion +
    northObsidianRidge +
    eastDawnPlateau +
    eastWindPlateau +
    nwPinePlateau +
    westStormPlateau +
    swBeaconPlateau +
    seArchPlateau;
  return baseH * islandMask - (1.0 - islandMask) * 9.5;
}

export function groundNormalAt(x: number, z: number, target = new THREE.Vector3()): THREE.Vector3 {
  const eps = 0.65;
  const hL = groundHeightAt(x - eps, z);
  const hR = groundHeightAt(x + eps, z);
  const hD = groundHeightAt(x, z - eps);
  const hU = groundHeightAt(x, z + eps);
  return target.set(hL - hR, 2 * eps, hD - hU).normalize();
}

const TERRAIN_MESH_SIZE = 3000;
const TERRAIN_MESH_SEGS = 420;
export const ARES_COMBINED_OFFSET_Z = -2750;
let renderedHeightGrid: Float32Array | null = null;
let renderedHeightSegs = TERRAIN_MESH_SEGS;
let kronosCachedGrid: Float32Array | null = null;
let kronosCachedSegs = TERRAIN_MESH_SEGS;
let aresCachedGrid: Float32Array | null = null;
let aresCachedSegs = TERRAIN_MESH_SEGS;

function sampleHeightGrid(
  grid: Float32Array | null,
  segs: number,
  x: number,
  z: number,
  fallbackFn: (px: number, pz: number) => number
): number {
  if (!grid) return fallbackFn(x, z);
  const half = TERRAIN_MESH_SIZE * 0.5;
  const cell = TERRAIN_MESH_SIZE / segs;
  const gx = (x + half) / cell;
  const gz = (z + half) / cell;
  if (gx < 0 || gz < 0 || gx >= segs || gz >= segs) {
    return fallbackFn(x, z);
  }
  const ix = Math.min(segs - 1, Math.max(0, Math.floor(gx)));
  const iz = Math.min(segs - 1, Math.max(0, Math.floor(gz)));
  const u = gx - ix;
  const v = gz - iz;
  const stride = segs + 1;
  const i00 = iz * stride + ix;
  const h00 = grid[i00];
  const h10 = grid[i00 + 1];
  const h01 = grid[i00 + stride];
  const h11 = grid[i00 + stride + 1];

  // Matches Three.js PlaneGeometry quad diagonal (1,0)-(0,1)
  if (u + v <= 1.0) {
    return h00 + u * (h10 - h00) + v * (h01 - h00);
  }
  return h11 + (1.0 - u) * (h01 - h11) + (1.0 - v) * (h10 - h11);
}

// Exact barycentric height on the rendered terrain triangles so Sonic never clips beneath concave bends
export function renderedGroundHeightAt(x: number, z: number): number {
  return sampleHeightGrid(renderedHeightGrid, renderedHeightSegs, x, z, groundHeightAt);
}

export function renderedGroundNormalAt(x: number, z: number, target = new THREE.Vector3()): THREE.Vector3 {
  const eps = 0.65;
  const hL = renderedGroundHeightAt(x - eps, z);
  const hR = renderedGroundHeightAt(x + eps, z);
  const hD = renderedGroundHeightAt(x, z - eps);
  const hU = renderedGroundHeightAt(x, z + eps);
  return target.set(hL - hR, 2 * eps, hD - hU).normalize();
}

export const HYPER_BRIDGE_START_Z = -856;
export const HYPER_BRIDGE_END_Z = -1934;
export const HYPER_BRIDGE_HALF_WIDTH = 11.4;

export function hyperBridgeCurveY(z: number): number {
  const span = HYPER_BRIDGE_START_Z - HYPER_BRIDGE_END_Z;
  const t = THREE.MathUtils.clamp((HYPER_BRIDGE_START_Z - z) / span, 0, 1);
  const startY = groundHeightAt(0, HYPER_BRIDGE_START_Z) + 0.12;
  const endY = aresGroundHeightAt(0, HYPER_BRIDGE_END_Z - ARES_COMBINED_OFFSET_Z) + 0.12;
  const edgeSmooth = Math.sin(Math.min(t, 1 - t) * Math.PI * 0.5);
  const arch = Math.sin(t * Math.PI) * 18.0 + edgeSmooth * 1.35;
  return THREE.MathUtils.lerp(startY, endY, t) + arch;
}

export function hyperBridgeSurfaceHeightAt(
  x: number,
  z: number,
  curY?: number,
  prevY?: number
): number | null {
  if (
    Math.abs(x) > HYPER_BRIDGE_HALF_WIDTH ||
    z > HYPER_BRIDGE_START_Z + 1.0 ||
    z < HYPER_BRIDGE_END_Z - 1.0
  ) {
    return null;
  }
  const bridgeY = hyperBridgeCurveY(z);
  if (curY !== undefined) {
    const refY = prevY !== undefined ? Math.max(curY, prevY) : curY;
    if (refY < bridgeY - 3.2) {
      return null;
    }
  }
  return bridgeY;
}

export const SKY_ARENA_Y = 148;
export const SKY_ARENA_RADIUS = 36;
export const SKY_ARENA_COMBINED_Z = -1395;
export const SKY_ARENA_KRONOS_Z = -60;

export function skyArenaSurfaceHeightAt(
  x: number,
  z: number,
  arenaZ: number,
  curY?: number,
  prevY?: number
): number | null {
  if (Math.hypot(x, z - arenaZ) > SKY_ARENA_RADIUS) {
    return null;
  }
  if (curY !== undefined) {
    const refY = prevY !== undefined ? Math.max(curY, prevY) : curY;
    if (refY < SKY_ARENA_Y - 5.5) {
      return null;
    }
  }
  return SKY_ARENA_Y;
}

export interface FlankPlatformDef {
  id: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  theme: 'aero' | 'cyber' | 'dock';
}

export const MULTIPLAYER_FLANK_PLATFORMS: FlankPlatformDef[] = [
  // West Strait — "Штормовой Аэро-Колизей" (Aero Slingshot Islands)
  { id: 'west_alpha', x: -118, y: 22, z: -1180, radius: 24, theme: 'aero' },
  { id: 'west_citadel', x: -215, y: 46, z: -1395, radius: 34, theme: 'aero' },
  { id: 'west_spire', x: -118, y: 74, z: -1610, radius: 24, theme: 'aero' },
  // East Strait — "Неоновая Гипер-Петля" (Cyber Sea Speedway)
  { id: 'east_launch', x: 115, y: 16, z: -1180, radius: 22, theme: 'cyber' },
  { id: 'east_plaza', x: 225, y: 32, z: -1395, radius: 36, theme: 'cyber' },
  { id: 'east_skydeck', x: 115, y: 62, z: -1610, radius: 23, theme: 'cyber' },
  // Coastal Beacon Launch Docks lifted cleanly above coastal trees & bushes
  { id: 'dock_kronos_w', x: -112, y: 14, z: -872, radius: 14, theme: 'dock' },
  { id: 'dock_kronos_e', x: 112, y: 14, z: -872, radius: 14, theme: 'dock' },
  { id: 'dock_ares_w', x: -112, y: 18, z: -1918, radius: 14, theme: 'dock' },
  { id: 'dock_ares_e', x: 112, y: 18, z: -1918, radius: 14, theme: 'dock' },
];

export function flankPlatformHeightAt(
  x: number,
  z: number,
  curY?: number,
  prevY?: number
): number | null {
  if (z > -840 || z < -1950 || Math.abs(x) < 72 || Math.abs(x) > 290) {
    return null;
  }
  let best: number | null = null;
  const refY = curY !== undefined ? (prevY !== undefined ? Math.max(curY, prevY) : curY) : undefined;
  for (let i = 0; i < MULTIPLAYER_FLANK_PLATFORMS.length; i++) {
    const p = MULTIPLAYER_FLANK_PLATFORMS[i];
    const dx = x - p.x;
    const dz = z - p.z;
    if (dx * dx + dz * dz > p.radius * p.radius) continue;
    if (refY !== undefined && refY < p.y - 4.8) continue;
    if (best === null || p.y > best) best = p.y;
  }
  return best;
}

export function combinedGroundHeightAt(
  x: number,
  z: number,
  curY?: number,
  prevY?: number
): number {
  const terrainY =
    z >= ARES_COMBINED_OFFSET_Z * 0.5
      ? sampleHeightGrid(kronosCachedGrid, kronosCachedSegs, x, z, groundHeightAt)
      : sampleHeightGrid(
          aresCachedGrid,
          aresCachedSegs,
          x,
          z - ARES_COMBINED_OFFSET_Z,
          aresGroundHeightAt
        );
  let best = terrainY;
  const bridgeY = hyperBridgeSurfaceHeightAt(x, z, curY, prevY);
  if (bridgeY !== null) {
    best = Math.max(best, bridgeY);
  }
  const arenaY = skyArenaSurfaceHeightAt(x, z, SKY_ARENA_COMBINED_Z, curY, prevY);
  if (arenaY !== null) {
    best = Math.max(best, arenaY);
  }
  const flankY = flankPlatformHeightAt(x, z, curY, prevY);
  if (flankY !== null) {
    best = Math.max(best, flankY);
  }
  return best;
}

export function combinedGroundNormalAt(
  x: number,
  z: number,
  target = new THREE.Vector3(),
  curY?: number
): THREE.Vector3 {
  const eps = 0.65;
  const hL = combinedGroundHeightAt(x - eps, z, curY);
  const hR = combinedGroundHeightAt(x + eps, z, curY);
  const hD = combinedGroundHeightAt(x, z - eps, curY);
  const hU = combinedGroundHeightAt(x, z + eps, curY);
  return target.set(hL - hR, 2 * eps, hD - hU).normalize();
}

export function getBiomeName(
  x: number,
  z: number,
  zone: 'kronos' | 'ares_city' | 'combined' = 'kronos'
): string {
  if (zone === 'combined') {
    if (Math.abs(x) < 34 && z <= -860 && z >= -1900) {
      return 'Трансокеанский Гипер-Мост';
    }
    if (z < ARES_COMBINED_OFFSET_Z * 0.5) {
      return getBiomeName(x, z - ARES_COMBINED_OFFSET_Z, 'ares_city');
    }
    return getBiomeName(x, z, 'kronos');
  }
  if (zone === 'ares_city') {
    if (Math.hypot(x, z - 48) < 34) return 'Центральная Плаза Пробуждения';
    if (Math.hypot(x, z + 165) < 58) return 'Цитадель Колосса Виверн';
    if (Math.hypot(x - 95, z - 60) < 55) return 'Восточный Деловой Квартал';
    if (Math.hypot(x + 100, z - 65) < 58) return 'Западные Башни и Джунгли';
    if (Math.hypot(x - 140, z + 60) < 64) return 'Заросший Финансовый Сектор';
    if (Math.hypot(x + 150, z + 75) < 68) return 'Разрушенная Автострада Запада';
    if (Math.hypot(x, z + 325) < 75) return 'Северный Промышленный Парк';
    if (Math.hypot(x, z - 265) < 72) return 'Южный Затопленный Порт';
    if (Math.hypot(x - 260, z - 15) < 75) return 'Восточные Джунгли Мегаполиса';
    if (Math.hypot(x + 260, z - 15) < 75) return 'Западный Каскад Небоскрёбов';
    if (Math.hypot(x, z) > 920) return 'Разрушенное Побережье Ареса';
    if (Math.abs(x) < 18 || Math.abs(z - 18) < 18) return 'Главный Разрушенный Проспект';
    return 'Заросший Мегаполис Арес';
  }

  if (Math.hypot(x, z + 680) < 110) return 'Северный Обсидиановый Хребет';
  if (Math.hypot(x - 620, z - 180) < 105) return 'Восточный Храм Рассвета';
  if (Math.hypot(x - 480, z + 260) < 95) return 'Солнечное Плато Ветров';
  if (Math.hypot(x + 480, z + 420) < 105) return 'Хвойная Чаща Эхо';
  if (Math.hypot(x + 620, z - 140) < 100) return 'Западный Каньон Бурь';
  if (Math.hypot(x + 440, z - 560) < 92) return 'Юго-Западный Утёс Маяка';
  if (Math.hypot(x - 360, z - 580) < 95) return 'Бухта Древнего Архипелага';
  if (Math.hypot(x, z + 325) < 62) return 'Дальний Северный Хребет';
  if (Math.hypot(x - 205, z + 195) < 52) return 'Северо-Восточный Бастион';
  if (Math.hypot(x + 205, z + 195) < 52) return 'Северо-Западный Бастион';
  if (Math.hypot(x - 245, z - 18) < 64) return 'Восточный Древний Лес';
  if (Math.hypot(x + 250, z - 22) < 66) return 'Западное Высокогорье';
  if (Math.hypot(x, z - 275) < 58) return 'Южный Мыс и Маяк';
  if (Math.hypot(x, z + 158) < 48) return 'Цитадель Титана Гиганто';
  if (Math.hypot(x - 102, z - 18) < 42) return 'Храм Восточных Руин';
  if (Math.hypot(x + 105, z - 16) < 44) return 'Каскад Водопадов';
  if (z > 100 && Math.hypot(x, z) < 880) return 'Лазурное Побережье';
  if (Math.hypot(x, z - 48) < 28) return 'Лагерь Пробуждения';
  if (Math.hypot(x, z) > 920) return 'Прибрежные Скалы';
  return 'Изумрудное Нагорье';
}

export interface RingInstanceData {
  position: THREE.Vector3;
  collected: boolean;
  respawnTimer: number;
  baseY: number;
}

export interface WorldData {
  kronosGroup: THREE.Group;
  verticalSurfaces: VerticalSurface[];
  solidColliders: SolidCollider[];
  dynamicProps: DynamicProp[];
  grindRails: GrindRail[];
  springs: SpringPad[];
  dashRings: DashRing[];
  boostPads: BoostPad[];
  collectibles: CollectibleItem[];
  enemies: EnemyEntity[];
  npcs: NpcEntity[];
  portals: CyberPortal[];
  rings: RingInstanceData[];
  ringInstancedMesh: THREE.InstancedMesh;
  floatingMonoliths: THREE.Mesh[];
  speedGates: SpeedGate[];
  lostKocos: LostKoco[];
  cyloopObelisks: CyloopObelisk[];
  patrolEnemyIds: string[];
  emeraldBeams: Map<string, THREE.Mesh>;
  skyArenaCenter?: { x: number; y: number; z: number; radius: number };
  updateWorldVisuals: (
    time: number,
    dt: number,
    playerPos?: THREE.Vector3,
    windStrength?: number,
    cameraPos?: THREE.Vector3,
    qualityScale?: number
  ) => void;
}

function buildSkyArenaStructure(
  parentGroup: THREE.Group,
  centerZ: number,
  solidColliders: SolidCollider[],
  springs: SpringPad[]
): { arenaGroup: THREE.Group; updateArena: (time: number) => void } {
  const arenaGroup = new THREE.Group();
  arenaGroup.position.set(0, SKY_ARENA_Y, centerZ);
  parentGroup.add(arenaGroup);

  // Translucent cyber-glass battle deck so fighters see Kronos, Bridge, Ocean, and Ares far below
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0ea5e9,
    emissive: 0x0369a1,
    emissiveIntensity: 0.25,
    transparent: true,
    opacity: 0.28,
    roughness: 0.12,
    metalness: 0.15,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const deckGlass = new THREE.Mesh(new THREE.CircleGeometry(SKY_ARENA_RADIUS - 0.8, 48), glassMat);
  deckGlass.rotation.x = -Math.PI / 2;
  deckGlass.position.y = -0.02;
  arenaGroup.add(deckGlass);

  // Concentric neon cyber-lattice rings & central fighting crest
  const cyanNeonMat = new THREE.MeshStandardMaterial({
    color: 0x22e8ff,
    emissive: 0x00c8ff,
    emissiveIntensity: 1.7,
    roughness: 0.2,
  });
  const roseNeonMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xe11d48,
    emissiveIntensity: 1.6,
    roughness: 0.2,
  });
  const darkFrameMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.35,
    metalness: 0.82,
  });

  [10, 22, SKY_ARENA_RADIUS - 1.2].forEach((rad, idx) => {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(rad - (idx === 2 ? 0.9 : 0.28), rad, 48),
      idx === 1 ? roseNeonMat : cyanNeonMat
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.03;
    arenaGroup.add(ring);
  });

  // Radial glass support ribs underneath (keeps center clear so world below shines through)
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.1, SKY_ARENA_RADIUS * 2 - 2), darkFrameMat);
    rib.position.y = -0.62;
    rib.rotation.y = ang;
    arenaGroup.add(rib);
  }

  // Outer solid steel battle rim (with 4 open knock-out gaps on N/S/E/W!)
  const rimTorus = new THREE.Mesh(new THREE.TorusGeometry(SKY_ARENA_RADIUS, 1.05, 10, 48), darkFrameMat);
  rimTorus.rotation.x = Math.PI / 2;
  rimTorus.position.y = -0.45;
  arenaGroup.add(rimTorus);

  // Underside giant anti-gravity turbine halo
  const haloRing = new THREE.Mesh(new THREE.TorusGeometry(20, 0.55, 8, 36), cyanNeonMat);
  haloRing.rotation.x = Math.PI / 2;
  haloRing.position.y = -3.8;
  arenaGroup.add(haloRing);

  // 4 Corner Energy Pylons (solid colliders for cover & wall-bounces) + Inward Recovery Springs
  const pylonAngles = [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75];
  pylonAngles.forEach((ang, idx) => {
    const px = Math.cos(ang) * 26.5;
    const pz = Math.sin(ang) * 26.5;
    const pylon = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.8, 13.5, 10), darkFrameMat);
    pylon.position.set(px, 6.75, pz);
    const pylonGlow = new THREE.Mesh(
      new THREE.CylinderGeometry(1.52, 1.52, 1.6, 10),
      idx % 2 === 0 ? cyanNeonMat : roseNeonMat
    );
    pylonGlow.position.set(px, 12.2, pz);
    arenaGroup.add(pylon, pylonGlow);

    solidColliders.push({
      id: `sky_arena_pylon_${centerZ}_${idx}`,
      kind: 'cylinder',
      x: px,
      z: centerZ + pz,
      radius: 1.75,
      minY: SKY_ARENA_Y - 1,
      maxY: SKY_ARENA_Y + 13.5,
      walkableTop: true,
    });

    // Edge recovery bounce spring inside each quadrant
    const spAng = ang + Math.PI * 0.25;
    const sx = Math.cos(spAng) * 31.5;
    const sz = Math.sin(spAng) * 31.5;
    const spGroup = new THREE.Group();
    spGroup.position.set(sx, 0.2, sz);
    const spBase = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.7, 0.35, 14), darkFrameMat);
    const spTop = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 0.22, 14), roseNeonMat);
    spTop.position.y = 0.28;
    spGroup.add(spBase, spTop);
    arenaGroup.add(spGroup);
    springs.push({
      id: `sky_arena_spring_${centerZ}_${idx}`,
      position: new THREE.Vector3(sx, SKY_ARENA_Y + 0.35, centerZ + sz),
      impulse: new THREE.Vector3(-Math.cos(spAng) * 26, 26, -Math.sin(spAng) * 26),
      mesh: spGroup,
      cooldown: 0,
    });
  });

  // Floating Holo-Crown above arena center
  const crownHolo = new THREE.Mesh(new THREE.OctahedronGeometry(2.2, 0), cyanNeonMat);
  crownHolo.position.set(0, 14, 0);
  arenaGroup.add(crownHolo);

  const updateArena = (time: number) => {
    haloRing.rotation.z = time * 0.45;
    crownHolo.rotation.y = time * 1.4;
    crownHolo.position.y = 14 + Math.sin(time * 2.2) * 0.9;
  };

  return { arenaGroup, updateArena };
}

export function buildKronosWorld(
  scene: THREE.Scene,
  textures: ProceduralTextures,
  terrainMaterial: THREE.MeshStandardMaterial,
  compactMode = false,
  includeDistantHorizon = true
): WorldData {
  const kronosGroup = new THREE.Group();
  scene.add(kronosGroup);
  const worldScene = kronosGroup;

  const verticalSurfaces: VerticalSurface[] = [];
  const solidColliders: SolidCollider[] = [];
  const dynamicProps: DynamicProp[] = [];
  const grindRails: GrindRail[] = [];
  const springs: SpringPad[] = [];
  const dashRings: DashRing[] = [];
  const boostPads: BoostPad[] = [];
  const collectibles: CollectibleItem[] = [];
  const enemies: EnemyEntity[] = [];
  const npcs: NpcEntity[] = [];
  const portals: CyberPortal[] = [];
  const floatingMonoliths: THREE.Mesh[] = [];
  const speedGates: SpeedGate[] = [];
  const lostKocos: LostKoco[] = [];
  const cyloopObelisks: CyloopObelisk[] = [];
  const patrolEnemyIds: string[] = [];
  const emeraldBeams = new Map<string, THREE.Mesh>();

  const addCylCollider = (
    id: string,
    x: number,
    z: number,
    radius: number,
    minY: number,
    maxY: number,
    walkableTop = false
  ) => {
    solidColliders.push({
      id,
      kind: 'cylinder',
      x,
      z,
      radius,
      minY,
      maxY,
      walkableTop,
    });
  };

  const addBoxCollider = (
    id: string,
    x: number,
    z: number,
    halfX: number,
    halfZ: number,
    rotY: number,
    minY: number,
    maxY: number,
    walkableTop = false
  ) => {
    solidColliders.push({
      id,
      kind: 'box',
      x,
      z,
      halfX,
      halfZ,
      rotY,
      minY,
      maxY,
      walkableTop,
    });
  };

  // 1. 5x-Expanded High-Resolution Open-World Terrain Mesh (3,000m x 3,000m)
  const terrainSize = TERRAIN_MESH_SIZE;
  const segs = compactMode ? 240 : TERRAIN_MESH_SEGS;
  renderedHeightSegs = segs;
  kronosCachedSegs = segs;
  const terrainGeo = new THREE.PlaneGeometry(terrainSize, terrainSize, segs, segs);
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position;
  const heightGrid = new Float32Array(posAttr.count);
  const colors = new Float32Array(posAttr.count * 3);
  const tmpColor = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i);
    const vy = groundHeightAt(vx, vz);
    posAttr.setY(i, vy);
    heightGrid[i] = vy;

    const n = Math.sin(vx * 0.022) * Math.cos(vz * 0.022);
    if (vy > 19.5) {
      tmpColor.setRGB(0.42, 0.53, 0.6);
    } else {
      tmpColor.setRGB(0.56 + n * 0.09, 0.8 + n * 0.09, 0.52);
    }
    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }
  renderedHeightGrid = heightGrid;
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMaterial);
  terrainMesh.receiveShadow = true;
  worldScene.add(terrainMesh);

  // Distant Outer Horizon Mountain Ring (merged into single draw call)
  const horizonMat = new THREE.MeshStandardMaterial({
    color: 0x222c40,
    roughness: 0.92,
    metalness: 0.05,
  });
  const mountainParts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    // Leave wide northern sea bay open so the Overgrown Ruined Metropolis skyline is clearly visible in Chapter 1
    if (Math.sin(a) < -0.38) continue;
    const dist = 1660 + (i % 4) * 145;
    const h = 155 + (i % 4) * 62;
    const peak = new THREE.ConeGeometry(185 + (i % 3) * 48, h, 7);
    const peakNon = peak.index ? peak.toNonIndexed() : peak;
    peakNon.rotateY(a);
    peakNon.translate(Math.cos(a) * dist, h * 0.36 - 14, Math.sin(a) * dist);
    mountainParts.push(peakNon);
  }
  const mergedMountains = mergeGeometries(mountainParts, false);
  if (mergedMountains) {
    worldScene.add(new THREE.Mesh(mergedMountains, horizonMat));
  }

  // Shared PBR Materials for Ancient Cyber Structures
  const stoneMat = new THREE.MeshStandardMaterial({
    map: textures.stoneAlbedo,
    normalMap: textures.stoneNormal,
    normalScale: new THREE.Vector2(1.0, 1.0),
    roughness: 0.8,
    metalness: 0.12,
  });
  const cyberWallMat = new THREE.MeshStandardMaterial({
    map: textures.cyberWallAlbedo,
    emissiveMap: textures.cyberWallEmissive,
    emissive: new THREE.Color(0x00c8e8),
    emissiveIntensity: 0.68,
    roughness: 0.36,
    metalness: 0.58,
  });
  const cyanTrimMat = new THREE.MeshStandardMaterial({
    color: 0x00d8f0,
    emissive: 0x00a8dd,
    emissiveIntensity: 0.82,
    roughness: 0.22,
    metalness: 0.78,
  });

  // 2. Runnable Vertical Surfaces (Also Solid Colliders)
  const addVerticalWall = (
    id: string,
    x: number,
    z: number,
    width: number,
    height: number,
    depth: number,
    rotY = 0
  ) => {
    const gy = groundHeightAt(x, z);
    const group = new THREE.Group();
    group.position.set(x, gy - 0.5, z);
    group.rotation.y = rotY;

    const core = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), cyberWallMat);
    core.position.y = height / 2;
    core.castShadow = true;
    core.receiveShadow = true;
    group.add(core);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(width + 0.8, 0.7, depth + 0.8), stoneMat);
    cap.position.y = height + 0.35;
    cap.receiveShadow = true;
    group.add(cap);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(width + 0.9, 0.22, depth + 0.9), cyanTrimMat);
    trim.position.y = height + 0.05;
    group.add(trim);

    worldScene.add(group);
    verticalSurfaces.push({
      id,
      kind: 'box_wall',
      position: new THREE.Vector3(x, gy - 0.5, z),
      halfSize: new THREE.Vector3(width / 2, height, depth / 2),
      rotationY: rotY,
      height: height + 0.7,
    });
    addBoxCollider(id + '_solid', x, z, width / 2 + 0.15, depth / 2 + 0.15, rotY, gy - 1, gy + height + 0.25, true);
  };

  addVerticalWall('monolith_wall_1', 24, -22, 11, 15, 5.5, -0.35);
  addVerticalWall('citadel_wall', 0, -96, 20, 17, 6, 0);
  addVerticalWall('east_ruin_wall', 82, 18, 11, 13, 4.8, Math.PI * 0.45);
  addVerticalWall('west_canyon_wall', -62, -16, 12, 14, 5, 0.5);
  // New outer 5x-expansion vertical monolith walls
  addVerticalWall('far_east_wall', 225, 16, 14, 18, 5.5, Math.PI * 0.5);
  addVerticalWall('far_west_wall', -220, 22, 14, 18, 5.5, Math.PI * 0.5);
  addVerticalWall('far_north_gate_wall', 0, -275, 22, 18, 6.0, 0);
  addVerticalWall('south_cape_wall', 0, 232, 16, 15, 5.2, 0);
  addVerticalWall('outer_north_obsidian_wall', 0, -610, 26, 22, 6.5, 0);
  addVerticalWall('outer_east_dawn_wall', 565, 170, 18, 20, 6.0, Math.PI * 0.48);
  addVerticalWall('outer_west_storm_wall', -560, 145, 18, 20, 6.0, -Math.PI * 0.45);
  addVerticalWall('outer_south_arch_wall', 340, 520, 16, 18, 5.5, 0.35);

  const addVerticalTower = (id: string, x: number, z: number, radius: number, height: number) => {
    const gy = groundHeightAt(x, z);
    const group = new THREE.Group();
    group.position.set(x, gy - 0.5, z);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 1.04, height, 20), cyberWallMat);
    shaft.position.y = height / 2;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    group.add(shaft);

    const deck = new THREE.Mesh(new THREE.CylinderGeometry(radius + 2.4, radius + 1.2, 1.4, 20), stoneMat);
    deck.position.y = height + 0.7;
    deck.receiveShadow = true;
    group.add(deck);

    const halo = new THREE.Mesh(new THREE.TorusGeometry(radius + 2.3, 0.25, 10, 32), cyanTrimMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.y = height + 1.2;
    group.add(halo);

    worldScene.add(group);
    verticalSurfaces.push({
      id,
      kind: 'cylinder_tower',
      position: new THREE.Vector3(x, gy - 0.5, z),
      radius: radius + 0.2,
      height: height + 1.4,
    });
    addCylCollider(id + '_solid', x, z, radius + 0.25, gy - 1, gy + height + 0.9, true);
  };

  addVerticalTower('spire_tower_east', 56, -86, 5.4, 34);
  addVerticalTower('spire_tower_west', -56, -86, 5.4, 30);
  // Outer Towers across the 5x island
  addVerticalTower('south_lighthouse_tower', 0, 282, 6.2, 36);
  addVerticalTower('far_north_obelisk_e', 44, -328, 5.6, 36);
  addVerticalTower('far_north_obelisk_w', -44, -328, 5.6, 36);
  addVerticalTower('ne_bastion_tower', 205, -195, 5.8, 32);
  addVerticalTower('nw_bastion_tower', -205, -195, 5.8, 32);
  addVerticalTower('obsidian_spire', 0, -685, 7.0, 44);
  addVerticalTower('east_dawn_spire', 625, 180, 6.4, 38);
  addVerticalTower('west_storm_spire', -620, 140, 6.4, 38);
  addVerticalTower('sw_beacon_lighthouse', -440, 560, 6.8, 42);
  addVerticalTower('se_arch_spire', 360, 580, 6.0, 34);

  // Curved Quarter-Pipe Sky Ramps (smooth 24-step arc matching physics collision radius 1:1)
  const addCurvedRamp = (id: string, x: number, z: number, dirX: number, dirZ: number, width: number, radius: number) => {
    const gy = renderedGroundHeightAt(x, z);
    const dir = new THREE.Vector3(dirX, 0, dirZ).normalize();
    const angle = Math.atan2(dir.x, dir.z);

    const shape = new THREE.Shape();
    const steps = 24;
    shape.moveTo(0, 0);
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * (Math.PI / 2);
      const px = Math.sin(t) * radius;
      const py = radius - Math.cos(t) * radius;
      shape.lineTo(px, py);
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
    mesh.position.set(x, gy - 0.12, z);
    mesh.rotation.y = angle;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    worldScene.add(mesh);

    verticalSurfaces.push({
      id,
      kind: 'curved_ramp',
      position: new THREE.Vector3(x, gy - 0.12, z),
      rampDir: dir,
      rampWidth: width,
      rampRadius: radius,
    });
  };

  addCurvedRamp('curved_ramp_meadow', -28, 4, 0, -1, 8.5, 12.5);
  addCurvedRamp('curved_ramp_waterfall', -86, 32, 0.35, -1, 8.5, 14.5);
  addCurvedRamp('curved_ramp_far_east', 200, 42, 0.65, -0.75, 9.5, 15.0);
  addCurvedRamp('curved_ramp_far_west', -205, 48, -0.55, -0.82, 9.5, 15.0);
  addCurvedRamp('curved_ramp_far_north', 0, -242, 0, -1, 10.5, 16.0);

  // 3. Ancient Cyber Grind Rails Linking All Inner & Outer Regions
  const railMat = new THREE.MeshStandardMaterial({
    color: 0x00e0f5,
    emissive: 0x0099dd,
    emissiveIntensity: 0.85,
    roughness: 0.22,
    metalness: 0.82,
  });
  const addRail = (id: string, pts: [number, number, number][]) => {
    const vectors = pts.map(([px, pyOffset, pz]) => new THREE.Vector3(px, groundHeightAt(px, pz) + pyOffset, pz));
    const curve = new THREE.CatmullRomCurve3(vectors);
    const tubeGeo = new THREE.TubeGeometry(curve, 84, 0.24, 8, false);
    const railMesh = new THREE.Mesh(tubeGeo, railMat);
    railMesh.castShadow = true;
    worldScene.add(railMesh);

    for (let i = 0; i <= 6; i++) {
      const p = curve.getPointAt(i / 6);
      const gh = groundHeightAt(p.x, p.z);
      const h = p.y - gh;
      if (h > 0.8) {
        const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.48, h, 8), stoneMat);
        pylon.position.set(p.x, gh + h / 2, p.z);
        worldScene.add(pylon);
        addCylCollider(`${id}_pylon_${i}`, p.x, p.z, 0.5, gh - 0.5, p.y, false);
      }
    }

    grindRails.push({ id, curve, length: curve.getLength() });
  };

  addRail('rail_meadow_east', [
    [16, 3.0, 44],
    [44, 7.2, 36],
    [72, 9.2, 26],
    [94, 4.5, 16],
  ]);
  addRail('rail_spire_bridge', [
    [56, 35.5, -86],
    [34, 31.0, -108],
    [14, 24.5, -126],
    [0, 19.5, -140],
  ]);
  addRail('rail_coast_loop', [
    [-82, 5.2, 112],
    [-35, 10.5, 146],
    [35, 10.5, 146],
    [82, 5.2, 112],
  ]);
  addRail('rail_west_canyon', [
    [-42, 4.5, 22],
    [-68, 9.0, 26],
    [-92, 6.5, 18],
  ]);
  // Long Highway Express Rails across the 5x Island!
  addRail('rail_east_highway', [
    [116, 5.0, 18],
    [162, 12.5, 8],
    [206, 15.0, 12],
    [245, 5.5, 18],
  ]);
  addRail('rail_west_highway', [
    [-118, 5.0, 16],
    [-165, 13.0, 26],
    [-212, 16.0, 20],
    [-250, 6.0, 22],
  ]);
  addRail('rail_south_lighthouse', [
    [0, 5.0, 148],
    [28, 12.0, 198],
    [18, 18.0, 246],
    [0, 37.5, 282],
  ]);
  addRail('rail_far_north_sky', [
    [0, 6.0, -196],
    [22, 18.0, -248],
    [38, 28.0, -296],
    [44, 37.5, -328],
  ]);
  addRail('rail_outer_north_express', [
    [0, 8.0, -355],
    [-28, 20.0, -470],
    [24, 24.0, -575],
    [0, 45.5, -685],
  ]);
  addRail('rail_outer_east_express', [
    [260, 7.0, 25],
    [390, 18.0, 80],
    [510, 24.0, 135],
    [625, 39.5, 180],
  ]);
  addRail('rail_outer_west_express', [
    [-265, 7.0, 30],
    [-395, 19.0, 75],
    [-510, 24.0, 110],
    [-620, 39.5, 140],
  ]);
  addRail('rail_outer_south_coast', [
    [-440, 43.0, 560],
    [-190, 22.0, 585],
    [110, 18.0, 590],
    [360, 35.5, 580],
  ]);

  // 4. Floating Monoliths & Logical Region Landmarks
  const monoGeo = new THREE.CylinderGeometry(1.9, 2.5, 15, 6);
  const monolithCoords: [number, number, number][] = [
    [-82, 32, -32],
    [125, 28, 65],
    [235, 42, -95],
    [-235, 44, -95],
    [140, 34, 210],
    [-140, 34, 210],
    [0, 44, 320],
    [480, 48, -260],
    [-480, 52, -420],
    [620, 54, 180],
    [-620, 56, 140],
    [0, 68, -680],
    [-440, 50, 560],
    [360, 44, 580],
  ];
  monolithCoords.forEach(([mx, my, mz], idx) => {
    const mesh = new THREE.Mesh(monoGeo, idx % 2 === 0 ? stoneMat : cyberWallMat);
    mesh.position.set(mx, my, mz);
    mesh.rotation.set(0.08 * (idx % 2 ? 1 : -1), idx * 0.7, 0.05);
    mesh.castShadow = true;
    worldScene.add(mesh);
    floatingMonoliths.push(mesh);
  });

  // Grand Stone Archways
  const addArchway = (id: string, x: number, z: number, rotY = 0) => {
    const gy = groundHeightAt(x, z);
    const g = new THREE.Group();
    g.position.set(x, gy, z);
    g.rotation.y = rotY;
    const pL = new THREE.Mesh(new THREE.BoxGeometry(1.8, 9, 1.8), stoneMat);
    pL.position.set(-6, 4.3, 0);
    pL.castShadow = true;
    pL.receiveShadow = true;
    const pR = new THREE.Mesh(new THREE.BoxGeometry(1.8, 9, 1.8), stoneMat);
    pR.position.set(6, 4.3, 0);
    pR.castShadow = true;
    pR.receiveShadow = true;
    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(15.2, 1.6, 2.2), stoneMat);
    topBeam.position.set(0, 9.2, 0);
    topBeam.castShadow = true;
    const trim = new THREE.Mesh(new THREE.BoxGeometry(15.4, 0.25, 2.3), cyanTrimMat);
    trim.position.set(0, 8.4, 0);
    g.add(pL, pR, topBeam, trim);
    worldScene.add(g);

    const c = Math.cos(rotY);
    const s = Math.sin(rotY);
    addBoxCollider(id + '_L', x - 6 * c, z + 6 * s, 0.95, 0.95, rotY, gy - 1, gy + 9.5, true);
    addBoxCollider(id + '_R', x + 6 * c, z - 6 * s, 0.95, 0.95, rotY, gy - 1, gy + 9.5, true);
    addBoxCollider(id + '_beam', x, z, 7.6, 1.15, rotY, gy + 8.3, gy + 10.1, true);
  };
  addArchway('spawn_welcome_gate', 0, 34, 0);
  addArchway('south_coast_gate', 0, 114, 0);
  addArchway('south_cape_gate', 0, 206, 0);
  addArchway('east_forest_gate', 180, 18, Math.PI / 2);
  addArchway('west_highland_gate', -180, 18, Math.PI / 2);
  addArchway('far_north_gate', 0, -225, 0);

  // Western Waterfall Cascade (Inner) + Outer Grand Cascade
  const waterfallMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.56,
  });
  const foamMat = new THREE.MeshBasicMaterial({
    color: 0xcbeeff,
    transparent: true,
    opacity: 0.36,
  });

  const addWaterfallSet = (prefix: string, x: number, z: number, rotY: number, scale = 1) => {
    const gy = groundHeightAt(x, z);
    const wf = new THREE.Mesh(new THREE.BoxGeometry(12 * scale, 18 * scale, 1.4), waterfallMat);
    wf.position.set(x, gy + 2.5, z);
    wf.rotation.y = rotY;
    const fm = new THREE.Mesh(new THREE.BoxGeometry(7 * scale, 18.2 * scale, 1.7), foamMat);
    fm.position.set(x, gy + 2.5, z);
    fm.rotation.y = rotY;
    worldScene.add(wf, fm);

    const c = Math.cos(rotY);
    const s = Math.sin(rotY);
    const off = 8.5 * scale;
    const cl = new THREE.Mesh(new THREE.BoxGeometry(9 * scale, 20 * scale, 11 * scale), stoneMat);
    cl.position.set(x - off * c, gy + 1.5, z + off * s);
    cl.rotation.y = rotY;
    cl.castShadow = true;
    cl.receiveShadow = true;
    const cr = new THREE.Mesh(new THREE.BoxGeometry(9 * scale, 20 * scale, 11 * scale), stoneMat);
    cr.position.set(x + off * c, gy + 1.5, z - off * s);
    cr.rotation.y = rotY;
    cr.castShadow = true;
    cr.receiveShadow = true;
    worldScene.add(cl, cr);
    addBoxCollider(`${prefix}_cliff_L`, cl.position.x, cl.position.z, 4.5 * scale, 5.5 * scale, rotY, -2, gy + 11.5 * scale, true);
    addBoxCollider(`${prefix}_cliff_R`, cr.position.x, cr.position.z, 4.5 * scale, 5.5 * scale, rotY, -2, gy + 11.5 * scale, true);

    const pool = new THREE.Mesh(
      new THREE.CircleGeometry(11.5 * scale, 28),
      new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.34 })
    );
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(x + Math.sin(rotY) * 8, Math.max(0.2, gy - 5), z + Math.cos(rotY) * 8);
    worldScene.add(pool);
  };
  addWaterfallSet('inner_wf', -108, 28, 0.45, 1.0);
  addWaterfallSet('outer_wf', -268, 36, 0.35, 1.3);

  // Solid Walkable Stone Footbridge crossing Western Canyon
  const bridgeGroup = new THREE.Group();
  const bridgeY = groundHeightAt(-76, 36) + 1.4;
  bridgeGroup.position.set(-76, bridgeY, 36);
  bridgeGroup.rotation.y = 0.55;
  const bridgeDeck = new THREE.Mesh(new THREE.BoxGeometry(18, 1.0, 5.2), stoneMat);
  bridgeDeck.castShadow = true;
  bridgeDeck.receiveShadow = true;
  const bridgeTrim = new THREE.Mesh(new THREE.BoxGeometry(18.2, 0.2, 5.4), cyanTrimMat);
  bridgeTrim.position.y = -0.4;
  const bridgePillarL = new THREE.Mesh(new THREE.BoxGeometry(1.6, 8, 5.2), stoneMat);
  bridgePillarL.position.set(-8, -4.0, 0);
  const bridgePillarR = new THREE.Mesh(new THREE.BoxGeometry(1.6, 8, 5.2), stoneMat);
  bridgePillarR.position.set(8, -4.0, 0);
  bridgeGroup.add(bridgeDeck, bridgeTrim, bridgePillarL, bridgePillarR);
  worldScene.add(bridgeGroup);
  addBoxCollider('west_bridge_deck', -76, 36, 9.0, 2.6, 0.55, bridgeY - 0.5, bridgeY + 0.5, true);

  // Complete, Grounded, Multi-Part Rideable 360° Sky Loop-de-Loop Tubes
  const skyArchMat = new THREE.MeshStandardMaterial({
    color: 0x162235,
    metalness: 0.78,
    roughness: 0.28,
  });
  const loopTrimMat = new THREE.MeshStandardMaterial({
    color: 0x2a3b55,
    metalness: 0.85,
    roughness: 0.22,
  });
  const loopRibGeo = new THREE.TorusGeometry(2.05, 0.22, 8, 18);
  const loopPortalGeo = new THREE.TorusGeometry(2.9, 0.26, 10, 28);
  const loopPortalBaseGeo = new THREE.BoxGeometry(7.2, 2.2, 3.6);
  const loopCollarGeo = new THREE.CylinderGeometry(0.95, 1.35, 1, 8);
  const _loopUp = new THREE.Vector3(0, 1, 0);
  const _loopFwdZ = new THREE.Vector3(0, 0, 1);

  const addRideableSkyLoop = (
    id: string,
    cx: number,
    cz: number,
    radius: number,
    yaw: number,
    helixWidth = radius * 0.34
  ) => {
    const fwd = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)).normalize();
    const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)).normalize();
    // Double-check fwd x right === (0, +1, 0) so tan x right points inward/UP around all 360°!
    const sideNormal = right.clone();

    const approachDist = radius * 1.15;
    const entryX = cx + fwd.x * -approachDist - right.x * (helixWidth * 0.5);
    const entryZ = cz + fwd.z * -approachDist - right.z * (helixWidth * 0.5);
    const exitX = cx + fwd.x * approachDist + right.x * (helixWidth * 0.5);
    const exitZ = cz + fwd.z * approachDist + right.z * (helixWidth * 0.5);

    const centerGround = groundHeightAt(cx, cz);
    const entryGround = groundHeightAt(entryX, entryZ);
    const exitGround = groundHeightAt(exitX, exitZ);
    const baseY = Math.max(centerGround, entryGround, exitGround) + 2.2;

    const ridePts: THREE.Vector3[] = [];
    const outerPts: THREE.Vector3[] = [];
    const glowPts: THREE.Vector3[] = [];
    const tubeOffset = 1.55;

    const pushSample = (pos: THREE.Vector3, inwardNormal: THREE.Vector3) => {
      ridePts.push(pos.clone());
      outerPts.push(pos.clone().addScaledVector(inwardNormal, -tubeOffset));
      glowPts.push(pos.clone().addScaledVector(inwardNormal, -tubeOffset * 1.85));
    };

    // 1. Smooth grounded entry runway rising gently into loop base
    const entrySteps = 7;
    for (let i = 0; i < entrySteps; i++) {
      const u = i / entrySteps;
      const s = THREE.MathUtils.smoothstep(u, 0, 1);
      const px = THREE.MathUtils.lerp(entryX, cx - right.x * (helixWidth * 0.5), u);
      const pz = THREE.MathUtils.lerp(entryZ, cz - right.z * (helixWidth * 0.5), u);
      const py = THREE.MathUtils.lerp(entryGround + 1.25, baseY, s);
      pushSample(new THREE.Vector3(px, py, pz), _loopUp);
    }

    // 2. Full 360° vertical helical loop (theta: -PI/2 -> +3*PI/2)
    // Wait: at theta = -PI/2, localZ = 0, localY = 0, tangent = (+fwd)
    const loopSteps = 28;
    for (let i = 0; i <= loopSteps; i++) {
      const u = i / loopSteps;
      const theta = -Math.PI * 0.5 + u * Math.PI * 2;
      const localZ = Math.cos(theta) * radius;
      const localY = radius + Math.sin(theta) * radius;
      const localX = THREE.MathUtils.lerp(-helixWidth * 0.5, helixWidth * 0.5, u);

      const pos = new THREE.Vector3(
        cx + fwd.x * localZ + right.x * localX,
        baseY + localY,
        cz + fwd.z * localZ + right.z * localX
      );
      // Inward radial normal points straight toward the loop center axis
      const inward = new THREE.Vector3(
        -fwd.x * Math.cos(theta),
        -Math.sin(theta),
        -fwd.z * Math.cos(theta)
      ).normalize();
      pushSample(pos, inward);
    }

    // 3. Smooth grounded exit runway gliding back down to terrain
    const exitSteps = 7;
    for (let i = 1; i <= exitSteps; i++) {
      const u = i / exitSteps;
      const s = THREE.MathUtils.smoothstep(u, 0, 1);
      const px = THREE.MathUtils.lerp(cx + right.x * (helixWidth * 0.5), exitX, u);
      const pz = THREE.MathUtils.lerp(cz + right.z * (helixWidth * 0.5), exitZ, u);
      const py = THREE.MathUtils.lerp(baseY, exitGround + 1.25, s);
      pushSample(new THREE.Vector3(px, py, pz), _loopUp);
    }

    const rideCurve = new THREE.CatmullRomCurve3(ridePts, false, 'centripetal');
    const outerCurve = new THREE.CatmullRomCurve3(outerPts, false, 'centripetal');
    const glowCurve = new THREE.CatmullRomCurve3(glowPts, false, 'centripetal');
    const rideLength = rideCurve.getLength();

    const group = new THREE.Group();

    // Primary heavy metallic dark-slate outer tube
    const outerTube = new THREE.Mesh(
      new THREE.TubeGeometry(outerCurve, 128, 1.48, 12, false),
      skyArchMat
    );
    outerTube.castShadow = !compactMode;
    outerTube.receiveShadow = true;
    group.add(outerTube);

    // Secondary glowing cyan inner riding rail (exact spline used by physics!)
    const innerRail = new THREE.Mesh(
      new THREE.TubeGeometry(rideCurve, 128, 0.36, 8, false),
      railMat
    );
    group.add(innerRail);

    // Accent outer spine glow strip so the silhouette pops cleanly against the twilight sky
    const outerGlow = new THREE.Mesh(
      new THREE.TubeGeometry(glowCurve, 128, 0.24, 6, false),
      cyanTrimMat
    );
    group.add(outerGlow);

    // Structural rib collars spaced along the full tube (authentic mechanical coaster craft)
    const ribCount = 15;
    const ribQuat = new THREE.Quaternion();
    for (let i = 1; i < ribCount; i++) {
      const t = i / ribCount;
      const p = outerCurve.getPointAt(t);
      const tan = outerCurve.getTangentAt(t).normalize();
      const rib = new THREE.Mesh(loopRibGeo, i % 2 === 0 ? loopTrimMat : cyanTrimMat);
      rib.position.copy(p);
      ribQuat.setFromUnitVectors(_loopFwdZ, tan);
      rib.quaternion.copy(ribQuat);
      group.add(rib);
    }

    // Grounded Entry & Exit Portal Arches + Solid Base Stations (zero floating ends!)
    const addEndPortal = (endT: number, suffix: string) => {
      const pt = rideCurve.getPointAt(endT);
      const tan = rideCurve.getTangentAt(endT).normalize();
      const gh = groundHeightAt(pt.x, pt.z);
      const baseH = Math.max(2.2, pt.y - gh + 2.4);

      const portal = new THREE.Mesh(loopPortalGeo, cyanTrimMat);
      portal.position.copy(pt).addScaledVector(_loopUp, 0.85);
      ribQuat.setFromUnitVectors(_loopFwdZ, tan);
      portal.quaternion.copy(ribQuat);
      group.add(portal);

      const outerRim = new THREE.Mesh(
        new THREE.TorusGeometry(3.25, 0.34, 8, 24),
        loopTrimMat
      );
      outerRim.position.copy(portal.position);
      outerRim.quaternion.copy(portal.quaternion);
      group.add(outerRim);

      const station = new THREE.Mesh(loopPortalBaseGeo, skyArchMat);
      station.position.set(pt.x, gh + (baseH - 2.4) * 0.5 - 0.8, pt.z);
      station.rotation.y = yaw;
      station.scale.y = Math.max(1, baseH / 2.2);
      station.castShadow = !compactMode;
      station.receiveShadow = true;
      group.add(station);

      addBoxCollider(`${id}_${suffix}_base`, pt.x, pt.z, 3.6, 1.8, yaw, gh - 2, pt.y - 0.8, true);
    };
    addEndPortal(0, 'entry');
    addEndPortal(1, 'exit');

    // Grounded vertical support pylons anchoring the lower tube sections flush into terrain
    const supportFractions = [0.09, 0.17, 0.24, 0.76, 0.83, 0.91];
    supportFractions.forEach((frac, idx) => {
      const pt = outerCurve.getPointAt(frac);
      const gh = groundHeightAt(pt.x, pt.z);
      const h = pt.y - gh + 1.8;
      if (h > 1.8) {
        const col = new THREE.Mesh(loopCollarGeo, skyArchMat);
        col.scale.set(1, h, 1);
        col.position.set(pt.x, gh + h * 0.5 - 1.6, pt.z);
        col.castShadow = !compactMode;
        col.receiveShadow = true;
        group.add(col);
        addCylCollider(`${id}_pylon_${idx}`, pt.x, pt.z, 1.15, gh - 1, pt.y - 0.6, true);

        const collar = new THREE.Mesh(
          new THREE.TorusGeometry(1.18, 0.16, 6, 16),
          cyanTrimMat
        );
        collar.rotation.x = Math.PI / 2;
        collar.position.set(pt.x, gh + 0.9, pt.z);
        group.add(collar);
      }
    });

    worldScene.add(group);

    grindRails.push({
      id,
      curve: rideCurve,
      length: rideLength,
      isLoopTube: true,
      loopCenter: new THREE.Vector3(cx, baseY + radius, cz),
      loopNormal: sideNormal,
      tubeRadius: tubeOffset,
    });
  };

  addRideableSkyLoop('sky_loop_north', 0, -190, 38, Math.PI, 14);
  addRideableSkyLoop('sky_loop_far_north', 0, -360, 48, Math.PI, 18);
  addRideableSkyLoop('sky_loop_east', 122, 20, 28, -Math.PI * 0.5, 11);
  addRideableSkyLoop('sky_loop_outer_east', 290, -40, 38, -Math.PI * 0.35, 14);
  addRideableSkyLoop('sky_loop_west', -115, -42, 32, Math.PI * 0.55, 12);
  addRideableSkyLoop('sky_loop_outer_west', -290, 40, 38, Math.PI * 0.4, 14);

  // Eastern Ruins Temple Colonnade & Solid Walkable Altar around (102, 18)
  const addTempleColonnade = (prefix: string, cx: number, cz: number, radius: number, count: number) => {
    const cy = groundHeightAt(cx, cz);
    const altarBase = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.64, radius * 0.76, 1.3, 12), stoneMat);
    altarBase.position.set(cx, cy + 0.45, cz);
    altarBase.receiveShadow = true;
    const altarRing = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.54, 0.22, 8, 32), cyanTrimMat);
    altarRing.rotation.x = Math.PI / 2;
    altarRing.position.set(cx, cy + 1.15, cz);
    worldScene.add(altarBase, altarRing);
    addCylCollider(`${prefix}_altar`, cx, cz, radius * 0.65, cy - 1, cy + 1.1, true);

    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const px = cx + Math.cos(a) * radius;
      const pz = cz + Math.sin(a) * radius;
      const py = groundHeightAt(px, pz);
      const broken = i % 3 === 1;
      const h = broken ? 5.6 : 10.2;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, h, 10), stoneMat);
      col.position.set(px, py + h / 2 - 0.3, pz);
      if (broken) col.rotation.z = 0.07;
      col.castShadow = true;
      col.receiveShadow = true;
      worldScene.add(col);
      addCylCollider(`${prefix}_col_${i}`, px, pz, 1.05, py - 0.5, py + h - 0.3, !broken);
      if (!broken) {
        const cap = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 2.6), stoneMat);
        cap.position.set(px, py + h + 0.1, pz);
        worldScene.add(cap);
      }
    }
  };
  addTempleColonnade('east', 102, 18, 14.5, 10);
  addTempleColonnade('far_east_sanctuary', 252, 18, 17.5, 12);
  addTempleColonnade('far_north_sanctuary', 0, -328, 19.0, 12);

  // Northern Citadel Fortress Gate Pillars, Cyan Braziers & Arena Ring around (0, -158)
  const citadelY = groundHeightAt(0, -158);
  const arenaRing = new THREE.Mesh(new THREE.TorusGeometry(26, 0.38, 8, 48), cyanTrimMat);
  arenaRing.rotation.x = Math.PI / 2;
  arenaRing.position.set(0, citadelY + 0.25, -158);
  worldScene.add(arenaRing);

  [-15, 15].forEach((gx, idx) => {
    const gy = groundHeightAt(gx, -124);
    const gatePillar = new THREE.Mesh(new THREE.BoxGeometry(4.6, 24, 4.6), stoneMat);
    gatePillar.position.set(gx, gy + 11.5, -124);
    gatePillar.castShadow = true;
    gatePillar.receiveShadow = true;
    const gateStripe = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.65, 4.8), cyanTrimMat);
    gateStripe.position.set(gx, gy + 17, -124);
    worldScene.add(gatePillar, gateStripe);
    addBoxCollider(`citadel_gate_p_${idx}`, gx, -124, 2.35, 2.35, 0, gy - 1, gy + 23.5, true);
  });
  const gateLintelY = groundHeightAt(0, -124) + 23.5;
  const gateLintel = new THREE.Mesh(new THREE.BoxGeometry(36, 3.4, 5.0), stoneMat);
  gateLintel.position.set(0, gateLintelY, -124);
  gateLintel.castShadow = true;
  worldScene.add(gateLintel);
  addBoxCollider('citadel_gate_lintel', 0, -124, 18.0, 2.5, 0, gateLintelY - 1.7, gateLintelY + 1.7, true);

  [
    [-22, -138],
    [22, -138],
    [-22, -178],
    [22, -178],
  ].forEach(([bx, bz], idx) => {
    const by = groundHeightAt(bx, bz);
    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.6, 3.4, 8), stoneMat);
    pedestal.position.set(bx, by + 1.5, bz);
    pedestal.castShadow = true;
    const flame = new THREE.Mesh(new THREE.OctahedronGeometry(1.05, 0), cyanTrimMat);
    flame.position.set(bx, by + 4.0, bz);
    worldScene.add(pedestal, flame);
    addCylCollider(`citadel_brazier_${idx}`, bx, bz, 1.5, by - 0.5, by + 3.2, true);
  });

  // Ancient Altar of Awakening (Solid 2-Tier Stone Platform with walkable collider)
  const altarY = renderedGroundHeightAt(0, 48);
  const altarBaseStep = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 6.2, 0.24, 24), stoneMat);
  altarBaseStep.position.set(0, altarY + 0.12, 48);
  altarBaseStep.castShadow = true;
  altarBaseStep.receiveShadow = true;
  const altarPlatform = new THREE.Mesh(new THREE.CylinderGeometry(4.9, 5.3, 0.28, 24), stoneMat);
  altarPlatform.position.set(0, altarY + 0.36, 48);
  altarPlatform.castShadow = true;
  altarPlatform.receiveShadow = true;
  const altarRuneRing = new THREE.Mesh(new THREE.TorusGeometry(4.1, 0.12, 8, 36), cyanTrimMat);
  altarRuneRing.position.set(0, altarY + 0.51, 48);
  altarRuneRing.rotation.x = Math.PI / 2;
  worldScene.add(altarBaseStep, altarPlatform, altarRuneRing);
  addCylCollider('altar_platform_col', 0, 48, 5.6, altarY - 0.8, altarY + 0.5, true);

  [
    [-3.8, 44.2],
    [3.8, 44.2],
    [-3.8, 51.8],
    [3.8, 51.8],
  ].forEach(([mx, mz], idx) => {
    const obelisk = new THREE.Mesh(new THREE.BoxGeometry(0.85, 3.8, 0.85), stoneMat);
    obelisk.position.set(mx, altarY + 1.9, mz);
    obelisk.castShadow = true;
    const obeliskCap = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), cyanTrimMat);
    obeliskCap.position.set(mx, altarY + 4.1, mz);
    worldScene.add(obelisk, obeliskCap);
    addBoxCollider(`altar_p_${idx}`, mx, mz, 0.45, 0.45, 0, altarY, altarY + 4.0, true);
  });

  // 3 Citadel Resonance Beacons (Emerald Mission 7: Activate 3 Beacons to unlock Red Emerald)
  const beaconCoords: [number, number, string][] = [
    [-12, -118, 'citadel_beacon_0'],
    [0, -112, 'citadel_beacon_1'],
    [12, -118, 'citadel_beacon_2'],
  ];
  beaconCoords.forEach(([bx, bz, bId]) => {
    const by = groundHeightAt(bx, bz);
    const bMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.2, 5.2, 8), stoneMat);
    bMesh.position.set(bx, by + 2.6, bz);
    bMesh.castShadow = true;
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.1, 0),
      new THREE.MeshStandardMaterial({
        color: 0xff2a4a,
        emissive: 0xff1133,
        emissiveIntensity: 1.8,
        roughness: 0.15,
      })
    );
    crystal.name = bId;
    crystal.position.set(bx, by + 5.8, bz);
    worldScene.add(bMesh, crystal);
    addCylCollider(bId, bx, bz, 1.1, by, by + 5.5, true);
  });

  // Solid Stone Road Lantern Posts along Expanded Trails
  const lanternCoords: [number, number][] = [
    [-6.5, 42],
    [6.5, 24],
    [-6.5, 6],
    [6.5, -14],
    [-6.5, -36],
    [6.5, -58],
    [-6.5, -80],
    [6.5, -104],
    [-6.5, -206],
    [6.5, -242],
    [-6.5, -280],
    [22, 22],
    [46, 14],
    [70, 22],
    [136, 14],
    [170, 22],
    [206, 14],
    [-22, 18],
    [-46, 14],
    [-136, 22],
    [-174, 14],
    [-212, 22],
    [-6.5, 76],
    [6.5, 96],
    [-6.5, 148],
    [6.5, 184],
    [-6.5, 226],
  ];
  lanternCoords.forEach(([lx, lz], idx) => {
    const ly = groundHeightAt(lx, lz);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.75, 3.8, 0.75), stoneMat);
    post.position.set(lx, ly + 1.8, lz);
    post.castShadow = true;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), cyanTrimMat);
    gem.position.set(lx, ly + 4.1, lz);
    worldScene.add(post, gem);
    addCylCollider(`lantern_${idx}`, lx, lz, 0.55, ly - 0.5, ly + 3.7, false);
  });

  // 5. Realistic Multi-Layered Botanical Trees (3 Distinct High-Detail Archetypes across 4x Island)
  const barkMat = new THREE.MeshStandardMaterial({
    map: textures.barkAlbedo,
    normalMap: textures.barkNormal,
    normalScale: new THREE.Vector2(1.35, 1.35),
    roughness: 0.9,
    metalness: 0.02,
  });
  const foliageMat = createTreeFoliageMaterial(textures.foliageAlbedo);

  const prepGeom = (g: THREE.BufferGeometry) => (g.index ? g.toNonIndexed() : g);

  const colorizeFoliage = (
    geom: THREE.BufferGeometry,
    seed: number,
    amp: number,
    baseHueTint: [number, number, number],
    perturb = true
  ) => {
    const g = prepGeom(geom);
    const pos = g.attributes.position;
    const cols = new Float32Array(pos.count * 3);
    g.computeBoundingBox();
    const minY = g.boundingBox ? g.boundingBox.min.y : 0;
    const maxY = g.boundingBox ? g.boundingBox.max.y : 1;
    const spanY = Math.max(0.01, maxY - minY);

    for (let i = 0; i < pos.count; i++) {
      let vx = pos.getX(i);
      let vy = pos.getY(i);
      let vz = pos.getZ(i);
      const n =
        Math.sin(vx * 2.7 + seed) * Math.cos(vz * 2.7 - seed * 0.7) * amp +
        Math.sin(vy * 3.8 + vx * 1.9) * (amp * 0.45);
      if (perturb) {
        vx *= 1 + n;
        vy *= 1 + n * 0.45;
        vz *= 1 + n;
        pos.setXYZ(i, vx, vy, vz);
      }

      const hNorm = THREE.MathUtils.clamp((vy - minY) / spanY, 0, 1);
      const radialAO = THREE.MathUtils.clamp(Math.hypot(vx, vz) * 0.28, 0, 0.25);
      const shade = 0.46 + hNorm * 0.56 + radialAO + n * 0.22;
      cols[i * 3] = THREE.MathUtils.clamp(baseHueTint[0] * shade, 0, 1.25);
      cols[i * 3 + 1] = THREE.MathUtils.clamp(baseHueTint[1] * shade, 0, 1.25);
      cols[i * 3 + 2] = THREE.MathUtils.clamp(baseHueTint[2] * shade, 0, 1.25);
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    g.computeVertexNormals();
    return g;
  };

  // --- Archetype A: Realistic Highland Cedar / Pine (Tapered trunk, 4 roots, 6 branches, 19 overlapping scalloped needle boughs) ---
  const pineTrunkParts: THREE.BufferGeometry[] = [];
  const mainTrunk = new THREE.CylinderGeometry(0.16, 0.52, 9.6, 7);
  mainTrunk.translate(0, 4.8, 0);
  pineTrunkParts.push(prepGeom(mainTrunk));
  for (let r = 0; r < 4; r++) {
    const a = (r / 4) * Math.PI * 2 + 0.3;
    const root = new THREE.CylinderGeometry(0.11, 0.28, 1.5, 5);
    root.rotateZ(0.58);
    root.rotateY(a);
    root.translate(Math.cos(a) * 0.38, 0.45, Math.sin(a) * 0.38);
    pineTrunkParts.push(prepGeom(root));
  }
  for (let b = 0; b < 6; b++) {
    const a = b * 2.399;
    const h = 3.4 + b * 0.92;
    const brLen = 2.5 - b * 0.22;
    const br = new THREE.CylinderGeometry(0.04, 0.12, brLen, 5);
    br.translate(0, brLen * 0.5, 0);
    br.rotateZ(-1.08);
    br.rotateY(a);
    br.translate(0, h, 0);
    pineTrunkParts.push(prepGeom(br));
  }
  const pineTrunkGeo = mergeGeometries(pineTrunkParts, false)!;

  const pineCrownParts: THREE.BufferGeometry[] = [];
  for (let tier = 0; tier < 5; tier++) {
    const y = 3.8 + tier * 1.4;
    const boughsInTier = tier < 4 ? 4 : 3;
    const tierRadius = 2.65 - tier * 0.38;
    for (let j = 0; j < boughsInTier; j++) {
      const ang = (j / boughsInTier) * Math.PI * 2 + tier * 0.85;
      const bough = new THREE.ConeGeometry(tierRadius * 0.64, 1.15, 5, 1, false);
      bough.scale(1.22, 0.7, 1.0);
      bough.rotateZ(-0.26);
      bough.rotateY(ang);
      bough.translate(Math.cos(ang) * tierRadius * 0.42, y, Math.sin(ang) * tierRadius * 0.42);
      pineCrownParts.push(colorizeFoliage(bough, tier * 3.1 + j, 0.24, [0.68, 0.96, 0.66]));
    }
  }
  const pineTip = new THREE.ConeGeometry(1.0, 2.3, 6);
  pineTip.translate(0, 10.3, 0);
  pineCrownParts.push(colorizeFoliage(pineTip, 9.2, 0.18, [0.74, 1.02, 0.7]));
  const pineCrownGeo = mergeGeometries(pineCrownParts, false)!;

  // --- Archetype B: Realistic Broadleaf Starfall Oak (Gnarled trunk, 5 limbs + 5 twigs, 10 ruffled leaf clusters + 6 sprig cards) ---
  const oakTrunkParts: THREE.BufferGeometry[] = [];
  const oakBase = new THREE.CylinderGeometry(0.32, 0.64, 4.6, 7);
  oakBase.translate(0, 2.3, 0);
  oakTrunkParts.push(prepGeom(oakBase));
  for (let r = 0; r < 4; r++) {
    const a = (r / 4) * Math.PI * 2 + 0.5;
    const root = new THREE.CylinderGeometry(0.13, 0.32, 1.55, 5);
    root.rotateZ(0.64);
    root.rotateY(a);
    root.translate(Math.cos(a) * 0.46, 0.44, Math.sin(a) * 0.46);
    oakTrunkParts.push(prepGeom(root));
  }
  for (let l = 0; l < 5; l++) {
    const a = (l / 5) * Math.PI * 2 + 0.25;
    const limb = new THREE.CylinderGeometry(0.08, 0.22, 3.3, 5);
    limb.translate(0, 1.65, 0);
    limb.rotateZ(-0.68 - (l % 2) * 0.16);
    limb.rotateY(a);
    limb.translate(0, 3.8, 0);
    oakTrunkParts.push(prepGeom(limb));
  }
  for (let tw = 0; tw < 5; tw++) {
    const a = tw * 2.399;
    const twig = new THREE.CylinderGeometry(0.035, 0.08, 1.8, 4);
    twig.translate(0, 0.9, 0);
    twig.rotateZ(-0.92);
    twig.rotateY(a);
    twig.translate(Math.cos(a) * 1.1, 5.4 + (tw % 3) * 0.45, Math.sin(a) * 1.1);
    oakTrunkParts.push(prepGeom(twig));
  }
  const oakTrunkGeo = mergeGeometries(oakTrunkParts, false)!;

  const oakCrownParts: THREE.BufferGeometry[] = [];
  for (let c = 0; c < 10; c++) {
    const a = c * 2.39996;
    const dist = c < 2 ? 0.45 : 1.45 + (c % 3) * 0.48;
    const cy = 6.2 + (c % 4) * 0.72 + (c < 2 ? 1.15 : 0);
    const r = c < 2 ? 1.75 : 1.24 + (c % 3) * 0.24;
    const g = new THREE.IcosahedronGeometry(r, 1);
    g.scale(1.18, 0.68, 1.08);
    g.translate(Math.cos(a) * dist, cy, Math.sin(a) * dist);
    oakCrownParts.push(colorizeFoliage(g, c * 1.9, 0.22, [0.88, 1.04, 0.62]));
  }
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    const card = new THREE.PlaneGeometry(2.0, 1.5);
    card.rotateX((k % 2 === 0 ? 1 : -1) * 0.42);
    card.rotateY(a);
    card.translate(Math.cos(a) * 2.35, 6.4 + (k % 3) * 0.75, Math.sin(a) * 2.35);
    oakCrownParts.push(colorizeFoliage(card, k * 2.7, 0.08, [0.95, 1.08, 0.66], false));
  }
  const oakCrownGeo = mergeGeometries(oakCrownParts, false)!;

  // --- Archetype C: Coastal Island Palm / Curved Cypress (Curved ringed trunk + 8 arched frond blades) ---
  const palmTrunkParts: THREE.BufferGeometry[] = [];
  let pxOff = 0;
  for (let seg = 0; seg < 5; seg++) {
    const segLen = 1.68;
    const rBot = 0.34 - seg * 0.036;
    const rTop = 0.28 - seg * 0.036;
    const cyl = new THREE.CylinderGeometry(rTop, rBot, segLen, 6);
    const tilt = seg * 0.1;
    cyl.rotateZ(-tilt);
    cyl.translate(pxOff, seg * 1.54 + segLen * 0.5, 0);
    pxOff += Math.sin(tilt) * 0.95;
    palmTrunkParts.push(prepGeom(cyl));
  }
  const palmTrunkGeo = mergeGeometries(palmTrunkParts, false)!;

  const palmCrownParts: THREE.BufferGeometry[] = [];
  for (let f = 0; f < 8; f++) {
    const a = (f / 8) * Math.PI * 2;
    const frond = new THREE.PlaneGeometry(1.05, 3.6, 1, 3);
    const fp = frond.attributes.position;
    for (let v = 0; v < fp.count; v++) {
      const fy = fp.getY(v) + 1.8;
      const t = fy / 3.6;
      const fx = fp.getX(v) * (1 - t * 0.78);
      const archZ = -t * t * 1.35 + t * 0.55;
      fp.setXYZ(v, fx, fy * 0.55, archZ);
    }
    frond.rotateX(0.92 + (f % 2) * 0.18);
    frond.rotateY(a);
    frond.translate(pxOff, 7.55, 0);
    palmCrownParts.push(colorizeFoliage(frond, f * 1.4, 0.06, [0.85, 1.08, 0.54], false));
  }
  const palmCrownGeo = mergeGeometries(palmCrownParts, false)!;

  // Spatially Chunked Lush Forest (8x8 grid across 3,000m island -> 2,850+ realistic multi-layered trees!)
  interface VegChunk {
    cx: number;
    cz: number;
    mesh: THREE.InstancedMesh;
  }
  const treeChunks: VegChunk[] = [];
  const TREE_GRID = 8;
  const TREE_SPAN = 320; // 8 * 320 = 2560m (-1280..1280)
  const treeCells = Array.from({ length: TREE_GRID * TREE_GRID }, () => ({
    pines: [] as { mat: number[]; col: [number, number, number] }[],
    oaks: [] as { mat: number[]; col: [number, number, number] }[],
    palms: [] as { mat: number[]; col: [number, number, number] }[],
  }));

  const dummy = new THREE.Object3D();
  const treeCol = new THREE.Color();
  let pIdx = 0;
  let oIdx = 0;
  let plIdx = 0;
  const pineTarget = compactMode ? 540 : 1250;
  const oakTarget = compactMode ? 420 : 980;
  const palmTarget = compactMode ? 320 : 670;

  for (let i = 0; i < 6500 && (pIdx < pineTarget || oIdx < oakTarget || plIdx < palmTarget); i++) {
    const angle = i * 2.39996;
    const rad = 22 + Math.sqrt((i * 197) % 1060000);
    const tx = Math.cos(angle) * rad;
    const tz = Math.sin(angle) * rad;
    const ty = groundHeightAt(tx, tz);
    if (ty < 1.8) continue;

    if (
      Math.hypot(tx, tz - 48) < 20 ||
      Math.hypot(tx, tz + 158) < 40 ||
      Math.hypot(tx, tz + 325) < 32 ||
      Math.hypot(tx - 102, tz - 18) < 22 ||
      Math.hypot(tx - 252, tz - 18) < 26 ||
      Math.hypot(tx + 105, tz - 16) < 22 ||
      Math.hypot(tx + 250, tz - 22) < 26 ||
      Math.hypot(tx, tz - 282) < 24 ||
      Math.hypot(tx, tz + 685) < 40 ||
      Math.hypot(tx - 625, tz - 180) < 36 ||
      Math.hypot(tx + 620, tz - 140) < 36 ||
      Math.hypot(tx + 440, tz - 560) < 32 ||
      Math.hypot(tx - 360, tz - 580) < 32 ||
      Math.abs(tx - Math.sin(tz * 0.022) * 8) < 8.5 ||
      (tx > 0 && tx < 640 && Math.abs(tz - 18 - Math.sin(tx * 0.025) * 7) < 7.5) ||
      (tx < 0 && tx > -640 && Math.abs(tz - 18 - Math.sin(tx * 0.025) * 7) < 7.5)
    ) {
      continue;
    }

    const s = 0.88 + ((i * 37) % 52) / 100;
    const tiltX = (((i * 7) % 10) - 5) * 0.014;
    const tiltZ = (((i * 11) % 10) - 5) * 0.014;
    dummy.position.set(tx, ty - 0.35, tz);
    dummy.rotation.set(tiltX, (i * 1.17) % (Math.PI * 2), tiltZ);
    dummy.scale.set(s, s * (0.9 + ((i * 13) % 28) / 100), s);
    dummy.updateMatrix();

    const ci = THREE.MathUtils.clamp(Math.floor((tx + 1280) / TREE_SPAN), 0, TREE_GRID - 1);
    const cj = THREE.MathUtils.clamp(Math.floor((tz + 1280) / TREE_SPAN), 0, TREE_GRID - 1);
    const cell = treeCells[cj * TREE_GRID + ci];

    const isCoastal = (ty < 5.2 || rad > 840 || (tz > 140 && rad > 260)) && plIdx < palmTarget && i % 3 !== 0;
    const isOak = !isCoastal && (i % 5 === 1 || i % 5 === 3) && oIdx < oakTarget;

    if (isCoastal) {
      treeCol.setHSL(0.25 + ((i % 7) - 3) * 0.012, 0.52, 0.4 + (i % 4) * 0.04);
      cell.palms.push({ mat: Array.from(dummy.matrix.elements), col: [treeCol.r, treeCol.g, treeCol.b] });
      addCylCollider(`palm_${plIdx}`, tx, tz, 0.52 * s, ty - 0.5, ty + 6.5 * s, false);
      plIdx++;
    } else if (isOak) {
      treeCol.setHSL(0.28 + ((i % 7) - 3) * 0.015, 0.52, 0.4 + (i % 4) * 0.04);
      cell.oaks.push({ mat: Array.from(dummy.matrix.elements), col: [treeCol.r, treeCol.g, treeCol.b] });
      addCylCollider(`oak_${oIdx}`, tx, tz, 0.65 * s, ty - 0.5, ty + 5.6 * s, false);
      oIdx++;
    } else if (pIdx < pineTarget) {
      treeCol.setHSL(0.35 + ((i % 7) - 3) * 0.012, 0.48, 0.34 + (i % 5) * 0.035);
      cell.pines.push({ mat: Array.from(dummy.matrix.elements), col: [treeCol.r, treeCol.g, treeCol.b] });
      addCylCollider(`pine_${pIdx}`, tx, tz, 0.56 * s, ty - 0.5, ty + 6.8 * s, false);
      pIdx++;
    }
  }

  const tmpMat4 = new THREE.Matrix4();
  const buildTreeChunkPair = (
    cx: number,
    cz: number,
    trunkGeo: THREE.BufferGeometry,
    crownGeo: THREE.BufferGeometry,
    entries: { mat: number[]; col: [number, number, number] }[]
  ) => {
    if (entries.length === 0) return;
    const trunks = new THREE.InstancedMesh(trunkGeo, barkMat, entries.length);
    const crowns = new THREE.InstancedMesh(crownGeo, foliageMat, entries.length);
    trunks.castShadow = true;
    trunks.receiveShadow = true;
    for (let k = 0; k < entries.length; k++) {
      tmpMat4.fromArray(entries[k].mat);
      trunks.setMatrixAt(k, tmpMat4);
      crowns.setMatrixAt(k, tmpMat4);
      treeCol.setRGB(entries[k].col[0], entries[k].col[1], entries[k].col[2]);
      crowns.setColorAt(k, treeCol);
    }
    trunks.instanceMatrix.needsUpdate = true;
    crowns.instanceMatrix.needsUpdate = true;
    if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
    trunks.computeBoundingSphere();
    crowns.computeBoundingSphere();
    worldScene.add(trunks, crowns);
    treeChunks.push({ cx, cz, mesh: trunks }, { cx, cz, mesh: crowns });
  };

  for (let cj = 0; cj < TREE_GRID; cj++) {
    for (let ci = 0; ci < TREE_GRID; ci++) {
      const cx = -1280 + (ci + 0.5) * TREE_SPAN;
      const cz = -1280 + (cj + 0.5) * TREE_SPAN;
      const cell = treeCells[cj * TREE_GRID + ci];
      buildTreeChunkPair(cx, cz, pineTrunkGeo, pineCrownGeo, cell.pines);
      buildTreeChunkPair(cx, cz, oakTrunkGeo, oakCrownGeo, cell.oaks);
      buildTreeChunkPair(cx, cz, palmTrunkGeo, palmCrownGeo, cell.palms);
    }
  }

  // Realistic Dense Multi-Height Grass, Forest Ferns & Wildflowers (16x16 Spatial Grid across 5x Island!)
  const buildRealisticGrassTuft = (blades: number, minH: number, maxH: number, goldenTip: boolean): THREE.BufferGeometry => {
    const parts: THREE.BufferGeometry[] = [];
    for (let b = 0; b < blades; b++) {
      const yaw = (b / blades) * Math.PI * 2 + (b % 2) * 0.45;
      const lean = 0.16 + (b % 4) * 0.09;
      const height = minH + ((b * 37) % 100) / 100 * (maxH - minH);
      const w0 = goldenTip ? 0.056 : 0.082;
      const w1 = goldenTip ? 0.036 : 0.054;
      const dx = Math.cos(yaw);
      const dz = Math.sin(yaw);
      const px = -dz;
      const pz = dx;

      const ox0 = Math.cos(yaw) * (goldenTip ? 0.08 : 0.16);
      const oz0 = Math.sin(yaw) * (goldenTip ? 0.08 : 0.16);
      const x1 = ox0 + dx * lean * 0.42;
      const y1 = height * 0.48;
      const z1 = oz0 + dz * lean * 0.42;
      const x2 = ox0 + dx * lean;
      const y2 = height;
      const z2 = oz0 + dz * lean;

      const verts = new Float32Array([
        ox0 - px * w0, 0, oz0 - pz * w0,
        ox0 + px * w0, 0, oz0 + pz * w0,
        x1 + px * w1, y1, z1 + pz * w1,
        ox0 - px * w0, 0, oz0 - pz * w0,
        x1 + px * w1, y1, z1 + pz * w1,
        x1 - px * w1, y1, z1 - pz * w1,
        x1 - px * w1, y1, z1 - pz * w1,
        x1 + px * w1, y1, z1 + pz * w1,
        x2, y2, z2,
      ]);
      const tipR = goldenTip ? 0.86 : 0.62;
      const tipG = goldenTip ? 0.82 : 0.88;
      const tipB = goldenTip ? 0.34 : 0.3;
      const c0 = [0.11, 0.25, 0.1];
      const c1 = [0.28, 0.56, 0.2];
      const c2 = [tipR, tipG, tipB];
      const cols = new Float32Array([
        ...c0, ...c0, ...c1,
        ...c0, ...c1, ...c1,
        ...c1, ...c1, ...c2,
      ]);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(verts, 3));
      g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      g.computeVertexNormals();
      parts.push(g);
    }
    return mergeGeometries(parts, false)!;
  };

  // Multi-Frond Forest Fern / Undergrowth Bush Geometry
  const buildFernClusterGeo = (): THREE.BufferGeometry => {
    const parts: THREE.BufferGeometry[] = [];
    for (let f = 0; f < 6; f++) {
      const ang = (f / 6) * Math.PI * 2 + (f % 2) * 0.25;
      const frond = new THREE.PlaneGeometry(0.45, 1.35, 1, 3);
      const fp = frond.attributes.position;
      const cols = new Float32Array(fp.count * 3);
      for (let v = 0; v < fp.count; v++) {
        const fy = fp.getY(v) + 0.675;
        const t = fy / 1.35;
        const fx = fp.getX(v) * (1 - t * 0.72);
        const archZ = -t * t * 0.45 + t * 0.25;
        fp.setXYZ(v, fx, fy * 0.72, archZ);
        cols[v * 3] = 0.16 + t * 0.22;
        cols[v * 3 + 1] = 0.38 + t * 0.38;
        cols[v * 3 + 2] = 0.14 + t * 0.1;
      }
      frond.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      frond.rotateX(0.68 + (f % 2) * 0.16);
      frond.rotateY(ang);
      frond.computeVertexNormals();
      parts.push(prepGeom(frond));
    }
    return mergeGeometries(parts, false)!;
  };

  const grassBladeMat = createGrassBladeMaterial();
  const tuftGeo = buildRealisticGrassTuft(compactMode ? 3 : 5, 0.48, 1.05, false);
  const reedGeo = buildRealisticGrassTuft(compactMode ? 2 : 3, 1.1, 1.62, true);
  const fernGeo = buildFernClusterGeo();

  const grassChunks: VegChunk[] = [];
  const GRID_N = 16;
  const CHUNK_SPAN = 160; // 16 * 160 = 2560m coverage (-1280..1280)
  const grassGrid: { mat: number[]; col: [number, number, number] }[][] = Array.from(
    { length: GRID_N * GRID_N },
    () => []
  );
  const reedGrid: { mat: number[]; col: [number, number, number] }[][] = Array.from(
    { length: GRID_N * GRID_N },
    () => []
  );
  const fernGrid: { mat: number[]; col: [number, number, number] }[][] = Array.from(
    { length: GRID_N * GRID_N },
    () => []
  );
  const flowerGrid: { mat: number[]; col: [number, number, number] }[][] = Array.from(
    { length: GRID_N * GRID_N },
    () => []
  );

  const grassCol = new THREE.Color();
  const grassTarget = compactMode ? 46000 : 145000;
  let gPlaced = 0;
  for (let i = 0; i < 290000 && gPlaced < grassTarget; i++) {
    const a = i * 2.39996;
    const rad = 3 + Math.sqrt((i * 173) % 1210000);
    const gx = Math.cos(a) * rad;
    const gz = Math.sin(a) * rad;
    if (Math.hypot(gx, gz - 48) < 6.8) continue;
    const gy = groundHeightAt(gx, gz);
    if (gy < 2.0 || gy > 22.0) continue;

    const ci = THREE.MathUtils.clamp(Math.floor((gx + 1280) / CHUNK_SPAN), 0, GRID_N - 1);
    const cj = THREE.MathUtils.clamp(Math.floor((gz + 1280) / CHUNK_SPAN), 0, GRID_N - 1);

    dummy.position.set(gx, gy - 0.05, gz);
    dummy.rotation.set(0, (i * 1.7) % (Math.PI * 2), 0);
    const gs = 0.88 + (i % 7) * 0.17;
    dummy.scale.set(gs, gs * (0.85 + (i % 5) * 0.19), gs);
    dummy.updateMatrix();
    grassCol.setHSL(0.26 + ((i % 11) - 5) * 0.012, 0.54, 0.72 + (i % 6) * 0.07);
    grassGrid[cj * GRID_N + ci].push({
      mat: Array.from(dummy.matrix.elements),
      col: [grassCol.r, grassCol.g, grassCol.b],
    });
    gPlaced++;
  }

  const reedTarget = compactMode ? 6500 : 20000;
  let rdPlaced = 0;
  for (let i = 0; i < 45000 && rdPlaced < reedTarget; i++) {
    const a = i * 2.137;
    const rad = 8 + Math.sqrt((i * 269) % 1180000);
    const rx = Math.cos(a) * rad;
    const rz = Math.sin(a) * rad;
    if (Math.hypot(rx, rz - 48) < 7.0) continue;
    const ry = groundHeightAt(rx, rz);
    if (ry < 1.8 || ry > 17.5) continue;

    const ci = THREE.MathUtils.clamp(Math.floor((rx + 1280) / CHUNK_SPAN), 0, GRID_N - 1);
    const cj = THREE.MathUtils.clamp(Math.floor((rz + 1280) / CHUNK_SPAN), 0, GRID_N - 1);

    dummy.position.set(rx, ry - 0.05, rz);
    dummy.rotation.set(0, (i * 1.1) % (Math.PI * 2), 0);
    dummy.scale.setScalar(0.95 + (i % 5) * 0.19);
    dummy.updateMatrix();
    grassCol.setHSL(0.18 + (i % 7) * 0.016, 0.52, 0.82);
    reedGrid[cj * GRID_N + ci].push({
      mat: Array.from(dummy.matrix.elements),
      col: [grassCol.r, grassCol.g, grassCol.b],
    });
    rdPlaced++;
  }

  const fernTarget = compactMode ? 2400 : 6500;
  let fnPlaced = 0;
  for (let i = 0; i < 16000 && fnPlaced < fernTarget; i++) {
    const a = i * 2.618;
    const rad = 14 + Math.sqrt((i * 211) % 1140000);
    const fx = Math.cos(a) * rad;
    const fz = Math.sin(a) * rad;
    if (Math.hypot(fx, fz - 48) < 7.0) continue;
    const fy = groundHeightAt(fx, fz);
    if (fy < 2.2 || fy > 19.0) continue;

    const ci = THREE.MathUtils.clamp(Math.floor((fx + 1280) / CHUNK_SPAN), 0, GRID_N - 1);
    const cj = THREE.MathUtils.clamp(Math.floor((fz + 1280) / CHUNK_SPAN), 0, GRID_N - 1);

    dummy.position.set(fx, fy - 0.06, fz);
    dummy.rotation.set(0, (i * 1.4) % (Math.PI * 2), 0);
    dummy.scale.setScalar(0.85 + (i % 5) * 0.22);
    dummy.updateMatrix();
    grassCol.setHSL(0.30 + ((i % 7) - 3) * 0.014, 0.52, 0.65 + (i % 4) * 0.08);
    fernGrid[cj * GRID_N + ci].push({
      mat: Array.from(dummy.matrix.elements),
      col: [grassCol.r, grassCol.g, grassCol.b],
    });
    fnPlaced++;
  }

  const flowerGeo = new THREE.DodecahedronGeometry(0.2, 0);
  const flowerMat = new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.05 });
  const flowerPalette = [0xfacc15, 0xf472b6, 0xf8fafc, 0x38bdf8];
  const flowerCol = new THREE.Color();
  const flowerTarget = compactMode ? 1800 : 4800;
  let flPlaced = 0;
  for (let i = 0; i < 12000 && flPlaced < flowerTarget; i++) {
    const a = i * 1.91;
    const rad = 10 + Math.sqrt((i * 179) % 1120000);
    const fx = Math.cos(a) * rad;
    const fz = Math.sin(a) * rad;
    if (Math.hypot(fx, fz - 48) < 6.8) continue;
    const fy = groundHeightAt(fx, fz);
    if (fy < 2.6 || fy > 17.0) continue;

    const ci = THREE.MathUtils.clamp(Math.floor((fx + 1280) / CHUNK_SPAN), 0, GRID_N - 1);
    const cj = THREE.MathUtils.clamp(Math.floor((fz + 1280) / CHUNK_SPAN), 0, GRID_N - 1);

    dummy.position.set(fx, fy + 0.26, fz);
    dummy.rotation.set(0, i * 0.7, 0);
    dummy.scale.setScalar(0.88 + (i % 4) * 0.24);
    dummy.updateMatrix();
    flowerCol.setHex(flowerPalette[i % flowerPalette.length]);
    flowerGrid[cj * GRID_N + ci].push({
      mat: Array.from(dummy.matrix.elements),
      col: [flowerCol.r, flowerCol.g, flowerCol.b],
    });
    flPlaced++;
  }

  const buildVegChunk = (
    cx: number,
    cz: number,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    entries: { mat: number[]; col: [number, number, number] }[]
  ) => {
    if (entries.length === 0) return;
    const inst = new THREE.InstancedMesh(geo, mat, entries.length);
    for (let k = 0; k < entries.length; k++) {
      tmpMat4.fromArray(entries[k].mat);
      inst.setMatrixAt(k, tmpMat4);
      grassCol.setRGB(entries[k].col[0], entries[k].col[1], entries[k].col[2]);
      inst.setColorAt(k, grassCol);
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    worldScene.add(inst);
    grassChunks.push({ cx, cz, mesh: inst });
  };

  for (let cj = 0; cj < GRID_N; cj++) {
    for (let ci = 0; ci < GRID_N; ci++) {
      const idx = cj * GRID_N + ci;
      const cx = -1280 + (ci + 0.5) * CHUNK_SPAN;
      const cz = -1280 + (cj + 0.5) * CHUNK_SPAN;
      buildVegChunk(cx, cz, tuftGeo, grassBladeMat, grassGrid[idx]);
      buildVegChunk(cx, cz, reedGeo, grassBladeMat, reedGrid[idx]);
      buildVegChunk(cx, cz, fernGeo, foliageMat, fernGrid[idx]);
      buildVegChunk(cx, cz, flowerGeo, flowerMat, flowerGrid[idx]);
    }
  }

  // Instanced Solid Starfall Crystals
  const crystalCount = compactMode ? 320 : 720;
  const crystalGeo = new THREE.OctahedronGeometry(0.58, 0);
  crystalGeo.scale(0.65, 2.2, 0.65);
  crystalGeo.translate(0, 0.9, 0);
  const crystalMat = new THREE.MeshPhysicalMaterial({
    color: 0x22d3ee,
    emissive: 0x0891b2,
    emissiveIntensity: 0.55,
    roughness: 0.14,
    metalness: 0.2,
    clearcoat: 1.0,
  });
  const crystalInst = new THREE.InstancedMesh(crystalGeo, crystalMat, crystalCount);
  let cIdx = 0;
  for (let i = 0; i < 1600 && cIdx < crystalCount; i++) {
    const a = i * 2.13;
    const rad = 22 + Math.sqrt((i * 227) % 1050000);
    const cx = Math.cos(a) * rad;
    const cz = Math.sin(a) * rad;
    const cy = groundHeightAt(cx, cz);
    if (cy < 2.0) continue;
    if (Math.abs(cx - Math.sin(cz * 0.022) * 8) < 6.5) continue;
    const cs = 0.78 + (i % 6) * 0.26;
    dummy.position.set(cx, cy - 0.1, cz);
    dummy.rotation.set(((i % 3) - 1) * 0.2, i * 0.8, (((i + 1) % 3) - 1) * 0.2);
    dummy.scale.setScalar(cs);
    dummy.updateMatrix();
    crystalInst.setMatrixAt(cIdx, dummy.matrix);
    addCylCollider(`crystal_${cIdx}`, cx, cz, 0.45 * cs, cy - 0.5, cy + 2.0 * cs, false);
    cIdx++;
  }
  crystalInst.count = cIdx;
  crystalInst.instanceMatrix.needsUpdate = true;
  crystalInst.computeBoundingSphere();
  worldScene.add(crystalInst);

  // Instanced Solid Weathered Boulders
  const rockCount = compactMode ? 280 : 620;
  const rockGeo = new THREE.DodecahedronGeometry(1.65, 0);
  const rockInst = new THREE.InstancedMesh(rockGeo, stoneMat, rockCount);
  rockInst.castShadow = !compactMode;
  rockInst.receiveShadow = true;
  let rIdx = 0;
  for (let i = 0; i < 1500 && rIdx < rockCount; i++) {
    const a = i * 1.618 * Math.PI * 2;
    const rad = 24 + Math.sqrt((i * 239) % 1060000);
    const rx = Math.cos(a) * rad;
    const rz = Math.sin(a) * rad;
    const ry = groundHeightAt(rx, rz);
    if (ry < 0.4) continue;
    if (Math.abs(rx - Math.sin(rz * 0.028) * 7) < 7.5 || Math.hypot(rx, rz - 48) < 20) continue;
    const sc = 0.7 + ((i * 17) % 95) / 100;
    dummy.position.set(rx, ry + 0.15, rz);
    dummy.rotation.set(i * 0.5, i * 1.2, i * 0.3);
    dummy.scale.set(sc * 1.25, sc * 0.78, sc);
    dummy.updateMatrix();
    rockInst.setMatrixAt(rIdx, dummy.matrix);
    addCylCollider(`rock_${rIdx}`, rx, rz, 1.45 * sc, ry - 0.8, ry + 1.28 * sc, true);
    rIdx++;
  }
  rockInst.count = rIdx;
  rockInst.instanceMatrix.needsUpdate = true;
  rockInst.computeBoundingSphere();
  worldScene.add(rockInst);

  // Breakable / Kickable Starfall Cyber Crates
  const crateGeo = new THREE.BoxGeometry(1.3, 1.3, 1.3);
  const crateMat = new THREE.MeshStandardMaterial({
    map: textures.cyberWallAlbedo,
    emissiveMap: textures.cyberWallEmissive,
    emissive: 0x00d9ff,
    emissiveIntensity: 0.45,
    roughness: 0.35,
    metalness: 0.5,
  });
  const crateCoords: [number, number][] = [
    [-4, 24], [-2.5, 24], [4, 24],
    [14, -8], [15.6, -8], [-12, -16], [-10.4, -16],
    [44, 18], [45.6, 18], [88, 12], [89.6, 12],
    [-54, 18], [-55.6, 18], [-12, -88], [12, -88],
    [-14, 108], [14, 108], [0, -138],
    [175, 16], [176.6, 16], [240, 28], [-175, 18], [-176.6, 18],
    [-238, 14], [0, 218], [12, 260], [0, -248], [-16, -295], [16, -295],
  ];
  crateCoords.forEach(([cx, cz], idx) => {
    const cy = groundHeightAt(cx, cz) + 0.65;
    const mesh = new THREE.Mesh(crateGeo, crateMat);
    mesh.position.set(cx, cy, cz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    worldScene.add(mesh);
    dynamicProps.push({
      id: `crate_${idx}`,
      position: new THREE.Vector3(cx, cy, cz),
      velocity: new THREE.Vector3(),
      rotVel: new THREE.Vector3(),
      radius: 0.9,
      broken: false,
      respawnTimer: 0,
      homePos: new THREE.Vector3(cx, cy, cz),
      mesh,
    });
  });

  // 6. Springs & Dash Rings
  const springBaseMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.25 });
  const springPadMat = new THREE.MeshStandardMaterial({
    color: 0xff2a3a,
    emissive: 0xaa0011,
    emissiveIntensity: 0.55,
    roughness: 0.3,
  });
  const springCoilMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.75, roughness: 0.25 });
  const addSpring = (id: string, x: number, z: number, impX: number, impY: number, impZ: number, yOffset = 0) => {
    const gy = groundHeightAt(x, z) + yOffset;
    const g = new THREE.Group();
    g.position.set(x, gy, z);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.35, 0.35, 16), springBaseMat);
    base.position.y = 0.175;
    g.add(base);
    const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.38, 12), springCoilMat);
    coil.position.y = 0.44;
    g.add(coil);
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.32, 0.3, 18), springPadMat);
    pad.name = 'springPad';
    pad.position.y = 0.62;
    const starTrim = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.09, 6, 16), springCoilMat);
    starTrim.rotation.x = Math.PI / 2;
    starTrim.position.y = 0.16;
    pad.add(starTrim);
    g.add(pad);
    worldScene.add(g);
    springs.push({
      id,
      position: new THREE.Vector3(x, gy + 0.62, z),
      impulse: new THREE.Vector3(impX, impY, impZ),
      mesh: g,
      cooldown: 0,
    });
  };

  addSpring('spring_start', 0, 14, 0, 39, -22);
  addSpring('spring_spire_east', 44, -74, 12, 42, -12);
  addSpring('spring_citadel', 0, -108, 0, 40, -24);
  addSpring('spring_east_ruins', 86, 34, 10, 36, -14);
  addSpring('spring_south_coast', 0, 128, 0, 39, -24);
  addSpring('spring_south_cape', 0, 265, 0, 42, 16);
  addSpring('spring_far_east', 238, 28, 12, 39, -14);
  addSpring('spring_far_west', -238, 30, -12, 39, -14);
  addSpring('spring_far_north', 0, -304, 0, 44, -22);

  const dashRingMat = new THREE.MeshStandardMaterial({
    color: 0xffc824,
    emissive: 0xee7700,
    emissiveIntensity: 0.68,
    metalness: 0.75,
    roughness: 0.2,
  });
  const addDashRing = (id: string, x: number, yOffset: number, z: number, dirX: number, dirY: number, dirZ: number, speed = 64) => {
    const gy = groundHeightAt(x, z) + yOffset;
    const g = new THREE.Group();
    g.position.set(x, gy, z);
    const dir = new THREE.Vector3(dirX, dirY, dirZ).normalize();
    g.lookAt(x + dir.x, gy + dir.y, z + dir.z);
    const torus = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.24, 12, 28), dashRingMat);
    g.add(torus);
    worldScene.add(g);
    dashRings.push({
      id,
      position: new THREE.Vector3(x, gy, z),
      direction: dir,
      speed,
      mesh: g,
      cooldown: 0,
    });
  };

  addDashRing('dash_1', 0, 14, -4, 0, 0.22, -1, 58);
  addDashRing('dash_2', 24, 17, -22, 0.45, 0.25, -1, 60);
  addDashRing('dash_3', -28, 16, -14, 0, 0.4, -1, 58);
  addDashRing('dash_4', -86, 19, 14, 0.25, 0.35, -1, 60);
  addDashRing('dash_5', 0, 18, 96, 0, 0.2, -1, 58);
  addDashRing('dash_6', 190, 15, 18, 1, 0.22, 0, 62);
  addDashRing('dash_7', -190, 15, 20, -1, 0.22, 0, 62);
  addDashRing('dash_8', 0, 18, -228, 0, 0.24, -1, 64);

  // Speed Boost Pads
  const boostPadMat = new THREE.MeshStandardMaterial({
    color: 0x00f0ff,
    emissive: 0x00c8ff,
    emissiveIntensity: 0.9,
    roughness: 0.2,
    metalness: 0.5,
  });
  const addBoostPad = (id: string, x: number, z: number, dirX: number, dirZ: number, speed = 50) => {
    const gy = groundHeightAt(x, z);
    const dir = new THREE.Vector3(dirX, 0, dirZ).normalize();
    const g = new THREE.Group();
    g.position.set(x, gy + 0.08, z);
    g.lookAt(x + dir.x, gy + 0.08, z + dir.z);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 4.6), stoneMat);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.18, 3.9), boostPadMat);
    g.add(frame, strip);
    worldScene.add(g);

    boostPads.push({
      id,
      position: new THREE.Vector3(x, gy + 0.2, z),
      direction: dir,
      speed,
      mesh: g,
      cooldown: 0,
    });
  };
  addBoostPad('pad_start_avenue', 0, 26, 0, -1, 48);
  addBoostPad('pad_meadow_ramp', -28, 12, 0, -1, 46);
  addBoostPad('pad_waterfall_ramp', -91, 46, 0.35, -1, 48);
  addBoostPad('pad_citadel_run', 0, -82, 0, -1, 52);
  addBoostPad('pad_east_highway', 135, 18, 1, 0, 54);
  addBoostPad('pad_west_highway', -135, 18, -1, 0, 54);
  addBoostPad('pad_south_highway', 0, 165, 0, 1, 54);
  addBoostPad('pad_north_highway', 0, -212, 0, -1, 56);

  // 7. Instanced Golden Rings (420 rings across 4x island routes)
  const rings: RingInstanceData[] = [];
  const ringGeom = new THREE.TorusGeometry(0.65, 0.16, 10, 20);
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xffd700,
    emissive: 0xdd8800,
    emissiveIntensity: 0.42,
    metalness: 0.9,
    roughness: 0.2,
  });

  const pushRing = (x: number, y: number, z: number) => {
    rings.push({
      position: new THREE.Vector3(x, y, z),
      collected: false,
      respawnTimer: 0,
      baseY: y,
    });
  };

  for (let i = 0; i < 14; i++) {
    const rz = 40 - i * 4.0;
    pushRing(Math.sin(rz * 0.028) * 7, groundHeightAt(0, rz) + 1.1, rz);
  }
  const _ringInwardTmp = new THREE.Vector3();
  const _ringTanTmp = new THREE.Vector3();
  grindRails.forEach((rail) => {
    if (rail.isLoopTube && rail.loopNormal) {
      const count = 22;
      for (let i = 1; i <= count; i++) {
        const t = i / (count + 1);
        const p = rail.curve.getPointAt(t);
        rail.curve.getTangentAt(t, _ringTanTmp).normalize();
        _ringInwardTmp.crossVectors(_ringTanTmp, rail.loopNormal).normalize();
        pushRing(
          p.x + _ringInwardTmp.x * 1.25,
          p.y + _ringInwardTmp.y * 1.25,
          p.z + _ringInwardTmp.z * 1.25
        );
      }
    } else {
      for (let i = 1; i <= 14; i++) {
        const p = rail.curve.getPointAt(i / 15);
        pushRing(p.x, p.y + 1.0, p.z);
      }
    }
  });
  for (let i = 0; i < 11; i++) {
    const ry = groundHeightAt(56, -86) + 2.5 + i * 2.8;
    pushRing(56, ry, -80.2);
  }
  for (let i = 0; i < 520; i++) {
    const a = i * 2.399;
    const rad = 26 + Math.sqrt((i * 223) % 980000);
    const rx = Math.cos(a) * rad;
    const rz = Math.sin(a) * rad;
    const ry = groundHeightAt(rx, rz);
    if (ry > 1.8) pushRing(rx, ry + 1.15, rz);
  }

  const ringInstancedMesh = new THREE.InstancedMesh(ringGeom, ringMat, rings.length);
  ringInstancedMesh.frustumCulled = false;
  worldScene.add(ringInstancedMesh);

  // 8. 5 Chaos Emeralds & 8 Memory Tokens
  const addCollectible = (
    id: string,
    kind: 'emerald' | 'token',
    x: number,
    yAbs: number,
    z: number,
    color: number,
    label: string
  ) => {
    const g = new THREE.Group();
    g.position.set(x, yAbs, z);
    const mat = new THREE.MeshPhysicalMaterial({
      color,
      emissive: color,
      emissiveIntensity: kind === 'emerald' ? 0.85 : 0.65,
      roughness: 0.08,
      metalness: 0.25,
      clearcoat: 1.0,
    });
    const gem = new THREE.Mesh(
      kind === 'emerald' ? new THREE.OctahedronGeometry(0.95, 0) : new THREE.OctahedronGeometry(0.65, 1),
      mat
    );
    gem.scale.set(1, 1.3, 1);
    g.add(gem);

    if (kind === 'emerald') {
      const aura = new THREE.Mesh(
        new THREE.TorusGeometry(1.3, 0.06, 8, 24),
        new THREE.MeshBasicMaterial({ color })
      );
      aura.rotation.x = Math.PI / 2;
      g.add(aura);

      // Subtle vertical sky guide beam so Emerald missions are visible across valleys
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.55, 52, 8, 1, true),
        new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.16,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      beam.position.set(x, yAbs + 26, z);
      worldScene.add(beam);
      emeraldBeams.set(id, beam);
    }

    worldScene.add(g);
    collectibles.push({
      id,
      kind,
      position: new THREE.Vector3(x, yAbs, z),
      collected: false,
      color,
      mesh: g,
      label,
    });
  };

  // 8. 7 Chaos Emeralds & 8 Memory Tokens
  addCollectible('emerald_green', 'emerald', 0, groundHeightAt(0, 32) + 2.5, 32, 0x10ff68, 'Зелёный Изумруд Хаоса');
  addCollectible('emerald_cyan', 'emerald', 45, groundHeightAt(45, -25) + 24.0, -25, 0x00e5ff, 'Голубой Изумруд Хаоса');
  addCollectible('emerald_yellow', 'emerald', 56, groundHeightAt(56, -86) + 38.5, -86, 0xffd700, 'Золотой Изумруд Хаоса');
  addCollectible('emerald_purple', 'emerald', -105, groundHeightAt(-105, 16) + 2.4, 16, 0xc04dff, 'Фиолетовый Изумруд Хаоса');
  addCollectible('emerald_blue', 'emerald', 0, groundHeightAt(0, 160) + 18.0, 160, 0x2955ff, 'Синий Изумруд Хаоса');
  addCollectible('emerald_white', 'emerald', 62, groundHeightAt(62, 10) + 3.0, 10, 0xf0f4ff, 'Алмазный Изумруд Хаоса');
  addCollectible('emerald_red', 'emerald', 0, groundHeightAt(0, -125) + 3.4, -125, 0xff2a4a, 'Алый Изумруд Хаоса');

  const tokenCoords: [number, number, number, string][] = [
    [12, 1.6, 8, 'Токен Памяти I'],
    [-28, 14.0, -6, 'Токен Памяти II'],
    [82, 14.2, 18, 'Токен Памяти III'],
    [-56, 32.0, -86, 'Токен Памяти IV'],
    [252, 2.5, 18, 'Токен Памяти V'],
    [0, 38.0, 282, 'Токен Памяти VI'],
    [-250, 2.5, 22, 'Токен Памяти VII'],
    [0, 2.6, -328, 'Токен Памяти VIII'],
  ];
  tokenCoords.forEach(([tx, tyOff, tz, label], idx) => {
    addCollectible(`token_${idx}`, 'token', tx, groundHeightAt(tx, tz) + tyOff, tz, 0xff55aa, label);
  });

  // 9. Cyber Space Portals
  const addPortal = (id: string, title: string, x: number, z: number) => {
    const gy = groundHeightAt(x, z);
    const g = new THREE.Group();
    g.position.set(x, gy, z);

    const archLeft = new THREE.Mesh(new THREE.BoxGeometry(1.4, 7.5, 1.6), stoneMat);
    archLeft.position.set(-3.2, 3.75, 0);
    archLeft.castShadow = true;
    const archRight = new THREE.Mesh(new THREE.BoxGeometry(1.4, 7.5, 1.6), stoneMat);
    archRight.position.set(3.2, 3.75, 0);
    archRight.castShadow = true;
    const archTop = new THREE.Mesh(new THREE.BoxGeometry(8.6, 1.4, 1.8), stoneMat);
    archTop.position.set(0, 7.6, 0);
    archTop.castShadow = true;

    const vortex = new THREE.Mesh(new THREE.TorusGeometry(2.5, 0.22, 12, 36), cyanTrimMat);
    vortex.name = 'portalRing';
    vortex.position.set(0, 3.8, 0);

    const corePlane = new THREE.Mesh(
      new THREE.CircleGeometry(2.35, 32),
      new THREE.MeshBasicMaterial({
        color: 0x00d9ff,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
      })
    );
    corePlane.position.set(0, 3.8, 0);

    g.add(archLeft, archRight, archTop, vortex, corePlane);
    worldScene.add(g);

    addBoxCollider(`${id}_pL`, x - 3.2, z, 0.75, 0.85, 0, gy - 0.5, gy + 7.5, true);
    addBoxCollider(`${id}_pR`, x + 3.2, z, 0.75, 0.85, 0, gy - 0.5, gy + 7.5, true);

    portals.push({
      id,
      title,
      position: new THREE.Vector3(x, gy + 3.5, z),
      mesh: g,
      cleared: false,
      rewardPosition: new THREE.Vector3(x, gy + 2, z + 6),
    });
  };

  addPortal('portal_1_1', 'Кибер-Пространство 1-1: Green Hill (3D)', 62, 10);
  addPortal('portal_1_2', 'Кибер-Пространство 1-2: Chemical Plant (3D)', -72, 46);
  addPortal('portal_1_3', 'Кибер-Пространство 1-3: Speed Highway (3D)', 26, 98);
  addPortal('portal_1_4', 'Кибер-Пространство 1-4: Sky Sanctuary (2D)', 118, -32);
  addPortal('portal_1_5', 'Кибер-Пространство 1-5: Rooftop Run (3D)', -135, -36);
  addPortal('portal_1_6', 'Кибер-Пространство 1-6: Crisis City (3D+2D)', 0, -210);
  addPortal('portal_1_7', 'Кибер-Пространство 1-7: Starfall Canyon (3D)', 142, -162);
  addPortal('portal_1_8', 'Кибер-Пространство 1-8: Hyper Citadel (3D+2D)', -146, -182);

  // 10. Story NPCs (Tails appears on Kronos as a cyan SOS hologram beamed out of Cyberspace)
  const tailsMesh = createTailsModel(textures);
  tailsMesh.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      const cloned = mats.map((mat) => {
        if (mat instanceof THREE.MeshStandardMaterial) {
          const h = mat.clone();
          h.color = new THREE.Color(0x67e8f9);
          h.emissive = new THREE.Color(0x06b6d4);
          h.emissiveIntensity = 0.95;
          h.transparent = true;
          h.opacity = 0.62;
          return h;
        }
        return mat;
      });
      m.material = Array.isArray(m.material) ? cloned : cloned[0];
    }
  });
  const holoRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.95, 0.055, 8, 32),
    new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  holoRing.name = 'holoRing';
  holoRing.rotation.x = Math.PI * 0.5;
  holoRing.position.y = 0.14;
  tailsMesh.add(holoRing);

  const tailsPos = new THREE.Vector3(-8, renderedGroundHeightAt(-8, 40), 40);
  tailsMesh.position.copy(tailsPos);
  tailsMesh.rotation.y = 0.65;
  worldScene.add(tailsMesh);
  addCylCollider('npc_tails_col', tailsPos.x, tailsPos.z, 0.65, tailsPos.y - 0.5, tailsPos.y + 1.8, false);
  npcs.push({
    id: 'npc_tails',
    name: 'Тейлз',
    portrait: 'tails',
    position: tailsPos,
    mesh: tailsMesh,
    talked: false,
    dialogue: [
      {
        speaker: 'Тейлз',
        portrait: 'tails',
        text: 'Соник! Ты слышишь меня?! Кибер-портал запер меня внутри цифрового пространства острова — эта голограмма лишь слабый сигнал SOS!',
      },
      {
        speaker: 'Тейлз',
        portrait: 'tails',
        text: 'Вход в Кибер-Тюрьму запечатал Титан «Гиганто». Беги вверх по Первому Монолиту [Shift], собери все 7 Изумрудов Хаоса и сокруши колосса — тогда откроется портал спасения!',
      },
      {
        speaker: 'Соник',
        portrait: 'hero',
        text: 'Держись, Тейлз! Я соберу все Изумруды, разберусь с «Гиганто» и обязательно вытащу тебя оттуда!',
      },
    ],
  });

  const sageMesh = createSageModel();
  const sagePos = new THREE.Vector3(15, groundHeightAt(15, -58), -58);
  sageMesh.position.copy(sagePos);
  sageMesh.rotation.y = -0.35;
  worldScene.add(sageMesh);
  addCylCollider('npc_sage_col', sagePos.x, sagePos.z, 0.7, sagePos.y - 0.5, sagePos.y + 2.2, false);
  npcs.push({
    id: 'npc_sage',
    name: 'Сейдж',
    portrait: 'sage',
    position: sagePos,
    mesh: sageMesh,
    talked: false,
    dialogue: [
      {
        speaker: 'Сейдж',
        portrait: 'sage',
        text: 'Предупреждение. Ты вторгся в закрытый сектор Звёздного Рубежа. Твоя кинетическая сигнатура нестабильна.',
      },
      {
        speaker: 'Сейдж',
        portrait: 'sage',
        text: 'Бронированные Стражи невосприимчивы к прямым ударам. Зажми [E], чтобы очертить вокруг них кольцо Циклопа (Cyloop) и разрушить их силовой барьер.',
      },
      {
        speaker: 'Соник',
        portrait: 'hero',
        text: 'Ценю подсказку, Сейдж. Кто бы ты ни была — я соберу все 7 Изумрудов Хаоса и остановлю Колосса «Гиганто» на северной цитадели.',
      },
    ],
  });

  const kocoMesh = createKocoModel();
  const kocoPos = new THREE.Vector3(94, groundHeightAt(94, 24), 24);
  kocoMesh.position.copy(kocoPos);
  worldScene.add(kocoMesh);
  addCylCollider('npc_koco_col', kocoPos.x, kocoPos.z, 0.5, kocoPos.y - 0.5, kocoPos.y + 1.2, false);
  npcs.push({
    id: 'npc_koco',
    name: 'Коко-Старейшина',
    portrait: 'system',
    position: kocoPos,
    mesh: kocoMesh,
    talked: false,
    dialogue: [
      {
        speaker: 'Система',
        portrait: 'system',
        text: 'Древний дух Коко пробуждается. Он открывает легенду Рубежа: только собрав все 7 Изумрудов Хаоса и пробудив Супер-Форму [T], ты сможешь сокрушить щит Колосса «Гиганто»!',
      },
      {
        speaker: 'Соник',
        portrait: 'hero',
        text: 'Семь Изумрудов Хаоса... Время зажечь золотое сияние на весь остров Кронос!',
      },
    ],
  });

  // 11. Enemies & Titan Boss «Гиганто»
  const addEnemy = (
    id: string,
    kind: 'soldier' | 'shield_guardian' | 'titan',
    x: number,
    z: number
  ) => {
    const gy = groundHeightAt(x, z);
    const mesh = createEnemyModel(kind);
    mesh.position.set(x, gy, z);
    worldScene.add(mesh);

    const hp = kind === 'titan' ? 720 : kind === 'shield_guardian' ? 40 : 20;
    enemies.push({
      id,
      kind,
      position: new THREE.Vector3(x, gy, z),
      homePosition: new THREE.Vector3(x, gy, z),
      velocity: new THREE.Vector3(),
      hp,
      maxHp: hp,
      shielded: kind === 'shield_guardian' || kind === 'titan',
      alive: true,
      hitFlash: 0,
      attackTimer: 0,
      stunTimer: 0,
      mesh,
      radius: kind === 'titan' ? 14.5 : kind === 'shield_guardian' ? 2.1 : 1.3,
      height: kind === 'titan' ? 34.0 : 2.2,
      phase: 1,
      attackState: 'idle',
      attackDuration: 0,
    });
  };

  addEnemy('soldier_1', 'soldier', 12, -12);
  addEnemy('soldier_2', 'soldier', -18, -22);
  addEnemy('soldier_3', 'soldier', 74, 24);
  addEnemy('soldier_4', 'soldier', -72, 12);
  addEnemy('soldier_5', 'soldier', -14, 96);
  addEnemy('soldier_6', 'soldier', 195, 22);
  addEnemy('soldier_7', 'soldier', -195, 28);
  addEnemy('soldier_8', 'soldier', 12, 232);
  addEnemy('soldier_9', 'soldier', -14, -275);
  addEnemy('soldier_10', 'soldier', 480, -260);
  addEnemy('soldier_11', 'soldier', -480, -420);
  addEnemy('soldier_12', 'soldier', 0, -590);
  addEnemy('guardian_1', 'shield_guardian', 6, -54);
  addEnemy('guardian_2', 'shield_guardian', 90, 6);
  addEnemy('guardian_3', 'shield_guardian', 238, 18);
  addEnemy('guardian_4', 'shield_guardian', -235, 20);
  addEnemy('guardian_5', 'shield_guardian', 610, 175);
  addEnemy('guardian_6', 'shield_guardian', -610, 135);

  // Dedicated Patrol Quest Enemies (5 Guardian Patrol targets around key landmarks)
  const patrolSpecs: Array<[string, 'soldier' | 'shield_guardian', number, number]> = [
    ['patrol_1', 'soldier', 72, 18],
    ['patrol_2', 'soldier', 115, -18],
    ['patrol_3', 'soldier', -72, -16],
    ['patrol_4', 'shield_guardian', 38, -74],
    ['patrol_5', 'soldier', -42, -74],
  ];
  for (const [pid, pkind, px, pz] of patrolSpecs) {
    addEnemy(pid, pkind, px, pz);
    patrolEnemyIds.push(pid);
  }

  addEnemy('titan_giganto', 'titan', 0, -158);

  // 12. Rich World Landmarks: Sky Platforming Ruins, Stone Colonnades & Oasis Pond
  const skyPlatformSpecs: Array<[number, number, number, number, number]> = [
    [14, 13.5, 22, 6.2, 6.2],
    [-16, 14.5, 10, 6.0, 6.0],
    [32, 19.0, -4, 6.8, 6.8],
    [-42, 16.0, 32, 6.4, 6.4],
    [76, 17.0, 2, 6.5, 6.5],
    [94, 21.0, -24, 6.5, 6.5],
    [-88, 19.0, 42, 7.0, 7.0],
    [-108, 25.0, 16, 7.2, 7.2],
    [22, 22.0, 82, 6.4, 6.4],
    [-22, 20.0, 92, 6.4, 6.4],
    [0, 17.5, 160, 8.2, 8.2],
    [42, 23.0, -52, 6.2, 6.2],
    [-42, 21.0, -52, 6.2, 6.2],
    [0, 24.0, -210, 8.0, 8.0],
  ];
  skyPlatformSpecs.forEach(([px, yOff, pz, sx, sz], idx) => {
    const py = groundHeightAt(px, pz) + yOff;
    const plat = new THREE.Group();
    plat.position.set(px, py, pz);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(sx, 1.1, sz), stoneMat);
    slab.castShadow = true;
    slab.receiveShadow = true;
    const rim = new THREE.Mesh(new THREE.BoxGeometry(sx + 0.3, 0.24, sz + 0.3), cyanTrimMat);
    rim.position.y = -0.35;
    plat.add(slab, rim);
    worldScene.add(plat);
    addBoxCollider(`sky_plat_${idx}`, px, pz, sx / 2, sz / 2, 0, py - 0.6, py + 0.55, true);
  });

  // Ancient Stone Colonnade Archways along central valleys & temple roads
  const colonnadeSpecs: Array<[number, number, number]> = [
    [0, 18, 0],
    [0, -34, 0],
    [-18, 30, 0.45],
    [48, 12, 1.35],
    [88, 18, 1.48],
    [-58, 22, -0.55],
    [0, 84, 0],
    [0, -76, 0],
  ];
  colonnadeSpecs.forEach(([ax, az, rotY], idx) => {
    const gy = groundHeightAt(ax, az);
    const arch = new THREE.Group();
    arch.position.set(ax, gy, az);
    arch.rotation.y = rotY;
    const colL = new THREE.Mesh(new THREE.BoxGeometry(1.5, 8.5, 1.5), stoneMat);
    colL.position.set(-4.2, 4.25, 0);
    colL.castShadow = true;
    colL.receiveShadow = true;
    const colR = new THREE.Mesh(new THREE.BoxGeometry(1.5, 8.5, 1.5), stoneMat);
    colR.position.set(4.2, 4.25, 0);
    colR.castShadow = true;
    colR.receiveShadow = true;
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(10.8, 1.35, 1.8), stoneMat);
    lintel.position.set(0, 8.9, 0);
    lintel.castShadow = true;
    const rune = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.22, 1.9), cyanTrimMat);
    rune.position.set(0, 8.3, 0);
    arch.add(colL, colR, lintel, rune);
    worldScene.add(arch);

    const cos = Math.cos(rotY);
    const sin = Math.sin(rotY);
    addBoxCollider(`arch_${idx}_L`, ax - 4.2 * cos, az + 4.2 * sin, 0.8, 0.8, rotY, gy - 0.5, gy + 8.6, true);
    addBoxCollider(`arch_${idx}_R`, ax + 4.2 * cos, az - 4.2 * sin, 0.8, 0.8, rotY, gy - 0.5, gy + 8.6, true);
  });

  // Inland Crystal Oasis Pond near East Temple (84, 34) — calm low-glare water
  const pondX = 84;
  const pondZ = 34;
  const pondY = groundHeightAt(pondX, pondZ) + 0.14;
  const pondGroup = new THREE.Group();
  pondGroup.position.set(pondX, pondY, pondZ);
  const pondWater = new THREE.Mesh(
    new THREE.CircleGeometry(10.5, 32),
    new THREE.MeshStandardMaterial({
      color: 0x0d6b7c,
      emissive: 0x062f3b,
      emissiveIntensity: 0.25,
      roughness: 0.34,
      metalness: 0.12,
      transparent: true,
      opacity: 0.84,
    })
  );
  pondWater.rotation.x = -Math.PI / 2;
  pondGroup.add(pondWater);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const rimRock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95 + (i % 3) * 0.35, 0), stoneMat);
    rimRock.position.set(Math.cos(a) * 10.6, 0.18, Math.sin(a) * 10.6);
    rimRock.rotation.set(i * 0.4, i * 0.9, 0);
    rimRock.scale.set(1.2, 0.65, 1.0);
    rimRock.castShadow = true;
    rimRock.receiveShadow = true;
    pondGroup.add(rimRock);
  }
  worldScene.add(pondGroup);

  // 13. Open-World Gameplay Quests
  // 13a. Speed Gate Time Trial (8 checkpoint arches across West Valley & Coast)
  const gateCoords: Array<[number, number]> = [
    [-24, 34],
    [-40, 10],
    [-64, -10],
    [-90, 14],
    [-102, 42],
    [-70, 58],
    [-34, 68],
    [0, 76],
  ];
  gateCoords.forEach(([gx, gz], idx) => {
    const gy = groundHeightAt(gx, gz);
    const nextPt = gateCoords[Math.min(gateCoords.length - 1, idx + 1)];
    const prevPt = gateCoords[Math.max(0, idx - 1)];
    const dirX = nextPt[0] - prevPt[0];
    const dirZ = nextPt[1] - prevPt[1];
    const yaw = Math.atan2(dirX, dirZ);

    const g = new THREE.Group();
    g.position.set(gx, gy, gz);
    g.rotation.y = yaw;

    const pillarL = new THREE.Mesh(new THREE.BoxGeometry(0.65, 5.2, 0.65), stoneMat);
    pillarL.position.set(-3.2, 2.6, 0);
    const pillarR = new THREE.Mesh(new THREE.BoxGeometry(0.65, 5.2, 0.65), stoneMat);
    pillarR.position.set(3.2, 2.6, 0);
    const ringMatGate = new THREE.MeshStandardMaterial({
      color: idx === 0 ? 0xfbbf24 : 0x22d3ee,
      emissive: idx === 0 ? 0xf59e0b : 0x06b6d4,
      emissiveIntensity: idx === 0 ? 0.9 : 0.45,
      roughness: 0.25,
      metalness: 0.6,
    });
    const ringMesh = new THREE.Mesh(new THREE.TorusGeometry(2.85, 0.2, 10, 28), ringMatGate);
    ringMesh.position.set(0, 3.1, 0);

    const beamMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.6, 40, 8, 1, true),
      new THREE.MeshBasicMaterial({
        color: idx === 0 ? 0xfbbf24 : 0x22d3ee,
        transparent: true,
        opacity: idx === 0 ? 0.22 : 0.0,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    beamMesh.position.set(0, 20, 0);

    g.add(pillarL, pillarR, ringMesh, beamMesh);
    worldScene.add(g);

    speedGates.push({
      id: `speed_gate_${idx}`,
      index: idx,
      position: new THREE.Vector3(gx, gy + 2.8, gz),
      mesh: g,
      ringMesh,
      beamMesh,
    });
  });

  // 13b. Lost Koco Rescue (6 wandering Kocos across Kronos Island)
  const lostKocoSpecs: Array<[string, string, number, number]> = [
    ['koco_lost_0', 'Коко-Путешественник', -44, 62],
    ['koco_lost_1', 'Коко у Оазиса', 84, 36],
    ['koco_lost_2', 'Коко у Водопада', -114, 20],
    ['koco_lost_3', 'Восточный Коко', 145, -38],
    ['koco_lost_4', 'Прибрежный Коко', 36, 122],
    ['koco_lost_5', 'Северный Коко', -48, -110],
  ];
  lostKocoSpecs.forEach(([kid, kname, kx, kz]) => {
    const ky = groundHeightAt(kx, kz);
    const kMesh = createKocoModel();
    kMesh.position.set(kx, ky + 0.15, kz);
    kMesh.scale.setScalar(1.22);
    worldScene.add(kMesh);

    const beamMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.42, 34, 8, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.17,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    beamMesh.position.set(kx, ky + 17, kz);
    worldScene.add(beamMesh);

    lostKocos.push({
      id: kid,
      name: kname,
      position: new THREE.Vector3(kx, ky + 0.8, kz),
      mesh: kMesh,
      beamMesh,
      rescued: false,
    });
  });

  // 13c. Ancient Cyloop Obelisks (4 runic obelisks awaiting Cyloop [E] activation)
  const obeliskSpecs: Array<[string, string, number, number]> = [
    ['obelisk_0', 'Обелиск Рассвета', 24, 56],
    ['obelisk_1', 'Обелиск Ветров', -46, -24],
    ['obelisk_2', 'Обелиск Восточных Руин', 88, -34],
    ['obelisk_3', 'Южный Береговой Обелиск', 0, 118],
  ];
  obeliskSpecs.forEach(([oid, oname, ox, oz]) => {
    const oy = groundHeightAt(ox, oz);
    const g = new THREE.Group();
    g.position.set(ox, oy, oz);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.2, 0.7, 8), stoneMat);
    base.position.y = 0.35;
    base.receiveShadow = true;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.15, 5.2, 6), stoneMat);
    shaft.position.y = 3.1;
    shaft.castShadow = true;
    const ringBase = new THREE.Mesh(new THREE.TorusGeometry(2.55, 0.1, 8, 28), cyanTrimMat);
    ringBase.rotation.x = Math.PI / 2;
    ringBase.position.y = 0.2;
    const crystalMesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.85, 0),
      new THREE.MeshStandardMaterial({
        color: 0x00e5ff,
        emissive: 0x00b8d4,
        emissiveIntensity: 0.75,
        roughness: 0.15,
        metalness: 0.4,
      })
    );
    crystalMesh.position.y = 6.7;
    crystalMesh.scale.set(1, 1.45, 1);

    g.add(base, shaft, ringBase, crystalMesh);
    worldScene.add(g);
    addCylCollider(`${oid}_col`, ox, oz, 1.3, oy - 0.5, oy + 5.8, false);

    cyloopObelisks.push({
      id: oid,
      name: oname,
      position: new THREE.Vector3(ox, oy + 1.0, oz),
      mesh: g,
      crystalMesh,
      activated: false,
    });
  });

  // Per-frame animated world visuals (0 GC allocations & distance-culled ring matrices)
  let ringsBootstrapped = false;
  const cachedSubParts = new Map<THREE.Object3D, THREE.Object3D | null>();
  const getCachedPart = (parent: THREE.Object3D, name: string): THREE.Object3D | null => {
    let found = cachedSubParts.get(parent);
    if (found === undefined) {
      found = parent.getObjectByName(name) ?? null;
      cachedSubParts.set(parent, found);
    }
    return found;
  };
  let cachedSageRing2: THREE.Object3D | null | undefined = undefined;

  const updateWorldVisuals = (
    time: number,
    dt: number,
    playerPos?: THREE.Vector3,
    windStrength = 1.0,
    cameraPos?: THREE.Vector3,
    qualityScale = 1.0
  ) => {
    if (grassBladeMat.userData.shader) {
      grassBladeMat.userData.shader.uniforms.uTime.value = time;
      grassBladeMat.userData.shader.uniforms.uWind.value = windStrength;
      if (playerPos) {
        grassBladeMat.userData.shader.uniforms.uPlayerPos.value.copy(playerPos);
      }
    }
    if (playerPos || cameraPos) {
      const qScale = THREE.MathUtils.clamp(qualityScale, 0.18, 1.0);
      const grassDist = (compactMode ? 140 : 300) * qScale;
      const grassMaxDistSq = grassDist * grassDist;
      for (let i = 0; i < grassChunks.length; i++) {
        const ch = grassChunks[i];
        let vis = false;
        if (playerPos) {
          const dx = ch.cx - playerPos.x;
          const dz = ch.cz - playerPos.z;
          if (dx * dx + dz * dz <= grassMaxDistSq) vis = true;
        }
        if (!vis && cameraPos) {
          const dx = ch.cx - cameraPos.x;
          const dz = ch.cz - cameraPos.z;
          if (dx * dx + dz * dz <= grassMaxDistSq) vis = true;
        }
        ch.mesh.visible = vis;
      }

      const treeDist = (compactMode ? 520 : 900) * THREE.MathUtils.lerp(0.32, 1.0, (qScale - 0.18) / 0.82);
      const treeMaxDistSq = treeDist * treeDist;
      for (let i = 0; i < treeChunks.length; i++) {
        const ch = treeChunks[i];
        let vis = false;
        if (playerPos) {
          const dx = ch.cx - playerPos.x;
          const dz = ch.cz - playerPos.z;
          if (dx * dx + dz * dz <= treeMaxDistSq) vis = true;
        }
        if (!vis && cameraPos) {
          const dx = ch.cx - cameraPos.x;
          const dz = ch.cz - cameraPos.z;
          if (dx * dx + dz * dz <= treeMaxDistSq) vis = true;
        }
        ch.mesh.visible = vis;
      }
    }
    if (foliageMat.userData.shader) {
      foliageMat.userData.shader.uniforms.uTime.value = time;
      foliageMat.userData.shader.uniforms.uWind.value = windStrength;
    }

    const ringArr = ringInstancedMesh.instanceMatrix.array as Float32Array;
    const px = playerPos ? playerPos.x : 0;
    const pz = playerPos ? playerPos.z : 0;
    const ringAnimRadiusSq = (compactMode ? 125 : 185) ** 2;
    let ringMatrixDirty = !ringsBootstrapped;
    for (let i = 0; i < rings.length; i++) {
      const r = rings[i];
      const base = i * 16;
      if (r.collected) {
        r.respawnTimer -= dt;
        if (r.respawnTimer <= 0) {
          r.collected = false;
        } else {
          if (ringArr[base + 13] > -400 || !ringsBootstrapped) {
            ringArr[base + 0] = 0.001;
            ringArr[base + 1] = 0;
            ringArr[base + 2] = 0;
            ringArr[base + 4] = 0;
            ringArr[base + 5] = 0.001;
            ringArr[base + 6] = 0;
            ringArr[base + 8] = 0;
            ringArr[base + 9] = 0;
            ringArr[base + 10] = 0.001;
            ringArr[base + 12] = 0;
            ringArr[base + 13] = -500;
            ringArr[base + 14] = 0;
            ringArr[base + 15] = 1;
            ringMatrixDirty = true;
          }
          continue;
        }
      }
      const dx = r.position.x - px;
      const dz = r.position.z - pz;
      if (ringsBootstrapped && dx * dx + dz * dz > ringAnimRadiusSq && ringArr[base + 13] > -400) {
        continue;
      }
      const ang = time * 2.6 + i * 0.3;
      const c = Math.cos(ang);
      const s = Math.sin(ang);
      ringArr[base + 0] = c;
      ringArr[base + 1] = 0;
      ringArr[base + 2] = -s;
      ringArr[base + 3] = 0;
      ringArr[base + 4] = 0;
      ringArr[base + 5] = 1;
      ringArr[base + 6] = 0;
      ringArr[base + 7] = 0;
      ringArr[base + 8] = s;
      ringArr[base + 9] = 0;
      ringArr[base + 10] = c;
      ringArr[base + 11] = 0;
      ringArr[base + 12] = r.position.x;
      ringArr[base + 13] = r.baseY + Math.sin(time * 3 + i) * 0.18;
      ringArr[base + 14] = r.position.z;
      ringArr[base + 15] = 1;
      ringMatrixDirty = true;
    }
    ringsBootstrapped = true;
    if (ringMatrixDirty) ringInstancedMesh.instanceMatrix.needsUpdate = true;

    for (const c of collectibles) {
      const beam = emeraldBeams.get(c.id);
      if (beam) beam.visible = !c.collected;
      if (c.collected) continue;
      c.mesh.rotation.y += dt * 1.9;
      c.mesh.position.y = c.position.y + Math.sin(time * 2.5 + c.position.x) * 0.25;
    }

    for (const k of lostKocos) {
      if (k.rescued) continue;
      k.mesh.rotation.y += dt * 1.3;
      k.mesh.position.y = groundHeightAt(k.position.x, k.position.z) + 0.18 + Math.sin(time * 3.1 + k.position.x) * 0.2;
    }

    for (const ob of cyloopObelisks) {
      ob.crystalMesh.rotation.y += dt * (ob.activated ? 3.2 : 1.4);
      ob.crystalMesh.position.y = 6.7 + Math.sin(time * 2.4 + ob.position.x) * 0.22;
    }

    for (const sg of speedGates) {
      sg.ringMesh.rotation.z += dt * 1.1;
    }

    for (let i = 0; i < floatingMonoliths.length; i++) {
      floatingMonoliths[i].position.y += Math.sin(time * 0.7 + i * 1.3) * dt * 0.35;
    }

    for (const npc of npcs) {
      if (npc.id === 'npc_tails') {
        const tails = getCachedPart(npc.mesh, 'twinTails');
        if (tails) tails.rotation.z = Math.sin(time * 5.4) * 0.24;
        const hRing = getCachedPart(npc.mesh, 'holoRing');
        if (hRing) hRing.rotation.z += dt * 1.9;
        npc.mesh.position.y = npc.position.y + Math.sin(time * 2.4) * 0.06;
      } else if (npc.id === 'npc_sage') {
        npc.mesh.position.y = npc.position.y + Math.sin(time * 2.1) * 0.25;
        const r1 = getCachedPart(npc.mesh, 'sageRing1');
        if (cachedSageRing2 === undefined) cachedSageRing2 = npc.mesh.getObjectByName('sageRing2') ?? null;
        if (r1) r1.rotation.z += dt * 1.8;
        if (cachedSageRing2) cachedSageRing2.rotation.x += dt * 1.4;
      }
    }

    for (const p of portals) {
      const pr = getCachedPart(p.mesh, 'portalRing');
      if (pr) pr.rotation.z += dt * 1.2;
    }

    for (const sp of springs) {
      if (sp.cooldown > 0) sp.cooldown = Math.max(0, sp.cooldown - dt);
      const pad = getCachedPart(sp.mesh, 'springPad');
      if (pad) {
        pad.position.y = sp.cooldown > 0 ? 0.62 + Math.sin((sp.cooldown / 0.35) * Math.PI) * 0.55 : 0.62;
      }
    }
    for (const dr of dashRings) {
      if (dr.cooldown > 0) dr.cooldown -= dt;
      dr.mesh.rotation.z += dt * 2.2;
    }
    for (const bp of boostPads) {
      if (bp.cooldown > 0) bp.cooldown -= dt;
    }
  };

  // Monumental Overgrown Ruined Cyberpunk Metropolis Background Skyline across the northern open sea (omitted in Combined World where real Ares City stands)
  if (includeDistantHorizon) {
  const horizonSkylineMat = new THREE.MeshStandardMaterial({
    map: textures.aresRuinedCityAlbedo,
    normalMap: textures.aresRuinedCityNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    emissiveMap: textures.aresRuinedCityEmissive,
    emissive: 0xffffff,
    emissiveIntensity: 0.72,
    color: 0x8ea4bc,
    roughness: 0.62,
    metalness: 0.34,
  });
  const horizonMossMat = new THREE.MeshStandardMaterial({
    color: 0x2d5e37,
    roughness: 0.88,
    metalness: 0.02,
  });
  const horizonBeaconMat = new THREE.MeshBasicMaterial({
    color: 0x00f5ff,
  });
  const horizonAmberMat = new THREE.MeshBasicMaterial({
    color: 0xff2a9d,
  });

  const horizonParts: THREE.BufferGeometry[] = [];
  const horizonMossParts: THREE.BufferGeometry[] = [];
  const horizonBeaconParts: THREE.BufferGeometry[] = [];
  const horizonAmberParts: THREE.BufferGeometry[] = [];

  for (let i = 0; i < 68; i++) {
    const ang = -Math.PI * 0.74 + (i / 67) * Math.PI * 0.48;
    const tier = i % 3;
    const dist = 1880 + tier * 240 + ((i * 37) % 140);
    const h = 230 + ((i * 67) % 280) + tier * 55;
    const w = 52 + ((i * 23) % 52);
    const d = 48 + ((i * 19) % 44);
    const bx = Math.cos(ang) * dist;
    const bz = Math.sin(ang) * dist;
    const tilt = i % 5 === 1 ? 0.075 : i % 7 === 2 ? -0.065 : 0;

    const mainTower = prepGeom(new THREE.BoxGeometry(w, h, d));
    if (tilt !== 0) mainTower.rotateZ(tilt);
    mainTower.rotateY(-ang + Math.PI * 0.5);
    mainTower.translate(bx, h * 0.46 - 10, bz);
    horizonParts.push(mainTower);

    // Stepped upper crown / spire on hero towers
    if (i % 2 === 0) {
      const upperH = h * 0.34;
      const crown = prepGeom(new THREE.BoxGeometry(w * 0.62, upperH, d * 0.62));
      if (tilt !== 0) crown.rotateZ(tilt * 1.15);
      crown.rotateY(-ang + Math.PI * 0.5);
      crown.translate(bx, h * 0.92 + upperH * 0.4 - 10, bz);
      horizonParts.push(crown);

      // Distant city warning beacon or glowing cyber core line
      const beacon = prepGeom(new THREE.BoxGeometry(w * 0.2, 8.0, d * 0.2));
      beacon.translate(bx, h * 0.92 + upperH - 6, bz);
      if (i % 4 === 0) horizonBeaconParts.push(beacon);
      else horizonAmberParts.push(beacon);
    }

    // Lush jungle moss/vine canopy patches clinging to ruined skyscraper tops & sides
    const mossCap = prepGeom(new THREE.DodecahedronGeometry(w * 0.48, 0));
    mossCap.scale(1.2, 0.55, 1.2);
    mossCap.translate(bx + (i % 2 === 0 ? w * 0.16 : -w * 0.16), h * 0.9 - 8, bz);
    horizonMossParts.push(mossCap);
  }

  // Ruined Suspension Sea-Bridge / Viaduct marking the distant city harbor across the ocean
  for (let s = 0; s < 16; s++) {
    const t = s / 15;
    const bx = THREE.MathUtils.lerp(-960, 960, t);
    const bz = -1720 - Math.sin(t * Math.PI) * 85;
    if (s === 7 || s === 8) continue; // Collapsed center shipping gap!
    const deck = prepGeom(new THREE.BoxGeometry(122, 12, 34));
    deck.rotateZ(s === 6 ? -0.15 : s === 9 ? 0.15 : 0);
    deck.translate(bx, s === 6 || s === 9 ? 58 : 72, bz);
    horizonParts.push(deck);
    if (s % 3 === 1) {
      const pylon = prepGeom(new THREE.BoxGeometry(24, 240, 42));
      pylon.translate(bx, 110, bz);
      horizonParts.push(pylon);
    }
  }

  const horizonGeo = mergeGeometries(horizonParts, false);
  if (horizonGeo) {
    const horizonMesh = new THREE.Mesh(horizonGeo, horizonSkylineMat);
    worldScene.add(horizonMesh);
  }
  const horizonMossGeo = mergeGeometries(horizonMossParts, false);
  if (horizonMossGeo) {
    worldScene.add(new THREE.Mesh(horizonMossGeo, horizonMossMat));
  }
  const horizonBeaconGeo = mergeGeometries(horizonBeaconParts, false);
  if (horizonBeaconGeo) {
    worldScene.add(new THREE.Mesh(horizonBeaconGeo, horizonBeaconMat));
  }
  const horizonAmberGeo = mergeGeometries(horizonAmberParts, false);
  if (horizonAmberGeo) {
    worldScene.add(new THREE.Mesh(horizonAmberGeo, horizonAmberMat));
  }
  }

  let skyArenaUpdater: ((time: number) => void) | null = null;
  if (includeDistantHorizon) {
    const builtArena = buildSkyArenaStructure(worldScene, SKY_ARENA_KRONOS_Z, solidColliders, springs);
    skyArenaUpdater = builtArena.updateArena;
  }

  // Ambient High-Altitude Cyber Sky Cruisers patrolling above Kronos
  const skyCruisers: Array<{ group: THREE.Group; cx: number; cz: number; rx: number; rz: number; y: number; speed: number; phase: number }> = [];
  if (!compactMode) {
    const cruiserBodyMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.8 });
    const cruiserGlowMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 1.5,
    });
    for (let c = 0; c < 4; c++) {
      const g = new THREE.Group();
      const hull = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.1, 9.6), cruiserBodyMat);
      const wing = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.32, 2.8), cruiserBodyMat);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.25, 0.55), cruiserGlowMat);
      strip.position.y = 0.22;
      g.add(hull, wing, strip);
      worldScene.add(g);
      skyCruisers.push({
        group: g,
        cx: (c % 2 === 0 ? -1 : 1) * 140,
        cz: -120 - c * 90,
        rx: 180 + c * 40,
        rz: 140 + c * 35,
        y: 62 + c * 14,
        speed: 0.16 + c * 0.03,
        phase: c * 1.57,
      });
    }
  }

  const baseUpdateWorldVisuals = updateWorldVisuals;
  const wrappedUpdateWorldVisuals = (
    time: number,
    dt: number,
    playerPos?: THREE.Vector3,
    windStrength?: number,
    cameraPos?: THREE.Vector3,
    qualityScale?: number
  ) => {
    baseUpdateWorldVisuals(time, dt, playerPos, windStrength, cameraPos, qualityScale);
    if (skyArenaUpdater) skyArenaUpdater(time);
    for (let i = 0; i < skyCruisers.length; i++) {
      const cr = skyCruisers[i];
      const ang = time * cr.speed + cr.phase;
      const nx = cr.cx + Math.cos(ang) * cr.rx;
      const nz = cr.cz + Math.sin(ang) * cr.rz;
      const tx = -Math.sin(ang) * cr.rx;
      const tz = Math.cos(ang) * cr.rz;
      cr.group.position.set(nx, cr.y + Math.sin(time * 1.3 + i) * 1.8, nz);
      cr.group.rotation.y = Math.atan2(tx, tz);
    }
  };

  kronosCachedGrid = heightGrid;

  return {
    kronosGroup,
    verticalSurfaces,
    solidColliders,
    dynamicProps,
    grindRails,
    springs,
    dashRings,
    boostPads,
    collectibles,
    enemies,
    npcs,
    portals,
    rings,
    ringInstancedMesh,
    floatingMonoliths,
    speedGates,
    lostKocos,
    cyloopObelisks,
    patrolEnemyIds,
    emeraldBeams,
    skyArenaCenter: includeDistantHorizon
      ? { x: 0, y: SKY_ARENA_Y, z: SKY_ARENA_KRONOS_Z, radius: SKY_ARENA_RADIUS }
      : undefined,
    updateWorldVisuals: wrappedUpdateWorldVisuals,
  };
}

// Analytical heightfield for Ares Overgrown Ruined City (Zone 2, exact 3,000m x 3,000m scale)
export function aresGroundHeightAt(x: number, z: number): number {
  const r = Math.hypot(x, z);
  const islandMask = 1.0 - THREE.MathUtils.smoothstep(r, 1050, 1280);

  // Rolling overgrown urban terrain + terraced hills
  const urbanHills =
    Math.sin(x * 0.011) * Math.cos(z * 0.012) * 5.8 +
    Math.sin(x * 0.027 + 0.8) * Math.sin(z * 0.025 - 0.4) * 2.4 +
    Math.cos((x - z) * 0.008) * 3.8;

  // Flat Awakening Plaza around (0, 48) & Central Avenue
  const startFlat = 1.0 - THREE.MathUtils.smoothstep(Math.hypot(x, z - 48), 24, 52);

  // Northern Wyvern Citadel Plateau around (0, -165)
  const citadelPlateau = (1.0 - THREE.MathUtils.smoothstep(Math.hypot(x, z + 165), 34, 66)) * 16.5;

  // Urban District Terraces
  const eastDistrict = (1.0 - THREE.MathUtils.smoothstep(Math.hypot(x - 95, z - 60), 26, 56)) * 7.5;
  const westDistrict = (1.0 - THREE.MathUtils.smoothstep(Math.hypot(x + 100, z - 65), 26, 58)) * 8.5;
  const neSector = (1.0 - THREE.MathUtils.smoothstep(Math.hypot(x - 140, z + 60), 28, 60)) * 9.5;
  const nwSector = (1.0 - THREE.MathUtils.smoothstep(Math.hypot(x + 150, z + 75), 28, 62)) * 10.5;
  const farNorthPark = (1.0 - THREE.MathUtils.smoothstep(Math.hypot(x, z + 325), 35, 78)) * 14.0;
  const southHarbor = (1.0 - THREE.MathUtils.smoothstep(Math.hypot(x, z - 265), 32, 68)) * 5.0;
  const farEastJungle = (1.0 - THREE.MathUtils.smoothstep(Math.hypot(x - 260, z - 15), 34, 72)) * 10.0;
  const farWestJungle = (1.0 - THREE.MathUtils.smoothstep(Math.hypot(x + 260, z - 15), 34, 72)) * 11.5;

  // Flooded urban canal channel winding east-west through the southern outskirts
  const canalCenterZ = 158 + Math.sin(x * 0.018) * 26;
  const canalCut =
    (1.0 - THREE.MathUtils.smoothstep(Math.abs(z - canalCenterZ), 6, 18)) *
    (1.0 - THREE.MathUtils.smoothstep(Math.abs(x), 18, 42)) *
    0.0 +
    (1.0 - THREE.MathUtils.smoothstep(Math.abs(z - canalCenterZ), 5, 16)) *
    THREE.MathUtils.smoothstep(Math.abs(x), 24, 52) *
    6.4;

  const baseH =
    5.4 +
    urbanHills * (1.0 - startFlat * 0.85) +
    citadelPlateau +
    eastDistrict +
    westDistrict +
    neSector +
    nwSector +
    farNorthPark +
    southHarbor +
    farEastJungle +
    farWestJungle -
    canalCut;

  return baseH * islandMask - (1.0 - islandMask) * 9.5;
}

export function aresGroundNormalAt(x: number, z: number, target = new THREE.Vector3()): THREE.Vector3 {
  const eps = 0.65;
  const hL = aresGroundHeightAt(x - eps, z);
  const hR = aresGroundHeightAt(x + eps, z);
  const hD = aresGroundHeightAt(x, z - eps);
  const hU = aresGroundHeightAt(x, z + eps);
  return target.set(hL - hR, 2 * eps, hD - hU).normalize();
}

export function buildAresRuinedCityWorld(
  scene: THREE.Scene,
  textures: ProceduralTextures,
  terrainMaterial: THREE.MeshStandardMaterial,
  compactMode = false
): WorldData {
  const cityGroup = new THREE.Group();
  scene.add(cityGroup);
  const worldScene = cityGroup;

  const verticalSurfaces: VerticalSurface[] = [];
  const solidColliders: SolidCollider[] = [];
  const dynamicProps: DynamicProp[] = [];
  const grindRails: GrindRail[] = [];
  const springs: SpringPad[] = [];
  const dashRings: DashRing[] = [];
  const boostPads: BoostPad[] = [];
  const collectibles: CollectibleItem[] = [];
  const enemies: EnemyEntity[] = [];
  const npcs: NpcEntity[] = [];
  const portals: CyberPortal[] = [];
  const floatingMonoliths: THREE.Mesh[] = [];
  const speedGates: SpeedGate[] = [];
  const lostKocos: LostKoco[] = [];
  const cyloopObelisks: CyloopObelisk[] = [];
  const patrolEnemyIds: string[] = [];
  const emeraldBeams = new Map<string, THREE.Mesh>();

  const addCylCollider = (
    id: string,
    x: number,
    z: number,
    radius: number,
    minY: number,
    maxY: number,
    walkableTop = false
  ) => {
    solidColliders.push({ id, kind: 'cylinder', x, z, radius, minY, maxY, walkableTop });
  };
  const addBoxCollider = (
    id: string,
    x: number,
    z: number,
    halfX: number,
    halfZ: number,
    rotY: number,
    minY: number,
    maxY: number,
    walkableTop = false
  ) => {
    solidColliders.push({ id, kind: 'box', x, z, halfX, halfZ, rotY, minY, maxY, walkableTop });
  };

  // 1. 3,000m x 3,000m Overgrown Urban Terrain Mesh
  const terrainSize = TERRAIN_MESH_SIZE;
  const segs = compactMode ? 240 : TERRAIN_MESH_SEGS;
  renderedHeightSegs = segs;
  aresCachedSegs = segs;
  const terrainGeo = new THREE.PlaneGeometry(terrainSize, terrainSize, segs, segs);
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position;
  const heightGrid = new Float32Array(posAttr.count);
  const colors = new Float32Array(posAttr.count * 3);
  const tmpColor = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i);
    const vy = aresGroundHeightAt(vx, vz);
    posAttr.setY(i, vy);
    heightGrid[i] = vy;

    const mossN = Math.sin(vx * 0.024) * Math.cos(vz * 0.024);
    const slopeEst = Math.abs(aresGroundHeightAt(vx + 2, vz) - vy) + Math.abs(aresGroundHeightAt(vx, vz + 2) - vy);
    if (vy < 1.3) {
      tmpColor.setRGB(0.32, 0.34, 0.3);
    } else if (slopeEst > 1.4) {
      tmpColor.setRGB(0.28, 0.3, 0.32);
    } else {
      tmpColor.setRGB(0.4 + mossN * 0.06, 0.56 + mossN * 0.08, 0.38);
    }
    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }
  renderedHeightGrid = heightGrid;
  aresCachedGrid = heightGrid;
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMaterial);
  terrainMesh.receiveShadow = true;
  worldScene.add(terrainMesh);

  // 2. Shared 4K Architectural & Cyberpunk Materials (Strong Roughness, Rain Sheen & Neon Emissive Contrast)
  const facadeMat = new THREE.MeshStandardMaterial({
    map: textures.aresRuinedCityAlbedo,
    normalMap: textures.aresRuinedCityNormal,
    normalScale: new THREE.Vector2(1.4, 1.4),
    emissiveMap: textures.aresRuinedCityEmissive,
    emissive: 0xffffff,
    emissiveIntensity: 0.85,
    color: 0x8491a6,
    roughness: 0.66,
    metalness: 0.24,
  });
  const concreteMat = new THREE.MeshStandardMaterial({
    map: textures.stoneAlbedo,
    normalMap: textures.stoneNormal,
    normalScale: new THREE.Vector2(1.15, 1.15),
    color: 0x5c6573,
    roughness: 0.88,
    metalness: 0.08,
  });
  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x1b2230,
    roughness: 0.36,
    metalness: 0.85,
  });
  const shatteredGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x183a52,
    roughness: 0.06,
    metalness: 0.86,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });
  const asphaltMat = new THREE.MeshStandardMaterial({
    map: textures.asphaltAlbedo,
    normalMap: textures.asphaltNormal,
    normalScale: new THREE.Vector2(1.25, 1.25),
    roughness: 0.34,
    metalness: 0.24,
  });
  const rebarMat = new THREE.MeshStandardMaterial({
    color: 0x5a3522,
    roughness: 0.56,
    metalness: 0.82,
  });
  const barkMat = new THREE.MeshStandardMaterial({
    map: textures.barkAlbedo,
    normalMap: textures.barkNormal,
    normalScale: new THREE.Vector2(1.35, 1.35),
    roughness: 0.9,
    metalness: 0.02,
  });
  const foliageMat = createTreeFoliageMaterial(textures.foliageAlbedo);
  const amberTrimMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.95,
    roughness: 0.24,
    metalness: 0.72,
  });
  const cyanTrimMat = new THREE.MeshStandardMaterial({
    color: 0x00e5ff,
    emissive: 0x00c8ee,
    emissiveIntensity: 1.25,
    roughness: 0.2,
    metalness: 0.55,
  });
  const magentaNeonMat = new THREE.MeshStandardMaterial({
    color: 0xff2a9d,
    emissive: 0xe6147e,
    emissiveIntensity: 1.3,
    roughness: 0.2,
    metalness: 0.45,
  });
  const holoBillboardMat = new THREE.MeshStandardMaterial({
    map: textures.cyberHoloAlbedo,
    emissiveMap: textures.cyberHoloAlbedo,
    emissive: 0xffffff,
    emissiveIntensity: 1.15,
    roughness: 0.14,
    metalness: 0.2,
    transparent: true,
    opacity: 0.9,
    side: THREE.FrontSide,
  });
  const holoBillboards: Array<{ mesh: THREE.Mesh; phase: number; baseY: number }> = [];

  // 3. Central Overgrown Ruined Awakening Plaza & Monumental Broken Archway
  const plazaY = aresGroundHeightAt(0, 48);
  const plazaDisc = new THREE.Mesh(new THREE.CylinderGeometry(16.2, 17.4, 3.0, 24), concreteMat);
  plazaDisc.position.set(0, plazaY + 0.4 - 1.5, 48);
  plazaDisc.receiveShadow = true;
  worldScene.add(plazaDisc);
  solidColliders.push({
    id: 'ares_plaza_disc',
    kind: 'cylinder',
    x: 0,
    z: 48,
    radius: 16.4,
    minY: plazaY - 3.0,
    maxY: plazaY + 0.4,
    walkableTop: true,
  });

  const plazaRing = new THREE.Mesh(new THREE.TorusGeometry(14.5, 0.28, 8, 40), amberTrimMat);
  plazaRing.rotation.x = Math.PI / 2;
  plazaRing.position.set(0, plazaY + 0.45, 48);
  worldScene.add(plazaRing);

  // Monumental Ruined City Gate on North edge of Plaza
  const gateL = new THREE.Mesh(new THREE.BoxGeometry(2.6, 13.5, 2.6), facadeMat);
  gateL.position.set(-10.5, plazaY + 6.75, 26);
  gateL.castShadow = !compactMode;
  const gateR = new THREE.Mesh(new THREE.BoxGeometry(2.6, 15.0, 2.6), facadeMat);
  gateR.position.set(10.5, plazaY + 7.5, 26);
  gateR.castShadow = !compactMode;
  const brokenLintel = new THREE.Mesh(new THREE.BoxGeometry(14.0, 2.0, 2.8), concreteMat);
  brokenLintel.position.set(-4.2, plazaY + 13.6, 26);
  brokenLintel.rotation.z = -0.18;
  brokenLintel.castShadow = !compactMode;
  worldScene.add(gateL, gateR, brokenLintel);
  addBoxCollider('plaza_gate_L', -10.5, 26, 1.35, 1.35, 0, plazaY - 1, plazaY + 13.5, true);
  addBoxCollider('plaza_gate_R', 10.5, 26, 1.35, 1.35, 0, plazaY - 1, plazaY + 15.0, true);

  // 4. Composite 4K Heavily Shattered Cyberpunk Skyscrapers (Merged Static Sub-Parts to Slash Draw Calls)
  const prepCityGeom = (g: THREE.BufferGeometry) => {
    const nonIdx = g.index ? g.toNonIndexed() : g;
    if (nonIdx.attributes.color) nonIdx.deleteAttribute('color');
    return nonIdx;
  };
  const staticCityParts = {
    concrete: [] as THREE.BufferGeometry[],
    darkSteel: [] as THREE.BufferGeometry[],
    rebar: [] as THREE.BufferGeometry[],
    glass: [] as THREE.BufferGeometry[],
    cyan: [] as THREE.BufferGeometry[],
    magenta: [] as THREE.BufferGeometry[],
    amber: [] as THREE.BufferGeometry[],
    overgrowth: [] as THREE.BufferGeometry[],
  };
  const _mTower = new THREE.Matrix4();
  const _mShaft = new THREE.Matrix4();
  const _mUpper = new THREE.Matrix4();
  const _mLocal = new THREE.Matrix4();
  const _mWorld = new THREE.Matrix4();
  const _eTmp = new THREE.Euler();
  const _qTmp = new THREE.Quaternion();
  const _vPos = new THREE.Vector3();
  const _vScale = new THREE.Vector3(1, 1, 1);

  const pushStaticPart = (
    bucket: THREE.BufferGeometry[],
    geom: THREE.BufferGeometry,
    parentMat: THREE.Matrix4,
    px: number,
    py: number,
    pz: number,
    rx = 0,
    ry = 0,
    rz = 0
  ) => {
    _eTmp.set(rx, ry, rz);
    _qTmp.setFromEuler(_eTmp);
    _vPos.set(px, py, pz);
    _mLocal.compose(_vPos, _qTmp, _vScale);
    _mWorld.multiplyMatrices(parentMat, _mLocal);
    const ng = prepCityGeom(geom);
    ng.applyMatrix4(_mWorld);
    bucket.push(ng);
  };

  let skyBuildIdx = 0;
  const buildHeroSkyscraper = (
    id: string,
    x: number,
    z: number,
    w: number,
    d: number,
    h: number,
    rotY: number,
    tiltZ: number,
    addRunnableWall: boolean
  ) => {
    const idx = skyBuildIdx++;
    const gy = aresGroundHeightAt(x, z);
    const tower = new THREE.Group();
    tower.position.set(x, gy, z);
    tower.rotation.y = rotY;
    tower.updateMatrix();
    _mTower.copy(tower.matrix);

    // Stepped dark cyber-concrete lobby podium with neon cornice trim (merged)
    const podiumH = Math.min(8.5, h * 0.18);
    pushStaticPart(staticCityParts.concrete, new THREE.BoxGeometry(w * 1.18, podiumH, d * 1.18), _mTower, 0, podiumH * 0.5 - 0.5, 0);
    pushStaticPart(
      idx % 2 === 0 ? staticCityParts.cyan : staticCityParts.magenta,
      new THREE.BoxGeometry(w * 1.2, 0.35, d * 1.2),
      _mTower,
      0,
      podiumH - 0.55,
      0
    );

    // Main Shattered Shaft Group
    const shaftGroup = new THREE.Group();
    shaftGroup.rotation.z = tiltZ;
    shaftGroup.updateMatrix();
    _mShaft.multiplyMatrices(_mTower, shaftGroup.matrix);

    const lowerH = h * 0.52;
    const upperH = h * 0.32;
    const breachY = lowerH + h * 0.08;

    const lowerShaft = new THREE.Mesh(new THREE.BoxGeometry(w, lowerH, d), facadeMat);
    lowerShaft.position.y = lowerH * 0.5;
    lowerShaft.castShadow = !compactMode;
    lowerShaft.receiveShadow = true;
    shaftGroup.add(lowerShaft);

    // Blown-out structural dark steel core & diagonal snapped girders (merged)
    pushStaticPart(staticCityParts.darkSteel, new THREE.BoxGeometry(w * 0.64, h * 0.24, d * 0.64), _mShaft, 0, breachY, 0);
    for (let g = 0; g < 6; g++) {
      const sideX = g % 2 === 0 ? -1 : 1;
      const sideZ = g < 3 ? -1 : 1;
      pushStaticPart(
        staticCityParts.rebar,
        new THREE.BoxGeometry(0.55, h * 0.22, 0.55),
        _mShaft,
        sideX * w * 0.38,
        breachY,
        sideZ * d * 0.38,
        (g % 3 - 1) * 0.34,
        0.2,
        (g % 2 === 0 ? 1 : -1) * 0.42
      );
    }

    // Tilted, fractured upper tower chunk collapsing sideways above the blast zone
    const upperGroup = new THREE.Group();
    upperGroup.position.set(w * 0.06 * (idx % 2 === 0 ? 1 : -1), lowerH + h * 0.14, 0);
    upperGroup.rotation.z = tiltZ * 2.4 + (idx % 2 === 0 ? 0.085 : -0.09);
    upperGroup.rotation.x = idx % 3 === 0 ? 0.05 : -0.04;
    upperGroup.updateMatrix();
    _mUpper.multiplyMatrices(_mShaft, upperGroup.matrix);

    const upperShaft = new THREE.Mesh(new THREE.BoxGeometry(w * 0.94, upperH, d * 0.94), facadeMat);
    upperShaft.position.y = upperH * 0.5;
    upperShaft.castShadow = !compactMode;
    upperShaft.receiveShadow = true;
    upperGroup.add(upperShaft);

    // Crown parapet, bent rebar ribs, antenna spire & beacon (merged)
    pushStaticPart(
      staticCityParts.concrete,
      new THREE.BoxGeometry(w * 0.88, 2.4, d * 0.88),
      _mUpper,
      w * 0.05,
      upperH - 0.4,
      -d * 0.04,
      0,
      0,
      idx % 2 === 0 ? 0.14 : -0.15
    );
    const rebarCount = compactMode ? 4 : 8;
    for (let r = 0; r < rebarCount; r++) {
      pushStaticPart(
        staticCityParts.rebar,
        new THREE.CylinderGeometry(0.12, 0.15, 6.2, 5),
        _mUpper,
        (-0.38 + (r % 4) * 0.25) * w,
        upperH + 1.9,
        (r < 4 ? -0.28 : 0.28) * d,
        (r % 2 === 0 ? 1 : -1) * 0.35,
        0,
        ((r % 3) - 1) * 0.38
      );
    }
    const spireH = 10 + (idx % 3) * 4;
    pushStaticPart(staticCityParts.darkSteel, new THREE.CylinderGeometry(0.12, 0.42, spireH, 6), _mUpper, -w * 0.22, upperH + spireH * 0.5, d * 0.18);
    pushStaticPart(
      idx % 2 === 0 ? staticCityParts.magenta : staticCityParts.cyan,
      new THREE.SphereGeometry(0.65, 8, 8),
      _mUpper,
      -w * 0.22,
      upperH + spireH,
      d * 0.18
    );

    shaftGroup.add(upperGroup);

    // Reflective dark cyber-glass curtain strips & concrete corner exoskeleton piers (merged)
    pushStaticPart(staticCityParts.glass, new THREE.BoxGeometry(w * 1.01, lowerH * 0.82, d * 0.36), _mShaft, 0, lowerH * 0.48, 0);
    pushStaticPart(staticCityParts.glass, new THREE.BoxGeometry(w * 0.36, lowerH * 0.82, d * 1.01), _mShaft, 0, lowerH * 0.48, 0);
    [-1, 1].forEach((sx) => {
      [-1, 1].forEach((sz, ci) => {
        const pierH = ci === 1 && idx % 2 === 0 ? lowerH * 0.92 : h * 0.94;
        pushStaticPart(staticCityParts.concrete, new THREE.BoxGeometry(w * 0.13, pierH, d * 0.13), _mShaft, sx * w * 0.48, pierH * 0.5, sz * d * 0.48);
      });
    });

    // Vertical Neon Strips (merged)
    pushStaticPart(
      idx % 2 === 0 ? staticCityParts.magenta : staticCityParts.cyan,
      new THREE.BoxGeometry(0.38, lowerH * 0.72, 0.38),
      _mShaft,
      -w * 0.49,
      lowerH * 0.52,
      d * 0.49
    );
    pushStaticPart(
      idx % 2 === 0 ? staticCityParts.cyan : staticCityParts.amber,
      new THREE.BoxGeometry(0.38, upperH * 0.65, 0.38),
      _mShaft,
      w * 0.49,
      lowerH + h * 0.28,
      -d * 0.49
    );

    // Giant Glowing Holographic Billboard (frame merged, animated holoFace stays separate)
    const boardW = Math.max(9.5, w * 0.72);
    const boardH = boardW * 0.58;
    const boardY = Math.min(h * 0.44, 24 + (idx % 3) * 5);
    const holoTilt = idx % 3 === 1 ? -0.14 : 0;
    pushStaticPart(staticCityParts.darkSteel, new THREE.BoxGeometry(boardW + 0.8, boardH + 0.8, 0.45), _mShaft, 0, boardY, d * 0.55, 0, 0, holoTilt);
    const holoFace = new THREE.Mesh(new THREE.PlaneGeometry(boardW, boardH), holoBillboardMat);
    holoFace.position.set(0, boardY, d * 0.55 + 0.32);
    if (holoTilt !== 0) holoFace.rotation.z = holoTilt;
    shaftGroup.add(holoFace);
    holoBillboards.push({ mesh: holoFace, phase: idx * 1.37, baseY: boardY });

    // Lush Jungle Canopy & Overgrowth Vines merged into a single static draw call (massive FPS win!)
    const mossGeo1 = new THREE.DodecahedronGeometry(w * 0.28, 1);
    mossGeo1.scale(1.35, 0.55, 1.15);
    pushStaticPart(staticCityParts.overgrowth, mossGeo1, _mShaft, -w * 0.2, breachY + 1.4, d * 0.24);
    const mossGeo2 = new THREE.DodecahedronGeometry(w * 0.24, 1);
    mossGeo2.scale(1.2, 0.65, 1.2);
    pushStaticPart(staticCityParts.overgrowth, mossGeo2, _mShaft, w * 0.22, h * 0.86, -d * 0.25);

    const vineCount = compactMode ? 2 : 4;
    for (let v = 0; v < vineCount; v++) {
      const vineH = lowerH * (0.45 + (v % 2) * 0.28);
      pushStaticPart(
        staticCityParts.overgrowth,
        new THREE.BoxGeometry(1.1, vineH, 0.45),
        _mShaft,
        (-0.34 + v * (compactMode ? 0.68 : 0.22)) * w,
        lowerH - vineH * 0.5,
        d * 0.51
      );
    }

    tower.add(shaftGroup);
    worldScene.add(tower);

    // Solid walkable tower + podium colliders
    addBoxCollider(`${id}_podium`, x, z, w * 0.6, d * 0.6, rotY, gy - 2, gy + podiumH - 0.1, true);
    addBoxCollider(id, x, z, w * 0.52, d * 0.52, rotY, gy - 2, gy + h, true);

    // Allow Sonic to wall-run straight up major skyscrapers!
    if (addRunnableWall) {
      verticalSurfaces.push({
        id: `${id}_wall`,
        kind: 'box_wall',
        position: new THREE.Vector3(x, gy - 0.5, z),
        halfSize: new THREE.Vector3(w * 0.52, h, d * 0.52),
        rotationY: rotY,
        height: h + 0.5,
      });

      // Glowing cyan cyber run-guide strips (merged)
      pushStaticPart(staticCityParts.cyan, new THREE.BoxGeometry(0.42, h * 0.82, 0.35), _mShaft, -w * 0.3, h * 0.44, d * 0.52);
      pushStaticPart(staticCityParts.cyan, new THREE.BoxGeometry(0.42, h * 0.82, 0.35), _mShaft, w * 0.3, h * 0.44, d * 0.52);
    }
  };

  // 18 Hero 4K Skyscrapers forming the Dense Ruined Metropolis Core
  const heroSkyscrapers: Array<[string, number, number, number, number, number, number, number, boolean]> = [
    ['sky_central_e1', 56, 72, 18, 18, 46, 0.12, -0.02, true],
    ['sky_central_w1', -58, 68, 20, 18, 52, -0.15, 0.03, true],
    ['sky_east_hub', 95, 60, 20, 20, 48, 0.28, 0.02, true],
    ['sky_west_hub', -100, 65, 22, 20, 56, -0.22, -0.03, true],
    ['sky_ave_ne', 44, -28, 18, 18, 62, 0.05, 0.02, true],
    ['sky_ave_nw', -46, -34, 18, 20, 58, -0.08, -0.02, true],
    ['sky_fin_1', 140, -60, 22, 18, 66, 0.35, 0.04, true],
    ['sky_fin_2', 112, -108, 16, 16, 44, -0.18, -0.03, false],
    ['sky_west_ruin1', -150, -75, 22, 22, 64, -0.32, -0.04, true],
    ['sky_west_ruin2', -112, -118, 18, 18, 42, 0.22, 0.02, false],
    ['sky_citadel_flank_l', -42, -162, 16, 16, 54, 0.18, 0.04, true],
    ['sky_citadel_flank_r', 42, -162, 16, 16, 54, -0.18, -0.04, true],
    ['sky_south_harbor_e', 62, 185, 20, 20, 44, 0.4, 0.02, false],
    ['sky_south_harbor_w', -68, 192, 22, 18, 48, -0.35, -0.02, false],
    ['sky_outer_e1', 245, 25, 24, 22, 72, 0.14, 0.03, false],
    ['sky_outer_w1', -245, 28, 24, 24, 70, -0.2, -0.03, false],
    ['sky_outer_n1', 64, -275, 22, 22, 76, 0.1, 0.02, false],
    ['sky_outer_n2', -68, -282, 24, 20, 68, -0.14, -0.02, false],
  ];
  heroSkyscrapers.forEach((spec) => buildHeroSkyscraper(...spec));

  // 34 Outer Skyline Merged Ruined Towers (r = 320..920m) giving authentic 3,000m mega-city horizon
  const outerSkylineParts: THREE.BufferGeometry[] = [];
  const prepGeom = (g: THREE.BufferGeometry) => (g.index ? g.toNonIndexed() : g);
  for (let i = 0; i < 34; i++) {
    const ang = (i / 34) * Math.PI * 2 + 0.17;
    const dist = 340 + ((i * 89) % 520);
    const tx = Math.cos(ang) * dist;
    const tz = Math.sin(ang) * dist;
    const ty = aresGroundHeightAt(tx, tz);
    if (ty < 1.5) continue;
    const tw = 22 + (i % 5) * 6;
    const th = 58 + ((i * 23) % 72);
    const towerGeo = prepGeom(new THREE.BoxGeometry(tw, th, tw));
    if (i % 4 === 1) towerGeo.rotateZ(0.05);
    towerGeo.rotateY(i * 0.4);
    towerGeo.translate(tx, ty + th * 0.5 - 2, tz);
    outerSkylineParts.push(towerGeo);
    addBoxCollider(`outer_skyline_${i}`, tx, tz, tw * 0.52, tw * 0.52, i * 0.4, ty - 4, ty + th - 2, true);
  }
  const mergedOuterTowers = mergeGeometries(outerSkylineParts, false);
  if (mergedOuterTowers) {
    const skylineMesh = new THREE.Mesh(mergedOuterTowers, facadeMat);
    skylineMesh.castShadow = !compactMode;
    skylineMesh.receiveShadow = true;
    worldScene.add(skylineMesh);
  }

  // 5. Elevated Ruined Highways, Concrete T-Piers, Abandoned Vehicles & Multi-Span Grind Rails
  const highwaySpecs: Array<[string, number, number, number, number, number, number, number]> = [
    ['hwy_central', 0, -4, 130, 10.5, 11.5, 0, 0],
    ['hwy_east', 86, 12, 115, 10.0, 14.5, 0.58, 0.04],
    ['hwy_west', -88, 18, 120, 10.0, 13.5, -0.52, -0.03],
    ['hwy_south', 0, 132, 110, 11.0, 10.5, Math.PI * 0.48, 0.02],
    ['hwy_north_e', 78, -110, 105, 9.5, 16.0, -0.78, 0],
    ['hwy_north_w', -78, -110, 105, 9.5, 16.0, 0.78, 0],
  ];

  highwaySpecs.forEach(([hid, hx, hz, hlen, hwidth, hheight, rotY, tiltX]) => {
    const gy = aresGroundHeightAt(hx, hz);
    const hwyGroup = new THREE.Group();
    hwyGroup.position.set(hx, gy + hheight, hz);
    hwyGroup.rotation.y = rotY;
    hwyGroup.rotation.x = tiltX;
    hwyGroup.updateMatrix();
    _mTower.copy(hwyGroup.matrix);

    // 4K Cracked Asphalt Road Deck
    const deck = new THREE.Mesh(new THREE.BoxGeometry(hwidth, 1.4, hlen), asphaltMat);
    deck.castShadow = !compactMode;
    deck.receiveShadow = true;
    hwyGroup.add(deck);
    worldScene.add(hwyGroup);

    // Barriers, Concrete T-Piers, Rebar & Neon Highway Gantries (merged!)
    [-1, 1].forEach((side) => {
      pushStaticPart(staticCityParts.concrete, new THREE.BoxGeometry(0.85, 1.35, hlen), _mTower, side * (hwidth * 0.5 - 0.45), 1.15, 0);
    });
    for (const pz of [-hlen * 0.34, 0, hlen * 0.34]) {
      pushStaticPart(staticCityParts.concrete, new THREE.CylinderGeometry(1.5, 1.9, hheight + 6, 8), _mTower, 0, -(hheight + 6) * 0.5, pz);
      pushStaticPart(staticCityParts.concrete, new THREE.BoxGeometry(hwidth * 0.9, 1.4, 2.8), _mTower, 0, -1.2, pz);
    }
    for (let r = 0; r < 4; r++) {
      pushStaticPart(
        staticCityParts.rebar,
        new THREE.CylinderGeometry(0.09, 0.1, 4.2, 5),
        _mTower,
        (-1.5 + r) * 1.6,
        0.2,
        hlen * 0.5 + 1.5,
        Math.PI / 2 + (r % 2 === 0 ? 0.18 : -0.14),
        0,
        0
      );
    }
    for (const gz of [-hlen * 0.28, hlen * 0.28]) {
      const tilt = gz > 0 ? 0.08 : -0.06;
      pushStaticPart(staticCityParts.darkSteel, new THREE.BoxGeometry(0.45, 5.2, 0.45), _mTower, -hwidth * 0.48, 3.3, gz);
      pushStaticPart(staticCityParts.darkSteel, new THREE.BoxGeometry(0.45, 5.2, 0.45), _mTower, hwidth * 0.48, 3.3, gz);
      pushStaticPart(staticCityParts.darkSteel, new THREE.BoxGeometry(hwidth * 1.02, 0.55, 0.55), _mTower, 0, 5.8, gz, 0, 0, tilt);
      pushStaticPart(
        gz > 0 ? staticCityParts.magenta : staticCityParts.cyan,
        new THREE.BoxGeometry(hwidth * 0.75, 0.22, 0.62),
        _mTower,
        0,
        5.52,
        gz,
        0,
        0,
        tilt
      );
    }

    addBoxCollider(hid, hx, hz, hwidth * 0.5, hlen * 0.5, rotY, gy + hheight - 1.5, gy + hheight + 0.8, true);

    // Grind Rail running along top of highway barrier!
    const sin = Math.sin(rotY);
    const cos = Math.cos(rotY);
    const railOffX = (hwidth * 0.5 - 0.45) * cos;
    const railOffZ = -(hwidth * 0.5 - 0.45) * sin;
    const pStart = new THREE.Vector3(
      hx + railOffX - sin * (hlen * 0.48),
      gy + hheight + 1.9,
      hz + railOffZ - cos * (hlen * 0.48)
    );
    const pMid = new THREE.Vector3(hx + railOffX, gy + hheight + 2.3, hz + railOffZ);
    const pEnd = new THREE.Vector3(
      hx + railOffX + sin * (hlen * 0.48),
      gy + hheight + 1.9,
      hz + railOffZ + cos * (hlen * 0.48)
    );
    const curve = new THREE.CatmullRomCurve3([pStart, pMid, pEnd]);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.22, 8, false), amberTrimMat);
    worldScene.add(tube);
    grindRails.push({ id: `${hid}_rail`, curve, length: hlen });
  });

  // Cyberpunk Tilted Neon Streetlights lining Central Plaza & North Boulevard (merged!)
  for (let i = -3; i <= 4; i++) {
    const lz = 36 - i * 24;
    if (Math.abs(lz - 48) < 12) continue;
    for (const side of [-1, 1]) {
      const lx = side * 11.2;
      const ly = aresGroundHeightAt(lx, lz);
      if (ly < 1.8) continue;
      const lampRotZ = side * (i % 2 === 0 ? 0.14 : -0.09);
      _eTmp.set(0, 0, lampRotZ);
      _qTmp.setFromEuler(_eTmp);
      _vPos.set(lx, ly, lz);
      _mTower.compose(_vPos, _qTmp, _vScale);
      pushStaticPart(staticCityParts.darkSteel, new THREE.CylinderGeometry(0.16, 0.22, 7.2, 6), _mTower, 0, 3.6, 0);
      pushStaticPart(staticCityParts.darkSteel, new THREE.BoxGeometry(2.6, 0.22, 0.26), _mTower, -side * 1.1, 7.1, 0);
      pushStaticPart(
        (i + side) % 2 === 0 ? staticCityParts.cyan : staticCityParts.magenta,
        new THREE.BoxGeometry(1.4, 0.18, 0.32),
        _mTower,
        -side * 1.6,
        6.95,
        0
      );
    }
  }

  // Emit merged static city parts (~7 draw calls instead of ~520!)
  const emitMerged = (parts: THREE.BufferGeometry[], mat: THREE.Material, receive = true) => {
    if (parts.length === 0) return;
    const merged = mergeGeometries(parts, false);
    if (!merged) return;
    const m = new THREE.Mesh(merged, mat);
    m.receiveShadow = receive;
    worldScene.add(m);
  };
  emitMerged(staticCityParts.concrete, concreteMat, true);
  emitMerged(staticCityParts.darkSteel, darkSteelMat, true);
  emitMerged(staticCityParts.rebar, rebarMat, false);
  emitMerged(staticCityParts.glass, shatteredGlassMat, false);
  emitMerged(staticCityParts.cyan, cyanTrimMat, false);
  emitMerged(staticCityParts.magenta, magentaNeonMat, false);
  emitMerged(staticCityParts.amber, amberTrimMat, false);
  emitMerged(staticCityParts.overgrowth, foliageMat, false);

  // Grand Sky-Rail linking Central Plaza to Wyvern Citadel across the Ruined Skyline
  const grandSkyPts = [
    new THREE.Vector3(-42, aresGroundHeightAt(-42, 48) + 22, 48),
    new THREE.Vector3(-22, aresGroundHeightAt(-22, 0) + 34, 0),
    new THREE.Vector3(0, aresGroundHeightAt(0, -68) + 38, -68),
    new THREE.Vector3(24, aresGroundHeightAt(24, -125) + 32, -125),
    new THREE.Vector3(0, aresGroundHeightAt(0, -150) + 26, -150),
  ];
  const grandCurve = new THREE.CatmullRomCurve3(grandSkyPts);
  const grandTube = new THREE.Mesh(new THREE.TubeGeometry(grandCurve, 56, 0.26, 8, false), cyanTrimMat);
  worldScene.add(grandTube);
  grindRails.push({ id: 'ares_grand_sky_rail', curve: grandCurve, length: grandCurve.getLength() });

  // Flooded Urban Canal Water Plane (calm dark turquoise surface along southern river cut)
  const canalWater = new THREE.Mesh(
    new THREE.PlaneGeometry(1400, 44),
    new THREE.MeshStandardMaterial({
      color: 0x0b5359,
      roughness: 0.26,
      metalness: 0.14,
      transparent: true,
      opacity: 0.82,
    })
  );
  canalWater.rotation.x = -Math.PI / 2;
  canalWater.position.set(0, 1.4, 158);
  worldScene.add(canalWater);

  // 6. Dense Tropical Jungle Canopy (8x8 Chunked Instanced Trees: Giant Banyans, Tropical Palms, Jungle Oaks)
  const colorizeFoliage = (
    geom: THREE.BufferGeometry,
    seed: number,
    amp: number,
    baseHueTint: [number, number, number],
    perturb = true
  ) => {
    const g = prepGeom(geom);
    const pos = g.attributes.position;
    const cols = new Float32Array(pos.count * 3);
    g.computeBoundingBox();
    const minY = g.boundingBox ? g.boundingBox.min.y : 0;
    const maxY = g.boundingBox ? g.boundingBox.max.y : 1;
    const spanY = Math.max(0.01, maxY - minY);
    for (let i = 0; i < pos.count; i++) {
      let vx = pos.getX(i);
      let vy = pos.getY(i);
      let vz = pos.getZ(i);
      const n =
        Math.sin(vx * 2.5 + seed) * Math.cos(vz * 2.5 - seed * 0.7) * amp +
        Math.sin(vy * 3.4 + vx * 1.8) * (amp * 0.45);
      if (perturb) {
        vx *= 1 + n;
        vy *= 1 + n * 0.45;
        vz *= 1 + n;
        pos.setXYZ(i, vx, vy, vz);
      }
      const hNorm = THREE.MathUtils.clamp((vy - minY) / spanY, 0, 1);
      const shade = 0.46 + hNorm * 0.56 + n * 0.22;
      cols[i * 3] = THREE.MathUtils.clamp(baseHueTint[0] * shade, 0, 1.25);
      cols[i * 3 + 1] = THREE.MathUtils.clamp(baseHueTint[1] * shade, 0, 1.25);
      cols[i * 3 + 2] = THREE.MathUtils.clamp(baseHueTint[2] * shade, 0, 1.25);
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    g.computeVertexNormals();
    return g;
  };

  // Archetype A: Giant Rainforest Banyan / Kapok Tree with Buttress Roots & Spreading Canopy
  const banyanTrunkParts: THREE.BufferGeometry[] = [];
  const bMain = new THREE.CylinderGeometry(0.45, 0.95, 11.5, 7);
  bMain.translate(0, 5.75, 0);
  banyanTrunkParts.push(prepGeom(bMain));
  for (let r = 0; r < 5; r++) {
    const a = (r / 5) * Math.PI * 2;
    const buttress = new THREE.CylinderGeometry(0.18, 0.52, 3.6, 5);
    buttress.rotateZ(0.48);
    buttress.rotateY(a);
    buttress.translate(Math.cos(a) * 0.85, 1.2, Math.sin(a) * 0.85);
    banyanTrunkParts.push(prepGeom(buttress));
  }
  for (let b = 0; b < 5; b++) {
    const a = b * 2.399;
    const br = new THREE.CylinderGeometry(0.12, 0.28, 4.4, 5);
    br.translate(0, 2.2, 0);
    br.rotateZ(-0.92);
    br.rotateY(a);
    br.translate(0, 8.6 + (b % 2) * 0.9, 0);
    banyanTrunkParts.push(prepGeom(br));
  }
  const banyanTrunkGeo = mergeGeometries(banyanTrunkParts, false)!;

  const banyanCrownParts: THREE.BufferGeometry[] = [];
  for (let c = 0; c < 10; c++) {
    const a = c * 2.399;
    const dist = c < 2 ? 0.5 : 2.1 + (c % 3) * 0.7;
    const cy = 9.8 + (c % 4) * 0.85 + (c < 2 ? 1.4 : 0);
    const rad = c < 2 ? 2.5 : 1.7 + (c % 3) * 0.35;
    const puff = new THREE.IcosahedronGeometry(rad, 1);
    puff.scale(1.32, 0.58, 1.22);
    puff.translate(Math.cos(a) * dist, cy, Math.sin(a) * dist);
    banyanCrownParts.push(colorizeFoliage(puff, c * 1.7, 0.22, [0.58, 0.98, 0.52]));
  }
  const banyanCrownGeo = mergeGeometries(banyanCrownParts, false)!;

  // Archetype B: Tropical Rainforest Broadleaf Tree
  const jungleOakTrunkParts: THREE.BufferGeometry[] = [];
  const joMain = new THREE.CylinderGeometry(0.24, 0.58, 7.6, 6);
  joMain.translate(0, 3.8, 0);
  jungleOakTrunkParts.push(prepGeom(joMain));
  for (let b = 0; b < 4; b++) {
    const a = (b / 4) * Math.PI * 2 + 0.5;
    const br = new THREE.CylinderGeometry(0.08, 0.18, 2.8, 5);
    br.translate(0, 1.4, 0);
    br.rotateZ(-0.78);
    br.rotateY(a);
    br.translate(0, 5.2, 0);
    jungleOakTrunkParts.push(prepGeom(br));
  }
  const jungleOakTrunkGeo = mergeGeometries(jungleOakTrunkParts, false)!;

  const jungleOakCrownParts: THREE.BufferGeometry[] = [];
  for (let c = 0; c < 7; c++) {
    const a = c * 2.399;
    const dist = c === 0 ? 0 : 1.35 + (c % 3) * 0.45;
    const cy = 6.5 + (c % 3) * 0.7 + (c === 0 ? 1.0 : 0);
    const g = new THREE.IcosahedronGeometry(c === 0 ? 1.9 : 1.35, 1);
    g.scale(1.2, 0.72, 1.12);
    g.translate(Math.cos(a) * dist, cy, Math.sin(a) * dist);
    jungleOakCrownParts.push(colorizeFoliage(g, c * 2.1, 0.2, [0.72, 1.04, 0.56]));
  }
  const jungleOakCrownGeo = mergeGeometries(jungleOakCrownParts, false)!;

  // Archetype C: Tropical Jungle Palm
  const palmTrunkParts: THREE.BufferGeometry[] = [];
  let pxOff = 0;
  for (let seg = 0; seg < 5; seg++) {
    const cyl = new THREE.CylinderGeometry(0.28 - seg * 0.036, 0.34 - seg * 0.036, 1.75, 6);
    const tilt = seg * 0.1;
    cyl.rotateZ(-tilt);
    cyl.translate(pxOff, seg * 1.56 + 0.875, 0);
    pxOff += Math.sin(tilt) * 0.95;
    palmTrunkParts.push(prepGeom(cyl));
  }
  const palmTrunkGeo = mergeGeometries(palmTrunkParts, false)!;

  const palmCrownParts: THREE.BufferGeometry[] = [];
  for (let f = 0; f < 8; f++) {
    const a = (f / 8) * Math.PI * 2;
    const frond = new THREE.PlaneGeometry(1.15, 3.8, 1, 3);
    const fp = frond.attributes.position;
    for (let v = 0; v < fp.count; v++) {
      const fy = fp.getY(v) + 1.9;
      const t = fy / 3.8;
      fp.setXYZ(v, fp.getX(v) * (1 - t * 0.76), fy * 0.56, -t * t * 1.4 + t * 0.55);
    }
    frond.rotateX(0.92 + (f % 2) * 0.18);
    frond.rotateY(a);
    frond.translate(pxOff, 7.75, 0);
    palmCrownParts.push(colorizeFoliage(frond, f * 1.3, 0.06, [0.78, 1.08, 0.48], false));
  }
  const palmCrownGeo = mergeGeometries(palmCrownParts, false)!;

  interface VegChunk {
    cx: number;
    cz: number;
    mesh: THREE.InstancedMesh;
  }
  const treeChunks: VegChunk[] = [];
  const TREE_GRID = 8;
  const TREE_SPAN = 320;
  const treeCells = Array.from({ length: TREE_GRID * TREE_GRID }, () => ({
    banyans: [] as { mat: number[]; col: [number, number, number] }[],
    oaks: [] as { mat: number[]; col: [number, number, number] }[],
    palms: [] as { mat: number[]; col: [number, number, number] }[],
  }));

  const dummy = new THREE.Object3D();
  const treeCol = new THREE.Color();
  let bIdx = 0;
  let oIdx = 0;
  let plIdx = 0;
  const banyanTarget = compactMode ? 380 : 920;
  const oakTarget = compactMode ? 400 : 960;
  const palmTarget = compactMode ? 260 : 620;

  for (let i = 0; i < 6500 && (bIdx < banyanTarget || oIdx < oakTarget || plIdx < palmTarget); i++) {
    const angle = i * 2.39996;
    const rad = 26 + Math.sqrt((i * 197) % 1060000);
    const tx = Math.cos(angle) * rad;
    const tz = Math.sin(angle) * rad;
    const ty = aresGroundHeightAt(tx, tz);
    if (ty < 1.9) continue;
    // Keep major plazas & avenues clear of tree trunks
    if (
      Math.hypot(tx, tz - 48) < 22 ||
      Math.hypot(tx, tz + 165) < 42 ||
      Math.abs(tx) < 12.5 ||
      Math.abs(tz - 18) < 12.5
    ) {
      continue;
    }

    let insideTower = false;
    for (const [_, sx, sz, sw, sd] of heroSkyscrapers) {
      if (Math.abs(tx - sx) < sw * 0.72 && Math.abs(tz - sz) < sd * 0.72) {
        insideTower = true;
        break;
      }
    }
    if (insideTower) continue;

    const s = 0.88 + ((i * 37) % 54) / 100;
    dummy.position.set(tx, ty - 0.35, tz);
    dummy.rotation.set((((i * 7) % 10) - 5) * 0.014, (i * 1.17) % (Math.PI * 2), (((i * 11) % 10) - 5) * 0.014);
    dummy.scale.set(s, s * (0.9 + ((i * 13) % 28) / 100), s);
    dummy.updateMatrix();

    const ci = THREE.MathUtils.clamp(Math.floor((tx + 1280) / TREE_SPAN), 0, TREE_GRID - 1);
    const cj = THREE.MathUtils.clamp(Math.floor((tz + 1280) / TREE_SPAN), 0, TREE_GRID - 1);
    const cell = treeCells[cj * TREE_GRID + ci];

    const isPalm = (ty < 5.0 || rad > 820 || (tz > 140 && rad > 250)) && plIdx < palmTarget && i % 3 !== 0;
    const isBanyan = !isPalm && i % 3 === 0 && bIdx < banyanTarget;

    if (isPalm) {
      treeCol.setHSL(0.25 + ((i % 7) - 3) * 0.012, 0.56, 0.42 + (i % 4) * 0.04);
      cell.palms.push({ mat: Array.from(dummy.matrix.elements), col: [treeCol.r, treeCol.g, treeCol.b] });
      addCylCollider(`ares_palm_${plIdx}`, tx, tz, 0.52 * s, ty - 0.5, ty + 6.5 * s, false);
      plIdx++;
    } else if (isBanyan) {
      treeCol.setHSL(0.32 + ((i % 7) - 3) * 0.014, 0.54, 0.36 + (i % 4) * 0.04);
      cell.banyans.push({ mat: Array.from(dummy.matrix.elements), col: [treeCol.r, treeCol.g, treeCol.b] });
      addCylCollider(`ares_banyan_${bIdx}`, tx, tz, 0.85 * s, ty - 0.5, ty + 8.5 * s, false);
      bIdx++;
    } else if (oIdx < oakTarget) {
      treeCol.setHSL(0.28 + ((i % 7) - 3) * 0.014, 0.55, 0.4 + (i % 4) * 0.04);
      cell.oaks.push({ mat: Array.from(dummy.matrix.elements), col: [treeCol.r, treeCol.g, treeCol.b] });
      addCylCollider(`ares_oak_${oIdx}`, tx, tz, 0.62 * s, ty - 0.5, ty + 5.8 * s, false);
      oIdx++;
    }
  }

  const tmpMat4 = new THREE.Matrix4();
  const buildTreeChunkPair = (
    cx: number,
    cz: number,
    trunkGeo: THREE.BufferGeometry,
    crownGeo: THREE.BufferGeometry,
    entries: { mat: number[]; col: [number, number, number] }[]
  ) => {
    if (entries.length === 0) return;
    const trunks = new THREE.InstancedMesh(trunkGeo, barkMat, entries.length);
    const crowns = new THREE.InstancedMesh(crownGeo, foliageMat, entries.length);
    trunks.castShadow = !compactMode;
    trunks.receiveShadow = true;
    for (let k = 0; k < entries.length; k++) {
      tmpMat4.fromArray(entries[k].mat);
      trunks.setMatrixAt(k, tmpMat4);
      crowns.setMatrixAt(k, tmpMat4);
      treeCol.setRGB(entries[k].col[0], entries[k].col[1], entries[k].col[2]);
      crowns.setColorAt(k, treeCol);
    }
    trunks.instanceMatrix.needsUpdate = true;
    crowns.instanceMatrix.needsUpdate = true;
    if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
    trunks.computeBoundingSphere();
    crowns.computeBoundingSphere();
    worldScene.add(trunks, crowns);
    treeChunks.push({ cx, cz, mesh: trunks }, { cx, cz, mesh: crowns });
  };

  for (let cj = 0; cj < TREE_GRID; cj++) {
    for (let ci = 0; ci < TREE_GRID; ci++) {
      const cx = -1280 + (ci + 0.5) * TREE_SPAN;
      const cz = -1280 + (cj + 0.5) * TREE_SPAN;
      const cell = treeCells[cj * TREE_GRID + ci];
      buildTreeChunkPair(cx, cz, banyanTrunkGeo, banyanCrownGeo, cell.banyans);
      buildTreeChunkPair(cx, cz, jungleOakTrunkGeo, jungleOakCrownGeo, cell.oaks);
      buildTreeChunkPair(cx, cz, palmTrunkGeo, palmCrownGeo, cell.palms);
    }
  }

  // 7. Dense Jungle Undergrowth (16x16 Chunked Wind-Reactive Grass, Reeds, Tropical Ferns & Wildflowers)
  const buildRealisticGrassTuft = (blades: number, minH: number, maxH: number, goldenTip: boolean): THREE.BufferGeometry => {
    const parts: THREE.BufferGeometry[] = [];
    for (let b = 0; b < blades; b++) {
      const yaw = (b / blades) * Math.PI * 2 + (b % 2) * 0.45;
      const lean = 0.16 + (b % 4) * 0.09;
      const height = minH + ((b * 37) % 100) / 100 * (maxH - minH);
      const w0 = goldenTip ? 0.056 : 0.084;
      const w1 = goldenTip ? 0.036 : 0.056;
      const dx = Math.cos(yaw);
      const dz = Math.sin(yaw);
      const px = -dz;
      const pz = dx;
      const ox0 = dx * (goldenTip ? 0.08 : 0.16);
      const oz0 = dz * (goldenTip ? 0.08 : 0.16);
      const x1 = ox0 + dx * lean * 0.42;
      const y1 = height * 0.48;
      const z1 = oz0 + dz * lean * 0.42;
      const x2 = ox0 + dx * lean;
      const y2 = height;
      const z2 = oz0 + dz * lean;

      const verts = new Float32Array([
        ox0 - px * w0, 0, oz0 - pz * w0,
        ox0 + px * w0, 0, oz0 + pz * w0,
        x1 + px * w1, y1, z1 + pz * w1,
        ox0 - px * w0, 0, oz0 - pz * w0,
        x1 + px * w1, y1, z1 + pz * w1,
        x1 - px * w1, y1, z1 - pz * w1,
        x1 - px * w1, y1, z1 - pz * w1,
        x1 + px * w1, y1, z1 + pz * w1,
        x2, y2, z2,
      ]);
      const c0 = [0.09, 0.24, 0.08];
      const c1 = [0.24, 0.56, 0.18];
      const c2 = goldenTip ? [0.84, 0.8, 0.32] : [0.56, 0.9, 0.28];
      const cols = new Float32Array([
        ...c0, ...c0, ...c1,
        ...c0, ...c1, ...c1,
        ...c1, ...c1, ...c2,
      ]);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(verts, 3));
      g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      g.computeVertexNormals();
      parts.push(g);
    }
    return mergeGeometries(parts, false)!;
  };

  const buildFernClusterGeo = (): THREE.BufferGeometry => {
    const parts: THREE.BufferGeometry[] = [];
    for (let f = 0; f < 6; f++) {
      const ang = (f / 6) * Math.PI * 2 + (f % 2) * 0.25;
      const frond = new THREE.PlaneGeometry(0.52, 1.55, 1, 3);
      const fp = frond.attributes.position;
      const cols = new Float32Array(fp.count * 3);
      for (let v = 0; v < fp.count; v++) {
        const fy = fp.getY(v) + 0.775;
        const t = fy / 1.55;
        fp.setXYZ(v, fp.getX(v) * (1 - t * 0.72), fy * 0.74, -t * t * 0.5 + t * 0.25);
        cols[v * 3] = 0.14 + t * 0.22;
        cols[v * 3 + 1] = 0.4 + t * 0.4;
        cols[v * 3 + 2] = 0.12 + t * 0.1;
      }
      frond.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      frond.rotateX(0.68 + (f % 2) * 0.16);
      frond.rotateY(ang);
      frond.computeVertexNormals();
      parts.push(prepGeom(frond));
    }
    return mergeGeometries(parts, false)!;
  };

  const grassBladeMat = createGrassBladeMaterial();
  const tuftGeo = buildRealisticGrassTuft(compactMode ? 3 : 5, 0.52, 1.15, false);
  const reedGeo = buildRealisticGrassTuft(compactMode ? 2 : 3, 1.15, 1.75, true);
  const fernGeo = buildFernClusterGeo();

  const grassChunks: VegChunk[] = [];
  const GRID_N = 16;
  const CHUNK_SPAN = 160;
  const grassGrid: { mat: number[]; col: [number, number, number] }[][] = Array.from({ length: GRID_N * GRID_N }, () => []);
  const reedGrid: { mat: number[]; col: [number, number, number] }[][] = Array.from({ length: GRID_N * GRID_N }, () => []);
  const fernGrid: { mat: number[]; col: [number, number, number] }[][] = Array.from({ length: GRID_N * GRID_N }, () => []);
  const flowerGrid: { mat: number[]; col: [number, number, number] }[][] = Array.from({ length: GRID_N * GRID_N }, () => []);

  const grassCol = new THREE.Color();
  const grassTarget = compactMode ? 42000 : 128000;
  let gPlaced = 0;
  for (let i = 0; i < 260000 && gPlaced < grassTarget; i++) {
    const a = i * 2.39996;
    const rad = 5 + Math.sqrt((i * 173) % 1210000);
    const gx = Math.cos(a) * rad;
    const gz = Math.sin(a) * rad;
    if (Math.hypot(gx, gz - 48) < 11.5) continue;
    const gy = aresGroundHeightAt(gx, gz);
    if (gy < 1.8 || gy > 24.0) continue;

    const ci = THREE.MathUtils.clamp(Math.floor((gx + 1280) / CHUNK_SPAN), 0, GRID_N - 1);
    const cj = THREE.MathUtils.clamp(Math.floor((gz + 1280) / CHUNK_SPAN), 0, GRID_N - 1);
    dummy.position.set(gx, gy - 0.05, gz);
    dummy.rotation.set(0, (i * 1.7) % (Math.PI * 2), 0);
    const gs = 0.9 + (i % 7) * 0.18;
    dummy.scale.set(gs, gs * (0.88 + (i % 5) * 0.19), gs);
    dummy.updateMatrix();
    grassCol.setHSL(0.28 + ((i % 11) - 5) * 0.012, 0.56, 0.68 + (i % 6) * 0.07);
    grassGrid[cj * GRID_N + ci].push({
      mat: Array.from(dummy.matrix.elements),
      col: [grassCol.r, grassCol.g, grassCol.b],
    });
    gPlaced++;
  }

  let rdPlaced = 0;
  const aresReedTarget = compactMode ? 6000 : 18000;
  for (let i = 0; i < 42000 && rdPlaced < aresReedTarget; i++) {
    const a = i * 2.137;
    const rad = 10 + Math.sqrt((i * 269) % 1180000);
    const rx = Math.cos(a) * rad;
    const rz = Math.sin(a) * rad;
    if (Math.hypot(rx, rz - 48) < 12.0) continue;
    const ry = aresGroundHeightAt(rx, rz);
    if (ry < 1.5 || ry > 18.0) continue;
    const ci = THREE.MathUtils.clamp(Math.floor((rx + 1280) / CHUNK_SPAN), 0, GRID_N - 1);
    const cj = THREE.MathUtils.clamp(Math.floor((rz + 1280) / CHUNK_SPAN), 0, GRID_N - 1);
    dummy.position.set(rx, ry - 0.05, rz);
    dummy.rotation.set(0, (i * 1.1) % (Math.PI * 2), 0);
    dummy.scale.setScalar(0.96 + (i % 5) * 0.2);
    dummy.updateMatrix();
    grassCol.setHSL(0.2 + (i % 7) * 0.015, 0.54, 0.8);
    reedGrid[cj * GRID_N + ci].push({
      mat: Array.from(dummy.matrix.elements),
      col: [grassCol.r, grassCol.g, grassCol.b],
    });
    rdPlaced++;
  }

  let fnPlaced = 0;
  const aresFernTarget = compactMode ? 3200 : 9500;
  for (let i = 0; i < 24000 && fnPlaced < aresFernTarget; i++) {
    const a = i * 2.618;
    const rad = 12 + Math.sqrt((i * 211) % 1140000);
    const fx = Math.cos(a) * rad;
    const fz = Math.sin(a) * rad;
    if (Math.hypot(fx, fz - 48) < 12.0) continue;
    const fy = aresGroundHeightAt(fx, fz);
    if (fy < 1.8 || fy > 21.0) continue;
    const ci = THREE.MathUtils.clamp(Math.floor((fx + 1280) / CHUNK_SPAN), 0, GRID_N - 1);
    const cj = THREE.MathUtils.clamp(Math.floor((fz + 1280) / CHUNK_SPAN), 0, GRID_N - 1);
    dummy.position.set(fx, fy - 0.06, fz);
    dummy.rotation.set(0, (i * 1.4) % (Math.PI * 2), 0);
    dummy.scale.setScalar(0.95 + (i % 5) * 0.24);
    dummy.updateMatrix();
    grassCol.setHSL(0.32 + ((i % 7) - 3) * 0.014, 0.56, 0.66 + (i % 4) * 0.08);
    fernGrid[cj * GRID_N + ci].push({
      mat: Array.from(dummy.matrix.elements),
      col: [grassCol.r, grassCol.g, grassCol.b],
    });
    fnPlaced++;
  }

  const flowerGeo = new THREE.DodecahedronGeometry(0.22, 0);
  const flowerMat = new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.05 });
  const flowerPalette = [0xf59e0b, 0xf43f5e, 0xfef08a, 0x38bdf8];
  const flowerCol = new THREE.Color();
  let flPlaced = 0;
  const aresFlowerTarget = compactMode ? 1600 : 4500;
  for (let i = 0; i < 12000 && flPlaced < aresFlowerTarget; i++) {
    const a = i * 1.91;
    const rad = 10 + Math.sqrt((i * 179) % 1120000);
    const fx = Math.cos(a) * rad;
    const fz = Math.sin(a) * rad;
    if (Math.hypot(fx, fz - 48) < 12.0) continue;
    const fy = aresGroundHeightAt(fx, fz);
    if (fy < 2.2 || fy > 18.0) continue;
    const ci = THREE.MathUtils.clamp(Math.floor((fx + 1280) / CHUNK_SPAN), 0, GRID_N - 1);
    const cj = THREE.MathUtils.clamp(Math.floor((fz + 1280) / CHUNK_SPAN), 0, GRID_N - 1);
    dummy.position.set(fx, fy + 0.28, fz);
    dummy.rotation.set(0, i * 0.7, 0);
    dummy.scale.setScalar(0.9 + (i % 4) * 0.25);
    dummy.updateMatrix();
    flowerCol.setHex(flowerPalette[i % flowerPalette.length]);
    flowerGrid[cj * GRID_N + ci].push({
      mat: Array.from(dummy.matrix.elements),
      col: [flowerCol.r, flowerCol.g, flowerCol.b],
    });
    flPlaced++;
  }

  const buildVegChunk = (
    cx: number,
    cz: number,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    entries: { mat: number[]; col: [number, number, number] }[]
  ) => {
    if (entries.length === 0) return;
    const inst = new THREE.InstancedMesh(geo, mat, entries.length);
    for (let k = 0; k < entries.length; k++) {
      tmpMat4.fromArray(entries[k].mat);
      inst.setMatrixAt(k, tmpMat4);
      grassCol.setRGB(entries[k].col[0], entries[k].col[1], entries[k].col[2]);
      inst.setColorAt(k, grassCol);
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    worldScene.add(inst);
    grassChunks.push({ cx, cz, mesh: inst });
  };

  for (let cj = 0; cj < GRID_N; cj++) {
    for (let ci = 0; ci < GRID_N; ci++) {
      const idx = cj * GRID_N + ci;
      const cx = -1280 + (ci + 0.5) * CHUNK_SPAN;
      const cz = -1280 + (cj + 0.5) * CHUNK_SPAN;
      buildVegChunk(cx, cz, tuftGeo, grassBladeMat, grassGrid[idx]);
      buildVegChunk(cx, cz, reedGeo, grassBladeMat, reedGrid[idx]);
      buildVegChunk(cx, cz, fernGeo, foliageMat, fernGrid[idx]);
      buildVegChunk(cx, cz, flowerGeo, flowerMat, flowerGrid[idx]);
    }
  }

  // 8. Instanced Ruined Concrete Debris Slabs & Mossy Boulders
  const debrisTarget = compactMode ? 240 : 520;
  const debrisGeo = new THREE.BoxGeometry(2.6, 1.4, 2.2);
  const debrisInst = new THREE.InstancedMesh(debrisGeo, concreteMat, debrisTarget);
  debrisInst.castShadow = !compactMode;
  debrisInst.receiveShadow = true;
  let debIdx = 0;
  for (let i = 0; i < 1400 && debIdx < debrisTarget; i++) {
    const a = i * 1.618 * Math.PI * 2;
    const rad = 28 + Math.sqrt((i * 239) % 1040000);
    const rx = Math.cos(a) * rad;
    const rz = Math.sin(a) * rad;
    const ry = aresGroundHeightAt(rx, rz);
    if (ry < 1.2 || Math.hypot(rx, rz - 48) < 20 || Math.abs(rx) < 11) continue;
    const sc = 0.65 + ((i * 17) % 90) / 100;
    dummy.position.set(rx, ry + 0.3 * sc, rz);
    dummy.rotation.set(((i % 5) - 2) * 0.14, i * 1.1, (((i + 1) % 5) - 2) * 0.14);
    dummy.scale.set(sc * 1.3, sc * 0.85, sc);
    dummy.updateMatrix();
    debrisInst.setMatrixAt(debIdx, dummy.matrix);
    addCylCollider(`ares_debris_${debIdx}`, rx, rz, 1.35 * sc, ry - 0.8, ry + 1.1 * sc, true);
    debIdx++;
  }
  debrisInst.count = debIdx;
  debrisInst.instanceMatrix.needsUpdate = true;
  debrisInst.computeBoundingSphere();
  worldScene.add(debrisInst);

  // Breakable Urban Cyber Crates
  const crateGeo = new THREE.BoxGeometry(1.3, 1.3, 1.3);
  const crateMat = new THREE.MeshStandardMaterial({
    map: textures.cyberWallAlbedo,
    emissiveMap: textures.cyberWallEmissive,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.45,
    roughness: 0.35,
    metalness: 0.5,
  });
  const crateCoords: [number, number][] = [
    [-5, 22], [5, 22], [18, 40], [-18, 40],
    [42, 10], [-42, 10], [82, 48], [-82, 48],
    [16, -64], [-16, -64], [0, -112], [0, 108],
  ];
  crateCoords.forEach(([cx, cz], idx) => {
    const cy = aresGroundHeightAt(cx, cz) + 0.65;
    const mesh = new THREE.Mesh(crateGeo, crateMat);
    mesh.position.set(cx, cy, cz);
    mesh.castShadow = true;
    worldScene.add(mesh);
    dynamicProps.push({
      id: `ares_crate_${idx}`,
      position: new THREE.Vector3(cx, cy, cz),
      velocity: new THREE.Vector3(),
      rotVel: new THREE.Vector3(),
      radius: 0.9,
      broken: false,
      respawnTimer: 0,
      homePos: new THREE.Vector3(cx, cy, cz),
      mesh,
    });
  });

  // 9. Springs, Dash Rings & Boost Pads across the Ruined Metropolis
  const springBaseMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.25 });
  const springPadMat = new THREE.MeshStandardMaterial({ color: 0xff2a3a, emissive: 0xaa0011, emissiveIntensity: 0.55, roughness: 0.3 });
  const springCoilMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.75, roughness: 0.25 });
  const addSpring = (id: string, x: number, z: number, impX: number, impY: number, impZ: number, yOffset = 0) => {
    const gy = aresGroundHeightAt(x, z) + yOffset;
    const g = new THREE.Group();
    g.position.set(x, gy, z);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.35, 0.35, 16), springBaseMat);
    base.position.y = 0.175;
    const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.38, 12), springCoilMat);
    coil.position.y = 0.44;
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.32, 0.3, 18), springPadMat);
    pad.name = 'springPad';
    pad.position.y = 0.62;
    g.add(base, coil, pad);
    worldScene.add(g);
    springs.push({
      id,
      position: new THREE.Vector3(x, gy + 0.62, z),
      impulse: new THREE.Vector3(impX, impY, impZ),
      mesh: g,
      cooldown: 0,
    });
  };
  addSpring('ares_spring_plaza', 0, 14, 0, 40, -24);
  addSpring('ares_spring_e_tower', 42, 68, 12, 44, 0);
  addSpring('ares_spring_w_tower', -44, 64, -12, 46, 0);
  addSpring('ares_spring_hwy_e', 62, 18, 16, 40, -14);
  addSpring('ares_spring_hwy_w', -64, 24, -16, 40, -14);
  addSpring('ares_spring_citadel', 0, -112, 0, 44, -26);
  addSpring('ares_spring_south', 0, 120, 0, 42, -22);
  addSpring('ares_spring_far_e', 180, 16, 14, 42, -12);
  addSpring('ares_spring_far_w', -180, 16, -14, 42, -12);

  const dashRingMat = new THREE.MeshStandardMaterial({
    color: 0xffc824,
    emissive: 0xee7700,
    emissiveIntensity: 0.68,
    metalness: 0.75,
    roughness: 0.2,
  });
  const addDashRing = (id: string, x: number, yOffset: number, z: number, dirX: number, dirY: number, dirZ: number, speed = 64) => {
    const gy = aresGroundHeightAt(x, z) + yOffset;
    const g = new THREE.Group();
    g.position.set(x, gy, z);
    const dir = new THREE.Vector3(dirX, dirY, dirZ).normalize();
    g.lookAt(x + dir.x, gy + dir.y, z + dir.z);
    g.add(new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.24, 12, 28), dashRingMat));
    worldScene.add(g);
    dashRings.push({ id, position: new THREE.Vector3(x, gy, z), direction: dir, speed, mesh: g, cooldown: 0 });
  };
  addDashRing('ares_dash_1', 0, 16, -6, 0, 0.25, -1, 62);
  addDashRing('ares_dash_2', 58, 22, 44, 0.5, 0.35, -0.8, 62);
  addDashRing('ares_dash_3', -60, 22, 44, -0.5, 0.35, -0.8, 62);
  addDashRing('ares_dash_4', 0, 26, -78, 0, 0.28, -1, 66);
  addDashRing('ares_dash_5', 110, 24, -20, 0.4, 0.3, -0.8, 62);
  addDashRing('ares_dash_6', -110, 24, -20, -0.4, 0.3, -0.8, 62);

  const boostPadMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.9,
    roughness: 0.2,
    metalness: 0.5,
  });
  const addBoostPad = (id: string, x: number, z: number, dirX: number, dirZ: number, speed = 52) => {
    const gy = aresGroundHeightAt(x, z);
    const dir = new THREE.Vector3(dirX, 0, dirZ).normalize();
    const g = new THREE.Group();
    g.position.set(x, gy + 0.08, z);
    g.lookAt(x + dir.x, gy + 0.08, z + dir.z);
    g.add(
      new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 4.6), concreteMat),
      new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.18, 3.9), boostPadMat)
    );
    worldScene.add(g);
    boostPads.push({ id, position: new THREE.Vector3(x, gy + 0.2, z), direction: dir, speed, mesh: g, cooldown: 0 });
  };
  addBoostPad('ares_pad_plaza', 0, 32, 0, -1, 50);
  addBoostPad('ares_pad_ave_n', 0, -48, 0, -1, 54);
  addBoostPad('ares_pad_east', 54, 18, 1, 0, 52);
  addBoostPad('ares_pad_west', -54, 18, -1, 0, 52);
  addBoostPad('ares_pad_south', 0, 92, 0, 1, 52);
  addBoostPad('ares_pad_citadel', 0, -98, 0, -1, 56);

  // 10. 7 Scattered Chaos Emeralds + 8 Memory Tokens
  const aresEmeraldSpecs: Array<[string, number, number, number, string, number]> = [
    ['ares_em_1', 0, aresGroundHeightAt(0, 22) + 2.2, 22, 'Изумруд Центральной Плазы', 0x10ff68],
    ['ares_em_2', 86, aresGroundHeightAt(86, 12) + 16.5, 12, 'Изумруд Восточной Эстакады', 0x00e5ff],
    ['ares_em_3', -100, aresGroundHeightAt(-100, 65) + 58.0, 65, 'Изумруд Крыши Небоскрёба', 0xffd700],
    ['ares_em_4', 0, aresGroundHeightAt(0, -138) + 2.5, -138, 'Изумруд Цитадели Виверна', 0xff4500],
    ['ares_em_5', 140, aresGroundHeightAt(140, -60) + 68.0, -60, 'Изумруд Финансовой Башни', 0x9370db],
    ['ares_em_6', -88, aresGroundHeightAt(-88, 18) + 15.5, 18, 'Изумруд Западного Моста', 0xff69b4],
    ['ares_em_7', 0, aresGroundHeightAt(0, 132) + 12.5, 132, 'Изумруд Южного Перехода', 0x00ffff],
  ];

  aresEmeraldSpecs.forEach(([id, ex, ey, ez, name, colorHex]) => {
    const g = new THREE.Group();
    g.position.set(ex, ey, ez);
    const gemMesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.4, 0),
      new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: 0.9,
        roughness: 0.1,
        metalness: 0.8,
      })
    );
    gemMesh.castShadow = true;
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.55, 58, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false })
    );
    beam.position.y = 29;
    g.add(gemMesh, beam);
    emeraldBeams.set(id, beam);
    worldScene.add(g);
    collectibles.push({
      id,
      kind: 'emerald',
      position: new THREE.Vector3(ex, ey, ez),
      mesh: g,
      collected: false,
      label: name,
      color: colorHex,
    });
  });

  // 8 Memory Tokens in Ruined City
  const tokenSpots: Array<[number, number, number, string]> = [
    [16, 1.8, 36, 'Токен Ареса I'],
    [-22, 1.8, -14, 'Токен Ареса II'],
    [56, 48.0, 72, 'Токен Крыши Востока'],
    [-58, 54.0, 68, 'Токен Крыши Запада'],
    [95, 50.0, 60, 'Токен Небоскрёба'],
    [0, 39.0, -68, 'Токен Небесного Рельса'],
    [180, 2.2, 22, 'Токен Восточных Джунглей'],
    [-180, 2.2, 22, 'Токен Западных Джунглей'],
  ];
  tokenSpots.forEach(([tx, tyOff, tz, label], idx) => {
    const ty = aresGroundHeightAt(tx, tz) + tyOff;
    const g = new THREE.Group();
    g.position.set(tx, ty, tz);
    g.add(
      new THREE.Mesh(
        new THREE.TorusGeometry(0.75, 0.18, 8, 20),
        new THREE.MeshStandardMaterial({ color: 0xff55aa, emissive: 0xcc2277, emissiveIntensity: 0.65, roughness: 0.25 })
      )
    );
    worldScene.add(g);
    collectibles.push({
      id: `ares_token_${idx}`,
      kind: 'token',
      position: new THREE.Vector3(tx, ty, tz),
      mesh: g,
      collected: false,
      label,
      color: 0xff55aa,
    });
  });

  // 11. Cyber Space Portals in Ares City
  const addPortal = (id: string, title: string, x: number, z: number) => {
    const gy = aresGroundHeightAt(x, z);
    const g = new THREE.Group();
    g.position.set(x, gy, z);
    const archL = new THREE.Mesh(new THREE.BoxGeometry(1.4, 7.5, 1.6), concreteMat);
    archL.position.set(-3.2, 3.75, 0);
    const archR = new THREE.Mesh(new THREE.BoxGeometry(1.4, 7.5, 1.6), concreteMat);
    archR.position.set(3.2, 3.75, 0);
    const archT = new THREE.Mesh(new THREE.BoxGeometry(8.6, 1.4, 1.8), concreteMat);
    archT.position.set(0, 7.6, 0);
    const vortex = new THREE.Mesh(new THREE.TorusGeometry(2.5, 0.22, 12, 36), amberTrimMat);
    vortex.name = 'portalRing';
    vortex.position.set(0, 3.8, 0);
    const core = new THREE.Mesh(
      new THREE.CircleGeometry(2.35, 32),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.4, side: THREE.DoubleSide })
    );
    core.position.set(0, 3.8, 0);
    g.add(archL, archR, archT, vortex, core);
    worldScene.add(g);
    addBoxCollider(`${id}_pL`, x - 3.2, z, 0.75, 0.85, 0, gy - 0.5, gy + 7.5, true);
    addBoxCollider(`${id}_pR`, x + 3.2, z, 0.75, 0.85, 0, gy - 0.5, gy + 7.5, true);
    portals.push({ id, title, position: new THREE.Vector3(x, gy + 3.5, z), mesh: g, cleared: false, rewardPosition: new THREE.Vector3(x, gy + 2, z + 6) });
  };
  addPortal('portal_1_3', 'Кибер-Пространство 2-1: Speed Highway (3D)', 48, 26);
  addPortal('portal_1_5', 'Кибер-Пространство 2-2: Rooftop Run (3D)', -52, 26);
  addPortal('portal_1_6', 'Кибер-Пространство 2-3: Crisis City (3D+2D)', 0, -92);

  // 12. Story NPCs in Ares City (Tails & Sage)
  const tailsMesh = createTailsModel(textures);
  const tailsX = -6.2;
  const tailsZ = 42.5;
  const tailsPos = new THREE.Vector3(tailsX, Math.max(aresGroundHeightAt(tailsX, tailsZ), plazaY + 0.42), tailsZ);
  tailsMesh.position.copy(tailsPos);
  tailsMesh.rotation.y = 0.52;
  worldScene.add(tailsMesh);
  addCylCollider('ares_npc_tails_col', tailsPos.x, tailsPos.z, 0.65, tailsPos.y - 0.5, tailsPos.y + 1.8, false);
  npcs.push({
    id: 'npc_tails',
    name: 'Тейлз',
    portrait: 'tails',
    position: tailsPos,
    mesh: tailsMesh,
    talked: false,
    dialogue: [
      { speaker: 'Тейлз', portrait: 'tails', text: 'Спасибо, что вытащил меня из Кибер-Тюрьмы, Соник! Но после падения «Гиганто» радар засёк Главное Ядро сбоя прямо под этим заросшим мегаполисом!' },
      { speaker: 'Тейлз', portrait: 'tails', text: 'Крылатый «Виверн» подбил «Торнадо», пока я пытался заглушить сигнал! Собери 7 Эхо-Изумрудов по небоскрёбам [Shift] и джунглям — я подготовлю стабилизатор!' },
      { speaker: 'Соник', portrait: 'hero', text: 'Раз ты снова на свободе, этот шторм нам не страшен! Заберу Изумруды и поставлю точку в истории с «Виверном»!' },
    ],
  });

  const sageMesh = createSageModel();
  const sagePos = new THREE.Vector3(16, aresGroundHeightAt(16, -68), -68);
  sageMesh.position.copy(sagePos);
  sageMesh.rotation.y = -0.4;
  worldScene.add(sageMesh);
  addCylCollider('ares_npc_sage_col', sagePos.x, sagePos.z, 0.7, sagePos.y - 0.5, sagePos.y + 2.2, false);
  npcs.push({
    id: 'npc_sage',
    name: 'Сейдж',
    portrait: 'sage',
    position: sagePos,
    mesh: sageMesh,
    talked: false,
    dialogue: [
      { speaker: 'Сейдж', portrait: 'sage', text: 'Я ошибалась, считая вас угрозой. «Виверн» вышел из-под контроля и готовит полную цифровую перезапись всего архипелага.' },
      { speaker: 'Сейдж', portrait: 'sage', text: 'Собери 7 Эхо-Изумрудов, пробуди Супер-Форму [T] и уничтожь барьер «Виверна» — тогда я навсегда стабилизирую сеть Древних и открою вам путь домой.' },
    ],
  });

  // 13. Open-World Quests (Speed Gates, Lost Kocos, Cyloop Obelisks)
  const gateCoords: Array<[number, number]> = [
    [-26, 36], [-38, 8], [-58, -16], [-78, 18],
    [-82, 54], [-54, 72], [-28, 76], [0, 82],
  ];
  gateCoords.forEach(([gx, gz], idx) => {
    const gy = aresGroundHeightAt(gx, gz);
    const nextPt = gateCoords[Math.min(gateCoords.length - 1, idx + 1)];
    const prevPt = gateCoords[Math.max(0, idx - 1)];
    const yaw = Math.atan2(nextPt[0] - prevPt[0], nextPt[1] - prevPt[1]);
    const g = new THREE.Group();
    g.position.set(gx, gy, gz);
    g.rotation.y = yaw;
    const pL = new THREE.Mesh(new THREE.BoxGeometry(0.65, 5.2, 0.65), concreteMat);
    pL.position.set(-3.2, 2.6, 0);
    const pR = new THREE.Mesh(new THREE.BoxGeometry(0.65, 5.2, 0.65), concreteMat);
    pR.position.set(3.2, 2.6, 0);
    const ringMesh = new THREE.Mesh(
      new THREE.TorusGeometry(2.85, 0.2, 10, 28),
      new THREE.MeshStandardMaterial({
        color: idx === 0 ? 0xfbbf24 : 0x22d3ee,
        emissive: idx === 0 ? 0xf59e0b : 0x06b6d4,
        emissiveIntensity: idx === 0 ? 0.9 : 0.45,
      })
    );
    ringMesh.position.set(0, 3.1, 0);
    const beamMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.6, 40, 8, 1, true),
      new THREE.MeshBasicMaterial({ color: idx === 0 ? 0xfbbf24 : 0x22d3ee, transparent: true, opacity: idx === 0 ? 0.22 : 0, side: THREE.DoubleSide, depthWrite: false })
    );
    beamMesh.position.set(0, 20, 0);
    g.add(pL, pR, ringMesh, beamMesh);
    worldScene.add(g);
    speedGates.push({ id: `ares_gate_${idx}`, index: idx, position: new THREE.Vector3(gx, gy + 2.8, gz), mesh: g, ringMesh, beamMesh });
  });

  const lostKocoSpecs: Array<[string, string, number, number]> = [
    ['ares_koco_0', 'Коко-Архитектор', -34, 58],
    ['ares_koco_1', 'Коко у Эстакады', 72, 34],
    ['ares_koco_2', 'Коко Джунглей', -126, 26],
    ['ares_koco_3', 'Коко Финансов', 132, -32],
    ['ares_koco_4', 'Коко Южного Канала', 32, 128],
    ['ares_koco_5', 'Коко Цитадели', -46, -118],
  ];
  lostKocoSpecs.forEach(([kid, kname, kx, kz]) => {
    const ky = aresGroundHeightAt(kx, kz);
    const kMesh = createKocoModel();
    kMesh.position.set(kx, ky + 0.15, kz);
    kMesh.scale.setScalar(1.22);
    worldScene.add(kMesh);
    const beamMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.42, 34, 8, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.17, side: THREE.DoubleSide, depthWrite: false })
    );
    beamMesh.position.set(kx, ky + 17, kz);
    worldScene.add(beamMesh);
    lostKocos.push({ id: kid, name: kname, position: new THREE.Vector3(kx, ky + 0.8, kz), mesh: kMesh, beamMesh, rescued: false });
  });

  const obeliskSpecs: Array<[string, string, number, number]> = [
    ['ares_ob_0', 'Обелиск Плазы', 26, 56],
    ['ares_ob_1', 'Обелиск Небоскрёбов', -66, -10],
    ['ares_ob_2', 'Обелиск Автострады', 96, -24],
    ['ares_ob_3', 'Обелиск Порта', 0, 114],
  ];
  obeliskSpecs.forEach(([oid, oname, ox, oz]) => {
    const oy = aresGroundHeightAt(ox, oz);
    const g = new THREE.Group();
    g.position.set(ox, oy, oz);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.2, 0.7, 8), concreteMat);
    base.position.y = 0.35;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.15, 5.2, 6), concreteMat);
    shaft.position.y = 3.1;
    const ringBase = new THREE.Mesh(new THREE.TorusGeometry(2.55, 0.1, 8, 28), amberTrimMat);
    ringBase.rotation.x = Math.PI / 2;
    ringBase.position.y = 0.2;
    const crystalMesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.85, 0),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.85, roughness: 0.15, metalness: 0.4 })
    );
    crystalMesh.position.y = 6.7;
    crystalMesh.scale.set(1, 1.45, 1);
    g.add(base, shaft, ringBase, crystalMesh);
    worldScene.add(g);
    addCylCollider(`${oid}_col`, ox, oz, 1.3, oy - 0.5, oy + 5.8, false);
    cyloopObelisks.push({ id: oid, name: oname, position: new THREE.Vector3(ox, oy + 1.0, oz), mesh: g, crystalMesh, activated: false });
  });

  // 14. Enemies, Patrol Quest & Boss «КОЛОСС ВИВЕРН» (Wyvern)
  const addAresEnemy = (id: string, kind: 'soldier' | 'shield_guardian', x: number, z: number) => {
    const gy = aresGroundHeightAt(x, z);
    const mesh = createEnemyModel(kind);
    mesh.position.set(x, gy, z);
    worldScene.add(mesh);
    const hp = kind === 'shield_guardian' ? 45 : 22;
    enemies.push({
      id,
      kind,
      position: new THREE.Vector3(x, gy, z),
      homePosition: new THREE.Vector3(x, gy, z),
      velocity: new THREE.Vector3(),
      hp,
      maxHp: hp,
      shielded: kind === 'shield_guardian',
      alive: true,
      hitFlash: 0,
      attackTimer: 0,
      stunTimer: 0,
      mesh,
      radius: kind === 'shield_guardian' ? 2.1 : 1.3,
      height: 2.2,
      phase: 1,
      attackState: 'idle',
      attackDuration: 0,
    });
  };
  addAresEnemy('ares_sol_1', 'soldier', 14, -12);
  addAresEnemy('ares_sol_2', 'soldier', -18, -22);
  addAresEnemy('ares_sol_3', 'soldier', 74, 24);
  addAresEnemy('ares_sol_4', 'soldier', -72, 12);
  addAresEnemy('ares_sol_5', 'soldier', 195, 22);
  addAresEnemy('ares_sol_6', 'soldier', -195, 28);
  addAresEnemy('ares_grd_1', 'shield_guardian', 8, -54);
  addAresEnemy('ares_grd_2', 'shield_guardian', 90, 6);
  addAresEnemy('ares_grd_3', 'shield_guardian', -92, 12);
  addAresEnemy('ares_grd_4', 'shield_guardian', 238, 18);

  const aresPatrols: Array<[string, 'soldier' | 'shield_guardian', number, number]> = [
    ['ares_patrol_1', 'soldier', 68, 18],
    ['ares_patrol_2', 'soldier', 112, -22],
    ['ares_patrol_3', 'soldier', -74, -18],
    ['ares_patrol_4', 'shield_guardian', 38, -76],
    ['ares_patrol_5', 'soldier', -40, -76],
  ];
  for (const [pid, pkind, px, pz] of aresPatrols) {
    addAresEnemy(pid, pkind, px, pz);
    patrolEnemyIds.push(pid);
  }

  // Winged Biomechanical Boss «КОЛОСС ВИВЕРН» at Northern Citadel (0, -165)
  const wyvernY = aresGroundHeightAt(0, -165);
  const wyvernMesh = createWyvernModel();
  wyvernMesh.position.set(0, wyvernY, -165);
  worldScene.add(wyvernMesh);
  enemies.push({
    id: 'boss_wyvern',
    kind: 'titan',
    position: new THREE.Vector3(0, wyvernY, -165),
    homePosition: new THREE.Vector3(0, wyvernY, -165),
    velocity: new THREE.Vector3(),
    hp: 980,
    maxHp: 980,
    shielded: true,
    alive: true,
    hitFlash: 0,
    attackTimer: 0,
    stunTimer: 0,
    mesh: wyvernMesh,
    radius: 15.5,
    height: 36.0,
    phase: 1,
    attackState: 'idle',
    attackDuration: 0,
  });

  // 15. Instanced Animated Golden Rings across Avenues, Highways, Rails & Plazas (360 rings)
  const rings: RingInstanceData[] = [];
  const pushRing = (x: number, y: number, z: number) => {
    rings.push({
      position: new THREE.Vector3(x, y, z),
      collected: false,
      respawnTimer: 0,
      baseY: y,
    });
  };

  for (let i = 0; i < 16; i++) {
    const rz = 40 - i * 4.5;
    pushRing(0, aresGroundHeightAt(0, rz) + 1.15, rz);
  }
  grindRails.forEach((rail) => {
    for (let i = 1; i <= 14; i++) {
      const p = rail.curve.getPointAt(i / 15);
      pushRing(p.x, p.y + 1.0, p.z);
    }
  });
  for (let i = 0; i < 246; i++) {
    const angle = i * 2.39996;
    const dist = 36 + Math.sqrt((i * 211) % 620000);
    const rx = Math.cos(angle) * dist;
    const rz = Math.sin(angle) * dist;
    const ry = aresGroundHeightAt(rx, rz) + 1.2;
    if (ry > 2.2) pushRing(rx, ry, rz);
  }

  const ringGeo = new THREE.TorusGeometry(0.65, 0.16, 10, 20);
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xffd700,
    emissive: 0xdd8800,
    emissiveIntensity: 0.48,
    metalness: 0.9,
    roughness: 0.2,
  });
  const ringInstancedMesh = new THREE.InstancedMesh(ringGeo, ringMat, Math.max(1, rings.length));
  ringInstancedMesh.frustumCulled = false;
  ringInstancedMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  worldScene.add(ringInstancedMesh);

  // 16. Zero-Allocation Per-Frame World Visual Updater (Distance-Culled Ring Matrices + Cached Sub-Parts)
  let ringsBootstrapped = false;
  const cachedSubParts = new Map<THREE.Object3D, THREE.Object3D | null>();
  const getCachedPart = (parent: THREE.Object3D, name: string): THREE.Object3D | null => {
    let found = cachedSubParts.get(parent);
    if (found === undefined) {
      found = parent.getObjectByName(name) ?? null;
      cachedSubParts.set(parent, found);
    }
    return found;
  };
  let cachedSageRing2: THREE.Object3D | null | undefined = undefined;

  const updateWorldVisuals = (
    time: number,
    dt: number,
    playerPos?: THREE.Vector3,
    windStrength = 1.0,
    cameraPos?: THREE.Vector3,
    qualityScale = 1.0
  ) => {
    if (grassBladeMat.userData.shader) {
      grassBladeMat.userData.shader.uniforms.uTime.value = time;
      grassBladeMat.userData.shader.uniforms.uWind.value = windStrength;
      if (playerPos) grassBladeMat.userData.shader.uniforms.uPlayerPos.value.copy(playerPos);
    }
    if (foliageMat.userData.shader) {
      foliageMat.userData.shader.uniforms.uTime.value = time;
      foliageMat.userData.shader.uniforms.uWind.value = windStrength;
    }

    if (playerPos || cameraPos) {
      const qScale = THREE.MathUtils.clamp(qualityScale, 0.18, 1.0);
      const grassDist = (compactMode ? 175 : 285) * qScale;
      const grassMaxDistSq = grassDist * grassDist;
      for (let i = 0; i < grassChunks.length; i++) {
        const ch = grassChunks[i];
        let vis = false;
        if (playerPos) {
          const dx = ch.cx - playerPos.x;
          const dz = ch.cz - playerPos.z;
          if (dx * dx + dz * dz <= grassMaxDistSq) vis = true;
        }
        if (!vis && cameraPos) {
          const dx = ch.cx - cameraPos.x;
          const dz = ch.cz - cameraPos.z;
          if (dx * dx + dz * dz <= grassMaxDistSq) vis = true;
        }
        ch.mesh.visible = vis;
      }

      const treeDist = (compactMode ? 650 : 820) * THREE.MathUtils.lerp(0.55, 1.0, (qScale - 0.35) / 0.65);
      const treeMaxDistSq = treeDist * treeDist;
      for (let i = 0; i < treeChunks.length; i++) {
        const ch = treeChunks[i];
        let vis = false;
        if (playerPos) {
          const dx = ch.cx - playerPos.x;
          const dz = ch.cz - playerPos.z;
          if (dx * dx + dz * dz <= treeMaxDistSq) vis = true;
        }
        if (!vis && cameraPos) {
          const dx = ch.cx - cameraPos.x;
          const dz = ch.cz - cameraPos.z;
          if (dx * dx + dz * dz <= treeMaxDistSq) vis = true;
        }
        ch.mesh.visible = vis;
      }
    }

    const ringArr = ringInstancedMesh.instanceMatrix.array as Float32Array;
    const px = playerPos ? playerPos.x : 0;
    const pz = playerPos ? playerPos.z : 0;
    const ringAnimRadiusSq = (compactMode ? 125 : 185) ** 2;
    let ringMatrixDirty = !ringsBootstrapped;
    for (let i = 0; i < rings.length; i++) {
      const r = rings[i];
      const base = i * 16;
      if (r.collected) {
        r.respawnTimer -= dt;
        if (r.respawnTimer <= 0) {
          r.collected = false;
        } else {
          if (ringArr[base + 13] > -400 || !ringsBootstrapped) {
            ringArr[base + 0] = 0.001;
            ringArr[base + 1] = 0;
            ringArr[base + 2] = 0;
            ringArr[base + 4] = 0;
            ringArr[base + 5] = 0.001;
            ringArr[base + 6] = 0;
            ringArr[base + 8] = 0;
            ringArr[base + 9] = 0;
            ringArr[base + 10] = 0.001;
            ringArr[base + 12] = 0;
            ringArr[base + 13] = -500;
            ringArr[base + 14] = 0;
            ringArr[base + 15] = 1;
            ringMatrixDirty = true;
          }
          continue;
        }
      }
      const dx = r.position.x - px;
      const dz = r.position.z - pz;
      if (ringsBootstrapped && dx * dx + dz * dz > ringAnimRadiusSq && ringArr[base + 13] > -400) {
        continue;
      }
      const ang = time * 2.6 + i * 0.3;
      const c = Math.cos(ang);
      const s = Math.sin(ang);
      ringArr[base + 0] = c;
      ringArr[base + 1] = 0;
      ringArr[base + 2] = -s;
      ringArr[base + 3] = 0;
      ringArr[base + 4] = 0;
      ringArr[base + 5] = 1;
      ringArr[base + 6] = 0;
      ringArr[base + 7] = 0;
      ringArr[base + 8] = s;
      ringArr[base + 9] = 0;
      ringArr[base + 10] = c;
      ringArr[base + 11] = 0;
      ringArr[base + 12] = r.position.x;
      ringArr[base + 13] = r.baseY + Math.sin(time * 3 + i) * 0.18;
      ringArr[base + 14] = r.position.z;
      ringArr[base + 15] = 1;
      ringMatrixDirty = true;
    }
    ringsBootstrapped = true;
    if (ringMatrixDirty) ringInstancedMesh.instanceMatrix.needsUpdate = true;

    for (const c of collectibles) {
      const beam = emeraldBeams.get(c.id);
      if (beam) beam.visible = !c.collected;
      if (c.collected) continue;
      c.mesh.rotation.y += dt * 1.9;
      c.mesh.position.y = c.position.y + Math.sin(time * 2.5 + c.position.x) * 0.25;
    }

    for (const k of lostKocos) {
      if (k.rescued) continue;
      k.mesh.rotation.y += dt * 1.3;
      k.mesh.position.y = aresGroundHeightAt(k.mesh.position.x, k.mesh.position.z) + 0.18 + Math.sin(time * 3.1 + k.mesh.position.x) * 0.2;
    }

    for (const ob of cyloopObelisks) {
      ob.crystalMesh.rotation.y += dt * (ob.activated ? 3.2 : 1.4);
      ob.crystalMesh.position.y = 6.7 + Math.sin(time * 2.4 + ob.position.x) * 0.22;
    }

    for (const sg of speedGates) {
      sg.ringMesh.rotation.z += dt * 1.1;
    }

    for (const npc of npcs) {
      if (npc.id === 'npc_tails') {
        const tails = getCachedPart(npc.mesh, 'twinTails');
        if (tails) tails.rotation.z = Math.sin(time * 5.4) * 0.24;
        npc.mesh.position.y = npc.position.y + Math.sin(time * 2.4) * 0.03;
      } else if (npc.id === 'npc_sage') {
        npc.mesh.position.y = npc.position.y + Math.sin(time * 2.1) * 0.25;
        const r1 = getCachedPart(npc.mesh, 'sageRing1');
        if (cachedSageRing2 === undefined) cachedSageRing2 = npc.mesh.getObjectByName('sageRing2') ?? null;
        if (r1) r1.rotation.z += dt * 1.8;
        if (cachedSageRing2) cachedSageRing2.rotation.x += dt * 1.4;
      }
    }

    for (const p of portals) {
      const pr = getCachedPart(p.mesh, 'portalRing');
      if (pr) pr.rotation.z += dt * 1.2;
    }

    for (const sp of springs) {
      if (sp.cooldown > 0) sp.cooldown = Math.max(0, sp.cooldown - dt);
      const pad = getCachedPart(sp.mesh, 'springPad');
      if (pad) pad.position.y = sp.cooldown > 0 ? 0.62 + Math.sin((sp.cooldown / 0.35) * Math.PI) * 0.55 : 0.62;
    }
    for (const dr of dashRings) {
      if (dr.cooldown > 0) dr.cooldown -= dt;
      dr.mesh.rotation.z += dt * 2.2;
    }
    for (const bp of boostPads) {
      if (bp.cooldown > 0) bp.cooldown -= dt;
    }

    // Subtle cyberpunk hologram glitch & neon facade pulse (distance-culled to stop overdraw from Kronos!)
    const holoNear =
      !playerPos && !cameraPos
        ? true
        : (playerPos ? playerPos.x * playerPos.x + playerPos.z * playerPos.z < 850 * 850 : false) ||
          (cameraPos ? cameraPos.x * cameraPos.x + cameraPos.z * cameraPos.z < 920 * 920 : false);
    if (holoNear) {
      facadeMat.emissiveIntensity = 0.85 + Math.sin(time * 2.1) * 0.08;
    }
    for (let i = 0; i < holoBillboards.length; i++) {
      const hb = holoBillboards[i];
      if (!holoNear) {
        hb.mesh.visible = false;
        continue;
      }
      const glitch = Math.sin(time * 17.0 + hb.phase * 5.0) * Math.sin(time * 3.7 + hb.phase);
      hb.mesh.visible = glitch > -0.82;
      hb.mesh.position.y = hb.baseY + Math.sin(time * 2.2 + hb.phase) * 0.16;
    }
  };

  return {
    kronosGroup: cityGroup,
    verticalSurfaces,
    solidColliders,
    dynamicProps,
    grindRails,
    springs,
    dashRings,
    boostPads,
    collectibles,
    enemies,
    npcs,
    portals,
    rings,
    ringInstancedMesh,
    floatingMonoliths,
    speedGates,
    lostKocos,
    cyloopObelisks,
    patrolEnemyIds,
    emeraldBeams,
    updateWorldVisuals,
  };
}

function buildMultiplayerFlankWorld(
  parentGroup: THREE.Group,
  textures: ProceduralTextures,
  solidColliders: SolidCollider[],
  grindRails: GrindRail[],
  springs: SpringPad[],
  dashRings: DashRing[],
  boostPads: BoostPad[],
  sharedMats: {
    darkMetal: THREE.MeshStandardMaterial;
    cyanNeon: THREE.MeshStandardMaterial;
    pinkNeon: THREE.MeshStandardMaterial;
    emeraldNeon: THREE.MeshStandardMaterial;
    goldNeon: THREE.MeshStandardMaterial;
    padBase: THREE.MeshStandardMaterial;
    boostChevron: THREE.MeshStandardMaterial;
    stoneDeck: THREE.MeshStandardMaterial;
    cyberDeck: THREE.MeshStandardMaterial;
  }
): {
  flankSprings: SpringPad[];
  flankDashRings: DashRing[];
  flankBoostPads: BoostPad[];
  updateFlanks: (time: number, dt: number, playerPos?: THREE.Vector3) => void;
} {
  const flankGroup = new THREE.Group();
  flankGroup.name = 'multiplayer_flank_world';
  parentGroup.add(flankGroup);

  const flankSprings: SpringPad[] = [];
  const flankSpringPads: THREE.Mesh[] = [];
  const flankDashRings: DashRing[] = [];
  const flankBoostPads: BoostPad[] = [];

  // Rotating landmark registries (zero-allocation update loop)
  const gyroRings: { mesh: THREE.Object3D; axis: 'x' | 'y' | 'z'; speed: number; baseY?: number; bob?: number }[] = [];
  const speedArches: THREE.Mesh[] = [];

  // Shared geometries
  const springBaseGeo = new THREE.CylinderGeometry(1.75, 2.1, 0.42, 14);
  const springPadGeo = new THREE.CylinderGeometry(1.55, 1.55, 0.28, 14);
  const dashTorusGeo = new THREE.TorusGeometry(3.2, 0.34, 10, 28);
  const dashInnerGeo = new THREE.TorusGeometry(2.35, 0.14, 6, 20);
  const padBaseGeo = new THREE.BoxGeometry(3.8, 0.24, 5.8);
  const chevronGeo = new THREE.ConeGeometry(1.25, 2.6, 3);
  const railTubeSegs = 40;

  const addFlankSpring = (
    id: string,
    x: number,
    y: number,
    z: number,
    impulse: THREE.Vector3,
    neonMat: THREE.MeshStandardMaterial
  ) => {
    const g = new THREE.Group();
    g.position.set(x, y + 0.22, z);
    const base = new THREE.Mesh(springBaseGeo, sharedMats.darkMetal);
    const pad = new THREE.Mesh(springPadGeo, neonMat);
    pad.position.y = 0.38;
    pad.name = 'springPad';
    g.add(base, pad);
    flankGroup.add(g);
    const sp: SpringPad = {
      id,
      position: new THREE.Vector3(x, y + 0.42, z),
      impulse,
      mesh: g,
      cooldown: 0,
    };
    springs.push(sp);
    flankSprings.push(sp);
    flankSpringPads.push(pad);
  };

  const addFlankDashRing = (
    id: string,
    x: number,
    y: number,
    z: number,
    dir: THREE.Vector3,
    speed: number,
    outerMat: THREE.MeshStandardMaterial
  ) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const dNorm = dir.clone().normalize();
    g.lookAt(x + dNorm.x * 10, y + dNorm.y * 10, z + dNorm.z * 10);
    const outer = new THREE.Mesh(dashTorusGeo, outerMat);
    const inner = new THREE.Mesh(dashInnerGeo, sharedMats.goldNeon);
    g.add(outer, inner);
    flankGroup.add(g);
    const dr: DashRing = {
      id,
      position: new THREE.Vector3(x, y, z),
      direction: dNorm,
      speed,
      mesh: g,
      cooldown: 0,
    };
    dashRings.push(dr);
    flankDashRings.push(dr);
  };

  const addFlankBoostPad = (id: string, x: number, y: number, z: number, yaw: number, speed = 64) => {
    const g = new THREE.Group();
    g.position.set(x, y + 0.1, z);
    g.rotation.y = yaw;
    const base = new THREE.Mesh(padBaseGeo, sharedMats.padBase);
    const chev = new THREE.Mesh(chevronGeo, sharedMats.boostChevron);
    chev.rotation.x = Math.PI / 2;
    chev.position.y = 0.24;
    g.add(base, chev);
    flankGroup.add(g);
    const bp: BoostPad = {
      id,
      position: new THREE.Vector3(x, y + 0.45, z),
      direction: new THREE.Vector3(Math.sin(yaw), 0.04, Math.cos(yaw)).normalize(),
      speed,
      mesh: g,
      cooldown: 0,
    };
    boostPads.push(bp);
    flankBoostPads.push(bp);
  };

  const addFlankRail = (id: string, pts: THREE.Vector3[], mat: THREE.MeshStandardMaterial) => {
    const curve = new THREE.CatmullRomCurve3(pts);
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, railTubeSegs, 0.22, 6, false), mat);
    flankGroup.add(mesh);
    grindRails.push({ id, curve, length: curve.getLength() });
  };

  const addDashChain = (
    prefix: string,
    from: THREE.Vector3,
    to: THREE.Vector3,
    count: number,
    arcLift: number,
    speed: number,
    mat: THREE.MeshStandardMaterial
  ) => {
    for (let i = 1; i <= count; i++) {
      const t = i / (count + 1);
      const tNext = Math.min(1, t + 0.12);
      const p = new THREE.Vector3().lerpVectors(from, to, t);
      p.y += Math.sin(t * Math.PI) * arcLift;
      const pNext = new THREE.Vector3().lerpVectors(from, to, tNext);
      pNext.y += Math.sin(tNext * Math.PI) * arcLift;
      const dir = pNext.sub(p).normalize();
      addFlankDashRing(`${prefix}_${i}`, p.x, p.y, p.z, dir, speed, mat);
    }
  };

  // --- 1. Build all walkable terraced floating platforms & coastal beacon docks ---
  const ringTopGeo = new THREE.TorusGeometry(1, 0.045, 8, 36);
  const thrusterGeo = new THREE.ConeGeometry(0.45, 1.3, 12);
  const pillarGeo = new THREE.CylinderGeometry(1.1, 1.45, 16, 8);
  const pillarCapGeo = new THREE.OctahedronGeometry(1.8, 0);

  for (let i = 0; i < MULTIPLAYER_FLANK_PLATFORMS.length; i++) {
    const p = MULTIPLAYER_FLANK_PLATFORMS[i];
    const g = new THREE.Group();
    g.position.set(p.x, p.y, p.z);
    const isAero = p.theme === 'aero';
    const isCyber = p.theme === 'cyber';
    const accent = isAero ? sharedMats.emeraldNeon : isCyber ? sharedMats.pinkNeon : sharedMats.cyanNeon;
    const secondary = isAero ? sharedMats.cyanNeon : isCyber ? sharedMats.cyanNeon : sharedMats.goldNeon;

    // Flat top deck matching flankPlatformHeightAt exactly at y = p.y
    const deck = new THREE.Mesh(
      new THREE.CylinderGeometry(p.radius, p.radius * 0.86, 3.2, isCyber ? 16 : 24),
      isAero ? sharedMats.stoneDeck : sharedMats.cyberDeck
    );
    deck.position.y = -1.6;
    deck.receiveShadow = true;
    g.add(deck);

    // Tapered floating underside hull / rocky spire down toward ocean
    const underside = new THREE.Mesh(
      new THREE.ConeGeometry(p.radius * 0.84, isAero ? 26 : 16, isAero ? 10 : 14),
      isAero ? sharedMats.stoneDeck : sharedMats.darkMetal
    );
    underside.rotation.x = Math.PI;
    underside.position.y = isAero ? -16.2 : -11.2;
    g.add(underside);

    // Glowing outer perimeter halo ring
    const rim = new THREE.Mesh(ringTopGeo, accent);
    rim.rotation.x = Math.PI / 2;
    rim.scale.set(p.radius * 0.98, p.radius * 0.98, p.radius * 0.6);
    rim.position.y = 0.08;
    g.add(rim);

    // Anti-gravity floating core ring beneath
    const underHalo = new THREE.Mesh(ringTopGeo, secondary);
    underHalo.rotation.x = Math.PI / 2;
    underHalo.scale.set(p.radius * 0.58, p.radius * 0.58, p.radius * 0.4);
    underHalo.position.y = -7.5;
    g.add(underHalo);
    gyroRings.push({ mesh: underHalo, axis: 'z', speed: isAero ? 0.55 : -0.8 });

    // Glowing central landing pad emblem
    const centerEmblem = new THREE.Mesh(new THREE.RingGeometry(p.radius * 0.22, p.radius * 0.32, 24), secondary);
    centerEmblem.rotation.x = -Math.PI / 2;
    centerEmblem.position.y = 0.06;
    g.add(centerEmblem);

    // Coastal docks get tall visible lighthouse beacons reaching up into the skyline
    if (p.theme === 'dock') {
      const mast = new THREE.Mesh(pillarGeo, sharedMats.darkMetal);
      const sideSign = p.x < 0 ? -1 : 1;
      mast.position.set(sideSign * 8.5, 8, 0);
      const beacon = new THREE.Mesh(pillarCapGeo, accent);
      beacon.position.set(sideSign * 8.5, 18.5, 0);
      g.add(mast, beacon);
      gyroRings.push({ mesh: beacon, axis: 'y', speed: 1.5, baseY: 18.5, bob: 0.9 });
      solidColliders.push({
        id: `flank_dock_mast_${p.id}`,
        kind: 'cylinder',
        x: p.x + sideSign * 8.5,
        z: p.z,
        radius: 1.4,
        minY: p.y - 1,
        maxY: p.y + 16,
        walkableTop: true,
      });

      // Vertical skyward support column anchoring dock into the sea
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4.4, p.y + 18, 10), sharedMats.darkMetal);
      leg.position.y = -(p.y + 18) * 0.5 - 2;
      g.add(leg);
    }

    // Floating thruster flame beneath large islands
    if (p.radius >= 22) {
      const flame = new THREE.Mesh(thrusterGeo, secondary);
      flame.rotation.x = Math.PI;
      flame.scale.set(p.radius * 0.28, p.radius * 0.28, p.radius * 0.28);
      flame.position.y = -11.8;
      g.add(flame);
    }

    flankGroup.add(g);

    // Register solid walkable cylinder collider matching deck geometry exactly
    solidColliders.push({
      id: `flank_plat_${p.id}`,
      kind: 'cylinder',
      x: p.x,
      z: p.z,
      radius: p.radius - 0.1,
      minY: p.y - 2.6,
      maxY: p.y,
      walkableTop: true,
    });
  }

  // --- 2. WEST HERO LANDMARK: Giant Rotating Aero Gyro-Ring & Wind Slingshot Citadel ---
  const westHub = new THREE.Group();
  westHub.position.set(-215, 78, -1395);
  const wOuterGyro = new THREE.Mesh(new THREE.TorusGeometry(42, 1.35, 10, 48), sharedMats.emeraldNeon);
  const wInnerGyro = new THREE.Mesh(new THREE.TorusGeometry(31, 0.95, 10, 40), sharedMats.cyanNeon);
  const wCore = new THREE.Mesh(new THREE.OctahedronGeometry(4.2, 0), sharedMats.goldNeon);
  westHub.add(wOuterGyro, wInnerGyro, wCore);
  flankGroup.add(westHub);
  gyroRings.push(
    { mesh: wOuterGyro, axis: 'y', speed: 0.38 },
    { mesh: wInnerGyro, axis: 'x', speed: -0.62 },
    { mesh: wCore, axis: 'y', speed: 1.8, baseY: 0, bob: 1.6 }
  );

  // Aero pillar arches framing the West Citadel deck
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const px = -215 + Math.cos(a) * 26;
    const pz = -1395 + Math.sin(a) * 26;
    const col = new THREE.Mesh(pillarGeo, sharedMats.stoneDeck);
    col.position.set(px, 46 + 8, pz);
    const orb = new THREE.Mesh(pillarCapGeo, sharedMats.emeraldNeon);
    orb.position.set(px, 46 + 18.5, pz);
    flankGroup.add(col, orb);
    gyroRings.push({ mesh: orb, axis: 'y', speed: 1.3 + i * 0.15, baseY: 46 + 18.5, bob: 0.7 });
    solidColliders.push({
      id: `west_citadel_pillar_${i}`,
      kind: 'cylinder',
      x: px,
      z: pz,
      radius: 1.4,
      minY: 45,
      maxY: 62,
      walkableTop: true,
    });
  }

  // --- 3. EAST HERO LANDMARK: Colossal 95m Chaos-Portal Halo Arch & Cyber Sea Speedway ---
  const eastPortal = new THREE.Group();
  eastPortal.position.set(225, 76, -1395);
  eastPortal.rotation.y = Math.PI * 0.5;
  const eFrameOuter = new THREE.Mesh(new THREE.TorusGeometry(46, 2.2, 10, 56), sharedMats.darkMetal);
  const eHaloPink = new THREE.Mesh(new THREE.TorusGeometry(43, 0.9, 8, 48), sharedMats.pinkNeon);
  const eHaloCyan = new THREE.Mesh(new THREE.TorusGeometry(35, 0.75, 8, 44), sharedMats.cyanNeon);
  const eCore = new THREE.Mesh(new THREE.OctahedronGeometry(4.8, 0), sharedMats.goldNeon);
  eastPortal.add(eFrameOuter, eHaloPink, eHaloCyan, eCore);
  flankGroup.add(eastPortal);
  gyroRings.push(
    { mesh: eHaloPink, axis: 'z', speed: 0.65 },
    { mesh: eHaloCyan, axis: 'z', speed: -1.1 },
    { mesh: eCore, axis: 'y', speed: 2.1, baseY: 0, bob: 1.8 }
  );

  // Speed-gate neon arches sweeping across East Hyper-Ring Plaza perimeter
  const archGeo = new THREE.TorusGeometry(9.5, 0.52, 8, 24, Math.PI);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const arch = new THREE.Mesh(archGeo, i % 2 === 0 ? sharedMats.pinkNeon : sharedMats.cyanNeon);
    arch.position.set(225 + Math.cos(a) * 26, 32, -1395 + Math.sin(a) * 26);
    arch.rotation.y = -a;
    flankGroup.add(arch);
    speedArches.push(arch);
  }

  // Slalom turbo boost track around East Hyper-Ring Plaza
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const bx = 225 + Math.cos(a) * 25;
    const bz = -1395 + Math.sin(a) * 25;
    const yaw = -a; // tangent along the ring loop
    addFlankBoostPad(`east_plaza_boost_${i}`, bx, 32, bz, yaw, 68);
  }
  // West Citadel slalom boost pads
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const bx = -215 + Math.cos(a) * 20;
    const bz = -1395 + Math.sin(a) * 20;
    addFlankBoostPad(`west_citadel_boost_${i}`, bx, 46, bz, -a, 66);
  }

  // --- 4. Mega Launch Springs & Aerial Dash-Ring Chains (Exact Ballistic Aiming!) ---
  const SPRING_GRAVITY = 50;
  const computeBallisticImpulse = (
    sx: number,
    sy: number,
    sz: number,
    tx: number,
    ty: number,
    tz: number,
    apexLift = 6
  ): THREE.Vector3 => {
    const startY = sy + 0.65; // matches physics.ts triggerSpringLaunch lift
    const peakY = Math.max(startY, ty) + Math.max(4, apexLift);
    const tUp = Math.sqrt((2 * (peakY - startY)) / SPRING_GRAVITY);
    const tDown = Math.sqrt((2 * Math.max(0.5, peakY - ty)) / SPRING_GRAVITY);
    const totalT = Math.max(0.45, tUp + tDown);
    const vx = (tx - sx) / totalT;
    const vz = (tz - sz) / totalT;
    const vy = SPRING_GRAVITY * tUp;
    return new THREE.Vector3(vx, vy, vz);
  };

  const addSpringWithChain = (
    spId: string,
    drPrefix: string,
    sx: number,
    sy: number,
    sz: number,
    tx: number,
    ty: number,
    tz: number,
    ringCount: number,
    arcLift: number,
    speed: number,
    mat: THREE.MeshStandardMaterial
  ) => {
    // Place Ring #1 close along the parabola (28-40m ahead) so jumping on the spring ALWAYS hits Ring #1!
    const dist = Math.hypot(tx - sx, tz - sz);
    const firstT = THREE.MathUtils.clamp(32 / Math.max(32, dist), 0.14, 0.28);
    const firstPos = new THREE.Vector3(
      THREE.MathUtils.lerp(sx, tx, firstT),
      THREE.MathUtils.lerp(sy + 4, ty, firstT) + Math.sin(firstT * Math.PI) * arcLift,
      THREE.MathUtils.lerp(sz, tz, firstT)
    );
    const impulse = computeBallisticImpulse(sx, sy, sz, firstPos.x, firstPos.y, firstPos.z, 3.2);
    addFlankSpring(spId, sx, sy, sz, impulse, mat);

    const from = new THREE.Vector3(sx, sy + 4, sz);
    const to = new THREE.Vector3(tx, ty, tz);
    for (let i = 0; i < ringCount; i++) {
      const t = ringCount === 1 ? firstT : THREE.MathUtils.lerp(firstT, 0.8, i / (ringCount - 1));
      const p = new THREE.Vector3().lerpVectors(from, to, t);
      p.y += Math.sin(t * Math.PI) * arcLift;

      let targetPt: THREE.Vector3;
      if (i < ringCount - 1) {
        const tNext = THREE.MathUtils.lerp(firstT, 0.8, (i + 1) / (ringCount - 1));
        targetPt = new THREE.Vector3().lerpVectors(from, to, tNext);
        targetPt.y += Math.sin(tNext * Math.PI) * arcLift;
      } else {
        targetPt = to.clone();
      }

      // Compute exact launch vector so each ring launches cleanly into the next ring / target deck
      const aimVec = computeBallisticImpulse(p.x, p.y - 0.65, p.z, targetPt.x, targetPt.y, targetPt.z, 3.0);
      const aimSpeed = Math.max(speed, aimVec.length());
      addFlankDashRing(`${drPrefix}_${i + 1}`, p.x, p.y, p.z, aimVec.normalize(), aimSpeed, mat);
    }
  };

  // Keep unused helper reference clean in case needed by future chains
  void addDashChain;

  // Ground-to-dock launch springs so players can effortlessly bounce up onto every coastal dock from shore!
  const kDockWy = Math.max(0.5, groundHeightAt(-112, -850));
  const kDockEy = Math.max(0.5, groundHeightAt(112, -850));
  const aDockWy = Math.max(0.5, aresGroundHeightAt(-112, -1940 - ARES_COMBINED_OFFSET_Z));
  const aDockEy = Math.max(0.5, aresGroundHeightAt(112, -1940 - ARES_COMBINED_OFFSET_Z));
  addFlankSpring('sp_shore_to_dock_kw', -112, kDockWy, -850, computeBallisticImpulse(-112, kDockWy, -850, -112, 15.2, -868, 4.5), sharedMats.emeraldNeon);
  addFlankSpring('sp_shore_to_dock_ke', 112, kDockEy, -850, computeBallisticImpulse(112, kDockEy, -850, 112, 15.2, -868, 4.5), sharedMats.pinkNeon);
  addFlankSpring('sp_shore_to_dock_aw', -112, aDockWy, -1940, computeBallisticImpulse(-112, aDockWy, -1940, -112, 19.2, -1922, 4.5), sharedMats.emeraldNeon);
  addFlankSpring('sp_shore_to_dock_ae', 112, aDockEy, -1940, computeBallisticImpulse(112, aDockEy, -1940, 112, 19.2, -1922, 4.5), sharedMats.pinkNeon);

  // Coastal docks -> Flank islands (elevated dock heights: Kronos y=14, Ares y=18)
  addSpringWithChain('sp_dock_kw', 'dr_kw_to_walpha', -105, 14, -880, -118, 25, -1172, 4, 16, 64, sharedMats.emeraldNeon);
  addSpringWithChain('sp_dock_ke', 'dr_ke_to_elaunch', 105, 14, -880, 115, 19, -1172, 4, 14, 64, sharedMats.pinkNeon);
  addSpringWithChain('sp_dock_aw', 'dr_aw_to_wspire', -105, 18, -1910, -118, 77, -1618, 4, 20, 68, sharedMats.emeraldNeon);
  addSpringWithChain('sp_dock_ae', 'dr_ae_to_esky', 105, 18, -1910, 115, 65, -1618, 4, 18, 68, sharedMats.pinkNeon);

  // West Flank chain -> Sky Arena (y = 148, z = -1395)
  addSpringWithChain('sp_walpha_to_cit', 'dr_walpha_to_cit', -132, 22, -1196, -210, 49, -1385, 3, 14, 60, sharedMats.emeraldNeon);
  addSpringWithChain('sp_wcit_to_spire', 'dr_wcit_to_spire', -200, 46, -1418, -120, 77, -1600, 3, 16, 62, sharedMats.emeraldNeon);
  addSpringWithChain('sp_wcit_to_arena', 'dr_wcit_to_arena', -192, 46, -1395, -24, SKY_ARENA_Y + 4, SKY_ARENA_COMBINED_Z, 4, 24, 72, sharedMats.cyanNeon);
  addSpringWithChain('sp_wspire_to_arena', 'dr_wspire_to_arena', -100, 74, -1596, -16, SKY_ARENA_Y + 4, SKY_ARENA_COMBINED_Z - 14, 4, 18, 70, sharedMats.cyanNeon);

  // East Flank chain -> Sky Arena (y = 148, z = -1395)
  addSpringWithChain('sp_elaunch_to_plaza', 'dr_elaunch_to_plaza', 128, 16, -1196, 218, 35, -1385, 3, 14, 60, sharedMats.pinkNeon);
  addSpringWithChain('sp_eplaza_to_sky', 'dr_eplaza_to_sky', 208, 32, -1418, 118, 65, -1600, 3, 16, 62, sharedMats.pinkNeon);
  addSpringWithChain('sp_eplaza_to_arena', 'dr_eplaza_to_arena', 198, 32, -1395, 24, SKY_ARENA_Y + 4, SKY_ARENA_COMBINED_Z, 4, 26, 74, sharedMats.cyanNeon);
  addSpringWithChain('sp_esky_to_arena', 'dr_esky_to_arena', 98, 62, -1596, 16, SKY_ARENA_Y + 4, SKY_ARENA_COMBINED_Z - 14, 4, 20, 72, sharedMats.cyanNeon);

  // Bridge side-launchers inviting players straight off the Hyper-Bridge into the flank worlds
  const brMidS = hyperBridgeCurveY(-1090);
  const brMidN = hyperBridgeCurveY(-1700);
  addSpringWithChain('sp_bridge_to_walpha', 'dr_br_walpha', -8.8, brMidS, -1090, -114, 25, -1174, 3, 15, 58, sharedMats.emeraldNeon);
  addSpringWithChain('sp_bridge_to_elaunch', 'dr_br_elaunch', 8.8, brMidS, -1090, 112, 19, -1174, 3, 13, 58, sharedMats.pinkNeon);
  addSpringWithChain('sp_bridge_to_wspire', 'dr_br_wspire', -8.8, brMidN, -1700, -114, 77, -1614, 3, 20, 66, sharedMats.emeraldNeon);
  addSpringWithChain('sp_bridge_to_esky', 'dr_br_esky', 8.8, brMidN, -1700, 112, 65, -1614, 3, 18, 64, sharedMats.pinkNeon);

  // --- 5. Sweeping Scenic Grind Rails linking Bridge <-> West Islands & East Speedway ---
  addFlankRail(
    'flank_rail_west_in',
    [
      new THREE.Vector3(-10.2, hyperBridgeCurveY(-1060) + 1.4, -1060),
      new THREE.Vector3(-56, 28, -1120),
      new THREE.Vector3(-102, 23.4, -1174),
    ],
    sharedMats.emeraldNeon
  );
  addFlankRail(
    'flank_rail_west_loop',
    [
      new THREE.Vector3(-136, 23.4, -1194),
      new THREE.Vector3(-190, 42, -1285),
      new THREE.Vector3(-212, 47.4, -1366),
      new THREE.Vector3(-206, 58, -1495),
      new THREE.Vector3(-134, 75.4, -1596),
    ],
    sharedMats.cyanNeon
  );
  addFlankRail(
    'flank_rail_west_out',
    [
      new THREE.Vector3(-98, 75.4, -1622),
      new THREE.Vector3(-52, 54, -1668),
      new THREE.Vector3(-10.2, hyperBridgeCurveY(-1720) + 1.4, -1720),
    ],
    sharedMats.emeraldNeon
  );

  addFlankRail(
    'flank_rail_east_in',
    [
      new THREE.Vector3(10.2, hyperBridgeCurveY(-1060) + 1.4, -1060),
      new THREE.Vector3(58, 22, -1122),
      new THREE.Vector3(100, 17.4, -1174),
    ],
    sharedMats.pinkNeon
  );
  addFlankRail(
    'flank_rail_east_loop',
    [
      new THREE.Vector3(132, 17.4, -1194),
      new THREE.Vector3(198, 30, -1282),
      new THREE.Vector3(222, 33.4, -1364),
      new THREE.Vector3(212, 48, -1496),
      new THREE.Vector3(132, 63.4, -1596),
    ],
    sharedMats.pinkNeon
  );
  addFlankRail(
    'flank_rail_east_out',
    [
      new THREE.Vector3(96, 63.4, -1622),
      new THREE.Vector3(50, 44, -1668),
      new THREE.Vector3(10.2, hyperBridgeCurveY(-1720) + 1.4, -1720),
    ],
    sharedMats.cyanNeon
  );

  // --- 6. Instanced Sea Spires, Buoy Beacons & Orbiting Floating Crystals (only 3 draw calls!) ---
  const dummy = new THREE.Object3D();

  // (a) Giant outer sea monolith spires flanking both coastlines (silhouette grandeur!)
  const spireCount = 26;
  const spireMesh = new THREE.InstancedMesh(
    new THREE.ConeGeometry(8.5, 58, 6),
    sharedMats.stoneDeck,
    spireCount
  );
  for (let i = 0; i < spireCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const idx = Math.floor(i / 2);
    const z = -900 - idx * 80 + ((idx * 37) % 24) - 12;
    const x = side * (290 + ((idx * 53) % 130));
    const sy = 0.75 + ((idx * 19) % 10) * 0.14;
    const sx = 0.7 + ((idx * 13) % 6) * 0.16;
    dummy.position.set(x, 14 * sy - 8, z);
    dummy.rotation.set(((idx % 3) - 1) * 0.08, idx * 0.9, side * 0.06);
    dummy.scale.set(sx, sy, sx);
    dummy.updateMatrix();
    spireMesh.setMatrixAt(i, dummy.matrix);
  }
  spireMesh.instanceMatrix.needsUpdate = true;
  spireMesh.computeBoundingSphere();
  flankGroup.add(spireMesh);

  // (b) Glowing sea-level channel buoys guiding eyes across the entire strait
  const buoyCount = 32;
  const buoyMesh = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(1.1, 1.5, 7.5, 8),
    sharedMats.cyanNeon,
    buoyCount
  );
  for (let i = 0; i < buoyCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const idx = Math.floor(i / 2);
    const z = -910 - idx * 62;
    const x = side * (48 + (idx % 3) * 18);
    dummy.position.set(x, 1.6, z);
    dummy.rotation.set(0, idx * 0.4, 0);
    dummy.scale.set(1, 1 + (idx % 2) * 0.35, 1);
    dummy.updateMatrix();
    buoyMesh.setMatrixAt(i, dummy.matrix);
  }
  buoyMesh.instanceMatrix.needsUpdate = true;
  buoyMesh.computeBoundingSphere();
  flankGroup.add(buoyMesh);

  // (c) Floating glowing crystal shards orbiting the West & East hero islands
  const crystalCount = 36;
  const crystalMesh = new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(2.4, 0),
    sharedMats.goldNeon,
    crystalCount
  );
  const crystalSeeds: { cx: number; cy: number; cz: number; r: number; phase: number; speed: number; scale: number }[] = [];
  for (let i = 0; i < crystalCount; i++) {
    const isWest = i < crystalCount / 2;
    const localIdx = isWest ? i : i - crystalCount / 2;
    const countHalf = crystalCount / 2;
    const cx = isWest ? -215 : 225;
    const cy = isWest ? 54 + (localIdx % 4) * 10 : 40 + (localIdx % 4) * 12;
    const cz = -1395;
    const r = 46 + (localIdx % 3) * 14;
    const phase = (localIdx / countHalf) * Math.PI * 2;
    const speed = (isWest ? 0.22 : -0.28) + (localIdx % 3) * 0.05;
    const scale = 0.75 + (localIdx % 4) * 0.28;
    crystalSeeds.push({ cx, cy, cz, r, phase, speed, scale });
    dummy.position.set(cx + Math.cos(phase) * r, cy, cz + Math.sin(phase) * r);
    dummy.rotation.set(0.3, phase, 0.2);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    crystalMesh.setMatrixAt(i, dummy.matrix);
  }
  crystalMesh.instanceMatrix.needsUpdate = true;
  crystalMesh.computeBoundingSphere();
  flankGroup.add(crystalMesh);

  // Keep stone texture reference alive cleanly in case future props reuse it
  void textures;

  let crystalFrame = 0;
  const updateFlanks = (time: number, dt: number, playerPos?: THREE.Vector3) => {
    for (let i = 0; i < flankSprings.length; i++) {
      const sp = flankSprings[i];
      if (sp.cooldown > 0) sp.cooldown = Math.max(0, sp.cooldown - dt);
      const pad = flankSpringPads[i];
      if (pad) {
        pad.position.y = sp.cooldown > 0 ? 0.38 + Math.sin((sp.cooldown / 0.35) * Math.PI) * 0.55 : 0.38;
      }
    }
    for (let i = 0; i < flankDashRings.length; i++) {
      const dr = flankDashRings[i];
      if (dr.cooldown > 0) dr.cooldown = Math.max(0, dr.cooldown - dt);
    }
    for (let i = 0; i < flankBoostPads.length; i++) {
      const bp = flankBoostPads[i];
      if (bp.cooldown > 0) bp.cooldown = Math.max(0, bp.cooldown - dt);
    }

    // Distance gate heavy visual animation when player is deep on Kronos or Ares ends
    const farFromStrait = playerPos ? playerPos.z > -520 || playerPos.z < -2220 : false;
    if (farFromStrait && (crystalFrame++ & 3) !== 0) {
      return;
    }

    const effDt = farFromStrait ? dt * 4 : dt;
    for (let i = 0; i < gyroRings.length; i++) {
      const gr = gyroRings[i];
      if (gr.axis === 'x') gr.mesh.rotation.x += effDt * gr.speed;
      else if (gr.axis === 'y') gr.mesh.rotation.y += effDt * gr.speed;
      else gr.mesh.rotation.z += effDt * gr.speed;
      if (gr.baseY !== undefined && gr.bob) {
        gr.mesh.position.y = gr.baseY + Math.sin(time * 2.1 + i) * gr.bob;
      }
    }

    for (let i = 0; i < speedArches.length; i++) {
      const s = 1 + Math.sin(time * 3.0 + i * 0.9) * 0.025;
      speedArches[i].scale.set(s, s, s);
    }

    // Orbit floating crystals smoothly every other frame when far
    if (!farFromStrait || crystalFrame % 8 === 0) {
      for (let i = 0; i < crystalSeeds.length; i++) {
        const c = crystalSeeds[i];
        const a = c.phase + time * c.speed;
        dummy.position.set(
          c.cx + Math.cos(a) * c.r,
          c.cy + Math.sin(time * 1.9 + c.phase) * 2.4,
          c.cz + Math.sin(a) * c.r
        );
        dummy.rotation.set(time * 0.5 + c.phase, a * 1.5, 0.2);
        dummy.scale.setScalar(c.scale);
        dummy.updateMatrix();
        crystalMesh.setMatrixAt(i, dummy.matrix);
      }
      crystalMesh.instanceMatrix.needsUpdate = true;
    }
  };

  return { flankSprings, flankDashRings, flankBoostPads, updateFlanks };
}

// Combined Multiplayer World: Act I Kronos Island + Act II Ares Overgrown Ruined City connected by a Trans-Oceanic Hyper-Bridge + Interactive East/West Flanks
export function buildCombinedMultiplayerWorld(
  scene: THREE.Scene,
  textures: ProceduralTextures,
  terrainMaterial: THREE.MeshStandardMaterial,
  compactMode = false
): WorldData {
  const combinedGroup = new THREE.Group();
  scene.add(combinedGroup);

  const kronos = buildKronosWorld(scene, textures, terrainMaterial, compactMode, false);
  const ares = buildAresRuinedCityWorld(scene, textures, terrainMaterial, compactMode);

  // Move both island groups inside combinedGroup and shift Ares across the northern strait
  combinedGroup.add(kronos.kronosGroup);
  combinedGroup.add(ares.kronosGroup);
  const zOff = ARES_COMBINED_OFFSET_Z;
  ares.kronosGroup.position.z = zOff;

  // Shift Ares physics & world-space positions by zOff
  for (const vs of ares.verticalSurfaces) {
    vs.position.z += zOff;
  }
  for (const sc of ares.solidColliders) {
    sc.z += zOff;
  }
  for (const dp of ares.dynamicProps) {
    combinedGroup.add(dp.mesh);
    dp.position.z += zOff;
    dp.homePos.z += zOff;
    dp.mesh.position.copy(dp.position);
  }
  const shiftedRails: GrindRail[] = ares.grindRails.map((r) => {
    const pts = r.curve.points.map((pt) => new THREE.Vector3(pt.x, pt.y, pt.z + zOff));
    const curve = new THREE.CatmullRomCurve3(pts);
    return { id: `ares_${r.id}`, curve, length: r.length };
  });
  for (const sp of ares.springs) sp.position.z += zOff;
  for (const dr of ares.dashRings) dr.position.z += zOff;
  for (const bp of ares.boostPads) bp.position.z += zOff;
  for (const col of ares.collectibles) {
    col.id = `ares_${col.id}`;
    col.position.z += zOff;
  }
  for (const en of ares.enemies) {
    en.id = `ares_${en.id}`;
    en.position.z += zOff;
    en.homePosition.z += zOff;
  }
  for (const npc of ares.npcs) {
    npc.id = `ares_${npc.id}`;
    npc.position.z += zOff;
  }
  for (const p of ares.portals) {
    p.id = `ares_${p.id}`;
    p.position.z += zOff;
    p.rewardPosition.z += zOff;
  }
  for (const sg of ares.speedGates) {
    sg.id = `ares_${sg.id}`;
    sg.position.z += zOff;
  }
  for (const k of ares.lostKocos) {
    k.id = `ares_${k.id}`;
    k.position.z += zOff;
  }
  for (const ob of ares.cyloopObelisks) {
    ob.id = `ares_${ob.id}`;
    ob.position.z += zOff;
  }

  // Proxy Ares rings into world-space so collection updates Ares instanced mesh cleanly
  const aresWorldRings: RingInstanceData[] = ares.rings.map((ar) => ({
    position: new THREE.Vector3(ar.position.x, ar.position.y, ar.position.z + zOff),
    get collected() {
      return ar.collected;
    },
    set collected(v: boolean) {
      ar.collected = v;
    },
    get respawnTimer() {
      return ar.respawnTimer;
    },
    set respawnTimer(v: number) {
      ar.respawnTimer = v;
    },
    baseY: ar.baseY,
  }));

  const solidColliders: SolidCollider[] = [...kronos.solidColliders, ...ares.solidColliders];
  const grindRails: GrindRail[] = [...kronos.grindRails, ...shiftedRails];
  const springs: SpringPad[] = [...kronos.springs, ...ares.springs];
  const dashRings: DashRing[] = [...kronos.dashRings, ...ares.dashRings];
  const boostPads: BoostPad[] = [...kronos.boostPads, ...ares.boostPads];

  // Shared materials reused across Hyper-Bridge & Flank Worlds (minimizes draw-call state switches!)
  const bridgeDeckMat = new THREE.MeshStandardMaterial({
    map: textures.stoneAlbedo,
    normalMap: textures.stoneNormal,
    color: 0x3b495e,
    roughness: 0.45,
    metalness: 0.52,
  });
  const bridgeTrimMat = new THREE.MeshStandardMaterial({
    color: 0x06b6d4,
    emissive: 0x0891b2,
    emissiveIntensity: 1.5,
    roughness: 0.25,
  });
  const bridgeNeonPink = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xe11d48,
    emissiveIntensity: 1.5,
    roughness: 0.25,
  });
  const bridgePylonMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.35,
    metalness: 0.82,
  });
  const padBaseSharedMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.8,
    roughness: 0.25,
  });
  const boostChevronSharedMat = new THREE.MeshStandardMaterial({
    color: 0x22e8ff,
    emissive: 0x00d8ff,
    emissiveIntensity: 2.0,
    roughness: 0.22,
  });
  const goldDashSharedMat = new THREE.MeshStandardMaterial({
    color: 0xffd700,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.8,
    roughness: 0.22,
  });
  const emeraldNeonSharedMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x059669,
    emissiveIntensity: 1.65,
    roughness: 0.25,
  });
  const flankStoneDeckMat = new THREE.MeshStandardMaterial({
    map: textures.stoneAlbedo,
    normalMap: textures.stoneNormal,
    color: 0x4c6258,
    roughness: 0.62,
    metalness: 0.14,
  });

  const bridgeStartZ = HYPER_BRIDGE_START_Z;
  const bridgeEndZ = HYPER_BRIDGE_END_Z;
  const bridgeHalfW = 11.4;
  const bridgeDeckThickness = 2.4;
  const bridgeSteps = 48;

  // Single continuous seamless curved bridge deck mesh matching hyperBridgeCurveY(z) 1:1
  const deckGeo = new THREE.BoxGeometry(bridgeHalfW * 2, bridgeDeckThickness, bridgeStartZ - bridgeEndZ, 4, 1, bridgeSteps);
  const deckPos = deckGeo.attributes.position;
  const zCenter = (bridgeStartZ + bridgeEndZ) * 0.5;
  for (let i = 0; i < deckPos.count; i++) {
    const localY = deckPos.getY(i);
    const localZ = deckPos.getZ(i);
    const worldZ = localZ + zCenter;
    const curveY = hyperBridgeCurveY(worldZ);
    const offsetY = localY >= 0 ? curveY : curveY - bridgeDeckThickness;
    deckPos.setXYZ(i, deckPos.getX(i), offsetY, worldZ);
  }
  deckPos.needsUpdate = true;
  deckGeo.computeVertexNormals();
  const continuousDeckMesh = new THREE.Mesh(deckGeo, bridgeDeckMat);
  continuousDeckMesh.receiveShadow = true;
  combinedGroup.add(continuousDeckMesh);

  // Continuous glowing left/right cyber side curbs along the bridge
  [-10.9, 10.9].forEach((rx, rIdx) => {
    const curbGeo = new THREE.BoxGeometry(0.75, 0.9, bridgeStartZ - bridgeEndZ, 1, 1, bridgeSteps);
    const curbPos = curbGeo.attributes.position;
    for (let i = 0; i < curbPos.count; i++) {
      const localY = curbPos.getY(i);
      const worldZ = curbPos.getZ(i) + zCenter;
      const curveY = hyperBridgeCurveY(worldZ);
      curbPos.setXYZ(i, curbPos.getX(i) + rx, curveY + (localY >= 0 ? 0.85 : -0.1), worldZ);
    }
    curbPos.needsUpdate = true;
    curbGeo.computeVertexNormals();
    combinedGroup.add(new THREE.Mesh(curbGeo, rIdx === 0 ? bridgeTrimMat : bridgeNeonPink));
  });

  // Shared geometries for repeated bridge elements
  const sharedPadBaseGeo = new THREE.BoxGeometry(3.4, 0.2, 5.2);
  const sharedChevronGeo = new THREE.ConeGeometry(1.15, 2.4, 3);
  const sharedBridgeTorusGeo = new THREE.TorusGeometry(2.6, 0.28, 10, 28);
  const sharedTowerGeo = new THREE.BoxGeometry(3.2, 68, 4.2);
  const sharedBeaconGeo = new THREE.BoxGeometry(3.5, 2.2, 4.5);
  const sharedCrossBeamGeo = new THREE.BoxGeometry(27, 2.6, 3.6);

  const bridgeBoostPads: BoostPad[] = [];
  const bridgeDashRings: DashRing[] = [];

  // Side guardrail colliders + pylons + boost pads along exact curve
  const guardrailSegs = 22;
  const segLen = (bridgeStartZ - bridgeEndZ) / guardrailSegs;
  for (let i = 0; i < guardrailSegs; i++) {
    const tMid = (i + 0.5) / guardrailSegs;
    const zMid = THREE.MathUtils.lerp(bridgeStartZ, bridgeEndZ, tMid);
    const yMid = hyperBridgeCurveY(zMid);

    // Leave openings in bridge side guardrails directly at the flank launch-spring bays
    const atSpringBay = Math.abs(zMid + 1090) < 34 || Math.abs(zMid + 1700) < 34;
    if (!atSpringBay) {
      [-11.15, 11.15].forEach((rx, rIdx) => {
        solidColliders.push({
          id: `trans_bridge_rail_${i}_${rIdx}`,
          kind: 'box',
          x: rx,
          z: zMid,
          halfX: 0.48,
          halfZ: segLen * 0.54,
          rotY: 0,
          minY: yMid - 1.5,
          maxY: yMid + 1.15,
          walkableTop: false,
        });
      });
    }

    // Suspension pylons every 5 segments
    if (i > 1 && i < guardrailSegs - 1 && i % 5 === 0) {
      [-12.2, 12.2].forEach((px) => {
        const tower = new THREE.Mesh(sharedTowerGeo, bridgePylonMat);
        tower.position.set(px, yMid + 16, zMid);
        combinedGroup.add(tower);

        const beacon = new THREE.Mesh(sharedBeaconGeo, bridgeTrimMat);
        beacon.position.set(px, yMid + 49, zMid);
        combinedGroup.add(beacon);
      });
      const crossBeam = new THREE.Mesh(sharedCrossBeamGeo, bridgePylonMat);
      crossBeam.position.set(0, yMid + 44, zMid);
      combinedGroup.add(crossBeam);
    }

    // Bidirectional Boost Pads along bridge center (reusing shared materials & geometry!)
    if (i % 3 === 1) {
      const isNorth = i % 2 === 1;
      const bpGroup = new THREE.Group();
      bpGroup.position.set(isNorth ? -3.5 : 3.5, yMid + 0.08, zMid);
      bpGroup.rotation.y = isNorth ? Math.PI : 0;
      const padBase = new THREE.Mesh(sharedPadBaseGeo, padBaseSharedMat);
      const chevron = new THREE.Mesh(sharedChevronGeo, boostChevronSharedMat);
      chevron.rotation.x = Math.PI / 2;
      chevron.position.y = 0.2;
      bpGroup.add(padBase, chevron);
      combinedGroup.add(bpGroup);
      const bp: BoostPad = {
        id: `bridge_boost_${i}`,
        position: new THREE.Vector3(isNorth ? -3.5 : 3.5, yMid + 0.4, zMid),
        direction: new THREE.Vector3(0, 0.05, isNorth ? -1 : 1).normalize(),
        speed: 58,
        mesh: bpGroup,
        cooldown: 0,
      };
      boostPads.push(bp);
      bridgeBoostPads.push(bp);
    }
  }

  // Twin Full-Length Bridge Grind Rails + Aerial Dash Rings aligned to hyperBridgeCurveY
  [-9.2, 9.2].forEach((gx, gIdx) => {
    const railPts: THREE.Vector3[] = [];
    for (let s = 0; s <= 18; s++) {
      const t = s / 18;
      const z = THREE.MathUtils.lerp(bridgeStartZ, bridgeEndZ, t);
      const y = hyperBridgeCurveY(z) + 1.35;
      railPts.push(new THREE.Vector3(gx, y, z));
    }
    const railCurve = new THREE.CatmullRomCurve3(railPts);
    const railGeo = new THREE.TubeGeometry(railCurve, 48, 0.18, 6, false);
    const railMesh = new THREE.Mesh(railGeo, gIdx === 0 ? bridgeTrimMat : bridgeNeonPink);
    combinedGroup.add(railMesh);
    grindRails.push({
      id: `bridge_rail_${gIdx}`,
      curve: railCurve,
      length: railCurve.getLength(),
    });
  });

  for (let d = 1; d <= 5; d++) {
    const t = d / 6;
    const z = THREE.MathUtils.lerp(bridgeStartZ, bridgeEndZ, t);
    const y = hyperBridgeCurveY(z) + 6.5;
    const drMesh = new THREE.Group();
    drMesh.position.set(0, y, z);
    const torus = new THREE.Mesh(sharedBridgeTorusGeo, goldDashSharedMat);
    drMesh.add(torus);
    combinedGroup.add(drMesh);
    const dr: DashRing = {
      id: `bridge_dash_${d}`,
      position: new THREE.Vector3(0, y, z),
      direction: new THREE.Vector3(0, 0.12, -1).normalize(),
      speed: 62,
      mesh: drMesh,
      cooldown: 0,
    };
    dashRings.push(dr);
    bridgeDashRings.push(dr);
  }

  // Build Floating Sky Arena ("Небесный Колизей") at 148m directly above Hyper-Bridge center!
  const combinedSkyArena = buildSkyArenaStructure(
    combinedGroup,
    SKY_ARENA_COMBINED_Z,
    solidColliders,
    springs
  );

  // Build WOW Interactive East & West Flank Worlds (Aero Slingshot Islands + Cyber Sea Speedway + Coastal Docks)
  const flankWorld = buildMultiplayerFlankWorld(
    combinedGroup,
    textures,
    solidColliders,
    grindRails,
    springs,
    dashRings,
    boostPads,
    {
      darkMetal: bridgePylonMat,
      cyanNeon: bridgeTrimMat,
      pinkNeon: bridgeNeonPink,
      emeraldNeon: emeraldNeonSharedMat,
      goldNeon: goldDashSharedMat,
      padBase: padBaseSharedMat,
      boostChevron: boostChevronSharedMat,
      stoneDeck: flankStoneDeckMat,
      cyberDeck: bridgeDeckMat,
    }
  );

  // Build visible permanent 3D Event Hub monuments across outer Kronos & Ares City (minimal draw calls)
  const hubRingGeo = new THREE.TorusGeometry(10.5, 0.55, 8, 28);
  const hubOuterRingGeo = new THREE.TorusGeometry(18, 0.28, 6, 36);
  const hubBeaconGeo = new THREE.CylinderGeometry(0.65, 1.4, 72, 10, 1, true);
  const hubPedestalGeo = new THREE.CylinderGeometry(16.2, 17.8, 7.0, 20);
  const hubCrystalGeo = new THREE.OctahedronGeometry(2.6, 0);
  const hubSpinners: { mesh: THREE.Object3D; baseY: number; phase: number }[] = [];

  const hubColorMats = new Map<number, THREE.MeshStandardMaterial>();
  const hubBeamMats = new Map<number, THREE.MeshBasicMaterial>();
  const getHubMat = (hex: number) => {
    let m = hubColorMats.get(hex);
    if (!m) {
      m = new THREE.MeshStandardMaterial({
        color: hex,
        emissive: hex,
        emissiveIntensity: 1.55,
        roughness: 0.22,
        metalness: 0.35,
      });
      hubColorMats.set(hex, m);
    }
    return m;
  };
  const getHubBeamMat = (hex: number) => {
    let m = hubBeamMats.get(hex);
    if (!m) {
      m = new THREE.MeshBasicMaterial({
        color: hex,
        transparent: true,
        opacity: 0.14,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      hubBeamMats.set(hex, m);
    }
    return m;
  };

  for (let i = 0; i < WORLD_ACTIVITY_DEFS.length; i++) {
    const act = WORLD_ACTIVITY_DEFS[i];
    if (act.region === 'bridge') continue; // Bridge already has towers & rings
    const sampleActH = (sx: number, sz: number) =>
      act.region === 'ares' ? aresGroundHeightAt(sx, sz - zOff) : groundHeightAt(sx, sz);
    // Use the highest terrain point across the pedestal rim so terrain never clips through the deck
    let gy = Math.max(0.8, sampleActH(act.x, act.z));
    for (let s = 0; s < 8; s++) {
      const a = (s / 8) * Math.PI * 2;
      gy = Math.max(gy, sampleActH(act.x + Math.cos(a) * 14, act.z + Math.sin(a) * 14));
    }
    const deckTopOffset = 0.45;
    const hubMat = getHubMat(act.colorHex);
    const beamMat = getHubBeamMat(act.colorHex);

    const hg = new THREE.Group();
    hg.position.set(act.x, gy, act.z);

    // Tall skirt reaches 6.5m below top so pedestal stays grounded on slopes without floating
    const ped = new THREE.Mesh(hubPedestalGeo, act.region === 'ares' ? bridgeDeckMat : flankStoneDeckMat);
    ped.position.y = deckTopOffset - 3.5;
    ped.receiveShadow = true;

    const rim = new THREE.Mesh(hubOuterRingGeo, hubMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = deckTopOffset + 0.12;

    const gateArch = new THREE.Mesh(hubRingGeo, hubMat);
    gateArch.position.y = 10.2;

    const crystal = new THREE.Mesh(hubCrystalGeo, hubMat);
    crystal.position.y = 24;

    const beam = new THREE.Mesh(hubBeaconGeo, beamMat);
    beam.position.y = 36;

    hg.add(ped, rim, gateArch, crystal, beam);
    combinedGroup.add(hg);
    hubSpinners.push({ mesh: crystal, baseY: 24, phase: i * 1.1 });

    // Solid walkable collider matching exact pedestal top!
    solidColliders.push({
      id: `hub_ped_${act.id}`,
      kind: 'cylinder',
      x: act.x,
      z: act.z,
      radius: 16.5,
      minY: gy - 6.6,
      maxY: gy + deckTopOffset,
      walkableTop: true,
    });
  }

  const emeraldBeams = new Map<string, THREE.Mesh>(kronos.emeraldBeams);
  for (const [k, v] of ares.emeraldBeams.entries()) {
    emeraldBeams.set(`ares_${k}`, v);
  }

  const _localPlayerPos = new THREE.Vector3();
  const _localCamPos = new THREE.Vector3();
  let visualTick = 0;
  let kronosAccDt = 0;
  let aresAccDt = 0;

  const updateWorldVisuals = (
    time: number,
    dt: number,
    playerPos?: THREE.Vector3,
    windStrength = 1.0,
    cameraPos?: THREE.Vector3,
    qualityScale = 1.0
  ) => {
    visualTick++;
    combinedSkyArena.updateArena(time);

    // Keep Hyper-Bridge boost/dash cooldowns ticking cleanly
    for (let i = 0; i < bridgeBoostPads.length; i++) {
      if (bridgeBoostPads[i].cooldown > 0) bridgeBoostPads[i].cooldown = Math.max(0, bridgeBoostPads[i].cooldown - dt);
    }
    for (let i = 0; i < bridgeDashRings.length; i++) {
      if (bridgeDashRings[i].cooldown > 0) bridgeDashRings[i].cooldown = Math.max(0, bridgeDashRings[i].cooldown - dt);
      bridgeDashRings[i].mesh.rotation.z += dt * 1.9;
    }

    flankWorld.updateFlanks(time, dt, playerPos);

    for (let i = 0; i < hubSpinners.length; i++) {
      const s = hubSpinners[i];
      s.mesh.rotation.y += dt * 1.45;
      s.mesh.position.y = s.baseY + Math.sin(time * 2.0 + s.phase) * 1.25;
    }

    // Distance-based visual update throttling (both islands stay visible — zero pop-in, huge CPU savings!)
    const pz = playerPos ? playerPos.z : 0;
    const kronosStride = pz < -2120 ? 4 : pz < -1450 ? 2 : 1;
    const aresStride = pz > -620 ? 4 : pz > -1300 ? 2 : 1;

    kronosAccDt += dt;
    if (kronosStride === 1 || visualTick % kronosStride === 0) {
      kronos.updateWorldVisuals(time, kronosAccDt, playerPos, windStrength, cameraPos, qualityScale);
      kronosAccDt = 0;
    }

    aresAccDt += dt;
    if (aresStride === 1 || visualTick % aresStride === 0) {
      if (playerPos) {
        _localPlayerPos.set(playerPos.x, playerPos.y, playerPos.z - zOff);
      }
      if (cameraPos) {
        _localCamPos.set(cameraPos.x, cameraPos.y, cameraPos.z - zOff);
      }
      ares.updateWorldVisuals(
        time,
        aresAccDt,
        playerPos ? _localPlayerPos : undefined,
        windStrength,
        cameraPos ? _localCamPos : undefined,
        qualityScale
      );
      aresAccDt = 0;
    }
  };

  return {
    kronosGroup: combinedGroup,
    verticalSurfaces: [...kronos.verticalSurfaces, ...ares.verticalSurfaces],
    solidColliders,
    dynamicProps: [...kronos.dynamicProps, ...ares.dynamicProps],
    grindRails,
    springs,
    dashRings,
    boostPads,
    collectibles: [...kronos.collectibles, ...ares.collectibles],
    enemies: [...kronos.enemies, ...ares.enemies],
    npcs: [...kronos.npcs, ...ares.npcs],
    portals: [...kronos.portals, ...ares.portals],
    rings: [...kronos.rings, ...aresWorldRings],
    ringInstancedMesh: kronos.ringInstancedMesh,
    floatingMonoliths: [...kronos.floatingMonoliths, ...ares.floatingMonoliths],
    speedGates: [...kronos.speedGates, ...ares.speedGates],
    lostKocos: [...kronos.lostKocos, ...ares.lostKocos],
    cyloopObelisks: [...kronos.cyloopObelisks, ...ares.cyloopObelisks],
    patrolEnemyIds: [...kronos.patrolEnemyIds, ...ares.patrolEnemyIds.map((id) => `ares_${id}`)],
    emeraldBeams,
    skyArenaCenter: { x: 0, y: SKY_ARENA_Y, z: SKY_ARENA_COMBINED_Z, radius: SKY_ARENA_RADIUS },
    updateWorldVisuals,
  };
}

