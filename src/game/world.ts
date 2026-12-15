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
import {
  createEnemyModel,
  createKocoModel,
  createSageModel,
  createTailsModel,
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
let renderedHeightGrid: Float32Array | null = null;

// Exact barycentric height on the rendered terrain triangles so Sonic never clips beneath concave bends
export function renderedGroundHeightAt(x: number, z: number): number {
  if (!renderedHeightGrid) return groundHeightAt(x, z);
  const half = TERRAIN_MESH_SIZE * 0.5;
  const cell = TERRAIN_MESH_SIZE / TERRAIN_MESH_SEGS;
  const gx = (x + half) / cell;
  const gz = (z + half) / cell;
  if (gx < 0 || gz < 0 || gx >= TERRAIN_MESH_SEGS || gz >= TERRAIN_MESH_SEGS) {
    return groundHeightAt(x, z);
  }
  const ix = Math.min(TERRAIN_MESH_SEGS - 1, Math.max(0, Math.floor(gx)));
  const iz = Math.min(TERRAIN_MESH_SEGS - 1, Math.max(0, Math.floor(gz)));
  const u = gx - ix;
  const v = gz - iz;
  const stride = TERRAIN_MESH_SEGS + 1;
  const i00 = iz * stride + ix;
  const h00 = renderedHeightGrid[i00];
  const h10 = renderedHeightGrid[i00 + 1];
  const h01 = renderedHeightGrid[i00 + stride];
  const h11 = renderedHeightGrid[i00 + stride + 1];

  // Matches Three.js PlaneGeometry quad diagonal (1,0)-(0,1)
  if (u + v <= 1.0) {
    return h00 + u * (h10 - h00) + v * (h01 - h00);
  }
  return h11 + (1.0 - u) * (h01 - h11) + (1.0 - v) * (h10 - h11);
}

export function renderedGroundNormalAt(x: number, z: number, target = new THREE.Vector3()): THREE.Vector3 {
  const eps = 0.65;
  const hL = renderedGroundHeightAt(x - eps, z);
  const hR = renderedGroundHeightAt(x + eps, z);
  const hD = renderedGroundHeightAt(x, z - eps);
  const hU = renderedGroundHeightAt(x, z + eps);
  return target.set(hL - hR, 2 * eps, hD - hU).normalize();
}

export function getBiomeName(x: number, z: number): string {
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
  updateWorldVisuals: (
    time: number,
    dt: number,
    playerPos?: THREE.Vector3,
    windStrength?: number,
    cameraPos?: THREE.Vector3
  ) => void;
}

export function buildKronosWorld(
  scene: THREE.Scene,
  textures: ProceduralTextures,
  terrainMaterial: THREE.MeshStandardMaterial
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
  const segs = TERRAIN_MESH_SEGS;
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

  // Distant Outer Horizon Mountain Ring (scaled for 3,000m island)
  const horizonMat = new THREE.MeshStandardMaterial({
    color: 0x222c40,
    roughness: 0.92,
    metalness: 0.05,
  });
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const dist = 1660 + (i % 4) * 145;
    const h = 155 + (i % 4) * 62;
    const peak = new THREE.Mesh(new THREE.ConeGeometry(185 + (i % 3) * 48, h, 7), horizonMat);
    peak.position.set(Math.cos(a) * dist, h * 0.36 - 14, Math.sin(a) * dist);
    peak.rotation.y = a;
    worldScene.add(peak);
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
    [96, 35, -54],
    [-45, 40, -172],
    [48, 42, -166],
    [0, 50, -210],
    [125, 28, 65],
    [235, 42, -95],
    [-235, 44, -95],
    [140, 34, 210],
    [-140, 34, 210],
    [0, 58, -360],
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

  // Colossal Sky Cyber Ring-Gates & Orbital Arches across expanded island
  const skyArchMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.72,
    roughness: 0.32,
  });
  const addSkyRingGate = (x: number, y: number, z: number, radius: number, rotX: number, rotY: number, rotZ: number) => {
    const gate = new THREE.Group();
    gate.position.set(x, y, z);
    gate.rotation.set(rotX, rotY, rotZ);
    const outer = new THREE.Mesh(new THREE.TorusGeometry(radius, 2.6, 10, 48, Math.PI * 1.45), skyArchMat);
    const glowArc = new THREE.Mesh(new THREE.TorusGeometry(radius - 2.3, 0.45, 8, 48, Math.PI * 1.38), cyanTrimMat);
    gate.add(outer, glowArc);
    worldScene.add(gate);
  };
  addSkyRingGate(0, 62, -190, 58, 0.14, 0.08, -0.35);
  addSkyRingGate(0, 88, -360, 76, 0.18, -0.1, 0.25);
  addSkyRingGate(122, 42, 20, 34, 0.22, -0.9, 0.25);
  addSkyRingGate(290, 64, -40, 54, -0.15, -1.1, 0.2);
  addSkyRingGate(-115, 48, -42, 38, -0.18, 0.85, -0.2);
  addSkyRingGate(-290, 68, 40, 52, 0.2, 1.05, -0.25);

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
  const gateLintel = new THREE.Mesh(new THREE.BoxGeometry(36, 3.4, 5.0), stoneMat);
  gateLintel.position.set(0, groundHeightAt(0, -124) + 23.5, -124);
  gateLintel.castShadow = true;
  worldScene.add(gateLintel);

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
  const pineTarget = 1250;
  const oakTarget = 980;
  const palmTarget = 670;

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
  const tuftGeo = buildRealisticGrassTuft(5, 0.48, 1.05, false);
  const reedGeo = buildRealisticGrassTuft(3, 1.1, 1.62, true);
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
  const grassTarget = 145000;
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

  const reedTarget = 20000;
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

  const fernTarget = 6500;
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
  const flowerTarget = 4800;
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

  // Instanced Solid Starfall Crystals (720 shards across 5x island)
  const crystalCount = 720;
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

  // Instanced Solid Weathered Boulders (620 boulders across 5x island)
  const rockCount = 620;
  const rockGeo = new THREE.DodecahedronGeometry(1.65, 0);
  const rockInst = new THREE.InstancedMesh(rockGeo, stoneMat, rockCount);
  rockInst.castShadow = true;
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
  grindRails.forEach((rail) => {
    for (let i = 1; i <= 14; i++) {
      const p = rail.curve.getPointAt(i / 15);
      pushRing(p.x, p.y + 1.0, p.z);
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
  addCollectible('emerald_green', 'emerald', 0, groundHeightAt(0, 48) + 2.5, 48, 0x10ff68, 'Зелёный Изумруд Хаоса');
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

  // 10. Story NPCs
  const tailsMesh = createTailsModel(textures);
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
        text: 'Соник! Наконец-то ты очнулся. Наши системы выбросило на огромный остров Кронос среди кибер-руин.',
      },
      {
        speaker: 'Тейлз',
        portrait: 'tails',
        text: 'Древние монолиты резонируют с твоим Ускорением [Shift]! Разгонись к Первому Монолиту впереди — ты сможешь пробежать прямо по его вертикальной стене 90°!',
      },
      {
        speaker: 'Соник',
        portrait: 'hero',
        text: 'Вертикальный бег по древним башням? Звучит как раз в моём стиле. Встретимся у Башен, Тейлз!',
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

    const hp = kind === 'titan' ? 500 : kind === 'shield_guardian' ? 40 : 20;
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

  // Per-frame animated world visuals (0 GC allocations)
  const dummyRing = new THREE.Object3D();
  const updateWorldVisuals = (
    time: number,
    dt: number,
    playerPos?: THREE.Vector3,
    windStrength = 1.0,
    cameraPos?: THREE.Vector3
  ) => {
    if (grassBladeMat.userData.shader) {
      grassBladeMat.userData.shader.uniforms.uTime.value = time;
      grassBladeMat.userData.shader.uniforms.uWind.value = windStrength;
      if (playerPos) {
        grassBladeMat.userData.shader.uniforms.uPlayerPos.value.copy(playerPos);
      }
    }
    if (playerPos || cameraPos) {
      const grassMaxDistSq = 285 * 285;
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

      const treeMaxDistSq = 820 * 820;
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

    for (let i = 0; i < rings.length; i++) {
      const r = rings[i];
      if (r.collected) {
        r.respawnTimer -= dt;
        if (r.respawnTimer <= 0) r.collected = false;
        dummyRing.position.set(0, -500, 0);
        dummyRing.scale.setScalar(0.001);
      } else {
        dummyRing.position.set(r.position.x, r.baseY + Math.sin(time * 3 + i) * 0.18, r.position.z);
        dummyRing.rotation.set(0, time * 2.6 + i * 0.3, 0);
        dummyRing.scale.setScalar(1);
      }
      dummyRing.updateMatrix();
      ringInstancedMesh.setMatrixAt(i, dummyRing.matrix);
    }
    ringInstancedMesh.instanceMatrix.needsUpdate = true;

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
        const tails = npc.mesh.getObjectByName('twinTails');
        if (tails) tails.rotation.z = Math.sin(time * 5.4) * 0.24;
        npc.mesh.position.y = npc.position.y + Math.sin(time * 2.4) * 0.03;
      } else if (npc.id === 'npc_sage') {
        npc.mesh.position.y = npc.position.y + Math.sin(time * 2.1) * 0.25;
        const r1 = npc.mesh.getObjectByName('sageRing1');
        const r2 = npc.mesh.getObjectByName('sageRing2');
        if (r1) r1.rotation.z += dt * 1.8;
        if (r2) r2.rotation.x += dt * 1.4;
      }
    }

    for (const p of portals) {
      const pr = p.mesh.getObjectByName('portalRing');
      if (pr) pr.rotation.z += dt * 1.2;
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
      dr.mesh.rotation.z += dt * 2.2;
    }
    for (const bp of boostPads) {
      if (bp.cooldown > 0) bp.cooldown -= dt;
    }
  };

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
    updateWorldVisuals,
  };
}

// Analytical heightfield for Ares Overgrown Ruined City (Zone 2)
export function aresGroundHeightAt(x: number, z: number): number {
  const r = Math.hypot(x, z);
  const islandMask = 1.0 - THREE.MathUtils.smoothstep(r, 1050, 1280);

  const urbanHills =
    Math.sin(x * 0.014) * Math.cos(z * 0.014) * 7.5 +
    Math.sin(x * 0.032 + 0.8) * Math.sin(z * 0.028 - 0.4) * 3.0;

  const b1 = (1.0 - THREE.MathUtils.smoothstep(Math.hypot(x - 90, z - 70), 22, 55)) * 26.0;
  const b2 = (1.0 - THREE.MathUtils.smoothstep(Math.hypot(x + 100, z - 80), 25, 58)) * 30.0;
  const b3 = (1.0 - THREE.MathUtils.smoothstep(Math.hypot(x, z + 170), 32, 65)) * 25.0;
  const highwayRamp = (1.0 - THREE.MathUtils.smoothstep(Math.hypot(x + 20, z + 20), 15, 80)) * 14.0;

  const baseH = 5.5 + urbanHills + b1 + b2 + b3 + highwayRamp;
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
  terrainMaterial: THREE.MeshStandardMaterial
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

  const addCylCollider = (id: string, x: number, z: number, radius: number, minY: number, maxY: number, walkableTop = false) => {
    solidColliders.push({ id, kind: 'cylinder', x, z, radius, minY, maxY, walkableTop });
  };
  const addBoxCollider = (id: string, x: number, z: number, halfX: number, halfZ: number, rotY: number, minY: number, maxY: number, walkableTop = false) => {
    solidColliders.push({ id, kind: 'box', x, z, halfX, halfZ, rotY, minY, maxY, walkableTop });
  };

  // Terrain Mesh for Ares Ruined City
  const terrainSize = TERRAIN_MESH_SIZE;
  const segs = TERRAIN_MESH_SEGS;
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
    const n = Math.sin(vx * 0.02) * Math.cos(vz * 0.02);
    tmpColor.setRGB(0.38 + n * 0.08, 0.52 + n * 0.08, 0.44);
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

  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0x525b66,
    roughness: 0.85,
    metalness: 0.1,
  });
  const rustedMetalMat = new THREE.MeshStandardMaterial({
    color: 0x6e5238,
    roughness: 0.7,
    metalness: 0.6,
  });

  // Ruined Skyscraper Towers Overgrown with Nature
  const towerSpecs: Array<[number, number, number, number]> = [
    [90, 70, 45, 18],
    [-100, 80, 52, 20],
    [0, -170, 60, 24],
    [140, -60, 40, 16],
    [-150, -80, 48, 18],
    [70, -120, 38, 15],
  ];
  towerSpecs.forEach(([tx, tz, th, tw], idx) => {
    const gy = aresGroundHeightAt(tx, tz);
    const tower = new THREE.Mesh(new THREE.BoxGeometry(tw, th, tw), concreteMat);
    tower.position.set(tx, gy + th / 2, tz);
    tower.castShadow = true;
    tower.receiveShadow = true;
    worldScene.add(tower);
    addBoxCollider(`tower_${idx}`, tx, tz, tw / 2, tw / 2, 0, gy, gy + th, true);
  });

  // 7 Zone 2 Chaos Emeralds scattered across the Ruined City
  const aresEmeraldSpecs: Array<[string, number, number, number, string, string, number]> = [
    ['ares_em_1', 0, aresGroundHeightAt(0, 24) + 2.0, 24, 'Центральная Плаза', 'У подножия центрального разрушенного перекрёстка', 0x10ff68],
    ['ares_em_2', 75, aresGroundHeightAt(75, 45) + 18.0, 45, 'Автострада Руин', 'На вершине разрушенного автодорожного моста', 0x00e5ff],
    ['ares_em_3', -85, aresGroundHeightAt(-85, 55) + 22.0, 55, 'Западный Небоскрёб', 'На крыше заросшего плющом здания', 0xffd700],
    ['ares_em_4', 0, aresGroundHeightAt(0, -140) + 32.0, -140, 'Цитадель Виверна', 'У логова босса Колосса Виверн', 0xff4500],
    ['ares_em_5', 120, aresGroundHeightAt(120, -40) + 15.0, -40, 'Восточный Парк', 'Среди гигантских деревьев в разрушенном парке', 0x9370db],
    ['ares_em_6', -120, aresGroundHeightAt(-120, -50) + 16.0, -50, 'Западные Руины', 'На обломках эстакады', 0xff69b4],
    ['ares_em_7', 0, aresGroundHeightAt(0, 110) + 4.0, 110, 'Северные Ворота', 'В конце главной городской аллеи', 0x00ffff],
  ];

  aresEmeraldSpecs.forEach(([id, ex, ey, ez, name, hint, colorHex]) => {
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
    g.add(gemMesh);

    const beamGeo = new THREE.CylinderGeometry(0.18, 0.18, 48, 12);
    const beamMat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.35 });
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.y = 24;
    g.add(beam);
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

  // Zone 2 Boss: Wyvern Mech at (0, -165)
  const wyvernY = aresGroundHeightAt(0, -165);
  const wyvernMesh = createEnemyModel('titan');
  wyvernMesh.position.set(0, wyvernY, -165);
  worldScene.add(wyvernMesh);
  enemies.push({
    id: 'boss_wyvern',
    kind: 'titan',
    position: new THREE.Vector3(0, wyvernY, -165),
    homePosition: new THREE.Vector3(0, wyvernY, -165),
    velocity: new THREE.Vector3(),
    hp: 600,
    maxHp: 600,
    shielded: true,
    alive: true,
    hitFlash: 0,
    attackTimer: 0,
    stunTimer: 0,
    mesh: wyvernMesh,
    radius: 15.0,
    height: 36.0,
    phase: 1,
    attackState: 'idle',
    attackDuration: 0,
  });

  // Rings and standard props for Ares City
  const rings: RingInstanceData[] = [];
  const ringGeo = new THREE.TorusGeometry(0.55, 0.12, 8, 20);
  ringGeo.rotateX(Math.PI / 2);
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xffd700,
    emissive: 0xffa500,
    emissiveIntensity: 0.8,
    roughness: 0.2,
    metalness: 0.9,
  });
  const ringInstancedMesh = new THREE.InstancedMesh(ringGeo, ringMat, 180);
  ringInstancedMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  ringInstancedMesh.castShadow = true;
  worldScene.add(ringInstancedMesh);

  let ringIdx = 0;
  for (let i = 0; i < 180; i++) {
    const angle = (i / 180) * Math.PI * 2;
    const dist = 35 + (i * 19) % 450;
    const rx = Math.cos(angle) * dist;
    const rz = Math.sin(angle) * dist;
    const ry = aresGroundHeightAt(rx, rz) + 1.2;
    rings.push({
      position: new THREE.Vector3(rx, ry, rz),
      collected: false,
      respawnTimer: 0,
      baseY: ry,
    });
  }

  const updateWorldVisuals = (time: number, dt: number, playerPos?: THREE.Vector3) => {
    for (let i = 0; i < rings.length; i++) {
      const r = rings[i];
      if (r.collected) {
        r.respawnTimer -= dt;
        if (r.respawnTimer <= 0) r.collected = false;
      }
    }
    for (const c of collectibles) {
      const beam = emeraldBeams.get(c.id);
      if (beam) beam.visible = !c.collected;
      if (c.collected) continue;
      c.mesh.rotation.y += dt * 2.0;
      c.mesh.position.y = c.position.y + Math.sin(time * 3 + c.position.x) * 0.25;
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

