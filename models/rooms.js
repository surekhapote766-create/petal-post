// Petal Post — the general store ("Sakura Mart", a made-up konbini chain) and the inside of the houses you live in.
// Same blocky, softly rounded style as the village. Interiors are built once, away from the map, and you are moved
// into them when you go through your front door.
import * as THREE from 'three';
import { makeMat, boxGeo, cylGeo } from './style.js';

export const TITLE = 'Store and home interiors';
export const LEGEND = 'Left: Sakura Mart general store · Right: inside a home (tatami room, kitchen, futon, wardrobe)';
export const VIEW = { target: [0, 1.5, 0], home: [6, 9, 16] };
export const OPTIONS = {};
export const DEFAULTS = {};

const mat = (color, extra = {}, kind) => makeMat(color, kind, { roughness: 0.75, ...extra });
function canvasTex(w, h, draw, repeat){ const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (repeat){ t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); } t.anisotropy = 4; return t; }
let M;
// the Western-style homes swap the tatami for a wooden or tiled floor and get their own wall colour
const FLOORS = {};
function floorMat(kind){
  if (FLOORS[kind]) return FLOORS[kind];
  const t = canvasTex(256, 256, (g, w, h) => {
    if (kind === 'tile'){ g.fillStyle = '#d9d6cf'; g.fillRect(0, 0, w, h); for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++){ g.fillStyle = (x + y) % 2 ? '#e8e5de' : '#dedbd3'; g.fillRect(x * 128 + 2, y * 128 + 2, 124, 124); } }
    else { for (let i = 0; i < 8; i++){ g.fillStyle = ['#a0744c', '#94683f', '#a87c52', '#8c6038'][i % 4]; g.fillRect(0, i * 32, w, 31); g.fillStyle = 'rgba(40,20,10,.25)'; g.fillRect(((i * 97) % 200) + 20, i * 32, 2, 31); }
      g.strokeStyle = 'rgba(60,35,15,.18)'; for (let i = 0; i < 40; i++){ const y = Math.random() * h; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w / 3, y + 3, w * 2 / 3, y - 3, w, y); g.stroke(); } }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return FLOORS[kind] = new THREE.MeshStandardMaterial({ map: t, roughness: kind === 'tile' ? 0.35 : 0.7 });
}
function mats(T){
  if (M && T?.floor) return { ...M, tatami: floorMat(T.floor), plaster: mat(T.wall || '#efe6d2', {}, 'plaster') };
  if (M) return M;
  const sign = canvasTex(512, 96, (g, w, h) => { g.fillStyle = '#fffaf4'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#e46a8c'; g.beginPath(); for (let k = 0; k < 5; k++){ const a = k / 5 * Math.PI * 2 - Math.PI / 2; g.ellipse(52 + Math.cos(a) * 16, 48 + Math.sin(a) * 16, 13, 9, a, 0, 7); } g.fill();
    g.fillStyle = '#f6d04d'; g.beginPath(); g.arc(52, 48, 8, 0, 7); g.fill();
    g.fillStyle = '#2f7a4a'; g.font = 'bold 52px system-ui, sans-serif'; g.textBaseline = 'middle'; g.fillText('SAKURA MART', 92, 50); });
  const tatami = canvasTex(256, 256, (g, w, h) => {
    for (const [x, y, ww, hh] of [[0, 0, 128, 256], [128, 0, 128, 128], [128, 128, 128, 128]]){
      g.fillStyle = '#c9c48a'; g.fillRect(x, y, ww, hh);
      for (let i = 0; i < (ww > hh ? hh : ww) * 2; i++){ g.fillStyle = `rgba(120,110,50,${0.12 + (i % 3) * 0.05})`; if (ww < hh) g.fillRect(x, y + i * 2, ww, 1); else g.fillRect(x + i * 2, y, 1, hh); }
      g.strokeStyle = '#3a4a3a'; g.lineWidth = 5; g.strokeRect(x + 2, y + 2, ww - 4, hh - 4);
    } }, [1, 1]);
  const shoji = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#fff6e2'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7a5634'; g.lineWidth = 4;
    for (let i = 0; i <= 4; i++){ g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 32); g.lineTo(w, i * 32); g.stroke(); } });
  const shelf = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, w, h); const cols = ['#e4574c', '#f2b23c', '#5aa86a', '#4a8ad0', '#f08ab0', '#fff', '#8c6a4a'];
    for (let r = 0; r < 4; r++){ for (let x = 4; x < w - 10;){ const bw = 10 + (x * 7 + r * 13) % 14, bh = 18 + (x * 3 + r * 5) % 10; g.fillStyle = cols[(x + r * 3) % cols.length]; g.fillRect(x, r * 32 + 30 - bh, bw, bh); x += bw + 3; }
      g.fillStyle = '#b8b8b4'; g.fillRect(0, r * 32 + 30, w, 2); } });
  const futon = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#e8eef6'; g.fillRect(0, 0, w, h); g.fillStyle = '#7d9bc8'; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2 === 0){ g.beginPath(); g.arc(i * 8 + 4, j * 8 + 4, 2, 0, 7); g.fill(); } }, [2, 2]);
  M = {
    white: mat('#f7f5f0'), stripeG: mat('#3f9a5e'), stripeP: mat('#e46a8c'), stripeY: mat('#f2c84b'), glass: new THREE.MeshStandardMaterial({ color: '#cfe6ee', roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.38 }),
    sign: new THREE.MeshStandardMaterial({ map: sign, emissive: '#ffffff', emissiveMap: sign, emissiveIntensity: 0.35 }), grey: mat('#8f949a', { metalness: 0.3, roughness: 0.5 }), dark: mat('#2c2f33'),
    floorTile: mat('#e9e6df', { roughness: 0.4 }), shelves: new THREE.MeshStandardMaterial({ map: shelf, roughness: 0.6 }), glow: mat('#ffffff', { emissive: '#fffbea', emissiveIntensity: 1 }),
    plaster: mat('#efe6d2', {}, 'plaster'), wood: mat('#7a5236', {}, 'wood'), woodLight: mat('#b88a5a', {}, 'wood'), woodDark: mat('#4a3020', {}, 'wood'),
    tatami: new THREE.MeshStandardMaterial({ map: tatami, roughness: 0.9 }), shoji: new THREE.MeshStandardMaterial({ map: shoji, emissive: '#ffe9b8', emissiveMap: shoji, emissiveIntensity: 0.5 }),
    futon: new THREE.MeshStandardMaterial({ map: futon, roughness: 0.95 }), pillow: mat('#f2f0ea', { roughness: 0.95 }), quilt: mat('#c8423c', { roughness: 0.95 }, 'fabric'),
    steel: mat('#c9ccd0', { metalness: 0.6, roughness: 0.3 }), fridge: mat('#f4f6f8', { roughness: 0.35 }), black: mat('#222222'), red: mat('#c8423c', {}, 'fabric'), cushion: mat('#3b5b8a', {}, 'fabric'),
    green: mat('#5a8a4a', { flatShading: true }), pot: mat('#8a5a3c'), paper: mat('#fff4dc', { emissive: '#ffd98a', emissiveIntensity: 0.8 }), indigo: mat('#2f4a7a', {}, 'fabric'),
  };
  return M;
}
function box(p, w, h, d, m, x, y, z, ry = 0){ const o = new THREE.Mesh(boxGeo(w, h, d, m), m); o.position.set(x, y, z); o.rotation.y = ry; p.add(o); return o; }
function cyl(p, rt, rb, h, m, x, y, z, seg = 12){ const o = new THREE.Mesh(cylGeo(rt, rb, h, seg, m), m); o.position.set(x, y, z); p.add(o); return o; }
// a flat panel that shows its whole texture once (shoji screens), with a thin wooden frame
function screen(p, w, h, x, y, z, ry = 0){ const m = mats(), o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m.shoji); o.position.set(x, y, z); o.rotation.y = ry; p.add(o);
  const f = new THREE.Group(); f.position.set(x, y, z); f.rotation.y = ry; p.add(f); for (const s of [-1, 1]){ box(f, 0.06, h + 0.06, 0.05, m.wood, s * w / 2, 0, 0); box(f, w + 0.06, 0.06, 0.05, m.wood, 0, s * h / 2, 0); } return o; }

// ---------------------------------------------------------------- the general store
// 6 m wide, glass front facing +Z, counter with a register inside, shelves you can see through the windows
export function createKonbini(){
  const m = mats(), g = new THREE.Group(); g.name = 'konbini';
  box(g, 6.4, 0.2, 5, m.floorTile, 0, 0.1, 0);
  box(g, 6, 3.2, 0.2, m.white, 0, 1.7, -2.3);                                  // back wall
  for (const x of [-2.9, 2.9]) box(g, 0.2, 3.2, 4.6, m.white, x, 1.7, 0);
  box(g, 6.2, 0.25, 4.8, m.white, 0, 3.4, 0);                                  // flat roof
  box(g, 6.4, 0.18, 5, m.grey, 0, 3.6, 0);
  // the coloured stripes and the lit sign across the front
  box(g, 6.3, 0.14, 0.12, m.stripeG, 0, 3.05, 2.36); box(g, 6.3, 0.14, 0.12, m.stripeY, 0, 2.91, 2.36); box(g, 6.3, 0.14, 0.12, m.stripeP, 0, 2.77, 2.36);
  box(g, 6.3, 0.62, 0.14, m.white, 0, 3.45, 2.36); { const s = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.55), m.sign); s.position.set(0, 3.45, 2.45); g.add(s); }
  // glass front with an automatic door in the middle
  for (const x of [-2.85, -1.0, 1.0, 2.85]) box(g, 0.1, 2.5, 0.12, m.grey, x, 1.45, 2.3);
  box(g, 5.8, 0.1, 0.12, m.grey, 0, 2.7, 2.3); box(g, 5.8, 0.4, 0.14, m.grey, 0, 0.3, 2.3);
  for (const [x, w] of [[-1.92, 1.75], [1.92, 1.75]]) box(g, w, 2.2, 0.04, m.glass, x, 1.6, 2.3);
  box(g, 1.9, 2.5, 0.03, m.glass, 0, 1.45, 2.32);
  // inside: shelves, the cold-drink wall, the counter
  for (const x of [-1.6, 0.1]) { box(g, 1.2, 1.5, 0.6, m.white, x, 0.95, -0.2); for (const s of [-1, 1]) box(g, 1.15, 1.3, 0.02, m.shelves, x, 1.0, -0.2 + s * 0.31, s < 0 ? Math.PI : 0); }
  box(g, 5.4, 2.1, 0.5, m.white, 0, 1.25, -1.95); box(g, 5.2, 1.8, 0.02, m.shelves, 0, 1.3, -1.69);
  box(g, 1.8, 1.0, 0.7, m.white, 1.8, 0.6, 1.0); box(g, 1.9, 0.06, 0.8, m.dark, 1.8, 1.13, 1.0);
  box(g, 0.4, 0.3, 0.3, m.dark, 1.5, 1.3, 1.0); box(g, 0.32, 0.22, 0.02, m.glow, 1.5, 1.35, 0.84);
  box(g, 5.4, 0.04, 4, m.glow, 0, 3.22, 0);                                     // ceiling light panel
  // outside: a bin, an ATM-style post box and a parking stripe
  box(g, 0.5, 0.9, 0.45, m.stripeG, -2.6, 0.55, 2.85); box(g, 0.5, 0.06, 0.45, m.dark, -2.6, 1.0, 2.85);
  box(g, 0.55, 1.2, 0.5, m.red, 2.6, 0.7, 2.9);
  return g;
}

// ---------------------------------------------------------------- inside a home
// tier 0: a one-room starter flat · 1: a bigger room with a garden window · 2: a large house with an alcove and a bath
export const INTERIOR = [
  { name: 'Starter home', w: 7, d: 6, price: 0 },
  { name: 'Machiya townhouse', w: 9, d: 7, price: 1800 },
  { name: 'Garden house', w: 11, d: 8.5, price: 4200 },
  // the new houses out on the bigger map: each has its own outside look (kind) and inside size, floor and walls
  { name: 'Cosy cottage', w: 7.5, d: 6.5, price: 1200, kind: 'cottage', lvl: 1, floor: 'wood', wall: '#f1e2c4', desc: 'A wooden cottage with a flower box and a picket fence. Warm wooden floor, kitchen, futon and wardrobe.' },
  { name: 'City flat', w: 8, d: 6.5, price: 2200, kind: 'apartment', lvl: 1, floor: 'wood', wall: '#e4e8ea', desc: 'A flat in the apartment block with a balcony and outside stairs. Modern and bright.' },
  { name: 'Modern house', w: 10, d: 7.5, price: 3000, kind: 'houseModern', lvl: 1, floor: 'tile', wall: '#f3f1ec', desc: 'Two floors of white concrete and glass with a balcony. Clean tiled floor and a big open room.' },
  { name: 'Brick house', w: 10.5, d: 8, price: 3800, kind: 'houseBrick', lvl: 2, floor: 'wood', wall: '#ead8c4', desc: 'A red brick house with a chimney and a porch. Wooden floors, an alcove and a hot bath.' },
  { name: 'Family house', w: 12.5, d: 9.5, price: 6500, kind: 'familyHouse', lvl: 2, floor: 'tile', wall: '#eef0e8', desc: 'The biggest home, with a garage on the side for your car, a wide room, an alcove and a bath.' },
];
// returns the room and its interaction spots (local coordinates, door at +Z, facing -Z when you walk in)
export function createInterior(tier = 0){
  const T = INTERIOR[Math.max(0, Math.min(INTERIOR.length - 1, tier | 0))]; mats(); const m = mats(T), w = T.w, d = T.d, hw = w / 2, hd = d / 2, H = 3.2;
  const lvl = T.lvl ?? tier;
  const g = new THREE.Group(); g.name = 'interior-' + tier;
  // tatami floor (the texture repeats one mat set per 2 m), wooden genkan step by the door
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m.tatami); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.01;
  m.tatami.map.repeat.set(1, 1); const uv = floor.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 2, uv.getY(i) * d / 2); g.add(floor);
  box(g, 2.2, 0.12, 1.1, m.woodDark, 0, -0.04, hd - 0.55);                     // genkan (lower entry floor)
  box(g, 2.2, 0.08, 0.1, m.wood, 0, 0.02, hd - 1.12);
  // walls: plaster with wooden posts, a beam round the top and a ceiling of boards
  const wall = (len, x, z, ry) => { const o = box(g, len, H, 0.2, m.plaster, x, H / 2, z, ry); return o; };
  wall(w, 0, -hd, 0); for (const s of [-1, 1]) wall(d, s * hw, 0, Math.PI / 2);
  for (const s of [-1, 1]) wall(hw - 1.1, s * (hw + 1.1) / 2, hd, 0);
  box(g, 2.2, H - 2.2, 0.2, m.plaster, 0, 2.2 + (H - 2.2) / 2, hd);
  for (const s of [-1, 1]) box(g, 0.14, 2.2, 0.24, m.wood, s * 1.1, 1.1, hd);           // door frame
  screen(g, 1.05, 2.1, -0.53, 1.05, hd - 0.02, Math.PI); screen(g, 1.05, 2.1, 0.53, 1.05, hd - 0.08, Math.PI);   // sliding front door
  for (const x of [-hw, hw]) for (const z of [-hd, hd]) box(g, 0.22, H, 0.22, m.wood, x, H / 2, z);
  for (let x = -hw + 2; x < hw - 1; x += 2) box(g, 0.16, H, 0.24, m.wood, x, H / 2, -hd + 0.02);
  box(g, w, 0.16, 0.26, m.wood, 0, 2.2, -hd + 0.02); for (const s of [-1, 1]) box(g, 0.26, 0.16, d, m.wood, s * (hw - 0.02), 2.2, 0);
  const ceil = new THREE.Group(); ceil.name = 'ceiling'; g.add(ceil);
  box(ceil, w + 0.2, 0.1, d + 0.2, m.woodLight, 0, H, 0); for (let x = -hw + 1; x < hw; x += 1) box(ceil, 0.08, 0.08, d, m.wood, x, H - 0.08, 0);
  box(g, 0.5, 0.04, 0.5, m.paper, 0, H - 0.25, 0); cyl(g, 0.3, 0.34, 0.36, m.paper, 0, H - 0.45, 0, 10);   // paper ceiling lamp
  // shoji windows on the back and side walls (they glow like daylight behind paper)
  for (let x = -hw + 1.6; x < hw - 1.2; x += 2.4) screen(g, 1.5, 1.1, x, 1.55, -hd + 0.12);
  screen(g, 1.5, 1.1, hw - 0.12, 1.55, -0.4, -Math.PI / 2);
  const spots = {}, solids = [];
  const solid = (x, z, sw, sd, name) => { solids.push({ x, z, hw: sw / 2, hd: sd / 2 }); if (name) spots[name] = { x, z }; };
  // kitchen along the left wall: counter, sink, two-ring stove, cutting board, shelf with jars
  const kx = -hw + 0.4, kz = -hd + 1.8;
  box(g, 0.75, 0.9, 2.6, m.woodLight, kx, 0.45, kz); box(g, 0.8, 0.06, 2.65, m.steel, kx, 0.93, kz);
  box(g, 0.5, 0.06, 0.6, m.dark, kx + 0.05, 0.97, kz - 0.6); for (const dz of [-0.75, -0.45]) cyl(g, 0.11, 0.11, 0.03, m.black, kx + 0.05, 1.01, kz + dz, 12);
  box(g, 0.45, 0.04, 0.55, m.grey, kx + 0.05, 0.97, kz + 0.3); cyl(g, 0.03, 0.03, 0.3, m.steel, kx - 0.2, 1.1, kz + 0.3, 6);
  box(g, 0.35, 0.03, 0.45, m.woodLight, kx + 0.08, 0.98, kz + 0.95); cyl(g, 0.16, 0.14, 0.14, m.black, kx + 0.05, 1.1, kz - 0.75, 12);   // board and a pot
  box(g, 0.3, 0.04, 2.0, m.wood, kx - 0.2, 1.7, kz); for (let k = 0; k < 5; k++) cyl(g, 0.07, 0.07, 0.18, [m.red, m.white, m.green, m.pot, m.white][k], kx - 0.2, 1.81, kz - 0.8 + k * 0.4, 8);
  solid(kx, kz, 0.9, 2.7, 'kitchen'); spots.kitchen = { x: kx + 0.9, z: kz };
  // fridge next to the kitchen
  const fx = -hw + 0.45, fz = kz + 1.9;
  box(g, 0.75, 1.8, 0.75, m.fridge, fx, 0.9, fz); box(g, 0.02, 0.5, 0.04, m.grey, fx + 0.39, 1.25, fz + 0.25); box(g, 0.02, 0.3, 0.04, m.grey, fx + 0.39, 0.5, fz + 0.25); box(g, 0.76, 0.02, 0.76, m.grey, fx, 1.15, fz);
  solid(fx, fz, 0.8, 0.8); spots.fridge = { x: fx + 0.95, z: fz };
  // futon on the back right, with a pillow and a folded red quilt
  const bx = hw - 1.4, bz = -hd + 1.4;
  box(g, 1.3, 0.14, 2.2, m.futon, bx, 0.08, bz); box(g, 0.6, 0.14, 0.35, m.pillow, bx, 0.22, bz - 0.8); box(g, 1.32, 0.12, 1.1, m.quilt, bx, 0.2, bz + 0.45);
  spots.futon = { x: bx - 1.05, z: bz, bed: { x: bx, z: bz - 0.1 } };
  // wardrobe (tansu chest) on the right wall
  const wx = hw - 0.45, wz = bz + 2.4;
  box(g, 0.7, 1.9, 1.4, m.woodDark, wx, 0.95, wz); for (let k = 0; k < 4; k++){ box(g, 0.04, 0.4, 1.3, m.wood, wx - 0.36, 0.3 + k * 0.45, wz); box(g, 0.05, 0.05, 0.16, m.black, wx - 0.39, 0.3 + k * 0.45, wz); }
  solid(wx, wz, 0.8, 1.5); spots.wardrobe = { x: wx - 0.95, z: wz };
  // low table with floor cushions in the middle
  const tx = 0.2, tz = -0.2;
  box(g, 1.4, 0.08, 0.9, m.woodLight, tx, 0.42, tz); for (const sx of [-0.6, 0.6]) for (const sz of [-0.36, 0.36]) box(g, 0.08, 0.38, 0.08, m.wood, tx + sx, 0.19, tz + sz);
  cyl(g, 0.12, 0.1, 0.1, m.white, tx - 0.3, 0.51, tz, 10); cyl(g, 0.06, 0.06, 0.12, m.green, tx + 0.3, 0.52, tz, 8);
  for (const [cx, cz] of [[-0.95, 0], [0.95, 0], [0, 0.75]]) box(g, 0.55, 0.1, 0.55, m.cushion, tx + cx, 0.06, tz + cz);
  solid(tx, tz, 1.5, 1.0); spots.table = { x: tx, z: tz + 1.1 };
  // a plant, and in bigger homes a tokonoma alcove with a scroll and a bonsai
  cyl(g, 0.22, 0.18, 0.4, m.pot, -hw + 0.5, 0.2, hd - 0.6, 10); for (let k = 0; k < 5; k++){ const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 0), m.green); s.position.set(-hw + 0.5 + Math.sin(k * 2.4) * 0.12, 0.6 + k * 0.12, hd - 0.6 + Math.cos(k * 2.4) * 0.12); g.add(s); }
  if (lvl >= 1){
    box(g, 2.0, 0.2, 0.8, m.woodDark, -0.6, 0.1, -hd + 0.5); box(g, 0.7, 1.4, 0.02, m.white, -0.6, 1.5, -hd + 0.12); box(g, 0.5, 1.0, 0.02, m.indigo, -0.6, 1.5, -hd + 0.14);
    cyl(g, 0.2, 0.16, 0.14, m.pot, -0.2, 0.27, -hd + 0.5, 10); const tr = new THREE.Mesh(new THREE.IcosahedronGeometry(0.25, 0), m.green); tr.scale.set(1.4, 0.6, 1); tr.position.set(-0.2, 0.6, -hd + 0.5); g.add(tr);
    solid(-0.6, -hd + 0.5, 2.0, 0.8);
  }
  if (lvl >= 2){
    // a small wooden bath tub in the corner
    const ux = hw - 1.0, uz = hd - 1.4;
    box(g, 1.3, 0.6, 1.1, m.woodLight, ux, 0.3, uz); box(g, 1.1, 0.04, 0.9, mat('#7ac0d8', { roughness: 0.1, emissive: '#2a6a80', emissiveIntensity: 0.2 }), ux, 0.56, uz);
    solid(ux, uz, 1.4, 1.2); spots.bath = { x: ux - 1.15, z: uz };
  }
  spots.door = { x: 0, z: hd - 0.6 };
  return { root: g, spots, solids, hw: hw - 0.3, hd: hd - 0.3 };
}

export function create(){
  const g = new THREE.Group();
  const k = createKonbini(); k.position.x = -5; g.add(k);
  const r = createInterior(1); r.root.position.x = 5.5; r.root.scale.setScalar(0.8); g.add(r.root);
  r.root.getObjectByName('ceiling').visible = false;   // lift the roof off to look inside
  return g;
}
export const CREATORS = { konbini: createKonbini };
