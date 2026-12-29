'use strict';
// ---------- 공통 도구 ----------
const W = 1920, H = 960, TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, k) => a + (b - a) * k;
const ss = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const hash = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const sin = Math.sin, cos = Math.cos;
const autoBlink = (t, s = 0) => { const k = (t + s) % 3.7; return k < .16 ? sin(k / .16 * Math.PI) : 0; };

function path(c, f, fill, stroke, lw = 3) {
  c.beginPath(); f(c);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.lineJoin = c.lineCap = 'round'; c.stroke(); }
}
// 점들을 부드럽게 잇는 곡선
function curve(c, p, closed = true) {
  const n = p.length, g = i => closed ? p[(i + n) % n] : p[clamp(i, 0, n - 1)];
  c.moveTo(p[0][0], p[0][1]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = g(i - 1), b = g(i), d = g(i + 1), e = g(i + 2);
    c.bezierCurveTo(b[0] + (d[0] - a[0]) / 6, b[1] + (d[1] - a[1]) / 6, d[0] - (e[0] - b[0]) / 6, d[1] - (e[1] - b[1]) / 6, d[0], d[1]);
  }
  if (closed) c.closePath();
}
// 머리카락 한 가닥(뿌리에서 끝으로 가늘어짐)
function lock(c, x0, y0, x1, y1, w, bend, fill, stroke, lw = 2.5) {
  const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  const mx = x0 + dx * .5 + nx * bend, my = y0 + dy * .5 + ny * bend;
  path(c, c => {
    c.moveTo(x0 - nx * w * .5, y0 - ny * w * .5);
    c.quadraticCurveTo(mx - nx * w * .75, my - ny * w * .75, x1, y1);
    c.quadraticCurveTo(mx + nx * w * .6, my + ny * w * .6, x0 + nx * w * .5, y0 + ny * w * .5);
  }, fill, stroke, lw);
}

// 양끝이 가는 머릿결
function wisp(c, x0, y0, x1, y1, w, b, fill) {
  const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, mx = (x0 + x1) / 2 + nx * b, my = (y0 + y1) / 2 + ny * b;
  path(c, c => { c.moveTo(x0, y0); c.quadraticCurveTo(mx - nx * w, my - ny * w, x1, y1); c.quadraticCurveTo(mx + nx * w, my + ny * w, x0, y0); }, fill);
}
const PAL = {
  her: { soft: 1, skin: '#fdebe6', shade: '#dfaab4', line: '#381226', hair: '#a31230', hairT: '#4c0a25', hairE: '#cf2440', hairD: '#2b0a20', hairDE: '#5c1230', hairL: '#f03a94', iris: ['#2a1645', '#a00f38', '#ea3c5c', '#ffa3a8'], top: '#c94e2c', topD: '#8f3024', inner: '#f8ece0', innerD: '#d6bcb0', leg: '#33263a', shoe: '#5f2729', lip: '#b8455c' },
  him: { skin: '#fce0d2', shade: '#dfa49e', line: '#232145', hair: '#2f3a75', hairT: '#1c2048', hairE: '#5f8fd6', hairD: '#1b1f45', hairDE: '#33458a', hairL: '#a9d2ff', iris: ['#131447', '#2b4fb8', '#38b4e6', '#b6f5ff'], top: '#5a6a8c', topD: '#3b4768', inner: '#f3f2f3', innerD: '#c2c6d6', leg: '#272a42', shoe: '#e4e1de', lip: '#bd6670' }
};
// 머리카락은 정수리에서 끝으로 갈수록 밝아진다
function pal(c, who) {
  const C = { ...PAL[who] }, y1 = who === 'her' ? 430 : 130, g = c.createLinearGradient(0, -250, 0, y1), d = c.createLinearGradient(0, -200, 0, y1);
  g.addColorStop(0, C.hairT); g.addColorStop(.32, C.hair); g.addColorStop(.62, C.hair); g.addColorStop(1, C.hairE);
  d.addColorStop(0, C.hairD); d.addColorStop(.5, C.hairD); d.addColorStop(1, C.hairDE); C.brow = C.hairD; C.strand = C.hairT; C.hair = g; C.hairD = d; return C;
}
const glint = (c, x, y, r, col = '#fff') => path(c, c => { c.moveTo(x, y - r); c.quadraticCurveTo(x, y, x + r * .72, y); c.quadraticCurveTo(x, y, x, y + r); c.quadraticCurveTo(x, y, x - r * .72, y); c.quadraticCurveTo(x, y, x, y - r); }, col);
// 보석 같은 눈동자
function jewel(c, x, y, rx, ry, C, m = 1) {
  c.save(); c.translate(x, y); c.scale(m, 1);
  if (C.soft) {
    const I = C.iris, g = c.createLinearGradient(0, -ry, 0, ry); g.addColorStop(0, I[0]); g.addColorStop(.22, '#4a1650'); g.addColorStop(.46, I[1]); g.addColorStop(.72, I[2]); g.addColorStop(1, I[3]);
    path(c, c => c.ellipse(0, 0, rx, ry, 0, 0, TAU), g, '#5a1030', Math.max(1.6, rx * .07));
    c.save(); c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, TAU); c.clip();
    c.globalAlpha = .55; path(c, c => c.ellipse(0, ry * .06, rx * .62, ry * .52, 0, 0, TAU), null, '#d02a50', rx * .13);
    c.globalAlpha = .9; path(c, c => c.ellipse(0, ry * .02, rx * .30, ry * .30, 0, 0, TAU), '#360a2c');
    c.globalAlpha = .5; path(c, c => c.ellipse(0, ry * .72, rx * .66, ry * .24, 0, 0, TAU), '#ffd0cf');
    c.globalAlpha = .6; path(c, c => c.ellipse(rx * .1, -ry * .56, rx * .5, ry * .16, 0, 0, TAU), '#5a55b8');
    c.globalAlpha = .75; for (const [a, b, q] of [[-.46, .34, .10], [.52, .30, .08], [.2, .52, .06], [-.2, .58, .05]]) path(c, c => c.arc(a * rx, b * ry, q * rx * 1.3, 0, TAU), '#ffe4e6');
    c.restore();
    path(c, c => c.ellipse(-rx * .46, -ry * .10, rx * .19, ry * .15, -.3, 0, TAU), '#fff'); glint(c, rx * .40, ry * .10, rx * .26);
    c.restore(); return;
  }
  const I = C.iris, g = c.createLinearGradient(0, -ry, 0, ry); g.addColorStop(0, I[0]); g.addColorStop(.34, I[0]); g.addColorStop(.56, I[1]); g.addColorStop(.8, I[2]); g.addColorStop(1, I[3]);
  path(c, c => c.ellipse(0, 0, rx, ry, 0, 0, TAU), g, I[0], Math.max(2, rx * .1));
  c.save(); c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, TAU); c.clip();
  c.globalAlpha = .5; for (let i = -4; i <= 4; i++) path(c, c => { c.moveTo(i * rx * .10, ry * .22); c.lineTo(i * rx * .27, ry * .95); }, null, i % 2 ? I[3] : I[1], rx * .07);
  c.globalAlpha = .85; path(c, c => { c.ellipse(0, ry * .5, rx * .74, ry * .40, 0, .15, Math.PI - .15); c.ellipse(0, ry * .42, rx * .66, ry * .30, 0, Math.PI - .15, .15, true); }, I[3]);
  c.globalAlpha = 1; path(c, c => c.ellipse(0, ry * .02, rx * .36, ry * .36, 0, 0, TAU), I[0]);
  c.globalAlpha = .5; path(c, c => c.ellipse(0, ry * .10, rx * .2, ry * .18, 0, 0, TAU), I[1]);
  c.globalAlpha = .9; for (const [a, b, q] of [[-.55, .28, .08], [.18, .72, .09], [-.24, .66, .055], [.62, .02, .06]]) path(c, c => c.arc(a * rx, b * ry, q * rx * 1.4, 0, TAU), '#fff');
  c.restore();
  path(c, c => c.ellipse(-rx * .36, -ry * .42, rx * .34, ry * .26, -.35, 0, TAU), '#fff');
  glint(c, rx * .46, ry * .34, rx * .40);
  c.restore();
}

// ---------- 정면 얼굴 ----------
function eye(c, x, y, w, h, side, o, C, her) {
  const k = clamp(o.close), sad = o.brow || 0, L = C.line;
  c.save(); c.translate(x, y); c.scale(side, 1);
  const iy = h * .20, oy = h * (.02 + sad * .10), ty = lerp(-h * 1.12, h * .66, k), by = h * .92;
  const top = c => { c.moveTo(-w / 2, iy); c.bezierCurveTo(-w * .36, iy + (ty - iy) * .95, w * .22, oy + (ty - oy) * 1.04, w / 2, oy); };
  const all = c => { top(c); c.bezierCurveTo(w * .42, by * .95, -w * .22, by * 1.04, -w / 2, iy); };
  if (k < .93) {
    path(c, all, '#fffdfd'); c.save(); c.beginPath(); all(c); c.clip();
    const ix = (o.gx || 0) * w * .13 * side - w * .02, iyy = (o.gy || 0) * h * .16 - h * .06;
    jewel(c, ix, iyy, w * (her ? .295 : .31), h * (her ? .74 : .84), C, side);
    c.globalAlpha = .34; path(c, c => { c.moveTo(-w, -h * 2); c.lineTo(w, -h * 2); c.lineTo(w, oy + h * .05); c.quadraticCurveTo(0, ty + h * .62, -w, iy); }, '#7a5a9c'); c.globalAlpha = 1;
    if (!her) path(c, c => c.ellipse(ix - w * .12 * side, iyy - h * .34, w * .11, h * .2, -.35 * side, 0, TAU), '#fff');
    if (o.tear) { c.globalAlpha = o.tear * .75; path(c, c => c.ellipse(0, h * .66, w * .42, h * .13, 0, 0, TAU), '#e9f6ff'); c.globalAlpha = 1; }
    c.restore();
  }
  // 속눈썹: 두꺼운 윗선 + 바깥쪽 갈래
  const g = c.createLinearGradient(-w / 2, 0, w * .62, 0); g.addColorStop(0, C.iris[1]); g.addColorStop(.25, L); g.addColorStop(.8, L); g.addColorStop(1, C.iris[1]);
  const th = 8;
  path(c, c => { top(c); c.lineTo(w / 2 + w * (her ? .15 : .08), oy - h * (her ? .10 : .02)); c.bezierCurveTo(w * .30, oy + (ty - oy) * 1.08 - th, -w * .34, iy + (ty - iy) * 1.0 - th * .8, -w / 2, iy); }, g);
  for (const [a, b, e, f] of her ? [[.40, .30, .68, .34], [.30, .56, .57, .72], [.46, .06, .69, .06]] : [[.38, .34, .58, .36]]) {
    const u = 1 - k * 1.1; path(c, c => { c.moveTo(w * (a - .1), oy - h * b * u); c.quadraticCurveTo(w * (a + .1), oy - h * b * u, w * e, oy - h * f * u + k * h * .18); c.quadraticCurveTo(w * (a + .1), oy - h * (b - .16) * u, w * a, oy - h * (b - .18) * u); }, g);
  }
  if (her) for (let i = 0; i < 7; i++) { const q = -.34 + i * .12, u = 1 - k * 1.7, yy = oy + (ty * .80 - oy) * (1 - Math.pow(Math.abs(q) * 1.75, 2.2)); path(c, c => { c.moveTo(w * q, yy); c.quadraticCurveTo(w * (q + .02), yy - h * .10 * u, w * (q * 1.16 + .02), yy - h * .23 * u); }, null, L, 1.8); }
  if (k < .93) { path(c, c => { c.moveTo(w * .47, by * .20); c.quadraticCurveTo(w * .30, by * .86, 0, by * .83); }, null, C.iris[1], 2.4); if (her) for (const q of [.24, .38]) path(c, c => { c.moveTo(w * q, by * (1.02 - q)); c.lineTo(w * (q + .06), by * (1.20 - q)); }, null, L, 2.2); }
  if (k < .6) path(c, c => { c.moveTo(-w * .36, ty * .78 - 8); c.quadraticCurveTo(w * .02, ty * 1.0 - 15, w * .44, oy - h * .42 - 6); }, null, C.shade, 3);
  c.restore();
}

function bust(c, who, o = {}) {
  const her = who === 'her', C = pal(c, who), t = o.t || 0, yaw = o.yaw || 0, pit = o.pitch || 0, wind = o.wind == null ? .15 : o.wind;
  const close = o.close == null ? autoBlink(t, her ? 1.3 : 0) : Math.max(o.close, autoBlink(t, her ? 1.3 : 0) * (1 - o.close));
  const sway = (i, a = 1) => (sin(t * 1.5 + i * .8) * 7 + sin(t * 2.7 + i * 1.7) * 9 * wind + wind * 60 * (o.dir || 1)) * a * (.25 + wind);
  const br = sin(t * 1.5) * 3, sh = her ? 215 : 285, nk = her ? 44 : 60, L = C.line;
  const headT = () => { c.translate(0, 190); c.rotate(o.tilt || 0); c.translate(yaw * 14, -190 + pit * 12); };
  // 뒷머리
  c.save(); headT();
  if (her) {
    path(c, c => curve(c, [[0, -232], [140, -190], [192, -60], [196, 110], [226 + sway(1), 270], [196 + sway(2, 2), 440], [110 + sway(3, 2), 415], [0, 380], [-110 + sway(4, 2), 420], [-190 + sway(5, 2), 445], [-222 + sway(6), 270], [-194, 110], [-190, -60], [-140, -190]]), C.hairD, L, 3);
  } else path(c, c => curve(c, [[0, -232], [150, -180], [182, -40], [156, 70], [112, 150], [60, 160], [-60, 160], [-112, 150], [-156, 70], [-182, -40], [-150, -180]]), C.hairD, L, 3);
  c.restore();
  // 몸
  c.save(); c.translate(0, br);
  path(c, c => { c.moveTo(-nk - 34, 262); c.bezierCurveTo(-nk - 70, 306, -sh, 312, -sh - 24, 400); c.bezierCurveTo(-sh - 58, 520, -sh - 70, 760, -sh - 76, 1000); c.lineTo(sh + 76, 1000); c.bezierCurveTo(sh + 70, 760, sh + 58, 520, sh + 24, 400); c.bezierCurveTo(sh, 312, nk + 70, 306, nk + 34, 262); c.closePath(); }, C.top, L, 4);
  // 안쪽 옷
  path(c, c => { c.moveTo(-nk - 26, 262); c.lineTo(-24, 1000); c.lineTo(34, 1000); c.lineTo(nk + 26, 262); c.closePath(); }, C.inner, L, 3);
  // 목
  path(c, c => { c.moveTo(-nk, 130); c.bezierCurveTo(-nk + 4, 220, -nk - 6, 250, -nk - 26, 270); c.quadraticCurveTo(0, her ? 310 : 372, nk + 26, 270); c.bezierCurveTo(nk + 6, 250, nk - 4, 220, nk, 130); }, C.skin, L, 3);
  c.save(); c.beginPath(); c.rect(-nk, 130, nk * 2, 110); c.clip();
  path(c, c => c.ellipse(yaw * 20, 165, nk * 1.5, 62, 0, 0, TAU), C.shade); c.restore();
  if (her) { // 터틀넥
    path(c, c => { c.moveTo(-nk - 7, 214); c.quadraticCurveTo(0, 242, nk + 7, 214); c.lineTo(nk + 34, 288); c.quadraticCurveTo(0, 330, -nk - 34, 288); c.closePath(); }, C.inner, L, 3);
    for (let i = -3; i <= 3; i++) path(c, c => { c.moveTo(i * 13, 232 - Math.abs(i)); c.lineTo(i * 18, 306 - Math.abs(i) * 4); }, null, C.innerD, 2.5);
  } else {
    path(c, c => { c.moveTo(-50, 285); c.quadraticCurveTo(-10, 312, -6, 322); c.moveTo(50, 285); c.quadraticCurveTo(12, 312, 8, 322); }, null, C.shade, 3);
  }
  // 깃
  for (const s of [-1, 1]) {
    path(c, c => { c.moveTo(s * (nk + 14), 236); c.lineTo(s * (nk + 76), 300); c.lineTo(s * (her ? 158 : 104), 420); c.lineTo(s * (her ? 112 : 78), 452); c.lineTo(s * 26, her ? 640 : 700); c.lineTo(s * (nk + 14), 300); c.closePath(); }, her ? '#d3683c' : C.topD, L, 3);
    path(c, c => { c.moveTo(s * (sh - 26), 560); c.quadraticCurveTo(s * (sh - 40), 720, s * (sh - 20), 1000); }, null, C.topD, 5);
  }
  c.restore();
  // 머리
  c.save(); headT();
  const fx = yaw * 38, fy = pit * 22;
  for (const s of [-1, 1]) { // 귀
    if (s * yaw > .55) continue;
    path(c, c => c.ellipse(s * 152 - yaw * 22, 48 - pit * 8, 24, 38, s * .15, 0, TAU), C.skin, L, 3);
  }
  const jaw = her ? 0 : 1, face = c => {
    c.moveTo(-150, -70);
    c.bezierCurveTo(-156, 20, -150 + fx * .2, 78, -121 + fx * .25 - jaw * 4, 112 + jaw * 9);
    c.bezierCurveTo(-88 + fx * .4 - jaw * 7, 158 + jaw * 8, -24 + fx * .7 - jaw * 7, 198 + jaw * 9, fx * .7, 204 + fy * .5 + jaw * 12);
    c.bezierCurveTo(24 + fx * .7 + jaw * 7, 198 + jaw * 9, 88 + fx * .4 + jaw * 7, 158 + jaw * 8, 121 + fx * .25 + jaw * 4, 112 + jaw * 9);
    c.bezierCurveTo(150 + fx * .2, 78, 156, 20, 150, -70);
    c.bezierCurveTo(130, -210, -130, -210, -150, -70);
  };
  path(c, face, C.skin, L, 3.5);
  c.save(); c.beginPath(); face(c); c.clip();
  // 앞머리 그림자 + 볼 음영
  path(c, c => curve(c, [[-190, -220], [190, -220], [190, 60], [150, 30], [110, -8], [50 + fx * .3, -30], [-20, -14], [-90, -6], [-150, 40], [-190, 70]]), C.shade);
  c.globalAlpha = .45; const sd = o.shadeSide || 1;
  path(c, c => { c.moveTo(sd * 170, -50); c.lineTo(sd * 118 + fx * .5, 40); c.quadraticCurveTo(sd * 100 + fx * .5, 120, sd * 20 + fx * .7, 215); c.lineTo(sd * 170, 230); }, C.shade);
  c.globalAlpha = 1;
  const bl = o.blush == null ? .35 : o.blush;
  for (const s of [-1, 1]) {
    const g = c.createRadialGradient(s * 88 + fx, 98 + fy, 2, s * 88 + fx, 98 + fy, 44);
    g.addColorStop(0, `rgba(232,96,86,${bl})`); g.addColorStop(1, 'rgba(232,96,86,0)');
    c.fillStyle = g; c.fillRect(s * 88 + fx - 50, 50 + fy, 100, 100);
  }
  c.restore();
  // 눈·눈썹
  const ew = her ? 94 : 86, eh = her ? 58 : 41, ey = 48 + fy, bro = o.brow || 0;
  for (const s of [-1, 1]) {
    const sq = 1 - Math.max(0, s * yaw) * .3, ex = s * 70 * (1 - Math.max(0, s * yaw) * .12) + fx;
    eye(c, ex, ey, ew * sq, eh, s, { close, gx: o.gx, gy: o.gy, brow: bro, tear: o.tear }, C, her);
    const by = ey - (her ? 78 : 63) - (o.raise || 0) * 8;
    path(c, c => {
      const xi = ex - s * 34 * sq, xo = ex + s * 42 * sq, yi = by - bro * 13, yo = by + 3 + bro * 9;
      c.moveTo(xi, yi + 4); c.quadraticCurveTo(ex, by - 9, xo, yo); c.quadraticCurveTo(ex, by - (her ? 1 : -2), xi, yi + (her ? 9 : 12)); c.closePath();
    }, C.brow);
    if (bl > .3) { c.globalAlpha = Math.min(.7, bl); for (let i = -1; i <= 1; i++) path(c, c => { c.moveTo(s * 92 + fx + i * 11 + 4, 100 + fy); c.lineTo(s * 92 + fx + i * 11 - 4, 113 + fy); }, null, '#ef7474', 2.6); c.globalAlpha = 1; }
  }
  // 코
  if (her) { path(c, c => { c.moveTo(fx * 1.4 + yaw * 9 - 5, 88 + fy); c.quadraticCurveTo(fx * 1.4 + yaw * 9 - 9, 99 + fy, fx * 1.4 + yaw * 9 - 5, 106 + fy); }, null, '#8c4a5c', 2.6); c.globalAlpha = .75; path(c, c => c.ellipse(fx * 1.4 + yaw * 9 + 9, 100 + fy, 5, 7, .2, 0, TAU), '#fff'); c.globalAlpha = 1; } else
  path(c, c => { c.moveTo(fx * 1.4 + yaw * 9 - 2, 105 + fy); c.lineTo(fx * 1.4 + yaw * 9 + 4, 107 + fy); }, null, '#c9727a', 4);
  // 입
  const mo = o.mouth || 0, sm = o.smile || 0, mw = (her ? 20 : 24) * (1 + sm * .45), mx = fx * 1.08, my = 147 + fy;
  if (mo > .06) {
    const mp = c => { c.moveTo(mx - mw, my - sm * 6); c.quadraticCurveTo(mx, my + 3 - sm * 2, mx + mw, my - sm * 6); c.bezierCurveTo(mx + mw * .7, my + 34 * mo, mx - mw * .7, my + 34 * mo, mx - mw, my - sm * 6); };
    path(c, mp, '#7a2a33', L, 3);
    c.save(); c.beginPath(); mp(c); c.clip(); path(c, c => c.ellipse(mx, my + 30 * mo, mw * .6, 13 * mo, 0, 0, TAU), '#dc7a78'); c.restore();
  } else path(c, c => { c.moveTo(mx - mw, my - sm * 9 + bro * 3); c.quadraticCurveTo(mx, my + sm * 12 - bro * 6, mx + mw, my - sm * 9 + bro * 3); }, null, C.lip, her ? 3 : 4);
  if (her && mo <= .06 && sm > .2) for (const q of [-1, 1]) path(c, c => { c.moveTo(mx + q * (mw + 4), my - sm * 12); c.lineTo(mx + q * (mw - 1), my - sm * 7); }, null, C.lip, 3);
  path(c, c => { c.moveTo(mx - 9, my + 20 + mo * 18); c.lineTo(mx + 9, my + 20 + mo * 18); }, null, C.shade, 3);
  // 눈물
  if (o.tear) for (const s of [-1, 1]) {
    const x = s * 80 * (1 - Math.max(0, s * yaw) * .32) + fx, len = 95 * clamp(o.tear * 1.3);
    c.globalAlpha = .7; path(c, c => { c.moveTo(x, ey + 28); c.quadraticCurveTo(x + s * 9, ey + 60, x + s * 3, ey + 28 + len); }, null, '#dff1fb', 6);
    const q = ((t * .45 + (s > 0 ? .5 : 0)) % 1), dy = ey + 28 + len * q;
    c.globalAlpha = .95 * o.tear; path(c, c => c.ellipse(x + s * 7 * sin(q * 3), dy, 6, 9, 0, 0, TAU), '#fff'); c.globalAlpha = 1;
  }
  // 앞머리
  const hw = i => sway(i, .5), hs = yaw * 26;
    const shine = (c, x, y, l, w, a) => { c.globalAlpha = a; path(c, c => { c.moveTo(x, y - l); c.quadraticCurveTo(x + w, y, x + x * .03, y + l); c.quadraticCurveTo(x - w, y, x, y - l); }, C.hairL); };
    const ring = (y, q, n, span) => { c.save(); c.globalCompositeOperation = 'screen'; for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, r = hash(i + n); shine(c, u * span + hs * .6, y + q * u * u + (r - .5) * 10, 13 + r * 20, span / n * 1.25, (.30 + .34 * hash(i * 3)) * (1 - Math.abs(u) * .35)); } c.restore(); };
  if (her) {
    path(c, c => { curve(c, [[-172, 70], [-190, -50], [-146, -186], [0, -240], [146, -186], [190, -50], [172, 70], [140, -30], [96, -110], [30 + hs, -150], [-60 + hs, -124], [-138, -30]]); }, C.hair, L, 3.5);
    const f = (a, b, d, e, w, k, i) => lock(c, a + hs * .4, b, d + hs + hw(i), e, w, k, C.hair, C.strand);
    lock(c, -150, -96, -184 + hw(1) * 2.4, 330, 66, 26, C.hair, C.strand); lock(c, 150, -96, 186 + hw(2) * 2.4, 330, 66, -26, C.hair, C.strand);
    lock(c, -128, -120, -136 + hw(3) * 1.6, 190, 38, 22, C.hair, C.strand); lock(c, 128, -120, 138 + hw(4) * 1.6, 200, 38, -22, C.hair, C.strand);
    for (const [a, d, e, w, k] of [[-30, -140, 44, 52, 26], [36, 138, 46, 52, -26], [-24, -112, 16, 48, 20], [32, 110, 18, 48, -20], [-16, -82, 8, 44, 14], [24, 82, 6, 44, -14], [-8, -52, 12, 40, 9], [16, 52, 10, 40, -9], [-2, -22, 2, 40, 4], [8, 24, 14, 40, -4], [2, 2, 5, 34, 0]]) f(a, -190, d, e, w, k, a);
    // 자홍빛 결과 가는 잔머리
    c.save();
    for (const [a, d, e, w, o] of [[-22, -101, -4, 8, .85], [-12, -66, -10, 5, .6], [-3, -31, -12, 9, .8], [12, 38, -8, 5, .65], [20, 68, -14, 9, .85], [30, 97, 2, 5, .6]]) { c.globalAlpha = o; wisp(c, a * 1.6 + hs * .5, -168, d + hs + hw(a), e, w, -a * .55, C.hairL); }
    for (const [x, y0, x1, y1, w, o] of [[-150, -70, -172, 250, 9, .8], [-166, -40, -190, 300, 5, .5], [152, -70, 170, 230, 8, .8], [168, -30, 192, 310, 5, .55], [-132, 10, -142, 170, 4, .6]]) { c.globalAlpha = o; wisp(c, x, y0, x1 + hw(x) * 2, y1, w, x < 0 ? 14 : -14, C.hairL); }
    c.globalAlpha = .5; for (const [x, y0, x1, y1] of [[-196, 90, -212, 410], [198, 90, 206, 400]]) wisp(c, x, y0, x1 + hw(x) * 2.4, y1, 6, 6, '#3f7f98');
    c.globalAlpha = .75; for (const [x, x1, y1, q] of [[-118, -100, 128, -22], [120, 128, 150, 14], [-60, -40, 60, -10]]) path(c, c => { c.moveTo(x + hs * .6, x < -150 || x > 150 ? -80 : -40); c.quadraticCurveTo(x + q, 40, x1 + hs * .6 + hw(x), y1); }, null, '#6d0f2b', 1.8);
    c.restore();
    path(c, c => { c.moveTo(-6, -232); c.bezierCurveTo(-30, -290, 40 + hw(3), -306, 62 + hw(4), -262); c.bezierCurveTo(36 + hw(3), -286, -2, -276, 8, -232); }, C.hair, L, 2.5);
    if (yaw < .55) path(c, c => c.arc(156 - yaw * 20, 98, 7, 0, TAU), '#f0c16a', L, 2);
  } else {
    path(c, c => curve(c, [[-164, 56], [-186, -50], [-150, -186], [0, -242], [150, -186], [186, -50], [164, 56], [142, -30], [96, -96], [20 + hs, -130], [-70 + hs, -104], [-140, -30]]), C.hair, L, 3.5);
    for (const [a, b, d, e, k] of [[-160, -80, -208, -16, 10], [160, -80, 206, -10, -10], [-128, -166, -204, -120, 14], [130, -164, 208, -116, -14], [-86, -206, -172, -204, 14], [92, -204, 180, -196, -14], [-34, -226, -112, -254, 14], [48, -226, 122, -246, -14], [-6, -232, -44, -278, 10], [22, -232, 58, -276, -10]]) lock(c, a, b, d + hw(a) * .4, e, 58, -k, C.hair, L, 2.6);
    path(c, c => curve(c, [[-150, -60], [-140, -176], [0, -234], [140, -176], [150, -60], [0, -100]]), C.hair);
    lock(c, -152, -70, -150 + hw(1), 96, 46, 12, C.hair, C.strand); lock(c, 152, -70, 150 + hw(2), 96, 46, -12, C.hair, C.strand);
    const f = (a, b, d, e, w, k, i) => lock(c, a + hs * .4, b, d + hs + hw(i), e, w, k, C.hair, C.strand);
    f(-60, -178, -134, 44, 70, 26, 3); f(80, -178, 136, 34, 70, -28, 4); f(-40, -186, -92, 34, 62, 16, 5); f(60, -186, 92, 12, 60, -18, 6);
    f(-16, -190, -34, 36, 64, 20, 7); f(30, -190, 40, 18, 58, 8, 8); f(4, -190, 4, 44, 44, -14, 9);
for (const [a, d, e] of [[-70, -112, 14], [-20, -58, 12], [44, 62, -2], [80, 116, 8]]) { c.globalAlpha = .4; lock(c, a * 1.15 + hs * .7, -92, d + hs + hw(a), e, 11, a * .05, C.hairE, null); c.globalAlpha = 1; }
    ring(-134, 58, 18, 146);
  }
  c.restore();
}

// ---------- 옆얼굴 (오른쪽을 봄) ----------
function profile(c, who, o = {}) {
  const her = who === 'her', C = pal(c, who), L = C.line, t = o.t || 0, wind = o.wind || 0, lw = o.lw || 3.5;
  const k = o.close == null ? autoBlink(t, her ? 1 : 2) : o.close;
  const sw = (i, a = 1) => (sin(t * 1.6 + i) * 8 + wind * (sin(t * 5 + i * 1.3) * 20 - 90)) * a;
  c.save();
  if (!o.headOnly) { // 어깨와 몸
    path(c, c => { c.moveTo(-96, 236); c.bezierCurveTo(-190, 280, -260, 360, -270, 520); c.lineTo(-290, 1100); c.lineTo(210, 1100); c.bezierCurveTo(196, 800, 210, 520, 150, 400); c.bezierCurveTo(120, 320, 80, 290, 56, 262); c.closePath(); }, C.top, L, lw);
    path(c, c => { c.moveTo(-60, 420); c.bezierCurveTo(-110, 600, -90, 800, -100, 1100); }, null, C.topD, 6);
  }
  if (o.headOnly !== 'noneck') path(c, c => { c.moveTo(-84, 90); c.bezierCurveTo(-78, 180, -90, 220, -110, 262); c.lineTo(72, 276); c.bezierCurveTo(44, 240, 40, 200, 46, 150); c.closePath(); }, C.skin, L, lw);
  c.save(); c.beginPath(); c.rect(-90, 120, 140, 105); c.clip(); path(c, c => c.ellipse(-4, 160, 86, 58, .25, 0, TAU), C.shade); c.restore();
  if (!o.headOnly) path(c, c => { c.moveTo(-92, her ? 206 : 246); c.quadraticCurveTo(-10, her ? 246 : 290, 56, her ? 218 : 262); c.lineTo(94, 306); c.quadraticCurveTo(-20, 350, -130, 292); c.closePath(); }, her ? C.inner : C.topD, L, lw);
  c.save(); c.translate(-20, 150); c.rotate(o.tilt || 0); c.translate(20, -150);
  if (her) path(c, c => curve(c, [[-30, -226], [-150, -170], [-196, -20], [-190, 140], [-226 + sw(1), 290], [-190 + sw(2, 1.8), 440], [-110 + sw(3, 1.5), 400], [-64 + sw(4), 300], [-40, 120], [0, -60]]), C.hairD, L, lw);
  const face = c => {
    c.moveTo(20, -200); c.bezierCurveTo(100, -180, 130, -110, 126, -46);
    c.bezierCurveTo(124, -20, 118, 2, 121, 18); c.bezierCurveTo(126, 44, 138, 66, 146, 78); c.bezierCurveTo(147, 86, 138, 90, 129, 94);
    c.bezierCurveTo(131, 100, 140, 106, 139, 114); c.quadraticCurveTo(137, 120, 126, 121); c.quadraticCurveTo(136, 127, 134, 136);
    c.bezierCurveTo(131, 146, 121, 146, 122, 156); c.bezierCurveTo(128, 184, 112, 206, 84, 204);
    c.bezierCurveTo(30, 198, -30, 170, -58, 112); c.lineTo(-90, -60); c.closePath();
  };
  path(c, face, C.skin, L, lw);
  c.save(); c.beginPath(); face(c); c.clip();
  path(c, c => curve(c, [[-90, -220], [140, -220], [140, -70], [100, -40], [40, -14], [0, 60], [-30, 190], [-100, 190]]), C.shade);
  const g = c.createRadialGradient(60, 100, 2, 60, 100, 44); g.addColorStop(0, `rgba(232,96,86,${o.blush == null ? .4 : o.blush})`); g.addColorStop(1, 'rgba(232,96,86,0)'); c.fillStyle = g; c.fillRect(10, 50, 100, 100);
  c.restore();
  // 눈
  const eh = her ? 43 : 33, ty = lerp(-eh, eh * .55, k), bro = o.brow || 0;
  c.save(); c.translate(86, 38);
  if (k < .9) {
    const e = c => { c.moveTo(-36, 6); c.quadraticCurveTo(-10, ty * 1.3, 26, ty * .78); c.quadraticCurveTo(35, 4, 20, eh * .78); c.quadraticCurveTo(-12, eh * .9, -36, 6); };
    path(c, e, '#fffdfd'); c.save(); c.beginPath(); e(c); c.clip(); jewel(c, 9, (o.gy || 0) * 6 - 1, her ? 19 : 17, eh * .95, C);
    c.globalAlpha = .3; path(c, c => { c.moveTo(-50, -60); c.lineTo(50, -60); c.lineTo(40, ty * .3); c.quadraticCurveTo(-8, ty * .5, -40, 6); }, '#7a5a9c'); c.restore();
  }
  for (const q of her ? [0, 1] : [0]) path(c, c => { c.moveTo(-22 + q * 10, ty * (.42 + q * .3)); c.quadraticCurveTo(-40 + q * 4, ty * (.5 + q * .3), -52 + q * 8, ty * (.42 + q * .5)); c.quadraticCurveTo(-36, ty * .3, -26, ty * .1); }, L);
  path(c, c => { c.moveTo(-40, 2); c.quadraticCurveTo(-8, ty * 1.3, 30, ty * .7); c.lineTo(42, ty * .7 - (k > .5 ? -7 : 7)); c.quadraticCurveTo(-4, ty * 1.3 - 12, -40, 2); }, L);
  path(c, c => { c.moveTo(-32, -64 + bro * 7); c.quadraticCurveTo(0, -78, 32, -66 - bro * 9); }, null, C.brow, her ? 5 : 8);
  c.restore();
  if (o.tear) { c.globalAlpha = .8 * o.tear; path(c, c => { c.moveTo(80, 64); c.quadraticCurveTo(72, 110, 82, 158); }, null, '#e6f5fd', 6); path(c, c => c.ellipse(78, 72 + (t * .5 % 1) * 90, 6, 9, 0, 0, TAU), '#fff'); c.globalAlpha = 1; }
  if (o.mouth) path(c, c => { c.moveTo(136, 114); c.quadraticCurveTo(96, 120, 104, 126 + o.mouth * 16); c.lineTo(134, 132 + o.mouth * 10); c.closePath(); }, '#7a2a33', L, 2);
  else path(c, c => { c.moveTo(130, 121); c.quadraticCurveTo(114, 122 - (o.smile || 0) * 2, 102, 122 - (o.smile || 0) * 11 + bro * 5); }, null, C.lip, 3.5);
  // 귀
  path(c, c => c.ellipse(-34, 44, 21, 34, -.15, 0, TAU), C.skin, L, lw * .85);
  // 앞쪽 머리카락
  if (her) {
    path(c, c => curve(c, [[122, -76], [96, -186], [0, -238], [-120, -200], [-190, -70], [-184, 80], [-120, 150], [-66, 40], [0, -50], [66, -96]]), C.hair, L, lw);
    lock(c, -70, -120, -136 + sw(5, 1.6), 380, 92, 30, C.hair, C.strand); lock(c, -20, -120, -34 + sw(6, .8), 210, 46, 20, C.hair, C.strand);
    lock(c, 40, -176, 134 + sw(7, .22), 6, 58, -26, C.hair, C.strand); lock(c, 20, -180, 92 + sw(8, .3), 4, 56, -22, C.hair, C.strand); lock(c, 4, -180, 36 + sw(9, .35), 40, 54, -16, C.hair, C.strand);
    c.save(); for (const [x, y, x1, y1, w, o] of [[24, -196, 104, -14, 8, .85], [6, -196, 60, -10, 5, .6], [-20, -200, 26, 20, 8, .75], [-60, -170, -96, 260, 10, .8], [-86, -150, -138, 330, 6, .55], [-110, -140, -166, 180, 8, .6]]) { c.globalAlpha = o; wisp(c, x, y, x1 + sw(x, .2), y1, w, x > -30 ? -16 : 26, C.hairL); } c.globalAlpha = .5; wisp(c, -178, 40, -190 + sw(1, 1), 380, 7, 8, '#3f7f98'); c.restore();
  } else {
    path(c, c => curve(c, [[124, -70], [104, -186], [0, -240], [-122, -204], [-186, -80], [-166, 60], [-104, 140], [-62, 40], [-20, -10], [50, -84]]), C.hair, L, lw);
    for (const [a, b, d, e, k] of [[-120, 60, -172, 118, 10], [-150, -20, -204, 46, 12], [-160, -90, -220, -40, 14], [-130, -160, -204, -134, 14], [-86, -204, -164, -212, 14], [-30, -226, -96, -260, 12], [40, -220, 6, -272, 10]]) lock(c, a, b, d + sw(a, .12), e, 56, -k, C.hair, L, lw * .75);
    path(c, c => curve(c, [[96, -160], [0, -232], [-116, -192], [-172, -80], [-140, 50], [-100, 60], [-40, -60]]), C.hair);
    lock(c, -36, -70, -28 + sw(1, .15), 86, 44, 10, C.hair, C.strand); lock(c, 40, -180, 142 + sw(2, .2), 2, 66, -30, C.hair, C.strand); lock(c, 20, -180, 100 + sw(3, .25), 26, 62, -20, C.hair, C.strand); lock(c, 0, -170, 44 + sw(4, .25), 14, 62, -14, C.hair, C.strand);
    c.save(); c.globalCompositeOperation = 'screen'; for (let i = 0; i < 15; i++) { const a = -2.8 + i * .13, r = hash(i + 5), l = 12 + r * 18; c.save(); c.translate(-20 + cos(a) * 146, sin(a) * 154); c.rotate(a + Math.PI / 2 + .1); c.globalAlpha = .28 + .3 * hash(i * 3); path(c, c => c.ellipse(0, 0, 6.5, l, 0, 0, TAU), C.hairL); c.restore(); } c.restore();
  }
  if (o.cig) {
    path(c, c => { c.moveTo(132, 116); c.lineTo(232, 128); c.lineTo(231, 140); c.lineTo(131, 128); c.closePath(); }, '#f6f1e8', L, 2);
    path(c, c => { c.moveTo(132, 116); c.lineTo(162, 120); c.lineTo(161, 132); c.lineTo(131, 128); c.closePath(); }, '#d08d4d', L, 2);
    path(c, c => c.rect(226, 128, 9, 12), '#ff6a2b');
  }
  c.restore(); c.restore();
}

// ---------- 손 ----------
// 손목이 원점, 손가락이 +x 방향
function hand(c, who, o = {}) {
  const C = PAL[who], cu = o.curl || 0, sp = o.spread == null ? .1 : o.spread, segs = [];
  const fing = (x, y, a, l, w, k) => { const x1 = x + cos(a) * l * .52, y1 = y + sin(a) * l * .52, b = a + k; segs.push([x, y, x1, y1, w], [x1, y1, x1 + cos(b) * l * .48, y1 + sin(b) * l * .48, w * .88]); return [x1 + cos(b) * l * .48, y1 + sin(b) * l * .48]; };
  fing(20, -26, -.75 - sp, 92, 27, .45 + cu * .2);
  const tips = [fing(92, -30, -sp * 1.2 - .06, 112, 24, cu * .8 + .10), fing(98, -8, -sp * .3, 122, 24, cu + .10), fing(94, 15, sp * .6 + .04, 112, 23, cu * 1.2 + .10), fing(84, 35, sp * 1.5 + .1, 88, 20, cu * 1.4 + .10)];
  const palm = c => curve(c, [[-60, -28], [10, -40], [70, -44], [106, -28], [108, 12], [90, 42], [40, 44], [-10, 32], [-60, 28]]);
  c.lineCap = 'round';
  for (const pass of [0, 1]) {
    path(c, palm, C.skin, pass ? null : C.line, 7);
    for (const s of segs) path(c, c => { c.moveTo(s[0], s[1]); c.lineTo(s[2], s[3]); }, null, pass ? C.skin : C.line, s[4] + (pass ? 0 : 7));
  }
  c.globalAlpha = .5; for (const y of [-19, 4, 26]) path(c, c => { c.moveTo(92, y); c.lineTo(122, y + 1); }, null, C.shade, 3); c.globalAlpha = 1;
  // 소매
  path(c, c => { c.moveTo(-34, -48); c.quadraticCurveTo(-22, 0, -34, 48); c.lineTo(-900, 120); c.lineTo(-900, -120); c.closePath(); }, C.top, C.line, 4);
  path(c, c => { c.moveTo(-70, -51); c.quadraticCurveTo(-58, 0, -70, 51); }, null, C.topD, 4);
  return tips;
}

// ---------- 전신 (키 720 단위, 발이 원점) ----------
function figure(c, who, o = {}) {
  const her = who === 'her', C = pal(c, who), L = C.line, t = o.t || 0, s = (o.h || 600) / 720 * (her ? .94 : 1);
  c.save(); c.translate(o.x, o.y); c.scale(s * (o.flip ? -1 : 1), s);
  const lw = 3.2, ph = o.phase || 0, walk = o.walk || 0, run = o.run || 0;
  const limb = (x, y, a, l1, b, l2, w, w2, col, foot) => {
    const x1 = x + sin(a) * l1, y1 = y + cos(a) * l1, x2 = x1 + sin(b) * l2, y2 = y1 + cos(b) * l2;
    for (const p of [0, 1]) {
      path(c, c => { c.moveTo(x, y); c.lineTo(x1, y1); }, null, p ? col : L, w + (p ? 0 : lw * 2));
      path(c, c => { c.moveTo(x1, y1); c.lineTo(x2, y2); }, null, p ? col : L, w2 + (p ? 0 : lw * 2));
    }
    if (foot != null) { c.save(); c.translate(x2, y2); c.rotate(foot); path(c, c => { c.moveTo(-17, -14); c.lineTo(15, -14); c.quadraticCurveTo(46, 0, 50, 15); c.lineTo(-19, 15); c.closePath(); }, C.shoe, L, lw); c.restore(); }
    return [x2, y2];
  };
  if (o.view === 'back') {
    const b = Math.abs(sin(ph)) * 7 * walk; c.translate(0, -b);
    for (const q of [-1, 1]) { const l = Math.max(0, sin(ph) * q) * 24 * walk; path(c, c => { c.moveTo(q * 24, -360); c.lineTo(q * 25, -22 - l); }, null, L, 46); path(c, c => { c.moveTo(q * 24, -360); c.lineTo(q * 25, -22 - l); }, null, C.leg, 40); path(c, c => c.ellipse(q * 27, -12 - l, 24, 13, 0, 0, TAU), C.shoe, L, lw); }
    const arm = q => { const a = (q < 0 ? o.armL : o.armR); const an = a == null ? q * .12 + sin(ph) * .05 * walk : a; const e = limb(q * 70, -575, an, 125, an + (q < 0 ? o.elbL || 0 : o.elbR || 0), 118, 42, 34, C.top); path(c, c => c.arc(e[0], e[1] + 4, 15, 0, TAU), C.skin, L, lw); return e; };
    arm(-1); arm(1);
    const hem = her ? -205 : -330, sw = sin(t * 2) * 6 + (o.wind || 0) * 24;
    path(c, c => { c.moveTo(-30, -612); c.bezierCurveTo(-76, -606, -92, -580, -90, -540); c.lineTo(-(her ? 62 : 74), -430); c.lineTo(-(her ? 100 : 80) + sw, hem); c.quadraticCurveTo(sw, hem + 16, (her ? 100 : 80) + sw, hem); c.lineTo(her ? 62 : 74, -430); c.lineTo(90, -540); c.bezierCurveTo(92, -580, 76, -606, 30, -612); c.closePath(); }, C.top, L, lw);
    path(c, c => { c.moveTo(0, -560); c.quadraticCurveTo(4, -420, sw * .8, hem + 6); }, null, C.topD, 3);
    if (her) path(c, c => { c.moveTo(-66, -432); c.lineTo(66, -432); }, null, C.topD, 9);
    c.save(); c.translate(0, -664); c.rotate(o.tilt || 0); c.scale(.25, .25);
    if (!her) path(c, c => c.rect(-54, 120, 108, 130), C.skin, L, 12);
    const w = i => sin(t * 1.8 + i) * 12 + (o.wind || 0) * 90;
    path(c, c => curve(c, her ? [[0, -238], [150, -190], [196, -20], [204, 180], [200 + w(1), 430], [70 + w(2), 470], [-70 + w(3), 470], [-200 + w(4), 430], [-204, 180], [-196, -20], [-150, -190]] : [[0, -240], [150, -190], [190, -30], [168, 110], [90, 200], [-90, 200], [-168, 110], [-190, -30], [-150, -190]]), C.hair, L, 12);
    if (!her) for (const [a, b, d, e] of [[-70, -210, -110, -270], [40, -220, 70, -275], [150, -110, 214, -120], [-150, -110, -212, -108]]) lock(c, a, b, d, e, 70, 8, C.hair, L, 10);
    for (let i = -2; i <= 2; i++) path(c, c => { c.moveTo(i * 24, -170); c.quadraticCurveTo(i * 60, 40, i * 62 + w(i) * .7, her ? 420 : 150); }, null, C.hairD, 9);
    c.restore(); c.restore(); return;
  }
  // 옆모습
  const sitF = o.pose === 'floor', sitC = o.pose === 'chair';
  const hipY = sitF ? -44 : sitC ? -235 : -372 + (walk || run ? Math.abs(cos(ph)) * 9 - 4 - run * 14 : 0), lean = o.lean == null ? (sitF ? -.22 : run * .3 + walk * .04) : o.lean;
  const sx = sin(lean) * 222, sy = hipY - cos(lean) * 222;
  const leg = q => {
    if (sitF) return limb(q * 4, hipY, 2.45 + q * .16, 176, -.10 + q * .14, 168, 50, 38, C.leg, 0);
    if (sitC) return limb(0, hipY, 1.5 + q * .04, 170, .06 + q * .2, 214, 50, 38, C.leg, 0);
    const amp = walk * .46 + run * .78, a = sin(ph + (q > 0 ? 0 : Math.PI)) * amp, kn = Math.max(0, cos(ph + (q > 0 ? 0 : Math.PI))) * (walk * .75 + run * 1.45) + run * .2;
    return limb(0, hipY, a, 176, a - kn, 184, 50, 38, C.leg, (a - kn) * -.6);
  };
  const arm = (q, a, e) => {
    const sw = sin(ph + (q > 0 ? Math.PI : 0)) * (walk * .42 + run * .95);
    if (a == null) a = sitF ? 1.25 : sw + lean * .3; if (e == null) e = sitF ? .45 : .14 + run * 1.35 + Math.max(0, sw) * .4;
    const p = limb(sx, sy + 26, a, 122, a + e, 112, 42, 32, q > 0 ? C.top : C.topD);
    path(c, c => c.arc(p[0] + sin(a + e) * 10, p[1] + cos(a + e) * 10, 15, 0, TAU), C.skin, L, lw); return p;
  };
  arm(-1, o.armB, o.elbB); leg(-1); leg(1);
  const fl = (o.wind || 0) * 55 + run * 45 + sin(t * 3) * 5;
  path(c, c => {
    const hem = her && !sitF && !sitC ? 160 : 34;
    c.moveTo(sx - 16, sy - 6); c.bezierCurveTo(sx - 54, sy + 8, sx - 60, sy + 70, -44 + sx * .4, hipY - 90);
    c.lineTo(-50 - (hem > 100 ? 24 + fl : 0), hipY + hem - (hem > 100 ? fl * .4 : 0)); c.quadraticCurveTo(0, hipY + hem + 12, 46 + (hem > 100 ? 14 - fl * .2 : 0), hipY + hem);
    c.lineTo(40 + sx * .4, hipY - 90); c.bezierCurveTo(sx + 58, sy + 90, sx + 50, sy + 20, sx + 16, sy - 6); c.closePath();
  }, C.top, L, lw);
  if (her) path(c, c => { c.moveTo(-46 + sx * .3, hipY - 62); c.lineTo(42 + sx * .3, hipY - 62); }, null, C.topD, 8);
  c.save(); c.translate(sx + sin(lean) * 72 + 4, sy - 68); c.scale(.25, .25); c.rotate((o.tilt || 0) + lean * .35);
  profile(c, who, { t, wind: o.wind || run * .8, close: o.close, headOnly: true, lw: 11, brow: o.brow, smile: o.smile, cig: o.cig, tear: o.tear }); c.restore();
  const p = arm(1, o.armF, o.elbF);
  if (o.phone) { c.save(); c.translate(p[0] + 14, p[1] - 14); c.rotate(-.35); path(c, c => c.roundRect(-9, -34, 16, 58, 5), '#171b2a', '#0c0e18', 2); path(c, c => c.rect(-11, -28, 4, 46), '#bfe3ff'); c.restore(); }
  if (o.hold) { c.save(); c.translate(p[0] + 10, p[1]); o.hold(c); c.restore(); }
  c.restore();
}
