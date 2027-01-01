# 🎥 AI 면접 화상 연습 · 녹화·다시보기

한국노인인력개발원 **온라인 인성검사 · AI면접**(2027.1.5.(화)~1.6.(수) 14:00)을 준비하는
진아님용 화상 면접 연습 앱입니다.
주소: <https://poilly0323-arch.github.io/kja/ai-interview/>

## 탭 구성

| 탭 | 내용 |
| --- | --- |
| 🎯 화상 연습 | 전면 카메라 프리뷰(거울 모드·얼굴 가이드 점선 타원/수평선·마이크 음량 게이지) → **생각 30초 → 자동 녹화** → 일시정지/중지/다시 찍기. `바로 녹화 시작` 건너뛰기, 자유 연습(즉시 녹화), 🎲 랜덤 3문항 모의면접 |
| 📋 질문 모음 | 🤖 **AI·인성 기본 8문항**(40초 기준) + 🏢 **개발원 직무·사업 핵심 22문항** = 30문항. 카드마다 권장 시간 40/60/90초, 💡 핵심 키워드 힌트, 📖 모범 답변·답변 뼈대 토글, `이 질문으로 화상 연습` |
| 🎬 녹화 보관함 | 녹화 완료 시 영상 Blob을 **IndexedDB**에 자동 저장(질문 ID·제목·날짜/시각·길이·코덱). 최신순 목록, 질문별 필터, 다시 보기 모달(`<video controls playsinline>`, 배속 0.75x/1.0x/1.25x/1.5x, 셀프 피드백 체크리스트 5항목, 한 줄 메모, 기기 저장(다운로드), 삭제) |
| 💡 면접 팁 | 온라인 인성검사·AI면접 일정, 블라인드 금지어(학교명·나이·가족관계·출신지역), 🎯 답변할 때 기억할 것(2024년 수치 기준, “판정”이 아닌 “선별”, 강점은 길면 첫째만), 인성검사 팁, AI면접 팁, 촬영 전 체크리스트 |

상단 안내 띠에도 블라인드 금지어와 `🎯 답변할 때 기억할 것`을 늘 표시합니다.

## 동작 메모

- **코덱 자동 선택**: `MediaRecorder.isTypeSupported`로 `video/webm;codecs=vp9,opus` → `video/webm;codecs=vp8,opus` → `video/webm` → `video/mp4` 순으로 고르고, 아무것도 없으면 기본값으로 녹화합니다.
- **카메라 제약**: `getUserMedia({ video: { facingMode: 'user', width: { ideal: 720 }, height: { ideal: 960 } }, audio: true })`.
- **카메라·권한이 없어도** 오류 없이 친절한 안내와 함께 질문·타이머 연습이 됩니다(영상 저장 없음).
- **저장**: 설정·권장 시간·열어 둔 힌트는 `localStorage['kja_ai_interview_v1']`, 녹화 영상은 IndexedDB `kja_ai_interview_db`의 `recordings` 저장소에만 남습니다(서버 전송 없음).
- 질문 원문과 모범 답변은 `../interview-prep/data.js`의 「🤖 AI·인성」 8문항과 「인력개발원」 22문항을 한 글자도 바꾸지 않고 옮겼습니다(`tools/build_data.py`).

## 실행·점검

```bash
cd /workspace/kja/ai-interview
python3 tools/verify.py        # 251개 항목 자체 점검 (quickjs + tools/dom-shim.js)
python3 tools/make_icons.py    # PNG 아이콘 다시 그리기
python3 tools/build_data.py    # interview-prep/data.js 에서 질문 데이터 다시 뽑기
```

2027-01-01 v4: 진아님이 고른 40초 자기소개(이름 없이 "지원자입니다")로 a1(AI·인성)·j1(개발원) 답변을 바꿨습니다.
j1은 제목·질문의 "1분"을 빼고 권장 시간을 40초로 맞췄습니다(data.js는 `tools/build_data.py`로 다시 뽑음).

파일을 고치면 `index.html`·`sw.js`의 `?v=` 와 `sw.js`의 `CACHE` 이름을 함께 올립니다.
