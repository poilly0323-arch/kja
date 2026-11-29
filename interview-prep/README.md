# 🎤 면접 암기 노트 (interview-prep)

김진아님의 면접 준비 종이 노트(사진)를 그대로 옮겨, **외워서 말할 수 있게** 만든 1인용 암기 웹앱입니다.
https://poilly0323-arch.github.io/kja/interview-prep/

## 화면

| 단계 | 하는 일 |
|---|---|
| 1 읽기 | 답변 전문 + 4줄 핵심 뼈대(흐름) · 문구 편집/원본 되돌리기 |
| 2 빈칸① | 숫자·기관명·핵심 낱말만 가림 (초성 힌트) — 누르면 정답 |
| 3 반쪽 | 문장 절반 이상 가림 (첫 단어 힌트) |
| 4 실전 | 면접 질문만 보여 주고 타이머·한국어 TTS(0.85x/1.0x)·음성인식 채점·숙달 체크 |

## 파일

```
index.html              화면 틀
data.js                 문제 5개 (본문·뼈대·빈칸 목록)
app.js                  렌더링·상태·TTS·음성인식 (전역 IP 로 노출)
styles.css              따뜻한 종이 + 민트/네이비 테마 (모바일 우선)
manifest.webmanifest    PWA (홈 화면 추가)
sw.js                   오프라인 캐시 (HTML 네트워크 우선, 나머지 캐시 우선)
icon-192/512(-maskable).png
tools/dom-shim.js       quickjs용 최소 DOM
tools/verify.js         점검 항목 144개
tools/verify.py         python3 tools/verify.py 로 실행
```

## 검증

```bash
cd interview-prep && python3 tools/verify.py   # ALL OK + 종료 코드 0
```

원문 대조(손글씨 수정 포함), 빈칸 되돌리기 정합성(겹침·누락 없음), 4단계 화면, 편집/저장,
숙달도, 타이머, 말하기 점수, 저장 복원, JS 오류 0건을 확인합니다.

## 고칠 때

* 문구·빈칸은 `data.js` 만 고치면 됩니다. 빈칸 문구는 **본문에 실제로 있는 문자열**이어야 하고,
  되도록 문장/구 단위로 끝나게(마침표·쉼표 포함) 넣으면 반쪽 단계가 자연스럽습니다.
* 배포 후에는 `index.html` 의 `?v=` 와 `sw.js` 의 `CACHE` 이름을 함께 올려 주세요(캐시 갱신).
* 저장 데이터(localStorage 키 `kja_interview_prep_v1`)는 사용자가 고친 문구·숙달 표시·최근 기록입니다.
