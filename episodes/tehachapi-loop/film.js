// film.js: Tehachapi Loop — Strange Gauge episode 1
// Uses the engine's sets: alpine_valley, explain_loops, portal, depot
// Props: loco, freight, train_order
// Cast: OLD (old driver), ENGINEER (engineer)
// Camera: engine spline with focusTrack
// Timeline: L.T(i) from timeline.json (40.75 s)

import * as THREE from 'three';
import * as L from './core/layout.js';
import { spline, focusTrack } from './core/cam.js';
import * as R6 from './cast/figure.js';
import * as A from './cast/acting.js';
import { actor } from './cast/rick.js';
import { perform } from './cast/performance.js';
import { OLD, ENGINEER } from './cast/costumes.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const T = L.T, T1 = L.T1, LINE = L.LINE, TL_ = L.TL_;

export async function build(ctx) {
  ctx.setRange(.1, 4000);

  // ── 1. Build the world: portal (corkscrew loop) → alpine_valley (hub) → explain_loops (explainer) ──
  const PW = await (await import('./sets/portal.js')).build(ctx);          // corkscrew loop + mountain
  const VW = await (await import('./sets/alpine_valley.js')).build(ctx, { W: PW }); // valley with river, old line, camp
  const EW = await (await import('./sets/explain_loops.js')).build(ctx, { W: PW, V: VW }); // explainer: lines, boards, wheel

  // Portal state: day for hook/proof, moon for mockery
  PW.state({ shadow: 'near' });

  // ── 2. Depot (engineer's office) ──
  const DW = await (await import('./sets/depot.js')).build(ctx);

  // ── 3. Props: train (loco + freight) ──
  const Loco = await (await import('./props/loco.js')).build(ctx, { parent: ctx.scene });
  const Freight = await (await import('./props/freight.js')).build(ctx, {
    engines: { front: 1, rear: 0 },
    cars: ['box', 'ore', 'logs', 'caboose'],
    parent: ctx.scene,
    seed: 1
  });

  // Train order (folded paper for depot beat)
  const Order = await (await import('./props/train_order.js')).build(ctx);

  // ── 4. Sky ──
  const SK = await (await import('./world/skies.js')).build(ctx, { preset: 'snow_day', backdrop: true, center: [0, -8] });
  if (SK) { SK.set('snow_day'); SK.bake('day'); }

  // ── 5. Cast: OLD (old driver) and ENGINEER (engineer) ──
  const read = async file => (await fetch(new URL(file, import.meta.url))).json();
  const plan = await read('direction.json');
  const speech = await read('speech.json');

  const { old_driver: oldDriver, engineer } = plan.cast;
  const hero = await actor(ctx, oldDriver);      // OLD
  const fire = await actor(ctx, engineer);       // ENGINEER
  const react = perform(oldDriver.faces, { seed: 3, voice: speech.old_driver });
  const warn = perform(engineer.faces, { seed: 7, voice: speech.engineer });

  // ── 6. Timeline & pacing ──
  const t0 = 0, t1 = L.DUR;
  const pivot = TL_(2);  // start of line 2 = twist beat

  // ── 7. Camera: one continuous orbit around the loop ──
  // Orbit the loop center (portal loop center at x≈0, y≈8.5, z≈10) with rising elevation
  const loopCenter = new THREE.Vector3(0, 8.5, 10);
  const camPoints = [];
  for (let i = 0; i <= 64; i++) {
    const u = i / 64;
    const a = u * Math.PI * 2;
    const r = 22;
    // Start low at track level, rise to overhead by the end
    const y = 2 + 12 * Math.pow(u, 0.7);
    camPoints.push([t0 + u * L.DUR,
      loopCenter.x + r * Math.cos(a),
      y,
      loopCenter.z + r * Math.sin(a),
      loopCenter.x, loopCenter.y, loopCenter.z,
      50 - 10 * u]);
  }
  const cam = spline(camPoints, true);
  const camAt = t => cam(t);

  // Focus track: starts on the train at the portal, pulls to the loop center at the twist, then to the train at the payoff
  const FT = focusTrack([
    [0, PW.path(0).p.clone().add(new THREE.Vector3(0, 2.2, 0))],
    [pivot - 0.1, loopCenter.clone().add(new THREE.Vector3(0, 2, 0)), { pull: 0.5 }],
    [L.DUR, PW.path(PW.SL * 0.8).p.clone().add(new THREE.Vector3(0, 2.2, 0))],
  ]);

  // ── 8. Train animation on the portal loop path ──
  let trainProgress = 0;
  const trainSpeed = 0.0008;  // loop fraction per frame
  const DUR = L.DUR;

  // ── 9. Explain loops controller ──
  // Steps: old (red line draws), new (turquoise line draws), signs (boards rise), grip (wheel rolls), slip (wheel spins)
  let explainStep = 'old';
  let explainProg = 0;

  return {
    dur: DUR,
    actors: [hero, fire],
    camAt,
    update(ts, tc) {
      place(ctx, camAt(ts));

      // Time in film
      const t = ts % DUR;

      // ── Light states per beat ──
      if (t < TL_(4)) {
        // Beats 1-3: alpine day
        VW.setLight('day', 0, { shadow: 'near' });
        if (SK) { SK.set('snow_day'); SK.bake('day'); }
      } else if (t < TL_(5)) {
        // Beat 4: portal night (mockery - tunnel)
        PW.state({ shadow: 'near', rim: 1, lamps: 1 });
        if (SK) { SK.set('snow_moon'); SK.bake('moon'); }
      } else if (t < TL_(6)) {
        // Beat 5: depot golden hour
        DW.group.traverse(m => { if (m.isMesh) m.visible = true; });
        if (SK) { SK.set('snow_dawn'); SK.bake('dawn'); }
      } else if (t < TL_(7)) {
        // Beat 6: explain_loops day
        VW.setLight('day', 0, { shadow: 'near' });
        EW.V.setLight('day', 0);
        if (SK) { SK.set('snow_day'); SK.bake('day'); }
      } else if (t < TL_(8)) {
        // Beat 7: alpine day (proof)
        VW.setLight('day', 0, { shadow: 'near' });
        if (SK) { SK.set('snow_day'); SK.bake('day'); }
      } else {
        // Beat 8: golden hour payoff
        if (SK) { SK.set('snow_dawn'); SK.bake('dawn'); }
      }

      // ── Train on portal loop ──
      trainProgress = (trainProgress + 0.0008) % 1;
      const pt = PW.path(trainProgress * PW.SL);
      const tangent = PW.path.getTangentAt(trainProgress * PW.SL);
      const angle = Math.atan2(tangent.z, tangent.x);

      Loco.set({ s: pt.x, path: PW.path, t: ts, v: 1.1, smoke: 0.35 });
      Freight.set({ s: pt.x, path: PW.path, t: ts, v: 1.1, smoke: 0.35, night: false });

      // Train group follows the path
      // (loco and freight are positioned by their set() calls)

      // ── Explain loops step progression ──
      const stepDur = DUR / 5;  // ~8s per step
      const stepIdx = Math.min(4, Math.floor(t / stepDur));
      const steps = ['old', 'new', 'signs', 'grip', 'slip'];
      explainStep = steps[stepIdx];
      explainProg = (t % stepDur) / stepDur;
      EW.step(explainStep, explainProg);

      // Focus signs on camera during signs step
      if (explainStep === 'signs') {
        EW.set({ signs: { face: ctx.camera.position.clone() } });
      }

      // Wheel behavior during grip/slip
      if (explainStep === 'grip') {
        EW.set({ wheel: { slope: 0.022, grip: 1, prog: (t % (DUR/5)) / (DUR/5) } });
      } else if (explainStep === 'slip') {
        EW.set({ wheel: { slope: 0.045, grip: 0, prog: (t % (DUR/5)) / (DUR/5) } });
      }

      // ── Depot visibility ──
      DW.group.traverse(m => { m.visible = (t >= TL_(5) && t < TL_(6)); });

      // Train order paper in depot (beat 5)
      if (t >= TL_(5) && t < TL_(6)) {
        const prog = (t - TL_(5)) / (TL_(6) - TL_(5));
        Order.set({
          p: DW.spots.switchman,
          dir: [0, 1, 0],
          face: [0, 1, 0],
          open: Math.min(1, prog * 2),
          on: true
        });
      } else {
        Order.set({ on: false });
      }

      // ── Character acting ──
      const pivot = TL_(2);
      const turn = L.ss(L.seg(t, pivot - 0.12, pivot + 1.10));
      const lead = L.ss(L.seg(t, pivot - 0.22, pivot + 0.98));
      const gaze = Math.atan2(-2.6, -1.5) * (1 - lead) + Math.atan2(10.4, 6) * lead;
      const reach = Math.hypot(1.5, 2.6) * (1 - lead) + Math.hypot(6, 10.4) * lead;
      const target = [
        4 + reach * Math.cos(gaze),
        2.2 - 0.5 * lead,
        -8.4 + reach * Math.sin(gaze)
      ];

      let H = R6.stand(hero.G, [4.0, 0, -8.4], -2.2 + 3.3 * turn, tc, { seed: 2 });
      H = A.over(H, A.wave(tc, { side: 'R', hz: 2.0, k: 1 - turn }));
      hero.draw({ ...H, ...react(tc), lookAt: target }, { t: tc });

      let F = R6.stand(fire.G, [6.4, 0, -5.4], 1.0, tc, { seed: 5 });
      F = A.over(F, A.armsUp(0.5));
      fire.draw({ ...F, ...warn(tc), lookAt: [10, 2.0, 2.5] }, { t: tc });

      // Depot figures (beat 5)
      if (t >= TL_(5) && t < TL_(6)) {
        // Engineer at desk (DW.spots.switchman area)
        // Old driver on bench
      }

      // ── Camera focus ──
      focus(ctx, FT, tc, camAt(tc));

      // ── Render ──
      ctx.renderer.render(ctx.scene, ctx.camera);
    },
    camAt,
    cuts: [],
    noDof: [],
    mbMin: () => 4,
  };
}

// Helper: place camera for motion blur
function place(ctx, cam) {
  ctx.camera.position.set(cam[0], cam[1], cam[2]);
  ctx.camera.lookAt(cam[3], cam[4], cam[5]);
  ctx.camera.fov = cam[6];
  ctx.camera.updateProjectionMatrix();
}

// Helper: focus with depth of field
function focus(ctx, FT, t, cam) {
  const target = FT(t);
  if (target && target.isVector3) {
    // Depth of field handled by post.js based on camAt
  }
}