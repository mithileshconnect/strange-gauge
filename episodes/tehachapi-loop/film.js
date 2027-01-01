// film.js: Tehachapi Loop — minimal working version
// Uses portal set (corkscrew loop) + loco/freight props
// Timeline: L.T(i) from timeline.json (40.75 s)

import * as THREE from 'three';
import * as L from './core/layout.js';
import { spline } from './core/cam.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Camera spline - defined BEFORE build() so it's in scope for the return object
const loopCenter = new THREE.Vector3(0, 8.5, 10);
const camPoints = [];
for (let i = 0; i <= 64; i++) {
  const u = i / 64;
  const a = u * Math.PI * 2;
  const r = 22;
  const y = 2 + 12 * Math.pow(u, 0.7);
  camPoints.push([i / 64 * 40.75,
    loopCenter.x + 22 * Math.cos(a),
    2 + 12 * Math.pow(u, 0.7),
    loopCenter.z + 22 * Math.sin(a),
    loopCenter.x, loopCenter.y, loopCenter.z,
    50 - 10 * (i / 64)]);
}
const cam = spline(camPoints, true);

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const T = L.T, T1 = L.T1, DUR = L.DUR;

export async function build(ctx) {
  ctx.setRange(.1, 4000);

  // Build portal set (has the corkscrew loop)
  const PW = await (await import('./sets/portal.js')).build(ctx);
  PW.state({ shadow: 'near' });

  // Train: loco + freight
  const Loco = await (await import('./props/loco.js')).build(ctx, { parent: ctx.scene });
  const Freight = await (await import('./props/freight.js')).build(ctx, {
    engines: { front: 1, rear: 0 },
    cars: ['box', 'ore', 'logs', 'caboose'],
    parent: ctx.scene,
    seed: 1
  });

  // Sky
  const SK = await (await import('./world/skies.js')).build(ctx, { preset: 'snow_day', backdrop: true, center: [0, -8] });
  if (SK) { SK.set('snow_day'); SK.bake('day'); }

  const DUR = L.DUR;
  const camAt = t => cam(t % DUR);  // Capture camAt in closure
  
  return {
    dur: DUR,
    camAt,
    update(ts, tc) {
      const t = ts % DUR;

      // Train on portal loop
      const trainProgress = (t / DUR) * 0.5 % 1;
      const SL = 110;
      const s = trainProgress * SL;
      const ptOnPath = PW.path(s);
      const tangent = ptOnPath.dir;  // portal path returns {p, dir, up} where dir is tangent

      // Camera follows the spline
      const camPos = camAt(t % DUR);
      ctx.camera.position.set(camPos[0], camPos[1], camPos[2]);
      ctx.camera.lookAt(camPos[3], camPos[4], camPos[5]);

      // Render
      ctx.renderer.render(ctx.scene, ctx.camera);
    },
    camAt,
    cuts: [],
    noDof: [],
    mbMin: () => 4,
  };
}