// Petal Post — land, water and seasons: hills and mountains, a flowing river cut into the ground,
// curvy roads that follow the land, cherry trees for all four seasons, customers and the parcel you carry.
// The land helpers (makeLand, roadMesh, riverMesh) are shared with the game so it matches this preview.
import * as THREE from 'three';
import { makeMat, boxGeo, cylGeo, sphereGeo } from './style.js';
import { createBridge, createPagoda, createTorii, createStoneLantern, createHouse, createShop } from './village.js';
import { createVillager, createElder, createStudent } from './npcs.js';

export const TITLE = 'River, mountains, seasons and customers';
export const LEGEND = 'A slice of the new village: the river runs in a sunken bed under the red bridge, a curvy road winds up the hill to a pagoda on top, snowy mountains behind. Along the river: cherry trees in spring, summer, autumn and winter. By the houses: customers waiting with a parcel sign, and the rider on foot carrying a wrapped parcel (four parcel colours, one per shop).';
export const VIEW = { target: [-4, 3, -4], home: [38, 30, 44] };
export const OPTIONS = {};
export const DEFAULTS = {};
export const NO_GROUND = true;

const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

// ---------- paths ----------
// A smooth curve through [x, z] points, sampled every `step` metres.
export function samplePath(points, step = 1, closed = false){
  const c = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z)), closed, 'centripetal');
  return c.getSpacedPoints(Math.max(2, Math.ceil(c.getLength() / step))).map(p => [p.x, p.z]);
}
// Nearest point on a sampled path: distance, segment index and fraction along it.
export function nearest(path, x, z){
  let best = 1e9, bi = 0, bt = 0;
  for (let i = 0; i < path.length - 1; i++){
    const [ax, az] = path[i], [bx, bz] = path[i + 1], dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    const px = ax + dx * t - x, pz = az + dz * t - z, d = px * px + pz * pz;
    if (d < best){ best = d; bi = i; bt = t; }
  }
  return { d: Math.sqrt(best), i: bi, t: bt };
}
// Coarse grid of path segments so the game can ask "how far to the nearest road" quickly.
function segGrid(paths, cell = 8){
  const g = new Map();
  paths.forEach((p, pi) => { for (let i = 0; i < p.path.length - 1; i++){
    const [ax, az] = p.path[i], [bx, bz] = p.path[i + 1], r = p.reach;
    for (let gx = Math.floor((Math.min(ax, bx) - r) / cell); gx <= Math.floor((Math.max(ax, bx) + r) / cell); gx++)
      for (let gz = Math.floor((Math.min(az, bz) - r) / cell); gz <= Math.floor((Math.max(az, bz) + r) / cell); gz++){
        const k = gx * 4096 + gz; let a = g.get(k); if (!a) g.set(k, a = []); a.push(pi, i);
      }
  } });
  return (x, z, pi) => {
    const a = g.get(Math.floor(x / cell) * 4096 + Math.floor(z / cell)); let best = 1e9, bi = -1, bt = 0;
    if (a) for (let k = 0; k < a.length; k += 2){ if (a[k] !== pi) continue;
      const path = paths[pi].path, i = a[k + 1], [ax, az] = path[i], [bx, bz] = path[i + 1], dx = bx - ax, dz = bz - az;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      const px = ax + dx * t - x, pz = az + dz * t - z, d = px * px + pz * pz;
      if (d < best){ best = d; bi = i; bt = t; }
    }
    return { d: Math.sqrt(best), i: bi, t: bt };
  };
}

// ---------- the land ----------
// hills: { x, z, h, top, r } flat-topped hill (plateau radius `top`, foot radius `r`)
// peaks: { x, z, h, r } rough mountains (snow above `snow` metres)
// river: { path, half } water half-width; roads: [{ path, half }]
export const WATER_Y = -0.75, BED_Y = -1.5;
export function makeLand({ hills = [], peaks = [], river = null, roads = [], snow = 17, rim = 0, rolls = null }){
  const noise = (x, z) => Math.sin(x * 0.21 + Math.sin(z * 0.13) * 2) * Math.cos(z * 0.17 + Math.sin(x * 0.09) * 2);
  function base(x, z){
    let h = 0;
    for (const p of hills){ const r = Math.hypot(x - p.x, z - p.z); h = Math.max(h, p.h * (1 - smooth(p.top, p.r, r))); }
    for (const p of peaks){ const r = Math.hypot(x - p.x, z - p.z); if (r < p.r){ const k = 1 - r / p.r; h = Math.max(h, p.h * k ** 1.4 + noise(x, z) * 2.2 * k * (p.h / 25)); } }
    if (rim){ const e = Math.max(Math.abs(x), Math.abs(z)); if (e > rim) h = Math.max(h, smooth(rim, rim + 40, e) * (10 + noise(x, z) * 3)); }
    // rolling ground: long low swells in the valley, real hills and hollows out past the village ring,
    // with flat places kept for parks and big shops
    if (rolls){
      let f = 1; for (const s of rolls.flats) f = Math.min(f, smooth(s.r, s.r + 16, Math.hypot(x - s.x, z - s.z)));
      if (f > 0){
        const R = Math.hypot(x, z), k = smooth(rolls.from, rolls.to, R);
        const n2 = Math.sin(x * 0.043 + Math.sin(z * 0.031) * 1.7) * Math.cos(z * 0.047 + Math.sin(x * 0.029) * 1.6);
        const n3 = Math.sin(x * 0.017 + 1.3) * Math.cos(z * 0.021 - 0.7);
        const swell = rolls.inner * (0.5 + 0.5 * n3) * (1 - k), hills = k * rolls.amp * (0.5 + 0.5 * n2) ** 1.3 + k * 0.35 * (noise(x * 2.3, z * 2.3) + 1);
        h = Math.max(h, f * (swell + hills));
      }
    }
    return h;
  }
  const paths = [...roads.map(r => ({ path: r.path, reach: r.half + (r.level ? 10 : 6) })), ...(river ? [{ path: river.path, reach: river.half + 9 }] : [])];
  const near = segGrid(paths);
  const roadH = roads.map(r => r.path.map(([x, z]) => base(x, z)));
  // while the world is being built the same points are asked for many times (mesh, normals, colours, placing):
  // remember them then, and stop remembering once the build is done (see land.doneBuilding)
  let memo = new Map();
  function height(x, z){
    if (memo){ const xi = Math.round(x * 64), zi = Math.round(z * 64); if (Math.abs(x * 64 - xi) < 1e-6 && Math.abs(z * 64 - zi) < 1e-6){ const k = (xi + 65536) * 131072 + zi + 65536, v = memo.get(k); if (v !== undefined) return v; const h = rawHeight(x, z); memo.set(k, h); return h; } }
    return rawHeight(x, z);
  }
  function rawHeight(x, z){
    let h = base(x, z);
    roads.forEach((r, ri) => {
      const n = near(x, z, ri); if (n.i < 0) return;
      // a road can be held dead level (a railway cutting): then the banks either side are wider and gentler
      const lv = r.level ? r.level(x, z) : null, c = lv ?? lerp(roadH[ri][n.i], roadH[ri][n.i + 1], n.t);
      h = lerp(c, h, smooth(r.half, r.half + (lv !== null ? 7 : 3), n.d));
    });
    if (river){ const n = near(x, z, roads.length); if (n.i >= 0) h = lerp(BED_Y, h, smooth(river.half - 1.2, river.half + 1.6, n.d)); }
    return h;
  }
  const onRiver = (x, z, pad = 0) => { if (!river) return false; const n = near(x, z, roads.length); return n.i >= 0 && n.d < river.half + pad; };
  const roadDist = (x, z) => { let d = 1e9; roads.forEach((r, ri) => { const n = near(x, z, ri); if (n.i >= 0) d = Math.min(d, n.d - r.half); }); return d; };
  return { height, base, onRiver, roadDist, snow, doneBuilding(){ memo = null; } };
}

// Ground mesh coloured by height and slope, recoloured per season.
const GRASS = { spring: '#a8c97f', summer: '#8fbf62', autumn: '#c4b86a', winter: '#eef2f4' };
export function landMesh(land, { size = 200, cx = 0, cz = 0, seg = 160, season = 'spring', smoothNormals = 0 } = {}){
  const geo = new THREE.PlaneGeometry(size, size, seg, seg); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++){ const x = pos.getX(i) + cx, z = pos.getZ(i) + cz; pos.setXYZ(i, x, land.height(x, z), z); }
  geo.computeVertexNormals();
  if (smoothNormals){ const nor = geo.attributes.normal, e = smoothNormals, v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++){ const x = pos.getX(i), z = pos.getZ(i);
      v.set(land.height(x - e, z) - land.height(x + e, z), 2 * e, land.height(x, z - e) - land.height(x, z + e)).normalize(); nor.setXYZ(i, v.x, v.y, v.z); } }
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(pos.count * 3), 3));
  geo.setAttribute('gw', new THREE.BufferAttribute(new Float32Array(pos.count), 1));
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: false });
  grassShader(mat);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'land'; mesh.receiveShadow = true;
  mesh.userData.setSeason = s => paintLand(mesh, land, s);
  paintLand(mesh, land, season);
  return mesh;
}
function paintLand(mesh, land, season){
  const geo = mesh.geometry, pos = geo.attributes.position, nor = geo.attributes.normal, col = geo.attributes.color;
  const gw = geo.attributes.gw;
  GRASS_TINT.value.set(TINT[season]);
  const grass = new THREE.Color(GRASS[season]), dark = new THREE.Color(season === 'winter' ? '#d9e2e8' : '#7fa860'), rock = new THREE.Color('#9a948a'),
    snowC = new THREE.Color('#f7f9fb'), sand = new THREE.Color('#cdbb94'), mud = new THREE.Color('#8a7a62'), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++){
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), steep = 1 - nor.getY(i);
    const v = (Math.sin(x * 0.7) * Math.cos(z * 0.6) + Math.sin(x * 0.23 + z * 0.31)) * 0.25 + 0.5;
    c.copy(grass).lerp(dark, v * 0.5);
    let w = season === 'winter' ? 0 : 1;
    if (y < -0.2) c.lerp(y < WATER_Y + 0.1 ? mud : sand, smooth(-0.2, -0.6, y));
    c.lerp(rock, smooth(0.35, 0.6, steep) * smooth(28, 34, y));   // bare rock only up on the tall far peaks
    if (y > land.snow - 3) c.lerp(snowC, smooth(land.snow - 3, land.snow + 2, y + v * 3));
    w *= (1 - smooth(-0.2, -0.6, y)) * (1 - smooth(0.35, 0.6, steep) * smooth(28, 34, y)) * (y > land.snow - 3 ? 1 - smooth(land.snow - 3, land.snow + 2, y + v * 3) : 1);
    gw.setX(i, w);
    col.setXYZ(i, c.r, c.g, c.b);
  }
  col.needsUpdate = true; if (gw) gw.needsUpdate = true;
}
// the photo grass texture (from the user's reference), tiled in world space at two scales so it doesn't repeat visibly;
// it covers the grassy ground, while sand, rock and snow keep their painted colours
const TINT = { spring: '#ffffff', summer: '#f2ffe6', autumn: '#e8d27a', winter: '#ffffff' };
const GRASS_TINT = { value: new THREE.Color('#ffffff') };
let grassTex;
function grassShader(mat){
  grassTex ||= (() => { const t = new THREE.TextureLoader().load(new URL('../textures/grass.jpg', import.meta.url).href); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
  mat.onBeforeCompile = sh => {
    sh.uniforms.grassMap = { value: grassTex }; sh.uniforms.grassTint = GRASS_TINT;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float gw; varying float vGw; varying vec2 vXZ;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGw = gw; vXZ = (modelMatrix * vec4(position, 1.0)).xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D grassMap; uniform vec3 grassTint; varying float vGw; varying vec2 vXZ;')
      .replace('#include <color_fragment>', '#include <color_fragment>\nvec3 gA = texture2D(grassMap, vXZ / 6.0).rgb, gB = texture2D(grassMap, vXZ / 19.0 + 0.37).rgb;\nvec3 gAvg = texture2D(grassMap, vec2(0.5), 20.0).rgb;\nvec3 gT = mix(mix(gA, gB, 0.4), gAvg, smoothstep(40.0, 160.0, length(vViewPosition)));\ndiffuseColor.rgb = mix(diffuseColor.rgb, gT * grassTint * 1.12, vGw);');
  };
}

// ---------- roads ----------
function canvasTex(draw, w = 256, h = 256){
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
let gravelTex;
function gravel(){
  return gravelTex ||= canvasTex((g, w, h) => {
    let s = 91; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    g.fillStyle = '#e6d3b0'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++){ const v = 170 + r() * 70 | 0; g.fillStyle = `rgba(${v},${v - 14},${v - 34},0.5)`; g.fillRect(r() * w, r() * h, 2 + r() * 2, 2 + r() * 2); }
    for (const x of [0, w - 18]){ const gr = g.createLinearGradient(x, 0, x + 18, 0); gr.addColorStop(x ? 0 : 1, 'rgba(110,90,60,0)'); gr.addColorStop(x ? 1 : 0, 'rgba(110,90,60,0.45)'); g.fillStyle = gr; g.fillRect(x, 0, 18, h); }
    g.fillStyle = 'rgba(255,248,230,0.85)'; g.fillRect(w / 2 - 3, 20, 6, h * 0.45);   // centre dash
  });
}
let asphaltTex;
function asphalt(){
  return asphaltTex ||= canvasTex((g, w, h) => {
    let s = 33; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    g.fillStyle = '#6b6e73'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5000; i++){ const v = 80 + r() * 70 | 0; g.fillStyle = `rgba(${v},${v},${v + 4},0.45)`; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
    for (let i = 0; i < 6; i++){ g.strokeStyle = 'rgba(40,40,44,0.25)'; g.lineWidth = 1; g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y); for (let k = 0; k < 6; k++){ x += (r() - 0.5) * 30; y += r() * 20; g.lineTo(x, y); } g.stroke(); }
    g.fillStyle = 'rgba(250,248,240,0.92)'; g.fillRect(8, 0, 6, h); g.fillRect(w - 14, 0, 6, h);     // edge lines
    g.fillStyle = 'rgba(245,200,70,0.95)'; g.fillRect(w / 2 - 4, 0, 8, h * 0.5);                     // dashed centre line
  });
}
const roadMats = {};
// A ribbon that follows the land; `skip(x, z)` leaves gaps (for the bridge). style: 'gravel' lane or 'asphalt' road.
export function roadMesh(land, path, half, skip = () => false, style = 'gravel', lift = 0.06){
  const P = [], N = [], U = [], I = []; let along = 0;
  for (let i = 0; i < path.length; i++){
    const [x, z] = path[i], [ax, az] = path[Math.max(0, i - 1)], [bx, bz] = path[Math.min(path.length - 1, i + 1)];
    let tx = bx - ax, tz = bz - az; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
    if (i) along += Math.hypot(x - path[i - 1][0], z - path[i - 1][1]);
    const y = land.height(x, z) + lift;
    for (const s of [-1, 1]){ P.push(x - tz * half * s, y, z + tx * half * s); N.push(0, 1, 0); U.push(s < 0 ? 0 : 1, along / 6); }
    if (i && !skip(x, z) && !skip(...path[i - 1])){ const a = (i - 1) * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.setIndex(I);
  const m = new THREE.Mesh(geo, style === 'asphalt'
    ? (roadMats.asphalt ||= new THREE.MeshStandardMaterial({ map: asphalt(), roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))
    : (roadMats.gravel ||= new THREE.MeshStandardMaterial({ map: gravel(), roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })));
  m.name = 'road'; m.receiveShadow = true; return m;
}

// ---------- the river ----------
let waterTex;
function ripples(){
  return waterTex ||= canvasTex((g, w, h) => {
    let s = 7; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    g.fillStyle = '#dcebf2'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 140; i++){ g.fillStyle = `rgba(255,255,255,${0.25 + r() * 0.5})`; g.beginPath(); g.ellipse(r() * w, r() * h, 1 + r() * 3, 8 + r() * 22, 0, 0, 7); g.fill(); }
    for (let i = 0; i < 60; i++){ g.fillStyle = `rgba(60,110,140,${0.08 + r() * 0.1})`; g.beginPath(); g.ellipse(r() * w, r() * h, 2 + r() * 4, 12 + r() * 20, 0, 0, 7); g.fill(); }
  });
}
// Water surface along the river path; its ripples slide downstream (call flow(t) each frame).
export function riverMesh(path, half){
  const P = [], U = [], I = []; let along = 0; const w = half + 1.4;
  for (let i = 0; i < path.length; i++){
    const [x, z] = path[i], [ax, az] = path[Math.max(0, i - 1)], [bx, bz] = path[Math.min(path.length - 1, i + 1)];
    let tx = bx - ax, tz = bz - az; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
    if (i) along += Math.hypot(x - path[i - 1][0], z - path[i - 1][1]);
    for (const s of [-1, 1]){ P.push(x - tz * w * s, WATER_Y, z + tx * w * s); U.push(s < 0 ? 0 : 1.6, along / 9); }
    if (i){ const a = (i - 1) * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.setIndex(I); geo.computeVertexNormals();
  const tex = ripples().clone(); tex.needsUpdate = true;
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#4f9cc4', map: tex, roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.88 }));
  m.name = 'water'; m.receiveShadow = true;
  m.userData.flow = t => { tex.offset.y = -t * 0.32; tex.offset.x = Math.sin(t * 0.7) * 0.02; };
  return m;
}
const ROCK = makeMat('#a49d92', 'stone', { roughness: 0.95, flatShading: true });
export function riverRocks(land, path, half, count = 14, seed = 3){
  const g = new THREE.Group(); let s = seed; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let k = 0; k < count; k++){
    const i = Math.floor(r() * (path.length - 2)) + 1, [x, z] = path[i], [bx, bz] = path[i + 1];
    let tx = bx - x, tz = bz - z; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
    const side = (r() < 0.5 ? -1 : 1) * (half + 0.2 + r() * 1.3), px = x - tz * side, pz = z + tx * side;
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.35 + r() * 0.45, 0), ROCK);
    m.position.set(px, land.height(px, pz) + 0.1, pz); m.scale.y = 0.6; m.rotation.set(r() * 3, r() * 3, 0); g.add(m);
  }
  return g;
}

// ---------- cherry trees through the seasons ----------
const mat = (color, extra = {}, kind) => makeMat(color, kind, { roughness: 0.75, ...extra });
const BARK = mat('#7a5642', { roughness: 0.95 }, 'bark');
const LEAF = {
  spring: [mat('#f4b6c8', { flatShading: true }), mat('#e98fae', { flatShading: true }), '#f7c6d6'],
  summer: [mat('#86b85a', { flatShading: true }), mat('#5f9a48', { flatShading: true }), null],
  autumn: [mat('#ec8a3a', { flatShading: true }), mat('#d4513a', { flatShading: true }), '#e8763a'],
  winter: [mat('#ffffff', { flatShading: true }), mat('#f1f5f8', { flatShading: true }), '#ffffff'],
};
export const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
// Same trunk and crown as the approved cherry tree; crown colour by season, bare with snow in winter.
export function createSeasonTree(season = 'spring'){
  const g = new THREE.Group(); g.name = 'sakura';
  const cyl = (rt, rb, h, x, y, z, rx = 0, rz = 0) => { const o = new THREE.Mesh(cylGeo(rt, rb, h, 7, BARK), BARK); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); g.add(o); return o; };
  cyl(0.18, 0.3, 2.4, 0, 1.2, 0);
  cyl(0.08, 0.14, 1.6, 0.5, 2.6, 0.1, 0, -0.7);
  cyl(0.08, 0.14, 1.5, -0.5, 2.6, -0.1, 0.2, 0.7);
  const blobs = [[0, 3.4, 0, 1.4], [1.2, 3.1, 0.3, 1.0], [-1.2, 3.2, -0.2, 1.05], [0.4, 3.9, -0.6, 0.9], [-0.5, 3.0, 0.8, 0.85], [0.7, 2.8, -0.9, 0.75]];
  const crown = new THREE.Group(); crown.name = 'crown'; g.add(crown);
  const [m1, m2, fall] = LEAF[season];
  if (season === 'winter'){
    // bare twigs, little snow caps on the branch tips and a snowy patch underneath
    const twigs = [[0.9, 3.4, 0.2, -0.9, 0.3], [-0.9, 3.4, -0.1, 0.9, -0.2], [0.2, 3.9, -0.4, 0.2, -0.3], [-0.3, 3.6, 0.6, -0.4, 0.5], [0.5, 3.3, -0.7, 0.5, -0.6]];
    for (const [x, y, z, rz, rx] of twigs) cyl(0.03, 0.07, 1.4, x, y, z, rx, rz);
    for (const [x, y, z] of [[1.4, 4.0, 0.3], [-1.4, 4.0, -0.2], [0.3, 4.5, -0.6], [-0.6, 4.2, 0.9], [0, 3.15, 0]]){
      const s = new THREE.Mesh(sphereGeo(0.22, 10, 6), m1); s.position.set(x, y, z); s.scale.set(1.3, 0.45, 1.3); crown.add(s);
    }
    const patch = new THREE.Mesh(new THREE.CircleGeometry(2.2, 20), m2); patch.rotation.x = -Math.PI / 2; patch.position.y = 0.03; g.add(patch);
  } else {
    blobs.forEach(([x, y, z, r], i) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), i % 2 ? m2 : m1); m.position.set(x, y, z); m.rotation.set(i, i * 2, 0); crown.add(m); });
  }
  if (fall){
    const petals = new THREE.Group(); petals.name = 'petals'; petals.userData.season = season; g.add(petals);
    const pm = new THREE.MeshBasicMaterial({ color: fall, side: THREE.DoubleSide });
    const pg = season === 'winter' ? new THREE.CircleGeometry(0.05, 5) : new THREE.PlaneGeometry(season === 'autumn' ? 0.14 : 0.09, season === 'autumn' ? 0.1 : 0.07);
    for (let i = 0; i < (season === 'winter' ? 16 : 10); i++){ const p = new THREE.Mesh(pg, pm); p.userData.seed = i * 1.37; petals.add(p); }
  }
  return g;
}

// Game version: every tree shares the same crown and snow materials, so a season change is a colour swap
// (cheap even after the trees are merged into big meshes). Same shape as the approved cherry tree.
export const TREE_MATS = {
  crownA: mat('#f4b6c8', { flatShading: true }), crownB: mat('#e98fae', { flatShading: true }),
  snow: mat('#ffffff', { flatShading: true }), patch: mat('#f1f5f8', { roughness: 1 }),
};
const CROWN = { spring: ['#f4b6c8', '#e98fae'], summer: ['#86b85a', '#5f9a48'], autumn: ['#ec8a3a', '#d4513a'], winter: ['#f4b6c8', '#e98fae'] };
export function setTreeSeason(season){
  const [a, b] = CROWN[season]; TREE_MATS.crownA.color.set(a); TREE_MATS.crownB.color.set(b);
  const w = season === 'winter'; TREE_MATS.crownA.visible = TREE_MATS.crownB.visible = !w; TREE_MATS.snow.visible = TREE_MATS.patch.visible = w;
}
setTreeSeason('spring');
const crownGeos = [1.4, 1.0, 1.05, 0.9, 0.85, 0.75].map(r => new THREE.IcosahedronGeometry(r, 0));
export function createGameTree(){
  const g = new THREE.Group(); g.name = 'sakura';
  const cyl = (rt, rb, h, x, y, z, rx = 0, rz = 0) => { const o = new THREE.Mesh(cylGeo(rt, rb, h, 7, BARK), BARK); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); g.add(o); };
  cyl(0.18, 0.3, 2.4, 0, 1.2, 0); cyl(0.08, 0.14, 1.6, 0.5, 2.6, 0.1, 0, -0.7); cyl(0.08, 0.14, 1.5, -0.5, 2.6, -0.1, 0.2, 0.7);
  for (const [x, y, z, rz, rx] of [[0.9, 3.4, 0.2, -0.9, 0.3], [-0.9, 3.4, -0.1, 0.9, -0.2], [0.2, 3.9, -0.4, 0.2, -0.3]]) cyl(0.03, 0.07, 1.4, x, y, z, rx, rz);
  [[0, 3.4, 0], [1.2, 3.1, 0.3], [-1.2, 3.2, -0.2], [0.4, 3.9, -0.6], [-0.5, 3.0, 0.8], [0.7, 2.8, -0.9]].forEach(([x, y, z], i) => {
    const m = new THREE.Mesh(crownGeos[i], i % 2 ? TREE_MATS.crownB : TREE_MATS.crownA); m.position.set(x, y, z); m.rotation.set(i, i * 2, 0); g.add(m); });
  for (const [x, y, z] of [[1.4, 4.0, 0.3], [-1.4, 4.0, -0.2], [0.3, 4.5, -0.6], [0, 3.15, 0]]){
    const s = new THREE.Mesh(sphereGeo(0.22, 10, 6), TREE_MATS.snow); s.position.set(x, y, z); s.scale.set(1.3, 0.45, 1.3); g.add(s); }
  const patch = new THREE.Mesh(new THREE.CircleGeometry(2.2, 14), TREE_MATS.patch); patch.rotation.x = -Math.PI / 2; patch.position.y = 0.05; g.add(patch);
  return g;
}

// ---------- customers and parcels ----------
export const PARCEL_COLOURS = { bento: '#d9412b', ramen: '#f2a83a', sake: '#2f4a7a', teaset: '#4f9a6a', sushi: '#2e6f73', takoyaki: '#e7853a', mochi: '#e98fae', yakitori: '#3a2c24' };
const parcelTex = {};
function furoshiki(colour){
  return parcelTex[colour] ||= canvasTex((g, w, h) => {
    g.fillStyle = colour; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.85)';
    for (let y = 0; y < h; y += 32) for (let x = (y / 32 % 2) * 16; x < w; x += 32){   // little five-petal flowers
      for (let k = 0; k < 5; k++){ const a = k * 1.2566; g.beginPath(); g.arc(x + 8 + Math.cos(a) * 4, y + 8 + Math.sin(a) * 4, 3, 0, 7); g.fill(); }
    }
  });
}
// A box wrapped in a patterned cloth with the corners tied in a knot on top.
export function createParcel(kind = 'bento'){
  const g = new THREE.Group(); g.name = 'parcel';
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', map: furoshiki(PARCEL_COLOURS[kind]), roughness: 0.85 });
  const body = new THREE.Mesh(boxGeo(0.46, 0.3, 0.46, m), m); body.position.y = 0.15; g.add(body);
  const knot = new THREE.Mesh(sphereGeo(0.07, 12, 8), m); knot.position.y = 0.33; g.add(knot);
  for (const s of [-1, 1]){ const ear = new THREE.Mesh(sphereGeo(0.08, 12, 8), m); ear.position.set(s * 0.1, 0.36, 0); ear.scale.set(1.2, 0.5, 0.7); ear.rotation.z = s * 0.5; g.add(ear); }
  return g;
}
// Floating sign above a customer: a round badge with a parcel on it (bobs up and down).
let badgeTex;
export function createCustomerSign(colour = '#d9412b'){
  badgeTex ||= canvasTex((g, w, h) => {
    g.fillStyle = '#fffaf2'; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 6, 0, 7); g.fill();
    g.lineWidth = 12; g.strokeStyle = '#c8423c'; g.stroke();
    g.fillStyle = '#c8423c'; g.beginPath(); g.roundRect(78, 112, 100, 70, 10); g.fill();          // parcel
    g.beginPath(); g.ellipse(110, 104, 20, 12, -0.5, 0, 7); g.ellipse(146, 104, 20, 12, 0.5, 0, 7); g.fill();
    g.fillStyle = '#fffaf2'; g.fillRect(124, 112, 8, 70);
  });
  const g = new THREE.Group(); g.name = 'customerSign';
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.42, 28), new THREE.MeshBasicMaterial({ map: badgeTex, side: THREE.DoubleSide, transparent: true }));
  disc.name = 'badge'; g.add(disc);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.22, 4), new THREE.MeshBasicMaterial({ color: colour })); tip.rotation.x = Math.PI; tip.position.y = -0.52; g.add(tip);
  return g;
}
// A customer: an approved villager model waving, with the sign above.
export function createCustomer(make = createVillager, kind = 'bento'){
  const g = new THREE.Group(); g.name = 'customer';
  const p = make(); g.add(p);
  const arm = p.getObjectByName('armR'); if (arm){ arm.rotation.z = -2.4; arm.position.set(0.36, 1.45, 0); arm.name = 'wave'; }
  const s = createCustomerSign(PARCEL_COLOURS[kind]); s.position.y = 2.5; g.add(s);
  return g;
}
// The rider on foot (the current stand-in figure) holding a parcel in front.
export function createCarrier(colour = '#4aa8d8', kind = 'bento'){
  const g = new THREE.Group(); g.name = 'carrier';
  const body = new THREE.MeshStandardMaterial({ color: colour, roughness: 0.6, flatShading: true });
  const plain = new THREE.MeshStandardMaterial({ color: '#d9cbb8', roughness: 0.6, flatShading: true });
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.5, 3, 8), body); torso.position.y = 1.0; g.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), plain); head.position.y = 1.62; g.add(head);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 6), body); nose.rotation.x = Math.PI / 2; nose.position.set(0, 1.62, 0.22); g.add(nose);
  for (const s of [-1, 1]){ const l = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.45, 2, 6), plain); l.position.set(s * 0.11, 0.35, 0); g.add(l); }
  for (const s of [-1, 1]){ const a = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.36, 2, 6), body); a.position.set(s * 0.24, 1.05, 0.2); a.rotation.x = -1.2; g.add(a); }
  const parcel = createParcel(kind); parcel.position.set(0, 0.92, 0.42); g.add(parcel);
  return g;
}

// ---------- preview diorama ----------
export function create(){
  const g = new THREE.Group();
  const riverPath = samplePath([[-46, 6], [-28, 10], [-12, 4], [4, 9], [20, 2], [46, 8]], 1);
  const mainRoad = samplePath([[8, 44], [9, 30], [5, 18], [7, 6], [4, -6], [-6, -14], [-24, -10], [-40, -18]], 1);
  const hillRoad = samplePath(Array.from({ length: 15 }, (_, i) => { const a = -0.15 - i * 0.42, r = 17.5 - i * 0.72; return [-16 + Math.cos(a) * r, -26 + Math.sin(a) * r]; }), 1);
  const land = makeLand({
    hills: [{ x: -16, z: -26, h: 8, top: 8, r: 21 }],
    peaks: [{ x: 18, z: -52, h: 28, r: 30 }, { x: -30, z: -60, h: 22, r: 24 }, { x: 44, z: -40, h: 18, r: 20 }],
    river: { path: riverPath, half: 2.4 }, roads: [{ path: mainRoad, half: 2.6 }, { path: hillRoad, half: 2.3 }], snow: 16,
  });
  g.add(landMesh(land, { size: 100, seg: 200, cx: 0, cz: -10 }));
  g.add(riverMesh(riverPath, 2.4), riverRocks(land, riverPath, 2.4));
  g.add(roadMesh(land, mainRoad, 2.6, (x, z) => land.onRiver(x, z, 2.2)), roadMesh(land, hillRoad, 2.3));

  // bridge where the main road crosses the river: widened to take a road, posts down to the river bed
  const cross = mainRoad.findIndex(([x, z]) => land.onRiver(x, z));
  const [bx, bz] = mainRoad[cross], [nx, nz] = mainRoad[cross + 3];
  const br = createBridge(); br.scale.set(1.3, 1, 1.7); br.position.set(bx, 0, bz); br.rotation.y = -Math.atan2(nz - bz, nx - bx); g.add(br);
  const post = makeMat('#5a3c28', 'wood');
  for (const s of [-2, 2]){ const p = new THREE.Mesh(boxGeo(0.3, 1.6, 0.3, post), post); p.position.set(s, -0.75, 0); br.add(p); }

  // pagoda on the hilltop, torii and lanterns where the hill road arrives
  const pg = createPagoda(); pg.position.set(-16, land.height(-16, -26), -26); g.add(pg);
  const [tx, tz] = hillRoad[hillRoad.length - 1], [ux, uz] = hillRoad[hillRoad.length - 4];
  const ti = createTorii(); ti.position.set(tx, land.height(tx, tz), tz); ti.rotation.y = Math.atan2(tx - ux, tz - uz); g.add(ti);
  for (const s of [-1, 1]){ const l = createStoneLantern(); const lx = -16 + s * 3.4, lz = -26 + 3; l.position.set(lx, land.height(lx, lz), lz); g.add(l); }

  // cherry trees along the river: spring, summer, autumn, winter
  SEASONS.forEach((s, i) => { const t = createSeasonTree(s); const x = -30 + i * 7.5, z = 17; t.position.set(x, land.height(x, z), z); g.add(t); });

  // houses by the road with customers waiting at the door
  const h1 = createHouse(); h1.position.set(17, 0, 24); h1.rotation.y = -Math.PI / 2; g.add(h1);
  const h2 = createShop(); h2.position.set(-4, 0, 30); h2.rotation.y = Math.PI / 2; g.add(h2);
  const c1 = createCustomer(createVillager, 'bento'); c1.position.set(13.6, 0, 24); c1.rotation.y = -Math.PI / 2; g.add(c1);
  const c2 = createCustomer(createElder, 'teaset'); c2.position.set(-0.6, 0, 30.5); c2.rotation.y = Math.PI / 2; g.add(c2);
  const c3 = createCustomer(createStudent, 'ramen'); c3.position.set(-5, land.height(-5, -12), -12); g.add(c3);
  const carrier = createCarrier('#4aa8d8', 'bento'); carrier.position.set(11.4, 0, 25.2); carrier.rotation.y = Math.PI / 2 + 0.25; g.add(carrier);
  ['bento', 'ramen', 'sake', 'teaset'].forEach((k, i) => { const p = createParcel(k); p.position.set(12 + i * 0.7, land.height(12, 30), 30); p.rotation.y = i * 0.4; g.add(p); });
  return g;
}

export function animate(model, t){
  model.traverse(o => {
    if (o.name === 'water') o.userData.flow(t);
    if (o.name === 'customerSign'){ o.position.y = 2.5 + Math.sin(t * 2.4 + o.parent.position.x) * 0.1; o.rotation.y = t * 1.2; }
    if (o.name === 'wave') o.rotation.x = Math.sin(t * 6) * 0.35;
    if (o.name === 'petals'){
      const s = o.userData.season, spd = s === 'winter' ? 0.12 : s === 'autumn' ? 0.2 : 0.25, spread = s === 'winter' ? 2.4 : 1.2;
      o.children.forEach(p => {
        const k = (t * spd + p.userData.seed) % 1;
        p.position.set(Math.sin(p.userData.seed * 3 + t) * spread, 4 - k * 3.9, Math.cos(p.userData.seed * 5) * spread);
        p.rotation.set(t * 2 + p.userData.seed, t + p.userData.seed, 0);
      });
    }
  });
}
export { asphalt as asphaltTexture };
