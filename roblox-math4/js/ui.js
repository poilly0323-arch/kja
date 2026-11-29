// 화면 그리기 — HUD, 사용자·캐릭터 설정, 퀴즈, 상점, 오답노트, 단원 이동, 학년·학기 고르기, 축하
import { CharacterStudio } from './character.js?v=23';
import {
  store, ITEMS, SLOT_LABEL, defaultLook, SKIN_TONES, HAIR_COLORS, SHIRT_COLORS, PANTS_COLORS,
  MALE_HAIR, FEMALE_HAIR, FACES, PATTERNS, HAIR_NAMES, FACE_NAMES, PATTERN_NAMES, PRESETS,
} from './store.js?v=23';
import { COURSES, COURSE_BY_KEY } from './curriculum.js?v=23';

const $ = (s) => document.querySelector(s);
const strip = (html) => String(html).replace(/<[^>]+>/g, '');

/* 한국어 조사 고르기: josa('진아', '가', '이') → '진아가' */
export function josa(word, withBatchim, withoutBatchim) {
  const w = String(word || '').trim();
  if (!w) return word;
  const code = w.charCodeAt(w.length - 1);
  const isHangul = code >= 0xac00 && code <= 0xd7a3;
  const final = isHangul ? (code - 0xac00) % 28 : 0;
  if (withBatchim === '으로' && final === 8) return w + '로';
  return w + (final !== 0 ? withBatchim : withoutBatchim);
}

const genderEmoji = (look) => (look && look.gender === 'female' ? '👧' : '👦');

export const ui = {
  el: {},
  studios: { setup: null, look: null },
  setupLook: defaultLook('male'),
  setupMode: 'first',
  setupGrade: 1,
  setupSem: 1,
  onClose: null,
  onLookChange: null,
  onSwitchUser: null,

  /* ---------------------------------------------------- 초기화 */
  init() {
    const ids = [
      'boot', 'bootMsg', 'playerName', 'avatarIco', 'lvText', 'xpFill', 'coinCount', 'coinCard',
      'stageChip', 'gateChip', 'soundIco', 'hint', 'toast', 'flash', 'courseChip',
      'setupSheet', 'setupCanvas', 'setupName', 'setupStart', 'setupGrade', 'setupSemester', 'setupCourseNote',
      'profileSheet', 'userList', 'nameInput', 'addUserBtn', 'deleteUserBtn', 'lookCanvas', 'lookControls',
      'quizSheet', 'quizUnit', 'quizCount', 'quizTag', 'quizText', 'quizFigure', 'quizChoices',
      'quizFeedback', 'quizRetry', 'quizNext',
      'clearOverlay', 'clearKicker', 'clearTitle', 'clearEmoji', 'clearStats', 'clearUnlock',
      'clearNext', 'clearStay', 'autoNote', 'confetti',
      'warpSheet', 'warpGrid', 'warpCourse', 'warpCourseName', 'shopSheet', 'shopGrid', 'shopCoins',
      'wrongSheet', 'wrongList', 'retryWrong', 'practiceSheet', 'practiceGrid', 'practiceCourse', 'practiceCourseName',
      'courseSheet', 'courseGrid', 'helpSheet',
    ];
    ids.forEach(id => { this.el[id] = document.getElementById(id); });

    document.querySelectorAll('[data-close]').forEach(btn => {
      btn.addEventListener('click', () => this.close(btn.getAttribute('data-close')));
    });

    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      // 설정 창은 이름을 입력 중일 때 실수로 닫히지 않게 한 번 더 확인하지 않고 그냥 닫아요.
      ['quiz', 'warp', 'shop', 'wrong', 'practice', 'help', 'profile', 'course'].forEach(n => this.close(n));
    });

    // 학년·학기 고르기 (첫 설정 화면)
    if (this.el.setupGrade) {
      this.el.setupGrade.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-grade]');
        if (!btn) return;
        this.setupGrade = Number(btn.getAttribute('data-grade')) || 1;
        this._markSetupCourse();
      });
    }
    if (this.el.setupSemester) {
      this.el.setupSemester.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-sem]');
        if (!btn) return;
        this.setupSem = Number(btn.getAttribute('data-sem')) || 1;
        this._markSetupCourse();
      });
    }

    // 탭
    document.querySelectorAll('.tab').forEach(tab => {
      tab.addEventListener('click', () => {
        const name = tab.getAttribute('data-tab');
        document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t === tab));
        document.querySelectorAll('.pane').forEach(p => p.classList.toggle('active', p.getAttribute('data-pane') === name));
        if (name === 'look') this.refreshLook();
      });
    });

    // 캐릭터 옵션 (위임)
    this.el.lookControls.addEventListener('click', (e) => {
      const presetBtn = e.target.closest('[data-preset]');
      if (presetBtn) {
        store.applyPreset(presetBtn.getAttribute('data-preset'));
        this.refreshLook();
        if (this.onLookChange) this.onLookChange();
        this.hud();
        return;
      }
      const btn = e.target.closest('[data-look-key]');
      if (!btn) return;
      const key = btn.getAttribute('data-look-key');
      const val = btn.getAttribute('data-look-val');
      if (key === 'gender') {
        store.setLook({ gender: val });
        this.refreshLook();
      } else if (key === 'skirt') {
        store.setLook({ skirt: !store.profile.look.skirt });
        this.refreshLook();
      } else {
        store.setLook({ [key]: val });
        this._markLookButtons();
        this._syncLookStudio();
      }
      if (this.onLookChange) this.onLookChange();
      this.hud();
    });

    // 첫 설정 성별
    document.querySelectorAll('[data-gender]').forEach(btn => {
      btn.addEventListener('click', () => {
        const gender = btn.getAttribute('data-gender');
        this.setupLook = { ...defaultLook(gender) };
        document.querySelectorAll('[data-gender]').forEach(b => b.classList.toggle('active', b === btn));
        if (this.studios.setup) {
          this.studios.setup.setLook(this.setupLook);
          this.studios.setup.setEquip({});
        }
      });
    });

    // 미리보기 스튜디오
    try {
      this.studios.setup = new CharacterStudio(this.el.setupCanvas);
      this.studios.look = new CharacterStudio(this.el.lookCanvas);
      this.studios.setup.setLook(this.setupLook);
    } catch (e) {
      console.warn('3D 미리보기를 만들지 못했어요', e);
    }
  },

  /* ---------------------------------------------------- 시트 열고 닫기 */
  open(name) {
    const el = this.el[name + 'Sheet'];
    if (!el) return;
    clearTimeout(this._toastT);
    this.el.toast.classList.remove('show');
    el.classList.add('open');
    el.setAttribute('aria-hidden', 'false');
  },

  close(name) {
    const el = this.el[name + 'Sheet'];
    if (!el || !el.classList.contains('open')) return;
    el.classList.remove('open');
    el.setAttribute('aria-hidden', 'true');
    if (this.onClose) this.onClose(name);
  },

  isOpen(name) {
    const el = this.el[name + 'Sheet'];
    return !!(el && el.classList.contains('open'));
  },

  closeAll() { ['quiz', 'warp', 'shop', 'wrong', 'practice', 'help', 'profile', 'course'].forEach(n => this.close(n)); },

  bootDone() { this.el.boot.classList.add('hide'); },
  bootMsg(msg) { this.el.bootMsg.textContent = msg; },

  toast(msg, ms = 1700) {
    const t = this.el.toast;
    t.innerHTML = msg;
    t.classList.add('show');
    clearTimeout(this._toastT);
    this._toastT = setTimeout(() => t.classList.remove('show'), ms);
  },

  flash() {
    const f = this.el.flash;
    f.classList.remove('on');
    void f.offsetWidth;
    f.classList.add('on');
  },

  /* ---------------------------------------------------- HUD */
  hud() {
    const p = store.profile;
    if (!p) return;
    if (this.el.playerName.textContent !== p.name) this.el.playerName.textContent = p.name;
    this.el.avatarIco.textContent = genderEmoji(p.look);
    this.el.lvText.textContent = 'Lv.' + store.level;
    this.el.xpFill.style.width = Math.round((store.xpInLevel / 120) * 100) + '%';
    if (this.el.coinCount.textContent !== String(p.coins)) {
      this.el.coinCount.textContent = p.coins;
      this.el.coinCard.classList.remove('pop');
      void this.el.coinCard.offsetWidth;
      this.el.coinCard.classList.add('pop');
    }
    this.el.shopCoins.textContent = p.coins;
  },

  stageChip(unit, gates, cleared) {
    this.el.stageChip.textContent = `${unit.id}단원 · ${unit.name}`;
    this.el.gateChip.textContent = cleared ? '⭐ 단원 클리어!' : `🚪 수학 문 ${gates} / 3`;
    this.el.gateChip.style.background = cleared ? '#dcfce7' : '#fff6da';
    this.el.gateChip.style.borderColor = cleared ? '#86efac' : '#ffd54a';
  },

  /** 지금 고른 학년·학기로 화면 곳곳의 이름표를 바꿔요 */
  courseLabel(meta) {
    if (!meta) return;
    this.el.courseChip.textContent = `📚 ${meta.label}`;
    document.title = `로블록스 수학 오비 · ${meta.title}`;
    if (this.el.warpCourse) this.el.warpCourse.textContent = meta.label;
    if (this.el.warpCourseName) this.el.warpCourseName.textContent = meta.title;
    if (this.el.practiceCourse) this.el.practiceCourse.textContent = meta.label;
    if (this.el.practiceCourseName) this.el.practiceCourseName.textContent = meta.title;
  },

  /** 학년·학기 고르기 카드 */
  renderCoursePicker(rows, onPick) {
    const g = this.el.courseGrid;
    if (!g) return;
    g.innerHTML = '';
    rows.forEach(({ meta, progress, current }) => {
      const card = document.createElement('button');
      const done = progress.cleared >= 6;
      card.className = 'course-card' + (current ? ' current' : '') + (done ? ' done' : '');
      const pct = Math.round((progress.cleared / 6) * 100);
      card.innerHTML = `
        <div class="cc-top">
          <span class="cc-emoji">${meta.emoji}</span>
          <span class="cc-label">${meta.label}</span>
          ${current ? '<span class="cc-now">지금</span>' : ''}
          ${done ? '<span class="cc-done">완주</span>' : ''}
        </div>
        <div class="cc-title">${meta.title}</div>
        <div class="cc-meta">단원 ${progress.cleared}/6 완료 · 푼 문제 ${progress.solved}개</div>
        <div class="bar"><i style="width:${pct}%"></i></div>`;
      card.addEventListener('click', () => onPick(meta.key));
      g.appendChild(card);
    });
  },

  _markSetupCourse() {
    if (this.el.setupGrade) {
      this.el.setupGrade.querySelectorAll('[data-grade]').forEach(b => {
        b.classList.toggle('active', Number(b.getAttribute('data-grade')) === this.setupGrade);
      });
    }
    if (this.el.setupSemester) {
      this.el.setupSemester.querySelectorAll('[data-sem]').forEach(b => {
        b.classList.toggle('active', Number(b.getAttribute('data-sem')) === this.setupSem);
      });
    }
    if (this.el.setupCourseNote) {
      const key = `${this.setupGrade}-${this.setupSem}`;
      const meta = COURSE_BY_KEY[key];
      this.el.setupCourseNote.textContent = meta
        ? `${meta.title}부터 시작해요 · 나중에 언제든 바꿀 수 있어요`
        : '나중에 언제든 바꿀 수 있어요';
    }
  },

  setupCourseKey() {
    const key = `${this.setupGrade}-${this.setupSem}`;
    return COURSE_BY_KEY[key] ? key : '1-1';
  },

  setSound(on) { this.el.soundIco.textContent = on ? '🔊' : '🔇'; },

  /* ---------------------------------------------------- 첫 설정 */
  openSetup(mode = 'first') {
    this.setupMode = mode;
    if (this.isOpen('profile')) this.close('profile');
    const p = store.profile;
    this.setupLook = { ...defaultLook('male') };
    this.setupGrade = 1;
    this.setupSem = 1;
    if (mode === 'new' && p) {
      const cur = COURSE_BY_KEY[store.courseKey];
      if (cur) { this.setupGrade = cur.grade; this.setupSem = cur.semester; }
    }
    this._markSetupCourse();
    this.el.setupName.value = '';
    this.el.setupName.placeholder = mode === 'new' ? '새 사용자 이름' : '이름을 입력하세요';
    const cancel = document.getElementById('setupCancel');
    if (cancel) cancel.hidden = mode !== 'new';
    document.querySelectorAll('[data-gender]').forEach(b => {
      b.classList.toggle('active', b.getAttribute('data-gender') === this.setupLook.gender);
    });
    if (this.studios.setup) {
      this.studios.setup.setLook(this.setupLook);
      this.studios.setup.setEquip({});
    }
    this.open('setup');
    setTimeout(() => this.el.setupName.focus({ preventScroll: true }), 260);
  },

  setupNameValue() {
    return this.el.setupName.value.replace(/\s+/g, ' ').trim().slice(0, 10) || '플레이어';
  },

  closeSetup() { this.close('setup'); },

  /* ---------------------------------------------------- 사용자 목록 */
  renderUsers() {
    const g = this.el.userList;
    g.innerHTML = '';
    store.profiles.forEach(p => {
      const card = document.createElement('button');
      const active = p.id === store.data.activeId;
      card.className = 'user-card' + (active ? ' active' : '');
      const lv = Math.floor(p.xp / 120) + 1;
      card.innerHTML = `
        <span class="u-avatar">${genderEmoji(p.look)}</span>
        <span class="u-info">
          <span class="u-name">${escapeHtml(p.name)}</span>
          <span class="u-meta">Lv.${lv} · M$ ${p.coins} · ${p.look.gender === 'female' ? '여자' : '남자'} 캐릭터</span>
        </span>
        ${active ? '<span class="u-badge">사용 중</span>' : ''}`;
      card.addEventListener('click', () => {
        if (active) return;
        store.switchTo(p.id);
        this.el.nameInput.value = p.name;
        this.renderUsers();
        this.refreshLook();
        this.hud();
        if (this.onSwitchUser) this.onSwitchUser(p);
      });
      g.appendChild(card);
    });
    const add = document.createElement('button');
    add.className = 'user-card add-new';
    add.innerHTML = '＋ 새 사용자';
    add.addEventListener('click', () => this.openSetup('new'));
    g.appendChild(add);

    const p = store.profile;
    this.el.nameInput.value = p ? p.name : '';
    this.el.deleteUserBtn.disabled = store.profiles.length <= 1;
    this.el.deleteUserBtn.title = store.profiles.length <= 1 ? '사용자가 하나뿐이면 삭제할 수 없어요' : '';
  },

  /* ---------------------------------------------------- 캐릭터 꾸미기 */
  refreshLook() {
    const p = store.profile;
    if (!p) return;
    const look = p.look;
    const hairList = look.gender === 'female' ? FEMALE_HAIR : MALE_HAIR;
    const swatches = (key, colors, current) => colors.map(c =>
      `<button class="sw${c === current ? ' active' : ''}" style="--c:${c}" data-look-key="${key}" data-look-val="${c}" aria-label="${key} ${c}"></button>`
    ).join('');
    const chips = (key, list, current, names) => list.map(v =>
      `<button class="chip${v === current ? ' active' : ''}" data-look-key="${key}" data-look-val="${v}">${names[v] || v}</button>`
    ).join('');

    const presetCards = PRESETS.map(pr => `
      <button class="preset-card${look.hair === pr.look.hair ? ' active' : ''}" data-preset="${pr.id}">
        <span class="pe">${pr.emoji}</span>
        <b>${pr.name}</b>
        <small>${pr.desc}</small>
      </button>`).join('');

    this.el.lookControls.innerHTML = `
      <div class="look-group">
        <h3>빠른 코디 <em>한 번에 바꿔요</em></h3>
        <div class="preset-grid">${presetCards}</div>
      </div>
      <div class="look-group">
        <h3>성별 <em>체형과 머리 모양이 달라져요</em></h3>
        <div class="seg">
          <button class="seg-btn${look.gender === 'male' ? ' active' : ''}" data-look-key="gender" data-look-val="male">👦 남자</button>
          <button class="seg-btn${look.gender === 'female' ? ' active' : ''}" data-look-key="gender" data-look-val="female">👧 여자</button>
        </div>
      </div>
      <div class="look-group">
        <h3>머리 모양</h3>
        <div class="chips">${chips('hair', hairList, look.hair, HAIR_NAMES)}</div>
      </div>
      <div class="look-group">
        <h3>머리색</h3>
        <div class="swatches">${swatches('hairColor', HAIR_COLORS, look.hairColor)}</div>
      </div>
      <div class="look-group">
        <h3>피부색</h3>
        <div class="swatches">${swatches('skin', SKIN_TONES, look.skin)}</div>
      </div>
      <div class="look-group">
        <h3>표정</h3>
        <div class="chips">${chips('face', FACES, look.face, FACE_NAMES)}</div>
      </div>
      <div class="look-group">
        <h3>셔츠 색</h3>
        <div class="swatches">${swatches('shirt', SHIRT_COLORS, look.shirt)}</div>
      </div>
      <div class="look-group">
        <h3>셔츠 무늬</h3>
        <div class="chips">${chips('pattern', PATTERNS, look.pattern, PATTERN_NAMES)}</div>
      </div>
      <div class="look-group">
        <h3>${look.gender === 'female' ? '치마 · 바지 색' : '바지 색'}</h3>
        <div class="swatches">${swatches('pants', PANTS_COLORS, look.pants)}</div>
        ${look.gender === 'female' ? `
        <div class="toggle-row" style="margin-top:9px">
          <button class="switch${look.skirt ? ' on' : ''}" data-look-key="skirt" data-look-val="1" aria-label="치마 입기"></button>
          <span>치마 입기</span>
        </div>` : ''}
      </div>
      <p class="tip" style="padding:0">여기서 꾸민 캐릭터가 3D 세상에 그대로 나타나요. 상점 아이템은 <b>🛍️ 상점</b>에서 살 수 있어요.</p>
    `;
    this._syncLookStudio();
  },

  _markLookButtons() {
    const p = store.profile;
    if (!p) return;
    const look = p.look;
    this.el.lookControls.querySelectorAll('[data-look-key]').forEach(btn => {
      const key = btn.getAttribute('data-look-key');
      const val = btn.getAttribute('data-look-val');
      if (key === 'skirt') btn.classList.toggle('on', !!look.skirt);
      else btn.classList.toggle('active', String(look[key]) === val);
    });
  },

  _syncLookStudio() {
    const p = store.profile;
    if (!p || !this.studios.look) return;
    this.studios.look.setLook(p.look);
    this.studios.look.setEquip({
      head: store.equipKind('head'), face: store.equipKind('face'),
      back: store.equipKind('back'), pet: store.equipKind('pet'),
    });
  },

  /* ---------------------------------------------------- 퀴즈 */
  quizShow(p, meta = {}) {
    const e = this.el;
    e.quizUnit.textContent = meta.unitLabel || `${p.unit}단원`;
    e.quizCount.textContent = meta.countLabel || '';
    e.quizTag.textContent = p.tag || '';
    e.quizText.innerHTML = p.q;
    e.quizFigure.innerHTML = p.fig || '';
    e.quizChoices.innerHTML = p.choices.map((c, i) => {
      const long = strip(c).length > 16;
      return `<button class="choice${long ? ' long' : ''}" data-i="${i}"><span>${c}</span></button>`;
    }).join('');
    e.quizFeedback.className = 'q-feedback';
    e.quizFeedback.innerHTML = '';
    e.quizRetry.hidden = true;
    e.quizNext.hidden = true;
    const sc = e.quizSheet.querySelector('.quiz-scroll');
    if (sc) sc.scrollTop = 0;
    this.open('quiz');
  },

  quizMark(chosen, answer) {
    this.el.quizChoices.querySelectorAll('.choice').forEach((b, i) => {
      b.disabled = true;
      if (i === answer) b.classList.add('correct');
      else if (i === chosen) b.classList.add('wrong');
      else b.classList.add('dim');
    });
  },

  quizFeedback(html, good) {
    const f = this.el.quizFeedback;
    f.className = 'q-feedback show ' + (good ? 'good' : 'bad');
    f.innerHTML = html;
  },

  quizButtons({ retry = false, next = null } = {}) {
    this.el.quizRetry.hidden = !retry;
    if (next) {
      this.el.quizNext.hidden = false;
      this.el.quizNext.textContent = next;
    } else {
      this.el.quizNext.hidden = true;
    }
  },

  /* ---------------------------------------------------- 단원 이동 */
  renderWarp(units, currentId, onPick) {
    const maxUnlocked = store.maxUnlocked();
    const g = this.el.warpGrid;
    g.innerHTML = '';
    units.forEach(u => {
      const st = store.stages[u.id];
      const unlocked = u.id <= maxUnlocked;
      const gates = Object.keys(st.gates || {}).length;
      const card = document.createElement('button');
      card.className = 'warp-card' + (unlocked ? '' : ' locked') + (st.cleared ? ' cleared' : '') + (u.id === currentId ? ' current' : '');
      card.innerHTML = `
        <div class="we">${u.emoji}</div>
        <div class="wn">${u.id}단원 · ${u.name}</div>
        <div class="wd">${unlocked
          ? `수학 문 ${gates}/3 · 푼 문제 ${st.solved.length}/${u.problems}`
          : '🔒 이전 단원을 통과하면 열려요'}</div>
        <div class="bar"><i style="width:${unlocked ? Math.round((gates / 3) * 100) : 0}%"></i></div>
        ${unlocked ? '' : '<div class="lock">🔒</div>'}`;
      card.addEventListener('click', () => {
        if (unlocked) onPick(u.id);
        else this.toast('🔒 이전 단원을 먼저 통과하면 열려요!', 1700);
      });
      g.appendChild(card);
    });
  },

  /* ---------------------------------------------------- 상점 */
  renderShop(onChange) {
    this.el.shopCoins.textContent = store.profile ? store.profile.coins : 0;
    const g = this.el.shopGrid;
    g.innerHTML = '';
    ITEMS.forEach(item => {
      const owned = store.owned(item.id);
      const equipped = store.profile.equip[item.slot] === item.id;
      const div = document.createElement('div');
      div.className = 'shop-item' + (owned ? ' owned' : '') + (equipped ? ' equipped' : '');
      div.innerHTML = `
        <div class="se">${item.emoji}</div>
        <div class="sn">${item.name}</div>
        <div class="sd">${SLOT_LABEL[item.slot]} · ${item.desc}</div>
        <div class="price">${owned ? (equipped ? '장착 중' : '보유 중') : 'M$ ' + item.price}</div>`;
      const btn = document.createElement('button');
      btn.className = 'btn ' + (equipped ? 'ghost' : owned ? 'primary' : 'green');
      if (equipped) btn.textContent = '해제';
      else if (owned) btn.textContent = '장착';
      else btn.textContent = `구매 M$ ${item.price}`;
      if (!owned && store.profile.coins < item.price) {
        btn.disabled = true;
        btn.textContent = '동전 부족';
      }
      btn.addEventListener('click', () => onChange(item, owned, equipped));
      div.appendChild(btn);
      g.appendChild(div);
    });
  },

  /* ---------------------------------------------------- 오답노트 */
  renderWrong(list, problems, onRetryAll, meta = null) {
    const g = this.el.wrongList;
    g.innerHTML = '';
    if (!list.length) {
      g.innerHTML = `<div class="empty">아직 틀린 문제가 없어요! 🎉<br>${meta ? meta.title + ' ' : ''}수학 문에 닿아 문제를 풀어 보세요.</div>`;
      this.el.retryWrong.hidden = true;
      return;
    }
    this.el.retryWrong.hidden = false;
    list.slice().reverse().forEach(w => {
      const p = problems.find(x => x.id === w.pid);
      if (!p) return;
      const div = document.createElement('div');
      div.className = 'wrong-item' + (w.fixed ? ' fixed' : '');
      div.innerHTML = `
        <div class="wtag">${meta ? meta.label : ''} · ${p.unit}단원</div>
        ${w.fixed ? '<span class="wbadge">✔ 해결</span>' : ''}
        <div class="wt">${p.q}</div>
        <div class="wm">내 답: ${w.choice}</div>
        <div class="wc">정답: ${p.choices[p.answer]}</div>
        <div class="wx">${p.explain}</div>`;
      g.appendChild(div);
    });
    this.el.retryWrong.onclick = onRetryAll;
  },

  /* ---------------------------------------------------- 연습 */
  renderPractice(units, onPick) {
    const g = this.el.practiceGrid;
    g.innerHTML = '';
    units.forEach(u => {
      const st = store.stages[u.id];
      const card = document.createElement('button');
      card.className = 'warp-card';
      card.innerHTML = `
        <div class="we">${u.emoji}</div>
        <div class="wn">${u.id}단원 · ${u.name}</div>
        <div class="wd">문제 ${u.problems}개 · 푼 문제 ${st.solved.length}개</div>`;
      card.addEventListener('click', () => onPick(u.id));
      g.appendChild(card);
    });
  },

  /* ---------------------------------------------------- 클리어 축하 */
  celebrate({ kicker, title, emoji, stats = [], unlock = '', nextLabel = '다음 단원으로! →', auto = 0 }) {
    const e = this.el;
    e.clearKicker.textContent = kicker;
    e.clearTitle.textContent = title;
    e.clearEmoji.textContent = emoji;
    e.clearStats.innerHTML = `<div class="row">${stats.map(s =>
      `<span class="pill ${s.tone || ''}">${s.text}</span>`).join('')}</div>`;
    e.clearUnlock.textContent = unlock;
    e.clearUnlock.style.display = unlock ? '' : 'none';
    e.clearNext.textContent = nextLabel;
    e.clearNext.style.display = nextLabel ? '' : 'none';
    e.autoNote.textContent = auto ? `${auto}초 뒤 자동으로 이동해요` : '';

    const c = e.confetti;
    c.innerHTML = '';
    const colors = ['#ffc93c', '#22c55e', '#2f6fed', '#f472b6', '#a855f7', '#f97316'];
    for (let i = 0; i < 46; i++) {
      const s = document.createElement('i');
      s.style.left = Math.random() * 100 + '%';
      s.style.background = colors[i % colors.length];
      s.style.animationDuration = (1.7 + Math.random() * 1.7) + 's';
      s.style.animationDelay = (Math.random() * 0.9) + 's';
      s.style.transform = `rotate(${Math.random() * 360}deg)`;
      c.appendChild(s);
    }
    e.clearOverlay.classList.add('open');
    e.clearOverlay.setAttribute('aria-hidden', 'false');
  },

  hideCelebrate() {
    this.el.clearOverlay.classList.remove('open');
    this.el.clearOverlay.setAttribute('aria-hidden', 'true');
  },
};

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
