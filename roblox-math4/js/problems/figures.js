// 그림 도우미 — 문제에 들어가는 SVG 그림(분수·시계·그래프·도형·각도·블록)을 코드로 그립니다.
// 이 파일은 화면(DOM)에 의존하지 않으므로 Node 점검 스크립트에서도 그대로 쓸 수 있습니다.

/* ---------------------------------------------------------------- 기본 */
export const fr = (n, d) => `<span class="fr"><i>${n}</i><b>${d}</b></span>`;
export const mx = (w, n, d) => `${w}과 ${fr(n, d)}`;

export const svg = (inner, viewBox = '0 0 320 220') =>
  `<svg class="fig" viewBox="${viewBox}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">${inner}</svg>`;

const n1 = (v) => (Math.round(v * 10) / 10).toString();
const txt = (x, y, t, cls = 'fl') => `<text x="${n1(x)}" y="${n1(y)}" class="${cls}">${t}</text>`;

export function poly(pts, labels = [], { fill = '#eaf3ff', stroke = '#2f6fed', viewBox = '0 0 320 220' } = {}) {
  const body = `<polygon points="${pts.map(p => p.join(',')).join(' ')}" fill="${fill}" stroke="${stroke}" stroke-width="3.6" stroke-linejoin="round"/>`;
  const text = labels.map(l => txt(l.x, l.y, l.t, l.cls || 'fl')).join('');
  return svg(body + text, viewBox);
}

/* ---------------------------------------------------------------- 삼각형 · 사각형 */
export function tri(kind) {
  if (kind === 'equilateral') {
    return poly([[60, 190], [260, 190], [160, 32]], [
      { x: 78, y: 205, t: '5cm' }, { x: 244, y: 205, t: '5cm' }, { x: 160, y: 22, t: '5cm' },
      { x: 160, y: 168, t: '60°' }, { x: 84, y: 178, t: '60°' }, { x: 236, y: 178, t: '60°' },
    ]);
  }
  if (kind === 'isosceles') {
    return poly([[70, 190], [250, 190], [160, 34]], [
      { x: 82, y: 205, t: '4cm' }, { x: 245, y: 205, t: '7cm' }, { x: 160, y: 24, t: '7cm' },
    ]);
  }
  if (kind === 'acute') {
    return poly([[50, 185], [270, 185], [210, 40]], [
      { x: 160, y: 52, t: '70°' }, { x: 74, y: 174, t: '60°' }, { x: 246, y: 174, t: '50°' },
    ]);
  }
  if (kind === 'right') {
    const mark = '<path d="M60 158 L90 158 L90 188" class="fmark"/>';
    return poly([[60, 40], [60, 188], [268, 188]], [{ x: 108, y: 178, t: '90°' }]).replace('</svg>', mark + '</svg>');
  }
  if (kind === 'obtuse') {
    return poly([[40, 188], [280, 188], [128, 60]], [{ x: 128, y: 82, t: '100°' }]);
  }
  return '';
}

export function quad(kind) {
  if (kind === 'trapezoid') {
    return poly([[70, 60], [250, 60], [290, 180], [30, 180]], [{ x: 160, y: 45, t: '윗변' }, { x: 160, y: 198, t: '아랫변' }]);
  }
  if (kind === 'parallelogram') return poly([[90, 55], [270, 55], [230, 180], [50, 180]]);
  if (kind === 'rhombus') return poly([[160, 30], [280, 105], [160, 180], [40, 105]]);
  if (kind === 'rectangle') return poly([[60, 50], [260, 50], [260, 180], [60, 180]]);
  if (kind === 'square') return poly([[80, 45], [240, 45], [240, 205], [80, 205]]);
  return '';
}

/* ---------------------------------------------------------------- 분수 */
export function fractionBar(n, d, { w = 300, h = 66, x = 10, y = 76, showDivider = true } = {}) {
  const cw = w / d;
  let g = '';
  for (let i = 0; i < d; i++) {
    g += `<rect x="${n1(x + cw * i)}" y="${y}" width="${n1(cw)}" height="${h}" fill="${i < n ? '#ffd166' : '#ffffff'}" stroke="#2f6fed" stroke-width="2.4"/>`;
  }
  g += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="#1d4fd0" stroke-width="3.4"/>`;
  if (showDivider) g += txt(x, y - 14, '1 전체', 'fs');
  return svg(g, `0 0 ${w + 20} ${h + 40}`);
}

export function pie(n, d, { r = 78, cx = 160, cy = 110 } = {}) {
  let g = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#ffffff"/>`;
  const step = 360 / d;
  for (let i = 0; i < n; i++) {
    const a0 = (-90 + step * i) * Math.PI / 180;
    const a1 = (-90 + step * (i + 1)) * Math.PI / 180;
    const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
    const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
    const large = step > 180 ? 1 : 0;
    if (d === 1) {
      g += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#ffd166"/>`;
    } else {
      g += `<path d="M${cx} ${cy} L${n1(x0)} ${n1(y0)} A${r} ${r} 0 ${large} 1 ${n1(x1)} ${n1(y1)} Z" fill="#ffd166" stroke="#2f6fed" stroke-width="2"/>`;
    }
  }
  g += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#1d4fd0" stroke-width="3.4"/>`;
  return svg(g, `0 0 320 220`);
}

/* ---------------------------------------------------------------- 낱개 그림 */
export function icons(count, icon = '🍎', { per = 5, size = 30 } = {}) {
  const rows = Math.ceil(count / per);
  let g = '';
  for (let i = 0; i < count; i++) {
    const r = Math.floor(i / per), c = i % per;
    g += `<text x="${24 + c * size}" y="${46 + r * (size + 10)}" class="ficon">${icon}</text>`;
  }
  return svg(g, `0 0 ${24 + per * size + 16} ${40 + rows * (size + 10)}`);
}

/* ---------------------------------------------------------------- 시계 */
export function clock(h, m, { r = 84, cx = 160, cy = 112, numbers = true } = {}) {
  const ang = (deg) => (deg - 90) * Math.PI / 180;
  let g = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#ffffff" stroke="#1d4fd0" stroke-width="4"/>`;
  for (let i = 1; i <= 12; i++) {
    const a = ang(i * 30);
    const x1 = cx + Math.cos(a) * (r - 6), y1 = cy + Math.sin(a) * (r - 6);
    const x2 = cx + Math.cos(a) * (r - (i % 3 === 0 ? 16 : 11)), y2 = cy + Math.sin(a) * (r - (i % 3 === 0 ? 16 : 11));
    g += `<line x1="${n1(x1)}" y1="${n1(y1)}" x2="${n1(x2)}" y2="${n1(y2)}" stroke="#94a3b8" stroke-width="${i % 3 === 0 ? 4 : 2.4}"/>`;
    if (numbers) {
      const tx = cx + Math.cos(a) * (r - 30), ty = cy + Math.sin(a) * (r - 30);
      g += txt(tx, ty + 5, i, 'fnum');
    }
  }
  const hAng = ang(((h % 12) + m / 60) * 30);
  const mAng = ang(m * 6);
  g += `<line x1="${cx}" y1="${cy}" x2="${n1(cx + Math.cos(hAng) * (r * 0.48))}" y2="${n1(cy + Math.sin(hAng) * (r * 0.48))}" stroke="#10203a" stroke-width="8" stroke-linecap="round"/>`;
  g += `<line x1="${cx}" y1="${cy}" x2="${n1(cx + Math.cos(mAng) * (r * 0.76))}" y2="${n1(cy + Math.sin(mAng) * (r * 0.76))}" stroke="#2f6fed" stroke-width="5.4" stroke-linecap="round"/>`;
  g += `<circle cx="${cx}" cy="${cy}" r="6" fill="#10203a"/>`;
  return svg(g, '0 0 320 220');
}

/* ---------------------------------------------------------------- 수 모형(십진 블록) */
export function blocks({ h = 0, t = 0, o = 0 }) {
  let g = '';
  let x = 14;
  const top = 44;
  for (let i = 0; i < h; i++) {
    for (let a = 0; a < 10; a++) for (let b = 0; b < 10; b++) {
      g += `<rect x="${x + a * 4}" y="${top + b * 4}" width="4" height="4" fill="#93c5fd" stroke="none"/>`;
    }
    g += `<rect x="${x}" y="${top}" width="40" height="40" fill="none" stroke="#1d4fd0" stroke-width="2"/>`;
    g += txt(x + 20, top + 56, '100', 'fsx');
    x += 50;
  }
  for (let i = 0; i < t; i++) {
    g += `<rect x="${x}" y="${top}" width="9" height="40" fill="#bfdbfe" stroke="#1d4fd0" stroke-width="1.6"/>`;
    for (let b = 1; b < 10; b++) g += `<line x1="${x}" y1="${top + b * 4}" x2="${x + 9}" y2="${top + b * 4}" stroke="#1d4fd0" stroke-width="0.8"/>`;
    x += 13;
  }
  if (t) { g += txt(x - (13 * t) / 2 - 2, top + 56, '10', 'fsx'); x += 4; }
  for (let i = 0; i < o; i++) {
    g += `<rect x="${x}" y="${top + 31}" width="9" height="9" fill="#dbeafe" stroke="#1d4fd0" stroke-width="1.4"/>`;
    x += 11;
  }
  if (o) g += txt(x - (11 * o) / 2, top + 56, '1', 'fsx');
  return svg(g, `0 0 ${Math.max(200, x + 14)} 90`);
}

/* ---------------------------------------------------------------- 수직선 */
export function numberLine({ from = 0, to = 10, step = 1, marks = [], label = '', arrowEnd = true } = {}) {
  const W = 320, L = 30, R = 290, y = 110;
  const span = to - from;
  const xAt = (v) => L + ((v - from) / span) * (R - L);
  let g = `<line x1="${L - 12}" y1="${y}" x2="${R + 12}" y2="${y}" stroke="#10203a" stroke-width="3"/>`;
  if (arrowEnd) g += `<path d="M${R + 12} ${y} l-12 -6 l0 12 z" fill="#10203a"/>`;
  const count = Math.round(span / step);
  for (let i = 0; i <= count; i++) {
    const v = from + i * step;
    const x = xAt(v);
    g += `<line x1="${n1(x)}" y1="${y - 7}" x2="${n1(x)}" y2="${y + 7}" stroke="#10203a" stroke-width="2.4"/>`;
    g += txt(x, y + 26, v, 'fx');
  }
  marks.forEach(mk => {
    const v = typeof mk === 'number' ? mk : mk.v;
    const x = xAt(v);
    g += `<circle cx="${n1(x)}" cy="${y}" r="6" fill="#e5484d"/>`;
    if (typeof mk !== 'number' && mk.t) g += txt(x, y - 30, mk.t, 'fsx');
  });
  return svg(g + (label ? txt(160, 30, label, 'fs') : ''), '0 0 320 160');
}

/* ---------------------------------------------------------------- 막대그래프 */
export function barGraph({ labels, values, unit = '', color = '#2f6fed', max = null }) {
  const W = 340, H = 240, L = 62, R = 24, T = 34, B = 46;
  const pw = W - L - R, ph = H - T - B;
  const yMax = max || niceMax(Math.max(...values));
  const bw = (pw / labels.length) * 0.56;
  const xAt = (i) => L + (pw / labels.length) * (i + 0.5);
  const yAt = (v) => T + ph - (v / yMax) * ph;
  let g = '';
  const steps = 4;
  for (let k = 0; k <= steps; k++) {
    const v = (yMax / steps) * k;
    const y = yAt(v);
    g += `<line x1="${L}" y1="${n1(y)}" x2="${W - R}" y2="${n1(y)}" class="fgrid"/>`;
    g += `<text x="${L - 8}" y="${n1(y + 5)}" class="fy" text-anchor="end">${n1(v)}</text>`;
  }
  g += `<line x1="${L}" y1="${T}" x2="${L}" y2="${T + ph}" class="fax"/>`;
  g += `<line x1="${L}" y1="${T + ph}" x2="${W - R}" y2="${T + ph}" class="fax"/>`;
  values.forEach((v, i) => {
    const x = xAt(i) - bw / 2;
    const y = yAt(v);
    g += `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(bw)}" height="${n1(T + ph - y)}" fill="${color}" opacity="0.9" rx="4"/>`;
    g += txt(xAt(i), y - 9, v, 'fv');
    g += txt(xAt(i), T + ph + 24, labels[i], 'fx');
  });
  if (unit) g += `<text x="${L}" y="20" class="fun">단위: ${unit}</text>`;
  return svg(g, `0 0 ${W} ${H}`);
}

/* ---------------------------------------------------------------- 그림그래프 */
export function pictograph({ labels, values, icon = '🍎', unit = '개', per = 1 }) {
  const W = 360, L = 78, T = 30, rowH = 34;
  const H = T + labels.length * rowH + 26;
  let g = '';
  labels.forEach((lab, i) => {
    const y = T + i * rowH + 12;
    g += `<text x="${L - 10}" y="${y + 5}" class="fx" text-anchor="end">${lab}</text>`;
    for (let k = 0; k < values[i] / per; k++) {
      g += `<text x="${L + 8 + k * 22}" y="${y + 6}" class="ficon">${icon}</text>`;
    }
  });
  g += `<line x1="${L}" y1="${T}" x2="${L}" y2="${T + labels.length * rowH}" class="fax"/>`;
  g += txt(L + 8, T + labels.length * rowH + 22, `* ${icon} 1개 = ${per}${unit}`, 'fun2');
  return svg(g, `0 0 ${W} ${H}`);
}

/* ---------------------------------------------------------------- 각도 */
export function angleFig(deg, { label = null, r = 66 } = {}) {
  const cx = 118, cy = 176;
  const rad = (deg * Math.PI) / 180;
  const x2 = cx + Math.cos(-rad) * 178, y2 = cy + Math.sin(-rad) * 178;
  const ax0 = cx + r, ay0 = cy;
  const ax1 = cx + Math.cos(-rad) * r, ay1 = cy + Math.sin(-rad) * r;
  const large = deg > 180 ? 1 : 0;
  let g = `<line x1="${cx}" y1="${cy}" x2="300" y2="${cy}" stroke="#2f6fed" stroke-width="4" stroke-linecap="round"/>`;
  g += `<line x1="${cx}" y1="${cy}" x2="${n1(x2)}" y2="${n1(y2)}" stroke="#2f6fed" stroke-width="4" stroke-linecap="round"/>`;
  g += `<path d="M${n1(ax0)} ${n1(ay0)} A${r} ${r} 0 ${large} 0 ${n1(ax1)} ${n1(ay1)}" fill="none" stroke="#e8590c" stroke-width="3"/>`;
  if (label !== null) {
    const mid = -rad / 2;
    g += txt(cx + Math.cos(mid) * (r + 34), cy + Math.sin(mid) * (r + 34), label, 'fsx');
  }
  g += `<circle cx="${cx}" cy="${cy}" r="4" fill="#10203a"/>`;
  return svg(g, '0 0 320 200');
}

/* ---------------------------------------------------------------- 넓이 격자 */
export function gridArea(cols, rows, { cell = 20, label = '', unit = 'cm' } = {}) {
  const x0 = 40, y0 = 34;
  const w = cols * cell, h = rows * cell;
  let g = '';
  for (let a = 0; a < cols; a++) for (let b = 0; b < rows; b++) {
    g += `<rect x="${x0 + a * cell}" y="${y0 + b * cell}" width="${cell}" height="${cell}" fill="${(a + b) % 2 ? '#eaf3ff' : '#dbeafe'}" stroke="#93c5fd" stroke-width="0.8"/>`;
  }
  g += `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="none" stroke="#1d4fd0" stroke-width="3"/>`;
  if (label) {
    g += `<line x1="${x0}" y1="${y0 + h + 16}" x2="${x0 + w}" y2="${y0 + h + 16}" stroke="#47556e" stroke-width="2"/>`;
    g += txt(x0 + w / 2, y0 - 10, label, 'fs');
  }
  return svg(g, `0 0 ${w + 80} ${h + 80}`);
}

/* ---------------------------------------------------------------- 평면도형 */
export function shape(name, { fill = '#eaf3ff', stroke = '#2f6fed', label = '' } = {}) {
  const cx = 160, cy = 110;
  const P = (deg, r) => [cx + Math.cos((deg - 90) * Math.PI / 180) * r, cy + Math.sin((deg - 90) * Math.PI / 180) * r];
  const regular = (n, r = 82) => Array.from({ length: n }, (_, i) => P((360 / n) * i, r)).map(p => [n1(p[0]), n1(p[1])]);
  let pts = null;
  if (name === 'circle') {
    let g = `<circle cx="${cx}" cy="${cy}" r="82" fill="${fill}" stroke="${stroke}" stroke-width="3.6"/>`;
    if (label) g += txt(cx, cy + 5, label, 'fs');
    return svg(g);
  }
  if (name === 'square') pts = [[88, 28], [232, 28], [232, 172], [88, 172]];
  else if (name === 'rectangle') pts = [[46, 42], [274, 42], [274, 178], [46, 178]];
  else if (name === 'triangle') pts = [[160, 26], [278, 182], [42, 182]];
  else if (name === 'rightTriangle') pts = [[64, 34], [64, 182], [276, 182]];
  else if (name === 'trapezoid') pts = [[78, 46], [242, 46], [286, 178], [34, 178]];
  else if (name === 'parallelogram') pts = [[86, 42], [274, 42], [234, 178], [46, 178]];
  else if (name === 'rhombus') pts = [[160, 22], [282, 110], [160, 198], [38, 110]];
  else if (name === 'pentagon') pts = regular(5);
  else if (name === 'hexagon') pts = regular(6);
  else if (name === 'octagon') pts = regular(8);
  else if (name === 'star') {
    pts = [];
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 36 : 84;
      const p = P(i * 36, r);
      pts.push([n1(p[0]), n1(p[1])]);
    }
  } else pts = regular(6);
  const body = `<polygon points="${pts.map(p => p.join(',')).join(' ')}" fill="${fill}" stroke="${stroke}" stroke-width="3.6" stroke-linejoin="round"/>`;
  return svg(body + (label ? txt(160, 116, label, 'fs') : ''));
}

/* ---------------------------------------------------------------- 입체도형 */
export function solid(name) {
  const stroke = '#1d4fd0';
  const fill = '#eaf3ff';
  if (name === 'cube' || name === 'cuboid') {
    const w = name === 'cube' ? 120 : 150, d = name === 'cube' ? 40 : 34, h = name === 'cube' ? 110 : 84;
    const x = 70, y = 66;
    let g = `<polygon points="${x},${y} ${x + w},${y} ${x + w + d},${y - d} ${x + d},${y - d}" fill="#c7ddff" stroke="${stroke}" stroke-width="3"/>`;
    g += `<polygon points="${x},${y} ${x + w},${y} ${x + w},${y + h} ${x},${y + h}" fill="${fill}" stroke="${stroke}" stroke-width="3"/>`;
    g += `<polygon points="${x + w},${y} ${x + w + d},${y - d} ${x + w + d},${y + h - d} ${x + w},${y + h}" fill="#a9c9ff" stroke="${stroke}" stroke-width="3"/>`;
    const t = name === 'cube' ? '정육면체' : '직육면체';
    return svg(g + txt(160, 208, t, 'fs'));
  }
  if (name === 'cylinder') {
    let g = `<ellipse cx="160" cy="66" rx="66" ry="20" fill="#c7ddff" stroke="${stroke}" stroke-width="3"/>`;
    g += `<path d="M94 66 L94 168 A66 20 0 0 0 226 168 L226 66" fill="${fill}" stroke="${stroke}" stroke-width="3"/>`;
    g += `<ellipse cx="160" cy="168" rx="66" ry="20" fill="none" stroke="${stroke}" stroke-width="3" stroke-dasharray="7 6"/>`;
    return svg(g + txt(160, 208, '원기둥', 'fs'));
  }
  if (name === 'cone') {
    let g = `<path d="M160 34 L232 168 A72 20 0 0 1 88 168 Z" fill="${fill}" stroke="${stroke}" stroke-width="3"/>`;
    g += `<ellipse cx="160" cy="168" rx="72" ry="20" fill="none" stroke="${stroke}" stroke-width="3"/>`;
    return svg(g + txt(160, 208, '원뿔', 'fs'));
  }
  if (name === 'sphere') {
    let g = `<circle cx="160" cy="112" r="76" fill="${fill}" stroke="${stroke}" stroke-width="3"/>`;
    g += `<ellipse cx="160" cy="112" rx="76" ry="26" fill="none" stroke="${stroke}" stroke-width="2.4" stroke-dasharray="6 6"/>`;
    return svg(g + txt(160, 208, '구', 'fs'));
  }
  if (name === 'pyramid') {
    let g = `<polygon points="160,30 276,176 44,176" fill="${fill}" stroke="${stroke}" stroke-width="3"/>`;
    g += `<polyline points="44,176 160,196 276,176" fill="none" stroke="${stroke}" stroke-width="3"/>`;
    g += `<line x1="160" y1="30" x2="160" y2="196" stroke="${stroke}" stroke-width="2" stroke-dasharray="6 5"/>`;
    return svg(g + txt(160, 214, '각뿔', 'fs'));
  }
  if (name === 'prism') {
    let g = `<polygon points="110,46 230,46 230,160 110,160" fill="${fill}" stroke="${stroke}" stroke-width="3"/>`;
    g += `<polygon points="110,46 70,72 70,186 110,160" fill="#c7ddff" stroke="${stroke}" stroke-width="3"/>`;
    g += `<polygon points="70,186 110,160 230,160 190,186" fill="#a9c9ff" stroke="${stroke}" stroke-width="3"/>`;
    return svg(g + txt(160, 214, '각기둥', 'fs'));
  }
  return svg('');
}

/* ---------------------------------------------------------------- 자 */
export function ruler(len = 10, { objLabel = '', objLen = 6 } = {}) {
  const W = 340, L = 30, y = 120;
  const px = (W - 60) / len;
  let g = `<rect x="${L}" y="${y}" width="${W - 60}" height="52" fill="#fff59d" stroke="#b45309" stroke-width="2.4" rx="4"/>`;
  for (let i = 0; i <= len; i++) {
    const x = L + i * px;
    const th = i % 5 === 0 ? 16 : 10;
    g += `<line x1="${x}" y1="${y}" x2="${x}" y2="${y + th}" stroke="#7c2d12" stroke-width="2"/>`;
    if (i % 1 === 0) g += `<text x="${x}" y="${y + 34}" class="fy" text-anchor="middle">${i}</text>`;
  }
  g += `<line x1="${L}" y1="${y - 12}" x2="${L + objLen * px}" y2="${y - 12}" stroke="#e5484d" stroke-width="6" stroke-linecap="round"/>`;
  if (objLabel) g += txt(L + (objLen * px) / 2, y - 24, objLabel, 'fs');
  g += txt(W - 30, y + 74, 'cm', 'fun2');
  return svg(g, `0 0 ${W} 200`);
}

/* ---------------------------------------------------------------- 표 */
export function tableFig({ head = [], rows = [], caption = '' }) {
  const cols = head.length;
  const w = 300, cw = w / cols;
  const rh = 34, top = 16;
  const H = top + rh * (rows.length + 1) + (caption ? 26 : 8);
  let g = '';
  head.forEach((h, i) => {
    g += `<rect x="${10 + i * cw}" y="${top}" width="${cw}" height="${rh}" fill="#dbeafe" stroke="#1d4fd0" stroke-width="2"/>`;
    g += txt(10 + i * cw + cw / 2, top + rh / 2 + 6, h, 'fx');
  });
  rows.forEach((r, ri) => {
    r.forEach((c, ci) => {
      g += `<rect x="${10 + ci * cw}" y="${top + rh * (ri + 1)}" width="${cw}" height="${rh}" fill="#ffffff" stroke="#93c5fd" stroke-width="1.6"/>`;
      g += txt(10 + ci * cw + cw / 2, top + rh * (ri + 1) + rh / 2 + 6, c, 'fx');
    });
  });
  if (caption) g += txt(160, H - 6, caption, 'fs');
  return svg(g, `0 0 320 ${H}`);
}

/* ---------------------------------------------------------------- 꺾은선그래프 */
export function lineGraph({ labels, values, unit = '', color = '#2f6fed' }) {
  const W = 340, H = 240, L = 66, R = 26, T = 36, B = 46;
  const pw = W - L - R, ph = H - T - B;
  const yMax = niceMax(Math.max(...values));
  const xAt = i => L + (pw * i) / Math.max(1, labels.length - 1);
  const yAt = v => T + ph - (v / yMax) * ph;
  let g = '';
  for (let k = 0; k <= 4; k++) {
    const v = (yMax / 4) * k;
    const y = yAt(v);
    g += `<line x1="${L}" y1="${n1(y)}" x2="${W - R}" y2="${n1(y)}" class="fgrid"/>`;
    g += `<text x="${L - 8}" y="${n1(y + 5)}" class="fy" text-anchor="end">${n1(v)}</text>`;
  }
  g += `<line x1="${L}" y1="${T}" x2="${L}" y2="${T + ph}" class="fax"/>`;
  g += `<line x1="${L}" y1="${T + ph}" x2="${W - R}" y2="${T + ph}" class="fax"/>`;
  const pts = values.map((v, i) => `${n1(xAt(i))},${n1(yAt(v))}`).join(' ');
  g += `<polyline points="${pts}" fill="none" stroke="${color}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>`;
  values.forEach((v, i) => {
    g += `<circle cx="${n1(xAt(i))}" cy="${n1(yAt(v))}" r="5" fill="#ffffff" stroke="${color}" stroke-width="3.4"/>`;
    const lift = i === 0 ? 17 : 13;
    const dx = i === 0 ? 7 : (i === values.length - 1 ? -7 : 0);
    g += `<text x="${n1(xAt(i) + dx)}" y="${n1(yAt(v) - lift)}" class="fv">${v}</text>`;
    g += `<text x="${n1(xAt(i))}" y="${T + ph + 24}" class="fx">${labels[i]}</text>`;
  });
  if (unit) g += `<text x="${L}" y="20" class="fun">단위: ${unit}</text>`;
  return svg(g, `0 0 ${W} ${H}`);
}

/* ---------------------------------------------------------------- 도우미 */
function niceMax(v) {
  const step = v <= 10 ? 2 : v <= 20 ? 5 : v <= 50 ? 10 : v <= 100 ? 20 : v <= 200 ? 50 : 100;
  return Math.ceil((v + 0.001) / step) * step;
}
