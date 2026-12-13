// Procedural canvas textures for the café — everything is drawn in code, no image files.
// Cached at module level (constants and caches are fine; only mutable state must live on nodes).
import * as THREE from 'three';

const cache = new Map();

// Deterministic little LCG so every run draws the same café.
function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

function finish(c, repeat) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; // colour data must say so explicitly
  t.anisotropy = 4;
  if (repeat) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  return t;
}

function speckle(g, w, h, rnd, n, alpha) {
  for (let i = 0; i < n; i++) {
    const v = rnd();
    g.fillStyle = v > 0.5 ? `rgba(255,244,224,${alpha * v})` : `rgba(20,10,4,${alpha * v})`;
    g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2);
  }
}

/** Wood planks: base tone, per-plank jitter, wavy grain, dark seams, the odd knot. */
export function woodTexture(key, base, seam, planks = 7, seed = 99) {
  if (cache.has(key)) return cache.get(key);
  const rnd = rng(seed);
  const [c, g] = makeCanvas(512, 512);
  g.fillStyle = base;
  g.fillRect(0, 0, 512, 512);
  const ph = 512 / planks;
  for (let i = 0; i < planks; i++) {
    const y0 = i * ph;
    const j = rnd();
    g.fillStyle = j > 0.5 ? `rgba(255,232,198,${0.03 + j * 0.05})` : `rgba(28,14,6,${0.04 + j * 0.07})`;
    g.fillRect(0, y0, 512, ph);
    // grain: thin wavy strokes along the plank
    for (let k = 0; k < 34; k++) {
      const gy = y0 + rnd() * ph;
      const amp = 1 + rnd() * 3;
      const per = 60 + rnd() * 200;
      g.strokeStyle = `rgba(30,16,7,${0.04 + rnd() * 0.09})`;
      g.lineWidth = 0.6 + rnd() * 1.3;
      g.beginPath();
      for (let x = 0; x <= 512; x += 8) g.lineTo(x, gy + Math.sin((x / per) * Math.PI * 2 + k) * amp);
      g.stroke();
    }
    // seam between planks + a soft highlight under it
    g.fillStyle = seam;
    g.fillRect(0, y0 + ph - 2, 512, 2.4);
    g.fillStyle = 'rgba(255,236,205,0.05)';
    g.fillRect(0, y0 + ph, 512, 1.5);
    // occasional knot
    if (rnd() > 0.72) {
      const kx = rnd() * 512, ky = y0 + ph * (0.3 + rnd() * 0.4);
      for (let r = 9; r > 1; r -= 2.2) {
        g.strokeStyle = `rgba(35,18,8,${0.16 - r * 0.008})`;
        g.lineWidth = 1.4;
        g.beginPath();
        g.ellipse(kx, ky, r * 1.5, r, 0.3, 0, Math.PI * 2);
        g.stroke();
      }
    }
  }
  speckle(g, 512, 512, rnd, 900, 0.05);
  const t = finish(c, [1, 1]);
  cache.set(key, t);
  return t;
}

/** Warm cream plaster with faint mottling. */
export function plasterTexture() {
  if (cache.has('plaster')) return cache.get('plaster');
  const rnd = rng(4242);
  const [c, g] = makeCanvas(512, 512);
  g.fillStyle = '#e0cfae';
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 26; i++) {
    const x = rnd() * 512, y = rnd() * 512, r = 40 + rnd() * 120;
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    const dark = rnd() > 0.5;
    grad.addColorStop(0, dark ? 'rgba(160,130,95,0.05)' : 'rgba(255,248,230,0.06)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  speckle(g, 512, 512, rnd, 2600, 0.045);
  const t = finish(c, [3, 2]);
  cache.set('plaster', t);
  return t;
}

/** The chalkboard menu above the back bar. */
export function menuTexture() {
  if (cache.has('menu')) return cache.get('menu');
  const rnd = rng(777);
  const [c, g] = makeCanvas(640, 384);
  g.fillStyle = '#232b23';
  g.fillRect(0, 0, 640, 384);
  // chalk dust smears
  for (let i = 0; i < 14; i++) {
    const x = rnd() * 640, y = rnd() * 384, r = 30 + rnd() * 90;
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, 'rgba(230,225,205,0.045)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  const chalk = '#ece4cf';
  // double border
  g.strokeStyle = chalk;
  g.lineWidth = 3;
  g.strokeRect(14, 14, 612, 356);
  g.lineWidth = 1.2;
  g.strokeRect(24, 24, 592, 336);
  g.fillStyle = chalk;
  g.textAlign = 'center';
  g.font = 'italic 700 52px Georgia, serif';
  g.fillText("Cuppa's", 320, 84);
  g.font = '600 17px Georgia, serif';
  g.fillText('~ e s t .  t h i s  m o r n i n g ~', 320, 112);
  // menu items with dot leaders
  const rows = [
    ['ESPRESSO', '3'], ['DRIP COFFEE', '2'], ['FLAT WHITE', '4'], ['HOT CHOCOLATE', '3'],
  ];
  g.textAlign = 'left';
  g.font = '600 25px Georgia, serif';
  rows.forEach(([item, price], i) => {
    const y = 162 + i * 42;
    g.fillText(item, 56, y);
    const w = g.measureText(item).width;
    g.save();
    g.setLineDash([2, 6]);
    g.strokeStyle = 'rgba(236,228,207,0.7)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(56 + w + 14, y - 6);
    g.lineTo(520, y - 6);
    g.stroke();
    g.restore();
    g.textAlign = 'right';
    g.fillText(price, 584, y);
    g.textAlign = 'left';
  });
  g.textAlign = 'center';
  g.font = 'italic 600 21px Georgia, serif';
  g.fillStyle = '#e8c98f';
  g.fillText('self-brew: priceless (do not tell the urn)', 320, 348);
  // chalk doodle: a steaming mug in the corner
  g.strokeStyle = 'rgba(236,228,207,0.85)';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(530, 300); g.lineTo(536, 330); g.lineTo(596, 330); g.lineTo(602, 300);
  g.closePath();
  g.stroke();
  g.beginPath();
  g.arc(602, 312, 12, -Math.PI / 2, Math.PI / 2);
  g.stroke();
  for (let i = 0; i < 3; i++) {
    g.beginPath();
    const sx = 548 + i * 18;
    g.moveTo(sx, 292);
    g.bezierCurveTo(sx - 6, 280, sx + 6, 270, sx, 258);
    g.lineWidth = 2.2;
    g.stroke();
  }
  speckle(g, 640, 384, rnd, 1600, 0.05);
  const t = finish(c);
  cache.set('menu', t);
  return t;
}

/** Evening sky through the café window: gradient, stars, moon, city lights. */
export function nightTexture() {
  if (cache.has('night')) return cache.get('night');
  const rnd = rng(31337);
  const [c, g] = makeCanvas(512, 400);
  const grad = g.createLinearGradient(0, 0, 0, 400);
  grad.addColorStop(0, '#0a1026');
  grad.addColorStop(0.55, '#1b2a4e');
  grad.addColorStop(1, '#31436b');
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 400);
  for (let i = 0; i < 110; i++) {
    const a = 0.25 + rnd() * 0.7;
    g.fillStyle = `rgba(255,250,235,${a})`;
    const r = rnd() > 0.9 ? 1.8 : 1;
    g.fillRect(rnd() * 512, rnd() * 260, r, r);
  }
  // moon with a soft halo
  const mg = g.createRadialGradient(392, 78, 6, 392, 78, 64);
  mg.addColorStop(0, 'rgba(250,240,210,0.9)');
  mg.addColorStop(0.25, 'rgba(250,240,210,0.35)');
  mg.addColorStop(1, 'rgba(250,240,210,0)');
  g.fillStyle = mg;
  g.fillRect(320, 6, 150, 150);
  g.fillStyle = '#f6ecd2';
  g.beginPath();
  g.arc(392, 78, 21, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = 'rgba(214,200,170,0.5)';
  g.beginPath(); g.arc(385, 72, 5, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(399, 86, 3.4, 0, Math.PI * 2); g.fill();
  // city silhouette with lit windows
  g.fillStyle = '#0a0e1c';
  let x = 0;
  while (x < 512) {
    const w = 26 + rnd() * 46, h = 40 + rnd() * 90;
    g.fillRect(x, 400 - h, w, h);
    for (let wy = 400 - h + 8; wy < 392; wy += 13) {
      for (let wx = x + 5; wx < x + w - 5; wx += 11) {
        if (rnd() > 0.62) {
          g.fillStyle = rnd() > 0.3 ? 'rgba(255,196,110,0.85)' : 'rgba(160,190,255,0.7)';
          g.fillRect(wx, wy, 4, 6);
          g.fillStyle = '#0a0e1c';
        }
      }
    }
    x += w + 3;
  }
  const t = finish(c);
  cache.set('night', t);
  return t;
}

/** Soft round particle (steam, splashes, sparkles). Alpha ramp, white. */
export function softCircleTexture() {
  if (cache.has('soft')) return cache.get('soft');
  const [c, g] = makeCanvas(128, 128);
  const grad = g.createRadialGradient(64, 64, 2, 64, 64, 62);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.45, 'rgba(255,255,255,0.55)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); // alpha-ish sprite: leave colour space alone
  t.anisotropy = 2;
  cache.set('soft', t);
  return t;
}

/** Engraved brass plate for the trophy: cups poured, big and centre. */
export function brassPlateTexture(cups) {
  const [c, g] = makeCanvas(512, 256);
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#7c5f26');
  grad.addColorStop(0.18, '#c9a44e');
  grad.addColorStop(0.5, '#e3c26a');
  grad.addColorStop(0.82, '#b08a3a');
  grad.addColorStop(1, '#6e5220');
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 256);
  const rnd = rng(555 + cups);
  speckle(g, 512, 256, rnd, 700, 0.06);
  // engraved double border
  g.strokeStyle = 'rgba(58,42,14,0.8)';
  g.lineWidth = 4;
  g.strokeRect(14, 14, 484, 228);
  g.strokeStyle = 'rgba(255,236,180,0.5)';
  g.lineWidth = 1.5;
  g.strokeRect(21, 21, 470, 214);
  const engrave = (text, y, font) => {
    g.font = font;
    g.textAlign = 'center';
    g.fillStyle = 'rgba(255,240,196,0.55)'; // bevel highlight below
    g.fillText(text, 256, y + 2.5);
    g.fillStyle = '#3a2a0e';
    g.fillText(text, 256, y);
  };
  engrave('CUPS POURED', 74, '700 34px Georgia, serif');
  engrave(String(cups), 168, '700 92px Georgia, serif');
  engrave('— CUPPA · BARISTA OF THE SHIFT —', 218, '600 20px Georgia, serif');
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Framed wall art: coffee ring stains on aged paper. */
export function ringArtTexture(which) {
  const key = `ring${which}`;
  if (cache.has(key)) return cache.get(key);
  const rnd = rng(9000 + which * 17);
  const [c, g] = makeCanvas(256, 320);
  g.fillStyle = '#efe3ca';
  g.fillRect(0, 0, 256, 320);
  speckle(g, 256, 320, rnd, 1400, 0.05);
  const rings = 2 + (which % 2);
  for (let i = 0; i < rings; i++) {
    const x = 60 + rnd() * 136, y = 70 + rnd() * 180, r = 34 + rnd() * 30;
    for (let k = 0; k < 3; k++) {
      g.strokeStyle = `rgba(122,74,40,${0.16 + rnd() * 0.2})`;
      g.lineWidth = 2.5 + rnd() * 4;
      g.beginPath();
      g.arc(x + (rnd() - 0.5) * 4, y + (rnd() - 0.5) * 4, r - k * 5 + rnd() * 3, 0, Math.PI * 2);
      g.stroke();
    }
    // a drip
    g.strokeStyle = 'rgba(122,74,40,0.25)';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(x + r * 0.7, y + r * 0.6);
    g.lineTo(x + r * 0.75, y + r * 0.6 + 18 + rnd() * 26);
    g.stroke();
  }
  g.fillStyle = 'rgba(90,60,30,0.55)';
  g.font = 'italic 600 17px Georgia, serif';
  g.textAlign = 'right';
  g.fillText(which === 0 ? '— an honest stain' : '— study no. 2', 236, 300);
  const t = finish(c);
  cache.set(key, t);
  return t;
}