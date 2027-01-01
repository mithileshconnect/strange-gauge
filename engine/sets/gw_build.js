// sets/gw_build.js: small builder for our sets on this engine. Own glue code: it uses the engine's shape helpers (kit/mat.js G) and changes no engine file.
// export function batcher() -> B. A set is built from hundreds of small parts; B collects them by material and makes ONE mesh per material (few draw calls, real geometry for shadows and ink).
//   B.at(matrix | null)                         every part added after this call is moved by the matrix (a wall built once, placed four times)
//   B.add(material, geometry, x, y, z, rx, ry, rz)   adds a geometry (it is consumed); UVs are rewritten in metres (G.boxUV) so library materials tile at true scale
//   B.box(material, w, h, d, x, y, z, r, ry)    a box centred at x, y, z; r > 0 rounds its edges (a bevel catches light and ink)
//   B.build(group, { cast = true, receive = true }) -> meshes (named by material)
// export function wearAll(wear, THREE, meshes, rules)   rules = [[/name/, options]]: puts look/wear.js on the meshes whose material name matches
import * as THREE from 'three';
import { G } from '../kit/mat.js';

export function batcher() {
  const by = new Map(); let T = null; const E = new THREE.Euler(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);
  const B = {
    at(m) { T = m; return B; },
    add(mat, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { if (geo.index) geo = geo.toNonIndexed();
      M.compose(new THREE.Vector3(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), one); geo.applyMatrix4(M); if (T) geo.applyMatrix4(T);
      for (const k of Object.keys(geo.attributes)) if (k !== 'position' && k !== 'normal') geo.deleteAttribute(k);
      G.boxUV(geo); if (!by.has(mat)) by.set(mat, []); by.get(mat).push(geo); return B; },
    box(mat, w, h, d, x, y, z, r = 0, ry = 0) { return B.add(mat, r > 0 ? G.rbox(w, h, d, r, 2) : new THREE.BoxGeometry(w, h, d), x, y, z, 0, ry, 0); },
    build(group, { cast = true, receive = true } = {}) { const out = [];
      for (const [mat, list] of by) { const m = new THREE.Mesh(G.merge(list), mat); m.castShadow = cast; m.receiveShadow = receive; m.name = mat.name || 'part'; group.add(m); out.push(m); list.forEach(g => g.dispose()); }
      by.clear(); return out; },
  };
  return B;
}

export function wearAll(wear, T3, meshes, rules) { for (const m of meshes) for (const [re, o] of rules) if (re.test(m.name)) { m.material = wear(T3, m.material, o); break; } }
