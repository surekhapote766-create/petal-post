// Petal Post — delivery scooter (original low-poly model, built from simple shapes)
// Faces +Z. Units are metres. Wheels are named 'wheelFront' / 'wheelRear' for animation.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const TITLE = 'Delivery scooter';

export const OPTIONS = {
  body: { label: 'Body colour', choices: ['#e8504a', '#f29a38', '#f2c94c', '#6cc07a', '#4aa8d8', '#5b6ee1', '#c46fd8', '#f5f0e6'] },
  trim: { label: 'Seat and trim', choices: ['#3b2a22', '#2b2f3a', '#7a4a2a', '#e9e2d0'] },
  box:  { label: 'Delivery box', choices: ['#f5efe2', '#c9a46a', '#e8504a', '#3b2a22'] },
};
export const DEFAULTS = { body: '#e8504a', trim: '#3b2a22', box: '#f5efe2' };

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0, flatShading: true, ...extra });
const rbox = (w, h, d, r = 0.04) => new RoundedBoxGeometry(w, h, d, 2, r);
const UP = new THREE.Vector3(0, 1, 0);

export function create({ body, trim, box } = DEFAULTS){
  const g = new THREE.Group();
  g.name = 'scooter';
  const M = {
    body: mat(body),
    trim: mat(trim, { roughness: 0.8 }),
    tire: mat('#2a2522', { roughness: 0.95 }),
    metal: mat('#c9c4bd', { metalness: 0.6, roughness: 0.35 }),
    box: mat(box, { roughness: 0.7 }),
    light: mat('#fff4c2', { emissive: '#ffe9a0', emissiveIntensity: 0.9 }),
    tail: mat('#ff5a4a', { emissive: '#ff3020', emissiveIntensity: 0.7 }),
    petal: mat('#f7a8c4'),
    petalCentre: mat('#f2d04c'),
  };
  const add = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0, parent = g) => {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z); mesh.rotation.set(rx, ry, rz);
    parent.add(mesh); return mesh;
  };
  const rod = (a, b, r, m, parent = g) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, A.distanceTo(B), 8), m);
    mesh.position.copy(A).add(B).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(UP, B.clone().sub(A).normalize());
    parent.add(mesh); return mesh;
  };

  // ---- wheels ----
  const R = 0.27, zF = 0.62, zR = -0.58;
  const wheel = (z, name) => {
    const w = new THREE.Group(); w.name = name; w.position.set(0, R, z); g.add(w);
    add(new THREE.TorusGeometry(R - 0.07, 0.07, 6, 14), M.tire, 0, 0, 0, 0, Math.PI / 2, 0, w);
    add(new THREE.CylinderGeometry(0.11, 0.11, 0.1, 10), M.metal, 0, 0, 0, 0, 0, Math.PI / 2, w);
    return w;
  };
  wheel(zF, 'wheelFront');
  wheel(zR, 'wheelRear');

  // ---- front: fork, fender, leg shield, steering, headlight ----
  rod([0.07, R, zF], [0.05, 0.62, 0.5], 0.022, M.metal);
  rod([-0.07, R, zF], [-0.05, 0.62, 0.5], 0.022, M.metal);
  add(new THREE.TorusGeometry(R + 0.03, 0.045, 4, 10, Math.PI * 0.65), M.body, 0, R, zF, Math.PI * 0.175, Math.PI / 2, 0);
  add(rbox(0.3, 0.2, 0.18), M.body, 0, 0.38, 0.4);                    // apron
  add(rbox(0.42, 0.58, 0.08, 0.03), M.body, 0, 0.66, 0.38, -0.25);    // leg shield
  rod([0, 0.6, 0.5], [0, 1.04, 0.42], 0.035, M.body);                 // steering column
  add(rbox(0.24, 0.14, 0.16), M.body, 0, 1.07, 0.44);                 // headlight housing
  add(new THREE.CylinderGeometry(0.055, 0.055, 0.03, 12), M.light, 0, 1.07, 0.525, Math.PI / 2);
  rod([-0.3, 1.11, 0.4], [0.3, 1.11, 0.4], 0.018, M.metal);           // handlebar
  rod([-0.36, 1.11, 0.4], [-0.25, 1.11, 0.4], 0.03, M.trim);          // grips
  rod([0.25, 1.11, 0.4], [0.36, 1.11, 0.4], 0.03, M.trim);
  for (const s of [-1, 1]){                                           // mirrors
    rod([s * 0.2, 1.12, 0.41], [s * 0.27, 1.3, 0.43], 0.01, M.metal);
    add(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 10), M.metal, s * 0.27, 1.33, 0.43, Math.PI / 2);
  }

  // ---- middle and rear: floorboard, body cowl, seat, exhaust, tail light ----
  add(rbox(0.34, 0.07, 0.62, 0.03), M.trim, 0, 0.33, 0.0);            // floorboard
  add(rbox(0.4, 0.34, 0.66, 0.1), M.body, 0, 0.53, -0.42);            // rear cowl
  add(rbox(0.32, 0.09, 0.5), M.trim, 0, 0.74, -0.36);                 // seat
  add(rbox(0.14, 0.05, 0.04, 0.015), M.tail, 0, 0.62, -0.765);        // tail light
  rod([0.17, 0.27, -0.3], [0.18, 0.31, -0.8], 0.035, M.metal);        // exhaust

  // ---- delivery box on a rack ----
  add(new THREE.BoxGeometry(0.42, 0.03, 0.42), M.metal, 0, 0.82, -0.64);
  rod([0.17, 0.72, -0.5], [0.17, 0.82, -0.5], 0.012, M.metal);
  rod([-0.17, 0.72, -0.5], [-0.17, 0.82, -0.5], 0.012, M.metal);
  add(rbox(0.5, 0.4, 0.44, 0.05), M.box, 0, 1.04, -0.64);             // box
  add(rbox(0.52, 0.06, 0.46, 0.02), M.body, 0, 1.2, -0.64);           // lid band in body colour
  // sakura emblem on the back face
  const emblem = new THREE.Group(); emblem.position.set(0, 1.02, -0.865); g.add(emblem);
  for (let i = 0; i < 5; i++){
    const a = i / 5 * Math.PI * 2 + Math.PI / 2;
    add(new THREE.CylinderGeometry(0.042, 0.042, 0.012, 10), M.petal, Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0, Math.PI / 2, 0, 0, emblem);
  }
  add(new THREE.CylinderGeometry(0.022, 0.022, 0.016, 8), M.petalCentre, 0, 0, -0.003, Math.PI / 2, 0, 0, emblem);

  return g;
}
