// Petal Post — sky and time of day. One full day takes 40 real minutes and follows the wall clock,
// so every player sees the same time:
//   0–15 min morning → afternoon, 15–19 evening, 19–22 sunset, 22–29 night (stars),
//   29–36 late night (stars + aurora), 36–40 dawn. Each day is one season: spring, summer, autumn, winter.
import * as THREE from 'three';

export const DAY = 2400;                       // seconds in one game day
export const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
const PHASES = [[0, 'Morning'], [7, 'Afternoon'], [15, 'Evening'], [19, 'Sunset'], [22, 'Night'], [29, 'Late night'], [36, 'Dawn']];

// key moments of the day (minute → colours and light levels); everything in between is blended
// z zenith, h horizon, l light colour, li light strength, s hemisphere sky, g hemisphere ground, hi hemisphere strength,
// c cloud colour, st stars, au aurora, lp lamps glow
const K = [
  [0,    { z: '#7fa6d6', h: '#ffd0a8', l: '#ffc48a', li: 1.5, s: '#ffe6cc', g: '#8a7060', hi: 0.95, c: '#ffe8d8', st: 0, au: 0, lp: 0.3 }],
  [3,    { z: '#6aa6ea', h: '#cfe6f5', l: '#fff0d8', li: 2.3, s: '#eaf4ff', g: '#9c8060', hi: 1.3, c: '#ffffff', st: 0, au: 0, lp: 0 }],
  [11,   { z: '#559ce8', h: '#d6ebf8', l: '#fff6e8', li: 2.5, s: '#f2f8ff', g: '#9c8060', hi: 1.4, c: '#ffffff', st: 0, au: 0, lp: 0 }],
  [15,   { z: '#6f9ad0', h: '#ffdcae', l: '#ffd08e', li: 2.1, s: '#ffe8c8', g: '#8a7060', hi: 1.2, c: '#fff0dc', st: 0, au: 0, lp: 0 }],
  [19,   { z: '#7a86c0', h: '#ffb27a', l: '#ffa060', li: 1.6, s: '#ffd0a8', g: '#7a5a50', hi: 1.0, c: '#ffe0c8', st: 0, au: 0, lp: 0.4 }],
  [20.8, { z: '#4f5596', h: '#ff8a5a', l: '#ff7040', li: 0.8, s: '#e0a090', g: '#5a4050', hi: 0.75, c: '#ffc0a8', st: 0.1, au: 0, lp: 0.8 }],
  [22,   { z: '#25306a', h: '#7a5a8a', l: '#9fb4e0', li: 0.45, s: '#7a88b8', g: '#2a2a3a', hi: 0.6, c: '#6a6488', st: 0.5, au: 0, lp: 1 }],
  [26,   { z: '#0c1430', h: '#25304f', l: '#a8bce8', li: 0.55, s: '#5a6a98', g: '#1a1a28', hi: 0.5, c: '#46507a', st: 0.95, au: 0, lp: 1 }],
  [29,   { z: '#060a1c', h: '#141c34', l: '#a8bce8', li: 0.45, s: '#4a5888', g: '#141420', hi: 0.45, c: '#3a4468', st: 1, au: 0.35, lp: 1 }],
  [33,   { z: '#050818', h: '#101a30', l: '#a8bce8', li: 0.42, s: '#46568a', g: '#141420', hi: 0.45, c: '#36405e', st: 1, au: 1, lp: 1 }],
  [36,   { z: '#1a2450', h: '#4a4a7a', l: '#a8bce8', li: 0.4, s: '#5a6290', g: '#20202c', hi: 0.5, c: '#3a3e60', st: 0.5, au: 0.2, lp: 1 }],
  [38,   { z: '#4a6aa8', h: '#e8a08a', l: '#ff9a6a', li: 0.8, s: '#c0a0a0', g: '#5a4a50', hi: 0.7, c: '#e8b0a0', st: 0.1, au: 0, lp: 0.6 }],
  [40,   null],
];
K[K.length - 1][1] = K[0][1];
const COLS = ['z', 'h', 'l', 's', 'g', 'c'];
for (const [, k] of K) for (const c of COLS) if (typeof k[c] === 'string') k[c] = new THREE.Color(k[c]);

export function dayInfo(T){
  const day = Math.floor(T / DAY), m = (T % DAY) / 60;
  let phase = PHASES[0][1]; for (const [s, n] of PHASES) if (m >= s) phase = n;
  const season = SEASONS[((day % 4) + 4) % 4];
  const hours = (6 + m * 0.6) % 24, hh = Math.floor(hours), mm = Math.floor((hours - hh) * 60);   // 0 min = 06:00, 40 min = 06:00 next day
  return { m, phase, season, clock: `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}` };
}
function sample(m){
  let i = 0; while (K[i + 1][0] <= m) i++;
  const [a, A] = K[i], [b, B] = K[i + 1], t = (m - a) / (b - a), o = {};
  for (const k in A) o[k] = A[k].isColor ? A[k].clone().lerp(B[k], t) : A[k] + (B[k] - A[k]) * t;
  return o;
}

const skyVert = `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w; }`;
const skyFrag = `
uniform vec3 zen, hor, sunCol, sunDir, moonDir; uniform float moonA;
varying vec3 vDir;
void main(){
  vec3 d = normalize(vDir);
  float h = d.y;
  vec3 col = mix(hor, zen, pow(clamp(h, 0.0, 1.0), 0.55));
  col = mix(col, hor * 0.82, smoothstep(0.0, -0.25, h));
  float sd = max(dot(d, sunDir), 0.0);
  col += sunCol * (pow(sd, 400.0) * 3.0 + pow(sd, 18.0) * 0.35) * step(-0.05, sunDir.y);
  float md = max(dot(d, moonDir), 0.0);
  col += vec3(0.95, 0.97, 1.0) * (smoothstep(0.9993, 0.9996, md) * 1.2 + pow(md, 60.0) * 0.12) * moonA;
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;
const auroraFrag = `
uniform float t, a; varying vec2 vUv;
void main(){
  float x = vUv.x * 18.0;
  float wave = sin(x + t * 0.25) * 0.5 + sin(x * 2.3 - t * 0.4) * 0.3 + sin(x * 5.1 + t * 0.7) * 0.2;
  float band = smoothstep(0.0, 0.25, vUv.y) * (1.0 - smoothstep(0.35, 1.0, vUv.y));
  float rays = 0.55 + 0.45 * sin(vUv.x * 160.0 + wave * 6.0 + t * 0.6);
  float ends = smoothstep(0.0, 0.18, vUv.x) * (1.0 - smoothstep(0.82, 1.0, vUv.x));
  float k = band * rays * ends * (0.55 + 0.45 * wave) * a * 0.85;
  vec3 c = mix(vec3(0.25, 1.0, 0.55), vec3(0.65, 0.35, 1.0), smoothstep(0.35, 0.95, vUv.y));
  gl_FragColor = vec4(c * k, k);
  #include <colorspace_fragment>
}`;
const auroraVert = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

export function createSky(scene, { low = false, radius = 380 } = {}){
  const root = new THREE.Group(); root.name = 'sky'; scene.add(root);
  // dome
  const skyU = { zen: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunCol: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, moonDir: { value: new THREE.Vector3(0, -1, 0) }, moonA: { value: 0 } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 16), new THREE.ShaderMaterial({ uniforms: skyU, vertexShader: skyVert, fragmentShader: skyFrag, side: THREE.BackSide, depthWrite: false, fog: false }));
  dome.renderOrder = -10; root.add(dome);
  // stars
  const N = low ? 500 : 1100, sp = new Float32Array(N * 3), sc = new Float32Array(N * 3);
  let s = 5; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < N; i++){
    const u = r() * Math.PI * 2, v = Math.acos(1 - r() * 0.95), R = radius * 0.94;
    sp.set([Math.sin(v) * Math.cos(u) * R, Math.cos(v) * R, Math.sin(v) * Math.sin(u) * R], i * 3);
    const w = 0.7 + r() * 0.3, tint = r(); sc.set([w * (tint < 0.2 ? 0.8 : 1), w * 0.95, w * (tint > 0.85 ? 0.75 : 1)], i * 3);
  }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('color', new THREE.BufferAttribute(sc, 3));
  const starMat = new THREE.PointsMaterial({ size: low ? 2 : 1.6, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, fog: false });
  const stars = new THREE.Points(sg, starMat); stars.renderOrder = -9; root.add(stars);
  // aurora: wavy curtains low in the northern sky
  const auU = { t: { value: 0 }, a: { value: 0 } };
  const auMat = new THREE.ShaderMaterial({ uniforms: auU, vertexShader: auroraVert, fragmentShader: auroraFrag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
  const aurora = new THREE.Group(); root.add(aurora);
  for (const [a0, a1, y0, hgt] of [[-2.5, -0.9, 45, 120], [-2.1, -1.2, 70, 110], [-2.8, -1.9, 30, 90]]){
    const g = new THREE.PlaneGeometry(1, 1, 80, 1), p = g.attributes.position, R = radius * 0.85;
    for (let i = 0; i < p.count; i++){ const u = p.getX(i) + 0.5, v = p.getY(i) + 0.5, a = a0 + (a1 - a0) * u, rr = R + Math.sin(u * 9) * 18; p.setXYZ(i, Math.cos(a) * rr, y0 + v * hgt, Math.sin(a) * rr); }
    const m = new THREE.Mesh(g, auMat); m.renderOrder = -8; m.frustumCulled = false; aurora.add(m);
  }
  // clouds: soft low-poly puffs drifting slowly across
  const cloudMat = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.55, flatShading: true, fog: false, transparent: true, opacity: 0.94 });
  const puff = new THREE.IcosahedronGeometry(1, 1);
  const clouds = [];
  for (let i = 0; i < (low ? 12 : 22); i++){
    const parts = [];
    const n = 4 + Math.floor(r() * 4), w = 14 + r() * 22;
    for (let k = 0; k < n + 2; k++){ const g = puff.clone(); const sz = 4 + r() * 6; g.scale(sz * 1.5, sz * 0.5, sz * 1.1); g.translate((k / (n - 1) - 0.5) * w, r() * 3, (r() - 0.5) * 8); parts.push(g); }
    const geo = mergeAll(parts);
    const c = new THREE.Mesh(geo, cloudMat); c.renderOrder = -7;
    c.userData = { a: r() * Math.PI * 2, d: 120 + r() * 170, y: 52 + r() * 38, sp: 0.6 + r() * 0.6 };
    root.add(c); clouds.push(c);
  }
  // falling petals / leaves / snow around the player
  const PN = low ? 110 : 240;
  const fallMat = new THREE.MeshBasicMaterial({ color: '#f7c6d6', side: THREE.DoubleSide, transparent: true, opacity: 0.95, fog: true });
  const fall = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.12, 0.09), fallMat, PN); fall.frustumCulled = false; scene.add(fall);
  const seeds = Array.from({ length: PN }, () => [r(), r(), r(), r()]);
  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(), tmpP = new THREE.Vector3(), tmpS = new THREE.Vector3();

  // a real sun and moon you can watch cross the sky as the day goes by
  const glowTex = draw => { const c = document.createElement('canvas'); c.width = c.height = 256; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const sunSpr = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(g => {
    const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    gr.addColorStop(0, 'rgba(255,255,250,1)'); gr.addColorStop(0.17, 'rgba(255,248,220,1)'); gr.addColorStop(0.2, 'rgba(255,226,160,0.6)');
    gr.addColorStop(0.42, 'rgba(255,205,130,0.18)'); gr.addColorStop(1, 'rgba(255,190,110,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }),
    transparent: true, depthWrite: false, fog: false, toneMapped: true }));
  sunSpr.renderOrder = -9; sunSpr.scale.setScalar(radius * 0.24); root.add(sunSpr);
  const moonSpr = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(g => {
    const gr = g.createRadialGradient(128, 128, 36, 128, 128, 128);
    gr.addColorStop(0, 'rgba(210,225,255,0.45)'); gr.addColorStop(0.35, 'rgba(210,225,255,0.12)'); gr.addColorStop(1, 'rgba(210,225,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    g.fillStyle = '#f4f1e4'; g.beginPath(); g.arc(128, 128, 44, 0, 7); g.fill();
    g.fillStyle = 'rgba(160,160,150,0.42)';
    for (const [x, y, r] of [[112, 112, 11], [146, 118, 7], [124, 150, 13], [152, 148, 6], [104, 140, 6], [136, 98, 5]]){ g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    const sh = g.createRadialGradient(150, 110, 10, 128, 128, 46); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(120,130,150,0.25)'); g.fillStyle = sh; g.beginPath(); g.arc(128, 128, 44, 0, 7); g.fill(); }),
    transparent: true, depthWrite: false, fog: false, toneMapped: false }));
  moonSpr.renderOrder = -9; moonSpr.scale.setScalar(radius * 0.2); root.add(moonSpr);
  const white = new THREE.Color('#ffffff');

  // lights the sky controls
  const hemi = new THREE.HemisphereLight('#fff4e0', '#9c8060', 1.3); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffe2b8', 2); scene.add(sun); scene.add(sun.target);
  const lampMats = new Set();

  const sunDir = new THREE.Vector3(), moonDir = new THREE.Vector3();
  let lastSeason = null, info = null;
  function update(T, camPos, focus, onSeason){
    info = dayInfo(T);
    const k = sample(info.m), m = info.m;
    // sun: rises at minute -1 (39), highest at minute 10, sets at 21.5. moon: rises in the evening at 15 and sets at 39
    const fd = (((m + 1) % 40) / 22.5), fn = (m - 15) / 24;
    const sunUp = fd <= 1, elev = sunUp ? Math.sin(fd * Math.PI) * 1.05 : -0.3;
    sunDir.set(Math.cos(fd * Math.PI), Math.max(-0.3, Math.sin(Math.min(1, fd) * Math.PI) * 1.05), 0.55).normalize();
    if (!sunUp) sunDir.set(-1, -0.3, 0.5).normalize();
    const moonUp = fn >= 0 && fn <= 1;
    moonDir.set(Math.cos(fn * Math.PI) * (moonUp ? 1 : 1), moonUp ? Math.sin(fn * Math.PI) * 0.9 + 0.05 : -0.5, -0.4).normalize();
    skyU.zen.value.copy(k.z); skyU.hor.value.copy(k.h); skyU.sunCol.value.copy(k.l); skyU.sunDir.value.copy(sunDir); skyU.moonDir.value.copy(moonDir); skyU.moonA.value = 0;   // the sprites below draw the sun and moon
    sunSpr.position.copy(sunDir).multiplyScalar(radius * 0.9); sunSpr.material.color.copy(k.l).lerp(white, 0.55).multiplyScalar(2.6);   // brighter than any lit wall, so only the sun glows by day
    sunSpr.material.opacity = Math.min(1, Math.max(0, (sunDir.y + 0.05) / 0.1)); sunSpr.visible = sunUp && sunSpr.material.opacity > 0.01;
    moonSpr.position.copy(moonDir).multiplyScalar(radius * 0.88); moonSpr.visible = moonUp;
    moonSpr.material.opacity = Math.min(1, Math.max(0, (moonDir.y + 0.03) / 0.08)) * (0.55 + 0.45 * k.lp);
    root.position.copy(camPos);
    starMat.opacity = k.st; stars.visible = k.st > 0.01; stars.rotation.y = T * 0.002;
    auU.a.value = k.au; auU.t.value = T; aurora.visible = k.au > 0.01;
    cloudMat.color.copy(k.c); cloudMat.emissive.copy(k.c);
    for (const c of clouds){ const u = c.userData, a = u.a + T * 0.0016 * u.sp; c.position.set(Math.cos(a) * u.d, u.y, Math.sin(a) * u.d); c.rotation.y = -a; }
    if (scene.fog) scene.fog.color.copy(k.h).lerp(k.z, 0.15);
    hemi.color.copy(k.s); hemi.groundColor.copy(k.g); hemi.intensity = k.hi;
    // the one shadow-casting light is the sun by day and the moon by night
    const lightDir = sunUp && sunDir.y > 0.06 ? sunDir : moonDir;
    sun.color.copy(k.l); sun.intensity = k.li * Math.min(1, Math.max(0, lightDir.y) * 5);
    sun.position.copy(focus).addScaledVector(lightDir, 120); sun.target.position.copy(focus);
    for (const mt of lampMats) mt.emissiveIntensity = mt.userData.baseGlow + k.lp * (mt.userData.nightGlow ?? 1.6);
    // seasons
    if (info.season !== lastSeason){ lastSeason = info.season; onSeason?.(info.season); setFall(info.season); }
    stepFall(T, camPos);
    const day = Math.max(0, Math.min(1, (k.hi - 0.45) / 0.95));
    return { ...info, night: k.lp, day, light: k };
  }
  let fallSpec = null;
  function setFall(season){
    fallSpec = { spring: { c: '#f7c6d6', v: 0.9, n: 0.5 }, summer: null, autumn: { c: '#e8763a', v: 1.3, n: 0.5 }, winter: { c: '#ffffff', v: 1.1, n: 1 } }[season];
    fall.visible = !!fallSpec; if (fallSpec) fallMat.color.set(fallSpec.c);
    fall.count = fallSpec ? Math.floor(PN * fallSpec.n) : 0;
  }
  function stepFall(T, c){
    if (!fallSpec) return;
    const box = 34, hgt = 16;
    for (let i = 0; i < fall.count; i++){
      const [a, b, d, e] = seeds[i];
      const y = hgt - ((T * fallSpec.v * (0.7 + e * 0.6) + d * hgt) % hgt);
      // positions wrap inside a box that moves with the camera, so the fall never runs out
      const x = c.x + (((a * box + Math.sin(T * 0.7 + e * 9) * 1.5 - c.x) % box) + box) % box - box / 2;
      const z = c.z + (((b * box + Math.cos(T * 0.5 + a * 9) * 1.5 - c.z) % box) + box) % box - box / 2;
      tmpP.set(x, c.y - 6 + y, z);
      tmpE.set(T * 2 + e * 9, T + a * 9, 0); tmpQ.setFromEuler(tmpE);
      tmpS.setScalar(lastSeason === 'winter' ? 0.8 : lastSeason === 'autumn' ? 1.4 : 1);
      fall.setMatrixAt(i, tmpM.compose(tmpP, tmpQ, tmpS));
    }
    fall.instanceMatrix.needsUpdate = true;
  }
  // lanterns, windows and vending machines glow brighter at night
  function addLamps(mats){ for (const m of mats){ if (!m.emissive || m.emissive.getHex() === 0 || lampMats.has(m)) continue; m.userData.baseGlow ??= m.emissiveIntensity; lampMats.add(m); } }
  return { update, sun, hemi, addLamps, sunDir, get info(){ return info; } };
}

function mergeAll(geos){
  let n = 0; for (const g of geos) n += g.index ? g.index.count : g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0;
  for (const g of geos){ const ng = g.index ? g.toNonIndexed() : g; ng.computeVertexNormals(); pos.set(ng.attributes.position.array, o); nor.set(ng.attributes.normal.array, o); o += ng.attributes.position.array.length; }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  return out;
}
