#!/usr/bin/env python3
"""build_data.py — interview-prep/data.js 에서 「🤖 AI·인성」 8문항과 「인력개발원」 22문항을
한 글자도 바꾸지 않고 ai-interview/data.js 로 옮깁니다.

    cd /workspace/kja/ai-interview && python3 tools/build_data.py
"""
import json
import pathlib

import quickjs

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT.parent / "interview-prep" / "data.js"
DST = ROOT / "data.js"


def default_time(target):
    t = int(target or 60)
    if t <= 45:
        return 40
    if t < 80:
        return 60
    return 90


def main():
    ctx = quickjs.Context()
    ctx.eval(SRC.read_text(encoding="utf-8"))
    data = json.loads(ctx.eval("JSON.stringify(INTERVIEW_DATA)"))

    sets = {s["id"]: s for s in data["sets"]}
    ai = sets["ai"]
    jobs = sets["jobs"]

    def convert(q, set_id):
        paras = [str(p) for p in q.get("paragraphs", [])]
        blanks = q.get("blanks") or {}
        keys = blanks.get("1") or blanks.get(1) or []
        keywords = [str(k) for k in keys if str(k).strip()]
        skel = [{"k": str(row.get("k", "")), "v": str(row.get("v", ""))} for row in q.get("skeleton", [])]
        if not keywords:
            keywords = [r["v"] for r in skel if r["v"]]
        return {
            "id": q["id"],
            "num": str(q.get("num", "")),
            "set": set_id,
            "title": q["title"],
            "tag": q.get("tag", ""),
            "question": q["question"],
            "targetSec": int(q.get("targetSec", 60)),
            "defaultTime": default_time(q.get("targetSec", 60)),
            "keywords": keywords,
            "skeleton": skel,
            "paragraphs": paras,
        }

    out = {
        "version": 1,
        "updated": "2026-12-29",
        "title": "AI 면접 화상 연습",
        "storageKey": "kja_ai_interview_v1",
        "dbName": "kja_ai_interview_db",
        "dbStore": "recordings",
        "timeOptions": [40, 60, 90],
        "thinkSec": 30,
        "randomCount": 3,
        "blind": {
            "title": "블라인드 금지어 주의",
            "words": ["학교명", "나이", "가족관계", "출신지역"],
            "note": "면접 블라인드 규정상 이름·출신학교·나이·가족관계·출신지역은 답변에 넣지 않습니다. 출신 지역 대신 ‘현재 춘천에서 지내며’처럼 근무지 기준으로 말해요.",
        },
        "remember": [
            {"k": "수치 기준", "v": "2024년 기준 — 2025·2026 목표치보다 “100만 개가 넘는 규모로 성장” 정도로 말하기"},
            {"k": "표현", "v": "인지선별검사는 “판정”이 아닌 “선별”로 말하기"},
            {"k": "강점 답변", "v": "길어지면 첫째(책임감)만, 둘째·셋째는 꼬리 질문용으로 남겨 두기"},
        ],
        "schedule": [
            {"k": "링크 발송", "v": "2027.1.4.(월) 16:00 이후"},
            {"k": "응시 기간", "v": "2027.1.5.(화) ~ 1.6.(수) 14:00"},
            {"k": "꼭 응시", "v": "미응시 시 자동 불합격 · 서울 면접 참고자료 성격"},
            {"k": "대면 면접", "v": "2027.1.13.(수) 16:30 서울지역본부 (중구 세종대로 17 그레이츠숭례 19층)"},
        ],
        "sets": [
            {
                "id": "ai",
                "name": "🤖 AI·인성 기본 8문항",
                "short": "AI·인성",
                "desc": "온라인 AI면접 40~60초 답변 기준 · 겸손한 실무 서포터 톤",
                "questions": [convert(q, "ai") for q in ai["questions"]],
            },
            {
                "id": "jobs",
                "name": "🏢 개발원 직무·사업 핵심 문항",
                "short": "개발원",
                "desc": "1분 자기소개·지원동기·개발원 사업 이해·「마실터」·서류 오류·응대·증빙서류 발급일·기관 제안 등 22문항",
                "questions": [convert(q, "jobs") for q in jobs["questions"]],
            },
        ],
        "tips": {
            "personality": {
                "title": "🧭 인성검사 팁",
                "text": "같은 질문이 표현만 바뀌어 반복돼요. 규정 준수 · 성실 · 차분한 소통 기준을 잡고 일관성 있게 응답하세요.",
            },
            "ai": {
                "title": "🎥 AI면접 팁",
                "items": [
                    "조용한 방에서 카메라를 눈높이에 맞추기",
                    "생각 30초 → 답변 40~60초 리듬 지키기",
                    "밝은 표정, 또박또박한 말투로 끝까지 말하기",
                    "블라인드 금지어(학교명·나이·가족·출신지역) 말하지 않기",
                    "무료 연습은 잡다(JOBDA) AI역량검사 체험 활용",
                ],
            },
            "filming": {
                "title": "📷 촬영 전 체크리스트",
                "items": [
                    "얼굴 앞쪽에 밝은 빛이 오게 하고, 창문은 등지기",
                    "폰을 눈높이에 두고 상반신이 화면 가운데 오게 맞추기",
                    "알림은 무음으로, 주변 소음을 줄이기",
                    "질문을 한 번 읽고 핵심 키워드 2~3개를 머릿속에 정리",
                    "답변은 ① 결론 ② 경험 ③ 다짐 순서로 마무리",
                ],
            },
        },
    }

    head = (
        "/* data.js — AI 면접 화상 연습 데이터 (한국노인인력개발원 온라인 인성·AI면접 대비)\n"
        "   출처: ../interview-prep/data.js 의 「🤖 AI·인성」 8문항 + 「인력개발원」 22문항을\n"
        "   한 글자도 바꾸지 않고 옮겼습니다. (paragraphs = 모범 답변 원문, keywords = 원본 blanks[1],\n"
        "   skeleton = 답변 뼈대, defaultTime = targetSec 을 40/60/90초 중 가까운 값으로)\n"
        "   tools/build_data.py 로 다시 만들 수 있습니다. */\n"
    )
    body = "var AI_INTERVIEW_DATA = " + json.dumps(out, ensure_ascii=False, indent=2) + ";\n\n"
    body += "if (typeof module !== 'undefined' && module.exports) { module.exports = AI_INTERVIEW_DATA; }\n"
    DST.write_text(head + body, encoding="utf-8")
    print("wrote", DST, len(out["sets"][0]["questions"]), "+", len(out["sets"][1]["questions"]), "questions")


if __name__ == "__main__":
    main()
