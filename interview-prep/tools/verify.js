/* tools/verify.js — 면접 암기 노트 자체 점검 (quickjs)
   data.js, app.js 를 먼저 읽은 뒤 이 파일을 실행하면 globalThis.__report 가 채워집니다.
   v14 — 「치매안심센터」·「인력개발원」·「광역치매센터」·「🤖 AI·인성」 네 메뉴를 모두 점검합니다.
   (v15 에서 인력개발원 22문항 — 2026-12-29 HR팀장 면접 포인트를 반영해 j1·j3·j11·j15·j18·j21·a8 보강 + j22 신규)
   (v16 에서 j1·a1 자기소개를 2027-01-01 진아님이 고른 40초 원문으로 교체 — 김진아 이름 없이 "지원자입니다") */
(function () {
  'use strict';

  var G = globalThis;
  var IP = G.IP;
  var out = [];
  var fails = 0;

  function ok(cond, msg) {
    if (cond) { out.push('  ✔ ' + msg); }
    else { out.push('  ✘ ' + msg); fails++; }
  }
  function eq(a, b, msg) {
    var same = String(a) === String(b);
    if (same) { out.push('  ✔ ' + msg); }
    else {
      out.push('  ✘ ' + msg + '\n      기대: ' + String(b).slice(0, 120) + '\n      실제: ' + String(a).slice(0, 120));
      fails++;
    }
  }
  function sec(t) { out.push('\n[' + t + ']'); }
  function count(hay, needle) {
    var n = 0, i = 0;
    hay = String(hay || ''); needle = String(needle);
    while ((i = hay.indexOf(needle, i)) !== -1) { n++; i += needle.length; }
    return n;
  }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function unesc(s) {
    return String(s).replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  }
  function unblank(html, byKey) {
    return unesc(String(html).replace(/<button[^>]*data-key="([^"]*)"[^>]*>[\s\S]*?<\/button>/g, function (all, key) {
      return (byKey && byKey[key]) ? byKey[key].ans : '';
    }).replace(/<[^>]+>/g, ''));
  }
  function byKeyOf(plan) {
    var m = {};
    for (var i = 0; i < plan.blanks.length; i++) { m[plan.blanks[i].key] = plan.blanks[i]; }
    return m;
  }
  /* 지금 선택 표시(on)가 붙은 메뉴 버튼의 data-set 값 */
  function activeMenuSet(html) {
    var i = String(html).indexOf('class="menu-b on"');
    if (i < 0) return '';
    var mm = String(html).slice(i, i + 220).match(/data-set="([^"]+)"/);
    return mm ? mm[1] : '';
  }

  /* ---------- 사진 원문 (손글씨 수정 반영) ---------- */
  var CANON = [
    ['안녕하세요. 노인복지관, 보훈지청, 사례관리 현장에서 다양한 경험을 쌓아 온 사회복지사 김진아입니다.',
      '저는 어르신들이 편안하게 마음을 여시도록 따뜻하게 대화하고 경청하는 스킬을 제 강점이라고 생각합니다. 올해 7월부터는 춘천시치매안심센터에서 조기검진 업무를 직접 수행해 왔습니다. 그래서 채용 즉시 검진 업무에 투입될 수 있습니다. 믿고 함께 일할 수 있는 직원으로 함께 해야할 일이 생기면 열린마음과 긍정적인 자세로 성실히 임하겠습니다. 감사합니다.'],
    ['민원 응대에서는 민원인의 욕구를 파악하고, 어려움에 공감하며, 필요한 정보를 정확하고 어르신들이 이해할 수 있도록 안내하는 것이 중요하다고 생각합니다.',
      '도움을 구하러 오신 분들이기 때문에 먼저 경청으로 요구를 확인하고, 업무 매뉴얼을 정확하게 숙지해 필요한 정보를 드리겠습니다. 제공할 수 없는 서비스를 요구하시거나 감정적인 호소가 길어지는 민원인께는 적절히 경청하고 공감해 드린 뒤, 관내에서 이용할 수 있는 서비스 기관을 폭넓게 확인해 안내하겠습니다.',
      '그래도 제가 해결할 수 없는 부분은 혼자 판단하지 않고, 부족한 점을 솔직히 말씀드린 뒤 선임에게 도움을 요청해 끝까지 책임 있게 처리하겠습니다.'],
    ['치매안심센터는 어르신과 가족이 지역사회 안에서 치매로부터 안전하게 살아갈 수 있도록 예방부터 돌봄까지 원스톱으로 지원하는 기관입니다.',
      '구체적으로는 만 60세 이상 춘천시민을 대상으로 조기검진을 실시하고, 진단 어르신께는 치료비·조호물품 지원과 함께 지문 등록 및 배회감지기 보급으로 실종을 예방합니다. 아울러 장기요양서비스 미이용 어르신을 위한 인지자극 쉼터 프로그램과, 돌봄 가족을 위한 \'헤아림\' 교실 및 자조모임을 운영하며 치매 중증화 방지와 가족의 돌봄 부담 경감에 힘쓰고 있습니다.'],
    ['치매 조기검진은 치매를 일찍 발견해 적절한 치료와 관리로 중증화를 늦추고, 삶의 질을 높이기 위해 진행합니다. 검진은 총 3단계로 이루어집니다.',
      '1단계는 인지선별검사로 약 15분 정도가 소요됩니다. 이 검사에서 인지저하 의심군으로 분류된 분들은 2단계 진단검사로 이어집니다. 약 1시간 30분 동안 신경인지검사를 통해 전문의 진찰을 진행합니다. 춘천시치매안심센터는 강원대학교병원, 한림대학교춘천성심병원의 신경과 전문의와 협진하고 있습니다. 3단계는 병원에서 정확한 원인을 파악하기 위해 감별검사를 추가로 진행합니다.'],
    ['조기검진 업무의 대표적인 애로사항은 치매에 대한 낙인감 때문에 검진을 거부하시는 경우와, 어르신이 설명이나 행정 절차를 이해하기 어려워하시는 경우라고 생각합니다.',
      '실제로 검진을 권해 드리면 치매 판정이 두려워 피하시는 분들이 종종 계셨고, 인지저하 의심군으로 안내받으면 먼저 부정부터 하시는 분들도 계셨습니다. 이럴 때는 치매를 찾아내는 검사가 아니라 "100세 시대를 대비해 뇌 건강을 미리 챙기는 검진"이라는 긍정적인 프레임으로 상담하는 것이 효과적이었습니다.',
      '또한 난청이 있는 어르신은 검사 결과 설명을 어려워하셔서, 증폭기와 큰 글씨 안내문 같은 시각 자료를 활용해 소통에 오해가 없도록 하겠습니다.',
      '마지막으로 업무 인계와 소통도 중요한 부분이라고 생각합니다. 상담 내용을 상담일지에 명료히 기록해, 다음 담당자가 업무를 무리없이 할 수 있도록 하겠습니다.']
  ];

  /* ---------- 인력개발원 22문항 — 원문과 반드시 남아야 하는 문구 ---------- */
  /* j1~j12: 2026-12-23 다시 만든 질문·응답 원문 (문단을 이으면 원문과 같다) */
  var JOBS_NEW_CANON = [
    [
      "안녕하세요. 노인복지 현장과 보조사업을 담당하며 어르신 곁에서 실무를 챙겨 온 지원자입니다.",
      "기관은 유기적인 조직이라고 생각합니다. 각자의 자리에서 제 몫을 단단히 지켜야 전체 업무가 수월하게 굴러가고, 어르신들께도 더 나은 서비스로 이어진다고 믿습니다.",
      "그동안 보조사업 회계와 서류 정리를 직접 익혀 오며, 꼼꼼한 행정이 현장을 든든하게 받친다는 걸 배웠습니다. 이곳에서도 작은 일 하나 놓치지 않고 성실하게 뒷받침하겠습니다. 감사합니다."
    ],
    [
      "안녕하십니까. 저는 노인복지 현장에서 어르신을 가까이 만나왔고, 강원북부하나센터에서는 도 사업과 회계를 담당해 세 곳의 감사를 지적사항 없이 마쳤습니다. 현장에 대한 이해와 꼼꼼함으로 개발원 담당자분들이 믿고 맡길 수 있는 사무보조원이 되겠습니다."
    ],
    [
      "한국노인인력개발원은 2005년 12월에 설립되어 노인일자리 및 사회활동 지원사업을 총괄 지원하는 기관으로 알고 있습니다. 2004년 약 3만 5천 개로 시작한 노인일자리가 2024년에는 103만 개 규모로 커졌고, 2024년 11월부터는 별도 법률도 시행되어 제도가 한층 단단해졌습니다.",
      "유형은 노인공익활동, 노인역량활용, 공동체사업단, 취업지원 등으로 나뉘며, 참여 어르신의 빈곤 완화와 의료비 절감 효과도 확인된 것으로 알고 있습니다. 앞으로는 양적 확대를 넘어 베이비붐 세대 수요에 맞춘 일자리 질 제고와 안전관리, 수행기관의 업무 부담 완화가 중요한 과제라고 생각합니다. 구체적으로는 수행기관의 서류·안전관리 부담을 줄이는 정산·점검 체크리스트와 전산 서식을 표준화하고, 베이비붐 세대와 경도인지장애 어르신처럼 상황이 다른 분들께 맞는 직무를 더 넓혀 가면 좋겠습니다."
    ],
    [
      "강원북부하나센터에서 도비·시비·자부담 등 여러 재원이 섞인 사업을 관리하며 세 곳의 감사에서 지적사항 없이 마무리한 경험이 있습니다. 노인일자리 사업도 다양한 재원과 수행기관이 함께 움직이는 만큼, 지침과 기한에 맞춰 서류와 증빙을 꼼꼼히 대조하고 정리해 담당자분들의 행정 부담을 덜어 드리겠습니다."
    ],
    [
      "최근 개발원이 봉천제일시장에 「마실터」를 개소했다는 소식을 인상 깊게 봤습니다. 고령인구가 늘면서 인지 저하로 일할 기회를 잃는 어르신도 많아질 텐데, 경도인지장애 어르신과 일반 어르신이 함께 전통시장 식당을 운영한다는 점이 의미 있게 다가왔습니다.",
      "저도 치매안심센터에서 인지선별검사를 진행하며 어르신들을 뵈었기에 더 관심이 갔습니다. 일상생활이 가능한 어르신이라면 다양한 경로로 사회참여와 일자리를 이어갈 수 있어야 한다고 생각하며, 입사하면 맡은 행정업무를 정확히 지원해 이런 사업에 보탬이 되겠습니다."
    ],
    [
      "경도인지장애 어르신과 일반 어르신 등 60세 이상 아홉 분이 함께 전통시장에서 식당을 운영하는 노인역량활용사업입니다. 어르신의 사회활동을 이어가고 전통시장에 활력을 더하는 것이 목적인 것으로 알고 있습니다."
    ],
    [
      "주문이나 조리 순서를 잊거나 바쁜 시간대에 당황하실 수 있다고 생각합니다. 역할을 단순화해서 나누고 순서를 보기 쉽게 안내하며, 일반 어르신과 짝을 이뤄 일하시면 서로 보완이 될 것 같습니다."
    ],
    [
      "어르신의 상태에 맞는 안전한 직무 발굴과 안전관리, 그리고 현장을 운영하는 수행기관과 지역사회의 지속적인 지원이 뒷받침되어야 한다고 생각합니다."
    ],
    [
      "예산과 증빙서류, 참여자 관련 자료를 기한 내에 정확히 정리해 담당자분들이 현장 관리와 수행기관 지원에 더 집중하실 수 있도록 돕겠습니다."
    ],
    [
      "「노노케어」도 관심 있게 보고 있습니다. 어르신이 도움을 받는 대상에 머무르지 않고, 다른 어르신을 돕는 주체로 참여한다는 점이 큰 의미가 있다고 생각합니다."
    ],
    [
      "제 강점은 크게 세 가지입니다.",
      "첫째는 책임감입니다. 강원북부하나센터 입사 당시 회계 담당자가 자주 바뀌고 팀장님도 퇴사하신 상황이었지만, G20 매뉴얼과 강의를 직접 찾아가며 독학으로 스터디해 1년 치 예산을 정리하고 결산을 마무리했습니다. 아무도 알려 주지 않는 업무도 스스로 찾아 공부해 끝까지 해내는 것이 제 책임감입니다.",
      "둘째는 업무를 체계화하는 능력입니다. 재원별로 관리할 수 있는 엑셀 서식을 만들어 활용했고, 사업계획 예산·결산 양식은 다른 센터들과도 공유했습니다.",
      "셋째는 눈높이에 맞춘 소통입니다. 치매안심센터에서 난청이 있는 어르신께는 증폭기를 활용해 차분히 안내하는 등 상대의 상황에 맞춰 응대했습니다."
    ],
    [
      "제 단점은 새로운 업무를 시작할 때 초반 속도가 다소 더딘 편이라는 점입니다. 꼼꼼하게 하려고 하나하나 메모하고 매뉴얼을 계속 확인하기 때문입니다.",
      "이를 보완하기 위해 적어 둔 내용을 업무 순서별 체크리스트로 정리해 반복해서 익힙니다. 그렇게 초반에 기본을 다져 두면 손에 익은 뒤에는 속도도 빨라지고 정확도도 높아집니다. 입사 후에도 초반에는 우선순위와 마감기한을 먼저 확인해 일정에 차질이 없도록 하겠습니다."
    ]
  ];

  var JOBS_KEYS = [
    ['노인복지 현장과 보조사업을 담당하며', '기관은 유기적인 조직이라고 생각합니다.', '꼼꼼한 행정이 현장을 든든하게 받친다는 걸', '작은 일 하나 놓치지 않고 성실하게 뒷받침하겠습니다.'],
    ['노인복지 현장에서 어르신을 가까이 만나왔고', '세 곳의 감사를 지적사항 없이 마쳤습니다.', '믿고 맡길 수 있는 사무보조원이 되겠습니다.'],
    ['2005년 12월에 설립되어', '2024년에는 103만 개 규모로 커졌고', '정산·점검 체크리스트와 전산 서식을 표준화하고', '경도인지장애 어르신처럼', '맞는 직무를 더 넓혀 가면 좋겠습니다'],
    ['도비·시비·자부담 등 여러 재원이 섞인 사업을 관리하며', '지침과 기한에 맞춰 서류와 증빙을 꼼꼼히 대조하고', '행정 부담을 덜어 드리겠습니다.'],
    ['봉천제일시장에 「마실터」를 개소했다는 소식', '경도인지장애 어르신과 일반 어르신이 함께 전통시장 식당을', '인지선별검사를 진행하며 어르신들을 뵈었기에'],
    ['60세 이상 아홉 분이 함께 전통시장에서 식당을 운영하는 노인역량활용사업', '전통시장에 활력을 더하는 것이 목적'],
    ['주문이나 조리 순서를 잊거나 바쁜 시간대에 당황하실 수 있다고', '역할을 단순화해서 나누고 순서를 보기 쉽게 안내하며', '짝을 이뤄 일하시면 서로 보완이 될 것 같습니다.'],
    ['상태에 맞는 안전한 직무 발굴과 안전관리', '지역사회의 지속적인 지원이 뒷받침되어야'],
    ['예산과 증빙서류, 참여자 관련 자료를 기한 내에 정확히 정리해', '수행기관 지원에 더 집중하실 수 있도록'],
    ['「노노케어」도 관심 있게 보고 있습니다.', '다른 어르신을 돕는 주체로 참여한다는 점'],
    ['강원북부하나센터 입사 당시 회계 담당자가 자주 바뀌고', '매뉴얼과 강의를 직접 찾아가며 독학으로 스터디해', '사업계획 예산·결산 양식은 다른 센터들과도 공유했습니다.', '난청이 있는 어르신께는 증폭기를 활용해 차분히 안내하는'],
    ['초반 속도가 다소 더딘 편이라는 점입니다.', '업무 순서별 체크리스트로 정리해 반복해서 익힙니다.', '우선순위와 마감기한을 먼저 확인해'],
    ["'당일 대조와 체크리스트'로 행정 오류", 'G20 집행대장 합계와 월말 증빙 금액', '잔액과 누락 증빙 목록을 먼저 정리'],
    ["'눈높이에 맞춘 한 번 더 확인'", '큰 글씨 안내문을 함께 보며 한 단계씩', '가능한 대안과 필요한 보완 서류'],
    ['작은 규모의 현장에서 실무를 맡아 왔지만', '더 크고 체계적인 공공 행정과 부딪혀 보고 싶습니다', '지침과 정산·행정 기준이 곧 제 경력의 탄탄한 무기', '바로 투입되어 맡은 몫을 깔끔하게 해내는 든든한 지원군'],
    ['기관의 기존 기준을 따르는 게 맞다고', '여쭤봐도 될까요?', '맡은 실행을 정확히 해내는 데 집중'],
    ['정해진 틀 안에서 차분하게 숫자와 서류', '하루씩 밀리지 않고 깔끔하게 맞춰졌을 때의 개운함', '체크리스트와 엑셀 서식을 다듬어 정확도'],
    ['사업 기간이나 계약 단위 프로젝트', '계약 기간 동안에는 맡은 업무를 끝까지 책임지고', '더 큰 규모의 공공 행정과 예산·지침을 제대로 부딪혀 배우고 싶습니다', '성실하고 치열하게 임하며 개발원에 꼭 필요한 사람'],
    ["'마감 기한'과 '후속 지급이 걸린 일'", '엑셀의 필터와 정렬, SUM·COUNTIF', '진행 상황을 중간중간 공유해 실수를 막겠습니다'],
    ['기한 내 빠짐없이 제출하려다 보니', '내용상 변동 없는 확정 이력이지만', '최신 발급본이 필요하시면 말씀해 주시는 즉시 다시 발급해 제출하겠습니다'],
    ['현장 경험과 꼼꼼한 행정 실무로 이 일을 충분히 잘 해낼 수 있다고 자신', '진심을 다해 부딪히며 결과로 보여 드리겠습니다', '밝은 태도와 꼼꼼한 기록으로 강원지역본부에 꼭 필요한 사무보조원'],
    ['103만 개 규모로 커진 만큼', '안전관리와 정산·서류 확인 부담이 커지는 점', '정산·점검 체크리스트와 전산 서식을 더 표준화', '경도인지장애 어르신처럼 일상생활이 가능한 분들', '「마실터」처럼 그분들께 맞는 직무를 더 넓혀', '현장의 목소리를 꼼꼼히 담아 전달']
  ];

  var REGIONAL_CANON = [
    /* g1 대리 결정 vs 의사결정지원 */
    "핵심 차이는 '결정의 주체가 누구인가'입니다. 과거에는 보호 차원에서 후견인이 대신 결정하는 경우가 많았지만, 가이드북이 강조하는 의사결정지원은 어르신에게도 의사결정능력이 남아 있다는 전제에서 출발합니다. 어르신이 이해하기 쉬운 환경과 정보를 만들어 드려 잔존능력을 최대한 활용해 스스로 선택하시게 돕고, 정말 판단이 어려울 때도 평소의 가치관과 생활방식을 바탕으로 의사를 추정하는 것이 원칙입니다. 불가피하게 대리 결정을 해야 할 때도 후견인 혼자 판단하지 않고 팀과 안심센터가 함께 최선의 이익을 따져야 합니다.",
    /* g2 의사결정지원 실제 적용 예시 */
    "먼저 후견인분의 걱정과 책임감에 공감한 뒤, 가이드북의 절차대로 한 단계씩 점검하시도록 안내하겠습니다. 어르신이 불합리해 보이는 선택을 하셨다고 바로 의사결정능력이 없다고 단정하기보다, 설명 방식이나 환경이 어르신께 어려웠던 건 아닌지 먼저 살펴야 합니다. 큰 글씨 자료나 충분한 시간을 드려 다시 여쭤보고, 평소 어르신이 중요하게 여기셨던 생활 방식이 무엇인지 확인해 보시도록 돕겠습니다. 그래도 삶에 중대한 피해가 우려될 때만 시·군 안심센터 및 전문가와 함께 최소한의 범위에서 개입하도록 조율하겠습니다.",
    /* g3 광역치매센터 vs 시·군 치매안심센터 */
    "시·군 치매안심센터가 어르신과 가족을 최일선에서 직접 만나는 '실행 거점'이라면, 광역치매센터는 그 현장들이 흔들리지 않도록 기준과 자원을 받쳐 주는 '허브이자 서포터'라고 생각합니다. 치매공공후견사업에서도 시·군 센터가 대상자를 발굴·연계할 때, 광역센터는 양질의 후견인 후보자를 모집하고 21시간 양성교육과 보수교육을 운영하며 인력풀을 관리합니다. 현장에서 직접 겪어 본 시·군 센터의 애로사항을 잘 아는 만큼, 두 기관이 매끄럽게 손발을 맞추도록 돕겠습니다.",
    /* g4 2026 신규: 치매안심재산관리서비스 */
    "치매안심재산관리서비스는 어르신의 재산을 안전하게 신탁·관리해 경제적 착취나 방치를 막아 주는 제도이고, 공공후견인은 어르신의 신상 보호와 일상적인 의사결정을 돕는 제도입니다. 두 제도가 함께 가면 재산은 안전하게 묶어 두면서 일상생활비 지출이나 병원 진료·복지서비스 신청은 후견인이 곁에서 세심히 지원할 수 있어 시너지가 매우 큽니다. 광역센터 담당자로서 두 제도의 기준과 연계 절차를 정확히 익혀 시·군 센터에 안내하겠습니다.",
    /* g5 08:30 출근 & 1급 후 경력 */
    "네, 충분히 해낼 수 있습니다. 출근 시간이 8시 30분으로 이른 편이지만 가족과 등교·생활 일정을 이미 맞춰 두어 업무에 지장이 없습니다. 또한 1급 취득은 최근이지만 그 전에도 노인복지관 재가복지, 시청 통합사례관리, 하나센터 보조사업과 협회 보수교육 운영까지 현장에서 계속 실무를 이어 왔습니다. 새 직장에서 배울 자세로 꼼꼼히 익혀 빠르게 제 몫을 해내겠습니다.",
    /* g6 대상자와 '특정후견' 원칙 */
    "지원 대상은 치매 진단을 받은 어르신 중 권리를 대변해 줄 가족이 없거나 실질적인 돌봄이 닿지 않는 분으로, 기초생활수급자나 차상위 계층 등 저소득층을 우선 지원합니다. 이 사업이 성년후견이 아닌 '특정후견'을 원칙으로 하는 이유는 어르신의 잔존능력과 자기결정권을 최대한 지키기 위해서입니다. 어르신의 권리를 전부 제한하는 대신, 가정법원 심판문에서 정한 꼭 필요한 사무와 대리권 범위 안에서만 후견인이 돕도록 되어 있습니다.",
    /* g7 신청~활동 개시 6개월 절차 */
    "매뉴얼상 절차는 총 6단계로 진행됩니다. 서비스 신청과 대상자 선정 후, 후견인을 매칭해 가정법원에 후견심판을 청구하고, 심판 결정을 받아야 비로소 후견 활동이 시작됩니다. 법원 심판 청구 준비부터 결정까지 거치다 보니 최소 6개월 이상이 걸립니다. 그래서 광역치매센터가 미리 준비된 후견인 인력풀을 안정적으로 확보해 두어야 시·군 센터에서 추천 요청이 왔을 때 지체 없이 연결할 수 있다고 생각합니다.",
    /* g8 후견인의 5대 사무와 법적 한계 */
    "후견인이 지원하는 주요 사무는 장기요양 등 복지서비스 신청, 병원 진료·의료비 지출, 임대차 등 주거 사무, 일상생활비와 통장 관리, 등본 발급 같은 공법상 신청 5가지입니다. 반면 매뉴얼에서 엄격히 제한하는 한계도 분명합니다. 법원 심판문에 없는 권한은 행사할 수 없고, 사전연명의료의향서 대리 작성이나 요양병원·정신의료기관 격리 입원, 피후견인과 이해가 충돌하는 행위는 후견인이 임의로 결정할 수 없으며 법원 허가나 감독 절차를 거쳐야 합니다.",
    /* g9 매뉴얼상 기관별 역할 분담 */
    "시·군 치매안심센터가 어르신을 직접 발굴해 대상자로 선정하고, 심판청구 지원과 월별 활동 모니터링을 맡는 '현장 실행 주체'라면, 광역치매센터는 양질의 후견인 후보자를 선발하고 21시간 양성교육과 보수교육을 운영하며 인력풀을 관리·추천하는 '광역 거점'입니다. 저는 과거 사회복지사협회에서 보수교육을 전담했던 경험과 현재 시 치매안심센터 근무 경험을 모두 갖고 있어, 두 기관의 역할이 현장에서 어긋나지 않게 잇는 역할을 잘 해낼 수 있습니다.",
    /* g10 의사결정지원 4단계 & 투명성 */
    "두 가지입니다. 첫째는 의사결정지원 4단계 원칙으로, 지원 환경을 먼저 만들고 잔존능력을 평가한 뒤 본인의 평소 가치관에 따른 추정 의사를 존중하며, 정말 불가피할 때만 최선의 이익을 기준으로 대리 결정하는 것입니다. 둘째는 투명한 기록입니다. 후견인이 매월 금전지출내역서와 활동내역서를 작성하고 매년 법원에 정기후견사무보고서를 내야 하는 만큼, 제가 가진 보탬e·G20 정산 경험을 살려 후견인분들이 증빙과 보고를 어려워하지 않도록 꼼꼼히 안내하겠습니다."
  ];

  /* ---------- 0. 환경 ---------- */
  sec('0. 준비');
  ok(!!IP, 'app.js 가 IP 전역을 만들었다');
  if (!IP) {
    G.__report = out.join('\n') + '\n\nRESULT FAIL';
    return;
  }
  var QS = IP.DATA.questions;
  eq(QS.length, 15, '기본 세트(치매안심센터) 문항이 15개다');
  ok(G.__html('app').length > 0, '첫 화면이 그려졌다 (app.innerHTML 비어있지 않음)');
  eq(IP.SETS.length, 4, '세트가 4개다 (치매안심센터 · 인력개발원 · 광역치매센터 · AI·인성)');
  eq(IP.SETS[0].id + '/' + IP.SETS[1].id + '/' + IP.SETS[2].id + '/' + IP.SETS[3].id, 'dementia/jobs/regional/ai',
    '세트 id: dementia · jobs · regional · ai');

  /* ---------- 1. 원문 정확성 ---------- */
  sec('1. 사진 원문 · 손글씨 수정 반영');
  for (var i = 0; i < 5; i++) {
    eq(IP.textOf(i), CANON[i].join('\n'), 'Q' + (i + 1) + ' 본문이 사진과 한 글자도 다르지 않다');
  }
  var q2 = IP.textOf(1);
  ok(q2.indexOf('어르신들이 이해할 수 있도록 안내하는') !== -1, 'Q2: 손글씨 "어르신들이 이해할 수 있도록" 반영');
  ok(q2.indexOf('신속하게') === -1, 'Q2: 취소선 그은 "신속하게" 는 들어가지 않았다');
  ok(q2.indexOf('제 업무에 있어서는') === -1, 'Q2: 취소선 그은 "제 업무에 있어서는" 은 들어가지 않았다');
  ok(IP.textOf(0).indexOf('함께 해야할 일이 생기면 열린마음과 긍정적인 자세로') !== -1, 'Q1: "함께" 손글씨 반영');
  ok(IP.textOf(3).indexOf('약 1시간 30분') !== -1 && IP.textOf(3).indexOf('약 15분') !== -1, 'Q4: 15분 · 1시간 30분 숫자');
  ok(IP.textOf(2).indexOf('만 60세 이상') !== -1 && IP.textOf(2).indexOf('헤아림') !== -1, 'Q3: 만 60세 이상 · 헤아림');
  ok(IP.textOf(4).indexOf('100세 시대를 대비해 뇌 건강을 미리 챙기는 검진') !== -1, 'Q5: "100세 시대 ... 검진" 프레임');
  ok(IP.textOf(4).indexOf('증폭기와 큰 글씨 안내문') !== -1, 'Q5: 증폭기 · 큰 글씨 안내문');

  /* ---------- 2. 뼈대 ---------- */
  sec('2. 핵심 뼈대');
  for (var s = 0; s < 5; s++) {
    var sk = QS[s].skeleton;
    ok(sk.length >= 3 && sk.length <= 4, 'Q' + (s + 1) + ' 뼈대가 ' + sk.length + '단계 (3~4)');
    var allIn = true;
    for (var k = 0; k < sk.length; k++) { if (!sk[k].k || !sk[k].v) allIn = false; }
    ok(allIn, 'Q' + (s + 1) + ' 뼈대 항목에 키워드·설명이 모두 있다');
  }
  ok(IP.flowLine(0) === '경험 → 강점 → 즉시 투입 → 자세', 'Q1 흐름: ' + IP.flowLine(0));

  /* ---------- 3. 빈칸 ---------- */
  sec('3. 빈칸 뚫기 (2단계)');
  for (var q = 0; q < 5; q++) {
    var paras = IP.parasOf(q);
    for (var lv = 1; lv <= 2; lv++) {
      var plan = IP.renderBlanked(q, lv);
      ok(plan.total > 0, 'Q' + (q + 1) + ' L' + lv + ' 빈칸 ' + plan.total + '개 생성');
      // 되돌리면 원문과 같아야 한다 (겹침·누락 없음)
      var rebuilt = [];
      var byKey = byKeyOf(plan);
      for (var p = 0; p < plan.htmls.length; p++) { rebuilt.push(unblank(plan.htmls[p], byKey)); }
      eq(rebuilt.join('\n'), paras.join('\n'), 'Q' + (q + 1) + ' L' + lv + ' 빈칸을 되돌리면 원문과 같다');
      // 모든 빈칸의 답이 본문에 실제로 있다
      var missingAns = 0;
      for (var b = 0; b < plan.blanks.length; b++) {
        if (IP.textOf(q).indexOf(plan.blanks[b].ans) === -1) missingAns++;
      }
      eq(missingAns, 0, 'Q' + (q + 1) + ' L' + lv + ' 빈칸 답이 모두 본문 안에 있다');
    }
    ok(IP.renderBlanked(q, 2).total > 0, 'Q' + (q + 1) + ' 2단계에 빈칸이 있다');
    var len = IP.textOf(q).replace(/\n/g, '').length;
    var c1 = 0, c2 = 0;
    IP.renderBlanked(q, 1).blanks.forEach(function (b) { c1 += b.len; });
    IP.renderBlanked(q, 2).blanks.forEach(function (b) { c2 += b.len; });
    ok(c2 / len >= 0.45 && c2 > c1 * 2,
      'Q' + (q + 1) + ' 2단계는 문장 절반 이상을 가린다 (' + Math.round(c1 / len * 100) + '% → ' + Math.round(c2 / len * 100) + '%)');
  }
  // 힌트 규칙
  ok(IP.chosung('노인복지관') === 'ㄴㅇㅂㅈㄱ', '초성 힌트: 노인복지관 → ' + IP.chosung('노인복지관'));
  ok(IP.chosung('15분') === '15ㅂ', '초성 힌트는 숫자를 살린다: 15분 → ' + IP.chosung('15분'));
  var p1 = IP.renderBlanked(0, 1);
  ok(p1.htmls.join('').indexOf('<span class="blank-hint">ㄴㅇㅂㅈㄱ</span>') !== -1, '1단계 칩은 초성 힌트를 보여준다');
  var p2 = IP.renderBlanked(0, 2);
  ok(p2.blanks[0].hint.indexOf('…') !== -1, '2단계 칩은 첫 단어 힌트 (예: ' + p2.blanks[0].hint + ')');

  /* ---------- 4. 화면 ---------- */
  sec('4. 화면 · 홈');
  IP.goHome();
  var home = IP.html();
  eq(count(home, 'class="qcard-btn"'), 15, '홈에 문항 카드 15개');
  ok(home.indexOf('면접 <span>암기</span> 노트') !== -1, '홈 제목');
  ok(home.indexOf('외운 질문') !== -1, '홈 진행 표시');
  ok(home.indexOf('이렇게 외워요') !== -1, '홈 4단계 안내');
  for (var t = 0; t < 5; t++) { ok(home.indexOf(esc(QS[t].title)) !== -1, '홈에 "' + QS[t].title + '" 카드'); }

  sec('5. 1단계 읽기');
  IP.openQ(0);
  var read = IP.html();
  eq(IP.state.step, 1, '문항을 열면 1단계(읽기)');
  var rp = IP.parasOf(0);
  for (var r = 0; r < rp.length; r++) { ok(read.indexOf(esc(rp[r])) !== -1, '읽기 화면에 본문 문단 ' + (r + 1)); }
  ok(read.indexOf('핵심 뼈대') !== -1, '읽기 화면에 뼈대 카드');
  ok(read.indexOf('경험') !== -1 && read.indexOf('즉시 투입') !== -1, '뼈대 키워드가 화면에 보인다');
  ok(read.indexOf('1 / 15') !== -1, '문항 번호 표시');

  sec('6. 2단계 빈칸①');
  IP.setStep(2);
  var bl = IP.html();
  var plan1 = IP.renderBlanked(0, 1);
  eq(count(bl, '<button type="button" class="blank'), plan1.total, '빈칸 칩이 모두 그려졌다');
  ok(bl.indexOf('class="blank on"') === -1, '처음에는 모두 가려져 있다');
  ok(bl.indexOf(esc('노인복지관')) === -1, '가려진 답은 화면에 나오지 않는다');
  var k0 = plan1.blanks[0].key;
  IP.toggleBlank(k0);
  var bl2 = IP.html();
  ok(bl2.indexOf('class="blank on"') !== -1, '빈칸을 누르면 열린다');
  ok(bl2.indexOf(esc(plan1.blanks[0].ans)) !== -1, '연 칩에 정답이 보인다 (' + plan1.blanks[0].ans + ')');
  eq(IP.revealedCount(0, 1).open, 1, '확인한 빈칸 수 1');
  IP.toggleBlank(k0);
  eq(IP.revealedCount(0, 1).open, 0, '한 번 더 누르면 다시 가려진다');

  IP.doAct('revealAll');
  eq(IP.revealedCount(0, 1).open, plan1.total, '"전체 보기" 로 모두 열린다');
  ok(IP.html().indexOf('class="blank on"') !== -1, '전체 보기 화면 반영');
  IP.doAct('hideAll');
  eq(IP.revealedCount(0, 1).open, 0, '"전체 가리기" 로 모두 닫힌다');

  sec('7. 3단계 빈칸② (반쪽 가리기)');
  IP.setStep(3);
  var b2 = IP.html();
  eq(IP.state.step, 3, '3단계로 이동');
  var plan2 = IP.renderBlanked(0, 2);
  eq(count(b2, '<button type="button" class="blank'), plan2.total, '2단계 빈칸 칩 개수 일치');
  ok(b2.indexOf('문장 절반이 가려져 있어요') !== -1, '2단계 안내 문구');
  ok(b2.indexOf('…') !== -1, '첫 단어 힌트 표시');

  sec('8. 4단계 실전');
  IP.setStep(4);
  var sp = IP.html();
  eq(IP.state.step, 4, '4단계로 이동');
  ok(sp.indexOf(esc(QS[0].question)) !== -1, '면접 질문만 크게 보여준다');
  ok(sp.indexOf('0:00') !== -1, '타이머 0:00');
  ok(sp.indexOf('목표 1:00') !== -1, '목표 시간 표시');
  ok(sp.indexOf('0.85x 느리게') !== -1 && sp.indexOf('1.0x 보통') !== -1, 'TTS 속도 0.85x / 1.0x');
  ok(sp.indexOf('질문 듣기') !== -1 && sp.indexOf('모범답변 듣기') !== -1, 'TTS 질문·답변 듣기');
  ok(sp.indexOf('말해보기') !== -1, '음성인식 버튼');
  ok(sp.indexOf('외웠어요') !== -1, '숙달도 체크 버튼');
  ok(sp.indexOf('이 브라우저는 미지원') !== -1, '음성인식 미지원 환경에서도 안내만 하고 멈추지 않는다');
  ok(sp.indexOf(esc(CANON[0][1]).slice(0, 20)) === -1, '실전 화면에는 답변 전문이 노출되지 않는다');

  IP.doAct('hint');
  ok(IP.html().indexOf('뼈대 힌트 접기') !== -1, '뼈대 힌트 펼침');
  ok(IP.html().indexOf('즉시 투입') !== -1, '힌트에 뼈대 내용');
  IP.doAct('hint');
  ok(IP.html().indexOf('뼈대 힌트 보기') !== -1, '뼈대 힌트 접힘');

  /* ---------- 9. 타이머 ---------- */
  sec('9. 타이머');
  eq(IP.formatTime(0), '0:00', 'formatTime(0)');
  eq(IP.formatTime(75), '1:15', 'formatTime(75)');
  IP.doAct('timerToggle');
  ok(IP.state.timerOn === true, '타이머 시작');
  G.__tick(65);
  eq(IP.state.elapsed, 65, '65초 경과');
  ok(G.__el('timer').textContent === '1:05', '화면에 1:05 표시');
  IP.doAct('timerToggle');
  ok(IP.state.timerOn === false, '타이머 멈춤');
  eq(IP.store.best[QS[0].id], 65, '최근 기록 저장 (65초)');
  IP.doAct('timerReset');
  eq(IP.state.elapsed, 0, '초기화');

  /* ---------- 10. 문구 편집 ---------- */
  sec('10. 문구 편집 & 되돌리기');
  IP.setStep(1);
  IP.doAct('edit');
  ok(IP.html().indexOf('id="editBox"') !== -1, '편집 상자 열림');
  ok(IP.html().indexOf('원본') !== -1, '원본 배지');
  G.__el('editBox').value = '안녕하세요. 사회복지사 김진아입니다.\n저는 경청을 가장 큰 강점으로 생각합니다.';
  IP.doAct('saveEdit');
  eq(IP.textOf(0), '안녕하세요. 사회복지사 김진아입니다.\n저는 경청을 가장 큰 강점으로 생각합니다.', '고친 문구가 저장됐다');
  ok(IP.isEdited(0) === true, '편집됨 표시');
  ok(IP.html().indexOf('내가 고친 문구') !== -1, '편집 배지 표시');
  var raw = G.__store[IP.DATA.storageKey];
  ok(!!raw && raw.indexOf('사회복지사 김진아입니다') !== -1, 'localStorage 에 저장됐다');
  ok(IP.html().indexOf('원본으로 되돌리기') !== -1, '되돌리기 버튼 노출');
  IP.doAct('resetEdit');
  eq(IP.textOf(0), CANON[0].join('\n'), '원본으로 되돌아왔다');
  ok(IP.isEdited(0) === false, '편집 표시 해제');

  /* ---------- 11. 숙달도 ---------- */
  sec('11. 숙달도 체크');
  IP.openQ(2);
  IP.setStep(4);
  IP.doAct('mastered');
  ok(IP.isMastered(2) === true, 'Q3 외웠어요 체크');
  IP.goHome();
  ok(IP.html().indexOf('외운 질문 <b>1</b> / 15') !== -1, '홈 진행 1 / 15');
  ok(IP.html().indexOf('15문항 · 외운 1') !== -1, '메뉴 탭에 세트별 외운 수 표시');
  IP.openQ(2);
  IP.setStep(4);
  IP.doAct('mastered');
  ok(IP.isMastered(2) === false, '다시 누르면 체크 해제');

  /* ---------- 12. 말하기 점수 ---------- */
  sec('12. 말하기 점수');
  var target = IP.textOf(3);
  eq(IP.scoreSpeech(target, target), 100, '똑같이 말하면 100점');
  eq(IP.scoreSpeech('', target), 0, '아무 말도 안 하면 0점');
  var mid = IP.scoreSpeech('치매 조기검진은 일찍 발견해서 중증화를 늦추는 겁니다.', target);
  ok(mid > 10 && mid < 90, '일부만 말하면 중간 점수 (' + mid + '점)');
  var miss = IP.missingTerms('치매 조기검진은 일찍 발견해서 중증화를 늦추는 겁니다.', 3);
  ok(miss.indexOf('15분') !== -1, '빠진 낱말에 "15분" 이 잡힌다');
  var miss2 = IP.missingTerms(target, 3);
  eq(miss2.length, 0, '전부 말하면 빠진 낱말 없음');

  /* ================= 메뉴 전환 ================= */
  sec('13. 메뉴 — 두 세트 전환');
  IP.goHome();
  var mh = IP.html();
  eq(count(mh, 'class="menu-b'), 4, '홈 위쪽에 메뉴 버튼 4개 (치매안심센터 · 인력개발원 · 광역치매센터 · AI·인성)');
  ok(mh.indexOf('data-act="menu" data-set="dementia"') !== -1, '치매안심센터 탭이 있다');
  ok(mh.indexOf('data-act="menu" data-set="jobs"') !== -1, '인력개발원 탭이 있다');
  ok(mh.indexOf('data-act="menu" data-set="ai"') !== -1, 'AI·인성 탭이 있다');
  ok(mh.indexOf('--cols:4') !== -1, '메뉴가 4단 균등 배치 (--cols:4)');
  ok(count(mh, 'class="menu-b on"') === 1, '선택된 탭은 하나뿐');
  eq(activeMenuSet(mh), 'dementia', '처음에는 치매안심센터 탭이 선택돼 있다');
  eq(IP.state.set, 0, '처음 세트는 치매안심센터(0)');

  IP.doAct('menu', { set: 'jobs' });
  eq(IP.state.set, 1, '탭을 누르면 인력개발원으로 바뀐다');
  eq(IP.store.set, 'jobs', '마지막으로 본 세트가 저장된다');
  eq(IP.DATA.storageKey, 'kja_interview_prep_v1', '저장 키는 예전 그대로 (진행도 호환)');
  eq(IP.questions().length, 22, '인력개발원 문항은 22개');
  var jh = IP.html();
  eq(count(jh, 'class="qcard-btn"'), 22, '인력개발원 홈에 문항 카드 22개');
  ok(jh.indexOf('한국노인인력개발원 · 사무보조원') !== -1, '홈 위쪽에 인력개발원 이름');
  ok(jh.indexOf('외운 질문 <b>0</b> / 22') !== -1, '인력개발원 진행도는 따로 0 / 22');
  ok(count(jh, 'class="menu-b on"') === 1, '선택된 탭은 하나뿐 (인력개발원)');
  eq(activeMenuSet(jh), 'jobs', '인력개발원 탭이 선택 표시된다');
  ok(IP.html().indexOf('치매안심센터') !== -1, '다른 메뉴로 돌아갈 탭도 그대로 보인다');

  sec('14. 인력개발원 22문항');
  ok(jh.indexOf('2027.1.13.(수) 16:30') !== -1, '인력개발원 홈에 최신 대면 면접 일시(2027.1.13. 16:30) 안내');
  ok(jh.indexOf('서울지역본부') !== -1 && jh.indexOf('중구 세종대로 17 그레이츠숭례 19층') !== -1, '인력개발원 홈에 서울지역본부 장소 안내');
  ok(jh.indexOf('class="card guide"') !== -1, '인력개발원 홈에 일정 가이드 카드');
  ok(jh.indexOf('실전 예상 질문 22개') !== -1, '인력개발원 홈 소개글이 22문항 기준');
  ok(jh.indexOf('🎯 답변할 때 기억할 것') !== -1, '가이드 · 답변 팁 줄');
  ok(jh.indexOf('100만 개가 넘는 규모로 성장') !== -1, '가이드 · 2024년 수치 기준 안내');
  ok(jh.indexOf('길어지면 첫째(책임감)만') !== -1, '가이드 · 강점 답변 한 줄 팁');
  var JQ = IP.questions();
  for (var jn = 0; jn < JQ.length; jn++) {
    ok(!!JQ[jn].id && !!JQ[jn].title && !!JQ[jn].question, 'J' + (jn + 1) + ' 제목·질문 있음 (' + JQ[jn].title + ')');
    var jtext = IP.textOf(jn);
    for (var jk = 0; jk < JOBS_KEYS[jn].length; jk++) {
      ok(jtext.indexOf(JOBS_KEYS[jn][jk]) !== -1, 'J' + (jn + 1) + ' 원문 문구 유지: ' + JOBS_KEYS[jn][jk].slice(0, 22) + '…');
    }
    var jsk = JQ[jn].skeleton;
    ok(jsk.length >= 3 && jsk.length <= 4, 'J' + (jn + 1) + ' 뼈대 ' + jsk.length + '단계 (3~4)');
    var jskok = true;
    for (var jj = 0; jj < jsk.length; jj++) { if (!jsk[jj].k || !jsk[jj].v) jskok = false; }
    ok(jskok, 'J' + (jn + 1) + ' 뼈대 항목 완비');
    ok(JQ[jn].targetSec > 0, 'J' + (jn + 1) + ' 목표 시간 ' + IP.formatTime(JQ[jn].targetSec));
    for (var jlv = 1; jlv <= 2; jlv++) {
      var jp = IP.renderBlanked(jn, jlv);
      ok(jp.total > 0, 'J' + (jn + 1) + ' L' + jlv + ' 빈칸 ' + jp.total + '개 생성');
      var jbk = byKeyOf(jp), jreb = [];
      for (var jpp = 0; jpp < jp.htmls.length; jpp++) { jreb.push(unblank(jp.htmls[jpp], jbk)); }
      eq(jreb.join('\n'), IP.parasOf(jn).join('\n'), 'J' + (jn + 1) + ' L' + jlv + ' 빈칸을 되돌리면 원문과 같다');
      var jmiss = 0;
      for (var jb = 0; jb < jp.blanks.length; jb++) {
        if (jtext.indexOf(jp.blanks[jb].ans) === -1) jmiss++;
      }
      eq(jmiss, 0, 'J' + (jn + 1) + ' L' + jlv + ' 빈칸 답이 모두 본문 안에 있다');
    }
    var jlen = jtext.replace(/\n/g, '').length;
    var jc1 = 0, jc2 = 0;
    IP.renderBlanked(jn, 1).blanks.forEach(function (b) { jc1 += b.len; });
    IP.renderBlanked(jn, 2).blanks.forEach(function (b) { jc2 += b.len; });
    ok(jc2 / jlen >= 0.45 && jc2 > jc1 * 2,
      'J' + (jn + 1) + ' 반쪽 가리기가 절반 이상 (' + Math.round(jc1 / jlen * 100) + '% → ' + Math.round(jc2 / jlen * 100) + '%)');
  }
  ok(JQ[0].id === 'j1' && JQ[20].id === 'j21' && JQ[21].id === 'j22', '인력개발원 id 는 j1~j22 (치매 q1~q15 와 겹치지 않음)');
  eq(JQ.length, 22, '인력개발원 문항 22개');
  for (var jn2 = 0; jn2 < 12; jn2++) {
    eq(JQ[jn2].id, 'j' + (jn2 + 1), 'J' + (jn2 + 1) + ' id 는 j' + (jn2 + 1));
    eq(IP.textOf(jn2), JOBS_NEW_CANON[jn2].join('\n'), 'J' + (jn2 + 1) + (jn2 === 0 ? ' 답변은 2027-01-01 승인 40초 자기소개 원문 그대로' : ' 답변은 2026-12-23 질문·응답 원문 그대로'));
  }
  ok(JQ[0].title.indexOf('1분') === -1 && JQ[0].targetSec === 40, 'J1 은 40초 자기소개 (제목에 "1분" 없음 · 목표 40초)');
  ok(IP.textOf(0).indexOf('김진아') === -1, 'J1 답변에 이름 김진아가 없다 (블라인드용 "지원자입니다")');
  eq(JQ[19].id, 'j20', 'J20 id 는 j20');
  eq(JQ[19].title, '증빙서류 발급일', 'J20 제목은 증빙서류 발급일');
  eq(JQ[19].question, '증빙서류를 11월 30일 이후 발급분이 아닌 기존 보유 서류로 제출하신 이유는 무엇인가요?', 'J20 질문은 증빙서류 발급일 질문');
  eq(IP.textOf(19), '기한 내 빠짐없이 제출하려다 보니 기존에 발급받아 보관 중이던 서류를 먼저 첨부했습니다.\n내용상 변동 없는 확정 이력이지만, 최신 발급본이 필요하시면 말씀해 주시는 즉시 다시 발급해 제출하겠습니다.', 'J20 답변은 2026-12-22 선택한 후자 답변 원문 그대로');
  eq(JQ[20].id, 'j21', 'J21 id 는 j21');
  eq(JQ[20].title, '마지막 한마디', 'J21 제목은 마지막 한마디');
  eq(JQ[21].id, 'j22', 'J22 id 는 j22');
  eq(JQ[21].num, '22', 'J22 번호는 22');
  eq(JQ[21].title, '기관의 아쉬운 점·제안', 'J22 제목은 기관의 아쉬운 점·제안');
  eq(JQ[21].tag, '발전', 'J22 태그는 발전');
  eq(JQ[21].question, '우리 기관이나 노인일자리 사업을 보면서 아쉽다고 느낀 점이나, 앞으로 더 시도해 보면 좋을 방향이 있나요?', 'J22 질문');

  sec('15. 인력개발원 4단계 화면');
  IP.openQ(0);
  var jread = IP.html();
  eq(IP.state.step, 1, '인력개발원 문항도 읽기부터 시작');
  ok(jread.indexOf(esc(IP.parasOf(0)[0])) !== -1, '읽기 화면에 답변 문단');
  ok(jread.indexOf('1 / 22') !== -1, '문항 번호 1 / 22');
  ok(jread.indexOf('class="menu slim"') !== -1, '문항 화면에도 메뉴 전환 줄이 있다');
  IP.setStep(2);
  var jbl = IP.html();
  var jplan1 = IP.renderBlanked(0, 1);
  eq(count(jbl, '<button type="button" class="blank'), jplan1.total, '인력개발원 빈칸① 칩 모두 그려짐');
  ok(jbl.indexOf('class="blank on"') === -1, '인력개발원도 처음엔 모두 가려짐');
  var jk0 = jplan1.blanks[0].key;
  IP.toggleBlank(jk0);
  ok(IP.html().indexOf(esc(jplan1.blanks[0].ans)) !== -1, '인력개발원 빈칸이 눌러서 열린다 (' + jplan1.blanks[0].ans + ')');
  ok(IP.html().indexOf('class="blank on"') !== -1, '열린 칩 표시');
  IP.toggleBlank(jk0);
  IP.doAct('revealAll');
  eq(IP.revealedCount(0, 1).open, jplan1.total, '인력개발원 전체 보기');
  IP.doAct('hideAll');
  eq(IP.revealedCount(0, 1).open, 0, '인력개발원 전체 가리기');
  IP.setStep(3);
  var jb2 = IP.html();
  eq(count(jb2, '<button type="button" class="blank'), IP.renderBlanked(0, 2).total, '인력개발원 반쪽 가리기 칩 개수 일치');
  ok(jb2.indexOf('문장 절반이 가려져 있어요') !== -1, '인력개발원 반쪽 안내 문구');
  IP.setStep(4);
  var jsp = IP.html();
  ok(jsp.indexOf(esc(JQ[0].question)) !== -1, '인력개발원 실전 화면에 질문');
  ok(jsp.indexOf('목표 0:40') !== -1, '인력개발원 목표 시간 표시 (0:40)');
  ok(jsp.indexOf('외웠어요') !== -1, '인력개발원도 숙달 체크 버튼');
  IP.doAct('timerToggle');
  G.__tick(40);
  IP.doAct('timerToggle');
  eq(IP.store.best.j1, 40, '인력개발원 타이머 기록 저장');
  IP.doAct('timerReset');
  IP.doAct('mastered');
  ok(IP.isMastered(0) === true, '인력개발원 J1 외웠어요');
  IP.goHome();
  ok(IP.html().indexOf('외운 질문 <b>1</b> / 22') !== -1, '인력개발원 홈 진행 1 / 22');
  IP.openQ(0); IP.setStep(4); IP.doAct('mastered');
  ok(IP.isMastered(0) === false, '인력개발원 숙달 체크 해제');

  sec('16. 두 세트 진행도가 섞이지 않는다');
  IP.openQ(4);            // 인력개발원 J5
  IP.setStep(1);
  IP.doAct('edit');
  G.__el('editBox').value = '인력개발원 5번 — 내가 고친 문구';
  IP.doAct('saveEdit');
  eq(IP.textOf(4), '인력개발원 5번 — 내가 고친 문구', '인력개발원 문구 저장');
  IP.openQ(4); IP.setStep(4); IP.doAct('mastered');
  ok(IP.isMastered(4) === true, '인력개발원 J5 숙달 체크');

  IP.doAct('menu', { set: 'dementia' });
  eq(IP.state.set, 0, '치매안심센터로 돌아온다');
  eq(IP.questions().length, 15, '치매안심센터 문항 15개 그대로');
  eq(IP.textOf(0), CANON[0].join('\n'), '치매안심센터 1번은 고친 문구가 없다 (섞이지 않음)');
  eq(IP.textOf(4), CANON[4].join('\n'), '치매안심센터 5번도 원문 그대로');
  ok(IP.isMastered(4) === false, '인력개발원 숙달이 치매안심센터로 넘어오지 않는다');
  ok(IP.html().indexOf('외운 질문 <b>0</b> / 15') !== -1, '치매안심센터 진행도 그대로 0 / 15');
  ok(IP.html().indexOf('22문항 · 외운 1') !== -1, '메뉴 탭에는 인력개발원 진행도(1)가 보인다');

  IP.doAct('menu', { set: 'jobs' });
  eq(IP.textOf(4), '인력개발원 5번 — 내가 고친 문구', '인력개발원으로 돌아오면 고친 문구가 남아 있다');
  ok(IP.isMastered(4) === true, '인력개발원 숙달도 남아 있다');
  IP.openQ(4); IP.setStep(1); IP.doAct('resetEdit');
  eq(IP.textOf(4), IP.DATA.sets[1].questions[4].paragraphs.join('\n'), '되돌리면 인력개발원 원문');
  IP.openQ(4); IP.setStep(4); IP.doAct('mastered');
  ok(IP.isMastered(4) === false, '점검 뒤 숙달 해제');


  /* ================= 광역치매센터 (세 번째 세트) ================= */
  sec('17. 메뉴 — 세 세트 전환 (광역치매센터 추가)');
  IP.doAct('menu', { set: 'dementia' });
  IP.goHome();
  var mh3 = IP.html();
  eq(count(mh3, 'class="menu-b'), 4, '메뉴 버튼이 4개다');
  ok(mh3.indexOf('data-act="menu" data-set="regional"') !== -1, '광역치매센터 탭이 있다');
  ok(mh3.indexOf('--cols:4') !== -1, '메뉴가 4단 균등 배치 (--cols:4)');
  ok(mh3.indexOf('치매안심센터') !== -1 && mh3.indexOf('인력개발원') !== -1 &&
    mh3.indexOf('광역치매센터') !== -1 && mh3.indexOf('AI·인성') !== -1, '네 탭 이름이 모두 보인다');
  eq(activeMenuSet(mh3), 'dementia', '돌아오면 치매안심센터 탭이 선택돼 있다');

  IP.doAct('menu', { set: 'regional' });
  eq(IP.state.set, 2, '탭을 누르면 광역치매센터로 바뀐다');
  eq(IP.store.set, 'regional', '마지막으로 본 세트가 저장된다');
  eq(IP.questions().length, 10, '광역치매센터 문항은 10개');
  var rh = IP.html();
  eq(count(rh, 'class="qcard-btn"'), 10, '광역치매센터 홈에 문항 카드 10개');
  ok(rh.indexOf('강원광역치매센터 · 사회복지사') !== -1, '홈 위쪽에 광역치매센터 이름');
  ok(rh.indexOf('외운 질문 <b>0</b> / 10') !== -1, '광역치매센터 진행도는 따로 0 / 10');
  eq(activeMenuSet(rh), 'regional', '광역치매센터 탭이 선택 표시된다');
  eq(count(rh, 'class="menu-b on"'), 1, '선택된 탭은 하나뿐');

  sec('18. 광역치매센터 10문항 — 원문·뼈대·빈칸');
  var GQ = IP.questions();
  eq(GQ.length, 10, '문항 10개');
  for (var gn = 0; gn < GQ.length; gn++) {
    eq(GQ[gn].id, 'g' + (gn + 1), 'G' + (gn + 1) + ' id 는 g' + (gn + 1));
    ok(!!GQ[gn].title && !!GQ[gn].question, 'G' + (gn + 1) + ' 제목·질문 있음 (' + GQ[gn].title + ')');
    eq(GQ[gn].paragraphs.join(' '), REGIONAL_CANON[gn], 'G' + (gn + 1) + ' 답변이 가이드북 원문과 한 글자도 다르지 않다');
    eq(IP.textOf(gn), GQ[gn].paragraphs.join('\n'), 'G' + (gn + 1) + ' 화면 본문 = 문단 그대로');
    var gsk = GQ[gn].skeleton;
    ok(gsk.length >= 3 && gsk.length <= 4, 'G' + (gn + 1) + ' 뼈대 ' + gsk.length + '단계 (3~4)');
    var gskok = true;
    for (var gk = 0; gk < gsk.length; gk++) { if (!gsk[gk].k || !gsk[gk].v) gskok = false; }
    ok(gskok, 'G' + (gn + 1) + ' 뼈대 항목 완비');
    ok(GQ[gn].targetSec > 0, 'G' + (gn + 1) + ' 목표 시간 ' + IP.formatTime(GQ[gn].targetSec));
    var gtext = IP.textOf(gn);
    for (var glv = 1; glv <= 2; glv++) {
      var gp = IP.renderBlanked(gn, glv);
      ok(gp.total > 0, 'G' + (gn + 1) + ' L' + glv + ' 빈칸 ' + gp.total + '개 생성');
      var gbk = byKeyOf(gp), greb = [];
      for (var gpp = 0; gpp < gp.htmls.length; gpp++) { greb.push(unblank(gp.htmls[gpp], gbk)); }
      eq(greb.join('\n'), IP.parasOf(gn).join('\n'), 'G' + (gn + 1) + ' L' + glv + ' 빈칸을 되돌리면 원문과 같다');
      var gmiss = 0;
      for (var gb = 0; gb < gp.blanks.length; gb++) {
        if (gtext.indexOf(gp.blanks[gb].ans) === -1) gmiss++;
      }
      eq(gmiss, 0, 'G' + (gn + 1) + ' L' + glv + ' 빈칸 답이 모두 본문 안에 있다');
    }
    var glen = gtext.replace(/\n/g, '').length;
    var gc1 = 0, gc2 = 0;
    IP.renderBlanked(gn, 1).blanks.forEach(function (b) { gc1 += b.len; });
    IP.renderBlanked(gn, 2).blanks.forEach(function (b) { gc2 += b.len; });
    ok(gc2 / glen >= 0.45 && gc2 > gc1 * 2,
      'G' + (gn + 1) + ' 반쪽 가리기가 절반 이상 (' + Math.round(gc1 / glen * 100) + '% → ' + Math.round(gc2 / glen * 100) + '%)');
  }

  sec('19. 광역치매센터 4단계 화면 · 진행도 분리');
  IP.openQ(0);
  var gread = IP.html();
  eq(IP.state.step, 1, '광역치매센터 문항도 읽기부터 시작');
  ok(gread.indexOf(esc(IP.parasOf(0)[0])) !== -1, '읽기 화면에 답변 문단');
  ok(gread.indexOf('1 / 10') !== -1, '문항 번호 1 / 10');
  ok(gread.indexOf('class="menu slim"') !== -1, '문항 화면에도 세트 전환 줄이 있다');
  ok(count(gread, 'class="menu-b') === 4, '문항 화면 메뉴도 4개');

  IP.setStep(2);
  var gbl = IP.html();
  var gplan1 = IP.renderBlanked(0, 1);
  eq(count(gbl, '<button type="button" class="blank'), gplan1.total, '광역치매센터 빈칸① 칩 모두 그려짐');
  ok(gbl.indexOf('class="blank on"') === -1, '광역치매센터도 처음엔 모두 가려짐');
  var gk0 = gplan1.blanks[0].key;
  IP.toggleBlank(gk0);
  ok(IP.html().indexOf(esc(gplan1.blanks[0].ans)) !== -1, '빈칸이 눌러서 열린다 (' + gplan1.blanks[0].ans + ')');
  ok(IP.html().indexOf('class="blank on"') !== -1, '열린 칩 표시');
  IP.toggleBlank(gk0);
  IP.doAct('revealAll');
  eq(IP.revealedCount(0, 1).open, gplan1.total, '전체 보기');
  IP.doAct('hideAll');
  eq(IP.revealedCount(0, 1).open, 0, '전체 가리기');

  IP.setStep(3);
  var gb2 = IP.html();
  eq(count(gb2, '<button type="button" class="blank'), IP.renderBlanked(0, 2).total, '반쪽 가리기 칩 개수 일치');
  ok(gb2.indexOf('문장 절반이 가려져 있어요') !== -1, '반쪽 안내 문구');

  IP.setStep(4);
  var gsp = IP.html();
  ok(gsp.indexOf(esc(GQ[0].question)) !== -1, '실전 화면에 질문');
  ok(gsp.indexOf('목표 1:10') !== -1, '목표 시간 표시 (1:10)');
  ok(gsp.indexOf('외웠어요') !== -1, '숙달 체크 버튼');
  ok(gsp.indexOf(esc(IP.parasOf(0)[0]).slice(0, 20)) === -1, '실전 화면에는 답변 전문이 노출되지 않는다');
  IP.doAct('timerToggle');
  G.__tick(50);
  IP.doAct('timerToggle');
  eq(IP.store.best.g1, 50, '광역치매센터 타이머 기록 저장');
  IP.doAct('timerReset');
  IP.doAct('mastered');
  ok(IP.isMastered(0) === true, '광역치매센터 G1 외웠어요');
  IP.goHome();
  ok(IP.html().indexOf('외운 질문 <b>1</b> / 10') !== -1, '광역치매센터 홈 진행 1 / 10');
  ok(IP.html().indexOf('10문항 · 외운 1') !== -1, '메뉴 탭에 광역치매센터 외운 수 표시');

  IP.doAct('menu', { set: 'dementia' });
  ok(IP.html().indexOf('외운 질문 <b>0</b> / 15') !== -1, '광역치매센터 숙달이 치매안심센터로 넘어오지 않는다');
  IP.doAct('menu', { set: 'jobs' });
  ok(IP.html().indexOf('외운 질문 <b>0</b> / 22') !== -1, '인력개발원 진행도도 그대로');
  IP.doAct('menu', { set: 'regional' });
  ok(IP.isMastered(0) === true, '광역치매센터 숙달도 그대로 남아 있다');
  IP.openQ(0); IP.setStep(4); IP.doAct('mastered');
  ok(IP.isMastered(0) === false, '점검 뒤 숙달 해제');

  sec('20. 메뉴 선택이 다시 열어도 유지된다');
  G.localStorage.setItem(IP.DATA.storageKey, JSON.stringify({
    v: 1, set: 'jobs', edits: {}, mastered: {}, best: {}, lastQi: 0
  }));
  IP.load();
  eq(IP.state.set, 1, '저장된 세트(인력개발원)로 열린다');
  eq(IP.questions().length, 22, '인력개발원 22문항으로 열린다');

  /* ---------- 18. 예전 저장값 복원 ---------- */
  sec('21. 예전 저장값(메뉴 이전 버전) 복원');
  G.localStorage.setItem(IP.DATA.storageKey, JSON.stringify({
    v: 1, edits: { q5: '내가 고친 5번 답변' }, mastered: { q2: true, q4: true }, best: { q1: 71 }, lastQi: 3
  }));
  IP.load();
  eq(IP.state.set, 0, 'set 이 없던 예전 저장값은 치매안심센터로 열린다');
  eq(IP.textOf(4), '내가 고친 5번 답변', '예전 편집이 그대로 복원된다');
  ok(IP.isMastered(1) === true && IP.isMastered(3) === true, '예전 숙달 표시가 그대로 복원된다');
  eq(IP.store.best.q1, 71, '예전 기록이 그대로 복원된다');
  IP.goHome();
  ok(IP.html().indexOf('외운 질문 <b>2</b> / 15') !== -1, '홈 진행 2 / 15 로 복원');
  // 원래대로
  G.localStorage.setItem(IP.DATA.storageKey, JSON.stringify({ v: 1, edits: {}, mastered: {}, best: {}, lastQi: 0 }));
  IP.load();

  /* ================= 인력개발원 AI·인성 (네 번째 세트) ================= */
  sec('22. AI·인성 탭 — 가이드 카드 · 4단 메뉴');
  IP.doAct('menu', { set: 'ai' });
  eq(IP.state.set, 3, '탭을 누르면 AI·인성으로 바뀐다');
  eq(IP.store.set, 'ai', '마지막으로 본 세트가 저장된다');
  eq(IP.questions().length, 8, 'AI·인성 문항은 8개');
  var ah = IP.html();
  eq(count(ah, 'class="qcard-btn"'), 8, 'AI·인성 홈에 문항 카드 8개');
  ok(ah.indexOf('한국노인인력개발원 · 온라인 인성검사 &amp; AI면접') !== -1, '홈 위쪽에 AI·인성 이름');
  ok(ah.indexOf('외운 질문 <b>0</b> / 8') !== -1, 'AI·인성 진행도는 따로 0 / 8');
  eq(activeMenuSet(ah), 'ai', 'AI·인성 탭이 선택 표시된다');
  eq(count(ah, 'class="menu-b on"'), 1, '선택된 탭은 하나뿐 (AI·인성)');
  eq(count(ah, 'class="menu-b'), 4, '홈 메뉴 버튼 4개');
  ok(ah.indexOf('--cols:4') !== -1, '메뉴가 4단 균등 배치 (--cols:4)');
  ok(ah.indexOf('data-cols="4"') !== -1, '4단 메뉴 표시(data-cols)');
  ok(ah.indexOf('class="card guide"') !== -1, '상단 요약 가이드 카드가 있다');
  ok(ah.indexOf('2027.1.4.(월) 16:00 이후') !== -1, '가이드 · 링크 발송 일정');
  ok(ah.indexOf('2027.1.5.(화) ~ 1.6.(수) 14:00') !== -1, '가이드 · 응시 기간');
  ok(ah.indexOf('미응시 시 자동 불합격') !== -1, '가이드 · 미응시 자동 불합격');
  ok(ah.indexOf('서울 면접 참고자료 성격') !== -1, '가이드 · 서울 면접 참고자료 성격');
  ok(ah.indexOf('2027.1.13.(수) 16:30') !== -1, '가이드 · 대면 면접 일시');
  ok(ah.indexOf('중구 세종대로 17 그레이츠숭례 19층') !== -1, '가이드 · 서울지역본부 주소');
  ok(ah.indexOf('인성검사 팁') !== -1 && ah.indexOf('일관성 있게') !== -1, '가이드 · 인성검사 팁');
  ok(ah.indexOf('AI면접 팁') !== -1, '가이드 · AI면접 팁');
  ok(ah.indexOf('조용한 방') !== -1 && ah.indexOf('눈높이') !== -1, '가이드 · 조용한 방 · 카메라 눈높이');
  ok(ah.indexOf('생각 30초') !== -1 && ah.indexOf('40~60초') !== -1, '가이드 · 생각 30초 → 답변 40~60초');
  ok(ah.indexOf('밝은 표정') !== -1 && ah.indexOf('또박또박') !== -1, '가이드 · 밝은 표정 · 또박또박');
  ok(ah.indexOf('블라인드 금지어') !== -1 && ah.indexOf('출신지역') !== -1, '가이드 · 블라인드 금지어');
  ok(ah.indexOf('잡다(JOBDA)') !== -1, '가이드 · 잡다 무료 연습');

  sec('23. AI·인성 8문항 — 40초 분량 · 겸손 톤 · 블라인드');
  var AQ = IP.questions();
  var BANNED = ['팀장', '총괄', '학교', '대학', '학부', '대학원', '나이', '가족', '출신', '춘천', '강원', '남편', '아들', '딸', '김진아'];
  for (var an = 0; an < AQ.length; an++) {
    eq(AQ[an].id, 'a' + (an + 1), 'A' + (an + 1) + ' id 는 a' + (an + 1));
    ok(!!AQ[an].title && !!AQ[an].question, 'A' + (an + 1) + ' 제목·질문 있음 (' + AQ[an].title + ')');
    eq(AQ[an].targetSec, 40, 'A' + (an + 1) + ' 목표 시간 40초');
    var atext = IP.textOf(an);
    var alen = atext.replace(/\n/g, '').length;
    ok(alen >= 180 && alen <= 250, 'A' + (an + 1) + ' 답변 길이 ' + alen + '자 (180~250자 · 40~50초)');
    var bhits = [];
    for (var bn = 0; bn < BANNED.length; bn++) { if (atext.indexOf(BANNED[bn]) !== -1) bhits.push(BANNED[bn]); }
    eq(bhits.join(','), '', 'A' + (an + 1) + ' 팀장·총괄·블라인드 금지 표현 없음');
    var ask = AQ[an].skeleton;
    ok(ask.length >= 3 && ask.length <= 4, 'A' + (an + 1) + ' 뼈대 ' + ask.length + '단계 (3~4)');
    var askok = true;
    for (var aj = 0; aj < ask.length; aj++) { if (!ask[aj].k || !ask[aj].v) askok = false; }
    ok(askok, 'A' + (an + 1) + ' 뼈대 항목 완비');
    for (var alv = 1; alv <= 2; alv++) {
      var ap = IP.renderBlanked(an, alv);
      ok(ap.total > 0, 'A' + (an + 1) + ' L' + alv + ' 빈칸 ' + ap.total + '개 생성');
      var abk = byKeyOf(ap), areb = [];
      for (var app = 0; app < ap.htmls.length; app++) { areb.push(unblank(ap.htmls[app], abk)); }
      eq(areb.join('\n'), IP.parasOf(an).join('\n'), 'A' + (an + 1) + ' L' + alv + ' 빈칸을 되돌리면 원문과 같다');
      var amiss = 0;
      for (var ab = 0; ab < ap.blanks.length; ab++) { if (atext.indexOf(ap.blanks[ab].ans) === -1) amiss++; }
      eq(amiss, 0, 'A' + (an + 1) + ' L' + alv + ' 빈칸 답이 모두 본문 안에 있다');
    }
    var ac1 = 0, ac2 = 0;
    IP.renderBlanked(an, 1).blanks.forEach(function (b) { ac1 += b.len; });
    IP.renderBlanked(an, 2).blanks.forEach(function (b) { ac2 += b.len; });
    ok(ac2 / alen >= 0.45 && ac2 > ac1 * 2,
      'A' + (an + 1) + ' 반쪽 가리기가 절반 이상 (' + Math.round(ac1 / alen * 100) + '% → ' + Math.round(ac2 / alen * 100) + '%)');
  }

  sec('24. AI·인성 4단계 화면 · 진행도 분리');
  IP.openQ(0);
  var aread = IP.html();
  eq(IP.state.step, 1, 'AI·인성 문항도 읽기부터 시작');
  ok(aread.indexOf(esc(IP.parasOf(0)[0])) !== -1, '읽기 화면에 답변 문단');
  ok(aread.indexOf('1 / 8') !== -1, '문항 번호 1 / 8');
  ok(aread.indexOf('class="menu slim"') !== -1, '문항 화면에도 세트 전환 줄이 있다');
  ok(count(aread, 'class="menu-b') === 4, '문항 화면 메뉴도 4개');
  IP.setStep(2);
  var abl = IP.html();
  var aplan1 = IP.renderBlanked(0, 1);
  eq(count(abl, '<button type="button" class="blank'), aplan1.total, 'AI·인성 빈칸① 칩 모두 그려짐');
  ok(abl.indexOf('class="blank on"') === -1, 'AI·인성도 처음엔 모두 가려짐');
  var ak0 = aplan1.blanks[0].key;
  IP.toggleBlank(ak0);
  ok(IP.html().indexOf(esc(aplan1.blanks[0].ans)) !== -1, '빈칸이 눌러서 열린다 (' + aplan1.blanks[0].ans + ')');
  ok(IP.html().indexOf('class="blank on"') !== -1, '열린 칩 표시');
  IP.toggleBlank(ak0);
  IP.doAct('revealAll');
  eq(IP.revealedCount(0, 1).open, aplan1.total, '전체 보기');
  IP.doAct('hideAll');
  eq(IP.revealedCount(0, 1).open, 0, '전체 가리기');
  IP.setStep(3);
  var ab2 = IP.html();
  eq(count(ab2, '<button type="button" class="blank'), IP.renderBlanked(0, 2).total, '반쪽 가리기 칩 개수 일치');
  ok(ab2.indexOf('문장 절반이 가려져 있어요') !== -1, '반쪽 안내 문구');
  IP.setStep(4);
  var asp = IP.html();
  ok(asp.indexOf(esc(AQ[0].question)) !== -1, '실전 화면에 질문');
  ok(asp.indexOf('목표 0:40') !== -1, '목표 시간 표시 (0:40)');
  ok(asp.indexOf('외웠어요') !== -1, '숙달 체크 버튼');
  ok(asp.indexOf(esc(IP.parasOf(0)[0]).slice(0, 20)) === -1, '실전 화면에는 답변 전문이 노출되지 않는다');
  IP.doAct('timerToggle');
  G.__tick(38);
  IP.doAct('timerToggle');
  eq(IP.store.best.a1, 38, 'AI·인성 타이머 기록 저장');
  IP.doAct('timerReset');
  IP.doAct('mastered');
  ok(IP.isMastered(0) === true, 'AI·인성 A1 외웠어요');
  IP.goHome();
  ok(IP.html().indexOf('외운 질문 <b>1</b> / 8') !== -1, 'AI·인성 홈 진행 1 / 8');
  ok(IP.html().indexOf('8문항 · 외운 1') !== -1, '메뉴 탭에 AI·인성 외운 수 표시');
  IP.doAct('menu', { set: 'dementia' });
  ok(IP.html().indexOf('외운 질문 <b>0</b> / 15') !== -1, 'AI·인성 숙달이 치매안심센터로 넘어오지 않는다');
  IP.doAct('menu', { set: 'ai' });
  ok(IP.isMastered(0) === true, 'AI·인성 숙달도 그대로 남아 있다');
  IP.openQ(0); IP.setStep(4); IP.doAct('mastered');
  ok(IP.isMastered(0) === false, '점검 뒤 숙달 해제');

  /* ---------- 19. 오류 ---------- */
  sec('25. 자바스크립트 오류');
  eq((G.__errs || []).length, 0, 'JS 오류 0건' + ((G.__errs || []).length ? ' → ' + G.__errs.join(' | ') : ''));

  ok(fails === 0, '전체 점검 통과');
  out.push('\n통과 ' + (out.filter(function (l) { return l.indexOf('✔') !== -1; }).length) + '항목 · 실패 ' + fails + '항목');
  G.__report = out.join('\n') + '\n\nRESULT ' + (fails === 0 ? 'OK' : 'FAIL');
})();
