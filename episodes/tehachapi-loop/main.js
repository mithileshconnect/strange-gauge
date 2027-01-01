import * as THREE from 'three';
import { build } from './film.js';
import * as L from './core/layout.js';

async function main() {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1920;
  document.body.appendChild(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setSize(1080, 1920, false);
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;

  const ctx = { 
    scene: new THREE.Scene(), 
    renderer, 
    camera: new THREE.PerspectiveCamera(50, 1080/1920, 0.1, 5000),
    // Mock methods expected by engine kits
    keepAlpha: () => {},
  };
  ctx.camera.position.set(0, 5, 20);
  const film = await build(ctx);
  L.loadTimelineSync(await (await fetch('./timeline.json')).json());
  const dur = film.dur || L.DUR;
  console.log('Film duration:', dur);

  // Expose for render script
  window.film = film;
  window.renderer = renderer;
  window.camera = ctx.camera;

  // Auto-render loop for verification
  let lastTime = 0;
  function animate(time) {
    const dt = (time - lastTime) / 1000;
    lastTime = time;
    if (film.update) film.update(time / 1000, time / 1000);
    renderer.render(ctx.scene, ctx.camera);
    if (time / 1000 < dur) requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);
}
main().catch(e => { console.error(e); });