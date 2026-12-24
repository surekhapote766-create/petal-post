// Petal Post — everyday life: health, food and water, the bag and the fridge, Sakura Mart stores, homes you live in
// (with a real inside: kitchen, futon, wardrobe), cooking from ingredients, and missions that pay coins.
// Everything here is personal and kept on this device; the other players only see you come and go.
import * as THREE from 'three';
import { createInterior, INTERIOR } from './models/rooms.js';
import { CLOTHES, SLOT_NAMES } from './models/avatars.js';

// ---------------------------------------------------------------- what you can buy, eat and cook
// food: restores food (f), water (w) and health (hp)
export const GOODS = {
  onigiri:  { name: 'Onigiri', icon: '🍙', price: 15, f: 18, kind: 'food' },
  melonpan: { name: 'Melon pan', icon: '🍞', price: 20, f: 16, kind: 'food' },
  sando:    { name: 'Egg sando', icon: '🥪', price: 25, f: 22, kind: 'food' },
  karaage:  { name: 'Karaage stick', icon: '🍗', price: 30, f: 26, kind: 'food' },
  cupramen: { name: 'Cup ramen', icon: '🍜', price: 35, f: 30, w: 10, kind: 'food' },
  bento:    { name: 'Konbini bento', icon: '🍱', price: 60, f: 50, w: 5, hp: 5, kind: 'food' },
  water:    { name: 'Water bottle', icon: '💧', price: 10, w: 35, kind: 'food' },
  tea:      { name: 'Green tea', icon: '🍵', price: 15, w: 30, hp: 3, kind: 'food' },
  milk:     { name: 'Milk', icon: '🥛', price: 18, w: 22, f: 8, kind: 'food' },
  ramune:   { name: 'Ramune soda', icon: '🥤', price: 20, w: 28, kind: 'food' },
  vitamin:  { name: 'Vitamin drink', icon: '🧃', price: 45, w: 20, hp: 18, kind: 'food' },
  // ingredients: only good for cooking
  rice:     { name: 'Rice', icon: '🍚', price: 20, kind: 'ing' },
  egg:      { name: 'Eggs', icon: '🥚', price: 12, kind: 'ing' },
  nori:     { name: 'Nori sheets', icon: '🟩', price: 10, kind: 'ing' },
  tofu:     { name: 'Tofu', icon: '⬜', price: 15, kind: 'ing' },
  miso:     { name: 'Miso paste', icon: '🟫', price: 15, kind: 'ing' },
  negi:     { name: 'Green onion', icon: '🌱', price: 8, kind: 'ing' },
  noodles:  { name: 'Ramen noodles', icon: '🍝', price: 18, kind: 'ing' },
  chicken:  { name: 'Chicken', icon: '🐔', price: 35, kind: 'ing' },
  salmon:   { name: 'Salmon', icon: '🐟', price: 45, kind: 'ing' },
  cabbage:  { name: 'Cabbage', icon: '🥬', price: 12, kind: 'ing' },
  carrot:   { name: 'Carrot', icon: '🥕', price: 8, kind: 'ing' },
  roux:     { name: 'Curry roux', icon: '🧱', price: 25, kind: 'ing' },
  // home-cooked meals: far better than snacks
  m_tamago: { name: 'Tamagoyaki', icon: '🍳', f: 30, hp: 5, kind: 'meal' },
  m_onigiri:{ name: 'Fresh onigiri set', icon: '🍙', f: 40, hp: 5, kind: 'meal' },
  m_yasai:  { name: 'Yasai itame', icon: '🥗', f: 32, w: 8, hp: 10, kind: 'meal' },
  m_miso:   { name: 'Miso soup', icon: '🥣', f: 22, w: 40, hp: 12, kind: 'meal' },
  m_ramen:  { name: 'Home ramen', icon: '🍜', f: 65, w: 25, hp: 10, kind: 'meal' },
  m_curry:  { name: 'Curry rice', icon: '🍛', f: 80, hp: 15, kind: 'meal' },
  m_teishoku:{ name: 'Salmon teishoku', icon: '🍱', f: 75, w: 15, hp: 25, kind: 'meal' },
};
export const RECIPES = [
  { out: 'm_tamago', need: { egg: 2 } },
  { out: 'm_onigiri', need: { rice: 1, nori: 1 } },
  { out: 'm_yasai', need: { cabbage: 1, carrot: 1 } },
  { out: 'm_miso', need: { miso: 1, tofu: 1, negi: 1 } },
  { out: 'm_ramen', need: { noodles: 1, egg: 1, chicken: 1, negi: 1 } },
  { out: 'm_curry', need: { rice: 1, roux: 1, carrot: 1, chicken: 1 } },
  { out: 'm_teishoku', need: { rice: 1, salmon: 1, miso: 1 } },
];
const STOCK = { food: ['onigiri', 'melonpan', 'sando', 'karaage', 'cupramen', 'bento', 'water', 'tea', 'milk', 'ramune', 'vitamin'],
  ing: ['rice', 'egg', 'nori', 'tofu', 'miso', 'negi', 'noodles', 'chicken', 'salmon', 'cabbage', 'carrot', 'roux'] };

// ---------------------------------------------------------------- missions (a story chain, then repeating jobs)
const CHAIN = [
  { id: 'home', text: 'Go inside your home', hint: 'Walk to the door with the 🏠 sign and press F / tap ENTER', ev: 'enterHome', n: 1, pay: 30 },
  { id: 'mart', text: 'Buy something at Sakura Mart', hint: 'Find the green-and-pink Sakura Mart sign', ev: 'buy', n: 1, pay: 30 },
  { id: 'eat', text: 'Eat or drink something', hint: 'Open your 🎒 bag and tap an item', ev: 'eat', n: 1, pay: 20 },
  { id: 'deliver', text: 'Deliver an order', hint: 'Pick an order at a glowing shop', ev: 'deliver', n: 1, pay: 60 },
  { id: 'cook', text: 'Cook a meal in your kitchen', hint: 'Buy ingredients, then use the kitchen at home', ev: 'cook', n: 1, pay: 60 },
  { id: 'dress', text: 'Buy a piece of clothing', hint: 'Sakura Mart has a clothing rack', ev: 'buyClothes', n: 1, pay: 50 },
  { id: 'wear', text: 'Change clothes at your wardrobe', hint: 'The wooden chest in your home', ev: 'wear', n: 1, pay: 30 },
  { id: 'sleep', text: 'Sleep on your futon', hint: 'Rest at home to heal', ev: 'sleep', n: 1, pay: 40 },
  { id: 'pagoda', text: 'Visit the pagoda on the mountain', hint: 'Ride the mountain road to the summit', ev: 'pagoda', n: 1, pay: 80 },
  { id: 'bench', text: 'Sit on a bench at a scenic spot', hint: 'Benches are by the river and on the summit', ev: 'sit', n: 1, pay: 30 },
  { id: 'busy', text: 'Deliver 5 orders', ev: 'deliver', n: 5, pay: 150 },
  { id: 'chef', text: 'Cook 3 meals', ev: 'cook', n: 3, pay: 120 },
  { id: 'house', text: 'Buy a bigger house', hint: 'Houses marked “For sale” around the village', ev: 'buyHome', n: 1, pay: 300 },
  { id: 'crew', text: 'Deliver as a truck crew', hint: 'Needs a friend: one drives, one carries', ev: 'crew', n: 1, pay: 200 },
];
const JOBS = [
  { text: 'Deliver 3 orders', ev: 'deliver', n: 3, pay: 90 },
  { text: 'Cook 2 meals', ev: 'cook', n: 2, pay: 70 },
  { text: 'Eat or drink 3 times', ev: 'eat', n: 3, pay: 40 },
  { text: 'Deliver 2 premium orders', ev: 'premium', n: 2, pay: 120 },
  { text: 'Buy 4 things at Sakura Mart', ev: 'buy', n: 4, pay: 50 },
];

const CSS = `
#needs{display:flex;gap:9px;align-items:center}
#needs .nd{display:flex;align-items:center;gap:3px;font-size:13px}
#needs .nb{width:46px;height:7px;border-radius:4px;background:#0002;overflow:hidden}
#needs .nb i{display:block;height:100%;width:100%;border-radius:4px;transition:width .4s}
#needs .low{animation:lowpulse 1s infinite}
@keyframes lowpulse{50%{opacity:.35}}
#mission{max-width:260px;cursor:pointer;font-size:13px;line-height:1.25}
#mission b{color:#c8423c}
#prompt{position:absolute;left:50%;bottom:150px;transform:translateX(-50%);background:#2a2522d8;color:#fff;border-radius:14px;padding:8px 14px;font-size:14px;pointer-events:auto;display:none;white-space:nowrap;cursor:pointer}
#prompt kbd{background:#fffaf2;color:#3b2a22;border-radius:5px;padding:0 6px;margin-right:6px;font:inherit;font-weight:700}
body.touch #prompt{bottom:200px}
#lifep .card{max-width:640px}
#lifep .tabs{display:flex;gap:6px;margin:10px 0;flex-wrap:wrap}
#lifep .tabs button{flex:1;padding:9px;border-radius:12px;border:2px solid #e9d8bf;background:#fffaf2;font:inherit;font-weight:700;cursor:pointer;color:#5a4030;min-width:90px}
#lifep .tabs button.on{background:#2f7a4a;border-color:#2f7a4a;color:#fff}
#lifep .list{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:8px}
#lifep .it{display:flex;gap:8px;align-items:center;padding:8px 10px;border-radius:12px;border:2px solid #e9d8bf;background:#fffaf2;font:inherit;color:#3a2a20;cursor:pointer;text-align:left}
#lifep .it:disabled{opacity:.5;cursor:default}
#lifep .it .ic{font-size:24px;width:30px;text-align:center}
#lifep .it .ic .sw{display:block;width:26px;height:9px;border-radius:4px;margin:0 auto 2px;box-shadow:inset 0 0 0 1px #0003}
#lifep .it small{display:block;color:#8a6f55;font-size:11.5px}
#lifep .it .pr{margin-left:auto;font-weight:700;color:#7a5a2a;white-space:nowrap;font-size:13px}
#lifep .it.ok{border-color:#2f7a4a}
#lifep h3{margin:14px 0 6px;font-size:15px;color:#5a4030}
#lifep .ms{display:flex;gap:10px;align-items:center;padding:7px 4px;border-bottom:1px solid #f0e2cc;font-size:14px}
#lifep .ms.done{opacity:.5;text-decoration:line-through}
#lifep .ms.cur{font-weight:700}
#fade{position:fixed;inset:0;background:#120c10;opacity:0;pointer-events:none;transition:opacity .6s;z-index:30}
#fade.on{opacity:1}
#lowhp{position:fixed;inset:0;pointer-events:none;box-shadow:inset 0 0 90px 30px #c8203088;opacity:0;transition:opacity .5s;z-index:4}
body.indoor #minimap{visibility:hidden}
`;

export function createLife(A){
  const { $, esc, store, wallet, saveWallet, feed, world } = A;
  // ---------------- saved state ----------------
  const blank = () => ({ hp: 100, food: 80, water: 80, bag: { onigiri: 1, water: 1 }, fridge: { rice: 2, egg: 2, nori: 1 }, homes: [0], tier: 0, done: {}, prog: {}, job: 0, jobProg: 0, cooked: 0 });
  let L = (() => { try { return { ...blank(), ...JSON.parse(store.get('pp-life') || '{}') }; } catch { return blank(); } })();
  const clamp = v => Math.max(0, Math.min(100, Number(v) || 0));
  for (const k of ['hp', 'food', 'water']) L[k] = clamp(L[k]);
  for (const k of ['bag', 'fridge']) for (const id of Object.keys(L[k] || {})) if (!GOODS[id] || !(L[k][id] > 0)) delete L[k][id];
  L.homes = (Array.isArray(L.homes) ? L.homes : [0]).filter(t => INTERIOR[t]); if (!L.homes.includes(0)) L.homes.unshift(0);
  if (!L.homes.includes(L.tier)) L.tier = 0;
  if (typeof L.done !== 'object' || !L.done) L.done = {}; if (typeof L.prog !== 'object' || !L.prog) L.prog = {};
  const openMs = () => CHAIN.filter(m => !L.done[m.id]);
  let saveT = 0; const save = () => store.set('pp-life', JSON.stringify(L));

  // ---------------- the player homes: three of the village houses (the starter one is yours from the start) ----------------
  const H = A.houses, sp = world.spawn;
  const nearest = (x, z, skip) => { let b = -1, bd = 1e9; H.forEach((h, i) => { if (skip.includes(i)) return; const d = Math.hypot(h.x - x, h.z - z); if (d < bd){ bd = d; b = i; } }); return b; };
  const homeIdx = []; homeIdx[0] = nearest(sp.x + 20, sp.z + 20, []); homeIdx[1] = nearest(45, 25, homeIdx); homeIdx[2] = nearest(-30, -55, homeIdx);
  // the newer homes: the house of that style closest to the village centre
  for (let t = 3; t < INTERIOR.length; t++){ let b = -1, bd = 1e9; H.forEach((h, i) => { if (h.kind !== INTERIOR[t].kind || homeIdx.includes(i)) return; const d = Math.hypot(h.x, h.z); if (d < bd){ bd = d; b = i; } }); homeIdx[t] = b; }
  const homeTiers = homeIdx.map((i, t) => [i, t]).filter(([i]) => i >= 0);
  const HOMES = []; for (const [i, t] of homeTiers) HOMES[t] = { ...H[i], idx: i, tier: t };
  const reserved = new Set(homeTiers.map(([i]) => i));
  const signs = HOMES.map(h => { if (!h) return null; const s = A.label('🏠'); s.position.set(h.x, world.surfaceY(h.x, h.z) + 6.2, h.z); s.scale.set(3.2, 0.7, 1); A.scene.add(s); return s; });
  const signText = t => L.homes.includes(t) ? (L.tier === t ? '🏠 Your home' : `🏠 Your ${INTERIOR[t].name.toLowerCase()}`) : `For sale · ${INTERIOR[t].name} · ${INTERIOR[t].price} coins`;
  const lastSign = [];
  const refreshSigns = () => HOMES.forEach((h, t) => { if (!h) return; const txt = signText(t); if (lastSign[t] !== txt){ lastSign[t] = txt; A.setLabel(signs[t], txt, L.homes.includes(t) ? 'rgba(200,66,60,.92)' : 'rgba(255,250,242,.92)', L.homes.includes(t) ? '#fff' : '#3b2a22'); } });
  refreshSigns();
  const MARTS = world.marts, BIG = world.big || {};
  // the big shops out on the new roads: Sakura Motors (cars), Thrift & Antiques (furniture, antiques, old clothes), the Armory (weapons)
  const SHOPDEF = {
    dealer: { title: '🚗 Sakura Motors', prompt: 'Look at the cars · Sakura Motors', mark: ['#2f6fb0', 'Sakura Motors · cars'] },
    thrift: { title: '🪑 Thrift & Antiques', prompt: 'Shop at Thrift & Antiques', mark: ['#8a5a3a', 'Thrift & Antiques'] },
    armory: { title: '⚔️ Armory', prompt: 'Shop at the Armory', mark: ['#2a2522', 'Armory · weapons'] },
    items: { title: '📦 Your items', prompt: '' },
  };
  for (const [k, sh] of Object.entries(BIG)) if (SHOPDEF[k]) A.marker(sh.x, sh.z, SHOPDEF[k].mark[0], SHOPDEF[k].mark[1], 2.6, 7.5);
  MARTS.forEach(m => A.marker(m.x, m.z, '#3f9a5e', 'Sakura Mart', 1.9, 6));

  // ---------------- HUD ----------------
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const col = $('daychip').parentElement;
  const needs = document.createElement('div'); needs.className = 'chip'; needs.id = 'needs';
  needs.innerHTML = [['hp', '❤️', '#e0465a'], ['food', '🍙', '#e8a23c'], ['water', '💧', '#3a9ad9']].map(([k, ic, c]) => `<span class="nd" id="nd-${k}" title="${k}">${ic}<span class="nb"><i id="nb-${k}" style="background:${c}"></i></span></span>`).join('') + '<button id="bagbtn" data-s="🎒">🎒 Bag</button>';
  $('daychip').after(needs);
  const mission = document.createElement('div'); mission.className = 'chip'; mission.id = 'mission'; needs.after(mission);
  const prompt = document.createElement('div'); prompt.id = 'prompt'; $('hud').appendChild(prompt);
  const panel = document.createElement('div'); panel.id = 'lifep'; panel.className = 'panel dim'; panel.style.display = 'none';
  panel.innerHTML = '<div class="card wide"><div class="whead"><h2 id="lp-title"></h2><span class="coins">🪙 <b class="coinnum">0</b> coins</span><button class="btn alt" id="lp-close">Done</button></div><div class="tabs" id="lp-tabs"></div><div id="lp-body"></div><p class="sub" id="lp-note"></p></div>';
  document.body.appendChild(panel);
  const fade = document.createElement('div'); fade.id = 'fade'; document.body.appendChild(fade);
  const lowhp = document.createElement('div'); lowhp.id = 'lowhp'; document.body.appendChild(lowhp);
  $('lp-close').onclick = () => closePanel();
  $('bagbtn').onclick = () => openPanel('bag');
  mission.onclick = () => openPanel('journal');

  // ---------------- needs ----------------
  let warned = {};
  function drawNeeds(){
    for (const k of ['hp', 'food', 'water']){ $('nb-' + k).style.width = L[k] + '%'; $('nd-' + k).classList.toggle('low', L[k] < 20); }
    lowhp.style.opacity = L.hp < 25 ? String(0.4 + 0.4 * Math.sin(performance.now() / 300) ** 2) : '0';
  }
  function consume(id){
    const g = GOODS[id]; if (!g || !(L.bag[id] > 0) || g.kind === 'ing') return false;
    L.bag[id]--; if (!L.bag[id]) delete L.bag[id];
    L.food = clamp(L.food + (g.f || 0)); L.water = clamp(L.water + (g.w || 0)); L.hp = clamp(L.hp + (g.hp || 0));
    feed(`${g.icon} ${g.name}: ${[g.f && '+' + g.f + ' food', g.w && '+' + g.w + ' water', g.hp && '+' + g.hp + ' health'].filter(Boolean).join(', ')}`);
    event('eat'); save(); drawNeeds(); return true;
  }
  function damage(n, why){ if (indoor || n <= 0) return; L.hp = clamp(L.hp - n); drawNeeds(); if (L.hp <= 0) faint(why); }
  let fainting = false;
  function faint(why){
    if (fainting) return; fainting = true; closePanel();
    feed(`You fainted${why ? ' (' + why.toLowerCase() + ')' : ''}. A neighbour helped you home.`);
    A.loseCarry?.('You dropped the parcel when you fainted');
    fade.classList.add('on');
    setTimeout(() => { L.hp = 45; L.food = Math.max(L.food, 35); L.water = Math.max(L.water, 35); save(); drawNeeds(); enterHome(L.tier, true); fade.classList.remove('on'); fainting = false; }, 1200);
  }

  // ---------------- interiors (built the first time you go in, far outside the map) ----------------
  const rooms = [];
  const ORIGIN = t => ({ x: 1200 + t * 60, z: 1200 });
  function room(t){
    if (rooms[t]) return rooms[t];
    const r = createInterior(t), o = ORIGIN(t); r.root.position.set(o.x, 0, o.z); A.scene.add(r.root); r.ox = o.x; r.oz = o.z;
    r.root.traverse(m => { if (m.isMesh){ m.receiveShadow = false; m.castShadow = false; } });
    rooms[t] = r; return r;
  }
  let indoor = null;            // { t, r }
  function enterHome(t, woke){
    const w = A.walker(); if (!w) return;
    A.prepareIndoor();               // stand up, get off the vehicle, leave a truck crew
    const r = room(t); indoor = { t, r };
    w.x = r.ox + r.spots.door.x; w.z = r.oz + r.spots.door.z - 0.4; w.h = Math.PI; w.y = 0; w.g.visible = true;
    document.body.classList.add('indoor');
    if (!woke){ feed(`Welcome home · ${INTERIOR[t].name}`); event('enterHome'); }
    else feed('You wake up at home, a little better.');
    A.indoorChanged(true);
  }
  function leaveHome(){
    if (!indoor) return; const h = HOMES[indoor.t], w = A.walker(); indoor = null; document.body.classList.remove('indoor');
    w.x = h.x + Math.sin(h.h) * 0.6; w.z = h.z + Math.cos(h.h) * 0.6; w.h = h.h; w.y = undefined;
    A.indoorChanged(false);
  }
  // walking inside: keep inside the walls and out of the furniture
  function clampIndoor(w){
    const r = indoor.r, lx = Math.max(-r.hw, Math.min(r.hw, w.x - r.ox)), lz = Math.max(-r.hd, Math.min(r.hd, w.z - r.oz));
    let x = lx, z = lz;
    for (const s of r.solids){
      const dx = x - s.x, dz = z - s.z, ox = s.hw + 0.3 - Math.abs(dx), oz = s.hd + 0.3 - Math.abs(dz);
      if (ox > 0 && oz > 0){ if (ox < oz) x += Math.sign(dx || 1) * ox; else z += Math.sign(dz || 1) * oz; }
    }
    w.x = r.ox + x; w.z = r.oz + z;
  }
  const camP = new THREE.Vector3(), camL = new THREE.Vector3();
  function indoorCamera(cam, w, dt){
    const r = indoor.r, fx = Math.sin(w.h), fz = Math.cos(w.h);
    // behind the player, inside the room, just under the ceiling, looking a little down
    const lx = Math.max(-r.hw - 0.1, Math.min(r.hw + 0.1, w.x - r.ox - fx * 3.4)), lz = Math.max(-r.hd - 0.1, Math.min(r.hd + 0.1, w.z - r.oz - fz * 3.4));
    camP.set(r.ox + lx, 2.55, r.oz + lz);
    if (cam.position.distanceTo(camP) > 8) cam.position.copy(camP); else cam.position.lerp(camP, Math.min(1, dt * 5));
    camL.set(w.x + fx * 2.2, 0.55, w.z + fz * 2.2); cam.lookAt(camL);
    if (cam.fov !== 72){ cam.fov = 72; cam.updateProjectionMatrix(); }
  }

  // ---------------- what is near me: shown as a prompt, used by F / ENTER ----------------
  const near = (x, z, p, r) => Math.hypot(x - p.x, z - p.z) < r;
  function spot(){
    const w = A.walker(); if (!w || !A.onFoot()) return null;
    if (indoor){
      const r = indoor.r, lx = w.x - r.ox, lz = w.z - r.oz, S = r.spots;
      if (near(lx, lz, S.door, 1.3)) return { k: 'out', t: 'Go outside' };
      if (near(lx, lz, S.kitchen, 1.2)) return { k: 'cook', t: 'Cook in the kitchen' };
      if (near(lx, lz, S.fridge, 1.2)) return { k: 'fridge', t: 'Open the fridge' };
      if (near(lx, lz, S.futon, 1.4)) return { k: 'sleep', t: 'Sleep on the futon' };
      if (near(lx, lz, S.wardrobe, 1.2)) return { k: 'wardrobe', t: 'Open the wardrobe' };
      if (S.bath && near(lx, lz, S.bath, 1.3)) return { k: 'bath', t: 'Take a hot bath' };
      if (near(lx, lz, S.table, 1.3)) return { k: 'table', t: 'Sit at the table and eat' };
      return null;
    }
    for (const m of MARTS) if (near(w.x, w.z, m, 2.4)) return { k: 'mart', t: 'Shop at Sakura Mart' };
    for (const [k, sh] of Object.entries(BIG)) if (sh && near(w.x, w.z, sh, 3)) return { k: 'shop', t: SHOPDEF[k].prompt, shop: k };
    for (const [t, h] of HOMES.entries()) if (h && near(w.x, w.z, h, 1.9)) return L.homes.includes(t) ? { k: 'home', t: `Go inside · ${INTERIOR[t].name}`, home: t } : { k: 'buyhome', t: `Look at the ${INTERIOR[t].name} · ${INTERIOR[t].price} coins`, home: t };
    return null;
  }
  function interact(){
    const s = spot(); if (!s) return false;
    switch (s.k){
      case 'out': leaveHome(); break;
      case 'cook': openPanel('cook'); break;
      case 'fridge': openPanel('fridge'); break;
      case 'table': openPanel('bag'); break;
      case 'wardrobe': A.openWardrobe('clothes'); break;
      case 'sleep': sleep(); break;
      case 'bath': L.hp = clamp(L.hp + 20); L.water = clamp(L.water - 3); feed('♨️ A hot bath: +20 health'); drawNeeds(); save(); break;
      case 'mart': openPanel('mart'); break;
      case 'home': if (L.tier !== s.home){ L.tier = s.home; save(); refreshSigns(); } enterHome(s.home); break;
      case 'buyhome': openPanel('house', s.home); break;
      case 'shop': openPanel(s.shop); break;
    }
    return true;
  }
  let sleeping = false;
  function sleep(){
    if (sleeping) return; sleeping = true; fade.classList.add('on');
    const w = A.walker(), r = indoor.r, b = r.spots.futon.bed; w.x = r.ox + b.x; w.z = r.oz + b.z; w.lying = true;
    setTimeout(() => { L.hp = clamp(L.hp + 60); L.food = clamp(L.food - 6); L.water = clamp(L.water - 8); save(); drawNeeds(); feed('😴 You slept well: +60 health'); event('sleep'); }, 900);
    setTimeout(() => { fade.classList.remove('on'); w.lying = false; w.x = r.ox + r.spots.futon.x; w.z = r.oz + r.spots.futon.z; sleeping = false; }, 2200);
  }

  // ---------------- panels: bag, fridge, kitchen, store, house sale, journal ----------------
  let pan = '', tab = '', arg = null, cookBusy = false;
  const count = (box, id) => box[id] || 0;
  const addTo = (box, id, n = 1) => { box[id] = (box[id] || 0) + n; };
  const take = (box, id, n = 1) => { box[id] -= n; if (box[id] <= 0) delete box[id]; };
  const have = id => count(L.bag, id) + (indoor ? count(L.fridge, id) : 0);
  const effect = g => [g.f && `+${g.f} food`, g.w && `+${g.w} water`, g.hp && `+${g.hp} health`].filter(Boolean).join(' · ');
  function openPanel(p, a = null){ pan = p; arg = a; tab = SHOPDEF[p] ? '' : p === 'mart' ? (tab && ['food', 'ing', 'men', 'women'].includes(tab) ? tab : 'food') : ''; A.freeze(true); render(); panel.style.display = 'flex'; }
  function closePanel(){ if (!pan) return; pan = ''; panel.style.display = 'none'; A.freeze(false); }
  const itemBtn = (act, id, g, right, sub, dis) => `<button class="it" data-a="${act}" data-id="${id}"${dis ? ' disabled' : ''}><span class="ic">${g.icon}</span><span><b>${esc(g.name)}</b><small>${esc(sub)}</small></span><span class="pr">${right}</span></button>`;
  function render(){
    let title = '', tabs = '', body = '', note = '';
    if (pan === 'bag'){
      title = '🎒 Your bag';
      const list = Object.keys(L.bag);
      body = list.length ? '<div class="list">' + list.map(id => { const g = GOODS[id]; return itemBtn(g.kind === 'ing' ? (indoor ? 'stash' : 'none') : 'eat', id, g, '×' + L.bag[id], g.kind === 'ing' ? (indoor ? 'Ingredient · tap to put in fridge' : 'Ingredient · cook it at home') : effect(g) + (indoor ? '' : ''), g.kind === 'ing' && !indoor); }).join('') + '</div>' : '<p class="sub">Your bag is empty. Sakura Mart sells snacks, drinks and ingredients.</p>';
      note = indoor ? 'Tap food to eat it, or an ingredient to put it in the fridge.' : 'Tap food or a drink to have it now.';
    } else if (pan === 'fridge'){
      title = '🧊 Fridge';
      const list = Object.keys(L.fridge);
      body = '<h3>In the fridge</h3>' + (list.length ? '<div class="list">' + list.map(id => itemBtn('grab', id, GOODS[id], '×' + L.fridge[id], GOODS[id].kind === 'ing' ? 'Tap to take' : effect(GOODS[id]) + ' · tap to take')).join('') + '</div>' : '<p class="sub">Empty.</p>');
      const bl = Object.keys(L.bag);
      body += '<h3>In your bag</h3>' + (bl.length ? '<div class="list">' + bl.map(id => itemBtn('stash', id, GOODS[id], '×' + L.bag[id], 'Tap to put in the fridge')).join('') + '</div>' : '<p class="sub">Empty.</p>');
      note = 'The kitchen can cook straight from the fridge.';
    } else if (pan === 'cook'){
      title = '🍳 Kitchen';
      body = '<div class="list">' + RECIPES.map((r, i) => { const g = GOODS[r.out], ok = Object.entries(r.need).every(([id, n]) => have(id) >= n);
        const need = Object.entries(r.need).map(([id, n]) => `${GOODS[id].icon}${n > 1 ? '×' + n : ''}`).join(' ');
        return `<button class="it${ok ? ' ok' : ''}" data-a="cook" data-id="${i}"${ok && !cookBusy ? '' : ' disabled'}><span class="ic">${g.icon}</span><span><b>${esc(g.name)}</b><small>${need} → ${effect(g)}</small></span><span class="pr">${ok ? 'Cook' : 'Missing'}</span></button>`; }).join('') + '</div>';
      note = cookBusy ? 'Cooking…' : 'Uses ingredients from your bag and the fridge. Home cooking fills you up much more than snacks.';
    } else if (pan === 'mart'){
      title = '🌸 Sakura Mart';
      tabs = [['food', 'Food & drink'], ['ing', 'Ingredients'], ['men', "Men's clothes"], ['women', "Women's clothes"]].map(([k, l]) => `<button data-t="${k}" class="${tab === k ? 'on' : ''}">${l}</button>`).join('');
      if (tab === 'food' || tab === 'ing') body = '<div class="list">' + STOCK[tab].map(id => { const g = GOODS[id]; return itemBtn('buy', id, g, g.price + ' 🪙', g.kind === 'ing' ? `You have ${have(id) || count(L.bag, id)}` : effect(g), wallet.coins < g.price); }).join('') + '</div>';
      else { const gn = tab === 'men' ? 'm' : 'f';
        body = Object.entries(SLOT_NAMES).map(([slot, sn]) => { const its = Object.entries(CLOTHES).filter(([, c]) => c.g === gn && c.slot === slot && c.price > 0); if (!its.length) return '';
          return `<h3>${sn}</h3><div class="list">` + its.map(([id, c]) => { const own = A.closet.owns(id);
            return `<button class="it${own ? ' ok' : ''}" data-a="cloth" data-id="${id}"${own || wallet.coins < c.price ? ' disabled' : ''}><span class="ic"><i class="sw" style="background:${c.color}"></i>${{ hair: '💇', top: '👕', bottom: '👖', shoes: '👟', hat: '🧢' }[slot]}</span><span><b>${esc(c.name)}</b><small>${own ? 'In your wardrobe' : 'Goes to your ' + (gn === 'm' ? 'male' : 'female') + ' wardrobe'}</small></span><span class="pr">${own ? '✓' : c.price + ' 🪙'}</span></button>`; }).join('') + '</div>'; }).join('');
      }
      note = tab === 'men' || tab === 'women' ? 'Clothes go to the matching wardrobe. Change into them at your home wardrobe or from ☰ Rider & garage.' : 'Ingredients are for cooking at home. Food and drinks go in your bag.';
    } else if (pan === 'house'){
      const t = arg, I = INTERIOR[t]; title = `🏠 ${I.name}`;
      body = `<p>${I.desc ? I.desc : t === 1 ? 'A wooden townhouse with a bigger room, a tokonoma alcove with a scroll and a bonsai, a kitchen, a fridge, a futon and a wardrobe.' : 'The biggest home: a wide tatami room, an alcove, a full kitchen, a futon, a wardrobe and a wooden bath tub that restores health.'}</p>
        <p class="sub">Price: <b>${I.price} coins</b> · you have ${wallet.coins}. Your bag, fridge and clothes move with you.</p>
        <button class="btn" id="lp-buyhome"${wallet.coins < I.price ? ' disabled' : ''}>${wallet.coins < I.price ? `${I.price - wallet.coins} more coins needed` : `Buy for ${I.price} coins`}</button>`;
    } else if (SHOPDEF[pan]){
      const S = A.shops[pan]; title = SHOPDEF[pan].title;
      tabs = S.tabs.length > 1 ? S.tabs.map(([k, l]) => `<button data-t="${k}" class="${(tab || S.tabs[0][0]) === k ? 'on' : ''}">${l}</button>`).join('') : '';
      const tb = tab && S.tabs.some(([k]) => k === tab) ? tab : S.tabs[0][0];
      body = '<div class="list">' + S.items(tb).map(it => `<button class="it${it.own ? ' ok' : ''}" data-a="shopbuy" data-id="${it.id}"${it.dis ? ' disabled' : ''}><span class="ic">${it.icon}</span><span><b>${esc(it.name)}</b><small>${esc(it.sub)}</small></span><span class="pr">${it.right}</span></button>`).join('') + '</div>';
      note = S.note(tb);
    } else if (pan === 'journal'){
      title = '📜 Missions';
      const cur = openMs()[0];
      body = CHAIN.map(m => { const d = L.done[m.id], c = m === cur, p = L.prog[m.id] || 0; return `<div class="ms${d ? ' done' : c ? ' cur' : ''}"><span>${d ? '✅' : c ? '▶️' : '⬜'}</span><span>${esc(m.text)}${!d && m.n > 1 ? ` (${p}/${m.n})` : ''}${!d && m.hint ? `<br><small class="sub">${esc(m.hint)}</small>` : ''}</span><span class="pr" style="margin-left:auto">🪙 ${m.pay}</span></div>`; }).join('');
      if (!cur){ const j = JOBS[L.job % JOBS.length]; body += `<h3>Job board</h3><div class="ms cur"><span>▶️</span><span>${esc(j.text)} (${L.jobProg}/${j.n})</span><span class="pr" style="margin-left:auto">🪙 ${j.pay}</span></div>`; }
      note = 'Missions pay coins and can be done in any order. Finish them all to unlock the job board, with a new job every time.';
    }
    $('lp-title').textContent = title; $('lp-tabs').innerHTML = tabs; $('lp-tabs').style.display = tabs ? 'flex' : 'none'; $('lp-body').innerHTML = body; $('lp-note').textContent = note;
    A.showCoins();
    $('lp-tabs').querySelectorAll('button').forEach(b => b.onclick = () => { tab = b.dataset.t; render(); });
    $('lp-body').querySelectorAll('button[data-a]').forEach(b => b.onclick = () => act(b.dataset.a, b.dataset.id));
    if ($('lp-buyhome')) $('lp-buyhome').onclick = () => buyHome(arg);
  }
  function act(a, id){
    if (a === 'eat'){ consume(id); }
    else if (a === 'stash'){ if (L.bag[id] > 0){ take(L.bag, id); addTo(L.fridge, id); save(); } }
    else if (a === 'grab'){ if (L.fridge[id] > 0){ take(L.fridge, id); addTo(L.bag, id); save(); } }
    else if (a === 'buy'){ const g = GOODS[id]; if (g && wallet.coins >= g.price){ wallet.coins -= g.price; saveWallet(); addTo(L.bag, id); save(); feed(`Bought ${g.icon} ${g.name}`); event('buy'); } }
    else if (a === 'cloth'){ const c = CLOTHES[id]; if (c && !A.closet.owns(id) && wallet.coins >= c.price){ wallet.coins -= c.price; saveWallet(); A.closet.add(id); feed(`Bought ${c.name} · it is in your ${c.g === 'm' ? 'male' : 'female'} wardrobe`); event('buyClothes'); } }
    else if (a === 'cook'){ cook(RECIPES[id | 0]); return; }
    else if (a === 'shopbuy'){ const S = A.shops[pan]; if (S && S.buy(id)){ event('buyShop'); } }
    render();
  }
  function cook(r){
    if (!r || cookBusy || !Object.entries(r.need).every(([id, n]) => have(id) >= n)) return;
    for (const [id, n] of Object.entries(r.need)) for (let k = 0; k < n; k++){ if (L.bag[id] > 0) take(L.bag, id); else take(L.fridge, id); }
    cookBusy = true; render();
    setTimeout(() => { cookBusy = false; addTo(L.bag, r.out); L.cooked++; save(); feed(`🍳 You cooked ${GOODS[r.out].name}! It is in your bag.`); event('cook'); if (pan === 'cook') render(); }, 1400);
  }
  function buyHome(t){
    const I = INTERIOR[t]; if (!I || L.homes.includes(t) || wallet.coins < I.price) return;
    wallet.coins -= I.price; saveWallet(); L.homes.push(t); L.tier = t; save(); refreshSigns(); closePanel();
    feed(`🎉 You bought the ${I.name}! It is your home now.`); event('buyHome'); enterHome(t);
  }

  // ---------------- missions ----------------
  function event(ev, n = 1){
    const open = openMs();
    if (open.length){
      for (const m of open) if (m.ev === ev){ L.prog[m.id] = (L.prog[m.id] || 0) + n; if (L.prog[m.id] >= m.n){ L.done[m.id] = 1; delete L.prog[m.id]; wallet.coins += m.pay; saveWallet(); feed(`✅ Mission done: ${m.text} · +${m.pay} coins`); } }
    } else {
      const j = JOBS[L.job % JOBS.length]; if (j.ev !== ev) return drawMission();
      L.jobProg += n; if (L.jobProg >= j.n){ wallet.coins += j.pay; saveWallet(); feed(`✅ Job done: ${j.text} · +${j.pay} coins`); L.job++; L.jobProg = 0; }
    }
    save(); drawMission();
  }
  function drawMission(){
    const open = openMs(), m = open[0];
    if (m) mission.innerHTML = `📜 <b>Mission</b> ${esc(m.text)}${m.n > 1 ? ` (${L.prog[m.id] || 0}/${m.n})` : ''} · 🪙${m.pay}${open.length > 1 ? ` <small>+${open.length - 1} more</small>` : ''}`;
    else { const j = JOBS[L.job % JOBS.length]; mission.innerHTML = `📜 <b>Job</b> ${esc(j.text)} (${L.jobProg}/${j.n}) · 🪙${j.pay}`; }
  }

  // ---------------- every frame ----------------
  let pagodaT = 0, promptKey = '';
  function update(dt){
    if (!A.playing()) return;
    const w = A.walker();
    if (!indoor && !fainting){
      // food and water run down while you play (faster when running); empty means health runs down
      const run = A.onFoot() && A.running() ? 1.6 : 1;
      L.food = clamp(L.food - dt * 0.07 * run); L.water = clamp(L.water - dt * 0.1 * run);
      if (L.food <= 0 || L.water <= 0) damage(dt * (L.food <= 0 && L.water <= 0 ? 0.9 : 0.5), L.food <= 0 ? 'Hunger' : 'Thirst');
      else if (L.food > 50 && L.water > 50 && L.hp < 100) L.hp = clamp(L.hp + dt * 0.25);
      for (const k of ['food', 'water']){ if (L[k] < 20 && !warned[k]){ warned[k] = 1; feed(k === 'food' ? '🍙 You are getting hungry · eat something from your bag or Sakura Mart' : '💧 You are thirsty · get a drink'); } if (L[k] > 30) warned[k] = 0; }
      // the pagoda mission
      const f = A.onFoot() ? w : A.me();
      if (f && Math.hypot(f.x - world.hill.x, f.z - world.hill.z) < 24 && world.surfaceY(f.x, f.z) > world.hill.top - 4){ pagodaT += dt; if (pagodaT > 1){ pagodaT = -1e9; event('pagoda'); } }
      if (w && w.sit && !w.sitCounted){ w.sitCounted = true; event('sit'); } if (w && !w.sit) w.sitCounted = false;
    }
    saveT += dt; if (saveT > 5){ saveT = 0; save(); }
    drawNeeds();
    // the prompt for what is near
    const s = pan ? null : spot(), key = s ? s.t : '';
    if (key !== promptKey){ promptKey = key; prompt.style.display = s ? 'block' : 'none'; if (s) prompt.innerHTML = `<kbd>${A.isTouch ? 'ENTER' : 'F'}</kbd>${esc(s.t)}`; }
  }
  prompt.onclick = () => interact();
  drawNeeds(); drawMission();
  return {
    update, interact, damage, event, consume, clampIndoor, indoorCamera, leaveHome, enterHome, openPanel, closePanel,
    get indoor(){ return !!indoor; }, get busy(){ return !!pan || sleeping || fainting; }, get state(){ return L; }, reserved,
    homes: HOMES, save,
  };
}
