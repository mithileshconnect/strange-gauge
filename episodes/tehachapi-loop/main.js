import { createStage } from './core/stage.js';
import { build } from './film.js';
import * as L from './core/layout.js';

async function main() {
  const ctx = await createStage();
  const Q = new URLSearchParams(location.search);
  const m = 'film';
  const mod = await import('./film.js?v=' + (new URLSearchParams(location.search).get('v') || '1'));
  const film = await mod.build(ctx);
  L.loadTimelineSync(await (await fetch('./timeline.json')).json());
  const dur = film.dur || L.DUR;

  window.film = film;
  window.renderer = ctx.renderer;
  window.camera = ctx.camera;
  window.ctx = ctx;

  let lastTime = 0;
  function animate(time) {
    const dt = (time - lastTime) / 1000;
    lastTime = time;
    if (film.update) film.update(time / 1000, time / 1000);
    ctx.renderer.render(ctx.scene, ctx.camera);
    if (time / 1000 < dur) requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);
}
main().catch(e => { console.error(e); });