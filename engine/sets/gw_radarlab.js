// sets/gw_radarlab.js: a wartime radar laboratory, 1945 (the room where a magnetron melted a chocolate bar). Late afternoon: low sun through steel windows.
// A hybrid set. From this engine: shape helpers (kit/mat.js G), the light beam (kit/light.js), the stage's soft sun shadow, fog and ambient occlusion.
// From our look layer (/gw/look): painted materials (paint.js: flat toned colour, drawn wear, metres per repeat), the neutral display transform (view.js),
// the ink line (ink.js), a look written for this place (looks.js rules). No noise texture, no normal map, no grade.
// build(ctx, { origin = [0, 0, 0], beam = .07 }) -> { group, at(x, y, z), STATE, state(), DIM, spots, cams, scope, lamps }
//   spots   stand (behind the test bench, facing the room), horn (where the waveguide points: what is held there gets cooked), rig, bench (top height)
// demo: engine/index.html?m=sets/gw_radarlab&view=wide|bench|rig|back
import * as THREE from 'three';
import { G } from '../kit/mat.js';
import { beam as lightBeam } from '../kit/light.js';
import { batcher } from './gw_build.js';

export const DIM = { x0: -3.4, x1: 4.6, z0: -3.2, z1: 3.8, H: 3.6, bench: .92, dado: 1.35 };
const rnd = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// small drawn graphics (object UVs 0..1): dial faces, the scope trace, the drawing of the cavity magnetron, the calendar, the door sign
function card(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const dialTex = (seed, red = false) => card(128, 128, (g, W) => { const R = rnd(seed); g.fillStyle = '#1c1c1f'; g.fillRect(0, 0, W, W); g.fillStyle = '#d9d2bb'; g.beginPath(); g.arc(64, 64, 56, 0, 7); g.fill(); g.strokeStyle = '#2a2622'; g.lineWidth = 3;
  for (let i = 0; i <= 10; i++) { const a = Math.PI * (1.2 + .6 * i / 10) + Math.PI / 2 * 0, x = Math.cos(a), y = Math.sin(a); g.beginPath(); g.moveTo(64 + x * 44, 76 + y * 44); g.lineTo(64 + x * (i % 5 ? 50 : 54), 76 + y * (i % 5 ? 50 : 54)); g.stroke(); }
  if (red) { g.strokeStyle = '#a8382c'; g.lineWidth = 5; g.beginPath(); g.arc(64, 76, 47, Math.PI * 1.66, Math.PI * 1.8); g.stroke(); }
  const a = Math.PI * (1.25 + .5 * R()); g.strokeStyle = '#1a1614'; g.lineWidth = 3; g.beginPath(); g.moveTo(64, 76); g.lineTo(64 + Math.cos(a) * 46, 76 + Math.sin(a) * 46); g.stroke(); g.fillStyle = '#1a1614'; g.beginPath(); g.arc(64, 76, 6, 0, 7); g.fill(); });
const scopeTex = () => card(256, 256, (g, W) => { g.fillStyle = '#04140c'; g.fillRect(0, 0, W, W); const q = g.createRadialGradient(128, 128, 10, 128, 128, 130); q.addColorStop(0, '#12442a'); q.addColorStop(1, '#03100a'); g.fillStyle = q; g.beginPath(); g.arc(128, 128, 122, 0, 7); g.fill();
  g.strokeStyle = 'rgba(120,255,170,.22)'; g.lineWidth = 1; for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(i * 32, 16); g.lineTo(i * 32, 240); g.moveTo(16, i * 32); g.lineTo(240, i * 32); g.stroke(); }
  g.shadowColor = '#7dffb0'; g.shadowBlur = 10; g.strokeStyle = '#c8ffdc'; g.lineWidth = 4; g.beginPath(); for (let x = 20; x <= 236; x += 2) { const u = (x - 20) / 216, y = 128 - Math.sin(u * 19) * 46 * Math.exp(-((u - .5) ** 2) * 9) - 6 * Math.sin(u * 61); x === 20 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); });
const planTex = () => card(512, 384, (g, W, H) => { g.fillStyle = '#2d4f73'; g.fillRect(0, 0, W, H); g.strokeStyle = '#dfe8ee'; g.fillStyle = '#dfe8ee'; g.lineWidth = 3; g.strokeRect(14, 14, W - 28, H - 28);
  const cx = 190, cy = 190; g.beginPath(); g.arc(cx, cy, 130, 0, 7); g.stroke(); g.beginPath(); g.arc(cx, cy, 34, 0, 7); g.stroke(); g.lineWidth = 2;
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, x = cx + Math.cos(a) * 88, y = cy + Math.sin(a) * 88; g.beginPath(); g.arc(x, y, 24, 0, 7); g.stroke(); g.beginPath(); g.moveTo(cx + Math.cos(a) * 34, cy + Math.sin(a) * 34); g.lineTo(cx + Math.cos(a) * 64, cy + Math.sin(a) * 64); g.stroke(); }
  g.font = 'bold 22px Arial'; g.fillText('CAVITY MAGNETRON', 290, 70); g.font = '15px Arial'; ['10 CM  ·  8 RESONATORS', 'ANODE BLOCK  Cu', 'FIELD  1500 GAUSS', 'PEAK  100 KW'].forEach((s, i) => g.fillText(s, 344, 120 + i * 30));
  g.lineWidth = 1.5; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(335, 126 + i * 30); g.lineTo(cx + 130 * Math.cos(-.6 + i * .3), cy + 130 * Math.sin(-.6 + i * .3)); g.stroke(); } g.strokeRect(330, 270, 150, 80); g.fillText('DWG 44-117', 352, 316); });
const calTex = () => card(256, 320, (g, W, H) => { g.fillStyle = '#e9e2cf'; g.fillRect(0, 0, W, H); g.fillStyle = '#8f2f26'; g.fillRect(0, 0, W, 78); g.fillStyle = '#f1ead8'; g.font = 'bold 40px Georgia'; g.textAlign = 'center'; g.fillText('1945', W / 2, 52);
  g.fillStyle = '#2a2622'; g.font = '17px Georgia'; for (let d = 1; d <= 30; d++) { const i = d + 4; g.fillText(String(d), 30 + (i % 7) * 33, 122 + Math.floor(i / 7) * 38); } g.strokeStyle = '#8f2f26'; g.lineWidth = 3; g.beginPath(); g.arc(30 + 3 * 33, 116 + 2 * 38, 15, 0, 7); g.stroke(); });
// the evening sky behind the yard (a 160 x 70 m sheet 60 m away): blue above, peach at the horizon, the low sun and long cloud streaks
const skyTex = () => card(1024, 512, (g, W, H) => { const q = g.createLinearGradient(0, 0, 0, H); [[0, '#5878ae'], [.35, '#93a9cc'], [.62, '#d9cdbf'], [.82, '#f2cf9f'], [.92, '#f0b886'], [1, '#c99a84']].forEach(([k, c]) => q.addColorStop(k, c)); g.fillStyle = q; g.fillRect(0, 0, W, H);
  const sx = .2375 * W, sy = .49 * H, r = g.createRadialGradient(sx, sy, 0, sx, sy, 330); r.addColorStop(0, 'rgba(255,246,222,1)'); r.addColorStop(.06, 'rgba(255,238,200,.9)'); r.addColorStop(.3, 'rgba(255,214,160,.35)'); r.addColorStop(1, 'rgba(255,200,150,0)'); g.fillStyle = r; g.fillRect(0, 0, W, H);
  const R = rnd(5); for (let i = 0; i < 18; i++) { const y = H * (.5 + .38 * R()), x = W * R(), w = 90 + 260 * R(), h = 5 + 12 * R(); g.fillStyle = R() < .5 ? 'rgba(255,236,214,.34)' : 'rgba(150,150,190,.30)'; g.beginPath(); g.ellipse(x, y, w, h, 0, 0, 7); g.fill(); } });
// the far roofs as one hazy cut-out
const roofsTex = () => card(1024, 128, (g, W, H) => { const R = rnd(9); g.fillStyle = '#8c8fa8'; let x = 0; while (x < W) { const w = 20 + R() * 60, h = 30 + R() * 50; g.fillRect(x, H - h, w + 1, h); if (R() < .3) g.fillRect(x + w * .4, H - h - 20 - R() * 40, 6, 70); if (R() < .15) { g.beginPath(); g.arc(x + w / 2, H - h, w * .45, Math.PI, 0); g.fill(); } x += w; } });
// one window pane: clear glass with a little pale dust toward the putty line (dust on glass catches the light: it is lighter than the view, never a dark frame)
const glassTex = () => card(256, 256, (g, W) => { const q = g.createRadialGradient(128, 128, 96, 128, 128, 186); q.addColorStop(0, 'rgba(236,228,212,0)'); q.addColorStop(1, 'rgba(236,228,212,.24)'); g.fillStyle = q; g.fillRect(0, 0, W, W); });
const signTex = () => card(512, 160, (g, W, H) => { g.fillStyle = '#d8c25a'; g.fillRect(0, 0, W, H); g.strokeStyle = '#1d1b1a'; g.lineWidth = 10; g.strokeRect(8, 8, W - 16, H - 16); g.fillStyle = '#1d1b1a'; g.textAlign = 'center'; g.font = 'bold 54px Arial'; g.fillText('HIGH VOLTAGE', W / 2, 78); g.font = 'bold 30px Arial'; g.fillText('RADAR LAB 4  ·  KEEP CLEAR', W / 2, 126); });

export async function build(ctx, o = {}) {
  const { painted, flat } = await import('/gw/look/paint.js'), { lookState } = await import('./gw_look.js'), { LOOKS } = await import('/gw/look/looks.js');
  const og = o.origin || [0, 0, 0], group = new THREE.Group(); group.position.set(...og); group.name = 'gw_radarlab'; ctx.scene.add(group);
  const at = (x, y, z) => [og[0] + x, og[1] + y, og[2] + z], { x0, x1, z0, z1, H, bench: BT, dado } = DIM, B = batcher(), P = (name, q) => painted(THREE, { name, ...q }), F = (name, c, q) => flat(THREE, c, { name, ...q });
  // ── paint: every large surface toned (sat .6-.8, val .74-.85), drawn wear, metres per repeat ──
  const CREAM = [226, 214, 184], GREY = [98, 126, 150];
  const wallUp = P('wall_up', { base: CREAM, sat: .78, val: .82, tile: 3.1, seed: 3, stains: 6, runs: 9, cracks: 9, chips: [[26, [176, 172, 158]]] });
  const wallLo = P('wall_lo', { base: GREY, sat: .85, val: .76, tile: 2.9, seed: 4, scuffs: 110, rust: 6, cracks: 5, chips: [[60, [178, 172, 156]], [18, [206, 190, 140], 4, 12]] });
  const ceil = P('ceiling', { base: [200, 194, 176], sat: .8, val: .84, tile: 4, seed: 5, stains: 7, cracks: 10 });
  const floor = P('floor', { base: [132, 104, 84], sat: .6, val: .78, tile: 2.4, seed: 6, rough: .7, coats: 14, scuffs: 150, stains: 8, grid: { rows: 12, cols: 2, jitter: .09, joint: .3, lip: .08, width: 6 } });
  const top = P('bench_top', { base: [92, 76, 66], sat: .6, val: .82, tile: 2.2, seed: 7, rough: .55, scuffs: 160, stains: 6, chips: [[40, [150, 120, 92], 3, 10]] });
  const frame = P('bench_frame', { base: [118, 134, 122], sat: .7, val: .78, tile: 2, seed: 8, rough: .5, coats: 10, scuffs: 60, rust: 8, chips: [[50, [70, 66, 62], 3, 10]] });
  const crinkle = P('rack_black', { base: [50, 50, 56], sat: .8, val: .9, tile: 1.8, seed: 9, rough: .62, coats: 12, coat: [.9, 1.12, 1.0], scuffs: 70, chips: [[36, [150, 150, 146], 2, 7]] });
  const panel = P('panel_grey', { base: [150, 156, 150], sat: .7, val: .8, tile: 1.6, seed: 10, rough: .5, coats: 10, scuffs: 50, chips: [[24, [84, 84, 84], 2, 7]] });
  const steelW = P('window_steel', { base: [70, 86, 78], sat: .7, val: .8, tile: 2, seed: 11, rough: .5, coats: 8, rust: 14, chips: [[30, [140, 92, 60], 2, 8]] });
  const crate = P('crate', { base: [170, 146, 110], sat: .55, val: .8, tile: 1.4, seed: 12, rough: .8, coats: 8, scuffs: 60, grid: { rows: 7, cols: 1, jitter: .08, joint: .34, lip: .06 } });
  const door = P('door', { base: [96, 118, 124], sat: .66, val: .74, tile: 2.4, seed: 13, scuffs: 70, chips: [[40, [176, 170, 150]]], runs: 4 });
  const iron = P('iron', { base: [50, 52, 58], sat: .8, val: .9, tile: 1.5, seed: 21, rough: .5, metal: .4, coats: 10, coat: [.86, 1.14, 1.0], scuffs: 50, rust: 5 }), black = F('bakelite', [30, 28, 32], { rough: .35 });
  const copper = P('copper', { base: [196, 112, 66], sat: .85, val: .9, tile: 1.2, seed: 22, rough: .34, metal: .9, coats: 20, coat: [.84, 1.08, .93], stains: 7, scuffs: 30 });
  const brass = P('brass', { base: [204, 162, 84], sat: .8, val: .9, tile: 1.1, seed: 23, rough: .36, metal: .85, coats: 16, coat: [.86, 1.07, .94], stains: 5, scuffs: 30 }), nickel = F('nickel', [196, 200, 204], { rough: .25, metal: 1 });
  // the magnet: machine enamel over a stack of steel plates (the joints of the plates show through the paint). The one red thing in the room is the fire bucket
  const red = P('magnet_enamel', { base: [58, 104, 118], sat: .75, val: .8, tile: .9, seed: 24, rough: .42, coats: 12, scuffs: 50, chips: [[30, [128, 130, 126], 2, 7]], grid: { rows: 26, cols: 1, joint: .14, lip: .09, width: 3 } });
  const batten = P('crate_batten', { base: [150, 124, 92], sat: .55, val: .72, tile: 1.2, seed: 14, rough: .8, coats: 6, scuffs: 50 }), radiator = P('radiator', { base: [206, 198, 176], sat: .75, val: .8, tile: 1.4, seed: 15, rough: .45, coats: 8, rust: 10, chips: [[30, [96, 92, 88], 2, 7]] });
  const blind = P('blackout_blind', { base: [58, 74, 62], sat: .6, val: .7, tile: 1.6, seed: 16, rough: .9, coats: 10, stains: 4, grid: { rows: 14, cols: 1, joint: .1, lip: .05, width: 3 } });
  // a crate is boards, corner battens and rails, not a box
  const crateBox = (w, h, d, x, y, z, ry = 0) => { B.at(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z)); B.box(crate, w, h, d, 0, 0, 0, .008);
    for (const sz of [-1, 1]) { for (const sx of [-1, 1]) B.box(batten, .06, h, .018, sx * (w / 2 - .03), 0, sz * (d / 2 + .007), .003); for (const sy of [-1, 1]) B.box(batten, w - .12, .05, .016, 0, sy * (h / 2 - .025), sz * (d / 2 + .006), .003); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box(batten, .018, h, .06, sx * (w / 2 + .007), 0, sz * (d / 2 - .03), .003); B.at(null); };
  const white = F('enamel_white', [232, 228, 216], { val: .92, rough: .4 }), green = F('enamel_green', [52, 92, 76], { sat: .75, val: .8, rough: .4 }), paper = F('paper', [236, 228, 206], { val: .9, rough: .85 });
  const cloth = F('cloth', [150, 136, 110], { sat: .7, val: .8, rough: .9 }), rubber = F('cable', [34, 32, 34], { rough: .6 }), cream = F('instr_cream', [214, 204, 176], { sat: .8, val: .86, rough: .45 });
  const bookC = [[120, 60, 48], [58, 84, 100], [92, 104, 70], [150, 124, 80], [70, 64, 78]].map((c, i) => F('book' + i, c, { sat: .7, val: .8, rough: .8 }));
  const glow = (r, g, b) => { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b) }); m.name = 'glow'; return m; };
  const pane = new THREE.MeshBasicMaterial({ map: glassTex(), transparent: true, depthWrite: false }), bulb = glow(7, 5, 2.2), tubeGlow = glow(3.2, 1.5, .45), screen = new THREE.MeshBasicMaterial({ map: scopeTex(), color: new THREE.Color(1.7, 1.7, 1.7) });
  const cyl = (r0, r1, h, n = 20) => new THREE.CylinderGeometry(r0, r1, h, n), paneGeo = new THREE.PlaneGeometry((DIM.x1 - DIM.x0) * 0 + 1.7 / 3 - .05, 2.4 / 4 - .05), extra = new THREE.Group(); group.add(extra);
  const plane = (tex, w, h, x, y, z, ry = 0, mat = null) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat || new THREE.MeshStandardMaterial({ map: tex, roughness: .8 })); m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true; extra.add(m); return m; };

  // ── shell ──
  const Wd = x1 - x0, Dp = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  B.box(floor, Wd + .4, .2, Dp + .4, cx, -.1, cz); B.box(ceil, Wd + .4, .2, Dp + .4, cx, H + .1, cz);
  const wall = (len, x, z, ry) => { B.box(wallLo, len, dado, .2, x, dado / 2, z, 0, ry); B.box(wallUp, len, H - dado, .2, x, (H + dado) / 2, z, 0, ry); B.box(iron, len, .05, .03, x + (ry ? (x < 0 ? .115 : -.115) : 0), dado, z + (ry ? 0 : (z < 0 ? .115 : -.115)), 0, ry); B.box(wallLo, len, .16, .04, x + (ry ? (x < 0 ? .12 : -.12) : 0), .08, z + (ry ? 0 : (z < 0 ? .12 : -.12)), .01, ry); };
  wall(Wd, cx, z0 - .1, 0); wall(Wd, cx, z1 + .1, 0); wall(Dp, x1 + .1, cz, Math.PI / 2);
  // the window wall: three tall steel windows, real openings with glazing bars (their shadows are the stripes in the room)
  const WIN = [-1.75, .45, 2.65], ww = 1.7, wy0 = 1.0, wy1 = 3.4, xw = x0 - .1;
  B.box(wallLo, Dp, wy0, .2, xw, wy0 / 2, cz, 0, Math.PI / 2); B.box(wallUp, Dp, H - wy1, .2, xw, (H + wy1) / 2, cz, 0, Math.PI / 2); B.box(iron, Dp, .05, .03, xw + .115, dado, cz, 0, Math.PI / 2);
  { let a = z0; for (const wz of [...WIN, 99]) { const b = wz === 99 ? z1 : wz - ww / 2; if (b > a) B.box(wallUp, b - a, wy1 - wy0, .2, xw, (wy0 + wy1) / 2, (a + b) / 2, 0, Math.PI / 2); a = wz + ww / 2; } }
  for (const wz of WIN) { B.box(steelW, .26, .06, ww + .12, x0 + .03, wy0 - .03, wz, .01);   // sill
    for (const dz of [-ww / 2, ww / 2]) B.box(steelW, .08, wy1 - wy0, .07, xw + .02, (wy0 + wy1) / 2, wz + dz); for (const y of [wy0, wy1]) B.box(steelW, .08, .07, ww, xw + .02, y, wz);
    for (let i = 1; i < 3; i++) B.box(steelW, .05, wy1 - wy0, .045, xw + .02, (wy0 + wy1) / 2, wz - ww / 2 + i * ww / 3); for (let j = 1; j < 4; j++) B.box(steelW, .05, .045, ww, xw + .02, wy0 + j * (wy1 - wy0) / 4, wz);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { const g = new THREE.Mesh(paneGeo, pane); g.position.set(xw + .02, wy0 + (j + .5) * (wy1 - wy0) / 4, wz - ww / 2 + (i + .5) * ww / 3); g.rotation.y = Math.PI / 2; extra.add(g); }
    const drop = [.42, .2, .56][WIN.indexOf(wz)]; B.add(iron, cyl(.035, .035, ww + .06, 12), x0 + .06, wy1 + .02, wz, Math.PI / 2, 0, 0); B.box(blind, .012, drop, ww - .04, x0 + .06, wy1 - drop / 2, wz); B.box(batten, .03, .03, ww - .02, x0 + .06, wy1 - drop, wz, .004);   // wartime blackout blinds, rolled up to three heights
    B.box(wallUp, .3, .07, ww + .2, xw - .12, wy0 - .035, wz, .01); }
  for (let i = 0; i < 16; i++) B.box(radiator, .11, .62, .042, x0 + .13, .43, WIN[1] - .45 + i * .06, .018); B.add(iron, G.tube([[x0 + .13, .12, WIN[1] - .5], [x0 + .13, .12, WIN[0] + .2], [x0 + .13, 0, WIN[0] + .2]], .02, 8), 0, 0, 0);
  { // ── the yard outside: a low brick wing opposite (in its own shade, the sun is behind it), a boiler chimney, a shed roof, the radar mast, far roofs, the evening sky ──
    const yard = new THREE.Group(), Y = batcher(), yx = x0 - 14, y0 = -1; yard.name = 'yard'; group.add(yard);
    const brick = P('brick', { base: [150, 98, 82], sat: .6, val: .78, tile: 3, seed: 31, rough: .85, coats: 30, coat: [.9, 1.06, .96], stains: 10, runs: 12, grid: { rows: 40, cols: 12, jitter: .1, joint: .22, lip: .05, width: 3 } });
    const setts = P('setts', { base: [140, 136, 128], sat: .6, val: .8, tile: 3, seed: 32, rough: .8, coats: 20, stains: 8, grid: { rows: 24, cols: 16, jitter: .08, joint: .25, lip: .06, width: 4 } });
    const slate = F('slate', [78, 84, 98], { rough: .6 }), dusk = F('yard_glass', [52, 62, 78], { rough: .2 }), stone = F('lintel', [196, 186, 164], { val: .85, rough: .8 });
    Y.box(setts, 70, .2, 90, x0 - 35, y0 - .1, 0);
    Y.box(brick, 8, 3.4, 26, yx - 4, y0 + 1.7, -9); Y.box(slate, 8.5, .3, 26.5, yx - 4, y0 + 3.55, -9); Y.box(stone, .3, .25, 26.2, yx + .05, y0 + 3.3, -9);   // one storey: the windows of the lab look over it into the sky
    for (let f = 0; f < 1; f++) for (let i = 0; i < 9; i++) { const z = -20.4 + i * 2.85, y = y0 + 1.9 + f * 2.7; Y.box(dusk, .08, 1.7, 1.3, yx + .02, y, z); Y.box(stone, .16, .16, 1.6, yx + .06, y + .95, z); Y.box(stone, .2, .1, 1.5, yx + .08, y - .9, z);
      Y.box(stone, .1, 1.7, .05, yx + .05, y, z); Y.box(stone, .1, .05, 1.3, yx + .05, y, z); }
    for (let i = 0; i < 4; i++) { const z = 5.5 + i * 3.2; Y.box(brick, 9, 3.6, 3.2, yx - 10, y0 + 1.8, z); const r = new THREE.BoxGeometry(9.2, .12, 3.6); Y.add(slate, r, yx - 10, y0 + 4.3, z, .5, 0, 0); Y.box(dusk, 9, 1.2, .08, yx - 10, y0 + 4.2, z - 1.55); }   // saw-tooth shed
    Y.add(brick, cyl(.8, 1.15, 20, 20), yx - 9, y0 + 10, 2.2); Y.add(stone, cyl(.92, .92, .5, 20), yx - 9, y0 + 19.6, 2.2);
    { const mx = x0 - 8.5, mz = 3.4, top = 7.6; for (const a of [0, 1, 2, 3]) { const c = Math.cos(a * Math.PI / 2 + .78), q = Math.sin(a * Math.PI / 2 + .78); Y.add(iron, G.tube([[mx + c * 1.1, y0, mz + q * 1.1], [mx + c * .3, y0 + top, mz + q * .3]], .045, 6), 0, 0, 0);
        for (let k = 0; k < 5; k++) { const u0 = k / 5, u1 = (k + 1) / 5, r0 = 1.1 - .8 * u0, r1 = 1.1 - .8 * u1, c2 = Math.cos((a + 1) * Math.PI / 2 + .78), q2 = Math.sin((a + 1) * Math.PI / 2 + .78);
          Y.add(iron, G.tube([[mx + c * r0, y0 + top * u0, mz + q * r0], [mx + c2 * r1, y0 + top * u1, mz + q2 * r1]], .025, 5), 0, 0, 0); Y.add(iron, G.tube([[mx + c * r1, y0 + top * u1, mz + q * r1], [mx + c2 * r1, y0 + top * u1, mz + q2 * r1]], .025, 5), 0, 0, 0); } }
      const pr = []; for (let i = 0; i <= 10; i++) { const r = .95 * i / 10; pr.push([r + .001, .5 * (r / .95) ** 2]); } const dish = G.lathe(pr, 28); dish.rotateX(Math.PI / 2 - .3); dish.rotateY(1.9); Y.add(panel, dish, mx, y0 + top + .5, mz); }
    Y.build(yard, { cast: false, receive: false });
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(160, 70), new THREE.MeshBasicMaterial({ map: skyTex(), color: new THREE.Color(1.75, 1.75, 1.75) })); sky.position.set(x0 - 60, 30, 0); sky.rotation.y = Math.PI / 2; yard.add(sky);
    const roofs = new THREE.Mesh(new THREE.PlaneGeometry(130, 15), new THREE.MeshBasicMaterial({ map: roofsTex(), alphaTest: .5, color: new THREE.Color(.95, .95, 1.0) })); roofs.position.set(x0 - 46, 5.5, 0); roofs.rotation.y = Math.PI / 2; yard.add(roofs); }
  // ceiling: two beams, a duct, conduit; pipes along the back wall
  for (const z of [-1.2, 1.6]) B.box(ceil, Wd, .28, .22, cx, H - .14, z, .015); B.box(panel, .5, .34, Dp - .6, 2.9, H - .46, cz, .02);
  for (const [y, r, m] of [[2.95, .045, copper], [3.1, .03, iron], [2.78, .022, iron]]) { B.add(m, G.tube([[x0 + .2, y, z0 + .1 + r], [x1 - .3, y, z0 + .1 + r]], r, 10), 0, 0, 0); for (let x = x0 + .8; x < x1; x += 1.7) B.box(iron, .05, r * 2 + .05, r + .06, x, y, z0 + .07 + r); }

  // ── the test bench in the middle of the room: the magnetron rig, the scope, meters. He stands behind it and faces the room ──
  const bx = 0, bz = -.45, bw = 2.5, bd = .95;
  B.box(top, bw, .06, bd, bx, BT - .03, bz, .012); B.box(frame, bw - .1, .1, bd - .1, bx, BT - .11, bz); B.box(frame, bw - .2, .04, bd - .2, bx, .22, bz);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box(frame, .07, BT - .1, .07, bx + sx * (bw / 2 - .1), (BT - .1) / 2, bz + sz * (bd / 2 - .1), .008);
  for (const [x, w, h] of [[-.8, .5, .3], [-.2, .36, .42], [.55, .6, .26]]) crateBox(w, h, .5, bx + x, .24 + h / 2, bz);   // stores under the bench
  // the rig: a red horseshoe magnet over a finned copper anode block, glass seals, a brass waveguide that ends in a horn pointing at the lens side of the bench
  const rx = bx - .42, rz = bz - .08, ry0 = BT;
  B.box(iron, .5, .03, .42, rx, ry0 + .015, rz, .006); for (const s of [-1, 1]) { B.box(red, .1, .34, .26, rx + s * .17, ry0 + .2, rz, .02); B.box(nickel, .035, .16, .2, rx + s * .1, ry0 + .2, rz, .008); } B.box(red, .44, .1, .26, rx, ry0 + .42, rz, .025);
  for (const s of [-1, 1]) for (const q of [-1, 1]) B.add(nickel, cyl(.009, .009, .01, 6), rx + s * .17, ry0 + .42 + q * .025, rz + .133, Math.PI / 2, 0, 0); B.box(brass, .05, .03, .004, rx + .17, ry0 + .3, rz + .131, .001);   // bolt heads, the maker's plate
  B.add(copper, cyl(.07, .07, .15, 24), rx, ry0 + .2, rz, Math.PI / 2, 0, 0); for (let i = -3; i <= 3; i++) B.add(copper, cyl(.1, .1, .008, 24), rx, ry0 + .2, rz + i * .02, Math.PI / 2, 0, 0);
  for (const s of [-1, 1]) B.add(nickel, cyl(.022, .03, .07, 12), rx, ry0 + .2, rz + s * .11, Math.PI / 2, 0, 0);
  B.box(brass, .06, .035, .5, rx, ry0 + .2, rz + .36, .004); B.box(brass, .1, .07, .02, rx, ry0 + .2, rz + .12, .004);   // waveguide toward +z
  { const horn = new THREE.CylinderGeometry(.11, .04, .16, 4, 1, true); horn.rotateY(Math.PI / 4); B.add(brass, horn, rx, ry0 + .2, rz + .68, Math.PI / 2, 0, 0); }
  for (const z of [.2, .5]) B.box(iron, .03, .19, .03, rx, ry0 + .095, rz + z);
  // scope, power unit with dials and tubes, a meter box, a gooseneck lamp, a notebook, a mug, coiled cable
  const dials = [], dial = (x, y, z, s, seed, redZone) => { const m = plane(dialTex(seed, redZone), s, s, x, y, z); dials.push(m); B.add(black, cyl(s * .56, s * .56, .012, 24), x, y, z - .008, Math.PI / 2, 0, 0); };
  const sx = bx + .78, sz = bz - .12; B.box(crinkle, .42, .36, .5, sx, BT + .18, sz, .02); for (let i = 0; i < 6; i++) B.box(black, .006, .012, .3, sx - .212, BT + .12 + i * .03, sz); for (const q of [-1, 1]) for (const r of [-1, 1]) B.add(nickel, cyl(.008, .008, .006, 8), sx + q * .185, BT + .18 + r * .155, sz + .252, Math.PI / 2, 0, 0); B.add(nickel, cyl(.125, .125, .03, 28), sx - .06, BT + .2, sz + .255, Math.PI / 2, 0, 0);
  const scr = new THREE.Mesh(new THREE.CircleGeometry(.112, 32), screen); scr.position.set(...[sx - .06, BT + .2, sz + .272]); extra.add(scr); for (let i = 0; i < 4; i++) B.add(black, cyl(.018, .02, .02, 12), sx + .13, BT + .08 + i * .075, sz + .26, Math.PI / 2, 0, 0);
  const px = bx + .2, pz = bz - .24; B.box(panel, .44, .3, .3, px, BT + .15, pz, .012); for (let i = 0; i < 5; i++) B.box(black, .3, .006, .012, px, BT + .301, pz + .06 + i * .02); B.add(nickel, G.tube([[px - .2, BT + .22, pz + .16], [px - .2, BT + .22, pz + .19], [px - .2, BT + .1, pz + .19], [px - .2, BT + .1, pz + .16]], .006, 6), 0, 0, 0); dial(px - .1, BT + .19, pz + .158, .13, 5, true); dial(px + .1, BT + .19, pz + .158, .13, 9, false);
  for (let i = 0; i < 3; i++) B.add(black, cyl(.016, .018, .02, 12), px - .14 + i * .14, BT + .06, pz + .16, Math.PI / 2, 0, 0);
  const tubes = []; for (let i = 0; i < 3; i++) { const tx = px - .12 + i * .12, tz = pz - .02; B.add(black, cyl(.026, .03, .03, 12), tx, BT + .315, tz); const t = new THREE.Mesh(cyl(.02, .022, .1, 12), tubeGlow); t.position.set(tx, BT + .38, tz); extra.add(t); tubes.push(t); B.add(nickel, cyl(.006, .006, .03, 6), tx, BT + .445, tz); }
  B.add(rubber, G.tube([[px - .2, BT + .1, pz + .05], [px - .32, BT + .02, pz + .2], [rx + .2, BT + .03, rz + .1], [rx + .12, BT + .12, rz]], .012, 8), 0, 0, 0);
  B.add(rubber, G.tube([[sx - .2, BT + .1, sz], [sx - .3, BT + .02, sz + .2], [px + .2, BT + .02, pz + .22], [px + .2, BT + .1, pz + .1]], .01, 8), 0, 0, 0);
  B.add(rubber, new THREE.TorusGeometry(.11, .014, 8, 24), bx - 1.0, BT + .016, bz + .2, Math.PI / 2, 0, 0); B.add(rubber, new THREE.TorusGeometry(.095, .014, 8, 24), bx - 1.0, BT + .042, bz + .2, Math.PI / 2, 0, 0);
  B.box(paper, .24, .012, .32, bx + .45, BT + .006, bz + .28, 0, .2); B.box(bookC[1], .2, .03, .28, bx - .95, BT + .015, bz - .25, .004, -.3); B.add(white, cyl(.04, .035, .09, 16), bx + 1.08, BT + .045, bz + .3);
  const lampAt = (x, z, yaw) => { B.add(iron, cyl(.08, .09, .025, 20), x, BT + .012, z); B.add(iron, G.tube([[x, BT + .02, z], [x, BT + .3, z], [x + .1 * Math.cos(yaw), BT + .46, z + .1 * Math.sin(yaw)], [x + .24 * Math.cos(yaw), BT + .44, z + .24 * Math.sin(yaw)]], .011, 8), 0, 0, 0);
    const sh = new THREE.CylinderGeometry(.035, .1, .13, 20, 1, true); B.add(green, sh, x + .27 * Math.cos(yaw), BT + .4, z + .27 * Math.sin(yaw), 0, 0, 0); const b = new THREE.Mesh(new THREE.SphereGeometry(.03, 12, 8), bulb); b.position.set(x + .27 * Math.cos(yaw), BT + .38, z + .27 * Math.sin(yaw)); extra.add(b); return b.position.clone(); };
  const deskLamp = lampAt(bx + 1.02, bz - .28, Math.PI * .8);

  // ── the back wall: a long bench with rack units, shelves with stores, the magnetron drawing, the clock ──
  const kz = z0 + .42; B.box(top, 5.4, .06, .8, -.6, BT - .03, kz, .012); B.box(frame, 5.3, .1, .7, -.6, BT - .11, kz); for (let x = -3.2; x <= 2.0; x += 1.3) for (const dz of [-.3, .3]) B.box(frame, .07, BT - .1, .07, x, (BT - .1) / 2, kz + dz, .008);
  const R = rnd(41); for (let i = 0; i < 4; i++) { const x = -2.75 + i * 1.02, h = .5 + .2 * (i % 2), m = i % 2 ? panel : crinkle; B.box(m, .86, h, .5, x, BT + h / 2, kz - .08, .015);
    for (let k = 0; k < 2; k++) dial(x - .2 + k * .4, BT + h - .17, kz + .178, .17, 20 + i * 3 + k, k === 0); for (let k = 0; k < 5; k++) B.add(black, cyl(.02, .022, .022, 12), x - .32 + k * .16, BT + .1, kz + .18, Math.PI / 2, 0, 0);
    for (let k = 0; k < 3; k++) B.add(nickel, cyl(.007, .007, .05, 6), x - .16 + k * .16, BT + .22, kz + .185, Math.PI / 2.6, 0, 0); }
  for (const y of [1.9, 2.4]) { B.box(top, 3.2, .035, .3, -1.7, y, z0 + .16, .006); for (const x of [-3.2, -1.7, -.2]) B.box(iron, .03, .2, .26, x, y - .1, z0 + .15);
    let x = -3.2; while (x < -.3) { const k = R(), w = .06 + .12 * R(), h = .16 + .2 * R(); if (k < .45) B.box(bookC[Math.floor(R() * 5)], w * .6, h + .06, .2, x + w / 2, y + .02 + (h + .06) / 2, z0 + .16, .004); else if (k < .75) B.box(crate, w + .1, h * .8, .22, x + w / 2 + .05, y + .02 + h * .4, z0 + .16, .006); else B.add(k < .88 ? copper : cream, cyl(w * .5, w * .5, h, 16), x + w / 2, y + .02 + h / 2, z0 + .16); x += w + .05 + .1 * R(); } }
  plane(planTex(), 1.5, 1.12, .7, 2.2, z0 + .012); B.box(top, 1.58, 1.2, .02, .7, 2.2, z0 + .005, .004);
  B.add(black, cyl(.2, .2, .04, 32), 2.3, 2.75, z0 + .03, Math.PI / 2, 0, 0); plane(dialTex(77), .37, .37, 2.3, 2.75, z0 + .055); plane(calTex(), .34, .43, 1.9, 1.72, z0 + .012);
  // tall rack cabinets at the right end of the back wall, the door in the right wall with its sign, a parabolic dish on a tripod, a stool, a fire bucket
  for (let i = 0; i < 2; i++) { const x = 3.0 + i * .86; B.box(crinkle, .8, 2.05, .6, x, 1.025, z0 + .32, .02); for (let j = 0; j < 4; j++) { B.box(j % 2 ? panel : cream, .7, .4, .02, x, .32 + j * .47, z0 + .625, .006); dial(x - .18, .36 + j * .47, z0 + .64, .15, 50 + i * 7 + j, j === 1); for (let k = 0; k < 3; k++) B.add(black, cyl(.018, .02, .02, 12), x + .05 + k * .11, .3 + j * .47, z0 + .64, Math.PI / 2, 0, 0); } }
  B.box(door, .06, 2.1, 1.0, x1 - .02, 1.05, 1.3, .01); B.box(steelW, .1, 2.2, .08, x1 - .03, 1.1, .76); B.box(steelW, .1, 2.2, .08, x1 - .03, 1.1, 1.84); B.box(steelW, .1, .08, 1.16, x1 - .03, 2.2, 1.3); B.add(brass, cyl(.025, .025, .09, 12), x1 - .09, 1.02, .92, 0, 0, Math.PI / 2);
  plane(signTex(), .9, .28, x1 - .005, 2.5, 1.3, -Math.PI / 2);
  { const dx = -2.7, dz = 2.9, pr = []; for (let i = 0; i <= 10; i++) { const r = .52 * i / 10; pr.push([r + .001, .28 * (r / .52) ** 2]); } const dish = G.lathe(pr, 36); dish.rotateX(Math.PI / 2 - .25); dish.rotateY(2.2); B.add(panel, dish, dx, 1.5, dz);
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + .4; B.add(iron, G.tube([[dx, 1.4, dz], [dx + .5 * Math.cos(a), 0, dz + .5 * Math.sin(a)]], .018, 8), 0, 0, 0); } B.add(iron, cyl(.03, .03, .2, 10), dx, 1.42, dz); }
  B.add(frame, cyl(.17, .17, .04, 20), 1.75, .62, .55); for (let i = 0; i < 3; i++) { const a = i * 2.094; B.add(iron, G.tube([[1.75, .6, .55], [1.75 + .2 * Math.cos(a), 0, .55 + .2 * Math.sin(a)]], .013, 6), 0, 0, 0); }
  B.add(F('bucket_red', [186, 54, 44], { sat: .85, val: .85, rough: .5 }), new THREE.CylinderGeometry(.15, .11, .28, 20, 1, true), x1 - .35, .14, 2.6); crateBox(.7, .5, .5, -2.9, .25, -1.6, .2); crateBox(.5, .36, .4, -2.95, .68, -1.65, -.1); crateBox(.6, .44, .5, 3.6, .22, 3.1, -.3);
  // two enamel shades hang from the ceiling
  const lamps = [deskLamp]; for (const [x, z] of [[-.2, -1.9], [2.2, .9]]) { B.add(iron, cyl(.008, .008, .7, 6), x, H - .35, z); const sh = new THREE.CylinderGeometry(.05, .24, .16, 24, 1, true); B.add(green, sh, x, H - .76, z); const b = new THREE.Mesh(new THREE.SphereGeometry(.045, 12, 8), bulb); b.position.set(x, H - .8, z); extra.add(b); lamps.push(b.position.clone()); }
  const meshes = B.build(group); for (const m of meshes) if (/^(wall|ceiling|floor)/.test(m.name)) m.material.side = THREE.FrontSide;
  extra.traverse(m => { if (m.isMesh) m.castShadow = false; });

  // ── light: the low sun through the windows is the one shadow light; lamps, the scope and the floor's bounce are small local lights ──
  const STATE = 'gw_radarlab', sun = new THREE.Vector3(-.76, .375, .532).normalize();   // 22 degrees up, raking toward the back wall: stripes on the bench, on the man behind it and on the racks
  await lookState(ctx, STATE, LOOKS.workshop_evening, { base: 'kitchen', sun, shadow: { half: 8, cx: og[0], cz: og[2], near: 92, far: 128, bias: -.0005, normalBias: .012 } });
  const K = LOOKS.workshop_evening, pl = (p, col, I, dist) => { const l = new THREE.PointLight(new THREE.Color(...col), I, dist, 2); l.position.copy(p); group.add(l); return l; };
  // lamps throw a pool downward (a shade is open only below): warm islands on the bench, the floor and the lower wall give the room shape without any line
  const lampL = lamps.map((p, i) => { const l = new THREE.SpotLight(new THREE.Color(1.0, .66, .36), i ? 12 : 1.0, i ? 6.5 : 2, i ? 1.05 : .9, .9, 2); l.position.copy(p); l.target.position.set(p.x, 0, p.z); group.add(l, l.target); return l; });
  const scope = pl(new THREE.Vector3(sx - .06, BT + .2, sz + .5), [.35, 1.0, .55], .16, 1.6);
  // bounce: where the sun lies on the floor and on the bench it sends the surface's colour back up (strength = key x albedo x lit area / pi)
  // sky light through the windows: the blue evening outside enters as a soft cool light at each opening
  const portal = WIN.map(wz => pl(new THREE.Vector3(x0 + .5, 2.3, wz), K.sky, 2.4, 8));
  const bounce = [[[-1.3, 1.1, .4], [.46, .36, .29], K.keyI * .2], [[-.9, 1.3, -1.8], [.46, .36, .29], K.keyI * .12], [[.1, 1.7, -.4], [.40, .34, .30], K.keyI * .1]].map(([p, c, I]) => pl(new THREE.Vector3(...p), [K.key[0] * c[0] * 2, K.key[1] * c[1] * 2, K.key[2] * c[2] * 2], I, 7));
  const beams = WIN.map(wz => { const q = [[wz - ww / 2, wy0], [wz + ww / 2, wy0], [wz + ww / 2, wy1], [wz - ww / 2, wy1]].map(([z, y]) => new THREE.Vector3(...at(x0, y, z)));
    const b = lightBeam(ctx, { quad: q, travel: sun.clone().negate(), len: 9, col: [1, .78, .52], k: o.beam ?? .05, soft: .3, fade: .6 }); ctx.scene.add(b.mesh); return b; });
  return { group, at, DIM, STATE, lamps, lampL, scope, bounce, portal, beams, dials, tubes, state() { ctx.setState(STATE, false, true); },
    spots: { stand: at(bx + .1, 0, bz - .82), horn: at(rx, BT + .2, rz + .86), rig: at(rx, BT + .22, rz), bench: BT, door: at(x1 - .5, 0, 1.3) },
    cams: { wide: [...at(3.1, 1.55, 3.3), ...at(-.4, 1.3, -1.0), 54], bench: [...at(1.1, 1.38, 1.7), ...at(-.1, 1.12, -.6), 44], rig: [...at(.35, 1.2, .75), ...at(-.4, 1.1, -.5), 38], back: [...at(3.6, 1.7, -.2), ...at(-3.4, 1.5, .2), 56] } };
}

export async function demo(ctx) {
  const S = await build(ctx), Q = ctx.Q; S.state(); const V = ['wide', 'bench', 'rig', 'back'], pin = Q.get('view');
  return { dur: V.length, update(t) { const c = S.cams[pin || V[Math.min(V.length - 1, Math.floor(t))]]; ctx.setCam(c.slice(0, 3), c.slice(3, 6), c[6]); ctx.setFocus(new THREE.Vector3(...c.slice(3, 6)), { range: 3, max: 3 }); } };
}
