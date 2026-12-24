// Petal Post — shared look for the models: small textures drawn in code (no image files),
// softly rounded box edges and texture coordinates in metres. Cheap enough for phones:
// textures are made once and shared, geometries are cached and reused.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// ---------- seeded random, so textures look the same every load ----------
function rng(seed){ let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const grey = v => `rgb(${v | 0},${v | 0},${v | 0})`;

// Each painter draws in light greys on a 256 px tile; the material colour tints it.
const PAINT = {
  plaster(g, r){
    g.fillStyle = '#f6f6f6'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 26; i++){ g.fillStyle = `rgba(0,0,0,${0.015 + r() * 0.02})`; g.beginPath(); g.arc(r() * 256, r() * 256, 10 + r() * 40, 0, 7); g.fill(); }
    for (let i = 0; i < 2200; i++){ g.fillStyle = grey(200 + r() * 50); g.globalAlpha = 0.35; g.fillRect(r() * 256, r() * 256, 1.5, 1.5); }
    g.globalAlpha = 1;
    for (let i = 0; i < 4; i++){ g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 1; g.beginPath(); let x = r() * 256, y = r() * 256; g.moveTo(x, y); for (let k = 0; k < 6; k++){ x += (r() - 0.5) * 22; y += r() * 14; g.lineTo(x, y); } g.stroke(); }   // hairline cracks
    for (let i = 0; i < 5; i++){ const x = r() * 256, gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(90,80,60,0.08)'); gr.addColorStop(1, 'rgba(90,80,60,0)'); g.fillStyle = gr; g.fillRect(x, 0, 6 + r() * 10, 120 + r() * 120); }   // rain streaks
  },
  wood(g, r){
    for (let p = 0; p < 8; p++){
      const x0 = p * 32; g.fillStyle = grey(205 + r() * 40); g.fillRect(x0, 0, 32, 256);
      g.strokeStyle = 'rgba(60,40,20,0.16)'; g.lineWidth = 1;
      for (let k = 0; k < 5; k++){ const ox = x0 + 4 + r() * 24, ph = r() * 6; g.beginPath(); for (let y = 0; y <= 256; y += 8) g.lineTo(ox + Math.sin(y / 30 + ph) * 2.5, y); g.stroke(); }
      if (r() < 0.6){ g.fillStyle = 'rgba(60,40,20,0.18)'; g.beginPath(); g.ellipse(x0 + 8 + r() * 16, r() * 256, 3, 6, 0, 0, 7); g.fill(); }
      g.fillStyle = 'rgba(40,25,15,0.45)'; g.fillRect(x0, 0, 2, 256);
    }
  },
  roof(g, r){
    // curved clay tiles: columns shaded like half-pipes, rows with a dark lip
    for (let c = 0; c < 8; c++){
      const gr = g.createLinearGradient(c * 32, 0, c * 32 + 32, 0);
      gr.addColorStop(0, grey(150)); gr.addColorStop(0.45, grey(250)); gr.addColorStop(1, grey(165));
      g.fillStyle = gr; g.fillRect(c * 32, 0, 32, 256);
    }
    for (let row = 0; row < 8; row++){
      const y = row * 32, gr = g.createLinearGradient(0, y, 0, y + 32);
      gr.addColorStop(0, 'rgba(255,255,255,0.18)'); gr.addColorStop(0.8, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.38)');
      g.fillStyle = gr; g.fillRect(0, y, 256, 32);
    }
    for (let i = 0; i < 900; i++){ g.fillStyle = `rgba(0,0,0,${r() * 0.08})`; g.fillRect(r() * 256, r() * 256, 2, 2); }
  },
  thatch(g, r){
    g.fillStyle = grey(190); g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++){
      const x = r() * 256, y = r() * 256, l = 12 + r() * 26;
      g.strokeStyle = grey(140 + r() * 115); g.lineWidth = 1 + r(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 4, y + l); g.stroke();
    }
    for (let b = 0; b < 4; b++){ g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, b * 64 + 58, 256, 6); }
  },
  stone(g, r){
    g.fillStyle = grey(150); g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 42){
      let x = -(r() * 40);
      while (x < 256){ const w = 40 + r() * 50; g.fillStyle = grey(195 + r() * 50); g.beginPath(); g.roundRect(x + 2, y + 2, w - 4, 38, 6); g.fill(); x += w; }
    }
    for (let i = 0; i < 1800; i++){ g.fillStyle = `rgba(0,0,0,${r() * 0.12})`; g.fillRect(r() * 256, r() * 256, 2, 2); }
  },
  paper(g){
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 256);
    g.fillStyle = '#7a5a44';
    for (let i = 0; i <= 256; i += 42.6){ g.fillRect(i - 2, 0, 4, 256); g.fillRect(0, i - 2, 256, 4); }
  },
  fabric(g, r){
    g.fillStyle = grey(240); g.fillRect(0, 0, 256, 256);
    g.globalAlpha = 0.18;
    for (let i = 0; i < 256; i += 4){ g.fillStyle = grey(200); g.fillRect(i, 0, 1, 256); g.fillRect(0, i + 2, 256, 1); }
    g.globalAlpha = 1;
    for (let i = 0; i < 900; i++){ g.fillStyle = `rgba(0,0,0,${r() * 0.05})`; g.fillRect(r() * 256, r() * 256, 2, 2); }
  },
  concrete(g, r){
    g.fillStyle = grey(222); g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 30; i++){ g.fillStyle = `rgba(0,0,0,${0.02 + r() * 0.03})`; g.beginPath(); g.arc(r() * 256, r() * 256, 8 + r() * 30, 0, 7); g.fill(); }
    for (let i = 0; i < 3000; i++){ g.fillStyle = grey(150 + r() * 100); g.globalAlpha = 0.25; g.fillRect(r() * 256, r() * 256, 1.5, 1.5); }
    g.globalAlpha = 1; g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(0, 126, 256, 2); g.fillRect(126, 0, 2, 256);   // panel joints
    for (const [x, y] of [[20, 20], [236, 20], [20, 236], [236, 236], [148, 20], [20, 148], [148, 148], [236, 148], [148, 236]]){ g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }
  },
  gravel(g, r){
    g.fillStyle = grey(150); g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++){ const v = 120 + r() * 120; g.fillStyle = grey(v); g.beginPath(); g.ellipse(r() * 256, r() * 256, 1.5 + r() * 3, 1 + r() * 2.5, r() * 3, 0, 7); g.fill(); }
    for (let i = 0; i < 900; i++){ g.fillStyle = `rgba(0,0,0,${r() * 0.25})`; g.fillRect(r() * 256, r() * 256, 2, 2); }
  },
  brick(g, r){
    g.fillStyle = grey(175); g.fillRect(0, 0, 256, 256);                                   // mortar
    for (let row = 0; row < 16; row++){ const y = row * 16, off = row % 2 ? -16 : 0;
      for (let x = off; x < 256; x += 32){ g.fillStyle = grey(205 + r() * 45); g.fillRect(x + 1.5, y + 1.5, 29, 13);
        g.fillStyle = `rgba(0,0,0,${r() * 0.12})`; g.fillRect(x + 1.5, y + 10, 29, 4.5); g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(x + 1.5, y + 1.5, 29, 2); } }
    for (let i = 0; i < 1500; i++){ g.fillStyle = `rgba(0,0,0,${r() * 0.1})`; g.fillRect(r() * 256, r() * 256, 2, 2); }
  },
  siding(g, r){
    for (let row = 0; row < 12; row++){ const y = row * 21.33, gr = g.createLinearGradient(0, y, 0, y + 21.33);
      gr.addColorStop(0, grey(250)); gr.addColorStop(0.85, grey(220)); gr.addColorStop(1, grey(150)); g.fillStyle = gr; g.fillRect(0, y, 256, 21.33); }
    for (let i = 0; i < 1200; i++){ g.fillStyle = `rgba(0,0,0,${r() * 0.05})`; g.fillRect(r() * 256, r() * 256, 3, 1); }
  },
  shingle(g, r){
    g.fillStyle = grey(120); g.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 10; row++){ const y = row * 25.6, off = row % 2 ? 16 : 0;
      for (let x = -32 + off; x < 256; x += 32){ g.fillStyle = grey(180 + r() * 60); g.beginPath(); g.roundRect(x + 1, y, 30, 24, [0, 0, 8, 8]); g.fill();
        g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x + 1, y + 20, 30, 4); } }
  },
  metal(g, r){
    for (let x = 0; x < 256; x += 16){ const gr = g.createLinearGradient(x, 0, x + 16, 0); gr.addColorStop(0, grey(170)); gr.addColorStop(0.5, grey(250)); gr.addColorStop(1, grey(170)); g.fillStyle = gr; g.fillRect(x, 0, 16, 256); }
    for (let i = 0; i < 40; i++){ g.fillStyle = `rgba(110,60,30,${r() * 0.12})`; g.fillRect(r() * 256, r() * 256, 2 + r() * 5, 10 + r() * 40); }   // a few rust streaks
  },
  bark(g, r){
    g.fillStyle = grey(200); g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 260; i++){ const x = r() * 256; g.strokeStyle = grey(110 + r() * 80); g.lineWidth = 2 + r() * 3; g.beginPath(); g.moveTo(x, r() * 256); g.lineTo(x + (r() - 0.5) * 6, r() * 256); g.stroke(); }
  },
};
// metres covered by one texture tile
const SCALE = { plaster: 2.5, wood: 1.6, roof: 2, thatch: 2, stone: 1.6, paper: 1.7, fabric: 0.6, bark: 1.2, concrete: 3, gravel: 1.5, brick: 1.4, siding: 2.4, shingle: 2, metal: 1.6 };
const texCache = {};
export function texture(kind){
  if (texCache[kind]) return texCache[kind];
  const c = document.createElement('canvas'); c.width = c.height = 256;
  PAINT[kind](c.getContext('2d'), rng(kind.length * 977 + 13));
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return (texCache[kind] = t);
}

// material: kind = one of the painters above, or none for a plain colour
export function makeMat(color, kind, extra = {}){
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...extra });
  if (kind){ m.map = texture(kind); m.userData.kind = kind; }
  return m;
}

// texture coordinates in metres, projected from the side each face points to
export function projectUV(geo, metres = 1){
  const p = geo.attributes.position, n = geo.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++){
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    let u, v;
    if (ay >= ax && ay >= az){ u = p.getX(i); v = p.getZ(i); }
    else if (ax >= az){ u = p.getZ(i); v = p.getY(i); }
    else { u = p.getX(i); v = p.getY(i); }
    uv[i * 2] = u / metres; uv[i * 2 + 1] = v / metres;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}
// roofs: tile rows run level with the ground, whatever the slope
export function roofUV(geo, metres = 2){
  const p = geo.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++){ uv[i * 2] = p.getZ(i) / metres; uv[i * 2 + 1] = p.getY(i) * 1.6 / metres; }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}
const metresFor = m => SCALE[m?.userData?.kind] || 1;
// four-sided roof (turn it 45° to square it up): flat faces, tile rows level with the ground
export function pyramidGeo(rt, rb, h, m){
  return cached(`p${rt}|${rb}|${h}|${metresFor(m)}`, () => {
    const geo = new THREE.CylinderGeometry(rt, rb, h, 4, 1, false).toNonIndexed(); geo.computeVertexNormals();
    const p = geo.attributes.position, n = geo.attributes.normal, s = metresFor(m), uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++){
      const same = Math.sign(n.getX(i)) === Math.sign(n.getZ(i));
      uv[i * 2] = (same ? p.getX(i) - p.getZ(i) : p.getX(i) + p.getZ(i)) / s; uv[i * 2 + 1] = p.getY(i) * 1.6 / s;
    }
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return geo;
  });
}

// cached geometries
const geoCache = new Map();
function cached(key, make){ let g = geoCache.get(key); if (!g){ g = make(); geoCache.set(key, g); } return g; }
export function boxGeo(w, h, d, m){
  const small = Math.min(w, h, d);
  const key = `b${w}|${h}|${d}|${metresFor(m)}`;
  return cached(key, () => {
    // pieces thicker than ~20 cm get softly rounded edges; thin trim stays a plain box
    const geo = small >= 0.2 ? new RoundedBoxGeometry(w, h, d, 2, Math.min(0.06, small * 0.18)) : new THREE.BoxGeometry(w, h, d);
    return projectUV(geo, metresFor(m));
  });
}
export function cylGeo(rt, rb, h, seg, m){
  return cached(`c${rt}|${rb}|${h}|${seg}|${metresFor(m)}`, () => projectUV(new THREE.CylinderGeometry(rt, rb, h, seg), metresFor(m)));
}
export function sphereGeo(r, ws = 18, hs = 14){ return cached(`s${r}|${ws}|${hs}`, () => new THREE.SphereGeometry(r, ws, hs)); }

// simple face for a round head facing +Z: two eyes and soft cheeks
const eyeMat = new THREE.MeshStandardMaterial({ color: '#2a2018', roughness: 0.3 });
const cheekMat = new THREE.MeshStandardMaterial({ color: '#f29a9a', roughness: 0.9, transparent: true, opacity: 0.55 });
export function addFace(parent, x, y, z, r){
  for (const s of [-1, 1]){
    const e = new THREE.Mesh(sphereGeo(r * 0.11, 8, 6), eyeMat); e.position.set(x + s * r * 0.36, y + r * 0.08, z + r * 0.9); e.scale.set(1, 1.3, 0.6); parent.add(e);
    const c = new THREE.Mesh(sphereGeo(r * 0.16, 8, 6), cheekMat); c.position.set(x + s * r * 0.55, y - r * 0.2, z + r * 0.78); c.scale.set(1, 0.6, 0.4); parent.add(c);
  }
}
