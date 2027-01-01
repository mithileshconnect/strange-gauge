// view.js: the display transform of our Blender films on a three.js float target.
// The Empty Bed was rendered with ONE display transform and no grade: scene-linear light x exposure -> Khronos PBR Neutral -> sRGB
// (blender/look.py: view_transform "Khronos PBR Neutral", look "None", gamma 1). PBR Neutral keeps a surface colour as it was painted
// up to 0.76 and only then rolls the highlight off toward white; an exponential curve with a saturation and contrast grade behind it
// (what the host engine does by default) pushes every lit colour toward its primary. That difference is a cause, not a filter.
// The curve is the reference formula published by Khronos (PBR Neutral tone mapper, Apache-2.0).
//
// export function makeView(THREE, renderer, w, h) -> { apply(target, gain, host), on }
//   apply   rewrites `target` (scene-linear RGB, alpha = 1 world / 0 character) so that a host whose last pass shows 1 - exp(-c * host)
//           ends with neutral(c * gain) on the world; characters (alpha 0) are not touched. With host = 0 the target holds neutral(c * gain) itself.
//   on      false = apply does nothing (the host's plain look)
const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
export const NEUTRAL = `vec3 gwNeutral(vec3 c){ float x = min(c.r, min(c.g, c.b)), off = x < .08 ? x - 6.25 * x * x : .04; c -= off;
  float pk = max(c.r, max(c.g, c.b)); if (pk < .76) return c; float d = .24, np = 1. - d * d / (pk + d - .76); c *= np / pk;
  return mix(c, vec3(np), 1. - 1. / (.15 * (pk - np) + 1.)); }`;
const FS = `precision highp float; varying vec2 vUv; uniform sampler2D tCol; uniform float gain, host;
${NEUTRAL}
void main(){ vec4 s = texture2D(tCol, vUv); vec3 n = clamp(gwNeutral(max(s.rgb, 0.) * gain), 0., .9995);
  vec3 o = host > 0. ? -log(1. - n) / host : n; gl_FragColor = vec4(mix(s.rgb, o, s.a), s.a); }`;
const FS_BACK = 'precision highp float; varying vec2 vUv; uniform sampler2D tCol; void main(){ gl_FragColor = texture2D(tCol, vUv); }';

export function makeView(THREE, renderer, w, h) {
  const tmp = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
  const stage = new THREE.Scene(), eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); stage.add(sheet);
  const mk = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ uniforms, fragmentShader, vertexShader: VS, depthWrite: false, depthTest: false });
  const mV = mk(FS, { tCol: { value: null }, gain: { value: 1 }, host: { value: 1 } }), mB = mk(FS_BACK, { tCol: { value: tmp.texture } });
  const draw = (m, to) => { sheet.material = m; renderer.setRenderTarget(to); renderer.render(stage, eye); };
  const V = { on: false,
    apply(target, gain = 1, host = 1) { if (!V.on) return; const keep = renderer.getRenderTarget();
      mV.uniforms.tCol.value = target.texture; mV.uniforms.gain.value = gain; mV.uniforms.host.value = host; draw(mV, tmp); draw(mB, target); renderer.setRenderTarget(keep); } };
  return V;
}

// self-check of the curve in plain numbers: node view.js --selftest
export function neutral([r, g, b]) { const x = Math.min(r, g, b), off = x < .08 ? x - 6.25 * x * x : .04; let c = [r - off, g - off, b - off];
  const pk = Math.max(...c); if (pk < .76) return c; const d = .24, np = 1 - d * d / (pk + d - .76); c = c.map(v => v * np / pk);
  const k = 1 - 1 / (.15 * (pk - np) + 1); return c.map(v => v + (np - v) * k); }
if (typeof process !== 'undefined' && process.argv && process.argv.includes('--selftest')) {
  const near = (a, b) => Math.abs(a - b) < 1e-6, mid = neutral([.5, .3, .2]), hot = neutral([8, 1, 1]), big = neutral([1e4, 1e4, 1e4]);
  const ok = near(mid[0], .46) && near(mid[1], .26) && near(mid[2], .16) && hot[0] < 1 && hot[1] > 1 / 8 * hot[0] && big.every(v => v > .999 && v <= 1) && neutral([0, 0, 0]).every(v => v === 0);
  console.log('view selftest: ' + (ok ? 'pass' : 'FAIL'), mid, hot); process.exit(ok ? 0 : 1);
}
