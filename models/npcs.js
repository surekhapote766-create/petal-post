// Petal Post — NPCs (original low-poly models built from simple shapes)
// Each create* returns a THREE.Group standing on y = 0, facing +Z. Units are metres.
import * as THREE from 'three';

export const TITLE = 'NPCs';
export const LEGEND = 'Back: local train · Middle row: villager, elder with cane, cat, shrine deer, kei truck · Front row: school kid, shopkeeper, monk, neighbour with broom, cyclist, dog, two chickens, crow';
export const VIEW = { target: [-0.5, 0.8, 1], home: [3, 5, 15] };
export const OPTIONS = {};
export const DEFAULTS = {};

import { makeMat, boxGeo, cylGeo, sphereGeo, addFace } from './style.js';

const mat = (color, extra = {}, kind) => makeMat(color, kind, { roughness: 0.7, ...extra });
const cloth = (color) => mat(color, { roughness: 0.9 }, 'fabric');
const M = {
  skin: mat('#f1c9a5', { roughness: 0.6 }), hair: mat('#2a2522', { roughness: 0.5 }), grey: mat('#c9c4bd', { roughness: 0.6 }), kimono: cloth('#5b6ee1'), obi: cloth('#f2c94c'), apron: cloth('#f5efe2'),
  elder: cloth('#7a4a2a'), straw: mat('#d9b56a', {}, 'thatch'), cane: mat('#8a5a3a', {}, 'wood'), sandal: mat('#6b4a3a'),
  cat: mat('#f29a38', { roughness: 0.9 }), catLight: mat('#f5efe2', { roughness: 0.9 }), deer: mat('#b07a4a', { roughness: 0.9 }), deerLight: mat('#e9d3b5', { roughness: 0.9 }), antler: mat('#e9e2d0'), dark: mat('#2a2522', { roughness: 0.4 }),
  truck: mat('#f5f0e6', { roughness: 0.35, metalness: 0.1 }), glass: mat('#9fc3d6', { roughness: 0.1, metalness: 0.2 }), tire: mat('#2a2522', { roughness: 0.95 }), hub: mat('#c9c4bd', { metalness: 0.6, roughness: 0.35 }),
  train: mat('#f5efe2', { roughness: 0.35, metalness: 0.1 }), stripe: mat('#4f9a6a', { roughness: 0.35 }), roof: mat('#8f897f', { roughness: 0.6 }), light: mat('#fff4c2', { emissive: '#ffe9a0', emissiveIntensity: 0.8 }), red: mat('#e8504a', { roughness: 0.4 }),
};
function box(p, w, h, d, m, x, y, z, rx = 0, ry = 0, rz = 0){ const o = new THREE.Mesh(boxGeo(w, h, d, m), m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); p.add(o); return o; }
function cyl(p, rt, rb, h, m, x, y, z, seg = 14, rx = 0, rz = 0){ const o = new THREE.Mesh(cylGeo(rt, rb, h, Math.max(seg, 4), m), m); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); p.add(o); return o; }
function ball(p, r, m, x, y, z, sx = 1, sy = 1, sz = 1){ const o = new THREE.Mesh(sphereGeo(r), m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); p.add(o); return o; }

// Villager in a yukata with apron
export function createVillager(){
  const g = new THREE.Group(); g.name = 'villager';
  cyl(g, 0.2, 0.3, 1.0, M.kimono, 0, 0.55, 0, 10);                         // robe
  box(g, 0.34, 0.5, 0.02, M.apron, 0, 0.55, 0.26, -0.15);
  cyl(g, 0.21, 0.21, 0.12, M.obi, 0, 0.98, 0, 10);                         // obi sash
  cyl(g, 0.17, 0.21, 0.36, M.kimono, 0, 1.2, 0, 10);                       // chest
  for (const s of [-1, 1]){ const a = cyl(g, 0.06, 0.08, 0.5, M.kimono, s * 0.26, 1.12, 0, 6, 0, s * 0.25); a.name = s < 0 ? 'armL' : 'armR'; ball(g, 0.05, M.skin, s * 0.32, 0.86, 0); }
  ball(g, 0.17, M.skin, 0, 1.55, 0);                                       // head
  addFace(g, 0, 1.55, 0, 0.17);
  ball(g, 0.18, M.hair, 0, 1.62, -0.03, 1, 0.75, 1);                       // hair
  ball(g, 0.08, M.hair, 0, 1.75, -0.12);                                   // bun
  for (const s of [-1, 1]) box(g, 0.08, 0.04, 0.18, M.sandal, s * 0.09, 0.02, 0.04);
  return g;
}

// Elder with straw hat and cane
export function createElder(){
  const g = new THREE.Group(); g.name = 'elder';
  cyl(g, 0.2, 0.28, 0.95, M.elder, 0, 0.5, 0, 10);
  cyl(g, 0.2, 0.2, 0.1, M.dark, 0, 0.92, 0, 10);
  cyl(g, 0.16, 0.2, 0.32, M.elder, 0, 1.1, 0.03, 10, 0.15);
  ball(g, 0.15, M.skin, 0, 1.4, 0.08);
  addFace(g, 0, 1.42, 0.08, 0.15);
  ball(g, 0.12, M.grey, 0, 1.34, 0.19, 1, 0.6, 0.6);                       // beard
  cyl(g, 0.02, 0.42, 0.16, M.straw, 0, 1.58, 0.06, 12);                    // straw hat
  cyl(g, 0.06, 0.07, 0.45, M.elder, 0.25, 1.0, 0.1, 6, -0.4, 0.2);
  cyl(g, 0.025, 0.025, 1.0, M.cane, 0.33, 0.5, 0.3, 6, 0.1);
  for (const s of [-1, 1]) box(g, 0.08, 0.04, 0.18, M.sandal, s * 0.09, 0.02, 0.04);
  return g;
}

// Cat
export function createCat(){
  const g = new THREE.Group(); g.name = 'cat';
  ball(g, 0.14, M.cat, 0, 0.2, 0, 0.9, 0.8, 1.6);
  ball(g, 0.1, M.catLight, 0, 0.17, 0.08, 0.8, 0.7, 1.2);
  ball(g, 0.1, M.cat, 0, 0.32, 0.22);
  ball(g, 0.05, M.catLight, 0, 0.29, 0.3, 1, 0.7, 0.7);
  for (const s of [-1, 1]){ const e = cyl(g, 0, 0.04, 0.08, M.cat, s * 0.05, 0.42, 0.21, 4); e.rotation.z = -s * 0.25; ball(g, 0.012, M.dark, s * 0.04, 0.34, 0.31); }
  for (const [x, z] of [[-0.06, 0.12], [0.06, 0.12], [-0.06, -0.12], [0.06, -0.12]]) cyl(g, 0.025, 0.025, 0.12, M.cat, x, 0.06, z, 6);
  const tail = cyl(g, 0.02, 0.025, 0.3, M.cat, 0, 0.32, -0.24, 6, -0.6); tail.name = 'tail';
  return g;
}

// Shrine deer
export function createDeer(){
  const g = new THREE.Group(); g.name = 'deer';
  ball(g, 0.25, M.deer, 0, 0.8, 0, 0.75, 0.7, 1.5);
  ball(g, 0.16, M.deerLight, 0, 0.72, 0.05, 0.8, 0.6, 1.3);
  const neck = cyl(g, 0.08, 0.11, 0.45, M.deer, 0, 1.05, 0.3, 8, 0.6); neck.name = 'neck';
  ball(g, 0.12, M.deer, 0, 1.3, 0.45, 0.8, 0.8, 1.2);
  ball(g, 0.06, M.dark, 0, 1.27, 0.58);
  for (const s of [-1, 1]){
    const ear = ball(g, 0.06, M.deer, s * 0.11, 1.38, 0.4, 0.5, 1.2, 0.4); ear.rotation.z = s * 0.8;
    cyl(g, 0.015, 0.02, 0.22, M.antler, s * 0.05, 1.5, 0.42, 5, 0, -s * 0.3);
    cyl(g, 0.012, 0.015, 0.1, M.antler, s * 0.1, 1.58, 0.47, 5, 0.5, -s * 0.6);
  }
  for (const [x, z] of [[-0.1, 0.25], [0.1, 0.25], [-0.1, -0.25], [0.1, -0.25]]){
    cyl(g, 0.035, 0.03, 0.62, M.deer, x, 0.31, z, 6);
    cyl(g, 0.03, 0.03, 0.06, M.dark, x, 0.03, z, 6);
  }
  ball(g, 0.06, M.deerLight, 0, 0.88, -0.36);
  return g;
}

// Kei truck (small white farm truck)
export function createKeiTruck(){
  const g = new THREE.Group(); g.name = 'keiTruck';
  box(g, 1.45, 0.3, 3.3, M.truck, 0, 0.5, 0);                              // chassis
  box(g, 1.45, 1.0, 1.15, M.truck, 0, 1.15, 1.05);                         // cab
  box(g, 1.3, 0.5, 0.05, M.glass, 0, 1.35, 1.63, -0.12);                   // windscreen
  for (const s of [-1, 1]) box(g, 0.04, 0.42, 0.7, M.glass, s * 0.73, 1.35, 1.05);
  box(g, 1.45, 0.06, 2.1, M.dark, 0, 0.68, -0.6);                          // bed floor
  for (const s of [-1, 1]) box(g, 0.05, 0.32, 2.1, M.truck, s * 0.7, 0.86, -0.6);
  box(g, 1.45, 0.32, 0.05, M.truck, 0, 0.86, -1.65);
  box(g, 1.45, 0.5, 0.05, M.dark, 0, 1.0, 0.45);                           // headboard
  for (const s of [-1, 1]){ box(g, 0.22, 0.14, 0.04, M.light, s * 0.5, 0.85, 1.64); box(g, 0.16, 0.1, 0.04, M.red, s * 0.55, 0.7, -1.66); }
  for (const z of [1.0, -1.0]) for (const s of [-1, 1]){
    const w = new THREE.Group(); w.position.set(s * 0.65, 0.3, z); g.add(w); w.name = 'wheel';
    cyl(w, 0.28, 0.28, 0.2, M.tire, 0, 0, 0, 12, 0, Math.PI / 2);
    cyl(w, 0.14, 0.14, 0.21, M.hub, 0, 0, 0, 8, 0, Math.PI / 2);
  }
  return g;
}

// Local two-car electric train: sloped cab ends, dark window band, sliding doors, roof units, pantograph, bogies
const TR = {
  body: mat('#eef0ee', { roughness: 0.3, metalness: 0.25 }), band: mat('#1d2a33', { roughness: 0.15, metalness: 0.4 }), stripe: mat('#e67a2e', { roughness: 0.35 }), stripe2: mat('#2f7a5a', { roughness: 0.35 }),
  roof: mat('#9aa0a4', { roughness: 0.5, metalness: 0.3 }), under: mat('#2c2e30', { roughness: 0.8 }), door: mat('#d9dcdc', { roughness: 0.3, metalness: 0.3 }),
  head: mat('#fffbe8', { emissive: '#fff2c0', emissiveIntensity: 1.4 }), tail: mat('#ff4030', { emissive: '#ff2010', emissiveIntensity: 1.0 }), sign: mat('#ffb040', { emissive: '#ff9a20', emissiveIntensity: 1.2 }),
  steel: mat('#55585c', { roughness: 0.5, metalness: 0.6 }), spring: mat('#8a7a3a', { roughness: 0.6, metalness: 0.4 }),
};
function trainCar(cab){
  const g = new THREE.Group(), L = 12.4, H = 2.9, W = 2.8;
  box(g, W, H, L - 1.2, TR.body, 0, 0.9 + H / 2, -0.6);
  box(g, W + 0.02, 0.85, L - 1.4, TR.band, 0, 2.6, -0.6);                                       // window band
  box(g, W + 0.03, 0.16, L - 1.25, TR.stripe, 0, 1.55, -0.6); box(g, W + 0.03, 0.06, L - 1.25, TR.stripe2, 0, 1.4, -0.6);
  for (const s of [-1, 1]) for (const z of [-4.4, -0.6, 3.2]){ box(g, 0.04, 2.1, 1.3, TR.door, s * (W / 2 + 0.01), 1.95, z); box(g, 0.05, 0.75, 0.5, TR.band, s * (W / 2 + 0.02), 2.45, z - 0.32); box(g, 0.05, 0.75, 0.5, TR.band, s * (W / 2 + 0.02), 2.45, z + 0.32); }
  box(g, W - 0.25, 0.3, L - 1.6, TR.roof, 0, 0.9 + H + 0.12, -0.6);
  for (const z of [-3.6, 1.8]) box(g, 1.5, 0.35, 1.9, TR.roof, 0, 0.9 + H + 0.42, z);               // air-conditioning units
  box(g, W - 0.4, 0.55, L - 2.4, TR.under, 0, 0.62, -0.6);                                      // skirt and underfloor boxes
  // bogies: frame, two axles, springs
  for (const z of [-4.6, 3.4]){ box(g, 2.0, 0.28, 2.5, TR.steel, 0, 0.62, z);
    for (const zz of [-0.85, 0.85]){ for (const sx of [-1, 1]){ cyl(g, 0.42, 0.42, 0.14, TR.steel, sx * 0.78, 0.42, z + zz, 14, 0, Math.PI / 2); cyl(g, 0.12, 0.12, 0.16, TR.under, sx * 0.8, 0.42, z + zz, 8, 0, Math.PI / 2); } }
    for (const sx of [-1, 1]) cyl(g, 0.12, 0.12, 0.3, TR.spring, sx * 0.85, 0.86, z, 8); }
  const front = L / 2 - 0.6;
  if (cab){
    // the cab: a sloped windscreen, headlights, a lit destination sign, a coupler
    const nose = new THREE.Mesh(new THREE.BoxGeometry(W, H, 1.2), TR.body); nose.position.set(0, 0.9 + H / 2, front + 0.6); g.add(nose);
    box(g, W - 0.15, 1.2, 0.08, TR.band, 0, 2.6, front + 1.05, -0.32);                            // raked windscreen
    box(g, 1.3, 0.24, 0.06, TR.sign, 0, 3.45, front + 1.2);
    box(g, W + 0.02, 0.16, 1.2, TR.stripe, 0, 1.55, front + 0.6); box(g, W, 0.18, 0.06, TR.stripe, 0, 1.55, front + 1.21);
    for (const x of [-0.95, 0.95]){ box(g, 0.38, 0.2, 0.06, TR.head, x, 1.95, front + 1.22); box(g, 0.16, 0.12, 0.06, TR.tail, x * 0.7, 1.95, front + 1.22); }
    box(g, 0.5, 0.25, 0.5, TR.steel, 0, 0.7, front + 1.3);
    // pantograph on the cab car's roof
    box(g, 1.6, 0.05, 0.08, TR.steel, 0, 4.9, 2.2); box(g, 0.05, 0.95, 0.05, TR.steel, 0.35, 4.45, 2.3, 0.55); box(g, 0.05, 0.95, 0.05, TR.steel, -0.35, 4.45, 2.1, -0.55);
    box(g, 1.0, 0.1, 0.7, TR.steel, 0, 4.0, 2.2);
  } else { box(g, W, H, 1.2, TR.body, 0, 0.9 + H / 2, front + 0.6); box(g, 1.2, 2.2, 0.4, TR.under, 0, 2.0, front + 1.3); }   // gangway end
  return g;
}
export function createTrain(){
  const g = new THREE.Group(); g.name = 'train';
  const a = trainCar(true); a.position.z = 6.6; g.add(a);
  const b = trainCar(true); b.rotation.y = Math.PI; b.position.z = -6.6; g.add(b);
  return g;
}

// ---------- more NPCs ----------
const N = {
  navy: cloth('#2b3550'), yellow: mat('#f2c94c', { roughness: 0.5 }), satchel: mat('#c8423c', { roughness: 0.45 }), whiteTop: cloth('#f5efe2'), apronDark: cloth('#3b3a44'), band: cloth('#2f4a7a'),
  robe: cloth('#2a2522'), kesa: cloth('#8a5a3a'), plum: cloth('#8a4a6a'), broom: mat('#c9a25a', {}, 'thatch'), bike: mat('#5b9ad8', { roughness: 0.3, metalness: 0.2 }), basket: mat('#c9c4bd', { metalness: 0.5, roughness: 0.4 }),
  shiba: mat('#d98a4a', { roughness: 0.9 }), white: mat('#f5efe2', { roughness: 0.9 }), hen: mat('#f5efe2', { roughness: 0.9 }), comb: mat('#e8504a'), beak: mat('#f2a93c'), crow: mat('#24242c', { roughness: 0.4 }), green: cloth('#4f9a6a'),
};
function legs(g, m, y = 0.45, gap = 0.09){ for (const s of [-1, 1]){ cyl(g, 0.05, 0.05, y, m, s * gap, y / 2, 0, 6); box(g, 0.08, 0.04, 0.18, M.sandal, s * gap, 0.02, 0.04); } }

// School kid with a yellow hat and a red backpack
export function createStudent(){
  const g = new THREE.Group(); g.name = 'student';
  legs(g, M.skin, 0.4, 0.07);
  cyl(g, 0.15, 0.17, 0.42, N.navy, 0, 0.62, 0, 10);
  for (const s of [-1, 1]) cyl(g, 0.045, 0.05, 0.36, N.navy, s * 0.19, 0.64, 0, 6, 0, s * 0.2);
  box(g, 0.3, 0.32, 0.16, N.satchel, 0, 0.7, -0.2);                               // backpack
  ball(g, 0.14, M.skin, 0, 1.0, 0);
  addFace(g, 0, 1.0, 0, 0.14);
  ball(g, 0.15, M.hair, 0, 1.04, -0.03, 1, 0.7, 1);
  cyl(g, 0.15, 0.19, 0.1, N.yellow, 0, 1.12, 0, 12);                               // round hat
  cyl(g, 0.21, 0.21, 0.02, N.yellow, 0, 1.07, 0, 12);
  return g;
}

// Shopkeeper with a headband and apron
export function createShopkeeper(){
  const g = new THREE.Group(); g.name = 'shopkeeper';
  legs(g, N.apronDark, 0.55);
  cyl(g, 0.2, 0.22, 0.6, N.whiteTop, 0, 0.85, 0, 10);
  box(g, 0.38, 0.75, 0.02, N.apronDark, 0, 0.75, 0.22, -0.05);
  for (const s of [-1, 1]){ cyl(g, 0.06, 0.07, 0.48, N.whiteTop, s * 0.27, 0.9, 0.05, 6, -0.3, s * 0.2); ball(g, 0.05, M.skin, s * 0.3, 0.68, 0.14); }
  ball(g, 0.17, M.skin, 0, 1.37, 0);
  addFace(g, 0, 1.37, 0, 0.17);
  ball(g, 0.17, M.hair, 0, 1.43, -0.04, 1, 0.6, 1);
  cyl(g, 0.175, 0.175, 0.06, N.band, 0, 1.43, 0, 12);                               // headband
  return g;
}

// Monk in dark robes with a brown sash
export function createMonk(){
  const g = new THREE.Group(); g.name = 'monk';
  cyl(g, 0.2, 0.32, 1.1, N.robe, 0, 0.6, 0, 10);
  cyl(g, 0.17, 0.2, 0.35, N.robe, 0, 1.3, 0, 10);
  box(g, 0.1, 0.9, 0.42, N.kesa, 0, 1.05, 0.02, 0, 0, 0.55);                        // diagonal sash
  for (const s of [-1, 1]) cyl(g, 0.08, 0.1, 0.45, N.robe, s * 0.12, 1.1, 0.18, 6, -1.2, -s * 0.5);   // hands together
  ball(g, 0.05, M.skin, 0, 1.18, 0.34);
  ball(g, 0.16, M.skin, 0, 1.64, 0);                                                // shaved head
  addFace(g, 0, 1.64, 0, 0.16);
  for (const s of [-1, 1]) box(g, 0.08, 0.04, 0.18, M.sandal, s * 0.1, 0.02, 0.06);
  return g;
}

// Neighbour sweeping with a bamboo broom
export function createSweeper(){
  const g = new THREE.Group(); g.name = 'sweeper';
  cyl(g, 0.2, 0.28, 0.9, N.plum, 0, 0.48, 0, 10);
  cyl(g, 0.16, 0.2, 0.32, N.plum, 0, 1.05, 0.04, 10, 0.2);
  ball(g, 0.15, M.skin, 0, 1.34, 0.1);
  addFace(g, 0, 1.34, 0.1, 0.15);
  ball(g, 0.15, M.grey, 0, 1.4, 0.06, 1, 0.75, 1);
  ball(g, 0.07, M.grey, 0, 1.5, -0.04);
  const br = new THREE.Group(); br.name = 'broom'; br.position.set(0.12, 0, 0); g.add(br);
  cyl(br, 0.02, 0.02, 0.95, N.broom, 0, 0.6, 0.36, 6, -0.25);              // handle, hands to floor
  cyl(br, 0.03, 0.18, 0.25, N.broom, 0, 0.12, 0.5, 7);                    // bristles
  for (const s of [-1, 1]) cyl(g, 0.05, 0.07, 0.4, N.plum, s * 0.12, 0.95, 0.22, 6, -1.0, -s * 0.3);
  for (const s of [-1, 1]) box(g, 0.08, 0.04, 0.18, M.sandal, s * 0.09, 0.02, 0.04);
  return g;
}

// Cyclist on a town bike with a front basket
export function createCyclist(){
  const g = new THREE.Group(); g.name = 'cyclist';
  for (const z of [-0.52, 0.52]){
    const w = new THREE.Group(); w.name = 'bikeWheel'; w.position.set(0, 0.33, z); g.add(w);
    const tyre = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.03, 6, 18), M.tire); tyre.rotation.y = Math.PI / 2; w.add(tyre);
    for (let k = 0; k < 3; k++) box(w, 0.01, 0.58, 0.015, N.basket, 0, 0, 0, k * Math.PI / 3);
  }
  box(g, 0.05, 0.05, 0.8, N.bike, 0, 0.62, 0, -0.15);                                // frame
  box(g, 0.05, 0.5, 0.05, N.bike, 0, 0.55, -0.15, 0.3);
  box(g, 0.05, 0.5, 0.05, N.bike, 0, 0.6, 0.45, -0.3);
  box(g, 0.2, 0.06, 0.28, M.dark, 0, 0.85, -0.22);                                   // saddle
  box(g, 0.55, 0.04, 0.04, M.dark, 0, 0.95, 0.42);                                   // handlebar
  box(g, 0.32, 0.22, 0.25, N.basket, 0, 0.8, 0.66);                                  // basket
  box(g, 0.18, 0.12, 0.14, N.green, 0, 0.88, 0.66);                                  // shopping in it
  cyl(g, 0.15, 0.17, 0.45, N.green, 0, 1.15, -0.12, 10, 0.35);                       // rider
  ball(g, 0.14, M.skin, 0, 1.47, 0.02);
  addFace(g, 0, 1.47, 0.02, 0.14);
  ball(g, 0.15, M.hair, 0, 1.52, -0.01, 1, 0.7, 1);
  for (const s of [-1, 1]){ cyl(g, 0.032, 0.036, 0.42, N.green, s * 0.19, 1.12, 0.22, 6, 1.2, 0); cyl(g, 0.055, 0.05, 0.5, N.navy, s * 0.1, 0.65, -0.05, 6, s * 0.4 + 0.2); }
  return g;
}

// Village dog with a curled tail
export function createDog(){
  const g = new THREE.Group(); g.name = 'dog';
  ball(g, 0.15, N.shiba, 0, 0.32, 0, 0.9, 0.85, 1.6);
  ball(g, 0.1, N.white, 0, 0.3, 0.14, 0.85, 0.8, 1.0);
  ball(g, 0.12, N.shiba, 0, 0.5, 0.26);
  ball(g, 0.065, N.white, 0, 0.46, 0.36, 1, 0.8, 1.1);
  ball(g, 0.02, M.dark, 0, 0.48, 0.43);
  for (const s of [-1, 1]){ const e = cyl(g, 0, 0.045, 0.1, N.shiba, s * 0.06, 0.62, 0.24, 4); e.rotation.z = -s * 0.25; ball(g, 0.014, M.dark, s * 0.045, 0.53, 0.36); }
  for (const [x, z] of [[-0.07, 0.15], [0.07, 0.15], [-0.07, -0.15], [0.07, -0.15]]) cyl(g, 0.03, 0.03, 0.22, N.shiba, x, 0.11, z, 6);
  const tail = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.03, 5, 10, Math.PI * 1.5), N.shiba); tail.name = 'dogTail';
  tail.position.set(0, 0.48, -0.24); tail.rotation.y = Math.PI / 2; g.add(tail);
  return g;
}

// Chicken
export function createChicken(){
  const g = new THREE.Group(); g.name = 'chicken';
  ball(g, 0.12, N.hen, 0, 0.24, 0, 0.9, 0.85, 1.2);
  box(g, 0.12, 0.14, 0.05, N.hen, 0, 0.32, -0.13, -0.5);
  const head = new THREE.Group(); head.name = 'peck'; head.position.set(0, 0.32, 0.1); g.add(head);
  ball(head, 0.06, N.hen, 0, 0.06, 0.03);
  box(head, 0.02, 0.06, 0.07, N.comb, 0, 0.13, 0.03);
  const bk = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.05, 4), N.beak); bk.rotation.x = Math.PI / 2; bk.position.set(0, 0.06, 0.1); head.add(bk);
  for (const s of [-1, 1]) cyl(g, 0.01, 0.01, 0.14, N.beak, s * 0.04, 0.07, 0, 4);
  return g;
}

// Crow
export function createCrow(){
  const g = new THREE.Group(); g.name = 'crow';
  ball(g, 0.09, N.crow, 0, 0.16, 0, 0.9, 0.85, 1.4);
  ball(g, 0.06, N.crow, 0, 0.25, 0.1);
  const bk = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.08, 4), M.dark); bk.rotation.x = Math.PI / 2; bk.position.set(0, 0.245, 0.18); g.add(bk);
  box(g, 0.08, 0.02, 0.12, N.crow, 0, 0.16, -0.16, 0.3);
  for (const s of [-1, 1]){ box(g, 0.02, 0.08, 0.16, N.crow, s * 0.08, 0.17, -0.01); cyl(g, 0.008, 0.008, 0.08, M.dark, s * 0.03, 0.04, 0, 4); }
  return g;
}

export const CREATORS = {
  villager: createVillager, elder: createElder, cat: createCat, deer: createDeer, keiTruck: createKeiTruck, train: createTrain,
  student: createStudent, shopkeeper: createShopkeeper, monk: createMonk, sweeper: createSweeper, cyclist: createCyclist, dog: createDog, chicken: createChicken, crow: createCrow,
};

export function create(){
  const g = new THREE.Group();
  [[createVillager, -4], [createElder, -2.6], [createCat, -1.4], [createDeer, 0], [createKeiTruck, 2.8]].forEach(([f, x]) => { const m = f(); m.position.x = x; g.add(m); });
  [[createStudent, -4.4], [createShopkeeper, -3.4], [createMonk, -2.3], [createSweeper, -1.2], [createCyclist, 0], [createDog, 1.2], [createChicken, 1.9], [createChicken, 2.3], [createCrow, 2.9]]
    .forEach(([f, x], i) => { const m = f(); m.position.set(x, 0, 2.6 + (i === 7 ? 0.3 : 0)); if (i === 7) m.rotation.y = 0.8; g.add(m); });
  const t = createTrain(); t.rotation.y = Math.PI / 2; t.position.set(0, 0, -5); g.add(t);
  return g;
}
export function animate(model, t){
  model.traverse(o => {
    if (o.name === 'bikeWheel') o.rotation.x = t * 4;
    if (o.name === 'dogTail') o.rotation.z = Math.sin(t * 8) * 0.3;
    if (o.name === 'peck') o.rotation.x = Math.max(0, Math.sin(t * 2.5 + o.parent.position.x * 5)) * 0.9;
    if (o.name === 'broom') o.rotation.y = Math.sin(t * 2) * 0.35;
    if (o.name === 'tail') o.rotation.z = Math.sin(t * 3) * 0.4;
    if (o.name === 'neck') o.rotation.x = 0.6 + Math.sin(t * 0.8) * 0.15;
    if (o.name === 'villager') o.rotation.y = Math.sin(t * 0.5) * 0.3;
  });
}
