import * as THREE from 'three';
import { ProceduralTextures } from './shaders';
import { CharacterCustomization, PlayableCharacterId } from './types';

export interface QuillPart {
  mesh: THREE.Mesh;
  baseRotX: number;
  baseRotY: number;
  baseRotZ: number;
}

export interface HeroRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  quills: QuillPart[];
  leftEar: THREE.Group;
  rightEar: THREE.Group;
  leftIris: THREE.Object3D;
  rightIris: THREE.Object3D;
  leftEyelid: THREE.Group;
  rightEyelid: THREE.Group;
  leftBrow: THREE.Mesh;
  rightBrow: THREE.Mesh;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftForearm: THREE.Group;
  rightForearm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftShin: THREE.Group;
  rightShin: THREE.Group;
  leftShoe: THREE.Group;
  rightShoe: THREE.Group;
  spinBall: THREE.Group;
  boostCone: THREE.Mesh;
  boostConeOuter: THREE.Mesh;
  machRing: THREE.Mesh;
  furMat: THREE.MeshPhysicalMaterial;
  eyeMat: THREE.MeshPhysicalMaterial;
  auraLight: THREE.PointLight;
  twinTails?: THREE.Group;
  runeRings?: THREE.Mesh[];
  sageOrbs?: THREE.Group[];
  abilityShieldMesh?: THREE.Mesh;
  parryRingMesh?: THREE.Mesh;
  jetFlames?: THREE.Mesh[];
  customAuraHex?: number;
  setSuperMode: (active: boolean) => void;
}

function makeCurvedQuillGeometry(radius: number, length: number, curveDrop: number): THREE.BufferGeometry {
  const geom = new THREE.ConeGeometry(radius, length, 16, 10);
  geom.translate(0, length * 0.44, 0);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = THREE.MathUtils.clamp(y / length, 0, 1);
    // Gentle organic droop & pinch along quill length
    const bulge = Math.sin(t * Math.PI) * 0.14 + 1.0;
    pos.setX(i, x * (t < 0.7 ? bulge : 1.0));
    pos.setZ(i, z * (t < 0.7 ? bulge : 1.0) - t * t * curveDrop);
  }
  geom.computeVertexNormals();
  return geom;
}

export function createHeroModel(textures: ProceduralTextures): HeroRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  bodyGroup.position.y = 1.03;
  root.add(bodyGroup);

  const furMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: textures.sonicFurAlbedo,
    normalMap: textures.sonicFurNormal,
    normalScale: new THREE.Vector2(0.82, 0.82),
    roughness: 0.56,
    metalness: 0.04,
    sheen: 1.0,
    sheenRoughness: 0.42,
    sheenColor: new THREE.Color(0x3b9eff),
  });

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.sonicSkinAlbedo,
    roughness: 0.62,
    metalness: 0.01,
  });

  const gloveMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: textures.sonicGloveAlbedo,
    roughness: 0.44,
    metalness: 0.03,
    sheen: 0.45,
    sheenRoughness: 0.6,
    sheenColor: new THREE.Color(0xe2e8f0),
  });

  const shoeMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: textures.sonicShoeAlbedo,
    roughness: 0.28,
    metalness: 0.12,
    clearcoat: 0.48,
    clearcoatRoughness: 0.22,
  });

  const soleMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.82,
    metalness: 0.15,
  });

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.2,
    metalness: 0.92,
  });

  const eyeMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: textures.sonicIrisMap,
    emissive: 0x059669,
    emissiveIntensity: 0.04,
    roughness: 0.06,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });

  // Sculpted Athletic Torso (slightly tapered waist)
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.4, 12, 20), furMat);
  torso.scale.set(1.02, 1.0, 0.92);
  torso.castShadow = true;
  bodyGroup.add(torso);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.245, 20, 20), skinMat);
  belly.scale.set(0.86, 1.18, 0.54);
  belly.position.set(0, -0.02, 0.155);
  bodyGroup.add(belly);

  // Classic Tail
  const tailGeo = makeCurvedQuillGeometry(0.08, 0.34, 0.08);
  const tail = new THREE.Mesh(tailGeo, furMat);
  tail.position.set(0, -0.22, -0.22);
  tail.rotation.set(-1.35, 0, 0);
  bodyGroup.add(tail);

  // Back Dorsal Spines (attached to torso)
  const backTopQuill = new THREE.Mesh(makeCurvedQuillGeometry(0.135, 0.56, 0.14), furMat);
  backTopQuill.position.set(0, 0.08, -0.21);
  backTopQuill.rotation.set(-1.45, 0, 0);
  backTopQuill.castShadow = true;
  bodyGroup.add(backTopQuill);

  const backLowQuill = new THREE.Mesh(makeCurvedQuillGeometry(0.11, 0.44, 0.11), furMat);
  backLowQuill.position.set(0, -0.14, -0.22);
  backLowQuill.rotation.set(-1.72, 0, 0);
  backLowQuill.castShadow = true;
  bodyGroup.add(backLowQuill);

  // Head Group (authentic larger hero proportions)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.62, 0.04);
  bodyGroup.add(headGroup);

  const headSphere = new THREE.Mesh(new THREE.SphereGeometry(0.45, 28, 28), furMat);
  headSphere.scale.set(1.02, 0.98, 1.04);
  headSphere.castShadow = true;
  headGroup.add(headSphere);

  // Conjoined Sonic Frontiers Eye Mask (Soft Sclera + Large Expressive Spherical-Cap Irises, zero creepy dark rings)
  const scleraMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fbff,
    roughness: 0.14,
    clearcoat: 0.65,
    clearcoatRoughness: 0.08,
  });

  // Smooth central bridge connecting both eyes cleanly ahead of the head sphere
  const eyeBridge = new THREE.Mesh(new THREE.SphereGeometry(0.125, 22, 18), scleraMat);
  eyeBridge.scale.set(1.02, 1.15, 0.54);
  eyeBridge.position.set(0, 0.056, 0.402);
  headGroup.add(eyeBridge);

  const eyelidMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: textures.sonicFurAlbedo,
    roughness: 0.52,
    sheen: 0.8,
    sheenColor: new THREE.Color(0x4ea8ff),
    side: THREE.DoubleSide,
  });

  // Larger friendly oval iris BufferGeometry (maxAlpha 0.62 -> warm iconic proportions)
  const buildSphericalIrisGeo = (radius: number, maxAlpha: number, rings = 8, segs = 36): THREE.BufferGeometry => {
    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    for (let r = 0; r <= rings; r++) {
      const frac = r / rings;
      const alpha = frac * maxAlpha;
      const sinA = Math.sin(alpha);
      const cosA = Math.cos(alpha);
      for (let a = 0; a <= segs; a++) {
        const angle = (a / segs) * Math.PI * 2;
        const ca = Math.cos(angle);
        const sa = Math.sin(angle);
        const nx = sinA * ca * 0.96;
        const ny = sinA * sa * 1.10;
        const nz = cosA;
        const len = Math.hypot(nx, ny, nz) || 1;
        positions.push((nx / len) * radius, (ny / len) * radius, (nz / len) * radius);
        normals.push(nx / len, ny / len, nz / len);
        uvs.push(0.5 + frac * ca * 0.5, 0.5 + frac * sa * 0.5);
      }
    }
    const stride = segs + 1;
    for (let r = 0; r < rings; r++) {
      for (let a = 0; a < segs; a++) {
        const i0 = r * stride + a;
        const i1 = (r + 1) * stride + a;
        const i2 = (r + 1) * stride + (a + 1);
        const i3 = r * stride + (a + 1);
        indices.push(i0, i1, i2, i0, i2, i3);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    return geo;
  };
  const irisGeo = buildSphericalIrisGeo(0.1515, 0.62);

  // Spherical front-hemisphere eyelid curtain sitting 7mm clear of sclera inside eyeballGroup
  const lidGeo = new THREE.SphereGeometry(0.155, 24, 16, 0.08, Math.PI - 0.16, 0, Math.PI * 0.96);
  lidGeo.translate(0, -0.155, 0);

  const irises: THREE.Group[] = [];
  const eyelids: THREE.Group[] = [];
  const brows: THREE.Mesh[] = [];

  [-0.128, 0.128].forEach((ex, idx) => {
    const eyeballGroup = new THREE.Group();
    eyeballGroup.position.set(ex, 0.066, 0.402);
    eyeballGroup.scale.set(0.92, 1.26, 0.60);
    eyeballGroup.rotation.y = idx === 0 ? -0.09 : 0.09;
    headGroup.add(eyeballGroup);

    // Sculpted glossy sclera cleanly proud of headSphere without harsh dark rings
    const eyeWhite = new THREE.Mesh(new THREE.SphereGeometry(0.148, 30, 24), scleraMat);
    eyeballGroup.add(eyeWhite);

    // Rotatable irisPivot centered at eyeball origin -> pupil ALWAYS glides strictly inside socket!
    const irisPivot = new THREE.Group();
    irisPivot.rotation.y = idx === 0 ? 0.06 : -0.06;
    const irisMesh = new THREE.Mesh(irisGeo, eyeMat);
    irisPivot.add(irisMesh);
    eyeballGroup.add(irisPivot);
    irises.push(irisPivot);

    // Top-anchored spherical eyelid curtain: scale.y = 0.03 (friendly open), 0.18 (focused), 1.02 (blink)
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.155, 0);
    lidPivot.scale.set(1, 0.03, 1);
    const lidCap = new THREE.Mesh(lidGeo, eyelidMat);
    lidPivot.add(lidCap);
    eyeballGroup.add(lidPivot);
    eyelids.push(lidPivot);

    // Gentle Expressive Brow Ridges cleanly framing the upper eyes
    const browSeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.195, 8, 12), furMat);
    browSeg.rotation.z = idx === 0 ? Math.PI / 2 - 0.08 : Math.PI / 2 + 0.08;
    browSeg.rotation.x = 0.14;
    browSeg.position.set(ex * 0.98, 0.258, 0.402);
    headGroup.add(browSeg);
    brows.push(browSeg);
  });

  // Sculpted Muzzle + Peach Cheeks + Shiny Nose + Confident Smirk
  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.25, 22, 22), skinMat);
  muzzle.scale.set(1.26, 0.72, 0.84);
  muzzle.position.set(0, -0.12, 0.345);
  headGroup.add(muzzle);

  [-0.22, 0.22].forEach((cx) => {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 14), skinMat);
    cheek.scale.set(1.0, 0.78, 0.76);
    cheek.position.set(cx, -0.14, 0.295);
    headGroup.add(cheek);
  });

  const nose = new THREE.Mesh(
    new THREE.SphereGeometry(0.062, 16, 16),
    new THREE.MeshStandardMaterial({ color: 0x0b0b10, roughness: 0.14, metalness: 0.4 })
  );
  nose.scale.set(0.95, 0.82, 1.38);
  nose.position.set(0, -0.04, 0.555);
  headGroup.add(nose);

  // Subtle smirk line on side of muzzle
  const smirk = new THREE.Mesh(
    new THREE.TorusGeometry(0.08, 0.008, 6, 14, Math.PI * 0.55),
    new THREE.MeshBasicMaterial({ color: 0x5c3a21 })
  );
  smirk.position.set(0.11, -0.145, 0.475);
  smirk.rotation.set(0.2, 0.35, -Math.PI * 0.8);
  headGroup.add(smirk);

  // Expressive Dual-Layer Ears
  const makeEar = (side: number) => {
    const earPivot = new THREE.Group();
    earPivot.position.set(side * 0.28, 0.38, 0.02);
    earPivot.rotation.z = -side * 0.36;
    earPivot.rotation.x = 0.18;

    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.29, 12), furMat);
    ear.position.y = 0.08;
    ear.castShadow = true;
    earPivot.add(ear);

    const innerEar = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.19, 10), skinMat);
    innerEar.position.set(0, 0.07, 0.048);
    earPivot.add(innerEar);

    headGroup.add(earPivot);
    return earPivot;
  };
  const leftEar = makeEar(-1);
  const rightEar = makeEar(1);

  // 6 Sculpted Curved Aerodynamic Head Quills (Upper, Mid, Lower + Side Cheek Spines)
  const quills: QuillPart[] = [];
  const headQuillSpecs = [
    { pos: [0, 0.26, -0.22], rot: [-0.72, 0, 0], len: 0.88, r: 0.2, curve: 0.24 },
    { pos: [0, 0.03, -0.28], rot: [-1.14, 0, 0], len: 0.86, r: 0.19, curve: 0.22 },
    { pos: [-0.22, 0.13, -0.22], rot: [-0.95, 0.38, 0.24], len: 0.74, r: 0.155, curve: 0.18 },
    { pos: [0.22, 0.13, -0.22], rot: [-0.95, -0.38, -0.24], len: 0.74, r: 0.155, curve: 0.18 },
    { pos: [-0.26, -0.08, -0.18], rot: [-1.25, 0.56, 0.32], len: 0.56, r: 0.13, curve: 0.12 },
    { pos: [0.26, -0.08, -0.18], rot: [-1.25, -0.56, -0.32], len: 0.56, r: 0.13, curve: 0.12 },
  ];
  headQuillSpecs.forEach((q) => {
    const geom = makeCurvedQuillGeometry(q.r, q.len, q.curve);
    const mesh = new THREE.Mesh(geom, furMat);
    mesh.position.set(q.pos[0], q.pos[1], q.pos[2]);
    mesh.rotation.set(q.rot[0], q.rot[1], q.rot[2]);
    mesh.castShadow = true;
    headGroup.add(mesh);
    quills.push({
      mesh,
      baseRotX: q.rot[0],
      baseRotY: q.rot[1],
      baseRotZ: q.rot[2],
    });
  });

  // Two-Segment Articulated Arms (Upper Arm + Elbow Forearm + Cuff + Glove)
  const makeArm = (side: number) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.31, 0.22, 0);

    const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.24, 6, 12), skinMat);
    upperArm.position.set(side * 0.04, -0.13, 0);
    upperArm.rotation.z = side * 0.22;
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    const forearm = new THREE.Group();
    forearm.position.set(side * 0.08, -0.26, 0);
    shoulder.add(forearm);

    const lowerArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.22, 6, 12), skinMat);
    lowerArm.position.set(side * 0.02, -0.12, 0.03);
    lowerArm.rotation.x = -0.22;
    lowerArm.castShadow = true;
    forearm.add(lowerArm);

    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.045, 8, 16), gloveMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.set(side * 0.03, -0.24, 0.05);
    forearm.add(cuff);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.132, 16, 16), gloveMat);
    hand.scale.set(0.95, 1.05, 1.15);
    hand.position.set(side * 0.03, -0.34, 0.08);
    hand.castShadow = true;
    forearm.add(hand);

    return { shoulder, forearm };
  };
  const leftArmParts = makeArm(-1);
  const rightArmParts = makeArm(1);
  bodyGroup.add(leftArmParts.shoulder, rightArmParts.shoulder);

  // Two-Segment Articulated Legs (Thigh + Knee Shin + Sock Cuff + Detailed Speed Shoe)
  const makeLeg = (side: number) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.145, -0.28, 0);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.22, 6, 12), furMat);
    thigh.position.set(0, -0.12, 0);
    thigh.castShadow = true;
    hip.add(thigh);

    const shin = new THREE.Group();
    shin.position.set(0, -0.26, 0);
    hip.add(shin);

    const calf = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.22, 6, 12), furMat);
    calf.position.set(0, -0.12, 0);
    calf.castShadow = true;
    shin.add(calf);

    const sockCuff = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.042, 8, 16), gloveMat);
    sockCuff.rotation.x = Math.PI / 2;
    sockCuff.position.set(0, -0.24, 0);
    shin.add(sockCuff);

    const shoeGroup = new THREE.Group();
    shoeGroup.position.set(0, -0.32, 0.02);
    shin.add(shoeGroup);

    const shoeBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.132, 0.28, 10, 16), shoeMat);
    shoeBody.rotation.x = Math.PI / 2;
    shoeBody.position.set(0, -0.02, 0.09);
    shoeBody.castShadow = true;
    shoeGroup.add(shoeBody);

    const shoeTip = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.18, 12), shoeMat);
    shoeTip.rotation.x = Math.PI / 2 - 0.08;
    shoeTip.position.set(0, -0.01, 0.28);
    shoeGroup.add(shoeTip);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.06, 0.52), soleMat);
    sole.position.set(0, -0.12, 0.1);
    shoeGroup.add(sole);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.275, 0.085, 0.11), gloveMat);
    stripe.position.set(0, 0.0, 0.08);
    shoeGroup.add(stripe);

    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.09, 0.075), goldMat);
    buckle.position.set(side * 0.14, -0.01, 0.07);
    shoeGroup.add(buckle);

    return { hip, shin, shoeGroup };
  };
  const leftLegParts = makeLeg(-1);
  const rightLegParts = makeLeg(1);
  bodyGroup.add(leftLegParts.hip, rightLegParts.hip);

  // Spinball (outer electric energy shell + dual electric rings + inner spiky silhouette)
  const spinBall = new THREE.Group();
  const spinOuterMat = new THREE.MeshStandardMaterial({
    color: 0x00d9ff,
    emissive: 0x0077ff,
    emissiveIntensity: 0.9,
    roughness: 0.2,
    metalness: 0.4,
    transparent: true,
    opacity: 0.58,
  });
  const spinOuter = new THREE.Mesh(new THREE.SphereGeometry(0.62, 22, 22), spinOuterMat);
  const spinCore = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.46, 0),
    furMat
  );
  const spinRingMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const spinRingA = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.032, 8, 28), spinRingMat);
  spinRingA.name = 'spinRingA';
  spinRingA.rotation.x = Math.PI * 0.35;
  const spinRingB = new THREE.Mesh(new THREE.TorusGeometry(0.71, 0.028, 8, 28), spinRingMat);
  spinRingB.name = 'spinRingB';
  spinRingB.rotation.y = Math.PI * 0.42;
  spinBall.add(spinCore, spinOuter, spinRingA, spinRingB);
  spinBall.visible = false;
  bodyGroup.add(spinBall);

  // Supersonic Cyan Boost Shock Cone + Outer Mach Vapor Cone + Mach Shockwave Ring
  const boostConeGeom = new THREE.ConeGeometry(0.95, 2.6, 24, 1, true);
  boostConeGeom.rotateX(Math.PI / 2);
  boostConeGeom.translate(0, 0, -0.32);
  const boostCone = new THREE.Mesh(
    boostConeGeom,
    new THREE.MeshBasicMaterial({
      color: 0x38f2ff,
      transparent: true,
      opacity: 0.36,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  boostCone.visible = false;
  bodyGroup.add(boostCone);

  const boostOuterGeom = new THREE.ConeGeometry(1.48, 3.6, 24, 1, true);
  boostOuterGeom.rotateX(Math.PI / 2);
  boostOuterGeom.translate(0, 0, -0.65);
  const boostConeOuter = new THREE.Mesh(
    boostOuterGeom,
    new THREE.MeshBasicMaterial({
      color: 0x00b4ff,
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  boostConeOuter.visible = false;
  bodyGroup.add(boostConeOuter);

  const machRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.96, 0.06, 10, 32),
    new THREE.MeshBasicMaterial({
      color: 0xb8fbff,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  machRing.position.set(0, 0.05, 0.35);
  machRing.visible = false;
  bodyGroup.add(machRing);

  const auraLight = new THREE.PointLight(0x00c8ff, 0, 10);
  auraLight.position.set(0, 0.3, 0);
  bodyGroup.add(auraLight);

  const abilityShieldMesh = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.14, 1),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.34,
      wireframe: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  abilityShieldMesh.visible = false;
  bodyGroup.add(abilityShieldMesh);

  const parryRingMesh = new THREE.Mesh(
    new THREE.TorusGeometry(1.2, 0.055, 8, 32),
    new THREE.MeshBasicMaterial({
      color: 0x22e8ff,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  parryRingMesh.rotation.x = Math.PI / 2;
  parryRingMesh.visible = false;
  bodyGroup.add(parryRingMesh);

  const setSuperMode = (active: boolean) => {
    if (active) {
      furMat.color.setHex(0xffd23f);
      furMat.emissive.setHex(0x995500);
      furMat.emissiveIntensity = 0.42;
      furMat.sheenColor.setHex(0xfef08a);
      eyeMat.emissive.setHex(0xff1122);
      auraLight.color.setHex(0xffd23f);
      eyelidMat.color.setHex(0xffd23f);
      eyelidMat.emissive.setHex(0x995500);
      eyelidMat.emissiveIntensity = 0.35;
      (boostCone.material as THREE.MeshBasicMaterial).color.setHex(0xffdf6b);
      (boostConeOuter.material as THREE.MeshBasicMaterial).color.setHex(0xffa800);
      (machRing.material as THREE.MeshBasicMaterial).color.setHex(0xfff5b8);
      spinOuterMat.color.setHex(0xffdf6b);
      spinOuterMat.emissive.setHex(0xff9900);
      spinRingMat.color.setHex(0xfef08a);
    } else {
      furMat.color.setHex(0xffffff);
      furMat.emissive.setHex(0x000000);
      furMat.emissiveIntensity = 0;
      furMat.sheenColor.setHex(0x4ea8ff);
      eyeMat.emissive.setHex(0x059669);
      auraLight.color.setHex(0x00c8ff);
      eyelidMat.color.setHex(0xffffff);
      eyelidMat.emissive.setHex(0x000000);
      eyelidMat.emissiveIntensity = 0;
      (boostCone.material as THREE.MeshBasicMaterial).color.setHex(0x38f2ff);
      (boostConeOuter.material as THREE.MeshBasicMaterial).color.setHex(0x00b4ff);
      (machRing.material as THREE.MeshBasicMaterial).color.setHex(0xb8fbff);
      spinOuterMat.color.setHex(0x00d9ff);
      spinOuterMat.emissive.setHex(0x0077ff);
      spinRingMat.color.setHex(0x38bdf8);
    }
  };

  return {
    root,
    bodyGroup,
    headGroup,
    quills,
    leftEar,
    rightEar,
    leftIris: irises[0],
    rightIris: irises[1],
    leftEyelid: eyelids[0],
    rightEyelid: eyelids[1],
    leftBrow: brows[0],
    rightBrow: brows[1],
    leftArm: leftArmParts.shoulder,
    rightArm: rightArmParts.shoulder,
    leftForearm: leftArmParts.forearm,
    rightForearm: rightArmParts.forearm,
    leftLeg: leftLegParts.hip,
    rightLeg: rightLegParts.hip,
    leftShin: leftLegParts.shin,
    rightShin: rightLegParts.shin,
    leftShoe: leftLegParts.shoeGroup,
    rightShoe: rightLegParts.shoeGroup,
    spinBall,
    boostCone,
    boostConeOuter,
    machRing,
    furMat,
    eyeMat,
    auraLight,
    abilityShieldMesh,
    parryRingMesh,
    setSuperMode,
  };
}

export function createTailsModel(textures: ProceduralTextures): THREE.Group {
  const group = new THREE.Group();

  const amberMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: textures.tailsFurAlbedo,
    normalMap: textures.sonicFurNormal,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughness: 0.58,
    metalness: 0.02,
    sheen: 0.9,
    sheenRoughness: 0.45,
    sheenColor: new THREE.Color(0xfdba74),
  });
  const whiteFurMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    normalMap: textures.sonicFurNormal,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.62,
    sheen: 0.85,
    sheenColor: new THREE.Color(0xffffff),
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.sonicSkinAlbedo,
    roughness: 0.6,
  });
  const gloveMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: textures.sonicGloveAlbedo,
    roughness: 0.45,
    sheen: 0.4,
  });
  const shoeMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: textures.tailsShoeAlbedo,
    roughness: 0.3,
    metalness: 0.1,
    clearcoat: 0.45,
    clearcoatRoughness: 0.22,
  });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.8 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.25 });
  const strapMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.75 });
  const goggleMat = new THREE.MeshPhysicalMaterial({
    color: 0x22d3ee,
    emissive: 0x0284c7,
    emissiveIntensity: 0.45,
    metalness: 0.25,
    roughness: 0.08,
    clearcoat: 1.0,
  });
  const scleraMat = new THREE.MeshPhysicalMaterial({ color: 0xf8fbff, roughness: 0.14, clearcoat: 0.6 });
  const blueIrisMat = new THREE.MeshPhysicalMaterial({
    color: 0x0ea5e9,
    emissive: 0x0284c7,
    emissiveIntensity: 0.08,
    roughness: 0.08,
    clearcoat: 1.0,
  });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x070b14 });
  const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  const body = new THREE.Group();
  body.position.y = 0.76;
  group.add(body);

  // Torso + Fluffy White Chest Collar
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.34, 10, 18), amberMat);
  torso.scale.set(1.0, 1.0, 0.92);
  torso.castShadow = true;
  body.add(torso);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 16), whiteFurMat);
  belly.position.set(0, 0.02, 0.12);
  belly.scale.set(0.88, 1.08, 0.56);
  body.add(belly);

  [-0.08, 0, 0.08].forEach((tx, idx) => {
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.16, 8), whiteFurMat);
    tuft.position.set(tx, 0.17 - Math.abs(idx - 1) * 0.02, 0.22);
    tuft.rotation.set(Math.PI * 0.68, 0, -tx * 1.8);
    body.add(tuft);
  });

  // Head + Muzzle + Cheek Fluff + Bangs + Eyes + Aviator Goggles
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.52, 0.03);
  body.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 24, 24), amberMat);
  head.scale.set(1.04, 0.96, 1.02);
  head.castShadow = true;
  headGroup.add(head);

  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 18), whiteFurMat);
  muzzle.scale.set(1.24, 0.72, 0.8);
  muzzle.position.set(0, -0.1, 0.26);
  headGroup.add(muzzle);

  [-0.22, 0.22].forEach((cx, i) => {
    const cheek = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.2, 8), whiteFurMat);
    cheek.position.set(cx, -0.12, 0.16);
    cheek.rotation.z = i === 0 ? 1.15 : -1.15;
    cheek.rotation.x = 0.25;
    headGroup.add(cheek);
  });

  const nose = new THREE.Mesh(
    new THREE.SphereGeometry(0.048, 12, 12),
    new THREE.MeshStandardMaterial({ color: 0x0b0b10, roughness: 0.15, metalness: 0.35 })
  );
  nose.scale.set(0.95, 0.82, 1.25);
  nose.position.set(0, -0.04, 0.425);
  headGroup.add(nose);

  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.065, 0.007, 6, 12, Math.PI * 0.6),
    new THREE.MeshBasicMaterial({ color: 0x5c3a21 })
  );
  smile.position.set(0.06, -0.13, 0.38);
  smile.rotation.set(0.2, 0.35, -Math.PI * 0.8);
  headGroup.add(smile);

  // Expressive Friendly Sky-Blue Fox Eyes
  [-0.108, 0.108].forEach((ex, idx) => {
    const eyeG = new THREE.Group();
    eyeG.position.set(ex, 0.045, 0.295);
    eyeG.scale.set(0.86, 1.18, 0.56);
    eyeG.rotation.y = idx === 0 ? -0.1 : 0.1;

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.116, 20, 18), scleraMat);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.072, 16, 14), blueIrisMat);
    iris.scale.set(0.92, 1.08, 0.5);
    iris.position.set(idx === 0 ? 0.01 : -0.01, 0, 0.084);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 12), pupilMat);
    pupil.scale.set(0.92, 1.08, 0.4);
    pupil.position.set(idx === 0 ? 0.01 : -0.01, 0, 0.106);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), shineMat);
    glint.position.set(idx === 0 ? -0.012 : -0.024, 0.024, 0.118);

    eyeG.add(sclera, iris, pupil, glint);
    headGroup.add(eyeG);
  });

  // 3 Iconic Forehead Hair Tufts
  [-0.055, 0, 0.055].forEach((bx, idx) => {
    const bang = new THREE.Mesh(makeCurvedQuillGeometry(0.055, 0.22 - Math.abs(idx - 1) * 0.03, 0.06), amberMat);
    bang.position.set(bx, 0.24, 0.28);
    bang.rotation.set(0.65, 0, -bx * 2.2);
    headGroup.add(bang);
  });

  // Fox Ears with Peach Inner Ear Triangles
  [-1, 1].forEach((side) => {
    const earG = new THREE.Group();
    earG.position.set(side * 0.24, 0.29, 0.01);
    earG.rotation.z = -side * 0.34;
    earG.rotation.x = 0.12;
    const outer = new THREE.Mesh(new THREE.ConeGeometry(0.125, 0.32, 10), amberMat);
    outer.position.y = 0.11;
    outer.castShadow = true;
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.22, 8), skinMat);
    inner.position.set(0, 0.1, 0.048);
    earG.add(outer, inner);
    headGroup.add(earG);
  });

  // Forehead Aviator Goggles + Strap
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.365, 0.025, 8, 28), strapMat);
  strap.rotation.x = Math.PI / 2 - 0.32;
  strap.position.set(0, 0.18, 0.0);
  headGroup.add(strap);

  [-0.115, 0.115].forEach((gx) => {
    const frame = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.092, 0.055, 16), brassMat);
    frame.rotation.x = Math.PI / 2 - 0.3;
    frame.position.set(gx, 0.245, 0.27);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.076, 0.062, 16), goggleMat);
    lens.rotation.x = Math.PI / 2 - 0.3;
    lens.position.set(gx, 0.245, 0.274);
    headGroup.add(frame, lens);
  });

  // Arms + Cuffed White Gloves
  [-1, 1].forEach((side) => {
    const armG = new THREE.Group();
    armG.position.set(side * 0.26, 0.14, 0);
    armG.rotation.z = side * 0.26;
    armG.rotation.x = -0.18;
    const armTube = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.24, 6, 10), amberMat);
    armTube.position.y = -0.13;
    armTube.castShadow = true;
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.032, 8, 14), gloveMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.27;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 14), gloveMat);
    hand.position.set(0, -0.35, 0.02);
    hand.castShadow = true;
    armG.add(armTube, cuff, hand);
    body.add(armG);
  });

  // Legs + Classic Red & White Tails Shoes
  [-1, 1].forEach((side) => {
    const legG = new THREE.Group();
    legG.position.set(side * 0.115, -0.22, 0);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.26, 6, 10), amberMat);
    thigh.position.y = -0.14;
    thigh.castShadow = true;
    const sock = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.03, 8, 14), whiteFurMat);
    sock.rotation.x = Math.PI / 2;
    sock.position.y = -0.32;
    const shoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.098, 0.2, 10, 14), shoeMat);
    shoe.rotation.x = Math.PI / 2;
    shoe.position.set(0, -0.43, 0.07);
    shoe.castShadow = true;
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.185, 0.045, 0.36), soleMat);
    sole.position.set(0, -0.51, 0.07);
    legG.add(thigh, sock, shoe, sole);
    body.add(legG);
  });

  // Twin Fluffy Spinning Tails with Crisp White Tips
  const tailsPivot = new THREE.Group();
  tailsPivot.name = 'twinTails';
  tailsPivot.position.set(0, -0.1, -0.22);
  [-0.15, 0.15].forEach((tx, idx) => {
    const tailBase = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.56, 12), amberMat);
    tailBase.position.set(tx, -0.02, -0.2);
    tailBase.rotation.x = -Math.PI * 0.42;
    tailBase.rotation.z = idx === 0 ? 0.28 : -0.28;
    tailBase.castShadow = true;
    tailsPivot.add(tailBase);

    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.125, 0.3, 12), whiteFurMat);
    tip.position.set(tx * 1.38, -0.14, -0.52);
    tip.rotation.x = -Math.PI * 0.42;
    tip.rotation.z = idx === 0 ? 0.28 : -0.28;
    tailsPivot.add(tip);
  });
  body.add(tailsPivot);

  return group;
}

export function createSageModel(isHologram = false): THREE.Group {
  const group = new THREE.Group();
  const holoOpacity = isHologram ? 0.84 : 1.0;
  const dressMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f1422,
    emissive: isHologram ? 0x3a0614 : 0x090d1a,
    emissiveIntensity: isHologram ? 0.9 : 0.22,
    roughness: 0.3,
    metalness: 0.55,
    sheen: 0.65,
    sheenColor: new THREE.Color(0x475569),
    transparent: isHologram,
    opacity: holoOpacity,
  });
  const runeMat = new THREE.MeshStandardMaterial({
    color: 0xff2244,
    emissive: 0xff1133,
    emissiveIntensity: isHologram ? 2.4 : 1.7,
    roughness: 0.18,
    transparent: isHologram,
    opacity: isHologram ? 0.95 : 1.0,
  });
  const hairMat = new THREE.MeshPhysicalMaterial({
    color: 0xeef2f8,
    emissive: isHologram ? 0x60a5fa : 0x000000,
    emissiveIntensity: isHologram ? 0.25 : 0,
    roughness: 0.28,
    sheen: 0.8,
    sheenColor: new THREE.Color(0xffffff),
    transparent: isHologram,
    opacity: holoOpacity,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xf7e7e0,
    emissive: isHologram ? 0x38bdf8 : 0x000000,
    emissiveIntensity: isHologram ? 0.16 : 0,
    roughness: 0.52,
    transparent: isHologram,
    opacity: holoOpacity,
  });

  // Layered cyber-kimono dress + waist obi + circuit crest
  const bodice = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.44, 16), dressMat);
  bodice.position.y = 1.26;
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.48, 0.72, 18, 1, false), dressMat);
  skirt.position.y = 0.72;
  skirt.castShadow = !isHologram;
  const obi = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.225, 0.12, 16), runeMat);
  obi.position.y = 1.08;
  const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), runeMat);
  crest.position.set(0, 1.3, 0.185);
  crest.scale.set(0.85, 1.2, 0.45);
  group.add(bodice, skirt, obi, crest);

  // Bell kimono sleeves
  [-1, 1].forEach((side) => {
    const sleeve = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.44, 12), dressMat);
    sleeve.position.set(side * 0.27, 1.15, 0.02);
    sleeve.rotation.z = side * 0.42;
    const cuffGlow = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.015, 6, 16), runeMat);
    cuffGlow.rotation.x = Math.PI / 2;
    cuffGlow.rotation.y = side * 0.42;
    cuffGlow.position.set(side * 0.35, 0.96, 0.02);
    group.add(sleeve, cuffGlow);
  });

  const hemGlow = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.02, 6, 28), runeMat);
  hemGlow.rotation.x = Math.PI / 2;
  hemGlow.position.y = 0.37;
  group.add(hemGlow);

  // Sculpted head + crimson cyber eyes
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 20), skinMat);
  head.scale.set(0.95, 1.04, 0.92);
  head.position.y = 1.72;
  group.add(head);

  const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  [-0.082, 0.082].forEach((ex) => {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 12), eyeWhiteMat);
    sclera.scale.set(0.9, 1.15, 0.45);
    sclera.position.set(ex, 1.72, 0.2);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), runeMat);
    iris.scale.set(0.88, 1.12, 0.5);
    iris.position.set(ex, 1.72, 0.218);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), glintMat);
    glint.position.set(ex - 0.01, 1.735, 0.232);
    group.add(sclera, iris, glint);
  });

  // Silver asymmetrical bob hair + bangs + back locks + glowing hair clip
  const hairCrown = new THREE.Mesh(new THREE.SphereGeometry(0.268, 18, 16, 0, Math.PI * 2, 0, Math.PI * 0.66), hairMat);
  hairCrown.position.set(0, 1.75, -0.02);
  hairCrown.rotation.x = -0.18;
  group.add(hairCrown);

  const backBob = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.295, 0.34, 16, 1, false, Math.PI * 0.6, Math.PI * 0.8), hairMat);
  backBob.position.set(0, 1.62, -0.04);
  group.add(backBob);

  // Asymmetrical bangs covering right brow & framing cheeks
  [
    { pos: [-0.08, 1.82, 0.2], rot: [0.42, 0.15, 0.34], len: 0.28 },
    { pos: [0.02, 1.84, 0.21], rot: [0.48, -0.1, 0.24], len: 0.24 },
    { pos: [0.14, 1.76, 0.16], rot: [0.32, -0.35, -0.25], len: 0.34 },
    { pos: [-0.18, 1.7, 0.1], rot: [0.22, 0.35, 0.24], len: 0.36 },
  ].forEach((b) => {
    const strand = new THREE.Mesh(makeCurvedQuillGeometry(0.068, b.len, 0.06), hairMat);
    strand.position.set(b.pos[0], b.pos[1], b.pos[2]);
    strand.rotation.set(b.rot[0], b.rot[1], b.rot[2]);
    group.add(strand);
  });

  const hairClip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.024, 0.03), runeMat);
  hairClip.position.set(-0.19, 1.84, 0.12);
  hairClip.rotation.z = 0.4;
  group.add(hairClip);

  // Orbiting cyber data rings & floating crimson shards
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.024, 8, 32), runeMat);
  ring1.name = 'sageRing1';
  ring1.position.y = 1.15;
  ring1.rotation.x = Math.PI * 0.4;
  group.add(ring1);

  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.018, 8, 32), runeMat);
  ring2.name = 'sageRing2';
  ring2.position.y = 1.25;
  ring2.rotation.y = Math.PI * 0.35;
  group.add(ring2);

  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2;
    const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), runeMat);
    shard.scale.set(0.6, 1.4, 0.6);
    shard.position.set(Math.cos(ang) * 0.64, 1.2 + (i % 2) * 0.25, Math.sin(ang) * 0.64);
    group.add(shard);
  }

  return group;
}

export function createKocoModel(): THREE.Group {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x7b8898, roughness: 0.85 });
  const mossMat = new THREE.MeshStandardMaterial({ color: 0x3b8c4e, roughness: 0.9 });
  const eyeGlow = new THREE.MeshStandardMaterial({
    color: 0x00e5ff,
    emissive: 0x00d9ff,
    emissiveIntensity: 1.2,
  });

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.72, 12), stoneMat);
  body.position.y = 0.36;
  body.castShadow = true;
  group.add(body);

  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), mossMat);
  cap.position.y = 0.72;
  group.add(cap);

  [-0.1, 0.1].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), eyeGlow);
    eye.position.set(ex, 0.48, 0.28);
    group.add(eye);
  });
  return group;
}

export function createEnemyModel(kind: 'soldier' | 'shield_guardian' | 'titan'): THREE.Group {
  const group = new THREE.Group();
  const darkMetal = new THREE.MeshStandardMaterial({
    color: 0x1a2030,
    roughness: 0.32,
    metalness: 0.85,
  });
  const crimsonGlow = new THREE.MeshStandardMaterial({
    color: 0xff2a4a,
    emissive: 0xff1133,
    emissiveIntensity: 1.6,
    roughness: 0.2,
  });

  if (kind === 'soldier') {
    const body = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 1), darkMetal);
    body.position.y = 1.4;
    body.castShadow = true;
    group.add(body);

    const core = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 14), crimsonGlow);
    core.position.set(0, 1.4, 0.62);
    group.add(core);

    const halo = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.08, 8, 28), darkMetal);
    halo.name = 'spinner';
    halo.position.y = 1.4;
    halo.rotation.x = Math.PI / 2;
    group.add(halo);
    return group;
  }

  if (kind === 'shield_guardian') {
    const hull = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.35, 2.1, 8), darkMetal);
    hull.position.y = 1.15;
    hull.castShadow = true;
    group.add(hull);

    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.35, 0.4), crimsonGlow);
    eye.position.set(0, 1.5, 1.12);
    group.add(eye);

    const crown = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.1, 8, 8), darkMetal);
    crown.position.y = 2.25;
    crown.rotation.x = Math.PI / 2;
    group.add(crown);

    // Translucent Hex Energy Barrier (must be stripped with Cyloop!)
    const shield = new THREE.Mesh(
      new THREE.IcosahedronGeometry(2.35, 1),
      new THREE.MeshBasicMaterial({
        color: 0x00e5ff,
        wireframe: true,
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
      })
    );
    shield.name = 'shieldBubble';
    shield.position.y = 1.4;
    group.add(shield);
    return group;
  }

  // Colossal Grand Titan Boss «ГИГАНТО» (Towering 34-meter Colossus of Chaos)
  const titanCarapace = new THREE.MeshStandardMaterial({
    color: 0x141824,
    roughness: 0.38,
    metalness: 0.85,
  });
  const titanUnderframe = new THREE.MeshStandardMaterial({
    color: 0x222a3d,
    roughness: 0.52,
    metalness: 0.75,
  });
  const cyanRunes = new THREE.MeshStandardMaterial({
    color: 0x00f0ff,
    emissive: 0x00d4ff,
    emissiveIntensity: 2.2,
    roughness: 0.2,
  });
  const crimsonRunes = new THREE.MeshStandardMaterial({
    color: 0xff1744,
    emissive: 0xff0033,
    emissiveIntensity: 2.5,
    roughness: 0.2,
  });
  const goldTrim = new THREE.MeshStandardMaterial({
    color: 0xd4af37,
    roughness: 0.3,
    metalness: 0.9,
  });

  // 1. Colossal Hydraulic Legs (Two giant articulated pillars)
  [-4.2, 4.2].forEach((lx, idx) => {
    const legGroup = new THREE.Group();
    legGroup.name = idx === 0 ? 'leftTitanLeg' : 'rightTitanLeg';
    legGroup.position.set(lx, 0, 0);

    // Giant 3-clawed foot clamp
    const foot = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.2, 6.2), titanCarapace);
    foot.position.set(0, 1.1, 0.8);
    foot.castShadow = true;
    legGroup.add(foot);

    const footTrim = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.4, 6.4), cyanRunes);
    footTrim.position.set(0, 0.3, 0.8);
    legGroup.add(footTrim);

    // Shin cyber column
    const shin = new THREE.Mesh(new THREE.BoxGeometry(3.2, 8.8, 3.4), titanCarapace);
    shin.position.set(0, 6.5, 0);
    shin.castShadow = true;
    legGroup.add(shin);

    // Knee armor plate
    const knee = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.8, 1.8), titanUnderframe);
    knee.position.set(0, 11.2, 1.6);
    knee.castShadow = true;
    legGroup.add(knee);

    // Thigh piston column
    const thigh = new THREE.Mesh(new THREE.BoxGeometry(3.4, 7.8, 3.6), titanCarapace);
    thigh.position.set(0, 15.5, 0);
    thigh.castShadow = true;
    legGroup.add(thigh);

    group.add(legGroup);
  });

  // 2. Colossal Pelvis & Abdomen
  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(10.5, 3.8, 6.2), titanUnderframe);
  pelvis.position.set(0, 18.5, 0);
  pelvis.castShadow = true;
  group.add(pelvis);

  // 3. Towering Torso Carapace & Chest
  const chest = new THREE.Mesh(new THREE.BoxGeometry(14.8, 9.5, 8.2), titanCarapace);
  chest.position.set(0, 24.5, 0);
  chest.castShadow = true;
  group.add(chest);

  const chestStripe = new THREE.Mesh(new THREE.BoxGeometry(15.2, 1.2, 8.4), cyanRunes);
  chestStripe.position.set(0, 26.2, 0);
  group.add(chestStripe);

  // Glowing Weak Core Reactor
  const weakCore = new THREE.Mesh(new THREE.SphereGeometry(2.35, 24, 24), crimsonGlow);
  weakCore.name = 'weakCore';
  weakCore.position.set(0, 24.2, 4.3);
  group.add(weakCore);

  const coreRing = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.28, 8, 32), goldTrim);
  coreRing.name = 'coreRing';
  coreRing.position.set(0, 24.2, 4.3);
  group.add(coreRing);

  // 4. Massive Shoulder Pauldrons
  [-8.6, 8.6].forEach((sx) => {
    const pauldron = new THREE.Mesh(new THREE.BoxGeometry(4.4, 4.8, 6.8), titanCarapace);
    pauldron.position.set(sx, 28.5, 0);
    pauldron.castShadow = true;
    group.add(pauldron);

    const runeGlyph = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.5, 7.0), cyanRunes);
    runeGlyph.position.set(sx, 30.5, 0);
    group.add(runeGlyph);
  });

  // 5. Four Levitating Runic Wings / Pylons (Sonic Frontiers Giganto Back Laser Wings)
  const pylonPositions: [number, number, number, string][] = [
    [-10.2, 32.5, -3.8, 'backPylon0'],
    [10.2, 32.5, -3.8, 'backPylon1'],
    [-12.5, 24.0, -3.2, 'backPylon2'],
    [12.5, 24.0, -3.2, 'backPylon3'],
  ];
  pylonPositions.forEach(([px, py, pz, pName], pIdx) => {
    const pGroup = new THREE.Group();
    pGroup.name = pName;
    pGroup.position.set(px, py, pz);

    const blade = new THREE.Mesh(new THREE.BoxGeometry(1.4, 8.8, 1.8), titanCarapace);
    blade.rotation.z = (pIdx % 2 === 0 ? 1 : -1) * 0.35;
    blade.castShadow = true;
    pGroup.add(blade);

    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.35, 9.0, 2.0), crimsonRunes);
    edge.rotation.z = (pIdx % 2 === 0 ? 1 : -1) * 0.35;
    pGroup.add(edge);

    group.add(pGroup);
  });

  // 6. Titan Head Crown & Swept Giganto Horns
  const headGroup = new THREE.Group();
  headGroup.name = 'titanHead';
  headGroup.position.set(0, 30.5, 0.4);

  const headBase = new THREE.Mesh(new THREE.BoxGeometry(4.2, 3.8, 4.6), titanCarapace);
  headBase.castShadow = true;
  headGroup.add(headBase);

  // Giganto Swept Cyber Horns
  [-2.2, 2.2].forEach((hx, idx) => {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.9, 6.2, 6), titanCarapace);
    horn.position.set(hx, 3.8, -1.8);
    horn.rotation.x = -0.65;
    horn.rotation.z = (idx === 0 ? 1 : -1) * 0.32;
    horn.castShadow = true;
    headGroup.add(horn);

    const hornGlow = new THREE.Mesh(new THREE.ConeGeometry(0.3, 6.4, 6), cyanRunes);
    hornGlow.position.set(hx, 3.8, -1.8);
    hornGlow.rotation.x = -0.65;
    hornGlow.rotation.z = (idx === 0 ? 1 : -1) * 0.32;
    headGroup.add(hornGlow);
  });

  // Glowing Cyclops Visor
  const visor = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.75, 1.5), crimsonGlow);
  visor.position.set(0, 0.2, 2.3);
  headGroup.add(visor);

  // Titan Laser Beam Cylinder (hidden by default)
  const laserBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.65, 1.4, 65, 16),
    new THREE.MeshBasicMaterial({
      color: 0xff0033,
      transparent: true,
      opacity: 0.9,
    })
  );
  laserBeam.name = 'titanLaserBeam';
  laserBeam.position.set(0, 0.2, 34);
  laserBeam.rotation.x = Math.PI / 2;
  laserBeam.visible = false;
  headGroup.add(laserBeam);

  group.add(headGroup);

  // 7. Colossal Sweeping Titan Arms
  [-10.2, 10.2].forEach((ax, idx) => {
    const arm = new THREE.Group();
    arm.name = idx === 0 ? 'leftTitanArm' : 'rightTitanArm';
    arm.position.set(ax, 26.5, 0);

    // Shoulder sphere joint
    const joint = new THREE.Mesh(new THREE.SphereGeometry(2.1, 16, 16), titanUnderframe);
    arm.add(joint);

    // Upper arm column
    const upper = new THREE.Mesh(new THREE.BoxGeometry(2.8, 9.5, 2.8), titanCarapace);
    upper.position.y = -5.0;
    upper.castShadow = true;
    arm.add(upper);

    // Forearm with energy blade fin
    const lower = new THREE.Mesh(new THREE.BoxGeometry(3.2, 10.5, 3.2), titanCarapace);
    lower.position.set(0, -14.5, 0);
    lower.castShadow = true;
    arm.add(lower);

    const bladeFin = new THREE.Mesh(new THREE.BoxGeometry(0.4, 9.8, 2.8), cyanRunes);
    bladeFin.position.set((idx === 0 ? -1 : 1) * 1.8, -14.5, -0.6);
    arm.add(bladeFin);

    // 3-Clawed Hand
    const hand = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.4, 3.6), titanCarapace);
    hand.position.set(0, -20.2, 0);
    arm.add(hand);

    [-1.2, 0, 1.2].forEach((cx) => {
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.45, 3.2, 4), titanCarapace);
      claw.position.set(cx, -22.4, 0.8);
      claw.rotation.x = 0.35;
      arm.add(claw);
    });

    group.add(arm);
  });

  // 8. Ancient Translucent Runic Forcefield Dome (Stripped only by Super Sonic!)
  const shield = new THREE.Mesh(
    new THREE.IcosahedronGeometry(21.5, 2),
    new THREE.MeshBasicMaterial({
      color: 0x9922ee,
      wireframe: true,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
    })
  );
  shield.name = 'titanShieldMesh';
  shield.position.set(0, 18.0, 0);
  group.add(shield);

  return group;
}

export function createWyvernModel(): THREE.Group {
  const group = new THREE.Group();

  const carapaceMat = new THREE.MeshStandardMaterial({
    color: 0x151822,
    roughness: 0.32,
    metalness: 0.86,
  });
  const gunmetalMat = new THREE.MeshStandardMaterial({
    color: 0x262d3d,
    roughness: 0.45,
    metalness: 0.75,
  });
  const crimsonMat = new THREE.MeshStandardMaterial({
    color: 0xff2244,
    emissive: 0xff1133,
    emissiveIntensity: 2.3,
    roughness: 0.18,
  });
  const amberTrim = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.8,
    roughness: 0.25,
    metalness: 0.88,
  });

  // 1. Serpentine Armored Thorax & Spine Core
  const chest = new THREE.Mesh(new THREE.BoxGeometry(9.6, 8.2, 13.5), carapaceMat);
  chest.position.set(0, 21.0, 0);
  chest.castShadow = true;
  group.add(chest);

  const keel = new THREE.Mesh(new THREE.ConeGeometry(4.2, 12.0, 6), gunmetalMat);
  keel.rotation.x = Math.PI * 0.55;
  keel.position.set(0, 17.0, 2.5);
  group.add(keel);

  // Dorsal Glowing Energy Fins along spine
  for (let i = 0; i < 5; i++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.65, 3.6 - i * 0.35, 2.2), crimsonMat);
    fin.position.set(0, 25.8 - i * 0.4, 4.5 - i * 2.8);
    fin.rotation.x = -0.35;
    group.add(fin);
  }

  // Weak Core Reactor on Chest
  const weakCore = new THREE.Mesh(new THREE.SphereGeometry(2.1, 22, 22), crimsonMat);
  weakCore.name = 'weakCore';
  weakCore.position.set(0, 20.6, 7.1);
  group.add(weakCore);

  const coreRing = new THREE.Mesh(new THREE.TorusGeometry(2.9, 0.26, 8, 32), amberTrim);
  coreRing.name = 'coreRing';
  coreRing.position.set(0, 20.6, 7.1);
  group.add(coreRing);

  // 2. Horned Cyber-Dragon Head & Jaws (named titanHead so laser/targeting hooks cleanly)
  const headGroup = new THREE.Group();
  headGroup.name = 'titanHead';
  headGroup.position.set(0, 25.2, 8.2);

  const skull = new THREE.Mesh(new THREE.BoxGeometry(4.2, 3.4, 6.8), carapaceMat);
  skull.castShadow = true;
  headGroup.add(skull);

  const upperSnout = new THREE.Mesh(new THREE.ConeGeometry(2.2, 6.2, 4), carapaceMat);
  upperSnout.rotation.x = Math.PI * 0.5;
  upperSnout.rotation.y = Math.PI * 0.25;
  upperSnout.position.set(0, 0.35, 5.4);
  headGroup.add(upperSnout);

  const lowerJaw = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.1, 5.4), gunmetalMat);
  lowerJaw.position.set(0, -1.6, 3.2);
  lowerJaw.rotation.x = 0.22;
  headGroup.add(lowerJaw);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.65, 2.2), crimsonMat);
  visor.position.set(0, 0.55, 3.4);
  headGroup.add(visor);

  [-2.0, 2.0].forEach((hx, idx) => {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.75, 7.4, 6), carapaceMat);
    horn.position.set(hx, 3.2, -2.5);
    horn.rotation.x = -0.85;
    horn.rotation.z = (idx === 0 ? 1 : -1) * 0.35;
    headGroup.add(horn);

    const hornEdge = new THREE.Mesh(new THREE.ConeGeometry(0.28, 7.6, 6), crimsonMat);
    hornEdge.position.set(hx, 3.2, -2.5);
    hornEdge.rotation.x = -0.85;
    hornEdge.rotation.z = (idx === 0 ? 1 : -1) * 0.35;
    headGroup.add(hornEdge);
  });

  const laserBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.75, 1.55, 110, 16),
    new THREE.MeshBasicMaterial({
      color: 0xff1144,
      transparent: true,
      opacity: 0.92,
    })
  );
  laserBeam.name = 'titanLaserBeam';
  laserBeam.position.set(0, -0.1, 58);
  laserBeam.rotation.x = Math.PI / 2;
  laserBeam.visible = false;
  headGroup.add(laserBeam);

  group.add(headGroup);

  // 3. Twin Massive Articulated Cyber-Dragon Wings
  [-1, 1].forEach((side) => {
    const wing = new THREE.Group();
    wing.name = side < 0 ? 'leftWyvernWing' : 'rightWyvernWing';
    wing.position.set(side * 4.8, 24.0, -0.5);

    const shoulderJoint = new THREE.Mesh(new THREE.SphereGeometry(2.1, 14, 14), gunmetalMat);
    wing.add(shoulderJoint);

    const mainSpar = new THREE.Mesh(new THREE.BoxGeometry(19.5, 1.4, 1.8), carapaceMat);
    mainSpar.position.set(side * 9.8, 2.8, -1.2);
    mainSpar.rotation.z = side * 0.24;
    mainSpar.rotation.y = -side * 0.18;
    mainSpar.castShadow = true;
    wing.add(mainSpar);

    const tipClaw = new THREE.Mesh(new THREE.ConeGeometry(1.1, 6.2, 6), amberTrim);
    tipClaw.position.set(side * 19.6, 5.2, -3.2);
    tipClaw.rotation.z = -side * 1.15;
    wing.add(tipClaw);

    // 4 Swept Energy Wing Blades per wing
    for (let b = 0; b < 4; b++) {
      const featherLen = 13.5 - b * 2.1;
      const bladeFrame = new THREE.Mesh(new THREE.BoxGeometry(1.8, featherLen, 0.55), carapaceMat);
      bladeFrame.position.set(side * (6.2 + b * 3.8), -3.2 + b * 1.0, -2.5 - b * 0.6);
      bladeFrame.rotation.z = side * (0.48 + b * 0.14);
      bladeFrame.rotation.x = 0.24;
      wing.add(bladeFrame);

      const energyVane = new THREE.Mesh(new THREE.BoxGeometry(0.95, featherLen * 0.92, 0.25), crimsonMat);
      energyVane.position.set(side * (6.2 + b * 3.8), -3.2 + b * 1.0, -2.85 - b * 0.6);
      energyVane.rotation.z = side * (0.48 + b * 0.14);
      energyVane.rotation.x = 0.24;
      wing.add(energyVane);
    }

    group.add(wing);
  });

  // 4. Segmented Mechanical Dragon Tail + Winged Thruster Tip
  const tailGroup = new THREE.Group();
  tailGroup.name = 'wyvernTail';
  tailGroup.position.set(0, 19.5, -7.2);
  for (let s = 0; s < 6; s++) {
    const radius = 2.6 - s * 0.34;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.85, radius, 4.4, 8), carapaceMat);
    seg.rotation.x = Math.PI / 2;
    seg.position.set(0, -s * 0.85, -2.2 - s * 4.0);
    seg.castShadow = true;
    tailGroup.add(seg);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.95, 0.2, 6, 16), crimsonMat);
    ring.position.set(0, -s * 0.85, -4.0 - s * 4.0);
    tailGroup.add(ring);
  }
  const tailStinger = new THREE.Mesh(new THREE.ConeGeometry(1.5, 6.2, 4), crimsonMat);
  tailStinger.rotation.x = -Math.PI / 2;
  tailStinger.position.set(0, -5.2, -26.5);
  tailGroup.add(tailStinger);
  group.add(tailGroup);

  // 5. Armored Raptor Hind Legs (for grounded/hover silhouette)
  [-4.2, 4.2].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(2.4, 11.5, 2.8), gunmetalMat);
    leg.position.set(lx, 11.5, -1.5);
    leg.rotation.x = 0.25;
    group.add(leg);

    const talon = new THREE.Mesh(new THREE.ConeGeometry(1.4, 3.8, 5), carapaceMat);
    talon.position.set(lx, 4.8, 0.6);
    talon.rotation.x = 0.65;
    group.add(talon);
  });

  // 6. Ancient Translucent Runic Forcefield Dome
  const shield = new THREE.Mesh(
    new THREE.IcosahedronGeometry(23.5, 2),
    new THREE.MeshBasicMaterial({
      color: 0xff2255,
      wireframe: true,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    })
  );
  shield.name = 'titanShieldMesh';
  shield.position.set(0, 20.0, 0);
  group.add(shield);

  return group;
}

export interface TornadoPlaneRig {
  group: THREE.Group;
  propeller: THREE.Group;
  sonicRig: HeroRig;
  leftFlame: THREE.Mesh;
  rightFlame: THREE.Mesh;
  wingSparkAnchor: THREE.Group;
  leftWingTipAnchor: THREE.Group;
  rightWingTipAnchor: THREE.Group;
  exhaustAnchorL: THREE.Group;
  exhaustAnchorR: THREE.Group;
}

export function createTornadoPlaneModel(textures: ProceduralTextures): TornadoPlaneRig {
  const group = new THREE.Group();

  const redPaint = new THREE.MeshStandardMaterial({
    color: 0xd61f2c,
    roughness: 0.26,
    metalness: 0.38,
  });
  const creamStripe = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.35,
    metalness: 0.15,
  });
  const darkMetal = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.32,
    metalness: 0.85,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xdbe4ee,
    roughness: 0.14,
    metalness: 0.94,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.28,
    metalness: 0.82,
  });
  const canopyGlass = new THREE.MeshPhysicalMaterial({
    color: 0x88d4ff,
    roughness: 0.08,
    metalness: 0.1,
    transmission: 0.45,
    transparent: true,
    opacity: 0.62,
  });

  // 1. Streamlined Fuselage Body + White Racing Trim
  const fuselage = new THREE.Mesh(new THREE.CapsuleGeometry(0.72, 3.6, 12, 20), redPaint);
  fuselage.rotation.x = Math.PI / 2;
  fuselage.scale.set(0.95, 1.0, 0.88);
  fuselage.castShadow = true;
  group.add(fuselage);

  [-0.66, 0.66].forEach((sx) => {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 3.3), creamStripe);
    stripe.position.set(sx, 0.08, -0.1);
    group.add(stripe);
  });

  // Radial Engine Nose Cowl
  const cowl = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.7, 0.85, 18), chromeMat);
  cowl.rotation.x = Math.PI / 2;
  cowl.position.set(0, 0, 2.2);
  cowl.castShadow = true;
  group.add(cowl);

  const spinnerCone = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.52, 16), goldMat);
  spinnerCone.rotation.x = Math.PI / 2;
  spinnerCone.position.set(0, 0, 2.82);
  group.add(spinnerCone);

  // Spinning 2-Blade Propeller + Translucent Prop Disc
  const propeller = new THREE.Group();
  propeller.position.set(0, 0, 2.66);
  const blade1 = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.18, 0.05), darkMetal);
  const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.55, 0.05), darkMetal);
  const propBlur = new THREE.Mesh(
    new THREE.CircleGeometry(1.28, 24),
    new THREE.MeshBasicMaterial({
      color: 0xe2e8f0,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  propeller.add(blade1, blade2, propBlur);
  group.add(propeller);

  // Cockpit Rim + Angled Windshield
  const cockpitTrim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.07, 10, 22), darkMetal);
  cockpitTrim.rotation.x = Math.PI / 2;
  cockpitTrim.position.set(0, 0.56, -0.2);
  group.add(cockpitTrim);

  const windshield = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.48, 0.55, 14, 1, true, -Math.PI * 0.45, Math.PI * 0.9), canopyGlass);
  windshield.position.set(0, 0.68, 0.22);
  windshield.rotation.x = -0.35;
  group.add(windshield);

  // 2. Biplane Upper & Lower Wings + N-Struts
  const lowerWing = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.16, 1.35), redPaint);
  lowerWing.position.set(0, -0.38, 0.55);
  lowerWing.castShadow = true;
  group.add(lowerWing);

  const upperWing = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.18, 1.5), redPaint);
  upperWing.position.set(0, 1.18, 0.72);
  upperWing.castShadow = true;
  group.add(upperWing);

  // Crisp White Wing Stripes & Roundels
  [-2.65, 2.65].forEach((wx) => {
    const roundelOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.03, 18), creamStripe);
    roundelOuter.position.set(wx, 1.28, 0.72);
    group.add(roundelOuter);

    const roundelInner = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.04, 18),
      new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.35 })
    );
    roundelInner.position.set(wx, 1.285, 0.72);
    group.add(roundelInner);
  });

  // Twin N-Struts + Wing-Mounted Turbo Booster Pods
  [-2.05, 2.05].forEach((sx) => {
    const frontStrut = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.58, 8), chromeMat);
    frontStrut.position.set(sx, 0.4, 1.0);
    frontStrut.rotation.x = 0.1;
    const rearStrut = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.58, 8), chromeMat);
    rearStrut.position.set(sx, 0.4, 0.25);
    const diagStrut = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 1.72, 8), chromeMat);
    diagStrut.position.set(sx, 0.4, 0.62);
    diagStrut.rotation.x = 0.45;
    group.add(frontStrut, rearStrut, diagStrut);
  });

  // 3. Tail Fin & Horizontal Stabilizers
  const hStab = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.12, 0.78), redPaint);
  hStab.position.set(0, 0.22, -2.0);
  group.add(hStab);

  const vFin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.15, 0.92), redPaint);
  vFin.position.set(0, 0.78, -2.02);
  group.add(vFin);

  const tailBadge = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.36, 0.94), creamStripe);
  tailBadge.position.set(0, 0.9, -2.02);
  group.add(tailBadge);

  // 4. Landing Gear Struts & Wheels
  [-0.72, 0.72].forEach((lx) => {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.92, 8), darkMetal);
    strut.position.set(lx, -0.78, 0.95);
    strut.rotation.z = lx > 0 ? -0.22 : 0.22;
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.1, 10, 18), darkMetal);
    tire.rotation.y = Math.PI / 2;
    tire.position.set(lx * 1.15, -1.16, 0.95);
    group.add(strut, tire);
  });

  // 5. Dual Turbo Thruster Pods + Afterburner Boost Flumes
  [-0.86, 0.86].forEach((px) => {
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 1.45, 12), darkMetal);
    pod.rotation.x = Math.PI / 2;
    pod.position.set(px, -0.22, -0.65);
    const nozzleRing = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.045, 8, 16), chromeMat);
    nozzleRing.position.set(px, -0.22, -1.36);
    group.add(pod, nozzleRing);
  });

  const flameMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.82,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const coreFlameMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const leftFlame = new THREE.Mesh(new THREE.ConeGeometry(0.25, 1.85, 12), flameMat);
  leftFlame.rotation.x = -Math.PI / 2;
  leftFlame.position.set(-0.86, -0.22, -2.25);
  const leftFlameCore = new THREE.Mesh(new THREE.ConeGeometry(0.12, 1.1, 10), coreFlameMat);
  leftFlameCore.position.set(0, -0.35, 0);
  leftFlame.add(leftFlameCore);

  const rightFlame = new THREE.Mesh(new THREE.ConeGeometry(0.25, 1.85, 12), flameMat);
  rightFlame.rotation.x = -Math.PI / 2;
  rightFlame.position.set(0.86, -0.22, -2.25);
  const rightFlameCore = new THREE.Mesh(new THREE.ConeGeometry(0.12, 1.1, 10), coreFlameMat);
  rightFlameCore.position.set(0, -0.35, 0);
  rightFlame.add(rightFlameCore);
  group.add(leftFlame, rightFlame);

  const exhaustAnchorL = new THREE.Group();
  exhaustAnchorL.position.set(-0.86, -0.22, -2.6);
  const exhaustAnchorR = new THREE.Group();
  exhaustAnchorR.position.set(0.86, -0.22, -2.6);
  group.add(exhaustAnchorL, exhaustAnchorR);

  // 6. Tails Piloting in Open Cockpit (legs seated cleanly inside fuselage)
  const tailsPilot = createTailsModel(textures);
  tailsPilot.scale.setScalar(0.74);
  tailsPilot.position.set(0, -0.14, -0.22);
  group.add(tailsPilot);

  // 7. Sonic Standing Heroically on Upper Wing!
  const sonicRig = createHeroModel(textures);
  sonicRig.root.scale.setScalar(0.86);
  sonicRig.root.position.set(0, 1.27, 0.65);
  sonicRig.bodyGroup.rotation.x = 0.22;
  sonicRig.leftArm.rotation.x = -0.95;
  sonicRig.leftArm.rotation.z = 0.45;
  sonicRig.rightArm.rotation.x = -0.95;
  sonicRig.rightArm.rotation.z = -0.45;
  sonicRig.leftLeg.rotation.x = -0.24;
  sonicRig.rightLeg.rotation.x = 0.34;
  group.add(sonicRig.root);

  // 8. Wing Damage Spark Anchor + Twin Wingtip Contrail Anchors
  const wingSparkAnchor = new THREE.Group();
  wingSparkAnchor.position.set(2.35, 1.18, 0.6);
  const leftWingTipAnchor = new THREE.Group();
  leftWingTipAnchor.position.set(-3.68, 1.18, 0.35);
  const rightWingTipAnchor = new THREE.Group();
  rightWingTipAnchor.position.set(3.68, 1.18, 0.35);
  group.add(wingSparkAnchor, leftWingTipAnchor, rightWingTipAnchor);

  return {
    group,
    propeller,
    sonicRig,
    leftFlame,
    rightFlame,
    wingSparkAnchor,
    leftWingTipAnchor,
    rightWingTipAnchor,
    exhaustAnchorL,
    exhaustAnchorR,
  };
}

export interface PlayableCharacterPreset {
  id: PlayableCharacterId;
  name: string;
  title: string;
  tag: 'Классика' | 'Новый' | 'Кибер';
  description: string;
  defaultPrimary: string;
  defaultAccent: string;
  defaultAura: string;
  defaultEye: string;
  defaultHat: CharacterCustomization['hat'];
  defaultBackGear: CharacterCustomization['backGear'];
  badgeColor: string;
}

export const PLAYABLE_CHARACTER_PRESETS: PlayableCharacterPreset[] = [
  {
    id: 'sonic',
    name: 'Соник',
    title: 'Сверхзвуковой Герой',
    tag: 'Классика',
    description: 'Зажимайте Пробел в воздухе для Drop-Dash и [Q] для Звуковой Волны.',
    defaultPrimary: '#1d7cf2',
    defaultAccent: '#e11d48',
    defaultAura: '#22e8ff',
    defaultEye: '#10b981',
    defaultHat: 'none',
    defaultBackGear: 'none',
    badgeColor: '#22d3ee',
  },
  {
    id: 'shadow',
    name: 'Шэдоу',
    title: 'Совершенная Форма Жизни',
    tag: 'Новый',
    description: 'Удерживайте Пробел в воздухе для грави-парения и [Q] для Хаос-Контроля с рывком.',
    defaultPrimary: '#1c202c',
    defaultAccent: '#ef4444',
    defaultAura: '#ff4d2e',
    defaultEye: '#ef4444',
    defaultHat: 'none',
    defaultBackGear: 'none',
    badgeColor: '#f43f5e',
  },
  {
    id: 'tails',
    name: 'Тейлз',
    title: 'Пилот и Изобретатель',
    tag: 'Классика',
    description: 'Длительный полёт пропеллером (Пробел) со шкалой выносливости и [Q] Винтовой Взлёт.',
    defaultPrimary: '#f59e0b',
    defaultAccent: '#dc2626',
    defaultAura: '#fbbf24',
    defaultEye: '#38bdf8',
    defaultHat: 'goggles',
    defaultBackGear: 'none',
    badgeColor: '#f59e0b',
  },
  {
    id: 'knuckles',
    name: 'Наклз',
    title: 'Хранитель Мастер-Изумруда',
    tag: 'Новый',
    description: 'Удерживайте Пробел для планирования и [Q] для Багрового Парирования ударов.',
    defaultPrimary: '#dc2626',
    defaultAccent: '#16a34a',
    defaultAura: '#fb7185',
    defaultEye: '#a855f7',
    defaultHat: 'none',
    defaultBackGear: 'none',
    badgeColor: '#ef4444',
  },
  {
    id: 'silver',
    name: 'Сильвер',
    title: 'Телекинетик Будущего',
    tag: 'Новый',
    description: 'Психо-левитация (Пробел в воздухе) и [Q] Психокинетическая Волна с парированием.',
    defaultPrimary: '#cbd5e1',
    defaultAccent: '#0284c7',
    defaultAura: '#38f8e2',
    defaultEye: '#f59e0b',
    defaultHat: 'none',
    defaultBackGear: 'wings',
    badgeColor: '#5eead4',
  },
  {
    id: 'blaze',
    name: 'Блейз',
    title: 'Принцесса Пламени',
    tag: 'Новый',
    description: 'Огненный двойной прыжок (Пробел в воздухе) и [Q] Взрыв Пламени с отражением.',
    defaultPrimary: '#9333ea',
    defaultAccent: '#db2777',
    defaultAura: '#fb923c',
    defaultEye: '#facc15',
    defaultHat: 'none',
    defaultBackGear: 'scarf',
    badgeColor: '#c084fc',
  },
  {
    id: 'sage',
    name: 'Сейдж',
    title: 'Кибер-Страж Древних',
    tag: 'Кибер',
    description: 'Цифровая левитация (Пробел в воздухе) и [Q] Эгида — барьер парирования на 1.2с.',
    defaultPrimary: '#151926',
    defaultAccent: '#ff1e42',
    defaultAura: '#ff2a55',
    defaultEye: '#ff1e42',
    defaultHat: 'visor',
    defaultBackGear: 'none',
    badgeColor: '#fb7185',
  },
];

export interface CharacterAbilityMeta {
  label: string;
  shortLabel: string;
  airHint: string;
  skillHint: string;
  color: string;
}

export function getCharacterAbilityMeta(id: PlayableCharacterId): CharacterAbilityMeta {
  switch (id) {
    case 'tails':
      return {
        label: 'Полёт + Взлёт [Q]',
        shortLabel: 'ВЗЛЁТ',
        airHint: 'Пробел в воздухе: Полёт',
        skillHint: '[Q] Винтовой Взлёт',
        color: '#fbbf24',
      };
    case 'knuckles':
      return {
        label: 'Парирование [Q]',
        shortLabel: 'ПАРИР.',
        airHint: 'Пробел в воздухе: Планирование',
        skillHint: '[Q] Багровое Парирование',
        color: '#f43f5e',
      };
    case 'shadow':
      return {
        label: 'Хаос-Контроль [Q]',
        shortLabel: 'ХАОС',
        airHint: 'Пробел в воздухе: Грави-парение',
        skillHint: '[Q] Хаос-Контроль',
        color: '#ef4444',
      };
    case 'silver':
      return {
        label: 'Психо-Волна [Q]',
        shortLabel: 'ПСИХО',
        airHint: 'Пробел в воздухе: Левитация',
        skillHint: '[Q] Психо-Волна + Парир.',
        color: '#2dd4bf',
      };
    case 'blaze':
      return {
        label: 'Взрыв Пламени [Q]',
        shortLabel: 'ПЛАМЯ',
        airHint: 'Пробел в воздухе: Двойной прыжок',
        skillHint: '[Q] Взрыв Пламени',
        color: '#fb923c',
      };
    case 'sage':
      return {
        label: 'Кибер-Эгида [Q]',
        shortLabel: 'ЭГИДА',
        airHint: 'Пробел в воздухе: Кибер-полёт',
        skillHint: '[Q] Щит Эгида (Парир.)',
        color: '#fb7185',
      };
    case 'sonic':
    default:
      return {
        label: 'Звуковая Волна [Q]',
        shortLabel: 'ВОЛНА',
        airHint: 'Пробел в воздухе: Drop-Dash',
        skillHint: '[Q] Звуковая Волна',
        color: '#22d3ee',
      };
  }
}

export function getCharacterPreset(id: PlayableCharacterId): PlayableCharacterPreset {
  return PLAYABLE_CHARACTER_PRESETS.find((c) => c.id === id) ?? PLAYABLE_CHARACTER_PRESETS[0];
}

export function createDefaultCustomization(
  id: PlayableCharacterId,
  playerName = 'Игрок'
): CharacterCustomization {
  const p = getCharacterPreset(id);
  return {
    playerName,
    primaryColor: p.defaultPrimary,
    accentColor: p.defaultAccent,
    auraColor: p.defaultAura,
    eyeColor: p.defaultEye,
    hat: p.defaultHat,
    backGear: p.defaultBackGear,
    scale: 1.0,
  };
}

export function createPlayableCharacterRig(
  characterId: PlayableCharacterId,
  custom: CharacterCustomization,
  textures: ProceduralTextures
): HeroRig {
  const preset = getCharacterPreset(characterId);
  const root = new THREE.Group();
  root.scale.setScalar(THREE.MathUtils.clamp(custom.scale || 1.0, 0.85, 1.18));

  const bodyGroup = new THREE.Group();
  bodyGroup.position.y = characterId === 'tails' ? 0.92 : 1.03;
  root.add(bodyGroup);

  const primaryCol = new THREE.Color(custom.primaryColor || preset.defaultPrimary);
  const accentCol = new THREE.Color(custom.accentColor || preset.defaultAccent);
  const auraCol = new THREE.Color(custom.auraColor || preset.defaultAura);
  const eyeCol = new THREE.Color(custom.eyeColor || preset.defaultEye);
  const auraHex = auraCol.getHex();

  // If Sonic keeps default cobalt, use crisp Sonic fur map; otherwise tint cleanly over subtle fur texture
  const useDefaultSonicTex =
    characterId === 'sonic' && custom.primaryColor.toLowerCase() === preset.defaultPrimary.toLowerCase();
  const useDefaultTailsTex =
    characterId === 'tails' && custom.primaryColor.toLowerCase() === preset.defaultPrimary.toLowerCase();

  const furMat = new THREE.MeshPhysicalMaterial({
    color: useDefaultSonicTex || useDefaultTailsTex ? new THREE.Color(0xffffff) : primaryCol,
    map: useDefaultSonicTex
      ? textures.sonicFurAlbedo
      : useDefaultTailsTex
      ? textures.tailsFurAlbedo
      : null,
    normalMap: textures.sonicFurNormal,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughness: characterId === 'sage' ? 0.32 : 0.54,
    metalness: characterId === 'sage' ? 0.48 : 0.04,
    sheen: 0.95,
    sheenRoughness: 0.42,
    sheenColor: primaryCol.clone().lerp(new THREE.Color(0xffffff), 0.35),
  });

  const skinColor =
    characterId === 'tails' || characterId === 'silver' || characterId === 'blaze'
      ? 0xf8fafc
      : characterId === 'sage'
      ? 0xf3e4dc
      : 0xf7caa8;
  const skinMat = new THREE.MeshStandardMaterial({
    color: skinColor,
    map: characterId === 'sonic' ? textures.sonicSkinAlbedo : null,
    roughness: 0.6,
    metalness: 0.02,
  });

  const gloveMat = new THREE.MeshPhysicalMaterial({
    color: characterId === 'sage' ? 0x161b2a : 0xf8fafc,
    roughness: 0.42,
    metalness: characterId === 'sage' ? 0.4 : 0.04,
    sheen: 0.45,
    sheenColor: new THREE.Color(0xe2e8f0),
  });

  const shoeMat = new THREE.MeshPhysicalMaterial({
    color: accentCol,
    roughness: 0.28,
    metalness: 0.16,
    clearcoat: 0.52,
    clearcoatRoughness: 0.2,
  });

  const soleMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8, metalness: 0.18 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.2, metalness: 0.92 });
  const trimAccentMat = new THREE.MeshStandardMaterial({
    color: accentCol,
    emissive: accentCol,
    emissiveIntensity: characterId === 'sage' || characterId === 'shadow' ? 0.85 : 0.22,
    roughness: 0.32,
    metalness: 0.35,
  });

  const eyeMat = new THREE.MeshPhysicalMaterial({
    color: eyeCol.clone().lerp(new THREE.Color(0xffffff), 0.18),
    emissive: eyeCol,
    emissiveIntensity: characterId === 'sage' ? 1.4 : 0.22,
    roughness: 0.08,
    metalness: 0.05,
    clearcoat: 1.0,
  });

  // 1. Torso Silhouette (character-specific coat / fur tuft / Sage cyber kimono)
  let twinTails: THREE.Group | undefined;
  let runeRings: THREE.Mesh[] | undefined;
  let sageOrbs: THREE.Group[] | undefined;

  if (characterId === 'sage') {
    // Detailed Cyber-Kimono Bodice, Obi Waist Sash, Layered Pleated Skirt & Circuit Crest
    const bodice = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.215, 0.44, 18), furMat);
    bodice.position.y = 0.14;
    bodice.castShadow = true;
    bodyGroup.add(bodice);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.025, 8, 20), trimAccentMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.34, 0.01);
    bodyGroup.add(collar);

    const obi = new THREE.Mesh(new THREE.CylinderGeometry(0.222, 0.238, 0.13, 18), trimAccentMat);
    obi.position.y = -0.06;
    bodyGroup.add(obi);

    const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), trimAccentMat);
    crest.scale.set(0.85, 1.25, 0.42);
    crest.position.set(0, 0.18, 0.2);
    bodyGroup.add(crest);

    const innerSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.44, 0.64, 20), soleMat);
    innerSkirt.position.y = -0.36;
    bodyGroup.add(innerSkirt);

    const outerKimono = new THREE.Mesh(
      new THREE.CylinderGeometry(0.225, 0.52, 0.68, 20, 1, true, Math.PI * 0.12, Math.PI * 1.76),
      furMat
    );
    outerKimono.position.y = -0.34;
    outerKimono.castShadow = true;
    bodyGroup.add(outerKimono);

    const hem = new THREE.Mesh(new THREE.TorusGeometry(0.51, 0.026, 8, 28), trimAccentMat);
    hem.rotation.x = Math.PI / 2;
    hem.position.y = -0.66;
    bodyGroup.add(hem);

    // Floating holographic circuit strips down the front skirt
    [-0.14, 0.14].forEach((sx) => {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.52, 0.03), trimAccentMat);
      strip.position.set(sx, -0.36, 0.34);
      strip.rotation.x = -0.36;
      bodyGroup.add(strip);
    });
  } else {
    const torso = new THREE.Mesh(
      new THREE.CapsuleGeometry(characterId === 'knuckles' ? 0.285 : 0.275, 0.4, 10, 18),
      furMat
    );
    torso.scale.set(
      characterId === 'knuckles' ? 1.18 : 1.02,
      characterId === 'knuckles' ? 1.04 : 1.0,
      characterId === 'knuckles' ? 0.96 : 0.92
    );
    torso.castShadow = true;
    bodyGroup.add(torso);

    if (characterId === 'shadow' || characterId === 'tails' || characterId === 'silver') {
      // Fluffy chest fur collar
      [-0.08, 0, 0.08].forEach((tx, idx) => {
        const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.21, 8), gloveMat);
        tuft.position.set(tx, 0.14 - Math.abs(idx - 1) * 0.02, 0.24);
        tuft.rotation.set(Math.PI * 0.66, 0, -tx * 1.6);
        bodyGroup.add(tuft);
      });
    } else if (characterId === 'knuckles') {
      // Sculpted shoulders + iconic crisp white crescent chest crest
      [-0.27, 0.27].forEach((sx) => {
        const delt = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), furMat);
        delt.position.set(sx, 0.22, 0.0);
        bodyGroup.add(delt);
      });
      const crest = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.044, 10, 20, Math.PI * 0.92), gloveMat);
      crest.rotation.z = Math.PI + 0.12;
      crest.position.set(0, 0.16, 0.255);
      crest.scale.set(1.15, 0.92, 0.65);
      bodyGroup.add(crest);
    } else if (characterId === 'blaze') {
      // Royal imperial coat tails & gold collar trim
      const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.4, 0.48, 16, 1, true, Math.PI * 0.22, Math.PI * 1.56), furMat);
      coat.position.set(0, -0.22, -0.02);
      bodyGroup.add(coat);
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.042, 8, 18), goldMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.set(0, 0.22, 0.02);
      bodyGroup.add(collar);
    } else {
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), skinMat);
      belly.scale.set(0.86, 1.18, 0.54);
      belly.position.set(0, -0.02, 0.155);
      bodyGroup.add(belly);
    }
  }

  // Back Spines / Tails / Sage Rune Rings & Floating Data Shards
  if (characterId === 'tails') {
    twinTails = new THREE.Group();
    twinTails.position.set(0, -0.14, -0.22);
    const hub = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), furMat);
    twinTails.add(hub);
    [-1, 1].forEach((side) => {
      const bladeGroup = new THREE.Group();
      bladeGroup.rotation.z = side * 0.48;
      const tailBase = new THREE.Mesh(new THREE.ConeGeometry(0.175, 0.62, 12), furMat);
      tailBase.position.set(side * 0.14, -0.02, -0.22);
      tailBase.rotation.x = -Math.PI * 0.44;
      const midFluff = new THREE.Mesh(new THREE.SphereGeometry(0.155, 12, 12), furMat);
      midFluff.scale.set(0.95, 0.95, 1.45);
      midFluff.position.set(side * 0.2, -0.09, -0.44);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.135, 0.34, 12), gloveMat);
      tip.position.set(side * 0.26, -0.16, -0.66);
      tip.rotation.x = -Math.PI * 0.44;
      bladeGroup.add(tailBase, midFluff, tip);
      twinTails!.add(bladeGroup);
    });
    bodyGroup.add(twinTails);
  } else if (characterId === 'knuckles') {
    // Classic angled echidna tail with zigzag kink
    const tailSeg1 = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.32, 8), furMat);
    tailSeg1.position.set(0, -0.16, -0.28);
    tailSeg1.rotation.set(-1.18, 0, 0);
    const tailSeg2 = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.24, 8), furMat);
    tailSeg2.position.set(0, -0.06, -0.46);
    tailSeg2.rotation.set(-1.85, 0, 0);
    bodyGroup.add(tailSeg1, tailSeg2);
  } else if (characterId === 'blaze') {
    twinTails = new THREE.Group();
    twinTails.position.set(0, -0.22, -0.24);
    const catTail = new THREE.Mesh(makeCurvedQuillGeometry(0.052, 0.72, 0.22), furMat);
    catTail.rotation.set(-1.15, 0, 0);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), trimAccentMat);
    tip.position.set(0, 0.26, -0.56);
    twinTails.add(catTail, tip);
    bodyGroup.add(twinTails);
  } else if (characterId === 'sage') {
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.022, 8, 32), trimAccentMat);
    r1.position.y = 0.08;
    r1.rotation.x = Math.PI * 0.38;
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.018, 8, 32), trimAccentMat);
    r2.position.y = 0.16;
    r2.rotation.y = Math.PI * 0.35;
    bodyGroup.add(r1, r2);
    runeRings = [r1, r2];

    sageOrbs = [];
    for (let i = 0; i < 4; i++) {
      const orbG = new THREE.Group();
      const shardCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), furMat);
      shardCore.scale.set(0.65, 1.45, 0.65);
      const shardTrim = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.016, 6, 16), trimAccentMat);
      shardTrim.rotation.x = Math.PI / 2;
      orbG.add(shardCore, shardTrim);
      const ang = (i / 4) * Math.PI * 2;
      orbG.position.set(Math.cos(ang) * 0.76, 0.15 + (i % 2) * 0.25, Math.sin(ang) * 0.76);
      bodyGroup.add(orbG);
      sageOrbs.push(orbG);
    }
  } else {
    const backQuill = new THREE.Mesh(makeCurvedQuillGeometry(0.13, 0.54, 0.13), furMat);
    backQuill.position.set(0, 0.08, -0.21);
    backQuill.rotation.set(-1.45, 0, 0);
    bodyGroup.add(backQuill);
  }

  // 2. Head, Eyes, Muzzle, Ears & Character-Specific Quills/Hair
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.6, 0.04);
  bodyGroup.add(headGroup);

  const headSphere = new THREE.Mesh(
    new THREE.SphereGeometry(characterId === 'sage' ? 0.33 : 0.43, 24, 24),
    characterId === 'sage' ? skinMat : furMat
  );
  headSphere.scale.set(characterId === 'sage' ? 0.94 : 1.02, characterId === 'sage' ? 1.04 : 0.98, characterId === 'sage' ? 0.92 : 1.03);
  headSphere.castShadow = true;
  headGroup.add(headSphere);

  const scleraMat = new THREE.MeshPhysicalMaterial({ color: 0xf8fbff, roughness: 0.14, clearcoat: 0.6 });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x090d16 });
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const eyelidMat = new THREE.MeshPhysicalMaterial({
    color: characterId === 'sage' ? 0xf3e4dc : primaryCol,
    roughness: 0.5,
    side: THREE.DoubleSide,
  });

  if (characterId === 'sonic' || characterId === 'shadow' || characterId === 'silver') {
    const eyeBridge = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 14), scleraMat);
    eyeBridge.scale.set(1.0, 1.12, 0.52);
    eyeBridge.position.set(0, 0.055, 0.38);
    headGroup.add(eyeBridge);
  }

  const irises: THREE.Group[] = [];
  const eyelids: THREE.Group[] = [];
  const brows: THREE.Mesh[] = [];
  const lidGeo = new THREE.SphereGeometry(0.145, 18, 12, 0.08, Math.PI - 0.16, 0, Math.PI * 0.96);
  lidGeo.translate(0, -0.145, 0);

  [-0.125, 0.125].forEach((ex, idx) => {
    const eyeballGroup = new THREE.Group();
    eyeballGroup.position.set(characterId === 'sage' ? ex * 0.88 : ex, characterId === 'sage' ? 0.03 : 0.06, characterId === 'sage' ? 0.28 : 0.38);
    eyeballGroup.scale.set(characterId === 'sage' ? 0.68 : 0.9, characterId === 'sage' ? 0.82 : 1.22, 0.54);
    eyeballGroup.rotation.y = idx === 0 ? -0.1 : 0.1;
    headGroup.add(eyeballGroup);

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.14, 20, 18), scleraMat);
    eyeballGroup.add(sclera);

    const irisPivot = new THREE.Group();
    const irisMesh = new THREE.Mesh(new THREE.SphereGeometry(characterId === 'sage' ? 0.1 : 0.085, 14, 14), eyeMat);
    irisMesh.scale.set(0.9, 1.12, 0.5);
    irisMesh.position.set(0, 0, 0.108);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(characterId === 'sage' ? 0.048 : 0.044, 10, 10), pupilMat);
    pupil.scale.set(0.9, 1.12, 0.4);
    pupil.position.set(0, 0, 0.13);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), glintMat);
    glint.position.set(-0.025, 0.032, 0.145);
    irisPivot.add(irisMesh, pupil, glint);
    eyeballGroup.add(irisPivot);
    irises.push(irisPivot);

    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.145, 0);
    lidPivot.scale.set(1, 0.03, 1);
    lidPivot.add(new THREE.Mesh(lidGeo, eyelidMat));
    eyeballGroup.add(lidPivot);
    eyelids.push(lidPivot);

    const brow = new THREE.Mesh(
      new THREE.CapsuleGeometry(characterId === 'sage' ? 0.018 : 0.032, characterId === 'sage' ? 0.13 : 0.18, 6, 10),
      characterId === 'sage' ? soleMat : furMat
    );
    brow.rotation.z =
      idx === 0
        ? Math.PI / 2 - (characterId === 'shadow' || characterId === 'knuckles' ? 0.22 : 0.08)
        : Math.PI / 2 + (characterId === 'shadow' || characterId === 'knuckles' ? 0.22 : 0.08);
    brow.position.set(characterId === 'sage' ? ex * 0.88 : ex * 0.98, characterId === 'sage' ? 0.17 : 0.24, characterId === 'sage' ? 0.275 : 0.38);
    headGroup.add(brow);
    brows.push(brow);
  });

  if (characterId === 'sage') {
    // Subtle nose & calm digital lips
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), skinMat);
    nose.position.set(0, -0.05, 0.31);
    headGroup.add(nose);
  } else if (characterId === 'knuckles') {
    // Iconic sculpted echidna muzzle + tapered snout bridge + fierce brow ridge
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 18), skinMat);
    muzzle.scale.set(1.22, 0.74, 0.94);
    muzzle.position.set(0, -0.11, 0.34);
    headGroup.add(muzzle);

    const snoutBridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.16, 8, 12), furMat);
    snoutBridge.rotation.x = 0.72;
    snoutBridge.position.set(0, 0.025, 0.415);
    headGroup.add(snoutBridge);

    const nose = new THREE.Mesh(
      new THREE.SphereGeometry(0.058, 14, 14),
      new THREE.MeshStandardMaterial({ color: 0x09090d, roughness: 0.12, metalness: 0.42 })
    );
    nose.scale.set(1.05, 0.8, 1.38);
    nose.position.set(0, -0.038, 0.545);
    headGroup.add(nose);
  } else {
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.23, 18, 18), skinMat);
    muzzle.scale.set(1.24, 0.7, 0.82);
    muzzle.position.set(0, -0.11, 0.33);
    headGroup.add(muzzle);

    if (characterId === 'tails') {
      [-0.23, 0.23].forEach((cx, ci) => {
        const cheek = new THREE.Mesh(new THREE.ConeGeometry(0.088, 0.22, 8), gloveMat);
        cheek.position.set(cx, -0.12, 0.18);
        cheek.rotation.z = ci === 0 ? 1.15 : -1.15;
        cheek.rotation.x = 0.25;
        headGroup.add(cheek);
      });
    }

    const nose = new THREE.Mesh(
      new THREE.SphereGeometry(0.056, 12, 12),
      new THREE.MeshStandardMaterial({ color: 0x0b0b10, roughness: 0.14, metalness: 0.38 })
    );
    nose.scale.set(0.95, 0.8, 1.32);
    nose.position.set(0, -0.04, 0.52);
    headGroup.add(nose);
  }

  // Blaze ruby forehead gem
  if (characterId === 'blaze') {
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.06, 0),
      new THREE.MeshStandardMaterial({ color: 0xff1e42, emissive: 0xd90429, emissiveIntensity: 1.2 })
    );
    gem.position.set(0, 0.22, 0.41);
    headGroup.add(gem);
  }

  // Ears
  const makeEar = (side: number) => {
    const earPivot = new THREE.Group();
    if (characterId === 'knuckles' || characterId === 'sage') {
      return earPivot;
    }
    const tall = characterId === 'tails' || characterId === 'blaze';
    earPivot.position.set(side * 0.27, 0.36, 0.02);
    earPivot.rotation.z = -side * (tall ? 0.28 : 0.38);
    earPivot.rotation.x = 0.14;
    const outer = new THREE.Mesh(new THREE.ConeGeometry(tall ? 0.12 : 0.125, tall ? 0.34 : 0.27, 10), furMat);
    outer.position.y = 0.09;
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.068, tall ? 0.22 : 0.18, 8), skinMat);
    inner.position.set(0, 0.08, 0.046);
    earPivot.add(outer, inner);
    headGroup.add(earPivot);
    return earPivot;
  };
  const leftEar = makeEar(-1);
  const rightEar = makeEar(1);

  // Character-Distinctive Quills / Hair / Dreadlocks
  const quills: QuillPart[] = [];
  if (characterId === 'shadow') {
    const specs = [
      { pos: [0, 0.3, -0.16], rot: [-0.36, 0, 0], len: 0.94, r: 0.2, curve: -0.18 },
      { pos: [-0.22, 0.22, -0.16], rot: [-0.52, 0.36, 0.34], len: 0.86, r: 0.17, curve: -0.16 },
      { pos: [0.22, 0.22, -0.16], rot: [-0.52, -0.36, -0.34], len: 0.86, r: 0.17, curve: -0.16 },
      { pos: [-0.26, -0.02, -0.16], rot: [-1.02, 0.52, 0.38], len: 0.68, r: 0.14, curve: 0.12 },
      { pos: [0.26, -0.02, -0.16], rot: [-1.02, -0.52, -0.38], len: 0.68, r: 0.14, curve: 0.12 },
    ];
    specs.forEach((q, idx) => {
      const mesh = new THREE.Mesh(makeCurvedQuillGeometry(q.r, q.len, q.curve), furMat);
      mesh.position.set(q.pos[0], q.pos[1], q.pos[2]);
      mesh.rotation.set(q.rot[0], q.rot[1], q.rot[2]);
      headGroup.add(mesh);
      if (idx < 3) {
        const stripe = new THREE.Mesh(makeCurvedQuillGeometry(q.r * 0.52, q.len * 0.88, q.curve), trimAccentMat);
        stripe.position.set(0, 0.04, 0.065);
        mesh.add(stripe);
      }
      quills.push({ mesh, baseRotX: q.rot[0], baseRotY: q.rot[1], baseRotZ: q.rot[2] });
    });
  } else if (characterId === 'knuckles') {
    // Full Echidna Dreadlocks Redesign: temple side-locks, crown sweep, and thick layered rear dreads with gold rings
    const dreadSpecs = [
      // Prominent cheek/temple framing locks (left & right)
      { pos: [-0.36, -0.08, 0.14], rot: [0.22, 0.18, 0.38], r: 0.135, len: 0.76, curve: -0.14, ring: true },
      { pos: [0.36, -0.08, 0.14], rot: [0.22, -0.18, -0.38], r: 0.135, len: 0.76, curve: -0.14, ring: true },
      // Mid-side swept dreadlocks
      { pos: [-0.41, 0.02, -0.06], rot: [-0.14, 0.22, 0.44], r: 0.13, len: 0.84, curve: 0.08, ring: true },
      { pos: [0.41, 0.02, -0.06], rot: [-0.14, -0.22, -0.44], r: 0.13, len: 0.84, curve: 0.08, ring: true },
      // Rear thick echidna dreadlocks fanning cleanly down the neck & shoulders
      { pos: [-0.26, 0.06, -0.26], rot: [-0.55, 0.28, 0.26], r: 0.135, len: 0.88, curve: 0.16, ring: false },
      { pos: [0.26, 0.06, -0.26], rot: [-0.55, -0.28, -0.26], r: 0.135, len: 0.88, curve: 0.16, ring: false },
      { pos: [-0.1, 0.12, -0.31], rot: [-0.62, 0.1, 0.08], r: 0.14, len: 0.9, curve: 0.18, ring: true },
      { pos: [0.1, 0.12, -0.31], rot: [-0.62, -0.1, -0.08], r: 0.14, len: 0.9, curve: 0.18, ring: true },
      // Crown-top sweeping dreadlocks
      { pos: [-0.16, 0.34, -0.12], rot: [-0.95, 0.16, 0.24], r: 0.125, len: 0.82, curve: 0.2, ring: false },
      { pos: [0.16, 0.34, -0.12], rot: [-0.95, -0.16, -0.24], r: 0.125, len: 0.82, curve: 0.2, ring: false },
    ];
    dreadSpecs.forEach((d) => {
      const mesh = new THREE.Mesh(makeCurvedQuillGeometry(d.r, d.len, d.curve), furMat);
      mesh.position.set(d.pos[0], d.pos[1], d.pos[2]);
      mesh.rotation.set(d.rot[0], d.rot[1], d.rot[2]);
      // Flip cone orientation downward so thick root attaches at crown/temples and tapered tips hang down/back
      mesh.rotateX(Math.PI);
      const tipCap = new THREE.Mesh(new THREE.SphereGeometry(d.r * 0.72, 10, 10), furMat);
      tipCap.position.set(0, d.len * 0.18, 0);
      mesh.add(tipCap);
      if (d.ring) {
        const band = new THREE.Mesh(new THREE.TorusGeometry(d.r * 0.94, 0.022, 6, 14), goldMat);
        band.rotation.x = Math.PI / 2;
        band.position.y = d.len * 0.36;
        mesh.add(band);
      }
      headGroup.add(mesh);
      quills.push({
        mesh,
        baseRotX: mesh.rotation.x,
        baseRotY: mesh.rotation.y,
        baseRotZ: mesh.rotation.z,
      });
    });
  } else if (characterId === 'silver') {
    // Swept-up 5-crest Maple-leaf forehead quills + back quills
    const crests = [
      { pos: [0, 0.36, 0.14], rot: [0.22, 0, 0], len: 0.64 },
      { pos: [-0.14, 0.32, 0.12], rot: [0.2, 0, 0.42], len: 0.58 },
      { pos: [0.14, 0.32, 0.12], rot: [0.2, 0, -0.42], len: 0.58 },
      { pos: [-0.22, 0.14, -0.18], rot: [-0.85, 0.35, 0.3], len: 0.72 },
      { pos: [0.22, 0.14, -0.18], rot: [-0.85, -0.35, -0.3], len: 0.72 },
    ];
    crests.forEach((q) => {
      const mesh = new THREE.Mesh(makeCurvedQuillGeometry(0.14, q.len, 0.08), furMat);
      mesh.position.set(q.pos[0], q.pos[1], q.pos[2]);
      mesh.rotation.set(q.rot[0], q.rot[1], q.rot[2]);
      headGroup.add(mesh);
      quills.push({ mesh, baseRotX: q.rot[0], baseRotY: q.rot[1], baseRotZ: q.rot[2] });
    });
  } else if (characterId === 'tails') {
    [-0.055, 0, 0.055].forEach((bx, idx) => {
      const bang = new THREE.Mesh(makeCurvedQuillGeometry(0.055, 0.24 - Math.abs(idx - 1) * 0.03, 0.06), furMat);
      bang.position.set(bx, 0.26, 0.3);
      bang.rotation.set(0.65, 0, -bx * 2.0);
      headGroup.add(bang);
      quills.push({ mesh: bang, baseRotX: 0.65, baseRotY: 0, baseRotZ: -bx * 2.0 });
    });
  } else if (characterId === 'blaze') {
    const ponytail = new THREE.Mesh(makeCurvedQuillGeometry(0.14, 0.75, 0.16), furMat);
    ponytail.position.set(0, 0.28, -0.26);
    ponytail.rotation.set(-0.85, 0, 0);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.03, 8, 16), goldMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.12;
    ponytail.add(band);
    headGroup.add(ponytail);
    quills.push({ mesh: ponytail, baseRotX: -0.85, baseRotY: 0, baseRotZ: 0 });
  } else if (characterId === 'sage') {
    // Detailed Silver-White Asymmetrical Bob Hair with Sweeping Bangs & Back Layers
    const hairMat = new THREE.MeshPhysicalMaterial({
      color: 0xf1f5f9,
      roughness: 0.28,
      sheen: 0.85,
      sheenColor: new THREE.Color(0xffffff),
    });
    const hairCrown = new THREE.Mesh(
      new THREE.SphereGeometry(0.355, 22, 18, 0, Math.PI * 2, 0, Math.PI * 0.65),
      hairMat
    );
    hairCrown.position.set(0, 0.05, -0.02);
    hairCrown.rotation.x = -0.18;
    headGroup.add(hairCrown);

    const backBob = new THREE.Mesh(
      new THREE.CylinderGeometry(0.33, 0.38, 0.48, 20, 1, false, Math.PI * 0.56, Math.PI * 0.88),
      hairMat
    );
    backBob.position.set(0, -0.15, -0.05);
    headGroup.add(backBob);

    const bangSpecs = [
      { pos: [-0.11, 0.17, 0.26], rot: [0.46, 0.18, 0.34], len: 0.42, r: 0.092, curve: 0.09 },
      { pos: [0.02, 0.2, 0.28], rot: [0.54, -0.12, 0.26], len: 0.36, r: 0.088, curve: 0.08 },
      { pos: [0.18, 0.08, 0.21], rot: [0.32, -0.4, -0.22], len: 0.48, r: 0.092, curve: 0.09 },
      { pos: [-0.24, 0.02, 0.12], rot: [0.22, 0.42, 0.24], len: 0.5, r: 0.095, curve: 0.08 },
      { pos: [0, 0.06, -0.28], rot: [-1.18, 0, 0], len: 0.45, r: 0.12, curve: 0.06 },
    ];
    bangSpecs.forEach((b) => {
      const strand = new THREE.Mesh(makeCurvedQuillGeometry(b.r, b.len, b.curve), hairMat);
      strand.position.set(b.pos[0], b.pos[1], b.pos[2]);
      strand.rotation.set(b.rot[0], b.rot[1], b.rot[2]);
      headGroup.add(strand);
      quills.push({ mesh: strand, baseRotX: b.rot[0], baseRotY: b.rot[1], baseRotZ: b.rot[2] });
    });

    const hairPin = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.032, 0.035), trimAccentMat);
    hairPin.position.set(-0.24, 0.2, 0.16);
    hairPin.rotation.z = 0.42;
    headGroup.add(hairPin);
  } else {
    const specs = [
      { pos: [0, 0.25, -0.22], rot: [-0.72, 0, 0], len: 0.86, r: 0.19, curve: 0.22 },
      { pos: [0, 0.03, -0.28], rot: [-1.14, 0, 0], len: 0.82, r: 0.18, curve: 0.2 },
      { pos: [-0.22, 0.13, -0.22], rot: [-0.95, 0.38, 0.24], len: 0.72, r: 0.15, curve: 0.16 },
      { pos: [0.22, 0.13, -0.22], rot: [-0.95, -0.38, -0.24], len: 0.72, r: 0.15, curve: 0.16 },
    ];
    specs.forEach((q) => {
      const mesh = new THREE.Mesh(makeCurvedQuillGeometry(q.r, q.len, q.curve), furMat);
      mesh.position.set(q.pos[0], q.pos[1], q.pos[2]);
      mesh.rotation.set(q.rot[0], q.rot[1], q.rot[2]);
      headGroup.add(mesh);
      quills.push({ mesh, baseRotX: q.rot[0], baseRotY: q.rot[1], baseRotZ: q.rot[2] });
    });
  }

  // 3. Customizable Head Accessories (Goggles, Cyber Visor, Crown, Headphones)
  if (custom.hat === 'goggles') {
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.025, 8, 24), soleMat);
    strap.rotation.x = Math.PI / 2 - 0.32;
    strap.position.set(0, 0.2, 0);
    headGroup.add(strap);
    const lensMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.5,
      roughness: 0.1,
      clearcoat: 1.0,
    });
    [-0.13, 0.13].forEach((gx) => {
      const frame = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.055, 14), goldMat);
      frame.rotation.x = Math.PI / 2 - 0.3;
      frame.position.set(gx, 0.28, 0.31);
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.062, 14), lensMat);
      lens.rotation.x = Math.PI / 2 - 0.3;
      lens.position.set(gx, 0.28, 0.314);
      headGroup.add(frame, lens);
    });
  } else if (custom.hat === 'visor') {
    const visorMat = new THREE.MeshPhysicalMaterial({
      color: auraCol,
      emissive: auraCol,
      emissiveIntensity: 0.9,
      transparent: true,
      opacity: 0.72,
      roughness: 0.08,
    });
    const visor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.44, 0.44, 0.16, 20, 1, true, -Math.PI * 0.32, Math.PI * 0.64),
      visorMat
    );
    visor.position.set(0, 0.08, 0.06);
    headGroup.add(visor);
  } else if (custom.hat === 'crown') {
    const crownGroup = new THREE.Group();
    crownGroup.position.set(0, 0.52, 0.02);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.03, 8, 20), goldMat);
    band.rotation.x = Math.PI / 2;
    crownGroup.add(band);
    for (let s = 0; s < 5; s++) {
      const ang = (s / 5) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.14, 4), goldMat);
      spike.position.set(Math.cos(ang) * 0.19, 0.07, Math.sin(ang) * 0.19);
      crownGroup.add(spike);
    }
    headGroup.add(crownGroup);
  } else if (custom.hat === 'headphones') {
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.032, 8, 24, Math.PI), soleMat);
    arc.position.set(0, 0.06, 0);
    headGroup.add(arc);
    [-0.45, 0.45].forEach((hx) => {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.09, 14), soleMat);
      cup.rotation.z = Math.PI / 2;
      cup.position.set(hx, 0.06, 0.02);
      const glowRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 6, 16), trimAccentMat);
      glowRing.rotation.y = Math.PI / 2;
      glowRing.position.set(hx + (hx > 0 ? 0.048 : -0.048), 0.06, 0.02);
      headGroup.add(cup, glowRing);
    });
  }

  // 4. Customizable Back Gear (Jetpack, Energy Wings, Heroic Scarf)
  if (custom.backGear === 'jetpack') {
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.18), soleMat);
    pack.position.set(0, 0.04, -0.32);
    bodyGroup.add(pack);
    [-0.12, 0.12].forEach((tx) => {
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, 0.42, 10), goldMat);
      pod.position.set(tx, 0.02, -0.38);
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.06, 0.28, 10),
        new THREE.MeshBasicMaterial({ color: auraHex, transparent: true, opacity: 0.85 })
      );
      flame.rotation.x = Math.PI;
      flame.position.set(tx, -0.32, -0.38);
      bodyGroup.add(pod, flame);
    });
  } else if (custom.backGear === 'wings') {
    const wingMat = new THREE.MeshBasicMaterial({
      color: auraHex,
      transparent: true,
      opacity: 0.56,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    [-1, 1].forEach((side) => {
      const wing = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.44), wingMat);
      wing.position.set(side * 0.56, 0.22, -0.26);
      wing.rotation.y = -side * 0.38;
      wing.rotation.z = side * 0.32;
      bodyGroup.add(wing);
    });
  } else if (custom.backGear === 'scarf') {
    const scarfCollar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.055, 8, 18), trimAccentMat);
    scarfCollar.rotation.x = Math.PI / 2;
    scarfCollar.position.set(0, 0.26, 0.02);
    const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.85), trimAccentMat);
    scarfTail.position.set(0.06, 0.14, -0.46);
    scarfTail.rotation.x = -0.24;
    bodyGroup.add(scarfCollar, scarfTail);
  }

  // 5. Two-Segment Articulated Arms + Character Gloves / Inhibitor Rings
  const armMat = characterId === 'sonic' ? skinMat : furMat;
  const makeArm = (side: number) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.31, 0.22, 0);

    const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.066, 0.24, 6, 10), armMat);
    upperArm.position.set(side * 0.04, -0.13, 0);
    upperArm.rotation.z = side * 0.22;
    shoulder.add(upperArm);

    const forearm = new THREE.Group();
    forearm.position.set(side * 0.08, -0.26, 0);
    shoulder.add(forearm);

    const lowerArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.22, 6, 10), armMat);
    lowerArm.position.set(side * 0.02, -0.12, 0.03);
    lowerArm.rotation.x = -0.22;
    forearm.add(lowerArm);

    const cuffMat = characterId === 'shadow' ? goldMat : characterId === 'silver' ? trimAccentMat : gloveMat;
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.044, 8, 14), cuffMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.set(side * 0.03, -0.24, 0.05);
    forearm.add(cuff);

    if (characterId === 'knuckles') {
      // Iconic oversized echidna boxing-mitten gloves with thumb pod & sharp twin knuckle spikes
      const mitten = new THREE.Mesh(new THREE.SphereGeometry(0.195, 16, 16), gloveMat);
      mitten.scale.set(1.06, 1.02, 1.24);
      mitten.position.set(side * 0.03, -0.36, 0.09);
      forearm.add(mitten);

      const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.1, 6, 10), gloveMat);
      thumb.position.set(-side * 0.13 + side * 0.03, -0.33, 0.12);
      thumb.rotation.z = side * 0.65;
      forearm.add(thumb);

      [-0.07, 0.07].forEach((kx) => {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.145, 10), gloveMat);
        spike.rotation.x = Math.PI / 2;
        spike.position.set(side * 0.03 + kx, -0.36, 0.32);
        forearm.add(spike);
      });
    } else {
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 14), gloveMat);
      hand.scale.set(0.95, 1.05, 1.15);
      hand.position.set(side * 0.03, -0.34, 0.08);
      forearm.add(hand);
    }

    return { shoulder, forearm };
  };
  const leftArmParts = makeArm(-1);
  const rightArmParts = makeArm(1);
  bodyGroup.add(leftArmParts.shoulder, rightArmParts.shoulder);

  // 6. Two-Segment Articulated Legs + Character-Unique Shoes (Shadow Air Shoes & Knuckles Cleats)
  const jetFlames: THREE.Mesh[] = [];
  const makeLeg = (side: number) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.145, -0.28, 0);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.22, 6, 10), characterId === 'sage' ? soleMat : furMat);
    thigh.position.set(0, -0.12, 0);
    hip.add(thigh);

    const shin = new THREE.Group();
    shin.position.set(0, -0.26, 0);
    hip.add(shin);

    const calf = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.22, 6, 10), characterId === 'sage' ? soleMat : furMat);
    calf.position.set(0, -0.12, 0);
    shin.add(calf);

    const sockCuff = new THREE.Mesh(
      new THREE.TorusGeometry(0.115, 0.042, 8, 14),
      characterId === 'shadow'
        ? goldMat
        : characterId === 'knuckles'
        ? goldMat
        : characterId === 'silver'
        ? trimAccentMat
        : gloveMat
    );
    sockCuff.rotation.x = Math.PI / 2;
    sockCuff.position.set(0, -0.24, 0);
    shin.add(sockCuff);

    const shoeGroup = new THREE.Group();
    shoeGroup.position.set(0, -0.32, 0.02);
    shin.add(shoeGroup);

    if (characterId === 'shadow') {
      // Shadow's Iconic Rocket Air Shoes (White aero hull, black tongue, crimson jet trim, side thrusters & underside flames)
      const airShellMat = new THREE.MeshPhysicalMaterial({
        color: 0xf8fafc,
        roughness: 0.2,
        metalness: 0.18,
        clearcoat: 0.85,
      });
      const crimsonJetMat = new THREE.MeshStandardMaterial({
        color: 0xdc2626,
        emissive: 0x991b1b,
        emissiveIntensity: 0.45,
        roughness: 0.28,
        metalness: 0.45,
      });

      const shoeUpper = new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.34, 10, 16), airShellMat);
      shoeUpper.rotation.x = Math.PI / 2;
      shoeUpper.scale.set(1.08, 1.0, 0.96);
      shoeUpper.position.set(0, 0.0, 0.09);
      shoeGroup.add(shoeUpper);

      const blackTongue = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.14, 0.26), soleMat);
      blackTongue.position.set(0, 0.06, -0.02);
      shoeGroup.add(blackTongue);

      const crimsonStripe = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.07, 0.42), crimsonJetMat);
      crimsonStripe.position.set(0, -0.01, 0.08);
      shoeGroup.add(crimsonStripe);

      // Twin lateral hover turbine pods
      [-0.17, 0.17].forEach((tx) => {
        const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.082, 0.28, 12), soleMat);
        pod.rotation.x = Math.PI / 2 + 0.22;
        pod.position.set(tx, -0.04, 0.04);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.076, 0.018, 6, 14), crimsonJetMat);
        rim.position.set(tx, -0.07, -0.1);
        shoeGroup.add(pod, rim);
      });

      // Heavy hover sole + underside twin jet nozzles & animated plasma flame cones
      const hoverSole = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.075, 0.56), soleMat);
      hoverSole.position.set(0, -0.13, 0.09);
      shoeGroup.add(hoverSole);

      [-0.08, 0.08].forEach((nx) => {
        const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.08, 10), goldMat);
        nozzle.position.set(nx, -0.17, 0.02);
        shoeGroup.add(nozzle);

        const flameMat = new THREE.MeshBasicMaterial({
          color: 0xff7b29,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const flame = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.44, 10), flameMat);
        flame.rotation.x = Math.PI + 0.38;
        flame.position.set(nx, -0.34, -0.12);
        flame.visible = false;
        shoeGroup.add(flame);
        jetFlames.push(flame);
      });
    } else if (characterId === 'knuckles') {
      // Iconic Knuckles Boots: Red upper, Yellow ankle collar, Green mid-band, Grey Lego-plate sole & silver rivets
      const greenBandMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.35, metalness: 0.12 });
      const silverMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.92 });
      const heavySoleMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.65, metalness: 0.35 });

      const shoeBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.3, 8, 14), shoeMat);
      shoeBody.rotation.x = Math.PI / 2;
      shoeBody.position.set(0, -0.015, 0.09);
      shoeGroup.add(shoeBody);

      const greenBand = new THREE.Mesh(new THREE.BoxGeometry(0.295, 0.11, 0.16), greenBandMat);
      greenBand.position.set(0, 0.01, 0.05);
      shoeGroup.add(greenBand);

      const yellowToeCap = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, 0.16), goldMat);
      yellowToeCap.position.set(0, 0.01, 0.21);
      shoeGroup.add(yellowToeCap);

      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.075, 0.54), heavySoleMat);
      sole.position.set(0, -0.125, 0.09);
      shoeGroup.add(sole);

      [-0.07, 0.07].forEach((rx) => {
        const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.04, 6), silverMat);
        rivet.position.set(rx, 0.11, 0.12);
        shoeGroup.add(rivet);
      });
    } else {
      const shoeBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.28, 8, 14), shoeMat);
      shoeBody.rotation.x = Math.PI / 2;
      shoeBody.position.set(0, -0.02, 0.09);
      shoeGroup.add(shoeBody);

      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.5), soleMat);
      sole.position.set(0, -0.12, 0.1);
      shoeGroup.add(sole);

      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.08, 0.11), gloveMat);
      stripe.position.set(0, 0, 0.08);
      shoeGroup.add(stripe);

      const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.09, 0.075), goldMat);
      buckle.position.set(side * 0.138, -0.01, 0.07);
      shoeGroup.add(buckle);
    }

    return { hip, shin, shoeGroup };
  };
  const leftLegParts = makeLeg(-1);
  const rightLegParts = makeLeg(1);
  bodyGroup.add(leftLegParts.hip, rightLegParts.hip);

  // 7. Spinball + Boost Cone + Mach Ring (tinted by custom auraColor!)
  const spinBall = new THREE.Group();
  const spinOuterMat = new THREE.MeshStandardMaterial({
    color: auraHex,
    emissive: auraHex,
    emissiveIntensity: 0.9,
    roughness: 0.2,
    metalness: 0.4,
    transparent: true,
    opacity: 0.58,
  });
  const spinOuter = new THREE.Mesh(new THREE.SphereGeometry(0.62, 18, 18), spinOuterMat);
  const spinCore = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), furMat);
  const spinRingMat = new THREE.MeshBasicMaterial({
    color: auraHex,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const spinRingA = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.032, 8, 24), spinRingMat);
  spinRingA.rotation.x = Math.PI * 0.35;
  const spinRingB = new THREE.Mesh(new THREE.TorusGeometry(0.71, 0.028, 8, 24), spinRingMat);
  spinRingB.rotation.y = Math.PI * 0.42;
  spinBall.add(spinCore, spinOuter, spinRingA, spinRingB);
  spinBall.visible = false;
  bodyGroup.add(spinBall);

  const boostConeGeom = new THREE.ConeGeometry(0.95, 2.6, 20, 1, true);
  boostConeGeom.rotateX(Math.PI / 2);
  boostConeGeom.translate(0, 0, -0.32);
  const boostCone = new THREE.Mesh(
    boostConeGeom,
    new THREE.MeshBasicMaterial({
      color: auraHex,
      transparent: true,
      opacity: 0.36,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  boostCone.visible = false;
  bodyGroup.add(boostCone);

  const boostOuterGeom = new THREE.ConeGeometry(1.48, 3.6, 20, 1, true);
  boostOuterGeom.rotateX(Math.PI / 2);
  boostOuterGeom.translate(0, 0, -0.65);
  const boostConeOuter = new THREE.Mesh(
    boostOuterGeom,
    new THREE.MeshBasicMaterial({
      color: auraHex,
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  boostConeOuter.visible = false;
  bodyGroup.add(boostConeOuter);

  const machRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.96, 0.06, 8, 28),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  machRing.position.set(0, 0.05, 0.35);
  machRing.visible = false;
  bodyGroup.add(machRing);

  const auraLight = new THREE.PointLight(auraHex, 0, 10);
  auraLight.position.set(0, 0.3, 0);
  bodyGroup.add(auraLight);

  const abilityShieldMesh = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.16, 1),
    new THREE.MeshBasicMaterial({
      color: auraHex,
      transparent: true,
      opacity: 0.36,
      wireframe: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  abilityShieldMesh.visible = false;
  bodyGroup.add(abilityShieldMesh);

  const parryRingMesh = new THREE.Mesh(
    new THREE.TorusGeometry(1.22, 0.06, 8, 32),
    new THREE.MeshBasicMaterial({
      color: auraHex,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  parryRingMesh.rotation.x = Math.PI / 2;
  parryRingMesh.visible = false;
  bodyGroup.add(parryRingMesh);

  const origFurColor = furMat.color.clone();
  const origSheenColor = furMat.sheenColor.clone();

  const setSuperMode = (active: boolean) => {
    if (active) {
      furMat.color.setHex(0xffd23f);
      furMat.emissive.setHex(0x995500);
      furMat.emissiveIntensity = 0.42;
      furMat.sheenColor.setHex(0xfef08a);
      eyeMat.emissive.setHex(0xff1122);
      auraLight.color.setHex(0xffd23f);
      (boostCone.material as THREE.MeshBasicMaterial).color.setHex(0xffdf6b);
      (boostConeOuter.material as THREE.MeshBasicMaterial).color.setHex(0xffa800);
      (machRing.material as THREE.MeshBasicMaterial).color.setHex(0xfff5b8);
      spinOuterMat.color.setHex(0xffdf6b);
      spinOuterMat.emissive.setHex(0xff9900);
      spinRingMat.color.setHex(0xfef08a);
    } else {
      furMat.color.copy(origFurColor);
      furMat.emissive.setHex(0x000000);
      furMat.emissiveIntensity = 0;
      furMat.sheenColor.copy(origSheenColor);
      eyeMat.emissive.copy(eyeCol);
      auraLight.color.setHex(auraHex);
      (boostCone.material as THREE.MeshBasicMaterial).color.setHex(auraHex);
      (boostConeOuter.material as THREE.MeshBasicMaterial).color.setHex(auraHex);
      (machRing.material as THREE.MeshBasicMaterial).color.setHex(0xffffff);
      spinOuterMat.color.setHex(auraHex);
      spinOuterMat.emissive.setHex(auraHex);
      spinRingMat.color.setHex(auraHex);
    }
  };

  return {
    root,
    bodyGroup,
    headGroup,
    quills,
    leftEar,
    rightEar,
    leftIris: irises[0],
    rightIris: irises[1],
    leftEyelid: eyelids[0],
    rightEyelid: eyelids[1],
    leftBrow: brows[0],
    rightBrow: brows[1],
    leftArm: leftArmParts.shoulder,
    rightArm: rightArmParts.shoulder,
    leftForearm: leftArmParts.forearm,
    rightForearm: rightArmParts.forearm,
    leftLeg: leftLegParts.hip,
    rightLeg: rightLegParts.hip,
    leftShin: leftLegParts.shin,
    rightShin: rightLegParts.shin,
    leftShoe: leftLegParts.shoeGroup,
    rightShoe: rightLegParts.shoeGroup,
    spinBall,
    boostCone,
    boostConeOuter,
    machRing,
    furMat,
    eyeMat,
    auraLight,
    twinTails,
    runeRings,
    sageOrbs,
    abilityShieldMesh,
    parryRingMesh,
    jetFlames: jetFlames.length > 0 ? jetFlames : undefined,
    customAuraHex: auraHex,
    setSuperMode,
  };
}

