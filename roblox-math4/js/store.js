// 저장소 — 사용자(프로필)마다 이름·캐릭터·진행도·코인·오답노트를 따로 보관한다.
// 진행도는 ‘학년·학기(과정)’마다 따로 쌓이고, 동전·레벨·캐릭터·상점은 그 사용자 안에서 함께 쓴다.
import { COURSE_KEYS, DEFAULT_COURSE } from './curriculum.js';

const KEY = 'kja.robloxmath4.v1';

/* ---------------------------------------------------------------- 꾸미기 목록 */
export const SKIN_TONES = ['#ffe3c6', '#f7c99c', '#eab381', '#d99a63', '#b97a45', '#8b5a33'];
export const HAIR_COLORS = ['#241a15', '#5b3a22', '#a86b32', '#e0b04a', '#d9534f', '#8e6bf0', '#3aa17e', '#f2e9dc'];
export const SHIRT_COLORS = ['#2f6fed', '#e5484d', '#22c55e', '#f59e0b', '#a855f7', '#0ea5e9', '#f472b6', '#111827', '#f8fafc'];
export const PANTS_COLORS = ['#1e293b', '#3b5bdb', '#64748b', '#7c3aed', '#b45309', '#0f766e', '#e2e8f0'];

export const MALE_HAIR = ['spiky', 'flat', 'buzz', 'cap', 'mohawk', 'side', 'sport', 'astro', 'rock'];
export const FEMALE_HAIR = ['ponytail', 'bob', 'twintails', 'long', 'buns', 'wavy', 'ribbon', 'magic', 'street'];
export const FACES = ['smile', 'happy', 'wink', 'cool', 'surprise', 'shy'];
export const PATTERNS = ['plain', 'stripes', 'heart', 'star'];

export const HAIR_NAMES = {
  spiky: '스파이크', flat: '댄디컷', buzz: '짧은 컷', cap: '야구 모자', mohawk: '모히칸', side: '옆가르마',
  sport: '스포츠 머리띠', astro: '우주 헬멧', rock: '락스타 머리',
  ponytail: '포니테일', bob: '단발', twintails: '양갈래', long: '긴 머리', buns: '양머리', wavy: '물결 머리',
  ribbon: '리본 머리', magic: '마법 모자', street: '헤드폰 단발',
};

/* 한 번에 코디를 바꾸는 프리셋 — 남자 3 · 여자 3 */
export const PRESETS = [
  { id: 'sport', gender: 'male', name: '스포츠 소년', emoji: '⚽', desc: '초록 머리띠 · 줄무늬 셔츠',
    look: { hair: 'sport', hairColor: '#241a15', shirt: '#22c55e', pants: '#1e293b', pattern: 'stripes', face: 'happy', skin: '#f7c99c', skirt: false } },
  { id: 'astro', gender: 'male', name: '우주 탐험가', emoji: '🚀', desc: '투명 헬멧 · 안테나',
    look: { hair: 'astro', hairColor: '#5b3a22', shirt: '#f8fafc', pants: '#64748b', pattern: 'plain', face: 'surprise', skin: '#f7c99c', skirt: false } },
  { id: 'rock', gender: 'male', name: '락스타', emoji: '🎸', desc: '빨간 머리 · 별 무늬',
    look: { hair: 'rock', hairColor: '#d9534f', shirt: '#111827', pants: '#3b5bdb', pattern: 'star', face: 'cool', skin: '#eab381', skirt: false } },
  { id: 'ribbon', gender: 'female', name: '리본 공주', emoji: '🎀', desc: '분홍 리본 · 하트 셔츠',
    look: { hair: 'ribbon', hairColor: '#5b3a22', shirt: '#f472b6', pants: '#7c3aed', pattern: 'heart', face: 'happy', skin: '#ffe3c6', skirt: true } },
  { id: 'magic', gender: 'female', name: '마법 소녀', emoji: '🌟', desc: '보라 마법 모자 · 별 무늬',
    look: { hair: 'magic', hairColor: '#241a15', shirt: '#a855f7', pants: '#7c3aed', pattern: 'star', face: 'wink', skin: '#ffe3c6', skirt: true } },
  { id: 'street', gender: 'female', name: '스트릿 걸', emoji: '🎧', desc: '파란 헤드폰 · 줄무늬',
    look: { hair: 'street', hairColor: '#a86b32', shirt: '#0ea5e9', pants: '#111827', pattern: 'stripes', face: 'cool', skin: '#f7c99c', skirt: false } },
];
export const FACE_NAMES = {
  smile: '방긋', happy: '활짝', wink: '윙크', cool: '시크', surprise: '놀람', shy: '부끄럼',
};
export const PATTERN_NAMES = { plain: '민무늬', stripes: '줄무늬', heart: '하트', star: '별' };

/* ---------------------------------------------------------------- 상점 아이템 */
export const ITEMS = [
  { id: 'crown', name: '황금 왕관', emoji: '👑', price: 120, slot: 'head', kind: 'crown', desc: '반짝반짝 왕관' },
  { id: 'catEars', name: '고양이 귀', emoji: '🐱', price: 80, slot: 'head', kind: 'catEars', desc: '냥냥 고양이 귀' },
  { id: 'tophat', name: '마법사 모자', emoji: '🎩', price: 90, slot: 'head', kind: 'tophat', desc: '별이 빛나는 모자' },
  { id: 'shades', name: '선글라스', emoji: '🕶️', price: 70, slot: 'face', kind: 'shades', desc: '멋쟁이 선글라스' },
  { id: 'cape', name: '영웅 망토', emoji: '🦸', price: 150, slot: 'back', kind: 'cape', desc: '펄럭이는 망토' },
  { id: 'wings', name: '천사 날개', emoji: '🪽', price: 200, slot: 'back', kind: 'wings', desc: '하늘을 나는 기분' },
  { id: 'pet', name: '아기 용 펫', emoji: '🐲', price: 220, slot: 'pet', kind: 'dragon', desc: '옆에 따라다녀요' },
];

export const SLOT_LABEL = { head: '머리', face: '얼굴', back: '등', pet: '펫' };

/* ---------------------------------------------------------------- 기본값 */
const STAGE_COUNT = 6;
const DEFAULT_NAME = '플레이어';

export const defaultLook = (gender = 'male') => ({
  gender,
  skin: SKIN_TONES[1],
  hair: gender === 'female' ? 'ponytail' : 'spiky',
  hairColor: gender === 'female' ? HAIR_COLORS[1] : HAIR_COLORS[0],
  shirt: SHIRT_COLORS[0],
  pants: gender === 'female' ? '#7c3aed' : PANTS_COLORS[0],
  face: 'smile',
  pattern: 'plain',
  skirt: gender === 'female',
});

const freshStages = () => {
  const stages = {};
  for (let i = 1; i <= STAGE_COUNT; i++) stages[i] = { cleared: false, gates: {}, solved: [] };
  return stages;
};

const freshCourse = () => ({ stages: freshStages(), lastStage: 1 });

const newId = () => 'p' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36);

export const freshProfile = ({ name = DEFAULT_NAME, look = defaultLook('male'), courseKey = DEFAULT_COURSE } = {}) => ({
  id: newId(),
  name: String(name || DEFAULT_NAME).slice(0, 10),
  look: { ...defaultLook(look.gender), ...look },
  coins: 30,          // 첫 시작 선물
  xp: 0,
  courseKey: COURSE_KEYS.includes(courseKey) ? courseKey : DEFAULT_COURSE,
  courses: { [COURSE_KEYS.includes(courseKey) ? courseKey : DEFAULT_COURSE]: freshCourse() },
  wrong: [],
  owned: [],
  equip: { head: null, face: null, back: null, pet: null },
  helpSeen: false,
  createdAt: Date.now(),
});

const emptyData = () => ({ activeId: null, profiles: [], sound: true });

/* ---------------------------------------------------------------- store */
export const store = {
  data: emptyData(),

  load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return this.data;
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.profiles)) return this.data;
      this.data = { ...emptyData(), ...parsed };
      this.data.profiles = parsed.profiles.map(p => this._normalize(p)).filter(Boolean);
      if (!this.data.profiles.length) this.data.activeId = null;
      else if (!this.data.profiles.some(p => p.id === this.data.activeId)) {
        this.data.activeId = this.data.profiles[0].id;
      }
    } catch (e) {
      console.warn('저장된 기록을 읽지 못했어요', e);
      this.data = emptyData();
    }
    return this.data;
  },

  _normalize(p) {
    if (!p || typeof p !== 'object') return null;
    const base = freshProfile({ name: p.name, look: { ...defaultLook(p.look && p.look.gender === 'female' ? 'female' : 'male'), ...(p.look || {}) } });
    const legacy = !p.courses && (!!p.stages || !!p.lastStage);
    const prof = {
      ...base, ...p,
      id: p.id || newId(),
      name: String(p.name || base.name).slice(0, 10),
      look: { ...base.look, ...(p.look || {}) },
      coins: Number.isFinite(p.coins) ? p.coins : base.coins,
      xp: Number.isFinite(p.xp) ? p.xp : 0,
      wrong: Array.isArray(p.wrong) ? p.wrong.slice(-60).map(w => ({
        pid: w.pid,
        course: COURSE_KEYS.includes(w.course) ? w.course : '4-2',
        unit: w.unit || null,
        choice: w.choice,
        ts: w.ts || Date.now(),
        fixed: !!w.fixed,
      })) : [],
      owned: Array.isArray(p.owned) ? p.owned : [],
      equip: { ...base.equip, ...(p.equip || {}) },
    };

    // 과정별 진행도 — 예전 저장(단원 진행도만 있던 형식)은 4-2 로 옮겨 옵니다.
    const courses = {};
    if (p.courses && typeof p.courses === 'object') {
      COURSE_KEYS.forEach(k => {
        const c = p.courses[k];
        if (c && typeof c === 'object') courses[k] = this._normalizeCourse(c);
      });
    }
    if (!Object.keys(courses).length) {
      courses['4-2'] = this._normalizeCourse({ stages: p.stages, lastStage: p.lastStage });
    }
    prof.courses = courses;
    if (p.courseKey && COURSE_KEYS.includes(p.courseKey)) prof.courseKey = p.courseKey;
    else prof.courseKey = legacy ? '4-2' : DEFAULT_COURSE;
    if (!prof.courses[prof.courseKey]) prof.courses[prof.courseKey] = freshCourse();
    delete prof.stages;
    delete prof.lastStage;
    return prof;
  },

  _normalizeCourse(c) {
    const out = { stages: {}, lastStage: 1 };
    for (let i = 1; i <= STAGE_COUNT; i++) {
      const s = (c.stages && c.stages[i]) || {};
      out.stages[i] = { cleared: !!s.cleared, gates: s.gates || {}, solved: Array.isArray(s.solved) ? s.solved : [] };
    }
    out.lastStage = Math.max(1, Math.min(STAGE_COUNT, Number(c.lastStage) || 1));
    return out;
  },

  save() {
    try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch (e) { /* 저장할 수 없는 환경 */ }
  },

  get profiles() { return this.data.profiles; },
  get hasProfile() { return this.data.profiles.length > 0; },
  get profile() {
    return this.data.profiles.find(p => p.id === this.data.activeId) || this.data.profiles[0] || null;
  },
  get sound() { return this.data.sound !== false; },
  setSound(on) { this.data.sound = !!on; this.save(); },

  /* -------------------------------------------------- 과정(학년·학기) */
  get courseKey() {
    const p = this.profile;
    if (!p) return DEFAULT_COURSE;
    return COURSE_KEYS.includes(p.courseKey) ? p.courseKey : DEFAULT_COURSE;
  },
  get courseState() {
    const p = this.profile;
    if (!p) return null;
    const key = this.courseKey;
    if (!p.courses[key]) p.courses[key] = freshCourse();
    return p.courses[key];
  },
  get stages() { return this.courseState.stages; },
  get lastStage() { return this.courseState ? this.courseState.lastStage : 1; },
  setCourse(key) {
    if (!COURSE_KEYS.includes(key)) return false;
    const p = this.profile;
    if (!p) return false;
    p.courseKey = key;
    if (!p.courses[key]) p.courses[key] = freshCourse();
    this.save();
    return true;
  },
  /** 고르기 화면에 보여 줄 과정별 진행도 */
  courseProgress(key) {
    const p = this.profile;
    if (!p) return { cleared: 0, entered: 0, lastStage: 1, gates: 0, solved: 0 };
    const c = p.courses[key];
    if (!c) return { cleared: 0, entered: 0, lastStage: 1, gates: 0, solved: 0 };
    let cleared = 0, entered = 0, gates = 0, solved = 0;
    for (let i = 1; i <= STAGE_COUNT; i++) {
      const s = c.stages[i];
      if (!s) continue;
      if (s.cleared) cleared += 1;
      gates += Object.keys(s.gates || {}).length;
      solved += (s.solved || []).length;
      if (Object.keys(s.gates || {}).length || (s.solved || []).length) entered += 1;
    }
    return { cleared, entered, lastStage: c.lastStage || 1, gates, solved };
  },

  createProfile({ name, look, courseKey }) {
    const p = freshProfile({ name, look, courseKey });
    this.data.profiles.push(p);
    this.data.activeId = p.id;
    this.save();
    return p;
  },

  switchTo(id) {
    if (!this.data.profiles.some(p => p.id === id)) return false;
    this.data.activeId = id;
    this.save();
    return true;
  },

  removeProfile(id) {
    if (this.data.profiles.length <= 1) return false;
    this.data.profiles = this.data.profiles.filter(p => p.id !== id);
    if (this.data.activeId === id) this.data.activeId = this.data.profiles[0].id;
    this.save();
    return true;
  },

  rename(name) {
    const p = this.profile;
    if (!p) return false;
    const clean = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 10);
    p.name = clean || DEFAULT_NAME;
    this.save();
    return true;
  },

  setLook(patch = {}) {
    const p = this.profile;
    if (!p) return;
    p.look = { ...p.look, ...patch };
    if (patch.gender && !patch.hair) {
      // 성별을 바꾸면 그 성별에 어울리는 머리로 자동 변경
      const list = patch.gender === 'female' ? FEMALE_HAIR : MALE_HAIR;
      if (!list.includes(p.look.hair)) p.look.hair = list[0];
    }
    if (patch.gender === 'male') p.look.skirt = false;
    if (patch.gender === 'female' && patch.skirt === undefined) p.look.skirt = true;
    this.save();
  },

  applyPreset(id) {
    const preset = PRESETS.find(p => p.id === id);
    const p = this.profile;
    if (!preset || !p) return false;
    p.look = { ...defaultLook(preset.gender), ...preset.look, gender: preset.gender };
    this.save();
    return true;
  },

  equipKind(slot) {
    const p = this.profile;
    if (!p) return null;
    const id = p.equip[slot];
    const item = ITEMS.find(i => i.id === id);
    return item ? item.kind : null;
  },

  /* -------------------------------------------------- 진행 */
  get level() { return Math.floor((this.profile ? this.profile.xp : 0) / 120) + 1; },
  get xpInLevel() { return (this.profile ? this.profile.xp : 0) % 120; },

  addCoins(n) {
    const p = this.profile;
    if (!p) return 0;
    p.coins = Math.max(0, p.coins + n);
    this.save();
    return p.coins;
  },

  addXp(n) {
    const p = this.profile;
    if (!p) return false;
    const before = Math.floor(p.xp / 120) + 1;
    p.xp += n;
    this.save();
    return Math.floor(p.xp / 120) + 1 > before;
  },

  owned(id) { return !!this.profile && this.profile.owned.includes(id); },

  buy(item) {
    const p = this.profile;
    if (!p) return false;
    if (p.owned.includes(item.id)) return true;
    if (p.coins < item.price) return false;
    p.coins -= item.price;
    p.owned.push(item.id);
    p.equip[item.slot] = item.id;
    this.save();
    return true;
  },

  toggleEquip(item) {
    const p = this.profile;
    if (!p) return false;
    if (!p.owned.includes(item.id)) return false;
    p.equip[item.slot] = p.equip[item.slot] === item.id ? null : item.id;
    this.save();
    return true;
  },

  markSolved(unitId, pid) {
    const s = this.stages && this.stages[unitId];
    if (!s) return;
    if (!s.solved.includes(pid)) s.solved.push(pid);
    this.save();
  },

  markGate(unitId, idx) {
    const s = this.stages && this.stages[unitId];
    if (!s) return;
    s.gates[idx] = true;
    this.save();
  },

  gatesCleared(unitId) {
    const s = this.stages && this.stages[unitId];
    return s ? Object.keys(s.gates || {}).length : 0;
  },

  maxUnlocked() {
    const stages = this.stages;
    if (!stages) return 1;
    let m = 1;
    for (let i = 1; i <= STAGE_COUNT; i++) {
      if (stages[i] && stages[i].cleared) m = Math.min(STAGE_COUNT, i + 1);
    }
    return m;
  },

  setLastStage(id) {
    if (this.courseState) { this.courseState.lastStage = id; this.save(); }
  },

  addWrong(problem, choiceText) {
    const p = this.profile;
    if (!p || !problem) return;
    const pid = problem.id;
    const list = p.wrong.filter(w => w.pid !== pid);
    list.push({ pid, course: this.courseKey, unit: problem.unit, choice: choiceText, ts: Date.now(), fixed: false });
    p.wrong = list.slice(-60);
    this.save();
  },

  solveWrong(pid) {
    const p = this.profile;
    if (!p) return;
    const w = p.wrong.find(x => x.pid === pid);
    if (w) { w.fixed = true; w.ts = Date.now(); this.save(); }
  },

  /** 지금 과정의 오답만 (다른 학년·학기 오답과 섞이지 않게) */
  wrongFor(key = this.courseKey) {
    const p = this.profile;
    if (!p) return [];
    return p.wrong.filter(w => w.course === key);
  },

  resetProgress() {
    const p = this.profile;
    if (!p) return;
    p.coins = 30;
    p.xp = 0;
    p.courses = { [this.courseKey]: freshCourse() };
    p.wrong = [];
    p.helpSeen = false;
    p.equip = { head: null, face: null, back: null, pet: null };
    this.save();
  },
};

export const STAGES = STAGE_COUNT;
