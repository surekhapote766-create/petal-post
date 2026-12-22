// Petal Post — food shops (original low-poly models). Each stands on y = 0, front facing +Z, about
// 5 x 4 m like the village shop, with a lit sign board, so they work as pickup counters in the game.
import * as THREE from 'three';
import { box, cyl, roof, VILLAGE_MATS as C, villageMat as mat } from './village.js';

export const TITLE = 'Food shops';
export const LEGEND = 'Sushi bar, takoyaki stand, wagashi sweets shop, izakaya with yakitori grill.';
export const VIEW = { target: [0, 2, 0], home: [6, 9, 22] };
export const OPTIONS = {};
export const DEFAULTS = {};

const F = {
  cedar: mat('#b98b5e', {}, 'wood'), dark: mat('#3a2c24', {}, 'wood'), teal: mat('#2e6f73', { roughness: 0.9 }, 'fabric'), orange: mat('#e7853a', { roughness: 0.9 }, 'fabric'),
  pink: mat('#e98fae', { roughness: 0.9 }, 'fabric'), red: mat('#c8423c', { roughness: 0.9 }, 'fabric'), cream: mat('#f6ecd8'), glass: mat('#bfe0e6', { roughness: 0.1, metalness: 0.1 }),
  fish: mat('#f08a6a'), rice: mat('#fbf7ee'), nori: mat('#2a3a2a'), ball: mat('#c98a4a'), sauce: mat('#5a2e1a'), coal: mat('#ff6a2a', { emissive: '#ff4010', emissiveIntensity: 0.8 }),
  mochiP: mat('#f7c4d4'), mochiG: mat('#b8d89a'), mochiW: mat('#fbf6ec'), straw: mat('#d9b56a', {}, 'thatch'), steel: mat('#c9c4bd', { metalness: 0.5, roughness: 0.4 }),
};
const signTex = new Map();
function signMat(text, bg, fg){
  const k = text + bg; if (signTex.has(k)) return signTex.get(k);
  const c = document.createElement('canvas'); c.width = 256; c.height = 96; const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 256, 96); g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(8, 8, 240, 80);
  g.fillStyle = fg; g.font = 'bold 54px "Yu Gothic","Hiragino Sans","Noto Sans JP",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 128, 52);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.7, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.25 });
  signTex.set(k, m); return m;
}
function sign(g, text, bg, fg, y, z, w = 2.4){ y = 3.58; z = 2.04; box(g, w + 0.16, 0.66, 0.1, C.wood, 0, y, z); const p = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.54), signMat(text, bg, fg)); p.position.set(0, y, z + 0.065); g.add(p); }
// shell shared by the shops: back and side walls, open front with posts, upper floor and tiled gable roof
function shell(g, wall, beam = C.wood){
  box(g, 5, 2.8, 0.2, wall, 0, 1.4, -1.9);
  for (const x of [-2.4, 2.4]) box(g, 0.2, 2.8, 4, wall, x, 1.4, 0);
  for (const x of [-2.45, 2.45]) box(g, 0.22, 3, 0.22, beam, x, 1.5, 1.95);
  box(g, 5.1, 0.25, 0.25, beam, 0, 2.85, 1.95);
  box(g, 5, 1.0, 4, wall, 0, 3.3, -0.1);
  roof(g, 5.6, 4.6, 1.2, C.roofTile, 0, 3.8, -0.1);
  box(g, 5.7, 0.14, 0.2, C.roofEdge, 0, 5.0, -0.1);
  box(g, 5.6, 0.12, 1.4, C.roofTile, 0, 3.05, 2.3, 0.3);
}
function noren(g, m, n = 4, y = 2.3){ for (let i = 0; i < n; i++) box(g, 4.2 / n - 0.06, 0.9, 0.03, m, -2.1 + (i + 0.5) * 4.2 / n, y, 2.0); }
function lantern(g, x, y, z, m = C.lantern, r = 0.22){ cyl(g, r, r, r * 2.5, m, x, y, z, 10); cyl(g, r * 0.72, r * 0.72, 0.06, C.black, x, y + r * 1.3, z, 10); cyl(g, r * 0.72, r * 0.72, 0.06, C.black, x, y - r * 1.3, z, 10); }

// Sushi bar: pale cedar, teal noren, a glass fish case on the counter with nigiri on show
export function createSushiShop(){
  const g = new THREE.Group(); g.name = 'sushiShop';
  shell(g, C.plaster, F.cedar);
  box(g, 4.2, 0.95, 0.8, F.cedar, 0, 0.47, 1.2); box(g, 4.3, 0.08, 0.95, F.dark, 0, 0.98, 1.2);
  box(g, 3.2, 0.32, 0.5, F.glass, 0, 1.18, 1.15);                                     // fish case
  for (let i = 0; i < 7; i++){ const x = -1.3 + i * 0.43; box(g, 0.26, 0.1, 0.14, F.rice, x, 1.07, 1.15); box(g, 0.28, 0.05, 0.15, i % 3 === 1 ? F.nori : F.fish, x, 1.14, 1.15); }
  box(g, 0.6, 0.04, 0.6, F.dark, -1.4, 0.04, -0.6); box(g, 1.8, 1.4, 0.5, F.dark, 0.9, 0.7, -1.6);   // back shelf
  for (let i = 0; i < 4; i++) cyl(g, 0.12, 0.12, 0.22, i % 2 ? F.cream : F.teal, 0.3 + i * 0.4, 1.53, -1.6, 10);
  noren(g, F.teal, 3);
  sign(g, '寿司', '#f6ecd8', '#1f4f52', 3.6, 1.7);
  lantern(g, 2.05, 2.3, 2.3, mat('#fff4dc', { emissive: '#ffd98a', emissiveIntensity: 0.4 }, 'fabric'));
  return g;
}

// Takoyaki stand: a small open kiosk with an orange awning and a hot plate of round dumplings
export function createTakoyakiStand(){
  const g = new THREE.Group(); g.name = 'takoyakiStand';
  shell(g, mat('#f0d9b5', {}, 'plaster'), C.wood);
  box(g, 4.2, 0.95, 0.8, C.woodLight, 0, 0.47, 1.2); box(g, 4.3, 0.08, 0.95, F.steel, 0, 0.98, 1.2);
  box(g, 1.6, 0.12, 0.6, F.dark, -0.7, 1.08, 1.2);                                     // hot plate
  for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++){ const b = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), F.ball); b.position.set(-1.35 + i * 0.25, 1.18, 1.05 + r * 0.28); g.add(b); }
  for (let i = 0; i < 3; i++){ box(g, 0.34, 0.06, 0.22, C.woodLight, 0.8 + i * 0.42, 1.06, 1.2); for (let k = 0; k < 3; k++){ const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), F.sauce); b.position.set(0.7 + i * 0.42 + k * 0.1, 1.13, 1.2); g.add(b); } }
  // striped awning instead of noren
  for (let i = 0; i < 8; i++) box(g, 0.66, 0.08, 1.5, i % 2 ? F.orange : F.cream, -2.3 + i * 0.66, 2.75, 2.55, 0.35);
  // big octopus-ish ball mascot on the roof edge
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.45, 14, 10), F.ball); m.position.set(1.8, 3.6, 1.8); g.add(m);
  for (const x of [-0.15, 0.15]){ const e = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), C.black); e.position.set(1.8 + x, 3.7, 2.22); g.add(e); }
  sign(g, 'たこ焼', '#e7853a', '#fff8ec', 3.6, 1.7, 2.2);
  lantern(g, -2.05, 2.3, 2.4);
  return g;
}

// Wagashi shop: white walls, pink noren, a sweets case with mochi in pink, green and white
export function createWagashiShop(){
  const g = new THREE.Group(); g.name = 'wagashiShop';
  shell(g, F.cream, C.wood);
  box(g, 4.2, 0.95, 0.8, C.wood, 0, 0.47, 1.2); box(g, 4.3, 0.08, 0.95, C.woodLight, 0, 0.98, 1.2);
  box(g, 3.4, 0.36, 0.55, F.glass, 0, 1.2, 1.15);
  const ms = [F.mochiP, F.mochiG, F.mochiW];
  for (let r = 0; r < 2; r++) for (let i = 0; i < 8; i++){ const b = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 7), ms[(i + r) % 3]); b.scale.y = 0.7; b.position.set(-1.45 + i * 0.41, 1.1, 1.02 + r * 0.26); g.add(b); }
  // dango skewers in a jar
  cyl(g, 0.16, 0.16, 0.3, C.woodLight, 1.9, 1.15, 1.2, 10);
  for (let k = 0; k < 3; k++){ cyl(g, 0.012, 0.012, 0.6, C.woodLight, 1.84 + k * 0.06, 1.5, 1.2, 4); for (let j = 0; j < 3; j++){ const b = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), ms[j]); b.position.set(1.84 + k * 0.06, 1.55 + j * 0.1, 1.2); g.add(b); } }
  noren(g, F.pink, 3);
  sign(g, '和菓子', '#fbf6ec', '#b0456a', 3.6, 1.7);
  // red parasol and bench out front
  cyl(g, 0.03, 0.03, 2.2, C.wood, -1.9, 1.1, 2.9, 6); cyl(g, 0.02, 1.0, 0.35, F.red, -1.9, 2.25, 2.9, 14);
  box(g, 1.4, 0.08, 0.5, F.red, -0.9, 0.45, 2.9); for (const x of [-1.5, -0.3]) box(g, 0.08, 0.45, 0.4, C.wood, x, 0.22, 2.9);
  return g;
}

// Izakaya: dark wood front, red lanterns, a smoking yakitori grill by the counter and a straw rope
export function createIzakaya(){
  const g = new THREE.Group(); g.name = 'izakaya';
  shell(g, mat('#c9b79a', {}, 'plaster'), F.dark);
  box(g, 4.2, 0.95, 0.8, F.dark, 0, 0.47, 1.2); box(g, 4.3, 0.08, 0.95, C.woodLight, 0, 0.98, 1.2);
  box(g, 1.4, 0.2, 0.4, F.steel, 1.1, 1.12, 1.2); box(g, 1.3, 0.05, 0.3, F.coal, 1.1, 1.2, 1.2);   // grill
  for (let i = 0; i < 6; i++){ cyl(g, 0.008, 0.008, 0.5, C.woodLight, 0.6 + i * 0.2, 1.27, 1.2, 4, Math.PI / 2); for (let k = 0; k < 3; k++){ const b = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.06, 0.07), F.sauce); b.position.set(0.6 + i * 0.2, 1.27, 1.08 + k * 0.1); g.add(b); } }
  for (let i = 0; i < 3; i++) cyl(g, 0.09, 0.07, 0.24, F.cream, -1.5 + i * 0.3, 1.14, 1.2, 10);   // sake cups
  noren(g, mat('#2b2f3a', { roughness: 0.9 }, 'fabric'), 2, 2.25);
  box(g, 4.8, 0.12, 0.12, F.straw, 0, 2.68, 2.08);                                      // straw rope
  sign(g, '居酒屋', '#2a2522', '#f4d48a', 3.6, 1.7);
  for (const x of [-2.1, -1.2, 1.2, 2.1]) lantern(g, x, 2.35, 2.35, C.lantern, 0.2);
  // smoke over the grill
  const smoke = new THREE.Group(); smoke.name = 'grillSmoke'; g.add(smoke);
  for (let i = 0; i < 4; i++){ const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 0), new THREE.MeshStandardMaterial({ color: '#e8e2da', transparent: true, opacity: 0.5, flatShading: true, depthWrite: false })); s.userData.seed = i / 4; smoke.add(s); }
  return g;
}

export const CREATORS = { sushiShop: createSushiShop, takoyakiStand: createTakoyakiStand, wagashiShop: createWagashiShop, izakaya: createIzakaya };

export function create(){
  const g = new THREE.Group();
  [createSushiShop, createTakoyakiStand, createWagashiShop, createIzakaya].forEach((f, i) => { const m = f(); m.position.x = -10.5 + i * 7; g.add(m); });
  return g;
}
export function animate(model, t){
  model.traverse(o => { if (o.name === 'grillSmoke') o.children.forEach(s => { const k = (t * 0.35 + s.userData.seed) % 1; s.position.set(1.1 + Math.sin(k * 6 + s.userData.seed * 9) * 0.15, 1.4 + k * 1.6, 1.2); s.scale.setScalar(0.6 + k * 1.8); s.material.opacity = 0.5 * (1 - k); }); });
}
