// Bếp Âu – vẽ món ăn nhìn từ trên xuống cho màn Bếp sáng tạo (canvas 2D)
function rng(seed) { let s = seed % 2147483647 || 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
function hash(str) { let h = 7; for (const c of str) h = (h * 31 + c.charCodeAt(0)) % 2147483647; return h; }

function drawPizza(g, rnd) {
  g.fillStyle = '#d9b48a'; g.beginPath(); g.arc(0, 0, 262, 0, 7); g.fill();
  g.strokeStyle = '#c99a6e'; g.lineWidth = 6; for (let r = 60; r < 262; r += 40) { g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); }
  const cr = g.createRadialGradient(0, 0, 180, 0, 0, 232); cr.addColorStop(0, '#f2c27a'); cr.addColorStop(0.8, '#e2a35a'); cr.addColorStop(1, '#c98a45');
  g.fillStyle = cr; g.beginPath(); g.arc(0, 0, 232, 0, 7); g.fill();
  for (let i = 0; i < 40; i++) { const a = rnd() * 7, r = 212 + rnd() * 16; g.fillStyle = 'rgba(140,80,30,.35)'; g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r, 3 + rnd() * 4, 0, 7); g.fill(); }
  g.fillStyle = '#d9573f'; g.beginPath(); g.arc(0, 0, 198, 0, 7); g.fill();
  for (let i = 0; i < 30; i++) { const a = rnd() * 7, r = rnd() * 170; g.fillStyle = i % 3 ? '#fbe6a8' : '#fff3c9'; g.beginPath(); g.ellipse(Math.cos(a) * r, Math.sin(a) * r, 26 + rnd() * 16, 20 + rnd() * 10, rnd() * 3, 0, 7); g.fill(); }
  return 165;
}
function drawPasta(g, rnd) {
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(0, 0, 250, 0, 7); g.fill();
  g.strokeStyle = '#e8dccf'; g.lineWidth = 10; g.beginPath(); g.arc(0, 0, 238, 0, 7); g.stroke();
  g.fillStyle = '#f7f1ea'; g.beginPath(); g.arc(0, 0, 200, 0, 7); g.fill();
  g.lineCap = 'round';
  for (let i = 0; i < 70; i++) {
    const a = rnd() * 7, r = rnd() * 130, x = Math.cos(a) * r, y = Math.sin(a) * r;
    g.strokeStyle = i % 4 ? '#f2d58a' : '#e9c46a'; g.lineWidth = 9;
    g.beginPath(); g.arc(x, y, 22 + rnd() * 30, rnd() * 7, rnd() * 7 + 2.5); g.stroke();
  }
  g.fillStyle = 'rgba(217,87,63,.85)'; g.beginPath(); g.ellipse(0, 0, 95, 80, 0.4, 0, 7); g.fill();
  for (let i = 0; i < 14; i++) { g.fillStyle = '#fbe6a8'; g.beginPath(); g.arc((rnd() - 0.5) * 140, (rnd() - 0.5) * 120, 5 + rnd() * 5, 0, 7); g.fill(); }
  return 140;
}
function drawSteak(g, rnd) {
  g.fillStyle = '#5a4a42'; g.beginPath(); g.arc(0, 0, 262, 0, 7); g.fill();
  g.fillStyle = '#3e322d'; g.beginPath(); g.arc(0, 0, 236, 0, 7); g.fill();
  g.save(); g.rotate(-0.25);
  g.fillStyle = '#7a3b2a'; g.beginPath(); g.ellipse(-20, 0, 150, 105, 0, 0, 7); g.fill();
  g.fillStyle = '#9a4b33'; g.beginPath(); g.ellipse(-24, -6, 138, 94, 0, 0, 7); g.fill();
  g.strokeStyle = '#4a2418'; g.lineWidth = 9; for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(-130 + i * 34, -70); g.lineTo(-60 + i * 34, 70); g.stroke(); }
  g.fillStyle = '#f3e0c6'; g.beginPath(); g.ellipse(80, -40, 22, 12, 0.5, 0, 7); g.fill();
  g.restore();
  for (let i = 0; i < 6; i++) { g.fillStyle = '#6fbf5a'; g.beginPath(); g.ellipse(150 + rnd() * 40, 90 + rnd() * 40, 18, 9, rnd() * 3, 0, 7); g.fill(); }
  return 150;
}

const SHAPES = {
  tom(g, c) { g.strokeStyle = c; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, 16, 0.2, 3.6); g.stroke(); g.strokeStyle = '#fbd0bd'; g.lineWidth = 3; for (let k = 0; k < 4; k++) { const t = 0.4 + k * 0.8; g.beginPath(); g.moveTo(Math.cos(t) * 10, Math.sin(t) * 10); g.lineTo(Math.cos(t) * 22, Math.sin(t) * 22); g.stroke(); } },
  muc(g, c) { g.strokeStyle = c; g.lineWidth = 9; g.beginPath(); g.arc(0, 0, 15, 0, 7); g.stroke(); g.strokeStyle = '#e6d3c4'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 15, 0, 7); g.stroke(); },
  hungque(g, c) { g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, 15, 8, 0, 0, 7); g.fill(); g.strokeStyle = '#2f7d3a'; g.lineWidth = 2; g.beginPath(); g.moveTo(-13, 0); g.lineTo(13, 0); g.stroke(); },
  otchuong(g, c, r) { g.fillStyle = r() < 0.5 ? c : '#e8a33d'; g.fillRect(-14, -4, 28, 8); },
  hanhtay(g, c) { g.strokeStyle = c; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 16, 0.3, 3.4); g.stroke(); },
  xucxich(g, c) { g.fillStyle = c; g.beginPath(); g.arc(0, 0, 19, 0, 7); g.fill(); g.fillStyle = '#e88f86'; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(Math.cos(k * 1.3) * 9, Math.sin(k * 1.3) * 9, 3, 0, 7); g.fill(); } },
  bacon(g, c) { g.strokeStyle = c; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.moveTo(-22, 0); g.quadraticCurveTo(-11, -10, 0, 0); g.quadraticCurveTo(11, 10, 22, 0); g.stroke(); g.strokeStyle = '#f6d6cc'; g.lineWidth = 3; g.stroke(); },
  ga(g, c) { g.fillStyle = c; g.beginPath(); g.roundRect(-13, -10, 26, 20, 6); g.fill(); g.fillStyle = '#b97a3e'; g.fillRect(-10, -2, 20, 3); },
  nam(g, c) { g.fillStyle = c; g.beginPath(); g.arc(0, -3, 15, Math.PI, 0); g.fill(); g.fillStyle = '#e8d8c4'; g.fillRect(-5, -3, 10, 14); },
  oliu(g, c) { g.strokeStyle = c; g.lineWidth = 7; g.beginPath(); g.arc(0, 0, 9, 0, 7); g.stroke(); },
  dua(g, c) { g.fillStyle = c; g.beginPath(); g.moveTo(-14, 10); g.lineTo(14, 10); g.lineTo(0, -14); g.closePath(); g.fill(); },
  phomai2(g, c, r) { g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, 24 + r() * 10, 16 + r() * 6, r() * 3, 0, 7); g.fill(); },
  trung(g) { g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(0, 0, 34, 28, 0.3, 0, 7); g.fill(); g.fillStyle = '#f6b93b'; g.beginPath(); g.arc(4, -2, 12, 0, 7); g.fill(); },
  khoai(g, c, r) { g.fillStyle = c; for (let k = 0; k < 3; k++) { g.save(); g.rotate(r() * 3); g.fillRect(-20, -4 + k * 6, 40, 6); g.restore(); } },
  sottieu(g, c) { g.strokeStyle = c; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(-30, -8); g.bezierCurveTo(-10, 18, 10, -18, 30, 8); g.stroke(); },
  botoi(g, c) { g.fillStyle = c; g.beginPath(); g.roundRect(-12, -9, 24, 18, 5); g.fill(); g.fillStyle = '#3f9a4a'; g.fillRect(-6, -2, 4, 4); g.fillRect(3, 1, 3, 3); },
  mangtay(g, c) { g.strokeStyle = c; g.lineWidth = 7; g.lineCap = 'round'; for (let k = -1; k <= 1; k++) { g.beginPath(); g.moveTo(-28, k * 9); g.lineTo(28, k * 9 + 3); g.stroke(); } g.fillStyle = '#4e8a3a'; g.beginPath(); g.arc(28, 3, 6, 0, 7); g.fill(); },
  ruou(g, c) { g.fillStyle = c; g.globalAlpha = 0.8; g.beginPath(); g.ellipse(0, 0, 40, 22, 0.4, 0, 7); g.fill(); g.globalAlpha = 1; },
};
SHAPES.thit = (g, c, r) => { g.fillStyle = c; g.beginPath(); g.moveTo(-20, -9); g.quadraticCurveTo(0, -16 - r() * 4, 20, -8); g.lineTo(17, 10); g.quadraticCurveTo(0, 15, -18, 9); g.closePath(); g.fill(); g.strokeStyle = 'rgba(255,235,220,.6)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-12, -3); g.quadraticCurveTo(0, 2, 12, -2); g.stroke(); };
SHAPES.ca = (g, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, 24, 12, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.65)'; g.lineWidth = 2; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(k * 8 - 3, -10); g.quadraticCurveTo(k * 8 + 3, 0, k * 8 - 3, 10); g.stroke(); } };
SHAPES.rac = (g, c, r) => { g.fillStyle = c; for (let k = 0; k < 7; k++) { g.beginPath(); g.arc((r() - 0.5) * 40, (r() - 0.5) * 40, 2.5 + r() * 3, 0, 7); g.fill(); } };
const COUNT = { trung: 1, ruou: 2, sottieu: 3, mangtay: 2, khoai: 4, botoi: 2 };

// Vẽ món: base = pizza | pasta | steak, tops = mảng key topping
export function drawDish(canvas, base, tops, TOPS, seedStr = '') {
  const g = canvas.getContext('2d'), w = canvas.width;
  g.clearRect(0, 0, w, w);
  g.save(); g.translate(w / 2, w / 2); g.scale(w / 600, w / 600);
  const rnd = rng(hash(base + seedStr));
  const R = base === 'pizza' ? drawPizza(g, rnd) : base === 'pasta' ? drawPasta(g, rnd) : drawSteak(g, rnd);
  const seen = {};
  for (const t of tops) {
    if (!TOPS[t]) continue;
    const rep = seen[t] = (seen[t] || 0) + 1;
    const f = SHAPES[t] || SHAPES[TOPS[t].shape], col = TOPS[t].color, n = COUNT[t] || COUNT[TOPS[t].shape] || (base === 'steak' ? 4 : 9);
    const tr = rng(hash(t + rep + seedStr + base));
    for (let i = 0; i < n; i++) {
      const a = tr() * 7, r = n === 1 ? 0 : 20 + tr() * (R - 20);
      g.save(); g.translate(Math.cos(a) * r, Math.sin(a) * r); g.rotate(tr() * 7);
      if (f) f(g, col, tr); else { g.fillStyle = col; g.beginPath(); g.arc(0, 0, 12, 0, 7); g.fill(); }
      g.restore();
    }
  }
  g.restore();
}
