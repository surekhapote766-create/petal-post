// Petal Post — player avatars: blocky toy-figure characters dressed after the user's two reference outfits.
//  'boho'    : black messy updo with a floral headband and gold hoops, maroon ribbed off-shoulder top, gold necklaces,
//              studded belt, wide washed cargo jeans with fur cuffs, leopard shoulder bag (the reference is "headless": no face)
//  'classic' : grey skin, messy brown hair, smirk, black open jacket over a blue motorbike tee, dark jeans, black and white shoes
// Faces +Z, feet on y = 0, about 1.85 m tall. Legs and arms are groups pivoting at the hip / shoulder for animation.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const TITLE = 'Avatars';
export const LEGEND = 'Left: bun and cargo jeans. Right: jacket and motorbike tee.';
export const VIEW = { target: [0, 1, 0], home: [1.5, 1.6, 5] };
export const OPTIONS = {};
export const DEFAULTS = {};
export const CHARACTERS = { boho: 'Bun & cargo jeans', classic: 'Jacket & tee' };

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

export function createAvatar(kind = 'classic'){ return kind === 'boho' ? createBoho() : createClassic(); }

// riding pose: thighs forward, hands forward to the bars
export function sitPose(a, lean = 0.12){ a.legs.forEach(l => l.rotation.x = -1.45); a.arms.forEach(x => x.rotation.x = -1.0); a.body.rotation.x = lean; }

export function create(){
  const g = new THREE.Group();
  const a = createAvatar('boho'); a.root.position.x = -0.75; a.root.rotation.y = 0.25; g.add(a.root);
  const b = createAvatar('classic'); b.root.position.x = 0.75; b.root.rotation.y = -0.25; g.add(b.root);
  return g;
}
