// Bếp Âu – bộ đồ họa tự vẽ: bàn ghế theo chủ đề, cây low-poly, nhà phố, tòa nhà trắng, địa danh Sài Gòn
// Tất cả dựng bằng hình khối + texture vẽ bằng canvas (không dùng tài sản của game khác).
import * as THREE from 'three';

// ---------- vật liệu & texture dùng chung ----------
const MC = new Map();
export function M(color, rough = 0.85, extra) {
  const k = color + '|' + rough + (extra ? JSON.stringify(extra) : '');
  let m = MC.get(k); if (!m) { m = new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra }); MC.set(k, m); } return m;
}
export const MF = (color) => M(color, 0.9, { flatShading: true });
const TC = new Map();
export function T(key, w, h, draw, rep) {
  let t = TC.get(key);
  if (!t) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.wrapS = t.wrapT = THREE.RepeatWrapping; TC.set(key, t);
  }
  if (rep) { t = t.clone(); t.needsUpdate = true; t.repeat.set(rep[0], rep[1]); }
  return t;
}
const TM = new Map();
export function MT(key, w, h, draw, rough = 0.85) { let m = TM.get(key); if (!m) { m = new THREE.MeshStandardMaterial({ map: T(key, w, h, draw), roughness: rough }); TM.set(key, m); } return m; }

function add(p, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const o = new THREE.Mesh(geo, typeof m === 'string' ? M(m) : m);
  o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; o.receiveShadow = true; p.add(o); return o;
}
export function gable(p, w, h, d, m, x, y, z, ry = 0) {
  const sh = new THREE.Shape(); sh.moveTo(-d / 2, 0); sh.lineTo(d / 2, 0); sh.lineTo(0, h); sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false }); geo.translate(0, 0, -w / 2); geo.rotateY(Math.PI / 2);
  return add(p, geo, typeof m === 'string' ? MF(m) : m, x, y, z, 0, ry, 0);
}
export const bx = (p, w, h, d, m, x, y, z, ry = 0) => add(p, new THREE.BoxGeometry(w, h, d), m, x, y, z, 0, ry);
export const cy = (p, rt, rb, h, m, x, y, z, seg = 16) => add(p, new THREE.CylinderGeometry(rt, rb, h, seg), m, x, y, z);
export const sp = (p, r, m, x, y, z, seg = 7) => add(p, new THREE.SphereGeometry(r, seg, Math.max(6, seg * 0.7 | 0)), m, x, y, z);

// ---------- texture chủ đề ----------
const polka = (bg, dot) => (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = dot; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.beginPath(); g.arc(x * 32 + (y % 2) * 16 + 8, y * 32 + 12, 7, 0, 7); g.fill(); } };
const stripes = (a, b, n = 8, vertical = true) => (g, w, h) => { for (let i = 0; i < n * 2; i++) { g.fillStyle = i % 2 ? b : a; if (vertical) g.fillRect(i * w / (n * 2), 0, w / (n * 2) + 1, h); else g.fillRect(0, i * h / (n * 2), w, h / (n * 2) + 1); } };
function floral(g, w, h) {
  g.fillStyle = '#eef6fb'; g.fillRect(0, 0, w, h);
  const cs = ['#f39aa8', '#c58fd6', '#ffffff', '#f6c86c', '#e86d8f'];
  for (let i = 0; i < 46; i++) {
    const x = (i * 97) % w, y = (i * 53 + (i % 3) * 30) % h, c = cs[i % cs.length];
    g.fillStyle = '#8fcf9f'; g.beginPath(); g.ellipse(x + 9, y + 6, 7, 3, 0.6, 0, 7); g.fill();
    g.fillStyle = c; for (let k = 0; k < 5; k++) { const a = k * 1.256; g.beginPath(); g.arc(x + Math.cos(a) * 5, y + Math.sin(a) * 5, 4.2, 0, 7); g.fill(); }
    g.fillStyle = '#f6dc5c'; g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill();
  }
}
function lace(g, w, h) {
  g.fillStyle = '#fbf8f3'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e3dcd2'; g.lineWidth = 2;
  for (let r = 18; r < w / 2; r += 18) { g.beginPath(); g.arc(w / 2, h / 2, r, 0, 7); g.stroke(); }
  for (let a = 0; a < 24; a++) { const an = a / 24 * Math.PI * 2; for (let r = 30; r < w / 2; r += 36) { g.beginPath(); g.arc(w / 2 + Math.cos(an) * r, h / 2 + Math.sin(an) * r, 6, 0, 7); g.stroke(); } }
}
function marble(g, w, h) {
  g.fillStyle = '#f7c3c9'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(255,255,255,${0.25 + Math.random() * 0.35})`; g.lineWidth = 1 + Math.random() * 3; g.beginPath(); let x = Math.random() * w, y = 0; g.moveTo(x, y); while (y < h) { x += (Math.random() - 0.5) * 40; y += 20; g.lineTo(x, y); } g.stroke(); }
  g.strokeStyle = '#e2a2ad'; g.lineWidth = 10; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 6, 0, 7); g.stroke();
}
function daisyTop(g, w, h) {
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
  for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; g.fillStyle = k % 2 ? '#ffffff' : '#fbfbf3'; g.strokeStyle = '#e7e3d6'; g.lineWidth = 3; g.beginPath(); g.ellipse(w / 2 + Math.cos(a) * w * 0.3, h / 2 + Math.sin(a) * h * 0.3, w * 0.17, w * 0.07, a, 0, 7); g.fill(); g.stroke(); }
  g.fillStyle = '#f6c443'; g.beginPath(); g.arc(w / 2, h / 2, w * 0.17, 0, 7); g.fill();
  g.fillStyle = '#e7a92f'; for (let i = 0; i < 40; i++) { const a = i * 2.4, r = Math.sqrt(i) * w * 0.022; g.beginPath(); g.arc(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r, 3, 0, 7); g.fill(); }
}
function orangeTop(g, w, h) {
  g.fillStyle = '#f39a3a'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff3dc'; g.beginPath(); g.arc(w / 2, h / 2, w * 0.45, 0, 7); g.fill();
  g.fillStyle = '#f7b24e'; for (let k = 0; k < 10; k++) { const a0 = k / 10 * Math.PI * 2 + 0.04, a1 = (k + 1) / 10 * Math.PI * 2 - 0.04; g.beginPath(); g.moveTo(w / 2, h / 2); g.arc(w / 2, h / 2, w * 0.41, a0, a1); g.closePath(); g.fill(); }
}
function pineSkin(g, w, h) {
  g.fillStyle = '#f2c23a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c98f22'; g.lineWidth = 4;
  for (let i = -h; i < w + h; i += 28) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke(); g.beginPath(); g.moveTo(i + h, 0); g.lineTo(i, h); g.stroke(); }
  g.fillStyle = '#a8701a'; for (let y = 14; y < h; y += 28) for (let x = 0; x < w; x += 28) { g.beginPath(); g.arc(x + ((y / 28 | 0) % 2) * 14, y, 3, 0, 7); g.fill(); }
}
const TEX = {
  dot: ['tx-dot', 256, 256, polka('#ffffff', '#e2403f')], dotpink: ['tx-dotp', 256, 256, polka('#fde3ea', '#ffffff')],
  floral: ['tx-floral', 256, 256, floral], lace: ['tx-lace', 256, 256, lace], marble: ['tx-marble', 256, 256, marble],
  daisy: ['tx-daisy', 256, 256, daisyTop], orange: ['tx-orange', 256, 256, orangeTop], pine: ['tx-pine', 256, 256, pineSkin],
  beach: ['tx-beach', 256, 64, stripes('#ffffff', '#5aa9e6', 6)], candy: ['tx-candy', 256, 64, stripes('#ffffff', '#f08c9c', 6)],
};
export const tm = (k, rough = 0.85) => MT(...TEX[k], rough);

// ---------- ghế (gốc ở tâm mặt ngồi, lưng ghế phía -z, mặt ngồi cao ~0,42) ----------
export const CHAIR_STYLES = ['cream', 'pink', 'white', 'stool', 'orange', 'beach', 'magenta', 'dot', 'wood', 'modern', 'velvet'];
export function makeChair(style) {
  const g = new THREE.Group();
  const legs = (c, r = 0.025, inset = 0.2, h = 0.38) => { for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) cy(g, r, r * 0.8, h, c, x * inset, h / 2, z * inset, 6); };
  if (style === 'cream' || style === 'wood') {
    const body = style === 'wood' ? '#c98f5e' : '#fbf3e1', leg = style === 'wood' ? '#9a6a45' : '#7a5a44';
    legs(leg); bx(g, 0.5, 0.09, 0.48, body, 0, 0.42, 0);
    bx(g, 0.48, 0.06, 0.44, style === 'wood' ? '#f4a7a1' : '#fffaf0', 0, 0.48, 0.01);
    bx(g, 0.5, 0.62, 0.08, body, 0, 0.78, -0.22);
    const top = cy(g, 0.25, 0.25, 0.08, body, 0, 1.09, -0.22, 14); top.rotation.x = Math.PI / 2; top.scale.set(1, 1, 0.5);
    if (style === 'wood') for (const x of [-0.12, 0, 0.12]) bx(g, 0.05, 0.4, 0.09, '#b07a4c', x, 0.72, -0.215);
  } else if (style === 'pink' || style === 'magenta') {
    const c = style === 'pink' ? '#f59ab4' : '#d94c9a', c2 = style === 'pink' ? '#fbc2d2' : '#ef82bd';
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const l = cy(g, 0.028, 0.02, 0.42, c, x * 0.19, 0.2, z * 0.19, 6); l.rotation.z = x * 0.12; }
    const seat = cy(g, 0.27, 0.25, 0.1, c, 0, 0.42, 0, 18); seat.scale.z = 0.95;
    cy(g, 0.25, 0.25, 0.05, c2, 0, 0.49, 0.01, 18);
    const back = add(g, new THREE.CylinderGeometry(0.27, 0.27, 0.07, 18, 1, false, -Math.PI / 2, Math.PI), M(c), 0, 0.86, -0.18, Math.PI / 2, 0, 0); back.scale.set(1, 1, 1.25);
    const pad = add(g, new THREE.CylinderGeometry(0.2, 0.2, 0.08, 16, 1, false, -Math.PI / 2, Math.PI), M(c2), 0, 0.84, -0.15, Math.PI / 2, 0, 0); pad.scale.set(1, 1, 1.2);
    for (const x of [-0.24, 0.24]) bx(g, 0.05, 0.45, 0.05, c, x, 0.66, -0.19);
  } else if (style === 'white') {
    legs('#ffffff', 0.022); bx(g, 0.48, 0.06, 0.46, '#ffffff', 0, 0.42, 0); bx(g, 0.44, 0.04, 0.42, '#bfe3c8', 0, 0.465, 0.01);
    for (const x of [-0.21, -0.07, 0.07, 0.21]) bx(g, 0.035, 0.5, 0.035, '#ffffff', x, 0.7, -0.21);
    const arc = add(g, new THREE.TorusGeometry(0.23, 0.025, 6, 16, Math.PI), M('#ffffff'), 0, 0.93, -0.21); arc.scale.y = 0.6;
    bx(g, 0.48, 0.04, 0.04, '#ffffff', 0, 0.62, -0.21);
  } else if (style === 'stool') {
    cy(g, 0.06, 0.1, 0.38, '#9bd38a', 0, 0.19, 0, 10);
    cy(g, 0.26, 0.24, 0.1, '#ffffff', 0, 0.42, 0, 18); cy(g, 0.2, 0.2, 0.03, '#f6c443', 0, 0.48, 0, 16);
    for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; const pe = sp(g, 0.08, '#ffffff', Math.cos(a) * 0.24, 0.43, Math.sin(a) * 0.24, 8); pe.scale.set(1, 0.4, 1); }
  } else if (style === 'orange') {
    cy(g, 0.05, 0.08, 0.36, '#ffffff', 0, 0.18, 0, 8);
    const s = cy(g, 0.27, 0.27, 0.12, '#f39a3a', 0, 0.42, 0, 20);
    const top = add(g, new THREE.CircleGeometry(0.265, 20), tm('orange'), 0, 0.481, 0, -Math.PI / 2); top.castShadow = false;
  } else if (style === 'beach') {
    for (const s of [-1, 1]) { bx(g, 0.04, 0.04, 0.7, '#c98f5e', s * 0.25, 0.3, 0.02).rotation.x = -0.45; bx(g, 0.04, 0.8, 0.04, '#c98f5e', s * 0.25, 0.5, -0.22).rotation.x = -0.35; }
    const seat = bx(g, 0.48, 0.03, 0.5, tm('beach'), 0, 0.42, 0.02); seat.rotation.x = -0.12;
    const back = bx(g, 0.48, 0.6, 0.03, tm('beach'), 0, 0.72, -0.22); back.rotation.x = -0.3;
  } else if (style === 'modern') {
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const l = cy(g, 0.018, 0.018, 0.42, '#2f3238', x * 0.2, 0.21, z * 0.2, 6); l.rotation.x = z * 0.08; l.rotation.z = -x * 0.08; }
    const seat = bx(g, 0.48, 0.06, 0.46, '#ffffff', 0, 0.44, 0); bx(g, 0.44, 0.03, 0.42, '#e8eaee', 0, 0.48, 0.01);
    const back = add(g, new THREE.CylinderGeometry(0.26, 0.26, 0.42, 18, 1, true, -Math.PI / 2, Math.PI), M('#ffffff'), 0, 0.72, 0.02); back.material = back.material.clone(); back.material.side = THREE.DoubleSide; back.rotation.y = Math.PI;
    for (const x of [-0.2, 0.2]) cy(g, 0.014, 0.014, 0.3, '#2f3238', x, 0.62, -0.2, 6);
  } else if (style === 'velvet') {
    legs('#5a3a2a', 0.03, 0.19, 0.4);
    for (const [x, z] of [[-1, 1], [1, 1]]) sp(g, 0.04, '#e2c26a', x * 0.19, 0.03, z * 0.19, 6);
    const seat = bx(g, 0.52, 0.12, 0.5, '#8f3446', 0, 0.45, 0); bx(g, 0.54, 0.04, 0.52, '#6e2a37', 0, 0.39, 0);
    bx(g, 0.5, 0.66, 0.1, '#5a3a2a', 0, 0.82, -0.22); bx(g, 0.4, 0.5, 0.06, '#8f3446', 0, 0.82, -0.17);
    const crest = cy(g, 0.24, 0.24, 0.1, '#5a3a2a', 0, 1.14, -0.22, 14); crest.rotation.x = Math.PI / 2; crest.scale.set(1, 1, 0.45);
    for (let k = -1; k <= 1; k++) sp(g, 0.025, '#e2c26a', k * 0.12, 0.95, -0.14, 6);
  } else if (style === 'dot') {
    legs('#ffffff', 0.024); bx(g, 0.5, 0.07, 0.48, '#ffffff', 0, 0.42, 0); bx(g, 0.46, 0.07, 0.44, tm('dot'), 0, 0.48, 0.01);
    bx(g, 0.5, 0.55, 0.06, '#ffffff', 0, 0.75, -0.22); bx(g, 0.42, 0.42, 0.03, tm('dot'), 0, 0.76, -0.185);
    for (const s of [-1, 1]) { const b = sp(g, 0.07, '#e2403f', s * 0.08, 1.05, -0.2, 8); b.scale.set(1, 0.7, 0.4); } sp(g, 0.04, '#c22f2f', 0, 1.05, -0.19, 6);
  }
  return g;
}

// ---------- bàn (gốc ở tâm, mặt bàn cao 0,62) ----------
// shape: 'round' (2 ghế hai bên) | 'square' (4 ghế)
export function makeTable(theme, shape) {
  const g = new THREE.Group(), Y = 0.62, round = shape === 'round';
  const top = (m, r = 0.68, h = 0.05) => round ? cy(g, r, r, h, m, 0, Y - h / 2, 0, 28) : bx(g, r * 1.6, h, r * 1.6, m, 0, Y - h / 2, 0);
  const pedestal = (c, base = '#4a3a33') => { cy(g, 0.06, 0.07, Y - 0.06, c, 0, (Y - 0.06) / 2, 0, 10); cy(g, 0.3, 0.34, 0.05, base, 0, 0.025, 0, 18); };
  const clothRound = (mTop, mSkirt, r = 0.72, drop = 0.3) => {
    const t = cy(g, r, r, 0.03, mTop, 0, Y + 0.005, 0, 30);
    const sk = add(g, new THREE.CylinderGeometry(r, r + 0.06, drop, 30, 1, true), mSkirt, 0, Y - drop / 2, 0); sk.material = sk.material.clone(); sk.material.side = THREE.DoubleSide;
    return t;
  };
  const clothSquare = (mTop, mSkirt, s = 1.16, drop = 0.3) => {
    bx(g, s, 0.03, s, mTop, 0, Y + 0.005, 0);
    for (const [x, z, w, d] of [[0, s / 2, s, 0.02], [0, -s / 2, s, 0.02], [s / 2, 0, 0.02, s], [-s / 2, 0, 0.02, s]]) bx(g, w, drop, d, mSkirt, x, Y - drop / 2, z);
  };
  const squareLegs = (c, inset = 0.46) => { for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) bx(g, 0.07, Y - 0.04, 0.07, c, x * inset, (Y - 0.04) / 2, z * inset); };
  switch (theme) {
    case 'cream': pedestal('#5a4038', '#4a3a33'); top('#fffaf0'); cy(g, 0.69, 0.69, 0.02, '#efe6d6', 0, Y - 0.06, 0, 28); break;
    case 'wood': squareLegs('#9a6a45'); top('#d9a877', 0.68, 0.06); bx(g, 0.3, 0.012, 1.1, '#e7a08e', 0, Y + 0.006, 0); break;
    case 'dot': squareLegs('#ffffff'); clothSquare(tm('dot'), tm('dot'));
      for (let i = 0; i < 4; i++) for (let k = -4; k <= 4; k++) { const a = i * Math.PI / 2, d = 0.6, t = k * 0.13; sp(g, 0.035, '#e2403f', Math.cos(a) * d - Math.sin(a) * t, Y - 0.3, Math.sin(a) * d + Math.cos(a) * t, 6); }
      break;
    case 'daisy': {
      cy(g, 0.07, 0.09, Y - 0.05, '#7fc293', 0, (Y - 0.05) / 2, 0, 10); for (const s of [-1, 1]) { const lf = sp(g, 0.14, '#8fd16a', s * 0.12, 0.25, 0, 8); lf.scale.set(1.4, 0.3, 0.7); lf.rotation.z = s * 0.5; }
      const t = cy(g, 0.68, 0.68, 0.06, '#ffffff', 0, Y - 0.03, 0, 28); add(g, new THREE.CircleGeometry(0.68, 28), tm('daisy'), 0, Y + 0.001, 0, -Math.PI / 2).castShadow = false;
      for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; const p = sp(g, 0.18, '#ffffff', Math.cos(a) * 0.68, Y - 0.03, Math.sin(a) * 0.68, 8); p.scale.set(1, 0.25, 0.6); p.rotation.y = -a; }
      break; }
    case 'pine': {
      const body = sp(g, 0.32, tm('pine'), 0, 0.3, 0, 14); body.scale.set(1, 1.05, 1);
      for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2; const lf = add(g, new THREE.ConeGeometry(0.06, 0.3, 5), MF('#5fae55'), Math.cos(a) * 0.08, 0.68, Math.sin(a) * 0.08); lf.rotation.set(Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4); }
      cy(g, 0.06, 0.06, 0.1, '#ffffff', 0, Y - 0.07, 0, 8);
      cy(g, 0.66, 0.66, 0.06, '#f39a3a', 0, Y - 0.03, 0, 28); add(g, new THREE.CircleGeometry(0.64, 28), tm('orange'), 0, Y + 0.001, 0, -Math.PI / 2).castShadow = false;
      break; }
    case 'rose': {
      cy(g, 0.05, 0.05, Y - 0.06, '#ffffff', 0, (Y - 0.06) / 2, 0, 10); for (let k = 0; k < 3; k++) { const a = k * 2.094; const l = bx(g, 0.05, 0.05, 0.36, '#ffffff', Math.cos(a) * 0.17, 0.05, Math.sin(a) * 0.17); l.rotation.y = -a + Math.PI / 2; }
      sp(g, 0.09, '#ffffff', 0, 0.3, 0, 10);
      cy(g, 0.68, 0.68, 0.05, '#f7c3c9', 0, Y - 0.025, 0, 28); add(g, new THREE.CircleGeometry(0.66, 28), tm('marble', 0.35), 0, Y + 0.001, 0, -Math.PI / 2).castShadow = false;
      add(g, new THREE.TorusGeometry(0.68, 0.025, 6, 32), M('#e2c26a', 0.35, { metalness: 0.5 }), 0, Y - 0.02, 0, Math.PI / 2);
      break; }
    case 'lace': pedestal('#ffffff', '#e9e1d6'); top('#ffffff'); clothRound(tm('lace'), tm('lace'), 0.74, 0.4);
      for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; const s = sp(g, 0.05, '#fbf8f3', Math.cos(a) * 0.79, Y - 0.4, Math.sin(a) * 0.79, 6); s.scale.y = 0.6; }
      break;
    case 'beach': pedestal('#ffffff', '#5aa9e6'); top('#ffffff'); clothRound(M('#ffffff'), tm('beach'), 0.72, 0.22); break;
    case 'flora': for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const l = cy(g, 0.035, 0.025, Y - 0.04, M('#e2c26a', 0.35, { metalness: 0.5 }), x * 0.46, (Y - 0.04) / 2, z * 0.46, 8); }
      clothSquare(tm('floral'), tm('floral'), 1.18, 0.22); break;
    case 'modern': if (round) { cy(g, 0.035, 0.035, Y - 0.04, '#2f3238', 0, (Y - 0.04) / 2, 0, 10); cy(g, 0.3, 0.32, 0.03, '#2f3238', 0, 0.015, 0, 20); }
      else for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) cy(g, 0.03, 0.03, Y - 0.04, '#2f3238', x * 0.48, (Y - 0.04) / 2, z * 0.48, 8);
      top('#ffffff', round ? 0.66 : 0.66, 0.045); if (round) cy(g, 0.67, 0.67, 0.012, '#c9ced3', 0, Y - 0.05, 0, 28);
      { const v = cy(g, 0.05, 0.04, 0.16, '#9fd3c7', 0.15, Y + 0.08, -0.1, 10); sp(g, 0.06, '#f6c443', 0.15, Y + 0.2, -0.1, 8); }
      break;
    case 'classic': if (round) pedestal('#5a3a2a', '#3e2a20'); else squareLegs('#5a3a2a', 0.46);
      if (round) clothRound(M('#fbf8f3'), M('#fbf8f3'), 0.74, 0.36); else clothSquare(M('#fbf8f3'), M('#fbf8f3'), 1.2, 0.3);
      if (round) add(g, new THREE.TorusGeometry(0.75, 0.02, 6, 32), M('#e2c26a', 0.35, { metalness: 0.5 }), 0, Y - 0.3, 0, Math.PI / 2);
      else bx(g, 1.22, 0.03, 0.36, '#8f3446', 0, Y + 0.02, 0);
      { cy(g, 0.06, 0.08, 0.04, '#e2c26a', -0.12, Y + 0.04, 0.12, 10); cy(g, 0.018, 0.018, 0.22, '#e2c26a', -0.12, Y + 0.16, 0.12, 6); cy(g, 0.022, 0.022, 0.12, '#fffaf0', -0.12, Y + 0.32, 0.12, 8); sp(g, 0.025, '#ffc35a', -0.12, Y + 0.4, 0.12, 6); }
      break;
    case 'woodr': pedestal('#7a5236', '#5a3a2a'); top('#d9a877', 0.66, 0.07); cy(g, 0.5, 0.5, 0.01, '#c99566', 0, Y + 0.004, 0, 24); break;
    default: pedestal('#5a4038'); top('#fffaf0');
  }
  return g;
}
// thảm cỏ nhỏ dưới bộ bàn hoa cúc / trái dứa (giống góc vườn trong quán)
export function grassMat(w, d) {
  const g = new THREE.Group();
  bx(g, w, 0.04, d, '#8fd16a', 0, 0.02, 0).castShadow = false;
  bx(g, w + 0.1, 0.03, d + 0.1, '#ffffff', 0, 0.012, 0).castShadow = false;
  for (let i = 0; i < 18; i++) { const x = ((i * 37) % 100 / 100 - 0.5) * (w - 0.3), z = ((i * 61) % 100 / 100 - 0.5) * (d - 0.3); const f = sp(g, 0.05, ['#ffffff', '#f6dc5c', '#f39aa8'][i % 3], x, 0.06, z, 6); f.scale.y = 0.5; }
  return g;
}

// ---------- cây low-poly (mặt cắt góc cạnh như ảnh mẫu thành phố) ----------
export function lowTree(kind = 'round', seed = 1, s = 1) {
  const g = new THREE.Group();
  let rs = (seed * 9301 + 49297) % 233280 || 7; const rnd = () => (rs = (rs * 9301 + 49297) % 233280) / 233280;
  const greens = kind === 'blossom' ? ['#f7b7c8', '#f39ab3', '#fbd0dc'] : ['#7cc36a', '#93d27a', '#69b35a', '#a5dc86'];
  const trunk = MF('#9a6f50');
  if (kind === 'pine') {
    add(g, new THREE.CylinderGeometry(0.12, 0.18, 1.2, 6), trunk, 0, 0.6, 0);
    for (let i = 0; i < 3; i++) add(g, new THREE.ConeGeometry(1.25 - i * 0.3, 1.5, 7), MF(['#5fae6a', '#6fbf75', '#82cc84'][i]), 0, 1.4 + i * 0.85, 0, 0, rnd() * 3, 0);
  } else if (kind === 'palm') {
    const segs = 6; for (let i = 0; i < segs; i++) { const t = add(g, new THREE.CylinderGeometry(0.13, 0.16, 0.65, 6), trunk, Math.sin(i * 0.3) * 0.2, 0.33 + i * 0.6, 0); t.rotation.z = -0.06; }
    for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2; const lf = add(g, new THREE.BoxGeometry(1.6, 0.05, 0.42), MF(greens[k % 3]), Math.cos(a) * 0.7 + 0.3, 3.7, Math.sin(a) * 0.7); lf.rotation.set(0, -a, -0.45); }
  } else {
    const h = 1.5 + rnd() * 0.4;
    add(g, new THREE.CylinderGeometry(0.12, 0.2, h, 6), trunk, 0, h / 2, 0);
    for (const sd of [-1, 1]) { const b = add(g, new THREE.CylinderGeometry(0.05, 0.08, 0.8, 5), trunk, sd * 0.25, h - 0.1, 0); b.rotation.z = -sd * 0.7; }
    const n = 4 + (rnd() * 2 | 0);
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 + rnd(), r = i === 0 ? 0 : 0.55 + rnd() * 0.2;
      const c = add(g, new THREE.IcosahedronGeometry(i === 0 ? 0.95 : 0.65 + rnd() * 0.2, 0), MF(greens[i % greens.length]), Math.cos(a) * r, h + 0.75 + (i === 0 ? 0.35 : rnd() * 0.3), Math.sin(a) * r);
      c.rotation.set(rnd() * 3, rnd() * 3, 0);
    }
    if (kind === 'blossom') for (let i = 0; i < 10; i++) { const a = i * 2.39; sp(g, 0.09, '#ffffff', Math.cos(a) * 0.9, h + 0.6 + (i % 4) * 0.25, Math.sin(a) * 0.9, 5); }
  }
  g.scale.setScalar(s); return g;
}
export function bush(p, x, z, c = '#7cc36a', s = 1) { const b = add(p, new THREE.IcosahedronGeometry(0.45 * s, 0), MF(c), x, 0.35 * s, z); b.scale.y = 0.75; return b; }

// ---------- chi tiết phố ----------
export function produceStand(p, x, z, ry = 0) {
  const g = new THREE.Group();
  const fr = [['#e0564a', '#f19a3a', '#f6dc5c'], ['#8fd16a', '#e0564a', '#c58fd6'], ['#f6dc5c', '#f19a3a', '#7cc36a']];
  for (let i = 0; i < 3; i++) {
    const c = bx(g, 0.9, 0.45, 0.6, '#c98f5e', (i - 1) * 0.95, 0.5 - (i % 2) * 0.1, 0); c.rotation.x = -0.25;
    for (let k = 0; k < 6; k++) sp(g, 0.12, fr[i][k % 3], (i - 1) * 0.95 + (k % 3 - 1) * 0.25, 0.78 - (i % 2) * 0.1, (k < 3 ? -0.12 : 0.1), 5);
  }
  for (const s of [-1, 1]) bx(g, 0.06, 0.5, 0.06, '#9a6a45', s * 1.4, 0.25, 0.2);
  g.position.set(x, 0, z); g.rotation.y = ry; p.add(g); return g;
}
export function flowerBucket(p, x, z) {
  const g = new THREE.Group(); const cs = ['#f39ab3', '#ffffff', '#f6dc5c', '#c58fd6'];
  for (let i = 0; i < 3; i++) { cy(g, 0.18, 0.14, 0.35, i % 2 ? '#7fb6d9' : '#f3b5cf', i * 0.4, 0.18, 0, 10); for (let k = 0; k < 5; k++) sp(g, 0.08, cs[(i + k) % 4], i * 0.4 + (k % 3 - 1) * 0.08, 0.45 + (k % 2) * 0.08, (k - 2) * 0.04, 4); }
  g.position.set(x, 0, z); p.add(g); return g;
}
export function mailbox(p, x, z, ry = 0) { const g = new THREE.Group(); bx(g, 0.5, 0.7, 0.4, '#3d7fc9', 0, 0.75, 0); cy(g, 0.25, 0.25, 0.4, '#3d7fc9', 0, 1.1, 0, 12).rotation.x = Math.PI / 2; bx(g, 0.08, 0.4, 0.08, '#2c5f99', 0, 0.2, 0); bx(g, 0.3, 0.05, 0.02, '#ffffff', 0, 0.85, 0.21); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g); return g; }
export function streetLamp(p, x, z, ry = 0) {
  const g = new THREE.Group(); cy(g, 0.09, 0.13, 4.2, '#5d6470', 0, 2.1, 0, 8); cy(g, 0.22, 0.26, 0.3, '#5d6470', 0, 0.15, 0, 8);
  for (const s of [-1, 1]) { const arm = bx(g, 0.9, 0.06, 0.06, '#5d6470', s * 0.42, 4.0, 0); const lt = sp(g, 0.2, M('#fff4d6', 0.4, { emissive: '#ffe7a8', emissiveIntensity: 0.4 }), s * 0.85, 3.85, 0, 8); lt.scale.y = 1.2; cy(g, 0.17, 0.12, 0.12, '#5d6470', s * 0.85, 4.05, 0, 8); }
  sp(g, 0.12, '#5d6470', 0, 4.3, 0, 8); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g); return g;
}

// ---------- nhà phố Việt Nam (mặt tiền hướng +z, nền 12x12) ----------
const HOUSE_COLS = ['#f7d6d0', '#fbe7b5', '#cfe8f0', '#d8ecd0', '#f3d1e3', '#fff1de', '#e4dcf5', '#ffd9b8'];
const AWN = [['#e2403f', '#ffffff'], ['#3fb6a8', '#ffffff'], ['#f08c9c', '#ffffff'], ['#5aa9e6', '#ffffff'], ['#f3a93a', '#ffffff']];
export function awning(p, w, x, y, z, cols, ry = 0, lite = false) {
  const tex = MT('awn-' + cols[0], 256, 32, stripes(cols[0], cols[1], 8));
  const a = add(p, new THREE.BoxGeometry(w, 0.08, 1.4), tex, x, y, z, 0.45, ry, 0);
  const n = lite ? 0 : Math.round(w / 0.5); for (let i = 0; i < n; i++) { const sc = add(p, new THREE.CylinderGeometry(0.16, 0.16, 0.05, 5, 1, false, 0, Math.PI), M(i % 2 ? cols[1] : cols[0]), x - w / 2 + 0.25 + i * 0.5, y - 0.33, z + 0.62, Math.PI / 2, 0, 0); sc.castShadow = false; }
  return a;
}
export function windowSet(p, x, y, z, w, h, face = 1, arched = false, ry = 0) {
  const q = new THREE.Group(); q.position.set(x, y, z); q.rotation.y = ry; p.add(q);
  bx(q, w + 0.24, h + 0.24, 0.1, '#ffffff', 0, 0, 0);
  bx(q, w, h, 0.12, '#6f97b8', 0, 0, 0.02);
  bx(q, 0.06, h, 0.14, '#ffffff', 0, 0, 0.03);
  if (arched) { const a = add(q, new THREE.CylinderGeometry(w / 2 + 0.12, w / 2 + 0.12, 0.1, 14, 1, false, -Math.PI / 2, Math.PI), M('#ffffff'), 0, h / 2, 0, Math.PI / 2, 0, 0); a.scale.z = 0.6; }
  return q;
}
export function shophouse(opt = {}) {
  const g = new THREE.Group(), seed = opt.seed || 1;
  let rs = seed * 7 + 3; const rnd = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
  const floors = opt.floors || 3 + (rnd() * 2 | 0), W = opt.w || 11, D = opt.d || 11, FH = 3.1, col = opt.color || HOUSE_COLS[(rnd() * HOUSE_COLS.length) | 0];
  const H = floors * FH;
  bx(g, W, H, D, col, 0, H / 2, 0);
  for (let f = 1; f <= floors; f++) bx(g, W + 0.12, 0.18, D + 0.12, '#ffffff', 0, f * FH, 0);
  // tầng trệt: mặt tiền cửa hàng
  bx(g, W - 1.2, 2.4, 0.12, '#59606e', 0, 1.25, D / 2 + 0.01);
  bx(g, W - 1.5, 2.1, 0.12, '#a9cfe3', 0, 1.25, D / 2 + 0.04);
  for (let k = -2; k <= 2; k++) bx(g, 0.08, 2.1, 0.16, '#ffffff', k * (W - 1.5) / 5, 1.25, D / 2 + 0.05);
  awning(g, W - 0.8, 0, 2.85, D / 2 + 0.75, opt.awn || AWN[(rnd() * AWN.length) | 0], 0, opt.lite);
  // các tầng trên: cửa sổ + ban công hoa
  for (let f = 1; f < floors; f++) {
    const y = f * FH + 1.45, arched = f === floors - 1 && rnd() < 0.5;
    for (const x of [-W / 3, 0, W / 3]) windowSet(g, x, y, D / 2 + 0.03, 1.4, 1.7, 1, arched);
    if (rnd() < 0.75) {
      bx(g, W - 1.0, 0.14, 1.1, '#ffffff', 0, f * FH + 0.25, D / 2 + 0.55);
      for (let x = -W / 2 + 0.7; x <= W / 2 - 0.6; x += 1.6) bx(g, 0.07, 0.7, 0.07, '#ffffff', x, f * FH + 0.65, D / 2 + 1.05);
      bx(g, W - 1.0, 0.05, 0.05, '#ffffff', 0, f * FH + 0.55, D / 2 + 1.05);
      bx(g, W - 1.0, 0.06, 0.08, '#ffffff', 0, f * FH + 1.0, D / 2 + 1.05);
      // bồn hoa, cây leo
      bx(g, W - 1.4, 0.3, 0.32, '#c98f5e', 0, f * FH + 1.15, D / 2 + 1.12);
      for (let x = -W / 2 + 1.0; x < W / 2 - 0.8; x += 0.9) { bush(g, x, D / 2 + 1.12, ['#7cc36a', '#93d27a'][(x * 2 | 0) & 1], 0.6).position.y = f * FH + 1.4; if (!opt.lite && rnd() < 0.6) sp(g, 0.11, ['#f39ab3', '#ffffff', '#f6dc5c', '#e2403f'][(rnd() * 4) | 0], x + 0.1, f * FH + 1.62, D / 2 + 1.2, 4); }
    }
    if (f === floors - 1) for (const sd of [-1, 1]) windowSet(g, sd * (W / 2 + 0.02), y, 0, 1.2, 1.5, 1, false, sd * Math.PI / 2);
  }
  // mái: lan can + bồn nước inox (rất Sài Gòn) + cục nóng máy lạnh
  for (const [x, z, w, d] of [[0, D / 2, W, 0.25], [0, -D / 2, W, 0.25], [W / 2, 0, 0.25, D], [-W / 2, 0, 0.25, D]]) bx(g, w, 0.6, d, '#ffffff', x, H + 0.3, z);
  const tank = cy(g, 0.55, 0.55, 1.5, M('#d9dde2', 0.3, { metalness: 0.6 }), -W / 4, H + 1.2, -D / 4, 14); tank.rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) bx(g, 0.1, 0.5, 0.8, '#9aa3ad', -W / 4 + s * 0.6, H + 0.25, -D / 4);
  bx(g, 0.9, 0.6, 0.5, '#eef1f3', W / 4, H + 0.3, D / 5); bx(g, 0.9, 0.6, 0.5, '#eef1f3', W / 4 - 1.1, H + 0.3, D / 5);
  if (opt.street !== false && !(opt.lite && rnd() < 0.6)) {
    if (rnd() < 0.6) produceStand(g, -W / 4, D / 2 + 1.9); else flowerBucket(g, -W / 3, D / 2 + 1.7);
    if (rnd() < 0.35) mailbox(g, W / 2 - 0.6, D / 2 + 1.8);
  }
  g.userData.h = H + 1.5; return g;
}

// ---------- khối nhà trắng hiện đại (văn phòng, chung cư) ----------
const ACCENT = ['#8f8fd6', '#f5b8a8', '#7fc8c0', '#a9c6ea', '#f3c97a'];
export function whiteBlock(opt = {}) {
  const g = new THREE.Group(), seed = opt.seed || 1;
  let rs = seed * 13 + 5; const rnd = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
  const floors = opt.floors || 4 + (rnd() * 5 | 0), W = opt.w || 11, D = opt.d || 10, FH = 2.6, acc = opt.accent || ACCENT[(rnd() * ACCENT.length) | 0];
  const H = floors * FH + 1;
  bx(g, W, 1, D, '#f4f1ec', 0, 0.5, 0);
  bx(g, W - 0.6, H - 1, D - 0.6, '#fbfaf7', 0, (H - 1) / 2 + 1, 0);
  for (let f = 0; f < floors; f++) {
    const y = 1 + f * FH + FH * 0.5;
    bx(g, W - 0.4, 1.0, D - 0.4, '#4f5d73', 0, y, 0);
    bx(g, W, 0.35, D, '#ffffff', 0, 1 + f * FH + 0.12, 0);
  }
  bx(g, W, 0.35, D, '#ffffff', 0, H, 0);
  // mảng màu nhấn dọc + ban công
  bx(g, 2.2, H - 1.2, 0.3, acc, W / 2 - 1.6, (H - 1) / 2 + 1, D / 2 + 0.05);
  bx(g, 0.3, H - 1.2, 2.2, acc, -W / 2 - 0.05, (H - 1) / 2 + 1, -D / 2 + 1.6);
  for (let f = 1; f < floors; f += 2) bx(g, 3.2, 0.2, 1.0, '#ffffff', -W / 4, 1 + f * FH + 0.12, D / 2 + 0.5);
  // tầng trệt kính + mái che
  bx(g, W - 1.2, 0.9, 0.1, '#a9cfe3', 0, 0.6, D / 2 + 0.01);
  bx(g, 3, 0.12, 1.4, acc, 0, 2.0, D / 2 + 0.7);
  // mái
  for (let i = 0; i < 3; i++) bx(g, 1.0, 0.55, 0.8, '#d7dae0', -W / 3 + i * 1.4, H + 0.45, -D / 4);
  if (rnd() < 0.6) { bx(g, 2.2, 1.4, 2.2, '#eceae6', W / 4, H + 0.8, D / 5); }
  g.userData.h = H + 1.2; return g;
}
// tháp cao nhiều sọc (khu trung tâm)
export function stripeTower(opt = {}) {
  const g = new THREE.Group(), floors = opt.floors || 18, FH = 1.25, R = opt.r || 5, seg = opt.seg || 8;
  cy(g, R + 0.6, R + 0.6, 2.4, '#f4f1ec', 0, 1.2, 0, seg).rotation.y = Math.PI / seg;
  for (let f = 0; f < floors; f++) {
    const y = 2.4 + f * FH, r = R * (1 - f / floors * (opt.taper || 0.08));
    const a = cy(g, r, r, FH * 0.55, '#fbfaf7', 0, y + FH * 0.27, 0, seg); a.rotation.y = Math.PI / seg;
    const b = cy(g, r - 0.15, r - 0.15, FH * 0.46, '#3e4a5e', 0, y + FH * 0.77, 0, seg); b.rotation.y = Math.PI / seg;
  }
  const H = 2.4 + floors * FH;
  cy(g, R * 0.7, R * 0.8, 1.2, '#ffffff', 0, H + 0.6, 0, seg);
  if (opt.antenna !== false) { const an = cy(g, 0.12, 0.22, 7, '#e2403f', 0, H + 4.5, 0, 6); for (let i = 0; i < 3; i++) cy(g, 0.25, 0.25, 0.4, '#ffffff', 0, H + 2.5 + i * 1.8, 0, 6); }
  g.userData.h = H + 2; return g;
}

// ---------- công trình theo loại ----------
function roofSign(g, text, col, H, mkSign) { if (!mkSign) return; const s = mkSign(text, { w: 7, h: 1.4, fg: col }); s.position.set(0, H + 1.2, 0); g.add(s); for (const x of [-2.6, 2.6]) bx(g, 0.15, 1.2, 0.15, '#8a7d76', x, H + 0.4, 0); }
export function schoolBuilding(kind, seed, mkSign) {
  // kind: 'th' tiểu học | 'thcs' | 'thpt'
  const g = new THREE.Group(), col = { th: '#f8d77a', thcs: '#f6b48f', thpt: '#9fd0e8' }[kind] || '#f8d77a', floors = kind === 'th' ? 2 : 3, FH = 3, H = floors * FH;
  // dãy lớp hình chữ L, sân trường, cột cờ
  bx(g, 12, H, 4.5, col, 0, H / 2, -3.5); bx(g, 4.5, H, 8, col, -3.8, H / 2, 2);
  for (let f = 0; f < floors; f++) {
    bx(g, 12.2, 0.25, 5.2, '#ffffff', 0, (f + 1) * FH, -3.2); bx(g, 12, 0.9, 0.12, '#ffffff', 0, f * FH + 0.6, -0.95);
    for (let i = 0; i < 5; i++) windowSet(g, -4.6 + i * 2.3 + 0.8, f * FH + 1.7, -1.22, 1.1, 1.1, 1);
  }
  gable(g, 12.6, 2.0, 5.2, '#d9573f', 0, H, -3.5); gable(g, 8.6, 2.0, 5.0, '#d9573f', -3.8, H, 2, Math.PI / 2);
  bx(g, 7.5, 0.06, 6.5, '#e8c9a0', 2.6, 0.03, 2.6); bx(g, 0.1, 6, 0.1, '#d9dde2', 4.8, 3, 4.6); bx(g, 1.2, 0.8, 0.04, '#e2403f', 5.45, 5.5, 4.6);
  sp(g, 0.12, '#f6dc5c', 5.45, 5.5, 4.63, 5);
  g.add(lowTree('round', seed, 0.8)); g.children[g.children.length - 1].position.set(0.6, 0, 5);
  g.add(lowTree('round', seed + 2, 0.8)); g.children[g.children.length - 1].position.set(4.2, 0, 1.0);
  roofSign(g, { th: 'Trường Tiểu học', thcs: 'Trường THCS', thpt: 'Trường THPT' }[kind], '#c2552f', H + 1.6, mkSign);
  g.userData.h = H + 4; return g;
}
export function university(seed, mkSign, name = 'Đại học') {
  const g = new THREE.Group(), H = 13;
  bx(g, 12.5, H, 5, '#e98d63', 0, H / 2, -3); bx(g, 4, H + 3, 4, '#f4f1ec', 0, (H + 3) / 2, -0.5);
  for (let f = 0; f < 4; f++) { bx(g, 12.6, 0.3, 5.1, '#ffffff', 0, 1 + f * 3.1, -3); for (let i = 0; i < 6; i++) if (Math.abs(i - 2.5) > 1) windowSet(g, -5.2 + i * 2.1, 2.3 + f * 3.1, -0.47, 1.1, 1.3, 1); }
  for (let i = 0; i < 4; i++) bx(g, 0.5, 5, 0.5, '#ffffff', -1.4 + i * 0.95, 2.5, 1.7);
  bx(g, 4.4, 0.5, 1.3, '#ffffff', 0, 5.2, 1.4);
  bx(g, 12.5, 0.05, 5, '#bfe39a', 0, 0.03, 3.6);
  for (const x of [-5, -2.6, 2.6, 5]) { const t = lowTree('round', seed + x, 0.75); t.position.set(x, 0, 4.6); g.add(t); }
  roofSign(g, name, '#c2552f', H + 3, mkSign);
  g.userData.h = H + 6; return g;
}
export function cinema(seed, mkSign) {
  const g = new THREE.Group(), H = 9;
  bx(g, 12, H, 10, '#5b4a7a', 0, H / 2, -0.5);
  bx(g, 12.2, 1.6, 10.2, '#f3c97a', 0, H - 0.2, -0.5);
  bx(g, 9, 3.2, 0.2, '#2e2640', 0, 1.6, 4.55); bx(g, 8.6, 2.8, 0.2, '#b6a6e6', 0, 1.6, 4.6);
  // bảng đèn chiếu phim + cuộn phim
  bx(g, 10, 1.6, 1.4, '#e2403f', 0, 4.2, 5.0);
  for (let i = 0; i < 14; i++) sp(g, 0.1, M('#fff4d6', 0.4, { emissive: '#ffe7a8', emissiveIntensity: 0.6 }), -4.6 + i * 0.7, 3.4, 5.72, 6);
  const reel = add(g, new THREE.CylinderGeometry(1.6, 1.6, 0.4, 18), M('#2e2640'), -3.5, 7.2, 4.6, Math.PI / 2); for (let k = 0; k < 6; k++) { const a = k * 1.047; add(g, new THREE.CylinderGeometry(0.35, 0.35, 0.45, 10), M('#f3c97a'), -3.5 + Math.cos(a) * 0.95, 7.2 + Math.sin(a) * 0.95, 4.6, Math.PI / 2); }
  for (let i = 0; i < 3; i++) bx(g, 1.4, 2.0, 0.1, ['#f39ab3', '#7fc8c0', '#f6dc5c'][i], 1.8 + i * 1.6, 6.9, 4.65);
  if (mkSign) { const s = mkSign('RẠP PHIM', { w: 6.5, h: 1.3, fg: '#e2403f', bg: '#fff8ef' }); s.position.set(0, 4.2, 5.75); g.add(s); }
  g.userData.h = H + 1; return g;
}
export function mall(seed, mkSign, name = 'Trung tâm thương mại') {
  const g = new THREE.Group(), H = 12;
  bx(g, 13, H, 11, '#f4f1ec', 0, H / 2, 0);
  for (let f = 0; f < 3; f++) bx(g, 13.1, 2.4, 11.1, '#9cc9e3', 0, 2 + f * 3.7, 0);
  for (let f = 0; f < 4; f++) bx(g, 13.3, 0.4, 11.3, '#ffffff', 0, 0.4 + f * 3.7, 0);
  bx(g, 5, H + 2, 3, '#f08c9c', -3, (H + 2) / 2, 4.6);
  bx(g, 6, 0.3, 2.4, '#ffffff', 3, 3.1, 6.4);
  for (let i = 0; i < 5; i++) { const t = cy(g, 0.6, 0.6, 0.05, '#ffffff', -4 + i * 2, 0.9, 7.2, 10); cy(g, 0.05, 0.05, 0.9, '#8a7d76', -4 + i * 2, 0.45, 7.2, 6); }
  if (mkSign) { const s = mkSign(name, { w: 9, h: 1.6, fg: '#d94c7a' }); s.position.set(0, H + 1.6, 4.5); g.add(s); }
  g.userData.h = H + 3; return g;
}
export function supermarket(seed, mkSign, name = 'Siêu thị') {
  const g = new THREE.Group(), H = 6.5;
  bx(g, 13, H, 10, '#f7f4ee', 0, H / 2, -1);
  bx(g, 13.2, 1.4, 10.2, '#3fae6a', 0, H - 0.4, -1);
  bx(g, 11, 2.6, 0.12, '#a9cfe3', 0, 1.4, 4.02);
  awning(g, 12, 0, 3.4, 4.7, ['#3fae6a', '#ffffff']);
  for (let i = 0; i < 6; i++) { const c = bx(g, 0.6, 0.5, 0.9, '#c9ced3', -5 + i * 0.7, 0.4, 6.2); }
  produceStand(g, 3.5, 6.0);
  if (mkSign) { const s = mkSign(name, { w: 6, h: 1.2, fg: '#2f8a53' }); s.position.set(0, H - 0.4, 4.25); g.add(s); }
  g.userData.h = H + 1; return g;
}
export function hospital(seed, mkSign) {
  const g = whiteBlock({ seed, floors: 6, accent: '#7fc8c0' });
  const H = g.userData.h;
  bx(g, 2.2, 0.6, 0.2, '#e2403f', 0, H + 1.4, 0); bx(g, 0.6, 2.2, 0.2, '#e2403f', 0, H + 1.4, 0);
  bx(g, 2.6, 2.6, 0.15, '#ffffff', 0, H + 1.4, -0.12);
  return g;
}
export function cafeHouse(seed, mkSign) {
  const g = shophouse({ seed, floors: 2, awn: ['#7a5a44', '#f6e7cf'], street: false });
  for (const x of [-3.5, 0, 3.5]) {
    const t = cy(g, 0.55, 0.55, 0.05, '#ffffff', x, 0.85, 7.6, 12); cy(g, 0.05, 0.05, 0.85, '#5d6470', x, 0.42, 7.6, 6);
    cy(g, 0.04, 0.04, 2.6, '#ffffff', x, 1.3, 7.6, 6);
    const u = add(g, new THREE.ConeGeometry(1.4, 0.6, 10, 1, true), MT('umb-or', 256, 32, stripes('#ffffff', '#f19a3a', 8)), x, 2.65, 7.6); u.material.side = THREE.DoubleSide;
    for (const s of [-1, 1]) { const c = makeChair('white'); c.position.set(x + s * 0.8, 0, 7.6); c.rotation.y = -s * Math.PI / 2; g.add(c); }
  }
  if (mkSign) { const s = mkSign('Cà phê', { w: 4, h: 1, fg: '#7a5a44' }); s.position.set(0, 3.9, 6.1); g.add(s); }
  return g;
}
export function parkBlock(seed, size = 20, opt = {}) {
  const g = new THREE.Group(); let rs = seed * 31 + 9; const rnd = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
  bx(g, size, 0.22, size, '#8fd16a', 0, 0.11, 0).castShadow = false;
  // lối đi chéo + hồ nước
  const p1 = bx(g, size * 1.3, 0.05, 1.6, '#efe4d4', 0, 0.24, 0); p1.rotation.y = Math.PI / 4; p1.castShadow = false;
  const p2 = bx(g, size * 1.3, 0.05, 1.6, '#efe4d4', 0, 0.24, 0); p2.rotation.y = -Math.PI / 4; p2.castShadow = false;
  if (opt.pond !== false) { const pond = cy(g, size * 0.16, size * 0.16, 0.06, M('#8cc9ec', 0.2), size * 0.22, 0.26, -size * 0.22, 20); pond.scale.z = 0.7; pond.castShadow = false; }
  const n = Math.round(size * size / 40);
  for (let i = 0; i < n; i++) {
    const x = (rnd() - 0.5) * (size - 3), z = (rnd() - 0.5) * (size - 3);
    if (Math.abs(Math.abs(x) - Math.abs(z)) < 1.6) continue;
    const t = lowTree(rnd() < 0.25 ? 'pine' : rnd() < 0.15 ? 'blossom' : 'round', seed * 100 + i, 0.8 + rnd() * 0.4); t.position.set(x, 0.2, z); g.add(t);
  }
  // quán cà phê dù sọc trong công viên (như ảnh mẫu)
  if (opt.umbrellas !== false) for (let i = 0; i < 4; i++) {
    const x = -size * 0.25 + (i % 2) * 2.6, z = size * 0.22 + (i >> 1) * 2.4;
    cy(g, 0.45, 0.45, 0.05, '#ffffff', x, 0.95, z, 10); cy(g, 0.04, 0.04, 2.6, '#ffffff', x, 1.3, z, 6);
    const u = add(g, new THREE.ConeGeometry(1.1, 0.5, 10, 1, true), MT('umb-red', 256, 32, stripes('#ffffff', '#e2603f', 8)), x, 2.6, z); u.material.side = THREE.DoubleSide;
  }
  for (let i = 0; i < 4; i++) { const b = bx(g, 1.4, 0.12, 0.45, '#c98f5e', size * 0.3 - i * 1.8, 0.6, size * 0.42); bx(g, 1.4, 0.4, 0.08, '#c98f5e', size * 0.3 - i * 1.8, 0.85, size * 0.42 + 0.22); }
  g.userData.h = 5; return g;
}

// ---------- địa danh Sài Gòn (dựng lại cách điệu) ----------
export function bitexco(mkSign) {
  const g = new THREE.Group();
  // thân búp sen thon dần, kính xanh có sọc ngang
  const prof = []; for (let i = 0; i <= 20; i++) { const t = i / 20; prof.push(new THREE.Vector2(3.4 * (1 - t * 0.55) + Math.sin(t * Math.PI) * 0.6, t * 48)); }
  prof.push(new THREE.Vector2(0.6, 50)); prof.push(new THREE.Vector2(0.01, 51));
  const body = add(g, new THREE.LatheGeometry(prof, 12), M('#9cc2d9', 0.25, { metalness: 0.35 }), 0, 1.5, 0); body.scale.z = 0.72;
  for (let i = 0; i < 14; i++) { const t = (i + 0.5) / 14, r = 3.4 * (1 - t * 0.55) + Math.sin(t * Math.PI) * 0.6 + 0.05; const ring = add(g, new THREE.TorusGeometry(r, 0.07, 4, 24), M('#ffffff'), 0, 1.5 + t * 48, 0, Math.PI / 2); ring.scale.y = 0.72; }
  // sân đỗ trực thăng nhô ra (đặc trưng)
  const hp = cy(g, 2.6, 2.4, 0.5, '#e9ecef', 3.4, 34, 0.3, 20); cy(g, 2.2, 2.2, 0.06, '#3f9a6a', 3.4, 34.28, 0.3, 20);
  bx(g, 0.25, 0.04, 1.6, '#ffffff', 2.8, 34.33, 0.3); bx(g, 0.25, 0.04, 1.6, '#ffffff', 4.0, 34.33, 0.3); bx(g, 1.2, 0.04, 0.25, '#ffffff', 3.4, 34.33, 0.3);
  cy(g, 4.2, 4.6, 1.5, '#f4f1ec', 0, 0.75, 0, 16);
  if (mkSign) { const s = mkSign('Tháp Bitexco', { w: 7, h: 1.4, fg: '#3f7fb0' }); s.position.set(0, 3.2, 5); g.add(s); }
  g.userData.h = 52; return g;
}
export function landmark81(mkSign) {
  const g = new THREE.Group();
  // chùm ống tre vuông cao thấp khác nhau
  const hs = [[0, 0, 60], [-1, 0, 50], [1, 0, 53], [0, -1, 48], [0, 1, 55], [-1, -1, 38], [1, 1, 43], [-1, 1, 45], [1, -1, 40]];
  for (const [i, j, h] of hs) {
    bx(g, 2.8, h, 2.8, M('#b9d3e3', 0.3, { metalness: 0.15 }), i * 2.9, h / 2, j * 2.9);
    for (let y = 4; y < h; y += 5) bx(g, 2.9, 0.18, 2.9, '#ffffff', i * 2.9, y, j * 2.9);
    bx(g, 2.2, 1.2, 2.2, '#ffffff', i * 2.9, h + 0.6, j * 2.9);
  }
  cy(g, 0.15, 0.3, 8, '#ffffff', 0, 65, 0, 6);
  cy(g, 7, 7.5, 1.4, '#f4f1ec', 0, 0.7, 0, 16);
  if (mkSign) { const s = mkSign('Landmark 81', { w: 7, h: 1.4, fg: '#3f7fb0' }); s.position.set(0, 3, 7.5); g.add(s); }
  g.userData.h = 68; return g;
}
export function benThanh(mkSign) {
  const g = new THREE.Group(), cream = '#f6e3b0', red = '#c9573f';
  bx(g, 14, 5, 10, cream, 0, 2.5, -1);
  gable(g, 14.4, 2.6, 10.4, red, 0, 5, -1); gable(g, 10.6, 2.0, 4.4, red, 0, 5.2, -1, Math.PI / 2);
  // tháp đồng hồ ở cửa nam
  bx(g, 3.2, 9, 3.2, cream, 0, 4.5, 4.4); bx(g, 3.6, 0.4, 3.6, '#ffffff', 0, 9.1, 4.4);
  const roof = add(g, new THREE.CylinderGeometry(0.01, 2.6, 2.6, 4), MF(red), 0, 10.6, 4.4, 0, Math.PI / 4, 0);
  cy(g, 1.0, 1.0, 0.12, '#ffffff', 0, 7.3, 6.05, 20).rotation.x = Math.PI / 2;
  bx(g, 0.08, 0.7, 0.05, '#3b2a22', 0, 7.5, 6.13); bx(g, 0.5, 0.08, 0.05, '#3b2a22', 0.2, 7.3, 6.13);
  for (const x of [-1, 1]) { const a = add(g, new THREE.CylinderGeometry(1.0, 1.0, 0.3, 12, 1, false, -Math.PI / 2, Math.PI), M('#6f5a4a'), x * 0.0, 2.2, 6.0, Math.PI / 2, 0, 0); a.scale.z = 1.2; }
  bx(g, 2, 2.2, 0.3, '#6f5a4a', 0, 1.1, 6.0);
  if (mkSign) { const s = mkSign('BẾN THÀNH', { w: 4, h: 0.8, fg: '#c9573f', bg: '#fff3d6' }); s.position.set(0, 4.6, 6.08); g.add(s); }
  g.userData.h = 12; return g;
}
export function cathedral(mkSign, pink = false) {
  const g = new THREE.Group(), wall = pink ? '#f3a6bf' : '#c8644f', trim = pink ? '#ffffff' : '#e8d2c0', spire = pink ? '#f3a6bf' : '#7f8c99';
  bx(g, 7, 8, 12, wall, 0, 4, -1.5);
  gable(g, 7.4, 3, 12.4, spire, 0, 8, -1.5, Math.PI / 2);
  for (const x of [-2.6, 2.6]) { bx(g, 2.6, 15, 2.6, wall, x, 7.5, 4.6); bx(g, 2.8, 0.4, 2.8, trim, x, 15.2, 4.6); add(g, new THREE.ConeGeometry(1.7, 5.5, 4), MF(spire), x, 18.1, 4.6, 0, Math.PI / 4, 0); cy(g, 0.05, 0.05, 1.2, '#3b3b3b', x, 21.3, 4.6, 4); bx(g, 0.6, 0.08, 0.08, '#3b3b3b', x, 21.4, 4.6); }
  bx(g, 2.6, 9, 0.5, wall, 0, 4.5, 5.6); const rose = cy(g, 0.9, 0.9, 0.2, '#f6dc8c', 0, 6.4, 5.9, 16); rose.rotation.x = Math.PI / 2;
  const door = add(g, new THREE.CylinderGeometry(0.9, 0.9, 0.2, 12, 1, false, -Math.PI / 2, Math.PI), M('#6f4a3a'), 0, 2.6, 5.9, Math.PI / 2, 0, 0); bx(g, 1.8, 2.6, 0.2, '#6f4a3a', 0, 1.3, 5.9);
  for (let i = -2; i <= 2; i++) if (i) windowSet(g, i * 1.2 + (i > 0 ? 1.6 : -1.6), 5.2, 6.0 - 0.1, 0.5, 1.6, 1, true);
  if (!pink) { const st = cy(g, 0.4, 0.5, 1, '#ffffff', 0, 0.5, 10.5, 10); sp(g, 0.35, '#ffffff', 0, 1.6, 10.5, 8); }
  if (mkSign) { const s = mkSign(pink ? 'Nhà thờ Tân Định' : 'Nhà thờ Đức Bà', { w: 6, h: 1.2, fg: pink ? '#d94c7a' : '#a6452f' }); s.position.set(0, 0.9, 9); g.add(s); }
  g.userData.h = 22; return g;
}
export function operaHouse(mkSign) {
  const g = new THREE.Group(), c = '#f7efe2';
  bx(g, 13, 8, 9, c, 0, 4, -1);
  const arch = add(g, new THREE.TorusGeometry(2.6, 0.5, 6, 18, Math.PI), M('#ffffff'), 0, 5, 3.6);
  bx(g, 5.2, 0.6, 1, '#ffffff', 0, 8.1, 3.6);
  for (const x of [-5, -3, 3, 5]) { bx(g, 0.6, 7, 0.6, '#ffffff', x, 3.5, 3.7); sp(g, 0.45, '#e2c26a', x, 7.9, 3.7, 8); }
  for (const x of [-1, 1]) { const st = cy(g, 0.35, 0.35, 1.6, '#ffffff', x * 2.1, 9.2, 3.4, 8); }
  bx(g, 13.4, 0.5, 9.4, '#ffffff', 0, 8.2, -1);
  for (let i = 0; i < 5; i++) bx(g, 5, 0.25, 0.6, '#e9e1d6', 0, 0.12 + i * 0.25, 5.6 - i * 0.5);
  if (mkSign) { const s = mkSign('Nhà hát Thành phố', { w: 7, h: 1.3, fg: '#a6452f' }); s.position.set(0, 10.6, 3.2); g.add(s); }
  g.userData.h = 11; return g;
}
export function palace(mkSign) {
  const g = new THREE.Group();
  bx(g, 16, 1.2, 9, '#f4f1ec', 0, 0.6, 0); bx(g, 14, 6, 7, '#fbfaf7', 0, 4.2, 0);
  for (let i = 0; i < 18; i++) bx(g, 0.25, 5.4, 0.5, '#ffffff', -6.6 + i * 0.78, 4.2, 3.7);
  bx(g, 15, 0.4, 8, '#ffffff', 0, 7.3, 0); bx(g, 6, 1.5, 3, '#fbfaf7', 0, 8.2, 0);
  bx(g, 16, 0.05, 6, '#8fd16a', 0, 0.03, 8);
  const ff = cy(g, 1.6, 1.6, 0.4, '#e9e1d6', 0, 0.2, 8, 16); cy(g, 1.4, 1.4, 0.05, M('#8cc9ec', 0.2), 0, 0.42, 8, 16);
  bx(g, 0.1, 6, 0.1, '#d9dde2', 6, 3, 9.5); bx(g, 1.4, 0.9, 0.04, '#e2403f', 6.72, 5.5, 9.5); sp(g, 0.14, '#f6dc5c', 6.72, 5.5, 9.53, 5);
  if (mkSign) { const s = mkSign('Dinh Độc Lập', { w: 6, h: 1.2, fg: '#a6452f' }); s.position.set(0, 10, 0); g.add(s); }
  g.userData.h = 10; return g;
}
export function airport(mkSign) {
  const g = new THREE.Group();
  bx(g, 70, 0.08, 6, '#5b5866', 0, 0.04, 10).castShadow = false;
  for (let i = -6; i <= 6; i++) bx(g, 3, 0.02, 0.3, '#ffffff', i * 5, 0.09, 10);
  bx(g, 30, 4, 7, '#eef1f3', 0, 2, -6); bx(g, 31, 0.6, 9, '#9cc9e3', 0, 4.2, -6);
  for (let i = 0; i < 6; i++) bx(g, 2.4, 2.4, 0.1, '#a9cfe3', -12 + i * 4.8, 1.6, -2.45);
  // máy bay
  const pl = new THREE.Group(); cy(pl, 0.7, 0.7, 9, '#ffffff', 0, 0, 0, 10).rotation.z = Math.PI / 2; bx(pl, 1.6, 0.15, 9, '#ffffff', 0, -0.1, 0); bx(pl, 1.2, 2.2, 0.15, '#3d7fc9', -4.2, 1.0, 0); bx(pl, 1.0, 0.12, 3.4, '#ffffff', -4.2, 0.2, 0);
  sp(pl, 0.7, '#ffffff', 4.5, 0, 0, 8); pl.position.set(-8, 1.3, 10); g.add(pl);
  if (mkSign) { const s = mkSign('Sân bay Tân Sơn Nhất', { w: 9, h: 1.6, fg: '#3d7fc9' }); s.position.set(0, 6.4, -6); g.add(s); }
  g.userData.h = 7; return g;
}
export function bridge(len, ry, cable = false) {
  // mặt cầu thấp, liền mặt đường (xe chạy qua không bị hụt), lan can trắng, trụ cầu chìm dưới nước
  const g = new THREE.Group();
  bx(g, 9.4, 0.35, len, '#eef1f3', 0, 0.12, 0); bx(g, 7.6, 0.04, len - 1, '#5b5866', 0, 0.31, 0);
  for (let z = -len / 2 + 1; z < len / 2; z += 2.4) bx(g, 0.04, 0.02, 1.2, '#f6d55c', 0, 0.34, z);
  for (const s of [-1, 1]) { bx(g, 0.18, 0.12, len, '#ffffff', s * 4.5, 0.95, 0); for (let z = -len / 2 + 0.5; z <= len / 2; z += 1.5) bx(g, 0.12, 0.65, 0.12, '#ffffff', s * 4.5, 0.62, z); }
  for (let z = -len / 2 + 4; z < len / 2 - 2; z += 7) for (const s of [-1, 1]) bx(g, 0.9, 1.0, 0.9, '#d7dae0', s * 3.2, -0.45, z);
  for (const e of [-1, 1]) for (const s of [-1, 1]) { bx(g, 0.5, 1.6, 0.5, '#e9e3d6', s * 4.6, 0.8, e * (len / 2 - 0.3)); sp(g, 0.22, '#fff3c4', s * 4.6, 1.75, e * (len / 2 - 0.3), 8); }
  if (cable) {
    for (const s2 of [-1, 1]) bx(g, 0.8, 12, 0.8, '#ffffff', s2 * 4.6, 6.2, 0);
    bx(g, 10, 0.8, 0.8, '#ffffff', 0, 12, 0);
    for (let k = 1; k <= 5; k++) for (const d of [-1, 1]) for (const s2 of [-1, 1]) {
      const z1 = d * k * (len / 12), dy = 11.4 - 0.9, L = Math.hypot(dy, z1);
      const c = bx(g, 0.07, L, 0.07, '#e2e5ea', s2 * 4.6, 0.9 + dy / 2, z1 / 2); c.rotation.x = Math.atan2(z1, dy) * -1;
    }
  }
  g.rotation.y = ry; return g;
}
export function campusGate(mkSign, name) {
  const g = new THREE.Group();
  for (const x of [-4, 4]) bx(g, 1, 4, 1, '#3d7fc9', x, 2, 0); bx(g, 9.5, 1.2, 1.1, '#3d7fc9', 0, 4.4, 0);
  if (mkSign) { const s = mkSign(name, { w: 8, h: 1.1, fg: '#ffffff', bg: '#3d7fc9' }); s.position.set(0, 4.4, 0.6); g.add(s); }
  g.userData.h = 5; return g;
}

// ---------- texture nội thất quán ----------
export function wallpaperMat() {
  return MT('wallpaper', 512, 256, (g, w, h) => {
    const wy = h * 0.7;
    for (let i = 0; i < 32; i++) { g.fillStyle = i % 2 ? '#fde4dc' : '#f7c4b8'; g.fillRect(i * w / 32, 0, w / 32 + 1, wy); }
    for (let i = 0; i < 32; i += 2) { g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(i * w / 32 + 3, 0, 2, wy); }
    g.fillStyle = '#ffffff'; g.fillRect(0, wy, w, h - wy);
    g.strokeStyle = '#ece4d8'; g.lineWidth = 3; for (let x = 8; x < w; x += 64) g.strokeRect(x, wy + 14, 54, h - wy - 26);
    g.fillStyle = '#ffffff'; g.fillRect(0, wy - 8, w, 10); g.fillStyle = '#e8ddcf'; g.fillRect(0, wy + 2, w, 2); g.fillRect(0, h - 6, w, 6);
  }, 0.9);
}
export function diamondTileTex() {
  return T('diamond', 256, 256, (g, w, h) => {
    g.fillStyle = '#fbf1df'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#ead8bd'; g.lineWidth = 3;
    for (let i = -w; i <= w * 2; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke(); g.beginPath(); g.moveTo(i, 0); g.lineTo(i - h, h); g.stroke(); }
    g.fillStyle = '#f5c9bf'; for (let y = 0; y <= h; y += 64) for (let x = 0; x <= w; x += 64) { g.beginPath(); g.arc(x + 32, y, 4, 0, 7); g.fill(); g.beginPath(); g.arc(x, y + 32, 4, 0, 7); g.fill(); }
  });
}
export function mosaicMat() {
  return MT('mosaic', 256, 128, (g, w, h) => {
    g.fillStyle = '#e8f6fb'; g.fillRect(0, 0, w, h);
    const cs = ['#4fb3e3', '#6cc3ea', '#3aa1d6', '#8fd3f0'];
    for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 16) { g.fillStyle = cs[((x * 7 + y * 3) / 16 | 0) % 4]; g.fillRect(x + 1, y + 1, 14, 14); }
  }, 0.4);
}
export function wreath(p, x, y, z, ry = 0) {
  const g = new THREE.Group();
  add(g, new THREE.TorusGeometry(0.32, 0.09, 8, 18), MF('#6fbf5a'), 0, 0, 0);
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; sp(g, 0.07, ['#f39ab3', '#ffffff', '#f6dc5c'][k % 3], Math.cos(a) * 0.32, Math.sin(a) * 0.32, 0.08, 6); }
  const bow = sp(g, 0.1, '#e2403f', 0, -0.34, 0.08, 6); bow.scale.x = 1.8;
  g.position.set(x, y, z); g.rotation.y = ry; p.add(g); return g;
}
export function candyBin(p, x, z) {
  const g = new THREE.Group();
  add(g, new THREE.CylinderGeometry(0.32, 0.28, 0.85, 16), MT('bin', 128, 64, stripes('#ffffff', '#f08c9c', 4, false)), 0, 0.43, 0);
  const lid = sp(g, 0.34, '#f08c9c', 0, 0.86, 0, 14); lid.scale.y = 0.55; sp(g, 0.07, '#ffffff', 0, 1.06, 0, 6);
  g.position.set(x, 0, z); p.add(g); return g;
}

// ---------- giấy dán tường và nền gạch theo concept ----------
function drawPattern(g, w, h, pat, c) {
  const [a, b, d] = c;
  g.fillStyle = a; g.fillRect(0, 0, w, h);
  if (pat === 'stripe') { for (let i = 0; i < 32; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(i * w / 32, 0, w / 32 + 1, h); } for (let i = 0; i < 32; i += 2) { g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(i * w / 32 + 3, 0, 2, h); } }
  else if (pat === 'panel') { g.strokeStyle = b; g.lineWidth = 3; for (let x = 0; x < w; x += 64) g.strokeRect(x + 4, 8, 56, h - 16); g.fillStyle = 'rgba(255,255,255,0.35)'; for (let x = 0; x < w; x += 64) g.fillRect(x + 8, 12, 4, h - 24); }
  else if (pat === 'damask') { g.fillStyle = b; for (let y = 0; y < h + 40; y += 48) for (let x = (y / 48 % 2) * 32; x < w + 32; x += 64) { g.beginPath(); g.ellipse(x, y, 9, 16, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(x, y - 16, 4, 6, 0, 0, 7); g.fill(); for (const s of [-1, 1]) { g.beginPath(); g.ellipse(x + s * 11, y + 4, 7, 3, s * 0.6, 0, 7); g.fill(); } } }
  else if (pat === 'brick') { for (let r = 0; r * 16 < h; r++) for (let k = -1; k * 40 < w; k++) { g.fillStyle = ['#c9674f', '#bf5d47', '#d27258', '#b8563f'][(r * 3 + k * 7 + 40) % 4]; g.fillRect(k * 40 + (r % 2) * 20 + 2, r * 16 + 2, 36, 12); } }
  else if (pat === 'leaf') { g.fillStyle = b; for (let y = 10; y < h; y += 34) for (let x = (y / 34 % 2) * 20 + 10; x < w; x += 40) { g.save(); g.translate(x, y); g.rotate(((x * 7 + y) % 5) * 0.5); g.beginPath(); g.ellipse(0, 0, 10, 4.5, 0, 0, 7); g.fill(); g.restore(); } }
  else if (pat === 'plain') { g.fillStyle = b; for (let x = 0; x < w; x += 128) g.fillRect(x, 0, 2, h); }
  else if (pat === 'diamond') { g.strokeStyle = b; g.lineWidth = 3; for (let i = -w; i <= w * 2; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke(); g.beginPath(); g.moveTo(i, 0); g.lineTo(i - h, h); g.stroke(); } g.fillStyle = d; for (let y = 0; y <= h; y += 64) for (let x = 0; x <= w; x += 64) { g.beginPath(); g.arc(x + 32, y, 4, 0, 7); g.fill(); g.beginPath(); g.arc(x, y + 32, 4, 0, 7); g.fill(); } }
  else if (pat === 'terrazzo') { let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 420; i++) { g.fillStyle = [b, d, '#d9dcd5', '#c7b9a6'][i % 4]; g.beginPath(); g.ellipse(r() * w, r() * h, 2 + r() * 5, 1.5 + r() * 3, r() * 3, 0, 7); g.fill(); } g.strokeStyle = 'rgba(0,0,0,0.06)'; g.lineWidth = 2; g.strokeRect(0, 0, w, h); }
  else if (pat === 'herring') { for (let y = -32; y < h + 32; y += 32) for (let x = -32; x < w + 32; x += 32) { g.save(); g.translate(x, y); g.rotate(((x + y) / 32 % 2 ? 1 : -1) * Math.PI / 4); g.fillStyle = c[((x * 3 + y * 5) / 32 % 3 + 3) % 3 | 0]; g.fillRect(-20, -6, 40, 12); g.strokeStyle = 'rgba(0,0,0,0.18)'; g.strokeRect(-20, -6, 40, 12); g.restore(); } }
  else if (pat === 'plank') { for (let y = 0; y < h; y += 32) { let x = -((y * 13) % 90); while (x < w) { const L2 = 90 + ((x * 7 + y) % 60); g.fillStyle = c[((x + y) / 30 % 3 + 3) % 3 | 0]; g.fillRect(x, y, L2, 31); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x + L2 - 2, y, 2, 31); x += L2; } g.fillStyle = 'rgba(0,0,0,0.15)'; g.fillRect(0, y + 30, w, 2); } }
  else if (pat === 'check') { for (let y = 0; y < h; y += 32) for (let x = 0; x < w; x += 32) { g.fillStyle = ((x + y) / 32) % 2 ? b : a; g.fillRect(x, y, 32, 32); } }
  else if (pat === 'tile') { for (let y = 0; y < h; y += 42) for (let x = 0; x < w; x += 42) { g.fillStyle = c[((x * 5 + y * 3) / 42 % 3 + 3) % 3 | 0]; g.fillRect(x + 2, y + 2, 38, 38); } }
  else if (pat === 'marble') { g.strokeStyle = b; for (let i = 0; i < 14; i++) { g.lineWidth = 1 + (i % 3); g.beginPath(); let x = (i * 53) % w, y = 0; g.moveTo(x, y); while (y < h) { x += Math.sin(y * 0.05 + i) * 9; y += 12; g.lineTo(x, y); } g.stroke(); } g.strokeStyle = 'rgba(0,0,0,0.05)'; g.lineWidth = 2; g.strokeRect(0, 0, w / 2, h / 2); g.strokeRect(w / 2, h / 2, w / 2, h / 2); }
}
export function wallSkinMat(key, spec) {
  return MT('wall-' + key, 512, 256, (g, w, h) => {
    const wy = h * 0.7;
    g.save(); g.beginPath(); g.rect(0, 0, w, wy); g.clip(); drawPattern(g, w, wy, spec.pat, spec.c); g.restore();
    g.fillStyle = '#ffffff'; g.fillRect(0, wy, w, h - wy);
    g.strokeStyle = '#ece4d8'; g.lineWidth = 3; for (let x = 8; x < w; x += 64) g.strokeRect(x, wy + 14, 54, h - wy - 26);
    g.fillStyle = '#ffffff'; g.fillRect(0, wy - 8, w, 10); g.fillStyle = '#e8ddcf'; g.fillRect(0, wy + 2, w, 2); g.fillRect(0, h - 6, w, 6);
  }, 0.9);
}
export function floorSkinTex(key, spec) {
  return T('floor-' + key, 256, 256, (g, w, h) => drawPattern(g, w, h, spec.pat, spec.c));
}
