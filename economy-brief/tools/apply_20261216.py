#!/usr/bin/env python3
"""tools/apply_20261216.py — build_20261216.js 의 변경 내용을 briefing_data.js 에 적용.

quickjs 로 JS 조각을 실행하므로 이 환경에 node 가 없어도 됩니다.
"""
import pathlib
import sys

try:
    import quickjs
except ImportError:
    print("quickjs 필요: pip install quickjs")
    sys.exit(2)

ROOT = pathlib.Path(__file__).resolve().parent.parent
data_path = ROOT / "briefing_data.js"
script_path = ROOT / "tools" / "build_20261216.js"

raw = data_path.read_text(encoding="utf-8")
marker = "window.BRIEFING_DATA = "
head_end = raw.index(marker)
header = raw[:head_end]
json_text = raw[head_end + len(marker):].rstrip()
if json_text.endswith(";"):
    json_text = json_text[:-1]

ctx = quickjs.Context()
ctx.eval(f"globalThis.__raw = {json_text!r}".replace("\\\\", "\\\\"))
# 파이썬 repr 대신 JSON 문자열을 안전하게 넘긴다
ctx = quickjs.Context()
import json
ctx.eval("globalThis.__raw = " + json.dumps(json_text) + ";")
ctx.eval(script_path.read_text(encoding="utf-8"))
out = ctx.get("__out")
stats = ctx.get("__stats")

new_text = header + marker + out + ";\n"
data_path.write_text(new_text, encoding="utf-8")
print(f"written {data_path} ({len(new_text)} bytes)")
print(f"metrics/issues/strategies/pool/days = {stats}")
