// Petal Post — things you can own, carry and place: furniture and antiques from the thrift store, and the weapons
// from the Armory. Each one faces +Z and stands on y = 0. `hw`/`hd` are half the footprint (for picking it up again).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const TITLE = 'Furniture, antiques and weapons';
export const LEGEND = 'Back: furniture · Middle: antiques · Front: weapons (bat, bokken, katana, slingshot, paintball marker, firework launcher)';
export const VIEW = { target: [0, 0.8, 0], home: [6, 7, 13] };
export const OPTIONS = {}; export const DEFAULTS = {};

const cache = new Map();
const mat = (c, x = {}) => { const k = c + JSON.stringify(x); if (!cache.has(k)) cache.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...x })); return cache.get(k); };
const B = (g, w, h, d, m, x, y, z, rx = 0, ry = 0, rz = 0, r = 0.03) => { const o = new THREE.Mesh(r ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, Math.min(w, h, d) * 0.45)) : new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o; };
const C = (g, rt, rb, h, m, x, y, z, seg = 12, rx = 0, rz = 0) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); g.add(o); return o; };
const S = (g, r, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); g.add(o); return o; };
const wood = () => mat('#8a5a3a'), woodL = () => mat('#b8885a'), woodD = () => mat('#4a2e1e'), brass = () => mat('#c8a040', { metalness: 0.7, roughness: 0.3 }), steel = () => mat('#d8dde0', { metalness: 0.85, roughness: 0.2 }), black = () => mat('#1d1f22');

// ---------------- furniture ----------------
const F = {
  chair(){ const g = new THREE.Group(); B(g, 0.5, 0.06, 0.5, woodL(), 0, 0.46, 0); for (const x of [-0.21, 0.21]) for (const z of [-0.21, 0.21]) B(g, 0.05, 0.46, 0.05, wood(), x, 0.23, z, 0, 0, 0, 0); B(g, 0.5, 0.5, 0.05, woodL(), 0, 0.74, -0.23); return g; },
  table(){ const g = new THREE.Group(); B(g, 1.4, 0.07, 0.8, woodL(), 0, 0.74, 0); for (const x of [-0.6, 0.6]) for (const z of [-0.32, 0.32]) B(g, 0.07, 0.72, 0.07, wood(), x, 0.36, z, 0, 0, 0, 0); return g; },
  sofa(){ const g = new THREE.Group(), f = mat('#5a7a9a', { roughness: 0.9 }); B(g, 1.9, 0.4, 0.85, f, 0, 0.28, 0, 0, 0, 0, 0.08); B(g, 1.9, 0.55, 0.22, f, 0, 0.7, -0.32, 0, 0, 0, 0.08); for (const s of [-1, 1]) B(g, 0.22, 0.55, 0.85, f, s * 0.88, 0.45, 0, 0, 0, 0, 0.08); for (const s of [-0.45, 0.45]) B(g, 0.85, 0.14, 0.6, mat('#6a8aaa', { roughness: 0.9 }), s, 0.54, 0.06, 0, 0, 0, 0.06); return g; },
  armchair(){ const g = new THREE.Group(), f = mat('#8a4a4a', { roughness: 0.9 }); B(g, 0.9, 0.42, 0.85, f, 0, 0.3, 0, 0, 0, 0, 0.08); B(g, 0.9, 0.6, 0.2, f, 0, 0.75, -0.33, 0, 0, 0, 0.08); for (const s of [-1, 1]) B(g, 0.18, 0.4, 0.85, f, s * 0.42, 0.6, 0, 0, 0, 0, 0.07); return g; },
  bookshelf(){ const g = new THREE.Group(); for (const s of [-1, 1]) B(g, 0.05, 1.8, 0.35, wood(), s * 0.48, 0.9, 0); for (let i = 0; i < 5; i++) B(g, 1.0, 0.04, 0.35, wood(), 0, 0.02 + i * 0.44, 0, 0, 0, 0, 0); B(g, 1.0, 1.8, 0.03, woodD(), 0, 0.9, -0.16, 0, 0, 0, 0);
    const cols = ['#c8423c', '#2f4a7a', '#3f7a4a', '#e8b84a', '#6a4a8a', '#e8e2d6'];
    for (let i = 0; i < 4; i++) for (let k = 0; k < 7; k++){ const h = 0.26 + ((i * 7 + k) * 37 % 10) / 70; B(g, 0.09, h, 0.24, mat(cols[(i * 3 + k) % 6]), -0.36 + k * 0.12, 0.06 + i * 0.44 + h / 2, 0.02, 0, 0, 0, 0); } return g; },
  lamp(){ const g = new THREE.Group(); C(g, 0.18, 0.2, 0.05, black(), 0, 0.025, 0); C(g, 0.02, 0.02, 1.4, brass(), 0, 0.72, 0, 6); C(g, 0.16, 0.26, 0.32, mat('#f1e2c4', { emissive: '#ffd890', emissiveIntensity: 0.35 }), 0, 1.52, 0, 14); return g; },
  plant(){ const g = new THREE.Group(); C(g, 0.2, 0.15, 0.35, mat('#c8723c'), 0, 0.17, 0); for (let i = 0; i < 7; i++){ const a = i / 7 * Math.PI * 2; S(g, 0.16, mat('#4a8a3a', { flatShading: true }), Math.cos(a) * 0.12, 0.55 + (i % 3) * 0.1, Math.sin(a) * 0.12, 1, 1.4, 1); } S(g, 0.18, mat('#5a9a44', { flatShading: true }), 0, 0.8, 0); return g; },
  tv(){ const g = new THREE.Group(); B(g, 1.3, 0.45, 0.4, woodD(), 0, 0.22, 0); B(g, 1.2, 0.7, 0.05, black(), 0, 0.85, 0); B(g, 1.12, 0.62, 0.01, mat('#3a6a9a', { emissive: '#4a8aca', emissiveIntensity: 0.4, roughness: 0.2 }), 0, 0.85, 0.03, 0, 0, 0, 0); return g; },
  rug(){ const g = new THREE.Group(); B(g, 2.0, 0.02, 1.4, mat('#9a3a3a', { roughness: 1 }), 0, 0.01, 0, 0, 0, 0, 0); B(g, 1.7, 0.025, 1.1, mat('#e8c87a', { roughness: 1 }), 0, 0.012, 0, 0, 0, 0, 0); B(g, 1.4, 0.03, 0.8, mat('#2f4a7a', { roughness: 1 }), 0, 0.014, 0, 0, 0, 0, 0); return g; },
  bed(){ const g = new THREE.Group(); B(g, 1.5, 0.35, 2.1, wood(), 0, 0.18, 0); B(g, 1.4, 0.2, 2.0, mat('#f5f1e8', { roughness: 0.9 }), 0, 0.45, 0, 0, 0, 0, 0.06); B(g, 1.42, 0.12, 1.3, mat('#4a7aaa', { roughness: 0.9 }), 0, 0.56, 0.34, 0, 0, 0, 0.05); for (const s of [-0.35, 0.35]) B(g, 0.55, 0.14, 0.35, mat('#ffffff', { roughness: 0.9 }), s, 0.62, -0.75, 0, 0, 0, 0.06); B(g, 1.5, 0.9, 0.08, wood(), 0, 0.6, -1.04); return g; },
  cabinet(){ const g = new THREE.Group(); B(g, 1.0, 0.9, 0.5, woodL(), 0, 0.45, 0); for (const s of [-1, 1]){ B(g, 0.47, 0.84, 0.02, wood(), s * 0.245, 0.45, 0.255, 0, 0, 0, 0); C(g, 0.025, 0.025, 0.04, brass(), s * 0.06, 0.5, 0.27, 8, Math.PI / 2); } return g; },
  crate(){ const g = new THREE.Group(); B(g, 0.8, 0.8, 0.8, mat('#c8a06a'), 0, 0.4, 0, 0, 0, 0, 0.02); for (const y of [0.1, 0.7]) for (const z of [-0.41, 0.41]) B(g, 0.82, 0.1, 0.02, wood(), 0, y, z, 0, 0, 0, 0); for (const x of [-0.41, 0.41]) for (const y of [0.1, 0.7]) B(g, 0.02, 0.1, 0.82, wood(), x, y, 0, 0, 0, 0, 0); return g; },
  barrel(){ const g = new THREE.Group(); C(g, 0.36, 0.36, 0.95, wood(), 0, 0.48, 0, 16); for (const y of [0.15, 0.48, 0.81]) C(g, 0.375, 0.375, 0.05, mat('#4a4a4a', { metalness: 0.6 }), 0, y, 0, 16); return g; },
  fence(){ const g = new THREE.Group(), w = mat('#f5efe2'); for (let x = -0.9; x <= 0.91; x += 0.3) B(g, 0.09, 0.9, 0.05, w, x, 0.45, 0, 0, 0, 0, 0.01); for (const y of [0.25, 0.65]) B(g, 1.9, 0.08, 0.04, w, 0, y, -0.04, 0, 0, 0, 0); return g; },
  bench2(){ const g = new THREE.Group(); for (let i = 0; i < 3; i++) B(g, 1.6, 0.05, 0.12, woodL(), 0, 0.45, -0.15 + i * 0.15, 0, 0, 0, 0); for (const s of [-0.7, 0.7]) B(g, 0.06, 0.45, 0.45, black(), s, 0.22, 0, 0, 0, 0, 0); return g; },
};
// ---------------- antiques ----------------
const AQ = {
  vase(){ const g = new THREE.Group(), p = mat('#e8eef4', { roughness: 0.25 }); const pts = [[0, 0], [0.14, 0], [0.2, 0.12], [0.22, 0.3], [0.12, 0.48], [0.08, 0.56], [0.12, 0.62], [0, 0.62]].map(([x, y]) => new THREE.Vector2(x, y));
    const o = new THREE.Mesh(new THREE.LatheGeometry(pts, 20), p); g.add(o); const band = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.012, 6, 24), mat('#2f4a9a')); band.rotation.x = Math.PI / 2; band.position.y = 0.3; g.add(band); C(g, 0.18, 0.18, 0.06, woodD(), 0, -0.02, 0); return g; },
  clock(){ const g = new THREE.Group(); B(g, 0.55, 1.9, 0.35, woodD(), 0, 0.95, 0); B(g, 0.62, 0.12, 0.4, wood(), 0, 1.96, 0); C(g, 0.2, 0.2, 0.03, mat('#f4ecd8'), 0, 1.6, 0.18, 20, Math.PI / 2); for (const r of [0, 1.9]) B(g, 0.015, 0.15, 0.01, black(), 0, 1.6 + 0.05, 0.2, 0, 0, r, 0);
    B(g, 0.36, 0.8, 0.02, mat('#2a3a48', { roughness: 0.1, transparent: true, opacity: 0.6 }), 0, 0.9, 0.18, 0, 0, 0, 0); C(g, 0.08, 0.08, 0.02, brass(), 0, 0.7, 0.16, 14, Math.PI / 2); B(g, 0.015, 0.4, 0.01, brass(), 0, 0.95, 0.16, 0, 0, 0, 0); return g; },
  gramophone(){ const g = new THREE.Group(); B(g, 0.5, 0.25, 0.5, wood(), 0, 0.125, 0); C(g, 0.2, 0.2, 0.02, black(), 0, 0.26, 0, 20); C(g, 0.015, 0.015, 0.35, brass(), 0.15, 0.42, -0.15, 6);
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.6, 18, 1, true), mat('#c8a040', { metalness: 0.7, roughness: 0.3, side: THREE.DoubleSide })); horn.position.set(0.05, 0.75, 0.1); horn.rotation.x = -1.9; g.add(horn); return g; },
  armor(){ const g = new THREE.Group(), lac = mat('#2a1a1a', { roughness: 0.3 }), red = mat('#9a2a2a', { roughness: 0.5 }); B(g, 0.6, 0.12, 0.5, woodD(), 0, 0.06, 0); C(g, 0.03, 0.03, 1.0, wood(), 0, 0.6, 0, 6);
    B(g, 0.5, 0.55, 0.32, lac, 0, 1.05, 0, 0, 0, 0, 0.06); for (let i = 0; i < 4; i++) B(g, 0.55, 0.06, 0.36, red, 0, 0.82 + i * 0.13, 0, 0, 0, 0, 0.02); for (const s of [-1, 1]) B(g, 0.24, 0.3, 0.3, lac, s * 0.36, 1.2, 0, 0, 0, s * 0.35, 0.05);
    S(g, 0.17, lac, 0, 1.5, 0, 1, 0.8, 1); B(g, 0.5, 0.04, 0.4, lac, 0, 1.46, 0, 0, 0, 0, 0.02); for (const s of [-1, 1]) B(g, 0.04, 0.25, 0.04, brass(), s * 0.09, 1.7, 0.08, 0, 0, s * -0.4, 0); B(g, 0.2, 0.12, 0.05, mat('#c8423c'), 0, 1.42, 0.16, 0, 0, 0, 0.02); return g; },
  radio(){ const g = new THREE.Group(); B(g, 0.5, 0.55, 0.28, wood(), 0, 0.28, 0, 0, 0, 0, 0.1); C(g, 0.15, 0.15, 0.02, mat('#d8c8a0', { roughness: 0.9 }), 0, 0.34, 0.14, 18, Math.PI / 2); for (const s of [-1, 1]) C(g, 0.035, 0.035, 0.03, brass(), s * 0.15, 0.1, 0.15, 10, Math.PI / 2); return g; },
  lantern(){ const g = new THREE.Group(); S(g, 0.28, mat('#e8504a', { emissive: '#ff8a5a', emissiveIntensity: 0.5, roughness: 0.8 }), 0, 0.7, 0, 1, 1.25, 1); for (const y of [0.34, 1.05]) C(g, 0.12, 0.12, 0.06, black(), 0, y, 0); C(g, 0.015, 0.015, 0.36, black(), 0, 0.16, 0, 6); C(g, 0.15, 0.15, 0.03, black(), 0, 0.0, 0); return g; },
  globe(){ const g = new THREE.Group(); C(g, 0.12, 0.16, 0.06, woodD(), 0, 0.03, 0); C(g, 0.02, 0.02, 0.25, brass(), 0, 0.17, 0, 6); const s = S(g, 0.24, mat('#3a7aaa', { roughness: 0.5 }), 0, 0.5, 0); s.rotation.z = 0.4;
    for (let i = 0; i < 5; i++){ const c = S(g, 0.08, mat('#6a9a4a', { roughness: 0.8 }), Math.cos(i * 1.3) * 0.2, 0.5 + Math.sin(i * 2.1) * 0.12, Math.sin(i * 1.3) * 0.2, 1, 0.6, 0.6); } const r = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.012, 6, 32, Math.PI), brass()); r.position.y = 0.5; r.rotation.z = Math.PI / 2 + 0.4; g.add(r); return g; },
  painting(){ const g = new THREE.Group(); for (const s of [-1, 1]) B(g, 0.05, 1.5, 0.05, wood(), s * 0.35, 0.75, 0, -0.15, 0, s * 0.1, 0); B(g, 0.05, 1.4, 0.05, wood(), 0, 0.7, -0.35, 0.35, 0, 0, 0);
    const c = document.createElement('canvas'); c.width = 128; c.height = 96; const x = c.getContext('2d'); const gr = x.createLinearGradient(0, 0, 0, 96); gr.addColorStop(0, '#f4b6a0'); gr.addColorStop(1, '#f8e6c8'); x.fillStyle = gr; x.fillRect(0, 0, 128, 96);
    x.fillStyle = '#3a4a6a'; x.beginPath(); x.moveTo(0, 80); x.lineTo(40, 30); x.lineTo(64, 50); x.lineTo(90, 22); x.lineTo(128, 70); x.lineTo(128, 96); x.lineTo(0, 96); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(82, 32); x.lineTo(90, 22); x.lineTo(98, 34); x.fill(); x.fillStyle = '#e8504a'; x.beginPath(); x.arc(30, 22, 10, 0, 7); x.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; B(g, 0.9, 0.7, 0.05, mat('#b8913f', { metalness: 0.5, roughness: 0.4 }), 0, 1.15, 0.04, -0.15, 0, 0, 0);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.6), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 })); p.position.set(0, 1.15, 0.07); p.rotation.x = -0.15; p.translateZ(0.005); g.add(p); return g; },
  chest(){ const g = new THREE.Group(); B(g, 0.9, 0.5, 0.55, mat('#6a3a22'), 0, 0.25, 0); const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.275, 0.275, 0.9, 16, 1, false, 0, Math.PI), mat('#7a4a2a')); lid.rotation.z = Math.PI / 2; lid.position.y = 0.5; g.add(lid);
    for (const x of [-0.3, 0.3]) B(g, 0.06, 0.52, 0.57, brass(), x, 0.26, 0, 0, 0, 0, 0); B(g, 0.12, 0.14, 0.03, brass(), 0, 0.45, 0.29, 0, 0, 0, 0); return g; },
};
// ---------------- weapons (held in the right hand; the grip is at the origin and the weapon points along +Y) ----------------
const W = {
  bat(){ const g = new THREE.Group(); C(g, 0.045, 0.022, 0.85, mat('#c8a06a', { roughness: 0.5 }), 0, 0.42, 0, 10); C(g, 0.026, 0.026, 0.18, black(), 0, 0.02, 0, 8); return g; },
  bokken(){ const g = new THREE.Group(); B(g, 0.035, 0.75, 0.018, mat('#b07a4a', { roughness: 0.6 }), 0, 0.5, 0, 0, 0, 0, 0.008); C(g, 0.05, 0.05, 0.015, woodD(), 0, 0.12, 0, 12); C(g, 0.02, 0.02, 0.22, woodD(), 0, 0.0, 0, 8); return g; },
  katana(){ const g = new THREE.Group(); const blade = B(g, 0.03, 0.82, 0.008, steel(), 0, 0.55, 0, 0, 0, 0, 0.004); blade.rotation.z = -0.03; C(g, 0.055, 0.055, 0.012, brass(), 0, 0.13, 0, 12); C(g, 0.02, 0.02, 0.25, mat('#2a2a3a', { roughness: 0.9 }), 0, 0.0, 0, 8); return g; },
  slingshot(){ const g = new THREE.Group(); const w = mat('#8a5a3a'); C(g, 0.02, 0.025, 0.16, w, 0, 0, 0, 8); for (const s of [-1, 1]) C(g, 0.016, 0.02, 0.15, w, s * 0.045, 0.13, 0, 8, 0, s * -0.5); for (const s of [-1, 1]) B(g, 0.008, 0.1, 0.008, mat('#c84a3a'), s * 0.06, 0.24, -0.04, 0.6, 0, 0, 0); return g; },
  paintball(){ const g = new THREE.Group(), body = mat('#3a7a4a', { roughness: 0.4 }); B(g, 0.06, 0.14, 0.04, black(), 0, 0, 0, -0.2, 0, 0, 0.01); B(g, 0.07, 0.34, 0.08, body, 0, 0.16, 0.03, 0, 0, 0, 0.02); C(g, 0.016, 0.016, 0.3, steel(), 0, 0.46, 0.05, 10); C(g, 0.06, 0.05, 0.12, mat('#e8c84a'), 0, 0.18, 0.12, 10, Math.PI / 2); return g; },
  firework(){ const g = new THREE.Group(); C(g, 0.06, 0.06, 0.7, mat('#c8423c'), 0, 0.3, 0.06, 14); for (const y of [0.0, 0.62]) C(g, 0.068, 0.068, 0.05, mat('#f2c94c'), 0, y, 0.06, 14); B(g, 0.05, 0.14, 0.05, black(), 0, -0.02, -0.02, 0, 0, 0, 0.01); return g; },
};
// cat: furniture / antique / weapon · price in coins · hw, hd: half footprint (m) · for weapons: dmg, range, cd (s), shot speed, colour
export const PROPS = {
  chair:     { name: 'Wooden chair', icon: '🪑', cat: 'furniture', price: 40, hw: 0.28, hd: 0.28, make: F.chair },
  table:     { name: 'Dining table', icon: '🍽️', cat: 'furniture', price: 90, hw: 0.7, hd: 0.4, make: F.table },
  sofa:      { name: 'Blue sofa', icon: '🛋️', cat: 'furniture', price: 220, hw: 0.95, hd: 0.45, make: F.sofa },
  armchair:  { name: 'Old armchair', icon: '💺', cat: 'furniture', price: 120, hw: 0.45, hd: 0.43, make: F.armchair },
  bookshelf: { name: 'Bookshelf', icon: '📚', cat: 'furniture', price: 150, hw: 0.5, hd: 0.18, make: F.bookshelf },
  lamp:      { name: 'Floor lamp', icon: '💡', cat: 'furniture', price: 60, hw: 0.2, hd: 0.2, make: F.lamp },
  plant:     { name: 'Potted plant', icon: '🪴', cat: 'furniture', price: 35, hw: 0.2, hd: 0.2, make: F.plant },
  tv:        { name: 'TV and stand', icon: '📺', cat: 'furniture', price: 260, hw: 0.65, hd: 0.2, make: F.tv },
  rug:       { name: 'Patterned rug', icon: '🟥', cat: 'furniture', price: 80, hw: 1.0, hd: 0.7, make: F.rug, flat: true },
  bed:       { name: 'Double bed', icon: '🛏️', cat: 'furniture', price: 300, hw: 0.75, hd: 1.05, make: F.bed },
  cabinet:   { name: 'Cabinet', icon: '🗄️', cat: 'furniture', price: 110, hw: 0.5, hd: 0.25, make: F.cabinet },
  crate:     { name: 'Wooden crate', icon: '📦', cat: 'furniture', price: 25, hw: 0.4, hd: 0.4, make: F.crate, stack: true },
  barrel:    { name: 'Barrel', icon: '🛢️', cat: 'furniture', price: 30, hw: 0.36, hd: 0.36, make: F.barrel },
  fence:     { name: 'Picket fence', icon: '🚧', cat: 'furniture', price: 20, hw: 0.95, hd: 0.06, make: F.fence },
  bench2:    { name: 'Garden bench', icon: '🪵', cat: 'furniture', price: 70, hw: 0.8, hd: 0.25, make: F.bench2 },
  vase:      { name: 'Blue-and-white vase', icon: '🏺', cat: 'antique', price: 180, hw: 0.2, hd: 0.2, make: AQ.vase },
  clock:     { name: 'Grandfather clock', icon: '🕰️', cat: 'antique', price: 420, hw: 0.3, hd: 0.2, make: AQ.clock },
  gramophone:{ name: 'Gramophone', icon: '📯', cat: 'antique', price: 350, hw: 0.25, hd: 0.25, make: AQ.gramophone },
  armor:     { name: 'Samurai armour', icon: '🪖', cat: 'antique', price: 900, hw: 0.3, hd: 0.25, make: AQ.armor },
  radio:     { name: 'Old valve radio', icon: '📻', cat: 'antique', price: 140, hw: 0.25, hd: 0.15, make: AQ.radio },
  lantern:   { name: 'Red paper lantern', icon: '🏮', cat: 'antique', price: 90, hw: 0.28, hd: 0.28, make: AQ.lantern },
  globe:     { name: 'Antique globe', icon: '🌐', cat: 'antique', price: 230, hw: 0.25, hd: 0.25, make: AQ.globe },
  painting:  { name: 'Painting of Mt Fuji', icon: '🖼️', cat: 'antique', price: 380, hw: 0.4, hd: 0.3, make: AQ.painting },
  chest:     { name: 'Treasure chest', icon: '🧰', cat: 'antique', price: 260, hw: 0.45, hd: 0.28, make: AQ.chest },
  bat:       { name: 'Baseball bat', icon: '🏏', cat: 'weapon', price: 120, make: W.bat, dmg: 10, range: 2.3, cd: 0.6 },
  bokken:    { name: 'Bokken (wooden sword)', icon: '🗡️', cat: 'weapon', price: 260, make: W.bokken, dmg: 14, range: 2.6, cd: 0.55 },
  katana:    { name: 'Katana', icon: '⚔️', cat: 'weapon', price: 900, make: W.katana, dmg: 24, range: 2.8, cd: 0.7 },
  slingshot: { name: 'Slingshot', icon: '🪃', cat: 'weapon', price: 180, make: W.slingshot, dmg: 7, range: 30, cd: 0.7, shot: 32, ball: '#8a8a86', r: 0.06 },
  paintball: { name: 'Paintball marker', icon: '🔫', cat: 'weapon', price: 520, make: W.paintball, dmg: 5, range: 40, cd: 0.22, shot: 55, ball: 'rand', r: 0.07, splat: true },
  firework:  { name: 'Firework launcher', icon: '🎆', cat: 'weapon', price: 1200, make: W.firework, dmg: 20, range: 45, cd: 1.6, shot: 28, ball: '#ffd060', r: 0.12, boom: true },
};
export function makeProp(id){ const p = PROPS[id]; const g = p.make(); g.name = id; g.traverse(o => { if (o.isMesh){ o.castShadow = true; o.receiveShadow = true; } }); return g; }

// viewer page
export function create(){
  const g = new THREE.Group();
  const rows = [Object.keys(PROPS).filter(k => PROPS[k].cat === 'furniture'), Object.keys(PROPS).filter(k => PROPS[k].cat === 'antique'), Object.keys(PROPS).filter(k => PROPS[k].cat === 'weapon')];
  rows.forEach((list, r) => list.forEach((k, i) => { const m = makeProp(k); if (r === 2){ m.rotation.z = -Math.PI / 2; m.position.y = 0.4; m.scale.setScalar(1.6); } m.position.x = (i - (list.length - 1) / 2) * (r === 2 ? 1.4 : 2.1); m.position.z = -3 + r * 3; if (r === 2) m.position.y = 0.5; g.add(m); }));
  return g;
}
export function animate(){}
