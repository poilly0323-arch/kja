# 아침 경제 브리핑 (`/kja/economy-brief/`)

매일 오전 9:40, 그날의 경제·투자 이슈를 카드로 보여 주고 카드를 누르면 원문 기사가
새 창에서 열리는 모바일 우선 웹앱입니다. 네 번째 탭 **🍽️ 오늘 뭐 먹지?** 에는
11월 말~12월 초 제철 재료로 만드는 30분 이내 일주일 식단(재료·만드는 법)이 들어 있습니다.

- 라이브: https://poilly0323-arch.github.io/kja/economy-brief/
- 파일: `index.html` · `styles.css` · `briefing_data.js` · `app.js` · `manifest.webmanifest` · `sw.js` · PNG 아이콘
- 검증: `python3 tools/verify.py` (링크까지 확인하려면 `--online`)

## 매일 아침 갱신하는 법

내용은 **`briefing_data.js` 한 파일**에만 있습니다. 예약 작업은 이 파일만 새로 쓰면 됩니다.
`index.html`·`styles.css`·`app.js` 는 건드리지 않습니다.

1. `forDate`(YYYY-MM-DD)·`forWeekday`·`publishedAt` 을 그날 값으로 바꿉니다.
2. `metrics` 8개 — `label`, `value`, `change`, `dir`(`up`/`down`/`flat`), `note`(기준 시각)
3. `issues` 6개 — `primary.url` 이 카드 전체를 눌렀을 때 열리는 원문. `sources` 는 보조 출처(최대 2개)
4. `outlook` — `events`(일정) / `forecasts`(전망) / `risks`(위험)
5. `strategies` — 자산 7개(예·적금 / 연금·IRP / ETF / 주식 / 금 / 코인 / 선물·환율)
6. `meals.days` — 월~일 7일. `time` 은 `25분` 형식으로 **30분 이내**, `ingredients` 는 2~3인분, `steps` 는 4~5단계

`forDate` 의 요일을 읽어 **오늘 메뉴**를 자동으로 맨 위에 띄우고 그날 카드를 펼칩니다.
갱신 뒤에는 꼭 `python3 tools/verify.py` 로 확인하세요.

## 구조 메모

- `app.js` 는 `window.BRIEFING_DATA` 만 읽어 화면을 그립니다. 탭은 4개(주요 이슈·예상 흐름·자산별 전략·오늘 뭐 먹지).
- 탭 상태는 `#issues` / `#outlook` / `#strategy` / `#meals` 해시로도 열립니다.
- 서비스 워커는 화면과 `briefing_data.js` 를 **네트워크 우선**으로 받아, 아침 갱신이 바로 반영됩니다.
- 아이콘을 다시 만들려면: `python3 tools/make_icons.py`
