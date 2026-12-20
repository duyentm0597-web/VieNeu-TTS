// Bếp Âu – bản chơi thử 2: logic game + giao diện
import * as THREE from 'three';
import {
  W, L, NB, CITY_ICON, initWorld, inst, mat, canvasTex, makeCharacter, makeDish, makeTrash, buildCity, pickBuilding, play, removeCharacter, holdDish, toScreen, floorAt,
  buildNeighborhood, buildWarehouse, setShopLevel, setWarehouseFill, makeScooter, mountRider, makeTruck, setupTraffic, stepTraffic, makeCrate, camTo, makeProp, riderPose, shopShell, setShopName, setDoor, buildCounters, counterSlots, setSkin, buildKitchenItems, kitchenSlots,
} from './world.js';
import * as D from './data.js';
import * as A from './art.js';
import { drawDish } from './recipe-draw.js';
import { setupCityLife, stepCityLife } from './citylife.js';
import { Music } from './music.js';
// giờ mở cửa do người chơi chọn
const H = { get open() { return G.hours.open; }, get close() { return G.hours.close; }, get lastIn() { return G.hours.close - 45; } };

const $ = id => document.getElementById(id);
const SAVE_KEY = 'bepau_save_v1';
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pickOne = a => a[(Math.random() * a.length) | 0];
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export function fmt(v) {
  const s = v < 0 ? '−' : ''; v = Math.abs(v);
  if (v >= 1e9) return s + (v / 1e9).toLocaleString('vi-VN', { maximumFractionDigits: 2 }) + ' tỷ';
  if (v >= 1e6) return s + (v / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + ' tr';
  if (v >= 1e3) return s + Math.round(v / 1e3) + 'k';
  return s + Math.round(v) + 'đ';
}
export function fmtFull(v) { return (v < 0 ? '−' : '') + Math.round(Math.abs(v)).toLocaleString('vi-VN') + 'đ'; }
const neg = v => v ? '−' + fmtFull(v) : '0đ';
const hhmm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(Math.floor(m % 60)).padStart(2, '0');

// ---------- trạng thái ----------
let G = null;
const R = { customers: [], chefs: [], waiters: [], porters: [], shippers: [], cleaners: [], managers: [], assistants: [], drivers: [], rcust: [], peds: [], pedQueue: [], trashObjs: new Map(), claimed: new Set(), rushSeen: new Set(), inspector: null, orders: [], ready: [], vehicles: [], labels: new Map(),
  seats: [], tableObjs: new Map(), decorObjs: [], speed: 1, running: false, dayEnded: false, spawnAcc: 0, owner: null, thug: null };

function newGame(opt) {
  const d = D.DIFF[opt.diff];
  G = {
    v: 2, shop: opt.shop || 'Bếp Âu', name: opt.name || 'Nam', sex: opt.sex, age: opt.age, diff: opt.diff,
    money: d.capital, loan: d.loan, lot: null, day: 1, minute: 10 * 60 - 30, hours: { open: 10 * 60, close: 22 * 60 }, perks: {},
    rep: 50, prices: Object.fromEntries(Object.entries(D.DISHES).map(([k, v]) => [k, v.base])),
    menuOn: { pizza: true, pasta: true, steak: true },
    stock: { bot: 50, phomai: 70, cachua: 70, mi: 40, thitbo: 35, rau: 35 },
    staff: { chef: 5, waiter: 5, porter: 2, cleaner: 2, shipper: 0, manager: 0, driver: 1 }, crew: null, level: 1, warehouse: false, wholesale: {}, deliveries: [],
    tables: [], decor: [], kitchen: [], counters: [], counterStyle: 'mosaic', doorX: 6.9, doorSet: false, wall: 'stripe', floor: 'diamond', built: false,
    sat: Object.fromEntries(Object.keys(D.GROUPS).map(k => [k, 70])),
    recipes: [], trash: [], yards: [], dishware: 100, ads: [], tiktok: null,
    today: blankDay(), history: [], rival: { txt: '', until: 0, factor: 1 }, promoUntil: 0, thugAt: null, autoStock: true,
  };
}
function migrate(s) {
  if (!s.hours) s.hours = { open: 7 * 60, close: 22 * 60 }; s.perks = s.perks || {}; if (s.autoStock === undefined) s.autoStock = true;
  s.dishware = s.dishware ?? 100; s.level = s.level || 1; s.ads = s.ads || [];
  s.recipes = s.recipes || []; s.trash = s.trash || []; s.yards = s.yards || [];
  if (s.staff && s.staff.cleaner == null) s.staff.cleaner = 0;
  if (!s.counters) { s.counters = QUICK_COUNTERS.map(k => ({ ...k })); s.counterStyle = 'mosaic'; }
  if (!s.kitchen) { s.kitchen = DEFAULT_KITCHEN.map(k => ({ ...k })); s.doorX = 6.9; s.doorSet = true; s.wall = 'stripe'; s.floor = 'diamond'; s.built = true; }
  if (s.v === 2) { if (!s.crew) s.crew = null; return s; }
  s.v = 2; s.staff = { chef: s.staff?.chef || 2, waiter: s.staff?.waiter || 2, porter: 1, shipper: 0 };
  s.wholesale = s.pending || {}; delete s.pending; s.deliveries = [];
  s.tables = [0, 1, 2, 3, 4, 5].map(i => ({ slot: i, type: 'round2' })); s.decor = [];
  return s;
}
const QUICK_COUNTERS = [{ type: 'plain', x: -7 }, { type: 'prep', x: -5 }, { type: 'prep', x: -3 }, { type: 'plain', x: -1 }, { type: 'pass', x: 5 }];
const DEFAULT_KITCHEN = [{ type: 'grill', x: -8 }, { type: 'oven', x: -6 }, { type: 'rack', x: -4 }, { type: 'sink', x: -2 }, { type: 'stove', x: 0 }, { type: 'fridge', x: 2 }];
// ---------- bếp tự đặt, cửa, concept ----------
const kCount = t => (G.kitchen || []).filter(k => k.type === t).length;
const SVC_COLS = () => [9.0, L.laneX, 1.0, -4.2];
function svcCol(x) { return SVC_COLS().sort((a, b) => Math.abs(a - x) - Math.abs(b - x))[0]; }
function toPick(c) { const p = c.root.position; if (p.z < -2.4) return [{ x: p.x, z: -2.8 }]; const col = svcCol(p.x); return [{ x: col, z: Math.min(p.z, L.aisleZ) }, { x: col, z: -2.8 }]; }
function hasStation(st) { return kCount(st) > 0; }
function stationFor(st, c) {
  const list = G.kitchen.filter(k => k.type === st); if (!list.length) return null;
  let best = list[0], bn = 1e9;
  for (const k of list) { const n = R.chefs.filter(x => x !== c && x.station === k).length + Math.abs(k.x - c.root.position.x) * 0.01; if (n < bn) { bn = n; best = k; } }
  return best;
}
function guideState() {
  return {
    cook: ['oven', 'stove', 'grill'].some(hasStation), fridge: kCount('fridge') > 0, rack: kCount('rack') > 0, sink: kCount('sink') > 0,
    door: !!G.doorSet, tables: G.tables.length >= 2, prep: G.counters.some(k => k.type === 'prep'), pass: G.counters.some(k => k.type === 'pass'),
  };
}
const guideDone = () => Object.values(guideState()).every(Boolean);
function fxSum(key, cap) {
  let v = 0;
  for (const t of G.tables) v += D.FURN[t.type][key] || 0;
  for (const d of G.decor) v += D.FURN[d.type][key] || 0;
  if (key === 'happy' && themeMatch()) v += 2;
  return Math.min(cap, v);
}
function attractOf(g) { let v = 0; for (const d of G.decor) v += (D.FURN[d.type].attract || {})[g] || 0; return Math.min(0.4, v); }
function themeMatch() {
  const th = D.THEMES[G.theme]; if (!th || G.wall !== th.wall || G.floor !== th.floor || !G.tables.length) return false;
  return G.tables.every(t => t.type === th.t2 || t.type === th.t4);
}
function fxText(f) {
  const out = [];
  if (f.happy) out.push(`😊+${f.happy}`); if (f.patience) out.push(`⏳+${f.patience}p`);
  for (const [g, v] of Object.entries(f.attract || {})) out.push(`${D.GROUPS[g].icon || ''}+${Math.round(v * 100)}%`);
  return out.join(' ');
}
function fxLong(f) {
  const out = [`🌸 Độ đẹp +${f.beauty}`];
  if (f.happy) out.push(`😊 Khách vui hơn +${f.happy} điểm hài lòng`);
  if (f.patience) out.push(`⏳ Khách chịu chờ lâu hơn ${f.patience} phút`);
  for (const [g, v] of Object.entries(f.attract || {})) out.push(`🧲 Hút thêm ${Math.round(v * 100)}% khách ${D.GROUPS[g].name.toLowerCase()}`);
  if (f.seats) out.push(`🪑 ${f.seats} chỗ ngồi`);
  return out.join('<br>');
}
function updGuide() {
  if (!G || G.built) { $('guide').classList.add('hidden'); return; }
  const st = guideState(), done = guideDone();
  $('guide').classList.remove('hidden');
  $('guide').innerHTML = `<h4>🏗️ Tự xây quán đầu tiên</h4><div class="hint">Quán cấp 1 đang trống. Làm đủ các bước dưới đây rồi bấm mở cửa.</div>
    <ul class="gl">${D.GUIDE.map(g => `<li class="${st[g.id] ? 'ok' : ''}">${st[g.id] ? '✅' : '⬜'} ${g.text}</li>`).join('')}</ul>
    <div class="gb"><button class="btn sm" id="gBuild">🛠️ Mở chế độ xây dựng</button>
    <button class="btn sm ghost" id="gQuick">⚡ Xây mẫu nhanh (${fmt(quickCost())})</button>
    ${G.quickUndo ? `<button class="btn sm ghost" id="gUndo">↩️ Hoàn tác xây mẫu (hoàn ${fmt(G.quickUndo.cost)})</button>` : ''}
    <button class="btn sm mint" id="gOpen" ${done ? '' : 'disabled'}>🔔 Mở cửa đón khách</button></div>`;
  $('gBuild').onclick = () => { toggleBuild(true); BM.tab = !st.cook || !st.fridge || !st.rack || !st.sink ? 'kitchen' : !st.door ? 'door' : 'furn'; selectItem(null); renderCatalog(); };
  $('gQuick').onclick = quickBuild;
  if ($('gUndo')) $('gUndo').onclick = () => {
    const u = G.quickUndo; if (!u) return; if (R.customers.length) return toast('Đang có khách, không hoàn tác được');
    G.money += u.cost; G.today.furn -= u.cost; G.kitchen = u.kitchen; G.counters = u.counters; G.tables = u.tables; G.doorX = u.doorX; G.doorSet = u.doorSet; G.quickUndo = null;
    setDoor(G.doorX); buildKitchenItems(G.kitchen); buildCounters(G.counters, G.counterStyle); rebuildFurniture(); updHud(); updGuide(); if (BM.on) renderCatalog(); toast('↩️ Đã trả quán về như cũ và hoàn tiền');
  };
  $('gOpen').onclick = () => { if (!guideDone()) return; G.built = true; G.quickUndo = null; toggleBuild(false); updGuide(); setSpeed(1); toast('🔔 Quán Bếp Âu chính thức mở cửa!', 'good');
    const miss = Object.entries(D.DISHES).filter(([k, d]) => !hasStation(d.station)).map(([k, d]) => `${d.name} (cần ${D.KITCHEN[d.station].name.toLowerCase()})`);
    if (miss.length) setTimeout(() => toast('ℹ️ Chưa bán được: ' + miss.join(', ') + '. Mua thêm ở 🛠️ Xây dựng → Bếp.'), 600);
    save(true); };
}
const QUICK_TABLES = [{ slot: 0, type: 'square4' }, { slot: 1, type: 'dot4' }, { slot: 2, type: 'square4' }, { slot: 4, type: 'dot4' }];
function quickCost() {
  let c = 0; const have = t => G.kitchen.some(k => k.type === t);
  for (const k of DEFAULT_KITCHEN) if (!have(k.type)) c += D.KITCHEN[k.type].price;
  if (!G.doorSet) c += D.DOOR_PRICE;
  if (!G.counters.some(x => x.type === 'pass') || !G.counters.some(x => x.type === 'prep')) for (const k of QUICK_COUNTERS) if (!G.counters.some(x => Math.abs(x.x - k.x) < 0.5)) c += D.COUNTERS[k.type].price;
  if (G.tables.length < 2) for (const t of QUICK_TABLES) if (!G.tables.some(x => x.slot === t.slot)) c += D.FURN[t.type].price;
  return c;
}
function quickBuild() {
  const c = quickCost(); if (G.money < c) return toast('Không đủ tiền');
  G.quickUndo = { cost: c, kitchen: JSON.parse(JSON.stringify(G.kitchen)), counters: JSON.parse(JSON.stringify(G.counters)), tables: JSON.parse(JSON.stringify(G.tables)), doorX: G.doorX, doorSet: G.doorSet };
  G.money -= c; G.today.furn += c;
  if (!G.counters.some(x => x.type === 'pass') || !G.counters.some(x => x.type === 'prep')) for (const k of QUICK_COUNTERS) if (!G.counters.some(x => Math.abs(x.x - k.x) < 0.5)) G.counters.push({ ...k });
  for (const k of DEFAULT_KITCHEN) if (!G.kitchen.some(x => x.type === k.type)) { const x = G.kitchen.some(it => Math.abs(it.x - k.x) < 0.5) ? kitchenSlots().find(x => !G.kitchen.some(it => Math.abs(it.x - x) < 0.5)) : k.x; if (x != null) G.kitchen.push({ type: k.type, x }); }
  if (!G.doorSet) { G.doorSet = true; G.doorX = 6.9; setDoor(6.9); }
  if (G.tables.length < 2) for (const t of QUICK_TABLES) if (!G.tables.some(x => x.slot === t.slot)) G.tables.push({ ...t });
  buildKitchenItems(G.kitchen); buildCounters(G.counters, G.counterStyle); rebuildFurniture(); updHud(); updGuide(); if (BM.on) renderCatalog();
  toast('⚡ Đã xây xong quán mẫu. Bấm "Mở cửa đón khách" khi sẵn sàng.', 'good');
}
function blankDay() { return { ads: 0, train: 0, served: 0, lost: 0, rev: 0, ingBuy: 0, cogs: 0, tops: 0, wages: 0, util: 0, other: 0, fine: 0, tooPricey: 0, online: 0, furn: 0, invest: 0, cash0: G ? G.money : 0 }; }
function save(silent) {
  if (!G) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(G)); if (!silent) toast('Đã lưu game 💾', 'good'); } catch (e) { if (!silent) toast('Trình duyệt không cho lưu'); }
}
function loadSave() { try { const s = localStorage.getItem(SAVE_KEY); return s ? migrate(JSON.parse(s)) : null; } catch (e) { return null; } }

// ---------- giao diện chung ----------
function toast(msg, cls = '') {
  const t = document.createElement('div'); t.className = 'toast ' + cls; t.textContent = msg;
  $('toasts').appendChild(t); setTimeout(() => t.remove(), 3800);
  while ($('toasts').children.length > 3) $('toasts').firstChild.remove();
}
function modal(html, onClose) { $('mBody').innerHTML = html; $('modal').classList.remove('hidden'); modal.onClose = onClose || null; return $('mBody'); }
function closeModal() { $('modal').classList.add('hidden'); const f = modal.onClose; modal.onClose = null; if (f) f(); }
$('mClose').onclick = closeModal;
$('modal').addEventListener('pointerdown', e => { if (e.target.id === 'modal') closeModal(); });
function segVal(id) { return $(id).querySelector('.on').dataset.v; }
for (const id of ['segSex', 'segAge', 'segDiff']) $(id).addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  $(id).querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
  if (id === 'segDiff') $('diffInfo').textContent = D.DIFF[b.dataset.v].hint;
  if (id === 'segSex') { const n = $('inName'); if (['Nam', 'Lan'].includes(n.value)) n.value = b.dataset.v === 'f' ? 'Lan' : 'Nam'; }
});
$('diffInfo').textContent = D.DIFF.normal.hint;

// ---------- chọn đất ----------
function showLots() {
  $('start').classList.add('hidden'); $('lots').classList.remove('hidden');
  $('lotCap').textContent = fmt(G.money);
  $('lotList').innerHTML = D.LOTS.map(l => {
    const can = G.money >= l.price;
    const nb = D.NEIGHBORS[l.id].filter(n => n.type !== 'rival').slice(0, 4).map(n => n.name).join(', ');
    return `<div class="lot ${can ? 'can' : ''}">
      <div><h4>${l.name}${l.mid ? ' · <span class="tag">tầm trung</span>' : ''}</h4><div class="hint">${l.near} · ${l.area} m² · ${fmt(l.price / l.area)}/m²</div>
      <div class="hint">Xung quanh: ${nb}</div>
      <div class="tags">${l.tags.map(t => `<span class="tag">${t}</span>`).join('')}<span class="tag">👥 Lượng khách ${l.traffic}</span></div></div>
      <div><div class="price">${fmt(l.price)}</div><button class="btn sm" data-id="${l.id}" ${can ? '' : 'disabled'}>${can ? 'Mua' : 'Chưa đủ tiền'}</button></div>
      <div class="traffic"><i style="width:${l.traffic}%"></i></div></div>`;
  }).join('') + `<div class="note">Giá tham khảo từ bảng giá đất TP.HCM áp dụng từ 1/1/2026 và giá rao bán thị trường (ước tính). Tên phường theo địa giới mới từ 1/7/2025.</div>`;
  $('lotList').onclick = e => {
    const b = e.target.closest('button[data-id]'); if (!b) return;
    const l = D.LOTS.find(x => x.id === b.dataset.id);
    G.money -= l.price; G.lot = l.id; G.today.cash0 = G.money;
    $('lots').classList.add('hidden');
    startPlay(true);
  };
}
function lot() { return D.LOTS.find(l => l.id === G.lot); }

// ---------- bắt đầu ----------
function startPlay(fresh) {
  $('hud').classList.remove('hidden');
  $('sLot').textContent = '🏠 ' + lot().name + ' · ' + lot().near;
  buildNeighborhood(D.NEIGHBORS[G.lot]);
  setupCity();
  setShopLevel(G.level);
  const atBr = G.at && G.at !== 'main' && G.city && G.city.branches[G.at];
  setShopName((G.shop || 'Bếp Âu') + (atBr ? ' CN' + (Object.keys(G.city.branches).indexOf(G.at) + 1) : '')); if (atBr) $('sLot').textContent = '🏪 ' + branchName(G.at);
  L.benches = G.benches || 2; setDoor(G.doorX ?? 6.9); setSkin(G.wall || 'stripe', G.floor || 'diamond'); buildKitchenItems(G.kitchen); buildCounters(G.counters, G.counterStyle);
  buildWarehouse(G.warehouse);
  setupTraffic();
  rebuildFurniture();
  for (const m of R.trashObjs.values()) W.scene.remove(m); R.trashObjs.clear();
  for (const t of G.trash) spawnTrashMesh(t);
  for (const d of G.deliveries) for (const k in d.left) G.stock[k] = Math.min(cap(), G.stock[k] + d.left[k]);
  G.deliveries = [];
  R.owner = makeCharacter('owner', { female: G.sex === 'f' });
  R.owner.root.position.set(L.owner.x, 0, L.owner.z); R.owner.root.rotation.y = -Math.PI / 2;
  ensureCrew(); if (G.crew.some(m => m.arrive == null)) planDay(); syncStaff();
  R.running = true; R.dayEnded = false;
  setSpeed(1); Music.start(); updWh(); updGuide();
  if (!G.built) camTo(0, 0, 1);
  if (fresh) {
    save(true);
    setTimeout(() => {
      modal(`<h3>Chào ${G.sex === 'f' ? 'chị' : 'anh'} ${G.name}! 👋</h3>
      <div class="lead">${G.sex === 'f' ? 'Chị' : 'Anh'} vừa mua được mặt bằng ở ${lot().name}. Quán còn trống trơn: hãy tự xây bếp, đặt cửa, kê bàn ghế theo bảng hướng dẫn bên trái rồi mới mở cửa.</div>
      <div class="lead"> ${G.sex === 'f' ? 'Chị' : 'Anh'} ${G.age} tuổi, vốn còn ${fmt(G.money)}.</div>
      <div class="note">🚪 Khách đi bộ trên phố, đẩy cửa kính vào, chọn bàn, gọi món. Ăn xong ra quầy thu ngân trả tiền.<br>
      🏙️ Quanh quán có trường, văn phòng, chung cư… Mỗi nơi mang tới một kiểu khách. Bấm <b>Phố</b> để nhìn ra ngoài.<br>
      🛠️ Tab <b>Xây dựng</b>: mua thêm bàn ghế, cây, tranh, đèn. Quán đẹp thì khách thích hơn.<br>
      🧺 Đi chợ buổi sáng: xe chở hàng tới, nhân viên kho khuân vào bếp. Có tiền thì xây <b>kho</b> để nhập sỉ rẻ hơn.<br>
      🛵 Thuê <b>shipper</b> để nhận đơn online. Coi chừng quán đối thủ <b>Pizza Nhanh Ý</b> bên kia đường!<br>
      🧹 Khách ăn xong hay xả rác: nhân viên dọn dẹp sẽ nhặt. Quán dơ thì thanh tra tới phạt.<br>
      👨‍🍳 Tab <b>Thực đơn</b> → <b>Bếp sáng tạo</b>: tự chọn topping để tạo món riêng.<br>
      ⏰ Giờ tan ca văn phòng (17:00), giờ học sinh tan học: khách đổ tới rất đông.<br>
      🗺️ Bấm <b>Thành phố</b> để xem cả thành phố, các quán đối thủ và đất trống mua làm kho.<br>
      ⏩ Ở x1 một ngày dài 10 phút. Kéo chuột để xoay, lăn chuột để phóng to, giữ Shift kéo để di chuyển.</div>
      <div class="mfoot"><button class="btn" id="goBtn">${G.built ? 'Mở cửa đón khách' : 'Bắt đầu xây quán 🏗️'}</button></div>`);
      $('goBtn').onclick = () => { closeModal(); if (!G.built) $('gBuild').click(); };
    }, 300);
  }
}

// ---------- bàn ghế & trang trí ----------
function seatsForTable(slot, type) {
  const { x: tx, z: tz } = slot, A = L.aisleZ, out = [];
  const standZ = sz => sz < A ? sz + 1.3 : sz - 1.3;
  if (D.FURN[type].seats === 2) {
    for (const s of [-1, 1]) { const sx = tx + s * 1.2; out.push({ x: sx, z: tz, path: [{ x: sx, z: A }, { x: sx, z: tz }], stand: { x: sx, z: standZ(tz) }, dish: { x: tx + s * 0.42, z: tz }, dishY: 0.64, back: { x: s * 0.12, z: 0 } }); }
  } else {
    for (const s of [-1, 1]) { const sx = tx + s * 1.15; out.push({ x: sx, z: tz, path: [{ x: sx, z: A }, { x: sx, z: tz }], stand: { x: sx, z: standZ(tz) }, dish: { x: tx + s * 0.4, z: tz }, dishY: 0.64, back: { x: s * 0.12, z: 0 } }); }
    const ax = tx + 1.9;
    for (const s of [-1, 1]) { const sz = tz + s * 1.15; out.push({ x: tx, z: sz, path: [{ x: ax, z: A }, { x: ax, z: sz }, { x: tx, z: sz }], stand: { x: tx + 0.95, z: sz }, standPath: [{ x: ax, z: A }, { x: ax, z: sz }], dish: { x: tx, z: tz + s * 0.4 }, dishY: 0.64, back: { x: 0, z: s * 0.12 } }); }
  }
  return out;
}
function rebuildFurniture() {
  for (const o of R.tableObjs.values()) W.scene.remove(o.grp);
  R.tableObjs.clear();
  const oldSeats = R.seats; R.seats = [];
  for (const t of G.tables) {
    const slot = L.tableSlots[t.slot];
    const grp = new THREE.Group(); grp.position.set(slot.x, 0, slot.z); W.scene.add(grp);
    const F = D.FURN[t.type];
    grp.add(A.makeTable(F.theme, F.shape));
    if (F.grass) grp.add(A.grassMat(F.shape === 'round' ? 3.6 : 3.4, F.shape === 'round' ? 2.2 : 3.4));
    // giữa bàn: lọ hoa nhỏ, nến, lọ muối tiêu
    const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.2, 12), mat('#9fd8c3')); vase.position.set(0, 0.73, 0); grp.add(vase);
    for (let i = 0; i < 3; i++) { const fl = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), mat(['#f39aa8', '#f6dc8c', '#ffffff'][i])); fl.position.set((i - 1) * 0.05, 0.86 + (i % 2) * 0.04, (i % 2) * 0.04); grp.add(fl); }
    const cHold = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.05, 10), mat('#e2c26a', 0.3, { metalness: 0.5 })); cHold.position.set(0.16, 0.655, 0.1); grp.add(cHold);
    const cand = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.1, 8), mat('#fff8ef')); cand.position.set(0.16, 0.72, 0.1); grp.add(cand);
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 5), mat('#ffcf6b', 0.3, { emissive: '#ffb347', emissiveIntensity: 1 })); flame.scale.y = 1.6; flame.position.set(0.16, 0.79, 0.1); grp.add(flame);
    for (const [dx, c] of [[-0.12, '#ffffff'], [-0.2, '#5a4a42']]) { const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.08, 8), mat(c, 0.4)); sh.position.set(dx, 0.67, -0.12); grp.add(sh); }
    const seats = seatsForTable(slot, t.type);
    for (const s of seats) {
      const ry = Math.atan2(slot.x - s.x, slot.z - s.z);
      s.chair = A.makeChair(F.chair); s.chair.position.set(s.x - slot.x, 0, s.z - slot.z); s.chair.rotation.y = ry; s.chair.scale.set(1, 0.82, 1); grp.add(s.chair);
      // bộ đồ ăn cho mỗi chỗ: lót bàn, nĩa, dao, ly nước, khăn ăn
      const dx = s.dish.x - slot.x, dz = s.dish.z - slot.z, dl = Math.hypot(s.x - slot.x, s.z - slot.z) || 1;
      const ux = (slot.x - s.x) / dl, uz = (slot.z - s.z) / dl, px = -uz, pz = ux;
      const pm = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.008, 20), mat('#e8d3b8', 0.95)); pm.position.set(dx, 0.632, dz); grp.add(pm);
      for (const sd of [-1, 1]) { const ut = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.012, 0.22), mat('#d9dde2', 0.3, { metalness: 0.6 })); ut.position.set(dx + px * 0.3 * sd, 0.64, dz + pz * 0.3 * sd); ut.rotation.y = Math.atan2(ux, uz); grp.add(ut); }
      const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.038, 0.13, 10), mat('#d7eef7', 0.1, { transparent: true, opacity: 0.55 })); gl.position.set(dx + ux * 0.26 + px * 0.24, 0.7, dz + uz * 0.26 + pz * 0.24); grp.add(gl);
      const nap = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.015, 0.1), mat('#ffffff', 0.9)); nap.position.set(dx - px * 0.3 + ux * 0.14, 0.645, dz - pz * 0.3 + uz * 0.14); nap.rotation.y = 0.785; grp.add(nap);
      s.table = t; s.slot = slot; s.busy = null;
      const old = oldSeats.find(o => o.x === s.x && o.z === s.z && o.busy && o.table.slot === t.slot);
      if (old) { s.busy = old.busy; old.busy.seat = s; }
      R.seats.push(s);
    }
    if (t.broken) { grp.rotation.z = 0.22; grp.position.y = 0.15; }
    R.tableObjs.set(t, { grp, seats });
  }
  R.decorObjs.forEach(o => W.scene.remove(o.mesh)); R.decorObjs = [];
  for (const d of G.decor) R.decorObjs.push({ d, mesh: makeDecorMesh(d.type, d.x, d.z, d.r) });
  updSide();
}
const PAINTINGS = [];
function paintingTex(i) {
  if (PAINTINGS[i]) return PAINTINGS[i];
  const pal = [['#fbd3c4', '#f39aa8', '#9fd8c3', '#f6dc8c'], ['#cfe9f3', '#9fd3ef', '#f8c6a0', '#cfc2ee']][i % 2];
  PAINTINGS[i] = canvasTex(256, 320, (g, w, h) => {
    g.fillStyle = pal[0]; g.fillRect(0, 0, w, h);
    g.fillStyle = pal[3]; g.beginPath(); g.arc(w * 0.7, h * 0.3, 38, 0, 7); g.fill();
    g.fillStyle = pal[2]; g.beginPath(); g.moveTo(0, h * 0.75); g.quadraticCurveTo(w * 0.3, h * 0.5, w * 0.6, h * 0.7); g.quadraticCurveTo(w * 0.8, h * 0.6, w, h * 0.68); g.lineTo(w, h); g.lineTo(0, h); g.fill();
    g.fillStyle = pal[1]; g.fillRect(w * 0.22, h * 0.42, 10, h * 0.3); g.beginPath(); g.moveTo(w * 0.22 - 26, h * 0.5); g.lineTo(w * 0.22 + 5, h * 0.18); g.lineTo(w * 0.22 + 36, h * 0.5); g.fill();
  });
  return PAINTINGS[i];
}
function makeDecorMesh(type, x, z, r) {
  const f = D.FURN[type], g = new THREE.Group();
  if (f.custom) g.add(makeProp(f.custom)); else inst(f.model, 0, f.flat ? 0.02 : 0, 0, 0, f.s, g);
  if (f.wall) {
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(0.9 * f.s, 1.05 * f.s), new THREE.MeshStandardMaterial({ map: paintingTex(Math.round(Math.abs(z * 3)) % 2), roughness: 0.8 }));
    pic.position.set(0, 0, 0.06 * f.s); g.add(pic);
    g.position.set(x, 2.3, z);
  } else g.position.set(x, 0, z);
  g.rotation.y = r || 0; W.scene.add(g);
  return g;
}
function beauty() { let b = (G.level - 1) * 6 + (D.WALLS[G.wall]?.beauty || 0) + (D.FLOORS[G.floor]?.beauty || 0) + (themeMatch() ? D.THEME_BONUS : 0); for (const t of G.tables) b += D.FURN[t.type].beauty; for (const d of G.decor) b += D.FURN[d.type].beauty; return b; }
function seatCount() { return R.seats.filter(s => !s.table.broken).length; }
const beautyF = () => 1 + Math.min(0.5, beauty() / 70);
const beautyPrice = () => 1 + Math.min(0.3, beauty() / 140);

// ---------- nhân viên (mỗi người có kỹ năng riêng) ----------
const LISTS = { chef: 'chefs', waiter: 'waiters', porter: 'porters', cleaner: 'cleaners', shipper: 'shippers', manager: 'managers', assistant: 'assistants', driver: 'drivers' };
const skAvg = m => D.ROLE_SKILLS[m.role].reduce((a, k) => a + m.sk[k], 0) / 4;
export function wageOf(m) { return Math.round(D.STAFF[m.role].wage * (0.8 + skAvg(m) / 100 * 0.45) * (1 + (m.raise || 0) * 0.1) / 10000) * 10000; }
function genMember(role, q = 0) {
  const female = Math.random() < (role === 'porter' || role === 'shipper' ? 0.2 : 0.45);
  const given = pickOne(female ? D.NAMES_F : D.NAMES_M);
  const sk = {};
  for (const k of D.ROLE_SKILLS[role]) sk[k] = Math.round(clamp(rnd(18, 72) + q + rnd(-8, 8), 8, 95));
  const traits = [pickOne(D.TRAITS_GOOD)]; if (Math.random() < 0.6) traits.push(pickOne(D.TRAITS_BAD));
  if (traits.includes('Hay đi trễ')) sk.resp = Math.min(sk.resp, 34);
  return { id: 'm' + Math.random().toString(36).slice(2, 8), role, female, name: pickOne(D.SURNAMES) + ' ' + given, sk, traits, trainDay: 0, trains: 0, hired: G ? G.day : 1 };
}
function recount() {
  for (const k in LISTS) G.staff[k] = 0;
  for (const m of G.crew) G.staff[m.role]++;
}
function ensureCrew() {
  if (!G.crew) { G.crew = []; for (const [k, n] of Object.entries(G.staff)) for (let i = 0; i < n; i++) G.crew.push(genMember(k, 6)); }
  if (!G.cands) refreshCands();
  if (G.crew.some(m => m.shift == null)) autoShifts();
  recount();
}
function refreshCands() { G.cands = {}; for (const k in LISTS) G.cands[k] = [0, 1, 2].map(i => genMember(k, i === 2 ? 14 : 0)); G.candDay = G.day; }
const member = id => G.crew.find(m => m.id === id);
// lên lịch đi làm: trách nhiệm cao tới sớm ~20 phút, thấp đi trễ 5–10 phút; sức khỏe yếu dễ ốm
// ca làm: mỗi người làm tối đa 6 tiếng, chia đều khung giờ mở cửa
function shifts() {
  const len = H.close - H.open, n = Math.max(1, Math.ceil(len / 360)), step = len / n;
  return Array.from({ length: n }, (_, i) => ({ i, from: Math.round(H.open + step * i), to: Math.round(H.open + step * (i + 1)) }));
}
const shiftOf = m => { const S = shifts(); return S[Math.min(m.shift || 0, S.length - 1)]; };
const shiftTxt = s => `Ca ${s.i + 1} (${hhmm(s.from)}–${hhmm(s.to)})`;
// quản lý tự chia ca: rải đều từng vị trí cho mọi ca
function autoShifts() {
  const n = shifts().length;
  for (const role of Object.keys(LISTS)) G.crew.filter(m => m.role === role).forEach((m, i) => { m.shift = role === 'manager' || role === 'assistant' ? 0 : i % n; });
}
function shiftGaps() {
  const out = [];
  for (const s of shifts()) for (const role of ['chef', 'waiter']) if (!G.crew.some(m => m.role === role && shiftOf(m).i === s.i)) out.push(`${shiftTxt(s)} chưa có ${D.STAFF[role].name.toLowerCase()}`);
  return out;
}
// quản lý điều người từ ca dư sang ca thiếu (có người nghỉ ốm thì gọi người ca khác vào thay)
function coverShifts() {
  const S = shifts(), moved = [];
  for (const role of ['chef', 'waiter', 'cleaner', 'porter', 'driver', 'shipper', 'barista']) {
    const crew = G.crew.filter(m => m.role === role && !m.sick); if (!crew.length) continue;
    const by = S.map(st => crew.filter(m => m.start === st.from));
    for (const st of S) {
      if (by[st.i].length) continue;
      const donor = by.map((l, i) => [l, i]).filter(([l]) => l.length >= 2).sort((a, b) => b[0].length - a[0].length)[0];
      if (!donor) continue;
      const m = donor[0].pop(); by[st.i].push(m);
      m.start = st.from; m.leave = st.to; m.arrive = st.from - (m.sk.resp >= 70 ? 20 : m.sk.resp < 35 ? -rnd(5, 10) : rnd(0, 10));
      moved.push(`${m.name} (${D.STAFF[role].name.toLowerCase()}) sang ${shiftTxt(st)}`);
    }
  }
  if (moved.length) toast(`🧑‍💼 Quản lý điều người để ca nào cũng đủ: ${moved.join('; ')}`);
}
function planDay() {
  if (G.hoursNext) { G.hours = G.hoursNext; G.hoursNext = null; }
  if (hasMgr()) autoShifts();
  for (const m of [...G.crew]) {
    m.mor = clamp((m.mor ?? 70) - 1.6 + (G.perks.meal ? 0.8 : 0) + (G.perks.ins ? 0.8 : 0) + (m.trainDay >= G.day - 7 ? 0.4 : 0), 0, 100);
    if (m.mor < 15 && Math.random() < 0.3 && !(m.role === 'chef' && G.crew.filter(x => x.role === 'chef').length <= 1)) { G.crew = G.crew.filter(x => x !== m); toast(`😤 ${m.name} (${D.STAFF[m.role].name.toLowerCase()}) chán việc nên đã nghỉ ngang! Nhớ tăng lương, đãi ngộ, đào tạo cho nhân viên.`, 'bad'); continue; }
    if (m.mor < 30 && !m.morTold) { m.morTold = true; toast(`😞 ${m.name} đang chán việc (tinh thần ${Math.round(m.mor)}). ${hasMgr() ? 'Quản lý đề nghị tăng lương hoặc cho đi học.' : ''}`, 'bad'); }
    if (m.mor >= 40) m.morTold = false;
    m.sick = Math.random() < (100 - m.sk.health) / 100 * 0.07;
    const r = m.sk.resp - (m.mor != null && m.mor < 30 ? 20 : 0), st = shiftOf(m);
    m.start = st.from; m.leave = st.to;
    m.arrive = r >= 70 ? st.from - 20 - rnd(0, 4) : r < 35 ? st.from + rnd(5, 10) : st.from - rnd(0, 10);
    m.lateTold = false; m.fresh = false;
  }
  if (hasMgr()) coverShifts();
  recount(); syncStaff();
  const gaps = shiftGaps(); if (gaps.length) toast(`⚠️ ${gaps.join('; ')}. ${hasMgr() ? 'Quản lý đề nghị tuyển thêm.' : 'Vào tab Nhân viên để chia ca.'}`, 'bad');
  const sick = G.crew.filter(m => m.sick);
  if (sick.length) toast(`🤒 Hôm nay ${sick.map(m => m.name).join(', ')} bị ốm, xin nghỉ. Sức khỏe tốt thì ít ốm hơn.`, 'bad');
}
const onDuty = m => !m.sick && G.minute >= (m.arrive ?? 0) && G.minute < (m.leave ?? 9999);
function crewTick() {
  if (!G.crew) return;
  for (const m of G.crew) {
    const ch = R[LISTS[m.role]].find(c => c.member === m);
    if (ch && m.leave != null && G.minute >= m.leave && m.leave < H.close) { if (ch.state === 'idle') goOffShift(ch); continue; }
    if (!onDuty(m) || G.minute >= H.close) continue;
    if (ch) continue;
    addStaff(m, G.minute < (m.arrive ?? 0) + 40);
    if (m.arrive > (m.start ?? H.open) && !m.lateTold && !m.fresh) { m.lateTold = true; toast(`⏰ ${m.name} (${D.STAFF[m.role].name.toLowerCase()}) đi trễ ${Math.round(m.arrive - (m.start ?? H.open))} phút. Đào tạo Trách nhiệm để đi làm đúng giờ.`, 'bad'); }
  }
}
function dismiss(c) {
  for (const x of R.customers) if (x.taker === c) x.taker = null;
  const list = R[LISTS[c.kind]]; const i = list.indexOf(c); if (i >= 0) list.splice(i, 1);
  if (c.order) { R.orders.unshift(c.order); c.order.chef = null; }
  if (c.job && c.kind === 'waiter') { c.job.waiter = null; if (!R.ready.includes(c.job)) R.ready.unshift(c.job); }
  if (c.scooter) W.scene.remove(c.scooter);
  if (c.raw) W.scene.remove(c.raw);
  if (c.kind === 'cleaner' && c.job) { R.claimed.delete(c.job); c.job = null; }
  if (c.hold) holdDish(c, null);
  removeCharacter(c); dropLabel(c);
}
function syncStaff() {
  ensureCrew();
  for (const k in LISTS) for (const c of [...R[LISTS[k]]]) if (!G.crew.includes(c.member)) dismiss(c);
  crewTick();
}
function goOffShift(c) {
  // hết ca: đi bộ ra cửa rồi về
  c.state = 'offshift'; const west = c.kind === 'chef' || c.kind === 'porter';
  const list = R[LISTS[c.kind]]; const i = list.indexOf(c); if (i >= 0) list.splice(i, 1);
  R.leaving = R.leaving || []; R.leaving.push(c);
  if (c.scooter) { W.scene.remove(c.scooter); c.scooter = null; }
  const pts = c.kind === 'porter' ? [{ x: L.alleyX, z: 11.6 }] : west ? [{ x: L.kitchenDrop.x, z: L.kitchenDrop.z }, { x: L.backDoor.x + 0.4, z: L.backDoor.z }, { x: L.alleyX, z: L.backDoor.z }, { x: L.alleyX, z: 11.6 }] : [{ x: c.root.position.x, z: L.aisleZ }, { x: L.laneX, z: L.aisleZ }, ...EXIT_FROM_PAY()];
  pts.push({ x: west ? -40 : L.laneX + 24, z: 11.7 });
  walk(c, pts, () => { removeCharacter(c); dropLabel(c); R.leaving = R.leaving.filter(x => x !== c); });
}
function sendHome() { for (const c of R.leaving || []) { removeCharacter(c); dropLabel(c); } R.leaving = []; for (const k in LISTS) for (const c of [...R[LISTS[k]]]) dismiss(c); }
const spdMul = m => (m.mor != null && m.mor < 30 ? 0.85 : 1) * spdMul0(m);
const spdMul0 = m => { const s = m.sk.speed ?? 50, x = m.role === 'porter' ? (s + m.sk.lift) / 2 : m.role === 'cleaner' ? (s + m.sk.clean) / 2 : s; return 0.8 + x / 100 * 0.45; };
const cookMul = c => (c.member ? 1.35 - c.member.sk.cook / 100 * 0.6 : 1) * (kCount('rack') ? 0.9 : 1);
const drvMul = c => c.member ? 0.8 + c.member.sk.drive / 100 * 0.45 : 1;
function addStaff(m, walkIn) {
  const kind = m.role, list = R[LISTS[kind]];
  const used = new Set(list.map(c => c.idx));
  let i = 0; while (used.has(i)) i++;
  const c = makeCharacter(kind, { female: m.female });
  c.member = m; c.speed = kind === 'chef' || kind === 'waiter' ? 4.4 : 3.6;
  const spots = { chef: L.chefIdle, waiter: L.waiterIdle, porter: porterIdle(), shipper: L.shipperIdle, cleaner: L.cleanerIdle, manager: L.managerIdle, assistant: L.assistantIdle, driver: L.driverIdle }[kind];
  const spot = spots[i % spots.length];
  c.home = spot; c.idx = i; c.speed *= spdMul(m);
  const rot = kind === 'chef' ? Math.PI : kind === 'waiter' ? -Math.PI / 2 : kind === 'cleaner' ? Math.PI / 2 : 0;
  if (kind === 'shipper') {
    const p = L.scooterPark[i % 3]; c.park = p;
    c.scooter = makeScooter('#f6dc8c', true); c.scooter.position.set(p.x, 0.13, p.z); c.scooter.rotation.y = Math.PI / 2; W.scene.add(c.scooter);
  }
  list.push(c);
  if (!walkIn) { c.root.position.set(spot.x, 0, spot.z); c.root.rotation.y = rot; c.state = 'idle'; return; }
  // đi bộ từ ngoài đường vào: bếp & kho vào cửa sau, còn lại vào cửa chính
  c.state = 'arriving';
  const west = kind === 'chef' || kind === 'porter';
  const sx = west ? -36 - rnd(0, 6) : L.laneX + (Math.random() < 0.5 ? -1 : 1) * rnd(18, 26);
  c.root.position.set(sx, 0, 11.7);
  let pts;
  if (kind === 'porter') pts = [{ x: L.alleyX, z: 11.6 }, spot];
  else if (west) pts = [{ x: L.alleyX, z: 11.6 }, { x: L.alleyX, z: L.backDoor.z }, { x: L.backDoor.x + 0.4, z: L.backDoor.z }, { x: L.kitchenDrop.x, z: L.kitchenDrop.z }, spot];
  else pts = [{ x: L.laneX, z: 11.4 }, ...ENTER(), { x: spot.x, z: L.aisleZ }, spot];
  walk(c, pts, () => { c.state = 'idle'; c.root.rotation.y = rot; play(c, 'Idle_A'); });
}
// quản lý: đi một vòng xem bàn ghế, chén dĩa, rồi về chỗ
function managerTick(c) {
  if (c.state !== 'idle') return;
  c.nextPatrol = (c.nextPatrol ?? G.minute + 20);
  if (G.minute < c.nextPatrol) return;
  c.nextPatrol = G.minute + rnd(35, 60);
  if (!G.tables.length) return;
  const t = L.tableSlots[pickOne(G.tables).slot]; c.state = 'patrol';
  walk(c, [{ x: c.home.x, z: L.aisleZ }, { x: t.x, z: L.aisleZ }], () => {
    face(c, t.x, t.z); play(c, 'Interact', { once: true, ts: 0.8 });
    later(c, 4, () => walk(c, [{ x: c.home.x, z: L.aisleZ }, c.home], () => { c.state = 'idle'; face(c, 0, 10); play(c, 'Idle_A'); }));
  });
}
function porterIdle() { return G.warehouse ? L.porterIdle : [{ x: L.alleyX, z: -3.5 }, { x: L.alleyX, z: -2.2 }]; }

// ---------- di chuyển ----------
function later(c, gm, fn) { c.laterT = gm; c.laterFn = fn; }
function tickLater(c, gm) { if (c.laterFn) { c.laterT -= gm; if (c.laterT <= 0) { const f = c.laterFn; c.laterFn = null; f(); } } }
function walk(c, pts, onArrive, run) {
  c.path = pts.map(p => new THREE.Vector3(p.x, 0, p.z)); c.onArrive = onArrive;
  c.runSpeed = run ? 2 : 1;
  play(c, c.hold ? 'Holding_A' : run ? 'Running_A' : 'Walking_A');
}
function face(c, x, z) { c.root.rotation.y = Math.atan2(x - c.root.position.x, z - c.root.position.z); }
function stepChar(c, dt) {
  c.mixer.update(dt);
  if (!c.path.length) return;
  const p = c.root.position, t = c.path[0];
  const dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz), step = c.speed * (c.runSpeed || 1) * dt;
  if (d > 0.001) {
    const target = Math.atan2(dx, dz), cur = c.root.rotation.y;
    const diff = ((target - cur + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    c.root.rotation.y = cur + diff * Math.min(1, dt * 12);
  }
  if (d <= step) { p.set(t.x, 0, t.z); c.path.shift(); if (!c.path.length) { const f = c.onArrive; c.onArrive = null; if (f) f(); } }
  else { p.x += dx / d * step; p.z += dz / d * step; }
}
const ENTER = () => [{ x: L.laneX, z: 10.6 }, { x: L.laneX, z: 8.6 }, { x: L.laneX, z: 6.6 }, { x: L.laneX, z: L.aisleZ }];
const EXIT = () => [{ x: L.laneX, z: 6.6 }, { x: L.laneX, z: 8.6 }, { x: L.laneX, z: 10.6 }];
const EXIT_FROM_PAY = () => [{ x: L.paySpot.x, z: 6.6 }, ...EXIT()];

// ---------- khách ----------
function nbBoost() { const b = {}; for (const n of D.NEIGHBORS[G.lot]) { const g = D.NB_GROUP[n.type]; if (g) b[g] = (b[g] || 0) + 1; } return b; }
function pickGroup() {
  const mix = lot().mix, nb = nbBoost(); let tot = 0; const w = {};
  const rush = activeRush();
  const ag = adGroups();
  for (const k in mix) { w[k] = mix[k] * (ag[k] || 1) * (1 + attractOf(k)) * (1 + (nb[k] || 0) * 0.15) * (1 + rush.filter(r => r.g === k).reduce((a, r) => a + r.k - 1, 0)); tot += w[k]; }
  let r = Math.random() * tot; for (const k in w) { r -= w[k]; if (r <= 0) return k; } return 'vp';
}
// ---------- món ăn: 3 món gốc + món tự tạo ở Bếp sáng tạo ----------
const DISH_CACHE = new Map();
export function DISH(k) {
  let d = DISH_CACHE.get(k); if (d) return d;
  if (D.DISHES[k]) { const b = D.DISHES[k]; d = { ...b, kind: k, tops: [], key: k }; }
  else {
    const r = (G.recipes || []).find(r => r.id === k); if (!r) return DISH('pizza');
    const b = D.DISHES[r.base];
    d = { ...b, name: r.name, kind: r.base, tops: r.tops, key: k, custom: true, icon: b.icon };
    d.base = recipeBasePrice(r.base, r.tops);
  }
  d.ingCost = Object.entries(d.ing).reduce((s, [i, n]) => s + D.ING[i].price * n, 0);
  d.topCost = d.tops.reduce((s, t) => s + (D.TOPS[t]?.cost || 0), 0);
  if (d.custom) d.cook = d.cook + Math.min(6, d.tops.length * 0.35);
  d.cost = d.ingCost + d.topCost;
  DISH_CACHE.set(k, d); return d;
}
export function recipeBasePrice(base, tops) { return Math.round((D.DISHES[base].base + tops.reduce((s, t) => s + D.TOPS[t].cost * 2.6, 0)) / 1000) * 1000; }
function topsTxt(tops) { const c = {}; tops.forEach(t => c[t] = (c[t] || 0) + 1); return Object.entries(c).map(([t, n]) => D.TOPS[t].icon + ' ' + D.TOPS[t].name + (n > 1 ? ' ×' + n : '')).join(', '); }
// thêm cùng một topping nhiều lần: lần sau ít tác dụng hơn (×0.5 mỗi lần); trên 8 phần thì món bị "rối", khách giảm thích
export function recipeLike(base, tops, g) {
  const seen = {}; let sum = 0;
  for (const t of tops) { const n = seen[t] = (seen[t] || 0) + 1; sum += (D.TOPS[t]?.like[g] || 0) * Math.pow(0.5, n - 1); }
  const crowd = Math.max(0, tops.length - 8) * 0.04;
  return Math.max(0.1, D.GROUPS[g].like[base] * (1 + sum - crowd));
}
function dishLike(k, g) { const d = DISH(k); const r = d.custom && G.recipes.find(x => x.id === k); return recipeLike(d.kind, d.tops, g) * (r && G.day - r.day < 3 ? 1.4 : 1); }
function dishKeys() { return [...Object.keys(D.DISHES), ...(G.recipes || []).map(r => r.id)]; }
function pickDish(g) {
  const opts = dishKeys().filter(k => G.menuOn[k] && hasStation(DISH(k).station));
  if (!opts.length) return null;
  let tot = 0; const w = opts.map(k => { const v = dishLike(k, g) * Math.pow(DISH(k).base / G.prices[k], 2); tot += v; return v; });
  let r = Math.random() * tot; for (let i = 0; i < opts.length; i++) { r -= w[i]; if (r <= 0) return opts[i]; } return opts[0];
}
function hourCurve(m) { const h = m / 60; if (h < 8) return 0.35; if (h < 10.5) return 0.55; if (h < 13.5) return 1.5; if (h < 16.5) return 0.6; if (h < 20.5) return 1.55; return 0.6; }
function spawnRate() {
  const repF = 0.55 + G.rep / 100 * 0.9;
  const rival = G.day <= G.rival.until ? G.rival.factor : 1, promo = G.day <= G.promoUntil ? 1.25 : 1;
  const rush = 1 + Math.min(1.2, activeRush().reduce((a, r) => a + (r.k - 1), 0) * 0.4);
  return lot().traffic / 100 * 0.34 * hourCurve(G.minute) * repF * rival * promo * adsF() * D.DIFF[G.diff].traffic * beautyF() * rush * clamp(1 - dirt() * 0.015, 0.7, 1);
}
function fairPrice(dish, g) { return DISH(dish).base * D.GROUPS[g].fair * (DISH(dish).custom ? 1 + Math.max(0, dishLike(dish, g) / D.GROUPS[g].like[DISH(dish).kind] - 1) * 0.35 : 1) * (0.85 + G.rep / 100 * 0.35) * beautyPrice(); }
function spawnCustomer() {
  const tt = R.ttVisit && G.minute >= R.ttVisit.at ? R.ttVisit : null;
  const g = tt ? 'sv' : pickGroup(), dish = pickDish(g);
  if (!dish) return;
  const ratio = G.prices[dish] / fairPrice(dish, g);
  if (!tt && ratio > 1 && Math.random() < clamp((ratio - 1) * 1.6, 0, 0.95)) { G.today.tooPricey++; return; }
  if (!tt && R.shippers.length && Math.random() < 0.25) { placeOnline(dish, g); return; }
  const queueLen = R.customers.filter(c => c.state === 'queue' || c.state === 'toQueue').length;
  if (queueLen >= L.queue.length) { G.today.lost++; if (R.fullHintDay !== G.day) { R.fullHintDay = G.day; toast(hasMgr() ? '🧑‍💼 Quản lý: khách xếp hàng dài mà hết bàn. Nên mua thêm bàn ở 🛠️ Xây dựng hoặc nâng cấp quán.' : '🪑 Quán hết chỗ, khách bỏ đi! Bấm 🛠️ Xây dựng để mua thêm bàn ghế.', 'bad'); } return; }
  const c = makeCharacter('customer', { group: g });
  c.group = g; c.dish = dish; c.wait = 0; c.state = 'arrive';
  if (tt) { c.tiktok = tt.t; R.ttVisit = null; toast(`📱 TikToker ${tt.t.name} đã tới quán, đang quay video. Phục vụ cho tốt nhé!`, 'good'); }
  const side = Math.random() < 0.5 ? -1 : 1;
  c.root.position.set(L.laneX + side * rnd(18, 30), 0, 11.6 + rnd(-0.4, 0.4));
  R.customers.push(c);
  walk(c, [{ x: L.laneX + side * 1.2, z: 11.2 }, { x: L.laneX, z: 10.6 }], () => seatOrQueue(c));
}
function freeSeats() { return R.seats.filter(s => !s.busy && !s.table.broken); }
function seatOrQueue(c) {
  const free = freeSeats();
  if (free.length) {
    const s = pickOne(free); s.busy = c; c.seat = s; c.state = 'toSeat';
    walk(c, [...ENTER().slice(1), ...s.path], () => sit(c));
  } else {
    const q = R.customers.filter(x => x.state === 'queue' || x.state === 'toQueue').length;
    c.state = 'toQueue'; c.wait = 0;
    walk(c, [L.queue[Math.min(q, L.queue.length - 1)]], () => { if (c.state === 'toQueue') { c.state = 'queue'; sitQueue(c); } });
  }
}
function sit(c) {
  const s = c.seat; c.state = 'seated'; c.wait = 0;
  face(c, s.slot.x, s.slot.z);
  { const dx = s.slot.x - s.x, dz = s.slot.z - s.z, d = Math.hypot(dx, dz) || 1; c.root.position.set(s.x + dx / d * 0.22, 0.06, s.z + dz / d * 0.22); }
  play(c, 'Sit_Chair_Down', { once: true, onDone: () => { if (c.state !== 'leaving' && c.state !== 'paying') play(c, 'Sit_Chair_Idle'); } });
  let dish = c.dish;
  if (!hasIng(dish)) {
    const alt = dishKeys().filter(k => G.menuOn[k] && hasIng(k));
    if (!alt.length) { leave(c, 'out'); return; }
    dish = c.dish = pickOne(alt);
  }
  c.dish = dish; c.state = 'waitOrder'; c.orderAt = G.minute;
  // không có phục vụ trong ca thì khách tự gọi món ở quầy
  if (!R.waiters.some(w => w.state !== 'arriving')) placeOrder(c);
}
// phục vụ ghi món xong mới báo bếp
function placeOrder(c) {
  if (c.state !== 'waitOrder') return;
  if (!hasIng(c.dish)) { const alt = dishKeys().filter(k => G.menuOn[k] && hasIng(k)); if (!alt.length) { leave(c, 'out'); return; } c.dish = pickOne(alt); }
  useIng(c.dish);
  const o = { dish: c.dish, cust: c }; c.order = o; R.orders.push(o);
  c.state = 'waitFood'; c.taker = null;
}
function hasIng(k) { const ing = DISH(k).ing; return Object.keys(ing).every(i => G.stock[i] >= ing[i]); }
function useIng(k) {
  const d = DISH(k), ing = d.ing;
  for (const i in ing) { G.stock[i] -= ing[i]; if (G.stock[i] === 8) toast(`⚠️ Sắp hết ${D.ING[i].name.toLowerCase()}! Vào tab Nguyên liệu để mua thêm.`, 'bad'); }
  // giá vốn món: nguyên liệu lấy từ kho (tính theo giá chợ) + topping mua theo phần
  const ck = (G.boosts || []).reduce((a, b) => b.cogs && G.day <= b.until ? a * b.cogs : a, 1);
  G.today.cogs += d.ingCost * ck; G.money -= d.topCost; G.today.tops = (G.today.tops || 0) + d.topCost;
}

function leave(c, why) {
  if (c.state === 'leaving' || c.state === 'paying') return;
  const seated = ['seated', 'waitOrder', 'waitFood', 'eating'].includes(c.state);
  const inside = seated || c.state === 'toSeat';
  const paid = why === 'eat';
  c.state0 = c.state;
  c.state = paid ? 'paying' : 'leaving';
  if (!paid && c.tiktok) tiktokReview(c, 10);
  if (c.order) { c.order.cancel = true; R.orders = R.orders.filter(o => o !== c.order); }
  if (!paid && why !== 'close') {
    G.today.lw = G.today.lw || {}; G.today.lw[why + ':' + c.state0] = (G.today.lw[why + ':' + c.state0] || 0) + 1;
    G.today.lost++; { const d = Math.min(why === 'out' ? 0.5 : 0.35, Math.max(0, 15 - (G.today.repLost || 0))); G.today.repLost = (G.today.repLost || 0) + d; G.rep = clamp(G.rep - d, 0, 100); } bumpSat(c.group, why === 'out' ? 15 : 10);
    popAt(c.root.position, why === 'out' ? '😞 Hết món' : why === 'broken' ? '😱 Sợ quá' : '😠 Chờ lâu', true);
  }
  const go = () => {
    const s = c.seat; c.root.position.y = 0; if (s) c.root.position.set(s.x, 0, s.z);
    if (c.food) { W.scene.remove(c.food); c.food = null; }
    const back = s ? [...s.path].reverse().slice(1) : [];
    if (s && paid && Math.random() < Math.min(0.92, 0.35 + R.customers.length * 0.035)) dropTrash(s.stand.x, s.stand.z, s.standPath ? [...s.standPath, s.stand] : [{ x: s.stand.x, z: L.aisleZ }, s.stand]);
    if (s) { s.busy = null; c.seat = null; c.lastTable = s.table; }
    const tail = [{ x: L.laneX + (Math.random() < 0.5 ? -1.2 : 1.2), z: 11.2 }, { x: L.laneX + (Math.random() < 0.5 ? -30 : 30), z: 11.6 }];
    const done = () => { removeCharacter(c); R.customers = R.customers.filter(x => x !== c); dropLabel(c); };
    if (paid) {
      walk(c, [...back, { x: L.laneX, z: L.aisleZ }, L.paySpot], () => {
        face(c, L.cashier.x, L.cashier.z); play(c, 'Interact', { once: true, ts: 1.3 });
        play(R.owner, 'Interact', { once: true, ts: 1.3, onDone: () => play(R.owner, 'Idle_A') });
        later(c, 1.6, () => { pay(c); c.state = 'leaving'; walk(c, [...EXIT_FROM_PAY(), ...tail], done); });
      });
    } else if (inside) walk(c, [...back, { x: L.laneX, z: L.aisleZ }, ...EXIT(), ...tail], done);
    else walk(c, tail, done);
    pullQueue();
  };
  if (seated) play(c, 'Sit_Chair_StandUp', { once: true, onDone: go }); else go();
}
function pullQueue() {
  const q = R.customers.filter(x => x.state === 'queue' || x.state === 'toQueue');
  if (!q.length) return;
  if (freeSeats().length) { q[0].state = 'arrive'; seatOrQueue(q[0]); }
  R.customers.filter(x => x.state === 'queue').forEach((c, i) => { const t = L.queue[Math.min(i, L.queue.length - 1)]; if (Math.hypot(c.root.position.x - t.x, c.root.position.z - t.z) < 0.5) return; walk(c, [t], () => { if (c.state === 'queue') sitQueue(c); }); });
}
// khách chờ ngồi ghế băng trước quán (quay mặt ra đường)
function sitQueue(c) { const p = c.root.position; face(c, p.x, p.z + 5); p.set(p.x, 0.06, p.z + 0.22); play(c, 'Sit_Chair_Down', { once: true, onDone: () => { if (c.state === 'queue') play(c, 'Sit_Chair_Idle'); } }); }
function bumpSat(g, v) { G.sat[g] = G.sat[g] * 0.88 + v * 0.12; }
function pay(c) {
  const price = G.prices[c.dish];
  G.money += price; G.today.rev += price; G.today.served++;
  let s = 92 - Math.min(22, dirt() * 2.2) - Math.max(0, (c.waitTotal || 0) - 25) * 1.2 - Math.max(0, price / fairPrice(c.dish, c.group) - 1) * 90 + (G.rep - 50) * 0.15 + Math.min(8, beauty() / 4) + fxSum('happy', 15) + (c.serveSk != null ? (c.serveSk - 50) * 0.14 : 0) - (G.dishware < 30 ? (30 - G.dishware) * 0.5 : 0) - (c.lastTable && c.lastTable.cond < 40 ? (40 - c.lastTable.cond) * 0.3 : 0);
  wearTick(c);
  s = clamp(s, 0, 100);
  bumpSat(c.group, s);
  G.rep = clamp(G.rep + (s - G.rep) * 0.03, 0, 100);
  popAt(c.root.position, '+' + fmt(price) + (s > 80 ? ' 😋' : s < 40 ? ' 😕' : ''), false);
  if (c.tiktok) tiktokReview(c, s);
}

// ---------- khách của quán đối thủ bên kia đường ----------
function rivalInfo() { return { rep: 55, price: G.day <= G.rival.until && G.rival.factor < 1 ? 0.7 : 0.9 }; }
function rivalCustTick(gm) {
  const rs = W.rivalShop; if (!rs) return;
  if (R.rivalStaffFor !== rs.id) {
    for (const c of R.rivalStaff || []) removeCharacter(c);
    R.rivalStaffFor = rs.id;
    R.rivalStaff = rs.staff.map((p, i) => { const c = makeCharacter(i ? 'waiter' : 'chef', { female: i === 1 }); c.root.position.set(p.x, 0, p.z); c.model.position.y = rs.y; c.root.rotation.y = rs.f > 0 ? 0 : Math.PI; play(c, i ? 'Idle_A' : 'Working_A'); return c; });
  }
  for (const c of R.rcust) { tickLater(c, gm); if (c.state === 'eating') { c.eatLeft -= gm; if (c.eatLeft <= 0) rivalLeave(c); } }
  if (G.minute < H.open || G.minute >= H.lastIn) return;
  const ri = rivalInfo();
  R.rivalAcc = (R.rivalAcc || 0) + gm * 0.14 * hourCurve(G.minute) * (ri.rep / 55) / ri.price * (G.day <= G.rival.until ? 1.4 : 1);
  while (R.rivalAcc >= 1) {
    R.rivalAcc -= 1;
    const seat = rs.seats.find(x => !x.busy); if (!seat || R.rcust.length >= 16) break;
    const g = pickGroup(), c = makeCharacter('customer', { group: g }); c.group = g; c.seat = seat; seat.busy = c; c.state = 'toRival';
    const side = Math.random() < 0.5 ? -1 : 1;
    c.root.position.set(rs.outside.x + side * rnd(16, 26), 0, rs.outside.z + rnd(-0.3, 0.3));
    R.rcust.push(c); G.today.rivalServed = (G.today.rivalServed || 0) + 1;
    walk(c, [{ x: rs.outside.x, z: rs.outside.z }, rs.door], () => {
      c.model.position.y = rs.y;
      walk(c, [rs.inside, { x: seat.x, z: rs.inside.z }, { x: seat.x, z: seat.z }], () => {
        const f = seat.face, dx = f.x - seat.x, dz = f.z - seat.z, d = Math.hypot(dx, dz) || 1;
        face(c, f.x, f.z); c.root.position.set(seat.x + dx / d * 0.22, 0.06, seat.z + dz / d * 0.22);
        c.state = 'eating'; c.eatLeft = rnd(25, 45);
        play(c, 'Sit_Chair_Down', { once: true, onDone: () => { if (c.state === 'eating') play(c, 'Sit_Chair_Idle'); } });
      });
    });
  }
}
function rivalLeave(c) {
  const rs = W.rivalShop; c.state = 'leaving';
  play(c, 'Sit_Chair_StandUp', { once: true, onDone: () => {
    c.root.position.y = 0; c.seat.busy = null;
    walk(c, [{ x: c.seat.x, z: rs.inside.z }, rs.inside, rs.door], () => {
      c.model.position.y = 0;
      const side = Math.random() < 0.5 ? -1 : 1;
      walk(c, [rs.outside, { x: rs.outside.x + side * 28, z: rs.outside.z }], () => { removeCharacter(c); dropLabel(c); R.rcust = R.rcust.filter(x => x !== c); });
    });
  } });
}

// ---------- trợ lý kế toán: báo cáo kỳ, thuế, đề xuất ----------
const asM = () => G.crew && G.crew.find(m => m.role === 'assistant');
function periodReport() {
  const days = G.history.slice(-7); if (!days.length) return;
  const sum = k => days.reduce((a, d) => a + (d[k] || 0), 0);
  const csum = k => days.reduce((a, d) => a + ((d.costs || {})[k] || 0), 0);
  const rev = sum('rev'), tax = Math.round(rev * D.TAX_RATE / 1000) * 1000, a = asM();
  const profit = sum('profit');
  G.money -= tax; G.taxPaid = (G.taxPaid || 0) + tax;
  if (!a) {
    let fine = 0; if (Math.random() < 0.3) { fine = 3e6; G.money -= fine; }
    toast(`🧾 Nộp thuế kỳ này ${fmt(tax)} (4,5% doanh thu).${fine ? ' Tự khai sai nên bị phạt 3 tr. Thuê trợ lý kế toán để không bị sai sót!' : ''}`, fine ? 'bad' : '');
    return;
  }
  const row = (l, v, c) => `<tr><td>${l}</td><td class="${c || ''}">${v}</td></tr>`;
  const prevSpeed = R.speed; setSpeed(0);
  modal(`<h3>🧾 Báo cáo kỳ ${days[0].day}–${days.at(-1).day} (7 ngày)</h3><div class="lead">Trợ lý <b>${a.name}</b> tổng hợp. Kỳ sau báo cáo tiếp.</div>
    <table class="rep">
      ${row('Khách phục vụ', sum('served'))}${row('Khách bỏ về', sum('lost'))}
      <tr class="sec"><td colspan="2">Thu chi</td></tr>
      ${row('Doanh thu', '+' + fmtFull(rev), 'pos')}
      ${row('Giá vốn nguyên liệu', neg(sum('cogs') + sum('tops')), 'neg')}
      ${row('Lương nhân viên', neg(sum('wages')), 'neg')}
      ${row('Tiền điện', neg(csum('elec')), 'neg')}${row('Tiền nước', neg(csum('water')), 'neg')}${row('Gas', neg(csum('gas')), 'neg')}
      ${row('Mặt bằng', neg(csum('rent')), 'neg')}${row('Rác, wifi', neg(csum('trash') + csum('wifi')), 'neg')}
      ${sum('ads') ? row('Quảng cáo, TikToker', neg(sum('ads')), 'neg') : ''}${sum('train') ? row('Đào tạo', neg(sum('train')), 'neg') : ''}
      <tr class="tot"><td>Lãi kinh doanh 7 ngày</td><td class="${profit >= 0 ? 'pos' : 'neg'}">${fmtFull(profit)}</td></tr>
      <tr class="sec"><td colspan="2">Thuế (hộ kinh doanh ăn uống)</td></tr>
      ${row('GTGT 3% + TNCN 1,5% doanh thu', neg(tax), 'neg')}
      ${row('Đã nộp từ đầu game', fmtFull(G.taxPaid))}
    </table>
    <div class="note">💬 ${profit < 0 ? 'Kỳ này lỗ. Nên xem lại giá bán, số nhân viên mỗi ca và quảng cáo.' : rev > 0 && sum('cogs') / rev > 0.4 ? 'Giá vốn hơi cao (trên 40% doanh thu). Thử tăng giá nhẹ hoặc đổi nguồn hàng.' : 'Kỳ này làm ăn ổn. Có thể tính chuyện nâng cấp quán hoặc mở chi nhánh.'}</div>`, () => { if (!R.dayEnded) setSpeed(prevSpeed || 1); });
}
function suggestTick() {
  const a = asM(); if (!a || G.day - (G.suggDay || 0) < 4 || Math.random() < 0.5) return;
  G.suggDay = G.day;
  const goodP = 0.25 + a.sk.idea / 100 * 0.6, pool = D.SUGGESTIONS.filter(x => x.good === (Math.random() < goodP));
  const sg = pickOne(pool);
  const prevSpeed = R.speed; setSpeed(0);
  const b = modal(`<h3>💡 Đề xuất của trợ lý ${a.name}</h3><div class="lead">"${sg.t}"</div>
    <table class="rep"><tr><td>Chi phí</td><td>${fmtFull(sg.cost)}</td></tr></table>
    <div class="note">Trợ lý có Sáng kiến ${a.sk.idea}/100. Sáng kiến càng cao thì đề xuất càng hay, nhưng đôi khi vẫn tào lao. Bạn tự quyết.</div>
    <div class="mfoot"><button class="btn ghost" id="sgNo">Bỏ qua</button><button class="btn mint" id="sgYes" ${G.money < sg.cost ? 'disabled' : ''}>Duyệt</button></div>`, () => { if (!R.dayEnded) setSpeed(prevSpeed || 1); });
  $('sgNo').onclick = () => { closeModal(); toast('Đã bỏ qua đề xuất'); };
  $('sgYes').onclick = () => {
    G.money -= sg.cost; G.today.other += sg.cost;
    const e = sg.eff; if (e.rep) G.rep = clamp(G.rep + e.rep, 0, 100);
    if (e.traffic || e.cogs) { G.boosts = (G.boosts || []).filter(x => G.day <= x.until); G.boosts.push({ traffic: e.traffic, cogs: e.cogs, until: G.day + (e.days || 3) }); }
    closeModal();
    toast(sg.good ? `✅ "${sg.t}": hiệu quả! ${e.traffic > 1 ? `Khách tăng ${Math.round((e.traffic - 1) * 100)}% trong ${e.days} ngày.` : e.cogs ? `Giá vốn giảm ${Math.round((1 - e.cogs) * 100)}% trong ${e.days} ngày.` : ''}${e.rep > 0 ? ` Uy tín +${e.rep}.` : ''}` : `🤦 "${sg.t}": khách không thích. Uy tín ${e.rep}.`, sg.good ? 'good' : 'bad');
    updHud();
  };
}

// ---------- quản lý: quảng cáo, TikToker, hao mòn ----------
const mgrOn = () => R.managers.some(c => c.state !== 'arriving');
const hasMgr = () => G.crew && G.crew.some(m => m.role === 'manager');
const mgrM = () => G.crew && G.crew.find(m => m.role === 'manager');
const mktK = () => { const m = mgrM(); return m ? 0.7 + m.sk.mkt / 100 * 0.6 : 0.7; };
function adsF() {
  let f = 1;
  for (const a of G.ads || []) if (G.day <= a.until) f *= 1 + (D.ADS[a.k].k - 1) * a.eff;
  if (G.tiktok && G.day <= G.tiktok.until) f *= G.tiktok.mul;
  for (const b of G.boosts || []) if (b.traffic && G.day <= b.until) f *= b.traffic;
  return f;
}
function adGroups() {
  const out = {};
  for (const a of G.ads || []) if (G.day <= a.until) for (const [g, v] of Object.entries(D.ADS[a.k].groups)) out[g] = (out[g] || 1) * (1 + (v - 1) * a.eff);
  if (G.tiktok && G.day <= G.tiktok.until) out.sv = (out.sv || 1) * 1.3;
  return out;
}
function wearTick(c) {
  G.dishware = Math.max(0, (G.dishware ?? 100) - rnd(0.12, 0.22) * Math.max(0.4, 1 - kCount('sink') * 0.3));
  const t = c.lastTable; if (!t || !G.tables.includes(t)) return;
  t.cond = Math.max(0, (t.cond ?? 100) - rnd(0.12, 0.26));
  if (t.cond < 22 && !t.broken && Math.random() < 0.05) {
    t.broken = true; rebuildFurniture();
    toast(`🪑 Một bộ bàn ghế cũ quá đã gãy! ${hasMgr() ? 'Quản lý đã báo từ trước.' : 'Thuê quản lý để biết trước đồ nào sắp hư.'}`, 'bad');
  }
  if (hasMgr() && !R.wornTold && (t.cond < 35 || G.dishware < 35)) { R.wornTold = true; toast(`🧑‍💼 Quản lý báo: ${t.cond < 35 ? 'có bàn ghế đã cũ' : ''}${t.cond < 35 && G.dishware < 35 ? ', ' : ''}${G.dishware < 35 ? 'chén dĩa đã sứt mẻ' : ''}. Xem ở tab Quản lý.`, 'bad'); }
}
function tiktokReview(c, s) {
  const t = c.tiktok; c.tiktok = null;
  if (s >= 65) {
    G.rep = clamp(G.rep + t.stars * 2.2, 0, 100);
    G.tiktok = { name: t.name, until: G.day + 1 + t.stars, mul: 1 + t.stars * 0.09 * mktK() };
    toast(`🎬 ${t.name} khen quán hết lời! Video ${t.views} lượt xem. Uy tín +${Math.round(t.stars * 2.2)}, khách tăng ${Math.round((G.tiktok.mul - 1) * 100)}% trong ${t.stars + 2} ngày.`, 'good');
  } else {
    G.rep = clamp(G.rep - t.stars * 1.5, 0, 100);
    toast(`🎬 ${t.name} chê quán (${s < 30 ? 'phải chờ quá lâu' : 'món chưa ngon, phục vụ chưa tốt'}). Uy tín −${Math.round(t.stars * 1.5)}.`, 'bad');
  }
  popAt(c.root.position, s >= 65 ? '📱 Review 5 sao!' : '📱 Review chê', s < 65);
}
function condTag(v) { return v >= 60 ? `<span class="good">Tốt ${Math.round(v)}%</span>` : v >= 30 ? `<span style="color:#c99a3a">Cũ ${Math.round(v)}%</span>` : `<span class="bad">Sắp hư ${Math.round(v)}%</span>`; }
function tabMgr(resume) {
  const draw = () => {
    const m = mgrM(), on = !!m;
    const adRows = Object.entries(D.ADS).map(([k, a]) => {
      const run = (G.ads || []).find(x => x.k === k && G.day <= x.until);
      return `<div class="card crew"><div class="crewhd"><b>${a.icon} ${a.name}</b><span class="wage">${fmt(a.cost)}</span></div><div class="meta">${a.desc} Chạy ${a.days} ngày, khách tăng khoảng ${Math.round((a.k - 1) * 100 * mktK())}%.</div>
        <div class="crewft"><button class="mini" data-ad="${k}" ${!on || run || G.money < a.cost ? 'disabled' : ''}>${run ? `Đang chạy tới ngày ${run.until}` : 'Chạy quảng cáo'}</button></div></div>`;
    }).join('');
    const ttRows = D.TIKTOKERS.map((t, i) => `<div class="ttrow"><b>${t.name}</b><span class="stars">${'★'.repeat(t.stars)}<i>${'★'.repeat(5 - t.stars)}</i></span><span class="meta">${t.views} lượt xem</span><span class="wage">${fmt(t.cost)}</span><button class="mini" data-tt="${i}" ${!on || R.ttVisit || G.money < t.cost ? 'disabled' : ''}>Mời</button></div>`).join('');
    const tables = G.tables.map((t, i) => `<div class="ttrow"><b>${D.FURN[t.type].icon} ${D.FURN[t.type].name}</b><span>${t.broken ? '<span class="bad">Đã gãy</span>' : on ? condTag(t.cond ?? 100) : '<span class="meta">?</span>'}</span><span></span><span class="wage">${fmt(D.FURN[t.type].price * 0.5)}</span><button class="mini" data-rep="${i}">Thay mới</button></div>`).join('');
    const body = modal(`<h3>🧑‍💼 Quản lý</h3>
      ${on ? `<div class="lead">Quản lý <b>${m.name}</b> (Ngoại giao ${m.sk.deal}, Tiếp thị ${m.sk.mkt}). Ngoại giao cao thì dễ thuyết phục thanh tra bỏ qua lỗi nhỏ. Tiếp thị cao thì quảng cáo hiệu quả hơn.</div>`
        : `<div class="note">Chưa có quản lý. Vào tab Nhân viên → Quản lý để tuyển. Có quản lý mới chạy quảng cáo, mời TikToker và biết đồ nào đã cũ.</div>`}
      <h4>🔧 Bàn ghế & chén dĩa</h4>
      <div class="ttrow"><b>🍽️ Bộ chén dĩa, ly, dao nĩa</b><span>${on ? condTag(G.dishware) : '<span class="meta">?</span>'}</span><span></span><span class="wage">${fmt(D.DISHWARE_COST)}</span><button class="mini" data-dish="1">Thay mới</button></div>
      ${tables}
      <div class="meta">Bàn ghế mòn dần theo số khách ngồi, quá cũ sẽ gãy. Chén dĩa cũ làm khách kém hài lòng.</div>
      <h4>📣 Quảng cáo</h4>${adRows}
      <h4>📱 Mời TikToker tới review</h4>
      <div class="meta">TikToker tới ăn như khách thường. Phục vụ nhanh, món ngon thì được khen và khách kéo tới nhiều ngày. Phục vụ tệ thì bị chê, mất uy tín. Tên các TikToker là hư cấu.</div>
      ${G.tiktok && G.day <= G.tiktok.until ? `<div class="note">🎬 Video của ${G.tiktok.name} đang hot tới ngày ${G.tiktok.until}.</div>` : ''}${R.ttVisit ? '<div class="note">📱 Đang chờ TikToker tới quán…</div>' : ''}
      ${ttRows}`, resume);
    body.onclick = e => {
      const b = e.target.closest('button'); if (!b || b.disabled) return;
      if (b.dataset.ad) {
        const a = D.ADS[b.dataset.ad]; if (G.money < a.cost) return toast('Không đủ tiền');
        G.money -= a.cost; G.today.ads += a.cost;
        G.ads = (G.ads || []).filter(x => G.day <= x.until); G.ads.push({ k: b.dataset.ad, until: G.day + a.days - 1, eff: mktK() });
        toast(`${a.icon} Quản lý đã chạy ${a.name.toLowerCase()} ${a.days} ngày`, 'good');
      } else if (b.dataset.tt) {
        const t = D.TIKTOKERS[+b.dataset.tt]; if (G.money < t.cost) return toast('Không đủ tiền');
        G.money -= t.cost; G.today.ads += t.cost;
        R.ttVisit = { t, at: Math.max(G.minute, H.open) + rnd(15, 60) };
        toast(`📱 Đã hẹn ${t.name} (${t.stars}★). Sẽ ghé quán trong khoảng 1 giờ tới.`, 'good');
      } else if (b.dataset.dish) {
        if (G.money < D.DISHWARE_COST) return toast('Không đủ tiền');
        G.money -= D.DISHWARE_COST; G.today.furn += D.DISHWARE_COST; G.dishware = 100; toast('🍽️ Đã thay bộ chén dĩa mới', 'good');
      } else if (b.dataset.rep) {
        const t = G.tables[+b.dataset.rep], c = D.FURN[t.type].price * 0.5; if (G.money < c) return toast('Không đủ tiền');
        G.money -= c; G.today.furn += c; t.cond = 100; t.broken = false; rebuildFurniture(); toast('🪑 Đã thay bộ bàn ghế mới', 'good');
      }
      updHud(); draw();
    };
  };
  draw();
}

// ---------- đơn online ----------
function placeOnline(dish, g) {
  if (!hasIng(dish)) return;
  useIng(dish);
  R.orders.push({ dish, online: true, group: g, wait: 0 });
  G.today.online++;
}

// ---------- bếp ----------
function chefTick(c) {
  if (c.state !== 'idle' || !R.orders.length) return;
  const o = R.orders.shift(); o.chef = c; c.order = o; c.state = 'toStation';
  const st = stationFor(DISH(o.dish).station, c);
  if (!st) { o.cancel = true; c.order = null; c.state = 'idle'; return; }
  const busyAt = R.chefs.filter(x => x !== c && x.station === st).length; c.station = st;
  const sx = st.x + (busyAt ? (busyAt % 2 ? 0.7 : -0.7) : 0);
  // bước 1: sơ chế ở quầy chế biến (nhìn ra phía khách), bước 2: nấu ở lò/bếp
  const pl = L.prepLine, used = R.chefs.filter(x => x !== c && x.prepX != null).map(x => x.prepX);
  const spots = []; for (const k of G.counters.filter(k => k.type === 'prep')) spots.push(k.x - 0.5, k.x + 0.5);
  if (!spots.length) spots.push(st.x);
  const free = spots.filter(x => !used.some(u => Math.abs(u - x) < 0.6));
  const px = (free.length ? free : spots).sort((a, b) => Math.abs(a - st.x) - Math.abs(b - st.x))[0];
  c.prepX = px;
  walk(c, [{ x: px, z: pl.z - 0.8 }], () => {
    if (o.cancel) { c.prepX = null; c.order = null; c.station = null; return chefHome(c); }
    face(c, px, 10); c.state = 'prepping'; c.prepLeft = DISH(o.dish).cook * 0.3 * cookMul(c);
    const kd = DISH(o.dish).kind, raw = makeDish(kd === 'pizza' ? 'dough' : kd === 'steak' ? 'rawsteak' : 'rawpasta', DISH(o.dish).tops); raw.position.set(px, 1.08, pl.z - 0.15); W.scene.add(raw); c.raw = raw;
    play(c, 'Working_B');
  });
  c.toStation = () => {
    if (c.raw) { W.scene.remove(c.raw); c.raw = null; } c.prepX = null;
    if (o.cancel) { c.order = null; c.station = null; return chefHome(c); }
    c.state = 'toStation';
    walk(c, [{ x: sx, z: L.stationZ }], () => {
      if (o.cancel) { c.order = null; c.station = null; return chefHome(c); }
      face(c, sx, -10); c.state = 'cooking'; c.cookLeft = DISH(o.dish).cook * 0.45 * cookMul(c);
      play(c, DISH(o.dish).kind === 'pizza' ? 'Working_A' : 'Working_B');
    });
  };
}
function chefCookDone(c) {
  const o = c.order; c.station = null;
  if (o.cancel) { c.order = null; return chefHome(c); }
  const dish = makeDish(o.online ? 'box' : DISH(o.dish).kind, DISH(o.dish).tops); holdDish(c, dish); c.state = 'toPass';
  walk(c, [{ x: L.chefDrop.x, z: -5.3 }, { x: L.chefDrop.x, z: L.chefDrop.z }], () => {
    face(c, 10, L.chefDrop.z); c.state = 'placing';
    const tryPlace = () => {
      const slot = L.passSlots.find(s => !s.dish);
      if (!slot) { c.retry = tryPlace; play(c, 'Holding_A'); return; }
      c.retry = null;
      play(c, 'Interact', { once: true, ts: 1.4 });
      holdDish(c, null); dish.position.set(slot.x, slot.y ?? 0.93, slot.z); W.scene.add(dish);
      slot.dish = { mesh: dish, order: o }; o.slot = slot; R.ready.push(o);
      c.order = null; later(c, 0.6, () => chefHome(c));
    };
    tryPlace();
  });
}
function chefHome(c) { if (R.orders.length) { c.state = 'idle'; return; } c.state = 'back'; walk(c, [{ x: c.home.x, z: c.home.z }], () => { c.state = 'idle'; face(c, c.home.x, -10); play(c, 'Idle_A'); }); }

// ---------- phục vụ ----------
function takeFromPass(c, o) {
  const slot = o.slot; if (slot && slot.dish) { W.scene.remove(slot.dish.mesh); holdDish(c, slot.dish.mesh); slot.dish = null; }
  R.ready = R.ready.filter(x => x !== o);
}
function waiterTick(c) {
  if (c.state !== 'idle') return;
  const o = R.ready.find(x => !x.waiter && !x.online);
  if (!o) {
    const p = c.root.position;
    const cu = R.customers.filter(x => x.state === 'waitOrder' && !x.taker).sort((a, b) => Math.hypot(a.seat.stand.x - p.x, a.seat.stand.z - p.z) - Math.hypot(b.seat.stand.x - p.x, b.seat.stand.z - p.z))[0];
    if (cu) return takeOrder(c, cu);
    return waiterWander(c);
  }
  o.waiter = c; c.job = o; c.state = 'toPass';
  walk(c, [...toPick(c), { x: L.waiterPick.x, z: L.waiterPick.z }], () => {
    face(c, L.waiterPick.x, -10);
    play(c, 'PickUp', { once: true, ts: 1.6, onDone: () => {
      takeFromPass(c, o);
      const cu = o.cust; if (cu && c.member) cu.serveSk = c.member.sk.serve;
      if (o.cancel || !cu || cu.state !== 'waitFood') { holdDish(c, null); c.job = null; return waiterHome(c); }
      const s = cu.seat; c.state = 'serving';
      walk(c, [{ x: svcCol(L.waiterPick.x), z: -2.8 }, { x: svcCol(L.waiterPick.x), z: L.aisleZ }, ...(s.standPath || [{ x: s.stand.x, z: L.aisleZ }]), s.stand], () => {
        face(c, s.slot.x, s.slot.z);
        if (cu.state !== 'waitFood') { holdDish(c, null); c.job = null; return waiterHome(c); }
        play(c, 'Interact', { once: true, ts: 1.4 });
        const dish = c.hold; holdDish(c, null);
        dish.position.set(s.dish.x, s.dishY, s.dish.z); W.scene.add(dish);
        cu.food = dish; cu.state = 'eating'; cu.eatLeft = rnd(25, 35);
        c.job = null; later(c, 0.7, () => waiterHome(c));
      });
    } });
  });
}
function toFloor(c) { const p = c.root.position; return p.z > -2.5 ? [{ x: p.x, z: L.aisleZ }] : [{ x: svcCol(p.x), z: -2.8 }, { x: svcCol(p.x), z: L.aisleZ }]; }
function takeOrder(c, cu) {
  cu.taker = c; c.state = 'takingOrder';
  const s = cu.seat;
  walk(c, [...toFloor(c), ...(s.standPath || [{ x: s.stand.x, z: L.aisleZ }]), s.stand], () => {
    if (cu.state !== 'waitOrder') { cu.taker = null; c.state = 'idle'; return; }
    face(c, s.slot.x, s.slot.z); play(c, 'Interact', { once: true, ts: 1.2 });
    later(c, 1.2 / spdMul(c.member || {}), () => {
      placeOrder(cu); cu.taker = null;
      const p = c.root.position; c.state = 'back';
      walk(c, [{ x: p.x, z: L.aisleZ }], () => { c.state = 'idle'; play(c, 'Idle_A'); });
    });
  });
}
// rảnh thì đi một vòng quanh các bàn đang có khách
function waiterWander(c) {
  if (G.minute < (c.nextWander ?? 0) || !G.tables.length) return;
  c.nextWander = G.minute + rnd(4, 9);
  const busy = R.customers.filter(x => x.seat && (x.state === 'eating' || x.state === 'waitFood'));
  const tx = busy.length ? pickOne(busy).seat.stand.x : L.tableSlots[pickOne(G.tables).slot].x;
  c.state = 'wander';
  walk(c, [...toFloor(c), { x: tx + rnd(-0.5, 0.5), z: L.aisleZ }], () => { c.state = 'idle'; face(c, tx, -10); play(c, 'Idle_A'); });
}
function waiterHome(c) {
  if (R.ready.some(x => !x.waiter && !x.online)) { c.state = 'idle'; return; }
  c.state = 'back';
  const p = c.root.position, pts = [];
  if (p.z > -2.5) { pts.push({ x: p.x, z: L.aisleZ }); pts.push({ x: svcCol(p.x), z: L.aisleZ }); } else pts.push({ x: svcCol(p.x), z: -2.8 });
  pts.push({ x: c.home.x, z: c.home.z });
  walk(c, pts, () => { c.state = 'idle'; face(c, -10, c.home.z); play(c, 'Idle_A'); });
}

// ---------- shipper ----------
function shipperTick(c) {
  if (c.state !== 'idle') return;
  const o = R.ready.find(x => !x.waiter && x.online); if (!o) return;
  o.waiter = c; c.job = o; c.state = 'toPass';
  walk(c, [{ x: L.laneX, z: 6.2 }, { x: L.laneX, z: -2.8 }, { x: L.waiterPick.x, z: L.waiterPick.z }], () => {
    face(c, L.waiterPick.x, -10);
    play(c, 'PickUp', { once: true, ts: 1.6, onDone: () => {
      takeFromPass(c, o);
      walk(c, [{ x: L.laneX, z: -2.8 }, ...EXIT(), { x: c.park.x - 0.3, z: 11.6 }], () => {
        holdDish(c, null); c.state = 'riding';
        mountRider(c.scooter, c);
        const dir = Math.random() < 0.5 ? 1 : -1, laneZ = dir > 0 ? 15.6 : 18.3;
        drive(c.scooter, [{ x: c.park.x, z: laneZ }, { x: dir * 64, z: laneZ }], 7 * drvMul(c), () => {
          c.scooter.visible = false;
          later(c, rnd(10, 22), () => {
            c.scooter.visible = true; const back = -dir, lz = back > 0 ? 15.6 : 18.3;
            c.scooter.position.set(-back * 64, 0.13, lz);
            drive(c.scooter, [{ x: c.park.x, z: lz }, { x: c.park.x, z: c.park.z }], 7 * drvMul(c), () => {
              c.scooter.rotation.y = Math.PI / 2;
              const earn = G.prices[o.dish] + D.DELIVERY_FEE;
              G.money += earn; G.today.rev += earn; G.today.served++;
              popAt(c.scooter.position, '🛵 +' + fmt(earn), false);
              W.scene.add(c.root); c.root.position.set(c.park.x - 0.3, 0, 11.4); c.root.rotation.set(0, 0, 0); c.riding = false;
              c.job = null; c.state = 'back';
              walk(c, [{ x: L.laneX, z: 10.6 }, { x: L.laneX, z: 8.6 }, { x: L.laneX, z: 6.6 }, c.home], () => { c.state = 'idle'; face(c, 0, 0); play(c, 'Idle_A'); });
            });
          });
        });
      });
    } });
  });
}
function drive(obj, pts, speed, onArrive) {
  R.vehicles = R.vehicles.filter(v => v.obj !== obj);
  R.vehicles.push({ obj, path: pts.map(p => ({ ...p })), speed, onArrive });
}
function stepVehicles(dt) {
  for (const v of [...R.vehicles]) {
    const p = v.obj.position, t = v.path[0]; if (!t) continue;
    const dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz), step = v.speed * dt;
    if (d > 0.01) v.obj.rotation.y = Math.atan2(dx, dz) - Math.PI / 2;
    if (d <= step) { p.x = t.x; p.z = t.z; v.path.shift(); if (!v.path.length) { R.vehicles = R.vehicles.filter(x => x !== v); v.onArrive && v.onArrive(); } }
    else { p.x += dx / d * step; p.z += dz / d * step; }
  }
  for (const c of R.shippers) if (c.riding) { c.mixer.update(dt); riderPose(c); }
}

// ---------- giao hàng: xe tải + nhân viên kho ----------
function orderDelivery(items, label, delayMin) {
  const total = Object.values(items).reduce((a, b) => a + b, 0); if (!total) return;
  const d = { items, left: { ...items }, label, at: G.minute + delayMin, crates: clamp(Math.ceil(total / 35), 2, 8), done: 0, assigned: 0, state: 'wait' };
  if (label === 'Xe chợ') {
    // có tài xế rảnh: tài xế lái xe Bếp Âu ra chợ lấy hàng; không có thì chợ chở giúp, tính phí
    const drv = R.drivers.find(c => c.state === 'idle' && c.root.visible);
    if (drv) { d.own = true; d.driver = drv; d.label = 'Xe Bếp Âu'; d.at = G.minute + delayMin / drvMul(drv.member); driverGo(drv, d); }
    else { G.money -= D.SHIP_FEE; G.today.other += D.SHIP_FEE; d.fee = true; }
  }
  G.deliveries.push(d);
}
function ownTruck() {
  if (!W.ownTruck) { W.ownTruck = makeTruck('Bếp Âu', '#f4a7a1'); W.scene.add(W.ownTruck); W.ownTruck.position.set(L.truckPark.x, 0, L.truckPark.z); }
  return W.ownTruck;
}
function driverGo(c, d) {
  const tr = ownTruck(); c.state = 'toTruck';
  walk(c, [{ x: c.root.position.x, z: 12.3 }, { x: tr.position.x + 1.5, z: 12.6 }], () => {
    c.root.visible = false; c.state = 'away';
    toast(`🚚 Tài xế ${c.member.name} lái xe ra chợ lấy hàng`);
    drive(tr, [{ x: -64, z: L.truckPark.z }], 9, () => { tr.visible = false; });
  });
}
function deliveryTick() {
  // không có nhân viên kho trong ca: tài xế tự bốc hàng vào
  const u = G.deliveries.find(x => x.state === 'unload');
  if (u && !R.porters.length) { u.idle = (u.idle || 0) + 1; if (u.idle > 120) { for (const k in u.left) { G.stock[k] = Math.min(cap(), G.stock[k] + u.left[k]); u.left[k] = 0; } toast('🚚 Không có nhân viên kho trong ca, tài xế tự bốc hàng vào kho', 'bad'); finishDelivery(u); updWh(); } }
  if (G.deliveries.some(x => x.state === 'arrive' || x.state === 'unload')) return;
  const d = G.deliveries.find(x => x.state === 'wait' && G.minute >= x.at); if (d) startTruck(d);
}
function truckStop() { return { x: G.warehouse ? L.wh.door.x : L.alleyX, z: 14.2 }; }
function startTruck(d) {
  d.state = 'arrive';
  const tr = d.own ? ownTruck() : makeTruck(d.label, d.label === 'Xe chợ' ? '#f8c6a0' : '#9fd3ef'); d.truck = tr; tr.visible = true;
  const st = truckStop();
  tr.position.set(-64, 0, st.z); if (!tr.parent) W.scene.add(tr);
  toast(`🚚 ${d.label} đang tới`, 'good');
  drive(tr, [{ x: st.x + 0.6, z: st.z }], 9, () => {
    tr.rotation.y = 0; d.state = 'unload';
    const c = d.driver; if (c && R.drivers.includes(c)) { c.root.visible = true; c.root.position.set(st.x + 3.2, 0, 12.6); c.state = 'atTruck'; face(c, st.x, 14); play(c, 'Idle_A'); toast(`🚚 Tài xế ${c.member.name} chở hàng về, nhân viên kho ra khuân vào`, 'good'); }
  });
}
function porterTick(c) {
  if (c.state !== 'idle') return;
  const d = G.deliveries.find(x => x.state === 'unload' && x.assigned < x.crates - x.done);
  if (d) {
    d.assigned++;
    const st = truckStop(), colX = st.x, pick = { x: st.x - 2.9, z: 12.7 };
    const fromWh = G.warehouse;
    c.state = 'toTruck';
    const out = fromWh ? [{ x: L.wh.door.x, z: 2.2 }, { x: colX, z: 4.2 }, { x: colX, z: 12.2 }, pick] : [{ x: L.alleyX, z: c.root.position.z }, { x: colX, z: 12.2 }, pick];
    walk(c, out, () => {
      face(c, pick.x + 1, 14.2);
      play(c, 'PickUp', { once: true, ts: 1.5, onDone: () => {
        const crate = makeCrate(); holdDish(c, crate); crate.position.set(0, 0.6, 0.36);
        const dest = fromWh ? [{ x: colX, z: 12.2 }, { x: colX, z: 4.2 }, { x: L.wh.door.x, z: 2.2 }, { x: L.wh.x0 + 5.4, z: -1.2 }]
          : [{ x: colX, z: 12.2 }, { x: L.alleyX, z: -6 }, { x: L.backDoor.x, z: -6 }, L.kitchenDrop];
        walk(c, dest, () => {
          play(c, 'Interact', { once: true, ts: 1.4 }); holdDish(c, null);
          const left = d.crates - d.done;
          for (const k in d.left) { const n = left <= 1 ? d.left[k] : Math.min(d.left[k], Math.round(d.items[k] / d.crates)); G.stock[k] = Math.min(cap(), G.stock[k] + n); d.left[k] -= n; }
          d.done++; d.assigned--; updWh();
          if (d.done >= d.crates) finishDelivery(d);
          later(c, 0.6, () => porterHome(c));
        });
      } });
    });
    return;
  }
  if (G.warehouse && !(c.restockT > 0)) {
    c.restockT = 70; c.state = 'restock';
    walk(c, [{ x: -17.6, z: -1.2 }], () => {
      play(c, 'PickUp', { once: true, ts: 1.5, onDone: () => {
        const crate = makeCrate(); holdDish(c, crate); crate.position.set(0, 0.6, 0.36);
        walk(c, [{ x: L.wh.door.x, z: 2.2 }, { x: L.wh.door.x, z: 4.2 }, { x: L.alleyX, z: 4.2 }, { x: L.alleyX, z: -6 }, { x: L.backDoor.x, z: -6 }, L.kitchenDrop], () => {
          play(c, 'Interact', { once: true, ts: 1.4 }); holdDish(c, null); later(c, 0.6, () => porterHome(c));
        });
      } });
    });
  }
}
function porterHome(c) {
  if (G.deliveries.some(x => x.state === 'unload' && x.assigned < x.crates - x.done)) { c.state = 'idle'; return; }
  c.state = 'back';
  const home = porterIdle()[c.idx % 2]; c.home = home;
  const p = c.root.position, pts = [];
  if (p.x > L.x0 - 0.7 && p.z < 0) pts.push({ x: L.backDoor.x, z: -6 }, { x: L.alleyX, z: -6 });
  if (G.warehouse && p.x > L.wh.x1 - 0.5) pts.push({ x: L.alleyX, z: 4.2 }, { x: L.wh.door.x, z: 4.2 }, { x: L.wh.door.x, z: 2.2 });
  if (!G.warehouse && p.z > 0) pts.push({ x: L.alleyX, z: Math.min(p.z, 12.2) });
  pts.push(home);
  walk(c, pts, () => { c.state = 'idle'; face(c, home.x + 1, home.z); play(c, 'Idle_A'); });
}
function finishDelivery(d) {
  d.state = 'done'; G.deliveries = G.deliveries.filter(x => x !== d);
  toast(`📦 Đã nhập xong hàng (${d.label.toLowerCase()})`, 'good');
  if (d.own) {
    drive(d.truck, [{ x: L.truckPark.x, z: L.truckPark.z }], 6, () => { d.truck.rotation.y = 0; });
    const c = d.driver; if (c && R.drivers.includes(c)) { c.state = 'back'; walk(c, [c.home], () => { c.state = 'idle'; face(c, c.home.x, 20); play(c, 'Idle_A'); }); }
  } else drive(d.truck, [{ x: 64, z: d.truck.position.z }], 9, () => W.scene.remove(d.truck));
}
function updWh() { const tot = Object.values(G.stock).reduce((a, b) => a + b, 0); setWarehouseFill(tot / (cap() * 6) * 1.4); }

// ---------- côn đồ của đối thủ ----------
function thugTick() {
  if (G.thugAt == null || R.thug || G.minute < G.thugAt) return;
  G.thugAt = null;
  const targets = G.tables.filter(t => !t.broken); if (!targets.length) return;
  const t = pickOne(targets), slot = L.tableSlots[t.slot];
  const c = makeCharacter('thug', { female: false }); c.speed = 3.2; R.thug = c;
  c.root.position.set(L.laneX + 26, 0, 22.5);
  toast('🦹 Có kẻ lạ từ quán đối thủ đi sang…', 'bad');
  const tx = slot.x + 2.6;
  walk(c, [{ x: L.laneX + 18, z: 17 }, { x: L.laneX + 2, z: 11.2 }, ...ENTER(), { x: tx, z: L.aisleZ }, { x: tx, z: slot.z + (slot.z < L.aisleZ ? 0.6 : -0.6) }], () => {
    face(c, slot.x, slot.z);
    play(c, 'Throw', { once: true, onDone: () => {
      t.broken = true;
      const o = R.tableObjs.get(t); if (o) { o.grp.rotation.z = 0.22; o.grp.position.y = 0.15; }
      for (const s of o ? o.seats : []) if (s.busy) leave(s.busy, 'broken');
      G.rep = clamp(G.rep - 3, 0, 100);
      popAt({ x: slot.x, z: slot.z }, '💥 Bàn hỏng!', true);
      toast('💥 Côn đồ đập bàn! Bấm "Sửa bàn" ở bảng bên phải.', 'bad');
      updSide();
      walk(c, [{ x: tx, z: L.aisleZ }, { x: L.laneX, z: L.aisleZ }, ...EXIT(), { x: L.laneX + 30, z: 11.6 }], () => { removeCharacter(c); R.thug = null; }, true);
    } });
  });
}

// ---------- rác & nhân viên dọn dẹp ----------
const TRASH_KINDS = ['napkin', 'cup', 'can', 'wrapper', 'napkin'];
function dropTrash(x, z, path) {
  if (G.trash.length >= 40) return;
  const t = { x: +(x + rnd(-0.3, 0.3)).toFixed(2), z: +(z + rnd(-0.25, 0.25)).toFixed(2), kind: pickOne(TRASH_KINDS), path };
  G.trash.push(t); spawnTrashMesh(t);
}
function spawnTrashMesh(t) { const m = makeTrash(t.kind); m.position.set(t.x, 0, t.z); m.rotation.y = Math.random() * 6; R.trashObjs.set(t, m); }
function removeTrash(t) { G.trash = G.trash.filter(x => x !== t); const m = R.trashObjs.get(t); if (m) W.scene.remove(m); R.trashObjs.delete(t); }
function dirt() { return G.trash.length; }
function cleanerTick(c) {
  if (c.state !== 'idle') return;
  const p = c.root.position;
  const free = G.trash.filter(t => !R.claimed.has(t)); if (!free.length) return;
  const t = free.reduce((a, b) => dist(a, p) < dist(b, p) ? a : b);
  R.claimed.add(t); c.job = t; c.state = 'toTrash';
  const pre = p.z < L.aisleZ - 0.5 || p.z > L.aisleZ + 0.5 ? [{ x: p.x, z: L.aisleZ }] : [];
  walk(c, [...pre, ...(t.path || [{ x: t.x, z: L.aisleZ }]), { x: t.x, z: t.z }], () => {
    if (!G.trash.includes(t)) { R.claimed.delete(t); c.job = null; return cleanerHome(c); }
    face(c, t.x, t.z + 0.01); c.state = 'sweeping';
    play(c, 'PickUp', { once: true, ts: 1.4, onDone: () => {
      removeTrash(t); R.claimed.delete(t); c.job = null; G.today.cleaned = (G.today.cleaned || 0) + 1;
      popAt(c.root.position, '🧹 Sạch!', false);
      later(c, 0.3, () => cleanerHome(c));
    } });
  });
  c.back = [...(t.path || []).slice().reverse()];
}
function cleanerHome(c) {
  if (G.trash.some(t => !R.claimed.has(t))) { c.state = 'idle'; return; }
  c.state = 'back';
  walk(c, [...(c.back || []), { x: c.home.x, z: L.aisleZ }, c.home], () => { c.state = 'idle'; face(c, 0, c.home.z); play(c, 'Idle_A'); });
}
function endOfDayClean() {
  const n = G.trash.length, done = G.today.cleaned || 0;
  if (G.staff.cleaner > 0) {
    [...G.trash].forEach(removeTrash); R.claimed.clear();
    return `Nhân viên dọn dẹp nhặt ${done} rác trong ngày${n ? `, cuối ngày tổng vệ sinh thêm ${n} rác còn sót` : ''}. Quán sạch bong cho ngày mai.`;
  }
  return n ? `Chưa có nhân viên dọn dẹp nên còn ${n} rác trên sàn. Sáng mai khách sẽ chê, thanh tra tới là bị phạt. Thuê ở tab Nhân viên.` : 'Hôm nay quán sạch, không có rác.';
}

// ---------- thanh tra vệ sinh ----------
function inspectTick() {
  if (G.inspectAt == null || R.inspector || G.minute < G.inspectAt) return;
  G.inspectAt = null;
  const c = makeCharacter('inspector', { female: Math.random() < 0.4 }); c.speed = 2.4; R.inspector = c; c.state = 'inspect';
  c.root.position.set(L.laneX - 26, 0, 11.6);
  toast('🕵️ Thanh tra vệ sinh an toàn thực phẩm ghé kiểm tra bất ngờ!', 'bad');
  walk(c, [{ x: L.laneX - 1.2, z: 11.2 }, ...ENTER(), { x: 0.5, z: L.aisleZ }, { x: -4.2, z: L.aisleZ }, { x: -4.2, z: -2.3 }], () => {
    face(c, -4.2, -10); play(c, 'Interact', { once: true, ts: 0.7 });
    c.state = 'checking';
    later(c, 7, () => {
      let n = G.trash.length;
      const mg = mgrOn() && mgrM();
      if (mg && n > 2 && Math.random() < mg.sk.deal / 100 * 0.75) {
        const ch = R.managers[0]; if (ch) popAt(ch.root.position, '🤝 Ngoại giao', false);
        toast(`🤝 Quản lý ${mg.name} tiếp thanh tra khéo léo, hứa dọn ngay nên được bỏ qua lỗi${n > 6 ? ' phạt tiền, chỉ nhắc nhở' : ''}.`, 'good');
        n = n > 6 ? 3 : 2;
      }
      if (n <= 2) { G.rep = clamp(G.rep + 3, 0, 100); popAt(c.root.position, '✅ Đạt chuẩn vệ sinh', false); toast('✅ Thanh tra: quán sạch sẽ, bếp gọn gàng. Uy tín +3', 'good'); }
      else if (n <= 6) { G.rep = clamp(G.rep - 2, 0, 100); popAt(c.root.position, `⚠️ Nhắc nhở: ${n} rác`, true); toast(`⚠️ Thanh tra nhắc nhở: sàn còn ${n} rác. Uy tín −2`, 'bad'); }
      else { G.money -= D.INSPECT_FINE; G.today.fine = (G.today.fine || 0) + D.INSPECT_FINE; G.rep = clamp(G.rep - 6, 0, 100); popAt(c.root.position, `🚫 Phạt ${fmt(D.INSPECT_FINE)}`, true); toast(`🚫 Thanh tra phạt ${fmt(D.INSPECT_FINE)} vì quán dơ (${n} rác). Uy tín −6. Thuê nhân viên dọn dẹp nhé!`, 'bad'); }
      c.state = 'leaving';
      walk(c, [{ x: -4.2, z: L.aisleZ }, { x: L.laneX, z: L.aisleZ }, ...EXIT(), { x: L.laneX - 1.2, z: 11.2 }, { x: L.laneX - 30, z: 11.6 }], () => { removeCharacter(c); dropLabel(c); R.inspector = null; });
    });
  });
}

// ---------- giờ cao điểm & người đi đường ----------
function activeRush() {
  if (!G || !G.lot) return [];
  const h = G.minute / 60, out = [];
  D.NEIGHBORS[G.lot].forEach((n, i) => { for (const r of D.RUSH[n.type] || []) if (h >= r.from && h < r.to) out.push({ ...r, nb: n, i }); });
  return out;
}
const PURPOSE = {
  work: { icon: '💼', txt: 'Đi làm' }, home: { icon: '🏠', txt: 'Tan ca về nhà' }, school: { icon: '🎒', txt: 'Tan học' },
  shop: { icon: '🛒', txt: 'Đi siêu thị' }, jog: { icon: '🏃', txt: 'Chạy bộ' }, sight: { icon: '📸', txt: 'Tham quan' },
  hungry: { icon: '😋', txt: 'Đói, tìm quán ăn' }, coffee: { icon: '☕', txt: 'Đi cà phê' }, market: { icon: '🧺', txt: 'Đi chợ' },
};
const RUSH_PURPOSE = { vp: 'home', sv: 'school', gd: 'hungry', dk: 'sight', nn: 'sight', lt: 'shop' };
function rushTick() {
  for (const r of activeRush()) {
    const key = r.i + ':' + r.from;
    if (R.rushSeen.has(key)) continue;
    R.rushSeen.add(key);
    if (r.k >= 1.5) toast(`${r.g === 'vp' ? '🏢' : r.g === 'sv' ? '🎒' : '👥'} ${hhmm(r.from * 60)} ${r.txt} (${r.nb.name}): khách ${D.GROUPS[r.g].name.toLowerCase()} kéo tới đông!`, 'good');
    const sp = W.nbSpots && W.nbSpots[r.i];
    const n = Math.round(4 + (r.k - 1) * 4);
    for (let k = 0; k < n; k++) R.pedQueue.push({ at: G.minute + k * 2.2 + Math.random(), purpose: r.from < 10 && r.g === 'vp' ? 'work' : RUSH_PURPOSE[r.g], group: r.g, x: sp && sp.z > -10 ? sp.x : null, side: sp && sp.z > 20 ? 1 : 0 });
  }
}
function ambientPurpose() {
  const h = G.minute / 60;
  if (h < 9) return pickOne([['work', 'vp'], ['work', 'vp'], ['school', 'sv'], ['jog', 'gd'], ['market', 'lt']]);
  if (h < 16) return pickOne([['shop', 'gd'], ['hungry', 'vp'], ['sight', 'dk'], ['coffee', 'vp'], ['market', 'lt'], ['sight', 'nn']]);
  return pickOne([['home', 'vp'], ['hungry', 'gd'], ['coffee', 'sv'], ['sight', 'nn'], ['shop', 'gd'], ['jog', 'sv']]);
}
// cảnh sát giao thông đứng ở góc đường trước quán (ban ngày), nhóm giang hồ tụ tập buổi tối bên kia đường
function streetTick() {
  const h = G.minute / 60;
  if (!R.street) R.street = [];
  if (!R.copC) { const c = makeCharacter('police', { female: false, hair: '#2b2522' }); c.root.position.set(-26, 0, 23.4); c.root.rotation.y = Math.PI; play(c, 'Idle_A'); c.purpose = '🚦 Phân luồng giao thông'; R.copC = c; R.street.push(c); }
  R.copC.root.visible = h > 6.5 && h < 21;
  if (R.copC.root.visible && Math.random() < 0.002) { R.copC.root.rotation.y = Math.PI + (Math.random() - 0.5) * 2; play(R.copC, Math.random() < 0.5 ? 'Interact' : 'Idle_A', { once: true, onDone: () => play(R.copC, 'Idle_A') }); }
  if (!R.gang) {
    R.gang = [[34, 23.2, 2.6], [35.2, 23.9, -2.2], [33.4, 24.2, 0.6]].map(([x, z, ry]) => { const c = makeCharacter('thug', { female: false }); c.root.position.set(x, 0, z); c.root.rotation.y = ry; play(c, 'Idle_B'); c.purpose = '🕶️ Giang hồ tụ tập'; R.street.push(c); return c; }); R.gang[1].noLabel = R.gang[2].noLabel = true;
  }
  const gv = h >= 18 && h < 23.5;
  for (const c of R.gang) c.root.visible = gv;
  nbLifeTick(h);
}
// người ở các tòa nhà quanh quán: học sinh ra chơi, công viên có trẻ em và người lớn, siêu thị / bệnh viện có người ra vào
const NB_LIFE = {
  school: [['play', 6, 'kid'], ['stand', 1]], uni: [['wander', 4], ['shuttle', 2]], park: [['play', 3, 'kid'], ['wander', 3], ['stand', 1]],
  market: [['shuttle', 4]], mall: [['shuttle', 4]], hospital: [['shuttle', 3], ['stand', 1]], cinema: [['shuttle', 3]], cafe: [['stand', 3]],
  office: [['shuttle', 3]], apartment: [['shuttle', 2], ['play', 1, 'kid']], dorm: [['shuttle', 2]], hotel: [['shuttle', 2]], church: [['stand', 2]],
};
function nbLifeTick(h) {
  if (!W.nbSpots) return;
  if (R.nbLifeFor !== W.nbSpots) {
    for (const c of R.nbLife || []) { removeCharacter(c); dropLabel(c); }
    R.street = (R.street || []).filter(c => !(R.nbLife || []).includes(c));
    R.nbLife = []; R.nbLifeFor = W.nbSpots;
    for (const sp of W.nbSpots) {
      const plan = NB_LIFE[sp.nb.type]; if (!plan) continue;
      const f = sp.r ? -1 : 1, dz = sp.z + f * 5.2;
      // sân chơi: trường học dùng sân sau (phía camera), công viên dùng giữa công viên, còn lại ở vỉa hè trước cửa
      const fz = sp.nb.type === 'park' ? sp.z : sp.nb.type === 'school' || sp.nb.type === 'uni' ? sp.z - f * 8.6 : sp.z + f * 8.2;
      for (const [mode, n, kid] of plan) for (let i = 0; i < n; i++) {
        const c = makeCharacter('ped', { style: kid ? 'student' : undefined });
        if (kid) c.root.scale.multiplyScalar(0.72);
        c.life = { mode, kid: !!kid, cx: sp.x, cz: fz, door: { x: sp.x + rnd(-2, 2), z: dz }, school: sp.nb.type === 'school', type: sp.nb.type, wait: rnd(0, 6) };
        c.root.position.set(sp.x + rnd(-5, 5), 0, fz + rnd(-1, 1));
        c.purpose = kid ? (sp.nb.type === 'school' ? '🎒 Ra chơi' : '🧒 Đi chơi') : { shuttle: sp.nb.type === 'hospital' ? '🏥 Đi khám' : sp.nb.type === 'office' ? '💼 Đi làm' : '🛍️ Đi mua sắm', wander: '🚶 Đi dạo', stand: sp.nb.type === 'school' ? '👮 Bảo vệ' : '💬 Trò chuyện' }[mode];
        if (sp.nb.type === 'cafe' && mode === 'stand') c.purpose = '☕ Uống cà phê';
        play(c, 'Idle_A'); R.nbLife.push(c); R.street.push(c);
      }
    }
  }
  const breakT = (h > 9.4 && h < 10.2) || (h > 14.7 && h < 15.2) || (h > 16.2 && h < 17.4);
  R.nbLife.forEach((c, i) => {
    const L2 = c.life;
    let vis = h > 6.3 && h < 21.8;
    if (L2.school) vis = h > 6.6 && h < 17.5 && (breakT || L2.mode === 'stand' || i % 3 === 0);
    if (L2.type === 'office') vis = h > 7 && h < 19.5;
    if (c.root.visible !== vis) { c.root.visible = vis; if (!vis) { c.path = []; c.onArrive = null; } }
    if (!vis || c.path.length) return;
    if ((L2.wait -= 0.1) > 0) return;
    const go = (x, z, run) => walk(c, [{ x, z }], () => { play(c, 'Idle_A'); L2.wait = run ? rnd(0.3, 1.5) : rnd(2, 7); }, run);
    if (L2.mode === 'play') go(L2.cx + rnd(-5, 5), L2.cz + rnd(-1.3, 1.3), true);
    else if (L2.mode === 'wander') go(L2.cx + rnd(-6, 6), L2.cz + rnd(-1.5, 1.5));
    else if (L2.mode === 'shuttle') { L2.out = !L2.out; L2.out ? go(L2.cx + rnd(-6, 6), L2.cz + rnd(-0.8, 0.8)) : go(L2.door.x, L2.door.z); }
    else { play(c, Math.random() < 0.5 ? 'Idle_B' : 'Idle_A'); L2.wait = rnd(5, 12); }
  });
}
function pedTick(gm) {
  if (G.minute < H.open - 10 || G.minute > H.close) return;
  R.pedAcc = (R.pedAcc || 0) + gm * 0.07 * (0.5 + lot().traffic / 100);
  while (R.pedAcc >= 1) { R.pedAcc -= 1; const [p, g] = ambientPurpose(); R.pedQueue.push({ at: G.minute, purpose: p, group: g, x: null, side: Math.random() < 0.5 ? 1 : 0 }); }
  while (R.pedQueue.length && R.pedQueue[0].at <= G.minute) spawnPed(R.pedQueue.shift());
  R.pedQueue.sort((a, b) => a.at - b.at);
}
function spawnPed(q) {
  if (R.peds.length >= 20) return;
  const c = makeCharacter('ped', { group: q.group }); c.purpose = q.purpose; c.group = q.group; c.state = 'walk';
  const z = q.side ? 22.6 + rnd(-0.4, 0.4) : 12.3 + rnd(-0.3, 0.3);
  const dir = Math.random() < 0.5 ? 1 : -1;
  const x0 = q.x != null ? q.x + rnd(-2, 2) : -dir * 58;
  if (q.x != null) c.root.position.set(x0, 0, q.side ? 28 : (W.nbSpots ? 6 : z)); else c.root.position.set(x0, 0, z);
  const pts = []; if (q.x != null) pts.push({ x: x0, z });
  pts.push({ x: dir * 60 + rnd(-3, 3), z });
  c.speed = q.purpose === 'jog' ? 4.2 : rnd(2.1, 3.0);
  R.peds.push(c);
  walk(c, pts, () => { removeCharacter(c); dropLabel(c); R.peds = R.peds.filter(x => x !== c); }, q.purpose === 'jog');
}

// ---------- ngày & thời gian ----------
function dateStr() {
  const y = D.START_YEAR + Math.floor((G.day - 1) / D.DAYS_PER_YEAR), dy = (G.day - 1) % D.DAYS_PER_YEAR;
  return `${D.SEASONS[Math.floor(dy / D.DAYS_PER_SEASON)]} ${y} · Ngày ${dy % D.DAYS_PER_SEASON + 1}`;
}
const cap = () => (G.warehouse ? D.CAP_WAREHOUSE + (G.whLvl || 0) * D.WH_EXPAND.cap : 20 + Math.max(1, kCount('fridge')) * D.FRIDGE_CAP) + (G.level - 1) * 60 + (G.yards || []).length * D.CAP_YARD;
const canWholesale = () => G.warehouse || (G.yards || []).length > 0;
function mgrTips() {
  if (!hasMgr()) return [];
  const t = G.today, out = [];
  const free = L.tableSlots.filter(s => s.lvl <= G.level && !G.tables.some(x => x.slot === s.i)).length;
  if (t.lost > t.served * 0.25) out.push(free ? `Khách đông, ${t.lost} người bỏ về. Nên mua thêm bàn (còn ${free} chỗ trống trong quán).` : `Khách đông mà quán đã kín bàn. Nên nâng cấp quán lên cấp ${G.level + 1}${D.LEVELS[G.level + 1] ? '' : ' hoặc mở chi nhánh'}.`);
  const tot = Object.values(G.stock).reduce((a, b) => a + b, 0);
  if (tot > cap() * 6 * 0.85) out.push(G.warehouse ? 'Kho gần đầy. Nên mở rộng kho ở tab Nguyên liệu.' : 'Tủ lạnh gần đầy. Nên xây kho riêng để chứa nhiều hơn.');
  const low = Object.keys(G.stock).filter(k => G.stock[k] < 15); if (low.length) out.push(`Sắp hết: ${low.map(k => D.ING[k].name.toLowerCase()).join(', ')}. Nhớ nhập thêm.`);
  if (G.dishware < 35) out.push('Chén dĩa đã sứt mẻ nhiều, nên thay bộ mới.');
  const old = G.tables.filter(x => (x.cond ?? 100) < 35).length; if (old) out.push(`${old} bộ bàn ghế đã cũ, nên thay.`);
  const sad = G.crew.filter(m => (m.mor ?? 70) < 35).length; if (sad) out.push(`${sad} nhân viên đang chán việc. Nên tăng lương, đãi ngộ hoặc cho đi học.`);
  return out;
}
function endDay() {
  if (R.dayEnded) return;
  R.dayEnded = true;
  const t = G.today;
  for (const k of ['cogs', 'tops', 'fine', 'invest']) t[k] = t[k] || 0;
  if (t.cash0 == null) t.cash0 = G.money + t.ingBuy + t.furn + t.other - t.rev;
  t.wages = G.crew.reduce((s, m) => s + (m.sick ? Math.round(wageOf(m) / 2) : wageOf(m)), 0);
  const C = D.COSTS, sv = t.served;
  t.costs = { elec: C.elec.base + C.elec.perServed * sv, water: C.water.base + C.water.perServed * sv, gas: C.gas.base + C.gas.perServed * sv, rent: Math.round(lot().price * C.rent.rate * (1 + (G.level - 1) * 0.6) / 1000) * 1000, trash: C.trash.base, wifi: C.wifi.base };
  if (G.warehouse || (G.yards || []).length) t.costs.wh = (G.warehouse ? 150000 : 0) + (G.yards || []).length * 120000;
  t.costs.perk = G.crew.length * ((G.perks.meal ? 40000 : 0) + (G.perks.ins ? 60000 : 0)); if (!t.costs.perk) delete t.costs.perk;
  t.util = Object.values(t.costs).reduce((a, b) => a + b, 0);
  const mk = marketDay(); t.branch = mk.branch ? mk.branch.profit : 0; G.money += t.branch;
  const interest = Math.round((G.loan || 0) * D.BANK.rateDay / 1000) * 1000; t.interest = interest;
  t.other += interest;
  G.money -= t.wages + t.util + interest;
  // lãi kinh doanh = doanh thu − giá vốn món đã bán − chi phí hoạt động (không tính tiền nhập kho, mua nội thất, xây kho)
  const opex = t.cogs + t.tops + t.wages + t.util + t.other + t.fine + t.ads + t.train;
  const profit = t.rev - opex + (t.branch || 0);
  const cleanEnd = endOfDayClean();
  if (mk.changed) setupCity();
  G.history.push({ day: G.day, ...t, profit }); if (G.history.length > 28) G.history.shift();
  setSpeed(0);
  const row = (label, v, cls, hint) => `<tr><td>${label}${hint ? `<div class="meta">${hint}</div>` : ''}</td><td class="${cls}">${v}</td></tr>`;
  modal(`<h3>Tổng kết ${dateStr()}</h3><div class="lead">Quán đã đóng cửa lúc ${hhmm(H.close)}. Ngày mai mở lại lúc ${hhmm((G.hoursNext || G.hours).open)}.</div>
    <table class="rep">
      ${row('👥 Khách đã phục vụ (gồm đơn online)', `${t.served} (${t.online} online)`)}
      ${row('😠 Khách bỏ về (chờ lâu, hết món, hết chỗ)', t.lost)}
      ${row('💸 Khách chê đắt không vào', t.tooPricey)}
      <tr class="sec"><td colspan="2">Kết quả kinh doanh</td></tr>
      ${row('Doanh thu', '+' + fmtFull(t.rev), 'pos')}
      ${row('Giá vốn nguyên liệu đã dùng', neg(t.cogs), 'neg', 'Bột, phô mai, thịt… lấy từ kho để nấu các món đã bán')}
      ${t.tops ? row('Topping món tự tạo', neg(t.tops), 'neg') : ''}
      ${row('Lương nhân viên', neg(t.wages), 'neg')}
      ${Object.entries(t.costs).map(([k, v]) => row(k === 'wh' ? 'Điện nước kho' : k === 'perk' ? 'Đãi ngộ nhân viên (cơm, bảo hiểm)' : D.COSTS[k].name, neg(v), 'neg')).join('')}
      ${t.train ? row('Đào tạo nhân viên', neg(t.train), 'neg') : ''}
      ${t.ads ? row('Quảng cáo, TikToker', neg(t.ads), 'neg') : ''}
      ${t.other - (t.interest || 0) ? row('Khuyến mãi, thử món, phí chở hàng, khác', neg(t.other - (t.interest || 0)), 'neg') : ''}
      ${t.interest ? row(`Lãi vay ngân hàng (nợ ${fmt(G.loan)})`, neg(t.interest), 'neg') : ''}
      ${t.fine ? row('Tiền phạt vệ sinh', neg(t.fine), 'neg') : ''}
      ${mk.branch ? row(`🏪 Lãi các chi nhánh (${Object.keys(G.city.branches).length} quán, ${mk.branch.cust} khách)`, (t.branch >= 0 ? '+' : '') + fmtFull(t.branch), t.branch >= 0 ? 'pos' : 'neg') : ''}
      <tr class="tot"><td>Lãi kinh doanh trong ngày</td><td class="${profit >= 0 ? 'pos' : 'neg'}">${profit >= 0 ? '+' : ''}${fmtFull(profit)}</td></tr>
      <tr class="sec"><td colspan="2">Tiền chi để đầu tư (không tính vào lãi)</td></tr>
      ${row('Nhập nguyên liệu vào kho', neg(t.ingBuy), 'neg', 'Hàng còn trong kho, dùng cho các ngày sau')}
      ${row('Nội thất, sửa chữa', neg(t.furn), 'neg')}
      ${t.invest ? row('Xây kho, mua đất', neg(t.invest), 'neg') : ''}
      <tr class="sec"><td colspan="2">Tiền mặt</td></tr>
      ${row('Đầu ngày → cuối ngày', `${fmtFull(t.cash0)} → <b>${fmtFull(G.money)}</b>`)}
    </table>
    ${mgrTips().length ? `<div class="note"><b>🧑‍💼 Quản lý báo cáo</b><br>${mgrTips().join('<br>')}</div>` : ''}
    ${mk.news.length ? `<div class="note"><b>📰 Tin thị trường hôm nay</b><br>${mk.news.join('<br>')}</div>` : ''}
    <div class="note">🧹 ${cleanEnd}</div>
    ${t.lost > t.served * 0.25 ? '<div class="note">💡 Nhiều khách bỏ về. Thử thuê thêm đầu bếp/phục vụ, mua thêm bàn hoặc nhập thêm nguyên liệu.</div>' : ''}
    <div class="mfoot"><button class="btn" id="nextDay">Sang ngày mới ☀️</button></div>`, nextDay);
  $('nextDay').onclick = closeModal;
}
function nextDay() {
  if (!R.dayEnded) return;
  R.dayEnded = false;
  G.day++; G.minute = H.open - 30; G.today = blankDay();
  sendHome(); if (G.day - (G.candDay || 0) >= 5) refreshCands(); balanceShops(); planDay();
  if (hasMgr()) { const br = G.tables.filter(t => t.broken), cost = br.length * D.REPAIR_COST;
    if (br.length && G.money >= cost) { G.money -= cost; G.today.furn += cost; br.forEach(t => { t.broken = false; t.cond = Math.max(t.cond ?? 0, 55); }); rebuildFurniture(); toast(`🧑‍💼 Quản lý đã cho thợ sửa ${br.length} bàn hỏng (${fmt(cost)})`, 'good'); } }
  for (const c of R.rcust) { removeCharacter(c); dropLabel(c); if (c.seat) c.seat.busy = null; } R.rcust = [];
  if (Object.keys(G.wholesale).length) { orderDelivery(G.wholesale, 'Hàng sỉ', 5); G.wholesale = {}; }
  if ((G.day - 1) % D.DAYS_PER_YEAR === 0) { G.age++; toast(`🎂 Năm mới! ${G.name} tròn ${G.age} tuổi`, 'good'); }
  R.rushSeen.clear();
  for (const rv of Object.values(G.city.rivals)) { rv.rep = clamp(Math.round(rv.rep + rnd(-3, 3)), 20, 95); rv.price = +clamp(rv.price + rnd(-0.03, 0.03), 0.75, 1.35).toFixed(2); }
  if (G.day >= 3 && Math.random() < D.INSPECT_CHANCE) G.inspectAt = rnd(9, 19) * 60;
  if (G.trash.length > 4) toast(`🗑️ Sáng nay quán còn ${G.trash.length} rác từ hôm qua. Thuê nhân viên dọn dẹp ở tab Nhân viên nhé!`, 'bad');
  rivalRoll(); save(true); setSpeed(1);
  if ((G.day - 1) % 7 === 0 && G.history.length) periodReport(); else suggestTick();
  G.priceEv = (G.priceEv || []).filter(e => G.day <= e.until);
  if (Math.random() < 0.18) { const e = pickOne(D.PRICE_EVENTS); G.priceEv.push({ ...e, until: G.day + e.days - 1 }); toast(`📈 Giá chợ: ${e.txt}${e.k > 1 ? ` (+${Math.round((e.k - 1) * 100)}%)` : ` (−${Math.round((1 - e.k) * 100)}%)`} trong ${e.days} ngày`, e.k > 1 ? 'bad' : 'good'); }
}
function rivalRoll() {
  if (G.day < 2) return;
  if (Math.random() > D.DIFF[G.diff].rival) { if (G.day > G.rival.until) $('rivalTxt').textContent = 'Đang yên ắng…'; return; }
  const ev = [
    () => { G.rival = { factor: 0.75, until: G.day + 2, txt: '🔻 Pizza Nhanh Ý giảm giá 30% trong 3 ngày, khách vào ít hơn.' }; },
    () => { G.rep = clamp(G.rep - 6, 0, 100); G.rival = { factor: 1, until: G.day, txt: '📱 Đối thủ thuê người chê quán trên mạng. Uy tín −6.' }; },
    () => { G.rival = { factor: 0.85, until: G.day + 1, txt: '🛵 Đối thủ tung miễn phí giao hàng 2 ngày.' }; },
    () => { G.thugAt = rnd(9, 19) * 60; G.rival = { factor: 1, until: G.day, txt: '🦹 Nghe đồn hôm nay đối thủ cho người sang phá quán…' }; },
    () => { const k = pickOne(Object.keys(G.stock)); G.stock[k] = Math.floor(G.stock[k] * 0.6); G.rival = { factor: 1, until: G.day, txt: `🐀 Có kẻ phá kho đêm qua: mất 40% ${D.ING[k].name.toLowerCase()}.` }; },
  ];
  pickOne(ev)();
  $('rivalTxt').textContent = G.rival.txt; toast('🤖 ' + G.rival.txt, 'bad');
}

// ---------- vòng lặp ----------
let lastT = performance.now(), hudAcc = 0, saveAcc = 0;
function loop(now) {
  requestAnimationFrame(loop);
  const real = Math.min(0.1, (now - lastT) / 1000); lastT = now;
  frame(real);
  W.renderer.render(W.scene, W.camera);
}
function frame(real) {
  const dt = real * R.speed;
  if (R.running && G) {
    if (dt > 0) simulate(dt);
    for (const c of allChars()) if (!c.riding) stepChar(c, dt);
    stepVehicles(dt);
    stepDoor(real);
    hudAcc += real; if (hudAcc > 0.25) { hudAcc = 0; updHud(); }
    saveAcc += dt; if (saveAcc > 30) { saveAcc = 0; save(true); }
    updLabels();
  }
  stepTraffic(real);
  if (G) shopShell().visible = W.cam.zoom < 0.45;
  if (G && W.cam.zoom < 0.45) stepCityLife(real, G.minute / 60, true); else if (G && (R.cityAcc = (R.cityAcc || 0) + real) > 1) { stepCityLife(R.cityAcc, G.minute / 60, false); R.cityAcc = 0; }
  if (BM.on) updGhost();
}
function allChars() { const a = [...R.customers, ...R.chefs, ...R.waiters, ...R.porters, ...R.shippers, ...R.cleaners, ...R.managers, ...R.assistants, ...R.drivers, ...(R.leaving || []), ...R.rcust, ...(R.rivalStaff || []), ...R.peds, ...(R.street || [])]; if (R.owner) a.push(R.owner); if (R.thug) a.push(R.thug); if (R.inspector) a.push(R.inspector); return a; }
function stepDoor(real) {
  const near = allChars().some(c => !c.riding && Math.abs(c.root.position.x - L.laneX) < 1.2 && Math.abs(c.root.position.z - 8.05) < 2.2);
  for (const d of W.door) { const target = d.userData.home + (near ? d.userData.s * 0.8 : 0); d.position.x += (target - d.position.x) * Math.min(1, real * 8); }
}
function simulate(dt) {
  if (!G.built) return;
  const gm = dt * D.MIN_PER_SEC;
  const before = G.minute;
  if (G.minute >= H.open && G.minute < H.close) { G.liveMin = G.liveMin || {}; const k = G.at || 'main'; G.liveMin[k] = (G.liveMin[k] || 0) + gm; }
  G.minute += gm;
  if (G.minute < H.open) G.minute = Math.min(H.open, G.minute + gm * 4);
  if (before < H.open && G.minute >= H.open) toast('🔔 Quán mở cửa!', 'good');
  if (G.minute >= H.open && G.minute < H.lastIn) {
    R.spawnAcc += spawnRate() * gm;
    while (R.spawnAcc >= 1) { R.spawnAcc -= 1; spawnCustomer(); }
  }
  for (const c of [...R.customers]) {
    tickLater(c, gm);
    if (c.state === 'queue') { c.wait += gm; if (c.wait > D.QUEUE_PATIENCE + fxSum('patience', 20)) leave(c, 'wait'); }
    if (c.state === 'waitOrder' && !c.taker && G.minute - (c.orderAt ?? G.minute) > 8) placeOrder(c);
    if (c.state === 'waitFood' || c.state === 'waitOrder') { c.wait += c.state === 'waitOrder' ? gm * 0.4 : gm; if (c.wait > D.GROUPS[c.group].patience * 1.9 * (0.8 + G.rep / 250) + fxSum('patience', 20) * 0.5) leave(c, 'wait'); }
    if (c.state === 'eating') { if (c.waitTotal == null) c.waitTotal = c.wait; c.eatLeft -= gm; if (c.eatLeft <= 0) leave(c, 'eat'); }
  }
  for (const o of R.orders) if (o.online) { o.wait += gm; if (o.wait > 120) { o.cancel = true; G.rep = clamp(G.rep - 0.5, 0, 100); G.today.lost++; } }
  R.orders = R.orders.filter(o => !o.cancel || o.chef);
  for (const c of R.chefs) { tickLater(c, gm); if (c.state === 'prepping') { c.prepLeft -= gm; if (c.prepLeft <= 0) c.toStation(); } if (c.state === 'cooking') { c.cookLeft -= gm; if (c.cookLeft <= 0) chefCookDone(c); } if (c.retry) c.retry(); chefTick(c); }
  for (const c of R.waiters) { tickLater(c, gm); waiterTick(c); }
  for (const c of R.shippers) { tickLater(c, gm); shipperTick(c); }
  for (const c of R.porters) { tickLater(c, gm); if (c.restockT > 0) c.restockT -= gm; porterTick(c); }
  for (const c of R.cleaners) { tickLater(c, gm); cleanerTick(c); }
  for (const c of R.managers) { tickLater(c, gm); managerTick(c); }
  crewTick();
  if (R.thug) tickLater(R.thug, gm);
  if (R.inspector) tickLater(R.inspector, gm);
  rivalCustTick(gm); deliveryTick(); thugTick(); inspectTick(); rushTick(); pedTick(gm); streetTick(); autoStockTick();
  if (G.minute >= H.close && !R.dayEnded) {
    const stillIn = R.customers.filter(c => c.state !== 'leaving');
    const busy = G.deliveries.some(d => d.state === 'unload' || d.state === 'arrive') || R.shippers.some(s => s.state !== 'idle') || R.thug || R.inspector;
    if ((!stillIn.length && !busy) || G.minute >= H.close + 60) { stillIn.forEach(c => leave(c, 'close')); endDay(); }
  }
}

// ---------- nhãn ----------
function labelFor(c) { let el = R.labels.get(c); if (!el) { el = document.createElement('div'); el.className = 'bub'; $('labels').appendChild(el); R.labels.set(c, el); } return el; }
function dropLabel(c) { const el = R.labels.get(c); if (el) { el.remove(); R.labels.delete(c); } }
function iconLabel(c, html, y) {
  const el = labelFor(c); el.classList.add('ic');
  if (el._h !== html) { el.innerHTML = html; el._h = html; }
  const p = c.hold && c.riding ? c.root.getWorldPosition(new THREE.Vector3()) : c.root.position, s = toScreen(p.x, y, p.z);
  el.style.left = s.x + 'px'; el.style.top = s.y + 'px';
}
const STAFF_ICON = c => {
  if (c.state === 'arriving') return '🚶 ' + (c.member && c.member.arrive > (c.member.start ?? H.open) ? '⏰' : '');
  if (c.kind === 'chef') return c.state === 'prepping' ? '🔪 ' + DISH(c.order.dish).icon : c.state === 'cooking' ? '🔥 ' + DISH(c.order.dish).icon : c.state === 'toPass' || c.state === 'placing' ? '🍽️' : null;
  if (c.kind === 'waiter') return c.state === 'serving' ? '🍽️' : c.state === 'takingOrder' ? '📝' : null;
  if (c.kind === 'porter') return c.hold ? '📦' : null;
  if (c.kind === 'cleaner') return c.state === 'toTrash' || c.state === 'sweeping' ? '🧹' : c.state === 'arriving' ? '🚶' : null;
  if (c.kind === 'driver') return c.state === 'toTruck' ? '🚚' : c.state === 'atTruck' ? '📦' : null;
  if (c.kind === 'manager') return c.state === 'patrol' ? '📋' : c.state === 'arriving' ? '🚶' : null;
  if (c.kind === 'assistant') return '🧾';
  return null;
};
// nhãn nổi trên bản đồ thành phố khi thu nhỏ hết cỡ
function updCityPins(zoom) {
  const show = zoom < 0.3 && W.citySpots;
  let box = $('cityPins');
  if (!show) { if (box) box.style.display = 'none'; return; }
  if (!box) { box = document.createElement('div'); box.id = 'cityPins'; $('labels').appendChild(box); }
  box.style.display = '';
  const key = G.day + '|' + G.yards.join(',') + '|' + Object.entries(G.city.rivals).map(([k, r]) => k + r.lvl).join() + '|' + Object.keys(G.city.branches || {}).join();
  if (box._k !== key) {
    box._k = key;
    const pins = [{ x: 0, z: 2, h: 7, cls: 'me', t: '🏠 Bếp Âu (quán của bạn)' }, { x: 7, z: 35, h: 8, cls: 'rv', t: '🤖 Pizza Nhanh Ý', c: D.RIVAL_CHAINS[0].color }];
    for (const sp of W.citySpots) {
      if (sp.role === 'rival' && sp.mine) pins.push({ x: sp.x, z: sp.z, h: sp.h, cls: 'me', t: `🏠 Bếp Âu · chi nhánh (cấp ${sp.br.lvl})` });
      else if (sp.role === 'rival') pins.push({ x: sp.x, z: sp.z, h: sp.h, cls: 'rv', t: `🏪 ${sp.name}${sp.lvl > 1 ? ' · cấp ' + sp.lvl : ''}`, c: sp.color });
      else if (sp.role === 'lot') pins.push({ x: sp.x, z: sp.z, h: 4, cls: G.yards.includes(sp.id) ? 'me' : 'lot', t: G.yards.includes(sp.id) ? '🏭 Kho dự trữ' : '🌱 Đất trống' });
      else if (sp.role === 'landmark') pins.push({ x: sp.x, z: sp.z, h: sp.h, cls: 'lm', t: sp.icon + ' ' + sp.name });
      else if (isRentable(sp)) { const st = gfState(sp); pins.push({ x: sp.x, z: sp.z, h: sp.h + 0.5, cls: st.vacant ? 'rent' : 'rented', t: st.vacant ? '🔑' : '🔒', tip: st.vacant ? 'Mặt bằng đang cho thuê' : 'Đã có người thuê' }); }
      else if (['school', 'cinema', 'mall', 'market', 'hospital', 'uni'].includes(sp.kindName)) pins.push({ x: sp.x, z: sp.z, h: sp.h, cls: 'ic', t: CITY_ICON[sp.kindName], tip: NB[sp.type].label });
    }
    box.innerHTML = pins.map(p => `<div class="pin ${p.cls}" data-x="${p.x}" data-z="${p.z}" data-h="${p.h}" ${p.tip ? `title="${p.tip}"` : ''} ${p.c ? `style="border-color:${p.c};color:${p.c}"` : ''}>${p.t}</div>`).join('');
  }
  for (const el of box.children) { const s = toScreen(+el.dataset.x, +el.dataset.h, +el.dataset.z); el.style.left = s.x + 'px'; el.style.top = s.y + 'px'; }
}
function updLabels() {
  const zoom = W.cam.zoom, inside = zoom >= 0.85, street = zoom >= 0.45;
  for (const c of R.customers) {
    if (c.tiktok && street && c.state !== 'waitFood' && c.state !== 'waitOrder') { iconLabel(c, '📱 TikToker', 2.35); continue; }
    if (c.state === 'waitFood' || c.state === 'queue' || c.state === 'waitOrder') {
      const el = labelFor(c); el.classList.remove('ic');
      const pat = c.state === 'queue' ? D.QUEUE_PATIENCE + fxSum('patience', 20) : D.GROUPS[c.group].patience * 1.6 * (0.8 + G.rep / 250) + fxSum('patience', 20) * 0.5;
      const left = clamp(1 - c.wait / pat, 0, 1);
      const html = (c.state === 'queue' ? '⏳' : c.state === 'waitOrder' ? '📝' : DISH(c.dish).icon) + `<span class="pt" style="width:${Math.round(left * 100)}%;background:${left > 0.5 ? '#5fb796' : left > 0.25 ? '#f6c86c' : '#ef8f8f'}"></span>`;
      if (el._h !== html) { el.innerHTML = html; el._h = html; }
      const p = c.root.position, s = toScreen(p.x, c.state === 'queue' ? 2.35 : 2.0, p.z);
      el.style.left = s.x + 'px'; el.style.top = s.y + 'px';
    } else if (street && (c.state === 'arrive' || c.state === 'toSeat')) iconLabel(c, '😋 ' + DISH(c.dish).icon, 2.35);
    else if (inside && c.state === 'eating') iconLabel(c, '😋', 2.0);
    else if (inside && c.state === 'paying') iconLabel(c, '💳', 2.35);
    else dropLabel(c);
  }
  for (const list of [R.chefs, R.waiters, R.porters, R.cleaners, R.managers, R.assistants, R.drivers]) for (const c of list) { const ic = inside && STAFF_ICON(c); if (ic) iconLabel(c, ic, 2.4); else dropLabel(c); }
  for (const c of R.peds) { const pp = PURPOSE[c.purpose]; if (street && pp) iconLabel(c, pp.icon, 2.4); else dropLabel(c); }
  for (const c of R.street || []) { if (street && c.root.visible && !c.noLabel) iconLabel(c, c.purpose.split(' ')[0], 2.4); else dropLabel(c); }
  updCityPins(zoom);
  if (R.inspector) iconLabel(R.inspector, R.inspector.state === 'checking' ? '📋 Đang kiểm tra' : '🕵️ Thanh tra', 2.45);
}
function popAt(pos, txt, bad) {
  const s = toScreen(pos.x, 2.2, pos.z);
  const el = document.createElement('div'); el.className = 'pop' + (bad ? ' bad' : ''); el.textContent = txt;
  el.style.left = s.x + 'px'; el.style.top = s.y + 'px'; $('labels').appendChild(el); setTimeout(() => el.remove(), 1700);
}

// ---------- HUD ----------
function updHud() {
  $('hMoney').textContent = fmt(G.money);
  $('hDate').textContent = dateStr();
  $('hTime').textContent = !G.built ? hhmm(G.minute) + ' · đang xây quán' : hhmm(Math.min(G.minute, 24 * 60 - 1)) + (G.minute < H.open ? ' · chưa mở cửa' : '');
  $('hWho').textContent = `${G.name}, ${G.age} tuổi`;
  $('hRep').textContent = Math.round(G.rep);
  $('sServed').textContent = G.today.served; $('sLost').textContent = G.today.lost; $('sRev').textContent = fmt(G.today.rev);
  $('meters').innerHTML = Object.entries(D.GROUPS).map(([k, g]) => `<div class="meter"><span>${g.name}</span><div class="mtr"><i style="width:${Math.round(G.sat[k])}%;background:${g.color}"></i></div><em>${Math.round(G.sat[k])}</em></div>`).join('');
  $('miniStock').innerHTML = Object.entries(D.ING).map(([k, v]) => `<div class="${G.stock[k] < 6 ? 'low' : ''}">${v.icon} ${G.stock[k]}</div>`).join('');
  const onl = R.orders.filter(o => o.online).length + R.ready.filter(o => o.online).length;
  $('sOnline').textContent = R.shippers.length ? `🛵 ${R.shippers.length} shipper đang trực · đơn online chờ: ${onl} · hôm nay ${G.today.online}` : G.crew.some(m => m.role === 'shipper') ? '🛵 Shipper chưa tới ca nên chưa nhận đơn online' : '🛵 Chưa có shipper nên chưa nhận đơn online';
  const n = dirt();
  $('sClean').innerHTML = `🧹 Rác trong quán: <b style="color:${n > 6 ? '#d65d46' : n > 2 ? '#c99a3a' : '#2f9a6f'}">${n}</b>${G.staff.cleaner ? '' : ' · <b style="color:#d65d46">chưa có người dọn</b>'}`;
  const rs = activeRush();
  $('sRush').textContent = rs.length ? '⏰ Cao điểm: ' + [...new Set(rs.map(r => r.txt))].join(', ') : '';
  if (G.day <= G.rival.until && G.rival.txt) $('rivalTxt').textContent = G.rival.txt;
  $('btnPromo').disabled = G.day <= G.promoUntil || G.money < D.PROMO_COST;
  $('btnPromo').textContent = G.day <= G.promoUntil ? '📣 Đang khuyến mãi' : '📣 Chạy khuyến mãi (8 tr)';
  if (BM.on) renderCatalog();
}
function updSide() {
  if (!G) return;
  $('sBeauty').textContent = `🌸 Độ đẹp ${beauty()} · 🪑 ${seatCount()} chỗ ngồi`;
  $('btnUpgrade').textContent = D.LEVELS[G.level + 1] ? `⬆️ Nâng cấp quán lên cấp ${G.level + 1} (${fmt(D.LEVELS[G.level + 1].cost)})` : '🏛️ Quán đã đạt cấp 3';
  const broken = G.tables.filter(t => t.broken).length;
  $('btnRepair').classList.toggle('hidden', !broken);
  $('btnRepair').textContent = `🔧 Sửa ${broken} bàn hỏng (${fmt(D.REPAIR_COST * broken)})`;
}
function setSpeed(s) { R.speed = s; $('speed').querySelectorAll('button').forEach(b => b.classList.toggle('on', +b.dataset.s === s)); }
$('speed').onclick = e => { const b = e.target.closest('button'); if (b && !R.dayEnded) setSpeed(+b.dataset.s); };
$('btnPromo').onclick = () => {
  if (G.money < D.PROMO_COST) return;
  G.money -= D.PROMO_COST; G.today.other += D.PROMO_COST; G.promoUntil = G.day + 1;
  toast('📣 Phát tờ rơi + giảm 10% cho khách mới: khách tăng 25% trong 2 ngày', 'good'); updHud();
};
$('btnRepair').onclick = () => {
  const br = G.tables.filter(t => t.broken), cost = br.length * D.REPAIR_COST;
  if (G.money < cost) return toast('Không đủ tiền sửa');
  G.money -= cost; G.today.furn += cost; br.forEach(t => { t.broken = false; t.cond = Math.max(t.cond ?? 0, 55); }); rebuildFurniture(); toast('🔧 Đã sửa xong bàn', 'good');
};
$('sideToggle').onclick = () => {
  if (innerWidth <= 760) return $('side').classList.toggle('open');
  const shut = $('side').classList.toggle('shut'); $('sideToggle').textContent = shut ? '📋 Hiện bảng' : '✕ Ẩn bảng';
};
if (innerWidth > 760) $('sideToggle').textContent = '✕ Ẩn bảng';
$('btnUpgrade').onclick = () => { const prev = R.speed; setSpeed(0); $('buildUp').onclick(); modal.onClose = () => { if (!R.dayEnded) setSpeed(prev || 1); }; };
$('camBtns').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  const v = b.dataset.v;
  if (v === 'shop' && Object.keys(G.city.branches || {}).length) return shopPicker();
  if (v === 'shop') camTo((L.x0 + 10.3) / 2, 1.5, G.level > 2 ? 0.62 : G.level > 1 ? 0.78 : 1); else if (v === 'street') camTo(2, 12, 0.42); else if (v === 'wh') camTo(-15, -1, 1.15); else if (v === 'city') camTo(0, 14, 0.15);
};

// ---------- thành phố: đối thủ, đất trống, bấm vào tòa nhà ----------
function seeded(str) { let h = 7; for (const c of str) h = (h * 31 + c.charCodeAt(0)) % 2147483647; return () => (h = (h * 16807) % 2147483647) / 2147483647; }
function setupCity() {
  if (G.city && G.city.v !== 6) G.city = null;
  const fresh = !G.city;
  if (fresh) {
    G.city = { v: 6, rivals: {}, lots: [], branches: {}, news: [] };
    const n = D.RIVAL_COUNT[G.diff] || 7, ai = D.RIVAL_AI[G.diff];
    G.cos = D.RIVAL_CHAINS.slice(0, n).map((c, i) => ({ id: c.id, cash: ai.cash * (0.7 + Math.random() * 0.6), q: Math.round(30 + Math.random() * 55), alive: true, peak: 1 }));
  }
  const rng = seeded(G.lot + '-city6');
  const need = fresh ? G.cos.length * (G.diff === 'hard' ? 2 : G.diff === 'easy' ? 1 : 2) - 1 : 0;   // Pizza Nhanh Ý đã có 1 quán bên kia đường
  let k = 0;
  buildCity(G.lot, (sp, i) => {
    const id = 'c' + i;
    if (fresh) {
      const r = rng();
      if (r < 0.09 && k < need) { const co = G.cos[(k + 1) % G.cos.length]; k++; G.city.rivals[id] = { chain: co.id, rep: Math.round(co.q + rng() * 10 - 5), price: +(0.85 + rng() * 0.4).toFixed(2), lvl: 1 }; }
      else if (r > 0.9 && G.city.lots.length < 6) G.city.lots.push(id);
    }
    const br = G.city.branches[id];
    if (br) return { kind: 'rival', mine: true, name: 'Bếp Âu', sub: `Chi nhánh của bạn · cấp ${br.lvl}`, color: '#e7765f', lvl: br.lvl, br, tower: br.tower };
    const rv = G.city.rivals[id];
    if (rv) { const ch = D.RIVAL_CHAINS.find(c => c.id === rv.chain); return { kind: 'rival', name: ch.name, color: ch.color, chain: ch, rv, lvl: rv.lvl || 1, sub: `Quán đối thủ · cấp ${rv.lvl || 1}` }; }
    if (G.city.lots.includes(id)) return { kind: 'lot', owned: G.yards.includes(id) };
    return null;
  });
  if (fresh && G.yards.length && !G.yards.every(y => G.city.lots.includes(y))) { const n = G.yards.length; G.yards = G.city.lots.slice(0, n); return setupCity(); }
  setupCityLife(W.citySpots);
}
// ---------- thị trường: đối thủ tự kinh doanh, nâng cấp, mở chi nhánh, cạnh tranh nhau ----------
const spotById = id => W.citySpots && W.citySpots.find(s => s.id === id);
const centerDist = sp => { const c = W.citySpots.find(s => s.lm === 'bitexco') || { x: 0, z: 0 }; return Math.hypot(sp.x - c.x, sp.z - c.z); };
function branchCost(sp) { const t = clamp(1 - centerDist(sp) / 200, 0, 1); return Math.round((D.BRANCH_COST[0] + (D.BRANCH_COST[1] - D.BRANCH_COST[0]) * t) / 1e7) * 1e7; }
function shopDay(sp, rep, price, lvl, mine) {
  // khách mỗi ngày của 1 quán trong thành phố: uy tín, cấp quán, giá, gần trung tâm, số quán cạnh tranh gần đó
  const near = Object.keys(G.city.rivals).concat(Object.keys(G.city.branches)).map(spotById).filter(o => o && o !== sp && Math.hypot(o.x - sp.x, o.z - sp.z) < 45).length;
  const loc = 1 + clamp(1 - centerDist(sp) / 200, 0, 1) * 0.6;
  const cust = Math.round(70 * Math.pow(lvl, 0.85) * Math.pow(rep / 60, 1.6) * loc / Math.pow(price, 1.6) / (1 + near * 0.35) * rnd(0.85, 1.15));
  const rev = cust * 125000 * price;
  return { cust, rev, profit: Math.round(rev * 0.62 - 3.2e6 * lvl) };
}
function marketDay() {
  if (!G.cos || !W.citySpots) return { news: [], branch: null };
  const ai = D.RIVAL_AI[G.diff], news = [];
  let changed = false;
  // chi nhánh của mình
  let bProfit = 0, bCust = 0;
  for (const [id, br] of Object.entries(G.city.branches)) {
    const sp = spotById(id); if (!sp) continue;
    br.rep = clamp(br.rep + (G.rep - br.rep) * 0.15 + rnd(-1.5, 1.5), 10, 100);
    const r = shopDay(sp, br.rep, br.layout ? branchPriceK(br) : 1, br.lvl, true); if (br.own) { r.cust = Math.round(r.cust * 1.15); r.rev = Math.round(r.rev * 1.15); r.profit = Math.round(r.profit + r.rev * 0.13); } if (br.tower) { r.cust = Math.round(r.cust * 1.6); r.rev = Math.round(r.rev * 1.6); r.profit = Math.round(r.rev * 0.62 - 3.2e6 * br.lvl - D.TOWER_RENT); } { const k = offFrac(id) * staffK(br.layout); r.cust = Math.round(r.cust * k); r.rev = Math.round(r.rev * k); r.profit = Math.round(r.profit * (r.profit > 0 ? k : offFrac(id))); }
    br.last = r; bProfit += r.profit; bCust += r.cust;
  }
  // quán chính khi bạn đang đứng ở chi nhánh khác
  if ((G.at || 'main') !== 'main' && G.mainLayout) {
    const ml = G.mainLayout, r = shopDay({ id: 'main', x: 0, z: 2 }, G.rep, 1, ml.level || 1, true), k = offFrac('main') * staffK(ml);
    r.cust = Math.round(r.cust * k); r.rev = Math.round(r.rev * k); r.profit = Math.round(r.profit * (r.profit > 0 ? k : offFrac('main')));
    G.mainLast = r; bProfit += r.profit; bCust += r.cust;
  }
  G.liveMin = {};
  // từng chuỗi đối thủ
  for (const co of G.cos.filter(c => c.alive)) {
    const shops = Object.entries(G.city.rivals).filter(([, r]) => r.chain === co.id);
    for (const [id, rv] of shops) {
      const sp = spotById(id); if (!sp) continue;
      rv.rep = clamp(Math.round(rv.rep + (co.q - rv.rep) * 0.1 + rnd(-3, 3)), 10, 98);
      const r = shopDay(sp, rv.rep, rv.price, rv.lvl || 1);
      if (Math.hypot(sp.x, sp.z) < 70) r.profit -= (G.rep - 50) * 2e5;   // gần quán mình: mình càng uy tín, họ càng ế
      rv.last = r; co.cash += r.profit * ai.earn * 5 / Math.sqrt(shops.length);   // chuỗi còn nhiều quán ngoài bản đồ: lời lỗ phóng to
    }
    if (co.id === 'nhanhy') co.cash += 3e6 * ai.earn;    // quán bên kia đường
    co.q = clamp(co.q + rnd(-1.2, 1.2) + (co.cash < 0 ? -0.8 : 0.2) * (G.diff === 'hard' ? 1.5 : 1), 20, 95);
    const ch = D.RIVAL_CHAINS.find(c => c.id === co.id);
    // phá sản: đóng quán yếu nhất
    if (co.cash < -1e8 && shops.length) {
      const [wid] = shops.sort((a, b) => (a[1].last?.profit || 0) - (b[1].last?.profit || 0))[0];
      delete G.city.rivals[wid]; co.cash += 2e8; changed = true;
      news.push(`📉 ${ch.name} làm ăn thua lỗ, phải đóng cửa một quán.`);
      if (shops.length === 1 && co.id !== 'nhanhy') { co.alive = false; news.push(`💀 Chuỗi ${ch.name} đã phá sản, rút khỏi thị trường!`); }
      continue;
    }
    if (Math.random() > ai.act) continue;
    // nâng cấp quán lời nhất
    const up = shops.filter(([, r]) => (r.lvl || 1) < 3).sort((a, b) => (b[1].last?.profit || 0) - (a[1].last?.profit || 0))[0];
    const upCost = up ? D.LEVELS[(up[1].lvl || 1) + 1].cost * 0.6 : Infinity;
    const brCostR = 8e8, total = Object.keys(G.city.rivals).length;
    if (total < G.cos.length * 3 && co.cash > brCostR * 1.3 && (Math.random() < 0.5 || !up)) {
      // mở chi nhánh: chế độ khó ưu tiên chỗ gần quán mình
      const free = W.citySpots.filter(s => s.role === 'auto' && s.kindName === 'shop' && !G.city.rivals[s.id] && !G.city.branches[s.id]);
      if (free.length) {
        free.sort((a, b) => (G.diff === 'hard' ? Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z) : Math.random() - 0.5));
        const sp = G.diff === 'hard' ? free[(Math.random() * Math.min(4, free.length)) | 0] : free[0];
        G.city.rivals[sp.id] = { chain: co.id, rep: Math.round(co.q), price: +(0.85 + Math.random() * 0.35).toFixed(2), lvl: 1 };
        co.cash -= brCostR; changed = true; news.push(`🏪 ${ch.name} khai trương chi nhánh mới${Math.hypot(sp.x, sp.z) < 80 ? ' ngay gần quán bạn' : ''}!`);
        continue;
      }
    }
    if (up && co.cash > upCost * 1.2) { up[1].lvl = (up[1].lvl || 1) + 1; up[1].rep = Math.min(98, up[1].rep + 5); co.cash -= upCost; changed = true; news.push(`🏗️ ${ch.name} nâng cấp một quán lên cấp ${up[1].lvl}.`); }
    // chế độ khó: giảm giá tấn công
    if (G.diff === 'hard' && Math.random() < 0.25) { for (const [, r] of shops) r.price = +clamp(r.price - 0.05, 0.75, 1.4).toFixed(2); }
  }
  // đối thủ tranh khách của nhau: chuỗi yếu mất thêm
  for (const co of G.cos) co.peak = Math.max(co.peak || 1, Object.values(G.city.rivals).filter(r => r.chain === co.id).length);
  G.city.news = [...news.map(t => ({ day: G.day, t })), ...(G.city.news || [])].slice(0, 12);
  return { news, changed, branch: Object.keys(G.city.branches).length ? { profit: bProfit, cust: bCust } : null };
}
function companyRank() {
  const rows = G.cos.map(co => { const sh = Object.values(G.city.rivals).filter(r => r.chain === co.id); const ch = D.RIVAL_CHAINS.find(c => c.id === co.id);
    return { name: ch.name, color: ch.color, alive: co.alive, shops: sh.length + (co.id === 'nhanhy' ? 1 : 0), lv: sh.reduce((a, r) => a + (r.lvl || 1), 0), rep: sh.length ? Math.round(sh.reduce((a, r) => a + r.rep, 0) / sh.length) : 0, val: co.cash + sh.reduce((a, r) => a + (r.lvl || 1) * 5e8, 0) }; });
  const brs = Object.values(G.city.branches);
  rows.push({ name: 'Bếp Âu (bạn)', color: '#e7765f', me: true, alive: true, shops: 1 + brs.length, lv: G.level + brs.reduce((a, b) => a + b.lvl, 0), rep: Math.round(G.rep), val: G.money + G.level * 5e8 + brs.reduce((a, b) => a + b.lvl * 5e8, 0) });
  return rows.sort((a, b) => (b.alive - a.alive) || b.val - a.val);
}
function rivalCount() { return Object.keys(G.city.rivals).length + 1; }
W.onTapIdle = e => {
  const fp = floorAt(e.clientX, e.clientY);
  if (fp && fp.x > L.x0 - 0.3 && fp.x < 10.6 && fp.z > -9 && fp.z < 10.8 && W.cam.zoom > 0.5) return;
  if (fp && fp.x > L.x0 - 1 && fp.x < 11 && fp.z > -9 && fp.z < 11 && W.cam.zoom <= 0.5) { camTo(0, 2, 0.95); return; }
  const sp = pickBuilding(e.clientX, e.clientY); if (!sp) return;
  const prev = R.speed; setSpeed(0);
  const resume = () => { if (!R.dayEnded) setSpeed(prev || 1); };
  showSpot(sp, resume);
};
function rushHtml(type) { const r = D.RUSH[type]; return r ? r.map(x => `⏰ ${hhmm(x.from * 60)}–${hhmm(x.to * 60)}: ${x.txt.toLowerCase()}`).join('<br>') : ''; }
// ---------- nhiều quán: quán chính + chi nhánh, mỗi quán có bố trí và nhân viên riêng ----------
const LAYOUT_KEYS = ['tables', 'decor', 'kitchen', 'counters', 'counterStyle', 'doorX', 'doorSet', 'wall', 'floor', 'built', 'level', 'benches', 'theme', 'trash', 'dishware', 'crew'];
const pickLayout = o => Object.fromEntries(LAYOUT_KEYS.map(k => [k, o[k]]));
const offFrac = id => clamp(1 - ((G.liveMin || {})[id] || 0) / Math.max(60, H.close - H.open), 0, 1);
const staffK = l => { if (!l || !l.crew) return 1; const has = r => l.crew.some(m => m.role === r && !m.sick); return !l.built ? 0 : !has('chef') || !has('waiter') ? 0.3 : 1; };
const branchPriceK = () => 1;
function branchName(id) { const i = Object.keys(G.city.branches).indexOf(id); return `Chi nhánh ${i + 1}`; }
function newBranchLayout() {
  const crew = ['chef', 'chef', 'chef', 'waiter', 'waiter', 'waiter', 'cleaner'].map(r => genMember(r, 4));
  return { tables: QUICK_TABLES.map(t => ({ ...t, cond: 100 })), decor: [], kitchen: DEFAULT_KITCHEN.map(k => ({ ...k })), counters: QUICK_COUNTERS.map(k => ({ ...k })), counterStyle: 'mint', doorX: 6.9, doorSet: true, wall: 'stripe', floor: 'diamond', built: true, level: 1, benches: 2, theme: null, trash: [], dishware: 100, crew };
}
function ensureLayout(br) { if (!br.layout) { br.layout = newBranchLayout(); br.layout.level = br.lvl || 1; } return br.layout; }
// mọi quán đang có: [id, object chứa bố trí] (quán đang đứng thì chính là G)
function allShops() {
  const at = G.at || 'main', out = [['main', at === 'main' ? G : G.mainLayout]];
  for (const [id, br] of Object.entries(G.city.branches)) out.push([id, at === id ? G : ensureLayout(br)]);
  return out.filter(x => x[1]);
}
function switchShop(id) {
  const at = G.at || 'main'; if (id === at) return;
  // đóng cảnh hiện tại: khách về, nhân viên về
  for (const c of R.customers) { removeCharacter(c); dropLabel(c); } R.customers = []; R.orders = []; R.ready = [];
  for (const sl of L.passSlots || []) if (sl.dish) { W.scene.remove(sl.dish.mesh); sl.dish = null; }
  sendHome();
  for (const m of R.trashObjs.values()) W.scene.remove(m); R.trashObjs.clear();
  // cất bố trí quán đang đứng
  const cur = pickLayout(G);
  if (at === 'main') G.mainLayout = cur; else { const b = G.city.branches[at]; if (b) { b.layout = cur; b.lvl = cur.level; } }
  // lấy bố trí quán mới
  const next = id === 'main' ? G.mainLayout : ensureLayout(G.city.branches[id]);
  for (const k of LAYOUT_KEYS) G[k] = next[k];
  if (id === 'main') G.mainLayout = null;
  G.at = id;
  G.crew = G.crew || []; for (const m of G.crew) if (m.arrive == null || m.shift == null) { m.shift = m.shift ?? 0; }
  setShopLevel(G.level); setShopName(id === 'main' ? (G.shop || 'Bếp Âu') : (G.shop || 'Bếp Âu') + ' CN' + (Object.keys(G.city.branches).indexOf(id) + 1));
  L.benches = G.benches || 2; setDoor(G.doorX ?? 6.9); setSkin(G.wall || 'stripe', G.floor || 'diamond');
  buildKitchenItems(G.kitchen); buildCounters(G.counters, G.counterStyle); buildWarehouse(G.warehouse); rebuildFurniture();
  for (const t of G.trash) spawnTrashMesh(t);
  autoShifts(); for (const m of G.crew) schedOne(m);
  recount(); syncStaff(); updHud(); updGuide();
  $('sLot').textContent = id === 'main' ? '🏠 ' + lot().name + ' · ' + lot().near : '🏪 ' + branchName(id);
  camTo((L.x0 + 10.3) / 2, 1.5, G.level > 2 ? 0.62 : G.level > 1 ? 0.78 : 1);
  toast(id === 'main' ? '🏠 Đã về quán chính' : `🏪 Đang ở ${branchName(id)}. Bạn xây dựng, thuê người, chỉnh giá ở đây như quán chính.`, 'good');
  save(true);
}
function schedOne(m) {
  const st = shiftOf(m), r = m.sk.resp;
  m.start = st.from; m.leave = st.to;
  m.arrive = r >= 70 ? st.from - 20 : r < 35 ? st.from + rnd(5, 10) : st.from - rnd(0, 10);
}
function shopPicker() {
  const at = G.at || 'main', ids = ['main', ...Object.keys(G.city.branches)];
  const body = modal(`<h3>🏠 Chọn quán</h3><div class="lead">Bấm vào quán nào thì vào quán đó để xây dựng, sửa chữa, thuê người. Các quán còn lại vẫn tự bán hàng.</div>
    <div class="shoplist">${ids.map(id => { const br = G.city.branches[id], lv = id === at ? G.level : id === 'main' ? (G.mainLayout?.level || 1) : br.lvl;
      const cr = id === at ? G.crew : id === 'main' ? G.mainLayout?.crew : ensureLayout(br).crew, last = id === 'main' ? G.mainLast : br.last;
      return `<button data-shop="${id}" class="${id === at ? 'on' : ''}"><b>${id === 'main' ? '🏠 Quán chính' : '🏪 ' + branchName(id)}</b><span>Cấp ${lv} · ${(cr || []).length} nhân viên${last && id !== at ? ` · hôm qua ${last.cust} khách` : ''}${id === at ? ' · <i>đang ở đây</i>' : ''}</span></button>`; }).join('')}</div>`);
  body.onclick = e => { const b = e.target.closest('button[data-shop]'); if (!b) return; closeModal(); switchShop(b.dataset.shop); };
}
// quản lý điều phối người giữa các quán: quán nào thiếu đầu bếp/phục vụ thì lấy từ quán dư
function balanceShops() {
  const shops = allShops(); if (shops.length < 2 || !shops.some(([, l]) => (l.crew || []).some(m => m.role === 'manager'))) return;
  const moved = [];
  for (const role of ['chef', 'waiter', 'cleaner']) {
    for (const [id, l] of shops) {
      if (!l.crew || l.crew.some(m => m.role === role)) continue;
      const donor = shops.filter(([, d]) => d.crew && d.crew.filter(m => m.role === role).length >= 3).sort((a, b) => b[1].crew.filter(m => m.role === role).length - a[1].crew.filter(m => m.role === role).length)[0];
      if (!donor) continue;
      const m = donor[1].crew.filter(x => x.role === role).pop();
      donor[1].crew.splice(donor[1].crew.indexOf(m), 1); l.crew.push(m); m.shift = null;
      moved.push(`${m.name} (${D.STAFF[role].name.toLowerCase()}) sang ${id === 'main' ? 'quán chính' : branchName(id)}`);
    }
  }
  if (moved.length) { if (G.crew.some(m => m.shift == null)) autoShifts(); toast('🧑‍💼 Quản lý điều phối giữa các quán: ' + moved.join('; ')); }
}
function branchCard(sp, resume) {
  const br = sp.br, nx = D.LEVELS[br.lvl + 1], last = br.last;
  const body = modal(`<h3>🏠 Bếp Âu · chi nhánh</h3><div class="lead">Khai trương ngày ${br.opened}. Chi nhánh tự vận hành theo uy tín chung của Bếp Âu.</div>
    <table class="rep"><tr><td>Cấp quán</td><td>${D.LEVELS[br.lvl].name}</td></tr><tr><td>⭐ Uy tín chi nhánh</td><td>${Math.round(br.rep)}/100</td></tr>
    ${last ? `<tr><td>👥 Khách hôm qua</td><td>${last.cust}</td></tr><tr><td>Doanh thu hôm qua</td><td>${fmtFull(last.rev)}</td></tr><tr><td>Lãi hôm qua</td><td class="${last.profit >= 0 ? 'pos' : 'neg'}">${fmtFull(last.profit)}</td></tr>` : '<tr><td colspan="2">Chưa có số liệu, đợi hết ngày đầu tiên.</td></tr>'}</table>
    <div class="mfoot"><button class="btn mint" id="goBr">🏪 Vào chi nhánh để xây dựng, quản lý</button>${nx ? `<button class="btn" id="upBr" ${G.money < nx.cost * 0.7 ? 'disabled' : ''}>⬆️ Nâng lên ${nx.name} (${fmt(nx.cost * 0.7)})</button>` : ''}<button class="btn ghost" id="closeBr">Đóng cửa chi nhánh</button></div>`, resume);
  body.querySelector('#goBr').onclick = () => { modal.onClose = null; closeModal(); if (resume) resume(); switchShop(sp.id); };
  const up = body.querySelector('#upBr');
  if (up) up.onclick = () => { const c = nx.cost * 0.7; if (G.money < c) return; G.money -= c; G.today.invest = (G.today.invest || 0) + c; br.lvl++; setupCity(); closeModal(); toast(`🏗️ Chi nhánh đã lên ${D.LEVELS[br.lvl].name}`, 'good'); updHud(); };
  body.querySelector('#closeBr').onclick = e => { if (!e.target.dataset.sure) { e.target.dataset.sure = 1; e.target.textContent = 'Bấm lần nữa để đóng cửa'; return; } delete G.city.branches[sp.id]; setupCity(); closeModal(); toast('Đã đóng cửa chi nhánh'); };
}
function rivalCard(name, chain, info, resume, onThug) {
  setTimeout(() => { const b = $('hireThug'); if (b) b.onclick = () => hireThug(name, onThug); }, 0);
  modal(`<h3>🤖 ${name}</h3><div class="lead">Quán đối thủ · ${chain.style}</div>
    <table class="rep">
      <tr><td>⭐ Uy tín</td><td>${info.rep}/100</td></tr>
      <tr><td>🍕 Giá pizza</td><td>${fmt(Math.round(D.DISHES.pizza.base * info.price / 1000) * 1000)}</td></tr>
      <tr><td>🥩 Giá bít tết</td><td>${fmt(Math.round(D.DISHES.steak.base * info.price / 1000) * 1000)}</td></tr>
      ${info.cust != null ? `<tr><td>👥 Khách hôm qua</td><td>${info.cust}</td></tr>` : info.live ? `<tr><td>👥 Khách đang ngồi trong quán</td><td>${R.rcust.filter(c => c.state === 'eating').length}/${W.rivalShop ? W.rivalShop.seats.length : 0}</td></tr><tr><td>👥 Khách vào quán hôm nay</td><td>${G.today.rivalServed || 0}</td></tr>` : `<tr><td>👥 Khách mỗi ngày (ước tính)</td><td>~${Math.round(info.rep * 1.3 / info.price)}</td></tr>`}
      ${info.txt ? `<tr><td>📢 Đang làm gì</td><td style="font-weight:400">${info.txt}</td></tr>` : ''}
    </table>
    <div class="mfoot" style="justify-content:flex-start">${info.live ? '<button class="btn" id="seeRival">👀 Nhìn vào quán đối thủ</button>' : ''}<button class="btn ghost" id="hireThug" ${G.thugDay === G.day || G.money < D.THUG_HIRE ? 'disabled' : ''}>🕶️ Thuê giang hồ quậy quán (${fmt(D.THUG_HIRE)})</button></div>
    <div class="note" style="margin-top:6px">⚠️ Thuê giang hồ làm quán đối thủ mất khách và mất uy tín vài ngày, nhưng có ${Math.round(D.THUG_CAUGHT * 100)}% bị công an bắt quả tang: phạt ${fmt(D.THUG_FINE)} và mất uy tín. Mỗi ngày thuê được 1 lần.</div>
    <div class="note">🔒 Quán đối thủ: bạn nhìn được khách ra vào qua cửa kính, nhưng không điều khiển được gì bên trong.<br>💡 ${info.price < 1 ? 'Quán này bán rẻ hơn giá thị trường, đừng đua giá mà hãy làm quán đẹp và món ngon hơn.' : 'Quán này bán đắt, bạn có thể hút khách bằng giá mềm hơn.'}</div>`, resume);
}
// mặt bằng tầng trệt tòa nhà cao: lúc trống, lúc đã có người thuê
function gfState(sp) {
  G.city.gf = G.city.gf || {};
  let r = G.city.gf[sp.id];
  if (!r || G.day >= r.until) {
    const vacant = Math.random() < 0.4;
    r = G.city.gf[sp.id] = { vacant, until: G.day + (vacant ? 3 + Math.floor(Math.random() * 5) : 4 + Math.floor(Math.random() * 10)), tenant: vacant ? null : pickOne(D.GF_TENANTS) };
  }
  return r;
}
const isTower = sp => sp.h > 22 && ['office', 'hotel', 'apartment', 'mall'].includes(sp.kindName);
const isRentable = sp => sp.role === 'auto' && (sp.kindName === 'shop' || isTower(sp));
function towerCard(sp, resume) {
  const st = gfState(sp), cost = Math.round(branchCost(sp) * 1.4 / 1e7) * 1e7;
  const est = shopDay(sp, G.rep * 0.9, 1, 1, true); est.cust = Math.round(est.cust * 1.6); est.rev = Math.round(est.rev * 1.6); est.profit = Math.round(est.rev * 0.62 - 3.2e6 - D.TOWER_RENT);
  const left = st.until - G.day;
  const body = modal(`<h3>${CITY_ICON[sp.kindName] || '🏢'} ${NB[sp.type]?.label || 'Tòa nhà cao tầng'}</h3>
    <div class="lead">Tòa nhà cao tầng. Mặt bằng tầng trệt ${st.vacant ? '<b style="color:#2f9a6f">đang trống, cho thuê</b>' : `<b style="color:#d65d46">đã có người thuê</b> (${st.tenant})`}.</div>
    <table class="rep"><tr><td>Tình trạng</td><td>${st.vacant ? `Còn trống khoảng ${left} ngày nữa, sau đó có thể có người khác thuê mất` : `Hợp đồng của họ còn khoảng ${left} ngày, sau đó có thể trống`}</td></tr>
    <tr><td>Đặt cọc + sửa sang</td><td>${fmtFull(cost)}</td></tr><tr><td>Tiền thuê thêm mỗi ngày</td><td>${fmtFull(D.TOWER_RENT)}</td></tr>
    <tr><td>Khách mỗi ngày (ước tính)</td><td>~${est.cust} (đông hơn nhà phố vì người trong tòa nhà xuống ăn)</td></tr><tr><td>Lãi mỗi ngày (ước tính)</td><td class="${est.profit >= 0 ? 'pos' : 'neg'}">${fmtFull(est.profit)}</td></tr></table>
    ${st.vacant ? `<div class="mfoot"><button class="btn mint" id="rentGf" ${G.money < cost ? 'disabled' : ''}>${G.money < cost ? 'Chưa đủ tiền' : 'Thuê tầng trệt mở chi nhánh 🏪'}</button></div>` : '<div class="note">Quay lại xem sau vài ngày, có thể mặt bằng sẽ trống.</div>'}`, resume);
  const b = body.querySelector('#rentGf');
  if (b) b.onclick = () => {
    if (G.money < cost) return;
    G.money -= cost; G.today.invest = (G.today.invest || 0) + cost;
    G.city.branches[sp.id] = { lvl: 1, rep: Math.round(G.rep * 0.9), opened: G.day, tower: sp.kindName };
    setupCity(); updHud(); closeModal(); toast('🏪 Khai trương chi nhánh Bếp Âu ở tầng trệt tòa nhà!', 'good'); save(true);
  };
}
function hireThug(name, onHit) {
  if (G.money < D.THUG_HIRE || G.thugDay === G.day) return;
  G.money -= D.THUG_HIRE; G.today.costs = G.today.costs || {}; G.today.other += D.THUG_HIRE; G.thugDay = G.day;
  closeModal();
  if (Math.random() < D.THUG_CAUGHT) {
    G.money -= D.THUG_FINE; G.today.fines = (G.today.fines || 0) + D.THUG_FINE; G.rep = clamp(G.rep - 10, 0, 100);
    toast(`🚓 Công an bắt quả tang nhóm giang hồ quậy ${name}! Bạn bị phạt ${fmt(D.THUG_FINE)}, uy tín −10.`, 'bad');
  } else {
    onHit && onHit();
    toast(`🕶️ Giang hồ đã sang quậy ${name}. Quán đó mất khách và mất uy tín mấy ngày tới.`, 'good');
  }
  updHud(); save(true);
}
function showSpot(sp, resume) {
  setTimeout(() => { const b = $('seeRival'); if (b) b.onclick = () => { modal.onClose = null; closeModal(); if (resume) resume(); const r = W.rivalShop.inside; camTo(r.x, r.z, 0.95); }; }, 0);
  if (sp.near) {
    const nb = sp.nb;
    if (nb.type === 'rival') return rivalCard(nb.name, D.RIVAL_CHAINS[0], { ...rivalInfo(), live: true, txt: G.day <= G.rival.until ? G.rival.txt : 'Đang yên ắng' }, resume, () => { G.rival = { factor: 1.25, until: G.day + 2, txt: `🕶️ ${nb.name} vừa bị giang hồ quậy, khách sợ không dám vào. Khách kéo sang quán bạn nhiều hơn.` }; });
    const g = D.NB_GROUP[nb.type];
    return modal(`<h3>🏢 ${nb.name}</h3><div class="lead">${NB[nb.type].label} ngay cạnh quán</div>
      ${g ? `<div class="note">Mang tới nhiều khách <b>${D.GROUPS[g].name.toLowerCase()}</b>.${rushHtml(nb.type) ? '<br>' + rushHtml(nb.type) : ''}</div>` : ''}`, resume);
  }
  if (sp.role === 'rival' && sp.mine) return branchCard(sp, resume);
  if (sp.role === 'rival') { const co = G.cos.find(c => c.id === sp.chain.id), n = Object.values(G.city.rivals).filter(r => r.chain === sp.chain.id).length; return rivalCard(sp.name, sp.chain, { ...sp.rv, txt: `Quán cấp ${sp.rv.lvl || 1}. Chuỗi này có ${n + (sp.chain.id === 'nhanhy' ? 1 : 0)} quán${co ? ', tiềm lực ' + (co.cash > 8e8 ? 'mạnh' : co.cash > 2e8 ? 'vừa' : 'yếu, có thể sắp đóng cửa') : ''}.`, cust: sp.rv.last?.cust }, resume, () => { sp.rv.rep = Math.max(5, sp.rv.rep - 15); if (co) co.cash -= 3e7; (G.city.news = G.city.news || []).unshift(`🕶️ ${sp.name} bị giang hồ quậy phá, uy tín giảm mạnh.`); }); }
  if (sp.role === 'lot') {
    const owned = G.yards.includes(sp.id);
    if (owned) return modal(`<h3>🏭 Kho dự trữ của bạn</h3><div class="lead">Chứa thêm ${D.CAP_YARD} phần mỗi loại nguyên liệu. Xe tải chở từ kho này về quán mỗi khi nhập sỉ.</div>`, resume);
    const bcost = Math.round((D.YARD_PRICE + branchCost(sp) * 0.5) / 1e7) * 1e7, est = shopDay(sp, G.rep * 0.9, 1, 1, true);
    est.cust = Math.round(est.cust * 1.15); est.rev = Math.round(est.rev * 1.15);
    const body = modal(`<h3>🌱 Đất trống</h3>
      <div class="lead">Lô đất này đang rao bán. Bạn chọn dùng nó vào việc gì:</div>
      <div class="lotpick">
        <div class="lp"><b>🏭 Làm kho dự trữ</b><div class="note">Chứa thêm ${D.CAP_YARD} phần mỗi loại nguyên liệu. Chi phí điện, bảo vệ 120.000đ/ngày.</div>
          <div>Giá đất + xây kho: <b>${fmtFull(D.YARD_PRICE)}</b></div>
          <button class="btn mint" id="buyYard" ${G.money < D.YARD_PRICE ? 'disabled' : ''}>${G.money < D.YARD_PRICE ? 'Chưa đủ tiền' : 'Mua làm kho'}</button></div>
        <div class="lp"><b>🏪 Xây nhà hàng chi nhánh</b><div class="note">Tự xây quán mới trên đất của mình: rộng hơn nhà phố, khách nhiều hơn khoảng 15%, không tốn tiền thuê.</div>
          <div>Giá đất + xây quán: <b>${fmtFull(bcost)}</b></div><div>Khách mỗi ngày (ước tính): <b>~${est.cust}</b></div>
          <button class="btn mint" id="buildBr" ${G.money < bcost ? 'disabled' : ''}>${G.money < bcost ? 'Chưa đủ tiền' : 'Xây chi nhánh'}</button></div>
      </div>`, resume);
    const b = body.querySelector('#buyYard');
    if (b) b.onclick = () => {
      if (G.money < D.YARD_PRICE) return;
      G.money -= D.YARD_PRICE; G.today.invest = (G.today.invest || 0) + D.YARD_PRICE; G.yards.push(sp.id);
      setupCity(); updWh(); updHud(); closeModal();
      toast(`🏭 Đã mua đất làm kho dự trữ! Sức chứa mỗi loại: ${cap()} phần`, 'good'); save(true);
    };
    const bb = body.querySelector('#buildBr');
    if (bb) bb.onclick = () => {
      if (G.money < bcost) return;
      G.money -= bcost; G.today.invest = (G.today.invest || 0) + bcost;
      G.city.branches[sp.id] = { lvl: 1, rep: Math.round(G.rep * 0.9), opened: G.day, own: true };
      setupCity(); updHud(); closeModal(); toast('🏪 Đã xây xong chi nhánh Bếp Âu trên đất của bạn!', 'good'); save(true);
    };
    return;
  }
  if (sp.role === 'landmark') { const g = D.NB_GROUP[sp.type]; return modal(`<h3>${sp.icon} ${sp.name}</h3><div class="lead">Địa danh của TP.HCM. Vị trí trên bản đồ tính theo tọa độ thật (thu gọn khoảng cách để vừa màn hình).</div>${g ? `<div class="note">Khu này đông khách <b>${D.GROUPS[g].name.toLowerCase()}</b>. Sau này có thể mở chi nhánh gần đây.</div>` : ''}`, resume); }
  if (sp.type === 'park') return modal(`<h3>🌳 Công viên</h3><div class="lead">Người dân chạy bộ buổi sáng, gia đình đi dạo buổi tối.</div>`, resume);
  const t = sp.type, g = D.NB_GROUP[t];
  if (isTower(sp)) return towerCard(sp, resume);
  if (sp.kindName === 'shop' && !gfState(sp).vacant) { const st = gfState(sp); return modal(`<h3>🏬 Dãy nhà phố</h3><div class="lead">Mặt bằng này <b style="color:#d65d46">đã có người thuê</b> (${st.tenant}).</div><div class="note">Hợp đồng của họ còn khoảng ${st.until - G.day} ngày, sau đó có thể trống. Trên bản đồ, chỗ có 🔑 là đang cho thuê.</div>`, resume); }
  const canOpen = sp.kindName === 'shop', cost = canOpen ? branchCost(sp) : 0, est = canOpen ? shopDay(sp, G.rep * 0.9, 1, 1, true) : null;
  const body = modal(`<h3>${CITY_ICON[sp.kindName] || '🏢'} ${sp.kindName === 'shop' ? 'Dãy nhà phố' : NB[t].label}</h3><div class="lead">${canOpen ? 'Mặt bằng nhà phố đang cho thuê. Thuê làm chi nhánh Bếp Âu: chi nhánh tự kinh doanh, lãi lỗ cộng vào cuối mỗi ngày.' : 'Khu phố khác trong thành phố. Chỉ mở chi nhánh được ở các dãy nhà phố.'}</div>${g ? `<div class="note">Nhiều khách <b>${D.GROUPS[g].name.toLowerCase()}</b>.${rushHtml(t) ? '<br>' + rushHtml(t) : ''}</div>` : ''}
    ${canOpen ? `<table class="rep"><tr><td>Đặt cọc thuê + sửa sang</td><td>${fmtFull(cost)}</td></tr><tr><td>Cách trung tâm (Bitexco)</td><td>${(centerDist(sp) / 9.5).toFixed(1)} km</td></tr><tr><td>Khách mỗi ngày (ước tính)</td><td>~${est.cust}</td></tr><tr><td>Lãi mỗi ngày (ước tính)</td><td>${fmtFull(est.profit)}</td></tr></table>
    <div class="mfoot"><button class="btn mint" id="openBr" ${G.money < cost ? 'disabled' : ''}>${G.money < cost ? 'Chưa đủ tiền' : 'Mở chi nhánh ở đây 🏪'}</button></div>` : ''}`, resume);
  const ob = body.querySelector('#openBr');
  if (ob) ob.onclick = () => {
    if (G.money < cost) return;
    G.money -= cost; G.today.invest = (G.today.invest || 0) + cost; G.city.branches[sp.id] = { lvl: 1, rep: Math.round(G.rep * 0.9), opened: G.day };
    setupCity(); updHud(); closeModal(); toast('🏪 Khai trương chi nhánh Bếp Âu mới! Lãi lỗ được cộng vào cuối mỗi ngày.', 'good'); save(true);
  };
}

// ---------- các tab ----------
$('tabs').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.t === 'build') return toggleBuild();
  const prev = R.speed; setSpeed(0);
  const resume = () => { if (!R.dayEnded) setSpeed(prev || 1); };
  ({ bank: tabBank, menu: tabMenu, mgr: tabMgr, staff: tabStaff, stock: tabStock, report: tabReport, map: tabMap, opt: tabOpt })[b.dataset.t](resume);
};
function tasteBoard(resume) {
  const mix = lot().mix, tot = Object.values(mix).reduce((a, b) => a + b, 0), DN = { pizza: '🍕 Pizza', pasta: '🍝 Mì Ý', steak: '🥩 Bít tết' };
  const rows = Object.entries(D.GROUPS).map(([g, G2]) => {
    const fav = Object.entries(G2.like).sort((a, b) => b[1] - a[1]);
    const tops = Object.entries(D.TOPS).map(([k, t]) => [k, t.like[g] || 0]);
    const likes = tops.filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]), hates = tops.filter(x => x[1] < 0).sort((a, b) => a[1] - b[1]);
    const best = dishKeys().filter(k => G.menuOn[k]).sort((a, b) => dishLike(b, g) - dishLike(a, g))[0];
    const hearts = v => '❤'.repeat(Math.max(1, Math.round(v)));
    return `<div class="card crew"><div class="crewhd"><b><i class="dot" style="background:${G2.color}"></i>${G2.name}</b><span class="meta">${Math.round(mix[g] / tot * 100)}% khách khu này · hài lòng ${Math.round(G.sat[g])}</span></div>
      <div class="taste"><span>Món thích:</span><span>${fav.map(([k, v]) => `${DN[k]} <b class="hrt">${hearts(v)}</b>`).join(' · ')}</span>
      <span>Topping thích:</span><span>${likes.map(([k]) => D.TOPS[k].icon + ' ' + D.TOPS[k].name).join(', ') || '—'}</span>
      <span>Không thích:</span><span class="bad">${hates.map(([k]) => D.TOPS[k].icon + ' ' + D.TOPS[k].name).join(', ') || '—'}</span>
      <span>Chịu chi:</span><span>${G2.fair >= 1.3 ? 'Rất cao 💰💰💰' : G2.fair >= 1.1 ? 'Cao 💰💰' : G2.fair >= 0.95 ? 'Vừa 💰' : 'Thấp, thích rẻ'} · kiên nhẫn ${G2.patience >= 60 ? 'cao' : G2.patience >= 50 ? 'vừa' : 'thấp'}</span>
      <span>Hợp nhất:</span><span>${best ? DISH(best).icon + ' ' + DISH(best).name : '—'}</span></div></div>`;
  }).join('');
  const body = modal(`<h3>📋 Khẩu vị từng nhóm khách</h3><div class="lead">Dựa vào bảng này để tạo món mới ở Bếp sáng tạo cho đúng gu khách quanh quán.</div>${rows}
    <div class="mfoot"><button class="btn ghost" id="tbBack">← Về thực đơn</button></div>`, resume);
  $('tbBack').onclick = () => { modal.onClose = null; tabMenu(resume); };
}
function tabMenu(resume) {
  const draw = () => {
    const body = modal(`<h3>🍽️ Thực đơn & giá</h3><div class="lead">Giá gốc là giá thị trường. Quán càng đẹp, khách càng chịu trả giá cao hơn (hiện +${Math.round((beautyPrice() - 1) * 100)}%).</div>
      <div class="mfoot" style="justify-content:flex-start;margin:0 0 8px"><button class="btn mint" id="openRecipe">👨‍🍳 Bếp sáng tạo: tạo món mới</button><button class="btn" id="openTaste">📋 Khẩu vị khách</button></div>
      ${dishKeys().map(k => {
        const d = DISH(k);
        return `<div class="dish"><div class="ic">${d.icon}</div><div><b>${d.name}</b>${d.custom ? ' <span class="tag">món riêng</span>' : ''}<div class="meta">Vốn ~${fmt(d.cost)} · nấu ${d.cook} phút · giá gốc ${fmt(d.base)}</div>
        <div class="meta">${d.custom ? 'Topping: ' + topsTxt(d.tops) : 'Nguyên liệu: ' + Object.keys(d.ing).map(i => D.ING[i].icon + ' ' + D.ING[i].name).join(', ')}</div>
        <label style="flex-direction:row;align-items:center;gap:6px;margin-top:4px"><input type="checkbox" data-on="${k}" ${G.menuOn[k] ? 'checked' : ''}> Đang bán</label>
        ${d.custom ? `<button class="btn sm ghost" data-edit="${k}" style="margin-top:4px">✏️ Sửa món</button>` : ''}</div>
        <div class="pricebox"><button data-k="${k}" data-d="-10000">−</button><span>${fmt(G.prices[k])}</span><button data-k="${k}" data-d="10000">+</button></div></div>`;
      }).join('')}`, resume);
    body.onclick = e => {
      if (e.target.id === 'openRecipe') { modal.onClose = null; closeModal(); openRecipe(null, resume); return; }
      if (e.target.id === 'openTaste') { modal.onClose = null; tasteBoard(resume); return; }
      const ed = e.target.closest('button[data-edit]'); if (ed) { modal.onClose = null; closeModal(); openRecipe(ed.dataset.edit, resume); return; }
      const b = e.target.closest('button[data-k]'); if (!b) return; const k = b.dataset.k;
      G.prices[k] = clamp(G.prices[k] + +b.dataset.d, Math.round(DISH(k).base * 0.5 / 1000) * 1000, DISH(k).base * 2.5); draw();
    };
    body.onchange = e => { const k = e.target.dataset.on; if (k) G.menuOn[k] = e.target.checked; };
  };
  draw();
}

// ---------- Bếp sáng tạo ----------
const RC = { id: null, base: 'pizza', tops: [], name: '', resume: null };
function openRecipe(id, resume) {
  RC.resume = resume;
  const r = id && G.recipes.find(x => x.id === id);
  if (r) Object.assign(RC, { id: r.id, base: r.base, tops: [...r.tops], name: r.name });
  else Object.assign(RC, { id: null, base: 'pizza', tops: [], name: '' });
  $('recipe').classList.remove('hidden');
  renderRecipe();
}
function closeRecipe() { $('recipe').classList.add('hidden'); const f = RC.resume; RC.resume = null; if (f) f(); }
function renderRecipe() {
  const B = { pizza: '🍕 Pizza', pasta: '🍝 Mì Ý', steak: '🥩 Bít tết' };
  $('rBase').innerHTML = Object.entries(B).map(([k, v]) => `<button data-b="${k}" class="${RC.base === k ? 'on' : ''}">${v}</button>`).join('');
  const mine = G.recipes.filter(r => r.base === RC.base);
  const base = D.DISHES[RC.base];
  $('rList').innerHTML = `<div class="rc" data-r=""><i>${base.icon}</i><div><b>${base.name}</b><small>Món gốc · bán ${fmt(G.prices[RC.base])}</small></div></div>`
    + mine.map(r => `<div class="rc ${RC.id === r.id ? 'on' : ''}" data-r="${r.id}"><i>${base.icon}</i><div><b>${r.name}</b><small>Bán ${fmt(G.prices[r.id])} · vốn ${fmt(DISH(r.id).cost)}</small></div></div>`).join('')
    + `<div class="rc new ${RC.id ? '' : 'on'}" data-r="new">＋ Công thức mới</div>`;
  $('rLimit').textContent = `Đã tạo ${G.recipes.length}/${D.MAX_RECIPES} món. Mỗi món mới tốn ${fmt(D.RECIPE_FEE)} tiền thử món và in thực đơn. Món mới được khách tò mò ghé thử nhiều hơn trong 3 ngày đầu.`;
  if (document.activeElement !== $('rName')) $('rName').value = RC.name || '';
  const cnt = {}; RC.tops.forEach(t => cnt[t] = (cnt[t] || 0) + 1);
  $('rTops').innerHTML = D.TOP_GROUPS.map(([gn, keys]) => {
    const ks = keys.filter(k => D.TOPS[k].on.includes(RC.base)); if (!ks.length) return '';
    return `<div class="tg">${gn}</div>` + ks.map(k => { const t = D.TOPS[k], n = cnt[k] || 0;
      return `<div class="ig ${n ? 'on' : ''}" data-t="${k}"><span class="e">${t.icon}</span>${t.name}<small>${fmt(t.cost)}</small>${n ? `<b class="cnt">×${n}</b><button class="minus" data-m="${k}" title="Bớt 1 phần">−</button>` : ''}</div>`; }).join('');
  }).join('');
  $('rTopsInfo').textContent = RC.tops.length ? `Đã thêm ${RC.tops.length} phần topping. Bấm nhiều lần để thêm nhiều phần, bấm − để bớt.` : 'Bấm vào topping để thêm. Bấm nhiều lần để thêm nhiều phần.';
  drawDish($('rCanvas'), RC.base, RC.tops, D.TOPS, RC.name);
  const ingCost = Object.entries(base.ing).reduce((s, [i, n]) => s + D.ING[i].price * n, 0);
  const topCost = RC.tops.reduce((s, t) => s + D.TOPS[t].cost, 0);
  const sug = recipeBasePrice(RC.base, RC.tops);
  const likes = Object.entries(D.GROUPS).map(([g, gr]) => ({ g, gr, v: recipeLike(RC.base, RC.tops, g) / Math.max(0.1, gr.like[RC.base]) })).sort((a, b) => b.v - a.v);
  $('rSum').innerHTML = `<div class="r"><span>Nguyên liệu nền (${Object.keys(base.ing).map(i => D.ING[i].icon).join('')})</span><b>${fmt(ingCost)}</b></div>
    <div class="r"><span>Topping</span><b>${fmt(topCost)}</b></div>
    <div class="r"><span>Giá vốn mỗi phần</span><b>${fmt(ingCost + topCost)}</b></div>
    <div class="r"><span>Giá bán đề xuất</span><b style="color:var(--brand2)">${fmt(sug)}</b></div>
    <div class="rsec" style="margin:8px 0 2px">KHÁCH NÀO THÍCH? (so với món gốc)</div>
    <div class="likes">${likes.map(x => { const pct = Math.round((x.v - 1) * 100); return `<span>${x.gr.name}</span><div class="bar"><i style="width:${clamp(50 + pct, 4, 100)}%;background:${x.gr.color}"></i></div><em style="font-style:normal;font-size:11px;color:${pct >= 0 ? '#2f9a6f' : '#d65d46'}">${pct >= 0 ? '+' : ''}${pct}%</em>`; }).join('')}</div>`;
  const isNew = !RC.id;
  $('rSave').textContent = isNew ? `💾 Lưu vào thực đơn (${fmt(D.RECIPE_FEE)})` : '💾 Lưu thay đổi';
  $('rSave').disabled = !RC.tops.length || (isNew && (G.money < D.RECIPE_FEE || G.recipes.length >= D.MAX_RECIPES));
}
$('rBase').onclick = e => { const b = e.target.closest('button[data-b]'); if (!b) return; RC.base = b.dataset.b; RC.id = null; RC.tops = []; RC.name = ''; renderRecipe(); };
$('rList').onclick = e => {
  const c = e.target.closest('.rc'); if (!c) return;
  const id = c.dataset.r;
  if (id === 'new' || id === '') { RC.id = null; RC.tops = []; RC.name = ''; }
  else { const r = G.recipes.find(x => x.id === id); Object.assign(RC, { id: r.id, tops: [...r.tops], name: r.name }); }
  $('rName').value = RC.name; renderRecipe();
};
$('rTops').onclick = e => {
  const m = e.target.closest('button.minus');
  if (m) { const i = RC.tops.lastIndexOf(m.dataset.m); if (i >= 0) RC.tops.splice(i, 1); return renderRecipe(); }
  const c = e.target.closest('.ig'); if (!c) return;
  if (RC.tops.length >= D.MAX_TOPS) return toast('Món đã quá nhiều topping rồi');
  RC.tops.push(c.dataset.t);
  renderRecipe();
};
$('rName').oninput = () => { RC.name = $('rName').value; };
$('rName').onkeydown = e => e.stopPropagation();
$('rCancel').onclick = closeRecipe;
$('rSave').onclick = () => {
  if (!RC.tops.length) return;
  const autoName = () => `${D.DISHES[RC.base].name.split(' ')[0] === 'Pizza' ? 'Pizza' : RC.base === 'pasta' ? 'Mì Ý' : 'Bít tết'} ${[...new Set(RC.tops)].slice(0, 2).map(t => D.TOPS[t].name.toLowerCase()).join(' ')}`;
  const name = (RC.name || '').trim() || autoName();
  if (RC.id) {
    const r = G.recipes.find(x => x.id === RC.id); r.tops = [...RC.tops]; r.name = name;
    DISH_CACHE.delete(r.id); G.prices[r.id] = clamp(G.prices[r.id], DISH(r.id).base * 0.5, DISH(r.id).base * 2.5);
    toast(`✏️ Đã sửa món ${name}`, 'good');
  } else {
    if (G.money < D.RECIPE_FEE) return toast('Không đủ tiền');
    const id = 'r' + Date.now().toString(36);
    G.recipes.push({ id, base: RC.base, tops: [...RC.tops], name, day: G.day });
    G.money -= D.RECIPE_FEE; G.today.other += D.RECIPE_FEE;
    G.prices[id] = recipeBasePrice(RC.base, RC.tops); G.menuOn[id] = true;
    RC.id = id;
    toast(`🎉 Món mới "${name}" đã lên thực đơn!`, 'good');
  }
  RC.name = name; renderRecipe(); updHud();
};
let staffRole = 'chef'; const CREW_OPEN = new Set();
function skillBars(m, train) {
  return D.ROLE_SKILLS[m.role].map(k => {
    const v = m.sk[k], segs = [0, 1, 2, 3, 4].map(i => `<i><b style="width:${clamp((v - i * 20) / 20, 0, 1) * 100}%"></b></i>`).join('');
    const can = train && v < 100 && m.trainDay !== G.day;
    return `<div class="skrow"><span class="skn">${D.SKILLS[k]}</span><span class="skbar">${segs}</span><span class="skv">${v}</span>${train ? `<button class="mini" data-train="${m.id}" data-sk="${k}" ${can ? '' : 'disabled'}>+ Đào tạo</button>` : ''}</div>`;
  }).join('');
}
function arriveTxt(m) {
  if (m.sick) return '<span class="bad">🤒 Ốm, nghỉ hôm nay</span>';
  if (m.fresh) return '<span class="good">🆕 Mới tuyển</span>';
  if (m.arrive == null) return '';
  const d = Math.round(m.arrive - (m.start ?? H.open));
  return d > 0 ? `<span class="bad">⏰ Đi trễ ${d} phút</span>` : d <= -15 ? `<span class="good">✅ Tới sớm ${-d} phút</span>` : `<span>🕖 Tới sớm ${-d} phút</span>`;
}
function tabStaff(resume) {
  ensureCrew();
  const draw = () => {
    const S = D.STAFF[staffRole], mine = G.crew.filter(m => m.role === staffRole), full = mine.length >= maxOf(staffRole);
    const total = G.crew.reduce((a, m) => a + wageOf(m), 0);
    const body = modal(`<h3>👨‍🍳 Nhân viên</h3><div class="lead">Lương trả cuối ngày, tổng ${fmt(total)}/ngày. Tay nghề cao thì lương cao. Mỗi buổi đào tạo tốn ${fmt(D.TRAIN_COST)} và tăng một chút (mỗi bậc 20 điểm), mỗi người học 1 buổi/ngày.</div>
      <div class="card crew"><div class="crewhd"><b>🕖 Giờ mở cửa</b><span class="meta">${G.hoursNext ? 'Giờ mới áp dụng từ ngày mai' : ''}</span></div>
        <div class="hrs">Mở <select id="hOpen">${[6, 7, 8, 9, 10, 11, 12].map(h => `<option value="${h}" ${(G.hoursNext || G.hours).open === h * 60 ? 'selected' : ''}>${h}:00</option>`).join('')}</select>
        Đóng <select id="hClose">${[17, 18, 19, 20, 21, 22, 23, 24].map(h => `<option value="${h}" ${(G.hoursNext || G.hours).close === h * 60 ? 'selected' : ''}>${h}:00</option>`).join('')}</select></div>
        <div class="meta">Mỗi người làm tối đa 6 tiếng. Hôm nay chia ${shifts().length} ca: ${shifts().map(shiftTxt).join(', ')}. ${hasMgr() ? '🧑‍💼 Quản lý tự xếp ca cho mọi người.' : 'Chưa có quản lý nên bạn tự xếp ca cho từng người bên dưới.'}</div>
        ${shiftGaps().length ? `<div class="meta bad">⚠️ ${shiftGaps().join('; ')}</div>` : ''}
        <div class="hrs"><label><input type="checkbox" id="pMeal" ${G.perks.meal ? 'checked' : ''}> 🍱 Bữa ăn nhân viên (40k/người/ngày)</label><label><input type="checkbox" id="pIns" ${G.perks.ins ? 'checked' : ''}> 🩺 Bảo hiểm (60k/người/ngày)</label></div>
        <div class="meta">Không tăng lương, không đãi ngộ, không đào tạo thì nhân viên chán việc: làm chậm, hay đi trễ, có khi nghỉ ngang.</div></div>
      <div class="roletabs">${Object.entries(D.STAFF).map(([k, s]) => `<button data-role="${k}" class="${k === staffRole ? 'on' : ''}">${s.icon}<span>${s.name}</span><em>${G.staff[k]}</em></button>`).join('')}</div>
      <div class="meta">${S.desc} Tối đa ${maxOf(staffRole)} người${G.level < 3 && ['chef', 'waiter', 'cleaner'].includes(staffRole) ? ' (nâng cấp quán để thuê thêm)' : ''}.</div>
      ${mine.length ? mine.map(m => `<div class="card crew"><div class="crewhd"><b>${m.female ? '👩' : '👨'} ${m.name}</b><span class="wage">${fmt(wageOf(m))}/ngày</span></div>
        <div class="meta">${m.traits.map((t, i) => `<span class="trait ${D.TRAITS_BAD.includes(t) ? 'b' : 'g'}">${t}</span>`).join(' ')} · ${arriveTxt(m)} <button class="mini ghost" data-exp="${m.id}">${CREW_OPEN.has(m.id) ? '▴ Ẩn' : '▾ Hiện'}</button></div>
        ${CREW_OPEN.has(m.id) ? `<div class="skrow"><span class="skn">Ca làm</span><select data-shift="${m.id}" ${hasMgr() ? 'disabled' : ''}>${shifts().map(x => `<option value="${x.i}" ${shiftOf(m).i === x.i ? 'selected' : ''}>${shiftTxt(x)}</option>`).join('')}</select></div>
        <div class="skrow"><span class="skn">Tinh thần</span><span class="skbar mor"><i style="grid-column:span 5"><b style="width:${Math.round(m.mor ?? 70)}%;background:${(m.mor ?? 70) > 55 ? '#5fb796' : (m.mor ?? 70) > 30 ? '#f6c86c' : '#ef8f8f'}"></b></i></span><span class="skv">${Math.round(m.mor ?? 70)}</span><button class="mini" data-raise="${m.id}" ${m.raiseDay === G.day ? 'disabled' : ''}>+10% lương</button></div>
        ${skillBars(m, true)}
        <div class="crewft"><button class="mini ghost" data-fire="${m.id}" ${mine.length <= S.min ? 'disabled' : ''}>Cho nghỉ việc</button></div>` : ''}</div>`).join('') : '<div class="note">Chưa có ai. Tuyển ở danh sách ứng viên bên dưới.</div>'}
      <h4>📄 Ứng viên đang chờ phỏng vấn</h4>
      ${G.cands[staffRole].map((m, i) => `<div class="card crew cand"><div class="crewhd"><b>${m.female ? '👩' : '👨'} ${m.name}</b><span class="wage">${fmt(wageOf(m))}/ngày</span></div>
        <div class="meta">${m.traits.map(t => `<span class="trait ${D.TRAITS_BAD.includes(t) ? 'b' : 'g'}">${t}</span>`).join(' ')} <button class="mini ghost" data-exp="c${i}">${CREW_OPEN.has('c' + i) ? '▴ Ẩn' : '▾ Hiện'}</button></div>
        ${CREW_OPEN.has('c' + i) ? skillBars(m, false) : ''}
        <div class="crewft"><button class="mini" data-hire="${i}" ${full ? 'disabled' : ''}>${full ? 'Đã đủ người' : 'Tuyển'}</button></div></div>`).join('')}
      <div class="meta">Ứng viên mới tới mỗi 5 ngày.</div>`, resume);
    body.onchange = e => {
      const t = e.target;
      if (t.id === 'hOpen' || t.id === 'hClose') {
        const o = +$('hOpen').value * 60, c = +$('hClose').value * 60;
        if (c - o < 6 * 60) { toast('Quán mở ít nhất 6 tiếng'); return draw(); }
        G.hoursNext = { open: o, close: c }; toast(`🕖 Từ ngày mai quán mở ${hhmm(o)}–${hhmm(c)}`, 'good'); return draw();
      }
      if (t.id === 'pMeal' || t.id === 'pIns') { G.perks[t.id === 'pMeal' ? 'meal' : 'ins'] = t.checked; return draw(); }
      if (t.dataset.shift) { const m = member(t.dataset.shift); m.shift = +t.value; const st = shiftOf(m); m.start = st.from; m.leave = st.to; m.arrive = Math.max(st.from - 10, Math.min(m.arrive ?? st.from, st.from)); toast(`${m.name} chuyển sang ${shiftTxt(st)}`); return draw(); }
    };
    body.onclick = e => {
      const b = e.target.closest('button'); if (!b || b.disabled) return;
      if (b.dataset.role) { staffRole = b.dataset.role; return draw(); }
      if (b.dataset.raise) { const m = member(b.dataset.raise); m.raise = (m.raise || 0) + 1; m.raiseDay = G.day; m.mor = Math.min(100, (m.mor ?? 70) + 25); toast(`💰 ${m.name} được tăng lương, rất vui! Lương mới ${fmt(wageOf(m))}/ngày`, 'good'); return draw(); }
      if (b.dataset.train) {
        const m = member(b.dataset.train), k = b.dataset.sk;
        if (G.money < D.TRAIN_COST) return toast('Không đủ tiền đào tạo');
        const before = wageOf(m), g = Math.round(rnd(D.TRAIN_GAIN[0], D.TRAIN_GAIN[1]));
        m.sk[k] = Math.min(100, m.sk[k] + g); m.trainDay = G.day; m.trains++; m.mor = Math.min(100, (m.mor ?? 70) + 6);
        G.money -= D.TRAIN_COST; G.today.train = (G.today.train || 0) + D.TRAIN_COST;
        const ch = R[LISTS[m.role]].find(c => c.member === m); if (ch) ch.speed = 3.6 * spdMul(m);
        toast(`📚 ${m.name} học xong: ${D.SKILLS[k]} +${g}${wageOf(m) > before ? `, lương lên ${fmt(wageOf(m))}` : ''}`, 'good'); updHud(); return draw();
      }
      if (b.dataset.fire) {
        const m = member(b.dataset.fire), ch = R[LISTS[m.role]].find(c => c.member === m);
        if (ch && ch.state !== 'idle' && ch.state !== 'arriving') return toast('Người này đang làm việc, đợi xíu rồi cho nghỉ');
        G.crew = G.crew.filter(x => x !== m); recount(); syncStaff(); toast(`Đã cho ${m.name} nghỉ việc`); return draw();
      }
      if (b.dataset.exp != null) { const k = b.dataset.exp; CREW_OPEN.has(k) ? CREW_OPEN.delete(k) : CREW_OPEN.add(k); return draw(); }
      if (b.dataset.hire != null) {
        const m = G.cands[staffRole].splice(+b.dataset.hire, 1)[0]; m.hired = G.day;
        const S = shifts(), cnt = S.map(x => G.crew.filter(y => y.role === m.role && shiftOf(y).i === x.i).length);
        const mn = Math.min(...cnt), cur = S.findIndex(x => G.minute >= x.from && G.minute < x.to);
        m.shift = staffRole === 'manager' || staffRole === 'assistant' ? 0 : (cur >= 0 && cnt[cur] === mn ? cur : cnt.indexOf(mn)); const st = shiftOf(m);
        m.sick = false; m.start = st.from; m.leave = st.to; m.arrive = Math.max(G.minute, st.from - 15); m.fresh = true; m.mor = 75; G.crew.push(m); recount();
        G.cands[staffRole].push(genMember(staffRole, rnd(-4, 10)));
        syncStaff(); toast(`🤝 Đã tuyển ${m.name} làm ${D.STAFF[m.role].name.toLowerCase()}. Đang trên đường tới quán.`, 'good'); return draw();
      }
    };
  };
  draw();
}
const cart = {};
const priceOf = k => { const ev = (G.priceEv || []).filter(e => G.day <= e.until && e.ings.includes(k)).reduce((a, e) => a * e.k, 1); return Math.round(D.ING[k].price * D.MARKETS[G.market || 'phuong'].k * ev / 100) * 100; };
function autoStockTick() {
  if (!G.autoStock || !(R.managers.length || R.porters.length) || G.minute < H.open - 60 || G.minute > H.close - 60) return;
  const t = G.day * 1440 + G.minute; if (t - (R.lastAuto ?? -999) < 45) return; R.lastAuto = t;
  const c = cap(), order = {}; let cost = 0;
  for (const k of Object.keys(D.ING)) {
    const inc = G.deliveries.reduce((a, d) => a + (d.left[k] || 0), 0) + (G.wholesale[k] || 0);
    if (G.stock[k] + inc < c * 0.25) { const n = Math.ceil((c * 0.7 - G.stock[k] - inc) / 10) * 10; if (n > 0) { order[k] = n; cost += priceOf(k) * n; } }
  }
  if (!cost || G.money < cost) return;
  G.money -= cost; G.today.ingBuy += cost;
  orderDelivery(order, 'Xe chợ', D.MARKETS[G.market || 'phuong'].delay);
  toast(`📦 ${R.managers.length ? 'Quản lý' : 'Nhân viên kho'} đã tự đặt chợ ${Object.values(order).reduce((a, b) => a + b, 0)} phần nguyên liệu (${fmt(cost)})`);
}
function flushCart() { if (!Object.keys(cart).length) return; orderDelivery({ ...cart }, 'Xe chợ', D.MARKETS[G.market || 'phuong'].delay); for (const k in cart) delete cart[k]; toast('🛒 Đã đặt hàng ở chợ, xe sẽ chở tới', 'good'); }
function tabStock(resume) {
  const draw = () => {
    const marketOpen = true, MK = D.MARKETS[G.market || 'phuong'];
    const evs = (G.priceEv || []).filter(e => G.day <= e.until);
    const c = cap();
    const incoming = k => G.deliveries.reduce((s, d) => s + (d.left[k] || 0), 0) + (G.wholesale[k] || 0) + (cart[k] || 0);
    const room = k => c - G.stock[k] - incoming(k);
    const cartN = Object.values(cart).reduce((a, b) => a + b, 0);
    const body = modal(`<h3>🧺 Nguyên liệu</h3>
      <div class="lead">Sức chứa ${c} phần mỗi loại (${G.warehouse ? 'kho riêng' : 'tủ lạnh của quán'}${G.yards.length ? ` + ${G.yards.length} kho dự trữ` : ''}). Mua xong sẽ có xe chở tới, nhân viên kho khuân vào.</div>
      <div class="tabrow"><b style="flex:1">🛒 Lấy hàng ở chợ (mở cả ngày)</b></div>
      <div class="roletabs">${Object.entries(D.MARKETS).map(([k, m]) => `<button data-mk="${k}" class="${(G.market || 'phuong') === k ? 'on' : ''}">${m.icon}<span>${m.name}</span></button>`).join('')}</div>
      <div class="meta">${MK.desc}</div>
      ${evs.length ? `<div class="note">📈 Biến động giá: ${evs.map(e => `${e.txt} (tới ngày ${e.until})`).join('; ')}</div>` : '<div class="meta">Giá chợ đang ổn định.</div>'}
      ${Object.entries(D.ING).map(([k, v]) => `<div class="ing"><div class="ic">${v.icon}</div><div><b>${v.name}</b> · còn ${G.stock[k]}${incoming(k) ? ` · <b>+${incoming(k)} đang về</b>` : ''}<div class="meta">${fmt(priceOf(k))}/phần ở chợ${priceOf(k) > v.price * MK.k * 1.01 ? ' <b class="neg">↑</b>' : priceOf(k) < v.price * MK.k * 0.99 ? ' <b class="pos">↓</b>' : ''}${canWholesale() ? ` · sỉ ${fmt(priceOf(k) * 0.7)}` : ''}</div></div>
        <div class="bt"><button data-k="${k}" data-n="10" data-m="m" ${!marketOpen || room(k) < 10 ? 'disabled' : ''}>Chợ +10</button><button data-k="${k}" data-n="30" data-m="m" ${!marketOpen || room(k) < 30 ? 'disabled' : ''}>+30</button>
        ${canWholesale() ? `<button data-k="${k}" data-n="100" data-m="w" ${room(k) < 100 ? 'disabled' : ''}>Sỉ +100</button>` : ''}</div></div>`).join('')}
      <div class="mfoot"><button class="btn sm" id="sendCart" ${cartN ? '' : 'disabled'}>🚚 Gọi xe chợ chở hàng (${cartN} phần)</button></div>
      <label class="note" style="display:flex;gap:8px;align-items:center;cursor:pointer"><input type="checkbox" id="autoStock" ${G.autoStock ? 'checked' : ''}> 🤖 Tự nhập hàng: khi loại nào còn dưới 25% sức chứa thì tự đặt chợ cho đầy 70%. ${R.managers.length || R.porters.length ? 'Quản lý / nhân viên kho sẽ lo việc này.' : '<b>Cần thuê quản lý hoặc nhân viên kho.</b>'}</label>
      ${G.warehouse ? `<div class="note">🏭 Có kho (mở rộng ${G.whLvl || 0}/${D.WH_EXPAND.max} lần): nhập sỉ rẻ hơn 30%, xe tải giao sáng hôm sau.${(G.whLvl || 0) < D.WH_EXPAND.max ? `<div class="mfoot"><button class="btn sm" id="expWh" ${G.money < D.WH_EXPAND.cost ? 'disabled' : ''}>Mở rộng kho +${D.WH_EXPAND.cap} phần (${fmt(D.WH_EXPAND.cost)})</button></div>` : ''}</div>`
        : `<div class="note">🏭 Chưa có kho. Xây kho trên lô đất trống bên trái (${fmt(D.WAREHOUSE_PRICE)}) để chứa ${D.CAP_WAREHOUSE} phần và nhập sỉ rẻ hơn 30%.<div class="mfoot"><button class="btn mint sm" id="buyWh" ${G.money < D.WAREHOUSE_PRICE ? 'disabled' : ''}>Xây kho (${fmt(D.WAREHOUSE_PRICE)})</button></div></div>`}`, () => { flushCart(); resume(); });
    body.onclick = e => {
      if (e.target.id === 'buyWh') { if (G.money >= D.WAREHOUSE_PRICE) { G.money -= D.WAREHOUSE_PRICE; G.today.invest = (G.today.invest || 0) + D.WAREHOUSE_PRICE; G.warehouse = true; buildWarehouse(true); R.porters.forEach(p => { if (p.state === 'idle') porterHome(p); }); updWh(); toast('🏭 Đã xây kho!', 'good'); draw(); } return; }
      if (e.target.id === 'autoStock') { G.autoStock = e.target.checked; return; }
      if (e.target.id === 'sendCart') { flushCart(); draw(); return; }
      if (e.target.id === 'expWh') { if (G.money >= D.WH_EXPAND.cost) { G.money -= D.WH_EXPAND.cost; G.today.invest = (G.today.invest || 0) + D.WH_EXPAND.cost; G.whLvl = (G.whLvl || 0) + 1; updWh(); toast(`🏭 Kho đã mở rộng, sức chứa ${cap()} phần mỗi loại`, 'good'); draw(); } return; }
      const mk = e.target.closest('button[data-mk]'); if (mk) { if (Object.keys(cart).length) flushCart(); G.market = mk.dataset.mk; return draw(); }
      const b = e.target.closest('button[data-k]'); if (!b || b.disabled) return;
      const k = b.dataset.k, n = +b.dataset.n, whole = b.dataset.m === 'w';
      const cost = priceOf(k) * n * (whole ? 0.7 : 1);
      if (G.money < cost) { toast('Không đủ tiền'); return; }
      G.money -= cost; G.today.ingBuy += cost;
      if (whole) G.wholesale[k] = (G.wholesale[k] || 0) + n; else cart[k] = (cart[k] || 0) + n;
      draw(); updHud();
    };
  };
  draw();
}
function assets() { return G.money + lot().price + (G.warehouse ? D.WAREHOUSE_PRICE : 0) + G.yards.length * D.YARD_PRICE + (G.level - 1) * 5e8 + Object.values(G.city?.branches || {}).reduce((a, b) => a + b.lvl * 3e8, 0); }
function loanLimit() { return Math.max(D.BANK.minLimit, Math.round(assets() * D.BANK.assetPct / 1e8) * 1e8); }
function tabBank(resume) {
  const draw = () => {
    const lim = loanLimit(), room = Math.max(0, lim - (G.loan || 0)), day = Math.round((G.loan || 0) * D.BANK.rateDay / 1000) * 1000;
    const body = modal(`<h3>🏦 ${D.BANK.name}</h3><div class="lead">Vay vốn để nâng cấp quán, mở chi nhánh, xây kho. Lãi tính mỗi ngày trên số tiền còn nợ, trả trước hạn không mất phí.</div>
      <table class="rep"><tr><td>Lãi suất</td><td>${(D.BANK.rateDay * 100).toFixed(2)}%/ngày (khoảng ${(D.BANK.rateDay * D.DAYS_PER_YEAR * 100).toFixed(1)}%/năm trong game)</td></tr>
      <tr><td>Đang nợ</td><td class="${G.loan ? 'neg' : ''}">${fmtFull(G.loan || 0)}</td></tr>
      <tr><td>Tiền lãi mỗi ngày</td><td>${fmtFull(day)}</td></tr>
      <tr><td>Hạn mức vay (60% tài sản, tối thiểu ${fmt(D.BANK.minLimit)})</td><td>${fmtFull(lim)}</td></tr>
      <tr><td>Còn được vay thêm</td><td class="pos">${fmtFull(room)}</td></tr></table>
      <div class="rsec">VAY THÊM</div>
      <div class="hrs">Số tiền vay <input id="loanAmt" type="number" min="100" step="100" value="${Math.min(1000, Math.floor(room / 1e6 / 100) * 100)}" style="width:110px"> triệu đồng
        ${[200, 500, 1000, 2000].map(v => `<button class="mini" data-amt="${v}">${v >= 1000 ? v / 1000 + ' tỷ' : v + ' tr'}</button>`).join('')}</div>
      <div class="mfoot" style="justify-content:flex-start"><button class="btn mint" id="doLoan" ${room < 1e8 ? 'disabled' : ''}>🏦 Vay</button><span class="meta" id="loanInfo"></span></div>
      <div class="rsec">TRẢ NỢ</div><div class="mfoot" style="justify-content:flex-start">${[5e8, 1e9].map(v => `<button class="btn sm" data-pay="${v}" ${!G.loan || G.money < Math.min(v, G.loan) ? 'disabled' : ''}>Trả ${fmt(Math.min(v, G.loan || v))}</button>`).join('')}<button class="btn sm" data-pay="all" ${!G.loan || G.money < G.loan ? 'disabled' : ''}>Trả hết nợ</button></div>
      <div class="note">💡 Vay để đầu tư thứ sinh lời (thêm bàn, nâng cấp quán, chi nhánh gần trung tâm). Đừng vay để trả lương khi quán đang lỗ.</div>`, resume);
    const li = body.querySelector('#loanAmt'); li.oninput = () => { const v = Math.max(0, +li.value || 0) * 1e6; body.querySelector('#loanInfo').textContent = v > room ? `Vượt hạn mức (tối đa ${fmt(room)})` : `Lãi mỗi ngày khoảng ${fmt(Math.round(v * D.BANK.rateDay))}`; }; li.oninput();
    body.onclick = e => {
      const b = e.target.closest('button'); if (!b || b.disabled) return;
      if (b.dataset.amt) { body.querySelector('#loanAmt').value = b.dataset.amt; body.querySelector('#loanAmt').oninput(); return; }
      if (b.id === 'doLoan') { const v = Math.round(+body.querySelector('#loanAmt').value) * 1e6; if (!(v > 0)) return; if (v > room) return toast(`Chỉ được vay thêm tối đa ${fmt(room)}`); G.loan = (G.loan || 0) + v; G.money += v; toast(`🏦 Đã vay ${fmt(v)}. Lãi ${fmt(Math.round(v * D.BANK.rateDay))}/ngày.`, 'good'); }
      if (b.dataset.pay) { const v = b.dataset.pay === 'all' ? G.loan : Math.min(+b.dataset.pay, G.loan); if (G.money < v) return; G.money -= v; G.loan -= v; toast(G.loan ? `Đã trả ${fmt(v)}, còn nợ ${fmt(G.loan)}` : '🎉 Đã trả hết nợ ngân hàng!', 'good'); }
      updHud(); save(true); draw();
    };
  };
  draw();
}
function tabReport(resume) {
  const h = G.history.slice(-7), max = Math.max(1, ...h.map(x => Math.abs(x.profit)));
  modal(`<h3>📊 Báo cáo</h3><div class="lead">${G.history.length ? '7 ngày gần nhất' : 'Chưa có ngày nào kết thúc.'}</div>
    ${h.map(x => `<div class="meter" style="grid-template-columns:60px 1fr 70px"><span>Ngày ${x.day}</span><div class="mtr" style="height:14px"><i style="width:${Math.round(Math.abs(x.profit) / max * 100)}%;background:${x.profit >= 0 ? '#8fd3b9' : '#ef8f8f'}"></i></div><em class="${x.profit >= 0 ? 'pos' : 'neg'}">${fmt(x.profit)}</em></div>`).join('')}
    <table class="rep" style="margin-top:12px">
      <tr><td>Hôm nay: khách / bỏ về / chê đắt</td><td>${G.today.served} / ${G.today.lost} / ${G.today.tooPricey}</td></tr>
      <tr><td>Doanh thu hôm nay</td><td>${fmt(G.today.rev)}</td></tr>
      <tr><td>Nhân viên hôm nay: đang làm / có ca hôm nay / tổng</td><td>${allChars().filter(c => c.member && c.root.visible).length} / ${G.crew.filter(m => !m.sick && m.start != null).length} / ${G.crew.length}</td></tr>
      ${Object.entries(D.STAFF).filter(([k]) => G.crew.some(m => m.role === k)).map(([k, S]) => `<tr><td class="meta">· ${S.icon} ${S.name}</td><td class="meta">${allChars().filter(c => c.member && c.member.role === k && c.root.visible).length} đang làm / ${G.crew.filter(m => m.role === k).length} người${G.crew.some(m => m.role === k && m.sick) ? ' · có người nghỉ ốm' : ''}</td></tr>`).join('')}
      <tr><td>Uy tín · Độ đẹp quán</td><td>${Math.round(G.rep)}/100 · ${beauty()}</td></tr>
      <tr><td>Tài sản: tiền mặt + đất + kho − nợ</td><td>${fmt(G.money + lot().price + (G.warehouse ? D.WAREHOUSE_PRICE : 0) + G.yards.length * D.YARD_PRICE - G.loan)}</td></tr>
    </table>`, resume);
}
function tabMap(resume) {
  const nbs = D.NEIGHBORS[G.lot];
  const chains = {}; for (const rv of Object.values(G.city.rivals)) chains[rv.chain] = (chains[rv.chain] || 0) + 1;
  const body = modal(`<h3>🗺️ Bản đồ</h3><div class="lead">${lot().name} · ${lot().near}. Mỗi nơi xung quanh mang tới một nhóm khách. Bấm vào tòa nhà bất kỳ trên phố để xem thông tin.</div>
    <div class="mfoot" style="justify-content:flex-start;margin:0 0 6px"><button class="btn" id="seeCity">🏙️ Xem cả thành phố</button><button class="btn ghost" id="seeStreet">🛣️ Nhìn ra phố</button></div>
    <div class="rsec">BẢNG XẾP HẠNG CÁC CHUỖI (${G.cos.filter(c => c.alive).length} đối thủ còn trụ)</div>
    <table class="rep rank"><tr class="sec"><td>#</td><td>Chuỗi</td><td>Quán</td><td>Uy tín</td><td>Giá trị</td></tr>
    ${companyRank().map((r, i) => `<tr class="${r.me ? 'me' : ''} ${r.alive ? '' : 'dead'}"><td>${r.alive ? i + 1 : '–'}</td><td><i class="dot" style="background:${r.color}"></i>${r.name}${r.alive ? '' : ' (phá sản)'}</td><td>${r.shops}${r.lv > r.shops ? ` <span class="meta">(${r.lv} cấp)</span>` : ''}</td><td>${r.rep}</td><td>${fmt(r.val)}</td></tr>`).join('')}</table>
    ${(G.city.news || []).length ? `<div class="rsec">TIN THỊ TRƯỜNG</div><div class="note">${G.city.news.slice(0, 6).map(n => `Ngày ${n.day}: ${n.t}`).join('<br>')}</div>` : ''}
    <div class="rsec">CHI NHÁNH CỦA BẠN</div>
    <div class="note">${Object.keys(G.city.branches).length ? `Có ${Object.keys(G.city.branches).length} chi nhánh.` : 'Chưa có.'} Xem cả thành phố, bấm vào một <b>dãy nhà phố</b> để thuê mặt bằng mở chi nhánh. Gần trung tâm thì đắt nhưng đông khách.</div>
    <div class="rsec">KHO DỰ TRỮ</div>
    <div class="note">${G.yards.length ? `Bạn có ${G.yards.length} kho dự trữ.` : 'Chưa có.'} Thành phố còn ${G.city.lots.length - G.yards.length} lô đất trống (biển xanh "Đất trống"). Bấm vào lô đất trên bản đồ để mua làm kho.</div>
    <div class="rsec">KHU PHỐ QUANH QUÁN</div>
    ${nbs.filter(n => n.type !== 'rival').map(n => { const g = D.NB_GROUP[n.type]; return `<div class="ing"><div class="ic">${n.type === 'park' ? '🌳' : '🏢'}</div><div><b>${n.name}</b><div class="meta">${NB[n.type].label}${g ? ' · nhiều khách ' + D.GROUPS[g].name.toLowerCase() : ''}</div>${rushHtml(n.type) ? `<div class="meta">${rushHtml(n.type)}</div>` : ''}</div><div></div></div>`; }).join('')}
    <div class="note">🏙️ Sắp có: Hà Nội, Đà Nẵng, Huế, Cần Thơ, Cà Mau, Quảng Ninh.</div>`, resume);
  body.onclick = e => {
    if (e.target.id === 'seeStreet') { closeModal(); camTo(2, 12, 0.42); }
    if (e.target.id === 'seeCity') { closeModal(); camTo(0, 14, 0.15); }
  };
}
function tabOpt(resume) {
  const body = modal(`<h3>⚙️ Tùy chọn</h3>
    <div class="mfoot" style="justify-content:flex-start">
      <button class="btn ghost" id="oMusic">${Music.on ? '🔇 Tắt nhạc' : '🎵 Bật nhạc'}</button>
      <button class="btn ghost" id="oSave">💾 Lưu game</button>
      <button class="btn ghost" id="oNew">🔄 Chơi lại từ đầu</button>
    </div>
    <div class="note">Bản chơi thử: một quán ở TP.HCM. Tự lưu mỗi ngày trên trình duyệt này.<br>
    Sắp có: chuyện gia đình (người yêu, kết hôn, con nối nghiệp), nút ủng hộ (VietQR), mở chi nhánh.</div>`, resume);
  body.onclick = e => {
    if (e.target.id === 'oMusic') { Music.toggle(); e.target.textContent = Music.on ? '🔇 Tắt nhạc' : '🎵 Bật nhạc'; }
    if (e.target.id === 'oSave') save();
    if (e.target.id === 'oNew') { if (e.target.dataset.sure) { try { localStorage.removeItem(SAVE_KEY); } catch (er) { } location.reload(); } else { e.target.dataset.sure = 1; e.target.textContent = 'Bấm lần nữa để xóa và chơi lại'; } }
  };
}

// ---------- chế độ xây dựng ----------
const BM = { on: false, sel: null, ghost: null, rot: 0, markers: [] };
function toggleBuild(force) {
  BM.on = force ?? !BM.on;
  $('build').classList.toggle('hidden', !BM.on);
  if (BM.on) { camTo((L.x0 + 10.3) / 2, 2, G.level > 2 ? 0.62 : G.level > 1 ? 0.78 : 1); renderCatalog(); } else selectItem(null);
}
const BTABS = [['furn', '🪑 Bàn ghế & trang trí'], ['kitchen', '🍳 Bếp'], ['counter', '🧱 Quầy'], ['skin', '🎨 Tường & sàn'], ['theme', '✨ Concept'], ['door', '🚪 Cửa ra vào']];
function renderCatalog() {
  BM.tab = BM.tab || 'furn';
  const th = BTABS.map(([k, n]) => `<button data-tab="${k}" class="${BM.tab === k ? 'on' : ''}">${n}</button>`).join('');
  if ($('buildTabs')._h !== th) { $('buildTabs').innerHTML = th; $('buildTabs')._h = th; }
  let html = '', hint = '';
  if (BM.tab === 'furn') {
    html = Object.entries(D.FURN).map(([k, f]) => `<button data-k="${k}" class="${BM.sel === k ? 'on' : ''}" ${G.money < f.price ? 'disabled' : ''} title="${fxLong(f).replace(/<br>/g, ' · ')}"><span class="bi">${f.icon}</span><b>${f.name}</b><small>${fmt(f.price)} · 🌸+${f.beauty}</small><em>${f.table ? '🪑' + f.seats + ' chỗ ' : ''}${fxText(f)}</em></button>`).join('');
    hint = !BM.sel ? 'Chọn món đồ để mua (dòng dưới cùng là tác dụng), hoặc bấm vào đồ trong quán để bán.' : D.FURN[BM.sel].table ? 'Bấm vào ô có vòng xanh để đặt bàn.' : D.FURN[BM.sel].wall ? 'Bấm lên bức tường bên trái để treo tranh.' : 'Bấm lên sàn để đặt (đỏ là không đặt được). Nút ⟳ hoặc phím R để xoay.';
  } else if (BM.tab === 'kitchen') {
    html = Object.entries(D.KITCHEN).map(([k, f]) => `<button data-kk="${k}" class="mid ${BM.sel === 'K:' + k ? 'on' : ''}" ${G.money < f.price ? 'disabled' : ''} title="${f.fx}"><span class="bi">${f.icon}</span><b>${f.name}</b><small>${fmt(f.price)} · có ${kCount(k)}</small><em>${f.fx}</em></button>`).join('');
    hint = BM.sel ? 'Bấm vào ô có vòng cam dọc tường bếp để đặt.' : 'Chọn đồ bếp rồi đặt dọc tường sau. Bấm vào đồ bếp đã đặt để bán.';
  } else if (BM.tab === 'counter') {
    html = Object.entries(D.COUNTERS).map(([k, f]) => `<button data-ck="${k}" class="mid ${BM.sel === 'C:' + k ? 'on' : ''}" ${G.money < f.price ? 'disabled' : ''} title="${f.fx}"><span class="bi">${f.icon}</span><b>${f.name}</b><small>${fmt(f.price)} · có ${G.counters.filter(c => c.type === k).length}</small><em>${f.fx}</em></button>`).join('')
      + Object.entries(D.COUNTER_STYLES).map(([k, f]) => `<button data-cs="${k}" class="${G.counterStyle === k ? 'on' : ''}" ${G.counterStyle !== k && G.money < f.price ? 'disabled' : ''}><span class="sw" style="background:linear-gradient(180deg,${f.top} 0 30%,${f.front} 30%)"></span><b>Màu quầy: ${f.name}</b><small>${G.counterStyle === k ? 'Đang dùng' : f.price ? fmt(f.price) : 'Miễn phí'}</small></button>`).join('');
    hint = BM.sel ? 'Bấm vào ô có vòng tím ở ranh giới bếp và khu ăn để đặt quầy.' : 'Đặt quầy dọc ranh giới bếp để ngăn bếp với khách. Cần ít nhất 1 quầy sơ chế và 1 quầy ra món. Bấm vào quầy đã đặt để bán. Ô cuối: đổi màu tất cả quầy.';
  } else if (BM.tab === 'skin') {
    const sw = (c, pat) => `<span class="sw" style="background:${pat === 'check' || pat === 'stripe' ? `repeating-linear-gradient(90deg,${c[0]} 0 6px,${c[1]} 6px 12px)` : `linear-gradient(135deg,${c[0]},${c[1]})`}"></span>`;
    html = Object.entries(D.WALLS).map(([k, f]) => `<button data-wall="${k}" class="${G.wall === k ? 'on' : ''}" ${G.wall !== k && G.money < f.price ? 'disabled' : ''}>${sw(f.c, f.pat)}<b>Tường: ${f.name}</b><small>${G.wall === k ? 'Đang dùng' : f.price ? fmt(f.price) : 'Miễn phí'} · 🌸+${f.beauty}</small></button>`).join('')
      + Object.entries(D.FLOORS).map(([k, f]) => `<button data-floor="${k}" class="${G.floor === k ? 'on' : ''}" ${G.floor !== k && G.money < f.price ? 'disabled' : ''}>${sw(f.c, f.pat)}<b>Sàn: ${f.name}</b><small>${G.floor === k ? 'Đang dùng' : f.price ? fmt(f.price) : 'Miễn phí'} · 🌸+${f.beauty}</small></button>`).join('');
    hint = 'Bấm để đổi giấy dán tường hoặc nền gạch. Đổi xong thấy ngay trong quán.';
  } else if (BM.tab === 'theme') {
    html = Object.entries(D.THEMES).map(([k, t]) => `<button data-theme="${k}" class="wide ${G.theme === k && themeMatch() ? 'on' : ''}"><span class="bi">${t.icon}</span><b>${t.name}</b><small>${D.WALLS[t.wall].name} · ${D.FLOORS[t.floor].name}</small><em>${D.FURN[t.t2].name}, ${D.FURN[t.t4].name.toLowerCase()} + ${t.decor.map(d => D.FURN[d].icon).join('')}</em></button>`).join('');
    hint = `Chọn một concept: quán tự đổi tường, sàn, bàn ghế và thêm đồ trang trí cho đồng bộ. Đồng bộ concept được thêm 🌸+${D.THEME_BONUS} và 😊+2.`;
  } else {
    const names = { '6.9': 'Bên phải (cạnh quầy thu ngân)', '1': 'Chính giữa', '-4.2': 'Bên trái' };
    html = D.DOOR_SPOTS.map(x => `<button data-door="${x}" class="wide ${G.doorSet && Math.abs(G.doorX - x) < 0.1 ? 'on' : ''}"><span class="bi">🚪</span><b>${names[String(x)]}</b><small>${G.doorSet && Math.abs(G.doorX - x) < 0.1 ? 'Cửa đang ở đây' : fmt(D.DOOR_PRICE)}</small><em>Ghế chờ của khách tự xếp hai bên cửa</em></button>`).join('');
    html += `<button data-bench="1" class="wide" ${(G.benches || 2) >= D.BENCH_MAX ? 'disabled' : ''}><span class="bi">🪑</span><b>Thêm ghế chờ 4 chỗ</b><small>${fmt(D.BENCH_PRICE)} · đang có ${G.benches || 2}/${D.BENCH_MAX}</small><em>Thêm chỗ cho khách ngồi chờ khi hết bàn</em></button>`;
    hint = 'Chọn chỗ đặt cửa kính ra vào. Ghế chờ tự xếp hai bên cửa.';
  }
  if ($('buildItems')._h !== html) { $('buildItems').innerHTML = html; $('buildItems')._h = html; }
  $('buildHint').textContent = hint;
  $('buildRot').classList.toggle('hidden', BM.tab !== 'furn');
}
$('buildTabs').onclick = e => { const b = e.target.closest('button[data-tab]'); if (!b) return; BM.tab = b.dataset.tab; selectItem(null); renderCatalog(); };
$('buildItems').onclick = e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  const ds = b.dataset;
  if (ds.k) return selectItem(BM.sel === ds.k ? null : ds.k);
  if (ds.kk) return selectItem(BM.sel === 'K:' + ds.kk ? null : 'K:' + ds.kk);
  if (ds.ck) { if (ds.ck === 'pass' && G.counters.some(c => c.type === 'pass')) return toast('Quán chỉ cần 1 quầy ra món. Muốn dời thì bán quầy cũ rồi đặt lại.'); return selectItem(BM.sel === 'C:' + ds.ck ? null : 'C:' + ds.ck); }
  if (ds.cs) { const f = D.COUNTER_STYLES[ds.cs]; if (G.counterStyle === ds.cs) return; if (G.money < f.price) return toast('Không đủ tiền'); G.money -= f.price; G.today.furn += f.price; G.counterStyle = ds.cs; buildCounters(G.counters, G.counterStyle); toast('🎨 Đã đổi màu quầy: ' + f.name, 'good'); updHud(); renderCatalog(); return; }
  if (ds.bench) { if ((G.benches || 2) >= D.BENCH_MAX) return toast('Đã đủ ghế chờ'); if (G.money < D.BENCH_PRICE) return toast('Không đủ tiền'); G.money -= D.BENCH_PRICE; G.today.furn += D.BENCH_PRICE; G.benches = (G.benches || 2) + 1; L.benches = G.benches; setDoor(G.doorX); toast('🪑 Đã thêm ghế chờ 4 chỗ trước quán', 'good'); updHud(); renderCatalog(); return; }
  if (ds.wall || ds.floor) {
    const key = ds.wall || ds.floor, spec = ds.wall ? D.WALLS[key] : D.FLOORS[key];
    if ((ds.wall ? G.wall : G.floor) === key) return;
    if (G.money < spec.price) return toast('Không đủ tiền');
    G.money -= spec.price; G.today.furn += spec.price;
    if (ds.wall) G.wall = key; else G.floor = key;
    setSkin(G.wall, G.floor); toast(`🎨 Đã đổi ${ds.wall ? 'giấy dán tường' : 'nền gạch'}: ${spec.name}`, 'good'); updHud(); renderCatalog(); return;
  }
  if (ds.theme) return themeDialog(ds.theme);
  if (ds.door) {
    const x = +ds.door; if (G.doorSet && Math.abs(G.doorX - x) < 0.1) return;
    if (G.money < D.DOOR_PRICE) return toast('Không đủ tiền');
    if (G.decor.some(d => !D.FURN[d.type].flat && !D.FURN[d.type].wall && Math.abs(d.x - x) < 1.4 && d.z > 1)) return toast('Có đồ trang trí chắn lối vào chỗ này, bán nó trước nhé');
    G.money -= D.DOOR_PRICE; G.today.furn += D.DOOR_PRICE; G.doorX = x; G.doorSet = true; setDoor(x);
    toast('🚪 Đã làm cửa ra vào mới', 'good'); updHud(); renderCatalog(); updGuide(); return;
  }
};
function themePlan(k) {
  const t = D.THEMES[k]; let cost = 0; const lines = [];
  if (G.wall !== t.wall) { cost += D.WALLS[t.wall].price; lines.push(['Giấy dán tường: ' + D.WALLS[t.wall].name, D.WALLS[t.wall].price]); }
  if (G.floor !== t.floor) { cost += D.FLOORS[t.floor].price; lines.push(['Nền: ' + D.FLOORS[t.floor].name, D.FLOORS[t.floor].price]); }
  let nT = 0, tc = 0;
  for (const tb of G.tables) { const nk = D.FURN[tb.type].seats === 4 ? t.t4 : t.t2; if (nk !== tb.type) { nT++; tc += D.FURN[nk].price - D.FURN[tb.type].price * 0.5; } }
  if (nT) { cost += tc; lines.push([`Đổi ${nT} bộ bàn ghế (đã trừ tiền bán lại bàn cũ)`, tc]); }
  const add = t.decor.filter(d => !G.decor.some(x => x.type === d));
  const dc = add.reduce((a, d) => a + D.FURN[d].price, 0);
  if (add.length) { cost += dc; lines.push(['Đồ trang trí: ' + add.map(d => D.FURN[d].name.toLowerCase()).join(', '), dc]); }
  return { t, cost: Math.max(0, cost), lines, add };
}
function themeDialog(k) {
  const P = themePlan(k);
  const body = modal(`<h3>${P.t.icon} Concept ${P.t.name}</h3><div class="lead">Quán sẽ tự đổi cho đồng bộ. Đồng bộ concept được thêm 🌸 độ đẹp +${D.THEME_BONUS} và 😊 khách vui hơn +2.</div>
    <table class="rep">${P.lines.map(([a, b]) => `<tr><td>${a}</td><td>${fmtFull(Math.round(b))}</td></tr>`).join('') || '<tr><td>Quán đã đúng concept này rồi</td><td></td></tr>'}
    <tr class="tot"><td>Tổng</td><td>${fmtFull(Math.round(P.cost))}</td></tr></table>
    <div class="mfoot"><button class="btn ghost" id="pvTheme">👀 Xem trước</button><button class="btn" id="doTheme" ${G.money < P.cost ? 'disabled' : ''}>${G.money < P.cost ? 'Chưa đủ tiền' : 'Áp dụng concept ✨'}</button></div>`);
  body.querySelector('#pvTheme').onclick = () => { closeModal(); previewTheme(k); };
  body.querySelector('#doTheme').onclick = () => applyTheme(k);
}
function previewTheme(k) {
  const t = D.THEMES[k];
  R.preview = { wall: G.wall, floor: G.floor, types: G.tables.map(x => x.type), speed: R.speed };
  setSpeed(0);
  setSkin(t.wall, t.floor);
  const keepT = G.tables.map(x => x.type); G.tables.forEach(x => { x.type = D.FURN[x.type].seats === 4 ? t.t4 : t.t2; }); rebuildFurniture(); G.tables.forEach((x, i) => { x.type = keepT[i]; });
  const bar = document.createElement('div'); bar.id = 'pvBar'; bar.className = 'pvbar';
  bar.innerHTML = `<b>${t.icon} Đang xem trước: ${t.name}</b><button class="btn sm" id="pvOk">✨ Áp dụng (${fmt(themePlan(k).cost)})</button><button class="btn sm ghost" id="pvNo">✖ Giữ như cũ</button>`;
  document.body.appendChild(bar);
  const end = () => { bar.remove(); const pv = R.preview; R.preview = null; setSkin(pv.wall, pv.floor); rebuildFurniture(); setSpeed(pv.speed || 1); };
  $('pvNo').onclick = () => { end(); if (BM.on) renderCatalog(); };
  $('pvOk').onclick = () => { end(); applyTheme(k); };
}
function applyTheme(k) {
  const P = themePlan(k);
  {
    if (G.money < P.cost) return toast('Chưa đủ tiền');
    if (G.tables.some(tb => { const o = R.tableObjs.get(tb); return o && o.seats.some(s => s.busy); })) { closeModal(); return toast('Đang có khách ngồi. Đợi khách về rồi đổi concept nhé.'); }
    G.money -= P.cost; G.today.furn += P.cost;
    G.wall = P.t.wall; G.floor = P.t.floor; G.theme = k;
    for (const tb of G.tables) tb.type = D.FURN[tb.type].seats === 4 ? P.t.t4 : P.t.t2;
    let placed = 0;
    for (const d of P.add) { const sp = freeDecorSpot(d); if (sp) { G.decor.push({ type: d, x: sp.x, z: sp.z, r: sp.r }); placed++; } else { G.money += D.FURN[d].price; G.today.furn -= D.FURN[d].price; } }
    setSkin(G.wall, G.floor); rebuildFurniture(); closeModal(); updHud(); renderCatalog();
    toast(`✨ Quán đã đổi sang concept ${P.t.name}${placed < P.add.length ? ' (thiếu chỗ đặt vài món trang trí, đã hoàn tiền)' : ''}`, 'good');
  };
}
function freeDecorSpot(k) {
  const f = D.FURN[k], keep = BM.rot;
  for (let i = 0; i < 400; i++) {
    const p = f.wall ? { x: L.x0 + 0.4, z: -2.5 + (i % 20) * 0.5 } : { x: L.dining.x0 + 0.8 + (i * 1.7) % (L.dining.x1 - L.dining.x0 - 1.6), z: L.dining.z1 - 0.6 - ((i * 0.9) % 10) };
    BM.rot = 0; const sp = decorSpot(k, p); BM.rot = keep; if (sp.ok) return sp;
  }
  return null;
}
$('buildRot').onclick = () => { BM.rot = (BM.rot + Math.PI / 2) % (Math.PI * 2); };
$('buildDone').onclick = () => toggleBuild(false);
const maxOf = k => (D.STAFF[k].max + (['chef', 'waiter', 'cleaner'].includes(k) ? (G.level - 1) * 2 : 0)) * (k === 'manager' || k === 'assistant' ? 1 : shifts().length);
$('buildUp').onclick = () => {
  const nx = G.level + 1, Lv = D.LEVELS[nx];
  if (!Lv) return modal(`<h3>🏛️ ${D.LEVELS[G.level].name}</h3><div class="lead">Quán đã đạt cấp cao nhất. Muốn lớn hơn nữa thì mua đất ở chỗ khác để mở chi nhánh (tab Bản đồ).</div>`);
  const b = modal(`<h3>⬆️ Nâng cấp lên ${Lv.name}</h3><div class="lead">Hiện tại: ${D.LEVELS[G.level].name}, ${D.LEVELS[G.level].tables} chỗ đặt bàn.</div>
    <div class="note">${Lv.desc}<br>Thuê thêm được 2 đầu bếp, 2 phục vụ, 2 người dọn. Độ đẹp +6. Tiền mặt bằng mỗi ngày tăng khoảng 60%.</div>
    <table class="rep"><tr><td>Chi phí xây</td><td>${fmtFull(Lv.cost)}</td></tr><tr><td>Tiền đang có</td><td>${fmtFull(G.money)}</td></tr></table>
    <div class="mfoot"><button class="btn" id="doUp" ${G.money < Lv.cost ? 'disabled' : ''}>${G.money < Lv.cost ? 'Chưa đủ tiền' : 'Xây ngay 🏗️'}</button></div>`);
  $('doUp').onclick = () => {
    if (G.money < Lv.cost) return;
    G.money -= Lv.cost; G.today.invest = (G.today.invest || 0) + Lv.cost; G.level = nx;
    setShopLevel(G.level); buildWarehouse(G.warehouse); rebuildFurniture(); closeModal();
    camTo((L.x0 + 10.3) / 2, 1.5, G.level > 2 ? 0.62 : 0.78);
    toast(`🏗️ Quán đã lên ${Lv.name}! Mua thêm bàn ghế ở chỗ có vòng xanh.`, 'good'); if (BM.on) selectItem(null); updHud(); updSide(); save(true);
  };
};
addEventListener('keydown', e => { if (BM.on && (e.key === 'r' || e.key === 'R')) BM.rot = (BM.rot + Math.PI / 2) % (Math.PI * 2); if (BM.on && e.key === 'Escape') selectItem(null); });
function selectItem(k) {
  BM.sel = k;
  if (BM.ghost) { W.scene.remove(BM.ghost); BM.ghost = null; }
  BM.markers.forEach(m => W.scene.remove(m)); BM.markers = [];
  if (k && k.startsWith('C:')) {
    for (const x of counterSlots()) if (!G.counters.some(it => Math.abs(it.x - x) < 0.5)) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.88, 32), new THREE.MeshBasicMaterial({ color: '#9b7fe0', transparent: true, opacity: 0.9 }));
      ring.rotation.x = -Math.PI / 2; ring.position.set(x, 0.06, -3.75); W.scene.add(ring); BM.markers.push(ring);
    }
    if (!BM.markers.length) toast('Hết chỗ đặt quầy. Bán bớt quầy hoặc nâng cấp quán.');
  } else if (k && k.startsWith('K:')) {
    for (const x of kitchenSlots()) if (!G.kitchen.some(it => Math.abs(it.x - x) < 0.5)) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.88, 32), new THREE.MeshBasicMaterial({ color: '#f39a3a', transparent: true, opacity: 0.9 }));
      ring.rotation.x = -Math.PI / 2; ring.position.set(x, 0.06, -6.6); W.scene.add(ring); BM.markers.push(ring);
    }
    if (!BM.markers.length) toast('Hết chỗ dọc tường bếp. Bán bớt đồ bếp hoặc nâng cấp quán.');
  } else if (k) {
    const f = D.FURN[k];
    if (f.table) {
      for (const s of L.tableSlots) if (s.lvl <= G.level && !G.tables.some(t => t.slot === s.i)) {
        const ring = new THREE.Mesh(new THREE.RingGeometry(1.6, 1.85, 40), new THREE.MeshBasicMaterial({ color: '#5fb796', transparent: true, opacity: 0.85 }));
        ring.rotation.x = -Math.PI / 2; ring.position.set(s.x, 0.04, s.z); W.scene.add(ring); BM.markers.push(ring);
      }
      if (!BM.markers.length) toast('Hết chỗ đặt bàn. Bán bớt bàn nhỏ để đặt bàn lớn.');
    } else {
      BM.ghost = makeDecorMesh(k, 0, 0, 0);
      BM.ghost.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.65; } });
    }
  }
  if (BM.on) { $('buildItems')._h = null; renderCatalog(); }
}
function decorSpot(k, p) {
  const f = D.FURN[k];
  if (f.wall) { const z = clamp(Math.round(p.z * 2) / 2, -2.8, 7.2); return { x: L.x0 + 0.35, z, r: Math.PI / 2, ok: p.x < L.x0 + 5.3 && p.z > -2.8 && p.z < 7.8 && ![-0.6, 1.0, 2.6, 4.1, 5.6, 7.2].some(a => Math.abs(a - z) < 0.9) && !G.decor.some(d => D.FURN[d.type].wall && Math.abs(d.z - z) < 1.5) }; }
  const x = Math.round(p.x * 2) / 2, z = Math.round(p.z * 2) / 2, d = L.dining;
  let ok = x > d.x0 + f.r * 0.5 && x < d.x1 - f.r * 0.5 && z > d.z0 + f.r * 0.5 && z < d.z1;
  if (!f.flat) {
    if (Math.abs(z - L.aisleZ) < 0.6 + f.r * 0.6) ok = false;
    if (Math.abs(x - L.laneX) < 0.9 + f.r * 0.6) ok = false;
    if (x > 7.4 && z < 6.4) ok = false;
    for (const t of G.tables) { const s = L.tableSlots[t.slot]; if (dist(s, { x, z }) < (t.type === 'square4' ? 1.95 : 1.85) + f.r * 0.5) ok = false; }
    for (const o of G.decor) if (!D.FURN[o.type].flat && !D.FURN[o.type].wall && dist(o, { x, z }) < (f.r + D.FURN[o.type].r) * 0.8) ok = false;
  }
  return { x, z, r: BM.rot, ok };
}
function updGhost() {
  if (!BM.ghost || !W.pointer) return;
  const p = floorAt(W.pointer.x, W.pointer.y); if (!p) return;
  const sp = decorSpot(BM.sel, p);
  BM.ghost.position.x = sp.x; BM.ghost.position.z = sp.z; BM.ghost.rotation.y = sp.r;
  BM.ghost.traverse(o => { if (o.isMesh && o.material.color) o.material.color.set(sp.ok ? '#ffffff' : '#ff8a8a'); });
}
W.onTap = e => {
  if (!BM.on) return W.onTapIdle && W.onTapIdle(e);
  const p = floorAt(e.clientX, e.clientY); if (!p) return;
  if (BM.sel && BM.sel.startsWith('C:')) {
    const ck = BM.sel.slice(2), f = D.COUNTERS[ck];
    if (G.money < f.price) return toast('Không đủ tiền');
    const x = counterSlots().filter(x => !G.counters.some(it => Math.abs(it.x - x) < 0.5)).sort((a, b) => Math.abs(a - p.x) - Math.abs(b - p.x))[0];
    if (x == null || Math.abs(x - p.x) > 1.2 || Math.abs(p.z + 3.75) > 1.2) return;
    if (L.passSlots.some(s => s.dish) && ck === 'pass') return;
    G.counters.push({ type: ck, x }); G.money -= f.price; G.today.furn += f.price;
    buildCounters(G.counters, G.counterStyle); toast(`Đã đặt ${f.name.toLowerCase()} 🧱`, 'good'); selectItem(ck !== 'pass' && G.money >= f.price ? BM.sel : null); updHud(); updGuide(); renderCatalog();
    return;
  }
  if (BM.sel && BM.sel.startsWith('K:')) {
    const kk = BM.sel.slice(2), f = D.KITCHEN[kk];
    if (G.money < f.price) return toast('Không đủ tiền');
    const x = kitchenSlots().filter(x => !G.kitchen.some(it => Math.abs(it.x - x) < 0.5)).sort((a, b) => Math.abs(a - p.x) - Math.abs(b - p.x))[0];
    if (x == null || Math.abs(x - p.x) > 1.2 || p.z > -4.6) return;
    G.kitchen.push({ type: kk, x }); G.money -= f.price; G.today.furn += f.price;
    buildKitchenItems(G.kitchen); toast(`Đã đặt ${f.name.toLowerCase()} 🍳`, 'good'); selectItem(G.money >= f.price ? BM.sel : null); updHud(); updGuide();
    return;
  }
  if (BM.sel) {
    const f = D.FURN[BM.sel];
    if (G.money < f.price) return toast('Không đủ tiền');
    if (f.table) {
      const s = L.tableSlots.find(s => s.lvl <= G.level && dist(s, p) < 2.2 && !G.tables.some(t => t.slot === s.i));
      if (!s) return;
      if (G.decor.some(d => !D.FURN[d.type].flat && !D.FURN[d.type].wall && dist(d, s) < 2.0)) return toast('Có đồ trang trí chắn chỗ này, bán nó trước nhé');
      G.tables.push({ slot: s.i, type: BM.sel });
    } else {
      const sp = decorSpot(BM.sel, p); if (!sp.ok) return toast('Không đặt được ở đây (chắn lối đi hoặc sát bàn)');
      G.decor.push({ type: BM.sel, x: sp.x, z: sp.z, r: sp.r });
    }
    G.money -= f.price; G.today.furn += f.price;
    toast(`Đã mua ${f.name.toLowerCase()} 🌸`, 'good');
    const k = BM.sel; rebuildFurniture(); selectItem(G.money >= f.price ? k : null); updHud(); updGuide();
    return;
  }
  if (Math.abs(p.z + 3.75) < 0.75) {
    const it = G.counters.filter(it => Math.abs(it.x - p.x) < 1.1).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];
    if (it) {
      const f = D.COUNTERS[it.type], refund = f.price * 0.5;
      const body = modal(`<h3>${f.icon} ${f.name}</h3><div class="lead">${f.fx}</div><div class="lead">Bán lại được ${fmt(refund)} (một nửa giá mua).</div><div class="mfoot"><button class="btn" id="sellIt">Bán</button></div>`);
      body.querySelector('#sellIt').onclick = () => {
        if (it.type === 'pass' && (L.passSlots.some(s => s.dish) || R.ready.length)) { toast('Quầy đang có món chờ mang ra, đợi chút rồi bán'); return closeModal(); }
        if (R.chefs.some(c => c.prepX != null && Math.abs(c.prepX - it.x) < 1.1)) { toast('Đầu bếp đang sơ chế ở đây, đợi xong rồi bán'); return closeModal(); }
        G.counters = G.counters.filter(x => x !== it); G.money += refund; buildCounters(G.counters, G.counterStyle); closeModal(); toast(`Đã bán, +${fmt(refund)}`); updGuide();
      };
      return;
    }
  }
  if (p.z < -4.6) {
    const it = G.kitchen.filter(it => Math.abs(it.x - p.x) < 1.1).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];
    if (!it) return;
    const f = D.KITCHEN[it.type], refund = f.price * 0.5;
    const body = modal(`<h3>${f.icon} ${f.name}</h3><div class="lead">${f.fx}</div><div class="lead">Bán lại được ${fmt(refund)} (một nửa giá mua).</div><div class="mfoot"><button class="btn" id="sellIt">Bán</button></div>`);
    body.querySelector('#sellIt').onclick = () => {
      if (R.chefs.some(c => c.station === it)) { toast('Đầu bếp đang dùng, đợi nấu xong rồi bán'); return closeModal(); }
      G.kitchen = G.kitchen.filter(x => x !== it); G.money += refund; buildKitchenItems(G.kitchen); closeModal(); toast(`Đã bán, +${fmt(refund)}`); updGuide();
    };
    return;
  }
  let best = null, bd = 1e9;
  for (const d of G.decor) { const dd = dist(d, p); if (dd < 1.3 && dd < bd) { best = { d }; bd = dd; } }
  for (const t of G.tables) { const s = L.tableSlots[t.slot], dd = dist(s, p); if (dd < 2.2 && dd < bd) { best = { t }; bd = dd; } }
  if (!best) return;
  const f = D.FURN[best.d ? best.d.type : best.t.type], refund = f.price * 0.5;
  const body = modal(`<h3>${f.icon} ${f.name}</h3><div class="note">${fxLong(f)}</div><div class="lead">Bán lại được ${fmt(refund)} (một nửa giá mua).</div><div class="mfoot"><button class="btn" id="sellIt">Bán</button></div>`);
  body.querySelector('#sellIt').onclick = () => {
    if (best.t) {
      const o = R.tableObjs.get(best.t);
      if (o && o.seats.some(s => s.busy)) { toast('Bàn đang có khách, đợi khách về rồi bán'); return closeModal(); }
      if (G.built && G.tables.length <= 1) { toast('Quán cần ít nhất 1 bàn'); return closeModal(); }
      G.tables = G.tables.filter(t => t !== best.t);
    } else G.decor = G.decor.filter(d => d !== best.d);
    G.money += refund; rebuildFurniture(); closeModal(); toast(`Đã bán, +${fmt(refund)}`);
  };
};

// ---------- khởi động ----------
async function boot(hotData) {
  await initWorld($('c'), p => { $('loadbar').style.width = Math.round(p * 100) + '%'; });
  requestAnimationFrame(loop);
  $('loading').classList.add('hidden');
  const saved = (hotData && hotData.G && hotData.G.lot && migrate(hotData.G)) || loadSave();
  if (saved && saved.lot) {
    $('contBox').classList.remove('hidden');
    const l = D.LOTS.find(x => x.id === saved.lot);
    $('contInfo').textContent = `${saved.name}, ${saved.age} tuổi · ${l ? l.name : ''} · ${fmt(saved.money)}`;
    $('btnCont').onclick = () => { G = saved; G.today = G.today || blankDay(); $('start').classList.add('hidden'); startPlay(false); };
  }
  $('start').classList.remove('hidden');
  $('btnNew').onclick = () => { newGame({ shop: $('inShop').value.trim() || 'Bếp Âu', name: $('inName').value.trim() || 'Nam', sex: segVal('segSex'), age: +segVal('segAge'), diff: segVal('segDiff') }); showLots(); };
}
const HOT = window.claude?.hot;
HOT?.snapshot?.(() => ({ G }));
addEventListener('pagehide', () => save(true));
if (HOT?.ready) HOT.ready(d => boot(d)); else boot(HOT?.data ?? {});

window.__bep = { THREE, R, get G() { return G; }, setSpeed, W, L, frame, simulate, camTo, toggleBuild, selectItem, orderDelivery, syncStaff, buildWarehouse, toScreen, rebuildFurniture, marketDay, setupCity, companyRank, showSpot, periodReport, suggestTick, addCrew: (role) => { const m = genMember(role); m.skill = m.sk; G.crew.push(m); return m; } };
