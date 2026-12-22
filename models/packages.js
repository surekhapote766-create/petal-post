// Petal Post — the four delivery packages (original low-poly models built from simple shapes)
// Each create* function returns a THREE.Group standing on y = 0. Units are metres.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const TITLE = 'Delivery packages';
export const LEGEND = 'Left to right: bento box, ramen delivery, sake bottle, ceramic tea set';
export const VIEW = { target: [0, 0.15, 0], home: [0.4, 1.3, 2.6] };
export const OPTIONS = {};
export const DEFAULTS = {};

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, flatShading: true, ...extra });
const rbox = (w, h, d, r = 0.02) => new RoundedBoxGeometry(w, h, d, 2, r);
function put(parent, geo, m, x, y, z, rx = 0, ry = 0, rz = 0){
  const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); mesh.rotation.set(rx, ry, rz); parent.add(mesh); return mesh;
}

// Bento box: two lacquered tiers, gold trim, chopsticks on the lid
export function createBento(){
  const g = new THREE.Group(); g.name = 'bento';
  const black = mat('#2a1f1c', { roughness: 0.3 }), red = mat('#c8323a', { roughness: 0.3 }), gold = mat('#e2b44c', { metalness: 0.5, roughness: 0.3 }), wood = mat('#c99a63');
  put(g, rbox(0.34, 0.09, 0.24), black, 0, 0.045, 0);
  put(g, rbox(0.34, 0.09, 0.24), red, 0, 0.135, 0);
  put(g, rbox(0.345, 0.012, 0.245, 0.005), gold, 0, 0.09, 0);
  put(g, rbox(0.35, 0.025, 0.25, 0.01), black, 0, 0.19, 0);                  // lid
  put(g, new THREE.CylinderGeometry(0.035, 0.035, 0.006, 12), gold, 0.11, 0.205, 0.07);  // lid crest
  for (const z of [-0.025, 0.012]) put(g, new THREE.CylinderGeometry(0.005, 0.008, 0.3, 6), wood, -0.01, 0.212, z, 0, 0, Math.PI / 2);
  return g;
}

// Ramen delivery: patterned bowl on a tray, with a clear lid and steam
export function createRamen(){
  const g = new THREE.Group(); g.name = 'ramen';
  const tray = mat('#8a4b2c', { roughness: 0.4 }), bowl = mat('#f5efe2'), band = mat('#c8323a'), broth = mat('#e3a85a'), egg = mat('#f7e9c8'), yolk = mat('#f2a23a'), nori = mat('#24322a'), naruto = mat('#fffaf2');
  const lid = mat('#dff1f5', { transparent: true, opacity: 0.35, roughness: 0.1 });
  const steamMat = mat('#ffffff', { transparent: true, opacity: 0.55, flatShading: false });
  put(g, rbox(0.34, 0.025, 0.34, 0.01), tray, 0, 0.0125, 0);
  put(g, new THREE.CylinderGeometry(0.15, 0.085, 0.11, 14), bowl, 0, 0.08, 0);
  put(g, new THREE.CylinderGeometry(0.142, 0.13, 0.03, 14, 1, true), band, 0, 0.11, 0);
  put(g, new THREE.CylinderGeometry(0.135, 0.135, 0.01, 14), broth, 0, 0.138, 0);
  put(g, new THREE.SphereGeometry(0.032, 8, 6), egg, 0.05, 0.143, 0.02).scale.y = 0.55;
  put(g, new THREE.CylinderGeometry(0.016, 0.016, 0.01, 8), yolk, 0.05, 0.16, 0.02);
  put(g, new THREE.BoxGeometry(0.06, 0.07, 0.004), nori, -0.07, 0.168, -0.05, -0.3, 0.4, 0);
  put(g, new THREE.CylinderGeometry(0.025, 0.025, 0.01, 10), naruto, -0.03, 0.146, 0.06);
  const dome = put(g, new THREE.SphereGeometry(0.15, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), lid, 0, 0.135, 0);
  dome.scale.y = 0.5;
  const steam = new THREE.Group(); steam.name = 'steam'; g.add(steam);
  for (let i = 0; i < 3; i++) put(steam, new THREE.SphereGeometry(0.03 - i * 0.006, 8, 6), steamMat.clone(), (i - 1) * 0.04, 0.24 + i * 0.05, 0);
  return g;
}

// Sake bottle: a big glass bottle with a paper label
export function createSake(){
  const g = new THREE.Group(); g.name = 'sake';
  const glass = mat('#3f6b4a', { roughness: 0.15, metalness: 0.1 }), paper = mat('#f5efe2'), red = mat('#c8323a'), cap = mat('#e2b44c', { metalness: 0.5, roughness: 0.3 });
  put(g, new THREE.CylinderGeometry(0.065, 0.065, 0.26, 12), glass, 0, 0.13, 0);
  put(g, new THREE.CylinderGeometry(0.03, 0.065, 0.07, 12), glass, 0, 0.295, 0);
  put(g, new THREE.CylinderGeometry(0.022, 0.026, 0.07, 10), glass, 0, 0.365, 0);
  put(g, new THREE.CylinderGeometry(0.026, 0.026, 0.03, 10), cap, 0, 0.41, 0);
  put(g, new THREE.CylinderGeometry(0.067, 0.067, 0.13, 12, 1, true, -0.9, 1.8), paper, 0, 0.14, 0);
  put(g, new THREE.CylinderGeometry(0.028, 0.028, 0.004, 12), red, 0, 0.16, 0.068, Math.PI / 2);
  return g;
}

// Ceramic tea set: teapot and two cups on a wooden tray
export function createTeaSet(){
  const g = new THREE.Group(); g.name = 'teaset';
  const tray = mat('#b98a5a'), celadon = mat('#9cc7b0', { roughness: 0.25 }), dark = mat('#4a6b5c', { roughness: 0.25 }), cane = mat('#c99a63');
  put(g, rbox(0.38, 0.02, 0.26, 0.008), tray, 0, 0.01, 0);
  const pot = put(g, new THREE.SphereGeometry(0.085, 12, 8), celadon, -0.06, 0.09, 0); pot.scale.y = 0.8;
  put(g, new THREE.CylinderGeometry(0.04, 0.05, 0.02, 12), dark, -0.06, 0.16, 0);
  put(g, new THREE.SphereGeometry(0.014, 8, 6), dark, -0.06, 0.178, 0);
  put(g, new THREE.CylinderGeometry(0.01, 0.016, 0.09, 8), celadon, 0.02, 0.11, 0, 0, 0, -0.9);   // spout
  put(g, new THREE.TorusGeometry(0.06, 0.007, 4, 12, Math.PI), cane, -0.06, 0.155, 0, 0, Math.PI / 2, 0);  // handle
  for (const [x, z] of [[0.11, 0.06], [0.12, -0.06]]){
    put(g, new THREE.CylinderGeometry(0.03, 0.024, 0.05, 10), celadon, x, 0.045, z);
    put(g, new THREE.CylinderGeometry(0.027, 0.027, 0.004, 10), mat('#c9a46a'), x, 0.073, z);   // tea inside
  }
  return g;
}

export const CREATORS = { bento: createBento, ramen: createRamen, sake: createSake, teaset: createTeaSet };

// viewer: all four in a row
export function create(){
  const g = new THREE.Group();
  [createBento, createRamen, createSake, createTeaSet].forEach((f, i) => { const p = f(); p.position.x = (i - 1.5) * 0.55; g.add(p); });
  return g;
}
export function animate(model, t){
  const steam = model.getObjectByName('steam');
  if (steam) steam.children.forEach((s, i) => { s.position.y = 0.24 + ((t * 0.12 + i * 0.05) % 0.15); s.material.opacity = 0.55 * (1 - ((t * 0.12 + i * 0.05) % 0.15) / 0.15); });
}
