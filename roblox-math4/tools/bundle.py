"""아주 작은 ES 모듈 묶음기 — import/export 줄만 걷어내고 파일을 순서대로 이어 붙입니다.
   Node 없이 quickjs로 문제 데이터를 점검하기 위해 씁니다.

   파일마다 이름이 겹치는 지역 변수(const U 등)가 있어서, 파일 하나를 IIFE로 감싸고
   내보내던 이름만 globalThis에 올립니다.
"""
import re
import pathlib

EXPORT_DECL = re.compile(r'^\s*export\s+(?:const|let|var|function|class)\s+([A-Za-z_$][\w$]*)', re.M)


def strip_module(src: str) -> str:
    out = []
    skipping = False
    for line in src.splitlines():
        if skipping:
            # 여러 줄에 걸친 import { ... } from '...' 의 나머지 줄
            if re.search(r"['\"]\s*;?\s*$", line):
                skipping = False
            continue
        if re.match(r'^\s*import\s', line):
            if not re.search(r"['\"]\s*;?\s*$", line):
                skipping = True
            continue
        if re.match(r'^\s*export\s*\{', line):
            continue
        line = re.sub(r'^(\s*)export\s+default\s+', r'\1', line)
        line = re.sub(r'^(\s*)export\s+', r'\1', line)
        out.append(line)
    return "\n".join(out)


def wrap(src: str) -> str:
    names = EXPORT_DECL.findall(src)
    body = strip_module(src)
    expose = ', '.join(names)
    return (
        "(function(){\n"
        + body
        + f"\nObject.assign(globalThis, {{ {expose} }});\n"
        + "})();\n"
    )


def bundle(paths):
    return "\n\n".join(wrap(pathlib.Path(p).read_text(encoding='utf-8')) for p in paths)
