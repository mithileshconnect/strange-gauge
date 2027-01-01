import { createStage } from './core/stage.js';
import { build } from './film.js';
import * as L from './core/layout.js';

async function main() {
  console.log('Creating stage...');
  const ctx = await createStage();
  console.log('Stage created, ctx:', Object.keys(ctx));
  
  const Q = new URLSearchParams(location.search);
  const mod = await import('./film.js?v=' + (new URLSearchParams(location.search).get('v') || '1'));
  console.log('Film module loaded, building...');
  
  try {
    const film = await mod.build(ctx);
    console.log('Film built successfully');
    L.loadTimelineSync(await (await fetch('./timeline.json')).json());
    const dur = film.dur || L.DUR;

    window.film = film;
    window.renderer = ctx.renderer;
    window.camera = ctx.camera;
    window.ctx = ctx;

    // Initial render to initialize renderer.info
    ctx.renderer.render(ctx.scene, ctx.camera);
    console.log('Initial render done, renderer.info:', ctx.renderer.info);

    let lastTime = 0;
    function animate(time) {
      const dt = (time - lastTime) / 1000;
      lastTime = time;
      if (film.update) film.update(time / 1000, time / 1000);
      ctx.renderer.render(ctx.scene, ctx.camera);
      if (time / 1000 < dur) requestAnimationFrame(animate);
    }
    requestAnimationFrame(animate);
  } catch (e) {
    console.error('Film build failed:', e);
    throw e;
  }
}
main().catch(e => { console.error('Main error:', e); });