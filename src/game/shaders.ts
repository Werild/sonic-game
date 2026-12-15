import * as THREE from 'three';

export interface ProceduralTextures {
  stoneAlbedo: THREE.CanvasTexture;
  stoneNormal: THREE.CanvasTexture;
  cyberWallAlbedo: THREE.CanvasTexture;
  cyberWallEmissive: THREE.CanvasTexture;
  grassAlbedo: THREE.CanvasTexture;
  grassNormal: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  sonicFurAlbedo: THREE.CanvasTexture;
  sonicFurNormal: THREE.CanvasTexture;
  sonicShoeAlbedo: THREE.CanvasTexture;
  sonicGloveAlbedo: THREE.CanvasTexture;
  sonicSkinAlbedo: THREE.CanvasTexture;
  sonicIrisMap: THREE.CanvasTexture;
  tailsFurAlbedo: THREE.CanvasTexture;
  tailsShoeAlbedo: THREE.CanvasTexture;
  barkAlbedo: THREE.CanvasTexture;
  barkNormal: THREE.CanvasTexture;
  foliageAlbedo: THREE.CanvasTexture;
}

function buildNormalFromHeightCanvas(src: HTMLCanvasElement, strength = 2.2): THREE.CanvasTexture {
  const w = src.width;
  const h = src.height;
  const ctx = src.getContext('2d')!;
  const data = ctx.getImageData(0, 0, w, h).data;

  const outCanvas = document.createElement('canvas');
  outCanvas.width = w;
  outCanvas.height = h;
  const outCtx = outCanvas.getContext('2d')!;
  const outImg = outCtx.createImageData(w, h);
  const dst = outImg.data;

  const lum = (x: number, y: number) => {
    const cx = (x + w) % w;
    const cy = (y + h) % h;
    const idx = (cy * w + cx) * 4;
    return (data[idx] * 0.3 + data[idx + 1] * 0.59 + data[idx + 2] * 0.11) / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (lum(x + 1, y) - lum(x - 1, y)) * strength;
      const dy = (lum(x, y + 1) - lum(x, y - 1)) * strength;
      const nx = -dx;
      const ny = -dy;
      const nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);
      const idx = (y * w + x) * 4;
      dst[idx] = Math.round((nx * invLen * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((ny * invLen * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((nz * invLen * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  outCtx.putImageData(outImg, 0, 0);
  const tex = new THREE.CanvasTexture(outCanvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createProceduralTextures(
  maxAnisotropy: number,
  maxTextureSize = 4096,
  isSoftwareGl = false
): ProceduralTextures {
  const cap = (target: number) => Math.min(target, maxTextureSize, isSoftwareGl ? 1024 : 4096);

  // 1. 4K-Grade Ancient Weathered Monolith Stone + Moss Crevices (2048px)
  const stoneSize = cap(2048);
  const stoneCanvas = document.createElement('canvas');
  stoneCanvas.width = stoneSize;
  stoneCanvas.height = stoneSize;
  const sCtx = stoneCanvas.getContext('2d')!;
  sCtx.fillStyle = '#3c4554';
  sCtx.fillRect(0, 0, stoneSize, stoneSize);

  const stoneScale = stoneSize / 512;
  for (let i = 0; i < 32000; i++) {
    const x = Math.random() * stoneSize;
    const y = Math.random() * stoneSize;
    const v = 32 + Math.floor(Math.random() * 62);
    if (i % 14 === 0) {
      sCtx.fillStyle = `rgba(46, 88, 44, ${0.26 + Math.random() * 0.34})`;
    } else if (i % 29 === 0) {
      sCtx.fillStyle = `rgba(116, 130, 152, 0.25)`;
    } else {
      sCtx.fillStyle = `rgb(${v}, ${v + 5}, ${v + 13})`;
    }
    const sz = (1.2 + Math.random() * 4.5) * stoneScale;
    sCtx.fillRect(x, y, sz, sz * (0.7 + Math.random() * 0.6));
  }
  // Fine stone fractures & quartz veins
  sCtx.strokeStyle = 'rgba(18, 24, 34, 0.55)';
  sCtx.lineWidth = Math.max(1.5, 1.8 * stoneScale);
  for (let c = 0; c < 48; c++) {
    let cx = Math.random() * stoneSize;
    let cy = Math.random() * stoneSize;
    sCtx.beginPath();
    sCtx.moveTo(cx, cy);
    for (let s = 0; s < 5; s++) {
      cx += (Math.random() - 0.5) * 48 * stoneScale;
      cy += (Math.random() - 0.5) * 48 * stoneScale;
      sCtx.lineTo(cx, cy);
    }
    sCtx.stroke();
  }
  // Chiseled ashlar masonry blocks with bevel highlight + deep mortar seam
  const blockH = Math.round(stoneSize / 8);
  const blockW = Math.round(stoneSize / 4);
  for (let row = 0; row < 8; row++) {
    const y = row * blockH;
    sCtx.strokeStyle = 'rgba(10, 14, 22, 0.85)';
    sCtx.lineWidth = Math.max(3, 3.2 * stoneScale);
    sCtx.beginPath();
    sCtx.moveTo(0, y);
    sCtx.lineTo(stoneSize, y);
    sCtx.stroke();

    sCtx.strokeStyle = 'rgba(130, 146, 172, 0.24)';
    sCtx.lineWidth = Math.max(1.5, 1.5 * stoneScale);
    sCtx.beginPath();
    sCtx.moveTo(0, y + 3 * stoneScale);
    sCtx.lineTo(stoneSize, y + 3 * stoneScale);
    sCtx.stroke();

    for (let x = row % 2 === 0 ? 0 : blockW / 2; x < stoneSize; x += blockW) {
      sCtx.strokeStyle = 'rgba(10, 14, 22, 0.82)';
      sCtx.lineWidth = Math.max(2.5, 2.8 * stoneScale);
      sCtx.beginPath();
      sCtx.moveTo(x, y);
      sCtx.lineTo(x, y + blockH);
      sCtx.stroke();
    }
  }
  const stoneAlbedo = new THREE.CanvasTexture(stoneCanvas);
  stoneAlbedo.colorSpace = THREE.SRGBColorSpace;
  stoneAlbedo.wrapS = THREE.RepeatWrapping;
  stoneAlbedo.wrapT = THREE.RepeatWrapping;
  stoneAlbedo.repeat.set(3, 3);
  stoneAlbedo.anisotropy = maxAnisotropy;

  const stoneNormCanvas = document.createElement('canvas');
  const stoneNormSz = cap(1024);
  stoneNormCanvas.width = stoneNormSz;
  stoneNormCanvas.height = stoneNormSz;
  stoneNormCanvas.getContext('2d')!.drawImage(stoneCanvas, 0, 0, stoneNormSz, stoneNormSz);
  const stoneNormal = buildNormalFromHeightCanvas(stoneNormCanvas, 3.4);
  stoneNormal.repeat.set(3, 3);
  stoneNormal.anisotropy = maxAnisotropy;

  // 2. High-Definition Runnable Vertical Cyber Wall Texture (1024px)
  const wallSz = cap(1024);
  const wallScale = wallSz / 256;
  const wallCanvas = document.createElement('canvas');
  wallCanvas.width = wallSz;
  wallCanvas.height = wallSz;
  const wCtx = wallCanvas.getContext('2d')!;
  wCtx.fillStyle = '#182132';
  wCtx.fillRect(0, 0, wallSz, wallSz);
  // Subtle brushed metal micro-grain
  for (let i = 0; i < 6500; i++) {
    wCtx.fillStyle = i % 2 === 0 ? 'rgba(38, 56, 86, 0.25)' : 'rgba(8, 14, 26, 0.3)';
    wCtx.fillRect(Math.random() * wallSz, Math.random() * wallSz, 14 * wallScale, 1.5 * wallScale);
  }
  wCtx.strokeStyle = '#0c1320';
  wCtx.lineWidth = 2.2 * wallScale;
  for (let i = 0; i <= wallSz; i += 32 * wallScale) {
    wCtx.beginPath();
    wCtx.moveTo(i, 0);
    wCtx.lineTo(i, wallSz);
    wCtx.stroke();
    wCtx.beginPath();
    wCtx.moveTo(0, i);
    wCtx.lineTo(wallSz, i);
    wCtx.stroke();
  }
  wCtx.strokeStyle = '#00e5ff';
  wCtx.lineWidth = 4 * wallScale;
  for (let y = 32 * wallScale; y < wallSz; y += 64 * wallScale) {
    wCtx.beginPath();
    wCtx.moveTo(72 * wallScale, y + 18 * wallScale);
    wCtx.lineTo(128 * wallScale, y - 13 * wallScale);
    wCtx.lineTo(184 * wallScale, y + 18 * wallScale);
    wCtx.stroke();
  }
  const cyberWallAlbedo = new THREE.CanvasTexture(wallCanvas);
  cyberWallAlbedo.colorSpace = THREE.SRGBColorSpace;
  cyberWallAlbedo.wrapS = THREE.RepeatWrapping;
  cyberWallAlbedo.wrapT = THREE.RepeatWrapping;
  cyberWallAlbedo.repeat.set(1, 3);
  cyberWallAlbedo.anisotropy = maxAnisotropy;

  const emCanvas = document.createElement('canvas');
  emCanvas.width = wallSz;
  emCanvas.height = wallSz;
  const eCtx = emCanvas.getContext('2d')!;
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, wallSz, wallSz);
  eCtx.strokeStyle = '#00f2ff';
  eCtx.lineWidth = 4 * wallScale;
  for (let y = 32 * wallScale; y < wallSz; y += 64 * wallScale) {
    eCtx.beginPath();
    eCtx.moveTo(72 * wallScale, y + 18 * wallScale);
    eCtx.lineTo(128 * wallScale, y - 13 * wallScale);
    eCtx.lineTo(184 * wallScale, y + 18 * wallScale);
    eCtx.stroke();
  }
  eCtx.fillStyle = '#00c8ff';
  eCtx.fillRect(7 * wallScale, 0, 5 * wallScale, wallSz);
  eCtx.fillRect(wallSz - 12 * wallScale, 0, 5 * wallScale, wallSz);
  const cyberWallEmissive = new THREE.CanvasTexture(emCanvas);
  cyberWallEmissive.colorSpace = THREE.SRGBColorSpace;
  cyberWallEmissive.wrapS = THREE.RepeatWrapping;
  cyberWallEmissive.wrapT = THREE.RepeatWrapping;
  cyberWallEmissive.repeat.set(1, 3);
  cyberWallEmissive.anisotropy = maxAnisotropy;

  // 3. True 4K Highland Meadow Grass + Clover + Soil Albedo (up to 4096px) & 2K Normal Map
  const grassSize = cap(4096);
  const gScale = grassSize / 2048;
  const grassCanvas = document.createElement('canvas');
  grassCanvas.width = grassSize;
  grassCanvas.height = grassSize;
  const gCtx = grassCanvas.getContext('2d')!;
  gCtx.fillStyle = '#29522d';
  gCtx.fillRect(0, 0, grassSize, grassSize);

  // Seamless organic meadow mottling & fertile soil patches
  for (let i = 0; i < 3200; i++) {
    const x = Math.random() * grassSize;
    const y = Math.random() * grassSize;
    const rx = (18 + Math.random() * 58) * gScale;
    const ry = (14 + Math.random() * 48) * gScale;
    const rot = Math.random() * Math.PI;
    const type = i % 5;
    gCtx.fillStyle =
      type === 0
        ? 'rgba(30, 52, 24, 0.24)'
        : type === 1
        ? 'rgba(56, 108, 44, 0.22)'
        : type === 2
        ? 'rgba(72, 128, 48, 0.18)'
        : type === 3
        ? 'rgba(66, 54, 34, 0.14)'
        : 'rgba(22, 68, 32, 0.22)';
    for (const ox of [-grassSize, 0, grassSize]) {
      for (const oy of [-grassSize, 0, grassSize]) {
        if (x + ox + rx < 0 || x + ox - rx > grassSize || y + oy + ry < 0 || y + oy - ry > grassSize) continue;
        gCtx.beginPath();
        gCtx.ellipse(x + ox, y + oy, rx, ry, rot, 0, Math.PI * 2);
        gCtx.fill();
      }
    }
  }

  // Over 140k razor-sharp 4K grass blades, clover & mossy grit
  const bladeCount = grassSize >= 4096 ? 145000 : 78000;
  for (let i = 0; i < bladeCount; i++) {
    const x = Math.random() * grassSize;
    const y = Math.random() * grassSize;
    const len = (5 + Math.random() * 14) * gScale;
    const lean = (Math.random() - 0.5) * 6 * gScale;
    const shade = Math.random();
    gCtx.strokeStyle =
      shade > 0.84
        ? 'rgba(132, 194, 82, 0.56)'
        : shade > 0.52
        ? 'rgba(72, 142, 56, 0.65)'
        : shade > 0.22
        ? 'rgba(36, 86, 38, 0.72)'
        : 'rgba(22, 46, 22, 0.75)';
    gCtx.lineWidth = (1.0 + Math.random() * 1.4) * gScale;
    gCtx.beginPath();
    gCtx.moveTo(x, y);
    gCtx.lineTo(x + lean, y - len);
    gCtx.stroke();
  }

  for (let i = 0; i < 6200; i++) {
    const x = Math.random() * grassSize;
    const y = Math.random() * grassSize;
    if (i % 7 === 0) {
      gCtx.fillStyle = 'rgba(206, 224, 162, 0.45)';
      gCtx.fillRect(x, y, 2.4 * gScale, 2.4 * gScale);
    } else {
      gCtx.fillStyle = 'rgba(48, 42, 30, 0.46)';
      gCtx.fillRect(x, y, 2.6 * gScale, 2.1 * gScale);
    }
  }

  const grassAlbedo = new THREE.CanvasTexture(grassCanvas);
  grassAlbedo.colorSpace = THREE.SRGBColorSpace;
  grassAlbedo.wrapS = THREE.RepeatWrapping;
  grassAlbedo.wrapT = THREE.RepeatWrapping;
  grassAlbedo.repeat.set(280, 280);
  grassAlbedo.anisotropy = maxAnisotropy;

  // Matching High-Res Grass Height -> Tangent-Space Normal Map (2048px on hardware GL)
  const grassNormSz = cap(2048);
  const grassHeightCanvas = document.createElement('canvas');
  grassHeightCanvas.width = grassNormSz;
  grassHeightCanvas.height = grassNormSz;
  grassHeightCanvas.getContext('2d')!.drawImage(grassCanvas, 0, 0, grassNormSz, grassNormSz);
  const grassNormal = buildNormalFromHeightCanvas(grassHeightCanvas, 3.6);
  grassNormal.repeat.set(280, 280);
  grassNormal.anisotropy = maxAnisotropy;

  // 4. Radial Contact Shadow
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const shCtx = shadowCanvas.getContext('2d')!;
  const grad = shCtx.createRadialGradient(64, 64, 6, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.74)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.30)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0.0)');
  shCtx.fillStyle = grad;
  shCtx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(shadowCanvas);

  // 5. Sonic Frontiers High-Definition 1024px Cobalt Fur Albedo + Strand Normal Map
  const furSz = cap(1024);
  const furScale = furSz / 512;
  const furCanvas = document.createElement('canvas');
  furCanvas.width = furSz;
  furCanvas.height = furSz;
  const fCtx = furCanvas.getContext('2d')!;
  const furGrad = fCtx.createLinearGradient(0, 0, 0, furSz);
  furGrad.addColorStop(0, '#0b2c96');
  furGrad.addColorStop(0.32, '#144de0');
  furGrad.addColorStop(0.66, '#1a5ef2');
  furGrad.addColorStop(1, '#0a257c');
  fCtx.fillStyle = furGrad;
  fCtx.fillRect(0, 0, furSz, furSz);

  for (let i = 0; i < 950; i++) {
    const x = Math.random() * furSz;
    const y = Math.random() * furSz;
    fCtx.fillStyle = i % 3 === 0 ? 'rgba(6, 22, 82, 0.24)' : 'rgba(38, 114, 255, 0.16)';
    fCtx.beginPath();
    fCtx.ellipse(
      x,
      y,
      (4 + Math.random() * 10) * furScale,
      (14 + Math.random() * 24) * furScale,
      (Math.random() - 0.5) * 0.2,
      0,
      Math.PI * 2
    );
    fCtx.fill();
  }

  for (let i = 0; i < 24000; i++) {
    const x = Math.random() * furSz;
    const y = Math.random() * furSz;
    const len = (10 + Math.random() * 22) * furScale;
    const bright = Math.random();
    fCtx.strokeStyle =
      bright > 0.78
        ? 'rgba(116, 202, 255, 0.34)'
        : bright > 0.42
        ? 'rgba(22, 88, 240, 0.46)'
        : 'rgba(6, 24, 96, 0.55)';
    fCtx.lineWidth = (0.85 + Math.random() * 0.6) * furScale;
    fCtx.beginPath();
    fCtx.moveTo(x, y);
    fCtx.lineTo(x + (Math.random() - 0.5) * 3.2 * furScale, y + len);
    fCtx.stroke();
  }
  const sonicFurAlbedo = new THREE.CanvasTexture(furCanvas);
  sonicFurAlbedo.colorSpace = THREE.SRGBColorSpace;
  sonicFurAlbedo.wrapS = THREE.RepeatWrapping;
  sonicFurAlbedo.wrapT = THREE.RepeatWrapping;
  sonicFurAlbedo.repeat.set(2.5, 2.5);
  sonicFurAlbedo.anisotropy = maxAnisotropy;

  const furNormCanvas = document.createElement('canvas');
  furNormCanvas.width = 512;
  furNormCanvas.height = 512;
  furNormCanvas.getContext('2d')!.drawImage(furCanvas, 0, 0, 512, 512);
  const sonicFurNormal = buildNormalFromHeightCanvas(furNormCanvas, 3.0);
  sonicFurNormal.repeat.set(2.5, 2.5);
  sonicFurNormal.anisotropy = maxAnisotropy;

  // 6. Sonic Frontiers Modern Speed Shoe Texture (512px)
  const shoeCanvas = document.createElement('canvas');
  shoeCanvas.width = 512;
  shoeCanvas.height = 512;
  const scCtx = shoeCanvas.getContext('2d')!;
  const shoeGrad = scCtx.createLinearGradient(0, 0, 0, 512);
  shoeGrad.addColorStop(0, '#db1f2a');
  shoeGrad.addColorStop(0.55, '#c41620');
  shoeGrad.addColorStop(1, '#940e16');
  scCtx.fillStyle = shoeGrad;
  scCtx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 8400; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    scCtx.fillStyle = Math.random() > 0.5 ? 'rgba(255,105,105,0.16)' : 'rgba(65,6,10,0.26)';
    scCtx.fillRect(x, y, 3, 3);
  }
  scCtx.strokeStyle = 'rgba(70, 5, 10, 0.55)';
  scCtx.lineWidth = 6;
  scCtx.beginPath();
  scCtx.moveTo(0, 350);
  scCtx.lineTo(512, 250);
  scCtx.moveTo(0, 144);
  scCtx.lineTo(512, 210);
  scCtx.stroke();
  scCtx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  scCtx.setLineDash([10, 8]);
  scCtx.lineWidth = 4;
  scCtx.strokeRect(20, 20, 472, 472);
  scCtx.beginPath();
  scCtx.moveTo(0, 342);
  scCtx.lineTo(512, 242);
  scCtx.stroke();
  scCtx.setLineDash([]);

  const sonicShoeAlbedo = new THREE.CanvasTexture(shoeCanvas);
  sonicShoeAlbedo.colorSpace = THREE.SRGBColorSpace;
  sonicShoeAlbedo.anisotropy = maxAnisotropy;

  // 6b. Sonic Frontiers Athletic Textile Glove Texture (512px)
  const gloveCanvas = document.createElement('canvas');
  gloveCanvas.width = 512;
  gloveCanvas.height = 512;
  const glCtx = gloveCanvas.getContext('2d')!;
  glCtx.fillStyle = '#f2f6fb';
  glCtx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 6) {
    glCtx.fillStyle = y % 12 === 0 ? 'rgba(185, 198, 218, 0.25)' : 'rgba(255, 255, 255, 0.35)';
    glCtx.fillRect(0, y, 512, 3);
  }
  for (let x = 0; x < 512; x += 6) {
    glCtx.fillStyle = x % 12 === 0 ? 'rgba(175, 190, 210, 0.18)' : 'rgba(255, 255, 255, 0.22)';
    glCtx.fillRect(x, 0, 3, 512);
  }
  glCtx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
  glCtx.setLineDash([8, 8]);
  glCtx.lineWidth = 4;
  glCtx.strokeRect(28, 28, 456, 456);
  const sonicGloveAlbedo = new THREE.CanvasTexture(gloveCanvas);
  sonicGloveAlbedo.colorSpace = THREE.SRGBColorSpace;
  sonicGloveAlbedo.wrapS = THREE.RepeatWrapping;
  sonicGloveAlbedo.wrapT = THREE.RepeatWrapping;
  sonicGloveAlbedo.anisotropy = maxAnisotropy;

  // 6c. Sonic Skin Micro-Velvet Albedo (256px)
  const skinCanvas = document.createElement('canvas');
  skinCanvas.width = 256;
  skinCanvas.height = 256;
  const skCtx = skinCanvas.getContext('2d')!;
  skCtx.fillStyle = '#f6c592';
  skCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3200; i++) {
    skCtx.fillStyle = i % 2 === 0 ? 'rgba(255, 226, 190, 0.18)' : 'rgba(214, 146, 98, 0.15)';
    skCtx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }
  const sonicSkinAlbedo = new THREE.CanvasTexture(skinCanvas);
  sonicSkinAlbedo.colorSpace = THREE.SRGBColorSpace;
  sonicSkinAlbedo.anisotropy = maxAnisotropy;

  // 7. Sonic Frontiers Expressive Friendly 512px Emerald Iris Texture (Clean Radial UV)
  const irisCanvas = document.createElement('canvas');
  irisCanvas.width = 512;
  irisCanvas.height = 512;
  const irCtx = irisCanvas.getContext('2d')!;
  const irGrad = irCtx.createRadialGradient(256, 256, 28, 256, 256, 248);
  irGrad.addColorStop(0, '#070b14');
  irGrad.addColorStop(0.22, '#070b14');
  irGrad.addColorStop(0.26, '#047857');
  irGrad.addColorStop(0.46, '#22e58a');
  irGrad.addColorStop(0.72, '#10b981');
  irGrad.addColorStop(0.90, '#059669');
  irGrad.addColorStop(0.98, '#064e3b');
  irGrad.addColorStop(1, '#064e3b');
  irCtx.fillStyle = irGrad;
  irCtx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 140; i++) {
    const a = (i / 140) * Math.PI * 2;
    irCtx.strokeStyle = i % 3 === 0 ? 'rgba(209, 250, 229, 0.36)' : 'rgba(6, 95, 70, 0.28)';
    irCtx.lineWidth = 2.6;
    irCtx.beginPath();
    irCtx.moveTo(256 + Math.cos(a) * 66, 256 + Math.sin(a) * 66);
    irCtx.lineTo(256 + Math.cos(a) * 234, 256 + Math.sin(a) * 234);
    irCtx.stroke();
  }
  // Balanced friendly pupil + large cheerful studio catchlights
  irCtx.fillStyle = '#070b14';
  irCtx.beginPath();
  irCtx.arc(256, 256, 62, 0, Math.PI * 2);
  irCtx.fill();

  irCtx.fillStyle = 'rgba(255, 255, 255, 0.98)';
  irCtx.beginPath();
  irCtx.ellipse(182, 162, 46, 34, -0.42, 0, Math.PI * 2);
  irCtx.fill();
  irCtx.fillStyle = 'rgba(224, 248, 255, 0.82)';
  irCtx.beginPath();
  irCtx.ellipse(326, 332, 19, 14, -0.3, 0, Math.PI * 2);
  irCtx.fill();

  const sonicIrisMap = new THREE.CanvasTexture(irisCanvas);
  sonicIrisMap.colorSpace = THREE.SRGBColorSpace;
  sonicIrisMap.anisotropy = maxAnisotropy;

  // 7b. Tails Golden-Amber Fox Fur & Classic Red-White Shoe Textures (512px)
  const tailsFurCanvas = document.createElement('canvas');
  tailsFurCanvas.width = 512;
  tailsFurCanvas.height = 512;
  const tfCtx = tailsFurCanvas.getContext('2d')!;
  const tfGrad = tfCtx.createLinearGradient(0, 0, 0, 512);
  tfGrad.addColorStop(0, '#f59e0b');
  tfGrad.addColorStop(0.55, '#ea7b10');
  tfGrad.addColorStop(1, '#d96b08');
  tfCtx.fillStyle = tfGrad;
  tfCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 16000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const len = 8 + Math.random() * 14;
    const r = Math.random();
    tfCtx.strokeStyle =
      r > 0.72
        ? 'rgba(254, 215, 130, 0.45)'
        : r > 0.35
        ? 'rgba(251, 146, 60, 0.55)'
        : 'rgba(180, 74, 6, 0.42)';
    tfCtx.lineWidth = 1.1 + Math.random() * 1.1;
    tfCtx.beginPath();
    tfCtx.moveTo(x, y);
    tfCtx.lineTo(x + (Math.random() - 0.5) * 3.5, y + len);
    tfCtx.stroke();
  }
  const tailsFurAlbedo = new THREE.CanvasTexture(tailsFurCanvas);
  tailsFurAlbedo.colorSpace = THREE.SRGBColorSpace;
  tailsFurAlbedo.wrapS = THREE.RepeatWrapping;
  tailsFurAlbedo.wrapT = THREE.RepeatWrapping;
  tailsFurAlbedo.anisotropy = maxAnisotropy;

  const tailsShoeCanvas = document.createElement('canvas');
  tailsShoeCanvas.width = 512;
  tailsShoeCanvas.height = 512;
  const tsCtx = tailsShoeCanvas.getContext('2d')!;
  tsCtx.fillStyle = '#f8fafc';
  tsCtx.fillRect(0, 0, 512, 512);
  tsCtx.fillStyle = '#e11d2e';
  tsCtx.fillRect(0, 0, 512, 260);
  tsCtx.fillStyle = '#b91c1c';
  tsCtx.fillRect(0, 246, 512, 16);
  for (let i = 0; i < 2400; i++) {
    tsCtx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.06)';
    tsCtx.fillRect(Math.random() * 512, Math.random() * 512, 4, 2);
  }
  tsCtx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
  tsCtx.setLineDash([10, 8]);
  tsCtx.lineWidth = 4;
  tsCtx.beginPath();
  tsCtx.moveTo(0, 224);
  tsCtx.lineTo(512, 224);
  tsCtx.stroke();
  tsCtx.setLineDash([]);
  const tailsShoeAlbedo = new THREE.CanvasTexture(tailsShoeCanvas);
  tailsShoeAlbedo.colorSpace = THREE.SRGBColorSpace;
  tailsShoeAlbedo.anisotropy = maxAnisotropy;

  // 8. 4K-Grade Furrowed Tree Bark Albedo + Normal Map (1024px)
  const barkSz = cap(1024);
  const barkScale = barkSz / 512;
  const barkCanvas = document.createElement('canvas');
  barkCanvas.width = barkSz;
  barkCanvas.height = barkSz;
  const bCtx = barkCanvas.getContext('2d')!;
  bCtx.fillStyle = '#3d2c20';
  bCtx.fillRect(0, 0, barkSz, barkSz);
  for (let i = 0; i < 12000; i++) {
    const x = Math.random() * barkSz;
    const y = Math.random() * barkSz;
    const h = (14 + Math.random() * 44) * barkScale;
    const w = (1.5 + Math.random() * 4.5) * barkScale;
    const shade = Math.random();
    bCtx.fillStyle =
      shade > 0.72
        ? 'rgba(104, 78, 58, 0.55)'
        : shade > 0.35
        ? 'rgba(42, 29, 20, 0.72)'
        : shade > 0.08
        ? 'rgba(24, 17, 12, 0.75)'
        : 'rgba(66, 98, 52, 0.42)';
    bCtx.fillRect(x, y, w, h);
  }
  const barkAlbedo = new THREE.CanvasTexture(barkCanvas);
  barkAlbedo.colorSpace = THREE.SRGBColorSpace;
  barkAlbedo.wrapS = THREE.RepeatWrapping;
  barkAlbedo.wrapT = THREE.RepeatWrapping;
  barkAlbedo.repeat.set(2, 3);
  barkAlbedo.anisotropy = maxAnisotropy;

  const barkNormal = buildNormalFromHeightCanvas(barkCanvas, 3.6);
  barkNormal.repeat.set(2, 3);
  barkNormal.anisotropy = maxAnisotropy;

  // 9. 4K-Grade Dappled Leaf & Pine Needle Foliage Texture (1024px)
  const folSz = cap(1024);
  const folScale = folSz / 512;
  const folCanvas = document.createElement('canvas');
  folCanvas.width = folSz;
  folCanvas.height = folSz;
  const foCtx = folCanvas.getContext('2d')!;
  foCtx.fillStyle = '#244d2a';
  foCtx.fillRect(0, 0, folSz, folSz);
  for (let i = 0; i < 19000; i++) {
    const x = Math.random() * folSz;
    const y = Math.random() * folSz;
    const r = Math.random();
    foCtx.fillStyle =
      r > 0.78
        ? 'rgba(116, 178, 72, 0.65)'
        : r > 0.45
        ? 'rgba(54, 114, 58, 0.7)'
        : 'rgba(18, 44, 24, 0.72)';
    foCtx.beginPath();
    foCtx.ellipse(
      x,
      y,
      (3.5 + Math.random() * 6.5) * folScale,
      (2.0 + Math.random() * 3.8) * folScale,
      Math.random() * Math.PI,
      0,
      Math.PI * 2
    );
    foCtx.fill();
  }
  const foliageAlbedo = new THREE.CanvasTexture(folCanvas);
  foliageAlbedo.colorSpace = THREE.SRGBColorSpace;
  foliageAlbedo.wrapS = THREE.RepeatWrapping;
  foliageAlbedo.wrapT = THREE.RepeatWrapping;
  foliageAlbedo.repeat.set(2, 2);
  foliageAlbedo.anisotropy = maxAnisotropy;

  return {
    stoneAlbedo,
    stoneNormal,
    cyberWallAlbedo,
    cyberWallEmissive,
    grassAlbedo,
    grassNormal,
    contactShadow,
    sonicFurAlbedo,
    sonicFurNormal,
    sonicShoeAlbedo,
    sonicGloveAlbedo,
    sonicSkinAlbedo,
    sonicIrisMap,
    tailsFurAlbedo,
    tailsShoeAlbedo,
    barkAlbedo,
    barkNormal,
    foliageAlbedo,
  };
}

export function createSkyDomeMaterial(sunDirection: THREE.Vector3): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uSunDir: { value: sunDirection.clone().normalize() },
      uTime: { value: 0 },
      uOvercast: { value: 0 },
      uNight: { value: 0 },
      uLightning: { value: 0 },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uSunDir;
      uniform float uTime;
      uniform float uOvercast;
      uniform float uNight;
      uniform float uLightning;
      varying vec3 vWorldPos;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p *= 2.04;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y, -0.2, 1.0);

        // Clear golden twilight (calibrated in linear HDR space for OutputPass ACES)
        vec3 zenithClear = vec3(0.014, 0.032, 0.11);
        vec3 midClear = vec3(0.06, 0.14, 0.30);
        vec3 horizonClear = vec3(0.46, 0.24, 0.17);

        // Overcast / storm clouds
        vec3 zenithStorm = vec3(0.018, 0.030, 0.055);
        vec3 midStorm = vec3(0.055, 0.08, 0.125);
        vec3 horizonStorm = vec3(0.11, 0.14, 0.19);

        // Starfall night sky
        vec3 zenithNight = vec3(0.004, 0.008, 0.032);
        vec3 midNight = vec3(0.014, 0.032, 0.088);
        vec3 horizonNight = vec3(0.04, 0.085, 0.18);

        vec3 zenith = mix(zenithClear, zenithStorm, uOvercast);
        zenith = mix(zenith, zenithNight, uNight);
        vec3 midSky = mix(midClear, midStorm, uOvercast);
        midSky = mix(midSky, midNight, uNight);
        vec3 horizon = mix(horizonClear, horizonStorm, uOvercast);
        horizon = mix(horizon, horizonNight, uNight);

        vec3 col = mix(horizon, midSky, smoothstep(-0.02, 0.26, h));
        col = mix(col, zenith, smoothstep(0.20, 0.85, h));

        float sunVisibility = (1.0 - uOvercast * 0.86) * (1.0 - uNight * 0.85);
        float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
        col += vec3(0.75, 0.38, 0.16) * pow(sunDot, 14.0) * 0.26 * sunVisibility;
        col += vec3(0.95, 0.72, 0.45) * smoothstep(0.9972, 0.9995, sunDot) * 0.55 * sunVisibility;

        // Starlight field during Starfall night
        if (uNight > 0.02 && dir.y > 0.03) {
          vec2 starUv = floor((dir.xz / (dir.y + 0.35)) * 115.0);
          float starSeed = hash(starUv);
          float twinkle = 0.55 + 0.45 * sin(uTime * 2.8 + starSeed * 62.0);
          float star = smoothstep(0.986, 0.999, starSeed) * twinkle * smoothstep(0.03, 0.26, dir.y);
          vec3 starTint = mix(vec3(0.55, 0.82, 1.0), vec3(1.0, 0.82, 0.48), fract(starSeed * 19.7));
          col += starTint * star * uNight * 0.85;
        }

        if (dir.y > 0.02) {
          float cloudSpeed = 1.0 + uOvercast * 1.8;
          vec2 cloudUv = dir.xz / (dir.y + 0.18) * 1.45 + vec2(uTime * 0.008 * cloudSpeed, uTime * 0.003 * cloudSpeed);
          float c = fbm(cloudUv);
          float lowThresh = mix(0.45, 0.24, uOvercast);
          float highThresh = mix(0.78, 0.62, uOvercast);
          float cloudMask = smoothstep(lowThresh, highThresh, c) * smoothstep(0.02, 0.22, dir.y);
          vec3 cloudSunTint = mix(vec3(0.24, 0.28, 0.42), vec3(0.62, 0.36, 0.20), pow(sunDot, 3.0) * sunVisibility);
          vec3 cloudStormTint = vec3(0.07, 0.09, 0.13);
          vec3 cloudNightTint = vec3(0.03, 0.06, 0.13);
          vec3 cloudCol = mix(cloudSunTint, cloudStormTint, uOvercast);
          cloudCol = mix(cloudCol, cloudNightTint, uNight * 0.85);
          float cloudOpacity = mix(0.48, 0.82, uOvercast) * (1.0 - uNight * 0.35);
          col = mix(col, cloudCol, cloudMask * cloudOpacity);
        }

        col += vec3(0.32, 0.48, 0.78) * uLightning * 0.38;

        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

export function createRtxOceanMaterial(sunDirection: THREE.Vector3): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: sunDirection.clone().normalize() },
      uRtxQuality: { value: 1.0 },
      uOvercast: { value: 0 },
      uNight: { value: 0 },
      uStormChop: { value: 0 },
      uFogColor: { value: new THREE.Color(0x3a475c) },
    },
    vertexShader: `
      uniform float uTime;
      uniform float uStormChop;
      varying vec3 vWorldPos;
      varying float vWaveH;

      void main() {
        vec3 pos = position;
        vec4 wp = modelMatrix * vec4(pos, 1.0);
        float amp = 1.0 + uStormChop * 1.15;
        float w1 = sin(wp.x * 0.048 + wp.z * 0.022 + uTime * (1.15 + uStormChop * 0.4)) * 0.46 * amp;
        float w2 = cos(wp.z * 0.062 - wp.x * 0.028 + uTime * 1.45) * 0.30 * amp;
        float w3 = sin(wp.x * 0.135 - uTime * (1.85 + uStormChop * 0.7) + wp.z * 0.115) * 0.18 * amp;
        float w4 = cos(wp.x * 0.27 - wp.z * 0.23 + uTime * 2.35) * 0.08 * amp;
        float h = w1 + w2 + w3 + w4;
        pos.y += h;
        wp = modelMatrix * vec4(pos, 1.0);
        vWorldPos = wp.xyz;
        vWaveH = h;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform float uRtxQuality;
      uniform float uOvercast;
      uniform float uNight;
      uniform float uStormChop;
      uniform vec3 uFogColor;
      varying vec3 vWorldPos;
      varying float vWaveH;

      float waveHeight(vec2 p, float t, float chop, float detailFade) {
        float scale = 1.0 + chop * 0.85;
        float h = sin(p.x * 0.26 + p.y * 0.14 + t * 1.75) * 0.22 * scale;
        h += cos(p.y * 0.34 - p.x * 0.19 - t * 1.55) * 0.16 * scale;
        h += sin(p.x * 0.78 - t * 2.45 + p.y * 0.68) * 0.09 * scale * detailFade;
        h += cos(p.x * 1.65 + p.y * 1.48 + t * 3.1) * 0.04 * scale * detailFade;
        return h;
      }

      void main() {
        vec2 p = vWorldPos.xz;
        float camDist = length(cameraPosition - vWorldPos);
        // Smooth out high-frequency ripples in the distance so the ocean never aliases into bright glare
        float detailFade = 1.0 / (1.0 + camDist * 0.0085);
        float eps = 0.42;
        float hC = waveHeight(p, uTime, uStormChop, detailFade);
        float hX = waveHeight(p + vec2(eps, 0.0), uTime, uStormChop, detailFade);
        float hZ = waveHeight(p + vec2(0.0, eps), uTime, uStormChop, detailFade);
        vec3 N = normalize(vec3((hC - hX) * detailFade, eps * 2.8, (hC - hZ) * detailFade));

        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(uSunDir);

        // Controlled Schlick-Fresnel reflection (gentle and non-blinding at grazing angles)
        float ndotv = max(dot(N, V), 0.0);
        float fresnel = clamp(0.02 + 0.34 * pow(1.0 - ndotv, 4.2), 0.02, 0.36);

        vec3 R = reflect(-V, N);
        float skyGrad = clamp(R.y, 0.0, 1.0);
        vec3 skyClear = mix(vec3(0.11, 0.12, 0.16), vec3(0.022, 0.055, 0.13), pow(skyGrad, 0.62));
        vec3 skyStorm = mix(vec3(0.06, 0.08, 0.11), vec3(0.02, 0.035, 0.06), pow(skyGrad, 0.6));
        vec3 skyNight = mix(vec3(0.024, 0.045, 0.095), vec3(0.008, 0.018, 0.05), pow(skyGrad, 0.6));
        vec3 skyRefl = mix(skyClear, skyStorm, uOvercast);
        skyRefl = mix(skyRefl, skyNight, uNight);

        // Pinpoint high-exponent sun sparkle ONLY — no broad sheet glare in RTX
        vec3 H = normalize(L + V);
        float sunVis = (1.0 - uOvercast * 0.85) * (1.0 - uNight * 0.78);
        float sparkleFade = clamp(1.0 / (1.0 + camDist * 0.0035), 0.15, 1.0);
        float specTight = pow(max(dot(N, H), 0.0), 340.0) * (0.12 + uRtxQuality * 0.10) * sparkleFade * sunVis;

        // Deep sapphire ocean + translucent coastal turquoise shelf + subsurface wave scattering
        vec3 deepWater = mix(vec3(0.005, 0.024, 0.058), vec3(0.004, 0.015, 0.035), max(uOvercast, uNight));
        vec3 shallowTeal = mix(vec3(0.012, 0.105, 0.145), vec3(0.008, 0.055, 0.085), max(uOvercast, uNight * 0.6));
        float distFromCenter = length(vWorldPos.xz);
        float shoreBlend = 1.0 - smoothstep(720.0, 1265.0, distFromCenter);
        vec3 waterBase = mix(deepWater, shallowTeal, shoreBlend * 0.75);

        // Sunlit subsurface aqua glow inside tall wave crests
        float sss = pow(max(dot(V, -L), 0.0), 3.0) * smoothstep(0.12, 0.58, vWaveH) * sunVis;
        waterBase += vec3(0.008, 0.095, 0.115) * sss * (0.65 + uRtxQuality * 0.35);

        // Gentle underwater caustics in coastal shallows
        float caustic = pow(max(0.0, sin(p.x * 0.45 + uTime * 0.95) * cos(p.y * 0.45 - uTime * 1.15)), 4.0) * 0.055;
        waterBase += vec3(0.0, 0.24, 0.34) * caustic * shoreBlend * (1.0 - uOvercast * 0.5);

        // Multi-ring coastal surf & wave crest whitecaps
        float surfBand = smoothstep(980.0, 1130.0, distFromCenter) * (1.0 - smoothstep(1185.0, 1300.0, distFromCenter));
        float surfWave = 0.5 + 0.5 * sin(distFromCenter * 0.24 - uTime * 2.5 + sin(p.x * 0.07) * 2.4);
        float crest = smoothstep(0.32, 0.64, vWaveH) * (0.28 + uStormChop * 0.72);

        vec3 col = mix(waterBase, skyRefl, fresnel * 0.52);
        col += vec3(0.72, 0.62, 0.46) * specTight;
        col = mix(col, vec3(0.26, 0.34, 0.38), surfBand * surfWave * 0.32);
        col = mix(col, vec3(0.30, 0.37, 0.42), crest * 0.38);

        // Strict linear luminance cap: keeps ocean rich and cinematic without ever blowing out
        col = min(col, vec3(0.42));

        float fogFactor = smoothstep(780.0, 2450.0, camDist);
        col = mix(col, uFogColor, fogFactor);

        gl_FragColor = vec4(col, 0.94);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

export function createIslandTerrainMaterial(
  grassTexture: THREE.Texture,
  grassNormalMap?: THREE.Texture
): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({
    map: grassTexture,
    normalMap: grassNormalMap ?? null,
    normalScale: new THREE.Vector2(1.05, 1.05),
    roughness: 0.85,
    metalness: 0.03,
    vertexColors: true,
  });

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = { value: 0 };
    material.userData.shader = shader;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vTerrainWorldPos;
        varying vec3 vTerrainNormal;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vTerrainWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vTerrainNormal = normalize(mat3(modelMatrix) * objectNormal);`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        varying vec3 vTerrainWorldPos;
        varying vec3 vTerrainNormal;`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float slope = 1.0 - clamp(vTerrainNormal.y, 0.0, 1.0);
        float cliffMask = smoothstep(0.16, 0.38, slope);

        // Dual-scale rotated macro sampling breaks up 4K tile repetition across 3,000m island
        vec2 macroUv = vec2(
          vTerrainWorldPos.x * 0.014 - vTerrainWorldPos.z * 0.011,
          vTerrainWorldPos.x * 0.011 + vTerrainWorldPos.z * 0.014
        );
        vec3 macroSample = texture2D(map, macroUv).rgb;
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * (macroSample * 1.45 + 0.42), 0.35);

        // Organic meadow, clover & forest floor color variation
        float patchWave = sin(vTerrainWorldPos.x * 0.016) * cos(vTerrainWorldPos.z * 0.018)
                        + sin((vTerrainWorldPos.x + vTerrainWorldPos.z) * 0.042) * 0.45;
        vec3 lushMoss = vec3(0.08, 0.21, 0.07);
        vec3 sunlitMeadow = vec3(0.18, 0.34, 0.11);
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(lushMoss, sunlitMeadow, smoothstep(-0.7, 0.8, patchWave)), 0.38);

        // Stratified basalt cliff rock & warm coastal beach sand
        float strata = sin(vTerrainWorldPos.y * 2.4 + vTerrainWorldPos.x * 0.12) * 0.03;
        vec3 rockColor = vec3(0.12 + strata, 0.135 + strata, 0.175 + strata);
        vec3 sandColor = vec3(0.45, 0.38, 0.25);
        float sandMask = 1.0 - smoothstep(0.4, 3.2, vTerrainWorldPos.y);

        // Paved stone trails connecting inner hub & outer 5x island regions
        float pathCentral = 1.0 - smoothstep(3.4, 7.2, abs(vTerrainWorldPos.x - sin(vTerrainWorldPos.z * 0.022) * 8.0));
        pathCentral *= step(-700.0, vTerrainWorldPos.z) * step(vTerrainWorldPos.z, 620.0);
        float pathEast = (1.0 - smoothstep(2.8, 6.2, abs(vTerrainWorldPos.z - 18.0 - sin(vTerrainWorldPos.x * 0.025) * 7.0)))
          * step(0.0, vTerrainWorldPos.x) * step(vTerrainWorldPos.x, 640.0);
        float pathWest = (1.0 - smoothstep(2.8, 6.2, abs(vTerrainWorldPos.z - 18.0 - sin(vTerrainWorldPos.x * 0.025) * 7.0)))
          * step(-640.0, vTerrainWorldPos.x) * step(vTerrainWorldPos.x, 0.0);
        float roadMask = clamp(max(pathCentral, max(pathEast, pathWest)), 0.0, 1.0) * (1.0 - cliffMask) * smoothstep(2.2, 4.2, vTerrainWorldPos.y);
        vec3 paverColor = vec3(0.22, 0.24, 0.29);

        diffuseColor.rgb = mix(diffuseColor.rgb, sandColor, sandMask * (1.0 - cliffMask));
        diffuseColor.rgb = mix(diffuseColor.rgb, paverColor, roadMask * 0.74);
        diffuseColor.rgb = mix(diffuseColor.rgb, rockColor, cliffMask);

        // Ancient Starfall cyan circuit pulse on stone & Citadel
        float gridX = abs(fract(vTerrainWorldPos.x * 0.09) - 0.5);
        float gridZ = abs(fract(vTerrainWorldPos.z * 0.09) - 0.5);
        float lineMask = 1.0 - smoothstep(0.012, 0.026, min(gridX, gridZ));
        float pulse = 0.5 + 0.5 * sin(uTime * 1.4 - length(vTerrainWorldPos.xz) * 0.045);
        float plateauAura = smoothstep(14.0, 22.0, vTerrainWorldPos.y);
        diffuseColor.rgb += vec3(0.0, 0.38, 0.58) * lineMask * (0.02 + 0.07 * plateauAura * pulse + roadMask * 0.025);`
      );
  };

  return material;
}

export function createTreeFoliageMaterial(foliageTexture: THREE.Texture): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    map: foliageTexture,
    vertexColors: true,
    roughness: 0.8,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = { value: 0 };
    shader.uniforms.uWind = { value: 1.0 };
    mat.userData.shader = shader;

    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform float uWind;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 treeOrg = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
        #else
          vec3 treeOrg = vec3(0.0);
        #endif
        float canopyHeight = clamp((position.y - 2.2) * 0.24, 0.0, 1.5);
        float radialLeaf = clamp(length(position.xz) * 0.45, 0.2, 1.6);
        float breeze = (sin(uTime * 1.55 + treeOrg.x * 0.11 + treeOrg.z * 0.09 + position.y * 0.45) * 0.13
                      + cos(uTime * 3.1 + position.x * 1.2 + position.z * 1.1) * 0.035) * canopyHeight * radialLeaf * uWind;
        transformed.x += breeze;
        transformed.z += breeze * 0.65;`
      );
  };

  return mat;
}

export function createGrassBladeMaterial(): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.72,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = { value: 0 };
    shader.uniforms.uWind = { value: 1.0 };
    shader.uniforms.uPlayerPos = { value: new THREE.Vector3() };
    mat.userData.shader = shader;

    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform float uWind;\nuniform vec3 uPlayerPos;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 instOrigin = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
        #else
          vec3 instOrigin = vec3(0.0);
        #endif
        float h = clamp(position.y, 0.0, 1.3);
        float bend = h * h;
        // Rolling wind-wave bands sweeping realistically across open meadows
        float rollingWave = sin(uTime * 1.85 - instOrigin.x * 0.055 - instOrigin.z * 0.042);
        float localFlutter = cos(uTime * 3.6 + instOrigin.x * 0.28 - instOrigin.z * 0.22) * 0.35;
        float gust = (0.14 + rollingWave * 0.22 + localFlutter * 0.12) * uWind;
        transformed.x += gust * bend;
        transformed.z += gust * 0.58 * bend;
        transformed.y -= abs(gust) * 0.08 * bend;

        // Reactive grass parting around Sonic's feet
        vec2 away = instOrigin.xz - uPlayerPos.xz;
        float pDist = length(away);
        float pMask = (1.0 - smoothstep(0.35, 2.45, pDist)) * (1.0 - smoothstep(1.2, 2.8, abs(instOrigin.y - uPlayerPos.y)));
        vec2 pushDir = pDist > 0.001 ? away / pDist : vec2(1.0, 0.0);
        transformed.xz += pushDir * pMask * 0.8 * h;
        transformed.y -= pMask * 0.24 * h;`
      );
  };

  return mat;
}
