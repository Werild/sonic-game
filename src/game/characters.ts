import * as THREE from 'three';
import { ProceduralTextures } from './shaders';
import { CharacterCustomization, PlayableCharacterId, ShoeStyle } from './types';

export interface QuillPart {
  mesh: THREE.Object3D;
  baseRotX: number;
  baseRotY: number;
  baseRotZ: number;
  stiffness?: number;
  damping?: number;
  weight?: number;
  phase?: number;
  curX?: number;
  curY?: number;
  curZ?: number;
  velX?: number;
  velY?: number;
  velZ?: number;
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
  tailMesh?: THREE.Object3D;
  runeRings?: THREE.Mesh[];
  sageOrbs?: THREE.Group[];
  abilityShieldMesh?: THREE.Mesh;
  parryRingMesh?: THREE.Mesh;
  jetFlames?: THREE.Mesh[];
  customAuraHex?: number;
  setSuperMode: (active: boolean) => void;
  updatePhysics: (
    dt: number,
    speed: number,
    vy: number,
    yawRate: number,
    grounded: boolean,
    elapsed: number,
    isSpinning?: boolean
  ) => void;
}

// ---------- Shared Sculpted Plush Geometry & Material Helpers ----------

function makeCurvedQuillGeometry(
  radius: number,
  length: number,
  curveDrop: number,
  widthRatio = 1.0
): THREE.BufferGeometry {
  const geom = new THREE.ConeGeometry(radius, length, 20, 12);
  // Sink thick root slightly inside parent mesh so seams never open during spring physics sway
  geom.translate(0, length * 0.42, 0);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = THREE.MathUtils.clamp(y / length, 0, 1);
    const bulge = Math.sin(t * Math.PI) * 0.22 + 1.0;
    const tipRound = t > 0.88 ? 1.0 - (t - 0.88) * 1.4 : 1.0;
    pos.setX(i, x * bulge * tipRound * widthRatio);
    pos.setZ(i, z * bulge * tipRound - t * t * curveDrop);
  }
  geom.computeVertexNormals();
  return geom;
}

function makeAthleticTorsoGeometry(widthScale = 1.0, bellyRound = 1.0): THREE.BufferGeometry {
  // Smooth rounded oval/pear torso (wider upper chest/shoulders, tapered hips, zero soda-can cylinder)
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, -0.35),
    new THREE.Vector2(0.14 * widthScale, -0.33),
    new THREE.Vector2(0.24 * widthScale, -0.24),
    new THREE.Vector2(0.285 * widthScale, -0.09),
    new THREE.Vector2(0.305 * widthScale * bellyRound, 0.05),
    new THREE.Vector2(0.295 * widthScale, 0.19),
    new THREE.Vector2(0.235 * widthScale, 0.29),
    new THREE.Vector2(0.13 * widthScale, 0.34),
    new THREE.Vector2(0.0, 0.35),
  ];
  const geo = new THREE.LatheGeometry(pts, 28);
  geo.computeVertexNormals();
  return geo;
}

function makeSculptedBellyGeometry(): THREE.BufferGeometry {
  // Clean teardrop belly patch with smooth edge proud of torso curvature (eliminates jagged seam intersections)
  const geo = new THREE.SphereGeometry(0.235, 28, 22);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    const yn = y / 0.235; // -1..1
    const taper = 1.0 - yn * 0.16;
    x *= 0.88 * taper;
    z *= 0.44;
    if (z > 0) z += 0.025 * Math.cos(yn * Math.PI * 0.48);
    pos.setXYZ(i, x, y * 1.12, z);
  }
  geo.computeVertexNormals();
  return geo;
}

function makeSculptedMuzzleGeometry(widthScale = 1.0): THREE.BufferGeometry {
  // Continuous smiling cheek-to-muzzle crescent with zero floating sphere seams
  const geo = new THREE.SphereGeometry(0.265, 32, 22);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const xn = x / 0.265; // -1..1
    x *= 1.24 * widthScale;
    y *= 0.62 - Math.abs(xn) * 0.08;
    // Slight upward cheek smile & gentle recess toward eye mask bridge
    y += Math.pow(Math.abs(xn), 1.6) * 0.032;
    if (z > 0) {
      z = z * 0.88 + Math.max(0, 1 - xn * xn) * 0.038;
      if (y > 0.02) z -= (y - 0.02) * 0.22;
    } else {
      z *= 0.56;
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

function makeSculptedEar(
  side: number,
  outerMat: THREE.Material,
  innerMat: THREE.Material,
  tall = false
): THREE.Group {
  const earPivot = new THREE.Group();
  earPivot.position.set(side * 0.295, tall ? 0.4 : 0.365, -0.02);
  earPivot.rotation.z = -side * (tall ? 0.24 : 0.36);
  earPivot.rotation.x = 0.08;
  earPivot.rotation.y = side * 0.14;

  const h = tall ? 0.36 : 0.29;
  const r = tall ? 0.135 : 0.14;

  // Sculpted plush triangular ear with rounded corners & fuller back (not flat razor cone!)
  const shape = new THREE.Shape();
  shape.moveTo(-r, -0.06);
  shape.quadraticCurveTo(-r * 0.96, h * 0.55, -r * 0.16, h * 0.94);
  shape.quadraticCurveTo(0, h * 1.04, r * 0.16, h * 0.94);
  shape.quadraticCurveTo(r * 0.96, h * 0.55, r, -0.06);
  shape.quadraticCurveTo(0, -0.1, -r, -0.06);

  const outerGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.072,
    bevelEnabled: true,
    bevelThickness: 0.036,
    bevelSize: 0.022,
    bevelSegments: 4,
    curveSegments: 12,
  });
  outerGeo.center();
  const outer = new THREE.Mesh(outerGeo, outerMat);
  outer.position.set(0, h * 0.34, 0);
  outer.castShadow = true;
  earPivot.add(outer);

  const innerShape = new THREE.Shape();
  const ir = r * 0.62;
  const ih = h * 0.72;
  innerShape.moveTo(-ir, -0.02);
  innerShape.quadraticCurveTo(-ir * 0.85, ih * 0.52, 0, ih * 0.92);
  innerShape.quadraticCurveTo(ir * 0.85, ih * 0.52, ir, -0.02);
  innerShape.quadraticCurveTo(0, -0.05, -ir, -0.02);

  const innerGeo = new THREE.ExtrudeGeometry(innerShape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 10,
  });
  innerGeo.center();
  const inner = new THREE.Mesh(innerGeo, innerMat);
  inner.position.set(0, h * 0.28, 0.048);
  earPivot.add(inner);

  return earPivot;
}

function makeRoundedSoleShape(halfW: number, heelZ: number, toeZ: number): THREE.Shape {
  // Smooth ergonomic sneaker footprint (replaces boxy flip-flop rectangles completely!)
  const s = new THREE.Shape();
  s.moveTo(-halfW * 0.78, heelZ + 0.02);
  s.bezierCurveTo(-halfW * 0.92, heelZ + 0.14, -halfW * 0.88, 0.06, -halfW * 1.02, toeZ - 0.16);
  s.bezierCurveTo(-halfW * 1.04, toeZ - 0.02, -halfW * 0.52, toeZ + 0.04, 0, toeZ + 0.04);
  s.bezierCurveTo(halfW * 0.52, toeZ + 0.04, halfW * 1.04, toeZ - 0.02, halfW * 1.02, toeZ - 0.16);
  s.bezierCurveTo(halfW * 0.88, 0.06, halfW * 0.92, heelZ + 0.14, halfW * 0.78, heelZ + 0.02);
  s.bezierCurveTo(halfW * 0.56, heelZ - 0.05, -halfW * 0.56, heelZ - 0.05, -halfW * 0.78, heelZ + 0.02);
  return s;
}

function makeContouredSoleGeometry(halfW: number, heelZ: number, toeZ: number, thickness: number): THREE.ExtrudeGeometry {
  const shape = makeRoundedSoleShape(halfW, heelZ, toeZ);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: thickness * 0.28,
    bevelSize: 0.014,
    bevelSegments: 3,
    curveSegments: 16,
  });
  // Rotate so shape lies flat in XZ plane, thickness along +Y
  geo.rotateX(Math.PI / 2);
  // Subtle rocker lift at toe tip for athletic forward speed stance
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i);
    if (z > toeZ - 0.14) {
      const t = (z - (toeZ - 0.14)) / 0.18;
      pos.setY(i, pos.getY(i) + t * t * 0.026);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

function makeSculptedSneakerUpperGeometry(radius = 0.14, length = 0.44): THREE.BufferGeometry {
  // Smooth plump rounded sneaker upper hugging the contoured sole (zero sharp cone tip)
  const geo = new THREE.SphereGeometry(radius, 28, 20);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const zn = z / radius; // -1 (heel) .. +1 (toe)
    // Elongate smoothly forward into plump rounded toe box
    z = zn * (length * 0.56) + (zn > 0 ? zn * 0.05 : 0);
    // Flatten underside snugly against midsole
    if (y < 0) y *= 0.46;
    else y *= 1.06;
    // Slight athletic taper toward toe
    const widthCurve = zn > 0 ? 1.0 - zn * 0.08 : 0.96 - Math.abs(zn) * 0.08;
    x *= widthCurve * 1.04;
    if (zn > 0.25 && y > 0) y *= 1.0 - (zn - 0.25) * 0.36;
    if (zn > 0.6) y += (zn - 0.6) * 0.032;
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

const characterIrisCache = new Map<string, THREE.CanvasTexture>();

function getOrCreateCharacterIrisTexture(
  hexColor: string,
  style: 'standard' | 'cat' | 'cyber' = 'standard'
): THREE.CanvasTexture {
  const key = `${hexColor.toLowerCase()}_${style}`;
  const cached = characterIrisCache.get(key);
  if (cached) return cached;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const base = new THREE.Color(hexColor);
  const dark = base.clone().multiplyScalar(0.28);
  const mid = base.clone().multiplyScalar(0.82);
  const bright = base.clone().lerp(new THREE.Color(0xffffff), 0.22);

  const g = ctx.createRadialGradient(128, 128, 10, 128, 128, 126);
  g.addColorStop(0, '#04070e');
  g.addColorStop(0.24, '#04070e');
  g.addColorStop(0.32, `#${dark.getHexString()}`);
  g.addColorStop(0.56, `#${bright.getHexString()}`);
  g.addColorStop(0.78, `#${mid.getHexString()}`);
  g.addColorStop(0.93, `#${dark.getHexString()}`);
  g.addColorStop(1, '#05080f');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 84; i++) {
    const a = (i / 84) * Math.PI * 2;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(255,255,255,0.28)' : 'rgba(0,0,0,0.28)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos(a) * 34, 128 + Math.sin(a) * 34);
    ctx.lineTo(128 + Math.cos(a) * 120, 128 + Math.sin(a) * 120);
    ctx.stroke();
  }

  ctx.fillStyle = '#04060c';
  ctx.beginPath();
  if (style === 'cat') {
    ctx.ellipse(128, 128, 18, 62, 0, 0, Math.PI * 2);
  } else {
    ctx.ellipse(128, 128, 36, 46, 0, 0, Math.PI * 2);
  }
  ctx.fill();

  if (style === 'cyber') {
    ctx.strokeStyle = 'rgba(255,255,255,0.68)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(128, 128, 56, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(255, 255, 255, 0.99)';
  ctx.beginPath();
  ctx.ellipse(86, 76, 26, 19, -0.44, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(224, 248, 255, 0.86)';
  ctx.beginPath();
  ctx.ellipse(166, 174, 11, 8, -0.32, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  characterIrisCache.set(key, tex);
  return tex;
}

function buildSphericalIrisGeo(radius: number, maxAlpha = 0.64, rings = 8, segs = 36): THREE.BufferGeometry {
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
      const ny = sinA * sa * 1.12;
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
}

const foxTailTexCache = new Map<string, THREE.CanvasTexture>();

function createFoxTailTexture(baseHex: string): THREE.CanvasTexture {
  const key = baseHex.toLowerCase();
  const cached = foxTailTexCache.get(key);
  if (cached) return cached;

  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Base orange/custom fur covering bottom (root, v=0) to top
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, w, h);

  // Darker fur root shading near bottom (y = h) for cozy attachment into torso
  const rootGrad = ctx.createLinearGradient(0, h, 0, h * 0.58);
  rootGrad.addColorStop(0, 'rgba(92, 34, 8, 0.36)');
  rootGrad.addColorStop(1, 'rgba(92, 34, 8, 0.0)');
  ctx.fillStyle = rootGrad;
  ctx.fillRect(0, h * 0.58, w, h * 0.42);

  // Subtle fur hair strokes across the orange body
  for (let i = 0; i < 650; i++) {
    const x = Math.random() * w;
    const y = h * (0.28 + Math.random() * 0.72);
    const len = 12 + Math.random() * 24;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(255, 224, 178, 0.22)' : 'rgba(130, 52, 12, 0.16)';
    ctx.lineWidth = 1.4 + Math.random() * 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (Math.random() - 0.5) * 4, y - len);
    ctx.stroke();
  }

  // Iconic fluffy zigzag cream-white fox tip at top (y = 0 .. ~0.40*h -> v = 0.60..1.0)
  const spikes = 7;
  const spikeW = w / spikes;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w, 0);
  for (let i = spikes; i >= 0; i--) {
    const sx = i * spikeW;
    ctx.lineTo(sx, h * 0.34);
    if (i > 0) {
      ctx.lineTo(sx - spikeW * 0.5, h * (0.43 + (i % 2 === 0 ? 0.035 : -0.015)));
    }
  }
  ctx.closePath();
  const tipGrad = ctx.createLinearGradient(0, 0, 0, h * 0.48);
  tipGrad.addColorStop(0, '#ffffff');
  tipGrad.addColorStop(0.75, '#faf7f0');
  tipGrad.addColorStop(1, '#f3ece0');
  ctx.fillStyle = tipGrad;
  ctx.fill();

  // Delicate silky white hair highlights along the tip & zigzag edge
  for (let i = 0; i < 320; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h * 0.39;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255, 255, 255, 0.55)' : 'rgba(218, 210, 196, 0.32)';
    ctx.lineWidth = 1.2 + Math.random() * 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y + 12);
    ctx.lineTo(x + (Math.random() - 0.5) * 3, Math.max(0, y - 10));
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  foxTailTexCache.set(key, tex);
  return tex;
}

function makeFluffyFoxTailGeometry(length = 0.86, maxRadius = 0.195): THREE.BufferGeometry {
  const segsY = 30;
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= segsY; i++) {
    const t = i / segsY;
    // Closed smooth root inside hub (t=0) -> lush plump fox plume -> soft pointed tip (t=1)
    let r: number;
    if (t < 0.06) {
      r = THREE.MathUtils.lerp(0.058, 0.095, t / 0.06);
    } else if (t < 0.54) {
      const u = (t - 0.06) / 0.48;
      r = THREE.MathUtils.lerp(0.095, maxRadius, Math.pow(Math.sin(u * Math.PI * 0.5), 0.78));
    } else if (t < 0.96) {
      const u = (t - 0.54) / 0.42;
      r = maxRadius * Math.pow(Math.cos(u * Math.PI * 0.5), 0.85);
    } else {
      r = 0;
    }
    pts.push(new THREE.Vector2(Math.max(0, r), t * length));
  }
  const geo = new THREE.LatheGeometry(pts, 22);
  // Rotate so tail grows cleanly backward along -Z from root (0,0,0)
  geo.rotateX(-Math.PI / 2);
  // Gentle organic upward & rounded plume curve
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i);
    const t = THREE.MathUtils.clamp(-z / Math.max(0.001, length), 0, 1);
    const lift = Math.sin(t * Math.PI * 0.85) * 0.08 + t * t * 0.07;
    pos.setY(i, pos.getY(i) + lift);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function buildSeamlessArm(
  side: number,
  armMat: THREE.Material,
  shoulderRimMat: THREE.Material,
  gloveMat: THREE.Material,
  cuffMat: THREE.Material,
  options?: {
    isKnuckles?: boolean;
    hasCuffStripe?: THREE.Material;
    hasGoldRing?: THREE.Material;
  }
): { shoulder: THREE.Group; forearm: THREE.Group } {
  // Shoulder pivot sits squarely inside the torso silhouette with a smooth rim cuff
  const shoulder = new THREE.Group();
  shoulder.position.set(side * 0.275, 0.20, 0);

  // Subtle curved fur/fabric collar socket where the arm emerges (authentic Sonic detail)
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.022, 8, 18), shoulderRimMat);
  rim.rotation.y = Math.PI / 2;
  rim.position.set(-side * 0.012, 0.0, 0);
  shoulder.add(rim);

  // Seamless shoulder joint sphere (slightly fuller to prevent any puppet crease)
  const shoulderJoint = new THREE.Mesh(new THREE.SphereGeometry(0.076, 16, 14), armMat);
  shoulderJoint.castShadow = true;
  shoulder.add(shoulderJoint);

  // Upper arm overlaps smoothly into both shoulder and elbow joints
  const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.069, 0.185, 10, 16), armMat);
  upperArm.position.set(0, -0.112, 0);
  upperArm.castShadow = true;
  shoulder.add(upperArm);

  // Forearm pivot sits EXACTLY at the elbow center
  const forearm = new THREE.Group();
  forearm.position.set(0, -0.228, 0);
  shoulder.add(forearm);

  // Seamless elbow joint sphere blending upper & lower arm smoothly
  const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.072, 16, 14), armMat);
  elbowJoint.castShadow = true;
  forearm.add(elbowJoint);

  // Forearm runs STRICTLY along local -Y with generous elbow/wrist overlap
  const lowerArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.066, 0.18, 10, 16), armMat);
  lowerArm.position.set(0, -0.108, 0);
  lowerArm.castShadow = true;
  forearm.add(lowerArm);

  // Optional iconic gold/energy inhibitor cuff (Shadow / Silver)
  if (options?.hasGoldRing) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.026, 10, 20), options.hasGoldRing);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, -0.185, 0);
    forearm.add(ring);
  }

  // Build authentic multi-part plush glove attached squarely at wrist (0, -0.22, 0)
  const handGroup = new THREE.Group();
  handGroup.position.set(0, -0.22, 0);
  forearm.add(handGroup);

  // Thick rolled cuff + flared wrist collar
  const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.106, 0.044, 12, 22), cuffMat);
  cuff.rotation.x = Math.PI / 2;
  cuff.position.set(0, -0.004, 0);
  cuff.castShadow = true;
  handGroup.add(cuff);

  const wristFlare = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.088, 0.075, 18), gloveMat);
  wristFlare.position.set(0, -0.042, 0);
  handGroup.add(wristFlare);

  if (options?.hasCuffStripe) {
    const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.128, 0.015, 8, 22), options.hasCuffStripe);
    stripe.rotation.x = Math.PI / 2;
    stripe.position.set(0, -0.004, 0);
    handGroup.add(stripe);
  }

  if (options?.isKnuckles) {
    // Iconic oversized echidna boxing mitten angled slightly outward for natural fist stance
    handGroup.rotation.y = side * 0.14;
    const mitten = new THREE.Mesh(new THREE.SphereGeometry(0.175, 22, 18), gloveMat);
    mitten.scale.set(1.06, 1.04, 1.24);
    mitten.position.set(0, -0.145, 0.025);
    mitten.castShadow = true;
    handGroup.add(mitten);

    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.095, 8, 12), gloveMat);
    thumb.position.set(-side * 0.135, -0.118, 0.095);
    thumb.rotation.set(-0.28, 0, side * 0.45);
    handGroup.add(thumb);

    [-0.068, 0.068].forEach((kx) => {
      const spike = new THREE.Mesh(makeCurvedQuillGeometry(0.046, 0.165, -0.02), gloveMat);
      spike.rotation.x = Math.PI / 2 + 0.12;
      spike.position.set(kx, -0.145, 0.175);
      spike.castShadow = true;
      handGroup.add(spike);
    });
  } else {
    // Rotate palm inward toward thigh, back 3 stripes outward, thumb forward (+Z)
    const palmPivot = new THREE.Group();
    palmPivot.rotation.y = -side * (Math.PI * 0.46);
    handGroup.add(palmPivot);

    // Plush sculpted athletic hand: plump palm + angled thumb + 4 curled soft finger pads
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.116, 20, 16), gloveMat);
    palm.scale.set(1.0, 1.04, 0.90);
    palm.position.set(0, -0.128, 0.014);
    palm.castShadow = true;
    palmPivot.add(palm);

    // Subtle back-of-glove rib detail facing cleanly outward
    const seamMat = new THREE.MeshBasicMaterial({ color: 0xcbd5e1 });
    [-0.036, 0, 0.036].forEach((sx) => {
      const rib = new THREE.Mesh(new THREE.CapsuleGeometry(0.006, 0.074, 4, 6), seamMat);
      rib.position.set(sx, -0.124, -0.088);
      palmPivot.add(rib);
    });

    // Opposable soft thumb oriented forward (+Z in character space)
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.068, 8, 10), gloveMat);
    thumb.position.set(side * 0.088, -0.116, 0.042);
    thumb.rotation.set(-0.28, 0, side * 0.45);
    palmPivot.add(thumb);

    // 4 softly curled finger pads curling naturally inward into the palm
    [-0.062, -0.021, 0.021, 0.062].forEach((fx, fi) => {
      const fLen = fi === 1 || fi === 2 ? 0.074 : 0.064;
      const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, fLen, 8, 10), gloveMat);
      finger.position.set(fx, -0.204 + Math.abs(fx) * 0.14, 0.030);
      finger.rotation.x = -0.48;
      finger.rotation.z = -fx * 0.55;
      palmPivot.add(finger);
    });
  }

  return { shoulder, forearm };
}

function buildChunkySpeedShoe(
  parent: THREE.Group,
  side: number,
  shoeMat: THREE.Material,
  soleMat: THREE.Material,
  stripeMat: THREE.Material,
  buckleMat: THREE.Material,
  midsoleMat: THREE.Material,
  accentToeMat?: THREE.Material,
  options?: { isKnuckles?: boolean; hasHeelTab?: boolean }
) {
  // Ground-flush contoured rubber sole (ExtrudeGeometry — zero rectangular boxes!)
  const soleGeo = makeContouredSoleGeometry(0.144, -0.148, 0.328, 0.044);
  const sole = new THREE.Mesh(soleGeo, soleMat);
  sole.position.set(0, -0.118, 0.02);
  sole.castShadow = true;
  parent.add(sole);

  // Midsole rim neatly inset beneath upper so white tread never clips through upper sides
  const treadGeo = makeContouredSoleGeometry(0.130, -0.136, 0.305, 0.022);
  const midsole = new THREE.Mesh(treadGeo, midsoleMat);
  midsole.position.set(0, -0.086, 0.02);
  parent.add(midsole);

  // Plump rounded sneaker leather upper seated cleanly atop midsole
  const upperGeo = makeSculptedSneakerUpperGeometry(0.142, 0.445);
  const upper = new THREE.Mesh(upperGeo, shoeMat);
  upper.position.set(0, -0.014, 0.095);
  upper.castShadow = true;
  parent.add(upper);

  if (accentToeMat) {
    // Optional distinct toe cap (Tails white sneaker cap / Knuckles yellow steel-toe)
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.132, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.56), accentToeMat);
    cap.rotation.x = Math.PI * 0.5;
    cap.scale.set(0.98, 0.72, 0.85);
    cap.position.set(0, -0.016, 0.24);
    parent.add(cap);
  }

  // Smooth curved instep strap centered over top arch (never dips below sole!)
  const strap = new THREE.Mesh(
    new THREE.TorusGeometry(0.134, 0.028, 12, 24, Math.PI * 0.92),
    stripeMat
  );
  strap.rotation.z = Math.PI * 0.04;
  strap.position.set(0, -0.016, 0.095);
  strap.scale.set(1.04, 1.06, 1.2);
  parent.add(strap);

  if (options?.hasHeelTab !== false) {
    // Heel pull-tab & padded counter detail
    const tab = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.055, 6, 8), stripeMat);
    tab.position.set(0, 0.048, -0.105);
    tab.rotation.x = -0.35;
    parent.add(tab);
  }

  if (options?.isKnuckles) {
    // Silver hex rivets on Knuckles' heavy boots
    const silverMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.92 });
    [-0.068, 0.068].forEach((rx) => {
      const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.032, 6), silverMat);
      rivet.position.set(rx, 0.095, 0.14);
      parent.add(rivet);
    });
  } else {
    // Two-piece metallic gold side buckle (outer bevel frame + inner recess + prong)
    const buckleGroup = new THREE.Group();
    buckleGroup.position.set(side * 0.146, -0.014, 0.092);
    buckleGroup.rotation.y = side * 0.08;
    const frame = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.011, 8, 16), buckleMat);
    frame.rotation.y = Math.PI / 2;
    frame.scale.set(1.0, 1.15, 0.85);
    const prong = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.064, 6), buckleMat);
    prong.rotation.x = Math.PI / 2;
    buckleGroup.add(frame, prong);
    parent.add(buckleGroup);
  }
}

// Secondary-motion spring-damper physics solver (shared by Sonic + all 7 characters + remote players + preview)
function attachRigSpringPhysics(
  quills: QuillPart[],
  leftEar: THREE.Group,
  rightEar: THREE.Group,
  tailMesh?: THREE.Object3D,
  characterId?: string
): HeroRig['updatePhysics'] {
  // Initialize per-quill spring state cleanly
  for (let i = 0; i < quills.length; i++) {
    const q = quills[i];
    q.curX = q.baseRotX;
    q.curY = q.baseRotY;
    q.curZ = q.baseRotZ;
    q.velX = 0;
    q.velY = 0;
    q.velZ = 0;
    if (q.stiffness === undefined) {
      q.stiffness = characterId === 'knuckles' ? 78 : characterId === 'sage' ? 62 : 96;
    }
    if (q.damping === undefined) {
      q.damping = characterId === 'knuckles' ? 9.5 : characterId === 'sage' ? 7.8 : 10.5;
    }
    if (q.weight === undefined) {
      q.weight = 1.0 + (i % 3) * 0.14;
    }
    if (q.phase === undefined) {
      q.phase = i * 1.15;
    }
  }

  let prevVy = 0;
  let earCurX = leftEar.rotation.x;
  let earVelX = 0;
  let earCurZ = 0;
  let earVelZ = 0;
  let tailCurX = tailMesh ? tailMesh.rotation.x : 0;
  let tailVelX = 0;
  let tailCurY = tailMesh ? tailMesh.rotation.y : 0;
  let tailVelY = 0;
  const baseLeftEarX = leftEar.rotation.x;
  const baseRightEarX = rightEar.rotation.x;
  const baseLeftEarZ = leftEar.rotation.z;
  const baseRightEarZ = rightEar.rotation.z;
  const baseTailX = tailMesh ? tailMesh.rotation.x : 0;

  return (dt, speed, vy, yawRate, grounded, elapsed, isSpinning) => {
    const cdt = Math.min(Math.max(dt, 0.001), 0.045);
    const speedRatio = THREE.MathUtils.clamp(speed / 30, 0, 1.45);
    // Landing/jump vertical impulse delta
    const ay = THREE.MathUtils.clamp((vy - prevVy) / cdt, -65, 65);
    prevVy = vy;

    // Aerodynamic trail + vertical inertia + turning centrifugal whip
    const windPitch = isSpinning ? 0 : -speedRatio * 0.28;
    const bouncePitch = THREE.MathUtils.clamp(vy * -0.012 + ay * -0.0032, -0.34, 0.34);
    const turnSway = THREE.MathUtils.clamp(yawRate * 0.085, -0.38, 0.38);

    for (let i = 0; i < quills.length; i++) {
      const q = quills[i];
      const w = q.weight!;
      const ph = q.phase!;
      const k = q.stiffness!;
      const c = q.damping!;

      const flutterFreq = 2.6 + speedRatio * 14.0;
      const flutterAmp = 0.018 + speedRatio * 0.048 + (!grounded ? 0.025 : 0);
      const waveX = Math.sin(elapsed * flutterFreq + ph) * flutterAmp;
      const waveZ = Math.cos(elapsed * (flutterFreq * 0.72) + ph) * (flutterAmp * 0.65);

      const targetX = q.baseRotX + (windPitch + bouncePitch) * w + waveX;
      const targetY = q.baseRotY - turnSway * 0.55 * w;
      const targetZ = q.baseRotZ + turnSway * 0.75 * w + waveZ;

      const ax = (targetX - q.curX!) * k - q.velX! * c;
      const ayQ = (targetY - q.curY!) * k - q.velY! * c;
      const az = (targetZ - q.curZ!) * k - q.velZ! * c;

      q.velX = q.velX! + ax * cdt;
      q.velY = q.velY! + ayQ * cdt;
      q.velZ = q.velZ! + az * cdt;

      q.curX = q.curX! + q.velX * cdt;
      q.curY = q.curY! + q.velY * cdt;
      q.curZ = q.curZ! + q.velZ * cdt;

      q.mesh.rotation.x = q.curX;
      q.mesh.rotation.y = q.curY;
      q.mesh.rotation.z = q.curZ;
    }

    // Secondary spring bounce for ears
    const earTargetX = baseLeftEarX - speedRatio * 0.16 + THREE.MathUtils.clamp(-vy * 0.008 - ay * 0.0022, -0.22, 0.22) + Math.sin(elapsed * 2.8) * 0.022;
    const earAx = (earTargetX - earCurX) * 110 - earVelX * 11;
    earVelX += earAx * cdt;
    earCurX += earVelX * cdt;

    const earTargetZ = THREE.MathUtils.clamp(yawRate * 0.045, -0.18, 0.18);
    const earAz = (earTargetZ - earCurZ) * 95 - earVelZ * 10;
    earVelZ += earAz * cdt;
    earCurZ += earVelZ * cdt;

    leftEar.rotation.x = earCurX;
    rightEar.rotation.x = baseRightEarX + (earCurX - baseLeftEarX) * 0.88 + Math.sin(elapsed * 3.3 + 0.9) * 0.016;
    leftEar.rotation.z = baseLeftEarZ + earCurZ;
    rightEar.rotation.z = baseRightEarZ + earCurZ;

    // Classic tail spring sway
    if (tailMesh) {
      const tTargetX = baseTailX - speedRatio * 0.18 + bouncePitch * 0.65;
      const tTargetY = Math.sin(elapsed * (3.2 + speedRatio * 5.0)) * (0.14 + speedRatio * 0.12) - turnSway * 0.8;
      tailVelX += ((tTargetX - tailCurX) * 90 - tailVelX * 9.5) * cdt;
      tailCurX += tailVelX * cdt;
      tailVelY += ((tTargetY - tailCurY) * 85 - tailVelY * 8.5) * cdt;
      tailCurY += tailVelY * cdt;
      tailMesh.rotation.x = tailCurX;
      tailMesh.rotation.y = tailCurY;
    }
  };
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
    normalScale: new THREE.Vector2(0.38, 0.38),
    roughness: 0.66,
    metalness: 0.02,
    sheen: 1.0,
    sheenRoughness: 0.46,
    sheenColor: new THREE.Color(0x6ec6ff),
  });

  const skinMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: textures.sonicSkinAlbedo,
    roughness: 0.72,
    metalness: 0.0,
    sheen: 0.32,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color(0xffe6cc),
  });

  const gloveMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    map: textures.sonicGloveAlbedo,
    roughness: 0.56,
    metalness: 0.01,
    sheen: 0.58,
    sheenRoughness: 0.55,
    sheenColor: new THREE.Color(0xe0f2fe),
  });

  const shoeMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: textures.sonicShoeAlbedo,
    roughness: 0.24,
    metalness: 0.08,
    clearcoat: 0.72,
    clearcoatRoughness: 0.16,
  });

  const midsoleMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.45,
    metalness: 0.02,
  });

  const soleMat = new THREE.MeshStandardMaterial({
    color: 0x161b26,
    roughness: 0.78,
    metalness: 0.12,
  });

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.18,
    metalness: 0.94,
  });

  // Zero washed-out emerald emissive so pupil & iris stay crisp, deep, and vibrant!
  const eyeMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: textures.sonicIrisMap,
    emissive: 0x059669,
    emissiveIntensity: 0.0,
    roughness: 0.05,
    metalness: 0.02,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
  });

  // Sculpted Athletic Pear/Oval Torso (wider chest, tapered waist/hips)
  const torso = new THREE.Mesh(makeAthleticTorsoGeometry(1.0, 1.02), furMat);
  torso.scale.set(1.0, 0.98, 0.94);
  torso.castShadow = true;
  bodyGroup.add(torso);

  // Clean proud teardrop belly patch (zero jagged intersection edge!)
  const belly = new THREE.Mesh(makeSculptedBellyGeometry(), skinMat);
  belly.position.set(0, -0.02, 0.195);
  bodyGroup.add(belly);

  // Classic Tail (linked to secondary spring physics!)
  const tailGeo = makeCurvedQuillGeometry(0.085, 0.34, 0.08);
  const tail = new THREE.Mesh(tailGeo, furMat);
  tail.position.set(0, -0.22, -0.22);
  tail.rotation.set(-1.32, 0, 0);
  bodyGroup.add(tail);

  const quills: QuillPart[] = [];

  // Dorsal Back Spines (subtle dynamic bounce!)
  const backTopQuill = new THREE.Mesh(makeCurvedQuillGeometry(0.145, 0.56, 0.15), furMat);
  backTopQuill.position.set(0, 0.08, -0.22);
  backTopQuill.rotation.set(-1.45, 0, 0);
  backTopQuill.castShadow = true;
  bodyGroup.add(backTopQuill);
  quills.push({ mesh: backTopQuill, baseRotX: -1.45, baseRotY: 0, baseRotZ: 0, stiffness: 120, damping: 12, weight: 0.65 });

  const backLowQuill = new THREE.Mesh(makeCurvedQuillGeometry(0.115, 0.42, 0.12), furMat);
  backLowQuill.position.set(0, -0.14, -0.23);
  backLowQuill.rotation.set(-1.72, 0, 0);
  backLowQuill.castShadow = true;
  bodyGroup.add(backLowQuill);
  quills.push({ mesh: backLowQuill, baseRotX: -1.72, baseRotY: 0, baseRotZ: 0, stiffness: 130, damping: 13, weight: 0.55 });

  // Head Group (authentic larger hero proportions)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.61, 0.04);
  bodyGroup.add(headGroup);

  const headSphere = new THREE.Mesh(new THREE.SphereGeometry(0.475, 36, 30), furMat);
  headSphere.scale.set(1.03, 0.97, 1.04);
  headSphere.castShadow = true;
  headGroup.add(headSphere);

  // Conjoined Eye Mask (Sleek continuous curved sclera + bold emerald spherical-cap irises)
  const scleraMat = new THREE.MeshPhysicalMaterial({
    color: 0xfafcff,
    roughness: 0.12,
    clearcoat: 0.72,
    clearcoatRoughness: 0.06,
  });

  // Curved continuous sclera bridge blending invisibly between both eyes
  const eyeBridge = new THREE.Mesh(new THREE.SphereGeometry(0.155, 24, 18), scleraMat);
  eyeBridge.scale.set(1.12, 1.08, 0.58);
  eyeBridge.position.set(0, 0.056, 0.405);
  headGroup.add(eyeBridge);

  const eyelidMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: textures.sonicFurAlbedo,
    roughness: 0.58,
    sheen: 0.9,
    sheenColor: new THREE.Color(0x6ec6ff),
    side: THREE.DoubleSide,
  });

  // Integrated sculpted brow ridge curving across the forehead over the eyes (replaces floating capsule sausages!)
  const browBridgeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.27, 0.215, 0.36),
    new THREE.Vector3(-0.14, 0.268, 0.44),
    new THREE.Vector3(0.0, 0.228, 0.475),
    new THREE.Vector3(0.14, 0.268, 0.44),
    new THREE.Vector3(0.27, 0.215, 0.36),
  ]);
  const browRidge = new THREE.Mesh(new THREE.TubeGeometry(browBridgeCurve, 28, 0.044, 12, false), furMat);
  headGroup.add(browRidge);

  const irisGeo = buildSphericalIrisGeo(0.1575, 0.64);
  const lidGeo = new THREE.SphereGeometry(0.161, 24, 16, 0.08, Math.PI - 0.16, 0, Math.PI * 0.96);
  lidGeo.translate(0, -0.161, 0);

  const irises: THREE.Group[] = [];
  const eyelids: THREE.Group[] = [];
  const brows: THREE.Mesh[] = [];

  [-0.132, 0.132].forEach((ex, idx) => {
    const eyeballGroup = new THREE.Group();
    eyeballGroup.position.set(ex, 0.068, 0.422);
    eyeballGroup.scale.set(0.95, 1.24, 0.62);
    eyeballGroup.rotation.y = idx === 0 ? -0.10 : 0.10;
    headGroup.add(eyeballGroup);

    const eyeWhite = new THREE.Mesh(new THREE.SphereGeometry(0.154, 30, 24), scleraMat);
    eyeballGroup.add(eyeWhite);

    const irisPivot = new THREE.Group();
    irisPivot.rotation.y = idx === 0 ? 0.06 : -0.06;
    const irisMesh = new THREE.Mesh(irisGeo, eyeMat);
    irisPivot.add(irisMesh);
    eyeballGroup.add(irisPivot);
    irises.push(irisPivot);

    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.161, 0);
    lidPivot.scale.set(1, 0.03, 1);
    lidPivot.add(new THREE.Mesh(lidGeo, eyelidMat));
    eyeballGroup.add(lidPivot);
    eyelids.push(lidPivot);

    // Subtle integrated animated brow segments recessed into the brow ridge for focus/emotion shifts
    const browSeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.14, 6, 10), furMat);
    browSeg.rotation.z = idx === 0 ? Math.PI / 2 - 0.14 : Math.PI / 2 + 0.14;
    browSeg.position.set(ex * 0.92, 0.254, 0.432);
    headGroup.add(browSeg);
    brows.push(browSeg);
  });

  // Seamless wide smiling cheek-to-muzzle crescent
  const muzzle = new THREE.Mesh(makeSculptedMuzzleGeometry(1.0), skinMat);
  muzzle.position.set(0, -0.125, 0.348);
  headGroup.add(muzzle);

  // Glossy black teardrop nose with soft top highlight
  const nose = new THREE.Mesh(
    new THREE.SphereGeometry(0.062, 20, 16),
    new THREE.MeshPhysicalMaterial({ color: 0x090c14, roughness: 0.10, metalness: 0.18, clearcoat: 1.0, clearcoatRoughness: 0.04 })
  );
  nose.scale.set(0.96, 0.78, 1.44);
  nose.position.set(0, -0.042, 0.595);
  headGroup.add(nose);

  // Confident classic side smirk groove
  const smirkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.02, -0.182, 0.55),
    new THREE.Vector3(0.115, -0.172, 0.535),
    new THREE.Vector3(0.195, -0.132, 0.475),
  ]);
  const smirk = new THREE.Mesh(
    new THREE.TubeGeometry(smirkCurve, 12, 0.008, 6, false),
    new THREE.MeshBasicMaterial({ color: 0x5c341d })
  );
  headGroup.add(smirk);

  // Sculpted Rounded Dual-Layer Ears
  const leftEar = makeSculptedEar(-1, furMat, skinMat, false);
  const rightEar = makeSculptedEar(1, furMat, skinMat, false);
  headGroup.add(leftEar, rightEar);

  // 6 Full Swept Aerodynamic Head Quills with independent spring-damper physics!
  const headQuillSpecs = [
    { pos: [0, 0.25, -0.22], rot: [-0.72, 0, 0], len: 0.96, r: 0.235, curve: 0.28, w: 1.15, k: 82, d: 9.2 },
    { pos: [0, 0.02, -0.28], rot: [-1.14, 0, 0], len: 0.94, r: 0.22, curve: 0.25, w: 1.05, k: 90, d: 10.0 },
    { pos: [-0.23, 0.13, -0.22], rot: [-0.94, 0.38, 0.26], len: 0.84, r: 0.185, curve: 0.22, w: 1.25, k: 76, d: 8.8 },
    { pos: [0.23, 0.13, -0.22], rot: [-0.94, -0.38, -0.26], len: 0.84, r: 0.185, curve: 0.22, w: 1.25, k: 76, d: 8.8 },
    { pos: [-0.28, -0.07, -0.18], rot: [-1.24, 0.54, 0.32], len: 0.66, r: 0.155, curve: 0.16, w: 1.1, k: 98, d: 10.6 },
    { pos: [0.28, -0.07, -0.18], rot: [-1.24, -0.54, -0.32], len: 0.66, r: 0.155, curve: 0.16, w: 1.1, k: 98, d: 10.6 },
  ];
  headQuillSpecs.forEach((q, i) => {
    const geom = makeCurvedQuillGeometry(q.r, q.len, q.curve, 1.04);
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
      stiffness: q.k,
      damping: q.d,
      weight: q.w,
      phase: i * 1.1,
    });
  });

  // Seamless Articulated Arms (Zero elbow gaps, shoulder socket cuff, plush multi-part gloves)
  const leftArmParts = buildSeamlessArm(-1, skinMat, furMat, gloveMat, gloveMat);
  const rightArmParts = buildSeamlessArm(1, skinMat, furMat, gloveMat, gloveMat);
  bodyGroup.add(leftArmParts.shoulder, rightArmParts.shoulder);

  // Seamless Articulated Legs (Knee spheres + snug sock cuff + contoured ExtrudeGeometry sneakers!)
  const makeLeg = (side: number) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.145, -0.28, 0);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.078, 0.18, 8, 14), furMat);
    thigh.position.set(0, -0.125, 0);
    thigh.castShadow = true;
    hip.add(thigh);

    const shin = new THREE.Group();
    shin.position.set(0, -0.26, 0);
    hip.add(shin);

    const kneeJoint = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 12), furMat);
    shin.add(kneeJoint);

    const calf = new THREE.Mesh(new THREE.CapsuleGeometry(0.073, 0.18, 8, 14), furMat);
    calf.position.set(0, -0.125, 0);
    calf.castShadow = true;
    shin.add(calf);

    const sockCuff = new THREE.Mesh(new THREE.TorusGeometry(0.112, 0.044, 10, 20), gloveMat);
    sockCuff.rotation.x = Math.PI / 2;
    sockCuff.position.set(0, -0.246, 0);
    shin.add(sockCuff);

    const shoeGroup = new THREE.Group();
    shoeGroup.position.set(0, -0.32, 0.02);
    shin.add(shoeGroup);

    buildChunkySpeedShoe(shoeGroup, side, shoeMat, soleMat, gloveMat, goldMat, midsoleMat);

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
  const spinCore = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), furMat);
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

  const origHeroFurMap = furMat.map;
  const origHeroEyelidMap = eyelidMat.map;
  let heroSuperApplied = false;

  const setSuperMode = (active: boolean) => {
    if (active === heroSuperApplied) return;
    heroSuperApplied = active;
    if (active) {
      furMat.map = null;
      furMat.needsUpdate = true;
      furMat.color.setHex(0xffdf2b);
      furMat.emissive.setHex(0xea9800);
      furMat.emissiveIntensity = 0.52;
      furMat.sheenColor.setHex(0xfff7b2);
      eyelidMat.map = null;
      eyelidMat.needsUpdate = true;
      eyelidMat.color.setHex(0xffdf2b);
      eyelidMat.emissive.setHex(0xc27800);
      eyelidMat.emissiveIntensity = 0.42;
      eyeMat.emissive.setHex(0xff1122);
      eyeMat.emissiveIntensity = 0.38;
      auraLight.color.setHex(0xffd23f);
      (boostCone.material as THREE.MeshBasicMaterial).color.setHex(0xffdf6b);
      (boostConeOuter.material as THREE.MeshBasicMaterial).color.setHex(0xffa800);
      (machRing.material as THREE.MeshBasicMaterial).color.setHex(0xfff5b8);
      spinOuterMat.color.setHex(0xffdf6b);
      spinOuterMat.emissive.setHex(0xff9900);
      spinRingMat.color.setHex(0xfef08a);
    } else {
      furMat.map = origHeroFurMap;
      furMat.needsUpdate = true;
      furMat.color.setHex(0xffffff);
      furMat.emissive.setHex(0x000000);
      furMat.emissiveIntensity = 0;
      furMat.sheenColor.setHex(0x6ec6ff);
      eyelidMat.map = origHeroEyelidMap;
      eyelidMat.needsUpdate = true;
      eyelidMat.color.setHex(0xffffff);
      eyelidMat.emissive.setHex(0x000000);
      eyelidMat.emissiveIntensity = 0;
      eyeMat.emissive.setHex(0x059669);
      eyeMat.emissiveIntensity = 0.0;
      auraLight.color.setHex(0x00c8ff);
      (boostCone.material as THREE.MeshBasicMaterial).color.setHex(0x38f2ff);
      (boostConeOuter.material as THREE.MeshBasicMaterial).color.setHex(0x00b4ff);
      (machRing.material as THREE.MeshBasicMaterial).color.setHex(0xb8fbff);
      spinOuterMat.color.setHex(0x00d9ff);
      spinOuterMat.emissive.setHex(0x0077ff);
      spinRingMat.color.setHex(0x38bdf8);
    }
  };

  const updatePhysics = attachRigSpringPhysics(quills, leftEar, rightEar, tail, 'sonic');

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
    tailMesh: tail,
    abilityShieldMesh,
    parryRingMesh,
    setSuperMode,
    updatePhysics,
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

  // Twin Seamless Fluffy Spinning Fox Tails with Zigzag White Tips
  const tailsPivot = new THREE.Group();
  tailsPivot.name = 'twinTails';
  tailsPivot.position.set(0, -0.13, -0.16);
  const npcTailGeo = makeFluffyFoxTailGeometry(0.84, 0.185);
  const npcTailMat = new THREE.MeshPhysicalMaterial({
    map: createFoxTailTexture('#f59e0b'),
    roughness: 0.68,
    metalness: 0.02,
    sheen: 0.85,
    sheenRoughness: 0.5,
    sheenColor: new THREE.Color(0xfff1d6),
  });
  const npcHub = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), amberMat);
  tailsPivot.add(npcHub);
  [-1, 1].forEach((side) => {
    const tailMeshSingle = new THREE.Mesh(npcTailGeo, npcTailMat);
    tailMeshSingle.position.set(side * 0.045, -0.01, 0.02);
    tailMeshSingle.rotation.set(0.08, -side * 0.34, 0);
    tailMeshSingle.castShadow = true;
    tailsPivot.add(tailMeshSingle);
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

  // Colossal Grand Titan Boss «ГИГАНТО» (Upgraded High-Detail 36-meter Biomechanical Colossus)
  const titanCarapace = new THREE.MeshStandardMaterial({
    color: 0x0f1420,
    roughness: 0.28,
    metalness: 0.9,
  });
  const titanArmorSecondary = new THREE.MeshStandardMaterial({
    color: 0x1d2638,
    roughness: 0.36,
    metalness: 0.82,
  });
  const titanUnderframe = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.48,
    metalness: 0.78,
  });
  const cyanRunes = new THREE.MeshStandardMaterial({
    color: 0x00f5ff,
    emissive: 0x00d8ff,
    emissiveIntensity: 2.5,
    roughness: 0.16,
  });
  const crimsonRunes = new THREE.MeshStandardMaterial({
    color: 0xff1e4d,
    emissive: 0xff0033,
    emissiveIntensity: 2.7,
    roughness: 0.16,
  });
  const goldTrim = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xb45309,
    emissiveIntensity: 0.55,
    roughness: 0.24,
    metalness: 0.94,
  });

  // 1. Heavy Articulated Hydraulic Legs with Armored Greaves & Knee Spurs
  [-4.4, 4.4].forEach((lx, idx) => {
    const legGroup = new THREE.Group();
    legGroup.name = idx === 0 ? 'leftTitanLeg' : 'rightTitanLeg';
    legGroup.position.set(lx, 0, 0);

    // Wide armored foot base + splayed front talons
    const foot = new THREE.Mesh(new THREE.BoxGeometry(5.0, 2.2, 6.4), titanCarapace);
    foot.position.set(0, 1.1, 0.7);
    foot.castShadow = true;
    legGroup.add(foot);

    const footTrim = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.42, 6.6), cyanRunes);
    footTrim.position.set(0, 0.28, 0.7);
    legGroup.add(footTrim);

    [-1.65, 0, 1.65].forEach((tx) => {
      const toe = new THREE.Mesh(new THREE.ConeGeometry(0.75, 2.6, 5), titanArmorSecondary);
      toe.rotation.x = Math.PI * 0.46;
      toe.position.set(tx, 0.85, 4.3);
      legGroup.add(toe);
    });

    // Ankle piston + layered shin greave
    const ankle = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.85, 2.4, 8), titanUnderframe);
    ankle.position.set(0, 2.8, 0);
    legGroup.add(ankle);

    const shin = new THREE.Mesh(new THREE.BoxGeometry(3.4, 8.8, 3.8), titanCarapace);
    shin.position.set(0, 7.0, 0);
    shin.castShadow = true;
    legGroup.add(shin);

    const shinGuard = new THREE.Mesh(new THREE.BoxGeometry(2.6, 7.6, 1.4), titanArmorSecondary);
    shinGuard.position.set(0, 7.2, 1.9);
    legGroup.add(shinGuard);

    const shinVein = new THREE.Mesh(new THREE.BoxGeometry(0.45, 7.4, 1.65), cyanRunes);
    shinVein.position.set(0, 7.2, 2.0);
    legGroup.add(shinVein);

    // Dual hydraulic rear struts
    [-0.95, 0.95].forEach((hx) => {
      const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 8.2, 8), goldTrim);
      piston.position.set(hx, 7.2, -2.0);
      legGroup.add(piston);
    });

    // Armored knee cap + forward spike spur
    const knee = new THREE.Mesh(new THREE.BoxGeometry(4.0, 3.0, 2.4), titanCarapace);
    knee.position.set(0, 11.6, 1.8);
    knee.castShadow = true;
    legGroup.add(knee);

    const kneeSpur = new THREE.Mesh(new THREE.ConeGeometry(0.95, 3.4, 4), goldTrim);
    kneeSpur.rotation.x = Math.PI * 0.35;
    kneeSpur.position.set(0, 12.1, 3.6);
    legGroup.add(kneeSpur);

    // Heavy armored thigh + side glow strip
    const thigh = new THREE.Mesh(new THREE.BoxGeometry(3.8, 7.8, 4.0), titanCarapace);
    thigh.position.set(0, 15.8, 0);
    thigh.castShadow = true;
    legGroup.add(thigh);

    const thighTrim = new THREE.Mesh(new THREE.BoxGeometry(4.05, 5.6, 0.55), crimsonRunes);
    thighTrim.position.set(0, 15.8, 0.4);
    legGroup.add(thighTrim);

    group.add(legGroup);
  });

  // 2. Sculpted Pelvis, Hydraulic Waist Core & Armored Hip Tassets
  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(11.4, 3.8, 6.8), titanUnderframe);
  pelvis.position.set(0, 18.7, 0);
  pelvis.castShadow = true;
  group.add(pelvis);

  const beltCore = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 3.6, 3.4, 12), titanCarapace);
  beltCore.position.set(0, 21.2, 0);
  group.add(beltCore);

  [-1, 1].forEach((side) => {
    const tasset = new THREE.Mesh(new THREE.BoxGeometry(3.6, 5.8, 5.2), titanCarapace);
    tasset.position.set(side * 6.4, 17.6, 0.2);
    tasset.rotation.z = side * 0.24;
    tasset.castShadow = true;
    group.add(tasset);

    const tassetEdge = new THREE.Mesh(new THREE.BoxGeometry(0.45, 5.6, 5.4), goldTrim);
    tassetEdge.position.set(side * 7.8, 17.5, 0.2);
    tassetEdge.rotation.z = side * 0.24;
    group.add(tassetEdge);
  });

  // Front armored loin crest
  const waistCrest = new THREE.Mesh(new THREE.BoxGeometry(3.4, 6.2, 1.4), titanArmorSecondary);
  waistCrest.position.set(0, 17.2, 3.6);
  group.add(waistCrest);
  const waistGlow = new THREE.Mesh(new THREE.BoxGeometry(0.65, 5.2, 1.6), cyanRunes);
  waistGlow.position.set(0, 17.2, 3.7);
  group.add(waistGlow);

  // 3. Towering Layered Chest Carapace & Dual-Halo Reactor Core
  const chest = new THREE.Mesh(new THREE.BoxGeometry(15.6, 9.8, 8.8), titanCarapace);
  chest.position.set(0, 25.0, 0);
  chest.castShadow = true;
  group.add(chest);

  const chestBevel = new THREE.Mesh(new THREE.BoxGeometry(12.8, 7.6, 2.2), titanArmorSecondary);
  chestBevel.position.set(0, 25.2, 4.1);
  group.add(chestBevel);

  // Angled rib armor plates flanking the reactor
  [-1, 1].forEach((side) => {
    for (let r = 0; r < 3; r++) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.05, 1.5), titanCarapace);
      rib.position.set(side * 5.0, 22.8 + r * 2.1, 4.8);
      rib.rotation.z = side * -0.22;
      group.add(rib);

      const ribGlow = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.28, 1.65), cyanRunes);
      ribGlow.position.set(side * 5.0, 22.4 + r * 2.1, 4.9);
      ribGlow.rotation.z = side * -0.22;
      group.add(ribGlow);
    }
  });

  // Back reactor turbines & dorsal spines
  [-3.8, 3.8].forEach((bx) => {
    const turbine = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.35, 3.8, 12), titanUnderframe);
    turbine.rotation.x = Math.PI * 0.42;
    turbine.position.set(bx, 25.8, -5.2);
    group.add(turbine);

    const glowCap = new THREE.Mesh(new THREE.CircleGeometry(1.45, 16), crimsonRunes);
    glowCap.position.set(bx, 25.3, -7.1);
    glowCap.rotation.y = Math.PI;
    group.add(glowCap);
  });

  // Glowing Weak Core Reactor with Dual Gyroscopic Halos
  const weakCore = new THREE.Mesh(new THREE.SphereGeometry(2.55, 24, 24), crimsonRunes);
  weakCore.name = 'weakCore';
  weakCore.position.set(0, 24.8, 5.1);
  group.add(weakCore);

  const coreRing = new THREE.Mesh(new THREE.TorusGeometry(3.55, 0.34, 10, 36), goldTrim);
  coreRing.name = 'coreRing';
  coreRing.position.set(0, 24.8, 5.2);
  group.add(coreRing);

  const coreOuterRing = new THREE.Mesh(new THREE.TorusGeometry(4.35, 0.16, 8, 36), cyanRunes);
  coreOuterRing.position.set(0, 24.8, 5.1);
  group.add(coreOuterRing);

  // 4. Massive Layered Shoulder Pauldrons & Collar Blades
  [-9.1, 9.1].forEach((sx, idx) => {
    const side = idx === 0 ? -1 : 1;
    const pauldron = new THREE.Mesh(new THREE.BoxGeometry(5.2, 5.4, 7.6), titanCarapace);
    pauldron.position.set(sx, 29.2, 0);
    pauldron.rotation.z = side * -0.18;
    pauldron.castShadow = true;
    group.add(pauldron);

    const topPlate = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.4, 8.2), titanArmorSecondary);
    topPlate.position.set(sx + side * 0.4, 31.8, 0);
    topPlate.rotation.z = side * -0.22;
    group.add(topPlate);

    const shoulderSpike = new THREE.Mesh(new THREE.ConeGeometry(1.15, 5.2, 5), goldTrim);
    shoulderSpike.position.set(sx + side * 1.4, 34.4, -0.5);
    shoulderSpike.rotation.z = side * -0.42;
    group.add(shoulderSpike);

    const runeGlyph = new THREE.Mesh(new THREE.BoxGeometry(5.45, 0.55, 7.9), cyanRunes);
    runeGlyph.position.set(sx, 30.8, 0);
    runeGlyph.rotation.z = side * -0.18;
    group.add(runeGlyph);
  });

  // High armored collar guard framing the head
  [-3.8, 3.8].forEach((cx, idx) => {
    const collar = new THREE.Mesh(new THREE.BoxGeometry(1.2, 4.6, 4.8), titanArmorSecondary);
    collar.position.set(cx, 31.2, -0.8);
    collar.rotation.z = (idx === 0 ? 1 : -1) * 0.25;
    group.add(collar);
  });

  // 5. Four Levitating Runic Wings / Laser Pylons (Enhanced Giganto Halo Array)
  const pylonPositions: [number, number, number, string][] = [
    [-11.2, 34.2, -4.4, 'backPylon0'],
    [11.2, 34.2, -4.4, 'backPylon1'],
    [-14.2, 24.5, -3.6, 'backPylon2'],
    [14.2, 24.5, -3.6, 'backPylon3'],
  ];
  pylonPositions.forEach(([px, py, pz, pName], pIdx) => {
    const pGroup = new THREE.Group();
    pGroup.name = pName;
    pGroup.position.set(px, py, pz);
    const s = pIdx % 2 === 0 ? 1 : -1;

    const blade = new THREE.Mesh(new THREE.BoxGeometry(1.7, 11.4, 2.2), titanCarapace);
    blade.rotation.z = s * 0.36;
    blade.castShadow = true;
    pGroup.add(blade);

    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.45, 11.8, 2.45), crimsonRunes);
    edge.rotation.z = s * 0.36;
    pGroup.add(edge);

    const tip = new THREE.Mesh(new THREE.ConeGeometry(1.05, 3.6, 4), goldTrim);
    tip.position.set(s * -2.2, 6.2, 0);
    tip.rotation.z = s * 0.36;
    pGroup.add(tip);

    group.add(pGroup);
  });

  // 6. Fearsome Crowned Titan Head, Mandible Jaw & Swept Cyber Horns
  const headGroup = new THREE.Group();
  headGroup.name = 'titanHead';
  headGroup.position.set(0, 31.4, 0.7);

  const headBase = new THREE.Mesh(new THREE.BoxGeometry(4.6, 4.0, 5.2), titanCarapace);
  headBase.castShadow = true;
  headGroup.add(headBase);

  const crest = new THREE.Mesh(new THREE.BoxGeometry(0.85, 3.8, 5.8), goldTrim);
  crest.position.set(0, 2.9, -0.4);
  crest.rotation.x = -0.35;
  headGroup.add(crest);

  const jaw = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.35, 4.2), titanArmorSecondary);
  jaw.position.set(0, -1.9, 0.9);
  headGroup.add(jaw);

  // Swept Giganto Twin Cyber Horns + Gold Base Collars
  [-2.4, 2.4].forEach((hx, idx) => {
    const s = idx === 0 ? 1 : -1;
    const horn = new THREE.Mesh(new THREE.ConeGeometry(1.05, 8.2, 6), titanCarapace);
    horn.position.set(hx, 4.6, -2.0);
    horn.rotation.x = -0.68;
    horn.rotation.z = s * 0.36;
    horn.castShadow = true;
    headGroup.add(horn);

    const hornGlow = new THREE.Mesh(new THREE.ConeGeometry(0.36, 8.4, 6), cyanRunes);
    hornGlow.position.set(hx, 4.6, -2.0);
    hornGlow.rotation.x = -0.68;
    hornGlow.rotation.z = s * 0.36;
    headGroup.add(hornGlow);
  });

  // Glowing Cyclops Visor + Dual Side Eye Slits
  const visor = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.85, 1.65), crimsonRunes);
  visor.position.set(0, 0.3, 2.55);
  headGroup.add(visor);

  [-1.65, 1.65].forEach((ex) => {
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.4, 1.6), cyanRunes);
    cheek.position.set(ex, -0.65, 2.45);
    headGroup.add(cheek);
  });

  // Titan Laser Beam Cylinder (hidden by default)
  const laserBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.75, 1.65, 72, 16),
    new THREE.MeshBasicMaterial({
      color: 0xff0033,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
    })
  );
  laserBeam.name = 'titanLaserBeam';
  laserBeam.position.set(0, 0.2, 37);
  laserBeam.rotation.x = Math.PI / 2;
  laserBeam.visible = false;
  headGroup.add(laserBeam);

  group.add(headGroup);

  // 7. Colossal Armored Arms with Shield Fins & 4-Clawed Gauntlets
  [-10.8, 10.8].forEach((ax, idx) => {
    const side = idx === 0 ? -1 : 1;
    const arm = new THREE.Group();
    arm.name = idx === 0 ? 'leftTitanArm' : 'rightTitanArm';
    arm.position.set(ax, 27.2, 0);

    const joint = new THREE.Mesh(new THREE.SphereGeometry(2.35, 18, 18), titanUnderframe);
    arm.add(joint);

    const upper = new THREE.Mesh(new THREE.BoxGeometry(3.1, 9.6, 3.2), titanCarapace);
    upper.position.y = -5.0;
    upper.castShadow = true;
    arm.add(upper);

    const elbow = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.35, 8, 20), goldTrim);
    elbow.rotation.x = Math.PI * 0.5;
    elbow.position.y = -9.9;
    arm.add(elbow);

    const lower = new THREE.Mesh(new THREE.BoxGeometry(3.6, 10.8, 3.8), titanCarapace);
    lower.position.set(0, -14.8, 0);
    lower.castShadow = true;
    arm.add(lower);

    const forearmPlate = new THREE.Mesh(new THREE.BoxGeometry(1.2, 11.2, 4.4), titanArmorSecondary);
    forearmPlate.position.set(side * 2.0, -14.8, 0);
    arm.add(forearmPlate);

    const bladeFin = new THREE.Mesh(new THREE.BoxGeometry(0.45, 11.6, 3.4), cyanRunes);
    bladeFin.position.set(side * 2.55, -15.2, -0.6);
    arm.add(bladeFin);

    const hand = new THREE.Mesh(new THREE.BoxGeometry(4.1, 2.8, 4.1), titanCarapace);
    hand.position.set(0, -20.8, 0);
    arm.add(hand);

    [-1.45, -0.48, 0.48, 1.45].forEach((cx) => {
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.48, 3.8, 5), idx === 0 ? cyanRunes : titanCarapace);
      claw.position.set(cx, -23.2, 0.9);
      claw.rotation.x = 0.38;
      arm.add(claw);
    });

    group.add(arm);
  });

  // 8. Dual-Layer Translucent Runic Forcefield Dome (Stripped only by Super Sonic!)
  const shield = new THREE.Mesh(
    new THREE.IcosahedronGeometry(22.5, 2),
    new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      wireframe: true,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  shield.name = 'titanShieldMesh';
  shield.position.set(0, 18.5, 0);
  const innerShield = new THREE.Mesh(
    new THREE.SphereGeometry(22.0, 20, 20),
    new THREE.MeshBasicMaterial({
      color: 0x7c3aed,
      transparent: true,
      opacity: 0.08,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  shield.add(innerShield);
  group.add(shield);

  return group;
}

export function createWyvernModel(): THREE.Group {
  const group = new THREE.Group();

  const carapaceMat = new THREE.MeshStandardMaterial({
    color: 0x0f121b,
    roughness: 0.25,
    metalness: 0.9,
  });
  const plateMat = new THREE.MeshStandardMaterial({
    color: 0x1e2536,
    roughness: 0.36,
    metalness: 0.82,
  });
  const gunmetalMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.45,
    metalness: 0.78,
  });
  const crimsonMat = new THREE.MeshStandardMaterial({
    color: 0xff2244,
    emissive: 0xff1133,
    emissiveIntensity: 2.6,
    roughness: 0.14,
  });
  const amberTrim = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xd97706,
    emissiveIntensity: 0.9,
    roughness: 0.22,
    metalness: 0.92,
  });
  const wingMembraneMat = new THREE.MeshBasicMaterial({
    color: 0xff1a40,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  // 1. Serpentine Armored Thorax, Layered Rib Plates & Twin Thrusters
  const chest = new THREE.Mesh(new THREE.BoxGeometry(10.6, 8.8, 15.0), carapaceMat);
  chest.position.set(0, 21.4, 0);
  chest.castShadow = true;
  group.add(chest);

  const keel = new THREE.Mesh(new THREE.ConeGeometry(4.8, 14.0, 6), gunmetalMat);
  keel.rotation.x = Math.PI * 0.56;
  keel.position.set(0, 16.8, 3.0);
  group.add(keel);

  [-1, 1].forEach((side) => {
    const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(3.8, 5.2, 11.2), plateMat);
    chestPlate.position.set(side * 5.2, 22.0, 0.5);
    chestPlate.rotation.z = side * -0.22;
    group.add(chestPlate);

    const jetPod = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 2.2, 5.5, 10), gunmetalMat);
    jetPod.rotation.x = Math.PI * 0.44;
    jetPod.position.set(side * 5.8, 25.0, -5.0);
    group.add(jetPod);

    const jetGlow = new THREE.Mesh(new THREE.CircleGeometry(1.3, 14), crimsonMat);
    jetGlow.position.set(side * 5.8, 24.4, -7.8);
    jetGlow.rotation.y = Math.PI;
    group.add(jetGlow);
  });

  // Glowing Dorsal Energy Spine Fins
  for (let i = 0; i < 6; i++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.75, 4.4 - i * 0.35, 2.4), i % 2 === 0 ? crimsonMat : amberTrim);
    fin.position.set(0, 26.8 - i * 0.38, 6.2 - i * 2.7);
    fin.rotation.x = -0.38;
    group.add(fin);
  }

  // Dual-Halo Weak Core Reactor on Chest
  const weakCore = new THREE.Mesh(new THREE.SphereGeometry(2.35, 24, 24), crimsonMat);
  weakCore.name = 'weakCore';
  weakCore.position.set(0, 21.0, 7.9);
  group.add(weakCore);

  const coreRing = new THREE.Mesh(new THREE.TorusGeometry(3.25, 0.3, 10, 36), amberTrim);
  coreRing.name = 'coreRing';
  coreRing.position.set(0, 21.0, 8.0);
  group.add(coreRing);

  const coreOuter = new THREE.Mesh(new THREE.TorusGeometry(4.1, 0.16, 8, 36), crimsonMat);
  coreOuter.position.set(0, 21.0, 7.95);
  group.add(coreOuter);

  // Armored Curved Neck Segments
  for (let n = 0; n < 3; n++) {
    const nSeg = new THREE.Mesh(new THREE.CylinderGeometry(2.6 - n * 0.25, 3.0 - n * 0.25, 3.2, 8), plateMat);
    nSeg.rotation.x = Math.PI * 0.32;
    nSeg.position.set(0, 23.6 + n * 1.35, 6.8 + n * 1.9);
    group.add(nSeg);
  }

  // 2. Fierce Multi-Plated Cyber-Dragon Head & Fangs
  const headGroup = new THREE.Group();
  headGroup.name = 'titanHead';
  headGroup.position.set(0, 26.8, 11.4);

  const skull = new THREE.Mesh(new THREE.BoxGeometry(4.8, 3.8, 7.4), carapaceMat);
  skull.castShadow = true;
  headGroup.add(skull);

  const upperSnout = new THREE.Mesh(new THREE.ConeGeometry(2.55, 7.4, 4), carapaceMat);
  upperSnout.rotation.x = Math.PI * 0.5;
  upperSnout.rotation.y = Math.PI * 0.25;
  upperSnout.position.set(0, 0.45, 6.0);
  headGroup.add(upperSnout);

  const crownFin = new THREE.Mesh(new THREE.BoxGeometry(0.6, 3.4, 6.2), amberTrim);
  crownFin.position.set(0, 2.9, -0.4);
  crownFin.rotation.x = -0.35;
  headGroup.add(crownFin);

  const lowerJaw = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.25, 6.0), plateMat);
  lowerJaw.position.set(0, -1.75, 3.8);
  lowerJaw.rotation.x = 0.28;
  headGroup.add(lowerJaw);

  [-1.1, 1.1].forEach((fx) => {
    const fang = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.8, 4), amberTrim);
    fang.position.set(fx, -0.95, 5.8);
    fang.rotation.x = Math.PI;
    headGroup.add(fang);
  });

  const visor = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.78, 2.4), crimsonMat);
  visor.position.set(0, 0.65, 3.8);
  headGroup.add(visor);

  [-2.3, 2.3].forEach((hx, idx) => {
    const s = idx === 0 ? 1 : -1;
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.9, 9.2, 6), carapaceMat);
    horn.position.set(hx, 3.8, -2.8);
    horn.rotation.x = -0.82;
    horn.rotation.z = s * 0.38;
    headGroup.add(horn);

    const hornEdge = new THREE.Mesh(new THREE.ConeGeometry(0.34, 9.4, 6), crimsonMat);
    hornEdge.position.set(hx, 3.8, -2.8);
    hornEdge.rotation.x = -0.82;
    hornEdge.rotation.z = s * 0.38;
    headGroup.add(hornEdge);
  });

  const laserBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.9, 1.85, 118, 16),
    new THREE.MeshBasicMaterial({
      color: 0xff1144,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
    })
  );
  laserBeam.name = 'titanLaserBeam';
  laserBeam.position.set(0, -0.1, 62);
  laserBeam.rotation.x = Math.PI / 2;
  laserBeam.visible = false;
  headGroup.add(laserBeam);

  group.add(headGroup);

  // 3. Twin Colossal Articulated Cyber-Dragon Wings with Plasma Membranes
  [-1, 1].forEach((side) => {
    const wing = new THREE.Group();
    wing.name = side < 0 ? 'leftWyvernWing' : 'rightWyvernWing';
    wing.position.set(side * 5.2, 24.4, -0.5);

    const shoulderJoint = new THREE.Mesh(new THREE.SphereGeometry(2.4, 16, 16), gunmetalMat);
    wing.add(shoulderJoint);

    const mainSpar = new THREE.Mesh(new THREE.BoxGeometry(22.5, 1.65, 2.2), carapaceMat);
    mainSpar.position.set(side * 11.2, 3.1, -1.4);
    mainSpar.rotation.z = side * 0.24;
    mainSpar.rotation.y = -side * 0.16;
    mainSpar.castShadow = true;
    wing.add(mainSpar);

    const elbowSpur = new THREE.Mesh(new THREE.ConeGeometry(1.1, 4.8, 5), amberTrim);
    elbowSpur.position.set(side * 11.0, 5.4, 0.2);
    elbowSpur.rotation.z = -side * 0.35;
    wing.add(elbowSpur);

    const tipClaw = new THREE.Mesh(new THREE.ConeGeometry(1.3, 7.6, 6), amberTrim);
    tipClaw.position.set(side * 22.8, 5.8, -3.5);
    tipClaw.rotation.z = -side * 1.16;
    wing.add(tipClaw);

    // Translucent plasma wing membrane spanning between spars
    const membrane = new THREE.Mesh(new THREE.PlaneGeometry(21, 12.5), wingMembraneMat);
    membrane.position.set(side * 11.5, -2.5, -2.9);
    membrane.rotation.z = side * 0.24;
    membrane.rotation.y = -side * 0.14;
    wing.add(membrane);

    // 5 Swept Energy Wing Blades per wing
    for (let b = 0; b < 5; b++) {
      const featherLen = 15.8 - b * 2.0;
      const bladeFrame = new THREE.Mesh(new THREE.BoxGeometry(2.0, featherLen, 0.65), carapaceMat);
      bladeFrame.position.set(side * (6.2 + b * 3.85), -3.5 + b * 1.15, -2.6 - b * 0.55);
      bladeFrame.rotation.z = side * (0.48 + b * 0.14);
      bladeFrame.rotation.x = 0.24;
      wing.add(bladeFrame);

      const energyVane = new THREE.Mesh(new THREE.BoxGeometry(1.05, featherLen * 0.94, 0.28), crimsonMat);
      energyVane.position.set(side * (6.2 + b * 3.85), -3.5 + b * 1.15, -2.95 - b * 0.55);
      energyVane.rotation.z = side * (0.48 + b * 0.14);
      energyVane.rotation.x = 0.24;
      wing.add(energyVane);
    }

    group.add(wing);
  });

  // 4. Longer 8-Segment Whip Dragon Tail with Stabilizer Fins & Forked Stinger
  const tailGroup = new THREE.Group();
  tailGroup.name = 'wyvernTail';
  tailGroup.position.set(0, 19.8, -7.8);
  for (let s = 0; s < 8; s++) {
    const radius = 2.85 - s * 0.28;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.84, radius, 4.4, 8), carapaceMat);
    seg.rotation.x = Math.PI / 2;
    seg.position.set(0, -s * 0.72, -2.2 - s * 3.9);
    seg.castShadow = true;
    tailGroup.add(seg);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.98, 0.22, 6, 16), s % 2 === 0 ? crimsonMat : amberTrim);
    ring.position.set(0, -s * 0.72, -4.0 - s * 3.9);
    tailGroup.add(ring);
  }
  [-1, 1].forEach((side) => {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.35, 3.2), crimsonMat);
    fin.position.set(side * 2.5, -5.6, -32.2);
    fin.rotation.y = side * -0.45;
    tailGroup.add(fin);
  });
  const tailStinger = new THREE.Mesh(new THREE.ConeGeometry(1.75, 7.6, 4), crimsonMat);
  tailStinger.rotation.x = -Math.PI / 2;
  tailStinger.position.set(0, -5.8, -34.8);
  tailGroup.add(tailStinger);
  group.add(tailGroup);

  // 5. Armored Digitigrade Raptor Hind Legs with Knee Blades & 3 Talons
  [-4.6, 4.6].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(2.8, 12.2, 3.2), plateMat);
    leg.position.set(lx, 11.8, -1.5);
    leg.rotation.x = 0.26;
    group.add(leg);

    const legBlade = new THREE.Mesh(new THREE.ConeGeometry(0.8, 3.6, 4), amberTrim);
    legBlade.position.set(lx, 14.2, 0.8);
    legBlade.rotation.x = 0.45;
    group.add(legBlade);

    [-0.95, 0, 0.95].forEach((tx) => {
      const talon = new THREE.Mesh(new THREE.ConeGeometry(0.68, 4.2, 5), carapaceMat);
      talon.position.set(lx + tx, 4.8, 0.8);
      talon.rotation.x = 0.68;
      group.add(talon);
    });
  });

  // 6. Dual-Layer Ancient Runic Forcefield Dome
  const shield = new THREE.Mesh(
    new THREE.IcosahedronGeometry(24.5, 2),
    new THREE.MeshBasicMaterial({
      color: 0xff2255,
      wireframe: true,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  shield.name = 'titanShieldMesh';
  shield.position.set(0, 20.5, 0);
  const innerShield = new THREE.Mesh(
    new THREE.SphereGeometry(23.8, 20, 20),
    new THREE.MeshBasicMaterial({
      color: 0xe11d48,
      transparent: true,
      opacity: 0.08,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  shield.add(innerShield);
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

  const useDefaultSonicTex =
    characterId === 'sonic' && custom.primaryColor.toLowerCase() === preset.defaultPrimary.toLowerCase();
  const useDefaultTailsTex =
    characterId === 'tails' && custom.primaryColor.toLowerCase() === preset.defaultPrimary.toLowerCase();
  const useDefaultSonicIris =
    characterId === 'sonic' && custom.eyeColor.toLowerCase() === preset.defaultEye.toLowerCase();

  const furMat = new THREE.MeshPhysicalMaterial({
    color: useDefaultSonicTex || useDefaultTailsTex ? new THREE.Color(0xffffff) : primaryCol,
    map: useDefaultSonicTex
      ? textures.sonicFurAlbedo
      : useDefaultTailsTex
      ? textures.tailsFurAlbedo
      : null,
    normalMap: textures.sonicFurNormal,
    normalScale: new THREE.Vector2(characterId === 'sage' ? 0.08 : 0.36, characterId === 'sage' ? 0.08 : 0.36),
    roughness: characterId === 'sage' ? 0.32 : 0.64,
    metalness: characterId === 'sage' ? 0.35 : 0.02,
    sheen: 1.0,
    sheenRoughness: 0.46,
    sheenColor: primaryCol.clone().lerp(new THREE.Color(0xffffff), 0.44),
  });

  const skinColor =
    characterId === 'tails' || characterId === 'silver' || characterId === 'blaze'
      ? 0xfaf7f2
      : characterId === 'sage'
      ? 0xf5e6de
      : 0xffdcb8;
  const skinMat = new THREE.MeshPhysicalMaterial({
    color: skinColor,
    map: characterId === 'sonic' ? textures.sonicSkinAlbedo : null,
    roughness: 0.72,
    metalness: 0.0,
    sheen: 0.3,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color(0xffe8d0),
  });

  const gloveMat = new THREE.MeshPhysicalMaterial({
    color: characterId === 'sage' ? 0x181f32 : 0xf8fafc,
    map: characterId === 'sage' ? null : textures.sonicGloveAlbedo,
    roughness: characterId === 'sage' ? 0.36 : 0.56,
    metalness: characterId === 'sage' ? 0.35 : 0.01,
    sheen: 0.56,
    sheenRoughness: 0.55,
    sheenColor: new THREE.Color(0xe0f2fe),
  });

  const shoeMat = new THREE.MeshPhysicalMaterial({
    color: useDefaultSonicTex ? new THREE.Color(0xffffff) : accentCol,
    map: useDefaultSonicTex ? textures.sonicShoeAlbedo : null,
    roughness: 0.24,
    metalness: 0.1,
    clearcoat: 0.72,
    clearcoatRoughness: 0.16,
  });

  const midsoleMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.46,
    metalness: 0.02,
  });

  const soleMat = new THREE.MeshStandardMaterial({ color: 0x161b26, roughness: 0.78, metalness: 0.14 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.18, metalness: 0.94 });
  const trimAccentMat = new THREE.MeshStandardMaterial({
    color: accentCol,
    emissive: accentCol,
    emissiveIntensity: characterId === 'sage' || characterId === 'shadow' ? 0.85 : 0.18,
    roughness: 0.32,
    metalness: 0.35,
  });

  const irisTex = useDefaultSonicIris
    ? textures.sonicIrisMap
    : getOrCreateCharacterIrisTexture(
        custom.eyeColor || preset.defaultEye,
        characterId === 'blaze' ? 'cat' : characterId === 'sage' ? 'cyber' : 'standard'
      );
  const eyeMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: irisTex,
    emissive: eyeCol,
    emissiveIntensity: characterId === 'sage' ? 0.55 : 0.0,
    roughness: 0.05,
    metalness: 0.02,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
  });

  // 1. Torso Silhouette (athletic tapered LatheGeometry + authentic signature details)
  let twinTails: THREE.Group | undefined;
  let tailMesh: THREE.Object3D | undefined;
  let runeRings: THREE.Mesh[] | undefined;
  let sageOrbs: THREE.Group[] | undefined;
  const quills: QuillPart[] = [];

  if (characterId === 'sage') {
    const bodice = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.215, 0.44, 20), furMat);
    bodice.position.y = 0.14;
    bodice.castShadow = true;
    bodyGroup.add(bodice);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.178, 0.026, 8, 22), trimAccentMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.34, 0.01);
    bodyGroup.add(collar);

    const obi = new THREE.Mesh(new THREE.CylinderGeometry(0.224, 0.24, 0.13, 20), trimAccentMat);
    obi.position.y = -0.06;
    bodyGroup.add(obi);

    const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 0), trimAccentMat);
    crest.scale.set(0.85, 1.28, 0.42);
    crest.position.set(0, 0.18, 0.205);
    bodyGroup.add(crest);

    const innerSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.44, 0.64, 22), soleMat);
    innerSkirt.position.y = -0.36;
    bodyGroup.add(innerSkirt);

    const outerKimono = new THREE.Mesh(
      new THREE.CylinderGeometry(0.225, 0.52, 0.68, 22, 1, true, Math.PI * 0.12, Math.PI * 1.76),
      furMat
    );
    outerKimono.position.y = -0.34;
    outerKimono.castShadow = true;
    bodyGroup.add(outerKimono);

    const hem = new THREE.Mesh(new THREE.TorusGeometry(0.51, 0.026, 8, 30), trimAccentMat);
    hem.rotation.x = Math.PI / 2;
    hem.position.y = -0.66;
    bodyGroup.add(hem);

    [-0.14, 0.14].forEach((sx) => {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.52, 0.028), trimAccentMat);
      strip.position.set(sx, -0.36, 0.34);
      strip.rotation.x = -0.36;
      bodyGroup.add(strip);
    });
  } else {
    const torsoW = characterId === 'knuckles' ? 1.15 : characterId === 'blaze' ? 0.92 : 1.0;
    const torso = new THREE.Mesh(makeAthleticTorsoGeometry(torsoW, 1.02), furMat);
    torso.scale.set(1.0, characterId === 'knuckles' ? 1.02 : 0.98, 0.94);
    torso.castShadow = true;
    bodyGroup.add(torso);

    if (characterId === 'shadow' || characterId === 'tails' || characterId === 'silver') {
      // Thick fluffy sculpted layered chest fur patch
      const chestSpecs = [
        { pos: [0, 0.12, 0.255], rot: [Math.PI * 0.7, 0, 0], r: 0.105, len: 0.24 },
        { pos: [-0.088, 0.15, 0.235], rot: [Math.PI * 0.66, 0.18, 0.24], r: 0.086, len: 0.21 },
        { pos: [0.088, 0.15, 0.235], rot: [Math.PI * 0.66, -0.18, -0.24], r: 0.086, len: 0.21 },
      ];
      chestSpecs.forEach((c) => {
        const tuft = new THREE.Mesh(makeCurvedQuillGeometry(c.r, c.len, -0.04), gloveMat);
        tuft.position.set(c.pos[0], c.pos[1], c.pos[2]);
        tuft.rotation.set(c.rot[0], c.rot[1], c.rot[2]);
        bodyGroup.add(tuft);
      });
      if (characterId === 'tails') {
        const belly = new THREE.Mesh(makeSculptedBellyGeometry(), gloveMat);
        belly.position.set(0, -0.04, 0.19);
        bodyGroup.add(belly);
      }
      if (characterId === 'silver') {
        // Silver's iconic plush neck ruff collar
        const ruff = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.068, 10, 22), gloveMat);
        ruff.rotation.x = Math.PI / 2;
        ruff.position.set(0, 0.25, 0.02);
        bodyGroup.add(ruff);
      }
    } else if (characterId === 'knuckles') {
      // Iconic white crescent moon chest marking + sculpted shoulder delts
      [-0.27, 0.27].forEach((sx) => {
        const delt = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), furMat);
        delt.position.set(sx, 0.20, 0.0);
        bodyGroup.add(delt);
      });
      const crest = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.046, 12, 24, Math.PI * 0.94), gloveMat);
      crest.rotation.z = Math.PI + 0.1;
      crest.position.set(0, 0.145, 0.265);
      crest.scale.set(1.18, 0.94, 0.58);
      bodyGroup.add(crest);
    } else if (characterId === 'blaze') {
      // Royal imperial coat tails + magenta waist trim + standing gold collar
      const coat = new THREE.Mesh(
        new THREE.CylinderGeometry(0.25, 0.42, 0.48, 20, 1, true, Math.PI * 0.22, Math.PI * 1.56),
        trimAccentMat
      );
      coat.position.set(0, -0.22, -0.02);
      bodyGroup.add(coat);
      const hem = new THREE.Mesh(new THREE.TorusGeometry(0.415, 0.026, 8, 24, Math.PI * 1.56), goldMat);
      hem.rotation.x = Math.PI / 2;
      hem.rotation.z = Math.PI * 0.22;
      hem.position.set(0, -0.45, -0.02);
      bodyGroup.add(hem);
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.044, 10, 22), goldMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.set(0, 0.24, 0.02);
      bodyGroup.add(collar);
    } else {
      const belly = new THREE.Mesh(makeSculptedBellyGeometry(), skinMat);
      belly.position.set(0, -0.02, 0.195);
      bodyGroup.add(belly);
    }
  }

  // Back Spines / Tails / Sage Rune Rings & Floating Data Shards
  if (characterId === 'tails') {
    twinTails = new THREE.Group();
    twinTails.position.set(0, -0.14, -0.16);
    const hub = new THREE.Mesh(new THREE.SphereGeometry(0.118, 16, 14), furMat);
    twinTails.add(hub);
    const tailGeo = makeFluffyFoxTailGeometry(0.88, 0.195);
    const tailHex = '#' + primaryCol.getHexString();
    const tailMat = new THREE.MeshPhysicalMaterial({
      map: createFoxTailTexture(useDefaultTailsTex ? '#f08c24' : tailHex),
      normalMap: textures.sonicFurNormal,
      normalScale: new THREE.Vector2(0.24, 0.24),
      roughness: 0.66,
      metalness: 0.02,
      sheen: 1.0,
      sheenRoughness: 0.48,
      sheenColor: primaryCol.clone().lerp(new THREE.Color(0xffffff), 0.5),
    });
    [-1, 1].forEach((side) => {
      const foxTail = new THREE.Mesh(tailGeo, tailMat);
      foxTail.position.set(side * 0.048, -0.01, 0.02);
      foxTail.rotation.set(0.08, -side * 0.32, 0);
      foxTail.castShadow = true;
      twinTails!.add(foxTail);
    });
    bodyGroup.add(twinTails);
  } else if (characterId === 'knuckles') {
    const tailGroup = new THREE.Group();
    tailGroup.position.set(0, -0.18, -0.26);
    const tailSeg1 = new THREE.Mesh(makeCurvedQuillGeometry(0.088, 0.32, 0.04), furMat);
    tailSeg1.rotation.set(-1.18, 0, 0);
    const tailSeg2 = new THREE.Mesh(makeCurvedQuillGeometry(0.058, 0.24, 0.02), furMat);
    tailSeg2.position.set(0, 0.10, -0.20);
    tailSeg2.rotation.set(-1.85, 0, 0);
    tailGroup.add(tailSeg1, tailSeg2);
    bodyGroup.add(tailGroup);
    tailMesh = tailGroup;
  } else if (characterId === 'blaze') {
    twinTails = new THREE.Group();
    twinTails.position.set(0, -0.22, -0.24);
    const catTail = new THREE.Mesh(makeCurvedQuillGeometry(0.058, 0.74, 0.22), furMat);
    catTail.rotation.set(-1.15, 0, 0);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 12), trimAccentMat);
    tip.position.set(0, 0.28, -0.56);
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
    const backQuill = new THREE.Mesh(makeCurvedQuillGeometry(0.145, 0.56, 0.14), furMat);
    backQuill.position.set(0, 0.08, -0.22);
    backQuill.rotation.set(-1.45, 0, 0);
    bodyGroup.add(backQuill);
    quills.push({ mesh: backQuill, baseRotX: -1.45, baseRotY: 0, baseRotZ: 0, stiffness: 120, damping: 12, weight: 0.65 });

    const tail = new THREE.Mesh(makeCurvedQuillGeometry(0.085, 0.34, 0.08), furMat);
    tail.position.set(0, -0.22, -0.22);
    tail.rotation.set(-1.32, 0, 0);
    bodyGroup.add(tail);
    tailMesh = tail;
  }

  // 2. Head, Eyes, Muzzle, Ears & Character-Specific Quills/Hair
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.61, 0.04);
  bodyGroup.add(headGroup);

  const headSphere = new THREE.Mesh(
    new THREE.SphereGeometry(characterId === 'sage' ? 0.34 : 0.465, 32, 26),
    characterId === 'sage' ? skinMat : furMat
  );
  headSphere.scale.set(
    characterId === 'sage' ? 0.96 : 1.03,
    characterId === 'sage' ? 1.04 : 0.97,
    characterId === 'sage' ? 0.94 : 1.04
  );
  headSphere.castShadow = true;
  headGroup.add(headSphere);

  const scleraMat = new THREE.MeshPhysicalMaterial({
    color: 0xfafcff,
    roughness: 0.12,
    clearcoat: 0.72,
    clearcoatRoughness: 0.06,
  });
  const eyelidMat = new THREE.MeshPhysicalMaterial({
    color: characterId === 'sage' ? 0xf5e6de : useDefaultSonicTex ? 0xffffff : primaryCol,
    map: useDefaultSonicTex ? textures.sonicFurAlbedo : null,
    roughness: 0.56,
    sheen: 0.85,
    sheenColor: primaryCol.clone().lerp(new THREE.Color(0xffffff), 0.44),
    side: THREE.DoubleSide,
  });

  if (characterId === 'sonic' || characterId === 'shadow' || characterId === 'silver') {
    const eyeBridge = new THREE.Mesh(new THREE.SphereGeometry(0.15, 22, 16), scleraMat);
    eyeBridge.scale.set(1.12, 1.08, 0.58);
    eyeBridge.position.set(0, 0.056, 0.398);
    headGroup.add(eyeBridge);
  }

  // Smooth integrated brow ridge for non-Sage characters (no floating sausage capsules!)
  if (characterId !== 'sage') {
    const furrow = characterId === 'shadow' || characterId === 'knuckles' ? 0.185 : characterId === 'blaze' ? 0.21 : 0.228;
    const ridgeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.265, 0.215, 0.355),
      new THREE.Vector3(-0.138, 0.268, 0.435),
      new THREE.Vector3(0.0, furrow, 0.468),
      new THREE.Vector3(0.138, 0.268, 0.435),
      new THREE.Vector3(0.265, 0.215, 0.355),
    ]);
    const browRidge = new THREE.Mesh(new THREE.TubeGeometry(ridgeCurve, 24, 0.042, 10, false), furMat);
    headGroup.add(browRidge);
  }

  const irises: THREE.Group[] = [];
  const eyelids: THREE.Group[] = [];
  const brows: THREE.Mesh[] = [];
  const eyeRadius = characterId === 'sage' ? 0.115 : 0.152;
  const irisGeo = buildSphericalIrisGeo(eyeRadius * 1.022, characterId === 'sage' ? 0.72 : 0.64);
  const lidGeo = new THREE.SphereGeometry(eyeRadius * 1.045, 20, 14, 0.08, Math.PI - 0.16, 0, Math.PI * 0.96);
  lidGeo.translate(0, -eyeRadius * 1.045, 0);

  [-0.13, 0.13].forEach((ex, idx) => {
    const eyeballGroup = new THREE.Group();
    eyeballGroup.position.set(
      characterId === 'sage' ? ex * 0.9 : ex,
      characterId === 'sage' ? 0.03 : 0.068,
      characterId === 'sage' ? 0.285 : 0.415
    );
    eyeballGroup.scale.set(
      characterId === 'sage' ? 0.78 : 0.95,
      characterId === 'sage' ? 0.92 : 1.24,
      0.6
    );
    eyeballGroup.rotation.y = idx === 0 ? -0.1 : 0.1;
    headGroup.add(eyeballGroup);

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(eyeRadius, 24, 20), scleraMat);
    eyeballGroup.add(sclera);

    const irisPivot = new THREE.Group();
    irisPivot.rotation.y = idx === 0 ? 0.05 : -0.05;
    const irisMesh = new THREE.Mesh(irisGeo, eyeMat);
    irisPivot.add(irisMesh);
    eyeballGroup.add(irisPivot);
    irises.push(irisPivot);

    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, eyeRadius * 1.045, 0);
    lidPivot.scale.set(1, 0.03, 1);
    lidPivot.add(new THREE.Mesh(lidGeo, eyelidMat));
    eyeballGroup.add(lidPivot);
    eyelids.push(lidPivot);

    const brow = new THREE.Mesh(
      new THREE.CapsuleGeometry(characterId === 'sage' ? 0.015 : 0.022, characterId === 'sage' ? 0.12 : 0.135, 6, 10),
      characterId === 'sage' ? soleMat : furMat
    );
    const tilt = characterId === 'shadow' || characterId === 'knuckles' ? 0.28 : 0.12;
    brow.rotation.z = idx === 0 ? Math.PI / 2 - tilt : Math.PI / 2 + tilt;
    brow.position.set(
      characterId === 'sage' ? ex * 0.9 : ex * 0.92,
      characterId === 'sage' ? 0.165 : 0.252,
      characterId === 'sage' ? 0.285 : 0.425
    );
    headGroup.add(brow);
    brows.push(brow);
  });

  if (characterId === 'sage') {
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), skinMat);
    nose.position.set(0, -0.05, 0.32);
    headGroup.add(nose);
  } else if (characterId === 'knuckles') {
    const muzzle = new THREE.Mesh(makeSculptedMuzzleGeometry(0.98), skinMat);
    muzzle.position.set(0, -0.118, 0.345);
    headGroup.add(muzzle);

    const snoutBridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.15, 10, 14), furMat);
    snoutBridge.rotation.x = 0.72;
    snoutBridge.position.set(0, 0.022, 0.425);
    headGroup.add(snoutBridge);

    const nose = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 18, 14),
      new THREE.MeshPhysicalMaterial({ color: 0x090b12, roughness: 0.1, metalness: 0.22, clearcoat: 1.0 })
    );
    nose.scale.set(1.06, 0.78, 1.42);
    nose.position.set(0, -0.038, 0.565);
    headGroup.add(nose);
  } else {
    const muzzle = new THREE.Mesh(makeSculptedMuzzleGeometry(characterId === 'blaze' ? 0.9 : 1.0), skinMat);
    muzzle.position.set(0, -0.122, 0.342);
    headGroup.add(muzzle);

    if (characterId === 'tails') {
      // Fluffy multi-tuft cheek whiskers on both sides
      [-1, 1].forEach((side) => {
        [0, 1, 2].forEach((wi) => {
          const whisker = new THREE.Mesh(makeCurvedQuillGeometry(0.072 - wi * 0.012, 0.24 - wi * 0.03, 0.04), gloveMat);
          whisker.position.set(side * 0.28, -0.095 - wi * 0.048, 0.25 - wi * 0.025);
          whisker.rotation.z = -side * (1.28 + wi * 0.18);
          whisker.rotation.x = 0.18;
          headGroup.add(whisker);
        });
      });
    }

    const nose = new THREE.Mesh(
      new THREE.SphereGeometry(0.058, 18, 14),
      new THREE.MeshPhysicalMaterial({ color: 0x090b12, roughness: 0.1, metalness: 0.2, clearcoat: 1.0 })
    );
    nose.scale.set(0.96, 0.78, 1.42);
    nose.position.set(0, -0.042, 0.565);
    headGroup.add(nose);

    if (characterId === 'sonic' || characterId === 'tails') {
      const smirkCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.02, -0.175, 0.525),
        new THREE.Vector3(0.11, -0.165, 0.51),
        new THREE.Vector3(0.185, -0.128, 0.455),
      ]);
      headGroup.add(
        new THREE.Mesh(new THREE.TubeGeometry(smirkCurve, 10, 0.008, 6, false), new THREE.MeshBasicMaterial({ color: 0x5c341d }))
      );
    }
  }

  // Blaze ruby forehead gem
  if (characterId === 'blaze') {
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.062, 0),
      new THREE.MeshPhysicalMaterial({
        color: 0xff1e42,
        emissive: 0xd90429,
        emissiveIntensity: 0.9,
        roughness: 0.08,
        clearcoat: 1.0,
      })
    );
    gem.position.set(0, 0.22, 0.425);
    headGroup.add(gem);
  }

  // Sculpted Dual-Layer Ears
  let leftEar: THREE.Group;
  let rightEar: THREE.Group;
  if (characterId === 'knuckles' || characterId === 'sage') {
    leftEar = new THREE.Group();
    rightEar = new THREE.Group();
  } else {
    const tall = characterId === 'tails' || characterId === 'blaze';
    const innerMat =
      characterId === 'blaze'
        ? new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.75 })
        : skinMat;
    leftEar = makeSculptedEar(-1, furMat, innerMat, tall);
    rightEar = makeSculptedEar(1, furMat, innerMat, tall);
    headGroup.add(leftEar, rightEar);
  }

  // Character-Distinctive Quills / Hair / Dreadlocks (all spring-physics enabled!)
  if (characterId === 'shadow') {
    const specs = [
      { pos: [0, 0.3, -0.16], rot: [-0.36, 0, 0], len: 0.98, r: 0.23, curve: -0.2 },
      { pos: [-0.23, 0.22, -0.16], rot: [-0.52, 0.36, 0.34], len: 0.92, r: 0.195, curve: -0.18 },
      { pos: [0.23, 0.22, -0.16], rot: [-0.52, -0.36, -0.34], len: 0.92, r: 0.195, curve: -0.18 },
      { pos: [-0.27, -0.02, -0.16], rot: [-1.02, 0.52, 0.38], len: 0.72, r: 0.165, curve: 0.14 },
      { pos: [0.27, -0.02, -0.16], rot: [-1.02, -0.52, -0.38], len: 0.72, r: 0.165, curve: 0.14 },
    ];
    specs.forEach((q, idx) => {
      const mesh = new THREE.Mesh(makeCurvedQuillGeometry(q.r, q.len, q.curve, 1.05), furMat);
      mesh.position.set(q.pos[0], q.pos[1], q.pos[2]);
      mesh.rotation.set(q.rot[0], q.rot[1], q.rot[2]);
      mesh.castShadow = true;
      headGroup.add(mesh);
      const stripe = new THREE.Mesh(makeCurvedQuillGeometry(q.r * 0.54, q.len * 0.88, q.curve), trimAccentMat);
      stripe.position.set(0, 0.04, 0.072);
      mesh.add(stripe);
      quills.push({ mesh, baseRotX: q.rot[0], baseRotY: q.rot[1], baseRotZ: q.rot[2], stiffness: 92, damping: 10, phase: idx * 0.95 });
    });
  } else if (characterId === 'knuckles') {
    const dreadSpecs = [
      { pos: [-0.36, -0.06, 0.14], rot: [0.22, 0.18, 0.38], r: 0.148, len: 0.78, curve: -0.14, ring: true },
      { pos: [0.36, -0.06, 0.14], rot: [0.22, -0.18, -0.38], r: 0.148, len: 0.78, curve: -0.14, ring: true },
      { pos: [-0.41, 0.02, -0.06], rot: [-0.14, 0.22, 0.44], r: 0.145, len: 0.86, curve: 0.08, ring: true },
      { pos: [0.41, 0.02, -0.06], rot: [-0.14, -0.22, -0.44], r: 0.145, len: 0.86, curve: 0.08, ring: true },
      { pos: [-0.26, 0.06, -0.26], rot: [-0.55, 0.28, 0.26], r: 0.15, len: 0.92, curve: 0.16, ring: false },
      { pos: [0.26, 0.06, -0.26], rot: [-0.55, -0.28, -0.26], r: 0.15, len: 0.92, curve: 0.16, ring: false },
      { pos: [-0.1, 0.12, -0.31], rot: [-0.62, 0.1, 0.08], r: 0.155, len: 0.94, curve: 0.18, ring: true },
      { pos: [0.1, 0.12, -0.31], rot: [-0.62, -0.1, -0.08], r: 0.155, len: 0.94, curve: 0.18, ring: true },
      { pos: [-0.16, 0.34, -0.12], rot: [-0.95, 0.16, 0.24], r: 0.14, len: 0.84, curve: 0.2, ring: false },
      { pos: [0.16, 0.34, -0.12], rot: [-0.95, -0.16, -0.24], r: 0.14, len: 0.84, curve: 0.2, ring: false },
    ];
    dreadSpecs.forEach((d, idx) => {
      const mesh = new THREE.Mesh(makeCurvedQuillGeometry(d.r, d.len, d.curve), furMat);
      mesh.position.set(d.pos[0], d.pos[1], d.pos[2]);
      mesh.rotation.set(d.rot[0], d.rot[1], d.rot[2]);
      mesh.rotateX(Math.PI);
      const tipCap = new THREE.Mesh(new THREE.SphereGeometry(d.r * 0.72, 12, 12), furMat);
      tipCap.position.set(0, d.len * 0.18, 0);
      mesh.add(tipCap);
      if (d.ring) {
        const band = new THREE.Mesh(new THREE.TorusGeometry(d.r * 0.95, 0.025, 8, 16), goldMat);
        band.rotation.x = Math.PI / 2;
        band.position.y = d.len * 0.36;
        mesh.add(band);
      }
      headGroup.add(mesh);
      quills.push({ mesh, baseRotX: mesh.rotation.x, baseRotY: mesh.rotation.y, baseRotZ: mesh.rotation.z, stiffness: 74, damping: 9.2, phase: idx * 0.8 });
    });
  } else if (characterId === 'silver') {
    const crests = [
      { pos: [0, 0.37, 0.14], rot: [0.22, 0, 0], len: 0.68, r: 0.165 },
      { pos: [-0.15, 0.33, 0.12], rot: [0.2, 0, 0.44], len: 0.62, r: 0.15 },
      { pos: [0.15, 0.33, 0.12], rot: [0.2, 0, -0.44], len: 0.62, r: 0.15 },
      { pos: [-0.23, 0.14, -0.18], rot: [-0.85, 0.35, 0.3], len: 0.78, r: 0.165 },
      { pos: [0.23, 0.14, -0.18], rot: [-0.85, -0.35, -0.3], len: 0.78, r: 0.165 },
    ];
    crests.forEach((q, idx) => {
      const mesh = new THREE.Mesh(makeCurvedQuillGeometry(q.r, q.len, 0.08), furMat);
      mesh.position.set(q.pos[0], q.pos[1], q.pos[2]);
      mesh.rotation.set(q.rot[0], q.rot[1], q.rot[2]);
      headGroup.add(mesh);
      quills.push({ mesh, baseRotX: q.rot[0], baseRotY: q.rot[1], baseRotZ: q.rot[2], stiffness: 96, damping: 10.2, phase: idx * 1.1 });
    });
  } else if (characterId === 'tails') {
    [-0.06, 0, 0.06].forEach((bx, idx) => {
      const bang = new THREE.Mesh(makeCurvedQuillGeometry(0.064, 0.27 - Math.abs(idx - 1) * 0.03, 0.06), furMat);
      bang.position.set(bx, 0.27, 0.32);
      bang.rotation.set(0.62, 0, -bx * 2.2);
      headGroup.add(bang);
      quills.push({ mesh: bang, baseRotX: 0.62, baseRotY: 0, baseRotZ: -bx * 2.2, stiffness: 88, damping: 9.0, phase: idx * 1.2 });
    });
  } else if (characterId === 'blaze') {
    const ponytail = new THREE.Mesh(makeCurvedQuillGeometry(0.165, 0.8, 0.2), furMat);
    ponytail.position.set(0, 0.29, -0.26);
    ponytail.rotation.set(-0.82, 0, 0);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.036, 10, 18), goldMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.12;
    ponytail.add(band);
    headGroup.add(ponytail);
    quills.push({ mesh: ponytail, baseRotX: -0.82, baseRotY: 0, baseRotZ: 0, stiffness: 72, damping: 8.4, weight: 1.25 });
  } else if (characterId === 'sage') {
    const hairMat = new THREE.MeshPhysicalMaterial({
      color: 0xf1f5f9,
      roughness: 0.32,
      sheen: 0.9,
      sheenColor: new THREE.Color(0xffffff),
    });
    const hairCrown = new THREE.Mesh(
      new THREE.SphereGeometry(0.365, 24, 20, 0, Math.PI * 2, 0, Math.PI * 0.65),
      hairMat
    );
    hairCrown.position.set(0, 0.05, -0.02);
    hairCrown.rotation.x = -0.18;
    headGroup.add(hairCrown);

    const backBob = new THREE.Mesh(
      new THREE.CylinderGeometry(0.335, 0.39, 0.48, 22, 1, false, Math.PI * 0.56, Math.PI * 0.88),
      hairMat
    );
    backBob.position.set(0, -0.15, -0.05);
    headGroup.add(backBob);

    const bangSpecs = [
      { pos: [-0.11, 0.17, 0.26], rot: [0.46, 0.18, 0.34], len: 0.42, r: 0.095, curve: 0.09 },
      { pos: [0.02, 0.2, 0.28], rot: [0.54, -0.12, 0.26], len: 0.36, r: 0.09, curve: 0.08 },
      { pos: [0.18, 0.08, 0.21], rot: [0.32, -0.4, -0.22], len: 0.48, r: 0.095, curve: 0.09 },
      { pos: [-0.24, 0.02, 0.12], rot: [0.22, 0.42, 0.24], len: 0.5, r: 0.098, curve: 0.08 },
      { pos: [0, 0.06, -0.28], rot: [-1.18, 0, 0], len: 0.46, r: 0.125, curve: 0.06 },
    ];
    bangSpecs.forEach((b, idx) => {
      const strand = new THREE.Mesh(makeCurvedQuillGeometry(b.r, b.len, b.curve), hairMat);
      strand.position.set(b.pos[0], b.pos[1], b.pos[2]);
      strand.rotation.set(b.rot[0], b.rot[1], b.rot[2]);
      headGroup.add(strand);
      quills.push({ mesh: strand, baseRotX: b.rot[0], baseRotY: b.rot[1], baseRotZ: b.rot[2], stiffness: 62, damping: 7.6, phase: idx * 0.9 });
    });

    const hairPin = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.032, 0.035), trimAccentMat);
    hairPin.position.set(-0.24, 0.2, 0.17);
    hairPin.rotation.z = 0.42;
    headGroup.add(hairPin);
  } else {
    const specs = [
      { pos: [0, 0.25, -0.22], rot: [-0.72, 0, 0], len: 0.96, r: 0.235, curve: 0.28 },
      { pos: [0, 0.02, -0.28], rot: [-1.14, 0, 0], len: 0.94, r: 0.22, curve: 0.25 },
      { pos: [-0.23, 0.13, -0.22], rot: [-0.94, 0.38, 0.26], len: 0.84, r: 0.185, curve: 0.22 },
      { pos: [0.23, 0.13, -0.22], rot: [-0.94, -0.38, -0.26], len: 0.84, r: 0.185, curve: 0.22 },
      { pos: [-0.28, -0.07, -0.18], rot: [-1.24, 0.54, 0.32], len: 0.66, r: 0.155, curve: 0.16 },
      { pos: [0.28, -0.07, -0.18], rot: [-1.24, -0.54, -0.32], len: 0.66, r: 0.155, curve: 0.16 },
    ];
    specs.forEach((q, idx) => {
      const mesh = new THREE.Mesh(makeCurvedQuillGeometry(q.r, q.len, q.curve, 1.04), furMat);
      mesh.position.set(q.pos[0], q.pos[1], q.pos[2]);
      mesh.rotation.set(q.rot[0], q.rot[1], q.rot[2]);
      mesh.castShadow = true;
      headGroup.add(mesh);
      quills.push({ mesh, baseRotX: q.rot[0], baseRotY: q.rot[1], baseRotZ: q.rot[2], stiffness: 84, damping: 9.4, phase: idx * 1.1 });
    });
  }

  // 3. Customizable Head Accessories (calibrated to headSphere radii: 0.465*(1.03,0.97,1.04) or Sage 0.34)
  const hs = characterId === 'sage' ? 0.74 : 1.0;
  if (custom.hat === 'goggles') {
    // Sleek Aviator Goggles: strap wraps cleanly behind temples so it NEVER cuts across the lenses!
    const strap = new THREE.Mesh(
      new THREE.TorusGeometry(0.47 * hs, 0.028 * hs, 8, 28, Math.PI * 1.48),
      soleMat
    );
    strap.rotation.set(Math.PI / 2 - 0.16, 0, Math.PI * 0.76);
    strap.position.set(0, 0.21 * hs, 0.01 * hs);
    headGroup.add(strap);

    const lensMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.75,
      roughness: 0.06,
      metalness: 0.25,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    });
    const rimMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      metalness: 0.88,
      roughness: 0.18,
    });
    // Gold bridge connecting both lenses cleanly
    const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.016 * hs, 0.016 * hs, 0.11 * hs, 8), rimMat);
    bridge.rotation.z = Math.PI / 2;
    bridge.position.set(0, 0.285 * hs, 0.405 * hs);
    headGroup.add(bridge);

    [-0.135 * hs, 0.135 * hs].forEach((gx) => {
      const gGroup = new THREE.Group();
      gGroup.position.set(gx, 0.285 * hs, 0.365 * hs);
      gGroup.rotation.set(-0.24, gx > 0 ? 0.2 : -0.2, 0);

      const frame = new THREE.Mesh(new THREE.CylinderGeometry(0.105 * hs, 0.108 * hs, 0.075 * hs, 20), rimMat);
      frame.rotation.x = Math.PI / 2;
      const lensRim = new THREE.Mesh(new THREE.TorusGeometry(0.095 * hs, 0.016 * hs, 8, 22), rimMat);
      lensRim.position.z = 0.036 * hs;
      const lens = new THREE.Mesh(new THREE.SphereGeometry(0.088 * hs, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), lensMat);
      lens.rotation.x = Math.PI / 2;
      lens.scale.set(1, 0.55, 1);
      lens.position.z = 0.032 * hs;
      gGroup.add(frame, lensRim, lens);
      headGroup.add(gGroup);
    });
  } else if (custom.hat === 'visor') {
    // Sleek Cyber Visor positioned cleanly IN FRONT of the eyes (zero clipping into sclera!)
    const visorMat = new THREE.MeshPhysicalMaterial({
      color: auraCol,
      emissive: auraCol,
      emissiveIntensity: 1.05,
      transparent: true,
      opacity: 0.72,
      roughness: 0.06,
      metalness: 0.15,
      clearcoat: 1.0,
      side: THREE.DoubleSide,
    });
    const visorR = 0.515 * hs;
    const visor = new THREE.Mesh(
      new THREE.CylinderGeometry(visorR, visorR, 0.155 * hs, 26, 1, true, -Math.PI * 0.29, Math.PI * 0.58),
      visorMat
    );
    visor.position.set(0, 0.115 * hs, 0.135 * hs);
    const topRim = new THREE.Mesh(
      new THREE.TorusGeometry(visorR, 0.015 * hs, 8, 26, Math.PI * 0.58),
      soleMat
    );
    topRim.rotation.set(Math.PI / 2, 0, -Math.PI * 0.29);
    topRim.position.set(0, 0.192 * hs, 0.135 * hs);
    const botRim = new THREE.Mesh(
      new THREE.TorusGeometry(visorR, 0.012 * hs, 8, 26, Math.PI * 0.58),
      soleMat
    );
    botRim.rotation.set(Math.PI / 2, 0, -Math.PI * 0.29);
    botRim.position.set(0, 0.038 * hs, 0.135 * hs);
    headGroup.add(visor, topRim, botRim);
  } else if (custom.hat === 'crown') {
    // Royal Crown lifted proudly onto the top of the skull (zero sinking!)
    const crownGroup = new THREE.Group();
    crownGroup.position.set(0, 0.455 * hs, 0.01 * hs);
    crownGroup.rotation.x = -0.06;
    const cr = 0.22 * hs;
    const band = new THREE.Mesh(new THREE.TorusGeometry(cr, 0.032 * hs, 10, 26), goldMat);
    band.rotation.x = Math.PI / 2;
    crownGroup.add(band);
    const jewelMat = new THREE.MeshStandardMaterial({
      color: auraHex,
      emissive: auraHex,
      emissiveIntensity: 1.5,
      roughness: 0.1,
    });
    for (let s = 0; s < 5; s++) {
      const ang = (s / 5) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.052 * hs, 0.175 * hs, 4), goldMat);
      spike.position.set(Math.cos(ang) * cr, 0.09 * hs, Math.sin(ang) * cr);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.026 * hs, 10, 10), jewelMat);
      orb.position.set(Math.cos(ang) * cr, 0.178 * hs, Math.sin(ang) * cr);
      crownGroup.add(spike, orb);
    }
    headGroup.add(crownGroup);
  } else if (custom.hat === 'headphones') {
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.505 * hs, 0.034 * hs, 8, 28, Math.PI), soleMat);
    arc.position.set(0, 0.08 * hs, 0);
    headGroup.add(arc);
    [-0.505 * hs, 0.505 * hs].forEach((hx) => {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.142 * hs, 0.142 * hs, 0.095 * hs, 18), soleMat);
      cup.rotation.z = Math.PI / 2;
      cup.position.set(hx, 0.08 * hs, 0.02 * hs);
      const glowRing = new THREE.Mesh(new THREE.TorusGeometry(0.112 * hs, 0.018 * hs, 6, 18), trimAccentMat);
      glowRing.rotation.y = Math.PI / 2;
      glowRing.position.set(hx + (hx > 0 ? 0.05 * hs : -0.05 * hs), 0.08 * hs, 0.02 * hs);
      headGroup.add(cup, glowRing);
    });
  } else if (custom.hat === 'halo') {
    const haloMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfbbf24,
      emissiveIntensity: 1.85,
      roughness: 0.15,
      metalness: 0.35,
    });
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.32 * hs, 0.03 * hs, 8, 28), haloMat);
    halo.rotation.x = Math.PI / 2 - 0.12;
    halo.position.set(0, 0.62 * hs, -0.02 * hs);
    headGroup.add(halo);
    quills.push({ mesh: halo, baseRotX: Math.PI / 2 - 0.12, baseRotY: 0, baseRotZ: 0, stiffness: 36, damping: 6.2, weight: 0.6 });
  } else if (custom.hat === 'horns') {
    // Bold Chaos Horns rising clearly ABOVE the upper skull and ears!
    const hornMat = new THREE.MeshStandardMaterial({
      color: auraHex,
      emissive: auraHex,
      emissiveIntensity: 1.65,
      roughness: 0.18,
      metalness: 0.55,
    });
    const hornBaseMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.85,
      roughness: 0.25,
    });
    [-1, 1].forEach((side) => {
      const hg = new THREE.Group();
      hg.position.set(side * 0.22 * hs, 0.415 * hs, 0.05 * hs);
      hg.rotation.set(-0.22, 0, -side * 0.42);
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.088 * hs, 0.105 * hs, 0.07 * hs, 12), hornBaseMat);
      collar.position.y = 0.02 * hs;
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.082 * hs, 0.48 * hs, 12), hornMat);
      horn.position.y = 0.25 * hs;
      hg.add(collar, horn);
      headGroup.add(hg);
    });
  } else if (custom.hat === 'aura_crown') {
    const tiaraMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.15,
      metalness: 0.8,
      roughness: 0.18,
    });
    const gemMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      emissive: 0x06b6d4,
      emissiveIntensity: 1.6,
      clearcoat: 1.0,
      roughness: 0.06,
    });
    // Seat the Star Tiara directly against the upper forehead curve of the skull!
    const tiaraGroup = new THREE.Group();
    tiaraGroup.position.set(0, 0.285 * hs, 0.02 * hs);
    tiaraGroup.rotation.x = -0.24;
    const tiaraR = 0.365 * hs;
    const arc = new THREE.Mesh(new THREE.TorusGeometry(tiaraR, 0.022 * hs, 8, 28, Math.PI), tiaraMat);
    arc.rotation.x = Math.PI / 2;
    tiaraGroup.add(arc);
    for (let i = -2; i <= 2; i++) {
      const ang = Math.PI * 0.5 + i * 0.28;
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry((i === 0 ? 0.066 : 0.044) * hs, 0), gemMat);
      gem.position.set(
        Math.cos(ang) * tiaraR,
        (0.042 + (2 - Math.abs(i)) * 0.032) * hs,
        Math.sin(ang) * tiaraR
      );
      tiaraGroup.add(gem);
    }
    headGroup.add(tiaraGroup);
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
    quills.push({ mesh: scarfTail, baseRotX: -0.24, baseRotY: 0, baseRotZ: 0, stiffness: 58, damping: 7.2, weight: 1.4 });
  } else if (custom.backGear === 'chaos_cape') {
    const capeMat = new THREE.MeshStandardMaterial({
      color: trimAccentMat.color,
      emissive: auraHex,
      emissiveIntensity: 0.35,
      roughness: 0.55,
      side: THREE.DoubleSide,
    });
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.055, 8, 20), goldMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.28, -0.02);
    const cape = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.96, 0.045), capeMat);
    cape.position.set(0, -0.18, -0.34);
    cape.rotation.x = 0.24;
    const goldHem = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.08, 0.052), goldMat);
    goldHem.position.set(0, -0.46, 0);
    cape.add(goldHem);
    bodyGroup.add(collar, cape);
    quills.push({ mesh: cape, baseRotX: 0.24, baseRotY: 0, baseRotZ: 0, stiffness: 48, damping: 6.8, weight: 1.65 });
  } else if (custom.backGear === 'twin_blades') {
    const bladeMat = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: auraHex,
      emissiveIntensity: 1.55,
      roughness: 0.14,
      metalness: 0.72,
    });
    [-1, 1].forEach((side) => {
      const sword = new THREE.Group();
      sword.position.set(0, 0.12, -0.31);
      sword.rotation.z = side * 0.68;
      const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.24, 8), soleMat);
      hilt.position.y = 0.36;
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.045, 0.06), goldMat);
      guard.position.y = 0.24;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.92, 0.026), bladeMat);
      blade.position.y = -0.24;
      sword.add(hilt, guard, blade);
      bodyGroup.add(sword);
    });
  } else if (custom.backGear === 'emerald_ring') {
    const emeraldColors = [0x10b981, 0x3b82f6, 0xef4444, 0xfbbf24, 0xa855f7, 0x22d3ee, 0xf8fafc];
    const emGroup = new THREE.Group();
    emGroup.position.set(0, 0.18, -0.44);
    for (let i = 0; i < emeraldColors.length; i++) {
      const ang = (i / emeraldColors.length) * Math.PI * 2;
      const gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.085, 0),
        new THREE.MeshStandardMaterial({
          color: emeraldColors[i],
          emissive: emeraldColors[i],
          emissiveIntensity: 1.45,
          roughness: 0.12,
          metalness: 0.4,
        })
      );
      gem.position.set(Math.cos(ang) * 0.48, Math.sin(ang) * 0.48, 0);
      emGroup.add(gem);
    }
    bodyGroup.add(emGroup);
    quills.push({ mesh: emGroup, baseRotX: 0, baseRotY: 0, baseRotZ: 0, stiffness: 28, damping: 5.5, weight: 0.8 });
  }

  // 5. Seamless Articulated Arms + Character-Authentic Gloves & Inhibitor Rings
  const armMat = characterId === 'sonic' ? skinMat : characterId === 'sage' ? soleMat : furMat;
  const shoulderRimMat = characterId === 'sage' ? trimAccentMat : furMat;
  const cuffMat =
    characterId === 'sage'
      ? trimAccentMat
      : characterId === 'blaze'
      ? gloveMat
      : gloveMat;
  const hasGoldRing =
    characterId === 'shadow'
      ? goldMat
      : characterId === 'silver'
      ? new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.9, roughness: 0.2 })
      : undefined;
  const knucklesStripeMat =
    characterId === 'knuckles'
      ? new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.42 })
      : undefined;

  const leftArmParts = buildSeamlessArm(-1, armMat, shoulderRimMat, gloveMat, cuffMat, {
    isKnuckles: characterId === 'knuckles',
    hasCuffStripe: knucklesStripeMat,
    hasGoldRing,
  });
  const rightArmParts = buildSeamlessArm(1, armMat, shoulderRimMat, gloveMat, cuffMat, {
    isKnuckles: characterId === 'knuckles',
    hasCuffStripe: knucklesStripeMat,
    hasGoldRing,
  });
  bodyGroup.add(leftArmParts.shoulder, rightArmParts.shoulder);

  // 6. Seamless Articulated Legs + Contoured ExtrudeGeometry Character Shoes (ZERO black block soles!)
  const jetFlames: THREE.Mesh[] = [];
  const makeLeg = (side: number) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.145, -0.28, 0);

    const legMat = characterId === 'sage' ? soleMat : furMat;
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.076, 0.18, 8, 14), legMat);
    thigh.position.set(0, -0.125, 0);
    thigh.castShadow = true;
    hip.add(thigh);

    const shin = new THREE.Group();
    shin.position.set(0, -0.26, 0);
    hip.add(shin);

    const kneeJoint = new THREE.Mesh(new THREE.SphereGeometry(0.074, 14, 12), legMat);
    shin.add(kneeJoint);

    const calf = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.18, 8, 14), legMat);
    calf.position.set(0, -0.125, 0);
    calf.castShadow = true;
    shin.add(calf);

    const sockCuffMat =
      characterId === 'shadow' || characterId === 'knuckles'
        ? goldMat
        : characterId === 'silver' || characterId === 'sage'
        ? trimAccentMat
        : gloveMat;
    const sockCuff = new THREE.Mesh(new THREE.TorusGeometry(0.114, 0.044, 10, 20), sockCuffMat);
    sockCuff.rotation.x = Math.PI / 2;
    sockCuff.position.set(0, -0.246, 0);
    shin.add(sockCuff);

    const shoeGroup = new THREE.Group();
    shoeGroup.position.set(0, -0.32, 0.02);
    shin.add(shoeGroup);

    const chosenShoe = custom.shoeStyle || 'classic';
    if (characterId === 'shadow') {
      // Shadow ALWAYS wears Rocket Air Shoes (hover skates + twin thruster pods + jet flames)
      // with distinct silhouettes/finishes across all 7 shoe variants!
      const styleMap: Record<
        ShoeStyle,
        {
          shell: number;
          shellEmissive?: number;
          shellRough?: number;
          shellMetal?: number;
          trim: number;
          trimEmissive?: number;
          trimInt?: number;
          sole: number;
          flame: number;
          hasGrindPlate?: boolean;
          hasTwinFin?: boolean;
        }
      > = {
        classic: {
          shell: 0xf8fafc,
          trim: 0xdc2626,
          trimEmissive: 0x991b1b,
          trimInt: 0.45,
          sole: 0x111827,
          flame: 0xff7b29,
        },
        soap: {
          shell: 0xf1f5f9,
          trim: 0xef4444,
          trimEmissive: 0xb91c1c,
          trimInt: 0.4,
          sole: 0xcbd5e1,
          flame: 0xff6b2b,
          hasGrindPlate: true,
        },
        cyber: {
          shell: 0x0f172a,
          shellRough: 0.28,
          shellMetal: 0.68,
          trim: 0x06b6d4,
          trimEmissive: 0x22d3ee,
          trimInt: 1.35,
          sole: 0x083344,
          flame: 0x22d3ee,
          hasTwinFin: true,
        },
        royal: {
          shell: 0x312e81,
          trim: 0xfacc15,
          trimEmissive: 0xb45309,
          trimInt: 0.45,
          sole: 0x1e1b4b,
          flame: 0xc084fc,
          hasTwinFin: true,
        },
        flame: {
          shell: 0x9a3412,
          shellEmissive: 0x7c2d12,
          trim: 0xfbbf24,
          trimEmissive: 0xf97316,
          trimInt: 1.3,
          sole: 0x1c1917,
          flame: 0xfde047,
          hasTwinFin: true,
        },
        ice: {
          shell: 0xbae6fd,
          shellEmissive: 0x0284c7,
          shellRough: 0.08,
          trim: 0xf0f9ff,
          trimEmissive: 0x38bdf8,
          trimInt: 0.95,
          sole: 0x0c4a6e,
          flame: 0x7dd3fc,
        },
        gold: {
          shell: 0xfacc15,
          shellEmissive: 0xb45309,
          shellRough: 0.16,
          shellMetal: 0.92,
          trim: 0xdc2626,
          trimEmissive: 0x991b1b,
          trimInt: 0.6,
          sole: 0x1f2937,
          flame: 0xfef08a,
          hasTwinFin: true,
        },
      };
      const cfg = styleMap[chosenShoe] || styleMap.classic;
      const airShellMat = new THREE.MeshPhysicalMaterial({
        color: cfg.shell,
        emissive: cfg.shellEmissive ?? 0x000000,
        emissiveIntensity: cfg.shellEmissive ? 0.32 : 0,
        roughness: cfg.shellRough ?? 0.2,
        metalness: cfg.shellMetal ?? 0.18,
        clearcoat: 0.88,
      });
      const jetTrimMat = new THREE.MeshStandardMaterial({
        color: cfg.trim,
        emissive: cfg.trimEmissive ?? cfg.trim,
        emissiveIntensity: cfg.trimInt ?? 0.42,
        roughness: 0.24,
        metalness: 0.48,
      });
      const airSoleMat = new THREE.MeshStandardMaterial({
        color: cfg.sole,
        roughness: cfg.hasGrindPlate ? 0.18 : 0.45,
        metalness: cfg.hasGrindPlate ? 0.9 : 0.42,
      });

      const sole = new THREE.Mesh(makeContouredSoleGeometry(0.162, -0.172, 0.365, 0.058), airSoleMat);
      sole.position.set(0, -0.116, 0.02);
      sole.castShadow = true;
      shoeGroup.add(sole);

      // Skate hover keel & optional chrome grind rail under arch
      const skateKeel = new THREE.Mesh(
        new THREE.BoxGeometry(cfg.hasGrindPlate ? 0.22 : 0.16, 0.032, 0.32),
        cfg.hasGrindPlate ? airSoleMat : jetTrimMat
      );
      skateKeel.position.set(0, -0.145, 0.01);
      shoeGroup.add(skateKeel);

      const upper = new THREE.Mesh(makeSculptedSneakerUpperGeometry(0.154, 0.47), airShellMat);
      upper.position.set(0, -0.018, 0.095);
      upper.castShadow = true;
      shoeGroup.add(upper);

      const jetBand = new THREE.Mesh(
        new THREE.TorusGeometry(0.144, 0.028, 10, 22, Math.PI * 0.92),
        jetTrimMat
      );
      jetBand.rotation.z = Math.PI * 0.04;
      jetBand.position.set(0, -0.014, 0.095);
      jetBand.scale.set(1.05, 1.06, 1.28);
      shoeGroup.add(jetBand);

      const tongue = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.145, 8, 12), airSoleMat);
      tongue.rotation.x = 0.88;
      tongue.position.set(0, 0.064, -0.01);
      shoeGroup.add(tongue);

      if (cfg.hasTwinFin) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.11, 0.15), jetTrimMat);
        fin.rotation.x = -0.35;
        fin.position.set(0, 0.045, -0.12);
        shoeGroup.add(fin);
      }

      // Twin side hover thruster pods
      [-0.178, 0.178].forEach((tx) => {
        const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.084, 0.3, 14), airSoleMat);
        pod.rotation.x = Math.PI / 2 + 0.24;
        pod.position.set(tx, -0.032, 0.032);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.076, 0.02, 8, 16), jetTrimMat);
        rim.position.set(tx, -0.068, -0.11);
        const intakeRing = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.014, 8, 14), goldMat);
        intakeRing.position.set(tx, -0.002, 0.16);
        shoeGroup.add(pod, rim, intakeRing);
      });

      // Dual aft/downward hover rocket nozzles + additive jet flames
      [-0.082, 0.082].forEach((nx) => {
        const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.075, 0.082, 12), goldMat);
        nozzle.rotation.x = 0.26;
        nozzle.position.set(nx, -0.155, -0.01);
        shoeGroup.add(nozzle);

        const flame = new THREE.Mesh(
          new THREE.ConeGeometry(0.098, 0.48, 10),
          new THREE.MeshBasicMaterial({
            color: cfg.flame,
            transparent: true,
            opacity: 0.92,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        flame.rotation.x = Math.PI + 0.42;
        flame.position.set(nx, -0.32, -0.14);
        flame.visible = false;
        shoeGroup.add(flame);
        jetFlames.push(flame);
      });
    } else if (chosenShoe === 'soap') {
      const soapWhite = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.2, clearcoat: 0.85 });
      const soapRed = new THREE.MeshPhysicalMaterial({ color: 0xdc2626, roughness: 0.22, clearcoat: 0.8 });
      const grindSteel = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.18, metalness: 0.92 });
      buildChunkySpeedShoe(shoeGroup, side, soapWhite, grindSteel, soapRed, goldMat, soapRed, soapRed, { hasHeelTab: true });
    } else if (chosenShoe === 'cyber') {
      const carbonMat = new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.32, metalness: 0.65, clearcoat: 0.7 });
      const neonSoleMat = new THREE.MeshStandardMaterial({ color: 0x06b6d4, emissive: 0x0891b2, emissiveIntensity: 1.45, roughness: 0.2 });
      buildChunkySpeedShoe(shoeGroup, side, carbonMat, neonSoleMat, trimAccentMat, neonSoleMat, neonSoleMat, neonSoleMat);
    } else if (chosenShoe === 'royal') {
      const velvetMat = new THREE.MeshPhysicalMaterial({ color: 0x312e81, roughness: 0.38, sheen: 0.8, sheenColor: new THREE.Color(0x818cf8) });
      const royalSole = new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.5, metalness: 0.35 });
      buildChunkySpeedShoe(shoeGroup, side, velvetMat, royalSole, goldMat, goldMat, goldMat, goldMat);
    } else if (chosenShoe === 'flame') {
      const flameUpper = new THREE.MeshPhysicalMaterial({ color: 0xea580c, emissive: 0x9a3412, emissiveIntensity: 0.45, roughness: 0.24, clearcoat: 0.8 });
      const emberSole = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xf97316, emissiveIntensity: 1.35, roughness: 0.22 });
      buildChunkySpeedShoe(shoeGroup, side, flameUpper, emberSole, goldMat, goldMat, emberSole, emberSole);
    } else if (chosenShoe === 'ice') {
      const iceUpper = new THREE.MeshPhysicalMaterial({ color: 0x7dd3fc, emissive: 0x0284c7, emissiveIntensity: 0.38, roughness: 0.08, metalness: 0.15, clearcoat: 1.0 });
      const frostSole = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, emissive: 0x38bdf8, emissiveIntensity: 0.95, roughness: 0.14 });
      buildChunkySpeedShoe(shoeGroup, side, iceUpper, frostSole, gloveMat, frostSole, gloveMat, frostSole);
    } else if (chosenShoe === 'gold') {
      const champGold = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xb45309, emissiveIntensity: 0.35, roughness: 0.16, metalness: 0.94 });
      buildChunkySpeedShoe(shoeGroup, side, champGold, soleMat, gloveMat, goldMat, goldMat, gloveMat);
    } else if (characterId === 'knuckles') {
      const greenBandMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.38, metalness: 0.1 });
      const heavySoleMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.65, metalness: 0.32 });
      buildChunkySpeedShoe(shoeGroup, side, shoeMat, heavySoleMat, greenBandMat, goldMat, midsoleMat, goldMat, {
        isKnuckles: true,
      });
    } else if (characterId === 'tails') {
      const whiteToeMat = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.25, clearcoat: 0.65 });
      buildChunkySpeedShoe(shoeGroup, side, shoeMat, soleMat, gloveMat, goldMat, midsoleMat, whiteToeMat);
    } else if (characterId === 'silver') {
      const navyMat = new THREE.MeshPhysicalMaterial({ color: 0x1e293b, roughness: 0.26, clearcoat: 0.72 });
      const cyanBandMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.65 });
      buildChunkySpeedShoe(shoeGroup, side, navyMat, soleMat, cyanBandMat, goldMat, midsoleMat, gloveMat);
    } else if (characterId === 'blaze') {
      buildChunkySpeedShoe(shoeGroup, side, trimAccentMat, soleMat, gloveMat, goldMat, goldMat);
    } else if (characterId === 'sage') {
      buildChunkySpeedShoe(shoeGroup, side, soleMat, trimAccentMat, trimAccentMat, trimAccentMat, soleMat);
    } else {
      buildChunkySpeedShoe(shoeGroup, side, shoeMat, soleMat, gloveMat, goldMat, midsoleMat);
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
  const origFurMap = furMat.map;
  const origEyelidColor = eyelidMat.color.clone();
  const origEyelidMap = eyelidMat.map;
  const origSheenColor = furMat.sheenColor.clone();
  const origEyeEmissiveIntensity = eyeMat.emissiveIntensity;
  let customSuperApplied = false;

  const setSuperMode = (active: boolean) => {
    if (active === customSuperApplied) return;
    customSuperApplied = active;
    if (active) {
      furMat.map = null;
      furMat.needsUpdate = true;
      furMat.color.setHex(0xffdf2b);
      furMat.emissive.setHex(0xea9800);
      furMat.emissiveIntensity = 0.52;
      furMat.sheenColor.setHex(0xfff7b2);
      eyelidMat.map = null;
      eyelidMat.needsUpdate = true;
      eyelidMat.color.setHex(0xffdf2b);
      eyelidMat.emissive.setHex(0xc27800);
      eyelidMat.emissiveIntensity = 0.42;
      eyeMat.emissive.setHex(0xff1122);
      eyeMat.emissiveIntensity = 0.38;
      auraLight.color.setHex(0xffd23f);
      (boostCone.material as THREE.MeshBasicMaterial).color.setHex(0xffdf6b);
      (boostConeOuter.material as THREE.MeshBasicMaterial).color.setHex(0xffa800);
      (machRing.material as THREE.MeshBasicMaterial).color.setHex(0xfff5b8);
      spinOuterMat.color.setHex(0xffdf6b);
      spinOuterMat.emissive.setHex(0xff9900);
      spinRingMat.color.setHex(0xfef08a);
    } else {
      furMat.map = origFurMap;
      furMat.needsUpdate = true;
      furMat.color.copy(origFurColor);
      furMat.emissive.setHex(0x000000);
      furMat.emissiveIntensity = 0;
      furMat.sheenColor.copy(origSheenColor);
      eyelidMat.map = origEyelidMap;
      eyelidMat.needsUpdate = true;
      eyelidMat.color.copy(origEyelidColor);
      eyelidMat.emissive.setHex(0x000000);
      eyelidMat.emissiveIntensity = 0;
      eyeMat.emissive.copy(eyeCol);
      eyeMat.emissiveIntensity = origEyeEmissiveIntensity;
      auraLight.color.setHex(auraHex);
      (boostCone.material as THREE.MeshBasicMaterial).color.setHex(auraHex);
      (boostConeOuter.material as THREE.MeshBasicMaterial).color.setHex(auraHex);
      (machRing.material as THREE.MeshBasicMaterial).color.setHex(0xffffff);
      spinOuterMat.color.setHex(auraHex);
      spinOuterMat.emissive.setHex(auraHex);
      spinRingMat.color.setHex(auraHex);
    }
  };

  const updatePhysics = attachRigSpringPhysics(quills, leftEar, rightEar, tailMesh, characterId);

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
    tailMesh,
    runeRings,
    sageOrbs,
    abilityShieldMesh,
    parryRingMesh,
    jetFlames: jetFlames.length > 0 ? jetFlames : undefined,
    customAuraHex: auraHex,
    setSuperMode,
    updatePhysics,
  };
}


