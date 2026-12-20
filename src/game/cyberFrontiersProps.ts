import * as THREE from 'three';

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export interface SkyMegastructureOptions {
  blockColor: number;
  blockEmissive: number;
  ribbonColor: number;
  ribbonEmissive: number;
  lengthZ: number;
  compactMode: boolean;
  seed?: number;
  sideBias?: 'both' | 'negXOnly';
}

/**
 * Adds Sonic Frontiers signature sky-filling distant cyber monoliths and
 * sweeping aerial highway ribbons using batched InstancedMeshes (minimal draw calls).
 */
export function addFrontiersSkyMegastructures(
  group: THREE.Group,
  opts: SkyMegastructureOptions
): void {
  const rand = seededRand(opts.seed ?? 1337);
  const blockCount = opts.compactMode ? 70 : 140;
  const ribbonCount = opts.compactMode ? 24 : 46;
  const negOnly = opts.sideBias === 'negXOnly';

  const blockGeo = new THREE.BoxGeometry(1, 1, 1);
  const blockMat = new THREE.MeshBasicMaterial({
    color: opts.blockColor,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const blocks = new THREE.InstancedMesh(blockGeo, blockMat, blockCount);
  blocks.frustumCulled = false;

  const dummy = new THREE.Object3D();
  const c = new THREE.Color();
  const baseC = new THREE.Color(opts.blockColor);
  const emiC = new THREE.Color(opts.blockEmissive);

  for (let i = 0; i < blockCount; i++) {
    const side = negOnly ? -1 : rand() > 0.5 ? 1 : -1;
    const distX = negOnly ? 75 + rand() * 340 : 95 + rand() * 380;
    const x = side * distX;
    const y = -60 + rand() * 260;
    const z = 80 - rand() * (opts.lengthZ + 320);

    const tallTower = rand() > 0.55;
    const sx = tallTower ? 10 + rand() * 22 : 24 + rand() * 75;
    const sy = tallTower ? 90 + rand() * 180 : 10 + rand() * 38;
    const sz = 8 + rand() * 28;

    dummy.position.set(x, y, z);
    dummy.rotation.set(0, rand() > 0.7 ? Math.PI * 0.25 : 0, (rand() - 0.5) * 0.08);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    blocks.setMatrixAt(i, dummy.matrix);

    c.copy(baseC).lerp(emiC, rand() * 0.55);
    blocks.setColorAt(i, c);
  }
  blocks.instanceMatrix.needsUpdate = true;
  if (blocks.instanceColor) blocks.instanceColor.needsUpdate = true;
  group.add(blocks);

  // Diagonal sweeping aerial highway ribbons framing the horizon sky
  const ribbonGeo = new THREE.BoxGeometry(1, 1, 1);
  const ribbonMat = new THREE.MeshBasicMaterial({
    color: opts.ribbonColor,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
  });
  const ribbons = new THREE.InstancedMesh(ribbonGeo, ribbonMat, ribbonCount);
  ribbons.frustumCulled = false;
  const rBase = new THREE.Color(opts.ribbonColor);
  const rEmi = new THREE.Color(opts.ribbonEmissive);

  for (let i = 0; i < ribbonCount; i++) {
    const side = negOnly ? -1 : rand() > 0.5 ? 1 : -1;
    const x = negOnly ? -85 - rand() * 220 : side * (65 + rand() * 220);
    const y = 35 + rand() * 150;
    const z = 40 - rand() * (opts.lengthZ + 220);
    const len = 130 + rand() * 210;

    dummy.position.set(x, y, z);
    dummy.rotation.set(
      (rand() - 0.5) * 0.42,
      (rand() - 0.5) * 0.55,
      (rand() - 0.5) * 0.28
    );
    dummy.scale.set(4.5 + rand() * 5.5, 1.4 + rand() * 2.4, len);
    dummy.updateMatrix();
    ribbons.setMatrixAt(i, dummy.matrix);

    c.copy(rBase).lerp(rEmi, rand() * 0.4);
    ribbons.setColorAt(i, c);
  }
  ribbons.instanceMatrix.needsUpdate = true;
  if (ribbons.instanceColor) ribbons.instanceColor.needsUpdate = true;
  group.add(ribbons);
}

/**
 * Sonic Frontiers Green Hill (1-1) rich scenery:
 * - Warm amber/orange checkerboard layered rock cliffs with thick grass overhangs
 * - Floating sky islands topped with curved palm trees
 * - Vibrant pink/red flowers and lush tropical bushes via InstancedMesh
 * - Sweeping distant checkerboard loops overhead
 */
export function addFrontiersGreenHillScenery(
  group: THREE.Group,
  checkerTex: THREE.Texture,
  compactMode: boolean
): void {
  const rand = seededRand(101);
  const cliffMat = new THREE.MeshStandardMaterial({
    map: checkerTex,
    roughness: 0.84,
    metalness: 0.04,
  });
  const grassCapMat = new THREE.MeshStandardMaterial({
    color: 0x3ec946,
    roughness: 0.72,
    metalness: 0.02,
  });
  const grassFringeMat = new THREE.MeshStandardMaterial({
    color: 0x249e33,
    roughness: 0.8,
  });
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x8f562b, roughness: 0.88 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.62, side: THREE.DoubleSide });

  const buildDetailedPalm = (parent: THREE.Object3D, px: number, py: number, pz: number, sc: number, bendDir: number) => {
    const p = new THREE.Group();
    p.position.set(px, py, pz);
    p.scale.setScalar(sc);
    for (let s = 0; s < 4; s++) {
      const seg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42 - s * 0.04, 0.52 - s * 0.04, 2.2, 7),
        trunkMat
      );
      seg.position.set(bendDir * s * s * 0.22, 1.0 + s * 2.0, 0);
      seg.rotation.z = -bendDir * s * 0.09;
      p.add(seg);
    }
    const crown = new THREE.Group();
    crown.position.set(bendDir * 1.9, 8.2, 0);
    for (let f = 0; f < 7; f++) {
      const a = (f / 7) * Math.PI * 2;
      const frond = new THREE.Mesh(new THREE.ConeGeometry(0.95, 5.2, 4), leafMat);
      frond.scale.set(1.0, 1.0, 0.28);
      frond.position.set(Math.cos(a) * 1.9, -0.45, Math.sin(a) * 1.9);
      frond.rotation.z = -Math.PI * 0.44;
      frond.rotation.y = -a;
      crown.add(frond);
    }
    p.add(crown);
    parent.add(p);
  };

  // Multi-tiered layered checkerboard cliffs with thick rounded grass caps along valley flanks
  const cliffCount = compactMode ? 22 : 34;
  for (let i = 0; i < cliffCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = -18 - i * (1350 / cliffCount);
    const baseDist = 36 + rand() * 34;
    const x = side * baseDist;
    const h = 22 + rand() * 34;
    const w = 18 + rand() * 18;
    const d = 16 + rand() * 18;

    const cliffGroup = new THREE.Group();
    cliffGroup.position.set(x, -10, z);

    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), cliffMat);
    body.position.y = h * 0.5;
    cliffGroup.add(body);

    // Overhanging emerald grass cap + darker leaf fringe lip
    const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 2.6, 3.2, d + 2.6), grassCapMat);
    cap.position.y = h + 1.1;
    const fringe = new THREE.Mesh(new THREE.BoxGeometry(w + 2.0, 1.6, d + 2.0), grassFringeMat);
    fringe.position.y = h - 0.6;
    cliffGroup.add(cap, fringe);

    // Secondary stepped terrace ledge
    const stepW = w * 0.58;
    const stepH = h * 0.52;
    const step = new THREE.Mesh(new THREE.BoxGeometry(stepW, stepH, d * 0.72), cliffMat);
    step.position.set(-side * (w * 0.36), stepH * 0.5, d * 0.14);
    const stepCap = new THREE.Mesh(new THREE.BoxGeometry(stepW + 1.8, 2.2, d * 0.72 + 1.8), grassCapMat);
    stepCap.position.set(-side * (w * 0.36), stepH + 0.8, d * 0.14);
    cliffGroup.add(step, stepCap);

    if (rand() > 0.35) {
      buildDetailedPalm(cliffGroup, 0, h + 2.4, 0, 1.05 + rand() * 0.45, -side);
    }

    group.add(cliffGroup);
  }

  // Iconic floating checkerboard sky islands with palm trees (exact Frontiers Green Hill look)
  const islandCount = compactMode ? 9 : 16;
  for (let i = 0; i < islandCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = -90 - i * (1220 / islandCount);
    const x = side * (50 + rand() * 58);
    const y = 34 + rand() * 44;
    const r = 7 + rand() * 6;

    const isl = new THREE.Group();
    isl.position.set(x, y, z);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.48, r * 1.15, 7), cliffMat);
    const topCap = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.12, r * 1.02, 2.6, 8), grassCapMat);
    topCap.position.y = r * 0.62;
    isl.add(base, topCap);
    buildDetailedPalm(isl, 0, r * 0.75, 0, 0.9 + rand() * 0.35, -side);
    group.add(isl);
  }

  // Sweeping distant checkerboard vertical loops & arched tracks across the horizon
  const loopMat = new THREE.MeshStandardMaterial({
    map: checkerTex,
    roughness: 0.7,
  });
  for (let i = 0; i < (compactMode ? 4 : 7); i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const loop = new THREE.Mesh(new THREE.TorusGeometry(26 + (i % 3) * 10, 2.8, 10, 32), loopMat);
    loop.position.set(side * (92 + (i % 2) * 32), 20 + (i % 3) * 14, -180 - i * 185);
    loop.rotation.y = side * 0.32;
    group.add(loop);
  }

  // Vibrant tropical bushes & pink/red flowers lining the running flanks (InstancedMesh!)
  const bushCount = compactMode ? 60 : 120;
  const flowerCount = compactMode ? 70 : 140;
  const bushGeo = new THREE.DodecahedronGeometry(1.5, 1);
  const bushMat = new THREE.MeshStandardMaterial({ color: 0x22a63a, roughness: 0.78 });
  const bushes = new THREE.InstancedMesh(bushGeo, bushMat, bushCount);
  const flowerGeo = new THREE.OctahedronGeometry(0.65, 0);
  const flowerMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, emissive: 0xdb2777, emissiveIntensity: 0.25, roughness: 0.5 });
  const flowers = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount);

  const dummy = new THREE.Object3D();
  const fc = new THREE.Color();
  for (let i = 0; i < bushCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = -12 - rand() * 1300;
    const x = side * (16.5 + rand() * 10);
    // Estimate rough deck height band
    const y = z > -90 ? 0.4 : z > -270 ? 10.2 : z > -590 ? 4.4 : z > -930 ? 15.0 : 12.0;
    dummy.position.set(x, y + 0.5, z);
    const s = 0.75 + rand() * 0.9;
    dummy.scale.set(s * 1.2, s * 0.8, s);
    dummy.rotation.set(0, rand() * Math.PI, 0);
    dummy.updateMatrix();
    bushes.setMatrixAt(i, dummy.matrix);
  }
  bushes.instanceMatrix.needsUpdate = true;
  group.add(bushes);

  const palette = [0xf472b6, 0xef4444, 0xfacc15, 0xc084fc];
  for (let i = 0; i < flowerCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = -10 - rand() * 1310;
    const x = side * (13.8 + rand() * 11);
    const y = z > -90 ? 0.6 : z > -270 ? 10.6 : z > -590 ? 4.8 : z > -930 ? 15.4 : 12.4;
    dummy.position.set(x, y + 0.8, z);
    dummy.scale.setScalar(0.8 + rand() * 0.6);
    dummy.rotation.set(rand(), rand() * Math.PI, 0);
    dummy.updateMatrix();
    flowers.setMatrixAt(i, dummy.matrix);
    fc.setHex(palette[i % palette.length]);
    flowers.setColorAt(i, fc);
  }
  flowers.instanceMatrix.needsUpdate = true;
  if (flowers.instanceColor) flowers.instanceColor.needsUpdate = true;
  group.add(flowers);

  // Golden hazy sky megastructure behind everything
  addFrontiersSkyMegastructures(group, {
    blockColor: 0xfde2b8,
    blockEmissive: 0xf6b974,
    ribbonColor: 0xffe4b5,
    ribbonEmissive: 0xf59e0b,
    lengthZ: 1450,
    compactMode,
    seed: 111,
  });
}

/**
 * Sonic Frontiers Sky Sanctuary (1-4, 2D side-scroll) golden-hour ruin facades:
 * - Monumental carved arched stone citadels strictly at X < -14 (never blocks +X 2D camera!)
 * - Glowing violet-purple vertical energy strips on stone walls (exact Screenshot 1 motif)
 * - Palm trees in carved stone planters along the background terrace
 */
export function addFrontiersSkySanctuaryScenery(
  group: THREE.Group,
  compactMode: boolean
): void {
  const rand = seededRand(404);
  const warmStoneMat = new THREE.MeshStandardMaterial({
    color: 0xd6c3a5,
    roughness: 0.78,
    metalness: 0.08,
  });
  const darkRecessMat = new THREE.MeshStandardMaterial({
    color: 0x6f5b43,
    roughness: 0.88,
  });
  const violetStripMat = new THREE.MeshBasicMaterial({
    color: 0xc084fc,
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.34,
    metalness: 0.72,
  });
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x2f855a,
    roughness: 0.7,
    side: THREE.DoubleSide,
  });
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x7c4a21, roughness: 0.88 });

  const buildingCount = compactMode ? 12 : 20;
  for (let i = 0; i < buildingCount; i++) {
    const bz = -30 - i * (1260 / buildingCount);
    const bx = -30 - (i % 3) * 18;
    const by = -20 + (i % 3) * 10;
    const w = 18 + (i % 2) * 8;
    const h = 58 + (i % 4) * 18;
    const d = 26 + (i % 3) * 12;

    const tower = new THREE.Group();
    tower.position.set(bx, by, bz);

    const mainWall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), warmStoneMat);
    mainWall.position.y = h * 0.5;
    tower.add(mainWall);

    // Recessed gothic/classical arch niches facing the camera (+X)
    const archRows = 2;
    const archCols = 3;
    for (let r = 0; r < archRows; r++) {
      for (let cIdx = 0; cIdx < archCols; cIdx++) {
        const az = -d * 0.32 + cIdx * (d * 0.32);
        const ay = 18 + r * 20;
        const niche = new THREE.Mesh(new THREE.BoxGeometry(1.4, 12, 4.2), darkRecessMat);
        niche.position.set(w * 0.5 - 0.1, ay, az);
        tower.add(niche);
      }
    }

    // Corner turret spires + gold crown ledge
    [-d * 0.48, d * 0.48].forEach((cz) => {
      const turret = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.7, h + 14, 8), warmStoneMat);
      turret.position.set(w * 0.36, (h + 14) * 0.5, cz);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(3.1, 6.5, 8), goldTrimMat);
      cap.position.set(w * 0.36, h + 17.2, cz);
      tower.add(turret, cap);
    });

    const cornice = new THREE.Mesh(new THREE.BoxGeometry(w + 2.4, 2.8, d + 2.4), goldTrimMat);
    cornice.position.y = h + 0.6;
    tower.add(cornice);

    // Signature glowing vertical violet light strip (from Screenshot 1!)
    if (i % 2 === 0) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.65, 22, 0.9), violetStripMat);
      strip.position.set(w * 0.5 + 0.45, h * 0.62, 0);
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.9, 9.5), violetStripMat);
      topBar.position.set(w * 0.5 + 0.45, h * 0.62 + 11, -4.3);
      tower.add(strip, topBar);
    }

    // Stone planter with palm tree in front of building (-X side only)
    if (rand() > 0.3) {
      const planter = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.2, 3.2, 8), warmStoneMat);
      planter.position.set(w * 0.5 + 4.8, 12 + (i % 2) * 8, (rand() - 0.5) * 10);
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 8.5, 6), trunkMat);
      tr.position.y = 5.4;
      planter.add(tr);
      for (let f = 0; f < 5; f++) {
        const a = (f / 5) * Math.PI * 2;
        const fr = new THREE.Mesh(new THREE.ConeGeometry(0.9, 4.6, 4), leafMat);
        fr.scale.set(1, 1, 0.28);
        fr.position.set(Math.cos(a) * 1.8, 9.2, Math.sin(a) * 1.8);
        fr.rotation.z = -Math.PI * 0.42;
        fr.rotation.y = -a;
        planter.add(fr);
      }
      tower.add(planter);
    }

    group.add(tower);
  }

  // Radiant golden-amber cyber city sky behind the ruins (strictly -X so camera stays clear!)
  addFrontiersSkyMegastructures(group, {
    blockColor: 0xffd584,
    blockEmissive: 0xf59e0b,
    ribbonColor: 0xfff1c1,
    ribbonEmissive: 0xfb923c,
    lengthZ: 1400,
    compactMode,
    seed: 444,
    sideBias: 'negXOnly',
  });
}

/**
 * Sonic Frontiers Eternal Highway (1-3) sunlit ivory-marble monumentality:
 * - Colossal fluted cylindrical columns flanking the highway
 * - Giant diagonal slanted marble mega-pillars sweeping across the sky (Screenshot 2!)
 * - Distant domed classical rotunda ruins
 * - Round stone planters with lush arched palm trees
 */
export function addFrontiersEternalHighwayScenery(
  group: THREE.Group,
  compactMode: boolean
): void {
  const marbleMat = new THREE.MeshStandardMaterial({
    color: 0xe6edf2,
    roughness: 0.42,
    metalness: 0.14,
  });
  const marbleDarkMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.56,
    metalness: 0.2,
  });
  const cyanStripMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x1e8e4c,
    roughness: 0.65,
    side: THREE.DoubleSide,
  });
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x7c4a21, roughness: 0.88 });

  // Colossal fluted marble columns along both sides
  const colPairs = compactMode ? 10 : 16;
  for (let i = 0; i < colPairs; i++) {
    const z = -45 - i * (1420 / colPairs);
    [-1, 1].forEach((side) => {
      const colGroup = new THREE.Group();
      colGroup.position.set(side * (32 + (i % 2) * 14), -24, z);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 6.2, 130, 12), marbleMat);
      shaft.position.y = 65;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 6.8, 4.5, 12), marbleDarkMat);
      band.position.y = 32;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(15, 5, 15), marbleMat);
      cap.position.y = 132;
      colGroup.add(shaft, band, cap);
      group.add(colGroup);
    });
  }

  // Iconic giant diagonal slanted mega-pillars arching dramatically across the sky!
  const slantCount = compactMode ? 4 : 7;
  for (let i = 0; i < slantCount; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const z = -150 - i * 195;
    const mega = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 7.6, 175, 12), marbleMat);
    mega.position.set(side * 16, 48, z);
    mega.rotation.z = side * 0.68;
    const strip = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.2, 2.2, 12), cyanStripMat);
    strip.position.copy(mega.position);
    strip.rotation.copy(mega.rotation);
    group.add(mega, strip);
  }

  // Distant domed classical rotunda monuments framing the horizon
  for (let i = 0; i < (compactMode ? 3 : 5); i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = -260 - i * 280;
    const rot = new THREE.Group();
    rot.position.set(side * 86, -8, z);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(20, 22, 34, 16), marbleMat);
    base.position.y = 17;
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(19, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
      marbleDarkMat
    );
    dome.position.y = 34;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(20.6, 1.1, 8, 24), cyanStripMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 33.5;
    rot.add(base, dome, ring);
    group.add(rot);
  }

  // Lush palm trees in round marble planters flanking the start & mid highway
  const planterZ = [-22, -76, -180, -340, -520, -760, -1080, -1340];
  planterZ.forEach((pz, idx) => {
    const side = idx % 2 === 0 ? -1 : 1;
    const pl = new THREE.Group();
    pl.position.set(side * 16.5, pz > -200 ? 0.2 : pz > -600 ? 10 : 12, pz);
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.2, 1.8, 10), marbleDarkMat);
    pot.position.y = 0.9;
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 7.8, 7), trunkMat);
    tr.position.y = 5.2;
    pl.add(pot, tr);
    for (let f = 0; f < 6; f++) {
      const a = (f / 6) * Math.PI * 2;
      const fr = new THREE.Mesh(new THREE.ConeGeometry(0.95, 4.8, 4), leafMat);
      fr.scale.set(1, 1, 0.28);
      fr.position.set(Math.cos(a) * 1.9, 8.8, Math.sin(a) * 1.9);
      fr.rotation.z = -Math.PI * 0.42;
      fr.rotation.y = -a;
      pl.add(fr);
    }
    group.add(pl);
  });

  // Bright sunlit azure sky megastructure behind the highway
  addFrontiersSkyMegastructures(group, {
    blockColor: 0xcbe8f6,
    blockEmissive: 0x7dd3fc,
    ribbonColor: 0xf1f5f9,
    ribbonEmissive: 0x38bdf8,
    lengthZ: 1550,
    compactMode,
    seed: 333,
  });
}
