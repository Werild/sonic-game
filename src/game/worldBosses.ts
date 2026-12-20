import * as THREE from 'three';
import { BackGear, HatAccessory, ShoeStyle, WorldBossArchetypeId } from './types';

export interface WorldBossArchetype {
  id: WorldBossArchetypeId;
  name: string;
  title: string;
  maxHp: number;
  height: number;
  radius: number;
  bodyColor: number;
  accentColor: number;
  emissiveColor: number;
  attackDamageLabel: string;
}

export interface WorldBossSpawnSpot {
  id: string;
  label: string;
  x: number;
  z: number;
}

export interface WorldBossRewardBundle {
  rings: number;
  score: number;
  hat?: HatAccessory;
  hatLabel?: string;
  backGear?: BackGear;
  backGearLabel?: string;
  shoeStyle?: ShoeStyle;
  shoeLabel?: string;
  summary: string;
}

export const WORLD_BOSS_ARCHETYPES: WorldBossArchetype[] = [
  {
    id: 'chrono_colossus',
    name: 'ХРОНО-КОЛОСС',
    title: 'Древний Титан Пустоши',
    maxHp: 3200,
    height: 26,
    radius: 7.2,
    bodyColor: 0x161b2e,
    accentColor: 0xfbbf24,
    emissiveColor: 0x22d3ee,
    attackDamageLabel: 'Хроно-Колосс',
  },
  {
    id: 'neon_leviathan',
    name: 'НЕОНОВЫЙ ЛЕВИАФАН',
    title: 'Кибер-Дредноут Ареса',
    maxHp: 2800,
    height: 24,
    radius: 7.8,
    bodyColor: 0x1e1333,
    accentColor: 0xf472b6,
    emissiveColor: 0xa855f7,
    attackDamageLabel: 'Неоновый Левиафан',
  },
  {
    id: 'chaos_behemoth',
    name: 'ГОЛЕМ ХАОСА',
    title: 'Багровый Разрушитель',
    maxHp: 3800,
    height: 28,
    radius: 8.2,
    bodyColor: 0x2b1019,
    accentColor: 0xef4444,
    emissiveColor: 0xff2a55,
    attackDamageLabel: 'Голем Хаоса',
  },
];

// Remote outer dry-land areas across Kronos, flanks, and Ares outskirts
// (all verified far from hub center so players race across the map!)
export const WORLD_BOSS_SPAWN_SPOTS: WorldBossSpawnSpot[] = [
  { id: 'kronos_far_west', label: 'Дальний Запад Кроноса', x: -455, z: -90 },
  { id: 'kronos_far_east', label: 'Восточный Хребет Кроноса', x: 420, z: -120 },
  { id: 'kronos_sw_coast', label: 'Юго-Западный Мыс', x: -395, z: 365 },
  { id: 'kronos_se_coast', label: 'Юго-Восточная Бухта', x: 405, z: 350 },
  { id: 'kronos_south_ridge', label: 'Южные Скалы Кроноса', x: -40, z: 465 },
  { id: 'kronos_nw_cliff', label: 'Северо-Западный Утёс', x: -410, z: -420 },
  { id: 'kronos_ne_cliff', label: 'Северо-Восточное Плато', x: 410, z: -430 },
  { id: 'ares_east_outskirt', label: 'Восточная Окраина Ареса', x: 355, z: -2680 },
  { id: 'ares_west_outskirt', label: 'Западная Окраина Ареса', x: -365, z: -2710 },
  { id: 'ares_north_waste', label: 'Северная Пустошь Ареса', x: 25, z: -3080 },
];

export const WORLD_BOSS_REWARDS: WorldBossRewardBundle[] = [
  {
    rings: 350,
    score: 14000,
    hat: 'horns',
    hatLabel: 'Рога Хаоса',
    shoeStyle: 'gold',
    shoeLabel: 'Золотые Чемпионские',
    summary: '+350 колец · +14 000 очков · Рога Хаоса + Золотые ботинки',
  },
  {
    rings: 300,
    score: 12000,
    backGear: 'twin_blades',
    backGearLabel: 'Энерго-Клинки',
    shoeStyle: 'flame',
    shoeLabel: 'Огненные Форсаж',
    summary: '+300 колец · +12 000 очков · Энерго-Клинки + Огненные ботинки',
  },
  {
    rings: 400,
    score: 16000,
    hat: 'crown',
    hatLabel: 'Корона Хаоса',
    backGear: 'chaos_cape',
    backGearLabel: 'Плащ Хаоса',
    summary: '+400 колец · +16 000 очков · Корона Хаоса + Плащ Хаоса',
  },
  {
    rings: 320,
    score: 13000,
    hat: 'aura_crown',
    hatLabel: 'Звёздная Тиара',
    shoeStyle: 'cyber',
    shoeLabel: 'Кибер-Неон',
    summary: '+320 колец · +13 000 очков · Звёздная Тиара + Кибер-ботинки',
  },
  {
    rings: 450,
    score: 18000,
    backGear: 'emerald_ring',
    backGearLabel: 'Кольцо Изумрудов',
    shoeStyle: 'royal',
    shoeLabel: 'Королевские',
    summary: '+450 колец · +18 000 очков · Кольцо Изумрудов + Королевские ботинки',
  },
];

export function getBossArchetype(id: WorldBossArchetypeId): WorldBossArchetype {
  return WORLD_BOSS_ARCHETYPES.find((a) => a.id === id) ?? WORLD_BOSS_ARCHETYPES[0];
}

export interface WorldBossRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  coreMesh: THREE.Mesh;
  haloMesh: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  wingsGroup: THREE.Group;
  laserMesh: THREE.Mesh;
  telegraphRing: THREE.Mesh;
  beaconBeam: THREE.Mesh;
  hitMats: THREE.MeshStandardMaterial[];
  baseColors: number[];
}

export function buildWorldBossModel(archetype: WorldBossArchetype): WorldBossRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const armorMat = new THREE.MeshStandardMaterial({
    color: archetype.bodyColor,
    roughness: 0.36,
    metalness: 0.72,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: archetype.accentColor,
    emissive: archetype.accentColor,
    emissiveIntensity: 0.45,
    roughness: 0.25,
    metalness: 0.84,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: archetype.emissiveColor,
    emissive: archetype.emissiveColor,
    emissiveIntensity: 1.55,
    roughness: 0.12,
    metalness: 0.25,
  });

  const hitMats = [armorMat, trimMat];
  const baseColors = [archetype.bodyColor, archetype.accentColor];

  // Articulated Colossal Legs (hip pivots at y = 8.6 so boss strides visibly while roaming)
  const legGeo = new THREE.CylinderGeometry(1.5, 2.2, 8.2, 8);
  const footGeo = new THREE.BoxGeometry(3.8, 1.8, 5.2);
  const buildBossLeg = (side: -1 | 1): THREE.Group => {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 3.2, 8.6, 0);
    const leg = new THREE.Mesh(legGeo, armorMat);
    leg.position.set(0, -4.2, 0);
    leg.castShadow = true;
    const kneeGlow = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.2, 2.8), glowMat);
    kneeGlow.position.set(0, -3.5, 1.3);
    const foot = new THREE.Mesh(footGeo, trimMat);
    foot.position.set(0, -7.7, 0.8);
    foot.castShadow = true;
    legPivot.add(leg, kneeGlow, foot);
    return legPivot;
  };
  const leftLeg = buildBossLeg(-1);
  const rightLeg = buildBossLeg(1);
  bodyGroup.add(leftLeg, rightLeg);

  // Pelvis / Waist core
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 3.1, 3.4, 8), armorMat);
  pelvis.position.set(0, 8.8, 0);
  bodyGroup.add(pelvis);

  // Massive Chest Torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 4.0, 9.2, 8), armorMat);
  torso.position.set(0, 14.6, 0);
  torso.castShadow = true;
  bodyGroup.add(torso);

  // Chest armor ribs
  const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(9.2, 5.8, 3.8), trimMat);
  chestPlate.position.set(0, 15.2, 3.1);
  bodyGroup.add(chestPlate);

  // Radiant Reactor Core
  const coreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(2.45, 1), glowMat);
  coreMesh.position.set(0, 15.2, 5.2);
  bodyGroup.add(coreMesh);

  // Head + horned crest
  const head = new THREE.Mesh(new THREE.DodecahedronGeometry(3.0, 0), armorMat);
  head.position.set(0, 21.8, 0.6);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.95, 2.2), glowMat);
  visor.position.set(0, 22.0, 2.4);
  bodyGroup.add(head, visor);

  [-1, 1].forEach((side) => {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.95, 5.6, 6), trimMat);
    horn.position.set(side * 2.5, 24.4, -0.2);
    horn.rotation.z = side * -0.45;
    horn.rotation.x = -0.2;
    bodyGroup.add(horn);
  });

  // Articulated Colossal Arms
  const buildArm = (side: -1 | 1): THREE.Group => {
    const arm = new THREE.Group();
    arm.position.set(side * 7.4, 17.5, 0);
    const pauldron = new THREE.Mesh(new THREE.DodecahedronGeometry(3.2, 0), trimMat);
    pauldron.position.set(side * 0.6, 0.8, 0);
    const upper = new THREE.Mesh(new THREE.BoxGeometry(2.8, 7.6, 2.8), armorMat);
    upper.position.set(side * 0.8, -3.8, 0.4);
    const fist = new THREE.Mesh(new THREE.DodecahedronGeometry(3.0, 0), armorMat);
    fist.position.set(side * 0.9, -9.2, 1.4);
    const knuckleGlow = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.2, 2.6), glowMat);
    knuckleGlow.position.set(side * 0.9, -9.2, 3.0);
    arm.add(pauldron, upper, fist, knuckleGlow);
    return arm;
  };
  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);
  bodyGroup.add(leftArm, rightArm);

  // Back Wings / Pylons (bigger on Leviathan & Behemoth)
  const wingsGroup = new THREE.Group();
  wingsGroup.position.set(0, 17.2, -3.8);
  const wingScale = archetype.id === 'neon_leviathan' ? 1.35 : archetype.id === 'chaos_behemoth' ? 1.15 : 0.95;
  [-1, 1].forEach((side) => {
    const blade1 = new THREE.Mesh(new THREE.BoxGeometry(10.5 * wingScale, 1.6, 0.8), trimMat);
    blade1.position.set(side * (6.2 * wingScale), 2.8, -1.2);
    blade1.rotation.z = side * 0.42;
    const blade2 = new THREE.Mesh(new THREE.BoxGeometry(8.2 * wingScale, 1.2, 0.6), glowMat);
    blade2.position.set(side * (5.2 * wingScale), -0.4, -1.6);
    blade2.rotation.z = side * 0.16;
    wingsGroup.add(blade1, blade2);
  });
  bodyGroup.add(wingsGroup);

  // Spinning Celestial Halo behind shoulders
  const haloMesh = new THREE.Group();
  haloMesh.position.set(0, 18.8, -3.2);
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(9.6, 0.52, 8, 36), trimMat);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(11.4, 0.28, 6, 32), glowMat);
  haloMesh.add(ring1, ring2);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), glowMat);
    gem.position.set(Math.cos(a) * 11.4, Math.sin(a) * 11.4, 0);
    haloMesh.add(gem);
  }
  bodyGroup.add(haloMesh);

  // Sweeping Laser Beam (child of bodyGroup, hidden until active)
  const laserGeo = new THREE.CylinderGeometry(1.35, 2.2, 62, 10, 1, true);
  laserGeo.rotateX(Math.PI / 2);
  laserGeo.translate(0, 0, 31);
  const laserMesh = new THREE.Mesh(
    laserGeo,
    new THREE.MeshBasicMaterial({
      color: archetype.emissiveColor,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  laserMesh.position.set(0, 12.2, 4.0);
  laserMesh.visible = false;
  bodyGroup.add(laserMesh);

  // Ground Danger Telegraph Ring (expands before shockwave stomp!)
  const telegraphRing = new THREE.Mesh(
    new THREE.RingGeometry(2.0, 29.0, 48),
    new THREE.MeshBasicMaterial({
      color: 0xff2244,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  telegraphRing.rotation.x = -Math.PI / 2;
  telegraphRing.position.set(0, 0.45, 0);
  root.add(telegraphRing);

  // Tall Sky Beacon Column so players can spot the roaming boss from anywhere across the map!
  const beaconBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(1.4, 3.8, 320, 12, 1, true),
    new THREE.MeshBasicMaterial({
      color: archetype.emissiveColor,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  beaconBeam.position.set(0, 160, 0);
  root.add(beaconBeam);

  return {
    root,
    bodyGroup,
    coreMesh,
    haloMesh,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    wingsGroup,
    laserMesh,
    telegraphRing,
    beaconBeam,
    hitMats,
    baseColors,
  };
}
