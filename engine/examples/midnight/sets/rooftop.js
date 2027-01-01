// The rooftop restaurant terrace "Belvedere", matched to refs/A01_rooftop.jpg. Metres, floor at y = 0, the open side (city) lies towards -Z, the restaurant wall stands at x = 2.
// Three kinds of light: the city, sky and moon never change; the candles never change (they only breathe); every ELECTRIC lamp follows one dimmer, `level`.
//   const roof = await rooftop(ctx);  roof.tick(t, level, { seen })   level 0-1 = electric light, seen 0-1 = what the motion sensor's lamp shows (1 green, 0 red)
//   roof.tint(puppet, level, warmth)  colours a puppet with the light of the moment     roof.seat, roof.table, roof.sensor = places for actors, cameras and eyes
import * as T from 'three';
import { G } from '../kit/mat.js';
import { additive } from '../kit/light.js';
import { lookState } from './gw_look.js';
import { practical, canvasMap, seeded, halo, batchStill, contact, timber } from '../kit/practicals.js';
import { city } from './city.js';

const PI = Math.PI, TAU = 2 * PI, V = (x, y, z) => new T.Vector3(x, y, z), C = c => new T.Color(c);

export async function rooftop(ctx) {
  const rnd = seeded(77), room = new T.Group(); room.name = 'Belvedere terrace'; ctx.scene.add(room);
  if (ctx.defaultDome) ctx.defaultDome.visible = false;

  // ── dusk: a cool key from the open sky behind the railing on the right, pink bounce from below ──
  const look = { key: [.66, .76, 1], keyI: 1.02, sky: [.46, .60, 1], ground: [.50, .38, .50], air: 1.02, haze: { color: [.40, .40, .62], density: .0085, max: .56 }, expo: 1.36, bloom: .3, vig: .24, ao: [.85, .5],
    puppet: { key: [1, .97, .94], amb: [.77, .78, .95] }, ink: { width: 1.06, silK: .69, creaseK: .15, back: .16 }, night: 1, label: 'Blue hour on the terrace' };
  const sun = V(.34, 1.12, -.86).normalize(), shadow = { half: 4.2, cx: 0, cz: 0, dist: 14, near: 4, far: 25, bias: -.00022, normalBias: .011 };
  await lookState(ctx, 'terrace', look, { base: 'studio', sun, shadow }); ctx.setState('terrace'); ctx.setShadow(shadow);
  const town = city(ctx, room), still = new T.Group(); room.add(still);

  // ── materials ──
  const cache = new Map();
  const mat = (color, roughness = .62, metalness = 0, o = {}) => { if (color.isMaterial) return color; const k = [color, roughness, metalness, JSON.stringify(o)].join(); if (!cache.has(k)) cache.set(k, new T.MeshStandardMaterial({ color, roughness, metalness, ...o })); return cache.get(k); };
  const iron = mat('#2a2b38', .42, .35), brass = mat('#e6a950', .27, .55), brassDark = mat('#a86f34', .38, .5), stone = mat('#a9a3a8', .9), stoneDark = mat('#8b8793', .92);
  const cloth = mat('#f1e7d8', .93, 0, { side: T.DoubleSide }), china = mat('#f7f2ea', .28), steel = mat('#dfe3ea', .24, .55), wine = mat('#5a1022', .2), wax = mat('#f6ead0', .6, 0, { emissive: '#ff9c3c', emissiveIntensity: .22 });
  const clear = ctx.keepAlpha(new T.MeshStandardMaterial({ color: '#dfeaff', roughness: .05, metalness: 0, opacity: .2, side: T.DoubleSide, depthWrite: false })), rim = mat('#ffffff', .1, .1, { emissive: '#8796b8', emissiveIntensity: .25 });
  const petalM = mat('#b3142f', .62, 0, { side: T.DoubleSide }), petalL = mat('#d42c46', .6, 0, { side: T.DoubleSide }), leafM = mat('#3f6b45', .7, 0, { side: T.DoubleSide }), leafD = mat('#2c5040', .75, 0, { side: T.DoubleSide });
  // the electric things share these three: their brightness is the dimmer
  const bulbM = new T.MeshStandardMaterial({ color: '#d7deee', roughness: .16, emissive: '#ffb95c', emissiveIntensity: 1 }), opalM = new T.MeshStandardMaterial({ color: '#ffe3b4', roughness: .35, emissive: '#ffb04e', emissiveIntensity: 1 }), glowM = new T.MeshStandardMaterial({ roughness: .5, color: '#8c97b4', emissive: '#ffffff', emissiveIntensity: 1 });

  const add = (g, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, cast = true) => { const o = new T.Mesh(geo, mat(m)); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = cast; o.receiveShadow = true; g.add(o); return o; };
  const cube = new T.BoxGeometry(), ball = new T.SphereGeometry(1, 20, 14);
  const box = (g, m, x, y, z, w, h, d, bev = 0, ry = 0) => { if (bev) return add(g, G.rbox(w, h, d, bev, 2), m, x, y, z, 0, ry); const o = add(g, cube, m, x, y, z, 0, ry); o.scale.set(w, h, d); return o; };
  const orb = (g, m, x, y, z, r, h = r, d = r) => { const o = add(g, ball, m, x, y, z); o.scale.set(r, h, d); return o; };
  const rod = (g, m, x, y, z, r, h, r2 = r, seg = 18) => add(g, new T.CylinderGeometry(r2, r, h, seg), m, x, y, z);
  const lathe = (g, m, p, x, y, z, seg = 36) => add(g, G.lathe(p, seg), m, x, y, z), tube = (g, m, pts, r, seg = 8) => add(g, G.tube(pts, r, seg), m);

  // ── floor: painted planks on the diagonal, blue-grey paint worn to the wood ──
  const floorPaint = gloss => (c, w, h) => { const r = seeded(19), n = 16, ph = h / n;
    for (let j = 0; j < n; j++) { const y = j * ph, off = r() * w;
      for (let k = -1; k < 3; k++) { const x0 = off + k * w * .5 - w * .5, W = w * .5, tone = r(); c.save(); c.beginPath(); c.rect(x0, y, W, ph); c.clip();
        c.fillStyle = gloss ? '#b8b8b8' : ['#6d7a92', '#75829a', '#667389', '#7c869b', '#707a94'][Math.floor(tone * 5)]; c.fillRect(x0, y, W, ph);
        for (let i = 0; i < 46; i++) { const yy = y + r() * ph, x = x0 + r() * W, L = 60 + r() * 420; c.globalAlpha = .06 + r() * .13; c.strokeStyle = gloss ? (r() > .5 ? '#fff' : '#555') : (r() > .45 ? '#a3adc0' : '#3c4660'); c.lineWidth = .8 + r() * 2.4; c.beginPath(); c.moveTo(x, yy); c.bezierCurveTo(x + L * .3, yy + r() * 5 - 2, x + L * .7, yy - r() * 4 + 2, x + L, yy + r() * 2); c.stroke(); }
        for (let i = 0; i < 5; i++) { const ex = r() > .5 ? x0 + r() * 50 : x0 + r() * W, ey = r() > .5 ? y + ph * r() * .2 : y + ph * (1 - r() * .2), L = 40 + r() * 210; c.globalAlpha = .3 + r() * .4; c.fillStyle = gloss ? '#f2f2f2' : ['#8d6a52', '#9a7357', '#7b5a4b'][Math.floor(r() * 3)];
          c.beginPath(); c.moveTo(ex, ey); for (let q = 0; q <= 8; q++) c.lineTo(ex + L * q / 8, ey + (r() - .5) * 11); for (let q = 8; q >= 0; q--) c.lineTo(ex + L * q / 8, ey + 3 + r() * 9); c.fill(); }
        c.globalAlpha = 1; c.fillStyle = gloss ? '#fff' : '#2a2c42'; c.fillRect(x0, y + ph - 5, W, 5); c.fillRect(x0, y, 5, ph);
        if (!gloss) { c.fillStyle = 'rgba(205,216,235,.3)'; c.fillRect(x0, y + 1, W, 2.5); c.fillStyle = '#3a3b4c'; for (const [a, b] of [[22, .25], [22, .72], [W - 20, .25], [W - 20, .72]]) { c.beginPath(); c.arc(x0 + a, y + ph * b, 4, 0, 7); c.fill(); } }
        c.restore(); } } };
  const wrap = (t, r) => { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(r, r); t.anisotropy = 16; return t; };
  const floorM = new T.MeshStandardMaterial({ name: 'painted planks', map: wrap(canvasMap(2048, 2048, floorPaint(false)), 1 / 2.4), roughnessMap: wrap(canvasMap(1024, 1024, floorPaint(true), false), 1 / 2.4), roughness: .72 });
  { const g = new T.PlaneGeometry(11, 9), p = g.attributes.position, u = g.attributes.uv, a = .62;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); u.setXY(i, x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)); }
    const f = add(room, g, floorM, 0, 0, 2.4, -PI / 2); f.castShadow = false; f.name = 'floor'; }

  // ── edge of the terrace: stone kerb, iron railing with a brass hand rail, brass balls on the posts ──
  const RZ = -1.95, LX = -2.7;
  box(still, stone, -.2, .05, RZ, 6.4, .14, .34, .02); box(still, stoneDark, -.2, -.35, RZ - .05, 6.4, .7, .3); box(still, stone, LX, .05, 1.2, .34, .14, 6.3, .02);
  const scroll = (x, y, z, side) => { const pts = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * TAU * 1.15, r = .058 * (1 - i / 22), q = Math.cos(a) * r - .03; pts.push(side ? [x, y + Math.sin(a) * r, z + q] : [x + q, y + Math.sin(a) * r, z]); } tube(still, iron, pts, .0062, 5); };
  const rail = (a, b, fixed, side) => { const L = b - a, mid = (a + b) / 2, P = (u, y, m, w, h, d, bev) => side ? box(still, m, fixed, y, u, d, h, w, bev) : box(still, m, u, y, fixed, w, h, d, bev);
    P(mid, 1.06, brass, L, .045, .075, .018); P(mid, 1.02, iron, L, .03, .045); P(mid, .86, iron, L, .018, .022); P(mid, .2, iron, L, .022, .028);
    for (let i = 0, n = Math.round(L / .125); i <= n; i++) { const u = a + L * i / n; if (side) rod(still, iron, fixed, .61, u, .0085, .82, .0085, 8); else rod(still, iron, u, .61, fixed, .0085, .82, .0085, 8);
      if (i % 2) orb(still, brass, side ? fixed : u, .53, side ? u : fixed, .017, .024);
      if (i < n && i % 2 === 0) { const c = u + L / n; if (side) scroll(fixed, .94, c, true); else scroll(c, .94, fixed); } } };
  const newel = (x, z) => { box(still, iron, x, .6, z, .085, 1.12, .085, .012); box(still, iron, x, .17, z, .13, .1, .13, .016); box(still, brass, x, 1.14, z, .13, .035, .13, .01); lathe(still, brass, [[.02, 0], [.045, .02], [.022, .045], [.03, .06], [.062, .1], [.066, .125], [.05, .165], [.012, .186], [0, .188]], x, 1.155, z, 24); };
  rail(LX, -.42, RZ, false); rail(-.42, 1.28, RZ, false); rail(RZ, 4.2, LX, true); newel(LX, RZ); newel(-.42, RZ); newel(1.28, RZ); newel(LX, .9);

  // ── the restaurant wall on the right: warm plaster, stone quoins, French windows with the dining room behind them (electric) ──
  const plaster = new T.MeshStandardMaterial({ name: 'plaster', roughness: .95, map: wrap(canvasMap(1024, 1024, (c, w, h) => { const r = seeded(8); c.fillStyle = '#cfae8b'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { c.globalAlpha = .03 + r() * .06; c.fillStyle = ['#f3dcb8', '#8f6d5e', '#b98e70', '#e7c39a'][Math.floor(r() * 4)]; c.beginPath(); c.ellipse(r() * w, r() * h, 8 + r() * 80, 5 + r() * 24, r() * 3, 0, 7); c.fill(); }
    c.globalAlpha = .3; c.strokeStyle = '#7e5c50'; c.lineWidth = 1.4; for (let i = 0; i < 9; i++) { let x = r() * w, y = r() * h; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 9; k++) c.lineTo(x += (r() - .5) * 40, y += r() * 34); c.stroke(); } }), 1 / 2.2) });
  const wallPanel = (w, h, x, y, z, ry) => { const g = new T.PlaneGeometry(w, h), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w, u.getY(i) * h); return add(still, g, plaster, x, y, z, 0, ry); };
  wallPanel(.95, 7, 1.82, 3.5, RZ + .12, 0); box(still, stoneDark, 1.82, 3.5, RZ - .03, .94, 7, .28); wallPanel(6.4, 7, 2.05, 3.5, 1.3, -PI / 2);
  for (let i = 0; i < 18; i++) box(still, stone, 1.35 + (i % 2 ? .05 : .085), .22 + i * .39, RZ, i % 2 ? .2 : .27, .37, .29, .02);
  box(still, stone, 1.82, .13, RZ + .14, 1, .26, .06, .01); box(still, stone, 2.02, .13, 1.3, .08, .26, 6.4, .01); box(still, stone, 1.85, 3.5, RZ + .13, 1.15, .13, .2, .03); box(still, stone, 1.98, 3.5, 1.3, .22, .13, 6.4, .03);
  glowM.emissiveMap = canvasMap(512, 1024, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#c9772f'); g.addColorStop(.35, '#ffbd62'); g.addColorStop(1, '#8d4423'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    const q = c.createRadialGradient(w * .5, h * .27, 8, w * .5, h * .27, 250); q.addColorStop(0, '#fff3c9'); q.addColorStop(1, '#ffcf7a00'); c.fillStyle = q; c.fillRect(0, 0, w, h);
    c.fillStyle = '#5a2c22'; for (const [x, y] of [[90, 700], [260, 720], [430, 690]]) { c.beginPath(); c.ellipse(x, y, 62, 20, 0, 0, 7); c.fill(); c.fillRect(x - 5, y, 10, 190); c.fillRect(x - 70, y - 70, 14, 250); }
    c.fillStyle = '#7b3422'; c.fillRect(0, 0, 74, h); c.fillRect(w - 74, 0, 74, h); });
  glowM.color.set('#39415c');
  for (const z of [-.15, 2.45]) { for (const s of [-1, 1]) box(still, stone, 2.0, 1.42, z + s * .68, .16, 2.75, .14, .02); box(still, stone, 1.98, 2.86, z, .22, .18, 1.6, .03); add(still, new T.PlaneGeometry(1.24, 2.6), glowM, 2.02, 1.4, z, 0, -PI / 2, 0, false);
    for (const dz of [-.62, -.02, .02, .62]) box(still, iron, 1.985, 1.4, z + dz, .05, 2.64, .04); for (const y of [.14, .62, 1.22, 1.82, 2.66]) box(still, iron, 1.988, y, z, .04, y === .62 ? .05 : .026, 1.26); for (const s of [-1, 1]) orb(still, brass, 1.94, 1.1, z + s * .07, .02); }

  // ── the lamp post: two arms, two six-sided opal lanterns; the motion sensor sits on it ──
  const PX = -1.02, PZ = -1.42, lamps = []; { const g = still;
    lathe(g, iron, [[.17, 0], [.17, .05], [.13, .07], [.12, .2], [.085, .25], [.095, .3], [.062, .36], [.046, .5], [.042, 1.3], [.058, 1.34], [.058, 1.4], [.038, 1.44], [.032, 2.5], [.055, 2.53], [.055, 2.6], [.03, 2.64], [.024, 2.95], [.05, 2.98], [.03, 3.03], [.012, 3.16], [0, 3.2]], PX, 0, PZ, 24);
    for (const y of [.3, 1.37, 2.565]) add(g, new T.TorusGeometry(y === .3 ? .096 : .058, .0075, 8, 28), brass, PX, y, PZ, PI / 2); orb(g, brass, PX, 3.2, PZ, .026);
    for (const s of [-1, 1]) { const X = PX + s * .4; tube(g, iron, [[PX, 2.56, PZ], [PX + s * .12, 2.74, PZ], [PX + s * .29, 2.83, PZ], [X, 2.77, PZ], [X, 2.71, PZ]], .0135);
      const cu = []; for (let i = 0; i <= 20; i++) { const a = -PI / 2 + i / 20 * TAU * 1.3, r = .07 * (1 - i / 26); cu.push([PX + s * (.15 + Math.cos(a) * r), 2.64 + Math.sin(a) * r, PZ]); } tube(g, iron, cu, .0085, 6);
      const hex = (p, m, y) => add(g, new T.LatheGeometry(p.map(q => new T.Vector2(...q)), 6), m, X, y, PZ);
      hex([[0, .19], [.03, .17], [.05, .12], [.155, .02], [.16, 0], [0, 0]].reverse(), iron, 2.52); hex([[.072, 0], [.128, .3], [.128, .302]], opalM, 2.215).castShadow = false; hex([[0, -.05], [.022, -.045], [.034, -.015], [.085, 0], [.085, .016], [0, .016]], iron, 2.2); orb(g, brass, X, 2.145, PZ, .016); orb(g, brass, X, 2.72, PZ, .017);
      for (let k = 0; k < 6; k++) { const a = k / 6 * TAU, p1 = V(X + .076 * Math.sin(a), 2.215, PZ + .076 * Math.cos(a)), p2 = V(X + .134 * Math.sin(a), 2.52, PZ + .134 * Math.cos(a)); add(g, new T.TubeGeometry(new T.LineCurve3(p1, p2), 1, .0068, 6), iron); }
      lamps.push(X); } contact(room, [PX, .004, PZ], .75, .6, .6); }

  // ── the motion sensor: a cheap grey plastic box on the beautiful lamp post ──
  const SY = 1.94, sensor = new T.Group(); sensor.position.set(PX + .02, SY, PZ + .075); sensor.rotation.y = .32; room.add(sensor);
  const plastic = mat('#cfd2d6', .5), plasticD = mat('#878c96', .55); box(sensor, plasticD, 0, 0, -.018, .07, .07, .05); box(sensor, plastic, 0, 0, .028, .125, .165, .062, .016); lathe(sensor, plasticD, [[.047, 0], [.047, .006], [.04, .01], [0, .01]], 0, .022, .058, 28).rotation.x = PI / 2;
  add(sensor, new T.SphereGeometry(.036, 24, 14, 0, TAU, 0, PI / 2), mat('#f3efe6', .18), 0, .022, .064, PI / 2);
  for (let i = -2; i <= 2; i++) { const r = Math.sqrt(.0367 ** 2 - (i * .0125) ** 2); add(sensor, new T.TorusGeometry(r, .0009, 4, 28, PI), '#8b919b', i * .0125, .022, .064, 0, -PI / 2, 0).rotation.set(0, PI / 2, PI / 2, 'YXZ'); }
  const ledM = new T.MeshBasicMaterial({ color: '#57ff7a' }), led = add(sensor, new T.SphereGeometry(.0065, 12, 8), ledM, .042, -.038, .0605), ledGlow = halo(sensor, [.042, -.038, .068], '#57ff7a', .09, .55); led.castShadow = false;
  add(sensor, new T.PlaneGeometry(.084, .03), new T.MeshStandardMaterial({ roughness: .7, map: canvasMap(420, 150, (c, w, h) => { c.fillStyle = '#2f7d4f'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '800 66px Arial'; c.fillText('ECO MODE', w / 2, 70); c.font = '700 33px Arial'; c.fillText('NO MOTION = NO LIGHT', w / 2, 122); }) }), -.012, -.058, .0605).castShadow = false;
  tube(still, iron, [[PX - .03, SY - .05, PZ + .04], [PX - .055, SY - .2, PZ + .05], [PX - .045, SY - .42, PZ + .03]], .006, 6);

  // ── wall lamps ──
  const sconce = (x, y, z, ry) => { const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = ry; still.add(g); lathe(g, brass, [[.07, 0], [.07, .012], [.045, .022], [0, .024]], 0, 0, 0, 28).rotation.x = PI / 2; tube(g, brass, [[0, 0, .02], [0, -.06, .09], [0, -.04, .16], [0, .02, .165]], .011);
    lathe(g, brass, [[0, 0], [.03, .004], [.05, .02], [.052, .034]], 0, .015, .165, 28); lathe(g, opalM, [[.046, 0], [.068, .05], [.07, .1], [.05, .155], [.034, .18]], 0, .035, .165, 32).castShadow = false; };
  sconce(1.72, 2.02, RZ + .13, 0); sconce(2.03, 2.02, 1.12, -PI / 2);

  // ── string lights: sagging cables with sockets and round bulbs ──
  const bulbs = [], cable = (a, b, sag, n) => { const at = u => V(...a).lerp(V(...b), u).add(V(0, -4 * sag * u * (1 - u), 0)), pts = []; for (let i = 0; i <= 24; i++) pts.push(at(i / 24).toArray()); tube(still, iron, pts, .0065, 5);
    for (let i = 0; i < n; i++) { const p = at((i + .5) / n); rod(still, iron, p.x, p.y - .032, p.z, .0165, .052, .0165, 10); bulbs.push(V(p.x, p.y - .098, p.z)); } };
  cable([PX, 2.98, PZ], [2.0, 3.36, .6], .34, 10); cable([LX, 3.15, -.4], [1.5, 3.3, RZ + .15], .5, 13); cable([PX, 2.98, PZ], [LX, 3.1, 1.9], .24, 8); cable([LX, 3.1, 1.9], [2.0, 3.4, 1.7], .46, 14);
  for (const z of [-.4, 1.9]) { rod(still, iron, LX, 1.6, z, .022, 3.2); orb(still, brass, LX, 3.22, z, .032); }
  { const m = new T.InstancedMesh(new T.SphereGeometry(.043, 16, 12), bulbM, bulbs.length); bulbs.forEach((p, i) => m.setMatrixAt(i, new T.Matrix4().makeTranslation(p.x, p.y, p.z))); m.frustumCulled = false; m.name = 'bulbs'; room.add(m); }
  const bulbGlow = bulbs.map(p => halo(room, p.toArray(), '#ffab4a', .46, .42));

  // ── roses and leaves (instanced) ──
  const roseGeo = (() => { const L = [], petal = (r, h, open, a, y) => { const g = new T.SphereGeometry(r, 9, 7, PI / 2 - 1.05, 2.1, .55, 1.5); g.scale(1, h, 1); g.rotateX(open); g.rotateY(a); g.translate(0, y, 0); L.push(g); };
    for (let i = 0; i < 3; i++) petal(.3, 1.5, 0, i * TAU / 3, .14); for (let i = 0; i < 4; i++) petal(.5, 1.12, .12, i * TAU / 4 + .5, .06); for (let i = 0; i < 5; i++) petal(.72, .86, .26, i * TAU / 5 + .2, -.04); for (let i = 0; i < 5; i++) petal(.92, .62, .42, i * TAU / 5 + .85, -.1); return G.merge(L); })();
  const leafGeo = (() => { const g = new T.PlaneGeometry(1, 1.9, 4, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = p.getY(i) / 1.9 + .5, u = p.getX(i) * 2, w = Math.max(.02, Math.sin(PI * Math.min(1, v * .98 + .01))) ** .75 * (1 - .25 * v); p.setXYZ(i, u * .5 * w, v * 1.9, -.5 * v * v + .22 * Math.abs(u) * w); } g.computeVertexNormals(); return g; })();
  const flora = { rose: [], roseL: [], leaf: [], leafD: [] }, Qn = (x, y, z) => new T.Quaternion().setFromEuler(new T.Euler(x, y, z, 'YXZ')), put = (list, p, q, s) => list.push([V(...p), q, s]);
  const bush = (x, y, z, r, h, n, nLeaf, rs = .048) => {
    for (let i = 0; i < nLeaf; i++) { const a = rnd() * TAU, e = rnd(), q = Math.sqrt(1 - (e * 2 - 1) ** 2) * r * (.55 + .5 * rnd()); put(rnd() > .45 ? flora.leaf : flora.leafD, [x + q * Math.cos(a), y + e * h, z + q * Math.sin(a)], Qn(.35 + rnd() * 1.1, PI / 2 - a + (rnd() - .5) * 1.4, (rnd() - .5) * .9), .036 + rnd() * .022); }
    for (let i = 0; i < n; i++) { const a = i * 2.399 + rnd() * .5, e = .3 + .72 * ((i * .618 + .2) % 1), q = Math.sqrt(Math.max(.05, 1 - (e * 1.5 - .7) ** 2)) * r * .98; put(rnd() > .4 ? flora.rose : flora.roseL, [x + q * Math.cos(a), y + e * h, z + q * Math.sin(a)], Qn(.35 + .5 * rnd(), PI / 2 - a, 0), rs * (.85 + rnd() * .4)); } };
  const pot = (x, z, s, col, band) => { lathe(still, col, [[0, 0], [.15, 0], [.16, .02], [.2, .16], [.235, .3], [.24, .34], [.262, .35], [.265, .4], [.235, .405], [.225, .37], [0, .36]].map(([a, b]) => [a * s, b * s]), x, 0, z, 40); add(still, new T.TorusGeometry(.222 * s, .009 * s, 8, 44), band, x, .25 * s, z, PI / 2); contact(room, [x, .004, z], .95 * s, .8 * s, .62); };
  const glazeT = mat('#2f7377', .24, .05), glazeB = mat('#35558c', .24, .05), terra = mat('#b5674a', .78);
  pot(-1.52, .72, 1.05, glazeT, brassDark); bush(-1.52, .42, .72, .36, .55, 15, 190, .058);
  pot(-2.25, -1.5, 1.1, terra, terra); bush(-2.25, .44, -1.5, .36, .95, 9, 190, .05);
  pot(.98, -1.6, .8, glazeB, brassDark); bush(.98, .32, -1.6, .25, .62, 9, 130, .046);
  pot(1.74, -1.42, .8, terra, terra); bush(1.74, .32, -1.42, .22, .7, 7, 130, .046);
  // climbing roses on the pier
  for (let i = 0; i < 150; i++) { const u = i / 150, x = 1.44 + .1 * Math.sin(u * 13) + (rnd() - .5) * .22, y = .3 + u * 3.1; put(rnd() > .5 ? flora.leaf : flora.leafD, [x, y, RZ + .17 + rnd() * .06], Qn(rnd() * .8, (rnd() - .5) * 1.6, (rnd() - .5) * 2.2), .04 + rnd() * .024); if (i % 11 === 4) put(rnd() > .5 ? flora.rose : flora.roseL, [x, y, RZ + .24], Qn(1.2, 0, 0), .048); }
  tube(still, '#5b4436', Array.from({ length: 10 }, (_, i) => [1.44 + .1 * Math.sin(i / 9 * 13), .05 + i / 9 * 3.3, RZ + .16]), .011, 6);

  // ── the dinner table ──
  const TB = { x: .2, z: -.98, r: .46, h: .75 }, tableG = new T.Group(); tableG.position.set(TB.x, 0, TB.z); room.add(tableG); const tStill = new T.Group(); tableG.add(tStill);
  const NA = 96, NV = 13, clothG = new T.PlaneGeometry(1, 1, NA, NV), clothMesh = new T.Mesh(clothG, cloth); clothMesh.castShadow = clothMesh.receiveShadow = true; clothMesh.frustumCulled = false; clothMesh.name = 'cloth'; tableG.add(clothMesh);
  const drape = t => { const p = clothG.attributes.position;
    for (let j = 0; j <= NV; j++) for (let i = 0; i <= NA; i++) { const a = (i % NA) / NA * TAU, v = j / NV, d = Math.max(0, v - .12) / .88, fold = Math.cos(a * 9 + .6 * Math.sin(a * 2)) * .5 + Math.cos(a * 5 + 1.3) * .3;
      const sway = .012 * d * d * Math.sin(t * 1.15 + a * 2) + .007 * d * d * Math.sin(t * 2.1 + a * 5), top = v < .12, r = top ? TB.r * (.965 + .035 * Math.sin(v / .12 * PI / 2)) : TB.r + .02 * d + .11 * d * d + fold * .085 * Math.pow(d, .8) + sway;
      p.setXYZ(j * (NA + 1) + i, r * Math.cos(a), top ? TB.h - .012 * (v / .12) ** 2 : TB.h - .012 - d * (.71 + .012 * fold), -r * Math.sin(a)); }
    p.needsUpdate = true; clothG.computeVertexNormals(); }; drape(0);
  rod(tStill, cloth, 0, TB.h - .006, 0, TB.r * .97, .012, TB.r * .97, 64); add(tStill, new T.TorusGeometry(TB.r * .9, .0022, 5, 72), brass, 0, TB.h + .001, 0, PI / 2).castShadow = false; contact(room, [TB.x, .005, TB.z], 1.75, 1.5, .62);
  const glassP = [[0, 0], [.034, .002], [.034, .006], [.006, .012], [.005, .085], [.012, .098], [.033, .125], [.04, .16], [.036, .205], [.0345, .205]], napkin = mat('#b9293f', .9, 0, { side: T.DoubleSide });
  const place = a => { const g = new T.Group(); g.rotation.y = a; tStill.add(g); const z = .285, y = TB.h + .002;
    lathe(g, china, [[0, 0], [.07, 0], [.115, .012], [.117, .015], [.075, .007], [0, .006]], 0, y, z, 44); lathe(g, china, [[0, 0], [.05, 0], [.083, .011], [.084, .014], [.054, .007], [0, .006]], 0, y + .012, z, 40); add(g, new T.TorusGeometry(.112, .0016, 5, 48), brass, 0, y + .015, z, PI / 2).castShadow = false;
    const fan = new T.Group(); fan.position.set(0, y + .021, z); g.add(fan); for (let i = 0; i < 7; i++) { const q = new T.PlaneGeometry(.034, .12); q.translate(0, .06, 0); add(fan, q, napkin, 0, 0, 0, -.15, i % 2 ? .5 : -.5, (i - 3) * .27); } add(fan, new T.TorusGeometry(.014, .004, 8, 20), brass, 0, .012, 0, PI / 2);
    const bar = (x, w, L) => box(g, steel, x, y + .003, z, w, .004, L, .0015); bar(-.148, .008, .15); bar(-.166, .008, .13); bar(.148, .009, .16); bar(.167, .007, .14); for (const x of [-.148, -.166]) box(g, steel, x, y + .003, z - .07, .019, .004, .04, .0015); orb(g, steel, .167, y + .005, z - .078, .012, .004, .02);
    for (const [x, zz, s, f] of [[.125, .13, 1, 1], [.062, .105, .82, 0]]) { const w = new T.Group(); w.position.set(x, y, zz); w.scale.setScalar(s); g.add(w); const gl = add(w, G.lathe(glassP, 32), clear); gl.castShadow = false; gl.renderOrder = 2;
      add(w, new T.TorusGeometry(.0353, .0012, 5, 32), rim, 0, .205, 0, PI / 2).castShadow = false; add(w, new T.CylinderGeometry(.0042, .0042, .08, 8), rim, 0, .05, 0).castShadow = false; if (f) lathe(w, wine, [[0, .1], [.013, .1], [.032, .126], [.0385, .156], [0, .156]], 0, 0, 0, 28); } };
  place(.35); place(PI - .6);
  // vase with roses, hurricane lamp, votives: the candles are real
  lathe(tStill, mat('#e9eef5', .2, 0, { emissive: '#3b4a6b', emissiveIntensity: .12 }), [[0, 0], [.04, 0], [.052, .03], [.05, .07], [.03, .12], [.034, .145], [.03, .15], [0, .14]], -.07, TB.h, -.06, 32); bush(TB.x - .07, TB.h + .15, TB.z - .06, .125, .18, 13, 46, .04);
  const flames = [], candle = (g, x, y, z, r, h, wx = x, wz = z, power = 0, glow = .5) => { rod(g, wax, x, y + h / 2, z, r, h, r * .96, 20); rod(g, '#2a1a18', x, y + h + .006, z, .0016, .014, .0016, 6); flames.push({ p: V(wx, y + h + .012, wz), s: .7 + r * 9, power, glow, seed: flames.length * 1.7 + .3 }); };
  { const x = .16, z = .1, y = TB.h; lathe(tStill, brass, [[0, 0], [.066, 0], [.068, .008], [.05, .014], [0, .014]], x, y, z, 32); candle(tStill, x, y + .014, z, .022, .1, TB.x + x, TB.z + z, 1, .62);
    const gl = add(tStill, G.lathe([[.05, 0], [.058, .05], [.056, .12], [.043, .2], [.047, .23]], 36), clear, x, y + .014, z); gl.castShadow = false; gl.renderOrder = 2; add(tStill, new T.TorusGeometry(.047, .0014, 5, 36), rim, x, y + .244, z, PI / 2).castShadow = false; }
  for (const [x, z] of [[-.2, .17], [.27, -.17]]) { const y = TB.h; candle(tStill, x, y + .008, z, .02, .03, TB.x + x, TB.z + z, 0, .42); const gl = add(tStill, G.lathe([[0, 0], [.027, 0], [.034, .03], [.036, .065]], 28), clear, x, y, z); gl.castShadow = false; gl.renderOrder = 2; add(tStill, new T.TorusGeometry(.036, .0016, 5, 28), brass, x, y + .065, z, PI / 2).castShadow = false; }
  // a second table near the camera on the right: depth for the wide shots
  const T2 = [1.5, 1.95]; { const c2 = tStill.clone(); c2.position.set(T2[0], 0, T2[1]); c2.rotation.y = 1.1; still.add(c2); const m = new T.Mesh(clothG.clone(), cloth); m.position.set(T2[0], 0, T2[1]); m.castShadow = m.receiveShadow = true; still.add(m); contact(room, [T2[0], .005, T2[1]], 1.75, 1.5, .62);
    const r2 = (x, z) => [T2[0] + x * Math.cos(1.1) + z * Math.sin(1.1), T2[1] - x * Math.sin(1.1) + z * Math.cos(1.1)]; for (const f of flames.slice()) { const [x, z] = r2(f.p.x - TB.x, f.p.z - TB.z); flames.push({ ...f, p: V(x, f.p.y, z), power: 0, seed: f.seed + 4.1 }); } const [bx, bz] = r2(-.07, -.06); bush(bx, TB.h + .15, bz, .125, .18, 11, 40, .04); }
  // pillar candles along the railing and on the floor, each group with its own small pool
  const floorLight = (x, z, hs, power) => { hs.forEach(([dx, dz, r, h], i) => candle(still, x + dx, 0, z + dz, r, h, x + dx, z + dz, i ? 0 : power, .5)); const q = contact(room, [x, .007, z + .1], 1.5, 1.15, .34); q.material = additive(new T.MeshBasicMaterial({ map: q.material.map, color: '#ff8a34', opacity: .4 })); q.renderOrder = 1; contact(room, [x, .005, z], .4, .3, .55); return q; };
  const pools = [floorLight(-.1, -1.66, [[0, 0, .042, .3], [.11, .05, .036, .2], [-.1, .06, .034, .13]], 1), floorLight(-1.78, -.35, [[0, 0, .042, .24], [.1, .07, .036, .15]], 1), floorLight(1.5, -.95, [[0, 0, .042, .27], [-.1, .06, .036, .17]], 1), floorLight(-2.3, 1.5, [[0, 0, .042, .24], [.1, -.06, .034, .15]], 0)];

  // ── two bentwood chairs: hers, and the one he left ──
  const walnut = timber({ base: '#5d3324', seed: 31, rough: .4, grain: .7 }), cushion = mat('#8e2237', .85);
  const chair = (x, z, yaw) => { const g = new T.Group(); g.position.set(x, -.15, z); g.rotation.y = -yaw; still.add(g); /* low seat: the puppets' legs are .56 m; the floor is y .15 in here */ lathe(g, walnut, [[0, 0], [.2, 0], [.21, .012], [.208, .03], [.19, .036], [0, .03]], 0, .415, 0, 40); lathe(g, cushion, [[0, 0], [.18, 0], [.186, .014], [.16, .034], [0, .04]], 0, .442, 0, 36);
    for (const [a, b] of [[.14, .13], [.14, -.13], [-.13, .13], [-.13, -.13]]) tube(g, walnut, [[a, .42, b], [a * 1.12, .29, b * 1.12], [a * 1.32, .15, b * 1.32]], .0125); add(g, new T.TorusGeometry(.172, .008, 8, 36), walnut, 0, .28, 0, PI / 2);
    tube(g, walnut, [[-.15, .42, .165], [-.2, .68, .185], [-.235, .86, .15], [-.25, .95, 0], [-.235, .86, -.15], [-.2, .68, -.185], [-.15, .42, -.165]], .0135, 10); tube(g, walnut, [[-.17, .43, .085], [-.205, .64, .1], [-.228, .79, .07], [-.234, .83, 0], [-.228, .79, -.07], [-.205, .64, -.1], [-.17, .43, -.085]], .0095, 8); contact(room, [x, .0045, z], .85, .75, .55); };
  const SEAT = { x: .7, z: -.06, yaw: 2.62, y: .33 }; chair(SEAT.x, SEAT.z, SEAT.yaw); chair(-.52, -1.36, .35);

  // ── petals: a loose path to the spot where he kneels, and a few on the wind ──
  const petalG = (() => { const g = new T.CircleGeometry(1, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setXYZ(i, x * .78, y, .35 * x * x + .22 * y * y * Math.sign(y)); } g.computeVertexNormals(); return g; })();
  const groundP = { a: [], b: [] }; for (let i = 0; i < 92; i++) { const u = rnd(), x = -2 + 3.4 * u + (rnd() - .5) * .5, z = 1.35 - 1.75 * u + (rnd() - .5) * (1.1 + u); put(rnd() > .45 ? groundP.a : groundP.b, [x, .008, z], Qn(-PI / 2 + (rnd() - .5) * .3, rnd() * TAU, 0), .017 + rnd() * .012); }
  const M4 = new T.Matrix4(), inst = (geo, m, list, cast = true) => { const o = new T.InstancedMesh(geo, m, list.length); list.forEach(([p, q, s], i) => o.setMatrixAt(i, M4.compose(p, q, V(s, s, s)))); o.castShadow = cast; o.receiveShadow = true; o.frustumCulled = false; room.add(o); return o; };
  inst(petalG, petalM, groundP.a, false); inst(petalG, petalL, groundP.b, false); const leaves = [[flora.leaf, leafM], [flora.leafD, leafD]].map(([l, m]) => [l, inst(leafGeo, m, l)]); inst(roseGeo, petalM, flora.rose); inst(roseGeo, petalL, flora.roseL);
  const drift = inst(petalG, petalL, Array.from({ length: 9 }, () => [V(0, 0, 0), Qn(0, 0, 0), .02]), false), driftSeed = Array.from({ length: 9 }, () => [rnd(), rnd(), rnd(), rnd()]);

  // ── flames: teardrops that lean and breathe ──
  const flameG = G.lathe([[0, 0], [.0052, .004], [.0075, .012], [.0062, .024], [.0028, .038], [0, .048]], 14), flameMesh = new T.InstancedMesh(flameG, new T.MeshBasicMaterial({ color: C('#ffd27a').multiplyScalar(2.1) }), flames.length); flameMesh.frustumCulled = false; room.add(flameMesh);
  for (const f of flames) { f.halo = halo(room, f.p.clone().add(V(0, .018, 0)).toArray(), '#ff9a3c', .2 + .13 * f.s, f.glow); if (f.power) { f.light = new T.PointLight('#ff9440', 1, 2.6, 2); f.light.position.copy(f.p).add(V(0, .07, .05)); room.add(f.light); } }

  // a spark of candle in each wine glass, each with its own flicker
  const glints = []; for (const [a, i] of [[.35, 0], [PI - .6, 1]]) for (const [x, z, s] of [[.125, .13, 1], [.062, .105, .82]]) { const c = Math.cos(a), n = Math.sin(a), gx = x * c + z * n, gz = -x * n + z * c; glints.push(Object.assign(halo(room, [TB.x + gx - .012, TB.h + .002 + .158 * s, TB.z + gz + .036 * s], '#ffcf8a', .05, .5), { seed: 2.7 * i + 5.1 * s })); }

  // ── the electric light itself ──
  const E = [...lamps.map((x, i) => practical(ctx, room, { at: [x, 2.36, PZ], target: [x * .55 - .1 + i * .2, 0, -.1], color: '#ffa850', power: 40, angle: .6, penumbra: .9, reach: 5.5, source: .11, glow: .62, haze: .05, length: 1.5, particles: i ? 26 : 0, seed: 21 + i })),
    practical(ctx, room, { at: [1.72, 2.14, RZ + .3], target: [1.5, 0, -1.2], color: '#ffb061', power: 7, angle: 1.05, penumbra: 1, reach: 3.6, source: .075, glow: .6, haze: 0 }), practical(ctx, room, { at: [1.87, 2.14, 1.12], target: [.9, 0, 1.0], color: '#ffb061', power: 7, angle: 1.05, penumbra: 1, reach: 3.6, source: .075, glow: .6, haze: 0 })];
  const warm = [[.1, 2.75, .75, 13, 7], [1.62, 2.35, RZ + .55, 2.6, 2.6], [1.45, 1.3, -.1, 1.6, 2.4], [PX, 2.5, PZ + .55, 3.4, 2.6]].map(([x, y, z, p, r]) => { const l = new T.PointLight('#ffa652', p, r, 2); l.position.set(x, y, z); l.userData.p = p; room.add(l); return l; });
  still.traverse(o => { if (o.isMesh && o.position.x > 1.3) o.castShadow = false; });   // the house wall would throw a hard edge over the faces
  batchStill(still); batchStill(tStill);

  const raw = Number(ctx.Q.get('practicals') ?? 1), gate = Number.isFinite(raw) ? Math.max(0, raw) : 1;
  const oOff = C('#93a0bd'), oOn = C('#ffe3b4'), green = C('#48ff74'), red = C('#ff3b30');
  const tick = (t, level = 1, { seen = 1 } = {}) => { const k = Math.max(0, level * gate), dark = 1 - Math.min(1, k);   // dark: with the lamps off the candles carry the table
    E.forEach(e => e.update(t, level)); warm.forEach(l => { l.intensity = l.userData.p * k; }); bulbM.emissiveIntensity = 2.9 * k; opalM.emissiveIntensity = 2 * k; opalM.color.copy(oOff).lerp(oOn, Math.min(1, k)); glowM.emissiveIntensity = .95 * k; bulbGlow.forEach(s => { s.material.opacity = .42 * k; s.visible = k > .002; });
    ledM.color.copy(red).lerp(green, seen).multiplyScalar(1.6); ledGlow.material.color.copy(ledM.color); drape(t);
    flames.forEach((f, i) => { const b = 1 + .05 * Math.sin(t * 7.1 + f.seed * 3) + .04 * Math.sin(t * 11.7 + f.seed), lean = .1 * Math.sin(t * 1.3 + f.seed) + .05 * Math.sin(t * 3.7 + f.seed * 2); flameMesh.setMatrixAt(i, M4.compose(f.p, Qn(.4 * lean, 0, lean), V(f.s, f.s * b, f.s))); f.halo.material.opacity = f.glow * (.94 + .06 * b); if (f.light) f.light.intensity = (i ? 1.25 + .5 * dark : .85 + 1.15 * dark) * (.9 + .1 * b); });
    glints.forEach(g => { g.material.opacity = (.34 + .2 * dark) * (.82 + .12 * Math.sin(t * 6.3 + g.seed * 3) + .06 * Math.sin(t * 10.9 + g.seed)); });
    flameMesh.instanceMatrix.needsUpdate = true; pools.forEach((q, i) => { q.material.opacity = .4 + .1 * dark + .02 * Math.sin(t * 2.3 + i * 2); });
    for (const [list, m] of leaves) { list.forEach(([p, q, s], i) => { const a = .05 * Math.sin(t * 1.2 + p.x * 2.1 + p.y * 3) + .03 * Math.sin(t * 2.7 + i); m.setMatrixAt(i, M4.compose(p, q.clone().multiply(Qn(a, 0, a * .6)), V(s, s, s))); }); m.instanceMatrix.needsUpdate = true; }
    driftSeed.forEach(([a, b, c, d], i) => { const L = 9 + 5 * a, u = ((t + b * L) % L) / L, x = -2.4 + 4.6 * d + .9 * u + .16 * Math.sin(t * 1.4 + a * 9), y = 3.1 * (1 - u), z = -1.75 + .95 * c + .12 * Math.sin(t * 1.1 + b * 7), s = .019 * Math.min(1, u * 12, (1 - u) * 14); drift.setMatrixAt(i, M4.compose(V(x, y, z), Qn(t * (.9 + a) + a * 6, t * (.7 + b) + c * 6, t * .5), V(s, s, s))); }); drift.instanceMatrix.needsUpdate = true; };
  // light on the puppets: warm amber from the lamps, or the cool of the dusk with a little candle warmth
  const on = C('#fff0dc'), onS = C('#c9a7a0'), off = C('#93a9dc'), offS = C('#6d7fc0'), candleC = C('#e8b79a');
  const tint = (p, level, warmth = 0, fire = 0, edge = 0) => { const k = Math.min(1, Math.max(0, level * gate)), u = p.mesh.material.uniforms; u.tint.value.copy(off).lerp(candleC, warmth).lerp(on, k); u.shCol.value.copy(offS).lerp(onS, k); const c = flames[0].p; u.fire?.value.set(c.x, c.y + .05, c.z, (1 - k) * fire); if(u.edge)u.edge.value = (1 - k) * edge; };
  return { tick, tint, room, town, seat: SEAT, table: TB, sensor: [PX + .02, SY, PZ + .075], post: [PX, PZ], flames, gate };
}
