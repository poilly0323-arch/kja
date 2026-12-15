# work/ — 원문 수집·가공 기록

- `parse.py` : 국민건강보험공단 법령정보(lawFullContent.do) HTML → `law_articles.json`
- `gen_law.py` : 조문 JSON → `../law_data.js` (2026.5.26. 법률 제21690호 개정분 반영)
- `law_clean.txt` : 파싱한 조문 평문(사람이 읽는 확인용)
- `law_articles.json` : 장·조·항·호 구조 원본

원문 HTML은 용량 때문에 저장소에 넣지 않습니다(다시 받으려면 parse.py 상단의 URL 참고).
