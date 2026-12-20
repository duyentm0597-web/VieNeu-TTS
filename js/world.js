// Bếp Âu – thế giới 3D: quán, phố, kho, xe cộ, nhân vật có chuyển động
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { TOPS } from './data.js';
import * as D from './data.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as A from './art.js';

export const W = {};
const SETS = {
  rest: ['floor_kitchen', 'wall', 'wall_window_open', 'wall_doorway', 'table_round_A', 'chair_A', 'oven',
    'stove_multi_decorated', 'kitchencounter_straight_A_decorated', 'kitchencounter_straight_A', 'kitchencounter_straight_B',
    'kitchencounter_sink_backsplash', 'fridge_A_decorated', 'kitchentable_A_large_decorated', 'food_dinner', 'food_stew',
    'crate_tomatoes', 'crate_cheese', 'crate_steak', 'crate_lettuce', 'shelf_papertowel_decorated', 'pillar_A', 'menu', 'extractorhood',
    'kitchencounter_outercorner', 'cuttingboard', 'pan_A', 'pot_A_stew', 'jar_A_large', 'jar_B_medium', 'jar_C_small', 'dishrack_plates', 'stove_single_countertop', 'chair_B', 'chair_stool', 'table_round_A_small_decorated', 'knife', 'kitchencabinet'],
  city: ['building_A', 'building_B', 'building_C', 'building_D', 'building_E', 'building_F', 'building_G', 'building_H',
    'car_taxi', 'car_sedan', 'car_hatchback', 'car_stationwagon', 'car_police', 'streetlight', 'bench', 'box_A', 'box_B',
    'dumpster', 'bush', 'trafficlight_A', 'firehydrant', 'trash_A'],
  furn: ['table_medium', 'table_small', 'chair_B_wood', 'chair_A_wood', 'chair_stool_wood', 'rug_rectangle_stripes_A', 'rug_oval_A',
    'rug_rectangle_B', 'pictureframe_large_A', 'pictureframe_large_B', 'pictureframe_medium', 'cactus_medium_A', 'cactus_small_A',
    'lamp_standing', 'shelf_B_large_decorated', 'armchair', 'couch_pillows', 'cabinet_medium_decorated', 'lamp_table', 'book_set',
    'couch', 'armchair_pillows', 'table_medium_long', 'pictureframe_standing_A', 'cabinet_small_decorated', 'table_low', 'cactus_medium_B', 'rug_rectangle_A', 'shelf_B_small_decorated', 'shelf_A_big', 'pictureframe_small_A'],
  char: ['Mannequin_Medium', 'Rig_Medium_General', 'Rig_Medium_MovementBasic', 'Rig_Medium_Simulation', 'Rig_Medium_Tools'],
};

// ---------- bố cục (mét game; nhân vật cao ~1,7) ----------
export const L = {
  aisleZ: 1.75, laneX: 6.9, doorZ: 8, outZ: 10.6,
  stations: { oven: { x: -6 }, stove: { x: -0.2 }, grill: { x: -8 }, prep: { x: -4 } },
  stationZ: -5.55,
  pass: { x: 7, z: -6.5 }, chefDrop: { x: 4.85, z: -6.5 }, waiterPick: { x: 7, z: -4.75 },
  waiterIdle: [{ x: 8.9, z: -3 }, { x: 8.9, z: -1.6 }, { x: 9.3, z: 0.2 }, { x: 8.9, z: -0.4 }],
  chefIdle: [{ x: -3, z: -4.75 }, { x: -1.6, z: -4.75 }, { x: -4.4, z: -4.75 }, { x: -0.2, z: -4.75 }],
  prepLine: { x0: -8.2, x1: 3.8, z: -3.75 },
  queue: [5.4, 4.7, 4.0, 3.3, 1.5, 0.8, 0.1, -0.6].map(x => ({ x, z: 9.25 })),   // ghế băng chờ trước quán
  cashier: { x: 8.5, z: 3.4 }, paySpot: { x: 6.7, z: 3.4 }, owner: { x: 9.7, z: 3.4 },
  x0: -10.3, alleyX: -11.6, level: 1,
  backDoor: { x: -10.3, z: -6 }, kitchenDrop: { x: -8.9, z: -5.2 },
  scooterPark: [{ x: 11.6, z: 10.6 }, { x: 13.2, z: 10.6 }, { x: 14.8, z: 10.6 }],
  shipperIdle: [{ x: 9.3, z: 6.6 }, { x: 8.4, z: 6.9 }, { x: 9.3, z: 5.6 }],
  managerIdle: [{ x: 5.4, z: -2.3 }], driverIdle: [{ x: -14.6, z: 11.6 }, { x: -15.8, z: 11.8 }], truckPark: { x: -24, z: 14.2 }, assistantIdle: [{ x: 9.7, z: 2.2 }],
  cleanerIdle: [{ x: -9.25, z: -2.35 }, { x: -9.25, z: 3.0 }, { x: -9.25, z: 5.6 }],
  wh: { x0: -45, x1: -35, z0: -8, z1: 3, door: { x: -38, z: 3 }, inside: { x: -40, z: -2 }, truck: { x: -40, z: 15.2 } },
  porterIdle: [{ x: -36.5, z: 1.4 }, { x: -37.5, z: 1.4 }],
  tableSlots: [], passSlots: [],
  dining: { x0: -9.6, x1: 9.6, z0: -2.9, z1: 7.6 },
};
for (const tz of [-0.75, 4.6]) for (const tx of [-6.8, -1.6, 3.6]) L.tableSlots.push({ x: tx, z: tz, i: L.tableSlots.length, table: null, lvl: 1 });
for (const [lv, xs] of [[2, [-12.2, -17.4]], [3, [-22.4, -27.6]]]) for (const tz of [-0.75, 4.6]) for (const tx of xs) L.tableSlots.push({ x: tx, z: tz, i: L.tableSlots.length, table: null, lvl: lv });
for (const dz of [-0.35, 0.35]) for (const dx of [-0.95, 0, 0.95]) L.passSlots.push({ x: L.pass.x + dx, z: L.pass.z + dz, dish: null });

// ---------- nạp mô hình: file .json chứa glTF + dữ liệu nhị phân (base64) → ghép GLB trong bộ nhớ ----------
export async function loadModel(loader, url, base) {
  const r = await fetch(url); if (!r.ok) throw new Error('Không tải được ' + url);
  const { gltf, bin } = await r.json();
  const raw = atob(bin), bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  gltf.buffers[0].byteLength = bytes.length;
  const enc = new TextEncoder().encode(JSON.stringify(gltf));
  const jl = (enc.length + 3) & ~3, bl = (bytes.length + 3) & ~3;
  const buf = new ArrayBuffer(12 + 8 + jl + 8 + bl), dv = new DataView(buf), u8 = new Uint8Array(buf);
  dv.setUint32(0, 0x46546C67, true); dv.setUint32(4, 2, true); dv.setUint32(8, buf.byteLength, true);
  dv.setUint32(12, jl, true); dv.setUint32(16, 0x4E4F534A, true); u8.fill(0x20, 20, 20 + jl); u8.set(enc, 20);
  dv.setUint32(20 + jl, bl, true); dv.setUint32(24 + jl, 0x004E4942, true); u8.set(bytes, 28 + jl);
  return loader.parseAsync(buf, base);
}

export async function initWorld(canvas, onProgress) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#bfe6f5');
  scene.fog = new THREE.Fog('#bfe6f5', 170, 380);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 1600);
  Object.assign(W, { renderer, scene, camera, models: {}, clips: {}, traffic: [], cam: { az: Math.PI * 0.23, el: 0.62, zoom: 1, target: new THREE.Vector3(0, 0, 1.5) } });
  scene.add(new THREE.HemisphereLight('#ffffff', '#c9b8a6', 1.65));
  const sun = new THREE.DirectionalLight('#fff4e0', 2.35);
  sun.position.set(18, 30, 14); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 100 });
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
  scene.add(sun); scene.add(sun.target); W.sun = sun;

  const loader = new GLTFLoader();
  const all = Object.entries(SETS).flatMap(([d, ns]) => ns.map(n => [d, n]));
  let done = 0;
  const loaded = await Promise.all(all.map(([d, n]) => loadModel(loader, `./assets/${d}/${n}.json`, `./assets/${d}/`).then(g => { onProgress && onProgress(++done / all.length); return [d, n, g]; })));
  for (const [d, n, g] of loaded) {
    if (d === 'char') {
      if (n === 'Mannequin_Medium') W.mannequin = g.scene;
      for (const c of g.animations) { c.tracks = c.tracks.filter(t => !t.name.startsWith('handslot')); W.clips[c.name] = c; }
    } else {
      g.scene.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      W.models[n] = g.scene;
    }
  }
  prepMannequin();
  buildRestaurant();
  resize(); addEventListener('resize', resize);
  setupCameraControls(canvas);
}

export function inst(name, x, y, z, ry = 0, s = 1, parent = W.scene) {
  const o = W.models[name].clone();
  o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s);
  parent.add(o); return o;
}
export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const matCache = new Map();
export function mat(color, rough = 0.75, extra) {
  const k = color + rough + (extra ? JSON.stringify(extra) : ''); if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra })); return matCache.get(k);
}
function box(w, h, d, color, x, y, z, parent = W.scene, rough = 0.85) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof color === 'string' ? mat(color, rough) : color);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
export function signBoard(text, opt = {}) {
  const w = opt.w || 6, h = opt.h || 1.4, bg = opt.bg || '#fff8ef', fg = opt.fg || '#e7765f', sub = opt.sub;
  const tex = canvasTex(1024, Math.round(1024 * h / w), (g, cw, ch) => {
    g.fillStyle = bg; g.beginPath(); g.roundRect(6, 6, cw - 12, ch - 12, ch * 0.22); g.fill();
    g.lineWidth = 10; g.strokeStyle = fg; g.stroke();
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    const fs = Math.min(ch * (sub ? 0.46 : 0.6), 1800 / Math.max(4, text.length));
    g.font = `800 ${fs}px "Be Vietnam Pro","Segoe UI",sans-serif`; g.fillText(text, cw / 2, ch * (sub ? 0.4 : 0.53));
    if (sub) { g.font = `600 ${ch * 0.22}px "Be Vietnam Pro","Segoe UI",sans-serif`; g.globalAlpha = 0.8; g.fillText(sub, cw / 2, ch * 0.76); }
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.6 }));
}

// ---------- quán ----------
function buildRestaurant() {
  const S = W.scene;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), mat('#8fd16a', 1));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.03; ground.receiveShadow = true; S.add(ground);
  const tileTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#b8574c'; g.fillRect(0, 0, w, h); for (let r = 0; r < 16; r++) for (let c = -1; c < 9; c++) { g.fillStyle = ['#c9675a', '#c25f53', '#cf6f61'][(r * 5 + c) % 3]; g.fillRect(c * 32 + (r % 2) * 16 + 1, r * 16 + 1, 30, 14); } });
  tileTex.wrapS = tileTex.wrapT = THREE.RepeatWrapping;
  const mkWalk = (z0, z1) => { const t = tileTex.clone(); t.needsUpdate = true; t.repeat.set(60, (z1 - z0) / 2); const m = new THREE.Mesh(new THREE.BoxGeometry(120, 0.16, z1 - z0), new THREE.MeshStandardMaterial({ map: t, roughness: 1 })); m.position.set(0, 0.05, (z0 + z1) / 2); m.receiveShadow = true; S.add(m); };
  mkWalk(8.3, 13); mkWalk(21, 25);
  box(120, 0.2, 0.3, '#f4f1ec', 0, 0.07, 13.05); box(120, 0.2, 0.3, '#f4f1ec', 0, 0.07, 20.95);
  const roadTex = canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = '#5f5c69'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.04})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    g.fillStyle = '#f6d55c'; for (let x = 16; x < w; x += 128) g.fillRect(x, h / 2 - 4, 70, 8);
    g.fillStyle = '#e9e6ef'; g.fillRect(0, 10, w, 4); g.fillRect(0, h - 14, w, 4);
  });
  roadTex.wrapS = THREE.RepeatWrapping; roadTex.repeat.set(12, 1);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(120, 8), new THREE.MeshStandardMaterial({ map: roadTex, roughness: 1 }));
  road.rotation.x = -Math.PI / 2; road.position.set(0, 0.0, 17); road.receiveShadow = true; S.add(road);
  for (let i = 0; i < 7; i++) box(0.7, 0.02, 7.4, '#ffffff', 17 + i * 1.3, 0.02, 17);
  box(20.6, 0.2, 0.6, '#e9b8a5', 0, 0.1, 8.3);

  for (let x = -8; x <= 8; x += 4) inst('floor_kitchen', x, -0.5, -6);
  const woodTex = A.diamondTileTex().clone(); woodTex.needsUpdate = true; woodTex.repeat.set(7, 4.2);
  const hall = new THREE.Mesh(new THREE.BoxGeometry(20, 0.5, 12), new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.6 }));
  hall.position.set(0, -0.25, 2); hall.receiveShadow = true; S.add(hall); W.hall = hall;
  W.skinMats = [{ m: hall.material, kind: 'floor', r: [7, 4.2] }];

  { const bw = new THREE.Mesh(new THREE.BoxGeometry(20.6, 4.2, 0.3), A.wallpaperMat()); bw.material = bw.material.clone(); bw.material.map = bw.material.map.clone(); bw.material.map.needsUpdate = true; bw.material.map.repeat.set(3, 1); bw.position.set(0, 2.1, -8.25); bw.receiveShadow = true; S.add(bw); W.skinMats.push({ m: bw.material, kind: 'wall', r: [3, 1] });
    box(20.8, 0.18, 0.4, '#ffffff', 0, 4.25, -8.25); }
  W.westWall = new THREE.Group(); S.add(W.westWall);
  inst('wall_doorway', -10.25, 0, -6, Math.PI / 2, 1, W.westWall);
  inst('pillar_A', 10, 0, -8.2);
  buildInterior();
  buildFront();
  { const glassM = new THREE.MeshStandardMaterial({ color: '#cfeaf5', transparent: true, opacity: 0.22, roughness: 0.1, metalness: 0.1, depthWrite: false });
    box(0.35, 0.9, 16, mat('#f7c4b8', 0.9), 10.1, 0.45, 0); box(0.4, 0.12, 16, mat('#ffffff', 0.6), 10.1, 0.96, 0);
    const g = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.2, 16), glassM); g.position.set(10.1, 2.1, 0); S.add(g); box(0.18, 0.14, 16, mat('#ffffff', 0.6), 10.1, 3.25, 0); }
  const awnTex = canvasTex(256, 32, (g, w, h) => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#fff8ef' : '#f2a99a'; g.fillRect(i * 16, 0, 16, h); } });
  awnTex.wrapS = THREE.RepeatWrapping; awnTex.repeat.set(3, 1);
  const awn = new THREE.Mesh(new THREE.BoxGeometry(20.6, 0.12, 1.6), new THREE.MeshStandardMaterial({ map: awnTex }));
  awn.position.set(0, 3.6, 8.75); awn.rotation.x = 0.28; awn.castShadow = true; S.add(awn);
  awn.material.transparent = true; W.cutaway = [awn.material];
  const sign = signBoard('Bếp Âu', { w: 5.2, h: 1.3 }); sign.position.set(-3.5, 4.55, 8.25); S.add(sign); W.sign1 = sign;
  sign.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; W.cutaway.push(o.material); } });
  const sign2 = signBoard('Bếp Âu', { w: 5, h: 1.25 }); sign2.position.set(-4, 5.1, -8.0); S.add(sign2); W.sign2 = sign2;
  buildKitchen();
  buildCashier();

  for (const x of [-30, -6, 18, 42]) A.streetLamp(S, x, 12.4).position.y = 0.13;
  for (const x of [-18, 30]) A.streetLamp(S, x, 21.6).position.y = 0.13;
  A.mailbox(S, -14.5, 12.3); A.flowerBucket(S, 11.4, 9.0);
  const tree = (x, z, s = 1, kind) => {
    const seed = Math.abs(Math.round(x * 7 + z * 13));
    const k = kind || ['round', 'round', 'blossom', 'pine', 'round'][seed % 5];
    const g = A.lowTree(k, seed, 1);
    const pit = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.12, 8), mat('#f4f1ec')); pit.position.y = 0.06; g.add(pit);
    const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.13, 8), mat('#7cc36a', 1)); soil.position.y = 0.07; g.add(soil);
    g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    g.position.set(x, 0.1, z); g.rotation.y = seed; g.scale.setScalar(s); S.add(g); return g;
  };

  [[-26, 12], [-11, 12.2], [2, 12.2], [24, 12.2], [36, 12.2], [-34, 22.6], [-4, 22.6], [10, 22.6], [40, 22.6]].forEach(([x, z]) => tree(x, z, 0.95));
  inst('bench', 4.5, 0.13, 12.4, Math.PI, 6.5);
  inst('firehydrant', 21.5, 0.13, 12.6, 0, 6);
  inst('trash_A', -8.5, 0.13, 12.6, 0, 6);
  W.tree = tree;
  for (const p of L.scooterPark) box(0.08, 0.02, 2.2, '#ffffff', p.x - 0.8, 0.14, p.z);
}

// ---------- mặt tiền: kính, cửa ra vào (người chơi chọn vị trí), thảm, bồn hoa, ghế chờ ----------
export const BENCH_X = [4.35, -0.25, -4.85, -8.4, 8.6];
export function buildFront() {
  if (W.front) { W.scene.remove(W.front); }
  const F = new THREE.Group(); W.front = F; W.scene.add(F);
  const glassM = new THREE.MeshStandardMaterial({ color: '#cfeaf5', transparent: true, opacity: 0.22, roughness: 0.1, metalness: 0.1, depthWrite: false });
  const frameM = mat('#ffffff', 0.6), brickM = mat('#f7c4b8', 0.9);
  const glassWall = (a0, a1, c, alongX) => {
    const len = Math.abs(a1 - a0), mid = (a0 + a1) / 2; if (len < 0.2) return;
    if (alongX) { box(len, 0.9, 0.35, brickM, mid, 0.45, c, F); box(len, 0.12, 0.4, frameM, mid, 0.96, c, F); }
    else { box(0.35, 0.9, len, brickM, c, 0.45, mid, F); box(0.4, 0.12, len, frameM, c, 0.96, mid, F); }
    const g = new THREE.Mesh(alongX ? new THREE.BoxGeometry(len, 2.2, 0.06) : new THREE.BoxGeometry(0.06, 2.2, len), glassM);
    if (alongX) g.position.set(mid, 2.1, c); else g.position.set(c, 2.1, mid); F.add(g);
    const n = Math.max(1, Math.round(len / 2.4));
    for (let i = 0; i <= n; i++) { const p = a0 + (a1 - a0) * i / n; if (alongX) box(0.12, 2.3, 0.14, frameM, p, 2.1, c, F); else box(0.14, 2.3, 0.12, frameM, c, 2.1, p, F); }
    if (alongX) box(len, 0.14, 0.18, frameM, mid, 3.25, c, F); else box(0.18, 0.14, len, frameM, c, 3.25, mid, F);
  };
  glassWall(-10.2, L.laneX - 0.85, 8.05, true);
  glassWall(L.laneX + 0.85, 10.2, 8.05, true);
  W.door = [];
  for (const s of [-1, 1]) {
    const d = new THREE.Group(); const gp = new THREE.Mesh(new THREE.BoxGeometry(0.82, 2.3, 0.06), glassM); gp.position.y = 1.2; d.add(gp);
    box(0.86, 0.1, 0.1, frameM, 0, 2.38, 0, d); box(0.08, 2.4, 0.1, frameM, s * 0.4, 1.2, 0, d); box(0.04, 0.5, 0.12, '#d9b48a', -s * 0.3, 1.1, 0, d);
    d.position.set(L.laneX + s * 0.42, 0, 8.05); d.userData.home = d.position.x; d.userData.s = s; F.add(d); W.door.push(d);
  }
  box(2.0, 0.18, 0.3, frameM, L.laneX, 2.45, 8.05, F);
  box(1.6, 0.03, 1.0, '#d9573f', L.laneX, 0.02, 7.2, F, 0.95);
  F.add(flowerBox(-10.0, L.laneX - 1.0, 8.42, 1.12)); F.add(flowerBox(L.laneX + 1.0, 10.0, 8.42, 1.12));
  inst('menu', L.laneX + (L.laneX > 8 ? -1.4 : 1.4), 0.1, 9.2, -0.4, 1, F);
  const benches = BENCH_X.filter(x => Math.abs(x - L.laneX) > 2.2).slice(0, L.benches || 2);
  L.queue.length = 0;
  for (const bx of benches) { F.add(waitBench(bx, 9.25)); for (const o of [1.05, 0.35, -0.35, -1.05]) L.queue.push({ x: bx + o, z: 9.25 }); }
  L.queue.sort((a, b) => Math.abs(a.x - L.laneX) - Math.abs(b.x - L.laneX));
}
export function setShopName(name) {
  L.shopName = name;
  for (const k of ['sign1', 'sign2']) {
    const o = W[k]; if (!o) continue;
    const n = signBoard(name, k === 'sign1' ? { w: Math.max(5.2, name.length * 0.42), h: 1.3 } : { w: Math.max(5, name.length * 0.4), h: 1.25 });
    n.position.copy(o.position); n.rotation.copy(o.rotation); o.parent.add(n); o.parent.remove(o); W[k] = n;
    if (k === 'sign1') n.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.transparent = true; W.cutaway.push(m.material); } });
  }
  if (W.shopShell) { W.scene.remove(W.shopShell); W.shopShell = null; }
}
export function setDoor(x) { L.laneX = x; buildFront(); }

// ---------- nội thất quán (thiết kế riêng của Bếp Âu) ----------
function plasterTex() {
  return canvasTex(768, 256, (g, w, h) => {
    g.fillStyle = '#f8efe2'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(214,190,160,${Math.random() * 0.06})`; g.fillRect(Math.random() * w, Math.random() * h * 0.7, 3, 3); }
    const wy = h * 0.72; g.fillStyle = '#b9d4c2'; g.fillRect(0, wy, w, h - wy);
    g.strokeStyle = '#a3c3ae'; g.lineWidth = 3; for (let x = 10; x < w; x += 48) g.strokeRect(x, wy + 12, 38, h - wy - 22);
    g.fillStyle = '#c99a6e'; g.fillRect(0, wy - 6, w, 8); g.fillStyle = '#e8d5c0'; g.fillRect(0, h - 8, w, 8);
  });
}
function tileTex(cols = ['#ffffff', '#f4fbf8'], grout = '#dfe9e4') {
  const t = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = grout; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 16; r++) for (let c = -1; c < 9; c++) { g.fillStyle = cols[(r + c) % cols.length]; g.fillRect(c * 32 + (r % 2) * 16 + 1, r * 16 + 1, 30, 14); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
export function artTex(k) {
  return canvasTex(256, 320, (g, w, h) => {
    if (k % 3 === 0) { // bờ biển Ý: trời, biển, nhà màu
      g.fillStyle = '#cfe9f3'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffe2a8'; g.beginPath(); g.arc(190, 70, 28, 0, 7); g.fill();
      g.fillStyle = '#7fb7d6'; g.fillRect(0, 170, w, 150);
      const hc = ['#f6b9a0', '#f6dc8c', '#ef8f8f', '#fff3e0', '#9fd8c3'];
      for (let i = 0; i < 9; i++) { g.fillStyle = hc[i % 5]; const x = 10 + i * 26, y = 120 + (i % 3) * 18; g.fillRect(x, y, 24, 200 - y + 60); g.fillStyle = '#5d6b8a'; g.fillRect(x + 8, y + 10, 7, 9); }
    } else if (k % 3 === 1) { // tháp sắt cách điệu
      g.fillStyle = '#fde8e0'; g.fillRect(0, 0, w, h); g.fillStyle = '#f6b9a0'; g.beginPath(); g.arc(128, 300, 160, Math.PI, 0); g.fill();
      g.strokeStyle = '#6b5b55'; g.lineWidth = 5; g.beginPath(); g.moveTo(70, 300); g.quadraticCurveTo(120, 200, 128, 40); g.quadraticCurveTo(136, 200, 186, 300); g.stroke();
      g.beginPath(); g.moveTo(95, 230); g.lineTo(161, 230); g.moveTo(110, 160); g.lineTo(146, 160); g.stroke();
    } else { // tĩnh vật: chanh và chai dầu ô liu
      g.fillStyle = '#eef5e6'; g.fillRect(0, 0, w, h); g.fillStyle = '#c99a6e'; g.fillRect(0, 230, w, 90);
      g.fillStyle = '#9fbf6a'; g.fillRect(150, 90, 50, 145); g.fillRect(165, 60, 20, 35);
      g.fillStyle = '#f6dc5c'; for (const [x, y] of [[70, 215], [105, 222], [88, 195]]) { g.beginPath(); g.ellipse(x, y, 26, 19, 0, 0, 7); g.fill(); }
      g.fillStyle = '#7cbf6a'; g.beginPath(); g.ellipse(120, 190, 18, 8, -0.6, 0, 7); g.fill();
    }
  });
}
function framedArt(k, w, h, x, y, z, ry, parent = W.scene) {
  const grp = new THREE.Group();
  box(w + 0.18, h + 0.18, 0.08, '#c99a6e', 0, 0, 0, grp, 0.6);
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: artTex(k), roughness: 0.85 })); p.position.z = 0.045; grp.add(p);
  grp.position.set(x, y, z); grp.rotation.y = ry; parent.add(grp); return grp;
}
function sconce(x, y, z, ry, parent = W.scene) {
  const g = new THREE.Group();
  box(0.12, 0.3, 0.06, '#c9a46a', 0, 0, 0, g, 0.4);
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.3, 14, 1, true), mat('#fff3dc', 0.6, { emissive: '#ffe6b0', emissiveIntensity: 0.55, side: THREE.DoubleSide })); sh.position.set(0, 0.22, 0.2); g.add(sh);
  g.position.set(x, y, z); g.rotation.y = ry; parent.add(g);
}
function flowerBox(x0, x1, z, y) {
  const len = x1 - x0, g = new THREE.Group();
  box(len, 0.32, 0.4, '#f3ede4', 0, 0, 0, g, 0.7); box(len - 0.1, 0.06, 0.32, '#7a5a44', 0, 0.16, 0, g);
  const fc = ['#f39aa8', '#ffffff', '#f6dc8c', '#ef8f8f', '#cfc2ee'];
  for (let x = -len / 2 + 0.2; x < len / 2 - 0.1; x += 0.28) {
    const l = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 0), mat('#8fcf9f', 0.9)); l.position.set(x, 0.25, (Math.random() - 0.5) * 0.12); g.add(l);
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), mat(fc[(Math.random() * fc.length) | 0], 0.7)); f.position.set(x + 0.05, 0.36, (Math.random() - 0.5) * 0.2); g.add(f);
  }
  g.position.set((x0 + x1) / 2, y, z); g.traverse(o => { if (o.isMesh) o.castShadow = true; }); W.scene.add(g); return g;
}
function waitBench(x, z) {
  // ghế băng gỗ 4 chỗ cho khách ngồi chờ, có bảng "Khách chờ"
  const g = new THREE.Group();
  box(3.0, 0.08, 0.55, '#c98f5e', 0, 0.46, 0, g); box(3.0, 0.5, 0.08, '#c98f5e', 0, 0.78, -0.3, g);
  for (const sx of [-1.35, 1.35]) { box(0.08, 0.46, 0.5, '#5a4a42', sx, 0.23, 0, g); }
  for (const sx of [-1.05, -0.35, 0.35, 1.05]) box(0.6, 0.05, 0.45, '#f4a7a1', sx, 0.52, 0.02, g);
  g.position.set(x, 0.13, z - 0.1); W.scene.add(g); return g;
}
function bistroSet(x, z) {
  const g = new THREE.Group();
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.05, 20), mat('#fbf7f0', 0.5)); top.position.y = 0.82; g.add(top);
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.8, 8), mat('#3d3a3a', 0.4)); leg.position.y = 0.41; g.add(leg);
  const ft = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.04, 14), mat('#3d3a3a', 0.4)); ft.position.y = 0.02; g.add(ft);
  for (const s of [-1, 1]) inst('chair_B', s * 0.85, 0, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2, 0.95, g);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.6, 8), mat('#f3ede4')); pole.position.y = 1.3; g.add(pole);
  const umbTex = canvasTex(256, 32, (c, w, h) => { for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#fff8ef' : '#9fd8c3'; c.fillRect(i * 16, 0, 16, h); } });
  const umb = new THREE.Mesh(new THREE.ConeGeometry(1.25, 0.55, 16, 1, true), new THREE.MeshStandardMaterial({ map: umbTex, side: THREE.DoubleSide, roughness: 0.8 })); umb.position.y = 2.6; g.add(umb);
  const fl = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), mat('#f39aa8')); fl.position.y = 0.95; g.add(fl);
  g.position.set(x, 0.13, z); g.traverse(o => { if (o.isMesh) o.castShadow = true; }); W.scene.add(g); return g;
}
function buildInterior() {
  // tường trái khu ăn: tường thạch cao kem + ốp gỗ xanh lá nhạt
  const wm = A.wallpaperMat().clone(); wm.map = wm.map.clone(); wm.map.needsUpdate = true; wm.map.repeat.set(2, 1);
  const wallM = [wm, wm, mat('#ffffff'), mat('#ffffff'), mat('#ffffff'), mat('#ffffff')];
  const WW = W.westWall;
  W.skinMats.push({ m: wm, kind: 'wall', r: [2, 1] });
  const lw = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4, 12), wallM); lw.position.set(-10.3, 2, 2); lw.receiveShadow = true; lw.castShadow = true; WW.add(lw);
  box(0.4, 0.16, 12, '#ffffff', -10.28, 4.0, 2, WW);
  framedArt(0, 1.5, 1.85, -10.1, 2.35, -0.6, Math.PI / 2, WW);
  framedArt(1, 1.2, 1.5, -10.1, 2.45, 2.6, Math.PI / 2, WW);
  framedArt(2, 1.5, 1.85, -10.1, 2.35, 5.6, Math.PI / 2, WW);
  for (const z of [1.0, 4.1]) A.windowSet(WW, -10.1, 2.4, z, 1.0, 1.5, 1, true, Math.PI / 2);
  sconce(-10.12, 2.6, 7.2, Math.PI / 2, WW);
  A.wreath(WW, -10.1, 3.55, 2.6, Math.PI / 2); A.wreath(W.scene, -6, 3.7, -8.05, 0);
  A.candyBin(W.scene, 5.4, 7.3);
  // gạch men trắng sau dãy bếp
  const tt = tileTex(); tt.repeat.set(10, 2);
  const bs = new THREE.Mesh(new THREE.PlaneGeometry(20.2, 3.4), new THREE.MeshStandardMaterial({ map: tt, roughness: 0.4 })); bs.position.set(0, 1.7, -7.97); W.scene.add(bs);
  const tt2 = tileTex(); tt2.repeat.set(4, 2);
  const bs2 = new THREE.Mesh(new THREE.PlaneGeometry(4, 3.4), new THREE.MeshStandardMaterial({ map: tt2, roughness: 0.4 })); bs2.position.set(-9.97, 1.7, -6); bs2.rotation.y = Math.PI / 2; W.westWall.add(bs2);
  // thảm chào ở cửa, chậu hoa ngoài cửa kính, bàn ghế ngoài hiên
  for (const x of [-9.4, 5.2]) { const p = inst('cactus_medium_B', x, 0.13, 9.0, 0, 1.4); }
}
function domeOven(x, z) {
  const g = new THREE.Group();
  const brick = canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#c9a99a'; c.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) for (let k = -1; k < 9; k++) { c.fillStyle = ['#e0896a', '#d9785c', '#e89a7c'][(r * 3 + k) % 3]; c.fillRect(k * 32 + (r % 2) * 16 + 2, r * 16 + 2, 28, 12); } });
  brick.wrapS = brick.wrapT = THREE.RepeatWrapping; brick.repeat.set(3, 2);
  const bm = new THREE.MeshStandardMaterial({ map: brick, roughness: 0.9 });
  box(2.2, 1.0, 1.9, '#efe2d0', 0, 0.5, 0, g, 0.8);
  box(2.3, 0.1, 2.0, '#c99a6e', 0, 1.02, 0, g, 0.7);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.95, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), bm); dome.position.y = 1.07; dome.scale.y = 0.95; g.add(dome);
  const mouth = new THREE.Mesh(new THREE.CircleGeometry(0.42, 20, 0, Math.PI), mat('#2e2422', 0.9)); mouth.position.set(0, 1.08, 0.86); g.add(mouth);
  const arch = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.07, 8, 20, Math.PI), mat('#f3ede4', 0.7)); arch.position.set(0, 1.08, 0.84); g.add(arch);
  const fire = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), mat('#ffb347', 0.4, { emissive: '#ff8c2a', emissiveIntensity: 1.4 })); fire.position.set(0.15, 1.15, 0.55); fire.scale.y = 0.7; g.add(fire);
  const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 1.8, 12), bm); ch.position.set(0, 2.6, -0.3); g.add(ch);
  for (let i = 0; i < 5; i++) { const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.7, 8), mat('#9a6a45')); lg.rotation.z = Math.PI / 2; lg.position.set(-0.3 + (i % 3) * 0.3, 0.2 + ((i / 3) | 0) * 0.17, 1.0); g.add(lg); }
  g.position.set(x, 0, z); g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); W.scene.add(g); return g;
}
function buildKitchen() {
  const st = L.stations;
  inst('kitchencabinet', -4, 0.3, -8.0); inst('kitchencabinet', -2, 0.3, -8.0);
  // giá treo chảo
  box(3.2, 0.06, 0.06, '#8a7d76', -1.2, 3.7, -7.6);
  for (let i = 0; i < 4; i++) { const p = inst('pan_A', -2.4 + i * 0.8, 2.8, -7.55, 0, 0.7); p.rotation.x = Math.PI / 2; }
  // kệ nguyên liệu cạnh cửa sau
  inst('shelf_papertowel_decorated', -9.3, 1.9, -4.6, Math.PI / 2);
  W.kitchenCrates = [inst('crate_tomatoes', -9.1, 0, -4.7, Math.PI / 2, 0.75), inst('crate_cheese', -9.1, 1.15, -4.7, Math.PI / 2, 0.75)];

  // bảng thực đơn treo
  const mb = new THREE.Group();
  const board = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.4), new THREE.MeshStandardMaterial({ roughness: 0.9, map: canvasTex(512, 200, (c, w, h) => {
    c.fillStyle = '#3f5a4c'; c.fillRect(0, 0, w, h); c.strokeStyle = '#c99a6e'; c.lineWidth = 14; c.strokeRect(0, 0, w, h);
    c.fillStyle = '#fff8ef'; c.textAlign = 'center'; c.font = 'bold 40px "Be Vietnam Pro", sans-serif'; c.fillText('THỰC ĐƠN', w / 2, 52);
    c.font = '30px "Be Vietnam Pro", sans-serif'; c.fillStyle = '#f6dc8c'; c.fillText('Pizza  ·  Mì Ý  ·  Bít tết', w / 2, 112);
    c.fillStyle = '#cfe9d8'; c.font = 'italic 26px "Be Vietnam Pro", sans-serif'; c.fillText('Nướng lò củi mỗi ngày', w / 2, 162);
  }) }));
  mb.add(board); box(3.7, 1.5, 0.05, '#c99a6e', 0, 0, -0.04, mb);
  for (const s of [-1, 1]) box(0.02, 1.2, 0.02, '#8a7d76', s * 1.5, 1.3, 0, mb);
  mb.position.set(6.2, 3.3, -7.9); W.scene.add(mb);
}
function buildCashier() {
  const cx = L.cashier.x, cz = L.cashier.z;
  inst('kitchencounter_straight_B', cx, 0, cz, -Math.PI / 2);
  inst('kitchencounter_straight_B', cx, 0, cz + 2, -Math.PI / 2);
  box(2.15, 0.08, 4.1, '#4fb3e3', cx, 1.04, cz + 1, W.scene, 0.4);
  { const m = A.mosaicMat().clone(); m.map = m.map.clone(); m.map.needsUpdate = true; m.map.repeat.set(2, 0.5); box(0.12, 0.95, 4.1, m, cx - 1.0, 0.5, cz + 1); }
  const reg = new THREE.Group(); box(0.7, 0.35, 0.55, '#5d6b8a', 0, 0.17, 0, reg); const scr = box(0.55, 0.38, 0.06, '#bfe2f2', 0, 0.55, -0.15, reg); scr.rotation.x = -0.3;
  reg.position.set(cx - 0.2, 1.08, cz); reg.rotation.y = -Math.PI / 2; W.scene.add(reg);
  // tủ kính bánh ngọt
  const glassM = new THREE.MeshStandardMaterial({ color: '#e6f4fa', transparent: true, opacity: 0.35, roughness: 0.05, depthWrite: false });
  const gc = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.7, 1.6), glassM); gc.position.set(cx - 0.3, 1.45, cz + 2); W.scene.add(gc);
  box(1.1, 0.04, 1.6, '#f3ede4', cx - 0.3, 1.45, cz + 2);
  const cakes = ['#f3b5cf', '#fbe6a8', '#8a5a3b', '#bfe3c8', '#f6b9a0', '#cfc2ee'];
  cakes.forEach((c, i) => { const ck = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.2, 16), mat(c, 0.6)); ck.position.set(cx - 0.55 + (i % 2) * 0.5, i < 3 ? 1.2 : 1.57, cz + 1.45 + (i % 3) * 0.5); ck.castShadow = true; W.scene.add(ck);
    const ch = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 5), mat('#d9573f')); ch.position.set(ck.position.x, ck.position.y + 0.13, ck.position.z); W.scene.add(ch); });
  // máy pha cà phê
  const cm = new THREE.Group(); box(0.5, 0.55, 0.4, '#dfe5ea', 0, 0.27, 0, cm, 0.3); box(0.5, 0.08, 0.45, '#5d6b8a', 0, 0.58, 0, cm); const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.12, 10), mat('#ffffff')); cup.position.set(0, 0.08, 0.15); cm.add(cup);
  cm.position.set(cx + 0.35, 1.08, cz - 0.55); cm.rotation.y = -Math.PI / 2; W.scene.add(cm);
  const cs = signBoard('Thu ngân', { w: 2, h: 0.55, fg: '#5fb796' }); cs.position.set(cx + 0.9, 2.9, cz + 1); cs.rotation.y = -Math.PI / 2; W.scene.add(cs);
}

// ---------- đồ trang trí tự làm (bán trong chế độ xây dựng) ----------
export function makeProp(kind) {
  const g = new THREE.Group();
  if (kind === 'piano') {
    box(1.6, 1.15, 0.7, '#2b2626', 0, 0.62, 0, g, 0.25); box(1.5, 0.06, 0.32, '#fbf7f0', 0, 0.82, 0.48, g, 0.3);
    for (let i = 0; i < 9; i++) box(0.06, 0.04, 0.18, '#2b2626', -0.6 + i * 0.15, 0.86, 0.44, g);
    box(1.62, 0.06, 0.72, '#3d3636', 0, 1.22, 0, g, 0.2);
    for (const s of [-1, 1]) box(0.08, 0.55, 0.08, '#2b2626', s * 0.7, 0.28, 0.42, g);
    box(0.9, 0.08, 0.36, '#2b2626', 0, 0.5, 1.0, g); for (const s of [-1, 1]) box(0.06, 0.5, 0.06, '#2b2626', s * 0.4, 0.25, 1.0, g);
    const vase = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), mat('#f39aa8')); vase.position.set(0.5, 1.36, 0); g.add(vase);
  } else if (kind === 'wine') {
    box(1.2, 2.2, 0.45, '#9a6a45', 0, 1.1, 0, g, 0.7);
    for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.4, 8), mat(['#5b1f2a', '#3f5a4c', '#7a2b35'][(r + c) % 3], 0.3)); b.rotation.x = Math.PI / 2; b.position.set(-0.42 + c * 0.28, 0.3 + r * 0.4, 0.1); g.add(b); }
  } else if (kind === 'flower') {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.55, 14), mat('#f3ede4', 0.6)); p.position.y = 0.28; g.add(p);
    const fc = ['#f39aa8', '#ef8f8f', '#ffffff', '#f6dc8c'];
    for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.08 + (i % 3) * 0.08; const l = new THREE.Mesh(new THREE.IcosahedronGeometry(0.15, 0), mat('#8fcf9f', 0.9)); l.position.set(Math.cos(a) * r, 0.65 + (i % 2) * 0.12, Math.sin(a) * r); g.add(l); const f = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), mat(fc[i % 4])); f.position.set(Math.cos(a) * (r + 0.05), 0.82 + (i % 3) * 0.08, Math.sin(a) * (r + 0.05)); g.add(f); }
  } else if (kind === 'fountain') {
    const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.85, 0.4, 20), mat('#e8e2d8', 0.7)); b1.position.y = 0.2; g.add(b1);
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.05, 20), mat('#9fd3ef', 0.15)); w.position.y = 0.38; g.add(w);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.9, 10), mat('#e8e2d8')); col.position.y = 0.8; g.add(col);
    const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.2, 0.18, 16), mat('#e8e2d8')); b2.position.y = 1.25; g.add(b2);
    const w2 = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), mat('#bfe2f2', 0.1)); w2.position.y = 1.42; g.add(w2);
  } else if (kind === 'cake') {
    box(1.4, 0.9, 0.7, '#ffffff', 0, 0.45, 0, g, 0.5); box(1.4, 0.1, 0.72, '#f08c9c', 0, 0.92, 0, g);
    const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 1.4, 16, 1, false, 0, Math.PI), new THREE.MeshStandardMaterial({ color: '#e6f4fa', transparent: true, opacity: 0.35, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide }));
    gl.rotation.z = Math.PI / 2; gl.rotation.y = Math.PI / 2; gl.position.y = 0.97; g.add(gl); gl.scale.set(1, 1, 1);
    box(1.36, 0.03, 0.6, '#f3ede4', 0, 1.15, 0, g);
    const cc = ['#f3b5cf', '#fbe6a8', '#8a5a3b', '#bfe3c8', '#f6b9a0', '#cfc2ee'];
    for (let i = 0; i < 6; i++) { const ck = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.15, 14), mat(cc[i])); ck.position.set(-0.5 + (i % 3) * 0.5, i < 3 ? 1.05 : 1.24, i < 3 ? 0.1 : -0.05); g.add(ck); const ch = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 5), mat('#d9573f')); ch.position.set(ck.position.x, ck.position.y + 0.1, ck.position.z); g.add(ch); }
  } else if (kind === 'bucket') {
    A.flowerBucket(g, -0.4, 0); g.scale.setScalar(1.3);
  } else if (kind === 'bookshelf') {
    box(1.4, 2.0, 0.4, '#c99a6e', 0, 1.0, 0, g, 0.7);
    for (let r = 0; r < 4; r++) { box(1.3, 0.05, 0.36, '#b2865f', 0, 0.15 + r * 0.48, 0.02, g); for (let i = 0; i < 7; i++) box(0.12, 0.3 + (i % 3) * 0.05, 0.28, ['#f4a7a1', '#9fd3ef', '#f6dc8c', '#bfe3c8', '#cfc2ee'][(i + r) % 5], -0.5 + i * 0.16, 0.34 + r * 0.48, 0.04, g); }
  }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

// ---------- khu phố xung quanh ----------
export const NB = {
  school:    { model: 'building_E', label: 'Trường học' },
  uni:       { model: 'building_H', label: 'Đại học' },
  dorm:      { model: 'building_C', label: 'Ký túc xá' },
  office:    { model: 'building_H', label: 'Văn phòng' },
  apartment: { model: 'building_G', label: 'Chung cư' },
  mall:      { model: 'building_D', label: 'Trung tâm thương mại' },
  market:    { model: 'building_A', label: 'Siêu thị' },
  hotel:     { model: 'building_C', label: 'Khách sạn' },
  church:    { model: 'building_F', label: 'Nhà thờ' },
  landmark:  { model: 'building_D', label: 'Tòa tháp' },
  cafe:      { model: 'building_B', label: 'Quán cà phê' },
  hospital:  { model: 'building_F', label: 'Bệnh viện' },
  park:      { model: null, label: 'Công viên' },
  rival:     { model: 'building_B', label: 'Quán đối thủ' },
  cinema:    { model: 'building_D', label: 'Rạp chiếu phim' },
};
const NB_SPOTS = [
  { x: 21, z: -1, r: 0 }, { x: -57, z: -1, r: 0 },
  { x: -30, z: 35, r: Math.PI }, { x: -12, z: 35, r: Math.PI }, { x: 7, z: 35, r: Math.PI }, { x: 26, z: 35, r: Math.PI }, { x: 44, z: 35, r: Math.PI },
  { x: -8, z: -24, r: 0 }, { x: 12, z: -24, r: 0 },
];
const mkSign = (t, o) => signBoard(t, o);
export function nbBuilding(type, name, seed) {
  const n = name || '';
  switch (type) {
    case 'school': return A.schoolBuilding(/THPT|Lê Quý Đôn/.test(n) ? 'thpt' : /Tiểu/.test(n) ? 'th' : 'thcs', seed, mkSign);
    case 'uni': return A.university(seed, mkSign, n.length < 16 ? n : 'Đại học');
    case 'dorm': return A.whiteBlock({ seed, floors: 5, accent: '#f5b8a8' });
    case 'office': return A.whiteBlock({ seed, floors: 7 + seed % 3 });
    case 'apartment': return /Nhà phố|Nhà trọ|Khu dân cư/.test(n) ? A.shophouse({ seed, w: 12, d: 12 }) : A.whiteBlock({ seed, floors: 6, accent: '#7fc8c0' });
    case 'mall': return A.mall(seed, mkSign, n.length < 18 ? n : 'TTTM');
    case 'market': return /Bến Thành/.test(n) ? A.benThanh(mkSign) : /Chợ/.test(n) ? A.shophouse({ seed, floors: 2, awn: ['#3fb6a8', '#ffffff'], w: 12, d: 12 }) : A.supermarket(seed, mkSign, n.length < 14 ? n : 'Siêu thị');
    case 'hotel': return A.whiteBlock({ seed, floors: 9, accent: '#f3c97a' });
    case 'church': return A.cathedral(mkSign, /Tân Định/.test(n));
    case 'landmark': return /Bitexco/.test(n) ? A.bitexco(mkSign) : A.stripeTower({ floors: 24 });
    case 'cafe': return A.cafeHouse(seed, mkSign);
    case 'hospital': return A.hospital(seed, mkSign);
    case 'cinema': return A.cinema(seed, mkSign);
    default: return A.shophouse({ seed, w: 12, d: 12 });
  }
}
// quán đối thủ ngay bên kia đường: 1 tầng, không mái (giống quán mình) để nhìn thấy khách bên trong
// mỗi chuỗi đối thủ trang trí khác nhau, nhưng cùng kiểu quán như Bếp Âu
export const RIVAL_DECOR = [
  { wall: '#ffe9e3', tables: [['cream', 'pink'], ['rose', 'pink']], floor: '#ffffff' },
  { wall: '#dff0fb', tables: [['beach', 'beach'], ['dot', 'white']], floor: '#e6f4fb' },
  { wall: '#e6f5df', tables: [['daisy', 'white'], ['flora', 'cream']], floor: '#f1f8e8' },
  { wall: '#fff1d2', tables: [['pine', 'orange'], ['wood', 'wood']], floor: '#fff4dc' },
  { wall: '#efe6ff', tables: [['lace', 'white'], ['dot', 'magenta']], floor: '#f3eefc' },
  { wall: '#f3e7dc', tables: [['wood', 'wood'], ['cream', 'cream']], floor: '#efe3d3' },
];
function decorOf(name) { let h = 0; for (const c of name || '') h = (h * 31 + c.charCodeAt(0)) % 9973; return RIVAL_DECOR[h % RIVAL_DECOR.length]; }
// quán đối thủ trên bản đồ thành phố: mỗi chuỗi một kiểu mặt tiền, quán càng cấp cao càng rộng
const FACADES = ['classic', 'modern', 'rustic', 'brick', 'pastel', 'glass'];
function facadeOf(name) { let h = 3; for (const c of name || '') h = (h * 17 + c.charCodeAt(0)) % 7919; return FACADES[h % FACADES.length]; }
function shopDiorama(o) {
  const g = new THREE.Group(), dec = decorOf(o.name), lvl = o.lvl || 1, fac = facadeOf(o.name);
  const W2 = Math.min(22, 16 + (lvl - 1) * 3), D2 = 15, x0 = -W2 / 2, x1 = W2 / 2, zf = D2 / 2, zb = -D2 / 2;
  const seats = [];
  // sàn + tường hai bên + tường sau (thấp ở phía trước để nhìn vào trong)
  const ft = A.diamondTileTex().clone(); ft.needsUpdate = true; ft.repeat.set(W2 / 3, D2 / 3);
  const fl = new THREE.Mesh(new THREE.BoxGeometry(W2, 0.3, D2), new THREE.MeshStandardMaterial({ map: ft, color: dec.floor, roughness: 0.6 })); fl.position.y = 0.15; g.add(fl);
  const wm = A.wallpaperMat().clone(); wm.color = new THREE.Color(dec.wall);
  const wallH = 3.6 + (lvl - 1) * 0.6;
  for (const x of [x0, x1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.3, wallH, D2), [mat('#ffffff'), wm, mat('#ffffff'), mat('#ffffff'), mat('#ffffff'), mat('#ffffff')]); w.position.set(x, wallH / 2, 0); g.add(w); }
  { const w = new THREE.Mesh(new THREE.BoxGeometry(W2, wallH, 0.3), wm); w.position.set(0, wallH / 2, zb); g.add(w); }
  // mặt tiền theo phong cách của chuỗi
  const C = o.color;
  if (fac === 'classic') { for (let x = x0 + 0.4; x <= x1 - 0.3; x += (W2 - 0.8) / 4) { const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 3.4, 12), mat('#fbf7f0')); col.position.set(x, 1.85, zf); g.add(col); } box(W2 + 0.6, 0.9, 0.6, '#fbf7f0', 0, 3.9, zf, g); box(W2 + 1, 0.3, 0.9, C, 0, 4.45, zf, g); }
  else if (fac === 'modern') { box(W2, 0.5, 0.4, '#3f3a38', 0, 0.4, zf, g); box(W2, 0.5, 1.6, '#3f3a38', 0, 4.0, zf + 0.6, g); box(0.3, 3.8, 0.3, '#3f3a38', x0, 2.1, zf, g); box(0.3, 3.8, 0.3, '#3f3a38', x1, 2.1, zf, g); box(W2 * 0.9, 0.12, 0.1, C, 0, 3.7, zf + 1.4, g); }
  else if (fac === 'rustic') { box(W2, 0.8, 0.3, '#9a6a45', 0, 0.4, zf, g); for (const x of [x0 + 0.2, -W2 / 6, W2 / 6, x1 - 0.2]) box(0.35, 3.6, 0.35, '#8a5a3a', x, 1.95, zf, g); box(W2 + 0.4, 0.4, 0.5, '#8a5a3a', 0, 3.9, zf, g); for (let x = x0 + 1; x < x1; x += 2.2) A.flowerBucket(g, x, zf + 0.9); }
  else if (fac === 'brick') { box(W2, 1.0, 0.4, '#b85c4e', 0, 0.5, zf, g); box(0.6, 3.8, 0.5, '#b85c4e', x0, 2.0, zf, g); box(0.6, 3.8, 0.5, '#b85c4e', x1, 2.0, zf, g); box(W2 + 0.4, 0.9, 0.5, '#b85c4e', 0, 4.1, zf, g); }
  else if (fac === 'pastel') { box(W2, 0.8, 0.3, '#ffffff', 0, 0.4, zf, g); for (const x of [x0 + 0.2, 0, x1 - 0.2]) box(0.3, 3.4, 0.3, '#ffffff', x, 1.8, zf, g); box(W2 + 0.2, 0.25, 0.35, '#ffffff', 0, 3.5, zf, g); }
  else { box(W2, 0.4, 0.3, '#dfe9ef', 0, 0.2, zf, g); const gm = new THREE.MeshStandardMaterial({ color: '#cfe8f3', transparent: true, opacity: 0.35, roughness: 0.1 }); const gl = new THREE.Mesh(new THREE.BoxGeometry(W2, 3.2, 0.08), gm); gl.position.set(0, 2.0, zf); g.add(gl); box(W2 + 0.3, 0.35, 0.4, '#ffffff', 0, 3.7, zf, g); }
  A.awning(g, W2 * 0.94, 0, 3.4, zf + 0.75, [C, '#ffffff'], 0);
  // bàn ghế bên trong: nhiều dãy, trang trí riêng của chuỗi
  const cols = Math.max(3, Math.floor((W2 - 2) / 3.4)), rows = 3;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const [th, ch] = dec.tables[(r + c) % dec.tables.length];
    const tx = x0 + 1.9 + c * ((W2 - 3.8) / Math.max(1, cols - 1)), tz = zf - 2.2 - r * 2.9;
    const t = A.makeTable(th, 'round'); t.position.set(tx, 0.3, tz); g.add(t);
    for (const s2 of [-1, 1]) { const ch2 = A.makeChair(ch); ch2.position.set(tx + s2 * 1.15, 0.3, tz); ch2.rotation.y = -s2 * Math.PI / 2; ch2.scale.set(1, 0.82, 1); g.add(ch2); seats.push({ x: tx + s2 * 1.0, z: tz, ry: s2 > 0 ? -Math.PI / 2 : Math.PI / 2 }); }
  }
  // quầy bếp phía sau, lò, cây cảnh hai góc
  box(Math.min(8, W2 - 5), 1.05, 0.9, C, 1.5, 0.82, zb + 1.1, g); box(Math.min(8.2, W2 - 4.8), 0.08, 1.0, '#ffffff', 1.5, 1.38, zb + 1.1, g);
  { const dm = new THREE.Mesh(new THREE.SphereGeometry(0.8, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat('#e0896a', 0.9)); dm.position.set(x0 + 1.5, 1.2, zb + 1.1); g.add(dm); box(1.8, 0.9, 1.5, '#efe2d0', x0 + 1.5, 0.75, zb + 1.1, g); }
  for (const x of [x0 + 0.9, x1 - 0.9]) { const tr = A.lowTree('round', (x * 10) | 0, 0.45); tr.position.set(x, 0.3, zf - 0.9); g.add(tr); }
  // biển hiệu lớn trên nóc mặt tiền
  const sg = signBoard(o.name, { w: Math.min(14, W2 * 0.7), h: 2.4, fg: C, sub: o.sub || 'Quán đối thủ', bg: '#fffaf3' }); sg.position.set(0, 6.0, zf + 0.2); g.add(sg);
  g.userData.h = 8; g.userData.seats = seats; return g;
}
function buildRivalShop(G, sp, chainCol, name) {
  const dec = decorOf(name);
  const g = new THREE.Group(), cx = sp.x, cz = sp.z, f = sp.r ? -1 : 1;   // f = -1: mặt tiền hướng -z (ra đường)
  const x0 = cx - 8, x1 = cx + 8, zf = cz + f * 6.2, zb = cz - f * 5.5;
  const floorT = A.diamondTileTex().clone(); floorT.needsUpdate = true; floorT.repeat.set(4, 4);
  const fl = new THREE.Mesh(new THREE.BoxGeometry(16, 0.3, 11.7), new THREE.MeshStandardMaterial({ map: floorT, color: dec.floor, roughness: 0.6 })); fl.position.set(cx, 0.15, (zf + zb) / 2); fl.receiveShadow = true; g.add(fl);
  const wm = A.wallpaperMat().clone(); wm.color = new THREE.Color(dec.wall);
  for (const x of [x0, x1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.4, 11.7), [mat('#ffffff'), wm, mat('#ffffff'), mat('#ffffff'), mat('#ffffff'), mat('#ffffff')]); w.position.set(x, 1.7, (zf + zb) / 2); g.add(w); }
  box(16.3, 1.0, 0.3, '#ffffff', cx, 0.5, zb, g);                 // tường sau thấp, để camera nhìn vào trong
  // mặt tiền kính + cửa
  box(16, 0.8, 0.3, chainCol, cx, 0.4, zf, g);
  const glassM = new THREE.MeshStandardMaterial({ color: '#d7eef7', transparent: true, opacity: 0.25, roughness: 0.1, depthWrite: false });
  for (const [a0, a1] of [[x0, cx - 1], [cx + 1, x1]]) { const gl = new THREE.Mesh(new THREE.BoxGeometry(a1 - a0, 2.2, 0.06), glassM); gl.position.set((a0 + a1) / 2, 1.9, zf); g.add(gl); }
  box(16.2, 0.25, 0.35, '#ffffff', cx, 3.1, zf, g);
  A.awning(g, 16, cx, 3.5, zf + f * 0.7, [chainCol, '#ffffff'], f < 0 ? Math.PI : 0);
  // bàn ghế bên trong
  const seats = [], themes = [...dec.tables, ...dec.tables];
  [[cx - 5, cz + f * 2.6], [cx, cz + f * 2.6], [cx + 5, cz + f * 2.6], [cx - 5, cz - f * 1.4], [cx, cz - f * 1.4], [cx + 5, cz - f * 1.4]].forEach(([tx, tz], i) => {
    const [th, ch] = themes[i % themes.length];
    const t = A.makeTable(th, 'round'); t.position.set(tx, 0.3, tz); g.add(t);
    for (const s2 of [-1, 1]) { const c = A.makeChair(ch); c.position.set(tx + s2 * 1.2, 0.3, tz); c.rotation.y = -s2 * Math.PI / 2; c.scale.set(1, 0.82, 1); g.add(c); seats.push({ x: tx + s2 * 1.2, z: tz, face: { x: tx, z: tz }, busy: null }); }
  });
  // quầy + bếp nhỏ phía sau
  box(6, 1.05, 0.9, chainCol, cx, 0.82, zb + f * 1.1, g); box(6.2, 0.08, 1.0, '#ffffff', cx, 1.38, zb + f * 1.1, g);
  { const ov = new THREE.Group(); box(1.6, 0.9, 1.4, '#efe2d0', 0, 0.45, 0, ov); const dm = new THREE.Mesh(new THREE.SphereGeometry(0.7, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat('#e0896a', 0.9)); dm.position.y = 0.92; ov.add(dm); ov.position.set(cx - 4.3, 0.3, zb + f * 1.0); g.add(ov); }
  A.candyBin(g, x1 - 0.8, zf - f * 0.9);
  const sg = signBoard(name, { w: 8, h: 1.6, fg: chainCol, sub: 'Quán đối thủ', bg: '#fffaf3' }); sg.position.set(cx, 4.9, zf + f * 0.2); g.add(sg);
  for (const x of [-3.2, 3.2]) box(0.2, 1.4, 0.2, '#ffffff', cx + x, 3.9, zf, g);
  for (const x of [x0 + 0.8, x1 - 0.8]) { const tr = A.lowTree('round', (x * 7) | 0, 0.45); tr.position.set(x, 0.3, zf - f * 0.9); g.add(tr); }
  G.add(g);
  W.rivalShop = { door: { x: cx, z: zf + f * 0.4 }, outside: { x: cx, z: zf + f * 2.2 }, inside: { x: cx, z: cz + f * 0.6 }, seats, y: 0.3, f, staff: [{ x: cx - 1.6, z: zb + f * 0.5 }, { x: cx + 1.6, z: zb + f * 0.5 }], id: Math.random() };
  return 6;
}
export function buildNeighborhood(nbs) {
  if (W.nbGroup) W.scene.remove(W.nbGroup);
  if (W.nbLive) W.scene.remove(W.nbLive);
  const G = new THREE.Group(); const NG = new THREE.Group(); W.nbGroup = NG; W.scene.add(NG);
  const LIVE = new THREE.Group(); W.nbLive = LIVE; W.scene.add(LIVE);   // không gộp (kính trong suốt, chữ)
  W.nbSpots = [];
  nbs.forEach((nb, i) => {
    const sp = NB_SPOTS[i]; if (!sp) return;
    const d = NB[nb.type];
    let h = 4;
    if (nb.type === 'rival') h = buildRivalShop(LIVE, sp, '#e05a47', nb.name);
    else if (d.model) {
      const b = nbBuilding(nb.type, nb.name, i * 17 + 3);
      b.position.set(sp.x, 0.1, sp.z); b.rotation.y = sp.r; G.add(b); h = b.userData.h || 10;
      // biển tên đặt trên mái (camera luôn đọc được)
      const sg = signBoard(nb.name, { w: 8, h: 1.6, fg: '#4a3f3a', sub: d.label, bg: '#fffaf3' });
      sg.position.set(sp.x, Math.min(h, 40) + 2.2, sp.z + (sp.r ? 0 : 2)); G.add(sg);
      for (const x of [-3, 3]) box(0.2, 2.4, 0.2, '#8a7d76', sp.x + x, Math.min(h, 40) + 0.9, sp.z + (sp.r ? 0 : 2), G);
    } else {
      const pk = A.parkBlock(i * 7 + 1, 14, { umbrellas: true }); pk.position.set(sp.x, 0, sp.z); G.add(pk);
      const sg = signBoard(nb.name, { w: 8, h: 1.6, fg: '#2f9a6f', sub: 'Công viên', bg: '#fffaf3' }); sg.position.set(sp.x, 4.5, sp.z); G.add(sg);
    }
    W.nbSpots.push({ ...sp, nb, h: Math.max(4, h) });
  });
  mergeStatic(G, NG);
}

// ---------- cả thành phố (nhìn khi thu nhỏ hết cỡ) ----------
const CITY_ROADS = { ew: [-62, 96], ns: [-82, 82] };
function srand(seed) { let s = seed % 2147483647 || 11; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
function mergeStatic(group, into) {
  group.updateMatrixWorld(true);
  const byMat = new Map(), keep = [];
  group.traverse(o => {
    if (!o.isMesh) return;
    if (o.material.transparent || Array.isArray(o.material) || o.material.side === THREE.DoubleSide) { keep.push(o); return; }
    const g = normGeo(o.geometry, o.matrixWorld);
    const k = o.material.uuid; if (!byMat.has(k)) byMat.set(k, { m: o.material, gs: [] }); byMat.get(k).gs.push(g);
  });
  for (const { m, gs } of byMat.values()) {
    const merged = mergeGeometries(gs, false); if (!merged) continue;
    const mesh = new THREE.Mesh(merged, m); mesh.receiveShadow = true; mesh.castShadow = false; into.add(mesh);
  }
  for (const o of keep) { o.updateMatrixWorld(true); const c = o.clone(); o.matrixWorld.decompose(c.position, c.quaternion, c.scale); into.add(c); }
}
function normGeo(g0, m4) {
  const g = g0.index ? g0.toNonIndexed() : g0.clone();
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
  if (!g.attributes.normal) g.computeVertexNormals();
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  if (m4) g.applyMatrix4(m4);
  return g;
}
// gộp các mảnh con (cùng vật liệu) của một nhóm gắn trên xương nhân vật để giảm số lần vẽ
function mergeChildren(group) {
  const by = new Map(), olds = [];
  for (const o of group.children) { if (!o.isMesh || o.children.length) continue; o.updateMatrix(); const k = o.material.uuid; if (!by.has(k)) by.set(k, { m: o.material, gs: [] }); by.get(k).gs.push(normGeo(o.geometry, o.matrix)); olds.push(o); }
  for (const o of olds) group.remove(o);
  for (const { m, gs } of by.values()) { const g = mergeGeometries(gs, false); if (!g) continue; const mesh = new THREE.Mesh(g, m); mesh.castShadow = true; mesh.frustumCulled = false; group.add(mesh); }
}
function roadStrip(x, z, len, alongX, parent) {
  const rt = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#8f9aa6'; g.fillRect(0, 0, w, h); g.fillStyle = '#f4efe6'; for (let i = 16; i < w; i += 128) g.fillRect(i, h / 2 - 3, 70, 6); });
  rt.wrapS = THREE.RepeatWrapping; rt.repeat.set(len / 10, 1);
  const r = new THREE.Mesh(new THREE.PlaneGeometry(len, 8), new THREE.MeshStandardMaterial({ map: rt, roughness: 1 }));
  r.rotation.x = -Math.PI / 2; if (!alongX) r.rotation.z = Math.PI / 2; r.position.set(x, alongX ? 0.0 : 0.012, z); r.receiveShadow = true; parent.add(r);
  for (const s of [-1, 1]) { const w = new THREE.Mesh(alongX ? new THREE.BoxGeometry(len, 0.14, 2.6) : new THREE.BoxGeometry(2.6, 0.14, len), mat('#efe4d4', 1)); w.position.set(alongX ? x : x + s * 5.3, 0.05, alongX ? z + s * 5.3 : z); w.receiveShadow = true; parent.add(w); }
}
// ---------- bản đồ TP.HCM cách điệu: vị trí địa danh tính từ tọa độ thật ----------
export const GEO = { thuduc: [10.8505, 106.7720], binhtan: [10.7430, 106.6120], hanhthong: [10.8270, 106.6880], phunhuan: [10.8000, 106.6880], tandinh: [10.7887, 106.6905], benthanh: [10.7725, 106.6965], saigon: [10.7740, 106.7035] };
export const LANDMARKS = [
  { id: 'bitexco', name: 'Tháp Bitexco', ll: [10.7717, 106.7044], b: 'bitexco', icon: '🏙️', type: 'landmark', skip: ['saigon'] },
  { id: 'lm81', name: 'Landmark 81', ll: [10.7950, 106.7218], b: 'landmark81', icon: '🏙️', type: 'landmark' },
  { id: 'benthanh', name: 'Chợ Bến Thành', ll: [10.7725, 106.6980], b: 'benThanh', icon: '🏮', type: 'market', skip: ['benthanh'] },
  { id: 'ducba', name: 'Nhà thờ Đức Bà', ll: [10.7798, 106.6990], b: 'cathedral', icon: '⛪', type: 'church' },
  { id: 'opera', name: 'Nhà hát Thành phố', ll: [10.7766, 106.7031], b: 'operaHouse', icon: '🎭', type: 'landmark' },
  { id: 'dinh', name: 'Dinh Độc Lập', ll: [10.7770, 106.6953], b: 'palace', icon: '🏛️', type: 'landmark' },
  { id: 'nguyenhue', name: 'Phố đi bộ Nguyễn Huệ', ll: [10.7748, 106.7036], b: 'park', icon: '⛲', type: 'park', skip: ['saigon'] },
  { id: 'thaocam', name: 'Thảo Cầm Viên', ll: [10.7875, 106.7053], b: 'park', icon: '🦒', type: 'park' },
  { id: 'taodan', name: 'Công viên Tao Đàn', ll: [10.7743, 106.6925], b: 'park', icon: '🌳', type: 'park' },
  { id: 'giadinh', name: 'Công viên Gia Định', ll: [10.8120, 106.6790], b: 'park', icon: '🌳', type: 'park', skip: ['hanhthong'] },
  { id: 'tandinhcc', name: 'Nhà thờ Tân Định', ll: [10.7887, 106.6905], b: 'pinkchurch', icon: '⛪', type: 'church', skip: ['tandinh'] },
  { id: 'tsn', name: 'Sân bay Tân Sơn Nhất', ll: [10.8188, 106.6580], b: 'airport', icon: '✈️', type: 'landmark' },
  { id: 'lang', name: 'Làng Đại học', ll: [10.8700, 106.8030], b: 'campus', icon: '🎓', type: 'uni', skip: ['thuduc'] },
  { id: 'bachkhoa', name: 'Đại học Bách khoa', ll: [10.7720, 106.6580], b: 'uni', icon: '🎓', type: 'uni' },
  { id: 'binhtay', name: 'Chợ Bình Tây', ll: [10.7500, 106.6510], b: 'benThanh', icon: '🏮', type: 'market' },
  { id: 'tttmbt', name: 'TTTM Bình Tân', ll: [10.7430, 106.6120], b: 'mall', icon: '🛍️', type: 'mall', skip: ['binhtan'] },
  { id: 'tttmdk', name: 'TTTM Đồng Khởi', ll: [10.7781, 106.7019], b: 'mall', icon: '🛍️', type: 'mall' },
  { id: 'tttmtd', name: 'TTTM Thủ Đức', ll: [10.8270, 106.7210], b: 'mall', icon: '🛍️', type: 'mall' },
  { id: 'thuthiem', name: 'Công viên Thủ Thiêm', ll: [10.7800, 106.7160], b: 'park', icon: '🌳', type: 'park' },
  { id: 'cvbt', name: 'Công viên Phú Lâm', ll: [10.7560, 106.6300], b: 'park', icon: '🌳', type: 'park' },
];
const RIVER = [[10.900, 106.700], [10.872, 106.716], [10.852, 106.728], [10.830, 106.738], [10.812, 106.736], [10.800, 106.726], [10.789, 106.715], [10.780, 106.709], [10.772, 106.707], [10.765, 106.709], [10.760, 106.720], [10.763, 106.738], [10.775, 106.752], [10.792, 106.762], [10.805, 106.785], [10.800, 106.820]];
const CB = { x0: -62, x1: 70, z0: -48, z1: 52 };   // khu quanh quán (đã có chi tiết riêng)
export function geoPos(ll, lot) {
  const o = GEO[lot] || GEO.hanhthong;
  const dx = (ll[1] - o[1]) * 109.6, dz = -(ll[0] - o[0]) * 110.6, r = Math.hypot(dx, dz);
  if (r < 1e-6) return { x: 0, z: 0, r };
  const ux = dx / r, uz = dz / r;
  const tx = ux > 0 ? CB.x1 / ux : ux < 0 ? CB.x0 / ux : 1e9, tz = uz > 0 ? CB.z1 / uz : uz < 0 ? CB.z0 / uz : 1e9;
  const re = r < 9 ? r : 9 + (r - 9) * 0.45;
  const d = Math.min(tx, tz) + 4 + re * 9.5;
  return { x: ux * d, z: uz * d, r };
}
const CITY_R = 215, BLK = 30;
export const CITY = { roadsZ: [], roadsX: [] };
for (let z = 17 - BLK * 8; z <= 17 + BLK * 7; z += BLK) CITY.roadsZ.push(z);
for (let x = -56; x >= -CITY_R; x -= BLK) CITY.roadsX.push(x);
for (let x = 64; x <= CITY_R; x += BLK) CITY.roadsX.push(x);
function segDist(px, pz, a, b) { const vx = b.x - a.x, vz = b.z - a.z, l2 = vx * vx + vz * vz; let t = l2 ? ((px - a.x) * vx + (pz - a.z) * vz) / l2 : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(px - a.x - vx * t, pz - a.z - vz * t); }
function riverDist(px, pz, pts) { let d = 1e9; for (let i = 1; i < pts.length; i++) d = Math.min(d, segDist(px, pz, pts[i - 1], pts[i])); return d; }
function cityGroundTex(riverPts) {
  const S = 2048, k = S / (CITY_R * 2), X = x => (x + CITY_R) * k, Z = z => (z + CITY_R) * k;
  const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  g.fillStyle = '#8fd16a'; g.fillRect(0, 0, S, S);
  // khối nhà (nền bê tông sáng) trừ khu quanh quán
  g.fillStyle = '#eeebe5';
  const zs = CITY.roadsZ, xs = [-CITY_R - 30, ...CITY.roadsX.filter(x => x < 0).reverse(), ...CITY.roadsX.filter(x => x > 0), CITY_R + 30];
  for (let i = 0; i < zs.length - 1; i++) for (let j = 0; j < xs.length - 1; j++) {
    const za = zs[i] + 4, zb = zs[i + 1] - 4, xa = xs[j] + 4, xb = xs[j + 1] - 4;
    if (xa >= CB.x0 - 6 && xb <= CB.x1 + 6 && za >= CB.z0 - 6 && zb <= CB.z1 + 6) continue;
    g.fillRect(X(xa), Z(za), (xb - xa) * k, (zb - za) * k);
  }
  // đường
  const road = (x0, z0, x1, z1) => {
    g.fillStyle = '#5f5c69'; g.fillRect(X(Math.min(x0, x1)) - 4 * k, Z(Math.min(z0, z1)) - 4 * k, Math.abs(x1 - x0) * k + 8 * k, Math.abs(z1 - z0) * k + 8 * k);
  };
  for (const z of zs) road(-CITY_R, z, CITY_R, z);
  for (const x of CITY.roadsX) road(x, -CITY_R, x, CITY_R);
  g.fillStyle = '#f6d55c';
  for (const z of zs) for (let x = -CITY_R; x < CITY_R; x += 6) g.fillRect(X(x), Z(z) - 0.25 * k, 3 * k, 0.5 * k);
  for (const x of CITY.roadsX) for (let z = -CITY_R; z < CITY_R; z += 6) g.fillRect(X(x) - 0.25 * k, Z(z), 0.5 * k, 3 * k);
  // vạch qua đường ở giao lộ
  g.fillStyle = '#ffffff';
  for (const z of zs) for (const x of CITY.roadsX) {
    for (let i = -3; i <= 3; i++) { g.fillRect(X(x + i * 1.1) - 0.3 * k, Z(z - 6.2), 0.6 * k, 2.2 * k); g.fillRect(X(x + i * 1.1) - 0.3 * k, Z(z + 4), 0.6 * k, 2.2 * k); g.fillRect(X(x - 6.2), Z(z + i * 1.1) - 0.3 * k, 2.2 * k, 0.6 * k); g.fillRect(X(x + 4), Z(z + i * 1.1) - 0.3 * k, 2.2 * k, 0.6 * k); }
  }
  // sông Sài Gòn
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const [w, col] of [[17, '#cfe8b8'], [13, '#5fb2e3'], [8, '#7cc4ee']]) { g.strokeStyle = col; g.lineWidth = w * k; g.beginPath(); riverPts.forEach((p, i) => i ? g.lineTo(X(p.x), Z(p.z)) : g.moveTo(X(p.x), Z(p.z))); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const LM_BUILD = {
  bitexco: () => A.bitexco(mkSign), landmark81: () => A.landmark81(mkSign), benThanh: (n) => A.benThanh(mkSign), cathedral: () => A.cathedral(mkSign),
  pinkchurch: () => A.cathedral(mkSign, true), operaHouse: () => A.operaHouse(mkSign), palace: () => A.palace(mkSign), airport: () => A.airport(mkSign),
  park: (n, seed) => A.parkBlock(seed, 22), uni: (n, seed) => A.university(seed, mkSign, n), mall: (n, seed) => A.mall(seed, mkSign, n),
  campus: (n, seed) => { const g = new THREE.Group(); const u1 = A.university(seed, mkSign, 'ĐH Quốc gia'); u1.position.set(-5, 0, -4); g.add(u1); const u2 = A.university(seed + 1, null); u2.position.set(8, 0, 6); u2.scale.setScalar(0.8); g.add(u2); const gt = A.campusGate(mkSign, 'Làng Đại học'); gt.position.set(0, 0, 12); g.add(gt); g.userData.h = 20; return g; },
};
const CITY_MIX = [['shop', 5], ['office', 3], ['apartment', 3], ['school', 1.2], ['cafe', 1.2], ['cinema', 0.6], ['mall', 0.5], ['market', 0.8], ['hospital', 0.4], ['uni', 0.3], ['hotel', 0.6], ['park', 1.2]];
function pickMix(rnd, center) {
  const mix = CITY_MIX.map(([k, w]) => [k, k === 'office' || k === 'hotel' ? w * (1 + center * 2) : k === 'shop' || k === 'school' || k === 'park' ? w * (1.4 - center) : w]);
  let tot = mix.reduce((a, b) => a + b[1], 0), r = rnd() * tot;
  for (const [k, w] of mix) { r -= w; if (r <= 0) return k; } return 'shop';
}
function cityBuilding(type, seed, center, rnd) {
  switch (type) {
    case 'shop': { const g = new THREE.Group(); for (const s2 of [-1, 1]) { const h = A.shophouse({ seed: seed * 3 + s2, w: 10.5, d: 11, floors: 2 + (rnd() * 3 | 0), lite: true }); h.position.x = s2 * 5.4; g.add(h); g.userData.h = Math.max(g.userData.h || 0, h.userData.h); } return g; }
    case 'office': return center > 0.55 && rnd() < 0.5 ? A.stripeTower({ floors: 14 + (rnd() * 14 | 0), r: 5 + rnd() * 2 }) : A.whiteBlock({ seed, floors: 5 + Math.round(center * 8 + rnd() * 4), w: 14, d: 13 });
    case 'apartment': return A.whiteBlock({ seed, floors: 4 + Math.round(center * 5 + rnd() * 4), w: 15, d: 13, accent: ['#7fc8c0', '#f5b8a8', '#a9c6ea'][seed % 3] });
    case 'hotel': return A.whiteBlock({ seed, floors: 8 + (rnd() * 6 | 0), w: 13, d: 13, accent: '#f3c97a' });
    case 'school': return A.schoolBuilding(['th', 'thcs', 'thpt'][seed % 3], seed, mkSign);
    case 'cafe': return A.cafeHouse(seed, mkSign);
    case 'cinema': return A.cinema(seed, mkSign);
    case 'mall': return A.mall(seed, mkSign, 'TTTM');
    case 'market': return A.supermarket(seed, mkSign);
    case 'hospital': return A.hospital(seed, mkSign);
    case 'uni': return A.university(seed, mkSign);
    case 'park': return A.parkBlock(seed, 22);
  }
  return A.shophouse({ seed });
}
export const CITY_ICON = { school: '🏫', cinema: '🎬', mall: '🛍️', market: '🛒', hospital: '🏥', uni: '🎓', cafe: '☕', park: '🌳', hotel: '🏨', office: '🏢', apartment: '🏬', shop: '🏘️' };
export function buildCity(lot, plan) {
  if (W.cityGroup) W.scene.remove(W.cityGroup);
  const root = new THREE.Group(); W.cityGroup = root; W.scene.add(root);
  const tmp = new THREE.Group(), tall = new THREE.Group(), live = new THREE.Group(); root.add(live);
  const rootTall = new THREE.Group(); root.add(rootTall); W.cityTall = rootTall;
  const riverPts = RIVER.map(ll => geoPos(ll, lot));
  // nền thành phố (đường, vỉa hè, sông) là một texture lớn
  if (!W.cityGround) {
    const gm = new THREE.Mesh(new THREE.PlaneGeometry(CITY_R * 2, CITY_R * 2), new THREE.MeshStandardMaterial({ roughness: 1 }));
    gm.rotation.x = -Math.PI / 2; gm.position.y = -0.02; gm.receiveShadow = true; W.scene.add(gm); W.cityGround = gm;
  }
  if (W.cityGround.material.map) W.cityGround.material.map.dispose();
  W.cityGround.material.map = cityGroundTex(riverPts); W.cityGround.material.needsUpdate = true;
  // nối đường chính trước quán ra 2 phía (mặt đường thật)
  roadStrip(-110, 17, 100, true, tmp); roadStrip(110, 17, 100, true, tmp);
  // cầu qua sông ở mỗi chỗ đường cắt sông
  const crossings = [];
  for (let i = 1; i < riverPts.length; i++) {
    const a = riverPts[i - 1], b = riverPts[i];
    for (const z of CITY.roadsZ) if ((a.z - z) * (b.z - z) < 0) { const t = (z - a.z) / (b.z - a.z), x = a.x + (b.x - a.x) * t; if (Math.abs(x) < CITY_R - 8 && !(x > CB.x0 && x < CB.x1 && z > CB.z0 && z < CB.z1)) crossings.push({ x, z, ry: Math.PI / 2 }); }
    for (const x of CITY.roadsX) if ((a.x - x) * (b.x - x) < 0) { const t = (x - a.x) / (b.x - a.x), z = a.z + (b.z - a.z) * t; if (Math.abs(z) < CITY_R - 8) crossings.push({ x, z, ry: 0 }); }
  }
  const seenX = [];
  crossings.forEach((c, i) => { if (seenX.some(o => Math.hypot(o.x - c.x, o.z - c.z) < 12)) return; seenX.push(c); const br = A.bridge(30, c.ry, i % 4 === 0); br.position.set(c.x, 0, c.z); tmp.add(br); });
  // ô đất
  const cells = [], zs = CITY.roadsZ, xs = [-CITY_R - 30, ...CITY.roadsX.filter(x => x < 0).reverse(), ...CITY.roadsX.filter(x => x > 0), CITY_R + 30];
  for (let i = 0; i < zs.length - 1; i++) for (let j = 0; j < xs.length - 1; j++) {
    const za = zs[i] + 4, zb = zs[i + 1] - 4, xa = xs[j] + 4, xb = xs[j + 1] - 4;
    const n = Math.max(1, Math.round((xb - xa) / 24));
    for (let k = 0; k < n; k++) {
      const cx = xa + (xb - xa) * (k + 0.5) / n, cz = (za + zb) / 2;
      if (Math.abs(cx) > CITY_R - 10 || Math.abs(cz) > CITY_R - 10) continue;
      if (cx > CB.x0 - 4 && cx < CB.x1 + 4 && cz > CB.z0 - 4 && cz < CB.z1 + 4) continue;
      if (riverDist(cx, cz, riverPts) < 15) continue;
      cells.push({ x: cx, z: cz, w: (xb - xa) / n, r: (i + j + k) % 2 ? 0 : Math.PI, roadside: true });
    }
  }
  // gán địa danh vào ô gần nhất (ô trống)
  const taken = new Map();
  for (const lm of LANDMARKS) {
    if (lm.skip && lm.skip.includes(lot)) continue;
    const p = geoPos(lm.ll, lot); let best = -1, bd = 1e9;
    cells.forEach((c, i) => { if (taken.has(i)) return; const d = Math.hypot(c.x - p.x, c.z - p.z); if (d < bd) { bd = d; best = i; } });
    if (best >= 0) taken.set(best, lm);
  }
  const center = geoPos([10.7765, 106.7009], lot);
  const out = [];
  cells.forEach((sp, i) => {
    sp.id = 'c' + i; sp.half = 11;
    const rnd = srand(i * 7919 + 13), seed = i * 13 + 5;
    const cen = Math.max(0, 1 - Math.hypot(sp.x - center.x, sp.z - center.z) / 110);
    const lm = taken.get(i);
    let obj = null;
    if (lm) {
      sp.role = 'landmark'; sp.name = lm.name; sp.icon = lm.icon; sp.type = lm.type; sp.lm = lm.id;
      obj = LM_BUILD[lm.b](lm.name, seed);
      if (lm.b === 'park') { const sg = signBoard(lm.name, { w: 10, h: 1.8, fg: '#2f9a6f' }); sg.position.set(0, 4.5, 0); obj.add(sg); }
    } else {
      const role = plan(sp, i) || { kind: 'auto' };
      Object.assign(sp, role); sp.role = role.kind;
      if (role.kind === 'rival') {
        if (role.tower) {   // chi nhánh thuê tầng trệt tòa nhà cao: giữ tòa nhà, gắn mái hiên + biển Bếp Âu ở tầng trệt
          obj = cityBuilding(role.tower, seed, cen, rnd);
          A.awning(obj, 10, 0, 3.6, 10.4, [role.color, '#ffffff'], 0);
          const sg = signBoard(role.name, { w: 8, h: 1.7, fg: role.color, sub: role.sub, bg: '#fffaf3' }); sg.position.set(0, 5.2, 10.6); obj.add(sg);
        } else obj = shopDiorama({ name: role.name, color: role.color, sub: role.sub, lvl: role.lvl || 1 });
        sp.type = 'rival';
      } else if (role.kind === 'lot') {
        obj = new THREE.Group();
        A.bx(obj, 20, 0.12, 20, role.owned ? '#c9ccd1' : '#b5e08f', 0, 0.06, 0);
        if (role.owned) {
          A.bx(obj, 14, 5, 10, '#cfe3ee', 0, 2.5, 0); A.bx(obj, 14.6, 0.5, 10.6, '#8fb6c9', 0, 5.2, 0); A.bx(obj, 4.4, 3.6, 0.2, '#9aa7b3', 0, 1.8, 5.1);
          const sg = signBoard('Kho dự trữ Bếp Âu', { w: 8, h: 1.8, fg: '#5f8fa6' }); sg.position.set(0, 7.5, 0); obj.add(sg); obj.userData.h = 8;
        } else {
          for (const [dx, dz] of [[-9.5, -9.5], [9.5, -9.5], [-9.5, 9.5], [9.5, 9.5]]) A.bx(obj, 0.25, 1.2, 0.25, '#b98a66', dx, 0.6, dz);
          const sg = signBoard('Đất trống', { w: 7, h: 2, sub: 'Mua làm kho dự trữ', fg: '#2f9a6f' }); sg.position.set(0, 3.2, 0); obj.add(sg); obj.userData.h = 4;
        }
        sp.type = 'lot';
      } else {
        const t = pickMix(rnd, cen); sp.type = t === 'shop' ? 'apartment' : t; sp.kindName = t;
        obj = cityBuilding(t, seed, cen, rnd);
      }
    }
    obj.position.set(sp.x, 0.1, sp.z); obj.rotation.y = sp.r;
    if (obj.userData.seats) { const c = Math.cos(sp.r), sn = Math.sin(sp.r); sp.seats = obj.userData.seats.map(q => ({ x: sp.x + q.x * c + q.z * sn, z: sp.z - q.x * sn + q.z * c, ry: q.ry + sp.r })); }
    // cây xanh vỉa hè
    if (sp.role !== 'landmark' || lm.type !== 'park') for (const dx of [-sp.w / 2 + 1.5, sp.w / 2 - 1.5]) { const tr = A.lowTree(rnd() < 0.2 ? 'blossom' : 'round', seed + dx | 0, 0.75); tr.position.set(sp.x + dx, 0.1, sp.z + 10.2); tmp.add(tr); }
    sp.h = Math.min(obj.userData.h || 10, 80);
    (sp.h > 22 ? tall : tmp).add(obj);
    out.push(sp);
  });
  mergeStatic(tmp, root); mergeStatic(tall, rootTall); updateCamera();
  W.citySpots = out; W.riverPts = riverPts;
  return out;
}
const _pb = new THREE.Box3(), _pv = new THREE.Vector3();
// tìm tòa nhà được bấm (cả khu phố gần quán lẫn thành phố)
export function pickBuilding(sx, sy) {
  _ray.setFromCamera(new THREE.Vector2(sx / innerWidth * 2 - 1, -(sy / innerHeight) * 2 + 1), W.camera);
  let best = null, bd = 1e9;
  for (const sp of [...(W.nbSpots || []).map(s => ({ ...s, near: true })), ...(W.citySpots || [])]) {
    const hf = sp.half || 7; _pb.min.set(sp.x - hf, 0, sp.z - hf); _pb.max.set(sp.x + hf, sp.h || 12, sp.z + hf);
    const hit = _ray.ray.intersectBox(_pb, _pv); if (hit) { const d = hit.distanceTo(_ray.ray.origin); if (d < bd) { bd = d; best = sp; } }
  }
  return best;
}

// ---------- kho ----------
// ---------- nâng cấp quán: nới rộng sang phần đất trống bên trái ----------
// tòa nhà Bếp Âu nhìn từ xa (bản đồ thành phố): che phần bên trong, bấm vào mới phóng to xem khách
export function shopShell() {
  if (W.shopShell && W.shopShell.userData.lvl === L.level) return W.shopShell;
  if (W.shopShell) W.scene.remove(W.shopShell);
  const g = new THREE.Group(); g.userData.lvl = L.level;
  const xa = L.x0 - 0.3, xb = 10.8, za = -8.4, zb = 8.6, w = xb - xa, d = zb - za, cx = (xa + xb) / 2, cz = (za + zb) / 2, H = 7.5;
  box(w, H, d, '#fff4ea', cx, H / 2, cz, g);
  box(w + 0.4, 0.5, d + 0.4, '#f4a7a1', cx, H + 0.25, cz, g);
  box(w * 0.5, 1.2, d * 0.4, '#e9ddd0', cx - w * 0.15, H + 1.0, cz - 1, g);
  const glass = new THREE.MeshStandardMaterial({ color: '#bfe3f0', roughness: 0.15, metalness: 0.1 });
  for (let x = xa + 1.6; x < xb - 1; x += 3) { const wi = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.6, 0.08), glass); wi.position.set(x, 5.4, zb + 0.05); g.add(wi); box(2.3, 0.15, 0.3, '#ffffff', x, 4.5, zb + 0.15, g); }
  const big = new THREE.Mesh(new THREE.BoxGeometry(w - 2, 2.6, 0.08), glass); big.position.set(cx, 1.6, zb + 0.05); g.add(big);
  A.awning(g, w - 1, cx, 3.4, zb + 0.8, ['#e7765f', '#ffffff'], 0);
  const sg = signBoard(L.shopName || 'Bếp Âu', { w: 9, h: 2.4, fg: '#e7765f', sub: 'Quán của bạn · bấm để vào xem', bg: '#fffaf3' }); sg.position.set(cx, H + 2.8, zb - 0.5); g.add(sg);
  g.position.y = 0.02; g.visible = false; W.scene.add(g); W.shopShell = g; return g;
}
export function setShopLevel(lvl) {
  L.level = lvl; L.x0 = -10.3 - 10 * (lvl - 1); L.alleyX = L.x0 - 1.3;
  L.backDoor.x = L.x0; L.kitchenDrop.x = L.x0 + 1.4; L.dining.x0 = L.x0 + 0.7;
  L.cleanerIdle.forEach(p => p.x = L.x0 + 1.05);
  L.chefIdle.length = 4; for (let x = -11.4; x > L.x0 + 1; x -= 2.6) L.chefIdle.push({ x, z: -4.75 });
  if (W.westWall) W.westWall.position.x = L.x0 + 10.3;
  if (W.extGroup) { W.scene.remove(W.extGroup); W.extGroup = null; }
  if (lvl <= 1) return;
  const g = new THREE.Group(); W.extGroup = g; W.scene.add(g);
  const xa = L.x0, xb = -10.0, w = xb - xa, cx = (xa + xb) / 2;
  const ft = A.diamondTileTex().clone(); ft.needsUpdate = true; ft.repeat.set(w / 2.86, 3.4);
  const hall = new THREE.Mesh(new THREE.BoxGeometry(w, 0.5, 12), new THREE.MeshStandardMaterial({ map: ft, roughness: 0.6 })); hall.position.set(cx, -0.25, 2); hall.receiveShadow = true; g.add(hall);
  W.skinMats = W.skinMats.filter(e => !e.ext); W.skinMats.push({ m: hall.material, kind: 'floor', r: [w / 2.86, 3.4], ext: true });
  const kt = tileTex(['#f6efe6', '#efe3d4'], '#e2d3c0'); kt.repeat.set(w / 2, 2);
  const kf = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.5, 4.3), new THREE.MeshStandardMaterial({ map: kt, roughness: 0.7 })); kf.position.set(cx - 0.15, -0.24, -6.05); kf.receiveShadow = true; g.add(kf);
  const bw = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 4.2, 0.3), A.wallpaperMat()); bw.material = bw.material.clone(); bw.material.map = bw.material.map.clone(); bw.material.map.needsUpdate = true; bw.material.map.repeat.set(w / 7, 1); W.skinMats.push({ m: bw.material, kind: 'wall', r: [w / 7, 1], ext: true }); bw.position.set(cx - 0.15, 2.1, -8.25); bw.receiveShadow = true; g.add(bw);
  box(w + 0.4, 0.18, 0.4, '#ffffff', cx - 0.15, 4.25, -8.25, g);
  const tt = tileTex(); tt.repeat.set(w / 2, 2);
  const bs = new THREE.Mesh(new THREE.PlaneGeometry(w, 3.4), new THREE.MeshStandardMaterial({ map: tt, roughness: 0.4 })); bs.position.set(cx, 1.7, -7.97); g.add(bs);
  // mặt tiền kính, bồn hoa, mái hiên
  const glassM = new THREE.MeshStandardMaterial({ color: '#cfeaf5', transparent: true, opacity: 0.22, roughness: 0.1, metalness: 0.1, depthWrite: false });
  box(w + 0.1, 0.9, 0.35, mat('#f7c4b8', 0.9), cx - 0.05, 0.45, 8.05, g); box(w + 0.1, 0.12, 0.4, '#ffffff', cx - 0.05, 0.96, 8.05, g);
  const gp = new THREE.Mesh(new THREE.BoxGeometry(w, 2.2, 0.06), glassM); gp.position.set(cx, 2.1, 8.05); g.add(gp);
  for (let x = xa; x <= xb + 0.01; x += w / Math.max(1, Math.round(w / 2.4))) box(0.12, 2.3, 0.14, '#ffffff', x, 2.1, 8.05, g);
  box(w + 0.1, 0.14, 0.18, '#ffffff', cx, 3.25, 8.05, g);
  const awnTex = canvasTex(256, 32, (c, W2, h) => { for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#fff8ef' : '#f2a99a'; c.fillRect(i * 16, 0, 16, h); } });
  awnTex.wrapS = THREE.RepeatWrapping; awnTex.repeat.set(w / 7, 1);
  const awn = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.12, 1.6), new THREE.MeshStandardMaterial({ map: awnTex, transparent: true })); awn.position.set(cx - 0.15, 3.6, 8.75); awn.rotation.x = 0.28; g.add(awn);
  W.cutaway.push(awn.material);
  box(w + 0.6, 0.2, 0.6, '#e9b8a5', cx - 0.3, 0.1, 8.3, g);
  g.add(flowerBox(xa + 0.3, xb - 0.3, 8.42, 1.12));

  // trang trí tường ngăn cũ được thay bằng cột trang trí
  box(0.5, 4.2, 0.5, '#ffffff', -10.15, 2.1, -3.2, g); box(0.5, 4.2, 0.5, '#ffffff', -10.15, 2.1, 8.0, g);
  const sg = signBoard(lvl === 3 ? (L.shopName || 'Bếp Âu') + ' · Cao cấp' : (L.shopName || 'Bếp Âu'), { w: 4.6, h: 1.2 }); sg.position.set(cx, 4.5, 8.25); g.add(sg);
  sg.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; W.cutaway.push(o.material); } });
  if (lvl === 3) { for (let x = xa + 3; x < xb - 1; x += 6) { const ch = new THREE.Group(); const b = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 8), mat('#fff3dc', 0.4, { emissive: '#ffe6b0', emissiveIntensity: 0.6 })); ch.add(b); for (let i = 0; i < 6; i++) { const k = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 4), mat('#e2c26a', 0.3, { metalness: 0.6 })); k.position.set(Math.cos(i) * 0.45, -0.1, Math.sin(i) * 0.45); ch.add(k); } ch.position.set(x, 3.4, 2); g.add(ch); } }
  // gom hình tĩnh cho nhẹ (giữ kính, mái hiên, biển trong suốt riêng)
  const m = new THREE.Group(); mergeStatic(g, m); W.scene.remove(g); W.scene.add(m); W.extGroup = m;
  applySkin();
}
export function buildWarehouse(owned) {
  if (W.whGroup) W.scene.remove(W.whGroup);
  const G = new THREE.Group(); W.whGroup = G; W.scene.add(G);
  const { x0, x1, z0, z1 } = L.wh, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  box(3, 0.08, 5.4, '#e6d6c2', L.wh.door.x, 0.06, 5.7, G);
  box(3.4, 0.08, 2, '#e6d6c2', L.alleyX, 0.06, -6, G);
  // phần đất trống chừa để mở rộng quán (cấp 2, cấp 3)
  if (L.level < 3) { const ex0 = -30.3, ex1 = L.x0 - 0.6, ln = new THREE.Mesh(new THREE.BoxGeometry(ex1 - ex0, 0.1, 15.6), mat('#cfe8b8', 1)); ln.position.set((ex0 + ex1) / 2, 0.05, 0.2); ln.receiveShadow = true; G.add(ln);
    const sg = signBoard('Đất mở rộng quán', { w: 5.4, h: 1.4, sub: `Nâng cấp lên cấp ${L.level + 1}`, fg: '#5fb796' }); sg.position.set((ex0 + ex1) / 2, 2.3, 6.4); G.add(sg); box(0.15, 1.8, 0.15, '#b98a66', (ex0 + ex1) / 2, 0.9, 6.3, G); }
  if (!owned) {
    const lot = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.12, z1 - z0), mat('#d9ecc8', 1)); lot.position.set(cx, 0.06, cz); lot.receiveShadow = true; G.add(lot);
    box(0.15, 2.2, 0.15, '#b98a66', cx, 1.1, z1 - 1, G);
    const sg = signBoard('Đất trống', { w: 3.6, h: 1.3, sub: 'Xây kho: 1,5 tỷ', fg: '#5fb796' }); sg.position.set(cx, 2.4, z1 - 0.9); G.add(sg);
    W.whBoxes = null; return;
  }
  const floor = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.3, z1 - z0), mat('#c9ccd1', 0.9)); floor.position.set(cx, 0.15, cz); floor.receiveShadow = true; G.add(floor);
  const wallM = mat('#cfe3ee', 0.9);
  box(x1 - x0, 4.2, 0.35, wallM, cx, 2.1, z0, G);
  box(0.35, 4.2, z1 - z0, wallM, x0, 2.1, cz, G);
  box(x1 - x0 - 3.4, 0.8, 0.3, wallM, cx - 1.7, 0.4, z1, G);
  box(0.3, 0.8, z1 - z0, wallM, x1, 0.4, cz, G);
  box(x1 - x0 + 0.3, 0.35, 0.45, '#8fb6c9', cx, 4.3, z0, G);
  box(3.2, 0.5, 0.4, '#9aa7b3', L.wh.door.x, 3.6, z1, G);
  for (const s of [-1, 1]) box(0.25, 3.6, 0.3, '#9aa7b3', L.wh.door.x + s * 1.6, 1.8, z1, G);
  const sg = signBoard('Kho Bếp Âu', { w: 5, h: 1.2, fg: '#5f8fa6' }); sg.position.set(cx, 3.4, z0 + 0.2); G.add(sg);
  const shelfM = mat('#9aa7b3', 0.6), plankM = mat('#d9b48a', 0.8);
  W.whBoxes = [];
  const boxNames = ['crate_tomatoes', 'crate_cheese', 'crate_steak', 'crate_lettuce'];
  let k = 0;
  for (const sx of [x0 + 1.6, x0 + 4.1]) for (const sz of [-6.6, -3.6]) {
    const sh = new THREE.Group(); sh.position.set(sx, 0.3, sz); G.add(sh);
    for (const px of [-0.95, 0.95]) for (const pz of [-0.5, 0.5]) box(0.08, 2.8, 0.08, shelfM, px, 1.4, pz, sh);
    for (const y of [0.3, 1.3, 2.3]) box(2.0, 0.08, 1.05, plankM, 0, y, 0, sh);
    for (const y of [0.34, 1.34, 2.34]) for (const px of [-0.48, 0.48]) { const b = inst(boxNames[k++ % 4], px, y, 0, 0, 0.42, sh); b.visible = false; W.whBoxes.push(b); }
  }
  box(1.4, 0.15, 1.4, '#d9b48a', x1 - 2, 0.38, -6, G);
  inst('box_A', x1 - 2, 0.45, -6, 0, 5, G); inst('box_B', x1 - 1.6, 0.45, -5.5, 0.3, 5, G);
}
export function setWarehouseFill(frac) {
  if (!W.whBoxes) return;
  const n = Math.round(Math.min(1, frac) * W.whBoxes.length);
  W.whBoxes.forEach((b, i) => b.visible = i < n);
}

// ---------- xe cộ ----------
export function makeScooter(color = '#f4a7a1', withBox = false) {
  const g = new THREE.Group(), m = mat(color, 0.5), dark = mat('#3d3a3a', 0.8), chrome = mat('#dfe5ea', 0.3, { metalness: 0.4 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.9, 6, 12), m); body.rotation.z = Math.PI / 2; body.position.set(-0.15, 0.55, 0); body.scale.set(1, 1, 0.85); g.add(body);
  const fl = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.12, 0.42), m); fl.position.set(0.35, 0.36, 0); g.add(fl);
  const shield = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.6, 6, 10), m); shield.position.set(0.72, 0.78, 0); shield.rotation.z = -0.25; shield.scale.set(1, 1, 1.2); g.add(shield);
  const seat = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.55, 6, 10), dark); seat.rotation.z = Math.PI / 2; seat.position.set(-0.2, 0.9, 0); seat.scale.set(1, 1, 1.2); g.add(seat);
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.8, 8), chrome); bar.rotation.x = Math.PI / 2; bar.position.set(0.55, 1.2, 0); g.add(bar); const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 8), chrome); stem.position.set(0.68, 1.0, 0); stem.rotation.z = 0.5; g.add(stem); for (const sz of [-1, 1]) { const gr = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.16, 8), dark); gr.rotation.x = Math.PI / 2; gr.position.set(0.55, 1.2, sz * 0.38); g.add(gr); } g.userData.grips = [new THREE.Vector3(0.55, 1.2, 0.3), new THREE.Vector3(0.55, 1.2, -0.3)];
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), mat('#fff6cc', 0.3, { emissive: '#fff2b0', emissiveIntensity: 0.5 })); lamp.position.set(0.95, 1.0, 0); g.add(lamp);
  for (const wx of [-0.62, 0.9]) { const wh = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.09, 8, 16), dark); wh.position.set(wx, 0.24, 0); g.add(wh); const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.2, 10), chrome); hub.rotation.x = Math.PI / 2; hub.position.copy(wh.position); g.add(hub); }
  if (withBox) { const bx = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.55, 0.6), mat('#e7765f', 0.6)); bx.position.set(-0.75, 1.15, 0); g.add(bx); const lg = signBoard('Bếp Âu', { w: 0.56, h: 0.2 }); lg.position.set(-0.75, 1.2, 0.31); g.add(lg); }
  mergeChildren(g);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
function aimBone(bone, child, target) {
  bone.updateWorldMatrix(true, true);
  bone.getWorldPosition(_a); child.getWorldPosition(_b);
  const cur = _b.sub(_a).normalize(), want = target.clone().sub(_a).normalize();
  _q.setFromUnitVectors(cur, want);
  bone.parent.getWorldQuaternion(_q2);
  const wq = bone.getWorldQuaternion(new THREE.Quaternion()).premultiply(_q);
  bone.quaternion.copy(_q2.invert().multiply(wq));
  bone.updateWorldMatrix(false, true);
}
// tay người lái nắm vào tay lái (chỉnh xương tay sau khi chạy hoạt ảnh ngồi)
export function riderPose(c) {
  const sc = c.root.parent; if (!sc || !sc.userData.grips) return;
  const B = c.bones;
  for (const [ua, la, hd] of [['upperarml', 'lowerarml', 'handl'], ['upperarmr', 'lowerarmr', 'handr']]) {
    if (!B[ua]) continue;
    B[ua].getWorldPosition(_a);
    const g0 = sc.localToWorld(sc.userData.grips[0].clone()), g1 = sc.localToWorld(sc.userData.grips[1].clone());
    const grip = _a.distanceTo(g0) < _a.distanceTo(g1) ? g0 : g1;
    const sh = _a.clone(), mid = sh.clone().lerp(grip, 0.5); mid.y -= 0.08;
    aimBone(B[ua], B[la], mid);
    aimBone(B[la], B[hd], grip);
  }
}
export function mountRider(scooter, c) {
  scooter.add(c.root); c.root.position.set(0.02, 0.74, 0); c.root.rotation.set(0, Math.PI / 2, 0);
  play(c, 'Sit_Chair_Idle'); c.riding = true;
}
export function makeTruck(label = 'Hàng sỉ', color = '#9fd3ef') {
  const g = new THREE.Group(), m = mat(color, 0.6), white = mat('#fbf7f0', 0.7), dark = mat('#3d3a3a', 0.8), glass = mat('#bfe2f2', 0.2);
  box(4.2, 2.4, 2.2, white, -0.9, 1.75, 0, g);
  const lg = signBoard(label, { w: 3.4, h: 0.9, fg: '#5f8fa6' }); lg.position.set(-0.9, 2.0, 1.11); g.add(lg);
  const lg2 = signBoard(label, { w: 3.4, h: 0.9, fg: '#5f8fa6' }); lg2.position.set(-0.9, 2.0, -1.11); lg2.rotation.y = Math.PI; g.add(lg2);
  box(1.7, 1.7, 2.1, m, 2.1, 1.4, 0, g); box(1.2, 0.5, 2.0, m, 2.35, 0.75, 0, g);
  box(0.06, 0.7, 1.8, glass, 2.96, 1.75, 0, g);
  box(5.9, 0.4, 2.0, dark, 0.1, 0.55, 0, g);
  for (const wx of [-2.2, -1.1, 2.2]) for (const wz of [-1.0, 1.0]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.3, 14), dark); wh.rotation.x = Math.PI / 2; wh.position.set(wx, 0.45, wz); g.add(wh); }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
const CARS = ['car_taxi', 'car_sedan', 'car_hatchback', 'car_stationwagon', 'car_taxi', 'car_sedan'];
const SCOOTER_COLS = ['#f4a7a1', '#9fd3ef', '#f6dc8c', '#bfe3c8', '#cfc2ee', '#f8c6a0'];
export function setupTraffic() {
  W.traffic.forEach(t => W.scene.remove(t.g)); W.traffic = [];
  for (let i = 0; i < 10; i++) {
    const dir = i % 2 ? 1 : -1;
    const g = new THREE.Group(); const car = inst(CARS[i % CARS.length], 0, 0.3, 0, Math.PI / 2, 4.4, g);
    g.position.set(-140 + i * 29, 0, dir > 0 ? 15 : 19); if (dir < 0) g.rotation.y = Math.PI;
    W.scene.add(g); W.traffic.push({ g, dir, speed: 7 + Math.random() * 3, kind: 'car' });
  }
  for (let i = 0; i < 10; i++) {
    const dir = i % 2 ? -1 : 1;
    const g = makeScooter(SCOOTER_COLS[i % SCOOTER_COLS.length]);
    const c = makeCharacter('rider', {}); mountRider(g, c);
    g.position.set(-135 + i * 28, 0, dir > 0 ? 13.9 : 20.1); if (dir < 0) g.rotation.y = Math.PI;
    W.scene.add(g); W.traffic.push({ g, dir, speed: 5.5 + Math.random() * 2.5, kind: 'scooter', rider: c });
  }
}
export function stepTraffic(real) {
  for (const t of W.traffic) {
    let blocked = false;
    for (const o of W.traffic) if (o !== t && o.dir === t.dir && Math.abs(o.g.position.z - t.g.position.z) < 1.6) { const d = (o.g.position.x - t.g.position.x) * t.dir; if (d > 0 && d < (t.kind === 'car' ? 6 : 3.2)) blocked = true; }
    for (const v of W.blockers || []) if (Math.abs(v.z - t.g.position.z) < 1.8) { const d = (v.x - t.g.position.x) * t.dir; if (d > 0 && d < 7) blocked = true; }
    t.v = THREE.MathUtils.lerp(t.v ?? t.speed, blocked ? 0 : t.speed, Math.min(1, real * 3));
    t.g.position.x += t.dir * t.v * real;
    if (t.g.position.x * t.dir > 150) t.g.position.x = -150 * t.dir;
    if (t.rider) { t.rider.mixer.update(real); riderPose(t.rider); }
  }
}

// ---------- đồ ăn ----------
const plateMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4 });
const TOP_MATS = new Map();
function topMat(c) { let m = TOP_MATS.get(c); if (!m) { m = mat(c, 0.7); TOP_MATS.set(c, m); } return m; }
const TOP_GEO = new THREE.SphereGeometry(0.045, 7, 5);
function addTops(g, tops, y, r, colors) {
  if (!tops || !tops.length) return;
  let k = 0;
  for (const c of [...new Set(colors)].slice(0, 6)) for (let i = 0; i < 4; i++, k++) {
    const a = k * 2.399, rr = r * Math.sqrt((k % 9 + 0.5) / 9);
    const b = new THREE.Mesh(TOP_GEO, topMat(c)); b.scale.set(1, 0.45, 1); b.position.set(Math.cos(a) * rr, y, Math.sin(a) * rr); g.add(b);
  }
}
export function makeDish(kind, tops = [], topColors) {
  const g = new THREE.Group();
  const cols = topColors || (tops || []).map(t => TOPS[t]?.color || '#c0473e');
  if (kind === 'dough' || kind === 'rawsteak' || kind === 'rawpasta') {
    const bd = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.06, 0.62), mat('#c99a6e', 0.8)); bd.position.y = 0.03; g.add(bd);
    if (kind === 'dough') {
      const d = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.28, 0.04, 24), mat('#f3dcb2', 0.9)); d.position.y = 0.08; g.add(d);
      const sc = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.012, 24), mat('#d9573f')); sc.position.y = 0.105; g.add(sc);
      addTops(g, tops, 0.12, 0.18, cols);
    } else if (kind === 'rawsteak') {
      const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.22, 4, 10), mat('#d86a6a', 0.7)); m.rotation.z = Math.PI / 2; m.scale.set(1, 1, 0.5); m.position.y = 0.11; g.add(m);
    } else {
      const m = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.06, 8, 16), mat('#f2d58a', 0.8)); m.rotation.x = Math.PI / 2; m.position.y = 0.1; g.add(m);
    }
    return g;
  }
  if (kind !== 'box') { const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.38, 0.06, 24), plateMat); plate.position.y = 0.03; g.add(plate); }
  if (kind === 'pizza') {
    const crust = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.07, 28), mat('#e7b46c', 0.8)); crust.position.y = 0.09; g.add(crust);
    const sauce = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.02, 28), mat('#d9573f')); sauce.position.y = 0.13; g.add(sauce);
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, r = i ? 0.2 : 0; const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.025, 12), mat('#fbe6a8')); ch.position.set(Math.cos(a) * r, 0.15, Math.sin(a) * r); g.add(ch); }
    for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + 0.4; const b = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 4), mat('#5fae55')); b.scale.y = 0.3; b.position.set(Math.cos(a) * 0.12, 0.17, Math.sin(a) * 0.12); g.add(b); }
    addTops(g, tops, 0.17, 0.3, cols);
  } else if (kind === 'box') {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.22, 0.6), mat('#f6e3c8', 0.8)); b.position.y = 0.11; g.add(b);
    const l = signBoard('Bếp Âu', { w: 0.5, h: 0.17 }); l.rotation.x = -Math.PI / 2; l.position.y = 0.225; g.add(l);
  } else {
    const m = W.models[kind === 'steak' ? 'food_dinner' : 'food_stew'].clone();
    const bb = new THREE.Box3().setFromObject(m); const sz = bb.getSize(new THREE.Vector3());
    m.scale.setScalar(0.72 / Math.max(sz.x, sz.z)); m.position.y = 0.04; g.add(m);
    addTops(g, tops, 0.16, 0.22, cols);
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
// rác khách bỏ lại
export function makeTrash(kind) {
  const g = new THREE.Group();
  if (kind === 'napkin') { for (let i = 0; i < 2; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.09, 0), mat('#ffffff', 0.9)); m.position.set(i * 0.12, 0.07, i * 0.05); m.rotation.set(i, i * 2, 0); g.add(m); } }
  else if (kind === 'cup') { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.055, 0.2, 10), mat('#f4a7a1', 0.6)); c.rotation.z = Math.PI / 2; c.position.y = 0.07; g.add(c); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.18, 5), mat('#ffffff')); st.rotation.z = Math.PI / 2; st.position.set(0.16, 0.08, 0); g.add(st); }
  else if (kind === 'can') { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.16, 10), mat('#d65d46', 0.3, { metalness: 0.4 })); c.rotation.set(Math.PI / 2, 0, 0.6); c.position.y = 0.055; g.add(c); }
  else { const w = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.02, 0.14), mat('#f6dc8c', 0.6)); w.position.y = 0.02; w.rotation.y = 0.5; g.add(w); const w2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.1), mat('#9fd3ef', 0.6)); w2.position.set(0.12, 0.03, 0.08); g.add(w2); }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  W.scene.add(g); return g;
}
export function makeCrate() { return inst(['crate_tomatoes', 'crate_cheese', 'crate_steak', 'crate_lettuce'][(Math.random() * 4) | 0], 0, 0, 0, 0, 0.42, new THREE.Group()).parent; }

// ---------- nhân vật ----------
let HEAD = null;
function prepMannequin() {
  const m = W.mannequin; m.updateMatrixWorld(true);
  let head; m.traverse(o => { if (o.isMesh && o.name.toLowerCase().includes('head')) head = o; });
  head.geometry.computeBoundingBox();
  const bb = head.geometry.boundingBox.clone().applyMatrix4(head.matrixWorld);
  HEAD = { center: bb.getCenter(new THREE.Vector3()), size: bb.getSize(new THREE.Vector3()), top: bb.max.y };
}
const SKIN = ['#f6d2b8', '#eec3a2', '#e0aa85', '#c98e6a', '#f9dcc6'];
const HAIR = ['#3b2a22', '#5a3d2b', '#1f1a17', '#8a5a3b', '#c9a27a', '#6b4a3a'];
const SHIRT = ['#f4a7a1', '#9fd3ef', '#bfe3c8', '#f6dc8c', '#cfc2ee', '#f8c6a0', '#a7c7e7', '#f3b5cf', '#ffffff', '#b6d7a8'];
const PANTS = ['#5d6b8a', '#8a7d76', '#4a4f5c', '#d2b48c', '#6f8f7d', '#a26e5a'];
const pick = a => a[(Math.random() * a.length) | 0];
function attachTo(bone) { const a = new THREE.Group(); bone.matrixWorld.clone().invert().decompose(a.position, a.quaternion, a.scale); bone.add(a); return a; }

export const CH_SCALE = 0.66;
const UNIFORM = {
  chef: { shirt: '#ffffff', pants: '#3f3a38' }, waiter: { shirt: '#ffffff', pants: '#2f2b2a' },
  porter: { shirt: '#8fb6c9', pants: '#5d6b8a' }, shipper: { shirt: '#e7765f', pants: '#3f3a38' },
  owner: { shirt: '#f6dc8c', pants: '#5d6b8a' }, thug: { shirt: '#3a3640', pants: '#2b2830' },
  cleaner: { shirt: '#9fd8c3', pants: '#5d6b8a' }, police: { shirt: '#e8d36a', pants: '#56613a' }, manager: { shirt: '#cfe2f3', pants: '#3f4656' }, driver: { shirt: '#f4a7a1', pants: '#3f4656' }, assistant: { shirt: '#f3e6d6', pants: '#5d6b8a' }, inspector: { shirt: '#3f4f6b', pants: '#2f3646' },
};
const STYLE_OF = { sv: 'student', vp: 'office', gd: 'family', dk: 'tourist', nn: 'tourist', lt: 'elder' };
const SHOE = ['#3b302b', '#ffffff', '#6b4a3a', '#2f3646', '#f4a7a1'];
const BAGC = ['#e7765f', '#5f8fa6', '#f6dc8c', '#8fb6a0', '#cfc2ee', '#3f3a38'];
const _g = {};
const geo = (k, f) => _g[k] || (_g[k] = f());
function hairStyle(att, st, hairM, hc, hs, r) {
  const S = (rad, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(new THREE.SphereGeometry(rad, 14, 10), hairM); m.position.set(x, y, z); m.scale.set(sx, sy, sz); att.add(m); return m; };
  if (st === 'spiky') for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(r * 0.2, r * 0.42, 6), hairM); const a = i / 6 * Math.PI * 2; c.position.set(hc.x + Math.cos(a) * r * 0.4, HEAD.top + hs.y * 0.04, hc.z - r * 0.1 + Math.sin(a) * r * 0.4); c.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); att.add(c); }
  if (st === 'side') S(r * 0.55, hc.x - r * 0.35, hc.y + hs.y * 0.3, hc.z + r * 0.55, 1.3, 0.5, 0.7).rotation.z = 0.4;
  if (st === 'long') { S(r * 0.98, hc.x, hc.y - hs.y * 0.18, hc.z - r * 0.35, 1.04, 1.12, 0.75); for (const s of [-1, 1]) S(r * 0.3, hc.x + s * r * 0.82, hc.y - hs.y * 0.32, hc.z - r * 0.05, 0.8, 2.0, 0.9); }
  if (st === 'ponytail') { S(r * 0.3, hc.x, hc.y + hs.y * 0.12, hc.z - r * 1.0); const t = S(r * 0.26, hc.x, hc.y - hs.y * 0.12, hc.z - r * 1.12, 0.9, 2.2, 0.9); t.rotation.x = 0.25; }
  if (st === 'bob') { S(r * 1.02, hc.x, hc.y - hs.y * 0.05, hc.z - r * 0.22, 1.12, 0.95, 0.9); S(r * 0.5, hc.x, hc.y + hs.y * 0.3, hc.z + r * 0.5, 1.5, 0.4, 0.6); }
  if (st === 'bun') { S(r * 0.98, hc.x, hc.y - hs.y * 0.18, hc.z - r * 0.35, 1.02, 1.05, 0.75); S(r * 0.32, hc.x, hc.y + hs.y * 0.45, hc.z - r * 0.55); }
}
export function makeCharacter(kind, opt = {}) {
  const model = SkeletonUtils.clone(W.mannequin);
  const female = opt.female ?? Math.random() < 0.5;
  const skin = opt.skin || pick(SKIN), hair = opt.hair || pick(HAIR);
  const u = UNIFORM[kind] || {};
  const style = opt.style || STYLE_OF[opt.group] || (kind === 'ped' ? pick(['student', 'office', 'family', 'elder']) : null);
  const elder = style === 'elder';
  const hairC = elder ? pick(['#d8d3cc', '#bdb6ad', '#e8e4de']) : hair;
  let shirt = opt.shirt || u.shirt || pick(SHIRT), pants = u.pants || pick(PANTS);
  if (style === 'office') { shirt = pick(['#ffffff', '#cfe2f3', '#f3e6d6', '#e6e0f3']); pants = pick(['#3f4656', '#4a4f5c', '#5d6b8a']); }
  if (style === 'student') { shirt = Math.random() < 0.6 ? '#ffffff' : shirt; pants = Math.random() < 0.6 ? '#3f5a8a' : pants; }
  const skirt = female && !u.shirt && (style === 'office' || style === 'family' || style === 'student') && Math.random() < 0.55;
  const sleeves = u.shirt ? shirt : (Math.random() < 0.5 ? shirt : skin);
  const bones = {};
  model.traverse(o => {
    if (o.isBone) bones[o.name] = o;
    if (o.isMesh) {
      o.castShadow = true; o.frustumCulled = false;
      const n = o.name.toLowerCase();
      o.material = n.includes('head') ? mat(skin) : n.includes('leg') ? mat(skirt ? skin : pants) : n.includes('arm') ? mat(sleeves) : mat(shirt);
    }
  });
  model.updateMatrixWorld(true);
  const att = attachTo(bones.head);
  const hc = HEAD.center, hs = HEAD.size, r = Math.max(hs.x, hs.z) / 2;
  const hairM = mat(hairC, 0.9);
  if (kind === 'rider' || kind === 'shipper') {
    const hm = new THREE.Mesh(new THREE.SphereGeometry(r * 1.1, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), mat(kind === 'shipper' ? '#e7765f' : pick(SHIRT), 0.4));
    hm.position.set(hc.x, hc.y + hs.y * 0.08, hc.z - r * 0.08); hm.scale.set(1, hs.y / hs.x * 1.0, 1.05); hm.rotation.x = -0.45; att.add(hm);
  } else if (kind === 'thug') {
    const hood = new THREE.Mesh(new THREE.SphereGeometry(r * 1.18, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), mat('#3a3640')); hood.position.set(hc.x, hc.y, hc.z - r * 0.12); hood.scale.set(1, hs.y / hs.x * 1.05, 1.05); hood.rotation.x = -0.55; att.add(hood);
  } else {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(r * 1.12, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.52), hairM);
    cap.position.set(hc.x, hc.y + hs.y * 0.03, hc.z - r * 0.08); cap.scale.set(1.02, hs.y / hs.x * 1.04, 1.04); cap.rotation.x = -0.5; att.add(cap);
    const hs2 = kind === 'chef' || kind === 'porter' || kind === 'cleaner' || kind === 'inspector' ? 'short'
      : female ? pick(['long', 'ponytail', 'bob', 'bun']) : pick(['short', 'spiky', 'side', 'side']);
    hairStyle(att, hs2, hairM, hc, hs, r);
  }
  const eyeM = mat('#2b2220', 0.3), cheekM = mat('#f4a3a0', 0.9);
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(r * 0.09, 10, 8), eyeM); e.scale.set(1, 1.35, 0.6); e.position.set(hc.x + s * r * 0.36, hc.y - hs.y * 0.04, hc.z + r * 0.93); att.add(e);
    const ck = new THREE.Mesh(new THREE.SphereGeometry(r * 0.12, 10, 8), cheekM); ck.scale.set(1, 0.6, 0.3); ck.position.set(hc.x + s * r * 0.55, hc.y - hs.y * 0.17, hc.z + r * 0.84); att.add(ck);
  }
  // lông mày + miệng cười
  const browM = mat(elder ? '#9a928a' : '#3b2a22', 0.8);
  for (const s of [-1, 1]) { const b = new THREE.Mesh(geo('brow', () => new THREE.BoxGeometry(1, 1, 1)), browM); b.scale.set(r * 0.2, r * 0.045, 0.03); b.position.set(hc.x + s * r * 0.36, hc.y + hs.y * 0.075, hc.z + r * 0.9); b.rotation.z = s * 0.12; att.add(b); }
  { const m = new THREE.Mesh(geo('mouth', () => new THREE.TorusGeometry(1, 0.28, 6, 12, Math.PI)), mat('#8a3b3b', 0.6)); m.scale.setScalar(r * 0.075); m.rotation.z = Math.PI; m.position.set(hc.x, hc.y - hs.y * 0.17, hc.z + r * 0.86); att.add(m); }
  if (elder ? Math.random() < 0.7 : style === 'office' ? Math.random() < 0.35 : kind === 'inspector' || Math.random() < 0.12) {
    const gm = mat(pick(['#3b302b', '#6b4a3a', '#2f3646', '#c9a27a']), 0.4);
    for (const s of [-1, 1]) { const g = new THREE.Mesh(geo('lens', () => new THREE.TorusGeometry(1, 0.16, 6, 18)), gm); g.scale.setScalar(r * 0.15); g.position.set(hc.x + s * r * 0.36, hc.y - hs.y * 0.04, hc.z + r * 0.97); att.add(g); }
    const br = new THREE.Mesh(new THREE.BoxGeometry(r * 0.42, r * 0.03, 0.02), gm); br.position.set(hc.x, hc.y - hs.y * 0.02, hc.z + r * 0.98); att.add(br);
  }
  if (kind === 'thug') { const mask = new THREE.Mesh(new THREE.BoxGeometry(r * 1.3, r * 0.3, 0.05), mat('#1f1a17')); mask.position.set(hc.x, hc.y - hs.y * 0.04, hc.z + r * 0.98); att.add(mask); }
  const chest = attachTo(bones.chest || bones.spine);
  if (kind === 'chef') {
    const hatM = mat('#ffffff', 0.6);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.85, r * 0.85, hs.y * 0.22, 20), hatM); band.position.set(hc.x, HEAD.top - hs.y * 0.02, hc.z - r * 0.05); att.add(band);
    for (const [dx, dz] of [[0, 0], [-0.4, 0], [0.4, 0], [0, -0.35], [0, 0.35]]) { const p = new THREE.Mesh(new THREE.SphereGeometry(r * 0.52, 14, 10), hatM); p.position.set(hc.x + dx * r, HEAD.top + hs.y * 0.22, hc.z - r * 0.05 + dz * r); att.add(p); }
    const apron = new THREE.Mesh(new THREE.BoxGeometry(r * 1.5, r * 1.6, 0.05), mat('#f2a99a')); apron.position.set(0, 0.62, 0.3); chest.add(apron);
  }
  if (kind === 'waiter') {
    for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.ConeGeometry(r * 0.16, r * 0.3, 4), mat('#d65d46', 0.5)); w.rotation.z = s * Math.PI / 2; w.position.set(s * r * 0.15, hc.y - hs.y * 0.62, hc.z + r * 0.62); chest.add(w); }
    const vest = new THREE.Mesh(new THREE.BoxGeometry(r * 1.6, r * 1.2, 0.05), mat('#3f3a38')); vest.position.set(0, hc.y - hs.y * 1.05, hc.z + r * 0.56); chest.add(vest);
  }
  if (kind === 'porter') {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.05, r * 1.08, hs.y * 0.25, 18), mat('#5f8fa6')); cap.position.set(hc.x, HEAD.top - hs.y * 0.12, hc.z); att.add(cap);
    const brim = new THREE.Mesh(new THREE.BoxGeometry(r * 1.2, 0.04, r * 0.8), mat('#5f8fa6')); brim.position.set(hc.x, HEAD.top - hs.y * 0.2, hc.z + r * 1.1); att.add(brim);
  }
  // ---- quần áo chi tiết ----
  const hips = attachTo(bones.hips);
  const shoeM = mat(u.shirt ? '#2f2b2a' : pick(SHOE), 0.6), soleM = mat('#f3ede6', 0.8);
  for (const [fb, sx] of [[bones.footl, 0.171], [bones.footr, -0.171]]) {
    const fa = attachTo(fb);
    const sh = new THREE.Mesh(geo('shoe', () => new THREE.CapsuleGeometry(0.1, 0.16, 4, 10)), shoeM); sh.rotation.x = Math.PI / 2; sh.scale.set(1.05, 1, 0.75); sh.position.set(sx, 0.07, 0.06); fa.add(sh);
    const so = new THREE.Mesh(geo('sole', () => new THREE.BoxGeometry(0.21, 0.035, 0.36)), soleM); so.position.set(sx, 0.018, 0.06); fa.add(so);
  }
  if (!skirt && kind !== 'chef') {
    const belt = new THREE.Mesh(geo('belt', () => new THREE.CylinderGeometry(0.372, 0.372, 0.06, 22, 1, true)), mat('#4a3a30', 0.6)); belt.material.side = THREE.DoubleSide; belt.scale.set(1, 1, 0.78); belt.position.y = 0.53; hips.add(belt);
    const bk = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 0.03), mat('#e2c26a', 0.3)); bk.position.set(0, 0.53, 0.29); hips.add(bk);
  }
  if (skirt) {
    const sk = new THREE.Mesh(geo('skirt', () => new THREE.CylinderGeometry(0.37, 0.47, 0.36, 22, 1, true)), mat(pick(['#5d6b8a', '#f3b5cf', '#d2b48c', '#3f4656', '#9fd3ef']), 0.8)); sk.material.side = THREE.DoubleSide; sk.scale.set(1, 1, 0.8); sk.position.y = 0.4; hips.add(sk);
  }
  if (!u.shirt || kind === 'owner') {
    // cổ áo + nút
    const colM = mat(shirt === '#ffffff' ? '#f1ece6' : '#ffffff', 0.7);
    for (const s of [-1, 1]) { const cl = new THREE.Mesh(geo('collar', () => new THREE.BoxGeometry(0.16, 0.05, 0.1)), colM); cl.position.set(s * 0.09, 1.215, 0.2); cl.rotation.set(0.5, 0, s * -0.35); chest.add(cl); }
    if (style !== 'student' || Math.random() < 0.5) for (const y of [1.08, 0.94, 0.8]) { const bt = new THREE.Mesh(geo('btn', () => new THREE.SphereGeometry(0.022, 6, 4)), mat('#e9e2da', 0.5)); bt.position.set(0, y, 0.275); chest.add(bt); }
  }
  if (kind === 'chef') {
    const nk = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.16, 4), mat('#e7765f', 0.6)); nk.rotation.x = Math.PI; nk.position.set(0, 1.12, 0.27); chest.add(nk);
    for (const s of [-1, 1]) for (const y of [1.0, 0.88]) { const bt = new THREE.Mesh(geo('btn', () => new THREE.SphereGeometry(0.022, 6, 4)), mat('#cfc8c0', 0.5)); bt.position.set(s * 0.09, y, 0.29); chest.add(bt); }
  }
  if (kind === 'waiter') { const ap = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 0.04), mat('#2f2b2a', 0.8)); ap.position.set(0, 0.36, 0.27); hips.add(ap); }
  if (style === 'student') {
    const bm = mat(pick(BAGC), 0.7);
    const bp = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.5, 0.2), bm); bp.position.set(0, 0.85, -0.38); chest.add(bp);
    const pk = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.06), bm); pk.position.set(0, 0.74, -0.5); chest.add(pk);
    for (const s of [-1, 1]) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.56), mat('#3f3a38')); st.position.set(s * 0.17, 1.2, -0.02); chest.add(st); const st2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.45, 0.04), mat('#3f3a38')); st2.position.set(s * 0.17, 1.0, 0.27); chest.add(st2); }
  }
  if (style === 'office' && !female) {
    const tie = new THREE.Mesh(new THREE.BoxGeometry(r * 0.2, r * 0.85, 0.04), mat(pick(['#d65d46', '#5f8fa6', '#3f4656', '#8a5a9a']))); tie.position.set(0, hc.y - hs.y * 0.95, hc.z + r * 0.6); chest.add(tie);
  }
  const handR = attachTo(bones.handr), handL = attachTo(bones.handl);
  if (style === 'office' && Math.random() < 0.6 && kind !== 'rider') {
    const bc = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, 0.44), mat(pick(['#4a3a30', '#2f2b2a', '#6b4a3a']), 0.5)); bc.position.set(-0.787 - 0.24, 1.107, 0); handR.add(bc);
  } else if (female && (style === 'family' || style === 'office' || style === 'tourist') && kind !== 'rider') {
    const hb = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.09, 0.3), mat(pick(['#e7765f', '#f3b5cf', '#d2b48c', '#3f3a38', '#f6dc8c']), 0.5)); hb.position.set(0.787 + 0.22, 1.107, 0); handL.add(hb);
  }
  if (style === 'tourist') {
    const hm = mat(pick(['#f3e6c4', '#e8d3a8', '#ffffff']), 0.8);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.5, r * 1.5, 0.03, 24), hm); brim.position.set(hc.x, HEAD.top - hs.y * 0.2, hc.z); att.add(brim);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.85, r * 0.95, hs.y * 0.22, 20), hm); crown.position.set(hc.x, HEAD.top - hs.y * 0.08, hc.z); att.add(crown);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.96, r * 0.96, 0.05, 20), mat('#e7765f')); band.position.set(hc.x, HEAD.top - hs.y * 0.17, hc.z); att.add(band);
    const cam = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.08), mat('#3f3a38', 0.4)); cam.position.set(0.08, 0.92, 0.32); chest.add(cam);
  }
  if (kind === 'cleaner') {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.05, r * 1.08, hs.y * 0.25, 18), mat('#5fb796')); cap.position.set(hc.x, HEAD.top - hs.y * 0.12, hc.z); att.add(cap);
    const brim = new THREE.Mesh(new THREE.BoxGeometry(r * 1.2, 0.04, r * 0.8), mat('#5fb796')); brim.position.set(hc.x, HEAD.top - hs.y * 0.2, hc.z + r * 1.1); att.add(brim);
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 8), mat('#b98a66')); stick.rotation.z = Math.PI / 2; stick.position.set(-0.787 - 0.25, 1.107, 0.04); handR.add(stick);
    const brush = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.42), mat('#f6dc8c', 0.9)); brush.position.set(-0.787 - 1.0, 1.107, 0.04); handR.add(brush);
    const ap = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.5, 0.04), mat('#5fb796', 0.8)); ap.position.set(0, 0.45, 0.27); hips.add(ap);
  }
  if (kind === 'inspector') {
    const cm = mat('#2f3646', 0.6);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.0, r * 0.95, hs.y * 0.22, 18), cm); cap.position.set(hc.x, HEAD.top - hs.y * 0.08, hc.z); att.add(cap);
    const brim = new THREE.Mesh(new THREE.BoxGeometry(r * 1.2, 0.04, r * 0.7), mat('#1f2430')); brim.position.set(hc.x, HEAD.top - hs.y * 0.18, hc.z + r * 1.05); att.add(brim);
    const badge = new THREE.Mesh(new THREE.CircleGeometry(r * 0.16, 12), mat('#e2c26a', 0.3)); badge.position.set(hc.x, HEAD.top - hs.y * 0.06, hc.z + r * 1.0); att.add(badge);
    const tie = new THREE.Mesh(new THREE.BoxGeometry(r * 0.2, r * 0.85, 0.04), mat('#d65d46')); tie.position.set(0, hc.y - hs.y * 0.95, hc.z + r * 0.6); chest.add(tie);
    const cb = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.04, 0.28), mat('#b98a66')); cb.position.set(0.787 + 0.18, 1.12, 0.08); handL.add(cb);
    const pp = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.045, 0.22), mat('#ffffff')); pp.position.set(0.787 + 0.18, 1.13, 0.08); handL.add(pp);
  }
  if (kind === 'owner') { const tie = new THREE.Mesh(new THREE.BoxGeometry(r * 0.22, r * 0.9, 0.05), mat('#e7765f')); tie.position.set(0, hc.y - hs.y * 0.95, hc.z + r * 0.6); chest.add(tie); }
  model.traverse(o => { if (o.isGroup && !o.isBone && o.parent && o.parent.isBone && o.children.length > 1) mergeChildren(o); });
  const root = new THREE.Group();
  model.scale.setScalar(CH_SCALE); root.add(model); W.scene.add(root);
  const mixer = new THREE.AnimationMixer(model);
  const c = { kind, root, model, mixer, actions: {}, cur: null, path: [], speed: kind === 'customer' || kind === 'ped' ? 2.6 : 3.6, female, bones, hold: null, style };
  play(c, 'Idle_A');
  return c;
}
export function play(c, name, { once = false, fade = 0.25, onDone = null, ts = 1 } = {}) {
  if (c.curName === name && !once) return;
  const clip = W.clips[name]; if (!clip) return;
  let a = c.actions[name];
  if (!a) { a = c.mixer.clipAction(clip); c.actions[name] = a; }
  a.reset(); a.timeScale = ts;
  if (once) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; } else a.setLoop(THREE.LoopRepeat, Infinity);
  if (c.cur && c.cur !== a) a.crossFadeFrom(c.cur, fade, false);
  a.play(); c.cur = a; c.curName = name;
  // chỉ giữ một lời hẹn "xong động tác" mỗi nhân vật, tránh lời hẹn cũ bị gọi nhầm khi động tác được dùng lại
  if (c._h) { c.mixer.removeEventListener('finished', c._h); c._h = null; }
  if (onDone) { const h = e => { if (e.action === a) { c.mixer.removeEventListener('finished', h); if (c._h === h) c._h = null; onDone(); } }; c._h = h; c.mixer.addEventListener('finished', h); }
}
export function removeCharacter(c) { if (c.root.parent) c.root.parent.remove(c.root); c.mixer.stopAllAction(); }
export function holdDish(c, obj) {
  if (c.hold) c.root.remove(c.hold);
  c.hold = obj;
  if (obj) { obj.position.set(0, 0.58, 0.34); obj.rotation.set(0, 0, 0); if (!obj.userData.s0) obj.userData.s0 = obj.scale.x; obj.scale.setScalar(obj.userData.s0 * 0.62); c.root.add(obj); }
}

// ---------- camera ----------
function resize() { W.renderer.setSize(innerWidth, innerHeight, false); updateCamera(); }
export function updateCamera() {
  if (W.cutaway) { const op = THREE.MathUtils.clamp(1 - (W.cam.zoom - 0.7) / 0.35, 0.15, 1); for (const m of W.cutaway) { m.opacity = op; m.depthWrite = op > 0.99; } }
  const { az, el, zoom, target } = W.cam, cam = W.camera, w = innerWidth, h = innerHeight;
  const base = (w < 760 ? 34 : 27) / zoom, aspect = w / h;
  cam.top = base / 2; cam.bottom = -base / 2; cam.left = -base * aspect / 2; cam.right = base * aspect / 2;
  const d = 120 / Math.min(1, zoom);
  if (W.scene.fog) { W.scene.fog.near = d + 80; W.scene.fog.far = d + 300; }
  cam.far = d * 2.2 + 400; cam.position.set(target.x + d * Math.cos(el) * Math.sin(az), target.y + d * Math.sin(el), target.z + d * Math.cos(el) * Math.cos(az));
  cam.lookAt(target); cam.updateProjectionMatrix();
  W.sun.target.position.set(target.x, 0, target.z); W.sun.position.set(target.x + 18, 30, target.z + 14);
  W.sun.castShadow = zoom >= 0.32;
  if (W.cityTall) W.cityTall.visible = zoom < 0.33;
  const sc = Math.max(30, 30 / Math.max(zoom, 0.32)); Object.assign(W.sun.shadow.camera, { left: -sc, right: sc, top: sc, bottom: -sc }); W.sun.shadow.camera.updateProjectionMatrix();
}
export function camTo(x, z, zoom) { W.cam.target.set(x, 0, z); if (zoom) W.cam.zoom = zoom; updateCamera(); }
function setupCameraControls(canvas) {
  const pts = new Map(); let last = null, pinch = null, moved = 0;
  canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); last = { x: e.clientX, y: e.clientY }; moved = 0; });
  canvas.addEventListener('pointermove', e => {
    W.pointer = { x: e.clientX, y: e.clientY };
    if (W.onHover) W.onHover(e);
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) { const [a, b] = [...pts.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) { W.cam.zoom = Math.min(2.6, Math.max(0.09, W.cam.zoom * d / pinch)); updateCamera(); } pinch = d; moved = 99; return; }
    const dx = e.clientX - last.x, dy = e.clientY - last.y; last = { x: e.clientX, y: e.clientY }; moved += Math.abs(dx) + Math.abs(dy);
    if (moved < 6) return;
    const panMode = e.shiftKey || e.buttons === 2 || W.panMode;
    if (panMode) {
      const k = 0.045 / W.cam.zoom, az = W.cam.az;
      W.cam.target.x -= (dx * Math.cos(az) + dy * Math.sin(az)) * k;
      W.cam.target.z -= (-dx * Math.sin(az) + dy * Math.cos(az)) * k;
      W.cam.target.x = Math.max(-215, Math.min(215, W.cam.target.x)); W.cam.target.z = Math.max(-215, Math.min(215, W.cam.target.z));
    } else { W.cam.az -= dx * 0.006; W.cam.el = Math.max(0.35, Math.min(1.3, W.cam.el + dy * 0.004)); }
    updateCamera();
  });
  const up = e => { const was = pts.has(e.pointerId); pts.delete(e.pointerId); if (pts.size < 2) pinch = null; if (was && moved < 6 && W.onTap) W.onTap(e); };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', e => pts.delete(e.pointerId));
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('wheel', e => { e.preventDefault(); W.cam.zoom = Math.min(2.6, Math.max(0.09, W.cam.zoom * (e.deltaY < 0 ? 1.1 : 0.9))); updateCamera(); }, { passive: false });
}
const _v = new THREE.Vector3(), _ray = new THREE.Raycaster(), _plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
export function toScreen(x, y, z) { _v.set(x, y, z).project(W.camera); return { x: (_v.x + 1) / 2 * innerWidth, y: (1 - _v.y) / 2 * innerHeight }; }
export function floorAt(sx, sy) {
  _ray.setFromCamera(new THREE.Vector2(sx / innerWidth * 2 - 1, -(sy / innerHeight) * 2 + 1), W.camera);
  const p = new THREE.Vector3(); return _ray.ray.intersectPlane(_plane, p) ? p : null;
}

// ---------- tường + sàn theo lựa chọn của người chơi ----------
export function setSkin(wall, floor) { W.skin = { wall, floor }; applySkin(); }
function applySkin() {
  if (!W.skin || !W.skinMats) return;
  for (const e of W.skinMats) {
    const key = e.kind === 'wall' ? W.skin.wall : W.skin.floor, spec = e.kind === 'wall' ? D.WALLS[key] : D.FLOORS[key]; if (!spec) continue;
    const t = (e.kind === 'wall' ? A.wallSkinMat(key, spec).map : A.floorSkinTex(key, spec)).clone(); t.needsUpdate = true; t.repeat.set(e.r[0], e.r[1]);
    e.m.map = t; e.m.needsUpdate = true;
  }
}
// ---------- bếp tự đặt: các ô dọc tường sau ----------
export function kitchenSlots() { const xs = [-8, -6, -4, -2, 0, 2]; for (let x = -12.2; x > L.x0 + 0.9; x -= 2) xs.push(+x.toFixed(1)); return xs; }
export function buildKitchenItems(items) {
  if (W.kgroup) W.scene.remove(W.kgroup);
  const g = new THREE.Group(); W.kgroup = g; W.scene.add(g);
  for (const it of items) { const o = kitchenProp(it.type); o.position.x = it.x; g.add(o); }
}
export function kitchenProp(type) {
  const g = new THREE.Group();
  if (type === 'oven') { const o = domeOven(0, -7.05); W.scene.remove(o); o.scale.set(0.88, 0.95, 0.9); g.add(o); }
  else if (type === 'stove') { inst('stove_multi_decorated', 0, 0, -7, 0, 1, g); inst('extractorhood', 0, 2.9, -7.4, 0, 1, g); }
  else if (type === 'grill') {
    inst('kitchencounter_straight_A', 0, 0, -7, 0, 1, g);
    box(1.6, 0.12, 1.0, '#3d3a3a', 0, 1.08, -6.95, g, 0.5);
    const coal = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.04, 0.8), mat('#ff8a3a', 0.6, { emissive: '#ff5a1a', emissiveIntensity: 0.9 })); coal.position.set(0, 1.12, -6.95); g.add(coal);
    for (let i = -6; i <= 6; i++) box(0.03, 0.03, 0.85, '#8a8f96', i * 0.11, 1.17, -6.95, g, 0.3);
    inst('extractorhood', 0, 2.9, -7.4, 0, 1, g);
  }
  else if (type === 'fridge') inst('fridge_A_decorated', 0, 0, -7, 0, 1, g);
  else if (type === 'sink') inst('kitchencounter_sink_backsplash', 0, 0, -7, 0, 1, g);
  else if (type === 'rack') { inst('kitchencounter_straight_A_decorated', 0, 0, -7, 0, 1, g); inst('dishrack_plates', -0.3, 1.0, -7.3, 0, 0.8, g); inst('dishrack_plates', 0.4, 1.0, -7.3, 0, 0.8, g); }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

// ---------- quầy tự đặt dọc ranh giới bếp / khu ăn (z = -3.75) ----------
export function counterSlots() { const xs = []; for (let x = 7; x >= -9; x -= 2) xs.push(x); for (let x = -11.3; x > L.x0 + 0.9; x -= 2) xs.push(+x.toFixed(1)); return xs; }
const CSTY = {};
function counterFrontMat(style) {
  if (CSTY[style]) return CSTY[style];
  const sp = D.COUNTER_STYLES[style] || D.COUNTER_STYLES.mosaic;
  let m;
  if (style === 'mosaic') { m = A.mosaicMat().clone(); m.map = m.map.clone(); m.map.needsUpdate = true; m.map.repeat.set(1, 0.5); }
  else m = new THREE.MeshStandardMaterial({ roughness: sp.rough ?? 0.6, metalness: sp.metal || 0, map: canvasTex(128, 64, (g, w, h) => {
    g.fillStyle = sp.front; g.fillRect(0, 0, w, h);
    if (sp.pat === 'wood') for (let x = 0; x < w; x += 16) { g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x, 0, 2, h); }
    if (sp.pat === 'panel') { g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 3; g.strokeRect(8, 8, w / 2 - 12, h - 16); g.strokeRect(w / 2 + 4, 8, w / 2 - 12, h - 16); }
    if (sp.pat === 'marble') { g.strokeStyle = 'rgba(120,110,100,0.35)'; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(i * 30, 0); g.bezierCurveTo(i * 30 + 20, 20, i * 30 - 10, 40, i * 30 + 15, h); g.stroke(); } }
    if (sp.pat === 'brick') for (let r = 0; r < 4; r++) for (let k = -1; k < 5; k++) { g.fillStyle = ['#c9674f', '#d27258', '#bf5d47'][(r + k + 9) % 3]; g.fillRect(k * 32 + (r % 2) * 16 + 1, r * 16 + 1, 30, 14); }
    if (sp.pat === 'steel') { g.fillStyle = 'rgba(255,255,255,0.25)'; for (let y = 0; y < h; y += 6) g.fillRect(0, y, w, 1); }
  }) });
  return (CSTY[style] = m);
}
export function buildCounters(list, style) {
  if (W.cgroup) W.scene.remove(W.cgroup);
  const g = new THREE.Group(); W.cgroup = g; W.scene.add(g);
  const sp = D.COUNTER_STYLES[style] || D.COUNTER_STYLES.mosaic, Z = -3.75;
  for (const it of list) {
    const c = new THREE.Group(); c.position.set(it.x, 0, Z); g.add(c);
    box(2.0, 0.95, 0.9, '#fbf7f0', 0, 0.48, 0, c);
    box(2.02, 0.95, 0.1, counterFrontMat(style), 0, 0.5, 0.47, c);
    box(2.1, 0.08, 1.05, sp.top, 0, 0.99, 0, c, 0.4);
    if (it.type === 'prep') {
      const tops = ['#e0564a', '#f6d77a', '#7cbf6a', '#d9c3a5', '#c4493d', '#f4a284'];
      box(1.7, 0.05, 0.42, '#c9ced3', 0, 1.06, 0.2, c, 0.3);
      tops.forEach((col, i) => { const bx = -0.7 + i * 0.28; box(0.24, 0.08, 0.36, '#eef1f3', bx, 1.1, 0.2, c, 0.3); for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 5), mat(col, 0.7)); b.scale.y = 0.55; b.position.set(bx + (k - 1) * 0.06, 1.16, 0.2 + (k % 2 - 0.5) * 0.12); c.add(b); } });
      inst('cuttingboard', 0.2, 1.03, -0.25, 0, 0.55, c);
      const gl = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.04, 0.6), new THREE.MeshStandardMaterial({ color: '#dff1f8', transparent: true, opacity: 0.3, depthWrite: false })); gl.position.set(0, 1.7, 0.2); c.add(gl);
      for (const s2 of [-0.85, 0.85]) box(0.04, 0.68, 0.04, '#c9ced3', s2, 1.36, 0.45, c, 0.3);
    } else if (it.type === 'pass') {
      box(1.9, 0.06, 0.9, '#f3ede4', 0, 1.06, 0, c, 0.5);
      const lamp = box(1.9, 0.1, 0.45, '#e9a08a', 0, 2.3, 0, c, 0.5);
      const glow = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.03, 0.35), mat('#ffd9a0', 0.4, { emissive: '#ffb86b', emissiveIntensity: 0.9 })); glow.position.set(0, 2.24, 0); c.add(glow);
      for (const s2 of [-0.9, 0.9]) box(0.05, 1.2, 0.05, '#8a7d76', s2, 1.7, 0, c);
      const bell = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat('#e2c26a', 0.3, { metalness: 0.6 })); bell.position.set(0.75, 1.09, 0.3); c.add(bell);
      const ps = signBoard('Ra món', { w: 1.4, h: 0.4, fg: '#d65d46' }); ps.position.set(0, 2.62, 0.2); c.add(ps);
    } else if (it.type === 'bar') {
      box(2.1, 0.2, 0.5, sp.top, 0, 1.15, 0.35, c, 0.4);
      const cm = new THREE.Group(); box(0.5, 0.55, 0.4, '#dfe5ea', 0, 0.27, 0, cm, 0.3); box(0.5, 0.08, 0.45, '#5d6b8a', 0, 0.58, 0, cm); cm.position.set(-0.5, 1.03, -0.15); c.add(cm);
      ['#f6c443', '#f39a3a', '#7cbf6a', '#e0564a', '#8fd3f0'].forEach((col, i) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.28, 10), mat(col, 0.3)); b.position.set(0.25 + i * 0.14, 1.17, -0.2); c.add(b); });
      for (const s2 of [-0.6, 0, 0.6]) { const st = new THREE.Group(); const top = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 14), mat(sp.top)); top.position.y = 0.75; st.add(top); const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.75, 6), mat('#5a4a42')); leg.position.y = 0.37; st.add(leg); st.position.set(s2, 0, 0.95); c.add(st); }
      const bs = signBoard('Quầy nước', { w: 1.5, h: 0.4, fg: '#3f9d74' }); bs.position.set(0, 2.2, 0); c.add(bs);
    } else {
      inst(['jar_A_large', 'jar_B_medium', 'jar_C_small'][Math.abs(it.x) % 3 | 0], 0.5, 1.03, 0, 0, 0.75, c);
      const pl = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 0), mat('#8fcf9f', 0.9)); pl.position.set(-0.5, 1.25, 0.1); c.add(pl);
      box(0.3, 0.22, 0.3, '#f3ede4', -0.5, 1.1, 0.1, c);
    }
    c.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  }
  // ô đặt món trên quầy ra món
  L.passSlots.length = 0;
  const pass = list.find(i => i.type === 'pass');
  if (pass) { for (const dz of [-0.22, 0.22]) for (const dx of [-0.6, 0, 0.6]) L.passSlots.push({ x: pass.x + dx, z: Z + dz, y: 1.1, dish: null }); L.pass = { x: pass.x, z: Z }; L.chefDrop = { x: pass.x, z: -4.75 }; L.waiterPick = { x: pass.x, z: -2.8 }; }
}
