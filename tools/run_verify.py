#!/usr/bin/env python3
"""tools/run_verify.py — quickjs로 자체 점검을 돌립니다.

사용법:  python3 tools/run_verify.py
모드: fresh / legacy / limit / reset
종료 코드 0이면 네 모드 모두 통과.
"""
import datetime
import json
import pathlib
import sys

import quickjs

ROOT = pathlib.Path(__file__).resolve().parent.parent
FILES = [
    "tools/dom-shim.js",
    "curriculum.js",
    "data.js",
    "shop.js",
    "characters.js",
    "speech.js",
    "app.js",
    "tools/verify.js",
]

TODAY = datetime.date.today()
YESTERDAY = TODAY - datetime.timedelta(days=1)


def base_state(**extra) -> dict:
    st = {
        "v": 3,
        "onboarded": True,
        "name": "진아",
        "char": "mochi",
        "charName": "모찌",
        "lang": "en",
        "age": {"en": 7, "ja": 7},
        "xp": 0,
        "coins": 120,
        "owned": {},
        "equip": {"hat": None, "face": None, "outfit": None, "prop": None, "bg": None},
        "streak": {"n": 0, "last": None},
        "prog": {"en": {}, "ja": {}},
        "daily": {"date": TODAY.isoformat(), "lessons": 0, "mission": False, "unlocked": False, "usedSec": 0},
        "demo": False,
        "sound": True,
        "game": {"omok": {"wins": 0, "plays": 0}, "chess": {"wins": 0, "plays": 0}},
    }
    st.update(extra)
    return st


def legacy_state() -> dict:
    return {
        "v": 1,
        "onboarded": True,
        "names": ["진아", "파트너"],
        "chars": ["nyang", "coco"],
        "charNames": ["냥냥", "코코"],
        "active": 1,
        "lang": "en",
        "xp": [120, 40],
        "streak": {"n": 3, "last": YESTERDAY.isoformat()},
        "prog": {
            "en": [{"en-u1-l1": {"correct": 5, "total": 7, "xp": 50, "at": 1}}, {}],
            "ja": [{}, {}],
        },
        "daily": {"date": TODAY.isoformat(), "lessons": [1, 0], "mission": False, "unlocked": False},
        "demo": False,
        "together": True,
        "sound": True,
        "game": {
            "omok": {"wins": [2, 1], "plays": 5},
            "chess": {"wins": [1, 0], "plays": 3},
        },
    }


def limit_state() -> dict:
    """오늘 40분을 이미 다 쓴 상태 (다시 열었을 때)"""
    return base_state(
        daily={
            "date": TODAY.isoformat(),
            "lessons": 2,
            "mission": True,
            "unlocked": True,
            "usedSec": 2400,
        }
    )


def reset_state() -> dict:
    """어제 40분을 다 썼지만 날짜가 바뀐 상태"""
    return base_state(
        daily={
            "date": YESTERDAY.isoformat(),
            "lessons": 2,
            "mission": True,
            "unlocked": True,
            "usedSec": 2400,
        }
    )


SEEDS = {
    "legacy": legacy_state,
    "limit": limit_state,
    "reset": reset_state,
}


def run(mode: str) -> tuple[bool, str]:
    ctx = quickjs.Context()
    seed = SEEDS.get(mode)
    if seed:
        # localStorage 값은 문자열이라서 한 번 더 감쌉니다 (JSON 문자열 안의 JSON)
        packed = json.dumps({"mochicoco_v1": json.dumps(seed())}, ensure_ascii=True)
        ctx.eval(f"globalThis.__MODE__={json.dumps(mode)}; globalThis.__SEED_STORE__={packed};")
    else:
        ctx.eval(f"globalThis.__MODE__={json.dumps(mode)};")
    for rel in FILES:
        ctx.eval((ROOT / rel).read_text(encoding="utf-8"))
    report = ctx.get("__report")
    return ("\nRESULT OK" in f"\n{report}" if report else False), report or "(no report)"


def main() -> int:
    bad = 0
    for mode in ("fresh", "legacy", "limit", "reset"):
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
