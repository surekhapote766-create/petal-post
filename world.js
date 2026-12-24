// Petal Post — the world: a 300 m valley with a river, a pagoda hill, snowy mountains around it,
// curvy asphalt roads and gravel lanes, and the approved village buildings, trees and NPCs along them.
// Everything is placed from fixed seeds, so every player builds exactly the same village.
// Static buildings are merged per 50 m chunk and material, so far chunks can be skipped cheaply.
// NPCs, trucks and the train move from the shared wall clock, so every player sees them in the same place.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CREATORS as V, animate as animateVillage } from './models/village.js';
import { CREATORS as FOOD, animate as animateFood } from './models/foodshops.js';
import { CREATORS as SHRINE } from './models/shrine.js';
import { CREATORS as ROOMS } from './models/rooms.js';
import { CREATORS as HOUSES, resetVariety } from './models/houses.js';
import { createVehicle } from './models/vehicles.js';
Object.assign(V, FOOD); Object.assign(V, SHRINE); Object.assign(V, ROOMS); Object.assign(V, HOUSES);   // new torii, stone lanterns and pagoda replace the old ones everywhere
import { CREATORS as P, animate as animateNpc } from './models/npcs.js';
import { makeMat, projectUV } from './models/style.js';
import { makeLand, landMesh, roadMesh, asphaltTexture, riverMesh, riverRocks, samplePath, WATER_Y, BED_Y, createGameTree, setTreeSeason, TREE_MATS } from './models/nature.js';

export const LIMIT = 240;
// footprints (half width, half depth, centre z offset) in each model's own space, facing +Z
const FOOT = {
  house: [2.6, 2.1, 0], shop: [2.6, 2.1, 0], sushiShop: [2.6, 2.1, 0], takoyakiStand: [2.6, 2.1, 0], wagashiShop: [2.6, 2.1, 0], izakaya: [2.6, 2.1, 0], postOffice: [3.6, 2.6, 0], shrine: [3.0, 2.7, 0.3], pagoda: [5.0, 5.0, 0], pavilion: [2.5, 2.5, 0], entrance: [0.6, 0.6, 0], rock: [0.9, 0.7, 0], bush: [0.5, 0.5, 0], steppingStone: [0.4, 0.4, 0],
  konbini: [3.2, 2.5, 0],
  houseModern: [3.3, 2.9, 0.3], houseBrick: [3.2, 2.6, 0.5], cottage: [2.7, 2.5, 0.8], apartment: [4.8, 3.0, 0.4], familyHouse: [4.4, 2.9, 0.5],
  carDealer: [8.3, 5.3, 1.5], thriftStore: [7.2, 5.2, 0.3], weaponShop: [3.7, 3.2, 0], streetlight: [0.25, 0.25, 0],
  fountain: [2.5, 2.5, 0], swingSet: [2.0, 0.9, 0], slide: [0.6, 1.7, 0], sandbox: [1.2, 1.2, 0], picnicTable: [1.0, 0.85, 0], flowerBed: [1.0, 0.5, 0], soccerGoal: [1.9, 0.6, -0.5], basketHoop: [0.8, 0.8, 0],
  yatai: [1.3, 0.75, 0], well: [0.85, 0.85, 0], station: [4.8, 1.55, 0], farmhouse: [3.1, 2.5, 0.3], bathhouse: [3.6, 2.6, 0],
  bench: [1.0, 0.35, 0], stoneLantern: [0.45, 0.45, 0], sakura: [0.4, 0.4, 0], vendingMachine: [0.55, 0.45, 0],
};
function rng(seed){ let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Materials that differ only in colour are merged into one, with the colour stored per vertex: the picture is the same,
// but a village chunk needs a handful of draw calls instead of dozens. Tree crowns keep their own (seasons recolour them).
const NOMERGE = new Set(Object.values(TREE_MATS));
const sigOf = m => (NOMERGE.has(m) || !m.isMeshStandardMaterial || m.vertexColors) ? m.uuid
  : ['std', m.map?.uuid, m.roughness, m.metalness, m.emissive.getHex(), m.emissiveIntensity, m.emissiveMap?.uuid, m.transparent, m.opacity, m.flatShading, m.side, m.alphaTest, m.depthWrite, m.toneMapped, m.fog].join('|');
const SHARED = new Map();          // signature -> the one merged material
// merge every mesh under root into one mesh per material, except parts under the named (animated) nodes
function bake(root, keep = []){
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const groups = new Map(), drop = [];
  root.traverse(o => {
    if (!o.isMesh) return;
    for (let a = o; a && a !== root; a = a.parent) if (keep.includes(a.name)) return;
    let g = o.geometry.clone();
    if (g.index) g = g.toNonIndexed();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    if (!g.attributes.normal) g.computeVertexNormals();
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    const m = o.material, k = sigOf(m), tint = k !== m.uuid;
    if (tint){ const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++){ c[i * 3] = m.color.r; c[i * 3 + 1] = m.color.g; c[i * 3 + 2] = m.color.b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
    if (!groups.has(k)) groups.set(k, { m, tint, list: [] });
    groups.get(k).list.push(g); drop.push(o);
  });
  for (const o of drop) o.parent.remove(o);
  const out = [];
  for (const [k, { m, tint, list }] of groups.entries()){
    let mat = m;
    if (tint){ mat = SHARED.get(k); if (!mat){ mat = m.clone(); mat.color.set('#ffffff'); mat.vertexColors = true; SHARED.set(k, mat); } }
    const merged = new THREE.Mesh(mergeGeometries(list, false), mat);
    merged.castShadow = true; merged.receiveShadow = true;
    merged.matrixAutoUpdate = false; merged.updateMatrix(); root.add(merged); out.push(merged);
    list.forEach(x => x.dispose());
  }
  return out;
}

// ---------- the map ----------
const RIVER = samplePath([[-280, -62], [-170, -50], [-120, -72], [-75, -55], [-35, -66], [0, -50], [40, -64], [85, -46], [125, -60], [280, -50]], 1);
const RIVER_HALF = 2.8;
const HILL = { x: -58, z: 60, h: 24, top: 32, r: 58 };   // the pagoda mountain: steep sides, a wide flat summit
const PLAZA_R = 29;
const TURN = 5.55;                                           // where the mountain road reaches the summit (angle round the mountain)
const FC_D = PLAZA_R + 5.5, FCR = 6;                         // the paved forecourt outside the gate, on a level ledge
const LEDGE = { x: HILL.x + Math.cos(TURN) * FC_D, z: HILL.z + Math.sin(TURN) * FC_D, h: HILL.h, top: FCR + 1.5, r: FCR + 20 };
const RAIL_Z = -95;
const RIM = 250;                 // where the valley floor starts rising into the hills
function nearestPt(path, x, z){ let b = 0, bd = 1e9; path.forEach(([px, pz], i) => { const d = (px - x) ** 2 + (pz - z) ** 2; if (d < bd){ bd = d; b = i; } }); return path[b]; }
function buildRoads(){
  const R = [118, 112, 122, 115, 140, 140, 116, 110, 121, 113, 119, 111];
  const ring = samplePath(R.map((r, i) => [Math.cos(i * Math.PI / 6) * r, Math.sin(i * Math.PI / 6) * r]), 1, true);
  const snapEnds = (pts, a, b) => { if (a) pts[0] = nearestPt(a, ...pts[0]); if (b) pts[pts.length - 1] = nearestPt(b, ...pts[pts.length - 1]); return pts; };
  const main = samplePath(snapEnds([[0, -113], [8, -85], [-4, -50], [6, -20], [-6, 15], [5, 50], [-3, 85], [0, 115]], ring, ring), 1);
  const lane = samplePath(snapEnds([[-116, 0], [-80, 5], [-45, -2], [0, 4], [45, 12], [80, 0], [118, 0]], ring, ring), 1);
  const north = samplePath(snapEnds([[-90, -80], [-55, -83], [-20, -77], [5, -79], [45, -85], [90, -80]], ring, ring), 1);
  const east = samplePath(snapEnds([[55, 8], [62, 40], [48, 75], [55, 110]], lane, ring), 1);
  // the mountain road: an asphalt road off the main road that spirals once round the pagoda mountain,
  // climbing evenly to the gate on the summit, which faces back over the village
  const invS = y => { let a = 0, b = 1; for (let k = 0; k < 30; k++){ const m = (a + b) / 2; if (m * m * (3 - 2 * m) < y) a = m; else b = m; } return (a + b) / 2; };
  const climb = TURN - 0.3, spiral = [];
  for (let th = 0; th <= TURN + 1e-6; th += 0.15){
    const f = Math.min(1, th / climb), rad = HILL.top + 2 + invS(1 - f) * (HILL.r - HILL.top - 3);
    spiral.push([HILL.x + Math.cos(th) * rad, HILL.z + Math.sin(th) * rad]);
  }
  const hill = samplePath(snapEnds([[4, HILL.z], ...spiral], main, null), 1);   // it ends in a paved forecourt outside the gate
  // the outer ring: a bigger loop through the rolling hills, joined to the village ring by four roads
  const RO = [196, 190, 200, 193, 205, 198, 189, 203, 195, 199, 191, 204];
  const outer = samplePath(RO.map((r, i) => [Math.cos(i * Math.PI / 6 + 0.26) * r, Math.sin(i * Math.PI / 6 + 0.26) * r]), 1, true);
  const spoke = (a, b) => samplePath(snapEnds([a, [(a[0] * 2 + b[0]) / 3 + 6, (a[1] * 2 + b[1]) / 3 - 5], [(a[0] + b[0] * 2) / 3 - 5, (a[1] + b[1] * 2) / 3 + 6], b], ring, outer), 1);
  const spokes = [spoke([118, 0], [198, 8]), spoke([-116, 0], [-196, -8]), spoke([0, 115], [10, 197]), spoke([0, -113], [-10, -196])];
  OUTER.path = outer;
  return [
    { name: 'outer', path: outer, half: 3.2, style: 'asphalt', loop: true },
    ...spokes.map((p, i) => ({ name: 'spoke' + i, path: p, half: 3.0, style: 'asphalt' })),
    { name: 'ring', path: ring, half: 3.2, style: 'asphalt', loop: true },
    { name: 'main', path: main, half: 3.2, style: 'asphalt' },
    { name: 'lane', path: lane, half: 2.4, style: 'gravel' },
    { name: 'north', path: north, half: 2.4, style: 'gravel' },
    { name: 'east', path: east, half: 2.4, style: 'gravel' },
    { name: 'hill', path: hill, half: 3.0, style: 'asphalt' },
  ];
}
const OUTER = { path: null };
const PLINTH = new Set(['houseModern', 'houseBrick', 'cottage', 'apartment', 'familyHouse', 'carDealer', 'thriftStore', 'weaponShop']);
// flat ground kept clear of the rolling hills for the bigger places (parks, the sports ground, the big shops)
const SITE = {
  park: [118, 118, 20], sports: [-150, 92, 24], playground: [140, 42, 16], garden: [-112, -130, 16],
  dealer: [52, 182, 22], thrift: [-176, 46, 20], armory: [66, -182, 14],
};
const FLATS = Object.values(SITE).map(([x, z, r]) => ({ x, z, r }));
const TUNNEL_HILLS = [{ x: 150, z: -95, h: 15, top: 6, r: 36 }, { x: -150, z: -95, h: 15, top: 6, r: 36 }];   // the railway goes into these
const PEAKS = (() => { const r = rng(21), out = []; for (let a = 0; a < Math.PI * 2; a += 0.33){ const d = 300 + r() * 55; out.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, h: 45 + r() * 50, r: 85 + r() * 35 }); } return out; })();

// position on a sampled path at arc length s (paths are sampled every ~1 m), offset sideways
function along(path, s, off = 0, loop = false){
  const n = path.length - 1;
  s = loop ? ((s % n) + n) % n : Math.max(0, Math.min(n - 0.001, s));
  const i = Math.floor(s), t = s - i, [ax, az] = path[i], [bx, bz] = path[Math.min(n, i + 1)];
  let tx = bx - ax, tz = bz - az; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
  return { x: ax + (bx - ax) * t - tz * off, z: az + (bz - az) * t + tx * off, h: Math.atan2(tx, tz), tx, tz };
}

export async function buildWorld(scene, { low }){
  // the build pauses between parts so the page stays alive and the loading bar can move
  const __T = [performance.now()], step = (n, pct) => { __T.push(n, Math.round(performance.now() - __T[0])); window.__ppProgress?.(pct); return new Promise(r => setTimeout(r, 0)); }; window.__wt = __T;
  resetVariety(4242);
  const roads = buildRoads();
  const rail = { path: samplePath([[-320, RAIL_Z], [320, RAIL_Z]], 2), half: 2.2 };
  const landOpts = { hills: [HILL, LEDGE, ...TUNNEL_HILLS], peaks: PEAKS, river: { path: RIVER, half: RIVER_HALF }, snow: 42, rim: RIM,
    rolls: { from: 128, to: 168, amp: 10, inner: 1.1, flats: FLATS } };
  // where the valley floor along the railway meets the mountains: the tunnels go in there
  const RAIL_END = (() => { const l0 = makeLand({ ...landOpts, roads: [...roads, rail] }), h0 = l0.height(0, RAIL_Z); let x = 60; while (x < 300 && l0.height(x, RAIL_Z) - h0 < 1.2 && l0.height(-x, RAIL_Z) - h0 < 1.2) x += 1; return x - 1; })();
  { const l0 = makeLand({ ...landOpts, roads }), y0 = l0.base(0, RAIL_Z); rail.level = x => Math.abs(x) < RAIL_END + 3 ? y0 : null; }   // a level cutting right up to the portals
  await step("before land", 17);
  const land = makeLand({ ...landOpts, roads: [...roads, rail] });
  await step("land", 24);

  // the exact height of the ground mesh as drawn (it is a grid of triangles, coarser than land.height on steep slopes),
  // so buildings, NPCs and players stand on the ground you see instead of floating or sinking on slopes
  const GS = 520, GN = low ? 160 : 228, GC = GS / GN, TILES = 6;
  function meshH(x, z){
    const fx = (x + GS / 2) / GC, fz = (z + GS / 2) / GC;
    if (fx < 0 || fz < 0 || fx >= GN || fz >= GN) return land.height(x, z);
    const ix = Math.floor(fx), iz = Math.floor(fz), u = fx - ix, v = fz - iz, X = i => i * GC - GS / 2;
    const hb = land.height(X(ix), X(iz + 1)), hd = land.height(X(ix + 1), X(iz));
    if (u + v <= 1){ const ha = land.height(X(ix), X(iz)); return ha + (hd - ha) * u + (hb - ha) * v; }
    const hc = land.height(X(ix + 1), X(iz + 1)); return hc + (hb - hc) * (1 - u) + (hd - hc) * (1 - v);
  }
  // raised floors you can walk on (the pagoda's stone platform and its front steps)
  const decks = [];
  function deckH(d, x, z){
    const dx = x - d.x, dz = z - d.z, lx = (dx * d.c - dz * d.s) / d.sc, lz = (dx * d.s + dz * d.c) / d.sc;
    if (Math.abs(lx) <= 1.3 && lz > 4.25 && lz <= 5.75) return d.y + d.sc * (lz > 5.25 ? 0.33 : lz > 4.75 ? 0.66 : 1.0);
    if (Math.abs(lx) > 5 || Math.abs(lz) > 5) return -Infinity;
    return d.y + d.sc * (Math.abs(lx) <= 4.5 && Math.abs(lz) <= 4.5 ? 1.0 : 0.5);
  }
  await step("before ground", 31);
  // ---------- ground, water and roads ----------
  // the valley floor in 4 x 4 tiles on one shared grid, so the camera only draws the tiles it can see
  const tiles = [];
  for (let i = 0; i < TILES; i++) for (let j = 0; j < TILES; j++){ const sz = GS / TILES; tiles.push(landMesh(land, { size: sz, cx: -GS / 2 + (i + 0.5) * sz, cz: -GS / 2 + (j + 0.5) * sz, seg: GN / TILES, smoothNormals: GC })); }
  const inner = { userData: { setSeason: s => tiles.forEach(t => t.userData.setSeason(s)) } };
  const outer = landMesh(land, { size: 1400, seg: low ? 70 : 100 });
  { const p = outer.geometry.attributes.position; for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i)) < GS / 2 - 4 && Math.abs(p.getZ(i)) < GS / 2 - 4) p.setY(i, -6);
    outer.geometry.computeVertexNormals(); outer.userData.setSeason('spring'); }
  outer.receiveShadow = false;
  scene.add(...tiles, outer);
  const water = riverMesh(RIVER, RIVER_HALF); scene.add(water);
  const rocks = riverRocks(land, RIVER.filter(([x]) => Math.abs(x) < LIMIT + 10), RIVER_HALF, low ? 30 : 60, 9); scene.add(rocks);
  rocks.traverse(o => { if (o.isMesh) o.castShadow = true; });

  // bridges wherever a road crosses the river (approved arched bridge, stretched to fit the road)
  const bridges = [];
  const wet = (x, z) => land.onRiver(x, z, 1.7);
  for (const r of roads){
    const p = r.path;
    for (let i = 1; i < p.length; i++){
      if (!wet(...p[i]) || wet(...p[i - 1])) continue;
      let j = i; while (j < p.length - 1 && wet(...p[j + 1])) j++;
      const c = (i + j) >> 1, len = j - i + 1 + 4, [x, z] = p[c];
      const { tx, tz } = along(p, c);
      const ends = [along(p, c - len / 2), along(p, c + len / 2)].map(e => land.height(e.x, e.z));
      const by = (ends[0] + ends[1]) / 2 - 0.33, sx = len / 8, sz = (r.half * 2 + 0.4) / 2.6;
      const br = V.bridge(); br.scale.set(sx, 1, sz); br.position.set(x, by, z); br.rotation.y = -Math.atan2(tz, tx);
      const post = new THREE.MeshStandardMaterial({ color: '#5a3c28', roughness: 0.9 });
      for (const s of [-2, 2]) for (const w of [-0.8, 0.8]){ const hgt = 0.05 - (BED_Y - by); const m = new THREE.Mesh(new THREE.BoxGeometry(0.3, hgt, 0.3), post); m.position.set(s, (BED_Y - by + 0.05) / 2, w); br.add(m); }
      scene.add(br); bake(br);                                                              // one mesh per material instead of dozens of parts
      bridges.push({ x, z, tx, tz, hl: len * 0.5, hw: r.half + 0.2, sx, by });
      i = j;
    }
  }
  const deckAt = (b, x, z) => {
    const dx = x - b.x, dz = z - b.z, u = dx * b.tx + dz * b.tz, w = -dx * b.tz + dz * b.tx;
    if (Math.abs(u) > b.hl || Math.abs(w) > b.hw + 0.3) return null;
    const uu = u / b.sx; return { y: b.by + 1.1 * Math.max(0, 1 - (2 * uu / 8) ** 2) + 0.39, u, w };
  };
  function surfaceY(x, z){ let y = meshH(x, z); for (const b of bridges){ const d = deckAt(b, x, z); if (d) y = Math.max(y, d.y); } for (const d of decks) if (Math.abs(x - d.x) < d.r && Math.abs(z - d.z) < d.r) y = Math.max(y, deckH(d, x, z)); return y; }
  const onBridge = (x, z) => bridges.some(b => deckAt(b, x, z));
  const isWater = (x, z) => land.height(x, z) < -0.35 && !onBridge(x, z);
  // keep riders between the bridge rails
  function clampBridge(x, z, r){
    for (const b of bridges){
      const d = deckAt(b, x, z); if (!d) continue;
      const lim = b.hw - 0.2 - r; if (Math.abs(d.w) <= lim) continue;
      const w = Math.sign(d.w) * lim; return { x: b.x + b.tx * d.u - b.tz * w, z: b.z + b.tz * d.u + b.tx * w, hit: true };
    }
    return { x, z, hit: false };
  }
  for (const r of roads){
    const m = roadMesh(land, r.path, r.half, (x, z) => land.onRiver(x, z, 1.7), r.style, r.style === 'asphalt' ? 0.08 : 0.06);
    scene.add(m);
  }

  // railway on its flattened strip, running into tunnels where the valley meets the mountains
  const tunnelCols = [], tunnelLamps = [];
  {
    // the track: steel rails with a head and a web, concrete sleepers on a raised bed of gravel
    const y0 = land.height(0, RAIL_Z), LEN = RAIL_END * 2 + 14;
    const railMat = new THREE.MeshStandardMaterial({ color: '#8a8682', metalness: 0.75, roughness: 0.35 });
    const rust = new THREE.MeshStandardMaterial({ color: '#6a5446', roughness: 0.85 });
    const sleeper = makeMat('#b9b4ab', 'concrete', { roughness: 0.95 });
    const bedMat = makeMat('#8f8a82', 'gravel', { roughness: 1 });
    const geosR = [], geosW = [], geosS = [], geosB = [];
    for (const dz of [-0.72, 0.72]){
      const head = new THREE.BoxGeometry(LEN, 0.07, 0.09); head.translate(0, y0 + 0.36, RAIL_Z + dz); geosR.push(head);
      const web = new THREE.BoxGeometry(LEN, 0.1, 0.035); web.translate(0, y0 + 0.28, RAIL_Z + dz); geosW.push(web);
      const foot = new THREE.BoxGeometry(LEN, 0.03, 0.15); foot.translate(0, y0 + 0.22, RAIL_Z + dz); geosW.push(foot);
    }
    for (let x = -LEN / 2; x <= LEN / 2; x += 0.85){ const g = new THREE.BoxGeometry(0.28, 0.12, 2.3); g.translate(x, y0 + 0.15, RAIL_Z); geosS.push(g); }
    // the bed: a low trapezoid of gravel, wider at the bottom
    { const sh = new THREE.Shape(); sh.moveTo(-2.3, -0.3); sh.lineTo(-1.55, 0.12); sh.lineTo(1.55, 0.12); sh.lineTo(2.3, -0.3); sh.lineTo(-2.3, -0.3);
      const g = new THREE.ExtrudeGeometry(sh, { depth: LEN, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(-LEN / 2, y0 + 0.02, RAIL_Z); projectUV(g, 2.2); geosB.push(g); }
    const meshes = [[geosR, railMat], [geosW, rust], [geosS, sleeper], [geosB, bedMat]].map(([gs, m]) => { const o = new THREE.Mesh(mergeGeometries(gs), m); o.receiveShadow = true; o.matrixAutoUpdate = false; o.updateMatrix(); scene.add(o); gs.forEach(g => g.dispose()); return o; });
    // stone portals at both ends: an arched opening with a keystone and cornice, wing walls into the hillside,
    // and a tunnel tube of the same arch that fades into the dark, with small lamps along its wall
    const portalStone = makeMat('#a39d92', 'stone', { roughness: 0.95 }), trim = makeMat('#8d877c', 'concrete', { roughness: 0.9 });
    const W = 2.25, HA = 3.1;                                                              // half width of the opening, springing height of the arch
    const archShape = (w, h, holeW) => { const sh = new THREE.Shape(); sh.moveTo(-w, 0); sh.lineTo(w, 0); sh.lineTo(w, h); sh.lineTo(-w, h); sh.lineTo(-w, 0);
      if (holeW){ const ho = new THREE.Path(); ho.moveTo(-holeW, 0); ho.lineTo(-holeW, HA); ho.absarc(0, HA, holeW, Math.PI, 0, true); ho.lineTo(holeW, 0); ho.lineTo(-holeW, 0); sh.holes.push(ho); } return sh; };
    const tunnelInside = new THREE.MeshBasicMaterial({ map: (() => {
      const c = document.createElement('canvas'), S = 256; c.width = S; c.height = Math.round(S * (HA + W) / (2 * W)); const x = c.getContext('2d'), H = c.height;
      const vx = S / 2, vy = H * 0.62, arch = (k, fill) => { const w = S / 2 * k, cx = vx + (S / 2 - vx) * k, by = vy + (H - vy) * k, sp = by - (HA / (HA + W)) * H * k;
        x.beginPath(); x.moveTo(cx - w, by); x.lineTo(cx - w, sp); x.arc(cx, sp, w, Math.PI, 0); x.lineTo(cx + w, by); x.closePath(); x.fillStyle = fill; x.fill(); };
      for (let i = 0; i <= 14; i++){ const k = 1 - i / 14.5, v = Math.round(70 * k ** 1.6); arch(k, `rgb(${v},${Math.round(v * 0.93)},${Math.round(v * 0.85)})`); }
      x.strokeStyle = 'rgba(160,150,140,0.5)'; x.lineWidth = 2;
      for (const r of [-0.32, 0.32]){ x.beginPath(); x.moveTo(vx + r * S, H); x.lineTo(vx + r * 4, vy + 2); x.stroke(); }    // the rails running in
      for (let i = 1; i < 6; i++){ const k = 1 - i / 6.5, w = S / 2 * k * 0.92, y = vy + (H - vy) * k - H * 0.33 * k; for (const sx of [-1, 1]){ x.fillStyle = `rgba(255,220,150,${0.9 * k + 0.2})`; x.fillRect(vx + sx * w - 2, y, 4 * k + 1, 3 * k + 1); } }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })(), fog: true });
    const lampMat = new THREE.MeshStandardMaterial({ color: '#fff2c8', emissive: '#ffd890', emissiveIntensity: 1.2 });
    for (const sx of [-1, 1]){
      const x = sx * (RAIL_END + 2), g = new THREE.Group(); g.position.set(x, y0, RAIL_Z); g.rotation.y = sx * Math.PI / 2; scene.add(g);
      const face = new THREE.ExtrudeGeometry(archShape(5.2, 7.4, W), { depth: 1.4, bevelEnabled: false }); projectUV(face, 1.6);
      const fm = new THREE.Mesh(face, portalStone); fm.position.z = -0.3; g.add(fm);
      const ring = new THREE.ExtrudeGeometry((() => { const sh = new THREE.Shape(); sh.absarc(0, HA, W + 0.45, 0, Math.PI, false); sh.lineTo(-W, HA); sh.absarc(0, HA, W, Math.PI, 0, true); sh.lineTo(W + 0.45, HA); return sh; })(), { depth: 0.25, bevelEnabled: false });
      projectUV(ring, 1); const rm = new THREE.Mesh(ring, trim); rm.position.z = -0.45; g.add(rm);                 // voussoir ring round the arch
      const key = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.9, 0.4), trim); key.position.set(0, HA + W + 0.25, -0.5); g.add(key);
      const cornice = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.4, 1.9), trim); cornice.position.set(0, 7.5, 0.4); g.add(cornice);
      for (const s of [-1, 1]){ const pil = new THREE.Mesh(new THREE.BoxGeometry(0.6, 7.4, 0.4), trim); pil.position.set(s * 4.9, 3.7, -0.45); g.add(pil);
        const wing = new THREE.Mesh(new THREE.BoxGeometry(0.9, 6.5, 7), portalStone); wing.position.set(s * 4.6, 1.05, -3.6); wing.rotation.y = -s * 0.35; g.add(wing); }
      // the inside: the ground cannot have a hole under it, so the tunnel is painted in the arch opening:
      // rings of arch receding into the dark, the rails running in, and a few lamps along the wall
      const hole = new THREE.ShapeGeometry((() => { const sh = new THREE.Shape(); sh.moveTo(-W, 0); sh.lineTo(-W, HA); sh.absarc(0, HA, W, Math.PI, 0, true); sh.lineTo(W, 0); sh.lineTo(-W, 0); return sh; })(), 16);
      { const p = hole.attributes.position, uv = hole.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + W) / (2 * W), p.getY(i) / (HA + W)); }
      const hm = new THREE.Mesh(hole, tunnelInside); hm.position.z = -0.31; hm.rotation.y = Math.PI; g.add(hm);
      fm.castShadow = false; tunnelCols.push({ x, z: RAIL_Z, hw: 5.6, hd: 1.2, c: 0, s: 1, br: 5.8, kind: 'tunnel' });
    }
    tunnelLamps.push(lampMat);
  }

  await step("before placing", 38);
  // ---------- placing buildings ----------
  const colliders = [];          // rotated rectangles {x, z, hw, hd, c, s, br}
  colliders.push(...tunnelCols);
  const solids = [];             // circles used only while placing, so nothing overlaps
  const chunks = new Map();      // "cx,cz" -> group
  const animated = [];
  const CH = 50;                 // 50 m pieces: the camera and the shadow pass skip much more of the village than with 100 m ones
  const chunkOf = (x, z) => { const k = Math.floor(x / CH) + ',' + Math.floor(z / CH); let g = chunks.get(k); if (!g){ g = new THREE.Group(); g.userData.cx = (Math.floor(x / CH) + 0.5) * CH; g.userData.cz = (Math.floor(z / CH) + 0.5) * CH; chunks.set(k, g); scene.add(g); } return g; };
  function footprint(kind, rot){ const f = FOOT[kind] || [1, 1, 0]; return { hw: f[0], hd: f[1], oz: f[2] || 0 }; }
  function groundOk(x, z, rad, tol){
    if (Math.max(Math.abs(x), Math.abs(z)) > LIMIT - rad - 2) return false;
    tol ??= Math.hypot(x, z) > 125 ? 1.8 : 0.6;                 // out in the rolling hills a house may stand on a gentle slope (its foundation shows)
    const hs = [[0, 0], [rad, 0], [-rad, 0], [0, rad], [0, -rad], [rad, rad], [-rad, -rad], [rad, -rad], [-rad, rad]].map(([a, b]) => meshH(x + a, z + b));
    return Math.min(...hs) > -0.15 && Math.max(...hs) - Math.min(...hs) < tol;
  }
  const free = (x, z, rad) => solids.every(s => Math.hypot(s.x - x, s.z - z) > s.r + rad);
  const benches = [];          // where riders can sit down and enjoy the view
  // ---------- painted shadows: soft dark patches laid on the ground under buildings, trees and props ----------
  // they cost one draw call for the whole map; only the players get a live shadow from the sun
  const blobTex = (round) => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    if (round){ const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, '#fff'); gr.addColorStop(0.55, '#bbb'); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }
    else { g.fillStyle = '#000'; g.fillRect(0, 0, 64, 64); g.filter = 'blur(5px)'; g.fillStyle = '#fff'; g.fillRect(7, 7, 50, 50); }   // the mask is read from brightness
    const t = new THREE.CanvasTexture(c); return t; };
  const paintMat = round => new THREE.MeshBasicMaterial({ color: '#1e1626', alphaMap: blobTex(round), transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const PAINT_MAT = { round: paintMat(true), box: paintMat(false) };
  const PAINT_SIZE = { sakura: [2.3, 2.3, 1], stoneLantern: [0.8, 0.8, 1], bench: [1.3, 0.7, 0], vendingMachine: [0.9, 0.75, 0], well: [1.2, 1.2, 1], torii: [2.6, 0.7, 0], bush: [1, 1, 1], rock: [1, 1, 1] };
  function buildPaint(list, round){
    if (!list.length) return null;
    const geos = [];
    for (const p of list){
      const g = new THREE.PlaneGeometry(1, 1, 3, 3); g.rotateX(-Math.PI / 2);
      const pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++){
        const lx = pos.getX(i) * p.w * 2, lz = pos.getZ(i) * p.d * 2;
        const x = p.x + lx * p.c + lz * p.s, z = p.z - lx * p.s + lz * p.c;
        pos.setXYZ(i, x, Math.max(meshH(x, z), p.y) + 0.07, z);
      }
      geos.push(g);
    }
    const m = new THREE.Mesh(mergeGeometries(geos, false), PAINT_MAT[round ? 'round' : 'box']); geos.forEach(g => g.dispose());
    m.name = 'painted-shadows'; m.renderOrder = 1; m.frustumCulled = false; m.matrixAutoUpdate = false; scene.add(m); return m;
  }
  const paintRound = [], paintBox = [];
  const BLOB_GEO = new THREE.PlaneGeometry(1, 1); BLOB_GEO.rotateX(-Math.PI / 2);
  const pools = [];          // where the stone lanterns stand: each gets a pool of warm light on the ground at night
  function place(kind, x, z, rot = 0, opts = {}){
    const m = kind === 'sakura' ? createGameTree() : V[kind]();
    const f = (({ hw, hd, oz }, k) => ({ hw: hw * k, hd: hd * k, oz: oz * k }))(footprint(kind), opts.scale || 1);
    let y = opts.y ?? Math.min(...[[0, 0], [f.hw, f.hd], [-f.hw, f.hd], [f.hw, -f.hd], [-f.hw, -f.hd]].map(([a, b]) => meshH(x + a * Math.cos(rot) + b * Math.sin(rot), z - a * Math.sin(rot) + b * Math.cos(rot))));
    // the new houses have a foundation: they sit level with the ground at the front door, and it shows where the land drops away
    if (opts.y === undefined && PLINTH.has(kind)){ const d = f.hd + f.oz; y = Math.max(y, meshH(x + Math.sin(rot) * d, z + Math.cos(rot) * d) - 0.06); }
    m.position.set(x, y, z); m.rotation.y = rot;
    if (opts.scale) m.scale.setScalar(opts.scale);
    chunkOf(x, z).add(m);
    if (kind === 'stoneLantern') pools.push([x, y, z, opts.scale || 1]);
    if (kind === 'streetlight'){ const px = x + Math.sin(rot) * 1.3, pz = z + Math.cos(rot) * 1.3; pools.push([px, meshH(px, pz) + 0.06, pz, 1.7]); }
    m.traverse(o => { if (o.name === 'smoke' || o.name === 'petals' || o.name === 'grillSmoke') animated.push({ node: o, owner: m }); });
    const c = Math.cos(rot), s = Math.sin(rot);
    if (!opts.noCollide){
      const cx = x + s * f.oz, cz = z + c * f.oz;
      colliders.push({ x: cx, z: cz, hw: f.hw, hd: f.hd, c, s, br: Math.hypot(f.hw, f.hd), kind });
    }
    if (kind === 'torii' || kind === 'entrance') for (const k of [-1, 1]){ const px = x + c * 1.9 * (opts.scale || 1) * k, pz = z - s * 1.9 * (opts.scale || 1) * k; colliders.push({ x: px, z: pz, hw: 0.3, hd: 0.3, c: 1, s: 0, br: 0.45, kind }); }
    solids.push({ x, z, r: Math.max(f.hw, f.hd) + (opts.gap ?? 0.8) });
    if (kind === 'bench') benches.push({ x, z, h: rot, y: y + 0.5 });
    if (!opts.noPaint){ const k = opts.scale || 1, ps = PAINT_SIZE[kind], round = ps ? ps[2] : 0, w = ps ? ps[0] * k : f.hw * 1.12 + 1.3, d = ps ? ps[1] * k : f.hd * 1.12 + 1.3, ox = ps ? 0.3 : 0.7, oz = ps ? 0.2 : 0.5;
      (round ? paintRound : paintBox).push({ x: x + s * f.oz + ox, z: z + c * f.oz + oz, y, w, d, c, s }); }
    return { m, x, z, rot, door: [x + s * (f.hd + f.oz + 1.1), z + c * (f.hd + f.oz + 1.1)], c, s, y };
  }
  // a spot beside a road: `side` +1 left / -1 right, `depth` = half depth of the thing, facing the road
  function roadside(road, s, side, depth, gap = 1.6){
    const p = along(road.path, s, 0, road.loop), off = side * (road.half + gap + depth);
    const x = p.x - p.tz * off, z = p.z + p.tx * off;
    return { x, z, rot: Math.atan2(p.tz * side, -p.tx * side) };   // front (+Z) points back at the road
  }
  const R = Object.fromEntries(roads.map(r => [r.name, r]));
  const sAt = (road, x, z) => { let b = 0, bd = 1e9; road.path.forEach(([px, pz], i) => { const d = (px - x) ** 2 + (pz - z) ** 2; if (d < bd){ bd = d; b = i; } }); return b; };
  function landmark(kind, road, x, z, side, extra = {}){
    const f = footprint(kind), sp = roadside(road, sAt(road, x, z) + (extra.ds || 0), side, f.hd + f.oz, extra.gap ?? 1.6);
    return place(kind, sp.x, sp.z, sp.rot, extra);
  }

  await step("before landmarks", 45);
  // ---------- landmarks and delivery spots ----------
  const postOffice = landmark('postOffice', R.main, 6, -22, 1);
  const shops = [
    { key: 'bento', ...landmark('shop', R.main, -5, 22, -1) },
    { key: 'ramen', ...landmark('shop', R.lane, 32, 10, 1) },
    { key: 'sake', ...landmark('shop', R.north, 42, -85, 1) },
    { key: 'teaset', ...landmark('shop', R.east, 60, 45, -1) },
    { key: 'sushi', ...landmark('sushiShop', R.ring, -120, 20, 1) },
    { key: 'takoyaki', ...landmark('takoyakiStand', R.main, 4, -40, 1) },
    { key: 'mochi', ...landmark('wagashiShop', R.lane, -55, 6, -1) },
    { key: 'yakitori', ...landmark('izakaya', R.ring, 95, -85, 1) },
  ];
  { const y = roadside(R.lane, sAt(R.lane, 32, 10) + 7, 1, 0.75); place('yatai', y.x, y.z, y.rot); }
  // two Sakura Mart general stores: food, drinks, cooking ingredients and clothes
  // search along the road from the wanted spot for flat, free ground (never on a hillside or the river bank)
  function flatSpot(kind, road, x, z, side){
    const f = footprint(kind), rad = Math.max(f.hw, f.hd), s0 = sAt(road, x, z);
    for (let k = 0; k < 40; k++){ const ds = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 4;
      for (const sd of [side, -side]){ const sp = roadside(road, s0 + ds, sd, f.hd + f.oz, 1.6);
        if (groundOk(sp.x, sp.z, rad + 0.5) && free(sp.x, sp.z, rad + 0.6) && !land.onRiver(sp.x, sp.z, rad + 3) && land.roadDist(sp.x, sp.z) > rad - 0.4) return place(kind, sp.x, sp.z, sp.rot); } }
    return landmark(kind, road, x, z, side);
  }
  const marts = [flatSpot('konbini', R.main, 10, 30, 1), flatSpot('konbini', R.ring, 60, -110, -1)];
  const shrine = landmark('shrine', R.lane, -82, 9, -1, { gap: 9 });
  { const t = roadside(R.lane, sAt(R.lane, -82, 9), -1, 0, 3.2); place('torii', t.x, t.z, t.rot, { noCollide: true, gap: 0.4 });
    for (const k of [-1, 1]){ const l = roadside(R.lane, sAt(R.lane, -82, 9) + k * 3.2, -1, 0, 6.5); place('stoneLantern', l.x, l.z, l.rot, { gap: 0.2 }); } }
  landmark('bathhouse', R.ring, 70, 95, 1);
  const farm = landmark('farmhouse', R.north, -60, -83, 1, { gap: 2.5 });
  { const w = roadside(R.north, sAt(R.north, -60, -83) + 9, 1, 0.85); place('well', w.x, w.z, w.rot); }
  const stationX = -26;
  place('station', stationX, RAIL_Z - 2.6 - 1.55, 0, { y: land.height(stationX, RAIL_Z - 4) });
  await step("before pagoda", 52);
  // ---------- pagoda grounds: a wide open summit inside a red fence, reached by the mountain road ----------
  const top = land.height(HILL.x, HILL.z);
  {
    const hp = R.hill.path, n = hp.length - 1;
    const ent = Math.atan2(hp[n][1] - HILL.z, hp[n][0] - HILL.x), ce = Math.cos(ent), se = Math.sin(ent);
    const P = (u, v) => [HILL.x + u * ce - v * se, HILL.z + u * se + v * ce];       // u: towards the entrance, v: sideways
    const face = (dx, dz) => Math.atan2(dx, dz);                                       // rotation that points a model's front along (dx, dz)
    const toEnt = face(ce, se);
    const PS = 1.8, PU = -4;                                                           // the pagoda's scale and where it stands
    // a round paved forecourt where the road ends, right outside the gate: park here and walk in
    const FC = [LEDGE.x, LEDGE.z];
    {
      const geo = new THREE.CircleGeometry(FCR, 40); geo.rotateX(-Math.PI / 2);
      const p = geo.attributes.position, uv = geo.attributes.uv;
      for (let i = 0; i < p.count; i++){ const x = p.getX(i) + FC[0], z = p.getZ(i) + FC[1]; p.setXYZ(i, x, meshH(x, z) + 0.07, z); uv.setXY(i, x / 8, z / 8); }
      geo.computeVertexNormals();
      const fc = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: asphaltTexture(), roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -3 }));
      fc.receiveShadow = true; scene.add(fc);
      solids.push({ x: FC[0], z: FC[1], r: FCR + 0.5 });
    }
    // raked gravel round the pagoda and stepping stones from the gate to its steps
    const gravel = new THREE.Mesh(new THREE.CircleGeometry(14.5, 56), new THREE.MeshStandardMaterial({ color: '#e4dac4', roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 }));
    gravel.rotation.x = -Math.PI / 2; gravel.position.set(...(([x, z]) => [x, top + 0.04, z])(P(PU, 0))); gravel.receiveShadow = true; scene.add(gravel);
    for (let u = PLAZA_R - 2.4, i = 0; u > PU + 5 * PS + 0.8; u -= 1.4, i++){ const [x, z] = P(u, i % 2 ? 0.4 : -0.4); place('steppingStone', x, z, i, { y: top, noCollide: true, gap: 0 }); }
    { const [x, z] = P(PU, 0), pg = place('pagoda', x, z, toEnt, { y: top, scale: PS, noCollide: true });
      const d = { x, z, c: pg.c, s: pg.s, sc: PS, y: top, r: 6 * PS }; decks.push(d);
      const wall = (lx, lz, hw, hd) => colliders.push({ x: x + (lx * d.c + lz * d.s) * PS, z: z + (-lx * d.s + lz * d.c) * PS, hw: hw * PS, hd: hd * PS, c: d.c, s: d.s, br: Math.hypot(hw, hd) * PS, kind: 'pagoda' });
      wall(0, 0, 2.55, 2.55);                                                                 // the tower itself
      wall(0, -5, 5, 0.12); wall(-5, 0, 0.12, 5); wall(5, 0, 0.12, 5);                      // platform edge, back and sides
      for (const k of [-1, 1]) wall(k * 3.15, 5, 1.85, 0.12);                               // front edge either side of the steps
    }
    // the gate: grand torii over the way in, rocks and bushes at its feet, kept off the road
    { const [x, z] = P(PLAZA_R - 0.5, 0); place('torii', x, z, toEnt, { y: top, scale: 2.05, noCollide: true, gap: 0.3 }); }
    for (const s of [-1, 1]) [[PLAZA_R + 0.2, 5.0, 'rock'], [PLAZA_R - 1.6, 5.6, 'rock'], [PLAZA_R - 0.4, 6.6, 'bush'], [PLAZA_R - 2.6, 4.6, 'bush'], [PLAZA_R - 3.4, 6.4, 'rock']].forEach(([u, v, k], i) => { const [x, z] = P(u, s * v); place(k, x, z, i + s, { y: top, gap: 0, noCollide: k === 'bush' }); });
    // stone lanterns: pairs along the path and at the pagoda's corners
    for (const u of [11, 15.5, 20, 24.5]) for (const v of [-4, 4]){ const [x, z] = P(u, v); place('stoneLantern', x, z, face(-v * se, v * ce) + Math.PI, { y: top, gap: 0.2 }); }
    const cr = 5 * PS + 1.6;
    for (const [u, v] of [[PU + cr, -cr], [PU + cr, cr], [PU - cr, -cr], [PU - cr, cr]]){ const [x, z] = P(u, v); place('stoneLantern', x, z, toEnt, { y: top, gap: 0.2, scale: 1.3 }); }
    // two wooden pavilions on the far side, facing the pagoda across the lawn
    for (const s of [-1, 1]){ const a = s * 2.1, [x, z] = P(Math.cos(a) * 21, Math.sin(a) * 21); place('pavilion', x, z, face(HILL.x - x, HILL.z - z), { y: top, gap: 1, scale: 1.25 }); }
    // benches round the summit edge, looking out over the valley (clear of the gate and the pavilions)
    for (const a of [0.95, 1.45, 2.75, 3.55, 4.4, 5.3]){ const rr = PLAZA_R - 1.9, [x, z] = P(Math.cos(a) * rr, Math.sin(a) * rr);
      if (free(x, z, 1.0)) place('bench', x, z, face(x - HILL.x, z - HILL.z), { y: top, gap: 0.2 }); }
    // cherry blossoms: flanking the pagoda and the path, and two rings all round inside the fence (the middle stays open lawn)
    for (const [u, v] of [[PU, -14], [PU, 14], [14, -8.5], [14, 8.5], [PU - 13, -9], [PU - 13, 9]]){ const [x, z] = P(u, v); if (free(x, z, 0.8)) place('sakura', x, z, u + v, { y: top, gap: 0.3, scale: 1.25 }); }
    for (const [rr, step] of [[PLAZA_R - 2.6, 3.3], [PLAZA_R - 6.4, 7.5]]) for (let a = 0; a < Math.PI * 2; a += step / rr){
      const aa = a + (rr % 2) * 0.2, sa = Math.atan2(Math.sin(aa), Math.cos(aa));
      if (Math.abs(sa) < 0.36) continue;                                               // keep the way in clear
      const [x, z] = P(Math.cos(aa) * rr, Math.sin(aa) * rr); if (free(x, z, 1.1)) place('sakura', x, z, aa * 7, { y: top, gap: 0.4, scale: 1.1 + (Math.sin(aa * 5) + 1) * 0.15 });
    }
    // rocks and bushes in small groups round the edge
    for (let a = 0.7, k = 0; a < Math.PI * 2 - 0.7; a += 0.5, k++){ const [x, z] = P(Math.cos(a) * (PLAZA_R - 1.2), Math.sin(a) * (PLAZA_R - 1.2)); if (!free(x, z, 0.8)) continue; place(k % 2 ? 'rock' : 'bush', x, z, a * 3, { y: top, gap: 0.1, noCollide: k % 2 === 0 }); }
    // and two at the edge of the forecourt where the mountain road ends, for the view back down the road
    { const ox = FC[0] - HILL.x, oz = FC[1] - HILL.z, oa = Math.atan2(oz, ox);
      for (const da of [-1.0, 1.0]){ const a = oa + da, x = FC[0] + Math.cos(a) * (FCR - 1.1), z = FC[1] + Math.sin(a) * (FCR - 1.1);
        if (land.roadDist(x, z) > 1.6) place('bench', x, z, face(Math.cos(a), Math.sin(a)), { y: meshH(x, z) + 0.05, gap: 0.2, noCollide: false }); } }
    solids.push({ x: HILL.x, z: HILL.z, r: PLAZA_R + 1.5 });
    // red Japanese fences: all round the edge of the summit (open at the gate) and both sides of the mountain road
    const red = new THREE.MeshStandardMaterial({ color: '#c8423c', roughness: 0.5 }), cap = new THREE.MeshStandardMaterial({ color: '#2a2522', roughness: 0.5 });
    const gR = [], gC = [];
    const fence = pts => {
      for (let i = 0; i < pts.length; i++){
        const [x, z, ry0] = pts[i], y = ry0 ?? meshH(x, z);
        const p = new THREE.BoxGeometry(0.18, 1.75, 0.18); p.translate(x, y + 0.275, z); gR.push(p);   // posts reach 0.6 m into the ground
        const c = new THREE.BoxGeometry(0.26, 0.1, 0.26); c.translate(x, y + 1.2, z); gC.push(c);
        if (i === 0) continue;
        const [px, pz, py0] = pts[i - 1], py = py0 ?? meshH(px, pz), len = Math.hypot(x - px, z - pz), h = Math.atan2(x - px, z - pz);
        const tilt = Math.atan2(y - py, len);
        for (const [ry, t, w] of [[0.3, 0.07, 0.07], [0.68, 0.09, 0.08], [1.02, 0.11, 0.16]]){ const b = new THREE.BoxGeometry(w, t, Math.hypot(len, y - py) + (ry > 1 ? 0.3 : 0)); b.rotateX(-tilt); b.rotateY(h); b.translate((x + px) / 2, (y + py) / 2 + ry, (z + pz) / 2); gR.push(b); }
        colliders.push({ x: (x + px) / 2, z: (z + pz) / 2, hw: 0.14, hd: len / 2 + 0.05, c: Math.cos(h), s: Math.sin(h), br: len / 2 + 0.2, kind: 'railing' });
      }
    };
    const off = R.hill.half + 0.35;
    // the road railings follow the road surface itself (not the steep bank beside it), so they run level and smooth
    for (const side of [-1, 1]){ const pts = []; for (let s = 7; s <= n - 2; s += 2.2){ const p = along(hp, s, side * off), c = along(hp, s, 0); if (Math.hypot(p.x - HILL.x, p.z - HILL.z) > PLAZA_R + 1.2 && Math.hypot(p.x - FC[0], p.z - FC[1]) > FCR + 0.4) pts.push([p.x, p.z, land.height(c.x, c.z)]); } fence(pts); }
    const gap = (R.hill.half + 0.6) / PLAZA_R, circ = [];
    for (let a = gap; a <= Math.PI * 2 - gap + 1e-6; a += (Math.PI * 2 - 2 * gap) / 90){ const [x, z] = P(Math.cos(a) * (PLAZA_R + 0.4), Math.sin(a) * (PLAZA_R + 0.4)); circ.push([x, z]); }
    fence(circ);
    const mr = new THREE.Mesh(mergeGeometries(gR), red), mc = new THREE.Mesh(mergeGeometries(gC), cap);
    for (const m of [mr, mc]){ m.castShadow = m.receiveShadow = true; scene.add(m); }
    // stone lanterns along the mountain road, outside its fences
    for (let s = 16; s < n - 5; s += 12) for (const side of [-1, 1]){
      const l = along(hp, s + side * 3, side * (off + 1.1)); const hs = [[0, 0], [0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]].map(([a, b]) => meshH(l.x + a, l.z + b));
      if (free(l.x, l.z, 0.5) && Math.hypot(l.x - HILL.x, l.z - HILL.z) > PLAZA_R + 1.5 && Math.max(...hs) - Math.min(...hs) < 0.45 && land.roadDist(l.x, l.z) > 1.0) place('stoneLantern', l.x, l.z, l.h + (side > 0 ? -Math.PI / 2 : Math.PI / 2), { gap: 0.2, y: Math.min(...hs) - 0.08 });
    }
    // the whole mountainside is covered in cherry blossoms
    const mr2 = rng(55);
    for (let i = 0, k = 0; i < 2500 && k < 100; i++){
      const a = mr2() * Math.PI * 2, d = PLAZA_R + 3 + mr2() * (HILL.r - PLAZA_R - 2), x = HILL.x + Math.cos(a) * d, z = HILL.z + Math.sin(a) * d;
      if (Math.max(Math.abs(x), Math.abs(z)) > LIMIT - 3 || land.roadDist(x, z) < 2.6 || !free(x, z, 1.2)) continue;
      place('sakura', x, z, a * 9, { y: meshH(x, z) - 0.25, gap: 0.6, scale: 1 + mr2() * 0.45 }); k++;
    }
  }

  // vending machines with a power-up ring on the road edge beside them
  const vending = [];
  for (const [road, x, z, side] of [[R.main, 2, -60, -1], [R.main, -2, 76, -1], [R.lane, -30, 1, 1], [R.lane, 75, 2, -1], [R.ring, 110, 40, 1], [R.ring, -95, -60, 1], [R.north, -20, -77, -1], [R.east, 50, 80, 1]]){
    const s = sAt(road, x, z), m = roadside(road, s, side, 0.45, 0.5);
    if (!free(m.x, m.z, 0.6) || land.roadDist(m.x, m.z) < 0.6) continue;                 // never on another road
    place('vendingMachine', m.x, m.z, m.rot, { gap: 0.4 });
    const ring = along(road.path, s, side * (road.half - 1.4), road.loop); vending.push([ring.x, ring.z]);
  }

  await step("before parks", 59);
  // ---------- the new places out on the bigger map: shops, parks, a playground, a sports ground, a garden ----------
  const big = {
    dealer: flatSpot('carDealer', R.outer, ...SITE.dealer.slice(0, 2), 1),
    thrift: flatSpot('thriftStore', R.outer, ...SITE.thrift.slice(0, 2), 1),
    armory: flatSpot('weaponShop', R.outer, ...SITE.armory.slice(0, 2), 1),
  };
  // display cars in the Sakura Motors showroom and on its forecourt
  { const b = big.dealer;
    if (b){ const c = Math.cos(b.rot), s = Math.sin(b.rot);
      for (const [k, lx, lz, r, col] of [['hatch', -5, -2.2, 0.6, '#d8423c'], ['sedan', 0.3, -2.2, 0.5, '#2f4a7a'], ['suv', 5.4, -2.2, 0.6, '#3b4a3f'], ['pickup', -11, 2, 0.25, '#e6e1d6'], ['coupe', 11, 2, -0.25, '#1f2428'], ['muscle', -11.2, -3.6, 0.25, '#f2c94c']]){
        const m = createVehicle(k, { body: '#e8504a', trim: '#3b2a22', box: '#f5efe2', carPaint: col }), x = b.x + lx * c + lz * s, z = b.z - lx * s + lz * c;
        m.position.set(x, Math.abs(lx) < 8 ? b.y + 0.2 : meshH(x, z), z); m.rotation.y = b.rot + r; chunkOf(x, z).add(m);
        colliders.push({ x, z, hw: 1.0, hd: 2.4, c: Math.cos(b.rot + r), s: Math.sin(b.rot + r), br: 2.6, kind: 'car' });
      } } }
  // two apartment blocks by the outer road (homes you can buy a flat in)
  const flats = [flatSpot('apartment', R.outer, 170, 110, 1), flatSpot('apartment', R.outer, -60, -185, 1)];
  // a flat patch of ground draped on the land (paths, courts, the playground mat)
  function pad(w, d, x, z, rot, mat, lift = 0.05){
    const g = new THREE.PlaneGeometry(w, d, Math.ceil(w / 3), Math.ceil(d / 3)); g.rotateX(-Math.PI / 2); g.rotateY(rot);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++){ const px = p.getX(i) + x, pz = p.getZ(i) + z; p.setXYZ(i, px, meshH(px, pz) + lift, pz); }
    g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; scene.add(m); return m;
  }
  const lines = (w, d, draw) => { const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * d / w); const g = c.getContext('2d'); draw(g, c.width, c.height); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const ok = (x, z, r) => free(x, z, r) && land.roadDist(x, z) > r + 0.6 && !land.onRiver(x, z, r + 2);
  const putIf = (kind, x, z, rot, opts = {}) => ok(x, z, Math.max(footprint(kind).hw, footprint(kind).hd)) ? place(kind, x, z, rot, opts) : null;
  const ringAt = (cx, cz, n, rr, fn) => { for (let i = 0; i < n; i++){ const a = i / n * Math.PI * 2; fn(cx + Math.cos(a) * rr, cz + Math.sin(a) * rr, a, i); } };
  const parkInfo = [];
  // the town park: a fountain in a paved circle, flower beds, benches facing the water, trees and lamps round it
  { const [x, z] = SITE.park;
    pad(19, 19, x, z, 0, new THREE.MeshStandardMaterial({ map: (() => { const t = lines(19, 19, (g, W) => { g.fillStyle = '#d8cdb6'; g.fillRect(0, 0, W, W); g.fillStyle = '#8fb36a'; g.beginPath(); g.arc(W / 2, W / 2, W * 0.36, 0, 7); g.fill(); g.fillStyle = '#d8cdb6'; g.beginPath(); g.arc(W / 2, W / 2, W * 0.17, 0, 7); g.fill(); for (let a = 0; a < 4; a++){ g.save(); g.translate(W / 2, W / 2); g.rotate(a * Math.PI / 2); g.fillRect(-W * 0.04, 0, W * 0.08, W / 2); g.restore(); } }); return t; })(), transparent: true, alphaTest: 0.5, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 }));
    place('fountain', x, z, 0, { gap: 1 });
    ringAt(x, z, 4, 5.2, (px, pz, a) => putIf('flowerBed', px + Math.cos(a + 0.78) * 0, pz, a + Math.PI / 2 + 0.78));
    ringAt(x, z, 8, 11, (px, pz, a, i) => { if (i % 2) putIf('bench', px, pz, Math.atan2(x - px, z - pz)); else putIf('streetlight', px, pz, Math.atan2(x - px, z - pz) + Math.PI); });
    ringAt(x, z, 10, 16, (px, pz, a) => { if (ok(px, pz, 1.2)) place('sakura', px, pz, a * 5, { scale: 1.1 }); });
    for (const k of [-1, 1]) putIf('picnicTable', x + k * 13, z + 13 * k * 0.3, k);
    parkInfo.push({ kind: 'park', x, z });
  }
  // the playground: a soft rubber mat with swings, a slide and a sandbox
  { const [x, z] = SITE.playground;
    pad(16, 11, x, z, 0, new THREE.MeshStandardMaterial({ color: '#d9734a', roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 }));
    putIf('swingSet', x - 4, z - 2, 0); putIf('slide', x + 4, z - 1, Math.PI / 2); putIf('sandbox', x, z + 3, 0.2);
    for (const k of [-1, 1]) putIf('bench', x + k * 6.5, z + 4.5, Math.PI);
    putIf('streetlight', x - 8.5, z + 6, Math.PI); putIf('streetlight', x + 8.5, z - 6, 0);
    ringAt(x, z, 7, 12, (px, pz, a) => { if (ok(px, pz, 1.2)) place('sakura', px, pz, a * 3); });
    parkInfo.push({ kind: 'playground', x, z });
  }
  // the sports ground: a football pitch with goals, and a basketball court beside it
  { const [x, z] = SITE.sports, PW = 30, PD = 18;
    pad(PW, PD, x, z, 0, new THREE.MeshStandardMaterial({ map: lines(PW, PD, (g, W, H) => { for (let i = 0; i < 10; i++){ g.fillStyle = i % 2 ? '#6fa84e' : '#78b456'; g.fillRect(i * W / 10, 0, W / 10, H); }
      g.strokeStyle = '#ffffff'; g.lineWidth = 4; g.strokeRect(8, 8, W - 16, H - 16); g.beginPath(); g.moveTo(W / 2, 8); g.lineTo(W / 2, H - 8); g.stroke(); g.beginPath(); g.arc(W / 2, H / 2, H * 0.17, 0, 7); g.stroke();
      for (const s of [0, 1]){ const x0 = s ? W - 8 - W * 0.12 : 8; g.strokeRect(x0, H * 0.25, W * 0.12, H * 0.5); } }), roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 }));
    for (const s of [-1, 1]) place('soccerGoal', x + s * (PW / 2 - 1.2), z, s > 0 ? -Math.PI / 2 : Math.PI / 2, { gap: 0.2, noPaint: true });
    const bx = x, bz = z + PD / 2 + 7.5;
    pad(14, 9, bx, bz, 0, new THREE.MeshStandardMaterial({ map: lines(14, 9, (g, W, H) => { g.fillStyle = '#4a6a8a'; g.fillRect(0, 0, W, H); g.fillStyle = '#c86a3a'; g.fillRect(14, 14, W - 28, H - 28);
      g.strokeStyle = '#fff'; g.lineWidth = 4; g.strokeRect(14, 14, W - 28, H - 28); g.beginPath(); g.moveTo(W / 2, 14); g.lineTo(W / 2, H - 14); g.stroke(); g.beginPath(); g.arc(W / 2, H / 2, H * 0.14, 0, 7); g.stroke(); }), roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 }));
    for (const s of [-1, 1]) place('basketHoop', bx + s * 6.2, bz, s > 0 ? -Math.PI / 2 : Math.PI / 2, { gap: 0.2 });
    for (let i = -2; i <= 2; i++) putIf('bench', x + i * 5, z - PD / 2 - 2.2, 0);
    for (const [px, pz] of [[x - PW / 2 - 2, z - PD / 2 - 2], [x + PW / 2 + 2, z - PD / 2 - 2], [x - PW / 2 - 2, z + PD / 2 + 2], [x + PW / 2 + 2, z + PD / 2 + 2]]) putIf('streetlight', px, pz, Math.atan2(x - px, z - pz));
    solids.push({ x, z, r: 19 }); solids.push({ x: bx, z: bz, r: 8 });
    parkInfo.push({ kind: 'sports', x, z, ball: [x, z], pitch: [PW, PD], court: [bx, bz] });
  }
  // a quiet garden: stone lanterns, rocks, flower beds and benches under the trees
  { const [x, z] = SITE.garden;
    pad(12, 12, x, z, 0.4, new THREE.MeshStandardMaterial({ color: '#e4dac4', roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 }));
    ringAt(x, z, 5, 3.2, (px, pz, a, i) => place(i % 2 ? 'rock' : 'bush', px, pz, a * 2, { gap: 0.1, scale: 1.2 + (i % 3) * 0.3, noCollide: i % 2 === 0 }));
    ringAt(x, z, 4, 7.5, (px, pz, a) => putIf('stoneLantern', px, pz, Math.atan2(x - px, z - pz), { gap: 0.2 }));
    ringAt(x, z, 4, 9, (px, pz, a) => putIf('bench', px + Math.cos(a + 0.4) * 0, pz, Math.atan2(x - px, z - pz)));
    ringAt(x, z, 9, 13, (px, pz, a) => { if (ok(px, pz, 1.2)) place('sakura', px, pz, a * 7, { scale: 1.15 }); });
    parkInfo.push({ kind: 'garden', x, z });
  }
  // streetlights along the asphalt roads, alternating sides (the lamps glow and light the road at night)
  for (const road of roads){
    if (road.style !== 'asphalt' || road.name === 'hill') continue;
    const n = road.path.length - 1;
    for (let s = 8, k = 0; s < n - 4; s += 27, k++){
      const side = k % 2 ? 1 : -1, sp = roadside(road, s, side, 0, 0.9);
      if (free(sp.x, sp.z, 0.5) && land.roadDist(sp.x, sp.z) > 0.6 && !onBridge(sp.x, sp.z) && !land.onRiver(sp.x, sp.z, 1.5) && Math.max(Math.abs(sp.x), Math.abs(sp.z)) < LIMIT - 2) place('streetlight', sp.x, sp.z, sp.rot, { gap: 0.3, noPaint: true });
    }
  }
  // boulders and stone clusters out in the hills
  { const br = rng(99);
    for (let i = 0, n = 0; i < 1500 && n < (low ? 55 : 120); i++){
      const a = br() * Math.PI * 2, d = 120 + br() * 112, x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (Math.max(Math.abs(x), Math.abs(z)) > LIMIT - 4 || land.roadDist(x, z) < 3 || land.onRiver(x, z, 3) || Math.abs(z - RAIL_Z) < 6 || !free(x, z, 1.6)) continue;
      const sc = 1.0 + br() * 2.4; place('rock', x, z, br() * 6, { y: meshH(x, z) - 0.25 * sc, scale: sc, gap: 0.4 }); n++;
      for (let k = 0, m = (br() * 3) | 0; k < m; k++){ const px = x + (br() - 0.5) * 5, pz = z + (br() - 0.5) * 5; if (free(px, pz, 0.6) && land.roadDist(px, pz) > 2) place('rock', px, pz, br() * 6, { y: meshH(px, pz) - 0.1, scale: 0.5 + br() * 0.5, gap: 0.1 }); }
    }
  }

  await step("before roadsides", 66);
  // ---------- fill the roadsides with homes, shops and trees ----------
  const rand = rng(7);
  const homes = [];
  for (const b of flats) if (b) homes.push({ x: b.door[0], z: b.door[1], h: b.rot, kind: 'apartment', bx: b.x, bz: b.z });
  const RESIDENTIAL = new Set(['house', 'houseModern', 'houseBrick', 'cottage', 'apartment', 'familyHouse']);
  for (const road of roads){
    if (road.name === 'hill') continue;
    const n = road.path.length - 1, step = 15 + (road.name === 'ring' ? 4 : 0);
    for (const side of [-1, 1]){
      for (let s = 6 + rand() * 4; s < n - 6; s += step + rand() * 5){
        // the old village keeps mostly wooden townhouses; out on the new roads every kind of home turns up
        const pick = rand(), out = road.name === 'outer' || road.name.startsWith('spoke');
        const kind0 = out ? (pick < 0.16 ? 'house' : pick < 0.32 ? 'houseModern' : pick < 0.46 ? 'houseBrick' : pick < 0.6 ? 'cottage' : pick < 0.7 ? 'apartment' : pick < 0.82 ? 'familyHouse' : pick < 0.88 ? 'shop' : 'sakura')
          : (pick < 0.38 ? 'house' : pick < 0.46 ? 'cottage' : pick < 0.53 ? 'houseModern' : pick < 0.6 ? 'familyHouse' : pick < 0.74 ? 'shop' : 'sakura');
        // a big house that does not fit the gap gives way to a smaller one
        let b = null, kind = kind0;
        for (const k of kind0 === 'apartment' || kind0 === 'familyHouse' ? [kind0, 'houseModern', 'cottage'] : [kind0]){
          const f = footprint(k), sp = roadside(road, s, side, f.hd + f.oz, k === 'sakura' ? 1.2 : 1.6), rad = Math.max(f.hw, f.hd);
          if (!groundOk(sp.x, sp.z, rad) || !free(sp.x, sp.z, rad + 0.6) || land.roadDist(sp.x, sp.z) < rad + 0.5 || land.onRiver(sp.x, sp.z, rad + 3)) continue;
          b = place(k, sp.x, sp.z, sp.rot); kind = k; break;
        }
        if (!b) continue;
        const sp = b;
        if (RESIDENTIAL.has(kind)) homes.push({ x: b.door[0], z: b.door[1], h: b.rot, kind, bx: b.x, bz: b.z });
      }
    }
  }
  // benches on the river banks, facing the water
  for (let i = 30, k = 0; i < RIVER.length && k < 7; i += 23){
    const [x0] = RIVER[i]; if (Math.abs(x0) > LIMIT - 12) continue;
    const c = along(RIVER, i, 0);
    spot: for (const side of k % 2 ? [-1, 1] : [1, -1]) for (const o of [2.4, 3.4, 4.6]){
      const p = along(RIVER, i, side * (RIVER_HALF + o));
      if (groundOk(p.x, p.z, 1.1) && free(p.x, p.z, 1.3) && land.roadDist(p.x, p.z) > 2.2 && !land.onRiver(p.x, p.z, 1.2)){ place('bench', p.x, p.z, Math.atan2(c.x - p.x, c.z - p.z), { gap: 0.4 }); k++; break spot; }
    }
  }
  // cherry trees along the river banks, around the hill and in the fields
  for (let i = 0; i < RIVER.length; i += 11){
    const [x, z] = RIVER[i]; if (Math.abs(x) > LIMIT - 6) continue;
    for (const side of [-1, 1]){ const p = along(RIVER, i, side * (RIVER_HALF + 5.5)); if (groundOk(p.x, p.z, 0.6) && free(p.x, p.z, 1.4) && land.roadDist(p.x, p.z) > 1.8) place('sakura', p.x, p.z, rand() * 6); }
  }
  for (let i = 0, n = 0; i < 4000 && n < (low ? 140 : 230); i++){
    const x = (rand() * 2 - 1) * (LIMIT - 6), z = (rand() * 2 - 1) * (LIMIT - 6);
    if (Math.abs(z - RAIL_Z) < 5 || !groundOk(x, z, 0.6) || land.roadDist(x, z) < 2.2 || land.onRiver(x, z, 4) || !free(x, z, 1.6)) continue;
    place('sakura', x, z, rand() * 6); n++;
  }
  // a band of trees beyond the edge, where the valley rises into the mountains
  for (let i = 0, n = 0; i < 900 && n < (low ? 55 : 110); i++){
    const a = rand() * Math.PI * 2, d = 232 + rand() * 30, x = Math.cos(a) * d * 1.1, z = Math.sin(a) * d * 1.1;
    if (land.onRiver(x, z, 5) || land.height(x, z) < 0) continue;
    const t = createGameTree(); t.position.set(x, land.height(x, z) - 0.2, z); t.rotation.y = a; t.scale.setScalar(1.2 + rand() * 0.6); chunkOf(x, z).add(t); n++;
  }

  // detach the moving bits, then merge each chunk
  for (const a of animated){ a.owner.updateMatrixWorld(true); const wp = new THREE.Group(); wp.matrix.copy(a.owner.matrixWorld); wp.matrixAutoUpdate = false; a.node.parent.remove(a.node); wp.add(a.node); scene.add(wp); a.wrap = wp; }
  // lantern light pools: one instanced, additive, painted glow (no real lights, so night costs nothing extra)
  const poolMat = new THREE.MeshBasicMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
      const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,200,120,0.95)'); gr.addColorStop(0.35, 'rgba(255,170,90,0.45)'); gr.addColorStop(1, 'rgba(255,150,70,0)');
      x.fillStyle = gr; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })(),
    transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2 });
  if (pools.length){
    const geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), im = new THREE.InstancedMesh(geo, poolMat, pools.length), mt = new THREE.Matrix4();
    pools.forEach(([x, y, z, k], i) => im.setMatrixAt(i, mt.makeScale(4.6 * k, 1, 4.6 * k).setPosition(x, y + 0.07, z)));
    im.name = 'lantern-pools'; im.visible = false; im.renderOrder = 2; scene.add(im); poolMat.userData.mesh = im;
  }
  const lampMaterials = new Set();
  await step("bake start", 73);
  { let k = 0; const all = [...chunks.values()]; for (const g of all){ for (const m of bake(g)) lampMaterials.add(m.material); if (++k % 6 === 0) await step("bake", 73 + 7 * k / all.length); } }
  await step("bake end", 80);
  tunnelLamps.forEach(m => lampMaterials.add(m));
  buildPaint(paintRound, true); buildPaint(paintBox, false);

  // =====================================================================
  //  NPCs
  // =====================================================================
  const npcs = [];
  function npc(kind, keep = ['tail', 'neck', 'bikeWheel', 'dogTail', 'peck', 'broom']){
    const m = P[kind](); m.name = 'npc-' + kind;
    for (const o of bake(m, keep)) lampMaterials.add(o.material);
    m.traverse(o => { if (o.isMesh){ o.castShadow = false; o.receiveShadow = true; } });
    const root = new THREE.Group(); root.add(m); scene.add(root);
    if (kind !== 'train'){ const big = ['deer', 'cyclist', 'keiTruck', 'train'].includes(kind), small = ['cat', 'chicken', 'crow', 'dog'].includes(kind);
      const r = kind === 'keiTruck' ? 1.6 : big ? 1 : small ? 0.4 : 0.55, b = new THREE.Mesh(BLOB_GEO, PAINT_MAT.round); b.scale.set(r * 2, 1, (kind === 'keiTruck' || kind === 'train' ? 2.2 : 1) * r * 2); b.position.y = 0.06; b.renderOrder = 1; root.add(b); }
    return root;
  }
  // walkers on the road edges, back and forth along a stretch of road
  const walk = (kind, road, s0, s1, side, speed, phase) => npcs.push({ kind, root: npc(kind), road, s0, s1, off: side * (road.name === 'hill' ? road.half - 0.7 : road.half + 0.9), speed, phase, type: 'walk', r: 0.45 });
  const ride = (road, s0, s1, side, phase) => npcs.push({ kind: 'cyclist', root: npc('cyclist'), road, s0, s1, off: side * (road.half - 0.8), speed: 4.2, phase, type: 'walk', r: 0.7, bike: true });
  const L = r => r.path.length - 1;
  walk('villager', R.main, 20, 70, 1, 1.2, 0); walk('elder', R.main, 90, 120, -1, 0.7, 3); walk('student', R.main, 130, 180, 1, 1.4, 1);
  walk('villager', R.lane, 30, 80, -1, 1.1, 2); walk('student', R.lane, 100, 150, 1, 1.3, 7); walk('elder', R.lane, 160, 190, -1, 0.6, 5);
  walk('shopkeeper', R.north, 40, 90, 1, 1.0, 4); walk('villager', R.east, 10, 60, 1, 1.1, 8); walk('student', R.hill, 10, L(R.hill) - 10, 1, 1.0, 6);
  if (!low){ walk('elder', R.north, 100, 140, -1, 0.7, 2); walk('villager', R.ring, 100, 160, -1, 1.0, 1); walk('villager', R.ring, 400, 460, 1, 1.1, 3); walk('student', R.main, 60, 110, -1, 1.3, 9); }
  ride(R.lane, 5, L(R.lane) - 5, 1, 0); ride(R.north, 5, L(R.north) - 5, -1, 11); ride(R.east, 5, L(R.east) - 5, 1, 5);
  if (!low) ride(R.main, 5, L(R.main) - 5, -1, 3);
  const stay = (kind, x, z, h) => npcs.push({ kind, root: npc(kind), x, z, h, type: 'stay', r: 0.45 });
  for (const s of shops){ const k = 2.7; stay('shopkeeper', s.door[0] + s.c * k, s.door[1] - s.s * k, s.rot); }
  stay('monk', shrine.door[0] + 1.2, shrine.door[1], shrine.rot); stay('sweeper', shrine.door[0] - 2, shrine.door[1] + 1.5, 2.4);
  stay('shopkeeper', postOffice.door[0] + postOffice.c * 3.2, postOffice.door[1] - postOffice.s * 3.2, postOffice.rot);
  stay('monk', HILL.x + 12, HILL.z - 12, Math.PI / 4); stay('elder', stationX + 3, RAIL_Z - 2.2, 0);
  const roam = (kind, x, z, rad, speed, phase) => npcs.push({ kind, root: npc(kind), x, z, rad, speed, phase, type: 'roam', r: kind === 'deer' ? 0.5 : 0.3 });
  const near = (b, dx, dz) => [b.door[0] + dx, b.door[1] + dz];
  roam('deer', ...near(shrine, 6, 3), 4, 0.12, 0); roam('deer', ...near(shrine, -6, 4), 3, 0.1, 2);
  roam('deer', HILL.x - 17, HILL.z + 14, 3, 0.08, 1);
  roam('dog', ...near(farm, 3, 2), 2.5, 0.35, 1);
  roam('chicken', ...near(farm, -3, 1), 1.2, 0.3, 0); roam('chicken', ...near(farm, -4, 2.5), 1.5, 0.25, 2); roam('chicken', ...near(farm, -1.5, 3), 1, 0.35, 4);
  homes.slice(0, low ? 3 : 6).forEach((h, i) => roam('cat', h.x + 1.2, h.z, 0.6, 0.05, i));
  roam('crow', ...near(postOffice, 3, 0), 1, 0.08, 0); roam('crow', HILL.x + 15, HILL.z + 6, 1.5, 0.06, 1);
  // kei trucks loop the ring road, keeping to the left; the train runs along the north line
  const trucks = (low ? [0, 0.5] : [0, 0.33, 0.66]).map(p => ({ kind: 'keiTruck', root: npc('keiTruck'), p, type: 'truck' }));
  const train = { root: npc('train'), x: -300 };
  const ease = k => k * k * (3 - 2 * k);
  function trainX(T){
    const c = T % 90;
    if (c < 28) return -230 + (230 + stationX) * ease(c / 28);      // pulls in and stops at the station
    if (c < 40) return stationX;
    if (c < 66) return stationX + 260 * (((c - 40) / 26) ** 2);     // pulls away to the east
    return -300;
  }

  const ringLen = L(R.ring);
  const Q = { npc: low ? 60 : 115, cf: low ? 140 : 260 };   // draw distances (the graphics setting changes them)
  const setQuality = q => Object.assign(Q, q);
  function update(T, dt, cam){
    const far = Q.npc;
    for (const n of npcs){
      let x, z, h, moving = false;
      if (n.type === 'walk'){
        const span = n.s1 - n.s0, s = (T * n.speed + n.phase * 7) % (2 * span), fwd = s < span;
        const p = along(n.road.path, n.s0 + (fwd ? s : 2 * span - s), n.off, n.road.loop);
        x = p.x; z = p.z; h = p.h + (fwd ? 0 : Math.PI); moving = true;
      } else if (n.type === 'roam'){
        const a = T * n.speed + n.phase; x = n.x + Math.cos(a) * n.rad; z = n.z + Math.sin(a) * n.rad; h = Math.atan2(-Math.sin(a), Math.cos(a)); moving = n.speed > 0.1;
      } else { x = n.x; z = n.z; h = n.h; }
      n.px = x; n.pz = z;
      const vis = Math.hypot(x - cam.x, z - cam.z) < far;
      n.root.visible = vis;
      if (!vis) continue;
      n.root.position.set(x, surfaceY(x, z) + (moving && !n.bike ? Math.abs(Math.sin(T * 7 + n.phase)) * 0.05 : 0), z); n.root.rotation.y = h;
      animateNpc(n.root, T + (n.phase || 0));
    }
    for (const t of trucks){
      const p = along(R.ring.path, T * 8.5 + t.p * ringLen, 1.6, true); t.px = p.x; t.pz = p.z; t.h = p.h;
      t.root.position.set(p.x, surfaceY(p.x, p.z), p.z); t.root.rotation.y = p.h; t.root.visible = Math.hypot(p.x - cam.x, p.z - cam.z) < far + 30;
      if (t.root.visible) animateNpc(t.root, T);
    }
    train.x = trainX(T); train.root.position.set(train.x, land.height(train.x, RAIL_Z) + 0.4, RAIL_Z); train.root.rotation.y = Math.PI / 2; train.root.visible = Math.abs(train.x) < RAIL_END + 16;
    for (const a of animated){ animateVillage(a.wrap, T); animateFood(a.wrap, T); }
    water.userData.flow(T);
    const cf = Q.cf;
    for (const g of chunks.values()) g.visible = Math.hypot(g.userData.cx - cam.x, g.userData.cz - cam.z) < cf;
  }

  // push a circle (x, z, radius r) out of buildings; returns where it ends up and the wall direction
  function collide(x, z, r){
    let hit = false, nx = 0, nz = 0;
    for (const k of colliders){
      const dx = x - k.x, dz = z - k.z;
      if (dx * dx + dz * dz > (k.br + r) ** 2) continue;
      const lx = dx * k.c - dz * k.s, lz = dx * k.s + dz * k.c;           // into the building's own frame
      const ox = k.hw + r - Math.abs(lx), oz = k.hd + r - Math.abs(lz);
      if (ox <= 0 || oz <= 0) continue;
      hit = true;
      let ax = 0, az = 0, px = lx, pz = lz;
      if (ox < oz){ ax = Math.sign(lx) || 1; px += ax * ox; } else { az = Math.sign(lz) || 1; pz += az * oz; }
      x = k.x + px * k.c + pz * k.s; z = k.z - px * k.s + pz * k.c;
      nx = ax * k.c + az * k.s; nz = -ax * k.s + az * k.c;
    }
    return { x, z, hit, nx, nz };
  }
  // moving things that can hit a rider: returns null or {dmg, px, pz, by}
  function hazard(x, z, r){
    for (const t of trucks){
      if (t.px === undefined) continue;
      const fx = Math.sin(t.h), fz = Math.cos(t.h);
      const al = (x - t.px) * fx + (z - t.pz) * fz, side = -(x - t.px) * fz + (z - t.pz) * fx;
      if (Math.abs(al) < 1.75 + r && Math.abs(side) < 0.75 + r){ const s = Math.sign(side) || 1; return { dmg: 22, px: -fz * s * 2.2 + fx * 1.2, pz: fx * s * 2.2 + fz * 1.2, by: 'a kei truck' }; }
    }
    if (Math.abs(z - RAIL_Z) < 1.45 + r && Math.abs(x - train.x) < 13.4 + r){ const s = z > RAIL_Z ? 1 : -1; return { dmg: 40, px: 0, pz: s * 3.2, by: 'the train' }; }
    for (const n of npcs){
      if (n.px === undefined || n.kind === 'crow') continue;
      const d = Math.hypot(x - n.px, z - n.pz);
      if (d < n.r + r && d > 0.001) return { dmg: 6, px: (x - n.px) / d * 1.0, pz: (z - n.pz) / d * 1.0, by: 'a villager', soft: true };
    }
    return null;
  }
  function setSeason(s){ setTreeSeason(s); inner.userData.setSeason(s); outer.userData.setSeason(s); }

  const spawn = along(R.main.path, sAt(R.main, postOffice.x, postOffice.z) + 6, -1.4);
  // nothing in the world casts a live shadow any more: the painted patches stand in for it
  scene.traverse(o => { if (o.isMesh || o.isInstancedMesh) o.castShadow = false; });
  land.doneBuilding();
  return {
    big: Object.fromEntries(Object.entries(big).map(([k, b]) => [k, { x: b.door[0], z: b.door[1], h: b.rot, bx: b.x, bz: b.z }])), parks: parkInfo,
    marts: marts.map(b => ({ x: b.door[0], z: b.door[1], h: b.rot, bx: b.x, bz: b.z })),
    paintBlob: (w, d) => { const b = new THREE.Mesh(BLOB_GEO, PAINT_MAT.round); b.scale.set(w * 2, 1, d * 2); b.position.y = 0.06; b.renderOrder = 1; b.name = 'player-blob'; return b; },
    addCollider(k){ colliders.push(k); return k; }, removeCollider(k){ const i = colliders.indexOf(k); if (i >= 0) colliders.splice(i, 1); },
    update, setQuality, collide, hazard, surfaceY, isWater, onBridge, clampBridge, setSeason,
    shops: shops.map(s => ({ key: s.key, x: s.door[0], z: s.door[1], h: s.rot })), homes, vending,
    spawn: { x: spawn.x, z: spawn.z, h: spawn.h }, roads, river: RIVER, riverHalf: RIVER_HALF, hill: HILL, railZ: RAIL_Z,
    lampMaterials: [...lampMaterials], lanternGlow: poolMat, benches, npcs, trucks, train, colliders, bridges, land, chunks,
  };
}
