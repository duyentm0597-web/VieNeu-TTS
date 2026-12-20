// Bếp Âu – sự sống trong thành phố: xe chạy mọi con đường, người ra vào các tòa nhà,
// cảnh sát giao thông, giang hồ, bãi đỗ xe bệnh viện. Dùng InstancedMesh cho nhẹ.
import * as THREE from 'three';
import { W, CITY, inst } from './world.js';

const CB = { x0: -62, x1: 70, z0: -48, z1: 52 };
const CITY_R = 215;
const CARS = ['car_taxi', 'car_sedan', 'car_hatchback', 'car_stationwagon', 'car_sedan', 'car_taxi', 'car_police'];
const SKIN = ['#f1c9a5', '#e0ac85', '#c68a62', '#f6d7bd'];
const CLOTH = ['#f4a7a1', '#9fd3ef', '#f6dc8c', '#bfe3c8', '#cfc2ee', '#f8c6a0', '#ffffff', '#5f8fa6', '#e7765f', '#3f3a38'];
const KID = ['#f8f4ee', '#9fd3ef', '#ffffff'];            // đồng phục học sinh: áo trắng
const POLICE = '#e8d36a', THUG = '#2b2830';
const inCB = (x, z) => x > CB.x0 - 2 && x < CB.x1 + 2 && z > CB.z0 - 2 && z < CB.z1 + 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];

const L = { cars: [], ppl: [], group: null, body: null, head: null };
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler();

export function setupCityLife(spots) {
  if (L.group) { W.scene.remove(L.group); L.group.traverse(o => { if (o.isInstancedMesh) o.dispose(); }); }
  L.group = new THREE.Group(); W.scene.add(L.group); L.cars = []; L.ppl = [];
  // --- xe chạy trên mọi con đường thành phố ---
  let ci = 0;
  for (const z of CITY.roadsZ) {
    if (z === 17) continue;                                    // đường trước quán đã có xe riêng
    for (const dir of [1, -1]) for (let k = 0; k < 2; k++) addCar('x', z + (dir > 0 ? -1.8 : 1.8), dir, rnd(-CITY_R, CITY_R), ci++);
  }
  for (const x of CITY.roadsX) for (const dir of [1, -1]) for (let k = 0; k < 2; k++) addCar('z', x + (dir > 0 ? -1.8 : 1.8), dir, rnd(-CITY_R, CITY_R), ci++);
  // --- trang trí đường phố: đèn đường, bồn hoa ở góc giao lộ, đèn giao thông gần trung tâm ---
  decorate();
  // --- người ở các tòa nhà ---
  const P = (o) => { if (L.ppl.length < 1100) L.ppl.push({ ph: Math.random() * 6.28, sp: rnd(0.6, 1.2), kid: false, ...o }); };
  for (const sp of spots) {
    const t = sp.type, x = sp.x, z = sp.z, hw = Math.max(5, (sp.w || 20) / 2 - 2);
    const f = sp.r ? -1 : 1, front = z + f * 8.6, door = z + f * 4.5;                                       // vỉa hè trước tòa nhà
    if (t === 'park') {
      for (let i = 0; i < 12; i++) P({ mode: 'wander', cx: x + rnd(-hw, hw) * 0.7, cz: z + rnd(-6, 6), r: rnd(1, 3.5), kid: i % 2 === 0, col: pick(CLOTH), day: true });
      for (let i = 0; i < 3; i++) P({ mode: 'stand', cx: x + rnd(-hw, hw) * 0.6, cz: z + rnd(-5, 5), col: pick(CLOTH), day: true });
    } else if (t === 'school' || t === 'uni') {
      const kid = t === 'school';
      for (let i = 0; i < 14; i++) P({ mode: 'play', cx: x + rnd(-hw, hw) * 0.8, cz: front - f * rnd(0, 2.2), r: rnd(0.6, 2.4), kid, col: kid ? pick(KID) : pick(CLOTH), school: true });
      P({ mode: 'stand', cx: x + hw * 0.6, cz: front + f * 0.6, col: '#5d6b8a', school: true });     // bảo vệ / thầy cô
    } else if (t === 'market' || t === 'mall' || t === 'supermarket' || t === 'cinema' || sp.name && /Siêu thị|Chợ|Bến Thành|Vincom|Takashimaya|Saigon Centre/.test(sp.name)) {
      for (let i = 0; i < 10; i++) P({ mode: 'shuttle', ax: x + rnd(-hw, hw) * 0.5, az: door, bx: x + rnd(-hw, hw), bz: front + f * rnd(0, 1.2), col: pick(CLOTH), kid: i % 5 === 0, day: true });
    } else if (t === 'hospital') {
      for (let i = 0; i < 8; i++) P({ mode: 'shuttle', ax: x - 2 + rnd(-2, 2), az: door, bx: x + rnd(-hw, hw), bz: front + f * rnd(0, 1.2), col: i % 3 ? pick(CLOTH) : '#ffffff' });
      // bãi đỗ xe kế bên bệnh viện
      const px = x + hw - 1.5, lot = new THREE.Group();
      const pave = new THREE.Mesh(new THREE.BoxGeometry(7, 0.06, 12), new THREE.MeshStandardMaterial({ color: '#9a9aa6', roughness: 1 })); pave.position.set(px, 0.13, z); lot.add(pave);
      for (let k = 0; k < 5; k++) { const ln = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.02, 0.12), new THREE.MeshBasicMaterial({ color: '#ffffff' })); ln.position.set(px - 1.6, 0.17, z - 4.5 + k * 2.6); lot.add(ln); const ln2 = ln.clone(); ln2.position.x = px + 1.6; lot.add(ln2); }
      for (let k = 0; k < 4; k++) if (Math.random() < 0.8) inst(pick(CARS.slice(0, 4)), px + (k % 2 ? 1.6 : -1.6), 0.3, z - 3.2 + (k >> 1) * 5.2, 0, 3.6, lot);
      const sign = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 0.1), new THREE.MeshBasicMaterial({ color: '#2f6fd6' })); sign.position.set(px + 3.2, 2.2, z + 7); lot.add(sign);
      L.group.add(lot);
    } else if (t === 'office' || t === 'hotel') {
      for (let i = 0; i < 6; i++) P({ mode: 'shuttle', ax: x + rnd(-3, 3), az: door, bx: x + rnd(-hw, hw), bz: front + f * rnd(0, 1.2), col: pick(['#ffffff', '#cfe2f3', '#3f4656', '#b4a3e6']), office: true });
    } else if (t === 'cafe') {
      for (let i = 0; i < 5; i++) P({ mode: 'stand', cx: x + rnd(-hw, hw) * 0.7, cz: front - f * 0.5 + rnd(-0.5, 0.5), col: pick(CLOTH), day: true });
    } else if (t === 'rival') {
      // quán đối thủ đông khách theo uy tín: khách ngồi kín bàn, người ra vào cửa
      const rep = sp.rv ? sp.rv.rep : sp.br ? sp.br.rep : 60, seats = sp.seats || [];
      const n = Math.min(seats.length, Math.round(seats.length * Math.min(1, 0.25 + rep / 90)));
      [...seats].sort(() => Math.random() - 0.5).slice(0, n).forEach(q => P({ mode: 'seat', cx: q.x, cz: q.z, ry: q.ry, col: pick(CLOTH), kid: Math.random() < 0.12, day: true }));
      for (let i = 0; i < 4 + Math.round(rep / 15); i++) P({ mode: 'shuttle', ax: x + rnd(-2, 2), az: z + f * 5, bx: x + rnd(-hw, hw), bz: front + f * rnd(0.5, 2), col: pick(CLOTH), day: true });
    } else if (Math.random() < 0.35) {
      for (let i = 0; i < 2; i++) P({ mode: 'walk', cx: x, cz: front + f * 0.6, r: hw, col: pick(CLOTH), day: true });
    }
  }
  // cảnh sát giao thông đứng ở các giao lộ gần trung tâm
  const xs = CITY.roadsX.filter(x => Math.abs(x) < 130), zs = CITY.roadsZ.filter(z => Math.abs(z - 17) < 100 && z !== 17);
  let n = 0;
  for (const x of xs) for (const z of zs) if ((n++ % 3) === 0 && !inCB(x, z)) P({ mode: 'police', cx: x + 3.2, cz: z + 3.2, col: POLICE });
  // giang hồ tụ tập ở vài góc phố (buổi tối đông hơn)
  for (let k = 0; k < 6; k++) { const sp = pick(spots); for (let i = 0; i < 3; i++) P({ mode: 'stand', cx: sp.x + (sp.w || 20) / 2 - 1 + rnd(-0.8, 0.8), cz: sp.z + 9 + rnd(-0.6, 0.6), col: THUG, night: true }); }
  // tạo instanced mesh
  const N = L.ppl.length;
  const bodyG = new THREE.CapsuleGeometry(0.34, 0.75, 3, 8); bodyG.translate(0, 0.72, 0);
  const headG = new THREE.SphereGeometry(0.3, 10, 8); headG.translate(0, 1.55, 0);
  L.body = new THREE.InstancedMesh(bodyG, new THREE.MeshStandardMaterial({ roughness: 0.8 }), N);
  L.head = new THREE.InstancedMesh(headG, new THREE.MeshStandardMaterial({ roughness: 0.8 }), N);
  const c = new THREE.Color();
  L.ppl.forEach((p, i) => {
    L.body.setColorAt(i, c.set(p.col)); L.head.setColorAt(i, c.set(p.mode === 'police' ? '#ffffff' : pick(SKIN)));
    p.x = p.cx ?? p.bx; p.z = p.cz ?? p.bz; p.t = Math.random();
  });
  L.body.castShadow = true; L.body.frustumCulled = false; L.head.frustumCulled = false;
  L.group.add(L.body, L.head);
  stepCityLife(0, 12);
}
function addCar(axis, lane, dir, pos, i) {
  const g = new THREE.Group(); inst(CARS[i % CARS.length], 0, 0.3, 0, Math.PI / 2, 4.2, g);
  if (axis === 'x') { g.position.set(pos, 0, lane); g.rotation.y = dir > 0 ? 0 : Math.PI; }
  else { g.position.set(lane, 0, pos); g.rotation.y = dir > 0 ? -Math.PI / 2 : Math.PI / 2; }
  L.group.add(g); L.cars.push({ g, axis, dir, speed: rnd(7, 11), police: CARS[i % CARS.length] === 'car_police' });
}
export function stepCityLife(real, hour, far = true) {
  if (!L.group) return;
  L.body.visible = L.head.visible = far;   // nhìn gần khu quán thì ẩn người tí hon ở xa (đã có người thật)
  const rush = (hour > 6.8 && hour < 8.5) || (hour > 16.8 && hour < 18.6) || (hour > 11.2 && hour < 12.8);
  for (const c of L.cars) {
    const p = c.g.position, k = c.axis === 'x' ? 'x' : 'z';
    p[k] += c.dir * c.speed * (rush ? 0.6 : 1) * real;
    if (p[k] * c.dir > CITY_R) p[k] = -CITY_R * c.dir;
    c.g.visible = !inCB(p.x, p.z);
  }
  const night = hour < 6 || hour > 22, evening = hour > 18;
  const schoolOut = (hour > 9.5 && hour < 10.2) || (hour > 10.6 && hour < 11.3) || (hour > 16.3 && hour < 17.2) || (hour > 14.8 && hour < 15.2);   // ra chơi, tan học
  const schoolIn = hour > 6.5 && hour < 17.3;
  for (let i = 0; i < L.ppl.length; i++) {
    const p = L.ppl[i];
    let show = !night || p.mode === 'police' && hour > 6;
    if (p.night) show = evening || hour < 2;
    if (p.school) show = schoolIn && (p.mode !== 'play' || schoolOut || i % 3 === 0);
    if (p.mode === 'police') show = hour > 6 && hour < 21;
    if (p.office) show = !night && hour > 6.5 && hour < 20;
    let x = p.x, z = p.z, y = 0.12, ry = 0;
    if (show) {
      p.ph += real * p.sp;
      switch (p.mode) {
        case 'wander': { const a = p.ph * 0.35; x = p.cx + Math.cos(a) * p.r; z = p.cz + Math.sin(a * 1.3) * p.r * 0.6; ry = -a; break; }
        case 'play': { const a = p.ph * (schoolOut ? 1.6 : 0.4); x = p.cx + Math.cos(a) * p.r; z = p.cz + Math.sin(a) * p.r * 0.5; y += schoolOut ? Math.abs(Math.sin(p.ph * 6)) * 0.25 : 0; ry = -a; break; }
        case 'shuttle': { p.t += real * p.sp * 0.08 * (p.office && rush ? 2.2 : 1); const u = (Math.sin(p.t * 3.1416) + 1) / 2; x = p.ax + (p.bx - p.ax) * u; z = p.az + (p.bz - p.az) * u; ry = Math.cos(p.t * 3.1416) > 0 ? Math.atan2(p.bx - p.ax, p.bz - p.az) : Math.atan2(p.ax - p.bx, p.az - p.bz); break; }
        case 'walk': { const u = Math.sin(p.ph * 0.15); x = p.cx + u * p.r; z = p.cz; ry = Math.cos(p.ph * 0.15) > 0 ? Math.PI / 2 : -Math.PI / 2; break; }
        case 'police': { x = p.cx; z = p.cz; ry = Math.sin(p.ph * 0.5) * 1.2; y += 0; break; }
        case 'seat': { x = p.cx; z = p.cz; ry = p.ry; y = 0.05; break; }
        default: { x = p.cx; z = p.cz; ry = Math.sin(p.ph * 0.2 + i) * 0.8; y += Math.abs(Math.sin(p.ph * 2)) * 0.03; }
      }
    }
    const sc = show ? (p.kid ? 0.62 : 1) * (p.mode === 'seat' ? 0.8 : 1) : 0;
    _p.set(x, y, z); _q.setFromEuler(_e.set(0, ry, 0)); _s.set(sc, sc, sc);
    _m.compose(_p, _q, _s); L.body.setMatrixAt(i, _m); L.head.setMatrixAt(i, _m);
  }
  L.body.instanceMatrix.needsUpdate = true; L.head.instanceMatrix.needsUpdate = true;
}

function nearRiver(x, z) { const r = W.riverPts || []; for (let i = 1; i < r.length; i++) { const a = r[i - 1], b = r[i], vx = b.x - a.x, vz = b.z - a.z, l2 = vx * vx + vz * vz; let t = l2 ? ((x - a.x) * vx + (z - a.z) * vz) / l2 : 0; t = Math.max(0, Math.min(1, t)); if (Math.hypot(x - a.x - vx * t, z - a.z - vz * t) < 13) return true; } return false; }
function decorate() {
  const lamps = [], beds = [], lights = [];
  for (const z of CITY.roadsZ) for (let x = -CITY_R + 8; x < CITY_R - 8; x += 16) for (const s of [-1, 1]) { const px = x + (s > 0 ? 8 : 0), pz = z + s * 4.6; if (!inCB(px, pz) && !nearRiver(px, pz)) lamps.push([px, pz, s > 0 ? Math.PI : 0]); }
  for (const x of CITY.roadsX) for (let z = -CITY_R + 8; z < CITY_R - 8; z += 16) for (const s of [-1, 1]) { const px = x + s * 4.6, pz = z + (s > 0 ? 8 : 0); if (!inCB(px, pz) && !nearRiver(px, pz)) lamps.push([px, pz, s > 0 ? -Math.PI / 2 : Math.PI / 2]); }
  for (const x of CITY.roadsX) for (const z of CITY.roadsZ) {
    if (inCB(x, z) || nearRiver(x, z)) continue;
    for (const [dx, dz] of [[5.6, 5.6], [-5.6, -5.6], [5.6, -5.6], [-5.6, 5.6]]) beds.push([x + dx, z + dz]);
    if (Math.abs(x) < 140 && Math.abs(z - 17) < 120) lights.push([x + 4.8, z + 4.8]);
  }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  const mk = (geo, color, list, f, emissive) => {
    const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.6, emissive: emissive || '#000000' }), list.length);
    list.forEach((p, i) => { f(p, v, e); q.setFromEuler(e); m4.compose(v, q, one); im.setMatrixAt(i, m4); });
    im.frustumCulled = false; L.group.add(im); return im;
  };
  const pole = new THREE.CylinderGeometry(0.09, 0.12, 4.2, 6); pole.translate(0, 2.1, 0);
  const arm = new THREE.BoxGeometry(0.1, 0.1, 1.2); arm.translate(0, 4.1, 0.55);
  const head = new THREE.SphereGeometry(0.26, 8, 6); head.translate(0, 3.95, 1.1);
  mk(pole, '#f3ede4', lamps, (p, v, e) => { v.set(p[0], 0.1, p[1]); e.set(0, p[2], 0); });
  mk(arm, '#f3ede4', lamps, (p, v, e) => { v.set(p[0], 0.1, p[1]); e.set(0, p[2], 0); });
  mk(head, '#fff3c4', lamps, (p, v, e) => { v.set(p[0], 0.1, p[1]); e.set(0, p[2], 0); }, '#6b5a20');
  const bedG = new THREE.CylinderGeometry(0.9, 0.95, 0.4, 10); bedG.translate(0, 0.3, 0);
  const bush = new THREE.IcosahedronGeometry(0.75, 0); bush.translate(0, 0.85, 0);
  const flw = new THREE.IcosahedronGeometry(0.3, 0); flw.translate(0.35, 1.3, 0.2);
  mk(bedG, '#e9e3d6', beds, (p, v, e) => { v.set(p[0], 0.05, p[1]); e.set(0, 0, 0); });
  mk(bush, '#7cc36a', beds, (p, v, e) => { v.set(p[0], 0.05, p[1]); e.set(0, p[0] * 0.1, 0); });
  mk(flw, '#f39ab3', beds, (p, v, e) => { v.set(p[0], 0.05, p[1]); e.set(0, p[1] * 0.3, 0); });
  for (const [x, z] of lights.slice(0, 40)) inst('trafficlight_A', x, 0.1, z, Math.PI / 4, 2.2, L.group);
}
