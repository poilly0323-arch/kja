#!/usr/bin/env python3
"""tools/run_verify.py — quickjs로 1인용 전환 점검을 돌립니다.

사용법:  python3 tools/run_verify.py
종료 코드 0이면 두 모드(fresh/legacy) 모두 통과.
"""
import datetime
import json
import pathlib
import sys

import quickjs

ROOT = pathlib.Path(__file__).resolve().parent.parent
FILES = [
    "tools/dom-shim.js",
    "characters.js",
    "data.js",
    "speech.js",
    "app.js",
    "tools/verify.js",
]


def legacy_state() -> dict:
    today = datetime.date.today().isoformat()
    return {
        "v": 1,
        "onboarded": True,
        "names": ["진아", "파트너"],
        "chars": ["nyang", "coco"],
        "charNames": ["냥냥", "코코"],
        "active": 1,
        "lang": "en",
        "xp": [120, 40],
        "streak": {"n": 3, "last": (datetime.date.today() - datetime.timedelta(days=1)).isoformat()},
        "prog": {
            "en": [{"en-u1-l1": {"correct": 5, "total": 7, "xp": 50, "at": 1}}, {}],
            "ja": [{}, {}],
        },
        "daily": {"date": today, "lessons": [1, 0], "mission": False, "unlocked": False},
        "demo": False,
        "together": True,
        "sound": True,
        "game": {
            "omok": {"wins": [2, 1], "plays": 5},
            "chess": {"wins": [1, 0], "plays": 3},
        },
    }


def run(mode: str) -> tuple[bool, str]:
    ctx = quickjs.Context()
    if mode == "legacy":
        # localStorage 값은 문자열이라서 한 번 더 감쌉니다 (JSON 문자열 안의 JSON)
        seed = json.dumps({"mochicoco_v1": json.dumps(legacy_state())}, ensure_ascii=True)
        ctx.eval(f"globalThis.__MODE__='legacy'; globalThis.__SEED_STORE__={seed};")
    else:
        ctx.eval("globalThis.__MODE__='fresh';")
    for rel in FILES:
        ctx.eval((ROOT / rel).read_text(encoding="utf-8"))
    report = ctx.get("__report")
    return ("\nRESULT OK" in f"\n{report}" if report else False), report or "(no report)"


def main() -> int:
    bad = 0
    for mode in ("fresh", "legacy"):
        passed, report = run(mode)
        print(f"===== MODE {mode} =====")
        print(report)
        if not passed:
            bad += 1
    print()
    print("ALL OK" if bad == 0 else f"{bad} mode(s) FAILED")
    return 0 if bad == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
