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
  aresRuinedCityAlbedo: THREE.CanvasTexture;
  aresRuinedCityNormal: THREE.CanvasTexture;
  aresRuinedCityEmissive: THREE.CanvasTexture;
  cyberHoloAlbedo: THREE.CanvasTexture;
  asphaltAlbedo: THREE.CanvasTexture;
  asphaltNormal: THREE.CanvasTexture;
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
  isSoftwareGl = false,
  compactMode = false
): ProceduralTextures {
  const cap = (target: number) => Math.min(target, maxTextureSize, compactMode ? 1024 : isSoftwareGl ? 1024 : 4096);
  const capNorm = (target: number) => Math.min(target, maxTextureSize, compactMode ? 512 : isSoftwareGl ? 1024 : 2048);

  // 1. 4K-Grade Ancient Weathered Monolith Stone + Moss Crevices
  const stoneSize = cap(2048);
  const stoneCanvas = document.createElement('canvas');
  stoneCanvas.width = stoneSize;
  stoneCanvas.height = stoneSize;
  const sCtx = stoneCanvas.getContext('2d')!;
  sCtx.fillStyle = '#3c4554';
  sCtx.fillRect(0, 0, stoneSize, stoneSize);

  const stoneScale = stoneSize / 512;
  const stoneDots = compactMode ? 12000 : 32000;
  for (let i = 0; i < stoneDots; i++) {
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
  const stoneNormSz = capNorm(1024);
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

  // Over 140k razor-sharp 4K grass blades, clover & mossy grit (scaled cleanly on mobile)
  const bladeCount = compactMode ? 24000 : grassSize >= 4096 ? 145000 : 78000;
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

  const gritExtra = compactMode ? 1800 : 6200;
  for (let i = 0; i < gritExtra; i++) {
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

  // Matching High-Res Grass Height -> Tangent-Space Normal Map
  const grassNormSz = capNorm(2048);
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

  // 5. Lush Plush Cobalt Fur Albedo + Soft Silky Strand Normal Map (1024px)
  const furSz = cap(1024);
  const furScale = furSz / 512;
  const furCanvas = document.createElement('canvas');
  furCanvas.width = furSz;
  furCanvas.height = furSz;
  const fCtx = furCanvas.getContext('2d')!;
  const furGrad = fCtx.createLinearGradient(0, 0, 0, furSz);
  furGrad.addColorStop(0, '#0f47c8');
  furGrad.addColorStop(0.30, '#1864f5');
  furGrad.addColorStop(0.62, '#2174ff');
  furGrad.addColorStop(1, '#1049cf');
  fCtx.fillStyle = furGrad;
  fCtx.fillRect(0, 0, furSz, furSz);

  // Soft tonal plush clusters (low contrast so character stays vibrant, never muddy)
  for (let i = 0; i < 650; i++) {
    const x = Math.random() * furSz;
    const y = Math.random() * furSz;
    fCtx.fillStyle = i % 2 === 0 ? 'rgba(10, 40, 130, 0.14)' : 'rgba(84, 158, 255, 0.14)';
    fCtx.beginPath();
    fCtx.ellipse(
      x,
      y,
      (5 + Math.random() * 11) * furScale,
      (16 + Math.random() * 26) * furScale,
      (Math.random() - 0.5) * 0.16,
      0,
      Math.PI * 2
    );
    fCtx.fill();
  }

  // Silky directional plush micro-strands
  for (let i = 0; i < 20000; i++) {
    const x = Math.random() * furSz;
    const y = Math.random() * furSz;
    const len = (12 + Math.random() * 24) * furScale;
    const bright = Math.random();
    fCtx.strokeStyle =
      bright > 0.72
        ? 'rgba(148, 214, 255, 0.28)'
        : bright > 0.36
        ? 'rgba(30, 102, 250, 0.30)'
        : 'rgba(9, 36, 120, 0.24)';
    fCtx.lineWidth = (0.75 + Math.random() * 0.55) * furScale;
    fCtx.beginPath();
    fCtx.moveTo(x, y);
    fCtx.lineTo(x + (Math.random() - 0.5) * 2.2 * furScale, y + len);
    fCtx.stroke();
  }
  const sonicFurAlbedo = new THREE.CanvasTexture(furCanvas);
  sonicFurAlbedo.colorSpace = THREE.SRGBColorSpace;
  sonicFurAlbedo.wrapS = THREE.RepeatWrapping;
  sonicFurAlbedo.wrapT = THREE.RepeatWrapping;
  sonicFurAlbedo.repeat.set(2.2, 2.2);
  sonicFurAlbedo.anisotropy = maxAnisotropy;

  const furNormCanvas = document.createElement('canvas');
  furNormCanvas.width = 512;
  furNormCanvas.height = 512;
  furNormCanvas.getContext('2d')!.drawImage(furCanvas, 0, 0, 512, 512);
  const sonicFurNormal = buildNormalFromHeightCanvas(furNormCanvas, 1.35);
  sonicFurNormal.repeat.set(2.2, 2.2);
  sonicFurNormal.anisotropy = maxAnisotropy;

  // 6. Glossy Ruby-Red Modern Speed Shoe Texture (512px)
  const shoeCanvas = document.createElement('canvas');
  shoeCanvas.width = 512;
  shoeCanvas.height = 512;
  const scCtx = shoeCanvas.getContext('2d')!;
  const shoeGrad = scCtx.createLinearGradient(0, 0, 0, 512);
  shoeGrad.addColorStop(0, '#f42536');
  shoeGrad.addColorStop(0.55, '#dc1526');
  shoeGrad.addColorStop(1, '#a90d1b');
  scCtx.fillStyle = shoeGrad;
  scCtx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 4200; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    scCtx.fillStyle = Math.random() > 0.5 ? 'rgba(255,140,145,0.12)' : 'rgba(95,8,14,0.14)';
    scCtx.fillRect(x, y, 2, 2);
  }
  scCtx.strokeStyle = 'rgba(115, 10, 18, 0.35)';
  scCtx.lineWidth = 4;
  scCtx.beginPath();
  scCtx.moveTo(0, 345);
  scCtx.lineTo(512, 255);
  scCtx.stroke();
  scCtx.strokeStyle = 'rgba(255, 255, 255, 0.58)';
  scCtx.setLineDash([10, 8]);
  scCtx.lineWidth = 3;
  scCtx.beginPath();
  scCtx.moveTo(0, 338);
  scCtx.lineTo(512, 248);
  scCtx.stroke();
  scCtx.setLineDash([]);

  const sonicShoeAlbedo = new THREE.CanvasTexture(shoeCanvas);
  sonicShoeAlbedo.colorSpace = THREE.SRGBColorSpace;
  sonicShoeAlbedo.anisotropy = maxAnisotropy;

  // 6b. Soft Knitted Crisp-White Plush Glove Texture (512px)
  const gloveCanvas = document.createElement('canvas');
  gloveCanvas.width = 512;
  gloveCanvas.height = 512;
  const glCtx = gloveCanvas.getContext('2d')!;
  glCtx.fillStyle = '#f8fafc';
  glCtx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 8) {
    glCtx.fillStyle = y % 16 === 0 ? 'rgba(203, 213, 225, 0.16)' : 'rgba(255, 255, 255, 0.35)';
    glCtx.fillRect(0, y, 512, 4);
  }
  for (let x = 0; x < 512; x += 8) {
    glCtx.fillStyle = x % 16 === 0 ? 'rgba(203, 213, 225, 0.12)' : 'rgba(255, 255, 255, 0.25)';
    glCtx.fillRect(x, 0, 4, 512);
  }
  glCtx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
  glCtx.setLineDash([10, 8]);
  glCtx.lineWidth = 3;
  glCtx.strokeRect(24, 24, 464, 464);
  const sonicGloveAlbedo = new THREE.CanvasTexture(gloveCanvas);
  sonicGloveAlbedo.colorSpace = THREE.SRGBColorSpace;
  sonicGloveAlbedo.wrapS = THREE.RepeatWrapping;
  sonicGloveAlbedo.wrapT = THREE.RepeatWrapping;
  sonicGloveAlbedo.anisotropy = maxAnisotropy;

  // 6c. Warm Cream-Peach Velvet Skin Albedo (256px)
  const skinCanvas = document.createElement('canvas');
  skinCanvas.width = 256;
  skinCanvas.height = 256;
  const skCtx = skinCanvas.getContext('2d')!;
  const skGrad = skCtx.createLinearGradient(0, 0, 0, 256);
  skGrad.addColorStop(0, '#ffe4c4');
  skGrad.addColorStop(0.55, '#fccfa0');
  skGrad.addColorStop(1, '#f4be89');
  skCtx.fillStyle = skGrad;
  skCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1600; i++) {
    skCtx.fillStyle = i % 2 === 0 ? 'rgba(255, 242, 226, 0.14)' : 'rgba(218, 152, 98, 0.09)';
    skCtx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }
  const sonicSkinAlbedo = new THREE.CanvasTexture(skinCanvas);
  sonicSkinAlbedo.colorSpace = THREE.SRGBColorSpace;
  sonicSkinAlbedo.anisotropy = maxAnisotropy;

  // 7. Rich High-Contrast 512px Emerald Iris Texture (Clean Radial UV, bold pupil & catchlights)
  const irisCanvas = document.createElement('canvas');
  irisCanvas.width = 512;
  irisCanvas.height = 512;
  const irCtx = irisCanvas.getContext('2d')!;
  const irGrad = irCtx.createRadialGradient(256, 256, 22, 256, 256, 252);
  irGrad.addColorStop(0, '#04070e');
  irGrad.addColorStop(0.24, '#04070e');
  irGrad.addColorStop(0.29, '#035c3e');
  irGrad.addColorStop(0.48, '#0ca66d');
  irGrad.addColorStop(0.72, '#10c77c');
  irGrad.addColorStop(0.86, '#047857');
  irGrad.addColorStop(0.95, '#023b2a');
  irGrad.addColorStop(1, '#022c1f');
  irCtx.fillStyle = irGrad;
  irCtx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 140; i++) {
    const a = (i / 140) * Math.PI * 2;
    irCtx.strokeStyle = i % 3 === 0 ? 'rgba(134, 255, 200, 0.36)' : 'rgba(2, 52, 36, 0.38)';
    irCtx.lineWidth = 2.8;
    irCtx.beginPath();
    irCtx.moveTo(256 + Math.cos(a) * 68, 256 + Math.sin(a) * 68);
    irCtx.lineTo(256 + Math.cos(a) * 238, 256 + Math.sin(a) * 238);
    irCtx.stroke();
  }
  // Crisp deep pupil with clean inner shadow crescent
  irCtx.fillStyle = '#04060c';
  irCtx.beginPath();
  irCtx.ellipse(256, 256, 72, 92, 0, 0, Math.PI * 2);
  irCtx.fill();

  // Sharp studio specular catchlights
  irCtx.fillStyle = 'rgba(255, 255, 255, 0.99)';
  irCtx.beginPath();
  irCtx.ellipse(176, 152, 48, 36, -0.44, 0, Math.PI * 2);
  irCtx.fill();
  irCtx.fillStyle = 'rgba(220, 252, 240, 0.85)';
  irCtx.beginPath();
  irCtx.ellipse(332, 344, 20, 15, -0.32, 0, Math.PI * 2);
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

  const barkNormSz = capNorm(1024);
  const barkNormCanvas = document.createElement('canvas');
  barkNormCanvas.width = barkNormSz;
  barkNormCanvas.height = barkNormSz;
  barkNormCanvas.getContext('2d')!.drawImage(barkCanvas, 0, 0, barkNormSz, barkNormSz);
  const barkNormal = buildNormalFromHeightCanvas(barkNormCanvas, 3.6);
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

  // 10. True 4K Overgrown Ruined Skyscraper Facade (Concrete Spandrels, Shattered Glass, Rebar & Jungle Ivy)
  const aresSz = cap(4096);
  const aScale = aresSz / 2048;
  const aresCanvas = document.createElement('canvas');
  aresCanvas.width = aresSz;
  aresCanvas.height = aresSz;
  const aCtx = aresCanvas.getContext('2d')!;

  // Base weathered brutalist concrete
  aCtx.fillStyle = '#4f565f';
  aCtx.fillRect(0, 0, aresSz, aresSz);

  // Concrete aggregate grit & weathering stains
  const gritCount = compactMode ? 10000 : aresSz >= 4096 ? 48000 : 24000;
  for (let i = 0; i < gritCount; i++) {
    const x = Math.random() * aresSz;
    const y = Math.random() * aresSz;
    const v = 54 + Math.floor(Math.random() * 44);
    aCtx.fillStyle = i % 6 === 0 ? `rgba(30, 36, 42, 0.42)` : `rgba(${v}, ${v + 3}, ${v + 8}, 0.55)`;
    aCtx.fillRect(x, y, (2 + Math.random() * 6) * aScale, (2 + Math.random() * 6) * aScale);
  }

  // Curtain-wall architectural grid: 8 columns x 8 stories per tile
  const cols = 8;
  const rows = 8;
  const cellW = aresSz / cols;
  const cellH = aresSz / rows;

  for (let r = 0; r < rows; r++) {
    const y0 = r * cellH;
    // Horizontal concrete floor spandrel slab
    const spandrelH = cellH * 0.24;
    const spGrad = aCtx.createLinearGradient(0, y0, 0, y0 + spandrelH);
    spGrad.addColorStop(0, '#6a727c');
    spGrad.addColorStop(0.65, '#4c535d');
    spGrad.addColorStop(1, '#313740');
    aCtx.fillStyle = spGrad;
    aCtx.fillRect(0, y0, aresSz, spandrelH);

    // Rainwater rust & soot drip streaks under floor ledge
    for (let s = 0; s < 48; s++) {
      const sx = Math.random() * aresSz;
      const sh = (18 + Math.random() * 68) * aScale;
      aCtx.fillStyle = s % 3 === 0 ? 'rgba(66, 44, 28, 0.24)' : 'rgba(18, 22, 28, 0.28)';
      aCtx.fillRect(sx, y0 + spandrelH * 0.6, (3 + Math.random() * 7) * aScale, sh);
    }

    for (let c = 0; c < cols; c++) {
      const x0 = c * cellW;
      const padX = cellW * 0.1;
      const winX = x0 + padX;
      const winY = y0 + spandrelH + cellH * 0.04;
      const winW = cellW - padX * 2;
      const winH = cellH - spandrelH - cellH * 0.08;

      // Dark steel window frame mullion
      aCtx.fillStyle = '#1f252e';
      aCtx.fillRect(winX - 4 * aScale, winY - 4 * aScale, winW + 8 * aScale, winH + 8 * aScale);

      const paneHash = Math.abs(Math.sin((r * 13.7 + c * 29.3) * 437.1));
      if (paneHash > 0.34) {
        // Intact / cracked tinted architectural glass
        const gGrad = aCtx.createLinearGradient(winX, winY, winX + winW, winY + winH);
        gGrad.addColorStop(0, '#183244');
        gGrad.addColorStop(0.45, '#254a60');
        gGrad.addColorStop(1, '#0d1b28');
        aCtx.fillStyle = gGrad;
        aCtx.fillRect(winX, winY, winW, winH);

        // Diagonal sky reflection sheen
        aCtx.fillStyle = 'rgba(148, 206, 228, 0.16)';
        aCtx.beginPath();
        aCtx.moveTo(winX, winY);
        aCtx.lineTo(winX + winW * 0.65, winY);
        aCtx.lineTo(winX, winY + winH * 0.72);
        aCtx.closePath();
        aCtx.fill();

        // Sub-mullion center bar
        aCtx.fillStyle = '#192028';
        aCtx.fillRect(winX + winW * 0.5 - 2 * aScale, winY, 4 * aScale, winH);

        // Glass fracture spiderweb cracks on ~40% of panes
        if (paneHash < 0.58) {
          aCtx.strokeStyle = 'rgba(208, 232, 245, 0.52)';
          aCtx.lineWidth = 1.6 * aScale;
          const cx = winX + winW * 0.35;
          const cy = winY + winH * 0.45;
          for (let k = 0; k < 6; k++) {
            const ang = k * 1.05 + paneHash * 3.0;
            aCtx.beginPath();
            aCtx.moveTo(cx, cy);
            aCtx.lineTo(cx + Math.cos(ang) * winW * 0.52, cy + Math.sin(ang) * winH * 0.5);
            aCtx.stroke();
          }
        }
      } else {
        // Shattered dark concrete interior room with jagged glass shards & bent rebar
        aCtx.fillStyle = '#0c1017';
        aCtx.fillRect(winX, winY, winW, winH);
        // Interior depth floor & column shadow
        aCtx.fillStyle = '#1b2029';
        aCtx.fillRect(winX, winY + winH * 0.65, winW, winH * 0.35);
        // Jagged remaining glass shards at top corners
        aCtx.fillStyle = 'rgba(72, 126, 152, 0.55)';
        aCtx.beginPath();
        aCtx.moveTo(winX, winY);
        aCtx.lineTo(winX + winW * 0.32, winY);
        aCtx.lineTo(winX + winW * 0.12, winY + winH * 0.28);
        aCtx.closePath();
        aCtx.fill();
        // Exposed rusty rebar bars inside blown bay
        aCtx.strokeStyle = '#6e3a24';
        aCtx.lineWidth = 2.4 * aScale;
        aCtx.beginPath();
        aCtx.moveTo(winX + winW * 0.28, winY + winH);
        aCtx.lineTo(winX + winW * 0.34, winY + winH * 0.42);
        aCtx.moveTo(winX + winW * 0.68, winY);
        aCtx.lineTo(winX + winW * 0.62, winY + winH * 0.52);
        aCtx.stroke();
      }
    }
  }

  // Deep structural concrete cracks across tiles
  aCtx.strokeStyle = 'rgba(14, 18, 24, 0.72)';
  aCtx.lineWidth = 2.8 * aScale;
  for (let cr = 0; cr < 56; cr++) {
    let cx = Math.random() * aresSz;
    let cy = Math.random() * aresSz;
    aCtx.beginPath();
    aCtx.moveTo(cx, cy);
    for (let seg = 0; seg < 6; seg++) {
      cx += (Math.random() - 0.5) * 72 * aScale;
      cy += (Math.random() - 0.35) * 76 * aScale;
      aCtx.lineTo(cx, cy);
    }
    aCtx.stroke();
  }

  // Lush jungle ivy vines & mossy overgrowth cascading down concrete spandrels & mullions
  for (let v = 0; v < 42; v++) {
    let vx = Math.random() * aresSz;
    let vy = Math.random() * aresSz * 0.75;
    const vineLen = 8 + Math.floor(Math.random() * 18);
    for (let step = 0; step < vineLen; step++) {
      vx += (Math.random() - 0.5) * 26 * aScale;
      vy += (14 + Math.random() * 20) * aScale;
      const leafR = (8 + Math.random() * 14) * aScale;
      aCtx.fillStyle =
        step % 3 === 0
          ? 'rgba(72, 140, 52, 0.84)'
          : step % 2 === 0
          ? 'rgba(34, 88, 36, 0.88)'
          : 'rgba(20, 58, 24, 0.9)';
      aCtx.beginPath();
      aCtx.ellipse(vx, vy % aresSz, leafR, leafR * 0.7, Math.random() * Math.PI, 0, Math.PI * 2);
      aCtx.fill();
    }
  }

  const aresRuinedCityAlbedo = new THREE.CanvasTexture(aresCanvas);
  aresRuinedCityAlbedo.colorSpace = THREE.SRGBColorSpace;
  aresRuinedCityAlbedo.wrapS = THREE.RepeatWrapping;
  aresRuinedCityAlbedo.wrapT = THREE.RepeatWrapping;
  aresRuinedCityAlbedo.repeat.set(2, 4);
  aresRuinedCityAlbedo.anisotropy = maxAnisotropy;

  const aresNormSz = capNorm(2048);
  const aresNormCanvas = document.createElement('canvas');
  aresNormCanvas.width = aresNormSz;
  aresNormCanvas.height = aresNormSz;
  aresNormCanvas.getContext('2d')!.drawImage(aresCanvas, 0, 0, aresNormSz, aresNormSz);
  const aresRuinedCityNormal = buildNormalFromHeightCanvas(aresNormCanvas, 3.8);
  aresRuinedCityNormal.repeat.set(2, 4);
  aresRuinedCityNormal.anisotropy = maxAnisotropy;

  // 10b. Cyberpunk Neon Emissive Map for Ruined Skyscrapers (Glowing Windows, Vertical Light Bars & Glitch Panels)
  const emSz = cap(1024);
  const emScale = emSz / 1024;
  const aresEmCanvas = document.createElement('canvas');
  aresEmCanvas.width = emSz;
  aresEmCanvas.height = emSz;
  const aresECtx = aresEmCanvas.getContext('2d')!;
  aresECtx.fillStyle = '#000000';
  aresECtx.fillRect(0, 0, emSz, emSz);

  const emCellW = emSz / cols;
  const emCellH = emSz / rows;
  const neonColors = ['#00f5ff', '#ff1e90', '#a855f7', '#fbbf24', '#38bdf8'];
  for (let r = 0; r < rows; r++) {
    const y0 = r * emCellH;
    const spandrelH = emCellH * 0.24;
    // Horizontal cyberpunk neon cornice strips on select damaged floors
    if (r % 4 === 1) {
      aresECtx.fillStyle = r % 8 === 1 ? 'rgba(0, 240, 255, 0.85)' : 'rgba(255, 30, 144, 0.85)';
      aresECtx.fillRect(0, y0 + spandrelH * 0.22, emSz, 5 * emScale);
    }
    for (let c = 0; c < cols; c++) {
      const x0 = c * emCellW;
      const padX = emCellW * 0.12;
      const winX = x0 + padX;
      const winY = y0 + spandrelH + emCellH * 0.05;
      const winW = emCellW - padX * 2;
      const winH = emCellH - spandrelH - emCellH * 0.1;
      const hVal = Math.abs(Math.sin((r * 19.3 + c * 41.7) * 213.4));
      if (hVal > 0.72) {
        const nc = neonColors[(r * 7 + c * 3) % neonColors.length];
        aresECtx.fillStyle = nc;
        aresECtx.fillRect(winX, winY, winW, winH);
        // Dark horizontal blinds / broken shard silhouette inside glowing office window
        aresECtx.fillStyle = 'rgba(0, 0, 0, 0.55)';
        for (let b = 1; b <= 3; b++) {
          aresECtx.fillRect(winX, winY + winH * (b * 0.24), winW, 2.2 * emScale);
        }
        if (hVal > 0.88) {
          // Flickering half-shattered blackout corner
          aresECtx.fillStyle = '#000000';
          aresECtx.beginPath();
          aresECtx.moveTo(winX + winW, winY);
          aresECtx.lineTo(winX + winW * 0.35, winY);
          aresECtx.lineTo(winX + winW, winY + winH * 0.65);
          aresECtx.closePath();
          aresECtx.fill();
        }
      } else if (hVal > 0.64) {
        // Subtle server-rack LED dot array inside dark ruined rooms
        aresECtx.fillStyle = c % 2 === 0 ? '#00e5ff' : '#ff2a85';
        for (let d = 0; d < 3; d++) {
          aresECtx.fillRect(winX + winW * (0.2 + d * 0.25), winY + winH * 0.45, 4 * emScale, 4 * emScale);
        }
      }
    }
  }
  const aresRuinedCityEmissive = new THREE.CanvasTexture(aresEmCanvas);
  aresRuinedCityEmissive.colorSpace = THREE.SRGBColorSpace;
  aresRuinedCityEmissive.wrapS = THREE.RepeatWrapping;
  aresRuinedCityEmissive.wrapT = THREE.RepeatWrapping;
  aresRuinedCityEmissive.repeat.set(2, 4);
  aresRuinedCityEmissive.anisotropy = maxAnisotropy;

  // 10c. Cyberpunk Holographic Billboard Atlas (Scanlines, Neon Frames & Futuristic Graphics)
  const holoSz = cap(1024);
  const hScale = holoSz / 1024;
  const holoCanvas = document.createElement('canvas');
  holoCanvas.width = holoSz;
  holoCanvas.height = holoSz;
  const hCtx = holoCanvas.getContext('2d')!;
  const hBg = hCtx.createLinearGradient(0, 0, holoSz, holoSz);
  hBg.addColorStop(0, '#070b1e');
  hBg.addColorStop(0.5, '#19082b');
  hBg.addColorStop(1, '#041d2e');
  hCtx.fillStyle = hBg;
  hCtx.fillRect(0, 0, holoSz, holoSz);

  // Subtle circuit & grid lines
  hCtx.strokeStyle = 'rgba(0, 240, 255, 0.22)';
  hCtx.lineWidth = 2 * hScale;
  for (let g = 0; g <= holoSz; g += 64 * hScale) {
    hCtx.beginPath();
    hCtx.moveTo(g, 0);
    hCtx.lineTo(g, holoSz);
    hCtx.stroke();
    hCtx.beginPath();
    hCtx.moveTo(0, g);
    hCtx.lineTo(holoSz, g);
    hCtx.stroke();
  }
  // Glowing outer neon border & corner brackets
  hCtx.strokeStyle = '#00f5ff';
  hCtx.lineWidth = 14 * hScale;
  hCtx.strokeRect(24 * hScale, 24 * hScale, holoSz - 48 * hScale, holoSz - 48 * hScale);
  hCtx.strokeStyle = '#ff1e90';
  hCtx.lineWidth = 8 * hScale;
  hCtx.strokeRect(48 * hScale, 48 * hScale, holoSz - 96 * hScale, holoSz - 96 * hScale);

  // Geometric futuristic cyber emblem + glowing ring
  hCtx.strokeStyle = '#00f5ff';
  hCtx.lineWidth = 10 * hScale;
  hCtx.beginPath();
  hCtx.arc(holoSz * 0.25, holoSz * 0.45, 130 * hScale, 0, Math.PI * 2);
  hCtx.stroke();
  hCtx.strokeStyle = '#ff2a9d';
  hCtx.beginPath();
  hCtx.arc(holoSz * 0.25, holoSz * 0.45, 86 * hScale, 0.4, Math.PI * 1.65);
  hCtx.stroke();

  // Bold cyber typography & data bars
  hCtx.fillStyle = '#00f5ff';
  hCtx.font = `900 ${Math.round(92 * hScale)}px sans-serif`;
  hCtx.fillText('ARES // 2099', holoSz * 0.43, holoSz * 0.36);
  hCtx.fillStyle = '#ff2a9d';
  hCtx.font = `800 ${Math.round(58 * hScale)}px sans-serif`;
  hCtx.fillText('SECTOR-09 NEXUS', holoSz * 0.43, holoSz * 0.50);
  hCtx.fillStyle = '#fbbf24';
  hCtx.font = `700 ${Math.round(44 * hScale)}px monospace`;
  hCtx.fillText('>> WARNING: TITAN ZONE', holoSz * 0.43, holoSz * 0.64);

  // Hazard chevron strip along bottom
  hCtx.fillStyle = '#ff1e90';
  for (let i = 0; i < 12; i++) {
    const bx = (75 + i * 74) * hScale;
    hCtx.beginPath();
    hCtx.moveTo(bx, holoSz * 0.78);
    hCtx.lineTo(bx + 42 * hScale, holoSz * 0.78);
    hCtx.lineTo(bx + 18 * hScale, holoSz * 0.87);
    hCtx.lineTo(bx - 24 * hScale, holoSz * 0.87);
    hCtx.closePath();
    hCtx.fill();
  }
  // CRT holographic scanlines + glitch tear slices
  hCtx.fillStyle = 'rgba(0, 0, 0, 0.36)';
  for (let y = 0; y < holoSz; y += 8 * hScale) {
    hCtx.fillRect(0, y, holoSz, 3 * hScale);
  }
  hCtx.fillStyle = 'rgba(0, 255, 255, 0.28)';
  hCtx.fillRect(0, holoSz * 0.29, holoSz, 10 * hScale);
  hCtx.fillStyle = 'rgba(255, 20, 147, 0.28)';
  hCtx.fillRect(0, holoSz * 0.68, holoSz, 14 * hScale);

  const cyberHoloAlbedo = new THREE.CanvasTexture(holoCanvas);
  cyberHoloAlbedo.colorSpace = THREE.SRGBColorSpace;
  cyberHoloAlbedo.anisotropy = maxAnisotropy;

  // 11. 4K Rain-Slick Cracked Overgrown Urban Highway Asphalt & Neon/Yellow Lane Markings
  const aspSz = cap(2048);
  const aspScale = aspSz / 1024;
  const aspCanvas = document.createElement('canvas');
  aspCanvas.width = aspSz;
  aspCanvas.height = aspSz;
  const asCtx = aspCanvas.getContext('2d')!;
  asCtx.fillStyle = '#181c24';
  asCtx.fillRect(0, 0, aspSz, aspSz);
  for (let i = 0; i < (compactMode ? 12000 : 42000); i++) {
    const x = Math.random() * aspSz;
    const y = Math.random() * aspSz;
    const v = 16 + Math.floor(Math.random() * 28);
    asCtx.fillStyle = i % 16 === 0 ? 'rgba(28, 72, 34, 0.4)' : `rgb(${v}, ${v + 3}, ${v + 8})`;
    asCtx.fillRect(x, y, (1.5 + Math.random() * 3.5) * aspScale, (1.5 + Math.random() * 3.5) * aspScale);
  }
  // Glossy dark rain puddles reflecting neon sky tones
  for (let p = 0; p < 14; p++) {
    const px = Math.random() * aspSz;
    const py = Math.random() * aspSz;
    const pr = (48 + Math.random() * 72) * aspScale;
    const pGrad = asCtx.createRadialGradient(px, py, 4, px, py, pr);
    pGrad.addColorStop(0, p % 2 === 0 ? 'rgba(8, 38, 56, 0.52)' : 'rgba(42, 12, 48, 0.45)');
    pGrad.addColorStop(1, 'rgba(18, 22, 30, 0)');
    asCtx.fillStyle = pGrad;
    asCtx.beginPath();
    asCtx.ellipse(px, py, pr * 1.35, pr * 0.78, Math.random() * Math.PI, 0, Math.PI * 2);
    asCtx.fill();
  }
  // Twin highway center yellow/amber lines & cyan cyber edge stripes
  asCtx.fillStyle = 'rgba(235, 180, 42, 0.76)';
  asCtx.fillRect(aspSz * 0.475, 0, aspSz * 0.014, aspSz);
  asCtx.fillRect(aspSz * 0.511, 0, aspSz * 0.014, aspSz);
  asCtx.fillStyle = 'rgba(0, 220, 255, 0.62)';
  asCtx.fillRect(aspSz * 0.068, 0, aspSz * 0.018, aspSz);
  asCtx.fillRect(aspSz * 0.914, 0, aspSz * 0.018, aspSz);

  // Asphalt fracture lines with moss sprouting from cracks
  for (let c = 0; c < 42; c++) {
    let cx = Math.random() * aspSz;
    let cy = Math.random() * aspSz;
    asCtx.strokeStyle = 'rgba(10, 12, 16, 0.9)';
    asCtx.lineWidth = 2.4 * aspScale;
    asCtx.beginPath();
    asCtx.moveTo(cx, cy);
    for (let s = 0; s < 6; s++) {
      cx += (Math.random() - 0.5) * 65 * aspScale;
      cy += (Math.random() - 0.5) * 65 * aspScale;
      asCtx.lineTo(cx, cy);
      if (s % 2 === 0) {
        asCtx.fillStyle = 'rgba(44, 98, 38, 0.52)';
        asCtx.fillRect(cx - 4 * aspScale, cy - 4 * aspScale, 8 * aspScale, 8 * aspScale);
      }
    }
    asCtx.stroke();
  }
  const asphaltAlbedo = new THREE.CanvasTexture(aspCanvas);
  asphaltAlbedo.colorSpace = THREE.SRGBColorSpace;
  asphaltAlbedo.wrapS = THREE.RepeatWrapping;
  asphaltAlbedo.wrapT = THREE.RepeatWrapping;
  asphaltAlbedo.repeat.set(1, 6);
  asphaltAlbedo.anisotropy = maxAnisotropy;

  const aspNormCanvas = document.createElement('canvas');
  aspNormCanvas.width = capNorm(1024);
  aspNormCanvas.height = capNorm(1024);
  aspNormCanvas.getContext('2d')!.drawImage(aspCanvas, 0, 0, aspNormCanvas.width, aspNormCanvas.height);
  const asphaltNormal = buildNormalFromHeightCanvas(aspNormCanvas, 3.2);
  asphaltNormal.repeat.set(1, 6);
  asphaltNormal.anisotropy = maxAnisotropy;

  const texturesOut: ProceduralTextures = {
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
    aresRuinedCityAlbedo,
    aresRuinedCityNormal,
    aresRuinedCityEmissive,
    cyberHoloAlbedo,
    asphaltAlbedo,
    asphaltNormal,
  };

  // Explicit trilinear mipmap filtering + max anisotropy eliminates texture shimmering & jagged seams
  const clampedAniso = Math.max(1, maxAnisotropy);
  for (const key of Object.keys(texturesOut) as Array<keyof ProceduralTextures>) {
    const tex = texturesOut[key];
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = clampedAniso;
    tex.needsUpdate = true;
  }

  return texturesOut;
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
      uCityMode: { value: 0 },
      uRtxRays: { value: 0 },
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
      uniform float uCityMode;
      uniform float uRtxRays;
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

        // Balanced sapphire-to-golden-apricot twilight sky (Kronos)
        vec3 zenithClear = vec3(0.015, 0.048, 0.145);
        vec3 midClear = vec3(0.068, 0.17, 0.36);
        vec3 horizonClear = vec3(0.46, 0.24, 0.155);

        // Overcast / storm clouds
        vec3 zenithStorm = vec3(0.020, 0.033, 0.062);
        vec3 midStorm = vec3(0.060, 0.088, 0.135);
        vec3 horizonStorm = vec3(0.12, 0.15, 0.205);

        // Starfall night sky
        vec3 zenithNight = vec3(0.005, 0.011, 0.042);
        vec3 midNight = vec3(0.018, 0.042, 0.115);
        vec3 horizonNight = vec3(0.05, 0.105, 0.22);

        // Ares Cyberpunk Neon Dusk Sky (deep indigo + electric violet + magenta-cyan smog horizon)
        vec3 zenithCyber = vec3(0.010, 0.012, 0.056);
        vec3 midCyber = vec3(0.058, 0.024, 0.14);
        float azimWave = 0.5 + 0.5 * sin(dir.x * 2.8 + dir.z * 1.9);
        vec3 horizonCyber = mix(vec3(0.28, 0.048, 0.18), vec3(0.032, 0.18, 0.29), azimWave * 0.65);

        vec3 zenith = mix(zenithClear, zenithStorm, uOvercast);
        zenith = mix(zenith, zenithNight, uNight);
        zenith = mix(zenith, zenithCyber, uCityMode * (1.0 - uOvercast * 0.45));

        vec3 midSky = mix(midClear, midStorm, uOvercast);
        midSky = mix(midSky, midNight, uNight);
        midSky = mix(midSky, midCyber, uCityMode * (1.0 - uOvercast * 0.45));

        vec3 horizon = mix(horizonClear, horizonStorm, uOvercast);
        horizon = mix(horizon, horizonNight, uNight);
        horizon = mix(horizon, horizonCyber, uCityMode * (1.0 - uOvercast * 0.4));

        vec3 col = mix(horizon, midSky, smoothstep(-0.02, 0.26, h));
        col = mix(col, zenith, smoothstep(0.20, 0.85, h));

        float sunVisibility = (1.0 - uOvercast * 0.86) * (1.0 - uNight * 0.85) * (1.0 - uCityMode * 0.35);
        vec3 sDir = normalize(uSunDir);
        float sunDot = max(dot(dir, sDir), 0.0);
        vec3 sunGlowTint = mix(vec3(0.75, 0.40, 0.18), vec3(0.72, 0.22, 0.48), uCityMode);
        col += sunGlowTint * pow(sunDot, 16.0) * 0.14 * sunVisibility;
        col += vec3(0.95, 0.74, 0.50) * smoothstep(0.9978, 0.9996, sunDot) * 0.28 * sunVisibility;

        // Subtle volumetric RTX crepuscular light shafts radiating gently from the sun
        if (uRtxRays > 0.01 && sunVisibility > 0.05 && sunDot > 0.32) {
          vec3 rightAxis = normalize(cross(vec3(0.0, 1.0, 0.0), sDir));
          vec3 upAxis = cross(sDir, rightAxis);
          float px = dot(dir - sDir * sunDot, rightAxis);
          float py = dot(dir - sDir * sunDot, upAxis);
          float ang = atan(py, px);
          float shafts = 0.0;
          shafts += pow(0.5 + 0.5 * sin(ang * 7.0 + uTime * 0.11), 3.0) * 0.55;
          shafts += pow(0.5 + 0.5 * sin(ang * 13.0 - uTime * 0.08 + 1.4), 4.0) * 0.45;
          float radial = pow(sunDot, 4.2) * (1.0 - smoothstep(0.985, 0.999, sunDot) * 0.45);
          float horizonFade = smoothstep(-0.04, 0.12, dir.y);
          vec3 rayTint = mix(vec3(0.98, 0.74, 0.42), vec3(0.84, 0.42, 0.72), uCityMode * 0.65);
          col += rayTint * shafts * radial * horizonFade * sunVisibility * uRtxRays * 0.26;
        }

        // Starlight field during Starfall night OR faint cyber twilight stars
        float starPresence = max(uNight, uCityMode * 0.52);
        if (starPresence > 0.02 && dir.y > 0.05) {
          vec2 starUv = floor((dir.xz / (dir.y + 0.35)) * 115.0);
          float starSeed = hash(starUv);
          float twinkle = 0.55 + 0.45 * sin(uTime * 2.8 + starSeed * 62.0);
          float star = smoothstep(0.986, 0.999, starSeed) * twinkle * smoothstep(0.05, 0.28, dir.y);
          vec3 starTint = mix(vec3(0.55, 0.86, 1.0), vec3(1.0, 0.58, 0.88), fract(starSeed * 19.7));
          col += starTint * star * starPresence * 0.88;
        }

        if (dir.y > 0.02) {
          float cloudSpeed = 1.0 + uOvercast * 1.8;
          vec2 cloudUv = dir.xz / (dir.y + 0.18) * 1.45 + vec2(uTime * 0.008 * cloudSpeed, uTime * 0.003 * cloudSpeed);
          float c = fbm(cloudUv);
          float lowThresh = mix(0.44, 0.24, uOvercast);
          float highThresh = mix(0.76, 0.62, uOvercast);
          float cloudMask = smoothstep(lowThresh, highThresh, c) * smoothstep(0.02, 0.22, dir.y);
          vec3 cloudSunTint = mix(vec3(0.32, 0.38, 0.56), vec3(0.76, 0.44, 0.24), pow(sunDot, 3.0) * sunVisibility);
          vec3 cloudCyberTint = mix(vec3(0.08, 0.06, 0.18), vec3(0.42, 0.10, 0.34), smoothstep(0.28, 0.0, dir.y));
          vec3 cloudStormTint = vec3(0.08, 0.10, 0.15);
          vec3 cloudNightTint = vec3(0.035, 0.068, 0.15);
          vec3 cloudCol = mix(cloudSunTint, cloudCyberTint, uCityMode);
          cloudCol = mix(cloudCol, cloudStormTint, uOvercast);
          cloudCol = mix(cloudCol, cloudNightTint, uNight * 0.85);
          float cloudOpacity = mix(0.52, 0.84, uOvercast) * (1.0 - uNight * 0.32);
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
  const dummyDepthData = new Uint8Array([128, 0, 0, 255]);
  const dummyDepthTex = new THREE.DataTexture(dummyDepthData, 1, 1, THREE.RGBAFormat);
  dummyDepthTex.needsUpdate = true;

  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: sunDirection.clone().normalize() },
      uRtxQuality: { value: 1.0 },
      uOvercast: { value: 0 },
      uNight: { value: 0 },
      uStormChop: { value: 0 },
      uFogColor: { value: new THREE.Color(0x3a475c) },
      uDepthMap: { value: dummyDepthTex },
      uHasDepthMap: { value: 0.0 },
      uDepthBounds: { value: new THREE.Vector4(-1280, 1280, -1280, 1280) },
    },
    vertexShader: `
      uniform float uTime;
      uniform float uStormChop;
      varying vec3 vWorldPos;
      varying float vWaveH;

      void main() {
        vec3 pos = position;
        vec4 wp = modelMatrix * vec4(pos, 1.0);
        float amp = 1.0 + uStormChop * 1.05;
        float w1 = sin(wp.x * 0.048 + wp.z * 0.022 + uTime * (1.15 + uStormChop * 0.4)) * 0.34 * amp;
        float w2 = cos(wp.z * 0.062 - wp.x * 0.028 + uTime * 1.45) * 0.22 * amp;
        float w3 = sin(wp.x * 0.135 - uTime * (1.85 + uStormChop * 0.7) + wp.z * 0.115) * 0.13 * amp;
        float w4 = cos(wp.x * 0.27 - wp.z * 0.23 + uTime * 2.35) * 0.06 * amp;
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
      uniform sampler2D uDepthMap;
      uniform float uHasDepthMap;
      uniform vec4 uDepthBounds;
      varying vec3 vWorldPos;
      varying float vWaveH;

      float waveHeight(vec2 p, float t, float chop, float detailFade) {
        float scale = 1.0 + chop * 0.85;
        float h = sin(p.x * 0.28 + p.y * 0.16 + t * 1.65) * 0.18 * scale;
        h += cos(p.y * 0.38 - p.x * 0.22 - t * 1.45) * 0.14 * scale;
        h += sin(p.x * 0.86 - t * 2.35 + p.y * 0.72) * 0.08 * scale * detailFade;
        h += cos(p.x * 1.75 + p.y * 1.52 + t * 2.95) * 0.035 * scale * detailFade;
        return h;
      }

      float causticPattern(vec2 p, float t) {
        vec2 uv1 = p * 0.42 + vec2(t * 0.32, -t * 0.24);
        vec2 uv2 = p * 0.61 + vec2(-t * 0.28, t * 0.36);
        float c1 = abs(sin(uv1.x + sin(uv1.y * 1.2)) * cos(uv1.y + cos(uv1.x * 1.15)));
        float c2 = abs(sin(uv2.x - cos(uv2.y * 1.1)) * cos(uv2.y + sin(uv2.x * 1.3)));
        return pow(clamp(1.0 - min(c1, c2) * 1.65, 0.0, 1.0), 3.0);
      }

      void main() {
        vec2 p = vWorldPos.xz;
        float camDist = length(cameraPosition - vWorldPos);
        float detailFade = 1.0 / (1.0 + camDist * 0.0085);
        float eps = 0.38;
        float hC = waveHeight(p, uTime, uStormChop, detailFade);
        float hX = waveHeight(p + vec2(eps, 0.0), uTime, uStormChop, detailFade);
        float hZ = waveHeight(p + vec2(0.0, eps), uTime, uStormChop, detailFade);
        vec3 N = normalize(vec3((hC - hX) * detailFade, eps * 2.6, (hC - hZ) * detailFade));

        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(uSunDir);
        float ndotv = max(dot(N, V), 0.0);
        float rtxFactor = clamp(uRtxQuality, 0.0, 1.35);

        // Accurate real-terrain depth lookup (meters below water surface -0.35)
        float depthM = 14.0;
        if (uHasDepthMap > 0.5) {
          vec2 uv = vec2(
            (p.x - uDepthBounds.x) / max(1.0, uDepthBounds.y - uDepthBounds.x),
            (p.y - uDepthBounds.z) / max(1.0, uDepthBounds.w - uDepthBounds.z)
          );
          if (uv.x >= 0.0 && uv.x <= 1.0 && uv.y >= 0.0 && uv.y <= 1.0) {
            depthM = texture2D(uDepthMap, uv).r * 22.0;
          }
        } else {
          // Graceful radial shelf fallback (e.g., Cyberspace Green Hill)
          depthM = clamp(smoothstep(220.0, 1280.0, length(p)) * 18.0 + 3.2, 0.6, 18.0);
        }

        // Schlick-Fresnel reflection (stronger sheen at grazing angles, crystal clear looking down!)
        float fresnel = clamp(0.03 + (0.42 + rtxFactor * 0.20) * pow(1.0 - ndotv, 3.8), 0.03, 0.72);

        vec3 R = reflect(-V, N);
        float skyGrad = clamp(R.y, 0.0, 1.0);
        vec3 skyClear = mix(vec3(0.46, 0.72, 0.88), vec3(0.10, 0.34, 0.68), pow(skyGrad, 0.52));
        vec3 skyStorm = mix(vec3(0.20, 0.25, 0.32), vec3(0.08, 0.12, 0.19), pow(skyGrad, 0.6));
        vec3 skyNight = mix(vec3(0.06, 0.13, 0.26), vec3(0.02, 0.05, 0.12), pow(skyGrad, 0.6));
        vec3 skyRefl = mix(skyClear, skyStorm, uOvercast);
        skyRefl = mix(skyRefl, skyNight, uNight);

        // Crystal-clear turquoise -> bright tropical cyan -> rich clear sapphire via Beer-Lambert absorption
        vec3 shallowAqua = mix(vec3(0.10, 0.78, 0.76), vec3(0.05, 0.36, 0.40), max(uOvercast * 0.65, uNight * 0.7));
        vec3 midCyan = mix(vec3(0.03, 0.46, 0.64), vec3(0.02, 0.20, 0.30), max(uOvercast * 0.7, uNight * 0.75));
        vec3 deepSapphire = mix(vec3(0.014, 0.16, 0.34), vec3(0.008, 0.06, 0.14), max(uOvercast * 0.75, uNight * 0.8));

        float shallowMix = 1.0 - exp(-depthM * 0.34);
        float deepMix = 1.0 - exp(-depthM * 0.11);
        vec3 waterBase = mix(shallowAqua, midCyan, shallowMix);
        waterBase = mix(waterBase, deepSapphire, deepMix);

        // Sunlit subsurface aqua scatter inside rolling wave crests
        float sunVis = (1.0 - uOvercast * 0.75) * (1.0 - uNight * 0.72);
        float sss = pow(max(dot(V, -L), 0.0), 2.5) * smoothstep(0.04, 0.42, vWaveH) * sunVis;
        waterBase += vec3(0.08, 0.46, 0.44) * sss * (0.65 + rtxFactor * 0.45);

        // Crisp dual-layer dancing underwater caustics across transparent shallows
        float shallowMask = 1.0 - smoothstep(1.2, 10.5, depthM);
        float caustic = causticPattern(p + N.xz * 1.4, uTime) * shallowMask * (0.38 + rtxFactor * 0.26) * (1.0 - uOvercast * 0.55) * (1.0 - uNight * 0.65);
        waterBase += vec3(0.32, 0.92, 0.90) * caustic * 0.55;

        // Animated lacy white shoreline foam right along the beach contour!
        float edgeFoam = (1.0 - smoothstep(0.02, 0.85, depthM)) * 0.85;
        float surfBand = smoothstep(0.18, 1.35, depthM) * (1.0 - smoothstep(1.35, 3.6, depthM));
        float surfRipple = sin(depthM * 6.8 - uTime * 3.1 + sin(p.x * 0.17 + p.y * 0.14) * 2.2);
        float surfFoam = surfBand * smoothstep(0.35, 0.92, surfRipple) * 0.62;
        float crestFoam = smoothstep(0.28, 0.58, vWaveH) * (0.16 + uStormChop * 0.55);
        float totalFoam = clamp(edgeFoam + surfFoam + crestFoam, 0.0, 0.9);
        vec3 foamColor = mix(vec3(0.92, 0.98, 1.0), vec3(0.45, 0.54, 0.64), max(uOvercast * 0.5, uNight * 0.72));

        // Pinpoint solar sparkles & warm reflection ribbon
        vec3 H = normalize(L + V);
        float sparkleFade = clamp(1.0 / (1.0 + camDist * 0.0028), 0.18, 1.0);
        float specTight = pow(max(dot(N, H), 0.0), 360.0) * (0.35 + rtxFactor * 0.45) * sparkleFade * sunVis;
        float specRibbon = pow(max(dot(R, L), 0.0), 34.0) * 0.18 * rtxFactor * sparkleFade * sunVis;

        vec3 col = mix(waterBase, skyRefl, fresnel * 0.58);
        col += vec3(1.0, 0.93, 0.78) * (specTight + specRibbon);
        col = mix(col, foamColor, totalFoam);

        // True depth-driven transparency: ultra-clear near the sand so the golden seabed shines through!
        float baseAlpha = mix(0.22, 0.89, 1.0 - exp(-depthM * 0.24));
        float alpha = clamp(baseAlpha + fresnel * 0.22 + totalFoam * 0.52, 0.18, 0.93);
        // Smooth feather at exact water-sand seam (zero harsh polygon edge)
        alpha *= smoothstep(-0.08, 0.22, depthM);

        float fogFactor = smoothstep(760.0, 2450.0, camDist);
        col = mix(col, uFogColor, fogFactor);
        alpha = mix(alpha, 0.96, fogFactor);

        gl_FragColor = vec4(col, alpha);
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
    shader.uniforms.uCityMode = { value: 0 };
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
        uniform float uCityMode;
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

        // Organic meadow, clover & dense rainforest floor variation
        float patchWave = sin(vTerrainWorldPos.x * 0.016) * cos(vTerrainWorldPos.z * 0.018)
                        + sin((vTerrainWorldPos.x + vTerrainWorldPos.z) * 0.042) * 0.45;
        vec3 lushMoss = mix(vec3(0.08, 0.24, 0.075), vec3(0.04, 0.15, 0.065), uCityMode);
        vec3 sunlitMeadow = mix(vec3(0.20, 0.40, 0.12), vec3(0.11, 0.28, 0.10), uCityMode);
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(lushMoss, sunlitMeadow, smoothstep(-0.7, 0.8, patchWave)), 0.42);

        // Stratified basalt cliff rock / weathered dark cyber-concrete cliff & coastal sand / canal silt
        float strata = sin(vTerrainWorldPos.y * 2.4 + vTerrainWorldPos.x * 0.12) * 0.03;
        vec3 rockColor = mix(
          vec3(0.12 + strata, 0.135 + strata, 0.18 + strata),
          vec3(0.10 + strata, 0.11 + strata, 0.145 + strata),
          uCityMode
        );
        vec3 sandColor = mix(vec3(0.48, 0.40, 0.26), vec3(0.18, 0.19, 0.20), uCityMode);
        float sandMask = 1.0 - smoothstep(0.4, 3.2, vTerrainWorldPos.y);

        // Paved trails (Kronos) OR Cracked Rain-Slick Cyberpunk Asphalt Boulevards (Ares Ruined City)
        float pathCentral = 1.0 - smoothstep(3.4, 7.2, abs(vTerrainWorldPos.x - sin(vTerrainWorldPos.z * 0.022) * 8.0));
        pathCentral *= step(-700.0, vTerrainWorldPos.z) * step(vTerrainWorldPos.z, 620.0);
        float pathEast = (1.0 - smoothstep(2.8, 6.2, abs(vTerrainWorldPos.z - 18.0 - sin(vTerrainWorldPos.x * 0.025) * 7.0)))
          * step(0.0, vTerrainWorldPos.x) * step(vTerrainWorldPos.x, 640.0);
        float pathWest = (1.0 - smoothstep(2.8, 6.2, abs(vTerrainWorldPos.z - 18.0 - sin(vTerrainWorldPos.x * 0.025) * 7.0)))
          * step(-640.0, vTerrainWorldPos.x) * step(vTerrainWorldPos.x, 0.0);
        float kronosRoadMask = clamp(max(pathCentral, max(pathEast, pathWest)), 0.0, 1.0) * (1.0 - cliffMask) * smoothstep(2.2, 4.2, vTerrainWorldPos.y);

        // City Grid Avenue Network in Ares Ruined City
        float avenueN = 1.0 - smoothstep(8.5, 14.5, abs(vTerrainWorldPos.x));
        float avenueE = 1.0 - smoothstep(8.5, 14.5, abs(vTerrainWorldPos.z - 18.0));
        float ringAvenue = 1.0 - smoothstep(7.0, 13.0, abs(length(vTerrainWorldPos.xz - vec2(0.0, 18.0)) - 138.0));
        float outerRingAvenue = 1.0 - smoothstep(7.0, 13.5, abs(length(vTerrainWorldPos.xz - vec2(0.0, 18.0)) - 310.0));
        float cityRoadRaw = clamp(max(max(avenueN, avenueE), max(ringAvenue, outerRingAvenue)), 0.0, 1.0);
        // Break up asphalt with creeping moss overgrowth patches
        float mossOvergrowth = smoothstep(0.15, 0.72, sin(vTerrainWorldPos.x * 0.095) * cos(vTerrainWorldPos.z * 0.095) + sin((vTerrainWorldPos.x - vTerrainWorldPos.z) * 0.21) * 0.45);
        float cityRoadMask = cityRoadRaw * (1.0 - mossOvergrowth * 0.56) * (1.0 - cliffMask) * smoothstep(1.2, 3.4, vTerrainWorldPos.y);

        float roadMask = mix(kronosRoadMask, cityRoadMask, uCityMode);
        vec3 paverColor = mix(vec3(0.22, 0.24, 0.30), vec3(0.048, 0.054, 0.072), uCityMode);

        // Faded amber dashed center stripe + glowing neon cyan avenue curb accents
        float centerStripeX = 1.0 - smoothstep(0.15, 0.38, abs(vTerrainWorldPos.x));
        float centerStripeZ = 1.0 - smoothstep(0.15, 0.38, abs(vTerrainWorldPos.z - 18.0));
        float dashZ = step(0.45, fract(vTerrainWorldPos.z * 0.11));
        float dashX = step(0.45, fract(vTerrainWorldPos.x * 0.11));
        float laneStripe = max(centerStripeX * dashZ, centerStripeZ * dashX) * cityRoadMask * uCityMode;

        float curbX = 1.0 - smoothstep(0.12, 0.32, abs(abs(vTerrainWorldPos.x) - 8.2));
        float curbZ = 1.0 - smoothstep(0.12, 0.32, abs(abs(vTerrainWorldPos.z - 18.0) - 8.2));
        float neonCurb = max(curbX, curbZ) * cityRoadMask * uCityMode;

        diffuseColor.rgb = mix(diffuseColor.rgb, sandColor, sandMask * (1.0 - cliffMask));
        diffuseColor.rgb = mix(diffuseColor.rgb, paverColor, roadMask * mix(0.74, 0.90, uCityMode));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.55, 0.42, 0.10), laneStripe * 0.72);
        diffuseColor.rgb += vec3(0.0, 0.48, 0.72) * neonCurb * 0.55;
        diffuseColor.rgb = mix(diffuseColor.rgb, rockColor, cliffMask);

        // Ancient Starfall cyan circuit pulse (Kronos) vs neon cyan-magenta cyber circuit grid (Ares)
        float gridX = abs(fract(vTerrainWorldPos.x * 0.09) - 0.5);
        float gridZ = abs(fract(vTerrainWorldPos.z * 0.09) - 0.5);
        float lineMask = 1.0 - smoothstep(0.012, 0.026, min(gridX, gridZ));
        float pulse = 0.5 + 0.5 * sin(uTime * 1.4 - length(vTerrainWorldPos.xz) * 0.045);
        float plateauAura = smoothstep(14.0, 22.0, vTerrainWorldPos.y);
        float cyberWave = 0.5 + 0.5 * sin(vTerrainWorldPos.x * 0.04 + vTerrainWorldPos.z * 0.04 - uTime * 1.2);
        vec3 cyberCol = mix(vec3(0.0, 0.62, 0.85), vec3(0.85, 0.08, 0.52), cyberWave);
        vec3 runeColor = mix(vec3(0.0, 0.44, 0.68), cyberCol, uCityMode);
        diffuseColor.rgb += runeColor * lineMask * (0.025 + 0.085 * plateauAura * pulse + roadMask * 0.065) * mix(1.0, 0.78, uCityMode);`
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
