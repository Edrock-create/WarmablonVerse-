import * as THREE from 'three';

export interface RoomTextureSet {
  plaster: THREE.CanvasTexture;
  plasterBump: THREE.CanvasTexture;
  ceiling: THREE.CanvasTexture;
  floor: THREE.CanvasTexture;
  floorBump: THREE.CanvasTexture;
  floorRoughness: THREE.CanvasTexture;
  mat: THREE.CanvasTexture;
  matBump: THREE.CanvasTexture;
  chitengeBed: THREE.CanvasTexture;
  chitengeCurtain: THREE.CanvasTexture;
  chitengeBump: THREE.CanvasTexture;
  wood: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  bathTile: THREE.CanvasTexture;
  dispose: () => void;
}

function setupTex(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  isColor: boolean,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy || 1);
  tex.needsUpdate = true;
  return tex;
}

/** Deterministic seamless periodic hash for tileable textures with zero UV seams */
function hash2(x: number, y: number, period: number, seed: number): number {
  const wx = ((x % period) + period) % period;
  const wy = ((y % period) + period) % period;
  const n = Math.sin(wx * 127.1 + wy * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothPeriodicNoise(x: number, y: number, period: number, seed: number): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(x0, y0, period, seed);
  const b = hash2(x0 + 1, y0, period, seed);
  const c = hash2(x0, y0 + 1, period, seed);
  const d = hash2(x0 + 1, y0 + 1, period, seed);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbmPeriodic(u: number, v: number, baseFreq: number, seed: number): number {
  let val = 0;
  let amp = 0.5;
  let freq = baseFreq;
  for (let o = 0; o < 3; o++) {
    val += smoothPeriodicNoise(u * freq, v * freq, freq, seed + o * 17) * amp;
    freq *= 2;
    amp *= 0.5;
  }
  return val;
}

/**
 * Generates high-resolution, seamless procedural Zambian apartment textures
 * (Warmablon QA Pass v2: 512px core maps, periodic noise, per-tile shade variance, 8x anisotropy).
 */
export function createRoomTextures(maxAnisotropy = 8): RoomTextureSet {
  // 1. Warm Troweled Plaster Wall + Bump (512x512 seamless)
  const pSize = 512;
  const pCanvas = document.createElement('canvas');
  pCanvas.width = pSize;
  pCanvas.height = pSize;
  const pCtx = pCanvas.getContext('2d')!;
  const pImg = pCtx.createImageData(pSize, pSize);

  const pbCanvas = document.createElement('canvas');
  pbCanvas.width = pSize;
  pbCanvas.height = pSize;
  const pbCtx = pbCanvas.getContext('2d')!;
  const pbImg = pbCtx.createImageData(pSize, pSize);

  for (let y = 0; y < pSize; y++) {
    const v = y / pSize;
    for (let x = 0; x < pSize; x++) {
      const u = x / pSize;
      const broad = fbmPeriodic(u, v, 8, 3) - 0.43;
      const micro = hash2(x, y, pSize, 19) - 0.5;
      const n = broad * 22 + micro * 6;
      const idx = (y * pSize + x) * 4;

      pImg.data[idx] = Math.min(255, Math.max(0, 234 + n));
      pImg.data[idx + 1] = Math.min(255, Math.max(0, 226 + n * 0.94));
      pImg.data[idx + 2] = Math.min(255, Math.max(0, 209 + n * 0.86));
      pImg.data[idx + 3] = 255;

      const b = Math.min(255, Math.max(0, 128 + broad * 115 + micro * 26));
      pbImg.data[idx] = b;
      pbImg.data[idx + 1] = b;
      pbImg.data[idx + 2] = b;
      pbImg.data[idx + 3] = 255;
    }
  }
  pCtx.putImageData(pImg, 0, 0);
  pbCtx.putImageData(pbImg, 0, 0);

  // 2. Ceiling Boards with soft beveled shadow seams (512x512 seamless)
  const cSize = 512;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = cSize;
  cCanvas.height = cSize;
  const cCtx = cCanvas.getContext('2d')!;
  cCtx.fillStyle = '#e8ebef';
  cCtx.fillRect(0, 0, cSize, cSize);
  for (let i = 0; i < cSize; i += 64) {
    const shade = (hash2(i / 64, 1, 8, 41) - 0.5) * 6;
    const base = Math.round(232 + shade);
    cCtx.fillStyle = `rgb(${base}, ${base + 2}, ${base + 5})`;
    cCtx.fillRect(i, 0, 64, cSize);
    // Soft highlight bevel left of groove
    cCtx.fillStyle = 'rgba(255,255,255,0.45)';
    cCtx.fillRect(i + 3, 0, 2, cSize);
    // Soft recessed shadow groove
    cCtx.fillStyle = '#c4ccd6';
    cCtx.fillRect(i, 0, 3, cSize);
  }

  // 3. Red Oxide Tile Floor + Bump + Roughness (512x512 seamless, per-tile tonal variation)
  const fSize = 512;
  const tilePx = 128; // 4x4 grid inside seamless canvas
  const fCanvas = document.createElement('canvas');
  fCanvas.width = fSize;
  fCanvas.height = fSize;
  const fCtx = fCanvas.getContext('2d')!;
  const fImg = fCtx.createImageData(fSize, fSize);

  const fbCanvas = document.createElement('canvas');
  fbCanvas.width = fSize;
  fbCanvas.height = fSize;
  const fbCtx = fbCanvas.getContext('2d')!;
  const fbImg = fbCtx.createImageData(fSize, fSize);

  const frCanvas = document.createElement('canvas');
  frCanvas.width = fSize;
  frCanvas.height = fSize;
  const frCtx = frCanvas.getContext('2d')!;
  const frImg = frCtx.createImageData(fSize, fSize);

  for (let y = 0; y < fSize; y++) {
    const v = y / fSize;
    const ty = Math.floor(y / tilePx);
    const ly = y % tilePx;
    const distY = Math.min(ly, tilePx - 1 - ly);
    for (let x = 0; x < fSize; x++) {
      const u = x / fSize;
      const tx = Math.floor(x / tilePx);
      const lx = x % tilePx;
      const distX = Math.min(lx, tilePx - 1 - lx);
      const edgeDist = Math.min(distX, distY);

      const tileShift = (hash2(tx, ty, 4, 71) - 0.5) * 18;
      const mottle = (fbmPeriodic(u, v, 8, 97) - 0.43) * 26;
      const micro = (hash2(x, y, fSize, 13) - 0.5) * 5;
      const idx = (y * fSize + x) * 4;

      // Grout vs feathered bevel vs polished red-oxide surface
      if (edgeDist < 3) {
        fImg.data[idx] = 88;
        fImg.data[idx + 1] = 28;
        fImg.data[idx + 2] = 25;
        fbImg.data[idx] = fbImg.data[idx + 1] = fbImg.data[idx + 2] = 32;
        frImg.data[idx] = frImg.data[idx + 1] = frImg.data[idx + 2] = 236;
      } else if (edgeDist < 7) {
        const t = (edgeDist - 3) / 4;
        const rBase = 152 + tileShift + mottle + micro;
        const gBase = 41 + tileShift * 0.25 + mottle * 0.3;
        const bBase = 36 + tileShift * 0.2 + mottle * 0.28;
        fImg.data[idx] = Math.min(255, Math.max(0, 88 + (rBase - 88) * t));
        fImg.data[idx + 1] = Math.min(255, Math.max(0, 28 + (gBase - 28) * t));
        fImg.data[idx + 2] = Math.min(255, Math.max(0, 25 + (bBase - 25) * t));
        const bv = Math.round(65 + 135 * t);
        fbImg.data[idx] = fbImg.data[idx + 1] = fbImg.data[idx + 2] = bv;
        const rv = Math.round(215 - 102 * t);
        frImg.data[idx] = frImg.data[idx + 1] = frImg.data[idx + 2] = rv;
      } else {
        fImg.data[idx] = Math.min(255, Math.max(0, 152 + tileShift + mottle + micro));
        fImg.data[idx + 1] = Math.min(255, Math.max(0, 41 + tileShift * 0.25 + mottle * 0.3));
        fImg.data[idx + 2] = Math.min(255, Math.max(0, 36 + tileShift * 0.2 + mottle * 0.28));
        const bv = Math.min(255, Math.max(0, 200 + mottle * 0.65));
        fbImg.data[idx] = fbImg.data[idx + 1] = fbImg.data[idx + 2] = bv;
        const rv = Math.min(255, Math.max(0, 108 - mottle * 0.9 + tileShift * 0.6));
        frImg.data[idx] = frImg.data[idx + 1] = frImg.data[idx + 2] = rv;
      }
      fImg.data[idx + 3] = 255;
      fbImg.data[idx + 3] = 255;
      frImg.data[idx + 3] = 255;
    }
  }
  fCtx.putImageData(fImg, 0, 0);
  fbCtx.putImageData(fbImg, 0, 0);
  frCtx.putImageData(frImg, 0, 0);

  // 4. Makenge Woven Reed Mat + Bump (512x512 seamless with crisp woven fiber variance)
  const mSize = 512;
  const mCanvas = document.createElement('canvas');
  mCanvas.width = mSize;
  mCanvas.height = mSize;
  const mCtx = mCanvas.getContext('2d')!;
  mCtx.fillStyle = '#d4b37f';
  mCtx.fillRect(0, 0, mSize, mSize);

  const mbCanvas = document.createElement('canvas');
  mbCanvas.width = mSize;
  mbCanvas.height = mSize;
  const mbCtx = mbCanvas.getContext('2d')!;
  mbCtx.fillStyle = '#808080';
  mbCtx.fillRect(0, 0, mSize, mSize);

  for (let y = 0; y < mSize; y += 16) {
    const tone = (hash2(1, y / 16, 32, 33) - 0.5) * 20;
    mCtx.fillStyle = `rgb(${Math.round(202 + tone)}, ${Math.round(166 + tone * 0.8)}, ${Math.round(114 + tone * 0.6)})`;
    mCtx.fillRect(0, y, mSize, 12);
    mbCtx.fillStyle = '#a8a8a8';
    mbCtx.fillRect(0, y, mSize, 11);
    mbCtx.fillStyle = '#383838';
    mbCtx.fillRect(0, y + 12, mSize, 4);
  }
  for (let x = 0; x < mSize; x += 32) {
    mCtx.fillStyle = 'rgba(116, 56, 14, 0.72)';
    mCtx.fillRect(x, 0, 4, mSize);
    mbCtx.fillStyle = '#dcdcdc';
    mbCtx.fillRect(x, 0, 4, mSize);
  }
  // Traditional geometric diamond motifs
  mCtx.fillStyle = '#7c2d12';
  for (let x = 64; x < mSize; x += 128) {
    for (let y = 64; y < mSize; y += 128) {
      mCtx.beginPath();
      mCtx.moveTo(x, y - 22);
      mCtx.lineTo(x + 22, y);
      mCtx.lineTo(x, y + 22);
      mCtx.lineTo(x - 22, y);
      mCtx.closePath();
      mCtx.fill();

      mCtx.fillStyle = '#fef3c7';
      mCtx.beginPath();
      mCtx.moveTo(x, y - 9);
      mCtx.lineTo(x + 9, y);
      mCtx.lineTo(x, y + 9);
      mCtx.lineTo(x - 9, y);
      mCtx.closePath();
      mCtx.fill();
      mCtx.fillStyle = '#7c2d12';
    }
  }

  // 5. Chitenge Wax Print (512x512 crisp ochre, emerald, royal blue, dark ink)
  const chSize = 512;
  const chCanvas = document.createElement('canvas');
  chCanvas.width = chSize;
  chCanvas.height = chSize;
  const chCtx = chCanvas.getContext('2d')!;
  chCtx.fillStyle = '#d98a1c';
  chCtx.fillRect(0, 0, chSize, chSize);
  for (let gx = 0; gx < chSize; gx += 128) {
    for (let gy = 0; gy < chSize; gy += 128) {
      chCtx.strokeStyle = '#14532d';
      chCtx.lineWidth = 6;
      chCtx.strokeRect(gx + 10, gy + 10, 108, 108);

      chCtx.fillStyle = '#065f46';
      chCtx.beginPath();
      chCtx.arc(gx + 64, gy + 64, 42, 0, Math.PI * 2);
      chCtx.fill();

      chCtx.fillStyle = '#1e3a8a';
      chCtx.beginPath();
      chCtx.arc(gx + 64, gy + 64, 28, 0, Math.PI * 2);
      chCtx.fill();

      chCtx.fillStyle = '#fef3c7';
      chCtx.beginPath();
      chCtx.arc(gx + 64, gy + 64, 12, 0, Math.PI * 2);
      chCtx.fill();

      chCtx.strokeStyle = '#111827';
      chCtx.lineWidth = 3;
      chCtx.strokeRect(gx + 16, gy + 16, 96, 96);

      // Small corner wax dots
      chCtx.fillStyle = '#fef3c7';
      [
        [28, 28],
        [100, 28],
        [28, 100],
        [100, 100],
      ].forEach(([dx, dy]) => {
        chCtx.beginPath();
        chCtx.arc(gx + dx, gy + dy, 4, 0, Math.PI * 2);
        chCtx.fill();
      });
    }
  }

  // 6. Chitenge Curtain Stripe (256x512 crisp textile stripes)
  const curCanvas = document.createElement('canvas');
  curCanvas.width = 256;
  curCanvas.height = 512;
  const curCtx = curCanvas.getContext('2d')!;
  curCtx.fillStyle = '#b45309';
  curCtx.fillRect(0, 0, 256, 512);
  for (let y = 0; y < 512; y += 64) {
    curCtx.fillStyle = (y / 64) % 2 === 0 ? '#065f46' : '#1e3a8a';
    curCtx.fillRect(0, y, 256, 22);
    curCtx.fillStyle = '#fbbf24';
    curCtx.fillRect(0, y + 22, 256, 6);
    curCtx.fillStyle = 'rgba(17,24,39,0.28)';
    curCtx.fillRect(0, y + 28, 256, 3);
  }

  // 7. Fine Fabric Weave Bump (256x256 seamless)
  const chbCanvas = document.createElement('canvas');
  chbCanvas.width = 256;
  chbCanvas.height = 256;
  const chbCtx = chbCanvas.getContext('2d')!;
  chbCtx.fillStyle = '#808080';
  chbCtx.fillRect(0, 0, 256, 256);
  chbCtx.strokeStyle = '#545454';
  chbCtx.lineWidth = 1.5;
  for (let i = 0; i < 256; i += 6) {
    chbCtx.beginPath();
    chbCtx.moveTo(i, 0);
    chbCtx.lineTo(i, 256);
    chbCtx.stroke();
    chbCtx.beginPath();
    chbCtx.moveTo(0, i);
    chbCtx.lineTo(256, i);
    chbCtx.stroke();
  }

  // 8. Mukwa Hardwood + Bump (512x512 seamless periodic wood grain)
  const wSize = 512;
  const wCanvas = document.createElement('canvas');
  wCanvas.width = wSize;
  wCanvas.height = wSize;
  const wCtx = wCanvas.getContext('2d')!;
  const wImg = wCtx.createImageData(wSize, wSize);

  const wbCanvas = document.createElement('canvas');
  wbCanvas.width = wSize;
  wbCanvas.height = wSize;
  const wbCtx = wbCanvas.getContext('2d')!;
  const wbImg = wbCtx.createImageData(wSize, wSize);

  for (let y = 0; y < wSize; y++) {
    const v = y / wSize;
    for (let x = 0; x < wSize; x++) {
      const u = x / wSize;
      const warp = fbmPeriodic(u, v, 4, 59) * 0.48;
      const ring = Math.sin((v * 10 + warp * 4.2 + Math.sin(u * Math.PI * 2) * 0.35) * Math.PI * 2);
      const fiber = hash2(Math.floor(x / 2), y, wSize, 29) - 0.5;
      const g = ring * 0.5 + 0.5;
      const idx = (y * wSize + x) * 4;

      // Rich warm Mukwa amber-brown spectrum
      wImg.data[idx] = Math.min(255, Math.max(0, 74 + g * 50 + fiber * 12));
      wImg.data[idx + 1] = Math.min(255, Math.max(0, 32 + g * 26 + fiber * 7));
      wImg.data[idx + 2] = Math.min(255, Math.max(0, 10 + g * 12 + fiber * 4));
      wImg.data[idx + 3] = 255;

      const bv = Math.min(255, Math.max(0, 96 + g * 76 + fiber * 18));
      wbImg.data[idx] = wbImg.data[idx + 1] = wbImg.data[idx + 2] = bv;
      wbImg.data[idx + 3] = 255;
    }
  }
  wCtx.putImageData(wImg, 0, 0);
  wbCtx.putImageData(wbImg, 0, 0);

  // 9. Bathroom Ceramic Tile (256x256 seamless with per-tile gloss variation)
  const btSize = 256;
  const btTile = 64;
  const btCanvas = document.createElement('canvas');
  btCanvas.width = btSize;
  btCanvas.height = btSize;
  const btCtx = btCanvas.getContext('2d')!;
  for (let ty = 0; ty < 4; ty++) {
    for (let tx = 0; tx < 4; tx++) {
      const sh = Math.round((hash2(tx, ty, 4, 83) - 0.5) * 10);
      btCtx.fillStyle = `rgb(${224 + sh}, ${231 + sh}, ${239 + sh})`;
      btCtx.fillRect(tx * btTile, ty * btTile, btTile, btTile);
    }
  }
  btCtx.strokeStyle = '#94a3b8';
  btCtx.lineWidth = 3;
  for (let i = 0; i <= btSize; i += btTile) {
    btCtx.beginPath();
    btCtx.moveTo(i, 0);
    btCtx.lineTo(i, btSize);
    btCtx.stroke();
    btCtx.beginPath();
    btCtx.moveTo(0, i);
    btCtx.lineTo(btSize, i);
    btCtx.stroke();
  }

  const set: RoomTextureSet = {
    plaster: setupTex(pCanvas, 3, 1.5, true, maxAnisotropy),
    plasterBump: setupTex(pbCanvas, 3, 1.5, false, maxAnisotropy),
    ceiling: setupTex(cCanvas, 6, 6, true, maxAnisotropy),
    floor: setupTex(fCanvas, 5.2, 4.8, true, maxAnisotropy),
    floorBump: setupTex(fbCanvas, 5.2, 4.8, false, maxAnisotropy),
    floorRoughness: setupTex(frCanvas, 5.2, 4.8, false, maxAnisotropy),
    mat: setupTex(mCanvas, 3, 2.2, true, maxAnisotropy),
    matBump: setupTex(mbCanvas, 3, 2.2, false, maxAnisotropy),
    chitengeBed: setupTex(chCanvas, 2, 2, true, maxAnisotropy),
    chitengeCurtain: setupTex(curCanvas, 1, 2, true, maxAnisotropy),
    chitengeBump: setupTex(chbCanvas, 6, 6, false, maxAnisotropy),
    wood: setupTex(wCanvas, 1.5, 1.5, true, maxAnisotropy),
    woodBump: setupTex(wbCanvas, 1.5, 1.5, false, maxAnisotropy),
    bathTile: setupTex(btCanvas, 3, 3, true, maxAnisotropy),
    dispose() {
      this.plaster.dispose();
      this.plasterBump.dispose();
      this.ceiling.dispose();
      this.floor.dispose();
      this.floorBump.dispose();
      this.floorRoughness.dispose();
      this.mat.dispose();
      this.matBump.dispose();
      this.chitengeBed.dispose();
      this.chitengeCurtain.dispose();
      this.chitengeBump.dispose();
      this.wood.dispose();
      this.woodBump.dispose();
      this.bathTile.dispose();
    },
  };

  return set;
}
