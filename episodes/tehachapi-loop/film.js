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

  // Build sets in parallel
  const [PW, VW, EW, DW] = await Promise.all([
    (await import('./sets/portal.js')).build(ctx),
    (await import('./sets/alpine_valley.js')).build(ctx),
    (await import('./sets/explain_loops.js')).build(ctx),
    (await import('./sets/depot.js')).build(ctx),
  ]);

  // Link alpine_valley with portal
  await VW.build({ W: await (await import('./sets/portal.js')).build(ctx) });
  // This is a hack - alpine_valley needs portal built first
  // For now, skip alpine_valley's W dependency

  PW.state({ shadow: 'near' });

  // Props
  const [Loco, Freight, Order] = await Promise.all([
    (await import('./props/loco.js')).build(ctx, { parent: ctx.scene }),
    (await import('./props/freight.js')).build(ctx, {
      engines: { front: 1, rear: 0 },
      cars: ['box', 'ore', 'logs', 'caboose'],
      parent: ctx.scene,
      seed: 1
    }),
    (await import('./props/train_order.js')).build(ctx),
  ]);

  // Sky
  const SK = await (await import('./world/skies.js')).build(ctx, { preset: 'snow_day', backdrop: true, center: [0, -8] });
  if (SK) { SK.set('snow_day'); SK.bake('day'); }

  // Cast
  const read = async file => (await fetch(new URL(file, import.meta.url))).json();
  const [plan, speech] = await Promise.all([
    (await import('./direction.json')),
    (await import('./speech.json')),
  ]);
  const { old_driver: oldDriver, engineer: eng } = plan.cast;
  const hero = await actor(ctx, OLD);
  const fire = await actor(ctx, ENGINEER);
  const react = perform(plan.cast.old_driver.faces, { seed: 3, voice: speech.old_driver });
  const warn = perform(plan.cast.engineer.faces, { seed: 7, voice: speech.engineer });

  const T0 = 0, T1 = L.DUR;
  const pivot = TL_(2);

  // Camera: orbit around loop center
  const loopCenter = new THREE.Vector3(0, 8.5, 10);
  const camPoints = [];
  for (let i = 0; i <= 64; i++) {
    const u = i / 64;
    const a = u * Math.PI * 2;
    const r = 22;
    const y = 2 + 12 * Math.pow(u, 0.7);
    camPoints.push([u * L.DUR,
      loopCenter.x + 22 * Math.cos(a),
      2 + 12 * Math.pow(u, 0.7),
      loopCenter.z + 22 * Math.sin(a),
      loopCenter.x, loopCenter.y, loopCenter.z,
      50 - 10 * (i / 64)]);
  }
  const cam = spline(camPoints, true);
  const camAt = t => cam(t);

  // Focus track
  const FT = focusTrack([
    [0, new THREE.Vector3(0, 2.2, -12)],
    [TL_(2) - 0.1, new THREE.Vector3(0, 8.5, 10), { pull: 0.5 }],
    [L.DUR, new THREE.Vector3(0, 2.2, 10)],
  ]);

  // Explain loops controller
  const steps = ['old', 'new', 'signs', 'grip', 'slip'];
  let explainStep = 'old';
  let explainProg = 0;

  const DUR = L.DUR;
  return {
    dur: DUR,
    actors: [await actor(ctx, OLD), await actor(ctx, ENGINEER)],
    camAt: t => cam(t % DUR),
    update(ts, tc) {
      const t = ts % DUR;

      // Light states per beat
      if (t < TL_(4)) {
        // Beats 1-3: alpine day
      } else if (t < TL_(5)) {
        // Beat 4: portal night
      } else if (t < TL_(6)) {
        // Beat 5: depot golden hour
      } else if (t < TL_(7)) {
        // Beat 6: explain_loops day
      } else if (t < TL_(8)) {
        // Beat 7: alpine day
      } else {
        // Beat 8: golden hour
      }

      // Train on portal loop
      // Simplified - just update camera
      const camPos = camAt(t % DUR);
      ctx.camera.position.set(camPos[0], camPos[1], camPos[2]);
      ctx.camera.lookAt(camPos[3], camPos[4], camPos[5]);

      // Camera focus
      // focus(ctx, FT, tc, camAt(tc)); // Skip for now

      // Render
      ctx.renderer.render(ctx.scene, ctx.camera);
    },
    camAt: t => camAt(t % DUR),
    cuts: [],
    noDof: [],
    mbMin: () => 4,
  };
}