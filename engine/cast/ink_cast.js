// cast/ink_cast.js: the channel host GC_HOST (gc_host), the owner's personal character, in the ink style (designed in
// experiments/character-redesign-test, whose refs/ hold the owner's host drawings): a BIG white round head with a heavy ink outline that sits right
// on the shirt (no neck gap), single-line black stick limbs, big mitten hands, small feet, a navy brand T-shirt with GURWO CLIPS (Montserrat,
// loaded below from core/), purple sack trousers, black mitts and boots, a white flame of hair. The other ink roles (town cast) were withdrawn on
// 2026-12-11 on the owner's word and live only in experiments/character-redesign-test/src/cast/ink_cast.js; the classic cast (costumes*.js) is
// the design for everyone else. Needs cast/figure_ink.js (built by tools/make_ink_rig.mjs). Sheet: ?m=cast/ink_demo. Exports: GC_HOST, INK_CAST
// (default), ORDER and the builders at the end of the file.

// the shirt print (label) is drawn in Montserrat, the caption font shipped in core/: load it before the first frame, so no render falls back to
// a system font (top-level await: every importer waits for it)
if (typeof document !== 'undefined' && typeof FontFace !== 'undefined') {
  try { const f = new FontFace('GC Montserrat', `url(${new URL('../core/Montserrat.ttf', import.meta.url)})`, { weight: '100 900' }); document.fonts.add(await f.load()); }
  catch (e) { console.warn('ink_cast: Montserrat did not load, the print falls back to Arial Black', e); }
}

const TAU = Math.PI * 2;
export const INK = '#151418';
// proportions: a big head, a long line neck-and-torso, the trousers from high on the stick to the ground; line limbs, big mitts
export const G_INK = { R: .27, TL: .6, BW: .2, hipW: .045, shW: .012, shDrop: .14, th: .5, sh: .5, ua: .31, fa: .3, ankle: .06, wLimb: .036, wOut: .03, handL: .17, handW: .15, cuffL: .02, bootK: 1.55 };
// the host: a longer upper body (user note, round 3), legs a little shorter so the height stays near the cast's
// round 4: a T-shirt, so the shoulders sit at its edge and the head rises on a short line neck above the collar
// jacket and coat roles: the head sits higher on a short visible line neck (neck 1.25 R), the garment's shoulders just under it
// round 7 (user note: every head sits on its clothes, no gap, no neck): neck .9 R, so the chin overlaps the collar
const COAT = { shW: .15, shDrop: .07, neck: .9, TL: .5 }, G_COAT = { ...G_INK, ...COAT };
// round 6 (user note: his shirt was a box): the same garment rules as the cast (COAT: sloped shoulders, a line neck), his longer torso kept
const G_HOST = { ...G_INK, ...COAT, TL: .68, th: .48, sh: .48, shDrop: .1 };   // the arms leave the shirt just under its shoulder slope
const G_TALL = { ...G_COAT, th: .55, sh: .55 }, G_STOUT = { ...G_COAT, R: .28, BW: .26, shW: .19, bootK: 1.3 }, G_OLD = { ...G_COAT, TL: .5, th: .36, sh: .36, ua: .29, fa: .28, shW: .16, bootK: 1.2 };
// the thin black torso (def.wp: half-width along the body, 0 = hem, 1 = neck)
const STICK = v => .03 * Math.pow(Math.min(1, (1 - v) / .04), .5);   // one ink line (its outline gives the width)
// a garment on the line body: shoulders (sh) at v = n rounding into a neckline (nk) the head covers, widening to hemW at the rounded hem (units of BW × bodyW);
// gather > 0 draws the hem in (puffers, a round belly)
const coat = (sh, hemW, gather = 0, n = .93, nk = .3) => v => { if (v >= n) return nk + (sh - nk) * Math.sqrt(1 - Math.min(1, (v - n) / (1 - n)) ** 2);
  const t = (n - v) / n, e = Math.min(1, Math.max(0, (t - .7) / .3)); return (sh + (hemW - sh) * Math.pow(t, .75)) * (1 - gather * e * e * (3 - 2 * e)) * Math.sqrt(Math.min(1, v / .025)); };
// a fitted T-shirt (half-width, units of BW × bodyW): shoulders sloping down from the line neck, in a little at the waist, out a little at the hem
// round 7 (user note: the head sits on the shirt like the cast's, no neck): the shoulders slope to a wide neckline (nk) that the head covers
const tee = (sh = .72, waist = .6, hemW = .68, nk = .34) => v => { const ss = x => x * x * (3 - 2 * x);
  if (v >= .84) { const u = Math.min(1, (v - .84) / .16); return nk + (sh - nk) * (1 - Math.pow(u, 1.25)); }
  const t = (.84 - v) / .84, w = t < .55 ? sh + (waist - sh) * ss(t / .55) : waist + (hemW - waist) * ss((t - .55) / .45); return w * Math.sqrt(Math.min(1, v / .025)); };
const glove = (col, cuff = col) => ({ col, cuff, flare: .15 }), boot = (col, sole = '#0a090c', lace = null) => ({ col, sole, lace });
const BASE = { G: G_INK, ow: 1.4, how: 1.9, skin: '#ffffff', armCol: INK, legCol: INK, glove: glove(INK), boot: boot(INK), hand: 'open', armA: [.08, .3, -.95], weave: 1 };

// colour helpers
const rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
const dk = (h, k) => `rgb(${rgb(h).map(v => Math.round(v * (1 - k))).join(',')})`, lt = (h, k) => `rgb(${rgb(h).map(v => Math.round(v + (255 - v) * k)).join(',')})`;

// hair and hats: closed silhouettes in head axes (unit R, y toward the crown). Stroked twice as wide, then filled: one heavy outline round the union of the
// parts; a soft top light on the fill. Hair detail (o.detail !== false): darker depth at the roots, strands fanning from the root (in a darker tone, every
// fourth in ink), and a sheen toward the light (upper left). sx shifts the shape against the turn of the head.
const shape = (col, pts, o = {}) => Hd => { if (o.front && Hd.back > .5) return; Hd.frame(cc => { const sx = -Hd.fx * (o.turn ?? .3);
  cc.beginPath(); pts(cc, sx); cc.lineWidth = Hd.wOut * 3 / Hd.R; cc.lineJoin = 'round'; cc.strokeStyle = INK; cc.stroke();
  const g = cc.createLinearGradient(0, 2.4, 0, -.6); g.addColorStop(0, o.hi || col); g.addColorStop(.5, col); g.addColorStop(1, o.lo || col); cc.fillStyle = g; cc.fill();
  if (o.detail === false || col[0] !== '#') return;
  cc.save(); cc.clip(); const [rx, ry] = o.root || [0, .15], X = rx + sx, lw = Hd.wOut / Hd.R * .6;
  const rg = cc.createRadialGradient(X, ry, .9, X, ry, 1.9); rg.addColorStop(0, dk(col, .4)); rg.addColorStop(1, dk(col, 0)); cc.globalAlpha = rgb(col).reduce((a, b) => a + b) > 600 ? .22 : .5; cc.fillStyle = rg; cc.fillRect(-5, -5, 10, 10);
  const n = o.n ?? 20, a0 = o.a0 ?? -.4, a1 = o.a1 ?? Math.PI + .4; cc.lineCap = 'round';
  for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * (i + .5) / n + Math.sin(i * 7.3) * .05, r0 = .85 + .35 * Math.abs(Math.sin(i * 3.1)), r1 = r0 + 1.1 + 1.7 * Math.abs(Math.sin(i * 1.7)), rm = (r0 + r1) / 2;
    const bend = (o.curl ?? .16) * (i % 2 ? 1 : -.7), ink = i % 4 === 1; cc.beginPath(); cc.moveTo(X + Math.cos(a) * r0, ry + Math.sin(a) * r0);
    cc.quadraticCurveTo(X + Math.cos(a + bend) * rm, ry + Math.sin(a + bend) * rm, X + Math.cos(a) * r1, ry + Math.sin(a) * r1);
    cc.globalAlpha = ink ? .5 : .75; cc.strokeStyle = ink ? INK : dk(col, .32); cc.lineWidth = lw * (ink ? .8 : 1.2); cc.stroke(); }
  const sr = o.sheen ?? 1.35; cc.globalAlpha = .65; cc.strokeStyle = lt(col, .55); cc.lineWidth = .12; cc.beginPath(); cc.arc(X, ry, sr, Math.PI * .58, Math.PI * .78); cc.stroke();
  cc.lineWidth = .05; cc.beginPath(); cc.arc(X, ry, sr + .22, Math.PI * .61, Math.PI * .72); cc.stroke(); cc.restore(); }); };
const circ = (cc, x, y, r) => { cc.moveTo(x + r, y); cc.arc(x, y, r, 0, TAU); }, ell = (cc, x, y, rx, ry, a = 0) => { cc.moveTo(x + rx * Math.cos(a), y + rx * Math.sin(a)); cc.ellipse(x, y, rx, ry, a, 0, TAU); };
const zig = (cc, P, x) => P.forEach(([px, py], i) => i ? cc.lineTo(px + x, py) : cc.moveTo(px + x, py));
// detail drawn in head axes, clipped to a path (hat seams, tweed, glints)
const inPath = (Hd, path, fn, front) => { if (front && Hd.back > .5) return; Hd.frame(cc => { const x = -Hd.fx * .3; cc.save(); cc.beginPath(); path(cc, x); cc.clip(); fn(cc, x); cc.restore(); }); };

// the host's flame (refs 2-3): two small jagged licks on the left, one big crescent sweeping up to a point at the upper right; white with a cool shade
export const flame = (col = '#f6f8fc') => shape(col, (cc, x) => { cc.moveTo(-.9 + x * .3, -.3); cc.quadraticCurveTo(-1.55 + x, .05, -2.05 + x, .46); cc.quadraticCurveTo(-1.65 + x, .5, -1.38 + x, .68);
  cc.quadraticCurveTo(-1.35 + x, 1.6, -.95 + x, 2.25); cc.quadraticCurveTo(-.85 + x, 1.85, -.62 + x, 1.62); cc.bezierCurveTo(.2 + x, 2.15, 1.4 + x, 2.55, 2.5 + x, 2.6);
  cc.bezierCurveTo(1.8 + x, 2.25, 1.2 + x, 1.75, .9 + x * .6, .85); cc.lineTo(.4, 0); cc.lineTo(-.5, -.25); cc.closePath(); }, { hi: '#ffffff', lo: '#c4d2e6', n: 24, curl: .22 });
// hair masses (behind the head) and fringes (on the head, inside its clip)
const mop = col => shape(col, (cc, x) => { cc.moveTo(-1.3 + x, -.35); cc.quadraticCurveTo(-1.62 + x, .1, -1.5 + x, .55); cc.quadraticCurveTo(-1.72 + x, .9, -1.28 + x, 1.15); cc.quadraticCurveTo(-1.2 + x, 1.6, -.6 + x, 1.58);
  cc.quadraticCurveTo(-.3 + x, 1.98, .2 + x, 1.72); cc.quadraticCurveTo(.7 + x, 1.95, 1.02 + x, 1.5); cc.quadraticCurveTo(1.6 + x, 1.4, 1.42 + x, .85); cc.quadraticCurveTo(1.7 + x, .4, 1.3 + x, -.35); cc.lineTo(x, -.1); cc.closePath(); }, { curl: .3 });
const jagFringe = (col, y = .45) => shape(col, (cc, x) => { zig(cc, [[-1.3, y - .1], [-.85, y + .2], [-.55, y - .02], [-.2, y + .25], [.12, y], [.45, y + .22], [.78, y], [1.3, y + .15], [1.3, 1.6], [-1.3, 1.6]], x); cc.closePath(); }, { n: 14 });
const flatFringe = (col, y = .38) => shape(col, (cc, x) => { cc.moveTo(-1.4 + x, y + .02); for (let i = 0; i < 8; i++) { const a = -1.4 + i * .35 + x; cc.quadraticCurveTo(a + .17, y - .06, a + .35, y + .02); } cc.lineTo(1.4 + x, 1.7); cc.lineTo(-1.4 + x, 1.7); cc.closePath(); }, { n: 16, a0: .2, a1: Math.PI - .2 });
const sweepFringe = col => shape(col, (cc, x) => { cc.moveTo(-1.3 + x, .2); cc.quadraticCurveTo(-.4 + x, .95, .5 + x, .55); cc.quadraticCurveTo(.95 + x, .42, 1.3 + x, .1); cc.lineTo(1.3, 1.6); cc.lineTo(-1.3, 1.6); cc.closePath(); }, { n: 14, curl: .3 });
const spikes = col => shape(col, (cc, x) => { zig(cc, [[-1.2, .2], [-1.55, 1.0], [-.95, .95], [-.95, 1.7], [-.4, 1.3], [-.05, 2.05], [.35, 1.35], [.9, 1.75], [.98, 1.0], [1.55, 1.05], [1.2, .2]], x); cc.closePath(); }, { curl: .05 });
const bob = col => shape(col, (cc, x) => { cc.moveTo(-1.3 + x, -.85); cc.lineTo(-1.38 + x, .4); cc.quadraticCurveTo(-1.32 + x, 1.5, x, 1.5); cc.quadraticCurveTo(1.32 + x, 1.5, 1.38 + x, .4); cc.lineTo(1.3 + x, -.85);
  cc.quadraticCurveTo(1.05 + x, -1.0, .82 + x, -.85); cc.quadraticCurveTo(.4 + x, -.5, x, -.3); cc.quadraticCurveTo(-.4 + x, -.5, -.82 + x, -.85); cc.quadraticCurveTo(-1.05 + x, -1.0, -1.3 + x, -.85); cc.closePath(); }, { n: 26, a0: -1.4, a1: Math.PI + 1.4, curl: .08 });
const cloudBun = col => shape(col, (cc, x) => { circ(cc, x, 1.5, .46); for (let i = 0; i < 9; i++) { const a = -.5 + i / 8 * (Math.PI + 1); circ(cc, x + Math.cos(a) * 1.08, .4 + Math.sin(a) * .92, .3); } ell(cc, x, .4, 1.15, .95); }, { turn: .15, curl: .5 });   // a bun on a curly halo
const braid = col => shape(col, (cc, x) => { cc.moveTo(-1.25 + x, -.15); cc.quadraticCurveTo(-1.5 + x, 1.35, x, 1.48); cc.quadraticCurveTo(1.5 + x, 1.35, 1.25 + x, -.15); cc.closePath();
  for (let i = 0; i < 6; i++) ell(cc, 1.08 + i * .03 + x * .5, -.35 - i * .34, .25 - i * .02, .2); }, { turn: .2, n: 22 });
const tufts = col => shape(col, (cc, x) => { for (const sg of [-1, 1]) { circ(cc, sg * 1.0 + x * .5, .42, .24); circ(cc, sg * 1.12 + x * .5, .12, .27); circ(cc, sg * 1.0 + x * .5, -.2, .22); circ(cc, sg * 1.22 + x * .5, .4, .17); } }, { turn: .1, curl: .6 });   // curly white puffs round the ears

// hats (on top of the head; the visor and badge face the front)
const crownP = (cc, x) => { cc.moveTo(-1.15 + x, .62); cc.lineTo(-1.78 + x, 1.34); cc.quadraticCurveTo(x, 1.98, 1.78 + x, 1.34); cc.lineTo(1.15 + x, .62); cc.quadraticCurveTo(x, .5, -1.15 + x, .62); cc.closePath(); };
const bandP = (cc, x) => { cc.moveTo(-1.15 + x, .62); cc.quadraticCurveTo(x, .5, 1.15 + x, .62); cc.lineTo(1.22 + x, .86); cc.quadraticCurveTo(x, .74, -1.22 + x, .86); cc.closePath(); };
const visorP = (cc, x) => { cc.moveTo(-1.22 + x, .62); cc.quadraticCurveTo(x, .5, 1.22 + x, .62); cc.quadraticCurveTo(.45 + x, .14, x, .14); cc.quadraticCurveTo(-.45 + x, .14, -1.22 + x, .62); cc.closePath(); };
const star = (cc, x, y, r) => { for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .45 : r; i ? cc.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) : cc.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } cc.closePath(); };
const peakCap = (crown, band, badge) => Hd => { shape(crown, crownP, { hi: lt(crown, .3), detail: false })(Hd);
  inPath(Hd, crownP, (cc, x) => { cc.strokeStyle = dk(crown, .5); cc.lineWidth = .05; for (const sg of [-1, 1]) { cc.beginPath(); cc.moveTo(sg * .55 + x, .86); cc.quadraticCurveTo(sg * .8 + x, 1.35, sg * .45 + x, 1.8); cc.stroke(); }   // crown seams
    cc.strokeStyle = lt(crown, .45); cc.globalAlpha = .7; cc.lineWidth = .11; cc.beginPath(); cc.moveTo(-1.5 + x, 1.34); cc.quadraticCurveTo(-.8 + x, 1.74, -.1 + x, 1.8); cc.stroke(); });   // sheen
  shape(band, bandP, { detail: false })(Hd); inPath(Hd, bandP, (cc, x) => { cc.strokeStyle = crown; cc.lineWidth = .07; cc.beginPath(); cc.moveTo(-1.25 + x, .74); cc.quadraticCurveTo(x, .62, 1.25 + x, .74); cc.stroke(); });
  shape(INK, visorP, { front: 1, detail: false })(Hd); inPath(Hd, visorP, (cc, x) => { cc.strokeStyle = 'rgba(255,255,255,.45)'; cc.lineWidth = .07; cc.lineCap = 'round'; cc.beginPath(); cc.moveTo(-.95 + x, .5); cc.quadraticCurveTo(-.55 + x, .3, -.2 + x, .26); cc.stroke(); }, 1);
  shape(badge, (cc, x) => circ(cc, x, 1.18, .23), { front: 1, hi: '#ffffff', detail: false })(Hd);
  inPath(Hd, (cc, x) => circ(cc, x, 1.18, .23), (cc, x) => { cc.fillStyle = dk(badge, .45); cc.beginPath(); star(cc, x, 1.18, .15); cc.fill(); cc.strokeStyle = dk(badge, .3); cc.lineWidth = .03; cc.beginPath(); cc.arc(x, 1.18, .19, 0, TAU); cc.stroke(); }, 1); };
const capP = (cc, x) => { cc.moveTo(-1.22 + x, .55); cc.quadraticCurveTo(-1.15 + x, 1.38, x, 1.42); cc.quadraticCurveTo(1.05 + x, 1.42, 1.28 + x, .78); cc.lineTo(1.75 + x, .55); cc.quadraticCurveTo(1.25 + x, .4, .9 + x, .5); cc.quadraticCurveTo(x, .4, -1.22 + x, .55); cc.closePath(); };
const flatCap = col => Hd => { shape(col, capP, { hi: lt(col, .3), detail: false })(Hd);
  inPath(Hd, capP, (cc, x) => { for (let i = 0; i < 70; i++) { const px = -1.3 + ((i * 37) % 70) / 70 * 3, py = .45 + ((i * 53) % 70) / 70 * 1.0; cc.fillStyle = i % 2 ? lt(col, .3) : dk(col, .35); cc.globalAlpha = .55; cc.fillRect(px + x, py, .06, .025); }   // tweed flecks
    cc.globalAlpha = 1; cc.strokeStyle = dk(col, .45); cc.lineWidth = .045; for (const k of [-.6, 0, .55]) { cc.beginPath(); cc.moveTo(k * 1.7 + x, .55); cc.quadraticCurveTo(k * 1.1 + x, 1.15, x - .05, 1.42); cc.stroke(); }   // panel seams
    cc.strokeStyle = 'rgba(0,0,0,.35)'; cc.lineWidth = .09; cc.beginPath(); cc.moveTo(-1.2 + x, .6); cc.quadraticCurveTo(.2 + x, .47, 1.3 + x, .72); cc.stroke(); });   // brim shadow
  Hd.frame(cc => { const x = -Hd.fx * .3; cc.beginPath(); cc.arc(x - .05, 1.44, .1, 0, TAU); cc.fillStyle = dk(col, .2); cc.fill(); cc.lineWidth = .04; cc.strokeStyle = INK; cc.stroke(); }); };   // top button
const goggleP = (cc, x) => { circ(cc, -.42 + x, 1.0, .3); circ(cc, .42 + x, 1.0, .3); cc.rect(-1.25 + x, .94, 2.5, .12); };
const goggles = Hd => { shape('#3a2a22', goggleP, { front: 1, detail: false })(Hd);   // leather frame, then glass lenses with a glint
  Hd.frame(cc => { if (Hd.back > .5) return; const x = -Hd.fx * .3; for (const sg of [-1, 1]) { cc.beginPath(); cc.arc(sg * .42 + x, 1.0, .22, 0, TAU); const g = cc.createLinearGradient(0, 1.2, 0, .8); g.addColorStop(0, '#d8f2ff'); g.addColorStop(1, '#5fb0e8'); cc.fillStyle = g; cc.fill();
    cc.strokeStyle = 'rgba(255,255,255,.9)'; cc.lineWidth = .05; cc.lineCap = 'round'; cc.beginPath(); cc.arc(sg * .42 + x, 1.0, .14, Math.PI * .6, Math.PI * .9); cc.stroke(); } }); };

// faces (face units, y up; eyes about y -.1, mouth about -.5): spectacles and moustaches in ink, with a glint and hair lines
const specs = (rim = INK) => c => { c.lineWidth = .065; c.strokeStyle = rim; for (const sg of [-1, 1]) { c.beginPath(); c.arc(sg * .29, -.07, .22, 0, TAU); c.stroke(); } c.beginPath(); c.moveTo(-.07, -.04); c.quadraticCurveTo(0, .02, .07, -.04); c.stroke();
  c.strokeStyle = 'rgba(160,200,255,.55)'; c.lineWidth = .035; for (const sg of [-1, 1]) { c.beginPath(); c.arc(sg * .29, -.07, .14, Math.PI * .6, Math.PI * .85); c.stroke(); } };
const tache = (col, walrus) => c => { c.beginPath(); if (walrus) { c.moveTo(0, -.24); c.bezierCurveTo(.2, -.14, .46, -.2, .54, -.5); c.bezierCurveTo(.42, -.58, .26, -.46, .12, -.44); c.quadraticCurveTo(0, -.39, -.12, -.44); c.bezierCurveTo(-.26, -.46, -.42, -.58, -.54, -.5); c.bezierCurveTo(-.46, -.2, -.2, -.14, 0, -.24); }
  else { c.moveTo(-.4, -.3); c.quadraticCurveTo(0, -.14, .4, -.3); c.lineTo(.42, -.43); c.quadraticCurveTo(0, -.35, -.42, -.43); } c.closePath(); c.fillStyle = col; c.fill(); c.lineWidth = .05; c.strokeStyle = INK; c.stroke();
  c.save(); c.clip(); c.strokeStyle = col === INK ? 'rgba(255,255,255,.25)' : 'rgba(0,0,0,.2)'; c.lineWidth = .02; for (let i = -6; i <= 6; i++) { c.beginPath(); c.moveTo(i * .08, -.2); c.lineTo(i * .095, -.5); c.stroke(); } c.restore(); };

// garment helpers (cylinder coordinates: ph around the body, 0 = front; v 0 = hem, 1 = neck; lengths in m)
const fold = (B, pts, k = .55) => B.curve(pts, B.wOut * k, INK);
const stitch = (B, pts, col = 'rgba(255,255,255,.45)') => { B.c.setLineDash([.014, .01]); B.curve(pts, B.wOut * .3, col); B.c.setLineDash([]); };
const button = (B, ph, v, col, r = .035) => B.spot(ph, v, c => { c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fillStyle = col; c.fill(); c.lineWidth = r * .3; c.strokeStyle = INK; c.stroke();
  c.beginPath(); c.arc(-r * .3, r * .3, r * .32, 0, TAU); c.fillStyle = 'rgba(255,255,255,.7)'; c.fill(); });
const pocket = (B, p0, p1, v0, v1, col, o = {}) => { B.poly([[p0, v0], [p1, v0], [p1, v1], [p0, v1]], col, INK, B.wOut * .45); stitch(B, [[p0 + .03, v0 + .02], [p1 - .03, v0 + .02]], o.st);
  if (o.flap !== false) B.poly([[p0 - .02, v1 + .005], [p1 + .02, v1 + .005], [p1 + .02, v1 - .045], [(p0 + p1) / 2, v1 - .07], [p0 - .02, v1 - .045]], o.flapCol || col, INK, B.wOut * .45);
  if (o.btn) button(B, (p0 + p1) / 2, v1 - .055, o.btn, .02); };
const zipper = (B, v0, v1, col = '#c9c9cf') => { B.vline(0, v0, v1, B.wOut * .9, INK); B.c.setLineDash([.008, .008]); B.vline(0, v0, v1, B.wOut * .5, col); B.c.setLineDash([]); B.spot(0, v1 - .04, c => { c.fillStyle = col; c.fillRect(-.012, -.04, .024, .05); c.lineWidth = .006; c.strokeStyle = INK; c.strokeRect(-.012, -.04, .024, .05); }); };
const belt = (B, v0, v1, col, buckle = '#d6d8de') => { B.band(v0, v1, col); B.hline(v1, B.wOut * .4, INK); B.hline(v0, B.wOut * .4, INK); stitch(B, [[-1.2, (v0 + v1) / 2], [-.1, (v0 + v1) / 2]]); stitch(B, [[.1, (v0 + v1) / 2], [1.2, (v0 + v1) / 2]]);
  B.spot(0, (v0 + v1) / 2, c => { const h = (v1 - v0) * B.L * .7; c.fillStyle = buckle; c.fillRect(-h * .7, -h / 2, h * 1.4, h); c.lineWidth = .008; c.strokeStyle = INK; c.strokeRect(-h * .7, -h / 2, h * 1.4, h); c.strokeRect(-h * .35, -h / 4, h * .7, h / 2); }); };

// a print on the cloth: lines of bold text at (ph, v), fitted to maxW (m); sizes in mm (the body space is in metres with y up the body, hence the flip)
const label = (B, ph, v, lines, maxW = .24) => B.spot(ph, v, c => { c.save(); c.scale(.001, -.001); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  for (const [txt, y, size, col, stroke] of lines) { c.font = `900 ${size}px "GC Montserrat", Montserrat, "Arial Black", sans-serif`; const k = Math.min(1, maxW * 1000 / c.measureText(txt).width); c.save(); c.scale(k, k);
    if (stroke) { c.lineWidth = size * .16; c.strokeStyle = stroke; c.strokeText(txt, 0, y / k); } c.fillStyle = col; c.fillText(txt, 0, y / k); c.restore(); } c.restore(); });

// ── the host: the channel's face (skill videos, ads); one-line black body with a longer torso, a face like the cast's, a gathered sack of purple trousers
//    (brand purple #5B54F0, brand/palette.json ui.purple; highlights toward ui.purpleLight #9288FF), black mitts and boots (from his drawings), the white flame ──
//    Round 4: a brand T-shirt (navy #1B1D3F = brand ui.navyCard2) with the channel name in Montserrat (the caption font) in brand white and purple, a purple
//    rib collar, a small print on the back. Round 5: worn untucked over the trousers (no frilled waist), no sleeves.
export const GC_HOST = { ...BASE, name: 'gc_host', G: G_HOST, base: '#1b1d3f', wp: tee(), bodyW: 1.3, hem: .07, ow: 1.2, pantsUnder: 1, hairCol: '#f6f8fc', eyeS: 1.12,
  costume: B => { B.band(.93, 1.02, '#5b54f0'); B.hline(.93, B.wOut * .4, INK);   // the crew-neck rib, peeking out under the chin
    label(B, 0, .64, [['GURWO', -62, 120, '#f4f2ff', INK], ['CLIPS', 62, 120, '#9288ff', INK]], .25);
    B.spot(0, .46, c => { c.fillStyle = '#5b54f0'; c.fillRect(-.1, -.01, .2, .02); c.lineWidth = .005; c.strokeStyle = INK; c.strokeRect(-.1, -.01, .2, .02); });   // a purple bar under the name
    label(B, Math.PI, .76, [['GURWO CLIPS', 0, 60, '#9288ff', INK]], .21);   // the back
    fold(B, [[-.9, .15], [-.78, .32]], .4); fold(B, [[.88, .1], [.74, .26]], .4); fold(B, [[-.35, .06], [-.2, .14]], .35); fold(B, [[.3, .05], [.42, .13]], .35); },
  pants: { col: '#a49dff', dark: '#5b54f0', shade: 'rgba(40,24,150,.3)', hi: 'rgba(230,228,255,.3)', w: [.05, .25, .13], waist: .05, crotch: .46, cuff: .08, ow: 1.6, creases: 1 }, stance: .12, armA: [.12, .62, -.7],
  hairBack: flame() };

export const INK_CAST = { gc_host: GC_HOST };
export const ORDER = ['gc_host'];
export default INK_CAST;
// the builders, for an episode's own roles (import { BASE, G_COAT, coat, glove, boot, ... } from './ink_cast.js')
export { COAT, G_COAT, G_HOST, G_TALL, G_STOUT, G_OLD, STICK, BASE, coat, tee, glove, boot, shape, mop, jagFringe, flatFringe, sweepFringe, spikes, bob,
  cloudBun, braid, tufts, peakCap, flatCap, goggles, specs, tache, fold, stitch, button, pocket, zipper, belt, label };
