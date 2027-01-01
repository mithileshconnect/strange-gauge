import * as THREE from 'three';
import * as L from './core/layout.js';
import { spline } from './core/cam.js';
import * as R6 from './cast/figure.js';
import * as A from './cast/acting.js';
import { actor } from './cast/rick.js';
import { perform } from './cast/performance.js';
import { exOf } from './cast/costumes.js';
import { EXPRESS } from './props/express.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

export async function build(ctx) {
  const { scene, renderer, camera } = ctx;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;

  // --- Sky (simple sphere) ---
  const skyGeo = new THREE.SphereGeometry(500, 32, 16);
  const skyMat = new THREE.MeshBasicMaterial({
    color: 0x87ceeb, side: THREE.BackSide, fog: false
  });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  scene.add(sky);

  // --- Sun light ---
  const sun = new THREE.DirectionalLight(0xffffee, 3.0);
  sun.position.set(100, 150, 50);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 500;
  sun.shadow.camera.left = -100;
  sun.shadow.camera.right = 100;
  sun.shadow.camera.top = 100;
  sun.shadow.camera.bottom = -100;
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  // Ambient
  scene.add(new THREE.AmbientLight(0x6688aa, 0.6));

  // --- Terrain: alpine valley ---
  const terrainSize = 200;
  const terrainSegs = 200;
  const terrainGeo = new THREE.PlaneGeometry(terrainSize, terrainSize, terrainSegs, terrainSegs);
  terrainGeo.rotateX(-Math.PI / 2);
  const pos = terrainGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const ridge = Math.exp(-((z + 30) ** 2) / 800) * 15;
    const hill = Math.exp(-((x ** 2) + ((z - 10) ** 2)) / 300) * 8;
    const valley = Math.max(0, 2 - Math.abs(z) * 0.1);
    pos.setY(i, ridge + hill + valley);
  }
  terrainGeo.computeVertexNormals();
  const terrainMat = new THREE.MeshStandardMaterial({
    color: 0x5d7a5d, roughness: 0.9, metalness: 0.0
  });
  const terrain = new THREE.Mesh(terrainGeo, terrainMat);
  terrain.receiveShadow = true;
  scene.add(terrain);

  // --- Track loop (circle on hill) ---
  const trackRadius = 12;
  const trackCenter = V(0, 8.5, 10);
  const trackPoints = [];
  for (let i = 0; i <= 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    trackPoints.push(V(
      trackCenter.x + trackRadius * Math.cos(a),
      trackCenter.y + 0.5 + Math.sin(a) * 0.3,
      trackCenter.z + trackRadius * Math.sin(a)
    ));
  }
  const trackCurve = new THREE.CatmullRomCurve3(trackPoints, true);
  const trackGeo = new THREE.TubeGeometry(trackCurve, 200, 0.15, 8, true);
  const trackMat = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.8, metalness: 0.2 });
  const track = new THREE.Mesh(trackGeo, trackMat);
  track.castShadow = true;
  track.receiveShadow = true;
  scene.add(track);

  // Rails
  const railOffset = 0.35;
  for (let side of [-1, 1]) {
    const railPoints = trackPoints.map(p => V(
      p.x + side * railOffset * Math.cos(Math.atan2(p.z - trackCenter.z, p.x - trackCenter.x)),
      p.y, p.z + side * railOffset * Math.sin(Math.atan2(p.z - trackCenter.z, p.x - trackCenter.x))
    ));
    const railCurve = new THREE.CatmullRomCurve3(railPoints, true);
    const railGeo = new THREE.TubeGeometry(railCurve, 200, 0.05, 6, true);
    const railMat = new THREE.MeshStandardMaterial({ color: 0x888888, roughness: 0.3, metalness: 0.7 });
    const rail = new THREE.Mesh(railGeo, railMat);
    rail.castShadow = true;
    scene.add(rail);
  }

  // --- Train: express (locomotive + cars) ---
  const EX = await (await import('./props/express.js')).build(ctx, { n: 5 });
  const trainGroup = new THREE.Group();
  scene.add(trainGroup);

  // Simple locomotive
  const loco = new THREE.Group();
  const locoBody = new THREE.Mesh(
    new THREE.BoxGeometry(2.5, 1.8, 1.2),
    new THREE.MeshStandardMaterial({ color: 0x1a1a2e, roughness: 0.4, metalness: 0.6 })
  );
  locoBody.position.y = 1.2;
  locoBody.castShadow = true;
  loco.add(locoBody);
  const boiler = new THREE.Mesh(
    new THREE.CylinderGeometry(0.6, 0.6, 2.0, 16),
    new THREE.MeshStandardMaterial({ color: 0x0a0a1a, roughness: 0.3, metalness: 0.8 })
  );
  boiler.rotation.z = Math.PI / 2;
  boiler.position.set(0, 1.5, 0);
  boiler.castShadow = true;
  loco.add(boiler);
  const cab = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 1.2, 1.0),
    new THREE.MeshStandardMaterial({ color: 0x1a1a2e, roughness: 0.4, metalness: 0.6 })
  );
  cab.position.set(-1.0, 1.8, 0);
  cab.castShadow = true;
  loco.add(cab);
  for (let wx of [-0.9, 0, 0.9]) {
    const wheel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.45, 0.15, 16),
      new THREE.MeshStandardMaterial({ color: 0x333333, roughness: 0.5, metalness: 0.5 })
    );
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(wx, 0.5, 0.65);
    wheel.castShadow = true;
    loco.add(wheel);
    const wheel2 = wheel.clone();
    wheel2.position.z = -0.65;
    loco.add(wheel2);
  }
  trainGroup.add(loco);

  // Cars
  const carTypes = [
    { color: 0x8b4513, len: 4.0 },
    { color: 0x556b2f, len: 3.5 },
    { color: 0xcd853f, len: 4.0 },
    { color: 0x2f4f4f, len: 3.5 },
  ];
  const cars = [];
  let carPos = -2.5;
  for (let ct of carTypes) {
    const car = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(ct.len, 1.5, 1.1),
      new THREE.MeshStandardMaterial({ color: ct.color, roughness: 0.7, metalness: 0.1 })
    );
    body.position.y = 1.0;
    body.castShadow = true;
    car.add(body);
    for (let tx of [-ct.len/2 + 0.5, ct.len/2 - 0.5]) {
      const truck = new THREE.Group();
      for (let wz of [-0.55, 0.55]) {
        const wheel = new THREE.Mesh(
          new THREE.CylinderGeometry(0.3, 0.3, 0.1, 12),
          new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.5, metalness: 0.5 })
        );
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(tx, 0.35, wz);
        wheel.castShadow = true;
        truck.add(wheel);
      }
      car.add(truck);
    }
    car.position.x = carPos;
    trainGroup.add(car);
    cars.push({ group: car, length: ct.len });
    carPos -= ct.len + 0.3;
  }

  // Train animation
  let trainProgress = 0;
  const trainSpeed = 0.0008;
  const trainRef = { loco, cars, trainGroup, trackCurve, trainProgress };

  // --- Camera path: orbit the loop ---
  const camPoints = [];
  for (let i = 0; i <= 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    const r = 22;
    camPoints.push(V(
      trackCenter.x + r * Math.cos(a),
      8 + 4 * Math.sin(a * 0.5),
      trackCenter.z + r * Math.sin(a)
    ));
  }
  const camCurve = new THREE.CatmullRomCurve3(camPoints, true);
  const focusTarget = new THREE.Vector3();

  const DUR = 40.75;
  return {
    dur: DUR,
    update(ts, tc) {
      const t = ts % DUR;

      // Train movement
      trainRef.trainProgress = (trainRef.trainProgress + trainSpeed) % 1;
      const pt = trainRef.trackCurve.getPointAt(trainRef.trainProgress);
      const tangent = trainRef.trackCurve.getTangentAt(trainRef.trainProgress);
      const angle = Math.atan2(tangent.z, tangent.x);
      trainRef.trainGroup.position.copy(pt);
      trainRef.trainGroup.rotation.y = angle;

      // Camera: slow orbit
      const camT = (t / DUR) * 0.5;
      const camPt = camCurve.getPointAt(camT % 1);
      camera.position.lerp(camPt, 0.05);
      focusTarget.lerp(pt, 0.05);
      camera.lookAt(focusTarget);

      renderer.render(scene, camera);
    },
    camAt(t) {
      const camT = (t / DUR) * 0.5;
      const camPt = camCurve.getPointAt(camT % 1);
      const pt = trainRef.trackCurve.getPointAt((t / DUR * 0.5) % 1);
      return [camPt.x, camPt.y, camPt.z, pt.x, pt.y, pt.z, 50];
    },
    cuts: [],
    noDof: [],
    mbMin: () => 4,
  };
}