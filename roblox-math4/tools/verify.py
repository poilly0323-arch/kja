#!/usr/bin/env python3
"""문제 데이터 점검 스크립트 — Node 없이 quickjs로 12개 과정·72개 단원 전체를 검사합니다.

    python3 tools/verify.py

- 모든 문제의 구조(보기 4개·정답 번호·해설), 보기 중복, SVG 짜임새를 확인합니다.
- 정답 번호가 한쪽에 몰린 단원은 경고로 알려 줍니다.
"""
import json
import pathlib
import sys

import quickjs

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'tools'))
from bundle import bundle  # noqa: E402

FILES = [
    'js/problems/figures.js',
    'js/problems/bank.js',
    'js/problems/lower1.js',
    'js/problems/lower2.js',
    'js/problems/lower3.js',
    'js/problems/grade4.js',
    'js/problems/grade42.js',
    'js/problems/upper5.js',
    'js/problems/upper6.js',
    'js/curriculum.js',
    'js/problems/index.js',
    'js/verify.js',
]

RUNNER = """
globalThis.OUT = (function () {
  const courses = COURSES.map(c => getCourse(c.key));
  const result = verifyCourses(courses);
  result.courseList = courses.map(c => ({ key: c.key, title: c.title, units: c.units.length, problems: c.problems.length }));
  return JSON.stringify(result);
})();
globalThis.PROBS = JSON.stringify((function () {
  const out = [];
  COURSES.forEach(c => {
    getCourse(c.key).problems.forEach(p => {
      out.push({ k: c.key, id: p.id, q: plainText(p.q), ch: p.choices.map(plainText), a: p.answer, av: valueOf(p.choices[p.answer]) });
    });
  });
  return out;
})());
"""

# ---- 두 수짜리 계산 문제는 실제로 계산해 봅니다 -------------------------------
import re  # noqa: E402

NUM = r'-?\d+(?:\.\d+)?'
FRAC = r'(\d+)\s*/\s*(\d+)'
MIX = r'(\d+)\s*과\s*' + FRAC

P_TWO = re.compile(rf'^\s*({NUM})\s*([+\-×÷])\s*({NUM})\s*=\s*\?\s*$')
P_FRAC = re.compile(rf'^\s*{FRAC}\s*([+\-×÷])\s*{FRAC}\s*=\s*\?\s*$')
P_MIX = re.compile(rf'^\s*{MIX}\s*([+\-×÷])\s*{FRAC}\s*=\s*\?\s*$')


def calc(a, op, b):
    if op == '+':
        return a + b
    if op == '-':
        return a - b
    if op == '×':
        return a * b
    if op == '÷':
        return None if b == 0 else a / b
    return None


def check_math(probs):
    bad = []
    checked = 0
    for p in probs:
        q = p['q'].replace(' ', ' ').strip()
        expect = None
        m = P_TWO.match(q)
        if m:
            expect = calc(float(m.group(1)), m.group(2), float(m.group(3)))
        else:
            m = P_FRAC.match(q)
            if m:
                a = int(m.group(1)) / int(m.group(2))
                b = int(m.group(4)) / int(m.group(5))
                expect = calc(a, m.group(3), b)
            else:
                m = P_MIX.match(q)
                if m:
                    a = int(m.group(1)) + int(m.group(2)) / int(m.group(3))
                    b = int(m.group(5)) / int(m.group(6))
                    expect = calc(a, m.group(4), b)
        if expect is None or p['av'] is None:
            continue
        checked += 1
        if abs(expect - p['av']) > 1e-6:
            bad.append(f"{p['id']}: {q} → 계산값 {round(expect, 4)}, 정답 표시 {p['ch'][p['a']]}")
    return checked, bad


def main():
    src = bundle([str(ROOT / f) for f in FILES])
    ctx = quickjs.Context()
    ctx.eval(src)
    ctx.eval(RUNNER)
    result = json.loads(ctx.eval('OUT'))
    probs = json.loads(ctx.eval('PROBS'))
    checked, math_bad = check_math(probs)

    stats = result['stats']
    print('=' * 62)
    print(f"과정 {stats['courses']}개 · 단원 {stats['units']}개 · 문제 {stats['problems']}개 · 그림 {stats['figures']}개")
    print('=' * 62)
    for c in result['courseList']:
        marks = ' '.join(f"{u['id']}{u['problems']}" for u in []) if False else ''
        print(f"  {c['key']:>4}  {c['title']:<10}  단원 {c['units']}  문제 {c['problems']:>3}")
    print('-' * 62)
    by = {b['key']: b['problems'] for b in stats['byCourse']}
    print('과정별 문제 수:', by)
    print(f"계산 문제 자동 확인: {checked}개")
    if math_bad:
        print(f"계산이 맞지 않는 문제 {len(math_bad)}건")
        for b in math_bad[:40]:
            print('  ✗', b)
    if result['warnings']:
        print(f"\n경고 {len(result['warnings'])}건")
        for w in result['warnings'][:40]:
            print('  ·', w)
    if result['errors'] or math_bad:
        print(f"\n오류 {len(result['errors'])}건")
        for e in result['errors'][:80]:
            print('  ✗', e)
        return 1
    print('\n✅ 모든 문제가 구조 점검을 통과했어요.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
