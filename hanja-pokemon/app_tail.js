  /* ---------------- 포획 배틀 ---------------- */
  function wildIdFor(key) {
    var i = gradeIndex(key);
    var list = window.MONSTERS || [];
    return list[i % list.length].id;
  }
  function wildName(key) {
    var id = wildIdFor(key);
    return window.monsterStageName(id, 2);
  }
  function startQuiz(gradeKey, opts) {
    var key = gradeKey || state.gradeKey;
    if (!isUnlocked(key)) return { ok: false, msg: '아직 잠긴 급수예요 🔒' };
    if (usageLocked()) { openLimitModal(); return { ok: false, msg: '오늘의 30분을 다 썼어요.' }; }
    var review = !!(opts && opts.review);
    var qs = review ? makeReviewQuiz(QUIZ_LEN) : makeQuiz(key, QUIZ_LEN);
    if (!qs.length) return { ok: false, msg: '복습할 오답이 아직 없어요!' };
    quiz = {
      grade: key, wildId: wildIdFor(key), questions: qs, idx: 0,
      wildHp: WILD_HP, answered: false, lastOk: false, combo: 0, bestCombo: 0,
      hearts: 3, ballFx: 0, shakes: 0, correct: 0, wrong: 0, finished: false,
      result: null, review: review, wildHanja: qs[0].c || '日'
    };
    state.daily.quiz = (state.daily.quiz || 0) + 1;
    state.stats.quizzes = (state.stats.quizzes || 0) + 1;
    save();
    return { ok: true, quiz: quiz };
  }
  function answerQuiz(index) {
    if (!quiz || quiz.answered || quiz.result) return null;
    var q = quiz.questions[quiz.idx];
    var ok = index === q.answer;
    quiz.answered = true;
    quiz.lastOk = ok;
    if (ok) {
      quiz.correct += 1;
      quiz.combo += 1;
      if (quiz.combo > quiz.bestCombo) quiz.bestCombo = quiz.combo;
      quiz.wildHp = Math.max(0, quiz.wildHp - HIT);
      quiz.ballFx += 1;
      quiz.shakes = quiz.combo >= 3 ? 3 : quiz.combo >= 2 ? 2 : 1;
      if (q.c) {
        quiz.wildHanja = q.c;
        delete state.wrongBook[quiz.grade + ':' + q.c];
      } else {
        var hc = String(q.hanja || '');
        if (hc) delete state.wrongBook[quiz.grade + ':' + hc];
      }
      state.coins += COIN_PER_CORRECT;
      state.stats.correct = (state.stats.correct || 0) + 1;
      state.daily.correct = (state.daily.correct || 0) + 1;
      if (quiz.bestCombo > (state.stats.bestCombo || 0)) state.stats.bestCombo = quiz.bestCombo;
      if (quiz.bestCombo > (state.daily.comboBest || 0)) state.daily.comboBest = quiz.bestCombo;
    } else {
      quiz.combo = 0;
      quiz.wrong += 1;
      quiz.hearts -= 1;
      if (q.c) state.wrongBook[quiz.grade + ':' + q.c] = (state.wrongBook[quiz.grade + ':' + q.c] || 0) + 1;
      state.stats.wrong = (state.stats.wrong || 0) + 1;
    }
    if (quiz.ballFx > 0 && quiz.wildHp === 0) quiz.capturedReady = true;
    save();
    return { ok: ok, correct: ok, text: q.correctText, quiz: quiz };
  }
  function nextQuestion() {
    if (!quiz) return null;
    if (quiz.hearts <= 0) { finishQuiz(); return quiz.result; }
    if (quiz.idx >= quiz.questions.length - 1) { finishQuiz(); return quiz.result; }
    quiz.idx += 1;
    quiz.answered = false;
    quiz.lastOk = false;
    quiz.shakes = 0;
    var q = quiz.questions[quiz.idx];
    if (q && q.c) quiz.wildHanja = q.c;
    return quiz.idx;
  }
  function finishQuiz() {
    if (!quiz || quiz.result) return quiz ? quiz.result : null;
    quiz.finished = true;
    var victory = quiz.hearts > 0 && quiz.correct >= 7;
    if (victory) quiz.wildHp = 0;
    var gs = gradeState(quiz.grade);
    var firstClear = false;
    var coins = 0;
    if (victory) {
      gs.clears = (gs.clears || 0) + 1;
      firstClear = gs.clears === 1;
      coins = COIN_CAPTURE;
      state.coins += coins;
      state.stats.captures = (state.stats.captures || 0) + 1;
      state.stats.exams = (state.stats.exams || 0) + 1;
      var pid = activePartnerId();
      if (partnerRecord(pid)) {
        partnerRecord(pid).wins = (partnerRecord(pid).wins || 0) + 1;
        partnerRecord(pid).affinity = Math.min(PARTNER_MAX, partnerAffinity(pid) + 5);
      }
    }
    if (quiz.correct > (gs.best || 0)) gs.best = quiz.correct;
    quiz.result = {
      victory: victory, correct: quiz.correct, total: quiz.questions.length,
      coins: coins, firstClear: firstClear, best: gs.best, review: quiz.review
    };
    save();
    return quiz.result;
  }
  function closeQuiz() { quiz = null; }
  function quitQuiz() {
    quiz = null;
    ui.tab = 'camp';
    return true;
  }

  /* ---------------- 체육관 배틀 (스페셜 대결) ---------------- */
  function gymDepth() { return state.gymStage || 0; }
  function gymUnlocked(stage) {
    if (state.testMode) return true;
    if (stage > GYM_MAX) return false;
    if (stage <= gymDepth()) return false; // 이미 이긴 체육관
    if (stage > gymDepth() + 1) return false;
    return clearedCount() >= stage;
  }
  function gymGrade(stage) {
    var g = window.gymByStage(stage);
    return g ? g.grade : 'g8';
  }
  function gymRewardFor(stage) { return GYM_REWARDS[stage - 1] || 0; }
  function gymCardHTML() {
    var depth = gymDepth();
    var total = GYM_MAX;
    var rows = '';
    for (var i = 1; i <= total; i++) {
      var g = window.gymByStage(i);
      var done = depth >= i;
      var open = gymUnlocked(i);
      var grade = gradeOf(g.grade);
      var btn;
      if (done) btn = '<span class="gym-pass">✅ PASS</span>';
      else if (open) btn = '<button class="btn btn-gold btn-small" data-act="gym-start" data-id="' + i + '">⚔️ 도전</button>';
      else btn = '<span class="gym-lock">🔒 ' + (i === depth + 1 ? grade.label + ' 포획 성공 후' : (i - 1) + '단계 PASS 후') + '</span>';
      rows += '<li class="gym-row' + (done ? ' done' : open ? ' open' : '') + '">' +
        '<span class="gym-no">' + i + '</span>' +
        '<span class="gym-face">' + window.trainerBustSVG({ stage: i, size: 44 }) + '</span>' +
        '<span class="gym-who"><b>' + g.name + '</b><i>' + g.title + ' · ' + g.badge + '</i></span>' +
        btn + '</li>';
    }
    return '<div class="panel gym-panel">' +
      '<div class="panel-head"><div><h2>🏟️ 체육관 배틀</h2>' +
      '<p class="muted small">급수 포획을 성공하면 다음 관장이 기다려요. 이기면 배지를 받아요.</p></div>' +
      '<span class="gym-count">배지 <b>' + depth + '</b>/' + total + '</span></div>' +
      '<ul class="gym-ladder">' + rows + '</ul>' +
      (depth >= total ? '<p class="gym-done-note">🏆 여섯 배지를 모두 모았어요! 당신은 마스터 트레이너!</p>' : '') +
      '</div>';
  }

  function gymTimerStop() {
    if (gym && gym.timer && typeof clearInterval === 'function') clearInterval(gym.timer);
    if (gym) gym.timer = null;
  }
  function gymTimerStart() {
    if (!gym) return null;
    gymTimerStop();
    if (typeof setInterval !== 'function') return null;
    gym.timer = setInterval(function () {
      if (!gym || gym.answered || gym.result) return;
      gym.timeLeft -= 1;
      gymPaintClock();
      if (gym.timeLeft <= 0) gymTimeout();
    }, 1000);
    return gym.timer;
  }
  function gymPaintClock() {
    if (typeof document === 'undefined') return;
    var el = document.getElementById('gymClock');
    if (el) el.textContent = '⏰ ' + Math.max(0, gym ? gym.timeLeft : 0) + '초';
  }
  function gymStart(stage) {
    var n = parseInt(stage, 10);
    if (!(n >= 1 && n <= GYM_MAX)) return { ok: false, msg: '없는 체육관이에요.' };
    if (!gymUnlocked(n)) {
      if (gymDepth() >= n) return { ok: false, msg: '이미 이긴 체육관이에요! ✅' };
      return { ok: false, msg: gradeOf(gymGrade(n)).label + ' 포획을 먼저 성공해 주세요 🔒' };
    }
    if (usageLocked()) return { ok: false, msg: '오늘의 30분을 다 썼어요.' };
    var g = window.gymByStage(n);
    gym = {
      stage: n, gym: g, grade: g.grade, leader: g.name, leaderId: g.monsterId,
      myId: activePartnerId(), myHp: GYM_HP, foeHp: GYM_HP,
      questions: makeQuiz(g.grade, GYM_QS), idx: 0, answered: false, lastOk: false,
      correct: 0, wrong: 0, combo: 0, bestCombo: 0, timeLeft: GYM_TIME, timer: null,
      cheer: g.taunt, finished: false, result: null, celeb: false
    };
    state.stats.gymPlays = (state.stats.gymPlays || 0) + 1;
    save();
    gymTimerStart();
    return { ok: true, gym: gym };
  }
  function gymAnswer(idx) {
    if (!gym || gym.answered || gym.result) return null;
    var q = gym.questions[gym.idx];
    var ok = idx === q.answer;
    gym.answered = true;
    gym.lastOk = ok;
    gymTimerStop();
    var bonus = partnerAffinity(gym.myId) >= EVO2_AT ? GYM_PARTNER_BONUS : 0;
    if (ok) {
      gym.correct += 1;
      gym.combo += 1;
      if (gym.combo > gym.bestCombo) gym.bestCombo = gym.combo;
      gym.foeHp = Math.max(0, gym.foeHp - (GYM_HIT + bonus));
      gym.cheer = (bonus ? '🤝 ' + partnerName(gym.myId) + '의 도움! ' : '') + gym.gym.cheer;
      state.coins += COIN_PER_CORRECT;
      state.stats.correct = (state.stats.correct || 0) + 1;
      state.daily.correct = (state.daily.correct || 0) + 1;
      if (q.c) delete state.wrongBook[gym.grade + ':' + q.c];
    } else {
      gym.combo = 0;
      gym.wrong += 1;
      gym.myHp = Math.max(0, gym.myHp - GYM_PENALTY);
      gym.cheer = '아쉬워요! ' + (q.explain || '');
      state.stats.wrong = (state.stats.wrong || 0) + 1;
      if (q.c) state.wrongBook[gym.grade + ':' + q.c] = (state.wrongBook[gym.grade + ':' + q.c] || 0) + 1;
    }
    if (gym.foeHp <= 0 || gym.myHp <= 0) gym.finished = true;
    save();
    return { ok: ok, correct: ok };
  }
  function gymTimeout() {
    if (!gym || gym.answered || gym.result) return null;
    gym.answered = true;
    gym.lastOk = false;
    gym.wrong += 1;
    gym.combo = 0;
    gym.myHp = Math.max(0, gym.myHp - GYM_PENALTY);
    gym.cheer = '⏰ 시간 초과! ' + gym.gym.taunt;
    state.stats.wrong = (state.stats.wrong || 0) + 1;
    if (gym.myHp <= 0) gym.finished = true;
    gymTimerStop();
    save();
    return { timeout: true };
  }
  function gymNext() {
    if (!gym) return null;
    if (gym.finished) return gymFinish();
    if (gym.idx >= gym.questions.length - 1) return gymFinish();
    gym.idx += 1;
    gym.answered = false;
    gym.lastOk = false;
    gym.timeLeft = GYM_TIME;
    gym.cheer = gym.gym.taunt;
    gymTimerStart();
    return gym.idx;
  }
  function gymFinish() {
    if (!gym || gym.result) return gym ? gym.result : null;
    gym.finished = true;
    gymTimerStop();
    var victory = gym.foeHp <= 0;
    var coins = 0;
    var firstWin = false;
    if (victory) {
      coins = gymRewardFor(gym.stage);
      state.coins += coins;
      firstWin = gym.stage === (state.gymStage || 0) + 1;
      if (gym.stage > (state.gymStage || 0)) state.gymStage = gym.stage;
      state.stats.gymWins = (state.stats.gymWins || 0) + 1;
      var pid = activePartnerId();
      if (partnerRecord(pid)) {
        partnerRecord(pid).wins = (partnerRecord(pid).wins || 0) + 1;
        partnerRecord(pid).affinity = Math.min(PARTNER_MAX, partnerAffinity(pid) + 10);
      }
      gym.celeb = true;
      if (typeof setTimeout === 'function') {
        setTimeout(function () {
          if (gym && gym.result && gym.celeb) { gym.celeb = false; render(); }
        }, 3000);
      }
    }
    gym.result = {
      victory: victory, stage: gym.stage, leader: gym.gym.name, badge: gym.gym.badge,
      badgeColor: gym.gym.badgeColor, badgeShape: gym.gym.badgeShape,
      correct: gym.correct, wrong: gym.wrong, coins: coins, firstWin: firstWin
    };
    save();
    return gym.result;
  }
  function gymSkipCeleb() {
    if (!gym) return null;
    gym.celeb = false;
    render();
    return true;
  }
  function gymClose() {
    gymTimerStop();
    gym = null;
    ui.tab = 'camp';
    return true;
  }

  /* ---------------- 화면 ---------------- */
  function hudHTML() {
    var pid = activePartnerId();
    var badge = claimableCount();
    return '<header class="hud">' +
      '<button class="hud-me" data-act="tab" data-tab="trainer" aria-label="내 정보">' +
      '<span class="hud-ava">' + window.monsterSVG({ id: pid, stage: partnerStage(partnerAffinity(pid)), size: 42 }) + '</span>' +
      '<span class="hud-id"><b>' + esc(state.name) + '</b><i>Lv.' + rank() + ' ' + rankTitle() + '</i></span>' +
      '</button>' +
      '<div class="hud-right">' +
      usageBadgeHTML() +
      (profiles.list.length > 1
        ? '<button class="prof-pill" data-act="tab" data-tab="trainer" aria-label="트레이너 전환">👥 <b>' + profiles.list.length + '</b></button>' : '') +
      '<span class="coin-pill" title="동전">🪙 <b>' + comma(state.coins) + '</b></span>' +
      (badge ? '<span class="badge-dot" title="받을 미션 ' + badge + '개">' + badge + '</span>' : '') +
      '</div></header>';
  }

  var TABS = [
    { key: 'camp', label: '캠프', ico: '⛺' },
    { key: 'study', label: '도감', ico: '📖' },
    { key: 'shop', label: '상점', ico: '🛍️' },
    { key: 'missions', label: '미션', ico: '🎯' },
    { key: 'trainer', label: '트레이너', ico: '🎒' }
  ];

  function tabbarHTML() {
    return '<nav class="tabbar">' + TABS.map(function (t) {
      return '<button class="tab' + (ui.tab === t.key ? ' on' : '') + '" data-act="tab" data-tab="' + t.key + '">' +
        '<span class="tab-ico">' + t.ico + '</span><span class="tab-label">' + t.label + '</span></button>';
    }).join('') + '</nav>';
  }

  function testToggleHTML() {
    var on = !!state.testMode;
    return '<button class="test-toggle' + (on ? ' on' : '') + '" data-act="toggle-test" aria-pressed="' + (on ? 'true' : 'false') + '">' +
      '<span class="tt-ico">🧪</span>' +
      '<span class="tt-text"><b>테스트 모드</b><i>' + (on ? '모든 급수·체육관이 열려 있어요' : '잠긴 급수도 바로 체험') + '</i></span>' +
      '<span class="sw' + (on ? ' on' : '') + '"></span></button>';
  }

  function partnerStripHTML() {
    var ids = ownedPartners();
    if (!ids.length) {
      return '<div class="panel partner-empty">' +
        '<div class="pe-ico">🥚</div>' +
        '<div><b>아직 캠프에 파트너가 없어요</b>' +
        '<p class="muted small">상점에서 파트너를 맞이하면 캠프에서 함께 자라요. 간식을 주고 쓰다듬어 진화시켜 보세요!</p></div>' +
        '<button class="btn btn-mint" data-act="tab" data-tab="shop" data-cat="partner">파트너 보러 가기</button>' +
        '</div>';
    }
    return '<div class="partner-strip">' + ids.map(function (id) {
      var info = window.monsterById(id);
      var aff = partnerAffinity(id);
      var stage = partnerStage(aff);
      var goal = partnerNextGoal(aff);
      var active = id === activePartnerId();
      return '<article class="partner-card' + (active ? ' active' : '') + '" data-partner="' + id + '">' +
        '<button class="partner-fig" data-act="partner-open" data-id="' + id + '" aria-label="' + window.monsterStageName(id, stage) + ' 돌보기">' +
        window.monsterSVG({ id: id, stage: stage, size: 64, mood: aff >= EVO3_AT ? 'love' : 'happy' }) + '</button>' +
        '<div class="partner-meta"><b>' + window.monsterStageName(id, stage) + '</b>' +
        '<span class="partner-attr" style="--a:' + info.attrColor + '">' + info.emoji + ' ' + info.attr + ' · ' + info.skill + '</span>' +
        '<div class="partner-bar"><i style="width:' + aff + '%"></i></div>' +
        '<span class="partner-goal">' + (goal ? '친밀도 ' + aff + ' · ' + goal.need + ' 더 주면 ' + goal.label : '친밀도 가득 ' + aff + ' 💗') + '</span></div>' +
        '<div class="partner-acts">' +
        (active ? '<span class="lead-tag">앞에 나옴</span>' : '<button class="btn btn-small btn-ghost" data-act="partner-lead" data-id="' + id + '">앞으로</button>') +
        '<button class="btn btn-small btn-mint" data-act="partner-pat" data-id="' + id + '">🤍 쓰다듬기</button>' +
        '<button class="btn btn-small btn-gold" data-act="partner-feed" data-id="' + id + '">🍪 간식 ' + SNACK_COST + '🪙</button>' +
        '</div></article>';
    }).join('') + '</div>';
  }

  function stepsHTML(g, locked) {
    var studied = step1Count(g.key);
    var s1 = step1Done(g.key);
    var exam = !locked && examReady(g.key);
    var pct = Math.min(100, Math.round(Math.min(studied, STUDY_NEED) / STUDY_NEED * 100));
    return '<div class="steps">' +
      '<div class="step' + (s1 ? ' done' : ' on') + '">' +
      '<span class="step-tag">STEP 1</span>' +
      '<div class="step-body"><b>한자 도감 등록</b>' +
      '<span class="step-desc">' + (s1 ? '목표 10자를 채웠어요. 이제 야생 한자몬을 만나러 가요!' : '이 급수 한자 ' + STUDY_NEED + '자를 등록하면 STEP 2 포획 배틀이 열려요') + '</span>' +
      '<div class="step-bar"><span class="bar"><i style="width:' + pct + '%"></i></span><em>' + Math.min(studied, STUDY_NEED) + '/' + STUDY_NEED + '자</em></div>' +
      '</div>' +
      '<button class="btn btn-mint step-btn" data-act="study-go" data-key="' + g.key + '">도감 열기</button>' +
      '</div>' +
      '<div class="step-tools">' +
      '<button class="btn btn-ghost" data-act="study-go" data-key="' + g.key + '">📖 도감 보기</button>' +
      '<button class="btn btn-mint" data-act="blink-go" data-key="' + g.key + '">✨ 뇌새김 암기</button>' +
      '</div>' +
      '<div class="step step-exam' + (exam ? ' ready' : ' locked') + '">' +
      '<span class="step-tag">STEP 2</span>' +
      '<div class="step-body"><b>포획 배틀</b>' +
      '<span class="step-desc">' + (locked
        ? '앞 급수 포획에 먼저 성공하면 이 급수를 볼 수 있어요'
        : (exam ? wildName(g.key) + ' 야생 한자몬과 배틀 — 이기면 포획 성공!' : '도감 ' + studied + '/' + STUDY_NEED + ' 등록 후 배틀 가능')) + '</span>' +
      '</div>' +
      (exam
        ? '<button class="btn btn-gold step-btn" data-act="start-quiz" data-key="' + g.key + '">🔴 포획 배틀</button>'
        : '<button class="btn btn-locked step-btn" data-act="study-go" data-key="' + g.key + '">' + (locked ? '🔒 잠김' : '🔒 공부 먼저') + '</button>') +
      '</div>' +
      (state.testMode ? '<p class="muted small">🧪 테스트 모드 — 공부·잠금을 건너뛰고 모든 배틀을 할 수 있어요.</p>' : '') +
      '</div>';
  }

  function campHTML() {
    var g = gradeOf(state.gradeKey) || window.HANJA_GRADES[0];
    var gs = gradeState(g.key);
    var lv = rank();
    var next = nextRankItem();
    var theme = activeTheme();
    var learned = learnedIn(g.key);
    var total = g.hanja.length;
    var pct = Math.round(learned / total * 100);
    var pid = activePartnerId();

    var dots = '';
    for (var i = 1; i <= 6; i++) dots += '<i class="hdot' + (i <= lv ? ' on' : '') + '"></i>';

    var themes = (window.CAMP_THEMES || []).filter(function (w) { return themeOwned(w.id); }).map(function (w) {
      return '<button class="wall-chip' + (state.theme === w.id ? ' on' : '') + '" data-act="theme-set" data-id="' + w.id + '">' +
        '<span class="wall-dot" style="background:linear-gradient(135deg,' + w.sky1 + ',' + w.accent + ')"></span>' + w.name + '</button>';
    }).join('');

    var decorRow = ownedDecor().length ? '<div class="furn-chips">' + ownedDecor().map(function (id) {
      var f = window.decorById(id);
      var on = !!state.placed[id];
      return '<button class="furn-chip' + (on ? ' on' : '') + '" data-act="decor-toggle" data-id="' + id + '">' +
        '<span>' + f.emoji + '</span>' + f.name + '<i>' + (on ? '캠프에 있음' : '빼 둠') + '</i></button>';
    }).join('') + '</div>' : '<p class="muted small">상점에서 캠프 장식을 사면 바로 캠프에 놓여요. 아래에서 넣고 뺄 수 있어요.</p>';

    return '<section class="view view-camp">' +
      '<div class="camp-hero">' +
      '<div class="hero-camp">' + window.campSVG({ level: lv }) + '</div>' +
      '<div class="camp-plaque">' +
      '<b>' + esc(state.name) + '의 캠프</b>' +
      '<span class="hp-lv">Lv.' + lv + ' · ' + rankTitle() + '</span>' +
      '<div class="hprog">' + dots + '</div>' +
      '<span class="hp-wall">' + theme.name + '</span>' +
      '</div>' +
      '<div class="lead-partner">' + window.monsterSVG({ id: pid, stage: partnerStage(partnerAffinity(pid)), size: 84, mood: 'joy' }) +
      '<span class="lead-name">' + partnerName(pid) + '</span></div>' +
      '</div>' +

      '<div class="panel grade-panel">' +
      '<div class="panel-head"><div><span class="chip chip-grade" style="--g:' + g.color + '">' + g.label + '</span>' +
      '<h2>' + g.emoji + ' ' + g.name + '</h2></div>' +
      '<span class="studied">도감 <b>' + learned + '</b>/' + total + '</span></div>' +
      '<p class="muted">' + g.intro + '</p>' +
      '<div class="bar-row"><span class="bar"><i style="width:' + pct + '%;background:' + g.color + '"></i></span>' +
      '<span class="bar-label">' + learned + '/' + total + '자</span></div>' +
      '<div class="exam-row"><span class="exam-face">' + g.bossEmoji + '</span>' +
      '<span class="exam-name">' + wildName(g.key) + ' 서식지</span>' +
      '<span class="exam-clear">' + (gs.clears ? '포획 ' + gs.clears + '회' : '아직 포획 전') + '</span></div>' +
      stepsHTML(g, !isUnlocked(g.key)) +
      '</div>' +

      '<div class="scene-card" data-theme="' + theme.id + '">' +
      sceneHTML() +
      '<div class="room-hint">💡 캠프의 파트너를 콕 누르면 함께 놀 수 있어요</div>' +
      '</div>' +

      partnerStripHTML() +
      gymCardHTML() +

      '<div class="panel camp-deco-panel"><h3 class="panel-title">🎨 캠프 꾸미기</h3>' +
      '<div class="wall-chips">' + themes + '</div>' + decorRow + '</div>' +
      '</section>';
  }

  function reviewCardHTML() {
    var n = wrongCount();
    if (!n) return '';
    return '<div class="panel review-panel">' +
      '<div class="review-head"><span class="review-ico">📕</span>' +
      '<div><b>오답 복습 노트</b><p class="muted small">틀린 한자 ' + n + '자를 다시 만나면 도감이 더 튼튼해져요.</p></div>' +
      '<button class="btn btn-gold" data-act="review-start">🔁 오답 복습 배틀</button></div>' +
      '</div>';
  }

  function studyHTML() {
    var key = ui.studyGrade;
    var g = gradeOf(key);
    var learned = learnedIn(key);
    var tiles = g.hanja.map(function (h) {
      var on = !!state.learned[key + ':' + h.c];
      var wrong = state.wrongBook[key + ':' + h.c] || 0;
      return '<button class="htile' + (on ? ' learned' : '') + (wrong ? ' shaky' : '') + '" data-act="hanja" data-key="' + key + '" data-c="' + h.c + '">' +
        '<span class="hchar">' + h.c + '</span><span class="hhun">' + esc(h.h) + '</span>' +
        (wrong ? '<span class="hwrong">' + wrong + '</span>' : '') +
        (on ? '<span class="hcheck">✓</span>' : '') + '</button>';
    }).join('');
    var vocab = g.vocab.map(function (v) {
      return '<li class="vocab-item"><b>' + v[0] + '</b><span class="vread">' + v[1] + '</span>' +
        '<span class="vmean">' + esc(v[2]) + '</span></li>';
    }).join('');
    var chips = window.HANJA_GRADES.map(function (gr) {
      var locked = !isUnlocked(gr.key);
      return '<button class="gchip' + (gr.key === key ? ' on' : '') + (locked ? ' locked' : '') + '" ' +
        'data-act="grade" data-key="' + gr.key + '">' + (locked ? '🔒 ' : '') + gr.label + '</button>';
    }).join('');

    var stepBanner = '<div class="step-banner' + (step1Done(key) ? ' done' : '') + '">' +
      '<b>STEP 1 · 도감</b><span>' + Math.min(step1Count(key), STUDY_NEED) + '/' + STUDY_NEED + '자</span>' +
      '<div class="step-banner-bar"><i style="width:' + Math.min(100, Math.round(Math.min(step1Count(key), STUDY_NEED) / STUDY_NEED * 100)) + '%"></i></div>' +
      '<em>' + (step1Done(key) ? '포획 배틀 준비 완료' : (STUDY_NEED - step1Count(key)) + '자 더 등록하면 배틀 열림') + '</em>' +
      '</div>';
    var modes = '<div class="study-modes">' +
      '<button class="mode-chip' + (ui.studyMode === 'cards' ? ' on' : '') + '" data-act="study-mode" data-mode="cards">📇 한자 카드</button>' +
      '<button class="mode-chip' + (ui.studyMode === 'blink' ? ' on' : '') + '" data-act="study-mode" data-mode="blink">✨ 상형·깜빡이</button>' +
      '</div>';
    var head = '<section class="view view-study"><div class="gchips">' + chips + '</div>' + stepBanner + modes;

    if (ui.studyMode === 'blink') {
      return head + blinkHTML() + reviewCardHTML() + '<div class="cta-row">' +
        (examReady(key)
          ? '<button class="btn btn-gold" data-act="start-quiz" data-key="' + key + '">⚡ STEP 2 · 포획 배틀</button>'
          : '<button class="btn btn-locked" data-act="study-need" data-key="' + key + '">🔒 STEP 2 배틀 — 도감 ' + step1Count(key) + '/' + STUDY_NEED + '</button>') +
        '</div></section>';
    }

    return head +
      '<div class="panel">' +
      '<div class="panel-head"><div><span class="chip chip-grade" style="--g:' + g.color + '">' + g.label + '</span>' +
      '<h2>' + g.emoji + ' ' + g.name + '</h2></div>' +
      '<div class="studied">등록 <b>' + learned + '</b>/' + g.hanja.length + '</div></div>' +
      '<div class="bar-row"><span class="bar"><i style="width:' + Math.round(learned / g.hanja.length * 100) + '%;background:' + g.color + '"></i></span></div>' +
      '<div class="htiles">' + tiles + '</div>' +
      '<div class="cta-row">' +
      (examReady(key)
        ? '<button class="btn btn-gold" data-act="start-quiz" data-key="' + key + '">⚡ STEP 2 · 포획 배틀</button>'
        : '<button class="btn btn-locked" data-act="study-need" data-key="' + key + '">🔒 STEP 2 배틀 — 도감 ' + step1Count(key) + '/' + STUDY_NEED + '</button>') +
      '</div>' +
      '</div>' +
      reviewCardHTML() +
      '<div class="panel">' +
      '<h3 class="panel-title">📜 대표 한자어</h3>' +
      '<ul class="vocab">' + vocab + '</ul>' +
      '</div>' +
      '</section>';
  }

  function shopThumb(it) {
    if (it.cat === 'partner') return window.monsterSVG({ id: it.monsterId, stage: 1, size: 88 });
    if (it.cat === 'decor') return '<span class="decor-thumb">' + it.emoji + '</span>';
    if (it.cat === 'rank') return '<span class="rank-thumb">' + window.campSVG({ level: it.level || 2 }).replace('<svg class="camp-svg"', '<svg class="camp-svg mini"') + '</span>';
    if (it.cat === 'item') {
      var b = null;
      for (var i = 0; i < (window.SHOP_BALLS || []).length; i++) if ('ball_' + window.SHOP_BALLS[i].tone === it.id || window.SHOP_BALLS[i].id === it.id) b = window.SHOP_BALLS[i];
      return window.ballSVG({ size: 84, tone: (it.tone || 'red') });
    }
    if (it.cat === 'theme') {
      var w = window.themeById(it.id);
      return '<span class="wall-swatch" style="background:linear-gradient(135deg,' + w.sky1 + ',' + w.sky2 + ' 60%,' + w.accent + ')">' +
        '<i style="background:' + w.ground + '"></i><em>🎨</em></span>';
    }
    return '<span class="snack-thumb">' + it.emoji + '</span>';
  }

  function shopCard(it) {
    var owned = window.shopOwns(state, it.id);
    var active = window.shopActiveSlot(state, it.id);
    var afford = state.coins >= it.price;
    var btn = '';
    if (it.cat === 'snack') {
      btn = '<button class="btn btn-buy' + (afford ? '' : ' poor') + '" data-act="buy" data-id="' + it.id + '"' + (afford ? '' : ' disabled') + '>🪙 ' + comma(it.price) + ' 먹이기</button>';
    } else if (it.cat === 'rank') {
      var cur = rank();
      if (it.level === cur) btn = '<button class="btn btn-worn" disabled>지금 등급</button>';
      else if (it.level < cur) btn = '<button class="btn btn-done" disabled>지나온 등급</button>';
      else if (it.level === cur + 1) {
        btn = '<button class="btn btn-buy' + (afford ? '' : ' poor') + '" data-act="buy" data-id="' + it.id + '"' + (afford ? '' : ' disabled') + '>🪙 ' + comma(it.price) + ' 승급</button>';
      } else btn = '<button class="btn btn-locked" disabled>Lv.' + (it.level - 1) + ' 먼저</button>';
    } else if (it.cat === 'partner' && owned) {
      btn = active ? '<button class="btn btn-worn" disabled>앞에 나옴</button>'
        : '<button class="btn btn-done" data-act="partner-lead" data-id="' + it.monsterId + '">앞으로 부르기</button>';
    } else if (!owned) {
      btn = '<button class="btn btn-buy' + (afford ? '' : ' poor') + '" data-act="buy" data-id="' + it.id + '"' + (afford ? '' : ' disabled') + '>🪙 ' + comma(it.price) + ' 구매</button>';
    } else if (it.cat === 'decor') {
      btn = active
        ? '<button class="btn btn-worn" data-act="decor-toggle" data-id="' + it.id + '">캠프에 놓임 · 빼기</button>'
        : '<button class="btn btn-equip" data-act="decor-toggle" data-id="' + it.id + '">캠프에 놓기</button>';
    } else if (it.cat === 'theme') {
      btn = active
        ? '<button class="btn btn-worn" disabled>적용 중</button>'
        : '<button class="btn btn-equip" data-act="theme-set" data-id="' + it.id + '">이 테마로 바꾸기</button>';
    } else if (it.cat === 'item') {
      btn = active
        ? '<button class="btn btn-worn" disabled>사용 중</button>'
        : '<button class="btn btn-equip" data-act="ball-set" data-id="' + it.id + '">이 볼 쓰기</button>';
    }
    var tag = owned ? '<span class="shop-own">보유 ✓</span>' : '';
    return '<article class="shop-card' + (owned ? ' owned' : '') + ' cat-' + it.cat + '">' +
      '<div class="shop-thumb' + (it.cat === 'rank' ? ' rank-thumb-wrap' : '') + '">' + shopThumb(it) + tag + '</div>' +
      '<div class="shop-body"><h4>' + it.emoji + ' ' + it.name + '</h4>' +
      '<p class="shop-desc">' + esc(it.desc) + '</p>' + btn + '</div>' +
      '</article>';
  }

  function shopHTML() {
    var cats = window.SHOP_CATS.map(function (c) {
      return '<button class="cat' + (ui.shopCat === c.key ? ' on' : '') + '" data-act="cat" data-key="' + c.key + '">' +
        c.emoji + ' ' + c.label + '</button>';
    }).join('');
    var items = window.SHOP_ITEMS.filter(function (it) { return ui.shopCat === 'all' || it.cat === ui.shopCat; });
    var cards = items.map(shopCard).join('');
    var pid = activePartnerId();
    return '<section class="view view-shop">' +
      '<div class="shop-hero">' +
      '<div class="hero-figure">' + window.monsterSVG({ id: pid, stage: partnerStage(partnerAffinity(pid)), size: 132 }) + '</div>' +
      '<div class="hero-side"><span class="hero-name">' + partnerName(pid) + '</span>' +
      '<span class="hero-coins">🪙 ' + comma(state.coins) + '</span>' +
      '<div class="eqchips"><span class="eqchip on">🎖️ Lv.' + rank() + ' ' + rankTitle() + '</span>' +
      '<span class="eqchip">🐾 파트너 ' + ownedPartners().length + '</span>' +
      '<span class="eqchip">🏅 배지 ' + gymDepth() + '</span></div></div>' +
      '</div>' +
      '<div class="cats">' + cats + '</div>' +
      '<div class="shop-grid">' + cards + '</div>' +
      '<p class="muted small shop-note">동전은 한자 공부(+3🪙)·포획 성공(+45🪙)·미션 보상으로 모아요. 간식은 사는 즉시 앞에 나온 파트너가 먹어요.</p>' +
      '</section>';
  }

  function missionRow(m, daily) {
    var val = Math.min(metricValue(m.metric), m.target);
    var done = metricValue(m.metric) >= m.target;
    var claimed = isClaimed(m, daily);
    var btn;
    if (claimed) btn = '<button class="btn btn-done" disabled>받음 ✓</button>';
    else if (done) btn = '<button class="btn btn-gold" data-act="mission" data-id="' + m.id + '" data-daily="' + (daily ? 1 : 0) + '">+ ' + m.reward + '🪙 받기</button>';
    else btn = '<button class="btn btn-locked" disabled>' + val + '/' + m.target + '</button>';
    return '<li class="mission' + (claimed ? ' claimed' : '') + '">' +
      '<div class="m-info"><b>' + m.name + '</b><span>' + m.desc + '</span>' +
      '<span class="bar small"><i style="width:' + Math.round(val / m.target * 100) + '%"></i></span></div>' +
      '<div class="m-reward">🪙 ' + m.reward + btn + '</div>' +
      '</li>';
  }

  function missionsHTML() {
    var d = DAILY_MISSIONS.map(function (m) { return missionRow(m, true); }).join('');
    var a = ACH_MISSIONS.map(function (m) { return missionRow(m, false); }).join('');
    return '<section class="view view-missions">' +
      '<div class="panel"><div class="panel-head"><h2>🎯 오늘의 미션</h2>' +
      '<span class="muted small">자정에 새로 열려요</span></div>' +
      '<ul class="missions">' + d + '</ul></div>' +
      '<div class="panel"><div class="panel-head"><h2>🏅 업적</h2><span class="muted small">한 번만 받을 수 있어요</span></div>' +
      '<ul class="missions">' + a + '</ul></div>' +
      '</section>';
  }

  function trainerHTML() {
    var pid = activePartnerId();
    var m = window.monsterById(pid);
    var profs = profiles.list.map(function (p) {
      var s = profileSummary(p);
      var on = p.id === profiles.activeId;
      var pc = window.monsterById(s.partnerId);
      return '<li class="prof' + (on ? ' on' : '') + '">' +
        '<span class="prof-ava">' + window.monsterSVG({ id: s.partnerId, stage: 1, size: 44 }) + '</span>' +
        '<span class="prof-meta"><b>' + esc(s.name) + '</b>' +
        '<i>' + pc.name + ' · 한자 ' + s.learned + '/120 · 🪙 ' + comma(s.coins) + '</i></span>' +
        (on ? '<span class="prof-now">사용 중</span>'
          : '<button class="mini" data-act="prof-switch" data-id="' + p.id + '">전환</button>') +
        (profiles.list.length > 1
          ? '<button class="mini prof-del" data-act="prof-del" data-id="' + p.id + '">삭제</button>' : '') +
        '</li>';
    }).join('');
    var picker = window.MONSTERS.map(function (ch) {
      var has = !!state.partners[ch.id];
      return '<button class="chpick' + (ch.id === pid ? ' on' : '') + (has ? ' has' : '') + '" data-act="partner-pick" data-id="' + ch.id + '">' +
        window.monsterSVG({ id: ch.id, stage: 1, size: 70 }) +
        '<span class="cp-name">' + ch.name + (has ? '' : ' 🔒') + '</span></button>';
    }).join('');
    var stat = function (label, val) { return '<div class="stat"><span>' + label + '</span><b>' + val + '</b></div>'; };
    var ids = ownedPartners();
    var partnerRows = ids.length ? ids.map(function (id) {
      var info = window.monsterById(id);
      var aff = partnerAffinity(id);
      return '<li class="pet-line"><span>' + window.monsterSVG({ id: id, stage: partnerStage(aff), size: 40 }) + '</span>' +
        '<b>' + window.monsterStageName(id, partnerStage(aff)) + '</b><i>' + partnerStageLabel(aff) + ' · 친밀도 ' + aff + '/100</i>' +
        '<button class="mini" data-act="partner-open" data-id="' + id + '">돌보기</button></li>';
    }).join('') : '<p class="muted small">아직 파트너가 없어요. 상점에서 파트너를 맞이해 보세요.</p>';
    var badges = '';
    for (var i = 1; i <= 6; i++) {
      var g = window.gymByStage(i);
      var got = gymDepth() >= i;
      badges += '<div class="badge-slot' + (got ? ' got' : '') + '">' +
        window.badgeSVG({ shape: g.badgeShape, color: got ? g.badgeColor : '#cfc6d6', size: 52 }) +
        '<span>' + g.badge + '</span></div>';
    }

    return '<section class="view view-crew">' +
      '<div class="crew-hero"><div class="crew-figure">' + window.monsterSVG({ id: pid, stage: partnerStage(partnerAffinity(pid)), size: 180, mood: 'joy' }) + '</div>' +
      '<div class="crew-meta"><span class="chip chip-grade">' + m.emoji + ' ' + m.attr + ' · ' + m.role + '</span>' +
      '<h2>' + esc(state.name) + '</h2><p class="muted">Lv.' + rank() + ' ' + rankTitle() + ' · ' + m.tag + '</p>' +
      '<div class="name-edit"><input id="nameInput" maxlength="10" value="' + esc(state.name) + '" aria-label="내 이름">' +
      '<button class="btn btn-small" data-act="set-name">저장</button></div></div></div>' +
      '<div class="panel"><h3 class="panel-title">💰 내 기록</h3><div class="stats">' +
      stat('동전', comma(state.coins)) + stat('등록한 한자', state.stats.learnedTotal + '/120') +
      stat('정답', state.stats.correct) + stat('포획 성공', state.stats.captures || 0) +
      stat('트레이너 등급', 'Lv.' + rank()) + stat('파트너', ownedPartners().length + '마리') +
      stat('모은 배지', gymDepth() + '/6') + stat('오답 노트', wrongCount() + '자') +
      '</div></div>' +
      '<div class="panel"><h3 class="panel-title">🏅 배지 케이스</h3><div class="badge-case">' + badges + '</div></div>' +
      '<div class="panel"><h3 class="panel-title">🐾 내 파트너</h3><ul class="pet-lines">' + partnerRows + '</ul></div>' +
      '<div class="panel"><h3 class="panel-title">🥚 스타팅 몬스터</h3>' +
      '<p class="muted small">처음 고른 파트너는 무료, 다른 파트너는 상점에서 맞이할 수 있어요.</p>' +
      '<div class="chpicks">' + picker + '</div></div>' +
      '<div class="panel"><h3 class="panel-title">🧪 테스트 모드</h3>' +
      '<p class="muted">잠긴 급수(8급~3급)와 체육관을 바로 열어 미리 체험해 봅니다. 끄면 원래 잠금으로 돌아가요.</p>' +
      '<div class="crew-test">' + testToggleHTML() + '</div></div>' +
      '<div class="panel danger"><h3 class="panel-title">⚙️ 설정</h3>' +
      '<button class="btn btn-ghost" data-act="reset">처음부터 다시 시작</button></div>' +
      '</section>';
  }

  /* ---------------- 포획 배틀 화면 ---------------- */
  function captureResultHTML() {
    var r = quiz.result;
    var wild = quiz.wildId;
    return '<section class="view view-battle">' +
      '<div class="result-card' + (r.victory ? ' win' : '') + '">' +
      '<div class="result-emoji">' + (r.victory ? '🔴✨' : '💨') + '</div>' +
      '<h2>' + (r.victory ? '포획 성공!' : '도망갔어요…') + '</h2>' +
      '<p class="muted">' + gradeOf(quiz.grade).label + ' · ' + window.monsterStageName(wild, 2) + '</p>' +
      (r.victory ? '<div class="caught-fig">' + window.monsterSVG({ id: wild, stage: 2, size: 120, mood: 'joy' }) + '</div>' : '') +
      '<div class="result-grid">' +
      '<div><span>정답</span><b>' + r.correct + '/' + r.total + '</b></div>' +
      '<div><span>획득 동전</span><b>+' + r.coins + '🪙</b></div>' +
      '<div><span>남은 하트</span><b>' + quiz.hearts + '/3</b></div>' +
      '<div><span>최고 기록</span><b>' + r.best + '문제</b></div>' +
      '</div>' +
      (r.firstClear ? '<p class="unlock-note">🎉 ' + gradeOf(quiz.grade).label + ' 포획 완료! 다음 급수와 체육관이 열렸어요.</p>' : '') +
      '<div class="cta-row"><button class="btn btn-gold" data-act="start-quiz" data-key="' + quiz.grade + '">다시 배틀</button>' +
      '<button class="btn btn-ghost" data-act="close-result">캠프로</button></div>' +
      '</div></section>';
  }

  function captureHTML() {
    if (!quiz) return campHTML();
    if (quiz.result) return captureResultHTML();
    var q = quiz.questions[quiz.idx];
    var hpPct = Math.round(quiz.wildHp / WILD_HP * 100);
    var hearts = '';
    for (var i = 0; i < 3; i++) hearts += (i < quiz.hearts ? '💗' : '🤍');
    var choices = q.choices.map(function (ch, idx) {
      var cls = 'choice';
      if (quiz.answered) {
        if (idx === q.answer) cls += ' right';
        else cls += ' dim';
      }
      var label = q.type === 'hanja' ? '<span class="c-hanja">' + ch + '</span>'
        : q.type === 'stroke' ? '<span class="c-num">' + ch + '획</span>'
          : '<span class="c-text">' + esc(ch) + '</span>';
      return '<button class="' + cls + '" data-act="answer" data-idx="' + idx + '"' + (quiz.answered ? ' disabled' : '') + '>' + label + '</button>';
    }).join('');
    var latest = quiz.lastOk;
    var wild = quiz.wildId;
    var ball = window.ballSVG({ size: 54, tone: (window.shopItem(state.ballId) || {}).tone || 'red', shake: quiz.answered && latest ? (quiz.shakes || 1) : 0 });
    var heal = quiz.answered && latest ? ' ball-hit' : '';
    return '<section class="view view-battle">' +
      '<div class="battle-top">' +
      '<div class="exam-box"><div class="exam-emoji">' + window.monsterSVG({ id: wild, stage: 2, size: 46 }) + '</div>' +
      '<div class="exam-hp"><div class="hpbar"><i style="width:' + hpPct + '%"></i></div>' +
      '<span>야생 ' + window.monsterStageName(wild, 2) + ' ' + quiz.wildHp + '/' + WILD_HP + '</span></div></div>' +
      '<div class="battle-side"><span class="hearts">' + hearts + '</span>' +
      '<button class="mini" data-act="quit-quiz">그만두기</button></div>' +
      '</div>' +

      '<div class="catch-stage' + heal + '">' +
      '<div class="stage-wild">' + window.monsterSVG({ id: wild, stage: 2, size: 132, mood: quiz.answered && latest ? 'battle' : 'happy', hanja: quiz.wildHanja }) + '</div>' +
      '<div class="stage-ball' + (quiz.answered && latest ? ' thrown' : '') + '">' + ball + '</div>' +
      '<div class="stage-combo">' + (quiz.combo > 1 ? quiz.combo + ' 연속 포획 찬스!' : '') + '</div>' +
      '<div class="stage-my">' + window.monsterSVG({ id: activePartnerId(), stage: partnerStage(partnerAffinity(activePartnerId())), size: 76, mood: quiz.answered && latest ? 'joy' : 'happy' }) + '</div>' +
      '</div>' +

      '<div class="qcard">' +
      '<div class="qmeta"><span class="chip">' + q.tag + '</span><span class="qnum">' + (quiz.idx + 1) + ' / ' + quiz.questions.length + '</span></div>' +
      '<div class="qprompt"><span class="q-main">' + q.prompt + '</span><span class="q-sub">' + q.sub + '</span></div>' +
      '<div class="choices">' + choices + '</div>' +
      '<div class="feedback' + (quiz.answered ? (latest ? ' good' : ' bad') : '') + '">' +
      (quiz.answered
        ? (latest ? '🔴 캡슐볼을 던졌어요! ' : '❌ 아쉬워요. ') + esc(q.explain)
        : '정답을 고르면 캡슐볼이 흔들리며 야생 한자몬의 HP를 ' + HIT + ' 깎아요!') +
      '</div>' +
      (quiz.answered ? '<button class="btn btn-gold btn-big" data-act="next-q">' + (quiz.hearts <= 0 || quiz.idx >= quiz.questions.length - 1 ? '결과 보기' : '다음 문제 →') + '</button>' : '') +
      '</div></section>';
  }

  /* ---------------- 체육관 배틀 화면 ---------------- */
  function gymResultHTML() {
    var r = gym.result;
    return '<section class="view view-gym">' +
      '<div class="result-card gym-result' + (r.victory ? ' win' : '') + '">' +
      '<div class="result-emoji">' + (r.victory ? '🏅' : '🌧️') + '</div>' +
      '<h2>' + (r.victory ? r.badge + ' 획득!' : '다시 도전!') + '</h2>' +
      '<p class="muted">' + r.leader + ' · ' + gradeOf(gym.grade).label + '</p>' +
      (r.victory ? '<div class="gym-badge-big">' + window.badgeSVG({ shape: r.badgeShape, color: r.badgeColor, size: 104 }) + '</div>' : '') +
      '<div class="result-grid">' +
      '<div><span>정답</span><b>' + r.correct + '</b></div>' +
      '<div><span>획득 동전</span><b>+' + r.coins + '🪙</b></div>' +
      '<div><span>남은 파트너 HP</span><b>' + gym.myHp + '</b></div>' +
      '<div><span>상대 HP</span><b>' + gym.foeHp + '</b></div>' +
      '</div>' +
      '<div class="cta-row">' +
      (r.victory ? '' : '<button class="btn btn-gold" data-act="gym-retry" data-id="' + gym.stage + '">🔁 다시 도전</button>') +
      '<button class="btn btn-ghost" data-act="gym-close">캠프로</button></div>' +
      '</div>' +
      gymCelebHTML() +
      '</section>';
  }

  function gymCelebHTML() {
    if (!gym || !gym.celeb || !gym.result || !gym.result.victory) return '';
    var g = gym.gym;
    return '<div class="gym-celeb" data-act="gym-skip-celeb">' +
      '<div class="celeb-spark">✨✨✨</div>' +
      '<div class="celeb-pair">' +
      '<div class="celeb-one">' + window.monsterSVG({ id: gym.myId, stage: partnerStage(partnerAffinity(gym.myId)), size: 120, mood: 'joy' }) + '</div>' +
      '<span class="celeb-heart">💫</span>' +
      '<div class="celeb-one">' + window.monsterSVG({ id: g.monsterId, stage: 2, size: 120, mood: 'love' }) + '</div>' +
      '</div>' +
      '<p class="celeb-line">' + partnerName(gym.myId) + '와 ' + window.monsterStageName(g.monsterId, 2) + '이(가) 만나 반짝!</p>' +
      '<div class="celeb-badge">' + window.badgeSVG({ shape: g.badgeShape, color: g.badgeColor, size: 70 }) +
      '<b>' + g.badge + '</b></div>' +
      '<span class="celeb-skip">화면을 누르면 바로 결과로</span>' +
      '</div>';
  }

  function gymHTML() {
    if (!gym) return campHTML();
    if (gym.result) return gymResultHTML();
    var q = gym.questions[gym.idx];
    var g = gym.gym;
    var myPct = Math.round(gym.myHp / GYM_HP * 100);
    var foePct = Math.round(gym.foeHp / GYM_HP * 100);
    var choices = q.choices.map(function (ch, idx) {
      var cls = 'choice';
      if (gym.answered) {
        if (idx === q.answer) cls += ' right';
        else cls += ' dim';
      }
      var label = q.type === 'hanja' ? '<span class="c-hanja">' + ch + '</span>'
        : q.type === 'stroke' ? '<span class="c-num">' + ch + '획</span>'
          : '<span class="c-text">' + esc(ch) + '</span>';
      return '<button class="' + cls + '" data-act="gym-answer" data-idx="' + idx + '"' + (gym.answered ? ' disabled' : '') + '>' + label + '</button>';
    }).join('');
    return '<section class="view view-gym">' +
      '<div class="gym-arena">' +
      '<div class="arena-leader">' + window.trainerBustSVG({ stage: gym.stage, size: 60 }) +
      '<span class="arena-name">' + g.name + '</span></div>' +
      '<div class="hp-pair">' +
      '<div class="hp-card mine"><span>' + partnerName(gym.myId) + '</span><div class="hpbar mine"><i style="width:' + myPct + '%"></i></div><em>' + gym.myHp + '/' + GYM_HP + '</em></div>' +
      '<div class="hp-card foe"><span>' + window.monsterStageName(g.monsterId, 2) + '</span><div class="hpbar foe"><i style="width:' + foePct + '%"></i></div><em>' + gym.foeHp + '/' + GYM_HP + '</em></div>' +
      '</div>' +
      '<span class="gym-clock" id="gymClock">⏰ ' + Math.max(0, gym.timeLeft) + '초</span>' +
      '</div>' +
      '<div class="gym-stage">' +
      '<div class="gym-my">' + window.monsterSVG({ id: gym.myId, stage: partnerStage(partnerAffinity(gym.myId)), size: 96, mood: gym.answered && gym.lastOk ? 'joy' : 'happy' }) + '</div>' +
      '<div class="gym-vs">VS</div>' +
      '<div class="gym-foe">' + window.monsterSVG({ id: g.monsterId, stage: 2, size: 106, mood: gym.answered && !gym.lastOk ? 'battle' : 'happy' }) + '</div>' +
      '</div>' +
      '<div class="qcard">' +
      '<div class="qmeta"><span class="chip">' + q.tag + '</span><span class="qnum">' + (gym.idx + 1) + ' / ' + gym.questions.length + '</span>' +
      '<span class="combo-badge">' + (gym.combo > 1 ? gym.combo + ' 연속!' : '') + '</span></div>' +
      '<div class="qprompt"><span class="q-main">' + q.prompt + '</span><span class="q-sub">' + q.sub + '</span></div>' +
      '<div class="choices">' + choices + '</div>' +
      '<div class="feedback' + (gym.answered ? (gym.lastOk ? ' good' : ' bad') : '') + '">' +
      (gym.answered ? (gym.lastOk ? '⭕ 정답! ' : '❌ 아쉬워요. ') + esc(gym.cheer) : esc(gym.cheer)) +
      '</div>' +
      (gym.answered ? '<button class="btn btn-gold btn-big" data-act="gym-next">' + (gym.finished || gym.idx >= gym.questions.length - 1 ? '결과 보기' : '다음 문제 →') + '</button>' : '') +
      '</div>' +
      '<div class="sp-quit"><button class="mini" data-act="gym-quit">그만두기</button>' +
      '<span class="muted small">이기면 🏅 배지 · 지면 도전권은 그대로!</span></div>' +
      '</section>';
  }

  function viewHTML() {
    if (gym) return gymHTML();
    if (quiz) return captureHTML();
    switch (ui.tab) {
      case 'study': return studyHTML();
      case 'shop': return shopHTML();
      case 'missions': return missionsHTML();
      case 'trainer': return trainerHTML();
      default: return campHTML();
    }
  }

  function render() {
    var view = document.getElementById('view');
    if (!view) return;
    var hud = document.getElementById('hud-slot');
    if (hud) hud.innerHTML = hudHTML();
    view.innerHTML = viewHTML();
    var tb = document.getElementById('tab-slot');
    if (tb) tb.innerHTML = tabbarHTML();
    var ob = document.getElementById('onboard');
    if (ob) {
      var wasOpen = ob.style.display === 'flex';
      ob.style.display = state.onboarded ? 'none' : 'flex';
      if (!state.onboarded) {
        var curInput = wasOpen ? document.getElementById('obName') : null;
        var typedName = curInput && curInput.value ? curInput.value : '';
        ob.innerHTML = onboardHTML();
        var nextInput = document.getElementById('obName');
        if (nextInput && typedName) nextInput.value = typedName;
      }
    }
  }

  /* ---------------- 시트(한자 상세 · 파트너 돌보기) ---------------- */
  function openSheet(gradeKey, c) {
    var g = gradeOf(gradeKey);
    var h = null;
    for (var i = 0; i < g.hanja.length; i++) if (g.hanja[i].c === c) h = g.hanja[i];
    if (!h) return;
    learnHanja(gradeKey, c);
    var sheet = document.getElementById('sheet');
    if (!sheet) return;
    sheet.innerHTML = '<div class="sheet-card">' +
      '<button class="sheet-x" data-act="close-sheet">✕</button>' +
      '<div class="sheet-head"><span class="sheet-hanja">' + h.c + '</span>' +
      '<div><b class="sheet-hun">' + esc(h.h) + '</b><span class="muted">' + g.label + ' · ' + h.st + '획</span></div></div>' +
      '<div class="sheet-pic">' + compareCardHTML(h) + '</div>' +
      '<div class="sheet-brush-wrap">' + brushBoxHTML(h, { animate: true }) +
      '<button class="btn btn-gold btn-big sheet-ok" data-act="close-sheet">✅ 확인 (이전 화면으로)</button></div>' +
      '<div class="sheet-words"><span>대표 단어</span>' +
      h.w.map(function (w) { return '<b>' + w[0] + '</b> <i>' + w[1] + '</i>'; }).join('') + '</div>' +
      '<div class="sheet-tip">🖌️ 붓이 쓰는 순서를 눈으로 따라가면 획순이 저절로 외워져요!</div>' +
      '</div>';
    sheet.classList.add('open');
    render();
    var bx = typeof document !== 'undefined' && document.querySelector ? document.querySelector('.sheet-brush-wrap .brush-box') : null;
    if (bx) brushClockStart(bx);
  }
  function closeSheet() {
    var sheet = document.getElementById('sheet');
    if (sheet) { sheet.classList.remove('open'); sheet.innerHTML = ''; }
  }

  function partnerSheetHTML(id) {
    var info = window.monsterById(id);
    if (!info) return '';
    var rec = partnerRecord(id);
    var aff = partnerAffinity(id);
    var goal = partnerNextGoal(aff);
    var stage = partnerStage(aff);
    var stages = '';
    for (var i = 1; i <= 3; i++) {
      stages += '<div class="evo-step' + (i <= stage ? ' on' : '') + '">' +
        window.monsterSVG({ id: id, stage: i, size: 62 }) +
        '<span>' + window.monsterStageName(id, i) + '</span><i>' + PARTNER_STAGES[i - 1].label + '</i></div>' +
        (i < 3 ? '<span class="evo-arrow">→</span>' : '');
    }
    return '<div class="sheet-card petsheet">' +
      '<button class="sheet-x" data-act="close-sheet">✕</button>' +
      '<div class="pet-hero">' + window.monsterSVG({ id: id, stage: stage, size: 132, mood: 'love' }) + '</div>' +
      '<h2 class="pet-name">' + window.monsterStageName(id, stage) + '</h2>' +
      '<div class="pet-lv-big">' + info.attr + ' · ' + partnerStageLabel(aff) + ' 단계 · ' + info.skill + '</div>' +
      '<div class="evo-row">' + stages + '</div>' +
      '<div class="pet-bar big"><i style="width:' + aff + '%"></i></div>' +
      '<p class="pet-aff">친밀도 <b>' + aff + '</b> / 100' + (goal ? ' · ' + goal.need + ' 더 주면 ' + goal.label : ' · 친밀도가 가득 찼어요!') + '</p>' +
      '<div class="pet-actions">' +
      '<button class="btn btn-gold" data-act="partner-feed" data-id="' + id + '">🍪 간식 주기 (' + SNACK_COST + '🪙)</button>' +
      '<button class="btn btn-mint" data-act="partner-pat" data-id="' + id + '">🤍 쓰다듬기</button>' +
      '</div>' +
      '<p class="pet-tip">간식은 친밀도 +' + SNACK_GAIN + ', 쓰다듬기는 +' + PAT_GAIN + '. 40이면 2단계 진화, 80이면 최종 진화!</p>' +
      '<div class="pet-log">함께한 기록 · 간식 ' + ((rec && rec.feeds) || 0) + '번 · 쓰다듬기 ' + ((rec && rec.pats) || 0) + '번 · 배틀 승리 ' + ((rec && rec.wins) || 0) + '번</div>' +
      '</div>';
  }
  function openPartner(id) {
    if (!partnerRecord(id)) return null;
    var sheet = document.getElementById('sheet');
    if (!sheet) return null;
    sheet.innerHTML = partnerSheetHTML(id);
    sheet.classList.add('open');
    return id;
  }
  function refreshPartnerSheet(id) {
    var sheet = document.getElementById('sheet');
    if (!sheet || !sheet.classList.contains('open')) return;
    sheet.innerHTML = partnerSheetHTML(id);
  }

  /* ---------------- 온보딩 ---------------- */
  function onboardHTML() {
    var pid = state.activePartner || 'pyto';
    var picks = window.MONSTERS.map(function (ch) {
      return '<button class="chpick ob' + (ch.id === pid ? ' on' : '') + '" data-act="partner-pick" data-id="' + ch.id + '">' +
        window.monsterSVG({ id: ch.id, stage: 1, size: 70 }) +
        '<span class="cp-name">' + ch.name + '</span><span class="cp-attr">' + ch.emoji + ' ' + ch.attr + '</span></button>';
    }).join('');
    return '<div class="ob-card">' +
      '<div class="ob-top"><span class="ob-flag">🔴</span>' +
      '<h1>한자몬 트레이너</h1><p>파트너 몬스터와 함께 한자 120자를 포획하러 떠나요!</p></div>' +
      '<div class="ob-body"><p class="ob-label">함께할 스타팅 몬스터를 고르세요</p>' +
      '<div class="chpicks ob-picks">' + picks + '</div>' +
      '<label class="ob-name"><span>트레이너 이름</span><input id="obName" maxlength="10" placeholder="트레이너" value="' + esc(state.name) + '"></label>' +
      '<button class="btn btn-gold btn-big" data-act="finish-onboard">🔴 모험 시작하기</button>' +
      '<p class="ob-bonus">첫 모험 축하 🪙 ' + STARTER_COINS + ' 동전을 드려요!</p></div></div>';
  }

  /* ---------------- 이벤트 ---------------- */
  function toast(msg) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('on');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.classList.remove('on'); }, 1900);
  }

  function beep(ok) {
    if (!state.sound) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!beep._ctx) beep._ctx = new AC();
      var ctx = beep._ctx;
      var o = ctx.createOscillator();
      var gnode = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = ok ? 880 : 220;
      gnode.gain.value = 0.05;
      o.connect(gnode); gnode.connect(ctx.destination);
      o.start(); o.stop(ctx.currentTime + 0.09);
    } catch (e) { /* 소리는 없어도 됩니다 */ }
  }

  function onClick(e) {
    var el = e.target.closest ? e.target.closest('[data-act]') : null;
    if (!el) return;
    var act = el.getAttribute('data-act');
    var key = el.getAttribute('data-key');
    var id = el.getAttribute('data-id');

    if (usageLocked() && (act === 'start-quiz' || act === 'blink-go' || act === 'blink-play' || act === 'gym-start' || act === 'review-start')) {
      openLimitModal();
      toast('오늘의 30분을 다 썼어요. 내일 다시 만나요 🌙');
      return;
    }

    if (act === 'tab') {
      ui.tab = el.getAttribute('data-tab');
      var cat = el.getAttribute('data-cat');
      if (cat) ui.shopCat = cat;
      if (ui.tab !== 'study') { blink.playing = false; blinkTimerStop(); }
      if (ui.tab !== 'camp' && quiz && quiz.result) quiz = null;
      if (ui.tab !== 'camp' && gym) { gymTimerStop(); gym = null; }
      render();
      window.scrollTo(0, 0);
    } else if (act === 'gym-start') {
      var gs = gymStart(id);
      toast(gs.msg);
      if (gs.ok) { render(); window.scrollTo(0, 0); }
    } else if (act === 'gym-answer') {
      var ga = gymAnswer(parseInt(el.getAttribute('data-idx'), 10));
      if (ga) { beep(ga.ok); render(); }
    } else if (act === 'gym-next') {
      if (!gym) { render(); return; }
      if (gym.finished) gymFinish(); else gymNext();
      render();
      window.scrollTo(0, 0);
    } else if (act === 'gym-retry') {
      var gr = gymStart(parseInt(id, 10));
      toast(gr.msg);
      render();
      window.scrollTo(0, 0);
    } else if (act === 'gym-quit') {
      gymClose();
      render();
      toast('캠프로 돌아왔어요. 도전권은 그대로예요!');
    } else if (act === 'gym-close') {
      gymClose();
      render();
      window.scrollTo(0, 0);
    } else if (act === 'gym-skip-celeb') {
      gymSkipCeleb();
    } else if (act === 'limit-close') {
      closeLimitModal();
    } else if (act === 'nk-open') {
      openNeukim(key);
    } else if (act === 'nk-close') {
      closeNeukim();
    } else if (act === 'nk-prev') {
      blinkGo(-1);
      neukimRefresh();
    } else if (act === 'nk-next') {
      blinkGo(1);
      neukimRefresh();
    } else if (act === 'nk-play') {
      blinkToggle();
      neukimRefresh();
    } else if (act === 'nk-speed') {
      blinkSetSpeed(parseInt(el.getAttribute('data-ms'), 10));
      neukimRefresh();
    } else if (act === 'nk-learn') {
      var nl = blinkLearnAndNext();
      beep(nl.fresh);
      toast(nl.msg);
      neukimRefresh();
    } else if (act === 'nk-phase') {
      var pi = parseInt(el.getAttribute('data-i'), 10);
      if (pi >= 0 && pi < PHASES.length && pi !== blink.phase) {
        blink.phase = pi;
        nkLastAct = '';
        neukimRefresh();
      }
    } else if (act === 'brush-replay') {
      var bbox = el.closest ? el.closest('.brush-box') : null;
      if (bbox) brushReplay(bbox);
    } else if (act === 'partner-open') {
      openPartner(id);
    } else if (act === 'partner-feed') {
      var fr = partnerFeed(id);
      toast(fr.msg);
      render();
      refreshPartnerSheet(id);
    } else if (act === 'partner-pat') {
      var pr = partnerPat(id);
      toast(pr.msg);
      render();
      refreshPartnerSheet(id);
    } else if (act === 'partner-lead') {
      var pl = partnerSetActive(id);
      toast(pl.msg);
      render();
    } else if (act === 'partner-pick') {
      var pp = partnerRecord(id) ? partnerSetActive(id) : { ok: false, msg: '상점에서 먼저 맞이해 주세요 🥚' };
      if (!state.onboarded) {
        state.activePartner = id;
        save();
        render();
        return;
      }
      toast(pp.msg);
      render();
    } else if (act === 'decor-toggle') {
      var ft = toggleDecor(id);
      toast(ft.msg);
      render();
    } else if (act === 'theme-set') {
      var ws = setTheme(id);
      toast(ws.msg);
      render();
    } else if (act === 'ball-set') {
      var it = window.shopItem(id);
      var eq = window.shopEquip(state, id);
      if (eq.ok) { state.ballId = id; save(); }
      toast(eq.msg);
      render();
    } else if (act === 'review-start') {
      var rv = startQuiz(state.gradeKey, { review: true });
      toast(rv.msg || '오답 복습 배틀 시작!');
      if (rv.ok) { render(); window.scrollTo(0, 0); }
    } else if (act === 'prof-add') {
      var padd = profileAdd();
      if (!padd.ok) { toast(padd.msg); return; }
      render();
      window.scrollTo(0, 0);
      toast('새 트레이너를 추가했어요. 이름과 파트너를 골라 주세요 🥚');
    } else if (act === 'prof-switch') {
      var psw = profileSwitch(id);
      render();
      window.scrollTo(0, 0);
      toast(psw.ok ? psw.name + ' 트레이너로 바꿨어요.' : psw.msg);
    } else if (act === 'prof-del') {
      if (el.getAttribute('data-confirm') !== '1') {
        el.setAttribute('data-confirm', '1');
        el.textContent = '정말 지울까요?';
      } else {
        var pdel = profileDelete(id);
        render();
        toast(pdel.ok ? pdel.name + ' 트레이너 기록을 지웠어요.' : pdel.msg);
      }
    } else if (act === 'study-need') {
      toast('STEP 1 — 이 급수 한자 ' + STUDY_NEED + '자를 등록하면 포획 배틀이 열려요.');
    } else if (act === 'toggle-test') {
      state.testMode = !state.testMode;
      if (!state.testMode) {
        var fallback = 'g8';
        window.HANJA_GRADES.forEach(function (gr) { if (isUnlocked(gr.key)) fallback = gr.key; });
        if (!isUnlocked(state.gradeKey)) { state.gradeKey = fallback; ui.studyGrade = fallback; blinkReset(); }
      }
      save();
      render();
      toast(state.testMode ? '🧪 테스트 모드 ON — 모든 급수·체육관이 열렸어요!' : '테스트 모드 OFF — 원래 잠금으로 돌아갔어요.');
    } else if (act === 'grade') {
      if (!isUnlocked(key)) { toast('아직 잠긴 급수예요 🔒'); return; }
      ui.studyGrade = key;
      state.gradeKey = key;
      blinkReset();
      save();
      render();
    } else if (act === 'study-go') {
      ui.studyGrade = key; ui.tab = 'study'; blink.playing = false; blinkTimerStop(); render(); window.scrollTo(0, 0);
    } else if (act === 'blink-go') {
      if (key) ui.studyGrade = key;
      ui.tab = 'study';
      ui.studyMode = 'blink';
      blinkReset();
      render();
      openNeukim(key);
      window.scrollTo(0, 0);
    } else if (act === 'study-mode') {
      ui.studyMode = el.getAttribute('data-mode') || 'cards';
      blink.playing = false;
      blinkTimerStop();
      render();
    } else if (act === 'blink-prev') {
      blinkGo(-1);
      render();
    } else if (act === 'blink-next') {
      blinkGo(1);
      render();
    } else if (act === 'blink-play') {
      blinkToggle();
      render();
    } else if (act === 'blink-speed') {
      blinkSetSpeed(parseInt(el.getAttribute('data-ms'), 10));
      render();
    } else if (act === 'blink-learn') {
      var before = blinkItem().c;
      var rb0 = blinkLearn();
      var rb = rb0.fresh ? rb0 : blinkLearnAndNext();
      beep(rb.fresh);
      toast(rb.fresh ? rb.msg : before + '은(는) 이미 도감에 있어요. 다음 글자로 넘어갈게요.');
      render();
    } else if (act === 'start-quiz') {
      var r = startQuiz(key, { review: el.getAttribute('data-review') === '1' });
      toast(r.msg);
      if (r.ok) { render(); window.scrollTo(0, 0); }
    } else if (act === 'answer') {
      var idx = parseInt(el.getAttribute('data-idx'), 10);
      var res = answerQuiz(idx);
      if (res) beep(res.ok);
      render();
    } else if (act === 'next-q') {
      nextQuestion();
      render();
      window.scrollTo(0, 0);
    } else if (act === 'quit-quiz') {
      quitQuiz();
      render();
      toast('캠프로 돌아왔어요.');
    } else if (act === 'close-result') {
      quiz = null;
      render();
    } else if (act === 'hanja') {
      openSheet(key, el.getAttribute('data-c'));
    } else if (act === 'close-sheet') {
      closeSheet();
    } else if (act === 'cat') {
      ui.shopCat = key;
      render();
    } else if (act === 'buy') {
      var br = window.shopBuy(state, id);
      if (br.ok) {
        state.daily.buys += 1;
        save();
        toast(br.msg);
        render();
      } else toast(br.msg);
    } else if (act === 'equip') {
      var r2 = window.shopEquip(state, id);
      save();
      toast(r2.msg);
      render();
    } else if (act === 'mission') {
      var daily = el.getAttribute('data-daily') === '1';
      var r4 = claimMission(id, daily);
      toast(r4.msg);
      render();
    } else if (act === 'set-name') {
      var inp = document.getElementById('nameInput');
      var v = inp && inp.value ? inp.value.trim().slice(0, 10) : '';
      if (v) { state.name = v; save(); toast('이름을 저장했어요.'); render(); }
    } else if (act === 'reset') {
      if (el.getAttribute('data-confirm') === '1') {
        resetAll();
        render();
        toast('새 캠프에서 다시 시작해요.');
      } else {
        el.setAttribute('data-confirm', '1');
        el.textContent = '정말 처음부터 시작할까요? 한 번 더 누르면 지워져요';
      }
    } else if (act === 'finish-onboard') {
      var obName = document.getElementById('obName');
      var nm = obName && obName.value ? obName.value.trim().slice(0, 10) : '';
      state.name = nm || '트레이너';
      if (!state.partners[state.activePartner]) {
        state.partners[state.activePartner] = { affinity: 20, feeds: 0, pats: 0, wins: 0 };
      }
      state.onboarded = true;
      save();
      render();
      toast('모험 시작! 🪙 ' + STARTER_COINS + ' 동전을 받았어요.');
    }
  }

  /* ---------------- 시작 ---------------- */
  function boot() {
    window.__errs = window.__errs || [];
    load();
    if (typeof document === 'undefined') return;
    document.addEventListener('click', onClick);
    usageStart();
    var nkEl = document.getElementById('neukim');
    if (nkEl) {
      nkEl.addEventListener('touchstart', function (e) {
        nkEl._x = e.touches && e.touches[0] ? e.touches[0].clientX : 0;
      });
      nkEl.addEventListener('touchend', function (e) {
        var x = e.changedTouches && e.changedTouches[0] ? e.changedTouches[0].clientX : nkEl._x;
        neukimSwipe((nkEl._x || 0) - x);
      });
    }
    document.addEventListener('visibilitychange', onVisibility);
    if (typeof window.addEventListener === 'function') window.addEventListener('pagehide', save);
    render();
    if (usageLocked()) openLimitModal();
  }

  function onVisibility() {
    if (!state) return;
    save();
    if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
      if (usageLocked()) { usageStop(); openLimitModal(); }
      else usageStart();
    } else {
      usageStop();
    }
  }

  window.makeQuiz = makeQuiz;
  window.makeReviewQuiz = makeReviewQuiz;
  window.claimMission = claimMission;
  window.learnHanja = learnHanja;
  window.__hm = {
    get state() { return state; },
    set state(v) { state = v; },
    get quiz() { return quiz; },
    get gym() { return gym; },
    ui: ui,
    profiles: profiles, profileAdd: profileAdd, profileSwitch: profileSwitch, profileDelete: profileDelete,
    profileList: function () { return profiles.list; }, activeProfileId: function () { return profiles.activeId; },
    profileSummary: profileSummary, storageEnvelope: storageEnvelope, loadProfiles: loadProfiles,
    storeGet: storeGet, storeSet: storeSet, PROFILE_KEY: PROFILE_KEY, STORAGE_KEY: STORAGE_KEY, MAX_PROFILES: MAX_PROFILES,
    /* 🖌️ 붓 획순 */
    brushPlan: brushPlan, brushTotalMs: brushTotalMs, brushBoxHTML: brushBoxHTML, brushInnerHTML: brushInnerHTML,
    brushReplay: brushReplay, brushStrokes: brushStrokes, strokeData: strokeData, polyLen: polyLen,
    brushPhaseDelay: blinkPhaseDelay, PHASE_ICON: PHASE_ICON, PHASE_HINT: PHASE_HINT,
    load: load, save: save, defaultState: defaultState, normalize: normalize,
    makeQuiz: makeQuiz, makeReviewQuiz: makeReviewQuiz, startQuiz: startQuiz, answerQuiz: answerQuiz, nextQuestion: nextQuestion,
    finishQuiz: finishQuiz, closeQuiz: closeQuiz, quitQuiz: quitQuiz,
    claimMission: claimMission, learnHanja: learnHanja,
    isUnlocked: isUnlocked, learnedIn: learnedIn, clearedCount: clearedCount, wrongCount: wrongCount,
    ownedCount: ownedCount, metricValue: metricValue, missionReady: missionReady,
    claimableCount: claimableCount, gradeState: gradeState, todayKey: todayKey,
    DAILY_MISSIONS: DAILY_MISSIONS, ACH_MISSIONS: ACH_MISSIONS, render: render,
    openSheet: openSheet, closeSheet: closeSheet,
    campHTML: campHTML, studyHTML: studyHTML, shopHTML: shopHTML, shopCard: shopCard, shopThumb: shopThumb,
    missionsHTML: missionsHTML, trainerHTML: trainerHTML, captureHTML: captureHTML, gymHTML: gymHTML,
    sceneHTML: sceneHTML, gymCardHTML: gymCardHTML, reviewCardHTML: reviewCardHTML,
    setTab: function (t) { ui.tab = t; render(); },
    setQuiz: function (q) { quiz = q; },
    setGym: function (g) { gym = g; },
    setStudyGrade: function (g) { ui.studyGrade = g; blinkReset(); },
    setShopCat: function (c) { ui.shopCat = c; },
    setStudyMode: function (m) { ui.studyMode = m; render(); },
    setTestMode: function (v) { state.testMode = !!v; save(); render(); },
    /* 하루 30분 제한 */
    usageTick: usageTick, usageTickBy: usageTickBy, usageStart: usageStart, usageStop: usageStop,
    usageLocked: usageLocked, usageRemaining: usageRemaining, usageUsed: usageUsed,
    usageClock: usageClock, usageBadgeHTML: usageBadgeHTML,
    limitModalHTML: limitModalHTML, openLimitModal: openLimitModal, closeLimitModal: closeLimitModal,
    onUsageLimit: onUsageLimit, resetAll: resetAll, DAILY_LIMIT_SEC: DAILY_LIMIT_SEC,
    /* STEP 1 공부 → STEP 2 포획 */
    STUDY_NEED: STUDY_NEED, step1Count: step1Count, step1Done: step1Done, examReady: examReady,
    stepsHTML: stepsHTML,
    /* 전체화면 뇌새김 */
    neukim: neukim, neukimHTML: neukimHTML, openNeukim: openNeukim, closeNeukim: closeNeukim,
    neukimRefresh: neukimRefresh, neukimBuild: neukimBuild, blinkLearnAndNext: blinkLearnAndNext, neukimSwipe: neukimSwipe,
    /* 파트너 몬스터 */
    PARTNER_STAGES: PARTNER_STAGES, PARTNER_MAX: PARTNER_MAX, SNACK_COST: SNACK_COST,
    SNACK_GAIN: SNACK_GAIN, PAT_GAIN: PAT_GAIN, EVO2_AT: EVO2_AT, EVO3_AT: EVO3_AT,
    ownedPartners: ownedPartners, partnerRecord: partnerRecord, partnerAffinity: partnerAffinity,
    partnerStage: partnerStage, partnerStageLabel: partnerStageLabel, partnerName: partnerName,
    partnerNextGoal: partnerNextGoal, partnerFeed: partnerFeed, partnerPat: partnerPat,
    partnerSetActive: partnerSetActive, partnerSheetHTML: partnerSheetHTML, openPartner: openPartner,
    activePartnerId: activePartnerId,
    /* 캠프 */
    rank: rank, rankTitle: rankTitle, nextRankItem: nextRankItem,
    placedDecor: placedDecor, ownedDecor: ownedDecor,
    activeTheme: activeTheme, themeOwned: themeOwned, setTheme: setTheme,
    toggleDecor: toggleDecor,
    /* 상점 */
    shopItems: function () { return window.SHOP_ITEMS; },
    /* 깜빡이 */
    blink: blink, BLINK_SPEEDS: BLINK_SPEEDS, PHASES: PHASES,
    blinkHTML: blinkHTML, blinkStageHTML: blinkStageHTML, blinkDotsHTML: blinkDotsHTML,
    blinkGo: blinkGo, blinkStep: blinkStep, blinkToggle: blinkToggle, blinkSetSpeed: blinkSetSpeed,
    blinkLearn: blinkLearn, blinkReset: blinkReset, blinkItem: blinkItem,
    compareCardHTML: compareCardHTML, testToggleHTML: testToggleHTML,
    /* 포획 배틀 */
    WILD_HP: WILD_HP, HIT: HIT, COIN_PER_CORRECT: COIN_PER_CORRECT, COIN_CAPTURE: COIN_CAPTURE,
    wildIdFor: wildIdFor, wildName: wildName,
    /* 🏟️ 체육관 배틀 */
    GYM_MAX: GYM_MAX, GYM_HP: GYM_HP, GYM_TIME: GYM_TIME, GYM_HIT: GYM_HIT,
    GYM_PARTNER_BONUS: GYM_PARTNER_BONUS, GYM_PENALTY: GYM_PENALTY, GYM_QS: GYM_QS, GYM_REWARDS: GYM_REWARDS,
    gymDepth: gymDepth, gymUnlocked: gymUnlocked, gymGrade: gymGrade, gymRewardFor: gymRewardFor,
    gymCardHTML: gymCardHTML, gymStart: gymStart, gymAnswer: gymAnswer, gymTimeout: gymTimeout,
    gymNext: gymNext, gymFinish: gymFinish, gymClose: gymClose, gymSkipCeleb: gymSkipCeleb,
    gymCelebHTML: gymCelebHTML,
    EXAM_HP: WILD_HP, QUIZ_LEN: QUIZ_LEN, STARTER_COINS: STARTER_COINS
  };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  } else {
    load();
  }
})();
