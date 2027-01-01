// The old town around the terrace: painted dusk sky, moon, hills, river, three depths of roofs, a domed church with twin spires.
// Everything here stays the same when the terrace loses its power. Metres, terrace floor at y = 0, street at y = -24, the city lies towards -Z.
import * as T from 'three';
import { canvasMap, seeded, halo } from '../kit/practicals.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const PI = Math.PI, M4 = T.Matrix4, V = (x, y, z) => new T.Vector3(x, y, z);

// geometry collector: keeps the UVs, one mesh per material
function pile() {
  const by = new Map();
  return {
    add(mat, geo, x = 0, y = 0, z = 0, ry = 0, sx = 1, sy = sx, sz = sx) { const g = geo.index ? geo.toNonIndexed() : geo.clone();
      for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
      g.applyMatrix4(new M4().compose(V(x, y, z), new T.Quaternion().setFromAxisAngle(V(0, 1, 0), ry), V(sx, sy, sz))); if (!by.has(mat)) by.set(mat, []); by.get(mat).push(g); },
    build(parent) { for (const [mat, list] of by) { const m = new T.Mesh(mergeGeometries(list), mat); m.name = 'city ' + (mat.name || ''); m.castShadow = m.receiveShadow = false; parent.add(m); } },
  };
}

// flat polygon with UVs in metres (u along the first edge)
function poly(pts, uvs) { const g = new T.BufferGeometry(), P = [], U = []; for (let i = 1; i < pts.length - 1; i++) for (const k of [0, i, i + 1]) { P.push(...pts[k]); U.push(...uvs[k]); }
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); return g; }
const gable = (w, d, h, o = .35) => { const a = w / 2 + o, b = d / 2 + o, dr = -o * h / (d / 2), L = Math.hypot(b, h - dr);   // ridge along x
  return mergeGeometries([poly([[-a, dr, b], [a, dr, b], [a, h, 0], [-a, h, 0]], [[0, 0], [2 * a, 0], [2 * a, L], [0, L]]), poly([[a, dr, -b], [-a, dr, -b], [-a, h, 0], [a, h, 0]], [[0, 0], [2 * a, 0], [2 * a, L], [0, L]])]); };
const gableEnds = (w, d, h) => mergeGeometries([poly([[w / 2, 0, d / 2], [w / 2, 0, -d / 2], [w / 2, h, 0]], [[0, 0], [.1, 0], [.05, .1]]), poly([[-w / 2, 0, -d / 2], [-w / 2, 0, d / 2], [-w / 2, h, 0]], [[0, 0], [.1, 0], [.05, .1]])]);
const frustum = (w, d, h, k, o = .2) => { const a = w / 2 + o, b = d / 2 + o, c = w / 2 - k, e = d / 2 - k, f = [], q = (p1, p2, p3, p4, W) => f.push(poly([p1, p2, p3, p4], [[0, 0], [W, 0], [W - k, h], [k, h]]));
  q([-a, 0, b], [a, 0, b], [c, h, e], [-c, h, e], 2 * a); q([a, 0, b], [a, 0, -b], [c, h, -e], [c, h, e], 2 * b); q([a, 0, -b], [-a, 0, -b], [-c, h, -e], [c, h, -e], 2 * a); q([-a, 0, -b], [-a, 0, b], [-c, h, e], [-c, h, -e], 2 * b); return mergeGeometries(f); };

export function city(ctx, root) {
  const g = new T.Group(); g.name = 'old town'; root.add(g); const rnd = seeded(907), P = pile(), box = new T.BoxGeometry();
  // ── painted facades: 8 x 8 cells of one window each, the lit ones glow ──
  const CW = 128, CH = 160, N = 8;
  const facade = (name, base, trim, shutter, seed, litShare, glow) => { const r0 = seeded(seed), cells = Array.from({ length: N * N }, () => [r0(), r0(), r0(), r0()]);
    const paint = lit => (c, w, h) => { const r = seeded(seed + 5); c.fillStyle = lit ? '#000' : base; c.fillRect(0, 0, w, h);
      if (!lit) for (let i = 0; i < 260; i++) { c.globalAlpha = .035 + r() * .05; c.fillStyle = r() > .5 ? '#fff3d8' : '#2b2440'; c.beginPath(); c.ellipse(r() * w, r() * h, 12 + r() * 90, 6 + r() * 26, r() * .4, 0, 7); c.fill(); } c.globalAlpha = 1;
      cells.forEach(([a, b, d, e], i) => { const x = (i % N) * CW, y = Math.floor(i / N) * CH, on = a < litShare, X = x + 38, Y = y + 34, W = 52, H = 88;
        if (lit) { if (!on) return; const gr = c.createLinearGradient(0, Y, 0, Y + H); gr.addColorStop(0, b > .5 ? '#ffcf7e' : '#ffb75c'); gr.addColorStop(1, '#e98a3c'); c.fillStyle = gr; c.fillRect(X + 4, Y + 4, W - 8, H - 8); c.fillStyle = '#000'; c.fillRect(X + W / 2 - 2, Y, 4, H); c.fillRect(X, Y + 30, W, 4);
          if (d > .5) { c.globalAlpha = .55; c.fillRect(X + 4, Y + 4, 11, H - 8); c.fillRect(X + W - 15, Y + 4, 11, H - 8); c.globalAlpha = 1; } return; }
        if (i < N * N) { c.fillStyle = trim; c.fillRect(X - 8, Y - 10, W + 16, H + 16); c.fillStyle = 'rgba(30,22,50,.28)'; c.fillRect(X - 10, Y + H + 6, W + 20, 5); c.fillStyle = trim; c.fillRect(X - 13, Y - 16, W + 26, 8); }
        if (e > .45) { c.fillStyle = shutter; c.fillRect(X - 25, Y - 2, 18, H + 4); c.fillRect(X + W + 7, Y - 2, 18, H + 4); c.fillStyle = 'rgba(0,0,0,.2)'; for (let k = 0; k < 9; k++) { c.fillRect(X - 23, Y + 3 + k * 10, 14, 3); c.fillRect(X + W + 9, Y + 3 + k * 10, 14, 3); } }
        c.fillStyle = on ? '#ffc877' : ['#2d3a5c', '#37466b', '#283250'][Math.floor(b * 3)]; c.fillRect(X, Y, W, H); c.fillStyle = on ? '#5d3a24' : '#c9c3cf'; c.fillRect(X + W / 2 - 2, Y, 4, H); c.fillRect(X, Y + 30, W, 4); c.strokeStyle = c.fillStyle; c.lineWidth = 4; c.strokeRect(X + 1, Y + 1, W - 2, H - 2);
        if (!on) { c.fillStyle = 'rgba(190,200,240,.25)'; c.beginPath(); c.moveTo(X + 6, Y + H - 8); c.lineTo(X + 24, Y + 8); c.lineTo(X + 34, Y + 8); c.lineTo(X + 16, Y + H - 8); c.fill(); } });
      if (!lit) for (let j = 0; j <= N; j++) { c.fillStyle = 'rgba(40,28,60,.16)'; c.fillRect(0, j * CH - 4, w, 4); c.fillStyle = 'rgba(255,245,220,.22)'; c.fillRect(0, j * CH - 8, w, 4); } };
    const wrap = t => { t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t; };
    return new T.MeshStandardMaterial({ name, map: wrap(canvasMap(N * CW, N * CH, paint(false))), emissiveMap: wrap(canvasMap(N * CW, N * CH, paint(true))), emissive: '#ffffff', emissiveIntensity: glow, roughness: .95 }); };
  const walls = [facade('cream', '#cdbda6', '#e6dac4', '#5d7477', 11, .5, 1.05), facade('peach', '#c99d83', '#e8ceb2', '#6a5346', 23, .46, 1.05), facade('stone', '#a7a0aa', '#cfc8cc', '#4c5b78', 37, .44, 1.05), facade('ochre', '#c7a566', '#e5d2a4', '#55624f', 51, .5, 1.05), facade('evening', '#b59c8c', '#dcc6ae', '#57607a', 61, .78, 1.25)];
  // ── roof tiles ──
  const tiles = (name, cols, seed) => { const t = canvasMap(512, 512, (c, w, h) => { const r = seeded(seed); c.fillStyle = cols[0]; c.fillRect(0, 0, w, h); for (let j = 0; j < 16; j++) for (let i = 0; i < 17; i++) { const x = i * 32 - (j % 2) * 16, y = j * 32; c.fillStyle = cols[Math.floor(r() * cols.length)]; c.globalAlpha = .75; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 32, y); c.lineTo(x + 32, y + 22); c.quadraticCurveTo(x + 16, y + 40, x, y + 22); c.fill(); c.globalAlpha = .42; c.strokeStyle = '#1e1226'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x, y + 22); c.quadraticCurveTo(x + 16, y + 40, x + 32, y + 22); c.stroke(); } c.globalAlpha = 1; });
    t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / 4.2, 1 / 4.2); t.anisotropy = 8; return new T.MeshStandardMaterial({ name, map: t, roughness: .82, side: T.DoubleSide }); };
  const roofs = [tiles('red tiles', ['#b0573f', '#bf6748', '#9d4b3b', '#c97552'], 3), tiles('brown tiles', ['#94544a', '#a56353', '#844842', '#b1705d'], 7), tiles('slate', ['#66749b', '#7484ab', '#5a678d', '#8092b8'], 13)];
  const flat = (name, color, o = {}) => new T.MeshStandardMaterial({ name, color, roughness: .9, ...o });
  const stone = flat('chimney', '#a89a98'), dark = flat('iron', '#1d1c2b', { roughness: .6 }), pot = flat('pots', '#8f4b3c'), trim = flat('trim', '#d8ccb9'), leaf = flat('window boxes', '#3f5c43'), bloom = flat('geraniums', '#b23a4e');
  const pane = new T.MeshBasicMaterial({ name: 'lit panes', color: new T.Color('#ffbe68').multiplyScalar(1.25) }), paneOff = flat('dark panes', '#2c3858', { roughness: .3 });
  const wall4 = (mat, w, h, d, x, y, z, ry) => { const nx = Math.max(1, Math.round(w / 2.5)), nz = Math.max(1, Math.round(d / 2.5)), ny = Math.max(1, Math.round(h / 3.2)), ou = Math.floor(rnd() * N), ov = Math.floor(rnd() * N);
    for (const [W, n, a, off] of [[w, nx, 0, d / 2], [d, nz, PI / 2, w / 2], [w, nx, PI, d / 2], [d, nz, -PI / 2, w / 2]]) { const p = new T.PlaneGeometry(W, h), u = p.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, (ou + u.getX(i) * n) / N, (ov + u.getY(i) * ny) / N); p.translate(0, 0, off); p.rotateY(a); P.add(mat, p, x, y + h / 2, z, ry); } };
  const at = (x, z, ry, dx, dz) => [x + dx * Math.cos(ry) + dz * Math.sin(ry), z - dx * Math.sin(ry) + dz * Math.cos(ry)];
  function house({ x, z, w, d, eave, rh, ry = 0, wall = 0, roof = 0, kind = 'gable', chim = 1, dorm = 0, detail = false }) {
    const bot = -24, h = eave - bot; wall4(walls[wall], w, h, d, x, bot, z, ry); P.add(trim, box, x, eave - .12, z, ry, w + .5, .3, d + .5);
    if (kind === 'gable') { P.add(roofs[roof], gable(w, d, rh), x, eave, z, ry); P.add(walls[wall], gableEnds(w, d, rh), x, eave, z, ry); }
    else { P.add(roofs[roof], frustum(w, d, rh * .72, 1.25), x, eave, z, ry); P.add(roofs[roof], gable(w - 2.4, d - 2.4, rh * .28, .1), x, eave + rh * .72, z, ry); }
    for (let i = 0; i < chim; i++) { const [cx, cz] = at(x, z, ry, (rnd() - .5) * w * .8, (i % 2 ? 1 : -1) * d * .16), ch = 1.1 + rnd() * .8, y = eave + rh * .62; P.add(stone, box, cx, y + ch / 2, cz, ry, 1.25, ch + 1.2, .62); P.add(trim, box, cx, y + ch + .62, cz, ry, 1.42, .16, .78); if (detail || z > -60) for (let k = -1; k <= 1; k++) { const [px, pz] = at(cx, cz, ry, k * .36, 0); P.add(pot, new T.CylinderGeometry(.11, .14, .5, 8), px, y + ch + .92, pz); } }
    for (let i = 0; i < dorm; i++) { const dx = (i - (dorm - 1) / 2) * w / (dorm + .25), steep = kind !== 'gable', zf = steep ? d / 2 - .2 : d * .3, y = steep ? eave + .28 : eave + rh * .26, [cx, cz] = at(x, z, ry, dx, zf - .55), W = 1.35, H = 1.55; P.add(walls[wall === 2 ? 0 : wall], new T.BoxGeometry(1, 1, 1, 1, 1, 1).translate(0, 0, 0), 0, -99, 0, 0, .001);
      P.add(trim, box, cx, y + H / 2, cz, ry, W, H, 1.5); P.add(roofs[roof], (() => { const q = gable(1.7, W + .1, .62, .14); q.rotateY(PI / 2); return q; })(), cx, y + H, cz, ry); P.add(trim, (() => { const q = gableEnds(1.45, W, .55); q.rotateY(PI / 2); return q; })(), cx, y + H, cz, ry);
      const [wx, wz] = at(x, z, ry, dx, zf + .215), on = rnd() < .8 || detail; P.add(on ? pane : paneOff, new T.PlaneGeometry(.82, 1.1), wx, y + .78, wz, ry); const [bx, bz] = at(x, z, ry, dx, zf + .235); P.add(on ? dark : trim, box, bx, y + .78, bz, ry, .06, 1.1, .03); P.add(on ? dark : trim, box, bx, y + .98, bz, ry, .82, .06, .03); } }
  // ── hand-placed neighbours, then rows that shrink into the haze ──
  house({ x: -9.2, z: -17, w: 13, d: 9, eave: -1.5, rh: 3.6, ry: .16, wall: 0, roof: 2, kind: 'mansard', chim: 2, dorm: 3, detail: true });
  house({ x: -23, z: -15.5, w: 13, d: 10, eave: -.9, rh: 4.3, ry: .3, wall: 1, roof: 0, chim: 2, dorm: 2, detail: true });
  house({ x: 2.4, z: -25, w: 7.5, d: 9, eave: -3.1, rh: 3.6, ry: -.06, wall: 1, roof: 1, chim: 1, dorm: 2, detail: true });
  house({ x: 12.6, z: -16.5, w: 12, d: 10, eave: -2.5, rh: 4.5, ry: -.22, wall: 3, roof: 0, chim: 2, dorm: 2, detail: true });
  house({ x: 27, z: -17, w: 13, d: 10, eave: -1.2, rh: 4.2, ry: -.4, wall: 2, roof: 1, chim: 2, dorm: 2, detail: true });
  // the side street on the left: seen over Sophie's shoulder
  for (const [x, z, ry, e, r, k] of [[-22, -3, 1.45, -1.4, 0, 2], [-21, 10, 1.7, -2.2, 2, 1], [-36, -10, 1.2, -.6, 1, 2], [-38, 5, 1.6, .4, 0, 2], [-37, 20, 1.8, -.8, 1, 2], [-54, -22, 1.1, .8, 0, 1], [-56, -2, 1.5, 1.6, 2, 2], [-55, 17, 1.7, .6, 0, 1], [-74, -30, 1.1, 1.5, 1, 1], [-76, -8, 1.5, 2.2, 0, 1], [-75, 14, 1.6, 1.4, 2, 1]]) house({ x, z, w: 13 + rnd() * 4, d: 10, eave: e, rh: 4 + rnd(), ry, wall: Math.floor(rnd() * 4), roof: r, chim: k, dorm: 2 + Math.floor(rnd() * 2), detail: true });
  // balconies with flower boxes on the two neighbours
  for (const [hx, hz, ry, hw, hd, eave] of [[-9.2, -17, .16, 13, 9, -1.5], [12.6, -16.5, -.22, 12, 10, -2.5], [2.4, -25, -.06, 7.5, 9, -3.1]]) for (let f = 0; f < 3; f++) for (let i = -1; i <= 1; i += hw > 9 ? 1 : 2) { const y = eave - 3.1 - f * 3.2, [x, z] = at(hx, hz, ry, i * hw * .3, hd / 2 + .42);
    P.add(trim, box, x, y, z, ry, 2.3, .12, .8); P.add(dark, box, x, y + .86, z + .36, ry, 2.3, .05, .05); for (let k = 0; k <= 11; k++) { const [bx, bz] = at(x, z, ry, -1.12 + k * .2035, .37); P.add(dark, box, bx, y + .45, bz, ry, .03, .84, .03); }
    const [fx, fz] = at(x, z, ry, 0, .5); P.add(leaf, new T.SphereGeometry(1, 8, 6), fx, y + .78, fz, ry, 1.02, .2, .2); for (let k = 0; k < 9; k++) { const [qx, qz] = at(fx, fz, ry, -.9 + k * .22, .12 + rnd() * .1); P.add(bloom, new T.SphereGeometry(.085, 6, 5), qx, y + .88 + rnd() * .12, qz); } }
  const gap = (x, z) => { const a = Math.atan2(x, -z); return z < -92 && a > .15 && a < .42; };   // the river shows here
  for (const [i, z] of [-33, -45, -59, -75, -96, -122, -156, -200, -258].entries()) { const span = -z * .95 + 14; let x = -span; while (x < span) { const w = 7 + rnd() * 7 + i * .7, cx = x + w / 2, far = i > 4;
      const church = z < -90 && z > -135 && Math.abs(cx + 8) < 25; if (!gap(cx, z) && !church && rnd() > .06) house({ x: cx, z: z + (rnd() - .5) * 7, w, d: 8 + rnd() * 3, eave: -5.4 - i * .12 + rnd() * 3.6, rh: 2.8 + rnd() * 1.6, ry: (rnd() - .5) * .5 + (rnd() > .62 ? PI / 2 : 0), wall: Math.floor(rnd() * 4), roof: [0, 0, 1, 1, 2][Math.floor(rnd() * 5)], chim: far ? (rnd() > .5 ? 1 : 0) : 1 + Math.floor(rnd() * 2), dorm: far ? 0 : Math.floor(rnd() * 3) }); x += w + .6 + rnd() * 2.4; } }
  // a few taller houses in the gaps beside the two faces: their lit windows stand above the near roofs
  for (const [x, z, w, eave, rh, ry, wall, roof] of [[1.9, -50, 5.4, 1.5, 1.9, .05, 4, 0], [-15.6, -52, 7, 3.5, 2.6, .2, 4, 1], [-5.4, -58, 5.4, .9, 2.2, .1, 4, 0], [8.6, -57, 6.5, 2.4, 2.4, -.08, 4, 1], [16, -53, 8, 4, 2.8, -.2, 4, 0], [-25, -50, 8, 2.4, 3, .3, 4, 0], [26, -52, 8, 3.2, 2.8, -.35, 4, 1], [-35, -56, 9, 4.2, 3, .4, 4, 2]]) house({ x, z, w, d: 7, eave, rh, ry, wall, roof, chim: 2 });
  // ── the church: lit from below all night, the landmark of the lights-off picture ──
  const lit = flat('church', '#dcc7a6', { emissive: '#b97a44', emissiveIntensity: .34 }), copper = flat('copper dome', '#5f8f8c', { emissive: '#1d3a44', emissiveIntensity: .3 }), gold = flat('gilding', '#e0ac54', { emissive: '#a06a28', emissiveIntensity: .5, roughness: .4 }), cyl = (a, b, h, n = 24) => new T.CylinderGeometry(a, b, h, n), lathe = (p, n = 28) => new T.LatheGeometry(p.map(q => new T.Vector2(...q)), n);
  { const cx = -15, cz = -118, b = -13;
    P.add(lit, box, cx, b + 2.5, cz, 0, 30, 9, 14); P.add(roofs[1], gable(30, 14, 4), cx, b + 7, cz); P.add(lit, box, cx, b + 5, cz + 2, 0, 15, 14, 15); P.add(lit, cyl(6.6, 6.9, 8.5), cx, b + 14.6, cz + 2); P.add(trim, cyl(7.3, 7.3, .7), cx, b + 18.9, cz + 2);
    for (let i = 0; i < 14; i++) { const a = i / 14 * 2 * PI; P.add(trim, cyl(.34, .34, 7, 8), cx + 6.95 * Math.cos(a), b + 14.8, cz + 2 + 6.95 * Math.sin(a)); const q = a + PI / 14; P.add(i % 2 ? pane : paneOff, new T.PlaneGeometry(1.3, 3.6), cx + 6.82 * Math.sin(q), b + 14.8, cz + 2 + 6.82 * Math.cos(q), q); }
    P.add(copper, lathe([[7, 0], [6.9, 1.6], [6.2, 3.7], [4.8, 5.7], [2.9, 7.1], [1.5, 7.6]]), cx, b + 19.2, cz + 2); for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI, q = new T.TubeGeometry(new T.CatmullRomCurve3([[7, 0], [6.9, 1.6], [6.2, 3.7], [4.8, 5.7], [2.9, 7.1]].map(([r, y]) => V(r * 1.01 * Math.cos(a), y, r * 1.01 * Math.sin(a)))), 10, .13, 5); P.add(gold, q, cx, b + 19.2, cz + 2); }
    P.add(lit, cyl(1.35, 1.5, 2.8, 12), cx, b + 28, cz + 2); P.add(copper, lathe([[1.9, 0], [1.6, .9], [.8, 1.7], [.2, 2.6], [.08, 4.2], [0, 4.3]]), cx, b + 29.4, cz + 2); P.add(gold, new T.SphereGeometry(.34, 10, 8), cx, b + 33.2, cz + 2);
    for (const tx of [1.5, 10.5]) { P.add(lit, box, tx, b + 8, cz + 5, 0, 5.4, 22, 5.4); P.add(trim, box, tx, b + 12.6, cz + 5, 0, 6, .55, 6); P.add(trim, box, tx, b + 19, cz + 5, 0, 6.2, .7, 6.2); for (const yy of [9.4, 15.8]) P.add(yy > 10 ? pane : paneOff, new T.PlaneGeometry(1.5, 3.2), tx, b + yy, cz + 7.75); P.add(gold, new T.CircleGeometry(1, 20), tx, b + 12.6 - 1.7, cz + 7.78); 
      P.add(copper, lathe([[3.2, 0], [3.3, .8], [2.5, 2.2], [1.1, 3.2], [1.2, 4], [1.5, 4.8], [.9, 6], [.34, 7.4], [.12, 11.5], [0, 11.6]], 8), tx, b + 19.3, cz + 5); P.add(gold, new T.SphereGeometry(.3, 8, 6), tx, b + 31, cz + 5); } P.add(lit, box, 6, b + 5.5, cz + 5, 0, 5, 17, 5); P.add(gold, new T.CircleGeometry(1.4, 24), 6, b + 10.4, cz + 7.6); }
  // ── river, bridge, quay lamps ──
  const water = new T.MeshBasicMaterial({ name: 'river', map: canvasMap(512, 256, (c, w, h) => { const q = c.createLinearGradient(0, 0, w, 0); q.addColorStop(0, '#6f7fb0'); q.addColorStop(.5, '#c68fa5'); q.addColorStop(1, '#8b83b4'); c.fillStyle = q; c.fillRect(0, 0, w, h); const r = seeded(4); for (let i = 0; i < 300; i++) { c.globalAlpha = .1 + r() * .22; c.fillStyle = r() > .5 ? '#33446f' : '#f6c3ab'; c.fillRect(r() * w, r() * h, 10 + r() * 60, 1.4); } for (let i = 0; i < 16; i++) { c.globalAlpha = .5; c.fillStyle = '#ffcf8a'; c.fillRect(20 + i * 31, r() * 40, 3, 60 + r() * 60); } }) });
  const river = new T.Mesh(new T.PlaneGeometry(150, 170), water); river.rotation.x = -PI / 2; river.rotation.z = -.35; river.position.set(62, -20, -205); g.add(river);
  for (let i = 0; i < 7; i++) { const x = 24 + i * 10.5, z = -150 - i * 4; P.add(stone, box, x, -16.4, z, -.36, 11.4, 1.5, 4); P.add(stone, box, x - 5, -19, z, -.36, 1.7, 5, 4.4); P.add(pane, new T.SphereGeometry(.42, 6, 5), x, -13.7, z + 2); }
  P.build(g);
  // ── hills ──
  const hill = (z, y, amp, color, seed) => { const r = seeded(seed), ph = [r() * 9, r() * 9, r() * 9], W = -z * 2.6, pts = [[-W / 2, -40]]; for (let i = 0; i <= 90; i++) { const u = i / 90 * 12; pts.push([-W / 2 + W * i / 90, y + amp * (.55 * Math.sin(u * .8 + ph[0]) + .3 * Math.sin(u * 1.9 + ph[1]) + .1 * Math.sin(u * 5.3 + ph[2]))]); } pts.push([W / 2, -40]);
    const m = new T.Mesh(new T.ShapeGeometry(new T.Shape(pts.map(q => new T.Vector2(...q)))), new T.MeshBasicMaterial({ color })); m.position.z = z; g.add(m); };
  hill(-760, 17, 13, '#5d6596', 5); hill(-560, 4, 11, '#4b5688', 9); hill(-400, -8, 9, '#3f4a78', 14);
  // ── far lights: tiny warm quads, a few per street ──
  { const q = new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color: new T.Color('#ffc97c').multiplyScalar(1.35) }), 420), m = new M4(); q.frustumCulled = false; for (let i = 0; i < 420; i++) { const D = 130 + rnd() ** .7 * 400, a = (rnd() - .5) * 2, s = (.35 + rnd() * .5) * (D / 260 + .35); m.compose(V(Math.sin(a) * D, -14 + rnd() * 7 + (D > 380 ? 8 : 0), -Math.cos(a) * D), new T.Quaternion().setFromAxisAngle(V(0, 1, 0), -a), V(s, s * 1.3, 1)); q.setMatrixAt(i, m); } g.add(q); }
  // ── sky: painted dusk, the last pink low on the right, long quiet clouds ──
  const el0 = -12, el1 = 78, half = 100; const skyTex = canvasMap(2048, 1024, (c, w, h) => { const Y = e => h * (1 - (e - el0) / (el1 - el0)), X = a => w * (a + half) / (2 * half), r = seeded(61);
    const q = c.createLinearGradient(0, h, 0, 0); for (const [e, col] of [[-12, '#8f7398'], [0, '#b9829c'], [3, '#a67fa4'], [8, '#7b7cae'], [15, '#5673ab'], [27, '#38588f'], [45, '#274272'], [78, '#182c55']]) q.addColorStop((e - el0) / (el1 - el0), col); c.fillStyle = q; c.fillRect(0, 0, w, h);
    const blob = (a, e, ra, re, col, al) => { c.save(); c.translate(X(a), Y(e)); c.scale(ra / (2 * half) * w, re / (el1 - el0) * h); const k = c.createRadialGradient(0, 0, 0, 0, 0, 1); k.addColorStop(0, col); k.addColorStop(1, col + '00'); c.globalAlpha = al; c.fillStyle = k; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.restore(); };
    blob(20, 0, 62, 11, '#f2a08e', .85); blob(26, 1, 40, 6, '#ffbd93', .75); blob(-40, 2, 60, 12, '#5d6ea6', .5);
    for (let i = 0; i < 34; i++) { const a = (r() - .5) * 150, e = 3 + r() * 24, n = 6, L = 5 + r() * 14; for (let k = 0; k < n; k++) blob(a + (k - n / 2) * L * .32 + r() * 2, e + (r() - .5) * .9, L * (.28 + r() * .3), .5 + r() * .9, e < 9 ? '#7a6f9f' : '#41588c', .34); if (e < 12) blob(a, e - .7, L * .9, .5, '#f7ad9a', .4); }
    for (let i = 0; i < 90; i++) { const e = 22 + r() * 52; c.globalAlpha = .35 + r() * .5; c.fillStyle = '#dfe8ff'; c.beginPath(); c.arc(X((r() - .5) * 170), Y(e), .8 + r() * 1.1, 0, 7); c.fill(); } });
  const dome = new T.Mesh(new T.SphereGeometry(950, 64, 32, 1.5 * PI - half * PI / 180, 2 * half * PI / 180, (90 - el1) * PI / 180, (el1 - el0) * PI / 180), new T.MeshBasicMaterial({ map: skyTex, side: T.BackSide, depthWrite: false })); skyTex.wrapS = T.RepeatWrapping; skyTex.repeat.x = -1; skyTex.offset.x = 1; dome.renderOrder = -9; dome.frustumCulled = false; dome.name = 'dusk sky'; g.add(dome);
  const back = new T.Mesh(new T.SphereGeometry(960, 24, 12), new T.MeshBasicMaterial({ color: '#2b4575', side: T.BackSide, depthWrite: false })); back.renderOrder = -10; back.frustumCulled = false; g.add(back);
  // ── crescent moon ──
  { const D = 900, a = 3.2 * PI / 180, e = 12.2 * PI / 180, tex = canvasMap(256, 256, c => { c.clearRect(0, 0, 256, 256); c.fillStyle = '#fff6dc'; c.beginPath(); c.arc(128, 128, 96, 0, 7); c.fill(); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(90, 108, 92, 0, 7); c.fill(); }), p = [Math.sin(a) * Math.cos(e) * D, Math.sin(e) * D, -Math.cos(a) * Math.cos(e) * D];
    const s = new T.Sprite(ctx.keepAlpha(new T.SpriteMaterial({ map: tex, color: new T.Color(1.25, 1.2, 1.1), depthWrite: false }))); s.position.set(...p); s.scale.setScalar(26); s.renderOrder = -8; g.add(s); const q = halo(g, p, '#9db6ff', 150, .34); q.renderOrder = -8; }
  return g;
}
