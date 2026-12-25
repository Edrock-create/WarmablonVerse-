import * as THREE from 'three';

export interface OutsideTextureSet {
  grass: THREE.CanvasTexture;
  asphalt: THREE.CanvasTexture;
  paving: THREE.CanvasTexture;
  roofTile: THREE.CanvasTexture;
  gardenWall: THREE.CanvasTexture;
  dispose: () => void;
}

function hash(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates zero-dependency procedural textures for the exterior Lusaka world
 * (sunlit savanna grass, paved street with lane dashes, interlocking pavers,
 * terracotta roof tiles, and rendered brick compound wall).
 */
export function createOutsideTextures(maxAnisotropy = 4): OutsideTextureSet {
  // 1. Warm savanna lawn grass (subtle blade speckles + earthy undertones)
  const [gc, g] = makeCanvas(256, 256);
  g.fillStyle = '#5c7c45';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 650; i++) {
    const x = hash(i, 1.3) * 256;
    const y = hash(i, 4.7) * 256;
    const w = 2 + hash(i, 9.1) * 5;
    const h = 4 + hash(i, 12.2) * 8;
    const t = hash(i, 21.5);
    g.fillStyle =
      t < 0.35
        ? 'rgba(116, 146, 74, 0.35)'
        : t < 0.72
          ? 'rgba(72, 102, 52, 0.38)'
          : 'rgba(138, 122, 82, 0.24)';
    g.fillRect(x, y, w, h);
  }
  const grass = finalizeTexture(gc, 24, 24, maxAnisotropy);

  // 2. Asphalt road with crisp double center/dashed stripe
  const [ac, a] = makeCanvas(256, 256);
  a.fillStyle = '#363b42';
  a.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1600; i++) {
    const x = hash(i, 2.7) * 256;
    const y = hash(i, 8.3) * 256;
    const v = 42 + Math.floor(hash(i, 15.1) * 30);
    a.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    a.fillRect(x, y, 2, 2);
  }
  // Subtle shoulder edge wear
  a.fillStyle = 'rgba(196, 178, 148, 0.16)';
  a.fillRect(0, 0, 14, 256);
  a.fillRect(242, 0, 14, 256);
  // Crisp edge lines
  a.fillStyle = 'rgba(241, 245, 249, 0.78)';
  a.fillRect(16, 0, 5, 256);
  a.fillRect(235, 0, 5, 256);
  // Warm amber dashed center markings
  a.fillStyle = 'rgba(245, 194, 72, 0.9)';
  a.fillRect(124, 24, 8, 84);
  a.fillRect(124, 152, 8, 84);
  const asphalt = finalizeTexture(ac, 1, 22, maxAnisotropy);

  // 3. Interlocking concrete courtyard pavers
  const [pc, p] = makeCanvas(256, 256);
  p.fillStyle = '#9ca39b';
  p.fillRect(0, 0, 256, 256);
  const pw = 64;
  const ph = 32;
  for (let row = 0; row < 8; row++) {
    const offset = row % 2 === 0 ? 0 : pw / 2;
    for (let col = -1; col < 5; col++) {
      const rx = col * pw + offset;
      const ry = row * ph;
      const shade = Math.floor(hash(col + 10, row + 20) * 26) - 13;
      const base = 176 + shade;
      p.fillStyle = `rgb(${base + 4},${base},${base - 6})`;
      p.fillRect(rx + 2, ry + 2, pw - 4, ph - 4);
    }
  }
  const paving = finalizeTexture(pc, 4, 4, maxAnisotropy);

  // 4. Terracotta corrugated roof tiles
  const [rc, r] = makeCanvas(256, 256);
  r.fillStyle = '#9a432a';
  r.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    for (let x = 0; x < 256; x += 24) {
      const shade = hash(x * 0.1, y * 0.1);
      const grad = r.createLinearGradient(x, y, x + 24, y);
      grad.addColorStop(0, shade > 0.5 ? '#843620' : '#7b311d');
      grad.addColorStop(0.5, shade > 0.5 ? '#b95a3c' : '#ac5034');
      grad.addColorStop(1, '#6f2a18');
      r.fillStyle = grad;
      r.fillRect(x, y, 23, 30);
    }
    r.fillStyle = 'rgba(42, 16, 10, 0.32)';
    r.fillRect(0, y + 30, 256, 2);
  }
  const roofTile = finalizeTexture(rc, 3, 2, maxAnisotropy);

  // 5. Painted plaster/masonry compound wall
  const [wc, w] = makeCanvas(256, 128);
  w.fillStyle = '#dfd5c3';
  w.fillRect(0, 0, 256, 128);
  // Subtle masonry horizontal courses
  for (let y = 0; y < 128; y += 22) {
    w.fillStyle = 'rgba(120, 108, 92, 0.09)';
    w.fillRect(0, y, 256, 2);
    const shift = (Math.floor(y / 22) % 2) * 32;
    for (let x = shift; x < 256; x += 64) {
      w.fillRect(x, y, 2, 22);
    }
  }
  // Subtle lower rain-splash grounding band
  const wg = w.createLinearGradient(0, 90, 0, 128);
  wg.addColorStop(0, 'rgba(96, 82, 66, 0)');
  wg.addColorStop(1, 'rgba(96, 82, 66, 0.24)');
  w.fillStyle = wg;
  w.fillRect(0, 90, 256, 38);
  const gardenWall = finalizeTexture(wc, 6, 1, maxAnisotropy);

  return {
    grass,
    asphalt,
    paving,
    roofTile,
    gardenWall,
    dispose: () => {
      grass.dispose();
      asphalt.dispose();
      paving.dispose();
      roofTile.dispose();
      gardenWall.dispose();
    },
  };
}
