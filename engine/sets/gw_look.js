// sets/gw_look.js: GURWO LOOK on the stage of this engine. Own glue code: it calls the stage's public ctx and changes no engine file.
// It adds to the engine's own look (light states, sky light, AO, fog, bloom, grade) what our Blender films had on top:
//   ink      the set gets an ink outline from the depth buffer (/gw/look/ink.js), never on a character
//   view     the set is shown through the display transform of our Blender films (/gw/look/view.js: Khronos PBR Neutral, no grade); the engine's own curve and grade are
//            cancelled exactly for the set, characters keep the engine's handling. States that do not come from a look keep the engine's plain look.
//   looks    a light state built from a look (/gw/look/looks.js): key light, two-colour air light (sky above, bounce below), haze, grade, ink
// export async function useLook(ctx) -> { ink, set(o) }   call once per film, before the first frame. set({ opacity, width, sil, silK, crease, creaseK, reach, back, tone, local, fade, dark, color }) changes the set's ink (never the characters').
// export function addState(ctx, name, state)              registers a light state (the engine's STATES format) with an optional `ink` field; ctx.setState(name) applies both.
// export async function lookState(ctx, name, look, o)     registers the light state `name` from a look: a name of /gw/look/looks.js or a look object; o = { base: engine state to start from,
//                                                          sun: unit vector TO the key light, shadow: { half, cx, cz, ... }, over: fields that replace the look's }. Returns the look used.
// URL: ?noview=1 shows the engine's own tone curve instead of the neutral transform (A/B still), ?ink=0..1 overrides the ink opacity (0 = the engine's plain look, for an A/B still), ?inkw= the width in px, ?lk={"json"} replaces fields of every look (tests only).
import * as L from '../core/layout.js';

const INK = {}, VIEW = {};   // state name -> ink parameters; state name -> true when the state uses the neutral display transform
const hex = c => '#' + c.map(v => Math.round(Math.min(1, Math.max(0, v)) ** (1 / 2.2) * 255).toString(16).padStart(2, '0')).join('');

export async function useLook(ctx) {
  if (ctx.gwLook) return ctx.gwLook;
  const { makeInk } = await import('/gw/look/ink.js'), { makeView } = await import('/gw/look/view.js'), view = makeView(ctx.THREE, ctx.renderer, ...ctx.post.size);
  const ink = makeInk(ctx.THREE, ctx.renderer, ...ctx.post.size), R = ctx.renderer, render = R.render.bind(R), Q = ctx.Q;
  let busy = false;
  // The post chain's first pass (AO + fog) writes the lit set into a float target. Right after it the ink goes into the same target, so depth of field, bloom and the grade treat the lines like the rest of the set.
  R.render = (scene, camera) => { render(scene, camera);
    if (busy || !camera.isOrthographicCamera) return; const m = scene.children[0] && scene.children[0].material;
    if (!m || !m.uniforms || !m.uniforms.aoStr) return; const target = R.getRenderTarget(); if (!target) return;
    busy = true; try { ink.apply(target, ctx.post.scene.depthTexture, ctx.camera, ctx.W, ctx.post.P.dofFocus); const e = ctx.post.P.expo; view.apply(target, e, e); } finally { busy = false; } };
  const set = (o = {}) => { for (const k in o) { if (k === 'color') ink.P.color.setRGB(...o.color); else ink.P[k] = o[k]; }
    if (Q.has('ink')) ink.P.opacity = +Q.get('ink'); if (Q.has('inkw')) ink.P.width = +Q.get('inkw'); };
  const base = { opacity: 1, width: 1.1, sil: [.006, .07], silK: .75, crease: [.0008, .004], creaseK: .16, reach: [1.05, 1.5], back: .25, tone: [.30, .27, .36], local: .85, fade: [45, 170], dark: [.004, .03], color: [.018, .012, .03] };   // a thin, selective, tinted line (look/ink.js)
  ctx.onState.push(name => { set({ ...base, ...(INK[name] || { opacity: 0 }) }); view.on = !!VIEW[name] && !Q.has('noview'); });   // a state without an `ink` field keeps the engine's plain look
  set({ ...base, opacity: 0 });
  return (ctx.gwLook = { ink, set, view });
}

export function addState(ctx, name, state) { const { ink, view, ...S } = state; L.STATES[name] = S; if (ink) INK[name] = ink; else delete INK[name]; VIEW[name] = !!view; }

export async function lookState(ctx, name, look, o = {}) {
  const THREE = ctx.THREE, { LOOKS, airScene } = await import('/gw/look/looks.js'); await useLook(ctx);
  const K = { ...(typeof look === 'string' ? LOOKS[look] : look), ...(o.over || {}), ...(ctx.Q.has('lk') ? JSON.parse(ctx.Q.get('lk')) : {}) };
  if (!K.key) throw new Error('gw_look: unknown look ' + look);
  const base = L.STATES[o.base || (K.night ? 'moon' : 'kitchen')];
  ctx.envs[name] = ctx.pmrem.fromScene(airScene(THREE, K.sky, K.ground)).texture;
  addState(ctx, name, { ...base, sun: o.sun || base.sun, col: K.key, I: K.keyI, env: K.air, fog: [hex(K.haze.color), K.haze.density], night: K.night ? 1 : 0, lamps: K.lamps ?? 1, clouds: 0,
    // no grade: the engine's saturation, contrast, split tone and lift are set to neutral; bloom starts where the display is nearly white (lamps, glints)
    post: { ...base.post, fogH: 0, fogMax: K.haze.max, rays: 0, expo: K.expo, sat: 1, contrast: 0, split: 0, lift: 0, tint: [1, 1, 1], sharp: 0, bloom: K.bloom, thr: 3.6 / K.expo, vig: K.vig, aoStr: K.ao[0], aoRad: K.ao[1] },
    shadow: o.shadow || base.shadow, puppet: K.puppet, ink: K.ink || {}, view: true, label: K.label });
  return K;
}
