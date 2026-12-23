// Petal Post — player avatars: blocky toy-figure characters dressed after the user's two reference outfits.
//  'boho'    : black messy updo with a floral headband and gold hoops, maroon ribbed off-shoulder top, gold necklaces,
//              studded belt, wide washed cargo jeans with fur cuffs, leopard shoulder bag (the reference is "headless": no face)
//  'classic' : grey skin, messy brown hair, smirk, black open jacket over a blue motorbike tee, dark jeans, black and white shoes
// Faces +Z, feet on y = 0, about 1.85 m tall. Legs and arms are groups pivoting at the hip / shoulder for animation.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const TITLE = 'Avatars';
export const LEGEND = 'Bun and cargo jeans · jacket and motorbike tee · and the dress-up male and female figures (here in a happi coat and a yukata)';
export const VIEW = { target: [0, 1, 0], home: [1.5, 1.6, 5] };
export const OPTIONS = {};
export const DEFAULTS = {};
export const CHARACTERS = { classic: 'Jacket & tee', boho: 'Bun & cargo jeans', m: 'Male · own outfit', f: 'Female · own outfit' };
export const GENDER = { classic: 'm', boho: 'f', m: 'm', f: 'f' };      // which wardrobe each character belongs to

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...extra });
const rb = (w, h, d, r = 0.05) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, Math.min(w, h, d) * 0.45));
function tex(w, h, draw){ const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const add = (p, geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); p.add(o); return o; };

// merge each group's own meshes into one mesh per material (child groups such as arms and legs stay separate so they
// can still swing): the same look in a handful of draw calls instead of nearly a hundred
function mergeParts(group){
  for (const ch of [...group.children]) if (!ch.isMesh) mergeParts(ch);
  const by = new Map();
  for (const m of group.children.filter(o => o.isMesh)){
    m.updateMatrix();
    let g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    g.applyMatrix4(m.matrix);
    if (!by.has(m.material)) by.set(m.material, []);
    by.get(m.material).push(g); group.remove(m);
  }
  for (const [mat, list] of by){ const o = new THREE.Mesh(mergeGeometries(list, false), mat); group.add(o); list.forEach(x => x.dispose()); }
}

// shared canvas textures (made once)
let T;
function textures(){
  if (T) return T;
  T = {
    // denim is drawn at 256 px so it stays smooth up close
    rib: tex(64, 64, (g, w, h) => { g.fillStyle = '#6e1c26'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 8){ g.fillStyle = '#5a141d'; g.fillRect(x, 0, 3, h); g.fillStyle = '#7e2832'; g.fillRect(x + 4, 0, 2, h); } }),
    denim: tex(256, 256, (g, w, h) => { g.fillStyle = '#353b44'; g.fillRect(0, 0, w, h); let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
      for (let i = 0; i < 6000; i++){ const v = 50 + r() * 60 | 0; g.fillStyle = `rgba(${v},${v + 6},${v + 14},0.3)`; g.fillRect(r() * w, r() * h, 1, 2); }
      const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0.3, 'rgba(200,205,210,0)'); gr.addColorStop(0.5, 'rgba(200,205,210,0.25)'); gr.addColorStop(0.7, 'rgba(200,205,210,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }),
    leopard: tex(64, 64, (g, w, h) => { g.fillStyle = '#8a6440'; g.fillRect(0, 0, w, h); let s = 3; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
      for (let i = 0; i < 26; i++){ g.fillStyle = '#2a1c12'; g.beginPath(); g.ellipse(r() * w, r() * h, 3 + r() * 2, 2 + r() * 2, r() * 3, 0, 7); g.fill(); g.fillStyle = '#b08458'; g.beginPath(); g.arc(r() * w, r() * h, 1.5, 0, 7); g.fill(); } }),
    band: tex(128, 32, (g, w, h) => { g.fillStyle = '#7a1e26'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a2224'; g.fillRect(0, 4, w, h - 8);
      g.fillStyle = '#c9bfae'; for (let k = 0; k < 5; k++){ const a = k / 5 * Math.PI * 2; g.beginPath(); g.ellipse(80 + Math.cos(a) * 6, 16 + Math.sin(a) * 6, 6, 3.5, a, 0, 7); g.fill(); } g.fillStyle = '#8a7a6a'; g.beginPath(); g.arc(80, 16, 3, 0, 7); g.fill(); }),
    tee: tex(64, 64, (g, w, h) => { g.fillStyle = '#2f6f9e'; g.fillRect(0, 0, w, h); g.strokeStyle = '#122233'; g.fillStyle = '#122233'; g.lineWidth = 3;
      g.beginPath(); g.arc(20, 40, 7, 0, 7); g.stroke(); g.beginPath(); g.arc(46, 40, 7, 0, 7); g.stroke(); g.beginPath(); g.moveTo(20, 40); g.lineTo(30, 30); g.lineTo(42, 30); g.lineTo(46, 40); g.stroke(); g.fillRect(26, 26, 14, 6); g.beginPath(); g.moveTo(42, 30); g.lineTo(44, 22); g.stroke(); }),
    face: tex(128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#1b1b1b'; g.beginPath(); g.ellipse(42, 56, 7, 9, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(86, 56, 7, 9, 0, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(44, 53, 2.5, 0, 7); g.fill(); g.beginPath(); g.arc(88, 53, 2.5, 0, 7); g.fill();
      g.strokeStyle = '#1b1b1b'; g.lineWidth = 3; g.beginPath(); g.moveTo(32, 42); g.lineTo(52, 40); g.stroke(); g.beginPath(); g.moveTo(76, 40); g.lineTo(96, 42); g.stroke();
      g.lineWidth = 3.5; g.beginPath(); g.moveTo(46, 88); g.quadraticCurveTo(66, 96, 88, 82); g.stroke(); }),
  };
  return T;
}

// the blocky body shared by both: torso, two arm groups (shoulder pivot) and two leg groups (hip pivot)
function skeleton(g){
  const body = new THREE.Group(); body.name = 'body'; g.add(body);
  const legs = [-1, 1].map(s => { const l = new THREE.Group(); l.position.set(s * 0.17, 0.86, 0); body.add(l); return l; });
  const arms = [-1, 1].map(s => { const a = new THREE.Group(); a.position.set(s * 0.43, 1.5, 0); body.add(a); return a; });
  return { body, legs, arms };
}

function createBoho(){
  const g = new THREE.Group(); g.name = 'avatar-boho';
  const t = textures(), { body, legs, arms } = skeleton(g);
  const M = { skin: mat('#f0cfb4'), top: mat('#ffffff', { map: t.rib, roughness: 0.9 }), jeans: mat('#ffffff', { map: t.denim, roughness: 0.95 }), fur: mat('#8c7660', { roughness: 1, flatShading: true }),
    furLight: mat('#b8a48c', { roughness: 1, flatShading: true }), belt: mat('#4a3022'), gold: mat('#d4a840', { metalness: 0.7, roughness: 0.3 }), pearl: mat('#f4efe6', { roughness: 0.3 }),
    hair: mat('#141214', { roughness: 0.55, flatShading: true }), band: mat('#ffffff', { map: t.band }), lace: mat('#f6f1ea'), bag: mat('#ffffff', { map: t.leopard }), strap: mat('#3a2418') };
  // torso: maroon ribbed top, one bare shoulder with a lace strap
  add(body, rb(0.78, 0.62, 0.4, 0.08), M.top, 0, 1.24, 0);
  add(body, rb(0.3, 0.12, 0.38, 0.05), M.skin, 0.2, 1.56, 0);                      // bare left shoulder (her left = +x)
  add(body, rb(0.48, 0.12, 0.4, 0.05), M.top, -0.13, 1.56, 0, 0, 0, -0.12);
  add(body, rb(0.05, 0.14, 0.03, 0.01), M.lace, 0.2, 1.52, 0.2);
  add(body, new THREE.CylinderGeometry(0.11, 0.12, 0.1, 10), M.skin, 0, 1.66, 0);  // neck: the outfit is "headless"
  // necklaces: pearls, two gold chains, a cross
  for (const [r, y, m, beads] of [[0.17, 1.6, M.pearl, true], [0.2, 1.52, M.gold, false], [0.24, 1.44, M.gold, false]]){
    if (beads) for (let i = 0; i <= 10; i++){ const a = Math.PI * (0.15 + 0.7 * i / 10); add(body, new THREE.SphereGeometry(0.018, 6, 4), m, Math.cos(a) * r, y - Math.sin(a) * 0.06, 0.2 + Math.sin(a) * 0.02); }
    else { const c = new THREE.Mesh(new THREE.TorusGeometry(r, 0.008, 4, 20, Math.PI * 0.75), m); c.rotation.set(0.2, 0, Math.PI * 1.125); c.position.set(0, y + 0.05, 0.21); body.add(c); }
  }
  add(body, new THREE.BoxGeometry(0.03, 0.12, 0.015), M.gold, 0, 1.22, 0.215); add(body, new THREE.BoxGeometry(0.08, 0.025, 0.015), M.gold, 0, 1.25, 0.215);
  add(body, new THREE.CylinderGeometry(0.025, 0.025, 0.01, 10), M.gold, 0, 1.36, 0.212, Math.PI / 2);
  // belt with a round gold buckle and studs
  add(body, rb(0.8, 0.1, 0.42, 0.03), M.belt, 0, 0.92, 0);
  add(body, new THREE.CylinderGeometry(0.06, 0.06, 0.02, 14), M.gold, 0, 0.92, 0.215, Math.PI / 2);
  for (let i = -3; i <= 3; i++) if (i) add(body, new THREE.SphereGeometry(0.012, 5, 4), M.gold, i * 0.1, 0.92, 0.212);
  // hips of the jeans
  add(body, rb(0.78, 0.18, 0.4, 0.05), M.jeans, 0, 0.8, 0);
  // legs: wide cargo jeans flaring out, side pockets, fur cuffs
  legs.forEach((l, i) => {
    const flare = new THREE.CylinderGeometry(0.24, 0.31, 0.68, 4, 1); flare.rotateY(Math.PI / 4); add(l, flare, M.jeans, 0, -0.38, 0).scale.set(1, 1, 0.92);
    add(l, rb(0.05, 0.16, 0.18, 0.02), M.jeans, (i ? 1 : -1) * 0.2, -0.36, 0.0);
    add(l, rb(0.04, 0.03, 0.18, 0.01), M.belt, (i ? 1 : -1) * 0.22, -0.28, 0.0);
    for (let k = 0; k < 9; k++){ const a = k / 9 * Math.PI * 2; add(l, new THREE.IcosahedronGeometry(0.09, 0), k % 2 ? M.fur : M.furLight, Math.cos(a) * 0.22, -0.78 + (k % 3) * 0.02, Math.sin(a) * 0.2); }
    add(l, new THREE.CylinderGeometry(0.24, 0.26, 0.14, 10), M.fur, 0, -0.79, 0);
  });
  // arms: long ribbed sleeves, blocky hands
  arms.forEach(a => { add(a, rb(0.24, 0.62, 0.26, 0.06), M.top, 0, -0.3, 0); add(a, rb(0.2, 0.18, 0.22, 0.05), M.skin, 0, -0.68, 0); });
  // hair: a messy black updo floating where the head would be, spiky top, strands framing the face
  const hair = new THREE.Group(); hair.name = 'hair'; hair.position.y = 1.98; body.add(hair);
  // the face area stays empty (headless look): the hair sits on top and behind
  for (const [x, y, z, r] of [[0, 0.22, -0.12, 0.25], [0.16, 0.28, -0.02, 0.17], [-0.16, 0.28, -0.02, 0.17], [0, 0.36, 0.06, 0.16], [0, 0.02, -0.24, 0.19], [0.2, 0.04, -0.14, 0.13], [-0.2, 0.04, -0.14, 0.13]]) add(hair, new THREE.IcosahedronGeometry(r, 1), M.hair, x, y, z);
  for (let k = 0; k < 14; k++){ const a = -1.4 + k * 0.215 + Math.sin(k * 7.3) * 0.1, len = 0.22 + ((k * 37) % 9) / 30, s = add(hair, new THREE.ConeGeometry(0.045 + (k % 3) * 0.01, len, 4), M.hair, Math.sin(a) * 0.2, 0.42 + Math.cos(a) * 0.06, -0.08 + ((k * 13) % 5) * 0.035); s.rotation.z = -a * 1.1; s.rotation.x = -0.25 - ((k * 5) % 4) * 0.15; }
  for (const s of [-1, 1]){ const st = add(hair, new THREE.BoxGeometry(0.05, 0.55, 0.06), M.hair, s * 0.25, -0.3, 0.08); st.rotation.z = s * 0.08; }
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.1, 18, 1, true, Math.PI * 0.55, Math.PI * 1.9), M.band); band.position.set(0, 0.22, -0.06); band.rotation.x = -0.45; hair.add(band);
  for (const s of [-1, 1]){ const hoop = add(hair, new THREE.TorusGeometry(0.06, 0.014, 6, 14), M.gold, s * 0.27, -0.26, 0.03); hoop.rotation.y = Math.PI / 2; }
  // leopard shoulder bag on her left hip, strap over the shoulder
  add(body, rb(0.12, 0.28, 0.2, 0.04), M.bag, 0.47, 1.0, 0.02);
  add(body, new THREE.BoxGeometry(0.03, 0.55, 0.03), M.strap, 0.44, 1.32, 0.02, 0, 0, 0.12);
  mergeParts(g);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { root: g, body, legs, arms, headTop: 2.45 };
}

function createClassic(){
  const g = new THREE.Group(); g.name = 'avatar-classic';
  const t = textures(), { body, legs, arms } = skeleton(g);
  const M = { skin: mat('#a8a6aa', { roughness: 0.6 }), tee: mat('#ffffff', { map: t.tee }), jacket: mat('#1c1c1f', { roughness: 0.6 }), jeans: mat('#2c3238', { roughness: 0.9 }),
    shoe: mat('#141414'), sole: mat('#f2f2f2'), hair: mat('#6e3a16', { roughness: 0.6, flatShading: true }), hairLight: mat('#86461c', { roughness: 0.6, flatShading: true }),
    face: new THREE.MeshBasicMaterial({ map: t.face, transparent: true }) };
  add(body, rb(0.8, 0.8, 0.4, 0.06), M.tee, 0, 1.25, 0);
  for (const s of [-1, 1]) add(body, rb(0.26, 0.8, 0.42, 0.05), M.jacket, s * 0.28, 1.25, 0);             // open jacket fronts
  add(body, rb(0.82, 0.8, 0.1, 0.04), M.jacket, 0, 1.25, -0.17);                                         // jacket back
  add(body, rb(0.84, 0.08, 0.44, 0.03), M.jacket, 0, 1.63, 0);                                            // jacket over both shoulders
  // head: rounded block with the smirk face
  const head = new THREE.Group(); head.position.y = 1.98; body.add(head);
  add(head, rb(0.46, 0.46, 0.44, 0.14), M.skin, 0, 0, 0);
  add(head, new THREE.PlaneGeometry(0.42, 0.42), M.face, 0, -0.01, 0.222);
  add(body, new THREE.CylinderGeometry(0.11, 0.12, 0.12, 10), M.skin, 0, 1.7, 0);
  // messy brown hair: a cap of blocks with a swept fringe
  for (const [x, y, z, w, h, d, m] of [[0, 0.2, -0.02, 0.52, 0.16, 0.5, M.hair], [0, 0.08, -0.22, 0.52, 0.4, 0.12, M.hair], [-0.26, 0.06, 0, 0.08, 0.3, 0.46, M.hair], [0.26, 0.06, 0, 0.08, 0.3, 0.46, M.hair]]) add(head, rb(w, h, d, 0.04), m, x, y, z);
  for (let k = 0; k < 6; k++){ const f = add(head, rb(0.11, 0.2, 0.08, 0.03), k % 2 ? M.hairLight : M.hair, -0.2 + k * 0.08, 0.12, 0.22); f.rotation.z = 0.5 - k * 0.12; f.rotation.x = -0.3; }
  for (let k = 0; k < 5; k++){ const tuft = add(head, new THREE.ConeGeometry(0.07, 0.16, 4), k % 2 ? M.hairLight : M.hair, -0.18 + k * 0.09, 0.3, -0.05 + (k % 2) * 0.1); tuft.rotation.z = (k - 2) * 0.3; }
  // legs: dark jeans, black shoes with white soles
  legs.forEach(l => { add(l, rb(0.36, 0.72, 0.38, 0.05), M.jeans, 0, -0.38, 0); add(l, rb(0.38, 0.1, 0.46, 0.04), M.shoe, 0, -0.78, 0.04); add(l, rb(0.39, 0.05, 0.47, 0.02), M.sole, 0, -0.84, 0.04); });
  // arms: black jacket sleeves to the elbow, grey forearms and hands
  arms.forEach(a => { add(a, rb(0.26, 0.36, 0.28, 0.05), M.jacket, 0, -0.16, 0); add(a, rb(0.22, 0.28, 0.24, 0.05), M.skin, 0, -0.48, 0); add(a, rb(0.22, 0.16, 0.24, 0.05), M.skin, 0, -0.68, 0); });
  mergeParts(g);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { root: g, body, legs, arms, headTop: 2.4 };
}


// =====================================================================
//  Mix-and-match outfits: a male and a female figure, each with their own wardrobe of clothes
// =====================================================================
// slots: hair, top, bottom, shoes, hat. price 0 = owned from the start. Each item belongs to one wardrobe (g: 'm' or 'f').
export const SKINS = ['#f2d3bb', '#e0b08c', '#b98157', '#8a5a3c'];
export const CLOTHES = {
  // ---- male ----
  'm-hair-short':  { g: 'm', slot: 'hair', style: 'short', color: '#4a2c18', name: 'Short brown hair', price: 0 },
  'm-hair-spiky':  { g: 'm', slot: 'hair', style: 'spiky', color: '#151417', name: 'Spiky black hair', price: 0 },
  'm-hair-buzz':   { g: 'm', slot: 'hair', style: 'buzz',  color: '#2a2220', name: 'Buzz cut', price: 0 },
  'm-hair-knot':   { g: 'm', slot: 'hair', style: 'knot',  color: '#1d1a1c', name: 'Top knot', price: 60 },
  'm-hair-dyed':   { g: 'm', slot: 'hair', style: 'spiky', color: '#d8b04a', name: 'Bleached spikes', price: 90 },
  'm-top-tee':     { g: 'm', slot: 'top', style: 'tee', color: '#f4f1ea', name: 'White tee', price: 0 },
  'm-top-teeblue': { g: 'm', slot: 'top', style: 'tee', color: '#3f78b5', name: 'Blue tee', price: 60 },
  'm-top-hoodie':  { g: 'm', slot: 'top', style: 'hoodie', color: '#8c9096', name: 'Grey hoodie', price: 180 },
  'm-top-shirt':   { g: 'm', slot: 'top', style: 'shirt', color: '#a9c7e6', name: 'Button shirt', price: 150 },
  'm-top-happi':   { g: 'm', slot: 'top', style: 'happi', color: '#2e3f7a', name: 'Happi festival coat', price: 260 },
  'm-top-jacket':  { g: 'm', slot: 'top', style: 'jacket', color: '#1c1c1f', name: 'Black jacket', price: 220 },
  'm-bot-jeans':   { g: 'm', slot: 'bottom', style: 'pants', color: '#2f3d52', name: 'Jeans', price: 0 },
  'm-bot-shorts':  { g: 'm', slot: 'bottom', style: 'shorts', color: '#b59b6c', name: 'Khaki shorts', price: 90 },
  'm-bot-cargo':   { g: 'm', slot: 'bottom', style: 'cargo', color: '#5e6a3f', name: 'Cargo pants', price: 150 },
  'm-bot-hakama':  { g: 'm', slot: 'bottom', style: 'hakama', color: '#2a2f45', name: 'Hakama', price: 320 },
  'm-shoe-sneak':  { g: 'm', slot: 'shoes', style: 'sneakers', color: '#f2f2f2', name: 'White sneakers', price: 0 },
  'm-shoe-boots':  { g: 'm', slot: 'shoes', style: 'boots', color: '#3a2a20', name: 'Work boots', price: 140 },
  'm-shoe-geta':   { g: 'm', slot: 'shoes', style: 'geta', color: '#b98a55', name: 'Geta sandals', price: 120 },
  'm-hat-none':    { g: 'm', slot: 'hat', style: 'none', color: '#000000', name: 'No hat', price: 0 },
  'm-hat-cap':     { g: 'm', slot: 'hat', style: 'cap', color: '#c8423c', name: 'Red cap', price: 80 },
  'm-hat-straw':   { g: 'm', slot: 'hat', style: 'straw', color: '#e2c27a', name: 'Straw hat', price: 110 },
  'm-hat-band':    { g: 'm', slot: 'hat', style: 'band', color: '#f4f1ea', name: 'Hachimaki headband', price: 50 },
  'm-hat-beanie':  { g: 'm', slot: 'hat', style: 'beanie', color: '#3c5a46', name: 'Beanie', price: 90 },
  // ---- female ----
  'f-hair-bun':    { g: 'f', slot: 'hair', style: 'bun', color: '#151417', name: 'Black bun', price: 0 },
  'f-hair-long':   { g: 'f', slot: 'hair', style: 'long', color: '#5a3620', name: 'Long brown hair', price: 0 },
  'f-hair-bob':    { g: 'f', slot: 'hair', style: 'bob', color: '#1d1a1c', name: 'Black bob', price: 0 },
  'f-hair-twin':   { g: 'f', slot: 'hair', style: 'twin', color: '#3a2418', name: 'Twin tails', price: 70 },
  'f-hair-pink':   { g: 'f', slot: 'hair', style: 'long', color: '#e59ab4', name: 'Sakura pink hair', price: 120 },
  'f-top-blouse':  { g: 'f', slot: 'top', style: 'blouse', color: '#f6f2ea', name: 'White blouse', price: 0 },
  'f-top-knit':    { g: 'f', slot: 'top', style: 'knit', color: '#e8d6b8', name: 'Cream knit sweater', price: 160 },
  'f-top-sailor':  { g: 'f', slot: 'top', style: 'sailor', color: '#f6f4ee', name: 'Sailor top', price: 220 },
  'f-top-cardi':   { g: 'f', slot: 'top', style: 'cardigan', color: '#c98fa4', name: 'Pink cardigan', price: 200 },
  'f-top-yukata':  { g: 'f', slot: 'top', style: 'yukata', color: '#e9a9c0', name: 'Sakura yukata', price: 380 },
  'f-bot-skirt':   { g: 'f', slot: 'bottom', style: 'skirt', color: '#2b3556', name: 'Pleated skirt', price: 0 },
  'f-bot-jeans':   { g: 'f', slot: 'bottom', style: 'pants', color: '#4a6a96', name: 'Light jeans', price: 120 },
  'f-bot-shorts':  { g: 'f', slot: 'bottom', style: 'shorts', color: '#e8e2d4', name: 'White shorts', price: 90 },
  'f-bot-long':    { g: 'f', slot: 'bottom', style: 'longskirt', color: '#c9b08a', name: 'Long skirt', price: 140 },
  'f-shoe-sneak':  { g: 'f', slot: 'shoes', style: 'sneakers', color: '#f2f2f2', name: 'White sneakers', price: 0 },
  'f-shoe-loafer': { g: 'f', slot: 'shoes', style: 'loafers', color: '#4a2c1c', name: 'Loafers', price: 130 },
  'f-shoe-geta':   { g: 'f', slot: 'shoes', style: 'geta', color: '#b98a55', name: 'Geta sandals', price: 120 },
  'f-shoe-boots':  { g: 'f', slot: 'shoes', style: 'boots', color: '#2a2224', name: 'Ankle boots', price: 160 },
  'f-hat-none':    { g: 'f', slot: 'hat', style: 'none', color: '#000000', name: 'No hat', price: 0 },
  'f-hat-ribbon':  { g: 'f', slot: 'hat', style: 'ribbon', color: '#d9455a', name: 'Hair ribbon', price: 50 },
  'f-hat-beret':   { g: 'f', slot: 'hat', style: 'beret', color: '#8a2e3a', name: 'Beret', price: 120 },
  'f-hat-straw':   { g: 'f', slot: 'hat', style: 'straw', color: '#e2c27a', name: 'Straw hat', price: 110 },
  'f-hat-flower':  { g: 'f', slot: 'hat', style: 'flower', color: '#f7b7cb', name: 'Sakura hairpin', price: 60 },
};
export const SLOTS = ['hair', 'top', 'bottom', 'shoes', 'hat'];
export const SLOT_NAMES = { hair: 'Hair', top: 'Tops', bottom: 'Bottoms', shoes: 'Shoes', hat: 'Hats & accessories' };
export const DEFAULT_FIT = {
  m: { skin: 0, hair: 'm-hair-short', top: 'm-top-tee', bottom: 'm-bot-jeans', shoes: 'm-shoe-sneak', hat: 'm-hat-none' },
  f: { skin: 0, hair: 'f-hair-bun', top: 'f-top-blouse', bottom: 'f-bot-skirt', shoes: 'f-shoe-sneak', hat: 'f-hat-none' },
};
// a worn outfit is checked piece by piece: anything unknown or from the other wardrobe falls back to the default
export function cleanFit(g, fit){
  const d = DEFAULT_FIT[g === 'f' ? 'f' : 'm'], out = { skin: Math.max(0, Math.min(SKINS.length - 1, (fit?.skin | 0))) };
  for (const s of SLOTS){ const id = String(fit?.[s] || ''), c = CLOTHES[id]; out[s] = c && c.g === (g === 'f' ? 'f' : 'm') && c.slot === s ? id : d[s]; }
  return out;
}

const MC = new Map();          // one shared material per colour
const solid = (color, extra = {}) => { const k = color + JSON.stringify(extra); if (!MC.has(k)) MC.set(k, mat(color, extra)); return MC.get(k); };
let FACES;
function faces(){
  if (FACES) return FACES;
  const eye = (g, x, lash) => { g.fillStyle = '#1b1b1b'; g.beginPath(); g.ellipse(x, 58, 7, 9, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 2, 55, 2.5, 0, 7); g.fill();
    if (lash){ g.strokeStyle = '#1b1b1b'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x - 9, 50); g.lineTo(x - 12, 46); g.moveTo(x + 9, 50); g.lineTo(x + 12, 46); g.stroke(); } };
  FACES = {
    m: tex(128, 128, g => { eye(g, 42); eye(g, 86); g.strokeStyle = '#1b1b1b'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(32, 42); g.lineTo(52, 40); g.moveTo(76, 40); g.lineTo(96, 42); g.stroke();
      g.lineWidth = 3.5; g.beginPath(); g.moveTo(50, 86); g.quadraticCurveTo(66, 94, 82, 84); g.stroke(); }),
    f: tex(128, 128, g => { eye(g, 42, 1); eye(g, 86, 1); g.fillStyle = 'rgba(240,120,130,.35)'; g.beginPath(); g.ellipse(30, 76, 10, 6, 0, 0, 7); g.ellipse(98, 76, 10, 6, 0, 0, 7); g.fill();
      g.strokeStyle = '#7a2a30'; g.lineWidth = 3; g.beginPath(); g.moveTo(54, 86); g.quadraticCurveTo(64, 94, 74, 86); g.stroke(); }),
  };
  return FACES;
}

function createCustom(gender, fit){
  const g = new THREE.Group(); g.name = 'avatar-' + gender;
  const F = gender === 'f', w = cleanFit(gender, fit), item = s => CLOTHES[w[s]];
  const { body, legs, arms } = skeleton(g);
  const skin = solid(SKINS[w.skin], { roughness: 0.6 }), white = solid('#f4f1ea'), dark = solid('#1c1c1f');
  const top = item('top'), bot = item('bottom'), shoe = item('shoes'), hair = item('hair'), hat = item('hat');
  const T = solid(top.color, { roughness: 0.8 }), B = solid(bot.color, { roughness: 0.9 }), H = solid(hair.color, { roughness: 0.6, flatShading: true });
  const tw = F ? 0.7 : 0.8;                                    // shoulders: she is a little narrower
  // ---- top ----
  add(body, new THREE.CylinderGeometry(0.11, 0.12, 0.12, 10), skin, 0, 1.68, 0);   // neck
  const sleeve = (len, m, cuff) => arms.forEach(a => { a.position.x = Math.sign(a.position.x) * (tw / 2 + 0.05);
    add(a, rb(0.24, len, 0.26, 0.05), m, 0, -len / 2 + 0.06, 0);
    if (len < 0.6) add(a, rb(0.2, 0.62 - len, 0.22, 0.05), skin, 0, -len - (0.62 - len) / 2 + 0.06, 0);
    if (cuff) add(a, rb(0.25, 0.06, 0.27, 0.02), cuff, 0, -len + 0.06, 0);
    add(a, rb(0.2, 0.16, 0.22, 0.05), skin, 0, -0.66, 0); });
  const torso = m => add(body, rb(tw, 0.66, 0.4, 0.08), m, 0, 1.25, 0);
  switch (top.style){
    case 'tee': torso(T); sleeve(0.3, T); break;
    case 'hoodie': torso(T); sleeve(0.62, T, solid('#6c7076')); add(body, rb(0.5, 0.3, 0.16, 0.08), T, 0, 1.62, -0.2); add(body, rb(0.4, 0.16, 0.03, 0.03), solid('#6c7076'), 0, 1.05, 0.205);
      for (const s of [-1, 1]) add(body, new THREE.BoxGeometry(0.02, 0.18, 0.02), white, s * 0.07, 1.46, 0.21); break;
    case 'shirt': torso(T); sleeve(0.5, T, white); for (const s of [-1, 1]) add(body, new THREE.BoxGeometry(0.16, 0.06, 0.03), T, s * 0.09, 1.56, 0.2, 0, 0, s * 0.5);
      for (let k = 0; k < 4; k++) add(body, new THREE.CylinderGeometry(0.014, 0.014, 0.01, 6), white, 0, 1.45 - k * 0.12, 0.205, Math.PI / 2); break;
    case 'happi': torso(white); sleeve(0.42, T); for (const s of [-1, 1]){ add(body, rb(0.27, 0.72, 0.42, 0.04), T, s * (tw / 2 - 0.12), 1.22, 0); add(body, new THREE.BoxGeometry(0.06, 0.72, 0.02), white, s * 0.08, 1.22, 0.215); }
      add(body, rb(tw + 0.02, 0.72, 0.1, 0.04), T, 0, 1.22, -0.17); add(body, rb(tw + 0.04, 0.08, 0.44, 0.02), solid('#c8423c'), 0, 0.98, 0); break;
    case 'jacket': torso(solid('#2f6f9e')); sleeve(0.36, T); for (const s of [-1, 1]) add(body, rb(0.26, 0.7, 0.42, 0.05), T, s * (tw / 2 - 0.13), 1.25, 0); add(body, rb(tw + 0.02, 0.7, 0.1, 0.04), T, 0, 1.25, -0.17); break;
    case 'blouse': torso(T); sleeve(0.5, T); add(body, new THREE.BoxGeometry(0.14, 0.07, 0.03), solid('#c8423c'), 0, 1.55, 0.21); break;
    case 'knit': torso(T); sleeve(0.62, T, solid('#d6c2a0')); add(body, rb(tw + 0.02, 0.08, 0.42, 0.03), solid('#d6c2a0'), 0, 0.95, 0); add(body, rb(0.3, 0.07, 0.3, 0.03), solid('#d6c2a0'), 0, 1.6, 0); break;
    case 'sailor': { torso(T); const navy = solid('#24305a'); sleeve(0.5, T, navy); add(body, rb(tw + 0.02, 0.26, 0.06, 0.03), navy, 0, 1.46, -0.19);
      for (const s of [-1, 1]) add(body, new THREE.BoxGeometry(0.06, 0.34, 0.03), navy, s * 0.1, 1.42, 0.205, 0, 0, s * 0.45);
      add(body, new THREE.BoxGeometry(0.16, 0.1, 0.04), solid('#c8423c'), 0, 1.3, 0.22); break; }
    case 'cardigan': torso(white); sleeve(0.62, T); for (const s of [-1, 1]) add(body, rb(0.2, 0.68, 0.42, 0.04), T, s * (tw / 2 - 0.1), 1.25, 0); add(body, rb(tw + 0.02, 0.68, 0.1, 0.04), T, 0, 1.25, -0.17); break;
    case 'yukata': { torso(T); sleeve(0.4, T); arms.forEach(a => add(a, rb(0.3, 0.36, 0.3, 0.06), T, 0, -0.26, 0));   // wide sleeves
      for (const s of [-1, 1]) add(body, new THREE.BoxGeometry(0.05, 0.4, 0.02), white, s * 0.07, 1.4, 0.21, 0, 0, s * 0.35);
      const obi = solid('#c8423c'); add(body, rb(tw + 0.04, 0.2, 0.44, 0.04), obi, 0, 1.0, 0); add(body, rb(0.36, 0.2, 0.14, 0.05), obi, 0, 1.0, -0.26);
      const robe = new THREE.CylinderGeometry(0.34, 0.4, 0.82, 10); add(body, robe, T, 0, 0.5, 0);
      for (let k = 0; k < 7; k++) add(body, new THREE.CircleGeometry(0.035, 5), solid('#fff4f8'), Math.sin(k * 2.1) * 0.25, 0.3 + (k % 3) * 0.22, 0.37 + Math.cos(k) * 0.01); break; }
  }
  // ---- bottom ----
  const robeOn = top.style === 'yukata';
  add(body, rb(tw - 0.02, 0.2, 0.4, 0.05), robeOn ? T : B, 0, 0.82, 0);                      // hips
  const shin = (l, m, h = 0.38) => add(l, rb(0.3, h, 0.32, 0.05), m, 0, -0.58 + (0.38 - h) / 2, 0);
  legs.forEach(l => { l.position.x = Math.sign(l.position.x) * (F ? 0.15 : 0.17);
    if (robeOn){ shin(l, skin, 0.3); return; }
    switch (bot.style){
      case 'pants': add(l, rb(0.34, 0.74, 0.36, 0.05), B, 0, -0.38, 0); break;
      case 'shorts': add(l, rb(0.35, 0.36, 0.37, 0.05), B, 0, -0.2, 0); shin(l, skin); break;
      case 'cargo': add(l, rb(0.38, 0.74, 0.38, 0.05), B, 0, -0.38, 0); add(l, rb(0.05, 0.18, 0.2, 0.02), B, Math.sign(l.position.x) * 0.2, -0.36, 0); break;
      case 'hakama': { const fl = new THREE.CylinderGeometry(0.21, 0.32, 0.76, 6); add(l, fl, B, 0, -0.38, 0); break; }
      case 'skirt': case 'longskirt': add(l, rb(0.28, bot.style === 'skirt' ? 0.74 : 0.3, 0.3, 0.05), bot.style === 'skirt' ? skin : skin, 0, bot.style === 'skirt' ? -0.38 : -0.62, 0); if (bot.style === 'longskirt') add(l, rb(0.29, 0.44, 0.31, 0.05), skin, 0, -0.25, 0); break;
    }
  });
  if (!robeOn && (bot.style === 'skirt' || bot.style === 'longskirt')){
    const len = bot.style === 'skirt' ? 0.4 : 0.7, sk = new THREE.CylinderGeometry(0.33, 0.45, len, 12); add(body, sk, B, 0, 0.8 - len / 2, 0);
    if (bot.style === 'skirt') for (let k = 0; k < 12; k++){ const a = k / 12 * Math.PI * 2; add(body, new THREE.BoxGeometry(0.015, len, 0.03), solid('#1e2644'), Math.sin(a) * 0.4, 0.8 - len / 2 - 0.02, Math.cos(a) * 0.4, 0, a, 0); }
  }
  // ---- shoes ----
  legs.forEach(l => {
    switch (shoe.style){
      case 'sneakers': add(l, rb(0.36, 0.1, 0.46, 0.04), solid(shoe.color), 0, -0.78, 0.04); add(l, rb(0.37, 0.05, 0.47, 0.02), solid('#c8423c'), 0, -0.84, 0.04); break;
      case 'boots': add(l, rb(0.37, 0.24, 0.44, 0.04), solid(shoe.color), 0, -0.73, 0.03); add(l, rb(0.38, 0.05, 0.45, 0.02), dark, 0, -0.84, 0.03); break;
      case 'loafers': add(l, rb(0.34, 0.09, 0.44, 0.04), solid(shoe.color), 0, -0.8, 0.04); break;
      case 'geta': add(l, rb(0.3, 0.07, 0.42, 0.02), skin, 0, -0.76, 0.04); add(l, new THREE.BoxGeometry(0.34, 0.05, 0.46), solid(shoe.color), 0, -0.8, 0.04);
        for (const z of [-0.12, 0.14]) add(l, new THREE.BoxGeometry(0.3, 0.06, 0.05), solid('#7a5634'), 0, -0.85, z); add(l, new THREE.BoxGeometry(0.2, 0.03, 0.03), solid('#c8423c'), 0, -0.71, 0.14); break;
    }
  });
  // ---- head, face and hair ----
  const head = new THREE.Group(); head.position.y = 1.98; body.add(head);
  add(head, rb(0.46, 0.46, 0.44, 0.14), skin, 0, 0, 0);
  add(head, new THREE.PlaneGeometry(0.42, 0.42), new THREE.MeshBasicMaterial({ map: faces()[F ? 'f' : 'm'], transparent: true }), 0, -0.01, 0.222);
  const cap = (h = 0.16) => { add(head, rb(0.52, h, 0.5, 0.05), H, 0, 0.2, -0.02); add(head, rb(0.52, 0.36, 0.12, 0.04), H, 0, 0.06, -0.22); for (const s of [-1, 1]) add(head, rb(0.07, 0.24, 0.44, 0.03), H, s * 0.26, 0.1, -0.01); };
  switch (hair.style){
    case 'short': cap(); for (let k = 0; k < 5; k++){ const f = add(head, rb(0.12, 0.18, 0.08, 0.03), H, -0.18 + k * 0.09, 0.14, 0.22); f.rotation.z = 0.4 - k * 0.15; } break;
    case 'spiky': cap(); for (let k = 0; k < 7; k++){ const t = add(head, new THREE.ConeGeometry(0.08, 0.22, 4), H, -0.2 + (k % 4) * 0.13, 0.32, -0.12 + Math.floor(k / 4) * 0.18); t.rotation.z = ((k % 4) - 1.5) * 0.35; } break;
    case 'buzz': add(head, rb(0.48, 0.1, 0.46, 0.05), H, 0, 0.21, -0.01); add(head, rb(0.48, 0.3, 0.06, 0.03), H, 0, 0.08, -0.21); break;
    case 'knot': cap(0.12); add(head, new THREE.SphereGeometry(0.11, 8, 6), H, 0, 0.36, -0.06); break;
    case 'bun': cap(); add(head, new THREE.SphereGeometry(0.16, 10, 8), H, 0, 0.36, -0.12); for (const s of [-1, 1]) add(head, rb(0.06, 0.3, 0.06, 0.02), H, s * 0.24, -0.12, 0.12); break;
    case 'long': cap(); add(head, rb(0.54, 0.75, 0.14, 0.05), H, 0, -0.3, -0.2); for (const s of [-1, 1]) add(head, rb(0.08, 0.6, 0.2, 0.03), H, s * 0.27, -0.22, 0.04);
      for (let k = 0; k < 4; k++) add(head, rb(0.12, 0.12, 0.06, 0.03), H, -0.15 + k * 0.1, 0.18, 0.22); break;
    case 'bob': cap(); for (const s of [-1, 1]) add(head, rb(0.1, 0.4, 0.46, 0.04), H, s * 0.27, -0.02, 0); add(head, rb(0.54, 0.44, 0.12, 0.04), H, 0, 0, -0.22); add(head, rb(0.46, 0.1, 0.06, 0.03), H, 0, 0.18, 0.22); break;
    case 'twin': cap(); for (const s of [-1, 1]){ add(head, new THREE.SphereGeometry(0.07, 6, 5), solid('#c8423c'), s * 0.3, 0.12, -0.1); add(head, rb(0.14, 0.62, 0.14, 0.06), H, s * 0.36, -0.22, -0.12); } break;
  }
  switch (hat.style){
    case 'cap': { const m = solid(hat.color); add(head, rb(0.54, 0.16, 0.52, 0.07), m, 0, 0.27, -0.01); add(head, rb(0.44, 0.03, 0.22, 0.02), m, 0, 0.2, 0.3); break; }
    case 'straw': { const m = solid(hat.color, { roughness: 0.95 }); add(head, new THREE.CylinderGeometry(0.62, 0.62, 0.03, 16), m, 0, 0.28, 0); add(head, new THREE.CylinderGeometry(0.22, 0.28, 0.2, 12), m, 0, 0.38, 0); add(head, new THREE.CylinderGeometry(0.285, 0.285, 0.05, 12), solid('#c8423c'), 0, 0.31, 0); break; }
    case 'band': add(head, rb(0.5, 0.08, 0.48, 0.02), solid(hat.color), 0, 0.14, 0); add(head, new THREE.CircleGeometry(0.06, 12), solid('#c8423c'), 0, 0.14, 0.245); add(head, rb(0.12, 0.08, 0.08, 0.02), solid(hat.color), 0.08, 0.12, -0.26); break;
    case 'beanie': add(head, rb(0.52, 0.24, 0.5, 0.1), solid(hat.color), 0, 0.26, -0.01); add(head, rb(0.54, 0.07, 0.52, 0.03), solid('#2c4436'), 0, 0.15, -0.01); break;
    case 'beret': { const b = add(head, new THREE.CylinderGeometry(0.32, 0.3, 0.1, 14), solid(hat.color), 0.04, 0.32, 0); b.rotation.z = -0.15; break; }
    case 'ribbon': for (const s of [-1, 1]){ const r = add(head, new THREE.BoxGeometry(0.14, 0.1, 0.04), solid(hat.color), s * 0.08, 0.34, -0.12); r.rotation.z = s * 0.4; } add(head, new THREE.BoxGeometry(0.06, 0.06, 0.05), solid(hat.color), 0, 0.34, -0.12); break;
    case 'flower': for (let k = 0; k < 5; k++){ const a = k / 5 * Math.PI * 2; add(head, new THREE.SphereGeometry(0.035, 6, 4), solid(hat.color), 0.24 + Math.cos(a) * 0.04, 0.18 + Math.sin(a) * 0.04, 0.16); } add(head, new THREE.SphereGeometry(0.025, 6, 4), solid('#f2d24a'), 0.24, 0.18, 0.19); break;
  }
  mergeParts(g);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { root: g, body, legs, arms, headTop: 2.45 };
}

// kind: 'boho' or 'classic' (the two signature outfits), or 'm' / 'f' with an outfit from that wardrobe
export function createAvatar(kind = 'classic', fit){ return kind === 'boho' ? createBoho() : kind === 'm' || kind === 'f' ? createCustom(kind, fit) : createClassic(); }

// riding pose: thighs forward, hands forward to the bars
export function sitPose(a, lean = 0.12){ a.legs.forEach(l => l.rotation.x = -1.45); a.arms.forEach(x => x.rotation.x = -1.0); a.body.rotation.x = lean; }

export function create(){
  const g = new THREE.Group();
  const list = [createAvatar('boho'), createAvatar('classic'), createAvatar('m', { skin: 1, hair: 'm-hair-spiky', top: 'm-top-happi', bottom: 'm-bot-hakama', shoes: 'm-shoe-geta', hat: 'm-hat-band' }), createAvatar('f', { skin: 0, hair: 'f-hair-long', top: 'f-top-yukata', bottom: 'f-bot-skirt', shoes: 'f-shoe-geta', hat: 'f-hat-flower' })];
  list.forEach((a, i) => { a.root.position.x = (i - 1.5) * 1.3; a.root.rotation.y = (1.5 - i) * 0.15; g.add(a.root); });
  return g;
}
