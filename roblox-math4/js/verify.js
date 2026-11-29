// 문제 데이터 점검 — 12개 과정 × 72개 단원의 모든 문제를 검사합니다.
// 화면(DOM)에 기대지 않으므로 브라우저 콘솔에서도, Node 없이 quickjs에서도 그대로 돌릴 수 있어요.

/** 화면에 보이는 글자만 뽑고, 분수 표시(<span class="fr">)는 ‘3/4’로 바꿉니다. */
export function plainText(html) {
  let s = String(html == null ? '' : html);
  s = s.replace(/<span class="fr"><i>([^<]*)<\/i><b>([^<]*)<\/b><\/span>/g, (m, a, b) => `${a}/${b}`);
  s = s.replace(/<[^>]*>/g, '');
  s = s.replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  return s.replace(/\s+/g, ' ').trim();
}

/** 숫자로 읽을 수 있으면 숫자로 (1과 2/6 → 1.3333, 3/4 → 0.75, 12cm → 12) */
export function valueOf(html) {
  const t = plainText(html);
  const mixed = t.match(/^(-?\d+)\s*과\s*(-?[\d.]+)\s*\/\s*(-?[\d.]+)/);
  if (mixed && Number(mixed[3]) !== 0) return Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3]);
  const frac = t.match(/^(-?[\d.]+)\s*\/\s*(-?[\d.]+)$/);
  if (frac && Number(frac[2]) !== 0) return Number(frac[1]) / Number(frac[2]);
  const num = t.match(/^(-?[\d,]+(?:\.\d+)?)\s*(?:cm|m|km|L|mL|kg|g|개|명|권|초|분|시간|도|%|℃|칸|배|cm²|cm³|m²|m³)?$/);
  if (num) return Number(num[1].replace(/,/g, ''));
  return null;
}

/** <svg>…</svg> 짜임새가 맞는지 아주 단순하게 확인 */
function svgProblem(fig) {
  if (!fig) return null;
  if (!fig.includes('<svg')) return '그림이 <svg 로 시작하지 않아요';
  if (!fig.includes('</svg>')) return '</svg> 로 닫히지 않았어요';
  if (!fig.includes('viewBox')) return 'viewBox 가 없어요';
  const opens = (fig.match(/<svg/g) || []).length;
  const closes = (fig.match(/<\/svg>/g) || []).length;
  if (opens !== closes) return `svg 개수가 맞지 않아요 (${opens}/${closes})`;
  let depth = 0;
  const re = /<(\/?)([a-zA-Z][\w:-]*)([^>]*)>/g;
  let m;
  while ((m = re.exec(fig))) {
    const closing = m[1] === '/';
    const tag = m[2].toLowerCase();
    const selfClose = /\/\s*$/.test(m[3]);
    if (['br', 'img', 'path', 'circle', 'line', 'rect', 'polygon', 'polyline', 'ellipse', 'stop', 'use'].includes(tag) && !closing) continue;
    if (selfClose) continue;
    depth += closing ? -1 : 1;
    if (depth < 0) return `닫는 태그가 먼저 나와요 (${tag})`;
  }
  if (depth !== 0) return `태그가 ${depth}개 열린 채 끝나요`;
  if (/undefined|NaN|\[object/.test(fig)) return '그림에 undefined/NaN 이 섞였어요';
  return null;
}

/**
 * @param {Array} courses [{key, label, title, units:[{id,name,problems}], problems:[...]}]
 */
export function verifyCourses(courses) {
  const errors = [];
  const warnings = [];
  const seenIds = new Set();
  const stats = { courses: 0, units: 0, problems: 0, figures: 0, byCourse: [] };

  courses.forEach(c => {
    stats.courses += 1;
    const base = `${c.key}`;
    if (!c.key || !c.label || !c.title) errors.push(`${base}: 과정 정보(키·이름)가 비었어요`);
    if (!Array.isArray(c.units) || c.units.length !== 6) errors.push(`${base}: 단원이 6개가 아니에요 (${c.units ? c.units.length : 0})`);
    const unitIds = new Set();
    let courseCount = 0;

    (c.units || []).forEach(u => {
      stats.units += 1;
      if (!u.name) errors.push(`${base}: 단원 이름이 비었어요 (id ${u.id})`);
      if (!(u.id >= 1 && u.id <= 6)) errors.push(`${base}: 단원 번호가 이상해요 (${u.id})`);
      if (unitIds.has(u.id)) errors.push(`${base}: 단원 번호가 겹쳐요 (${u.id})`);
      unitIds.add(u.id);
      const list = (c.problems || []).filter(p => p.unit === u.id);
      if (list.length < 6) errors.push(`${base} ${u.id}단원: 문제가 ${list.length}개뿐이에요 (6개 이상 필요)`);
      const dist = [0, 0, 0, 0];

      list.forEach(p => {
        stats.problems += 1;
        courseCount += 1;
        const where = `${c.key} ${p.id || '(id 없음)'}`;
        if (!p.id) errors.push(`${where}: 문제 id 가 없어요`);
        else if (seenIds.has(p.id)) errors.push(`${where}: 문제 id 가 겹쳐요`);
        seenIds.add(p.id);
        if (p.unit !== u.id) errors.push(`${where}: 단원 번호가 맞지 않아요`);
        if (!plainText(p.tag)) errors.push(`${where}: 꼬리표가 비었어요`);
        if (!plainText(p.q)) errors.push(`${where}: 문제 내용이 비었어요`);
        if (/undefined|NaN|\[object/.test(plainText(p.q))) errors.push(`${where}: 문제에 undefined/NaN 이 섞였어요`);
        if (!Array.isArray(p.choices) || p.choices.length !== 4) errors.push(`${where}: 보기가 4개가 아니에요`);
        if (!Number.isInteger(p.answer) || p.answer < 0 || p.answer > 3) errors.push(`${where}: 정답 번호가 0~3 이 아니에요 (${p.answer})`);
        if (!plainText(p.explain)) errors.push(`${where}: 해설이 비었어요`);
        else if (plainText(p.explain).length < 10) warnings.push(`${where}: 해설이 너무 짧아요`);

        const texts = [];
        const values = [];
        (p.choices || []).forEach((ch, i) => {
          const t = plainText(ch);
          if (!t) errors.push(`${where}: ${i + 1}번 보기가 비었어요`);
          if (/undefined|NaN|\[object/.test(t)) errors.push(`${where}: ${i + 1}번 보기에 undefined/NaN 이 섞였어요`);
          if (texts.includes(t)) errors.push(`${where}: 보기가 중복돼요 (“${t}”)`);
          texts.push(t);
          const v = valueOf(ch);
          if (v !== null) {
            if (values.includes(v)) errors.push(`${where}: 보기 값이 중복돼요 (“${t}” = ${Math.round(v * 1000) / 1000})`);
            values.push(v);
          }
        });
        if (p.fig) {
          stats.figures += 1;
          const bad = svgProblem(p.fig);
          if (bad) errors.push(`${where}: 그림 문제 — ${bad}`);
        } else if (stats.figures >= 0) { /* 그림 없는 문제도 많아요 */ }
        if (p.answer >= 0 && p.answer < 4) dist[p.answer] += 1;
      });

      // 정답 번호가 한쪽에 몰리면 알려 줍니다(오류는 아님)
      const max = Math.max(...dist);
      if (list.length >= 6 && max / list.length > 0.6) {
        warnings.push(`${base} ${u.id}단원: 정답 번호가 ${dist.indexOf(max)}번에 ${max}/${list.length} 몰려 있어요`);
      }
    });

    stats.byCourse.push({ key: c.key, units: (c.units || []).length, problems: courseCount });
    if (courseCount !== (c.problems || []).length) warnings.push(`${base}: 문제 수 계산이 맞지 않아요`);
  });

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    stats,
  };
}
