// Petal Post — more buildings: five kinds of houses (each one a little different in size and colour),
// the car dealer, the big thrift store, the weapon shop, streetlights and park pieces.
// Every model faces +Z (door side) and stands on y = 0. Colours come from a seeded random sequence, so all
// players get the same village. Materials that differ only in colour are merged when the world bakes them.
import * as THREE from 'three';
import { box, cyl, roof, pyramid, villageMat } from './village.js';

export const TITLE = 'Houses, shops and parks';
export const LEGEND = 'Back: car dealer, thrift store, weapon shop · Middle: modern house, brick house, cottage, apartments, family house with garage · Front: streetlight, fountain, swings, slide, sandbox, picnic table, flower bed, goal, hoop';
export const VIEW = { target: [0, 2, 0], home: [14, 24, 52] };
export const OPTIONS = {};
export const DEFAULTS = {};

function rng(seed){ let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
let R = rng(4242);
export function resetVariety(seed = 4242){ R = rng(seed); }        // the world calls this before it builds, so every player gets the same houses
const pick = a => a[Math.floor(R() * a.length)];
const cache = new Map();
const M = (color, kind, extra = {}) => { const k = color + '|' + (kind || '') + '|' + JSON.stringify(extra); if (!cache.has(k)) cache.set(k, villageMat(color, extra, kind)); return cache.get(k); };

const WALLS = ['#ece3d2', '#dfe4e6', '#f1e2c4', '#cfd9c8', '#ead2c6', '#c8cfd6', '#f3efe6', '#e2d5b8'];
const ROOFS = ['#4a5560', '#7a3b32', '#3b4a3f', '#5b4a3a', '#2f3a48', '#6a6460'];
const BRICK = ['#b5634a', '#a5573f', '#c27a5a', '#9a6a52'];
const TRIM = ['#ffffff', '#3b2a22', '#2a3440', '#f1e9d8'];
const glass = () => M('#2c3a46', null, { roughness: 0.15, metalness: 0.4, emissive: '#ffcf8a', emissiveIntensity: 0.02 });   // windows glow a little at night
const dark = () => M('#2a2522', null, { roughness: 0.6 });
const metal = () => M('#9aa0a4', 'metal', { roughness: 0.45, metalness: 0.5 });
const concrete = c => M(c || '#c9c4bb', 'concrete', { roughness: 0.95 });

// a window with a frame, glass and a sill; `side` = which wall (0 front +Z, 1 right +X, 2 back, 3 left)
function win(g, w, h, x, y, z, side = 0, trim = '#ffffff'){
  const T = M(trim), rot = [0, Math.PI / 2, Math.PI, -Math.PI / 2][side], grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.y = rot; g.add(grp);
  box(grp, w + 0.16, h + 0.16, 0.06, T, 0, 0, 0.0); box(grp, w, h, 0.07, glass(), 0, 0, 0.02);
  box(grp, 0.05, h, 0.09, T, 0, 0, 0.04); box(grp, w + 0.3, 0.07, 0.18, T, 0, -h / 2 - 0.1, 0.06);
  return grp;
}
function door(g, x, z, color = '#6a4630', side = 0){
  const grp = new THREE.Group(); grp.position.set(x, 0, z); grp.rotation.y = [0, Math.PI / 2, Math.PI, -Math.PI / 2][side]; g.add(grp);
  box(grp, 1.1, 2.15, 0.08, M(color, 'wood'), 0, 1.07, 0.02); box(grp, 1.3, 0.12, 0.12, M('#ffffff'), 0, 2.2, 0.03);
  cyl(grp, 0.04, 0.04, 0.06, metal(), 0.38, 1.05, 0.09, 8, Math.PI / 2);
  return grp;
}
function plinth(g, w, d){ box(g, w + 0.2, 1.4, d + 0.2, concrete('#b8b2a8'), 0, -0.5, 0); }   // foundation: on a slope the low side shows it

// ---------- houses ----------
export function createHouseModern(){
  const g = new THREE.Group(); g.name = 'houseModern';
  const w = 5.6 + R() * 1.4, d = 4.8 + R() * 1, h1 = 2.8, wall = M(pick(WALLS), pick(['siding', 'concrete', 'plaster'])), trim = pick(TRIM);
  plinth(g, w, d);
  box(g, w, h1, d, wall, 0, h1 / 2, 0);
  const up = w * (0.65 + R() * 0.3), ux = (w - up) / 2 * (R() < 0.5 ? -1 : 1);
  box(g, up, h1, d, M(pick(WALLS), pick(['siding', 'plaster'])), ux, h1 * 1.5, 0);
  box(g, up + 0.3, 0.25, d + 0.3, M(trim), ux, h1 * 2 + 0.1, 0);                         // flat roof edge
  box(g, w + 0.25, 0.18, d + 0.25, M(trim), 0, h1 + 0.05, 0);
  win(g, 2.2, 1.4, -w / 2 + 1.6, 1.4, d / 2 + 0.01, 0, trim); door(g, w / 2 - 1.1, d / 2 + 0.01);
  win(g, 1.6, 1.1, ux, h1 + 1.5, d / 2 + 0.01, 0, trim);
  for (const s of [-1, 1]) win(g, 1.0, 1.0, s * (w / 2 + 0.01), 1.5, 0, s > 0 ? 1 : 3, trim);
  // balcony with a glass rail on the upper floor
  box(g, up * 0.7, 0.12, 1.0, concrete(), ux, h1 + 0.1, d / 2 + 0.5); box(g, up * 0.7, 0.8, 0.05, M('#a8c4d0', null, { transparent: true, opacity: 0.5, roughness: 0.1 }), ux, h1 + 0.6, d / 2 + 1.0);
  box(g, 0.8, 0.55, 0.3, M('#e8e8e4'), -w / 2 + 0.7, 0.4, -d / 2 - 0.2);                     // air conditioner outside unit
  return g;
}
export function createHouseBrick(){
  const g = new THREE.Group(); g.name = 'houseBrick';
  const w = 5.4 + R() * 1.2, d = 4.4 + R() * 0.8, h = 3.0 + R() * 0.6, brick = M(pick(BRICK), 'brick'), trim = pick(['#ffffff', '#f1e9d8']), roofC = M(pick(ROOFS), 'shingle', { roughness: 0.7 });
  plinth(g, w, d);
  box(g, w, h, d, brick, 0, h / 2, 0);
  roof(g, w + 0.6, d + 0.8, 1.7 + R() * 0.6, roofC, 0, h, 0);
  box(g, 0.7, 2.2, 0.7, brick, w * 0.25, h + 1.2, -d * 0.15);                                  // chimney
  box(g, 0.85, 0.15, 0.85, concrete(), w * 0.25, h + 2.3, -d * 0.15);
  door(g, 0, d / 2 + 0.01, pick(['#2f4a7a', '#6a2a2a', '#2f5a3a', '#3b2a22']));
  for (const s of [-1, 1]){ win(g, 1.1, 1.3, s * w * 0.3, 1.5, d / 2 + 0.01, 0, trim); box(g, 0.35, 1.4, 0.05, M(pick(['#2f4a3a', '#5a2a2a', '#2a3440'])), s * w * 0.3 + s * 0.78, 1.5, d / 2 + 0.05); }
  // porch: a small roof on two white posts
  box(g, 2.4, 0.12, 1.4, M(trim), 0, 2.5, d / 2 + 0.7); for (const s of [-1, 1]) cyl(g, 0.08, 0.08, 2.5, M(trim), s * 1.05, 1.25, d / 2 + 1.3, 8);
  box(g, 2.4, 0.15, 1.5, concrete(), 0, 0.06, d / 2 + 0.75);
  for (const s of [-1, 1]) win(g, 0.9, 1.1, s * (w / 2 + 0.01), 1.6, 0, s > 0 ? 1 : 3, trim);
  return g;
}
export function createCottage(){
  const g = new THREE.Group(); g.name = 'cottage';
  const w = 4.0 + R() * 0.8, d = 3.6 + R() * 0.6, h = 2.5, wall = M(pick(['#c89a6a', '#b88a5a', '#d8b48a', '#e6d2b0']), 'wood'), roofC = M(pick(ROOFS), pick(['roof', 'shingle']), { roughness: 0.65 });
  plinth(g, w, d);
  box(g, w, h, d, wall, 0, h / 2, 0);
  pyramid(g, 0.3, Math.max(w, d) * 0.78 + 0.4, 1.8, roofC, 0, h + 0.9, 0);
  door(g, -w * 0.2, d / 2 + 0.01, '#5a3a26'); win(g, 1.0, 0.9, w * 0.22, 1.5, d / 2 + 0.01, 0, '#f1e9d8');
  box(g, 1.2, 0.3, 0.35, M('#7a5642', 'wood'), w * 0.22, 0.88, d / 2 + 0.2);                   // flower box
  for (let i = 0; i < 5; i++){ const f = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 4), M(pick(['#e8504a', '#f2c94c', '#f4b6c8', '#c46fd8']))); f.position.set(w * 0.22 - 0.45 + i * 0.22, 1.1, d / 2 + 0.2); g.add(f); }
  // a low picket fence round the front garden
  const fw = w + 1.6, fz = d / 2 + 2.0, fence = M('#f5efe2');
  for (let x = -fw / 2; x <= fw / 2 + 0.01; x += 0.32) if (Math.abs(x + w * 0.2) > 0.6) box(g, 0.08, 0.75, 0.05, fence, x, 0.38, fz);
  box(g, fw, 0.07, 0.04, fence, 0, 0.55, fz);
  for (const s of [-1, 1]){ for (let z = -d / 2; z < fz; z += 0.32) box(g, 0.05, 0.75, 0.08, fence, s * fw / 2, 0.38, z); }
  return g;
}
export function createApartment(){
  const g = new THREE.Group(); g.name = 'apartment';
  const floors = 3 + (R() < 0.35 ? 1 : 0), w = 7.6 + R() * 1, d = 5.6, fh = 2.8, wall = concrete(pick(['#d9d4ca', '#cfd6d8', '#e4dccb', '#c8c0b4'])), rail = M(pick(['#3b4a56', '#5a5048', '#2a3440']));
  plinth(g, w, d);
  box(g, w, fh * floors, d, wall, 0, fh * floors / 2, 0);
  box(g, w + 0.3, 0.35, d + 0.3, concrete('#b9b2a8'), 0, fh * floors + 0.15, 0);
  box(g, 1.2, 1.0, 1.2, metal(), w * 0.3, fh * floors + 0.8, -d * 0.2);                         // water tank on the roof
  for (let f = 0; f < floors; f++){ const y = f * fh;
    for (const s of [-1, 1]){
      if (f > 0){ box(g, w * 0.42, 0.14, 1.1, concrete(), s * w * 0.25, y + 0.05, d / 2 + 0.55); box(g, w * 0.42, 0.9, 0.06, rail, s * w * 0.25, y + 0.55, d / 2 + 1.08); }
      win(g, 1.3, 1.4, s * w * 0.25 - 0.6, y + 1.3, d / 2 + 0.01, 0); door(g, s * w * 0.25 + 0.9, d / 2 + 0.01, '#8a8a86');
      win(g, 1.0, 1.0, s * w * 0.25, y + 1.6, -d / 2 - 0.01, 2);
    }
  }
  // outside stairs up the side
  const sx = w / 2 + 0.6;
  for (let f = 0; f < floors - 1; f++) for (let i = 0; i < 10; i++){ box(g, 1.1, 0.12, 0.35, metal(), sx, f * fh + 0.28 * (i + 1), d / 2 - 0.4 - i * 0.42); }
  for (let f = 1; f < floors; f++) box(g, 1.2, 0.1, d, metal(), sx, f * fh, 0);
  box(g, 0.06, fh * floors, 0.06, rail, sx + 0.55, fh * floors / 2, d / 2); box(g, 0.06, fh * floors, 0.06, rail, sx + 0.55, fh * floors / 2, -d / 2);
  return g;
}
export function createFamilyHouse(){
  const g = new THREE.Group(); g.name = 'familyHouse';
  const w = 5.2 + R() * 0.8, d = 5.4, h = 2.9, wall = M(pick(WALLS), pick(['plaster', 'siding'])), roofC = M(pick(ROOFS), 'roof', { roughness: 0.6 }), trim = pick(TRIM);
  plinth(g, w + 3.4, d);
  box(g, w, h * 2, d, wall, -1.4, h, 0);
  roof(g, w + 0.6, d + 0.8, 1.6, roofC, -1.4, h * 2, 0);
  win(g, 1.4, 1.2, -1.4 - w * 0.22, 1.5, d / 2 + 0.01, 0, trim); win(g, 1.2, 1.0, -1.4, h + 1.4, d / 2 + 0.01, 0, trim); win(g, 1.2, 1.0, -1.4 + w * 0.3, h + 1.4, d / 2 + 0.01, 0, trim);
  door(g, -1.4 + w * 0.24, d / 2 + 0.01, pick(['#3b2a22', '#6a4630', '#2a3440']));
  // the garage on the side with a metal roller shutter
  box(g, 3.4, h * 0.95, d, wall, w / 2 - 1.4 + 1.7, h * 0.475, 0);
  box(g, 3.6, 0.2, d + 0.3, M(trim), w / 2 - 1.4 + 1.7, h * 0.95 + 0.1, 0);
  box(g, 2.8, 2.2, 0.06, metal(), w / 2 - 1.4 + 1.7, 1.1, d / 2 + 0.02);
  box(g, 3.2, 0.1, 3.2, concrete('#a9a49b'), w / 2 - 1.4 + 1.7, 0.03, d / 2 + 1.6);            // driveway
  for (const s of [-1, 1]) win(g, 1.0, 1.0, s > 0 ? w / 2 - 1.4 + 3.41 : -1.4 - w / 2 - 0.01, 1.6, 0, s > 0 ? 1 : 3, trim);
  return g;
}

// ---------- shops ----------
// painted signboard (text in a canvas)
function sign(g, text, w, h, x, y, z, bg = '#c8423c', fg = '#fff', ry = 0){
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const x2 = c.getContext('2d');
  x2.fillStyle = bg; x2.fillRect(0, 0, c.width, c.height); x2.fillStyle = fg; x2.textAlign = 'center'; x2.textBaseline = 'middle';
  let fs = c.height * 0.62; x2.font = `900 ${fs}px system-ui, sans-serif`; while (x2.measureText(text).width > c.width * 0.9) { fs *= 0.92; x2.font = `900 ${fs}px system-ui, sans-serif`; }
  x2.fillText(text, c.width / 2, c.height / 2 + fs * 0.04);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.15 }));
  m.position.set(x, y, z); m.rotation.y = ry; g.add(m); return m;
}
export function createCarDealer(){
  const g = new THREE.Group(); g.name = 'carDealer';
  const w = 16, d = 10, h = 5;
  plinth(g, w, d);
  box(g, w, 0.2, d, concrete('#e4e2dc'), 0, 0.1, 0);                                             // showroom floor
  box(g, w, h, 0.3, M('#e9ecee', 'concrete'), 0, h / 2, -d / 2);                                 // back wall
  for (const s of [-1, 1]) box(g, 0.3, h, d, M('#e9ecee', 'concrete'), s * w / 2, h / 2, 0);
  box(g, w + 0.6, 0.6, d + 0.6, M('#2a3440'), 0, h + 0.3, 0);                                    // roof slab
  box(g, w - 0.4, h - 0.3, 0.06, M('#9fc2d4', null, { transparent: true, opacity: 0.35, roughness: 0.05, metalness: 0.3, depthWrite: false }), 0, (h - 0.3) / 2 + 0.2, d / 2);   // glass front
  for (let i = -2; i <= 2; i++) box(g, 0.14, h, 0.14, M('#2a3440'), i * w / 5, h / 2, d / 2);
  sign(g, 'SAKURA MOTORS', 10, 1.3, 0, h + 1.35, d / 2 + 0.36, '#1f3a5a');
  box(g, 10.4, 1.5, 0.3, M('#1f3a5a'), 0, h + 1.35, d / 2 + 0.18);
  box(g, 4, 1.0, 1.4, M('#ffffff'), -w / 2 + 3, 0.7, -d / 2 + 1.5);                              // sales desk
  // forecourt flags
  for (const x of [-w / 2 - 1, w / 2 + 1]){ cyl(g, 0.06, 0.06, 6, metal(), x, 3, d / 2 + 1, 8); box(g, 0.05, 1.6, 0.9, M(x < 0 ? '#e8504a' : '#4aa8d8'), x, 5.2, d / 2 + 1.5); }
  box(g, w + 2, 0.08, 6, concrete('#b8b4ab'), 0, 0.04, d / 2 + 3);                                 // paved forecourt
  return g;
}
export function createThriftStore(){
  const g = new THREE.Group(); g.name = 'thriftStore';
  const w = 14, d = 10, h = 5.4;
  plinth(g, w, d);
  box(g, w, h, d, M('#b8735a', 'brick'), 0, h / 2, 0);
  box(g, w + 0.4, 0.5, d + 0.4, M('#5a4a3a'), 0, h + 0.25, 0);
  // striped awning over the shop windows and the door
  for (let i = 0; i < 14; i++) box(g, 1.0, 0.08, 1.6, M(i % 2 ? '#f5efe2' : '#2f7a5a'), -w / 2 + 0.5 + i, 3.1, d / 2 + 0.75, 0.35);
  for (const s of [-1, 1]) win(g, 4.2, 2.0, s * 4, 1.6, d / 2 + 0.01, 0, '#3b2a22');
  box(g, 2.2, 2.6, 0.1, M('#3b2a22', 'wood'), 0, 1.3, d / 2 + 0.02); box(g, 1.6, 1.8, 0.05, glass(), 0, 1.4, d / 2 + 0.08);
  sign(g, 'THRIFT & ANTIQUES', 9, 1.2, 0, 4.25, d / 2 + 0.03, '#f2e6c8', '#3b2a22');
  // things on display outside: an old armchair and a lamp
  box(g, 1.0, 0.5, 0.9, M('#8a4a4a', 'fabric'), 5.5, 0.35, d / 2 + 1.8); box(g, 1.0, 0.8, 0.2, M('#8a4a4a', 'fabric'), 5.5, 0.8, d / 2 + 1.4);
  cyl(g, 0.03, 0.03, 1.5, M('#b8913f', null, { metalness: 0.6, roughness: 0.35 }), -5.5, 0.75, d / 2 + 1.6, 6); cyl(g, 0.1, 0.32, 0.4, M('#f1e2c4', 'fabric'), -5.5, 1.6, d / 2 + 1.6, 12);
  return g;
}
export function createWeaponShop(){
  const g = new THREE.Group(); g.name = 'weaponShop';
  const w = 7, d = 6, h = 3.6;
  plinth(g, w, d);
  box(g, w, h, d, M('#4a3a30', 'wood'), 0, h / 2, 0);
  roof(g, w + 0.8, d + 1, 1.6, M('#2f2a28', 'roof', { roughness: 0.6 }), 0, h, 0);
  box(g, 2.0, 2.4, 0.1, M('#2a2522', 'wood'), 0, 1.2, d / 2 + 0.02);
  for (const s of [-1, 1]) win(g, 1.3, 1.1, s * 2.2, 1.7, d / 2 + 0.01, 0, '#2a2522');
  sign(g, '⚔ ARMORY', 4.6, 1.0, 0, 3.15, d / 2 + 0.06, '#2a2522', '#f2c94c');
  // crossed swords over the door
  for (const s of [-1, 1]) box(g, 0.06, 1.3, 0.04, M('#d8dcdf', null, { metalness: 0.8, roughness: 0.25 }), s * 0.25, 2.75, d / 2 + 0.12, 0, 0, s * 0.7);
  for (const s of [-1, 1]) box(g, 0.5, 2.6, 0.5, M('#2a2522'), s * (w / 2 - 0.25), 1.3, d / 2 - 0.25);
  return g;
}

// ---------- street furniture and parks ----------
export function createStreetlight(){
  const g = new THREE.Group(); g.name = 'streetlight';
  const pole = M('#3a4048', null, { roughness: 0.5, metalness: 0.5 });
  cyl(g, 0.14, 0.18, 0.4, pole, 0, 0.2, 0, 10);
  cyl(g, 0.07, 0.09, 5.2, pole, 0, 2.8, 0, 10);
  box(g, 0.08, 0.08, 1.4, pole, 0, 5.3, 0.65);
  box(g, 0.36, 0.14, 0.6, pole, 0, 5.24, 1.3);
  box(g, 0.3, 0.04, 0.5, M('#fff6dc', null, { emissive: '#ffd890', emissiveIntensity: 0.05 }), 0, 5.15, 1.3);   // lamp: glows at night
  return g;
}
export function createFountain(){
  const g = new THREE.Group(); g.name = 'fountain';
  const st = M('#c9c3b8', 'stone', { roughness: 0.9 }), water = M('#6fb3d0', null, { roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.85 });
  cyl(g, 2.4, 2.5, 0.6, st, 0, 0.3, 0, 24); cyl(g, 2.1, 2.1, 0.05, water, 0, 0.55, 0, 24);
  cyl(g, 0.35, 0.45, 1.4, st, 0, 1.2, 0, 12); cyl(g, 1.0, 0.6, 0.3, st, 0, 1.95, 0, 16); cyl(g, 0.85, 0.85, 0.04, water, 0, 2.1, 0, 16);
  const spout = new THREE.Mesh(new THREE.ConeGeometry(0.25, 1.0, 10), M('#bfe4f2', null, { transparent: true, opacity: 0.6, emissive: '#bfe4f2', emissiveIntensity: 0.1 })); spout.position.y = 2.6; spout.name = 'spout'; g.add(spout);
  return g;
}
export function createSwingSet(){
  const g = new THREE.Group(); g.name = 'swingSet';
  const frame = M('#e8504a', null, { roughness: 0.45 }), chain = M('#9aa0a4', null, { metalness: 0.6 }), seat = M('#2f4a7a');
  for (const s of [-1, 1]) for (const k of [-1, 1]) box(g, 0.1, 2.7, 0.1, frame, s * 1.8, 1.3, k * 0.5, k * 0.2, 0, 0);
  cyl(g, 0.07, 0.07, 3.8, frame, 0, 2.55, 0, 8, 0, Math.PI / 2);
  for (const x of [-0.8, 0.8]){ for (const dx of [-0.22, 0.22]) box(g, 0.025, 1.9, 0.025, chain, x + dx, 1.55, 0); box(g, 0.55, 0.06, 0.25, seat, x, 0.6, 0); }
  return g;
}
export function createSlide(){
  const g = new THREE.Group(); g.name = 'slide';
  const frame = M('#4aa8d8', null, { roughness: 0.4 }), chute = M('#f2c94c', null, { roughness: 0.3 });
  for (const s of [-1, 1]) box(g, 0.08, 2.0, 0.08, frame, s * 0.35, 1.0, -1.2);
  for (let i = 0; i < 6; i++) box(g, 0.7, 0.05, 0.12, frame, 0, 0.3 + i * 0.3, -1.45 - i * 0.05);
  box(g, 0.9, 0.08, 0.9, frame, 0, 1.9, -1.0);
  const c = box(g, 0.6, 0.06, 2.9, chute, 0, 1.05, 0.25, 0.62); for (const s of [-1, 1]) box(g, 0.05, 0.2, 2.9, chute, s * 0.3, 1.15, 0.25, 0.62);
  return g;
}
export function createSandbox(){
  const g = new THREE.Group(); g.name = 'sandbox';
  const wood = M('#b88a5a', 'wood');
  for (const s of [-1, 1]){ box(g, 2.4, 0.3, 0.14, wood, 0, 0.15, s * 1.13); box(g, 0.14, 0.3, 2.4, wood, s * 1.13, 0.15, 0); }
  box(g, 2.2, 0.2, 2.2, M('#e8d6a8', 'gravel', { roughness: 1 }), 0, 0.12, 0);
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.2, 10), M('#e8504a')); b.position.set(0.5, 0.3, -0.3); g.add(b);
  return g;
}
export function createPicnicTable(){
  const g = new THREE.Group(); g.name = 'picnicTable';
  const wood = M('#9a6a46', 'wood');
  box(g, 2.0, 0.08, 0.8, wood, 0, 0.75, 0);
  for (const s of [-1, 1]){ box(g, 2.0, 0.06, 0.3, wood, 0, 0.45, s * 0.65); box(g, 0.08, 0.8, 1.6, wood, s * 0.8, 0.38, 0, 0, 0, 0); }
  return g;
}
export function createFlowerBed(){
  const g = new THREE.Group(); g.name = 'flowerBed';
  box(g, 2.0, 0.3, 1.0, M('#a9a296', 'stone'), 0, 0.15, 0); box(g, 1.85, 0.12, 0.85, M('#5a4030'), 0, 0.28, 0);
  const cols = ['#e8504a', '#f2c94c', '#f4b6c8', '#c46fd8', '#ffffff'];
  for (let i = 0; i < 14; i++){ const f = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 4), M(cols[i % cols.length])); f.position.set(-0.8 + (i % 7) * 0.27, 0.45, i < 7 ? -0.18 : 0.18); g.add(f); }
  box(g, 1.8, 0.15, 0.7, M('#5f9a4a', null, { flatShading: true }), 0, 0.37, 0);
  return g;
}
export function createSoccerGoal(){
  const g = new THREE.Group(); g.name = 'soccerGoal';
  const w = M('#ffffff', null, { roughness: 0.4 }), net = M('#ffffff', null, { transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false });
  for (const s of [-1, 1]) cyl(g, 0.06, 0.06, 2.0, w, s * 1.8, 1.0, 0, 8);
  cyl(g, 0.06, 0.06, 3.7, w, 0, 2.0, 0, 8, 0, Math.PI / 2);
  box(g, 3.6, 2.0, 0.02, net, 0, 1.0, -1.0); for (const s of [-1, 1]) box(g, 0.02, 2.0, 1.0, net, s * 1.8, 1.0, -0.5); box(g, 3.6, 0.02, 1.0, net, 0, 2.0, -0.5);
  return g;
}
export function createBasketHoop(){
  const g = new THREE.Group(); g.name = 'basketHoop';
  const pole = M('#3a4048', null, { metalness: 0.5, roughness: 0.4 });
  cyl(g, 0.08, 0.1, 3.4, pole, 0, 1.7, -0.6, 8); box(g, 0.08, 0.08, 0.8, pole, 0, 3.2, -0.25);
  box(g, 1.6, 1.05, 0.05, M('#ffffff'), 0, 3.4, 0.15); box(g, 0.55, 0.42, 0.06, M('#e8504a'), 0, 3.2, 0.16);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.02, 6, 16), M('#e8504a')); rim.rotation.x = Math.PI / 2; rim.position.set(0, 3.05, 0.45); g.add(rim);
  return g;
}

export const CREATORS = {
  carDealer: createCarDealer, thriftStore: createThriftStore, weaponShop: createWeaponShop,
  houseModern: createHouseModern, houseBrick: createHouseBrick, cottage: createCottage, apartment: createApartment, familyHouse: createFamilyHouse,
  streetlight: createStreetlight, fountain: createFountain, swingSet: createSwingSet, slide: createSlide, sandbox: createSandbox, picnicTable: createPicnicTable, flowerBed: createFlowerBed, soccerGoal: createSoccerGoal, basketHoop: createBasketHoop,
};
// viewer page: everything laid out in rows
export function create(){
  const g = new THREE.Group();
  const rows = [[['carDealer', 'thriftStore', 'weaponShop'], -16, 20], [['houseModern', 'houseBrick', 'cottage', 'apartment', 'familyHouse'], 0, 11], [['streetlight', 'fountain', 'swingSet', 'slide', 'sandbox', 'picnicTable', 'flowerBed', 'soccerGoal', 'basketHoop'], 12, 5]];
  for (const [list, z, step] of rows) list.forEach((k, i) => { const m = CREATORS[k](); m.position.set((i - (list.length - 1) / 2) * step, 0, z); g.add(m); });
  return g;
}
export function animate(){}
