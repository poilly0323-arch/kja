/* portfolio_data.js — 내 종목 분석(보유 종목·추세 분석)만 담는 파일입니다.
   매일 오전 9:40 예약 작업은 briefing_data.js 를 통째로 새로 쓰기 때문에,
   진아님 보유 종목이 지워지지 않도록 이 파일로 따로 떼어 두었습니다.
   잔고가 바뀌면(종목·수량·평단·현재가) 이 파일의 holdings 만 고치면 됩니다.
   화면·동작은 app.js 가 window.PORTFOLIO_DATA 를 읽어 그립니다. */

/* ───────── 내 종목 분석 (2026-12-02 NH투자증권 잔고 스크린샷 기준) ─────────
   holdings 의 금액은 모두 원화 환산 값입니다. 해외 종목도 증권사 화면이 원화로 보여 준 값을
   그대로 옮겼으므로 수량 × 현재가와 평가금액이 소수점·환율 때문에 몇 원 어긋날 수 있습니다.
   trendAnalysis.news 는 확인한 기사·공시를 바탕으로 쓴 요약이고, strategy 는 진아님의
   안정 지향 성향에 맞춘 대응 의견입니다(투자 권유가 아닙니다). */
window.PORTFOLIO_DATA = {
  headline: '내 종목 분석 — 보유 14종목, 뉴스로 보는 추세',
  lead: '12/2 아침 잔고를 그대로 옮기고, 종목마다 최근 경제 뉴스와 시장 테마를 붙여 추세·대응 전략을 정리했습니다. 위쪽 탭에서 미국·국내·ETF·수익·손실로 걸러 볼 수 있어요.',
  asOf: '2026-12-02 09:31 NH투자증권(나무) 잔고 기준',
  summary: {
    invested: 35604263,
    value: 31658197,
    pnl: -4000867,
    returnPct: -11.23,
    netAssets: 31967931,
    cash: 309734,
    count: 14,
    lineCount: 15
  },
  allocation: [
    { id: 'us', label: '미국주식', pct: 53.0, value: 16774721, note: 'CME · 버텍스 · 마이크로소프트 · 엔비디아' },
    { id: 'kr', label: '국내주식', pct: 31.4, value: 9940170, note: 'DB하이텍 · 삼성전자 · 두산에너빌 · 한화에어로 · NAVER · 백금T&A · 스마트솔루션즈' },
    { id: 'etf', label: 'ETF·펀드', pct: 15.6, value: 4943306, note: 'ITA 방산 · KoAct 코스닥 · TIGER S&P500' }
  ],
  accounts: [
    { id: 'cma-us', label: 'CMA 해외', value: 18487717, pct: 58.4 },
    { id: 'cma-kr', label: 'CMA 국내', value: 4091700, pct: 12.9 },
    { id: 'isa', label: 'ISA 절세', value: 9078780, pct: 28.7 }
  ],
  holdings: [
    {
      id: 'cme', name: 'CME 그룹', ticker: 'CME', market: 'US', flag: '🇺🇸',
      account: 'cma-us', asset: 'us', sector: '미국 거래소·파생상품',
      qty: 20, avgPrice: 377022, price: 425056, value: 8501129, pnl: 946063, returnPct: 12.55,
      trendAnalysis: {
        trend: '사상 최고가 부근 랠리 지속 — 변동성이 곧 매출',
        news: '12/1 종가 318.83달러(+0.52%), 52주 최고는 329.16달러입니다. 11/23 하루 거래량이 7,145만 계약으로 사상 최대를 새로 썼고(직전 기록 2025-02-25 6,712만), 이날 국채선물은 4,137만 계약으로 기존 기록을 10% 넘겼습니다. 금리와 주식이 함께 흔들리자 헤지 수요가 거래소로 몰린 결과입니다. 배당수익률 3.5%대, PER 26배 수준입니다.',
        strategy: '지금 수익 +12.55%로 보유 종목 중 가장 좋습니다. 금리 변동성이 커질수록 거래량이 늘어 실적이 따라오는 구조라 12/4 고용보고서·12/10 FOMC 전후로 오히려 유리합니다. 다만 52주 최고가에서 3% 안쪽이라 추격 매수는 하지 말고, 지금 20주는 그대로 두되 FOMC 뒤 한 번 더 오르면 5주 정도 분할 차익을 검토하세요. 소음인 체질에 맞게 하루에 다 팔지 말고 3~5일에 나눠 파는 쪽이 마음이 편합니다.',
        links: [
          { label: 'CME 그룹 보도자료 「사상 최대 일일 거래량 7,145만 계약」', url: 'https://www.cmegroup.com/media-room/press-releases/2026/11/24/cme_group_sets_newdailyvolumerecordof715millioncontractsdrivenby.html' },
          { label: 'StockAnalysis 「CME Group 주가 이력 — 12/1 종가 318.83달러」', url: 'https://stockanalysis.com/stocks/cme/history/' }
        ]
      }
    },
    {
      id: 'ita', name: '아이셰어즈 US 항공우주·방산 ETF', ticker: 'ITA', market: 'US', flag: '🇺🇸',
      account: 'cma-us', asset: 'etf', sector: '미국 방산 ETF',
      qty: 18, avgPrice: 112231, price: 95166, value: 1712996, pnl: -310567, returnPct: -15.37,
      trendAnalysis: {
        trend: '지정학 리스크로 바닥권 반등 시도 — 아직 추세 전환은 아님',
        news: '11/25 68.77달러까지 밀렸다가 12/1 72.13달러(+1.32%)로 5거래일 중 4일 올랐습니다. 미국 방산 ETF는 7월 초 이후 16% 빠지며 같은 기간 S&P500(+3.5%)에 크게 뒤졌고, 9월에는 상장 이래 가장 긴 6주 연속 하락(-19.3%)을 겪었습니다. 원인은 12/11까지 국방예산이 2026회계연도 수준(8,385억 달러)에 묶인 임시예산과, 2027년 요구안 1조5,000억 달러 가운데 3,500억 달러 조정분의 향방입니다. 유럽은 독일·폴란드가 국방비를 늘리는 반면 영국 국방부 신규 계약은 전년보다 23.7% 줄었습니다.',
        strategy: '-15.37% 손실이지만 171만 원으로 포트폴리오의 5% 남짓입니다. 반등이 시작된 자리라 지금 파는 것도, 더 담는 것도 서두를 필요가 없습니다. 12/11 미 예산 시한을 지나 12/10 FOMC까지 보고, 72달러 위에 안착하면 그때 한 번 더 판단하세요. 개별 방산주 대신 ETF라서 수주 실패 위험은 분산돼 있는 점이 위안입니다.',
        links: [
          { label: '알파경제 「美 민주당 스윕 공포에 떠는 방산주…예산 삭감보다 증액분 조정이 핵심」', url: 'https://www.alphabiz.co.kr/news/articleView.html?idxno=193758' },
          { label: '디지털타임스 「K-방산 찬물 끼얹은 유럽 재정위기」', url: 'https://www.dt.co.kr/article/12098365' }
        ]
      }
    },
    {
      id: 'msft', name: '마이크로소프트', ticker: 'MSFT', market: 'US', flag: '🇺🇸',
      account: 'cma-us', asset: 'us', sector: '미국 소프트웨어·클라우드',
      qty: 0.001702, avgPrice: 581081, price: 630424, value: 1072, pnl: 70, returnPct: 7.07,
      trendAnalysis: {
        trend: '올해 상승분을 반납하고 저점 다지기 — 478달러 부근',
        news: '12/1 475.46달러(-2.41%)로 다우 구성종목 중 가장 많이 빠졌습니다. 11/4 사상 최고 555.80달러에서 14% 내려와 연초보다 낮은 가격입니다. AWS가 re:Invent에서 Word·Excel·PowerPoint를 겨냥한 AI 오피스(Quick Docs·Sheets·Slides)를 내놓았고, 유럽연합이 12월 안에 애저를 디지털시장법 게이트키퍼로 지정할 것이란 관측, 11월 아웃룩 장애로 365 클라우드 매출이 최대 5억 달러 줄 수 있다는 발언이 겹쳤습니다. 반대로 애저 매출은 1분기 +48%, 이번 분기 가이던스 49~50%로 오히려 빨라지고 있습니다.',
        strategy: '1,072원, 사실상 기념으로 남긴 소수점 수량입니다. 사고팔 판단보다는 소수점 매매 감각을 유지하는 용도로 두세요. 회사 자체는 흔들려도 클라우드 성장은 살아 있으니, 12월 말 유럽 규제 결정만 확인하면 됩니다.',
        links: [
          { label: 'Investing.com 「Why is Microsoft stock sliding today?」', url: 'https://www.investing.com/news/stock-market-news/why-is-microsoft-stock-sliding-today-93CH-5059097' },
          { label: 'CNBC 「Microsoft Outlook outage could cost nearly $500 million」', url: 'https://www.cnbc.com/2026/12/01/microsoft-outlook-outage-revenue-impact.html' }
        ]
      }
    },
    {
      id: 'nvda', name: '엔비디아', ticker: 'NVDA', market: 'US', flag: '🇺🇸',
      account: 'cma-us', asset: 'us', sector: '미국 AI 반도체',
      qty: 0.004887, avgPrice: 202373, price: 202361, value: 988, pnl: -14, returnPct: -1.41,
      trendAnalysis: {
        trend: '고점 부근에서 정책 뉴스에 따라 하루 3%씩 흔드는 구간',
        news: '12/1 엔비디아 +2.70%, 필라델피아 반도체지수 +4.71%(AMD +8.40%, 마이크론 +5.96%, 브로드컴 +5.41%)로 AI 반도체가 사흘째 랠리였습니다. 트럼프 행정부가 미국 정부 차원의 엔비디아 지분 인수를 검토한다는 보도(인텔 9.9% 지분 인수 전례)가 나왔고, GTC DC에서는 스페이스X와 만든 우주용 AI 시스템 등 10여 건을 발표했습니다. 12/3(한국 12/4 0시) 젠슨 황 CEO의 상원 은행위 청문회가 남았습니다.',
        strategy: '988원, 거래 판단이 의미 없는 수량입니다. 다만 이 종목은 뉴스 하나에 ±3%가 나오니, 나중에 제대로 담을 때는 청문회와 12/4 고용보고서를 지나서 3번에 나눠 들어가는 편이 안전합니다. 정부 지분은 단기엔 호재, 길게는 판매 규제 리스크라는 양면을 기억하세요.',
        links: [
          { label: '연합뉴스 「美매체 “트럼프, 美정부 차원서 엔비디아 지분 취득 검토”」', url: 'https://www.yna.co.kr/view/AKR20261202001700071' },
          { label: 'Bloomberg Law 「Trump Administration Weighs Nvidia Stake」', url: 'https://news.bloomberglaw.com/tech-and-telecom-law/trump-administration-weighs-taking-nvidia-stake-semafor-says' }
        ]
      }
    },
    {
      id: 'vrtx', name: '버텍스 파마슈티컬', ticker: 'VRTX', market: 'US', flag: '🇺🇸',
      account: 'cma-us', asset: 'us', sector: '미국 바이오·희귀질환',
      qty: 12, avgPrice: 688607, price: 689294, value: 8271532, pnl: -6813, returnPct: -0.08,
      trendAnalysis: {
        trend: '52주 고점 아래 횡보 — 비마약성 진통제가 실적을 끌고, 신장 신약이 다음 재료',
        news: '3분기 매출 34억4,000만 달러(+12%)로 시장 예상(34억1,000만 달러)을 넘고 연간 가이던스를 131억5,000만~132억5,000만 달러로 올렸습니다. 비마약성 진통제 조나백스(Journavx)는 3분기 처방 75만 건(+40% 분기 대비, 전년 동기 17만 건의 4배), 매출 5,800만 달러로 미국에서 가장 많이 처방되는 브랜드 경구 진통제가 됐지만 예상치(6,700만 달러)에는 못 미쳐 주가가 눌렸습니다. 크리네틱스 인수로 희귀내분비가 네 번째 축이 됐고, 신장약 포베타시셉트(IgAN)가 다음 촉매입니다.',
        strategy: '827만 원으로 CME 다음으로 큰 축인데 손익은 -0.08%, 사실상 본전입니다. 매출이 꾸준히 늘고 가이던스도 올라간 회사라 조급하게 손절할 이유는 없습니다. 진짜 재료는 2027년 상반기 신장·신경병증 통증 결과라, 올해 남은 기간은 그대로 두고 12/4 고용·금리 진정 여부만 보세요. 배당이 없는 성장주라 ISA보다 연금계좌에 담는 편이 절세에 유리합니다.',
        links: [
          { label: '버텍스 「3분기 2026 실적 발표」', url: 'https://vertexpharmanewsroom.gcs-web.com/news-releases/news-release-details/vertex-reports-third-quarter-2026-financial-results' },
          { label: "Investor's Business Daily 「Vertex Slumps On Light Pain Drug Sales, But A Key Kidney Catalyst Lies Ahead」", url: 'https://www.investors.com/news/technology/vertex-stock-vertex-pharmaceuticals-earnings-q3-2026/' }
        ]
      }
    },
    {
      id: 'dbhitek-cma', name: 'DB하이텍', ticker: '000990', market: 'KR', flag: '🇰🇷',
      account: 'cma-kr', asset: 'kr', sector: '8인치 파운드리',
      qty: 14, avgPrice: 156400, price: 76700, value: 1073800, pnl: -1118257, returnPct: -51.07,
      trendAnalysis: {
        trend: '바닥권 다지기 — 8인치 풀가동인데 주가는 실적 쇼크 전 수준',
        news: '12/1 종가 76,600원(+0.93%)입니다. 3분기 매출 4,034억 원·영업이익 900억 원(영업이익률 22%)으로 전년 동기보다 각각 14%·7% 늘었고, 가동률은 사실상 100%입니다. TSMC·삼성전자가 8인치에서 발을 빼고 AI 데이터센터·전기차용 전력반도체 주문이 몰린 덕입니다. 다만 11/12 실적 발표 뒤 환율 하락(3분기 1,420원→1,300원대)으로 이익이 기대에 못 미쳐 주가가 16% 급락했고, 삼성증권 13만 원·KB증권 16만 원으로 목표가가 내려왔습니다. 1200V SiC는 2027년 양산 목표입니다.',
        strategy: '-51%는 이 포트폴리오에서 가장 큰 손실입니다. 다만 회사 실적은 나빠진 것이 아니라 환율 때문에 이익 증가 폭이 줄어든 것이라, 4분기 영업이익(증권가 추정 1,100억 원대)이 확인되는 2027년 1월까지는 버틸 근거가 있습니다. 18주(CMA 14 + ISA 4)로 금액이 138만 원이라 추가 매수로 평균단가를 낮추는 것보다, 4분기 잠정실적을 보고 한 번에 결정하는 편이 깔끔합니다.',
        links: [
          { label: '파이낸셜포스트 「DB하이텍, 삼성·TSMC 떠난 8인치 풀가동…3분기 영업이익률 22%」', url: 'https://www.financialpost.co.kr/news/articleView.html?idxno=304228' },
          { label: 'KOSAI 「DB하이텍 리포트 — 8인치 공급 부족 속 풀가동, 환율과 자회사가 변수」', url: 'https://kosai.kr/stock/000990.html' }
        ]
      }
    },
    {
      id: 'samsung', name: '삼성전자', ticker: '005930', market: 'KR', flag: '🇰🇷',
      account: 'cma-kr', asset: 'kr', sector: '메모리·반도체',
      qty: 14, avgPrice: 188700, price: 194800, value: 2727200, pnl: 79417, returnPct: 3.01,
      trendAnalysis: {
        trend: '20만 전자 복귀 눈앞 — 반도체 랠리에 동행',
        news: '12/2 09:26 198,200원(+2.54%), 장중 199,200원까지 올라 20만 원을 눈앞에 뒀습니다. 간밤 필라델피아 반도체지수 +4.71%, 11월 반도체 수출 630억 달러(전체 수출 1,216억 달러) 사상 최대가 배경입니다. 09:17 외국인은 유가증권시장에서 5,208억 원 순매수했고 전기·전자 업종만 4,746억 원을 담았습니다. 같은 날 코스피는 5,410.91(+2.39%)로 11/13 이후 처음 5,400선을 회복했습니다.',
        strategy: '수익 +3.01%. 20만 원을 넘으면 차익 실현 욕심이 생기겠지만, 지금 상승은 외국인 현물 매수와 수출 실적으로 받쳐 주고 있어 12/4 고용보고서까지는 들고 가 볼 만합니다. CMA 국내 계좌라 배당소득세 15.4%가 붙으니, 배당보다 시세 차익을 노리는 자리로 이해하세요. 20만 원 안착에 실패해 19만 원 아래로 내려오면 절반만 정리하는 것도 방법입니다.',
        links: [
          { label: '연합뉴스 「[특징주] 삼성전자, 장 초반 3.1% 급등…SK하이닉스는 5.1% 껑충」', url: 'https://www.yna.co.kr/view/AKR20261202045100008' },
          { label: '뉴스핌 「[개장시황] 코스피 5400선 회복…반도체주 강세에 코스닥도 2%대 상승」', url: 'https://www.newspim.com/news/view/20261202000257' }
        ]
      }
    },
    {
      id: 'doosan', name: '두산에너빌리티', ticker: '034020', market: 'KR', flag: '🇰🇷',
      account: 'cma-kr', asset: 'kr', sector: '원전·가스터빈·SMR',
      qty: 6, avgPrice: 102083, price: 48450, value: 290700, pnl: -322461, returnPct: -52.65,
      trendAnalysis: {
        trend: '바닥 다지기 — 체코 시공 악재는 끝났고 SMR 수주가 남았다',
        news: '3분기 매출 4.4조 원(+14.7%), 영업이익 2,612억 원(+90.6%)으로 무난했고, 에너빌리티 부문 수주잔고가 26.6조 원(+70.9%)으로 사상 최대를 새로 썼습니다. 미국 빅테크 데이터센터향 가스터빈도 첫 출하했습니다. 다만 10/29 한수원이 대우건설·두산에너빌 컨소시엄과 체코 두코바니 시공계약 협상을 종료했고(주기기 5.6조 원 계약은 별개로 정상 이행), 4분기에는 SMR 1조 원·신재생 7,000억 원 수주 목표가 남아 있습니다.',
        strategy: '-52.65%지만 29만 원, 6주입니다. 손실 금액이 커 보여도 전체에서 차지하는 비중은 1%가 안 되니 지금 정리해도, 들고 있어도 생활에 영향이 없는 자리입니다. 연내 SMR 계약(누스케일·엑스에너지·테라파워) 공시가 나오면 반등 재료가 되니, 12월 수주 공시만 확인하고 결정하세요.',
        links: [
          { label: '머니투데이 「두산에너빌 “체코 원전 주기기 계약 정상 이행…시공협상과 별개”」', url: 'https://www.mt.co.kr/industry/2026/10/29/2026102916080813541' },
          { label: '유진투자증권 「두산에너빌리티 3Q26 리뷰」(PDF)', url: 'https://file.alphasquare.co.kr/media/pdfs/company-report/20261030_034020_tjdgus2009_1042.pdf' }
        ]
      }
    },
    {
      id: 'dbhitek-isa', name: 'DB하이텍', ticker: '000990', market: 'KR', flag: '🇰🇷',
      account: 'isa', asset: 'kr', sector: '8인치 파운드리',
      qty: 4, avgPrice: 155300, price: 76700, value: 306800, pnl: -315043, returnPct: -50.71,
      trendAnalysis: {
        trend: 'CMA 보유분과 같은 종목 — 추세 진단은 위 카드와 같습니다',
        news: 'ISA 계좌에 4주 더 있습니다. CMA 14주와 합치면 18주, 평가 138만 600원, 손익 -143만 3,300원입니다. 8인치 풀가동·3분기 영업이익률 22%라는 실적과, 환율 하락으로 목표가가 내려온 점은 CMA 쪽 설명과 같습니다.',
        strategy: 'ISA는 손익통산이 안 되고 200만 원까지 비과세·초과분 9.9% 분리과세라, 같은 종목이라도 계좌를 나눠 담으면 세금 계산이 복잡해집니다. 앞으로 DB하이텍을 더 담을 일이 있으면 ISA가 아니라 CMA 쪽에 모으고, ISA는 ETF·배당주 중심으로 채우는 편이 유리합니다.',
        links: [
          { label: '파이낸셜포스트 「DB하이텍, 8인치 풀가동…3분기 영업이익률 22%」', url: 'https://www.financialpost.co.kr/news/articleView.html?idxno=304228' },
          { label: 'KOSAI 「DB하이텍 리포트」', url: 'https://kosai.kr/stock/000990.html' }
        ]
      }
    },
    {
      id: 'hanwha-aero', name: '한화에어로스페이스', ticker: '012450', market: 'KR', flag: '🇰🇷',
      account: 'isa', asset: 'kr', sector: '방산·우주',
      qty: 2, avgPrice: 1238000, price: 697000, value: 1394000, pnl: -1084948, returnPct: -43.82,
      trendAnalysis: {
        trend: '수주잔고는 탄탄한데 계약 서명이 늦다 — 조정 후 반등 시도',
        news: '11/20 60만 3,000원까지 밀렸다가 11/24부터 6거래일 연속 올라 12/1 69만 2,000원(+2.37%)으로 마감하며 20일선을 회복했습니다(60일선은 아직 아래). 3분기 지상방산 수주잔고가 38조3,000억 원에서 35조 원으로 3.3조 줄었고, 순차입금은 9조8,527억 원으로 1년 만에 두 배가 됐습니다. 한화투자증권은 목표주가 130만 원과 매수를 유지하면서도 2026~2027년 이익 추정을 13~19% 낮췄고, 폴란드 K9 3차·사우디 지상무기·UAE 방공 계약 시점은 여전히 불투명합니다. 대전사업장 작업중지가 풀려 내년 상반기 정상화를 목표로 하고 있습니다.',
        strategy: '-43.82%, 139만 원(2주)입니다. 증권가 목표가(130만 원)가 현재가의 두 배 가까이 되지만, 주가를 다시 올릴 것은 기대가 아니라 실제 수주 서명입니다. 2주라 추가 매수보다 폴란드 K9 EC3나 사우디 계약 공시가 나오는지 확인하며 기다리세요. ISA 계좌이니 손실을 다른 종목 이익과 통산할 수 없다는 점도 기억해 두세요.',
        links: [
          { label: '뉴스퀘스트 「고점 대비 반토막 한화에어로스페이스…실적 삭감·현금 적자 겹악재」', url: 'https://www.newsquest.co.kr/news/articleView.html?idxno=306384' },
          { label: '인베스트조선 「한화에어로 자금 소요에 커지는 경계감」', url: 'https://www.investchosun.com/site/data/html_dir/2026/12/01/2026120180214.html' }
        ]
      }
    },
    {
      id: 'koact-kosdaq', name: 'KoAct 코스닥액티브 ETF', ticker: '0163Y0', market: 'KR', flag: '🇰🇷',
      account: 'isa', asset: 'etf', sector: '코스닥 액티브 ETF',
      qty: 60, avgPrice: 13498, price: 8130, value: 487800, pnl: -322150, returnPct: -39.78,
      trendAnalysis: {
        trend: '코스닥 반등에 올라타는 구조 — 아직 바닥권',
        news: '12/2 종가 8,130원, 상장(2026-03-10) 이후 -39.6%입니다. 7월 -28.1% 급락, 9월 +15.0% 반등, 10월 -16.6%, 11월 -5.3%로 오르내림이 큽니다. 이날 코스닥은 748.04(+2.23%)로 코스피보다 강했고, 에코프로 +3.4%·주성엔지니어링 +4.2%·심텍 +8.3%로 2차전지·반도체 장비에 순환매가 붙었습니다. ETF 상위 구성은 피에스케이홀딩스 7.1%, 티엘비 5.4%, 이오테크닉스 5.2%이고 총보수는 연 0.5%입니다.',
        strategy: '-39.78%, 48만 7,800원입니다. 코스닥이 오르면 같이 오르는 상품이라 지금 추가 매수는 코스닥 750선 안착을 확인한 뒤가 낫습니다. 액티브 ETF라 지수보다 잘 버티는지(초과 성과)를 3개월 단위로 비교해 보고, 계속 지수에 뒤지면 TIGER 코스닥150 같은 패시브로 바꾸는 것도 방법입니다.',
        links: [
          { label: 'FunETF 「KoAct 코스닥액티브(0163Y0) 구성종목·수익률」', url: 'https://www.funetf.co.kr/product/etf/view/KR70163Y0007' },
          { label: 'ETF ON 「KoAct 코스닥액티브 시세·분배금」', url: 'https://etfon.co.kr/etf/0163Y0' }
        ]
      }
    },
    {
      id: 'naver', name: 'NAVER', ticker: '035420', market: 'KR', flag: '🇰🇷',
      account: 'isa', asset: 'kr', sector: '인터넷·AI 데이터센터',
      qty: 25, avgPrice: 222700, price: 165800, value: 4145000, pnl: -1431199, returnPct: -25.71,
      trendAnalysis: {
        trend: '52주 최저에서 반등해 16만 원대 — AI 팩토리 매출이 열쇠',
        news: '11/23 장중 14만 4,900원(52주 최저)까지 밀린 뒤 12/1 16만 4,600원, 12/2 09:31 16만 5,400원입니다. 3분기 매출 3조4,724억 원(+10.7%)이지만 영업이익 4,513억 원(-20.9%)으로 컨센서스를 9.3% 밑돌았습니다. 브룩필드·엔비디아와 추진하는 AI 팩토리에서 20MW·4~5년·약 2조 원 규모 장기 공급계약을 따냈고, 매출은 이르면 2027년 1분기, 늦어도 2분기부터 반영됩니다. 증권가 목표가는 23만(삼성)~34만 원(다올·하나)으로 갈립니다.',
        strategy: '-25.71%, 414만 5,000원으로 손실 금액이 가장 큽니다. 본업 이익이 줄고 투자가 늘어난 구간이라 주가가 바로 돌아서기는 어렵습니다. 12월 말 실행형 AI 에이전트 앱 출시와 2027년 1분기 AI 팩토리 매출이 확인되는지가 재평가의 갈림길이니, 추가 매수는 15만 원 아래에서만 소액으로 나눠 하고, 14만 원이 깨지면 손절 기준을 미리 정해 두세요.',
        links: [
          { label: '연합뉴스 「대신증권 “네이버, 본업 수익성 우려…AI팩토리 첫 계약은 긍정”」', url: 'https://www.yna.co.kr/view/AKR20261113029300008' },
          { label: 'NAVER 「2026년 3분기 실적 발표」', url: 'https://www.navercorp.com/media/pressReleasesDetail?seq=10034879' }
        ]
      }
    },
    {
      id: 'baekgeum', name: '백금T&A', ticker: '046310', market: 'KR', flag: '🇰🇷',
      account: 'isa', asset: 'kr', sector: '블랙박스·레이더 ODM',
      qty: 1, avgPrice: 3755, price: 2670, value: 2670, pnl: -1090, returnPct: -29.03,
      trendAnalysis: {
        trend: '2,600원대 박스권 — 매출은 늘고 이익은 회복 중',
        news: '12/2 종가 2,670원(+4.71%), 3개월 범위는 2,170~2,770원입니다. 3분기 매출 489억 원(+31.6%)으로 두 분기 연속 늘었지만 영업이익은 23억 9,000만 원으로 전년 동기보다 17.6% 줄었습니다. 2025년 실적 악화는 미국 관세로 북미 주문이 줄어든 탓이고, 최대주주 측 지분은 26.14%로 장내 매수로 조금 늘었습니다. 시가총액 438억 원의 소형주입니다.',
        strategy: '2,670원, 1주입니다. 손실 1,090원으로 사실상 상징적인 보유라 매매 판단이 필요 없는 자리입니다. 굳이 정리하지 않아도 되고, 정리한다면 ISA 계좌라 다른 종목 이익과 통산되지 않는다는 점만 확인하세요.',
        links: [
          { label: '오늘의종목 「백금T&A 3분기 실적·주가 전망」', url: 'https://todaystk.kr/stock/046310' },
          { label: 'KOSAI 「백금T&A 리포트 — 매출은 반등, 이익은 아직 회복 중」', url: 'https://kosai.kr/stock/046310.html' }
        ]
      }
    },
    {
      id: 'smartsolutions', name: '스마트솔루션즈', ticker: '136510', market: 'KR', flag: '🇰🇷',
      account: 'isa', asset: 'kr', sector: '거래정지·상장폐지 절차',
      qty: 31, avgPrice: 0, price: 0, value: 0, pnl: 0, returnPct: 0,
      trendAnalysis: {
        trend: '거래정지 — 추세가 아니라 상태를 관리할 종목',
        news: '2024년 2월 기업심사위원회가 상장폐지를 의결하고 정리매매를 거쳐 매매거래가 정지됐습니다. 증권사 화면에도 평가금액 0원, 수익률 0.00%로만 표시됩니다. 지금은 사고팔 수 있는 상태가 아닙니다.',
        strategy: '0원, 31주. 매도가 불가능한 상태라 앱에서는 관리 대상으로만 두면 됩니다. 상장폐지 종목은 양도세 손실 확정이 어려우니 해마다 증권사·국세청 안내를 확인하고, 폐지 후 5년이 지나면 손실 공제 대상에서 빠진다는 점만 기억해 두세요.',
        links: [
          { label: '팍스넷 「스마트솔루션즈 주요공시 — 상장폐지·매매거래정지」', url: 'https://www.paxnet.co.kr/news/136510/disclosure' },
          { label: '한국거래소 KIND 「매매거래정지종목 조회」', url: 'https://kind.krx.co.kr/investwarn/tradinghaltissue.do?method=searchTradingHaltIssueMain' }
        ]
      }
    },
    {
      id: 'tiger-sp500', name: 'TIGER 미국S&P500 ETF', ticker: '360750', market: 'KR', flag: '🇺🇸',
      account: 'isa', asset: 'etf', sector: '미국 S&P500 ETF(환노출)',
      qty: 113, avgPrice: 25275, price: 24270, value: 2742510, pnl: -113875, returnPct: -3.99,
      trendAnalysis: {
        trend: '7,400선 사흘째 상승 — 미국 대형주 흐름 그대로',
        news: '12/2 종가 24,270원, NAV 24,369원입니다. 12/1 S&P500은 7,404.20(+0.81%)으로 나스닥(+1.31%)·다우(+0.22%, 6거래일 연속)와 함께 사흘째 올랐습니다. 최근 1개월 -4.28%, 1년 -2.20%로 11월 조정을 겪었습니다. 총보수 연 0.0068%로 국내 상장 ETF 가운데 가장 낮고, 환헤지를 하지 않아 원·달러 1,326원이 원화 수익률에 그대로 얹힙니다.',
        strategy: '-3.99%, 274만 원. 이 계좌에서 가장 성격이 좋은 자산입니다. ISA 절세 계좌에 있고 보수가 사실상 없으니, 매달 같은 날 같은 금액을 넣는 적립 대상 1순위로 삼으세요. 다만 12/10 동시만기와 12/8~9 FOMC 전에는 한 번에 넣지 말고 3회로 나누면 됩니다.',
        links: [
          { label: 'ETF ON 「TIGER 미국S&P500(360750) 시세·분배금」', url: 'https://etfon.co.kr/etf/360750' },
          { label: 'VUEDOT 「360750 TIGER 미국S&P500 총수익률·위험」', url: 'https://stock.vuedot.co.kr/etf/kr/360750' }
        ]
      }
    }
  ]
};
