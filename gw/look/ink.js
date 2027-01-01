// look/ink.js: ink line of the set, drawn from the depth buffer. Own code; needs only three.js.
// Measure (the one of our Blender compositor): e = |mean of the neighbours of 1/depth - 1/depth| x depth. Zero on any flat plane, small at a crease
// (two faces of one object meet), large at a silhouette (one object in front of another), and it does not grow with distance.
// The line is SELECTIVE, it is not one black border on everything:
//   silhouette   strength follows the depth gap behind the edge: a thing in front of a far wall gets the full line, a box that stands 10 cm in front
//                of a wall gets a light one
//   crease       edges inside one object, wall corners, furniture edges: a hairline at low strength (creaseK)
//   distance     full strength up to the plane the lens is focused on, falling to `back` behind it: background architecture is nearly free of line
//   colour       the line is the surface's own colour made darker (tone), not black: it reads as drawn shading
// Never on a character: the colour buffer's alpha is the character mask (1 = set, 0 = character) and a character's depth makes no line on the set.
// Characters keep their own outlines; this pass does not touch them.
//
// export function makeInk(THREE, renderer, w, h) -> { P, apply(target, depthTexture, camera, outW, focus) }
//   w, h    size of the HDR buffers (render size, with supersampling)
//   P       opacity 0..1 (0 = off) | width (px at 1080 wide, silhouettes) | sil [lo, hi] (e where a silhouette starts / is full) | silK its strength
//           crease [lo, hi] | creaseK | reach [from, to] x focus distance (line strength falls to `back` between them) | back 0..1
//           tone [r, g, b] (line = surface colour x tone) | local 0..1 (1 = toned surface colour, 0 = P.color) | color (linear THREE.Color)
//           fade [from, to] (m: no line at all beyond) | dark [lo, hi] (HDR luma: no line on black)
//   apply   draws the lines into `target` (the lit set before bloom and the display transform). outW = output width in px, focus = focus distance in m.
const VERT = 'varying vec2 vUv;\nvoid main() {\n  vUv = uv;\n  gl_Position = vec4(position.xy, 0.0, 1.0);\n}';
const DEPTH = `precision highp float; varying vec2 vUv; uniform sampler2D tCol, tDepth; uniform float near, far; uniform vec2 px;
float zOf(vec2 uv){ float d = texture2D(tDepth, uv).x; return max((near * far) / (far - (far - near) * d), .05); }`;
// pass 1: per pixel the silhouette strength (r), the nearest depth at the edge (g), the crease strength (b)
const FS_EDGE = DEPTH + `uniform vec2 crease, sil; uniform float tap;
void main(){
  float a0 = texture2D(tCol, vUv).a, z0 = zOf(vUv), i0 = 1. / z0, s = 0., zn = z0;
  if (a0 < .5) { gl_FragColor = vec4(0.); return; }
  for (int k = 0; k < 8; k++) { float an = float(k) * .7853982; vec2 uv = vUv + vec2(cos(an), sin(an)) * px * tap * (mod(float(k), 2.) < .5 ? 1. : 1.4142);
    float z = texture2D(tCol, uv).a < .5 ? z0 : zOf(uv); s += 1. / z; zn = min(zn, z); }   // a character's depth never makes a line on the set
  float e = abs(s / 8. - i0) * z0, kSil = smoothstep(sil.x, sil.y, e);
  gl_FragColor = vec4(kSil, zn, smoothstep(crease.x, crease.y, e / tap) * (1. - kSil), 1.);
}`;
// pass 2: the silhouette gets its width, both get their weight, the line goes into the picture as a darker tone of what is there
const FS_MIX = `precision highp float; varying vec2 vUv; uniform sampler2D tCol, tEdge; uniform vec2 px, fade, dark, reach;
uniform float width, opacity, silK, creaseK, back, local; uniform vec3 ink, tone;
void main(){
  vec4 c = texture2D(tCol, vUv); vec4 e0 = texture2D(tEdge, vUv); float s = e0.x * 2., zn = e0.y;
  for (int k = 0; k < 12; k++) { float an = float(k) * 2.39996, r = sqrt((float(k) + .5) / 12.) * width; vec4 e = texture2D(tEdge, vUv + vec2(cos(an), sin(an)) * px * r); s += e.x; if (e.x > .2) zn = min(zn, e.y); }
  float line = smoothstep(.08, .42, s / 14.);
  float w = mix(back, 1., 1. - smoothstep(reach.x, reach.y, zn));
  float a = clamp((line * silK + e0.z * creaseK) * w, 0., 1.);
  float l = dot(c.rgb, vec3(.2126, .7152, .0722));
  a *= (1. - smoothstep(fade.x, fade.y, zn)) * smoothstep(dark.x, dark.y, l) * step(.5, c.a) * opacity;
  gl_FragColor = vec4(mix(c.rgb, mix(ink, c.rgb * tone, local), a), c.a);
}`;
const FS_COPY = 'precision highp float; varying vec2 vUv; uniform sampler2D tCol; void main(){ gl_FragColor = texture2D(tCol, vUv); }';

export function makeInk(THREE, renderer, w, h) {
  const buffer = () => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
  const edge = buffer(), out = buffer(), stage = new THREE.Scene(), eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  stage.add(sheet);
  function shader(fragmentShader, uniforms) { const m = new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader }); m.depthTest = false; m.depthWrite = false; return m; }
  const P = { opacity: 1, color: new THREE.Color(.018, .012, .03), width: 1.1, sil: [.006, .07], silK: .75, crease: [.0008, .004], creaseK: .16, reach: [1.05, 1.5], back: .25,
    tone: [.30, .27, .36], local: .85, fade: [45, 170], dark: [.004, .03] };
  const v2 = () => ({ value: new THREE.Vector2() }), f = x => ({ value: x }), pxu = v2();
  const mE = shader(FS_EDGE, { tCol: f(null), tDepth: f(null), near: f(.1), far: f(1000), px: pxu, crease: v2(), sil: v2(), tap: f(1) });
  const mM = shader(FS_MIX, { tCol: f(null), tEdge: f(edge.texture), px: pxu, fade: v2(), dark: v2(), reach: v2(), width: f(1), opacity: f(1), silK: f(1), creaseK: f(0), back: f(1), local: f(1), ink: f(P.color), tone: f(new THREE.Vector3()) });
  const mC = shader(FS_COPY, { tCol: f(out.texture) });
  const pass = (m, target) => { sheet.material = m; renderer.setRenderTarget(target); renderer.render(stage, eye); };
  return { P,
    apply(target, depthTexture, camera, outW = 1080, focus = 6) {
      if (!(P.opacity > 0)) return;
      const keep = renderer.getRenderTarget(), k = w / outW, E = mE.uniforms, U = mM.uniforms;   // k = render px per output px: the line has the same width at every supersampling
      pxu.value.set(k / w, k / h);
      E.tCol.value = target.texture; E.tDepth.value = depthTexture; E.near.value = camera.near; E.far.value = camera.far; E.crease.value.set(...P.crease); E.sil.value.set(...P.sil);
      E.tap.value = Math.max(.6, 1 / k);   // with supersampling the edge is looked for 0.6 output px away: a hairline; never closer than one render px
      pass(mE, edge);
      U.tCol.value = target.texture; U.fade.value.set(...P.fade); U.dark.value.set(...P.dark); U.reach.value.set(P.reach[0] * focus, P.reach[1] * focus); U.width.value = P.width; U.opacity.value = P.opacity;
      U.silK.value = P.silK; U.creaseK.value = P.creaseK; U.back.value = P.back; U.local.value = P.local; U.tone.value.set(...P.tone);
      pass(mM, out); pass(mC, target);
      renderer.setRenderTarget(keep);
    } };
}
