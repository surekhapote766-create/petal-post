// Petal Post — village pieces (original low-poly models built from simple shapes)
// Each create* returns a THREE.Group standing on y = 0, front facing +Z. Units are metres.
import * as THREE from 'three';

export const TITLE = 'Village pieces';
export const LEGEND = 'Front row: house, shop, torii gate, stone lantern, cherry blossom tree, bridge, vending machine · Middle: post office, shrine, pagoda, food cart, well · Back: train station, thatched farmhouse with rice paddy, bathhouse';
export const VIEW = { target: [0, 2, 0], home: [10, 22, 44] };
export const OPTIONS = {};
export const DEFAULTS = {};

import { makeMat, boxGeo, cylGeo, roofUV, pyramidGeo } from './style.js';

const mat = (color, extra = {}, kind) => makeMat(color, kind, { roughness: 0.75, ...extra });
const C = {
  plaster: mat('#efe3cc', {}, 'plaster'), wood: mat('#6a4630', {}, 'wood'), woodLight: mat('#9a6a46', {}, 'wood'), roofTile: mat('#5a6672', { roughness: 0.6 }, 'roof'), roofEdge: mat('#3a434c', { roughness: 0.6 }),
  vermilion: mat('#d9412b', { roughness: 0.45 }), black: mat('#2a2522', { roughness: 0.5 }), stone: mat('#c4beb3', { roughness: 0.95 }, 'stone'), stoneDark: mat('#9a948a', { roughness: 0.95 }, 'stone'), indigo: mat('#2f4a7a', { roughness: 0.9 }, 'fabric'),
  white: mat('#f5efe2'), paper: mat('#fff4dc', { emissive: '#ffd98a', emissiveIntensity: 0.25 }), lantern: mat('#d9412b', { emissive: '#a02010', emissiveIntensity: 0.3, roughness: 0.6 }, 'fabric'),
  bark: mat('#7a5642', { roughness: 0.95 }, 'bark'), blossom: mat('#f4b6c8', { flatShading: true }), blossomDeep: mat('#e98fae', { flatShading: true }), bridge: mat('#c8423c', { roughness: 0.45 }), metal: mat('#c9c4bd', { metalness: 0.5, roughness: 0.4 }),
  vend: mat('#4aa8d8', { roughness: 0.35 }), glow: mat('#eaf6ff', { emissive: '#cfe9ff', emissiveIntensity: 0.6 }), grass: mat('#8fb36a'),
};
function box(parent, w, h, d, m, x, y, z, rx = 0, ry = 0, rz = 0){
  const mesh = new THREE.Mesh(boxGeo(w, h, d, m), m); mesh.position.set(x, y, z); mesh.rotation.set(rx, ry, rz); parent.add(mesh); return mesh;
}
function cyl(parent, rt, rb, h, m, x, y, z, seg = 12, rx = 0, rz = 0){
  const mesh = new THREE.Mesh(cylGeo(rt, rb, h, Math.max(seg, 4), m), m); mesh.position.set(x, y, z); mesh.rotation.set(rx, 0, rz); parent.add(mesh); return mesh;
}
// four-sided roof, squared up
function pyramid(parent, rt, rb, h, m, x, y, z){
  const mesh = new THREE.Mesh(pyramidGeo(rt, rb, h, m), m); mesh.rotation.y = Math.PI / 4; mesh.position.set(x, y, z); parent.add(mesh); return mesh;
}
// gable roof: a triangular prism with overhanging eaves, ridge along X, tile rows level with the ground
function roof(parent, w, d, h, m, x, y, z){
  const s = new THREE.Shape(); s.moveTo(-d / 2, 0); s.lineTo(0, h); s.lineTo(d / 2, 0); s.lineTo(d / 2 - 0.12, -0.14); s.lineTo(0, h - 0.2); s.lineTo(-d / 2 + 0.12, -0.14); s.lineTo(-d / 2, 0);
  const geo = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); geo.translate(0, 0, -w / 2);
  roofUV(geo, 2);
  const mesh = new THREE.Mesh(geo, m); mesh.rotation.y = Math.PI / 2; mesh.position.set(x, y, z); parent.add(mesh); return mesh;
}

// Two-storey wooden townhouse with lattice front and tiled roofs
export function createHouse(){
  const g = new THREE.Group(); g.name = 'house';
  box(g, 5, 2.6, 4, C.plaster, 0, 1.3, 0);
  for (const x of [-2.45, 2.45]) box(g, 0.18, 2.7, 4.05, C.wood, x, 1.35, 0);
  box(g, 5.05, 0.18, 4.05, C.wood, 0, 2.6, 0);
  for (let i = 0; i < 17; i++) box(g, 0.06, 1.9, 0.08, C.wood, -2.1 + i * 0.26, 1.15, 2.03);      // lattice slats
  box(g, 4.4, 0.1, 0.1, C.wood, 0, 2.1, 2.04);
  box(g, 5.6, 0.12, 1.3, C.roofTile, 0, 2.85, 2.35, 0.32);                                         // front awning
  box(g, 4.6, 1.5, 3.2, C.plaster, 0, 3.4, -0.3);                                                   // upper floor
  for (let i = 0; i < 7; i++) box(g, 0.06, 0.6, 0.08, C.wood, -0.9 + i * 0.3, 3.45, 1.32);          // upper window bars
  box(g, 2.1, 0.08, 0.1, C.wood, 0, 3.12, 1.32); box(g, 2.1, 0.08, 0.1, C.wood, 0, 3.78, 1.32);
  roof(g, 5.6, 4.4, 1.3, C.roofTile, 0, 4.15, -0.3);
  box(g, 5.7, 0.14, 0.2, C.roofEdge, 0, 5.43, -0.3);
  return g;
}

// Market shop: open front, counter, indigo noren curtain, hanging lantern, sign
export function createShop(){
  const g = new THREE.Group(); g.name = 'shop';
  box(g, 5, 2.8, 0.2, C.plaster, 0, 1.4, -1.9);                                                    // back wall
  for (const x of [-2.4, 2.4]) box(g, 0.2, 2.8, 4, C.plaster, x, 1.4, 0);
  for (const x of [-2.45, 2.45]) box(g, 0.2, 3, 0.2, C.wood, x, 1.5, 1.95);
  box(g, 5.1, 0.25, 0.25, C.wood, 0, 2.85, 1.95);
  box(g, 4.2, 0.9, 0.8, C.woodLight, 0, 0.45, 1.2);                                                // counter
  box(g, 4.3, 0.08, 0.9, C.wood, 0, 0.92, 1.2);
  for (let i = 0; i < 4; i++){                                                                      // noren panels
    box(g, 1.0, 0.9, 0.03, C.indigo, -1.6 + i * 1.07, 2.3, 2.0);
  }
  cyl(g, 0.32, 0.32, 0.02, C.white, 0, 2.35, 2.03, 16, Math.PI / 2);                               // white crest
  box(g, 5.6, 0.12, 1.4, C.roofTile, 0, 3.05, 2.3, 0.3);
  box(g, 2.2, 0.6, 0.12, C.woodLight, 0, 3.6, 1.7);                                                 // sign board
  box(g, 1.8, 0.35, 0.02, C.white, 0, 3.6, 1.77);
  box(g, 5, 1.0, 4, C.plaster, 0, 3.3, -0.1);
  roof(g, 5.6, 4.6, 1.2, C.roofTile, 0, 3.8, -0.1);
  box(g, 5.7, 0.14, 0.2, C.roofEdge, 0, 5.0, -0.1);
  const l = cyl(g, 0.22, 0.22, 0.55, C.lantern, 2.0, 2.35, 2.3, 10);                               // red lantern
  cyl(g, 0.16, 0.16, 0.06, C.black, 2.0, 2.66, 2.3, 10); cyl(g, 0.16, 0.16, 0.06, C.black, 2.0, 2.05, 2.3, 10);
  l.name = 'lantern';
  return g;
}

// Torii gate
export function createTorii(){
  const g = new THREE.Group(); g.name = 'torii';
  for (const x of [-1.9, 1.9]){
    cyl(g, 0.2, 0.24, 4.4, C.vermilion, x, 2.2, 0, 12);
    cyl(g, 0.27, 0.27, 0.35, C.black, x, 0.17, 0, 12);
  }
  box(g, 4.8, 0.28, 0.32, C.vermilion, 0, 3.55, 0);                                                // nuki (lower beam)
  box(g, 0.3, 0.6, 0.3, C.vermilion, 0, 3.95, 0);                                                   // centre strut
  box(g, 5.6, 0.36, 0.5, C.vermilion, 0, 4.4, 0);                                                   // shimaki
  box(g, 6.2, 0.22, 0.62, C.black, 0, 4.68, 0);                                                     // kasagi (top beam)
  for (const s of [-1, 1]) box(g, 0.7, 0.22, 0.62, C.black, s * 3.3, 4.78, 0, 0, 0, s * 0.28);      // upturned ends
  return g;
}

// Stone lantern
export function createStoneLantern(){
  const g = new THREE.Group(); g.name = 'stoneLantern';
  cyl(g, 0.45, 0.55, 0.25, C.stoneDark, 0, 0.12, 0, 6);
  cyl(g, 0.16, 0.2, 0.9, C.stone, 0, 0.7, 0, 8);
  cyl(g, 0.4, 0.3, 0.18, C.stone, 0, 1.24, 0, 6);
  box(g, 0.5, 0.42, 0.5, C.stone, 0, 1.54, 0);
  box(g, 0.28, 0.24, 0.52, C.paper, 0, 1.56, 0);                                                    // glowing window
  const top = cyl(g, 0.02, 0.62, 0.38, C.stoneDark, 0, 1.94, 0, 6); top.rotation.y = Math.PI / 6;
  cyl(g, 0.08, 0.1, 0.16, C.stone, 0, 2.2, 0, 6);
  return g;
}

// Cherry blossom tree
export function createSakura(){
  const g = new THREE.Group(); g.name = 'sakura';
  cyl(g, 0.18, 0.3, 2.4, C.bark, 0, 1.2, 0, 7);
  cyl(g, 0.08, 0.14, 1.6, C.bark, 0.5, 2.6, 0.1, 6, 0, -0.7);
  cyl(g, 0.08, 0.14, 1.5, C.bark, -0.5, 2.6, -0.1, 6, 0.2, 0.7);
  const blobs = [[0, 3.4, 0, 1.4], [1.2, 3.1, 0.3, 1.0], [-1.2, 3.2, -0.2, 1.05], [0.4, 3.9, -0.6, 0.9], [-0.5, 3.0, 0.8, 0.85], [0.7, 2.8, -0.9, 0.75]];
  blobs.forEach(([x, y, z, r], i) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), i % 2 ? C.blossomDeep : C.blossom); m.position.set(x, y, z); m.rotation.set(i, i * 2, 0); g.add(m); });
  const petals = new THREE.Group(); petals.name = 'petals'; g.add(petals);
  for (let i = 0; i < 10; i++){ const p = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.07), new THREE.MeshBasicMaterial({ color: '#f7c6d6', side: THREE.DoubleSide })); p.userData.seed = i * 1.37; petals.add(p); }
  return g;
}

// Arched bridge
export function createBridge(){
  const g = new THREE.Group(); g.name = 'bridge';
  const L = 8, W = 2.6, H = 1.1, N = 10;
  const yAt = x => H * (1 - (2 * x / L) ** 2);
  for (let i = 0; i < N; i++){
    const x0 = -L / 2 + i * L / N, x1 = x0 + L / N, xm = (x0 + x1) / 2;
    const ang = Math.atan2(yAt(x1) - yAt(x0), L / N);
    box(g, L / N + 0.05, 0.18, W, C.woodLight, xm, yAt(xm) + 0.3, 0, 0, 0, ang);
    for (const z of [-W / 2, W / 2]) box(g, L / N + 0.02, 0.1, 0.1, C.bridge, xm, yAt(xm) + 1.15, z, 0, 0, ang);   // top rail
  }
  for (let i = 0; i <= N; i += 2){
    const x = -L / 2 + i * L / N;
    for (const z of [-W / 2, W / 2]){ box(g, 0.14, 0.85, 0.14, C.bridge, x, yAt(x) + 0.75, z); }
  }
  for (const x of [-L / 2 + 0.3, L / 2 - 0.3]) for (const z of [-W / 2, W / 2]) cyl(g, 0.12, 0.12, 0.25, C.black, x, yAt(x) + 1.25, z, 8);
  for (const x of [-2, 2]) box(g, 0.3, yAt(x) + 0.25, 0.3, C.wood, x, (yAt(x) + 0.25) / 2, 0);       // supports
  return g;
}

// Vending machine
export function createVendingMachine(){
  const g = new THREE.Group(); g.name = 'vendingMachine';
  box(g, 1.0, 1.85, 0.75, C.vend, 0, 0.925, 0);
  box(g, 0.86, 0.9, 0.04, C.glow, 0, 1.3, 0.38);
  const cans = ['#e8504a', '#f2c94c', '#6cc07a', '#f29a38', '#5b6ee1', '#f5efe2'];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++)
    cyl(g, 0.045, 0.045, 0.16, mat(cans[(r * 5 + c) % cans.length]), -0.32 + c * 0.16, 1.02 + r * 0.28, 0.42, 8);
  for (let c = 0; c < 5; c++) box(g, 0.08, 0.04, 0.03, C.white, -0.32 + c * 0.16, 0.9, 0.41);        // buttons
  box(g, 0.6, 0.16, 0.06, C.black, 0, 0.32, 0.39);                                                  // pickup slot
  box(g, 0.12, 0.2, 0.04, C.metal, 0.3, 0.72, 0.39);                                                // coin slot
  box(g, 1.04, 0.08, 0.8, C.white, 0, 1.87, 0);
  return g;
}

// ---------- more buildings ----------
const X = {
  glass: mat('#9fc3d6', { roughness: 0.15, metalness: 0.1 }), postRed: mat('#d9412b', { roughness: 0.4 }), card: mat('#c89a64', {}, 'fabric'), cypress: mat('#6b4a3a', {}, 'thatch'),
  straw: mat('#d9b56a', {}, 'thatch'), rope: mat('#e0c27a', {}, 'thatch'), thatch: mat('#c4a468', { roughness: 1 }, 'thatch'), thatchDark: mat('#8a7040', { roughness: 1 }, 'thatch'), shoji: mat('#fbf6ea', {}, 'paper'),
  water: mat('#8fc3c8', { roughness: 0.1, metalness: 0.1 }), rice: mat('#7fb350'), brick: mat('#a86048', { roughness: 0.95 }, 'stone'), yellow: mat('#f2c94c'), gold: mat('#d9b048', { metalness: 0.5, roughness: 0.35 }),
  blue: mat('#2f4a7a', { roughness: 0.9 }, 'fabric'), red: mat('#c8423c', { roughness: 0.9 }, 'fabric'), green: mat('#4f9a6a'), firewood: mat('#a07050', {}, 'bark'),
};

// Village post office: the delivery hub, with a red post box and a parcel stack
export function createPostOffice(){
  const g = new THREE.Group(); g.name = 'postOffice';
  box(g, 7, 3.2, 5, C.plaster, 0, 1.6, 0);
  for (const x of [-3.45, 3.45]) box(g, 0.2, 3.3, 5.05, C.wood, x, 1.65, 0);
  box(g, 7.05, 0.2, 5.05, C.wood, 0, 3.2, 0);
  box(g, 2.2, 2.3, 0.08, X.glass, 0, 1.15, 2.52);                                 // glass doors
  box(g, 0.08, 2.3, 0.1, C.wood, 0, 1.15, 2.56);
  for (const x of [-2.4, 2.4]) box(g, 1.3, 1.0, 0.08, X.glass, x, 1.7, 2.52);      // windows
  box(g, 3.4, 0.55, 0.14, X.postRed, 0, 2.62, 2.58);                                // sign board
  cyl(g, 0.22, 0.22, 0.05, C.white, 0, 2.62, 2.67, 16, Math.PI / 2);               // petal emblem
  for (let i = 0; i < 5; i++){ const a = i / 5 * Math.PI * 2; box(g, 0.1, 0.1, 0.03, C.blossomDeep, Math.sin(a) * 0.11, 2.62 + Math.cos(a) * 0.11, 2.7, 0, 0, a); }
  box(g, 7.6, 0.12, 1.2, C.roofTile, 0, 3.25, 3.0, 0.3);                            // front awning
  roof(g, 7.6, 5.6, 1.4, C.roofTile, 0, 3.3, 0);
  box(g, 7.7, 0.14, 0.2, C.roofEdge, 0, 4.72, 0);
  cyl(g, 0.28, 0.28, 1.1, X.postRed, 2.7, 0.55, 3.4, 14);                          // post box
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), X.postRed); dome.position.set(2.7, 1.1, 3.4); g.add(dome);
  box(g, 0.3, 0.05, 0.05, C.black, 2.7, 0.95, 3.67);
  [[-2.6, 0.25, 3.1, 0.6], [-2.1, 0.22, 3.3, 0.5], [-2.45, 0.68, 3.15, 0.45]].forEach(([x, y, z, s]) => box(g, s, s * 0.8, s, X.card, x, y, z, 0, x * 0.3));
  return g;
}

// Small shrine hall on posts, with a straw rope and steps
export function createShrine(){
  const g = new THREE.Group(); g.name = 'shrine';
  box(g, 6, 0.5, 5, C.stoneDark, 0, 0.25, 0);
  for (const x of [-2.2, 0, 2.2]) for (const z of [-1.7, 1.7]) cyl(g, 0.12, 0.12, 0.8, C.wood, x, 0.9, z, 8);
  box(g, 5, 0.25, 4, C.woodLight, 0, 1.35, 0);                                     // raised floor
  box(g, 4, 2, 3, C.woodLight, 0, 2.45, -0.3);
  box(g, 1.6, 1.6, 0.06, C.wood, 0, 2.3, 1.22);                                    // doors
  for (const x of [-2.4, 2.4]) box(g, 0.08, 0.5, 4, C.vermilion, x, 1.7, 0);       // rails
  box(g, 4.8, 0.08, 0.08, C.vermilion, 0, 1.95, 1.95);
  roof(g, 5.4, 4.8, 1.7, X.cypress, 0, 3.45, -0.3);
  box(g, 5.6, 0.2, 0.3, C.black, 0, 5.2, -0.3);
  for (const x of [-2.6, 2.6]) for (const s of [-1, 1]) box(g, 0.1, 1.1, 0.1, C.black, x, 5.5, -0.3, s * 0.6);   // crossed ridge beams
  const rope = cyl(g, 0.12, 0.12, 3.6, X.rope, 0, 3.25, 1.35, 8, 0, Math.PI / 2); rope.name = 'rope';
  for (const x of [-1.1, 0, 1.1]) for (let k = 0; k < 3; k++) box(g, 0.14, 0.12, 0.02, C.white, x + (k % 2) * 0.08, 3.05 - k * 0.12, 1.4);   // paper zigzags
  for (let i = 0; i < 3; i++) box(g, 2, 0.28, 0.4, C.stone, 0, 0.14 + i * 0.36, 2.9 - i * 0.4);   // steps
  box(g, 1, 0.6, 0.6, C.wood, 0, 1.78, 1.6);                                       // offering box
  return g;
}

// Three-storey pagoda
export function createPagoda(){
  const g = new THREE.Group(); g.name = 'pagoda';
  box(g, 4.4, 0.5, 4.4, C.stoneDark, 0, 0.25, 0);
  let y = 0.5;
  for (let i = 0; i < 3; i++){
    const s = 3.2 - i * 0.6;
    box(g, s, 1.6, s, C.vermilion, 0, y + 0.8, 0);
    box(g, s + 0.02, 0.5, s + 0.02, C.plaster, 0, y + 1.25, 0);
    box(g, s * 0.35, 0.9, 0.05, C.black, 0, y + 0.55, s / 2 + 0.01);
    const r = (s + 2.2) / Math.SQRT2;
    pyramid(g, 0.2, r, 0.75, C.roofTile, 0, y + 1.95, 0);
    y += 2.15;
  }
  cyl(g, 0.06, 0.06, 2.2, X.gold, 0, y + 1, 0, 8);                                 // spire
  for (let k = 0; k < 5; k++) cyl(g, 0.2, 0.2, 0.06, X.gold, 0, y + 0.4 + k * 0.32, 0, 10);
  return g;
}

// Ramen / snack cart with lanterns and stools
export function createYatai(){
  const g = new THREE.Group(); g.name = 'yatai';
  box(g, 2.2, 0.9, 1.1, C.woodLight, 0, 0.85, 0);
  for (const z of [-0.62, 0.62]) cyl(g, 0.45, 0.45, 0.08, C.wood, 0.55, 0.45, z, 14, Math.PI / 2);
  box(g, 2.4, 0.08, 0.45, C.wood, 0, 1.32, 0.72);                                  // counter
  for (const x of [-1, 1]) for (const z of [-0.5, 0.5]) box(g, 0.08, 1.2, 0.08, C.wood, x, 1.9, z);
  box(g, 2.6, 0.1, 1.7, C.roofTile, 0, 2.55, 0.1, 0.12);
  for (let i = 0; i < 3; i++) box(g, 0.7, 0.45, 0.02, X.red, -0.72 + i * 0.72, 2.25, 0.62);   // noren
  for (const x of [-1.15, 1.15]){ cyl(g, 0.15, 0.15, 0.38, C.lantern, x, 2.15, 0.85, 10); cyl(g, 0.11, 0.11, 0.05, C.black, x, 2.36, 0.85, 10); }
  cyl(g, 0.22, 0.2, 0.3, C.metal, -0.5, 1.5, -0.1, 12);                             // soup pot
  for (const x of [-0.7, 0, 0.7]){ cyl(g, 0.17, 0.17, 0.06, C.woodLight, x, 0.62, 1.25, 10); cyl(g, 0.04, 0.04, 0.6, C.wood, x, 0.3, 1.25, 6); }
  return g;
}

// Small country well
export function createWell(){
  const g = new THREE.Group(); g.name = 'well';
  const ring = cyl(g, 0.7, 0.75, 0.75, C.stone, 0, 0.375, 0, 10);
  cyl(g, 0.55, 0.55, 0.02, X.water, 0, 0.6, 0, 10);
  for (const x of [-0.75, 0.75]) box(g, 0.1, 1.9, 0.1, C.wood, x, 0.95, 0);
  box(g, 1.7, 0.1, 0.1, C.wood, 0, 1.85, 0);
  roof(g, 1.9, 1.4, 0.5, C.roofTile, 0, 1.9, 0);
  cyl(g, 0.12, 0.1, 0.2, C.woodLight, 0.3, 0.85, 0.35, 8);                          // bucket
  return g;
}

// Little country station: platform, shelter, bench, sign and a ticket hut
export function createStation(){
  const g = new THREE.Group(); g.name = 'station';
  box(g, 9, 0.9, 3, C.stone, 0, 0.45, 0);
  box(g, 9, 0.02, 0.25, X.yellow, 0, 0.91, 1.2);                                   // tactile strip
  for (const x of [-2.5, 0, 2.5]) box(g, 0.14, 2.5, 0.14, C.wood, x, 2.15, -0.8);
  box(g, 7, 0.12, 2.6, C.roofTile, 0, 3.45, -0.1, -0.1);
  box(g, 1.6, 0.08, 0.45, C.woodLight, -1.2, 1.35, -0.6);                           // bench
  for (const x of [-1.85, -0.55]) box(g, 0.08, 0.45, 0.4, C.wood, x, 1.12, -0.6);
  for (const x of [1.4, 2.6]) box(g, 0.08, 1.6, 0.08, C.wood, x, 1.7, 0.6);         // name sign
  box(g, 1.5, 0.5, 0.06, C.white, 2, 2.3, 0.6); box(g, 1.5, 0.08, 0.07, X.green, 2, 2.12, 0.6);
  cyl(g, 0.25, 0.25, 0.06, C.white, 0, 2.95, -0.7, 16, Math.PI / 2);                // clock
  box(g, 0.03, 0.18, 0.02, C.black, 0, 2.99, -0.66);
  box(g, 2.2, 2.4, 2, C.plaster, -3.7, 2.1, -0.4);                                  // ticket hut
  box(g, 0.9, 1.6, 0.05, C.wood, -3.7, 1.7, 0.62);
  roof(g, 2.6, 2.4, 0.8, C.roofTile, -3.7, 3.3, -0.4);
  return g;
}

// Thatched farmhouse with a small rice paddy and firewood
export function createFarmhouse(){
  const g = new THREE.Group(); g.name = 'farmhouse';
  box(g, 6, 2, 4.5, C.plaster, 0, 1, 0);
  for (const x of [-2.95, 2.95]) for (const z of [-2.2, 2.2]) box(g, 0.16, 2.05, 0.16, C.wood, x, 1.02, z);
  for (let i = 0; i < 4; i++) box(g, 1.1, 1.6, 0.05, X.shoji, -1.8 + i * 1.2, 1.05, 2.27);   // paper doors
  box(g, 6.4, 0.2, 0.9, C.woodLight, 0, 0.35, 2.7);                                 // porch
  const hip = new THREE.Group(); hip.scale.x = 1.35; hip.position.y = 3.4; g.add(hip);
  pyramid(hip, 0.5, 3.6, 2.8, X.thatch, 0, 0, 0);
  box(g, 1.8, 0.35, 0.7, X.thatchDark, 0, 4.85, 0);
  for (let i = 0; i < 6; i++) cyl(g, 0.09, 0.09, 1, X.firewood, -3.6, 0.15 + (i % 3) * 0.18, -1 + (i / 3 | 0) * 0.2 + (i % 3) * 0.1, 6, Math.PI / 2);
  box(g, 4, 0.12, 3, X.water, 5.5, 0.06, 0.5);                                      // rice paddy
  box(g, 4.3, 0.2, 0.15, C.grass, 5.5, 0.1, 2.05); box(g, 4.3, 0.2, 0.15, C.grass, 5.5, 0.1, -1.05);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) box(g, 0.08, 0.3, 0.08, X.rice, 4.0 + c * 0.6, 0.25, -0.5 + r * 0.65);
  return g;
}

// Public bathhouse with a tall chimney
export function createBathhouse(){
  const g = new THREE.Group(); g.name = 'bathhouse';
  box(g, 7, 3.4, 5, C.plaster, 0, 1.7, 0);
  box(g, 7.05, 0.9, 5.05, C.wood, 0, 0.45, 0);
  for (const [x, m] of [[-0.9, X.blue], [0.9, X.red]]){
    box(g, 1.5, 2.2, 0.06, C.wood, x, 1.1, 2.52);
    for (let i = 0; i < 2; i++) box(g, 0.72, 0.9, 0.03, m, x - 0.37 + i * 0.74, 1.8, 2.58);   // men / women curtains
  }
  box(g, 2.6, 0.6, 0.12, C.woodLight, 0, 2.9, 2.58);
  box(g, 2.2, 0.35, 0.02, C.white, 0, 2.9, 2.65);
  roof(g, 7.6, 5.6, 1.5, C.roofTile, 0, 3.4, 0);
  box(g, 7.7, 0.14, 0.2, C.roofEdge, 0, 4.92, 0);
  cyl(g, 0.38, 0.5, 9, X.brick, 2.8, 4.5, -2.2, 10);                                // chimney
  cyl(g, 0.42, 0.42, 0.25, C.black, 2.8, 9.0, -2.2, 10);
  const smoke = new THREE.Group(); smoke.name = 'smoke'; g.add(smoke);
  for (let i = 0; i < 4; i++){ const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.4, 0), new THREE.MeshStandardMaterial({ color: '#e8e2da', transparent: true, opacity: 0.6, flatShading: true })); s.userData.seed = i / 4; smoke.add(s); }
  return g;
}

export const CREATORS = {
  house: createHouse, shop: createShop, torii: createTorii, stoneLantern: createStoneLantern, sakura: createSakura, bridge: createBridge, vendingMachine: createVendingMachine,
  postOffice: createPostOffice, shrine: createShrine, pagoda: createPagoda, yatai: createYatai, well: createWell, station: createStation, farmhouse: createFarmhouse, bathhouse: createBathhouse,
};

export function create(){
  const g = new THREE.Group();
  const rows = [
    [0, [[createHouse, -15], [createShop, -8.5], [createTorii, -2.2], [createStoneLantern, 2.2], [createSakura, 5.8], [createBridge, 12.5], [createVendingMachine, 18.4]]],
    [-14, [[createPostOffice, -13], [createShrine, -4.5], [createPagoda, 3.5], [createYatai, 9.5], [createWell, 13.5]]],
    [-28, [[createStation, -11], [createFarmhouse, 0], [createBathhouse, 13]]],
  ];
  for (const [z, row] of rows) for (const [f, x] of row){ const m = f(); m.position.set(x, 0, z); g.add(m); }
  g.position.set(-1.5, 0, 14);
  return g;
}
export function animate(model, t){
  model.traverse(o => {
    if (o.name === 'smoke') o.children.forEach(s => { const k = (t * 0.2 + s.userData.seed) % 1; s.position.set(2.8 + k * 1.2, 9.3 + k * 3, -2.2); s.scale.setScalar(0.6 + k * 1.6); s.material.opacity = 0.6 * (1 - k); });
    if (o.name === 'petals') o.children.forEach(p => {
      const k = (t * 0.25 + p.userData.seed) % 1;
      p.position.set(Math.sin(p.userData.seed * 3 + t) * 1.2, 3.2 - k * 3.1, Math.cos(p.userData.seed * 5) * 1.2);
      p.rotation.set(t * 2 + p.userData.seed, t + p.userData.seed, 0);
    });
  });
}

// shared helpers for other model files (food shops)
export { box, cyl, roof, pyramid, C as VILLAGE_MATS, mat as villageMat };
