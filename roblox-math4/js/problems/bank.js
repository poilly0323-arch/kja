// 문제 묶음 만들기 — 교육과정 정의를 앱이 쓰는 형태로 펼칩니다.
// 단원: [이름, 이모지, 색, 한 줄 설명, 3D 장식]
// 문제: [단원, 꼬리표, 문제, 그림, 보기 4개, 정답 번호(0~3), 해설]

/** 보기 순서를 돌려 정답 위치가 한쪽에 몰리지 않게 합니다. (내용과 정답은 그대로) */
function rotateChoices(choices, answer, k) {
  if (!k) return { choices, answer };
  const out = choices.slice();
  for (let i = 0; i < k; i++) out.push(out.shift());
  return { choices: out, answer: (answer - k + 4) % 4 };
}

export function buildCourse(def) {
  const units = def.units.map((u, i) => ({
    id: i + 1,
    name: u[0],
    emoji: u[1],
    color: u[2],
    short: u[3],
    prop: u[4] || 'polygon',
  }));
  const counts = {};
  const problems = def.rows.map((row) => {
    const [unit, tag, q, fig, choices, answer, explain] = row;
    counts[unit] = (counts[unit] || 0) + 1;
    // 4-2 는 처음 만든 66문제 모양을 그대로 둡니다.
    const k = def.key === '4-2' ? 0 : (counts[unit] - 1) % 4;
    const turned = rotateChoices(choices, answer, k);
    return {
      id: `${def.key}-u${unit}-${String(counts[unit]).padStart(2, '0')}`,
      unit,
      tag,
      q,
      fig: fig || '',
      choices: turned.choices,
      answer: turned.answer,
      explain,
    };
  });
  units.forEach(u => { u.problems = problems.filter(p => p.unit === u.id).length; });
  return { key: def.key, units, problems };
}
