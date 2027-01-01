// Minimal express.js stub for old_loco.js compatibility
// Provides only the exports needed by old_loco.js

// Locomotive geometry constants (from engine's express.js LC)
export const LC = {
  AY: 2.25, BR: .775, XT: -.8, XD: 1.35, XS: 3.25,
  CABF: -1.25, CABR: -3.6, CABW: 1.35, FLOOR: 1.70,
  WINX: [-2.08, -2.78], RD: .8, HY: 3.59,
  FRONT: 5.95, PILC: 3.1, DRVC: -1.075, T0: -6.65, TA: 2.6, TB: 1.3,
  TRK: [-5.15, -8.15], REAR: -9.76, CPL: -4.0,
  TSPLIT: -3.85, ROOFY: 3.3,
  CABC: -2.425, STEP: [-3.3, 1.295, 1.2], GRAB: [-3.67, 1.9, 3.3, 1.32],
  LENS: [4.36, 3.59, 0], STACK: [3.25, 4.36, 0]
};

export const D_ENG = { xa: LC.PILC, xb: LC.DRVC, xF: LC.FRONT, xR: LC.CPL };
export const D_TEN = { xa: LC.TRK[0], xb: LC.TRK[1], xF: LC.CPL, xR: LC.REAR };

// Minimal geometry helpers
const PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const cyl = (r, h, seg = 24, open = false) => new THREE.CylinderGeometry(r, r, h, seg, 1, open);
const toZ = g => g.rotateX(Math.PI / 2);

// Heat ramp (copied from freight.js)
const HEAT = [[0, [0, 0, 0]], [.25, [.22, .014, .004]], [.5, [.85, .055, .01]], [.75, [1.7, .3, .035]], [1, [2.9, .9, .16]]];
export function heat(k, out = new THREE.Color()) {
  k = Math.min(1, Math.max(0, k));
  for (let i = 1; i < HEAT.length; i++) if (k <= HEAT[i][0]) {
    const [a, A] = HEAT[i - 1], [b, B] = HEAT[i], u = (k - a) / (b - a);
    return out.setRGB(A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u, A[2] + (B[2] - A[2]) * u);
  }
  return out.setRGB(...HEAT[HEAT.length - 1][1]);
}

// Wheel lists (copied from freight.js)
const ZW = 1.435 / 2 + .0425;
export const LOCO_WHEELS = {
  engine: [{ x: .15, r: .8, side: -1, z: ZW, w: .13, t: .075, top: 1.08, drv: true },
           { x: -2.30, r: .8, side: 1, z: ZW, w: .13, t: .075, top: 1.08, drv: true }],
  tender: [-5.15, -8.15].flatMap(tx => [
    { x: tx + .72, r: .42, side: -1, z: ZW, w: .11, t: .05, top: .62 },
    { x: tx - .72, r: .42, side: 1, z: ZW, w: .11, t: .05, top: .62 }
  ])
};

export const CAR_WHEELS = (xt = [3.05, -3.05], axb = .72, r = .42) =>
  xt.flatMap(tx => [{ x: tx + axb, r, side: -1, z: ZW, w: .11, t: .05, top: .62 },
                    { x: tx - axb, r, side: 1, z: ZW, w: .11, t: .05, top: .62 }]);

// Minimal stubs for other exports needed by old_loco.js
export const LM = () => ({});
export const splitLoco = () => ({});
export const chain = () => ({});
export const grime = () => ({});
export const glowSprite = () => ({});
export const cabPart = () => ({});
export const dropCab = () => ({});
export const buildCoach = () => ({});
export const additive = () => ({});
export const splitTris = () => ({});