// Petal Post — delivery vehicles (original low-poly models built from simple shapes).
// Each faces +Z, units are metres, wheels are groups marked userData.wheel (and the first two are
// named wheelFront / wheelRear) so the game can spin them. Colours come from the same picker as the scooter.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { create as createScooter, OPTIONS as SCOOTER_OPTIONS, DEFAULTS } from './scooter.js';

export const TITLE = 'Delivery vehicles';
export const LEGEND = 'Left to right: delivery bicycle with basket, the scooter, cargo trike, delivery motorbike, kei van.';
export const VIEW = { target: [0, 0.8, 0], home: [4, 4, 9] };
export const OPTIONS = SCOOTER_OPTIONS;
export { DEFAULTS };

// how each one drives: speeds in m/s, turn rate, how hard the parcel gets shaken, collision radius
export const KINDS = {
  scooter:   { label: 'Scooter',    note: 'All-rounder',                 seat: [0.8, -0.36], cruise: 13,   boost: 21, accel: 5.5, turn: 1.7,  frag: 1.0,  r: 0.7, cam: 5.2, camY: 2.6 },
  bicycle:   { label: 'Bicycle',    note: 'Slow, nimble, gentle ride',   seat: [0.88, -0.2], cruise: 10,   boost: 16, accel: 7.5, turn: 2.3,  frag: 0.75, r: 0.6, cam: 4.8, camY: 2.5 },
  trike:     { label: 'Cargo trike',note: 'Steady, parcels stay safe',   seat: [0.83, -0.06], cruise: 11.5, boost: 18, accel: 4.5, turn: 1.45, frag: 0.6,  r: 0.9, cam: 5.6, camY: 2.8 },
  motorbike: { label: 'Motorbike',  note: 'Fastest, parcels rattle',     seat: [0.94, -0.32], cruise: 16,   boost: 26, accel: 6.5, turn: 1.55, frag: 1.3,  r: 0.75, cam: 5.6, camY: 2.6 },
  van:       { label: 'Kei van',    note: 'Quick, enclosed, wide turns', cruise: 14.5, boost: 22, accel: 4.2, turn: 1.2,  frag: 0.5,  r: 1.15, cam: 7.2, camY: 3.3 },
  truck:     { label: 'Delivery truck', note: 'Needs 2 players · big pay, shared', crew: true, cruise: 13.5, boost: 19, accel: 3.4, turn: 1.0, frag: 0.35, r: 1.45, cam: 9.5, camY: 4.4 },
};
// garage prices in coins (the bicycle is free: every rider starts on one)
export const PRICES = { bicycle: 0, scooter: 250, trike: 500, motorbike: 900, van: 1400, truck: 2200 };
export const ORDER = ['bicycle', 'scooter', 'trike', 'motorbike', 'van', 'truck'];

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0, flatShading: true, ...extra });
const rbox = (w, h, d, r = 0.04) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, Math.min(w, h, d) * 0.45));
const UP = new THREE.Vector3(0, 1, 0);
function kit(g, look){
  const M = {
    body: mat(look.body), trim: mat(look.trim, { roughness: 0.8 }), box: mat(look.box, { roughness: 0.7 }),
    tire: mat('#2a2522', { roughness: 0.95 }), metal: mat('#c9c4bd', { metalness: 0.6, roughness: 0.35 }), dark: mat('#3a3633', { roughness: 0.6 }),
    glass: mat('#9fc3d6', { roughness: 0.12, metalness: 0.2 }), light: mat('#fff4c2', { emissive: '#ffe9a0', emissiveIntensity: 0.9 }),
    tail: mat('#ff5a4a', { emissive: '#ff3020', emissiveIntensity: 0.7 }), petal: mat('#f7a8c4'), centre: mat('#f2d04c'), wicker: mat('#c9a46a', { roughness: 0.9 }),
  };
  const add = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0, p = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); p.add(o); return o; };
  const rod = (a, b, r, m, p = g) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
    const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, A.distanceTo(B), 8), m);
    o.position.copy(A).add(B).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(UP, B.clone().sub(A).normalize()); p.add(o); return o;
  };
  let wheels = 0;
  const wheel = (x, z, R, thick = 0.07, hub = 0.1) => {
    const w = new THREE.Group(); w.position.set(x, R, z); w.userData.wheel = true; w.name = wheels === 0 ? 'wheelFront' : wheels === 1 ? 'wheelRear' : 'wheel'; wheels++; g.add(w);
    add(new THREE.TorusGeometry(R - thick, thick, 6, 16), M.tire, 0, 0, 0, 0, Math.PI / 2, 0, w);
    add(new THREE.CylinderGeometry(hub, hub, thick * 1.4, 10), M.metal, 0, 0, 0, 0, 0, Math.PI / 2, w);
    if (R > 0.3) for (let i = 0; i < 6; i++) add(new THREE.BoxGeometry(0.01, R * 1.8 - thick * 2, 0.01), M.metal, 0, 0, 0, i * Math.PI / 6, 0, 0, w);   // spokes
    return w;
  };
  const emblem = (x, y, z, ry = 0, s = 1) => {
    const e = new THREE.Group(); e.position.set(x, y, z); e.rotation.y = ry; e.scale.setScalar(s); g.add(e);
    for (let i = 0; i < 5; i++){ const a = i / 5 * Math.PI * 2 + Math.PI / 2; add(new THREE.CylinderGeometry(0.042, 0.042, 0.012, 10), M.petal, Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0, Math.PI / 2, 0, 0, e); }
    add(new THREE.CylinderGeometry(0.022, 0.022, 0.016, 8), M.centre, 0, 0, 0.003, Math.PI / 2, 0, 0, e);
  };
  return { M, add, rod, wheel, emblem };
}

// Upright town bicycle with a wicker front basket and a small box on the rear rack
export function createBicycle(look = DEFAULTS){
  const g = new THREE.Group(); g.name = 'bicycle';
  const { M, add, rod, wheel, emblem } = kit(g, look);
  const R = 0.34, zF = 0.55, zR = -0.52;
  wheel(0, zF, R, 0.035, 0.05); wheel(0, zR, R, 0.035, 0.05);
  // frame (step-through)
  rod([0, R, zR], [0, 0.62, -0.18], 0.025, M.body);                 // seat stay
  rod([0, 0.34, -0.1], [0, 0.62, -0.18], 0.028, M.body);            // seat tube
  rod([0, 0.34, -0.1], [0, 0.82, 0.42], 0.03, M.body);              // down tube
  rod([0, R, zR], [0, 0.34, -0.1], 0.022, M.body);                  // chain stay
  rod([0.04, R, zF], [0, 0.85, 0.44], 0.02, M.metal); rod([-0.04, R, zF], [0, 0.85, 0.44], 0.02, M.metal);   // fork
  rod([0, 0.85, 0.44], [0, 1.0, 0.38], 0.022, M.metal);             // stem
  rod([-0.28, 1.0, 0.32], [0.28, 1.0, 0.32], 0.016, M.metal);       // handlebar
  rod([-0.3, 1.0, 0.32], [-0.22, 1.0, 0.32], 0.026, M.trim); rod([0.22, 1.0, 0.32], [0.3, 1.0, 0.32], 0.026, M.trim);
  add(rbox(0.16, 0.06, 0.26), M.trim, 0, 0.82, -0.2);              // saddle
  rod([0, 0.62, -0.18], [0, 0.79, -0.2], 0.018, M.metal);
  add(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 12), M.metal, 0.06, 0.34, -0.1, 0, 0, Math.PI / 2);   // chainring
  add(new THREE.TorusGeometry(R + 0.02, 0.025, 4, 12, Math.PI * 0.6), M.body, 0, R, zF, Math.PI * 0.2, Math.PI / 2, 0);   // mudguards
  add(new THREE.TorusGeometry(R + 0.02, 0.025, 4, 12, Math.PI * 0.6), M.body, 0, R, zR, Math.PI * 0.2, -Math.PI / 2, 0);
  // wicker basket at the front, headlight under it
  add(rbox(0.38, 0.24, 0.3, 0.03), M.wicker, 0, 0.98, 0.62);
  add(new THREE.BoxGeometry(0.32, 0.02, 0.24), M.dark, 0, 1.1, 0.62);
  add(new THREE.CylinderGeometry(0.045, 0.045, 0.05, 10), M.light, 0, 0.82, 0.56, Math.PI / 2);
  // rear rack and delivery box
  add(new THREE.BoxGeometry(0.3, 0.02, 0.4), M.metal, 0, 0.72, -0.5);
  add(rbox(0.42, 0.34, 0.4, 0.05), M.box, 0, 0.9, -0.5);
  add(rbox(0.44, 0.05, 0.42, 0.02), M.body, 0, 1.06, -0.5);
  add(rbox(0.12, 0.04, 0.03, 0.01), M.tail, 0, 0.78, -0.72);
  emblem(0, 0.9, -0.705, Math.PI, 0.9);
  return g;
}

// Three-wheeled cargo trike: one wheel in front, two under a big cargo box behind the rider
export function createTrike(look = DEFAULTS){
  const g = new THREE.Group(); g.name = 'trike';
  const { M, add, rod, wheel, emblem } = kit(g, look);
  const R = 0.27;
  wheel(0, 0.85, R); wheel(-0.55, -0.62, R); wheel(0.55, -0.62, R);
  add(rbox(0.36, 0.5, 0.1, 0.03), M.body, 0, 0.66, 0.6, -0.25);     // leg shield
  rod([0, R, 0.85], [0, 0.7, 0.66], 0.03, M.metal);
  rod([0, 0.6, 0.66], [0, 1.08, 0.56], 0.035, M.body);
  add(rbox(0.24, 0.14, 0.16), M.body, 0, 1.1, 0.6);
  add(new THREE.CylinderGeometry(0.055, 0.055, 0.03, 12), M.light, 0, 1.1, 0.685, Math.PI / 2);
  rod([-0.3, 1.14, 0.56], [0.3, 1.14, 0.56], 0.018, M.metal);
  rod([-0.36, 1.14, 0.56], [-0.25, 1.14, 0.56], 0.03, M.trim); rod([0.25, 1.14, 0.56], [0.36, 1.14, 0.56], 0.03, M.trim);
  add(rbox(0.38, 0.08, 0.7, 0.03), M.trim, 0, 0.33, 0.2);          // floor
  add(rbox(0.42, 0.36, 0.5, 0.1), M.body, 0, 0.55, -0.08);         // seat cowl
  add(rbox(0.34, 0.09, 0.42), M.trim, 0, 0.77, -0.06);              // seat
  rod([-0.55, R, -0.62], [0.55, R, -0.62], 0.03, M.metal);           // rear axle
  add(rbox(1.0, 0.06, 0.82, 0.02), M.dark, 0, 0.52, -0.66);         // cargo bed
  add(rbox(0.96, 0.62, 0.78, 0.06), M.box, 0, 0.86, -0.66);         // cargo box
  add(rbox(1.0, 0.07, 0.82, 0.03), M.body, 0, 1.19, -0.66);
  for (const s of [-1, 1]) add(new THREE.TorusGeometry(R + 0.03, 0.04, 4, 10, Math.PI * 0.75), M.body, s * 0.55, R, -0.62, Math.PI * 0.125, Math.PI / 2, 0);
  for (const s of [-1, 1]) add(rbox(0.12, 0.05, 0.03, 0.01), M.tail, s * 0.36, 0.62, -1.08);
  emblem(0, 0.88, -1.06, Math.PI, 1.6); emblem(0.485, 0.88, -0.66, Math.PI / 2, 1.3); emblem(-0.485, 0.88, -0.66, -Math.PI / 2, 1.3);
  return g;
}

// Delivery motorbike: sportier, with a front fairing and a big top box
export function createMotorbike(look = DEFAULTS){
  const g = new THREE.Group(); g.name = 'motorbike';
  const { M, add, rod, wheel, emblem } = kit(g, look);
  const R = 0.31, zF = 0.72, zR = -0.62;
  wheel(0, zF, R, 0.09, 0.12); wheel(0, zR, R, 0.09, 0.12);
  rod([0.08, R, zF], [0.06, 0.86, 0.52], 0.03, M.metal); rod([-0.08, R, zF], [-0.06, 0.86, 0.52], 0.03, M.metal);
  add(new THREE.TorusGeometry(R + 0.03, 0.05, 4, 10, Math.PI * 0.55), M.body, 0, R, zF, Math.PI * 0.22, Math.PI / 2, 0);
  add(rbox(0.36, 0.34, 0.66, 0.12), M.dark, 0, 0.5, 0.02);          // engine
  for (const x of [-0.2, 0.2]) add(new THREE.CylinderGeometry(0.08, 0.08, 0.12, 10), M.metal, x, 0.48, 0.12, 0, 0, Math.PI / 2);
  add(rbox(0.36, 0.26, 0.6, 0.12), M.body, 0, 0.84, 0.18);          // tank
  add(rbox(0.3, 0.1, 0.56), M.trim, 0, 0.88, -0.32);                 // seat
  add(rbox(0.32, 0.22, 0.6, 0.08), M.body, 0, 0.74, -0.42);          // tail section
  add(rbox(0.46, 0.4, 0.2, 0.1), M.body, 0, 1.04, 0.56, -0.35);      // fairing
  add(rbox(0.36, 0.2, 0.04, 0.02), M.glass, 0, 1.3, 0.5, -0.5);      // windscreen
  add(new THREE.CylinderGeometry(0.07, 0.07, 0.04, 12), M.light, 0, 1.0, 0.68, Math.PI / 2);
  rod([-0.34, 1.12, 0.44], [0.34, 1.12, 0.44], 0.02, M.metal);
  rod([-0.38, 1.12, 0.44], [-0.27, 1.12, 0.44], 0.032, M.trim); rod([0.27, 1.12, 0.44], [0.38, 1.12, 0.44], 0.032, M.trim);
  rod([0.2, 0.36, -0.05], [0.2, 0.5, -0.78], 0.045, M.metal);       // exhaust
  add(new THREE.BoxGeometry(0.44, 0.03, 0.44), M.metal, 0, 0.9, -0.74);
  add(rbox(0.56, 0.46, 0.5, 0.06), M.box, 0, 1.15, -0.74);
  add(rbox(0.58, 0.06, 0.52, 0.02), M.body, 0, 1.33, -0.74);
  add(rbox(0.16, 0.05, 0.04, 0.015), M.tail, 0, 0.8, -0.73);
  emblem(0, 1.13, -0.995, Math.PI, 1.1);
  return g;
}

// Kei van: a tiny boxy delivery van with sliding side door, roof rack lights and the petal logo
export function createVan(look = DEFAULTS){
  const g = new THREE.Group(); g.name = 'van';
  const { M, add, wheel, emblem } = kit(g, look);
  const R = 0.3;
  wheel(-0.68, 1.0, R, 0.1, 0.13); wheel(-0.68, -1.0, R, 0.1, 0.13); wheel(0.68, 1.0, R, 0.1, 0.13); wheel(0.68, -1.0, R, 0.1, 0.13);
  const white = mat('#f5f0e6', { roughness: 0.4 });
  add(rbox(1.42, 0.5, 3.3, 0.1), white, 0, 0.6, 0);                  // lower body
  add(rbox(1.42, 0.95, 2.6, 0.14), M.box, 0, 1.3, -0.3);            // cargo box (box colour)
  add(rbox(1.36, 0.75, 0.75, 0.16), white, 0, 1.2, 1.25);            // cab
  add(rbox(1.3, 0.5, 0.06, 0.03), M.glass, 0, 1.3, 1.6, -0.25);      // windscreen
  for (const s of [-1, 1]) add(rbox(0.04, 0.4, 0.6, 0.02), M.glass, s * 0.69, 1.32, 1.22);
  add(rbox(1.44, 0.16, 3.32, 0.05), M.body, 0, 0.88, 0);            // colour stripe
  add(rbox(1.2, 0.08, 0.06, 0.02), M.dark, 0, 0.55, 1.66);          // grille
  for (const s of [-1, 1]){ add(rbox(0.24, 0.14, 0.05, 0.03), M.light, s * 0.5, 0.75, 1.65); add(rbox(0.14, 0.3, 0.05, 0.02), M.tail, s * 0.6, 0.9, -1.64); }
  add(rbox(1.44, 0.18, 0.1, 0.04), M.dark, 0, 0.42, 1.66); add(rbox(1.44, 0.18, 0.1, 0.04), M.dark, 0, 0.42, -1.66);   // bumpers
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.02, 0.8, 0.02), M.dark, s * 0.715, 1.3, 0.2);                   // sliding door line
  add(new THREE.BoxGeometry(0.02, 0.06, 0.25), M.dark, 0.72, 1.25, 0.05);
  add(rbox(1.1, 0.06, 1.8, 0.02), M.metal, 0, 1.82, -0.3);          // roof rack
  for (const s of [-1, 1]) emblem(s * 0.715, 1.35, -0.6, s * Math.PI / 2, 3.2);
  emblem(0, 1.35, -1.605, Math.PI, 2.4);
  return g;
}

// Delivery truck: a small cab-over box truck with dual rear wheels and a big petal-logo cargo box.
// It needs a crew of two: one player drives, a second rides along and carries the orders.
export function createTruck(look = DEFAULTS){
  const g = new THREE.Group(); g.name = 'truck';
  const { M, add, wheel, emblem } = kit(g, look);
  const R = 0.38;
  for (const s of [-1, 1]){ wheel(s * 0.82, 1.55, R, 0.12, 0.16); wheel(s * 0.8, -1.15, R, 0.12, 0.16); wheel(s * 1.02, -1.15, R, 0.1, 0.14); }
  const white = mat('#f5f0e6', { roughness: 0.4 });
  add(rbox(1.5, 0.2, 4.6, 0.04), M.dark, 0, 0.5, -0.05);                // chassis
  add(rbox(1.84, 1.3, 1.25, 0.18), white, 0, 1.3, 1.6);                 // cab, flat-nosed
  add(rbox(1.86, 0.28, 1.27, 0.08), M.body, 0, 0.82, 1.6);              // cab stripe in the body colour
  add(rbox(1.7, 0.62, 0.06, 0.04), M.glass, 0, 1.62, 2.21);             // windscreen
  for (const s of [-1, 1]){ add(rbox(0.05, 0.5, 0.75, 0.03), M.glass, s * 0.92, 1.6, 1.68); add(rbox(0.06, 0.32, 0.06, 0.02), M.dark, s * 1.02, 1.6, 2.2); add(rbox(0.05, 0.22, 0.14, 0.02), M.glass, s * 1.05, 1.62, 2.22); }
  add(rbox(1.5, 0.18, 0.06, 0.03), M.dark, 0, 0.98, 2.23);              // grille
  for (const s of [-1, 1]){ add(rbox(0.3, 0.16, 0.06, 0.04), M.light, s * 0.66, 0.86, 2.23); add(rbox(0.16, 0.34, 0.06, 0.02), M.tail, s * 0.82, 0.9, -2.38); }
  add(rbox(1.9, 0.2, 0.14, 0.05), M.dark, 0, 0.6, 2.25);                // front bumper
  add(rbox(2.0, 1.75, 3.25, 0.12), M.box, 0, 1.6, -0.75);               // cargo box (box colour)
  add(rbox(2.02, 0.12, 3.27, 0.04), M.body, 0, 0.78, -0.75);            // box skirt stripe
  add(rbox(2.04, 0.08, 3.29, 0.03), M.metal, 0, 2.48, -0.75);           // roof trim
  for (const x of [-0.5, 0.5]) add(new THREE.BoxGeometry(0.03, 1.6, 0.03), M.metal, x, 1.6, -2.39);   // rear doors
  add(new THREE.BoxGeometry(0.03, 1.6, 0.03), M.dark, 0, 1.6, -2.39);
  add(rbox(1.7, 0.1, 0.25, 0.03), M.metal, 0, 0.62, -2.45);            // rear step
  for (const s of [-1, 1]) emblem(s * 1.015, 1.7, -0.8, s * Math.PI / 2, 4.6);
  emblem(0, 1.75, -2.385, Math.PI, 3);
  return g;
}

const MAKERS = { scooter: createScooter, bicycle: createBicycle, trike: createTrike, motorbike: createMotorbike, van: createVan, truck: createTruck };
export function createVehicle(kind = 'scooter', look = DEFAULTS){ return (MAKERS[kind] || createScooter)(look); }

// viewer: all five side by side
export function create(look = DEFAULTS){
  const g = new THREE.Group();
  [['bicycle', -4.2], ['scooter', -2.2], ['trike', 0], ['motorbike', 2.3], ['van', 5], ['truck', 8.6]].forEach(([k, x]) => { const v = createVehicle(k, look); v.position.x = x; v.rotation.y = -0.5; g.add(v); });
  return g;
}
