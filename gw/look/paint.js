// paint.js: PAINTED SET MATERIALS, the way our film "The Empty Bed" made its surfaces (blender/tex_gen.py, tex_gen2.py, common.py mat()).
// Read out of those files, not remembered:
//   1. A surface is ONE flat clean colour. No noise, no grain, no normal map, one roughness. Relief comes from built geometry and the ink line.
//   2. Variety is DRAWN and large: broad brush-coat patches one tone apart, water stains with a tide line, long runs from the top, paint chips that
//      show the coat underneath with a shadowed lower edge, rust runs, cracks, scuffs. Seeded, so a set renders the same every time.
//   3. A texture covers metres, not centimetres (walls 2.9 m per repeat, ceilings 4 m), so a room never shows the repeat.
//   4. Every colour is TONED before it reaches the set (the film's grade(im, sat, val): walls 0.62 / 0.74, cream 0.80 / 0.84). Large surfaces are muted;
//      full colour is kept for small things (a red tin, a brass tap). This is where the picture's colour is controlled, not in a grade.
// export function tone(c, sat, val) -> [r, g, b]         c in 0..255: toward its own grey by sat, times val
// export function paintTex(THREE, o) -> CanvasTexture    the drawn colour texture (sRGB, repeating)
// export function painted(THREE, o) -> MeshStandardMaterial with userData.tile; UVs are expected in metres (map.repeat = 1 / tile)
// export function toned(THREE, material, { sat, val, relief }) -> a copy of any standard material brought into the same palette (albedo toned, normal map softened)
// o: base [r, g, b] 0..255 | sat .8 | val .84 | tile 2.9 (m) | px 1024 | seed 1 | rough .6 | metal 0 | gloss .6 (how much the roughness follows the drawn wear; 0 = one roughness)
//    coats 26 (brush patches) | coat [.96, 1.03, .98] their shades | scuffs 0 | stains 0 | runs 0 | rust 0 | cracks 0
//    chips [[n, underColor, rMin, rMax], ...]   paint chips showing underColor
//    grid { rows, cols, bond .5, joint .2, lip .12, width 5, jitter 0 }   joints of blocks, boards or tiles under the paint; jitter = tone step from cell to cell
//    draw(d, W, R, K)   own motif after the coats and before the wear; d = 2D context (W x W px, repeats at W), R() = seeded random 0..1, K = { css, shade, blob, poly, line }
// Needs a browser canvas. Self-check of the pure parts: node paint.js --selftest

export function tone(c, sat = 1, val = 1) { const l = .299 * c[0] + .587 * c[1] + .114 * c[2]; return c.slice(0, 3).map(v => Math.max(0, Math.min(255, (l + (v - l) * sat) * val))); }
const rnd = seed => { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const shade = (c, k) => c.slice(0, 3).map(v => Math.max(0, Math.min(255, v * k)));
// an irregular closed shape: a paint chip, a stain, a brush patch
function blob(R, cx, cy, r, n = 11, jag = .35) { const u = (a, b) => a + (b - a) * R(), p = [];
  for (let i = 0; i < n; i++) { const a = 2 * Math.PI * i / n + u(-.2, .2); p.push([cx + r * (1 + u(-jag, jag)) * Math.cos(a), cy + r * (1 + u(-jag, jag)) * Math.sin(a) * u(.6, 1)]); } return p; }

export function paintTex(THREE, o = {}) {
  const P = { base: [200, 196, 184], sat: .8, val: .84, px: 1024, seed: 1, coats: 26, coat: [.96, 1.03, .98], scuffs: 0, stains: 0, runs: 0, rust: 0, cracks: 0, chips: [], grid: null, draw: null, ...o };
  const W = P.px * 2, big = document.createElement('canvas'); big.width = big.height = W; const d = big.getContext('2d'), R = rnd(P.seed), u = (a, b) => a + (b - a) * R(), pick = a => a[Math.floor(R() * a.length)];
  const css = (c, a = 1) => { const t = tone(c, P.sat, P.val); return `rgba(${t[0] | 0},${t[1] | 0},${t[2] | 0},${a})`; };
  // every shape is drawn at the tile offsets it touches, so the texture repeats without a seam
  const each = (pts, fn) => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    for (const ox of [-W, 0, W]) for (const oy of [-W, 0, W]) { if (x1 + ox < 0 || x0 + ox > W || y1 + oy < 0 || y0 + oy > W) continue; fn(ox, oy); } };
  const poly = (pts, fill, edge = null, width = 1) => each(pts, (ox, oy) => { d.beginPath(); pts.forEach(([x, y], i) => i ? d.lineTo(x + ox, y + oy) : d.moveTo(x + ox, y + oy)); d.closePath();
    if (fill) { d.fillStyle = fill; d.fill(); } if (edge) { d.strokeStyle = edge; d.lineWidth = width; d.stroke(); } });
  const line = (pts, col, width = 2) => each(pts, (ox, oy) => { d.beginPath(); pts.forEach(([x, y], i) => i ? d.lineTo(x + ox, y + oy) : d.moveTo(x + ox, y + oy)); d.strokeStyle = col; d.lineWidth = width; d.lineCap = 'round'; d.stroke(); });
  const B = P.base, G = P.grid;
  d.fillStyle = css(B); d.fillRect(0, 0, W, W);
  if (G && G.jitter) { const h = W / G.rows, w = W / G.cols;   // blocks, boards, tiles: each one its own tone
    for (let r = 0; r < G.rows; r++) for (let c = -1; c <= G.cols; c++) { d.fillStyle = css(shade(B, 1 + u(-G.jitter, G.jitter))); d.fillRect(c * w + (r % 2 ? (G.bond ?? .5) * w : 0), r * h, w + 1, h + 1); } }
  for (let i = 0; i < P.coats; i++) poly(blob(R, u(0, W), u(0, W), u(80, 230), 9, .25), css(shade(B, pick(P.coat)), G && G.jitter ? .5 : 1));
  if (P.draw) P.draw(d, W, R, { css, shade, blob: (...a) => blob(R, ...a), poly, line, tone: c => tone(c, P.sat, P.val) });
  for (let i = 0; i < P.stains; i++) poly(blob(R, u(0, W), u(0, W), u(60, 200), 14, .3), css(shade(B, .9)), css(shade(B, .74)), 5);   // a paler field with a darker tide line
  for (let i = 0; i < P.runs; i++) { const x = u(0, W), len = u(300, 1400), w = u(6, 22); poly([[x - w, 0], [x + w, 0], [x + w * .3, len], [x - w * .3, len]], css(shade(B, u(.74, .86)))); }
  for (let i = 0; i < P.scuffs; i++) { const x = u(0, W), y = u(0, W), len = u(20, 120), a = u(-.25, .25); line([[x, y], [x + len * Math.cos(a), y + len * Math.sin(a)]], css(shade(B, pick([.84, 1.1, .76]))), 2 + Math.floor(R() * 4)); }
  for (const [n, under, r0 = 6, r1 = 34] of P.chips) for (let i = 0; i < n; i++) { const p = blob(R, u(0, W), u(0, W), u(r0, r1), 7 + Math.floor(R() * 6)); poly(p.map(([x, y]) => [x + 3, y + 3]), css(shade(B, .62))); poly(p, css(under)); }
  for (let i = 0; i < P.rust; i++) { const x = u(0, W), y = u(0, W * .8), len = u(60, 260), w = u(5, 12), c1 = css([150, 82, 44]), c2 = css([176, 112, 60]);
    poly(blob(R, x, y, w, 8, .15), c1); for (let k = 0, m = 1 + Math.floor(R() * 3); k < m; k++) { const xx = x + u(-w, w), ll = len * u(.4, 1), ww = u(2, 5); poly([[xx - ww, y], [xx + ww, y], [xx + .6, y + ll], [xx - .6, y + ll]], R() < .5 ? c1 : c2); } }
  for (let i = 0; i < P.cracks; i++) { let x = u(0, W), y = u(0, W), a = u(0, 6.28); const pts = [[x, y]]; for (let k = 0, m = 4 + Math.floor(R() * 6); k < m; k++) { a += u(-.7, .7); const s = u(18, 50); x += s * Math.cos(a); y += s * Math.sin(a); pts.push([x, y]); } line(pts, css(shade(B, .62)), 2); }
  if (G) { const h = W / G.rows, w = W / G.cols, jw = G.width ?? 5, bond = G.bond ?? .5;   // joints on top of the paint: a dark joint and a thin light lip below it (not toned: they are shadow and light)
    for (let r = 0; r < G.rows; r++) { const y = r * h; d.fillStyle = `rgba(0,0,0,${G.joint ?? .2})`; d.fillRect(0, y - jw / 2, W, jw); d.fillStyle = `rgba(255,255,255,${G.lip ?? .12})`; d.fillRect(0, y + jw / 2, W, 3);
      d.fillStyle = `rgba(0,0,0,${(G.joint ?? .2) * .9})`; for (let c = 0; c <= G.cols; c++) d.fillRect(c * w + (r % 2 ? bond * w : 0) - jw / 2, y, jw, h); } }
  const small = document.createElement('canvas'); small.width = small.height = P.px; const s = small.getContext('2d'); s.imageSmoothingQuality = 'high'; s.drawImage(big, 0, 0, P.px, P.px);   // drawn at 2x, shown at 1x: clean edges
  const t = new THREE.CanvasTexture(small); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}

// Gloss follows the drawn wear: what is darker than the coat (stains, joints, scuffs, the shadow of a chip) is duller, the lighter worn patches a little glossier.
// The highlight then breaks up over a surface the way it does on real paint; without it a flat colour with one roughness reads as plastic.
function glossTex(THREE, map, k) { const W = map.image.width, c = document.createElement('canvas'); c.width = c.height = W; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(map.image, 0, 0);
  const im = g.getImageData(0, 0, W, W), q = im.data, L = i => .299 * q[i] + .587 * q[i + 1] + .114 * q[i + 2]; let m = 0; for (let i = 0; i < q.length; i += 4) m += L(i); m /= q.length / 4;
  for (let i = 0; i < q.length; i += 4) { const v = Math.max(96, Math.min(255, 200 - k * 3.2 * (L(i) - m))); q[i] = q[i + 1] = q[i + 2] = v; } g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.repeat.copy(map.repeat); return t; }

const CACHE = new Map();
export function painted(THREE, o = {}) {
  const key = JSON.stringify(o, (k, v) => typeof v === 'function' ? v.toString() : v); if (CACHE.has(key)) return CACHE.get(key);
  const tile = o.tile ?? 2.9, map = paintTex(THREE, o); map.repeat.set(1 / tile, 1 / tile);
  const gloss = o.gloss ?? .6, m = new THREE.MeshStandardMaterial({ map, roughness: (o.rough ?? .6) / (gloss > 0 ? 200 / 255 : 1), metalness: o.metal ?? 0 }); m.name = o.name || 'painted';
  if (gloss > 0) m.roughnessMap = glossTex(THREE, map, gloss);   // mean of the map is 200/255, so the mean roughness stays o.rough
  m.userData.tile = tile; CACHE.set(key, m); return m;
}
// a flat toned colour without a texture: small parts (a tin, a handle, a frame)
export function flat(THREE, c, { sat = 1, val = 1, rough = .5, metal = 0, name = 'flat' } = {}) { const t = tone(c, sat, val), m = new THREE.MeshStandardMaterial({ roughness: rough, metalness: metal }); m.color.setRGB(t[0] / 255, t[1] / 255, t[2] / 255, THREE.SRGBColorSpace); m.name = name; return m; }

// any standard material (for example one of the host engine's library) in the same palette: albedo toned in the shader, relief softened
export function toned(THREE, material, { sat = .75, val = .85, relief = .5 } = {}) {
  const m = material.clone(); if (m.normalScale) m.normalScale.multiplyScalar(relief); const prev = material.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => { if (prev) prev(sh, r); sh.uniforms.gwTone = { value: new THREE.Vector2(sat, val) };
    sh.fragmentShader = 'uniform vec2 gwTone;\n' + sh.fragmentShader.split('#include <color_fragment>').join('#include <color_fragment>\n { float gwL = dot(diffuseColor.rgb, vec3(.2126, .7152, .0722)); diffuseColor.rgb = (gwL + (diffuseColor.rgb - gwL) * gwTone.x) * gwTone.y; }'); };
  m.customProgramCacheKey = () => (material.customProgramCacheKey ? material.customProgramCacheKey() : '') + '|tone'; return m;
}

if (typeof process !== 'undefined' && process.argv && process.argv.includes('--selftest')) {
  const t = tone([86, 148, 132], .62, .74), g = tone([100, 100, 100], .5, 1), r1 = rnd(7), r2 = rnd(7), b = blob(rnd(3), 100, 100, 50);
  const ok = Math.abs(t[0] - 75.3) < .2 && Math.abs(t[1] - 103.8) < .2 && Math.abs(t[2] - 96.5) < .2 && g.every(v => Math.abs(v - 100) < 1e-6) && r1() === r2() && b.length === 11 && b.every(([x, y]) => Math.hypot(x - 100, y - 100) < 80);
  console.log('paint selftest: ' + (ok ? 'pass' : 'FAIL'), t.map(v => +v.toFixed(1))); process.exit(ok ? 0 : 1);
}
