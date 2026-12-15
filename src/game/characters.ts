import * as THREE from 'three';
import { ProceduralTextures } from './shaders';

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
  furMat: THREE.MeshPhysicalMaterial;
  eyeMat: THREE.MeshPhysicalMaterial;
  auraLight: THREE.PointLight;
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

  // Supersonic Cyan Boost Shock Cone (subtle, soft additive)
  const boostConeGeom = new THREE.ConeGeometry(0.82, 2.2, 24, 1, true);
  boostConeGeom.rotateX(Math.PI / 2);
  boostConeGeom.translate(0, 0, -0.4);
  const boostCone = new THREE.Mesh(
    boostConeGeom,
    new THREE.MeshBasicMaterial({
      color: 0x22e8ff,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  boostCone.visible = false;
  bodyGroup.add(boostCone);

  const auraLight = new THREE.PointLight(0x00c8ff, 0, 10);
  auraLight.position.set(0, 0.3, 0);
  bodyGroup.add(auraLight);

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
      (boostCone.material as THREE.MeshBasicMaterial).color.setHex(0x22e8ff);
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
    furMat,
    eyeMat,
    auraLight,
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

export function createSageModel(): THREE.Group {
  const group = new THREE.Group();
  const dressMat = new THREE.MeshStandardMaterial({
    color: 0x10131e,
    roughness: 0.35,
    metalness: 0.55,
  });
  const runeMat = new THREE.MeshStandardMaterial({
    color: 0xff2244,
    emissive: 0xff1133,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0xe6ecf5, roughness: 0.3 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf4e4dc, roughness: 0.55 });

  // Levitating hologram gown
  const dress = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.15, 16), dressMat);
  dress.position.y = 0.95;
  dress.castShadow = true;
  group.add(dress);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 16), skinMat);
  head.position.y = 1.72;
  group.add(head);

  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 16, 0, Math.PI * 2, 0, Math.PI * 0.68), hairMat);
  hair.position.set(0, 1.76, -0.03);
  hair.rotation.x = -0.2;
  group.add(hair);

  // Orbiting cyber data rings
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.025, 8, 32), runeMat);
  ring1.name = 'sageRing1';
  ring1.position.y = 1.15;
  ring1.rotation.x = Math.PI * 0.4;
  group.add(ring1);

  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.02, 8, 32), runeMat);
  ring2.name = 'sageRing2';
  ring2.position.y = 1.25;
  ring2.rotation.y = Math.PI * 0.35;
  group.add(ring2);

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
