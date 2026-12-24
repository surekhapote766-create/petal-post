// Petal Post — pagoda grounds (original low-poly models in the game's style, after the user's reference pictures):
// a grand torii with stepping stones, rocks and bushes, a stone lantern with a curved cap, a three-storey pagoda on a
// stone platform with red railings, and a six-sided wooden pavilion. Each stands on y = 0, front facing +Z, in metres.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, cyl, VILLAGE_MATS as C, villageMat as mat } from './village.js';

export const TITLE = 'Pagoda grounds';
export const LEGEND = 'Grand torii with stepping stones, stone lantern, pagoda on its platform, wooden pavilion, scenic bench, rocks and bushes.';
export const VIEW = { target: [0, 4, 0], home: [14, 12, 30] };
export const OPTIONS = {};
export const DEFAULTS = {};

const S = {
  red: mat('#c8423c', { roughness: 0.5 }), redDark: mat('#9e2f2a', { roughness: 0.6 }), black: mat('#2a2522', { roughness: 0.5 }),
  white: mat('#f3ece0', {}, 'plaster'), tile: mat('#4f5a66', { roughness: 0.6, side: THREE.DoubleSide }, 'roof'), under: mat('#b9443a', { roughness: 0.7, side: THREE.DoubleSide }),
  stone: mat('#b8b1a5', { roughness: 0.95, flatShading: true }, 'stone'), stoneDark: mat('#8f897f', { roughness: 0.95, flatShading: true }, 'stone'),
  path: mat('#6f6c68', { roughness: 0.9, flatShading: true }, 'stone'), wood: mat('#c99a62', { roughness: 0.75 }, 'wood'), woodDark: mat('#8a5a36', { roughness: 0.75 }, 'wood'),
  ochre: mat('#cf7a3c', { roughness: 0.6, side: THREE.DoubleSide }, 'roof'), ochreUnder: mat('#a8703f', { roughness: 0.8, side: THREE.DoubleSide }, 'wood'),
  bronze: mat('#b8913f', { metalness: 0.55, roughness: 0.35 }), glass: mat('#3b4a5a', { roughness: 0.4 }), lattice: mat('#5a3a2a', { roughness: 0.7 }),
  leaf: mat('#5f9a4a', { flatShading: true }), leafDark: mat('#4a7f3c', { flatShading: true }), lamp: C.paper,
  shoji: mat('#fbf1dc', { emissive: '#ffc874', emissiveIntensity: 0.05 }), chochin: mat('#e0412f', { emissive: '#ff5a24', emissiveIntensity: 0.15, roughness: 0.7 }),
};
const UP = new THREE.Vector3(0, 1, 0);
function rod(g, a, b, r, m, seg = 6){
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, A.distanceTo(B), seg), m);
  o.position.copy(A).add(B).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(UP, B.clone().sub(A).normalize()); g.add(o); return o;
}

// Curved roof with turned-up corners: `sides` 4 or 6, r0 = radius to the eave corners, r1 = radius at the top,
// h = rise, lift = how far the corners turn up. Grey tiles on top, coloured underside, ridges along the corners.
export function curvedRoof({ sides = 4, r0, r1, h, lift = 0.4, top = S.tile, under = S.under, ridge = S.black, rings = 7, seg = 6 }){
  const g = new THREE.Group();
  const off = sides === 4 ? Math.PI / 4 : 0, n = sides * seg, pos = [], uv = [], idx = [];
  const corner = k => [Math.cos(off + k * 2 * Math.PI / sides), Math.sin(off + k * 2 * Math.PI / sides)];
  const pt = (t, k, e) => {
    const [ax, az] = corner(k), [bx, bz] = corner(k + 1), c = Math.abs(2 * e - 1) ** 5, r = (r0 + (r1 - r0) * t) * (1 + 0.07 * (1 - t) * c);
    return [(ax + (bx - ax) * e) * r, h * t ** 1.7 + lift * (1 - t) ** 2.2 * c, (az + (bz - az) * e) * r];
  };
  for (let i = 0; i <= rings; i++){ const t = i / rings;
    for (let k = 0; k < sides; k++) for (let j = 0; j < seg; j++){ const p = pt(t, k, j / seg); pos.push(...p); uv.push((k * seg + j) / seg * r0 * 0.9, t * h * 1.6 + t * (r0 - r1) * 0.8); } }
  for (let i = 0; i < rings; i++) for (let j = 0; j < n; j++){ const a = i * n + j, b = i * n + (j + 1) % n, c = a + n, d = b + n; idx.push(a, c, b, b, c, d); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  g.add(new THREE.Mesh(geo, top));
  const u = new THREE.Mesh(geo, under); u.position.y = -0.09; u.scale.set(0.985, 1, 0.985); g.add(u);
  // a fascia board round the eaves
  for (let k = 0; k < sides; k++) for (let j = 0; j < seg; j++){ const a = pt(0, k, j / seg), b = pt(0, k, (j + 1) / seg); rod(g, [a[0], a[1] - 0.05, a[2]], [b[0], b[1] - 0.05, b[2]], 0.07, under, 4); }
  // hip ridges along the corners, a little proud of the tiles
  if (ridge) for (let k = 0; k < sides; k++) for (let i = 0; i < rings; i++){ const a = pt(i / rings, k, 0), b = pt((i + 1) / rings, k, 0); rod(g, [a[0], a[1] + 0.06, a[2]], [b[0], b[1] + 0.06, b[2]], 0.06 + r0 * 0.006, ridge, 5); }
  return g;
}

// a box bent so its ends sweep upwards (torii top beams)
function sweptBeam(w, hgt, d, rise, m){
  const geo = new THREE.BoxGeometry(w, hgt, d, 24, 1, 1), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++){ const x = p.getX(i) / (w / 2); p.setY(i, p.getY(i) + rise * x ** 4); }
  geo.computeVertexNormals(); return new THREE.Mesh(geo, m);
}

// ---------- grand torii ----------
export function createGrandTorii(){
  const g = new THREE.Group(); g.name = 'torii';
  for (const s of [-1, 1]){
    cyl(g, 0.21, 0.25, 4.3, S.red, s * 1.9, 2.15, 0, 14);                         // pillar
    cyl(g, 0.32, 0.34, 0.4, S.black, s * 1.9, 0.2, 0, 14);                        // black foot
    cyl(g, 0.29, 0.29, 0.3, S.redDark, s * 1.9, 4.05, 0, 14);                     // collar under the beams
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 8), S.red); ball.position.set(s * 1.9, 4.32, 0); ball.scale.y = 0.6; g.add(ball);
  }
  box(g, 5.0, 0.24, 0.22, S.red, 0, 3.55, 0);                                     // nuki, the lower beam
  box(g, 0.34, 0.55, 0.2, S.red, 0, 3.95, 0);                                      // centre strut
  const shimaki = sweptBeam(6.0, 0.26, 0.36, 0.22, S.red); shimaki.position.y = 4.42; g.add(shimaki);
  const kasagi = sweptBeam(6.6, 0.2, 0.46, 0.34, S.black); kasagi.position.y = 4.65; g.add(kasagi);
  return g;
}

// rocks, bushes and stepping stones (shared shapes, randomised a little by a seed)
function rnd(seed){ let s = seed * 9301 + 49297; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); }
export function createRock(seed = 1){
  const r = rnd(seed), g = new THREE.Group(); g.name = 'rock';
  const n = 1 + (r() * 2 | 0);
  for (let i = 0; i < n; i++){ const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.6 + r() * 0.5, 0), i ? S.stoneDark : S.stone); m.scale.set(1 + r() * 0.5, 0.65 + r() * 0.5, 0.9 + r() * 0.4); m.rotation.set(r(), r() * 6, r()); m.position.set((r() - 0.5) * 1.2, 0.25, (r() - 0.5) * 0.9); g.add(m); }
  return g;
}
export function createBush(seed = 1){
  const r = rnd(seed + 7), g = new THREE.Group(); g.name = 'bush';
  for (let i = 0; i < 4; i++){ const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.35 + r() * 0.25, 0), r() > 0.5 ? S.leaf : S.leafDark); m.position.set((r() - 0.5) * 0.9, 0.3 + r() * 0.25, (r() - 0.5) * 0.7); g.add(m); }
  return g;
}
export function createSteppingStone(seed = 1){
  const r = rnd(seed + 3), m = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.12, 7), S.path);
  m.scale.set(1 + r() * 0.5, 1, 0.75 + r() * 0.3); m.rotation.y = r() * 6; m.position.y = 0.04;
  const g = new THREE.Group(); g.name = 'steppingStone'; g.add(m); return g;
}

// ---------- stone lantern (tōrō) ----------
export function createLantern(){
  const g = new THREE.Group(); g.name = 'stoneLantern';
  const sq = (rt, rb, h, m, y) => { const o = cyl(g, rt * Math.SQRT2, rb * Math.SQRT2, h, m, 0, y, 0, 4); o.rotation.y = Math.PI / 4; return o; };
  sq(0.46, 0.5, 0.22, S.stoneDark, 0.11);                                         // base slab
  sq(0.22, 0.32, 0.45, S.stone, 0.44);                                            // waisted post
  sq(0.3, 0.22, 0.3, S.stone, 0.81);
  sq(0.42, 0.36, 0.2, S.stone, 1.06);                                             // platform
  // firebox: corner posts with lit paper windows between
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(g, 0.1, 0.42, 0.1, S.stone, x * 0.23, 1.37, z * 0.23);
  box(g, 0.34, 0.34, 0.34, S.lamp, 0, 1.37, 0);
  box(g, 0.58, 0.07, 0.58, S.stone, 0, 1.6, 0);
  const cap = curvedRoof({ r0: 0.62, r1: 0.12, h: 0.28, lift: 0.12, top: S.stone, under: S.stoneDark, ridge: null, rings: 4, seg: 3 });
  cap.position.y = 1.64; g.add(cap);
  cyl(g, 0.12, 0.14, 0.12, S.stone, 0, 1.98, 0, 8);
  const hoshi = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), S.stone); hoshi.position.y = 2.12; g.add(hoshi);
  cyl(g, 0, 0.05, 0.12, S.stone, 0, 2.27, 0, 8);
  return g;
}

// ---------- three-storey pagoda on a stone platform ----------
export function createPagoda(){
  const g = new THREE.Group(); g.name = 'pagoda';
  box(g, 10, 0.5, 10, S.stoneDark, 0, 0.25, 0);
  box(g, 9, 0.5, 9, S.stone, 0, 0.75, 0);
  for (let i = 0; i < 3; i++) box(g, 2.6, 0.33, 0.5, S.stone, 0, 0.16 + i * 0.33, 4.75 + 0.5 * (2 - i) - 0.25);   // front steps
  // red railing round the platform, open at the steps
  const rail = (ax, az, bx, bz) => { const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 0.9));
    for (let i = 0; i <= n; i++){ const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n; box(g, 0.1, 0.7, 0.1, S.red, x, 1.35, z); }
    for (const y of [1.25, 1.62]) rod(g, [ax, y, az], [bx, y, bz], 0.045, S.red, 5); };
  const e = 4.3; rail(-e, -e, e, -e); rail(-e, -e, -e, e); rail(e, -e, e, e); rail(-e, e, -1.5, e); rail(1.5, e, e, e);
  for (const [x, z] of [[-3.7, 3.7], [3.7, 3.7], [-3.7, -3.7], [3.7, -3.7]]){ const b = createBush(x * 3 + z); b.position.set(x, 1, z); g.add(b); }
  // three storeys, each smaller, white walls framed in red, a curved roof over each
  const tiers = [[5.0, 2.2], [4.0, 1.6], [3.2, 1.4]], roofs = [[4.1, 2.0, 1.0, 0.7], [3.5, 1.6, 0.9, 0.6], [3.0, 0.35, 1.5, 0.55]];
  let y = 1.0;
  tiers.forEach(([w, hgt], i) => {
    const h2 = w / 2;
    box(g, w - 0.1, hgt, w - 0.1, S.white, 0, y + hgt / 2, 0);
    for (const x of [-1, 1]) for (const z of [-1, 1]) box(g, 0.24, hgt, 0.24, S.red, x * h2, y + hgt / 2, z * h2);
    for (const s of [-1, 1]) for (const k of [0.32, 0.68]){ box(g, 0.16, hgt, 0.16, S.red, (k * 2 - 1) * h2, y + hgt / 2, s * h2); box(g, 0.16, hgt, 0.16, S.red, s * h2, y + hgt / 2, (k * 2 - 1) * h2); }
    box(g, w + 0.1, 0.18, w + 0.1, S.red, 0, y + 0.09, 0); box(g, w + 0.1, 0.18, w + 0.1, S.red, 0, y + hgt - 0.09, 0);
    if (i === 0){ box(g, 1.3, 1.7, 0.06, S.lattice, 0, y + 0.95, h2 + 0.02); for (let k = -2; k <= 2; k++) box(g, 0.04, 1.6, 0.08, S.black, k * 0.24, y + 0.95, h2 + 0.05); }
    for (const s of [-1, 1]) for (const k of i === 0 ? [-1.55, 1.55] : [0]){                                       // windows
      // paper shoji windows: plain by day, warm glow from inside at night
      if (!(i === 0 && s > 0)) box(g, 0.7, 0.6, 0.06, S.shoji, k, y + hgt * 0.58, s * (h2 + 0.01));
      box(g, 0.06, 0.6, 0.7, S.shoji, s * (h2 + 0.01), y + hgt * 0.58, k);
    }
    box(g, w + 0.5, 0.32, w + 0.5, S.redDark, 0, y + hgt + 0.16, 0);                                               // bracket band
    const [r0, r1, h, lift] = roofs[i];
    const rf = curvedRoof({ r0: r0 * Math.SQRT2, r1: r1 * Math.SQRT2, h, lift }); rf.position.y = y + hgt + 0.3; g.add(rf);
    // a red paper lantern hangs from each corner of the eaves (they glow at night)
    { const c = r0, top = y + hgt + 0.3 + lift * 0.8;
      for (const [x, z] of [[c, c], [-c, c], [c, -c], [-c, -c]]){
        box(g, 0.03, 0.42, 0.03, S.black, x, top - 0.21, z);
        cyl(g, 0.22, 0.22, 0.42, S.chochin, x, top - 0.62, z, 10); cyl(g, 0.17, 0.17, 0.06, S.black, x, top - 0.38, z, 10); cyl(g, 0.17, 0.17, 0.06, S.black, x, top - 0.86, z, 10);
      } }
    if (i < 2){                                                                                                    // balcony rail on the next storey
      const nb = tiers[i + 1][0] / 2 + 0.35, by = y + hgt + 0.3 + h * 0.75;
      for (const [ax, az, bx, bz] of [[-nb, -nb, nb, -nb], [nb, -nb, nb, nb], [nb, nb, -nb, nb], [-nb, nb, -nb, -nb]]){ rod(g, [ax, by + 0.35, az], [bx, by + 0.35, bz], 0.04, S.red, 5); for (let k = 0; k <= 4; k++) box(g, 0.07, 0.38, 0.07, S.red, ax + (bx - ax) * k / 4, by + 0.17, az + (bz - az) * k / 4); }
      y = by;
    } else y += hgt + 0.3 + h;
  });
  // the spire: bronze rings on a pole, a flame-shaped finial
  box(g, 0.5, 0.3, 0.5, S.black, 0, y + 0.1, 0);
  cyl(g, 0.07, 0.08, 3.4, S.bronze, 0, y + 1.9, 0, 8);
  for (let k = 0; k < 9; k++) cyl(g, 0.26 - k * 0.012, 0.26 - k * 0.012, 0.07, S.bronze, 0, y + 0.6 + k * 0.28, 0, 12);
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), S.bronze); orb.position.y = y + 3.4; g.add(orb);
  cyl(g, 0, 0.1, 0.35, S.bronze, 0, y + 3.7, 0, 8);
  return g;
}

// ---------- six-sided wooden pavilion ----------
export function createPavilion(){
  const g = new THREE.Group(); g.name = 'pavilion';
  const R = 2.1, corner = k => [Math.cos(k * Math.PI / 3) * R, Math.sin(k * Math.PI / 3) * R];
  const deck = cyl(g, 2.45, 2.45, 0.16, S.wood, 0, 0.62, 0, 6); deck.rotation.y = Math.PI / 2;
  const skirt = cyl(g, 2.3, 2.3, 0.55, S.woodDark, 0, 0.28, 0, 6); skirt.rotation.y = Math.PI / 2;
  for (let k = 0; k < 6; k++){
    const [x, z] = corner(k), [nx, nz] = corner(k + 1);
    cyl(g, 0.2, 0.24, 0.3, S.stone, x, 0.15, z, 8);                                // stone feet
    cyl(g, 0.1, 0.11, 2.5, S.wood, x, 1.9, z, 10);                                 // posts
    rod(g, [x, 3.1, z], [nx, 3.1, nz], 0.09, S.woodDark, 6);                       // top beam
    for (let j = 1; j < 6; j++){ const t = j / 6; box(g, 0.035, 0.3, 0.035, S.woodDark, x + (nx - x) * t, 2.85, z + (nz - z) * t); }   // fretwork
    rod(g, [x, 2.7, z], [nx, 2.7, nz], 0.04, S.woodDark, 5);
    const front = Math.abs(Math.atan2((z + nz) / 2, (x + nx) / 2) - Math.PI / 2) < 0.3;   // the side facing +Z is the way in
    if (!front){ for (const y of [0.95, 1.45]) rod(g, [x, y, z], [nx, y, nz], 0.04, S.wood, 5); for (let j = 1; j < 5; j++){ const t = j / 5; box(g, 0.05, 0.5, 0.05, S.wood, x + (nx - x) * t, 1.2, z + (nz - z) * t); } }
  }
  for (let i = 0; i < 3; i++) box(g, 1.5, 0.2, 0.42, S.wood, 0, 0.1 + i * 0.2, 2.75 - i * 0.38 + 0.2);           // steps
  box(g, 1.4, 0.06, 0.06, S.woodDark, 0, 0.75, 1.95);
  const r1 = curvedRoof({ sides: 6, r0: 3.2, r1: 1.0, h: 0.95, lift: 0.38, top: S.ochre, under: S.ochreUnder, ridge: S.woodDark }); r1.position.y = 3.15; g.add(r1);
  const drum = cyl(g, 1.0, 1.0, 0.45, S.woodDark, 0, 4.25, 0, 6); drum.rotation.y = Math.PI / 2;
  const r2 = curvedRoof({ sides: 6, r0: 1.3, r1: 0.12, h: 0.75, lift: 0.22, top: S.ochre, under: S.ochreUnder, ridge: S.woodDark, rings: 5, seg: 4 }); r2.position.y = 4.45; g.add(r2);
  cyl(g, 0.08, 0.12, 0.3, S.woodDark, 0, 5.3, 0, 8);
  const fin = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), S.bronze); fin.position.y = 5.5; fin.scale.y = 1.4; g.add(fin);
  return g;
}

// the entrance: grand torii, rocks and bushes at its feet, stepping stones through it
export function createEntrance(){
  const g = new THREE.Group(); g.name = 'entrance';
  g.add(createGrandTorii());
  [[-2.9, 0.6, 1], [-3.6, -0.6, 2], [2.8, 0.4, 3], [3.7, -0.7, 4], [2.4, 1.6, 5]].forEach(([x, z, s]) => { const r = createRock(s); r.position.set(x, 0, z); g.add(r); });
  [[-2.4, 1.6, 1], [-3.2, 0.9, 2], [3.4, 1.4, 3], [2.0, -0.9, 4]].forEach(([x, z, s]) => { const b = createBush(s); b.position.set(x, 0, z); g.add(b); });
  for (let i = 0; i < 6; i++){ const s = createSteppingStone(i); s.position.set((i % 2 ? 0.35 : -0.3), 0, 3 - i * 1.25); g.add(s); }
  return g;
}

// ---------- scenic bench: a teahouse-style wooden bench with a red cloth, for sitting at the best views ----------
const BENCH = { cloth: mat('#c8423c', { roughness: 0.9 }), clothEdge: mat('#a8332e', { roughness: 0.9 }) };
export function createBench(){
  const g = new THREE.Group(); g.name = 'bench';
  for (const x of [-0.78, 0.78]) for (const z of [-0.2, 0.2]) box(g, 0.09, 0.42, 0.09, S.woodDark, x, 0.21, z);   // legs
  for (const x of [-0.78, 0.78]) box(g, 0.08, 0.06, 0.46, S.woodDark, x, 0.1, 0);                                 // foot rails
  box(g, 1.62, 0.04, 0.05, S.woodDark, 0, 0.12, 0);
  box(g, 1.9, 0.07, 0.6, S.wood, 0, 0.455, 0);                                                                     // seat boards
  for (const x of [-0.6, 0, 0.6]) box(g, 0.015, 0.072, 0.6, S.woodDark, x + 0.3, 0.456, 0);                        // board joints
  box(g, 1.5, 0.025, 0.62, BENCH.cloth, 0, 0.502, 0);                                                              // red cloth over the seat
  for (const s of [-1, 1]) box(g, 1.5, 0.12, 0.02, BENCH.clothEdge, 0, 0.45, s * 0.315);                           // cloth hanging over the edges
  return g;
}

export const CREATORS = { torii: createGrandTorii, bench: createBench, stoneLantern: createLantern, pagoda: createPagoda, pavilion: createPavilion, rock: createRock, bush: createBush, steppingStone: createSteppingStone, entrance: createEntrance };

export function create(){
  const g = new THREE.Group();
  const p = createPagoda(); g.add(p);
  const e = createEntrance(); e.position.set(-10.5, 0, 6); g.add(e);
  const pv = createPavilion(); pv.position.set(10, 0, 3); pv.rotation.y = -0.4; g.add(pv);
  for (const [x, z] of [[-6.3, 7], [-6.3, 10], [6.5, 9]]){ const l = createLantern(); l.position.set(x, 0, z); g.add(l); }
  const b = createBench(); b.position.set(4.5, 0, 9.5); b.rotation.y = -0.3; g.add(b);
  return g;
}
