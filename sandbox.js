// Petal Post — the sandbox side of life: an inventory and a hotbar, placing furniture and antiques anywhere
// (outside, everyone in the room sees them; inside your home, only you do), picking them up again, copying,
// the stock of the three big shops (cars, thrift & antiques, the Armory), and weapons.
// Placed things go through the host, which keeps the list and tells everyone; hits are checked by the host too.
import * as THREE from 'three';
import { PROPS, makeProp } from './models/props.js';

const CSS = `
#hotbar{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);display:flex;gap:5px;pointer-events:auto;z-index:6}
#hotbar button{position:relative;width:50px;height:50px;border-radius:10px;border:2px solid #fff8;background:#1d1f22a8;color:#fff;font-size:24px;line-height:1;padding:0;cursor:pointer}
#hotbar button.on{border-color:#ffd060;background:#3b3220d0;box-shadow:0 0 0 2px #ffd06080}
#hotbar button i{position:absolute;left:4px;top:2px;font:700 10px system-ui;font-style:normal;opacity:.75}
#hotbar button b{position:absolute;right:4px;bottom:2px;font:700 11px system-ui}
#hotbar .inv{font-size:20px;background:#2f4a7aa8}
#sbhelp{position:absolute;left:50%;bottom:68px;transform:translateX(-50%);background:#1d1f22b8;color:#fff;padding:5px 12px;border-radius:9px;font:600 12px system-ui;white-space:nowrap;display:none;pointer-events:none}
#sbpads{position:absolute;right:170px;bottom:16px;display:none;gap:7px;flex-direction:column;pointer-events:auto}
#sbpads button{width:58px;height:46px;border-radius:12px;border:0;background:#2f4a7ac8;color:#fff;font:800 12px system-ui}
#sbpads #sb-use{background:#c8423cd0;height:58px}
body.riding #hotbar,body.riding #sbpads,body.riding #sbhelp{display:none!important}
@media (max-height:480px){#hotbar button{width:40px;height:40px;font-size:19px}#hotbar{bottom:6px}#sbpads{right:140px}#sbpads button{width:50px;height:38px}}
`;

export function createSandbox(A){
  const { $, store, wallet, saveWallet, feed, scene, world } = A;
  const readJ = (k, d) => { try { const v = JSON.parse(store.get(k) || 'null'); return v ?? d; } catch { return d; } };
  // ---------------- inventory and hotbar ----------------
  const inv = {};
  for (const [k, n] of Object.entries(readJ('pp-inv', {}))) if (PROPS[k] && n > 0) inv[k] = Math.min(99, n | 0);
  let bar = readJ('pp-bar', []).filter(k => PROPS[k] && inv[k]);
  for (const k of Object.keys(inv)) if (!bar.includes(k)) bar.push(k);
  const saveInv = () => { store.set('pp-inv', JSON.stringify(inv)); store.set('pp-bar', JSON.stringify(bar)); };
  const visible = () => bar.filter(k => inv[k] > 0).slice(0, 9);
  let sel = '';                          // the item in my hand
  function give(k, n = 1){ inv[k] = Math.min(99, (inv[k] || 0) + n); if (!bar.includes(k)) bar.unshift(k); saveInv(); drawBar(); }
  function takeOne(k){ if (!(inv[k] > 0)) return false; inv[k]--; if (!inv[k]){ delete inv[k]; if (sel === k) select(''); } saveInv(); drawBar(); return true; }
  function toFront(k){ bar = [k, ...bar.filter(x => x !== k)]; saveInv(); select(k); }

  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const hb = document.createElement('div'); hb.id = 'hotbar'; $('hud').appendChild(hb);
  const help = document.createElement('div'); help.id = 'sbhelp'; $('hud').appendChild(help);
  const pads = document.createElement('div'); pads.id = 'sbpads'; pads.innerHTML = '<button id="sb-use">USE</button><button id="sb-rot">⟳ TURN</button><button id="sb-brk">PICK UP</button><button id="sb-cpy">COPY</button>'; $('hud').appendChild(pads);
  for (const [id, fn] of [['sb-use', () => use()], ['sb-rot', () => rotate()], ['sb-brk', () => pickUp()], ['sb-cpy', () => copy()]]) $(id).addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); fn(); });
  let barKey = '';
  function drawBar(){
    const v = visible(), key = v.map(k => k + inv[k]).join() + '|' + sel;
    if (key === barKey) return; barKey = key;
    hb.innerHTML = v.map((k, i) => `<button data-k="${k}" class="${sel === k ? 'on' : ''}" title="${PROPS[k].name}"><i>${A.isTouch ? '' : i + 1}</i>${PROPS[k].icon}${PROPS[k].cat !== 'weapon' && inv[k] > 1 ? `<b>${inv[k]}</b>` : ''}</button>`).join('') + '<button class="inv" data-k="__inv" title="All items (I)">📦</button>';
    hb.querySelectorAll('button').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (b.dataset.k === '__inv') A.openPanel('items'); else select(sel === b.dataset.k ? '' : b.dataset.k); }));
    drawHelp();
  }
  function drawHelp(){
    const p = PROPS[sel], t = A.isTouch;
    help.style.display = p ? 'block' : 'none';
    pads.style.display = t && p ? 'flex' : 'none';
    if (!p) return;
    if (p.cat === 'weapon') help.textContent = `${p.icon} ${p.name} · ${t ? 'USE' : 'click or V'} to ${p.shot ? 'shoot' : 'swing'}`;
    else help.textContent = `${p.icon} ${p.name} ×${inv[sel] || 0} · ${t ? 'USE places it · TURN · PICK UP · COPY' : 'click or V place · R turn · X pick up · Z copy'}`;
    $('sb-rot').style.display = $('sb-cpy').style.display = p.cat === 'weapon' ? 'none' : '';
    $('sb-brk').style.display = p.cat === 'weapon' ? 'none' : '';
  }
  function select(k){ sel = PROPS[k] && inv[k] ? k : ''; barKey = ''; drawBar(); holdMine(); }
  drawBar();

  // ---------------- placed things ----------------
  const placed = new Map();              // id -> { id, k, x, y, z, h, o (owner), local (inside a home), mesh, col }
  const TALL = {};
  const heightOf = k => { if (TALL[k] == null){ const m = makeProp(k); TALL[k] = new THREE.Box3().setFromObject(m).max.y; } return TALL[k]; };
  let mine = readJ('pp-placed', []).filter(it => it && PROPS[it.k] && PROPS[it.k].cat !== 'weapon' && [it.x, it.y, it.z, it.h].every(Number.isFinite)).slice(0, 300);
  const saveMine = () => store.set('pp-placed', JSON.stringify(mine));
  const newId = () => Math.random().toString(36).slice(2, 9);
  function addMesh(it){
    if (placed.has(it.id)) removeMesh(it.id);
    const m = makeProp(it.k); m.position.set(it.x, it.y, it.z); m.rotation.y = it.h; scene.add(m);
    const P = PROPS[it.k];
    const col = !P.flat && !it.local ? world.addCollider({ x: it.x, z: it.z, hw: P.hw, hd: P.hd, c: Math.cos(it.h), s: Math.sin(it.h), br: Math.hypot(P.hw, P.hd), kind: 'prop' }) : null;
    placed.set(it.id, { ...it, mesh: m, col });
  }
  function removeMesh(id){ const p = placed.get(id); if (!p) return; scene.remove(p.mesh); p.mesh.traverse(o => o.geometry?.dispose()); if (p.col) world.removeCollider(p.col); placed.delete(id); }
  // when the game starts: my things inside homes come back here; my outside things go to the host
  function start(){
    for (const it of mine) if (it.local) addMesh({ ...it, o: A.myId() });
    const out = mine.filter(it => !it.local);
    if (out.length) A.toHost({ t: 'plAll', list: out.map(pack) });
  }
  const pack = it => [it.id, it.k, +it.x.toFixed(2), +it.y.toFixed(2), +it.z.toFixed(2), +it.h.toFixed(3)];

  // ---------------- the host keeps the list of everything placed outside ----------------
  const HP = new Map();
  const okItem = a => Array.isArray(a) && typeof a[0] === 'string' && a[0].length < 12 && PROPS[a[1]] && PROPS[a[1]].cat !== 'weapon' && a.slice(2, 6).every(Number.isFinite) && Math.abs(a[2]) < 400 && Math.abs(a[4]) < 400 && a[3] > -10 && a[3] < 300;
  const lastHit = new Map(), lastAtk = new Map();
  function hostHandle(id, p, d){
    if (d.t === 'pl' || d.t === 'plAll'){
      const list = (d.t === 'pl' ? [d.it] : Array.isArray(d.list) ? d.list : []).filter(okItem);
      let n = [...HP.values()].filter(x => x.o === id).length; const add = [];
      for (const a of list){ if (n >= 300) break; const key = id + ':' + a[0]; if (!HP.has(key)) n++; const it = [key, ...a.slice(1, 6), id]; HP.set(key, it); add.push(it); }
      if (add.length) A.broadcast({ t: 'pls', add });
      return true;
    }
    if (d.t === 'un'){ const key = id + ':' + String(d.id); if (HP.has(key)){ HP.delete(key); A.broadcast({ t: 'pls', del: [key] }); } return true; }
    if (d.t === 'atk'){
      const w = PROPS[d.w]; if (!w || w.cat !== 'weapon' || (lastAtk.get(id) || 0) > A.now() - w.cd * 0.6) return true;
      lastAtk.set(id, A.now());
      const n = [d.x, d.y, d.z, d.h, d.tx ?? 0, d.tz ?? 0].map(Number); if (!n.every(Number.isFinite)) return true;
      A.broadcast({ t: 'fx', id, w: d.w, a: n });
      return true;
    }
    if (d.t === 'hit'){
      const w = PROPS[d.w], tp = A.hostPlayers().get(String(d.to)); if (!w || w.cat !== 'weapon' || !tp || tp === p) return true;
      if ((lastHit.get(id) || 0) > A.now() - Math.min(0.2, w.cd * 0.5)) return true; lastHit.set(id, A.now());
      const pos = q => q.w ? [q.w[0], q.w[1]] : [q.s[0], q.s[1]], a = pos(p), b = pos(tp), dd = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (dd > w.range + 4) return true;                     // too far away: not a real hit
      const dmg = Math.max(1, Math.min(w.dmg, Number(d.dmg) || w.dmg));
      A.sendTo(String(d.to), { t: 'hurt', dmg, by: p.name, w: d.w, px: (b[0] - a[0]) / (dd || 1), pz: (b[1] - a[1]) / (dd || 1) });
      return true;
    }
    return false;
  }
  function hostWelcome(send){ if (HP.size) send({ t: 'pls', all: [...HP.values()] }); }
  function hostDrop(id){ const del = []; for (const [k, it] of HP) if (it[6] === id){ HP.delete(k); del.push(k); } if (del.length) A.broadcast({ t: 'pls', del }); }
  function hostReset(){ HP.clear(); }

  // ---------------- what the host tells me ----------------
  function fromHost(d){
    if (d.t === 'pls'){
      if (d.all){ for (const [id, p] of [...placed]) if (!p.local) removeMesh(id); for (const a of d.all) addArr(a); }
      for (const a of d.add || []) addArr(a);
      for (const id of d.del || []) removeMesh(id);
      return true;
    }
    if (d.t === 'fx'){ if (d.id !== A.myId()) otherAttack(d.id, d.w, d.a); return true; }
    if (d.t === 'hurt'){ const w = PROPS[d.w]; A.hurtMe(Number(d.dmg) || 1, `${String(d.by || '?').slice(0, 14)} hit you${w ? ' with the ' + w.name.toLowerCase() : ''}`, Number(d.px) || 0, Number(d.pz) || 0); return true; }
    return false;
  }
  function addArr(a){ if (!Array.isArray(a) || !PROPS[a[1]]) return; const [id, k, x, y, z, h, o] = a; addMesh({ id, k, x, y, z, h, o }); }

  // ---------------- placing, turning, picking up, copying ----------------
  let rot = 0;                          // extra turn in 45° steps
  const ghostMat = new THREE.MeshBasicMaterial({ color: '#7fe0a0', transparent: true, opacity: 0.45, depthWrite: false });
  const badMat = new THREE.MeshBasicMaterial({ color: '#ff6a5a', transparent: true, opacity: 0.45, depthWrite: false });
  let ghost = null, ghostK = '', ghostOk = false;
  const box = new THREE.BoxHelper(undefined, '#ffd060'); box.visible = false; scene.add(box);
  let target = null;
  const canBuild = () => A.playing() && A.onFoot() && !A.busy() && A.walker();
  function aim(){
    const w = A.walker(), P = PROPS[sel], fx = Math.sin(w.h), fz = Math.cos(w.h), d = P.hd + 1.1;
    const snap = v => Math.round(v * 4) / 4;
    const x = snap(w.x + fx * d), z = snap(w.z + fz * d), h = Math.round((w.h + Math.PI) / (Math.PI / 12)) * (Math.PI / 12) + rot * Math.PI / 4;
    const inside = A.indoor();
    let y = inside ? 0 : world.surfaceY(x, z);
    for (const p of placed.values()) if (!!p.local === inside && !PROPS[p.k].flat && Math.hypot(p.x - x, p.z - z) < Math.max(PROPS[p.k].hw, PROPS[p.k].hd) * 0.9) y = Math.max(y, p.y + heightOf(p.k));
    const ok = inside || (!world.isWater(x, z) && Math.max(Math.abs(x), Math.abs(z)) < A.LIMIT - 1);
    return { x, y, z, h, ok, local: inside };
  }
  function updateGhost(){
    const P = PROPS[sel];
    if (!P || P.cat === 'weapon' || !canBuild()){ if (ghost) ghost.visible = false; return; }
    if (ghostK !== sel){ if (ghost) scene.remove(ghost); ghost = makeProp(sel); ghost.traverse(o => { if (o.isMesh){ o.material = ghostMat; o.castShadow = false; o.receiveShadow = false; } }); ghostK = sel; scene.add(ghost); }
    const a = aim(); ghost.visible = true; ghost.position.set(a.x, a.y + 0.02, a.z); ghost.rotation.y = a.h;
    if (a.ok !== ghostOk){ ghostOk = a.ok; ghost.traverse(o => { if (o.isMesh) o.material = a.ok ? ghostMat : badMat; }); }
  }
  // the placed thing I am looking at (closest in front of me, within reach)
  function findTarget(){
    const w = A.walker(); if (!w || !canBuild()) return null;
    const fx = Math.sin(w.h), fz = Math.cos(w.h), inside = A.indoor(); let best = null, bd = 1e9;
    for (const p of placed.values()){
      if (!!p.local !== inside) continue;
      const dx = p.x - w.x, dz = p.z - w.z, d = Math.hypot(dx, dz); if (d > 3.4 + PROPS[p.k].hd) continue;
      const dot = (dx * fx + dz * fz) / (d || 1); if (dot < 0.25 && d > 1) continue;
      const score = d - dot * 1.5 - (ghost?.visible && Math.hypot(p.x - ghost.position.x, p.z - ghost.position.z) < 0.6 ? 2 : 0);
      if (score < bd){ bd = score; best = p; }
    }
    return best;
  }
  function place(){
    const P = PROPS[sel]; if (!P || P.cat === 'weapon' || !canBuild() || !(inv[sel] > 0)) return;
    const a = aim(); if (!a.ok){ feed('You cannot put that there'); return; }
    if (!A.throttle('place', 0.18)) return;
    const it = { id: newId(), k: sel, x: a.x, y: a.y, z: a.z, h: a.h, local: a.local || undefined };
    const k = sel; takeOne(k); mine.push(it); saveMine();
    if (it.local) addMesh({ ...it, o: A.myId() }); else A.toHost({ t: 'pl', it: pack(it) });
    A.event?.('place');
  }
  function pickUp(){
    if (!canBuild()) return; const p = target || findTarget(); if (!p) return;
    const own = p.local || p.o === A.myId();
    if (!own){ feed('That belongs to another player'); return; }
    const short = p.local ? p.id : p.id.split(':').slice(1).join(':');
    mine = mine.filter(it => it.id !== short); saveMine();
    if (p.local) removeMesh(p.id); else A.toHost({ t: 'un', id: short });
    give(p.k); feed(`${PROPS[p.k].icon} ${PROPS[p.k].name} is back in your items`);
  }
  function copy(){
    if (!canBuild()) return; const p = target || findTarget(); if (!p) return;
    if (inv[p.k] > 0){ toFront(p.k); rot = 0; const w = A.walker(); rot = Math.round(((p.h - (Math.round((w.h + Math.PI) / (Math.PI / 12)) * (Math.PI / 12))) / (Math.PI / 4)) % 8); feed(`Copied: ${PROPS[p.k].name} · place as many as you have`); }
    else feed(`${PROPS[p.k].name}: you have none · Thrift & Antiques sells it for ${PROPS[p.k].price} coins`);
  }
  function rotate(){ if (PROPS[sel] && PROPS[sel].cat !== 'weapon') rot = (rot + 1) % 8; }
  function use(){ const P = PROPS[sel]; if (!P) return false; if (P.cat === 'weapon') attack(); else place(); return true; }

  // ---------------- weapons ----------------
  const held = new Map();                // walker -> { g, k, swing }
  function setHeld(w, k){
    let h = held.get(w);
    if (h && h.k === k) return h;
    if (h){ w.g.remove(h.g); held.delete(w); }
    if (!k) return null;
    const g = new THREE.Group(), m = makeProp(k); g.add(m); g.position.set(-0.32, 0.86, 0.12); w.g.add(g);
    h = { g, k, swing: 0, show: 0 }; held.set(w, h); pose(h); return h;
  }
  function pose(h){ const P = PROPS[h.k], s = h.swing; if (P.shot){ h.g.rotation.set(Math.PI / 2 - 0.1 - s * 0.6, 0, 0); } else { const t = s > 0 ? Math.sin((1 - s) * Math.PI) : 0; h.g.rotation.set(0.35 + t * 1.9, 0, -0.2 + t * 0.9); } }
  function holdMine(){ const w = A.walker(); if (w) setHeld(w, PROPS[sel]?.cat === 'weapon' ? sel : ''); }
  // shots in the air: { m, x, y, z, vx, vy, vz, life, w, mine }
  const shots = [], bursts = [];
  const ballGeo = new THREE.SphereGeometry(1, 10, 8);
  const PAINT = ['#ff4a6a', '#4ad0ff', '#ffe04a', '#7aff6a', '#c46aff'];
  function nearestTarget(x, z, h, range, cone){
    let best = null, bd = 1e9;
    for (const [id, r] of A.others()){
      const px = r.walk ? r.walker?.x : r.x, pz = r.walk ? r.walker?.z : r.z; if (px == null) continue;
      const dx = px - x, dz = pz - z, d = Math.hypot(dx, dz); if (d > range || d < 0.2) continue;
      const dot = (dx * Math.sin(h) + dz * Math.cos(h)) / d; if (dot < cone) continue;
      if (d - dot * 3 < bd){ bd = d - dot * 3; best = { id, x: px, z: pz, d, y: r.walk ? (r.walker?.y ?? 0) : r.root.position.y }; }
    }
    return best;
  }
  function attack(){
    const P = PROPS[sel], w = A.walker(); if (!P || !canBuild() || !A.throttle('atk', P.cd)) return;
    const h = setHeld(w, sel); h.swing = 1;
    const y = (w.y ?? world.surfaceY(w.x, w.z)) + 1.15;
    if (!P.shot){
      // melee: hit whoever is right in front of me
      const t = nearestTarget(w.x, w.z, w.h, P.range, 0.45);
      A.toHost({ t: 'atk', w: sel, x: w.x, y, z: w.z, h: w.h });
      if (t) A.toHost({ t: 'hit', to: t.id, w: sel, dmg: P.dmg });
      A.sound?.('swing');
      return;
    }
    const t = nearestTarget(w.x, w.z, w.h, P.range, 0.93);      // a little aim help towards a player in front
    const tx = t ? t.x : w.x + Math.sin(w.h) * P.range * 0.6, tz = t ? t.z : w.z + Math.cos(w.h) * P.range * 0.6;
    A.toHost({ t: 'atk', w: sel, x: w.x, y, z: w.z, h: w.h, tx, tz });
    shoot(sel, w.x, y, w.z, w.h, tx, tz, t ? t.y + 1 : y - 0.2, true);
  }
  function shoot(k, x, y, z, h, tx, tz, ty, own){
    const P = PROPS[k], dx = tx - x, dz = tz - z, d = Math.hypot(dx, dz) || 1, T = d / P.shot;
    const col = P.ball === 'rand' ? PAINT[Math.random() * PAINT.length | 0] : P.ball;
    const m = new THREE.Mesh(ballGeo, new THREE.MeshBasicMaterial({ color: col, toneMapped: false })); m.scale.setScalar(P.r); scene.add(m);
    const sx = x + Math.sin(h) * 0.6, sz = z + Math.cos(h) * 0.6;
    shots.push({ m, x: sx, y, z: sz, vx: dx / d * P.shot, vz: dz / d * P.shot, vy: (ty - y) / T + 4.9 * T * (P.boom ? 0.6 : 0.3), g: P.boom ? 5.9 : 2.9, life: Math.min(3, T * 1.6 + 0.4), k, own, col, trail: P.boom ? 0 : -1 });
  }
  function otherAttack(id, k, a){
    const P = PROPS[k], r = A.others().get(id); if (!P) return;
    if (r?.walker){ const h = setHeld(r.walker, k); if (h){ h.swing = 1; h.show = 3; } }
    if (P.shot) shoot(k, a[0], a[1], a[2], a[3], a[4], a[5], a[1] - 0.2, false);
  }
  function burst(x, y, z, col, n, speed, life){
    const g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), vel = [];
    for (let i = 0; i < n; i++){ pos.set([x, y, z], i * 3); const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, s = speed * (0.6 + Math.random() * 0.4); vel.push([Math.sqrt(1 - u * u) * Math.cos(a) * s, u * s, Math.sqrt(1 - u * u) * Math.sin(a) * s]); }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.Points(g, new THREE.PointsMaterial({ color: col, size: 0.35, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }));
    scene.add(m); bursts.push({ m, vel, life, t: 0 });
  }
  const splatGeo = new THREE.CircleGeometry(0.35, 10);
  const splats = [];
  function splat(x, y, z, col){ const m = new THREE.Mesh(splatGeo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); m.rotation.x = -Math.PI / 2; m.position.set(x, y + 0.03, z); m.scale.setScalar(0.7 + Math.random() * 0.6); scene.add(m); splats.push({ m, t: 20 }); if (splats.length > 60){ const s = splats.shift(); scene.remove(s.m); } }
  function stepShots(dt){
    for (let i = shots.length - 1; i >= 0; i--){
      const s = shots[i], P = PROPS[s.k];
      s.vy -= s.g * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.life -= dt;
      s.m.position.set(s.x, s.y, s.z);
      if (P.boom && (s.trail += dt) > 0.03){ s.trail = 0; burst(s.x, s.y, s.z, '#ffb060', 3, 1.2, 0.35); }
      let hitId = null;
      if (s.own) for (const [id, r] of A.others()){ const px = r.walk ? r.walker?.x : r.x, pz = r.walk ? r.walker?.z : r.z, py = (r.walk ? r.walker?.y : r.root.position.y) ?? 0; if (px != null && Math.hypot(px - s.x, pz - s.z) < 0.8 && s.y > py - 0.3 && s.y < py + 2.2){ hitId = id; break; } }
      const gy = world.surfaceY(s.x, s.z), ground = s.y <= gy + 0.05;
      const wall = world.collide(s.x, s.z, 0.05).hit && s.y < gy + 4;
      if (hitId || ground || wall || s.life <= 0){
        if (hitId) A.toHost({ t: 'hit', to: hitId, w: s.k, dmg: P.dmg });
        if (P.boom){
          burst(s.x, s.y + 0.3, s.z, ['#ff5a5a', '#ffd060', '#7ad0ff', '#c47aff'][Math.random() * 4 | 0], 70, 9, 1.4); burst(s.x, s.y + 0.3, s.z, '#ffffff', 25, 5, 0.8);
          if (s.own) for (const [id, r] of A.others()){ if (id === hitId) continue; const px = r.walk ? r.walker?.x : r.x, pz = r.walk ? r.walker?.z : r.z; if (px != null && Math.hypot(px - s.x, pz - s.z) < 3.2) A.toHost({ t: 'hit', to: id, w: s.k, dmg: Math.round(P.dmg * 0.5) }); }
          A.sound?.('boom');
        } else if (P.splat) { if (ground || wall) splat(s.x, ground ? gy : s.y, s.z, s.col); burst(s.x, s.y, s.z, s.col, 10, 2.5, 0.4); }
        else burst(s.x, s.y, s.z, '#d8d4c8', 6, 1.5, 0.3);
        scene.remove(s.m); s.m.material.dispose(); shots.splice(i, 1);
      }
    }
    for (let i = bursts.length - 1; i >= 0; i--){
      const b = bursts[i]; b.t += dt; const p = b.m.geometry.attributes.position;
      for (let k = 0; k < b.vel.length; k++){ const v = b.vel[k]; v[1] -= 4 * dt; v[0] *= 1 - dt * 1.5; v[2] *= 1 - dt * 1.5; p.setXYZ(k, p.getX(k) + v[0] * dt, p.getY(k) + v[1] * dt, p.getZ(k) + v[2] * dt); }
      p.needsUpdate = true; b.m.material.opacity = Math.max(0, 1 - b.t / b.life);
      if (b.t >= b.life){ scene.remove(b.m); b.m.geometry.dispose(); b.m.material.dispose(); bursts.splice(i, 1); }
    }
    for (let i = splats.length - 1; i >= 0; i--){ const s = splats[i]; s.t -= dt; if (s.t < 3) s.m.material.opacity = Math.max(0, s.t / 3 * 0.9); if (s.t <= 0){ scene.remove(s.m); s.m.material.dispose(); splats.splice(i, 1); } }
  }

  // ---------------- every frame ----------------
  let tgtKey = null;
  function update(dt){
    const w = A.walker();
    document.body.classList.toggle('riding', !A.onFoot());
    if (w) holdMine();
    updateGhost();
    const tg = PROPS[sel]?.cat === 'weapon' ? null : findTarget();
    target = tg;
    if ((tg?.id || null) !== tgtKey){ tgtKey = tg?.id || null; if (tg){ box.setFromObject(tg.mesh); box.visible = true; } else box.visible = false; }
    for (const [ww, h] of held){
      if (h.swing > 0){ h.swing = Math.max(0, h.swing - dt * (PROPS[h.k].shot ? 5 : 3.6)); pose(h); }
      if (ww !== w && h.show > 0 && (h.show -= dt) <= 0){ ww.g.remove(h.g); held.delete(ww); }
    }
    stepShots(dt);
  }
  // keyboard: 1–9 pick from the hotbar, 0 empty hands, V use, R turn, X pick up, Z copy, I all items
  function key(e){
    if (e.repeat && e.code !== 'KeyV') return false;
    const m = /^Digit([0-9])$/.exec(e.code);
    if (m && !A.menuOpen()){ const n = +m[1]; if (n === 0) select(''); else { const k = visible()[n - 1]; if (k) select(sel === k ? '' : k); } return true; }
    if (e.code === 'KeyI'){ A.openPanel('items'); return true; }
    if (!canBuild()) return false;
    if (e.code === 'KeyV' && sel){ use(); return true; }
    if (e.code === 'KeyR' && sel){ rotate(); return true; }
    if (e.code === 'KeyX'){ pickUp(); return true; }
    if (e.code === 'KeyZ'){ copy(); return true; }
    return false;
  }

  // ---------------- the three big shops (and the item list), shown by life.js ----------------
  const coin = n => `${n} 🪙`;
  const shops = {
    dealer: {
      tabs: [['cars', 'Cars'], ['paint', 'Paint shop']],
      items(tab){
        if (tab === 'paint') return A.CAR_COLOURS.map(c => ({ id: c, icon: `<i class="sw" style="background:${c}"></i>🎨`, name: c === A.look.car ? 'Your colour' : 'Respray', sub: 'Changes the colour of all your cars', right: c === A.look.car ? '✓' : coin(150), own: c === A.look.car, dis: c === A.look.car || wallet.coins < 150 }));
        return A.CARS.map(k => { const K = A.KINDS[k], own = wallet.owned.includes(k), p = A.PRICES[k];
          return { id: k, icon: '🚗', name: K.label, sub: `${K.note} · top ${Math.round(K.boost * 3.6)} km/h`, right: own ? (A.look.kind === k ? 'Driving' : 'Drive') : coin(p), own, dis: !own && wallet.coins < p }; });
      },
      buy(id){
        if (A.CAR_COLOURS.includes(id)){ if (wallet.coins < 150 || A.look.car === id) return false; wallet.coins -= 150; saveWallet(); A.setLook({ car: id }); feed('🎨 Your cars have a fresh coat of paint'); return true; }
        const K = A.KINDS[id]; if (!K?.car) return false;
        if (!wallet.owned.includes(id)){ const p = A.PRICES[id]; if (wallet.coins < p) return false; wallet.coins -= p; wallet.owned.push(id); saveWallet(); feed(`🚗 You bought the ${K.label}! It is parked outside, press F to get in`); }
        A.setLook({ kind: id }); const D = A.world?.big?.dealer || world.big?.dealer; if (D) A.parkNear(D.x, D.z, D.h); A.closePanel(); return true;
      },
      note: tab => tab === 'paint' ? 'A respray costs 150 coins and works on every car you own.' : 'Powerful everyday cars. Drive with W/S/A/D, Space for the handbrake, H for the horn. Phones: the stick and BRAKE.',
    },
    thrift: {
      tabs: [['furniture', 'Furniture'], ['antique', 'Antiques'], ['clothes', 'Second-hand clothes']],
      items(tab){
        if (tab === 'clothes') return Object.entries(A.CLOTHES).filter(([, c]) => c.price > 0).map(([id, c]) => { const own = A.closet.owns(id), p = Math.round(c.price * 0.6);
          return { id: 'c:' + id, icon: `<i class="sw" style="background:${c.color}"></i>${{ hair: '💇', top: '👕', bottom: '👖', shoes: '👟', hat: '🧢' }[c.slot] || '👕'}`, name: c.name, sub: own ? 'In your wardrobe' : `Pre-loved · ${c.g === 'm' ? 'male' : 'female'} wardrobe`, right: own ? '✓' : coin(p), own, dis: own || wallet.coins < p }; });
        return Object.entries(PROPS).filter(([, p]) => p.cat === tab).map(([id, p]) => ({ id, icon: p.icon, name: p.name, sub: inv[id] ? `You have ${inv[id]}` : 'Place it anywhere, inside or out', right: coin(p.price), own: inv[id] > 0, dis: wallet.coins < p.price }));
      },
      buy(id){
        if (id.startsWith('c:')){ const k = id.slice(2), c = A.CLOTHES[k]; if (!c || A.closet.owns(k)) return false; const p = Math.round(c.price * 0.6); if (wallet.coins < p) return false; wallet.coins -= p; saveWallet(); A.closet.add(k); feed(`👕 ${c.name} is in your ${c.g === 'm' ? 'male' : 'female'} wardrobe`); return true; }
        const p = PROPS[id]; if (!p || p.cat === 'weapon' || wallet.coins < p.price) return false;
        wallet.coins -= p.price; saveWallet(); give(id); feed(`${p.icon} ${p.name} added to your items · pick it from the hotbar to place it`); return true;
      },
      note: tab => tab === 'clothes' ? 'Used clothes at 60% of the shop price. They go into your wardrobe.' : 'Everything goes to your items (the hotbar at the bottom). Pick it, then place it anywhere: in your home or outside.',
    },
    armory: {
      tabs: [['weapons', 'Weapons']],
      items(){ return Object.entries(PROPS).filter(([, p]) => p.cat === 'weapon').map(([id, p]) => { const own = inv[id] > 0;
        return { id, icon: p.icon, name: p.name, sub: `${p.shot ? 'Ranged' : 'Melee'} · ${p.dmg} damage${p.boom ? ' · explodes' : ''}${p.splat ? ' · paints the ground' : ''}`, right: own ? 'Owned' : coin(p.price), own, dis: own || wallet.coins < p.price }; }); },
      buy(id){ const p = PROPS[id]; if (!p || p.cat !== 'weapon' || inv[id] > 0 || wallet.coins < p.price) return false; wallet.coins -= p.price; saveWallet(); give(id); toFront(id); feed(`${p.icon} ${p.name} · it is in your hand (hotbar)`); return true; },
      note: () => 'Hits take health from other players. Nobody can hurt you inside your home.',
    },
    items: {
      tabs: [['all', 'Everything you own']],
      items(){ const list = Object.keys(inv); return list.length ? list.map(id => ({ id, icon: PROPS[id].icon, name: PROPS[id].name, sub: PROPS[id].cat === 'weapon' ? 'Weapon · tap to hold' : `×${inv[id]} · tap to put it in your hand`, right: sel === id ? 'In hand' : '', own: sel === id })) : []; },
      buy(id){ if (!inv[id]) return false; toFront(id); A.closePanel(); return true; },
      note: () => Object.keys(inv).length ? 'The first nine are on the hotbar (keys 1–9). Things you place come back here when you pick them up.' : 'Nothing yet. Thrift & Antiques sells furniture and antiques, the Armory sells weapons.',
    },
  };

  return { update, key, use, start, hostHandle, hostWelcome, hostDrop, hostReset, fromHost, shops, give, get selected(){ return sel; }, select, placed, inv };
}
