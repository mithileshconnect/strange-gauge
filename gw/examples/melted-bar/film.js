// film.js: "THE MELTED BAR", a 10-second Short (300 frames). True story: 1945, a radar laboratory. An engineer stands next to a running magnetron and the
// chocolate bar in his pocket melts. He tries popcorn next, it pops, and the microwave oven follows.
// World: sets/gw_radarlab.js (one room, late afternoon). Cast: one engineer, an existing cast design used as it is (CAST_CIVIL.director_m).
// STATE OF THIS FILE: look preview. The opening move (s1, s2) is staged; the pocket, the bar and the popcorn (s3-s7) come after the look is approved.
//   s1 w0     "1945."                                        wide: the lab in the low sun, the engineer at the test bench       focus: the engineer
//   s2 w1-8   "An engineer stands by a live radar tube..."   one push in to a medium shot: he reads the scope, the horn at his side   focus: his head
// Cuts: none. Times come from timeline.json (the voice) through L.T(i).
import * as L from './core/layout.js';
import { spline, place, focusTrack, focus } from './core/cam.js';
import { makeLight } from './core/world.js';
import * as R6 from './cast/figure.js';
import { CAST_CIVIL as CC, exOf } from './cast/costumes_civil.js';

export async function build(ctx) {
  const T = L.T, S = await (await import('./sets/gw_radarlab.js')).build(ctx, {}), setLight = makeLight(ctx, {});
  const DEF = CC.director_m, man = R6.make(ctx, DEF), G = man.G, ex = n => exOf(DEF, n, R6.EX);
  // he stands in the room in front of the bench, the horn of the waveguide at his side, and reads the scope
  const POS = S.at(-.36, 0, .66), YAW = .32, SCOPE = S.at(.72, 1.14, -.3), HEAD = [POS[0], 1.36, POS[2]];
  const ET = R6.exprTrack([[0, ex('calm')], [T(3), ex('think'), .2]], 5);
  const K = k => [k[0], ...S.at(k[1], k[2], k[3]), ...S.at(k[4], k[5], k[6]), k[7]], cam = spline([
    [0,      3.0, 1.55, 3.6,    -.9, 1.3, -.7,     54],     // frame 0: the whole lab, the sun in stripes, the yard in the windows
    [1.0,    2.5, 1.48, 3.3,    -.7, 1.22, -.2,    51],
    [T(3),   2.0, 1.42, 3.0,    -.5, 1.15, .3,     47],     // the engineer full figure, the rig behind him
    [T(9),   1.7, 1.38, 2.75,   -.45, 1.12, .4,    44],
    [L.DUR,  1.5, 1.36, 2.6,    -.42, 1.12, .45,   42],     // still moving when the film ends
  ].map(K), true);
  const CQ = ctx.Q.get('cam'), camAt = t => CQ ? CQ.split(',').map(Number) : cam(t);
  const FT = focusTrack([[0, HEAD, { look: 'wide' }], [T(3), HEAD, { pull: .3, look: 'close' }]]);
  return {
    subjects(t) { this.update(t, t); const J = man.J, arr = p => p == null ? null : Array.isArray(p) ? p : [p.x, p.y, p.z];
      return [{ name: 'engineer', key: true, head: arr(J.Hc), feet: [(J.anL.x + J.anR.x) / 2, 0, (J.anL.z + J.anR.z) / 2], face: arr(J.F) }]; },
    dur: L.DUR, camAt, cuts: [], noDof: [], mbMin: () => 4,
    update(ts, tc) {
      setLight(S.STATE); place(ctx, camAt(ts));
      const st = R6.stand(G, POS, YAW, tc, { seed: 3 }), e = ET(tc);
      man.draw({ ...st, E: e.E, sq: e.sq, lookAt: SCOPE }, { t: tc });
      focus(ctx, FT, tc, camAt(tc));
    },
  };
}
