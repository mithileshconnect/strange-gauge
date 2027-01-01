// cast/ink_demo.js: the sheet of the channel host gc_host in the studio (module query ?m=cast/ink_demo; t = frame index, one frame per time unit).
// A copy of costumes_demo.js for cast/ink_cast.js on the ink rig cast/figure_ink.js. ?who= picks INK_CAST keys (default and who=all: the host).
//   frames: one five-view turnaround per character (front, 3/4, side, 3/4 back, back), then six expressions per character; last frame: all of them
//   together (one line up to six characters, more stand in staggered rows of three).
import * as THREE from 'three';
import { INK_CAST as CAST, ORDER } from './ink_cast.js';

const Q = new URLSearchParams(location.search);
const K = (Q.get('who') === 'all' ? ORDER.join(',') : Q.get('who') || 'gc_host').split(',').map(s => s.trim()).filter(k => CAST[k]), FR = Math.PI / 2;
export const EXP = { gc_host: ['smile', 'grin', 'proud', 'surprise', 'laugh', 'think'] };
const EXP0 = ['calm', 'smile', 'surprise', 'worry', 'laugh', 'angry'], ARM0 = [.14, .38, -.8], SP = 1.1;
const TILT = { laugh: [-.14, .2], smug: [.12, 0], proud: [.08, .06], yell: [-.06, .12], scared: [.06, -.05], surprise: [0, .04], gulp: [.05, -.1], worry: [.08, 0], effort: [-.05, 0] };

export async function demo(ctx) {
  const R = await import('./figure_ink.js'); window.RIG = R;
  await (await import('../world/studio.js')).build(ctx, { size: 2, color: '#e9dcc4' });
  const P = {}, all = []; for (const k of K) { P[k] = { turn: [0, 1, 2, 3, 4].map(() => R.make(ctx, CAST[k])), one: R.make(ctx, CAST[k]) }; all.push(...P[k].turn, P[k].one); }
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const pose = (k, x, yaw, t, e, o = {}) => {
    const d = CAST[k], G = P[k].one.G, s = R.stand(G, [x, 0, o.z || 0], yaw, t, { seed: 1 + Math.round(t) }), F = V3(Math.cos(yaw), 0, Math.sin(yaw)), Lv = V3(0, 1, 0).cross(F);
    if (d.stance) for (const [kk, sg] of [['L', 1], ['R', -1]]) s.feet[kk] = { p: s.pos.clone().addScaledVector(Lv, sg * d.stance) };   // def.stance: feet this far apart
    const hk = d.hand ? { kind: d.hand } : {}, a = d.armA || ARM0;
    return { ...s, hands: o.hands || { L: { a, ...hk }, R: { a, ...hk } }, E: R.expr(e), sq: 1, ...(o.head ? { head: o.head } : {}) };
  };
  const TURN = [[0, 1.4, 21], [0, 1.1, 0], 24];
  const headCam = k => { const G = P[k].one.G, hy = R.standY(G) * .972 + G.TL + G.R * G.neck; return [[0, hy + .25, 4.6], [0, hy + .25, 0], 30]; };   // room above for tall hair and hats
  const V = [];
  for (const k of K) V.push({ cam: TURN, d: P[k].turn.map((p, i) => [p, pose(k, (i - 2) * SP, FR - i * Math.PI / 4, 1 + i, 'calm')]) });
  for (const k of K) for (const e of (EXP[k] || EXP0)) { const [tl, pi] = TILT[e] || [0, 0]; V.push({ cam: headCam(k), d: [[P[k].one, pose(k, 0, FR - .18, 3, e, { head: { tilt: tl, pitch: pi, yaw: 0 } })]] }); }
  const n = K.length, gap = 1.3;
  if (n <= 6) { const dz = Math.max(9.6, ((n - 1) * gap + 1.6) / .3);
    V.push({ cam: [[0, 1.3, dz], [0, 1.1, 0], 30], d: K.map((k, i) => [P[k].one, pose(k, (i - (n - 1) / 2) * gap, FR + (i - (n - 1) / 2) * .35, 1 + i, 'calm')]) }); }
  else { const per = 3, rows = Math.ceil(n / per), gx = 1.3, gz = 2.6, zc = -(rows - 1) * gz * .5, D = 8 + rows * 3.2, el = .42;   // staggered rows of three, front row first, seen from above
    V.push({ cam: [[0, 1 + D * Math.sin(el), zc + D * Math.cos(el)], [0, 1, zc], 30], d: K.map((k, i) => { const r = Math.floor(i / per), j = i % per, m = Math.min(per, n - r * per), x = (j - (m - 1) / 2) * gx + (r % 2 ? .35 : -.35);
      return [P[k].one, pose(k, x, FR + (j - (m - 1) / 2) * .25, 1 + i, 'calm', { z: -r * gz })]; }) }); }
  return { dur: V.length, update(t) {
    const w = V[Math.max(0, Math.min(V.length - 1, Math.floor(t + 1e-6)))], on = new Map(w.d);
    ctx.setCam(...w.cam); ctx.setFocus(8, { max: 0 });
    for (const p of all) p.draw(on.get(p) || { on: false }, { t });
  } };
}
