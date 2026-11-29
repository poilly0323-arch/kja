// 메인 — 3D 세상, HUD, 사용자·캐릭터, 학년·학기(과정) 선택, 퀴즈 진행, 단원 클리어/자동 이동
import * as THREE from './vendor/three.module.js?v=23';
import { getCourse, COURSES, COURSE_BY_KEY, nextCourseKey } from './problems/index.js?v=23';
import { store, defaultLook } from './store.js?v=23';
import { ui, josa } from './ui.js?v=23';
import { sfx, setMuted, unlockAudio } from './audio.js?v=19';
import { createCharacter } from './character.js?v=23';
import { buildWorld } from './world.js?v=23';
import { createPlayer } from './player.js?v=23';

/* ---------------------------------------------------------------- 기본 */
store.load();
ui.init();

/* 지금 고른 학년·학기(과정) — 과정을 바꾸면 3D 세상을 다시 만듭니다 */
let course = getCourse(store.hasProfile ? store.courseKey : '1-1');
let UNITS = course.units;
let PROBLEMS = course.problems;
let PROBLEM_BY_ID = Object.fromEntries(PROBLEMS.map(p => [p.id, p]));
let BY_UNIT = UNITS.reduce((acc, u) => { acc[u.id] = PROBLEMS.filter(p => p.unit === u.id); return acc; }, {});
ui.courseLabel(course);

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog('#cdeaff', 135, 520);

const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 2800);
camera.position.set(0, 14, 20);

scene.add(new THREE.HemisphereLight('#eaf6ff', '#4f8f3a', 1.2));
const sun = new THREE.DirectionalLight('#fff8e1', 1.25);
sun.position.set(60, 130, 50);
scene.add(sun);
const rim = new THREE.DirectionalLight('#cfe7ff', 0.4);
rim.position.set(-70, 40, -90);
scene.add(rim);

let world = buildWorld(UNITS);
scene.add(world.root);

const player = createPlayer(world.stages[0].start);
player.setFacing(Math.PI);

const shadow = new THREE.Mesh(
  new THREE.CircleGeometry(0.62, 24),
  new THREE.MeshBasicMaterial({ color: '#0d1b2e', transparent: true, opacity: 0.26, depthWrite: false })
);
shadow.rotation.x = -Math.PI / 2;
scene.add(shadow);

let allPlatforms = world.stages.flatMap(s => s.platforms);

/* 지난 3D 세상을 GPU 메모리에서 깨끗이 지워요 */
function disposeTree(obj) {
  obj.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    const mats = Array.isArray(o.material) ? o.material : (o.material ? [o.material] : []);
    mats.forEach(m => {
      ['map', 'alphaMap', 'emissiveMap', 'normalMap'].forEach(k => { if (m[k] && m[k].dispose) m[k].dispose(); });
      if (m.dispose) m.dispose();
    });
  });
}

/* ---------------------------------------------------------------- 캐릭터 */
// 게임 속 캐릭터는 화면을 가리지 않게 작게(약 0.52배) 보여 줍니다. 꾸미기 미리보기는 그대로 커요.
const GAME_SCALE = 0.52;
let avatar = null;

function applyAvatar() {
  const p = store.profile;
  const look = p ? p.look : defaultLook('male');
  const equip = {
    head: store.equipKind('head'), face: store.equipKind('face'),
    back: store.equipKind('back'), pet: store.equipKind('pet'),
  };
  if (avatar) {
    scene.remove(avatar.group);
    avatar.dispose();
    avatar = null;
  }
  avatar = createCharacter(look);
  avatar.setEquip(equip);
  avatar.group.scale.setScalar(GAME_SCALE);
  avatar.group.position.copy(player.position);
  avatar.group.rotation.y = player.facing;
  scene.add(avatar.group);
}

/* ---------------------------------------------------------------- 상태 */
let stageId = 1;
let camYaw = 0, camPitch = 0.42, camDist = 12.5;
let paused = false;
let activeQuiz = null;
let autoTimer = null;
let nearCooldown = 0;
let hintTimer = 14;

const currentStage = () => world.stages[stageId - 1];
const strip = (html) => String(html).replace(/<[^>]+>/g, '');
const stageState = (id = stageId) => (store.stages ? store.stages[id] : null);

function anySheetOpen() {
  return ['quiz', 'warp', 'shop', 'wrong', 'practice', 'help', 'profile', 'setup', 'course'].some(n => ui.isOpen(n));
}

function updateHud() {
  if (!store.profile) return;
  const st = stageState();
  ui.hud();
  ui.stageChip(UNITS[stageId - 1], Object.keys(st.gates).length, st.cleared);
}

function gain(coins, xp) {
  store.addCoins(coins);
  const up = store.addXp(xp);
  if (up) {
    setTimeout(() => {
      ui.toast(`🎊 레벨 업! Lv.${store.level}`, 1900);
      sfx.levelUp();
    }, 340);
  }
  updateHud();
}

/* ---------------------------------------------------------------- 단원 이동 */
function gotoStage(id, { quiet = false } = {}) {
  const clamped = Math.max(1, Math.min(world.stages.length, id));
  const st = world.stages[clamped - 1];
  stageId = clamped;
  player.teleport(st.start);
  player.setSpawn(st.start.clone());
  world.setCheckpointActive(st, -1);
  camYaw = 0;
  camPitch = 0.42;
  player.setFacing(Math.PI);
  const gates = (store.profile ? (stageState(clamped) || {}) : {}).gates || {};
  Object.keys(gates).forEach(k => world.setGateCleared(st, Number(k)));
  store.setLastStage(clamped);
  updateHud();
  if (!quiet) {
    ui.toast(`${UNITS[clamped - 1].emoji} ${clamped}단원 · ${UNITS[clamped - 1].name}`, 1700);
    sfx.warp();
  }
}

/* ---------------------------------------------------------------- 학년·학기(과정) 바꾸기 */
function loadCourse(key, { unit = null, quiet = false } = {}) {
  const next = getCourse(key);
  if (next.key !== course.key) {
    scene.remove(world.root);
    disposeTree(world.root);
    course = next;
    UNITS = course.units;
    PROBLEMS = course.problems;
    PROBLEM_BY_ID = Object.fromEntries(PROBLEMS.map(p => [p.id, p]));
    BY_UNIT = UNITS.reduce((acc, u) => { acc[u.id] = PROBLEMS.filter(p => p.unit === u.id); return acc; }, {});
    world = buildWorld(UNITS);
    scene.add(world.root);
    allPlatforms = world.stages.flatMap(s => s.platforms);
  }
  store.setCourse(course.key);
  ui.courseLabel(course);
  const wanted = unit || (store.profile ? store.lastStage : 1) || 1;
  gotoStage(Math.max(1, Math.min(UNITS.length, wanted)), { quiet: true });
  ui.hud();
  if (!quiet) {
    ui.toast(`📚 ${course.title} · ${UNITS.length}개 단원`, 2000);
    sfx.warp();
  }
}

function openCoursePicker() {
  if (!store.profile) { ui.openSetup('first'); return; }
  ui.closeAll();
  const rows = COURSES.map(meta => ({
    meta,
    progress: store.courseProgress(meta.key),
    current: meta.key === course.key,
  }));
  ui.renderCoursePicker(rows, (key) => {
    ui.close('course');
    sfx.click();
    if (key === course.key) { ui.toast('지금 이 학년·학기예요!'); return; }
    loadCourse(key);
  });
  ui.open('course');
}

/* ---------------------------------------------------------------- 입력 */
const keys = new Set();
let jumpQueued = false;
const stick = { x: 0, y: 0 };
let stickId = null;

window.addEventListener('keydown', (e) => {
  const tag = (document.activeElement && document.activeElement.tagName) || '';
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  keys.add(e.code);
  if (e.code === 'Space' && !e.repeat) jumpQueued = true;
  unlockAudio();
  if (e.code === 'KeyM') toggleSound();
});
window.addEventListener('keyup', (e) => keys.delete(e.code));
window.addEventListener('blur', () => keys.clear());

const stickEl = document.getElementById('stick');
const knob = document.getElementById('stickKnob');
const setKnob = (dx, dy) => { knob.style.transform = `translate(${dx}px, ${dy}px)`; };
stickEl.addEventListener('pointerdown', (e) => {
  stickId = e.pointerId;
  stickEl.setPointerCapture(e.pointerId);
  moveStick(e);
  unlockAudio();
});
stickEl.addEventListener('pointermove', (e) => { if (e.pointerId === stickId) moveStick(e); });
['pointerup', 'pointercancel'].forEach(ev => stickEl.addEventListener(ev, (e) => {
  if (e.pointerId !== stickId) return;
  stickId = null;
  stick.x = 0;
  stick.y = 0;
  setKnob(0, 0);
}));
function moveStick(e) {
  const r = stickEl.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  let dx = e.clientX - cx, dy = e.clientY - cy;
  const max = r.width / 2 - 16;
  const d = Math.hypot(dx, dy) || 1;
  if (d > max) { dx *= max / d; dy *= max / d; }
  setKnob(dx, dy);
  stick.x = dx / max;
  stick.y = dy / max;
}

document.getElementById('jumpBtn').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  jumpQueued = true;
  unlockAudio();
});

let dragging = false, lastX = 0, lastY = 0;
canvas.addEventListener('pointerdown', (e) => {
  dragging = true;
  lastX = e.clientX;
  lastY = e.clientY;
  canvas.setPointerCapture(e.pointerId);
  unlockAudio();
});
canvas.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  camYaw -= (e.clientX - lastX) * 0.006;
  camPitch = Math.max(0.06, Math.min(1.15, camPitch + (e.clientY - lastY) * 0.004));
  lastX = e.clientX;
  lastY = e.clientY;
});
['pointerup', 'pointercancel'].forEach(ev => canvas.addEventListener(ev, () => { dragging = false; }));
canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  camDist = Math.max(7, Math.min(19, camDist + Math.sign(e.deltaY) * 1.0));
}, { passive: false });

if ('ontouchstart' in window || navigator.maxTouchPoints > 0) {
  document.body.classList.add('touch-mode');
  ui.el.hint.textContent = '왼쪽 조이스틱으로 이동 · 오른쪽 점프 · 화면을 끌면 시점이 돌아가요';
}
window.addEventListener('touchstart', () => document.body.classList.add('touch-mode'), { once: true, passive: true });

function getInput() {
  let ix = 0, iy = 0;
  if (keys.has('KeyW') || keys.has('ArrowUp')) iy += 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) iy -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) ix += 1;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) ix -= 1;
  ix += stick.x;
  iy -= stick.y;
  const l = Math.hypot(ix, iy);
  if (l > 1) { ix /= l; iy /= l; }
  return { x: ix, y: iy, jump: jumpQueued };
}

/* ---------------------------------------------------------------- HUD 동작 */
function toggleSound() {
  const on = !store.sound;
  store.setSound(on);
  setMuted(!on);
  ui.setSound(on);
  if (on) sfx.click();
}

function openShop() {
  function onChange(item, owned, equipped) {
    if (owned) {
      store.toggleEquip(item);
      applyAvatar();
      ui._syncLookStudio();
      sfx.click();
      ui.toast(equipped ? `${item.name} 해제` : `${item.name} 장착!`);
    } else if (store.buy(item)) {
      applyAvatar();
      ui._syncLookStudio();
      sfx.pop();
      ui.toast(`🛍️ ${item.name} 구매 완료! 캐릭터에게 바로 입혔어요.`, 2100);
    } else {
      sfx.bump();
      ui.toast('동전이 부족해요. 문제를 맞혀서 M$를 모아 보세요!', 1900);
    }
    ui.renderShop(onChange);
    updateHud();
  }
  ui.renderShop(onChange);
  ui.open('shop');
}

function openProfile() {
  ui.renderUsers();
  ui.refreshLook();
  ui.open('profile');
}

ui.onSwitchUser = (p) => {
  applyAvatar();
  loadCourse(p.courseKey || store.courseKey, { quiet: true });
  const id = Math.min(Math.max(1, store.lastStage || 1), store.maxUnlocked());
  gotoStage(id, { quiet: true });
  updateHud();
  sfx.warp();
  ui.toast(`👤 ${p.name} 님으로 바꿨어요. 이 사용자의 기록을 불러왔어요.`, 2200);
};

ui.onLookChange = () => {
  applyAvatar();
  ui._syncLookStudio();
};

document.querySelectorAll('[data-act]').forEach(btn => {
  btn.addEventListener('click', () => {
    const act = btn.getAttribute('data-act');
    unlockAudio();
    if (act !== 'sound') sfx.click();
    if (act === 'sound') return toggleSound();
    if (act === 'profile') return openProfile();
    if (act === 'course') return openCoursePicker();
    if (act === 'warp') {
      ui.courseLabel(course);
      ui.renderWarp(UNITS, stageId, (id) => {
        ui.close('warp');
        if (id === stageId) { ui.toast('이미 이 단원에 있어요!'); return; }
        gotoStage(id);
      });
      ui.open('warp');
    }
    if (act === 'shop') openShop();
    if (act === 'wrong') {
      ui.renderWrong(store.wrongFor(), PROBLEMS, startWrongRetry, course);
      ui.open('wrong');
    }
    if (act === 'practice') {
      ui.courseLabel(course);
      ui.renderPractice(UNITS, (unitId) => {
        ui.close('practice');
        startPractice(unitId);
      });
      ui.open('practice');
    }
    if (act === 'help') {
      ui.open('help');
      if (store.profile) {
        store.profile.helpSeen = true;
        store.save();
      }
    }
  });
});

/* ---------------------------------------------------------------- 사용자 설정 */
ui.el.nameInput.addEventListener('input', () => {
  store.rename(ui.el.nameInput.value);
  ui.hud();
  const active = ui.el.userList.querySelector('.user-card.active .u-name');
  if (active) active.textContent = store.profile.name;
});
ui.el.nameInput.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;
  e.preventDefault();
  ui.el.nameInput.blur();
  sfx.pop();
  ui.toast(`✏️ 이름을 ${josa(store.profile.name, '으로', '로')} 바꿨어요!`, 1900);
});

ui.el.addUserBtn.addEventListener('click', () => {
  sfx.click();
  ui.openSetup('new');
});

ui.el.deleteUserBtn.addEventListener('click', () => {
  const p = store.profile;
  if (!p) return;
  if (store.profiles.length <= 1) {
    ui.toast('사용자가 하나뿐이면 삭제할 수 없어요.', 1900);
    return;
  }
  const ok = window.confirm(`'${p.name}' 사용자를 삭제할까요?\n이 사용자의 진행도·동전·오답노트가 모두 사라져요.`);
  if (!ok) { sfx.bump(); return; }
  store.removeProfile(p.id);
  applyAvatar();
  ui.renderUsers();
  ui.refreshLook();
  loadCourse(store.courseKey, { quiet: true });
  gotoStage(Math.min(Math.max(1, store.lastStage || 1), store.maxUnlocked()), { quiet: true });
  updateHud();
  sfx.bump();
  ui.toast(`'${p.name}' 사용자를 삭제했어요.`, 2000);
});

ui.el.setupStart.addEventListener('click', () => {
  const name = ui.setupNameValue();
  const look = { ...ui.setupLook };
  const isFirst = !store.hasProfile;
  const courseKey = ui.setupCourseKey();
  store.createProfile({ name, look, courseKey });
  document.body.classList.remove('no-profile');
  ui.close('setup');
  ui.close('profile');
  applyAvatar();
  loadCourse(courseKey, { unit: 1, quiet: true });
  updateHud();
  sfx.pop();
  if (isFirst) {
    ui.toast(`🧱 ${josa(name, '이', '가')} 로블록스 수학 오비에 온 걸 환영해! (${course.title})`, 2600);
    setTimeout(() => {
      if (!ui.isOpen('quiz')) {
        ui.toast('🚪 반짝이는 <b>수학 문</b>에 닿아 문제를 풀고, 3개를 통과하면 다음 단원이 열려요!', 4600);
      }
    }, 2800);
  } else {
    ui.toast(`👤 새 사용자 ${josa(name, '을', '를')} 만들었어요!`, 2300);
  }
});

document.getElementById('setupCancel').addEventListener('click', () => {
  const wasNew = ui.setupMode === 'new';
  ui.closeSetup();
  sfx.click();
  if (wasNew) openProfile();
});

ui.el.setupName.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { e.preventDefault(); ui.el.setupStart.click(); }
});

document.getElementById('resetBtn').addEventListener('click', () => {
  const name = store.profile ? store.profile.name : '';
  const ok = window.confirm(`'${name}' 사용자의 기록을 처음으로 되돌릴까요?\n동전, 단원 진행도, 오답노트가 모두 지워져요. (캐릭터와 이름은 그대로예요)`);
  if (!ok) return;
  store.resetProgress();
  applyAvatar();
  ui.close('help');
  loadCourse(course.key, { unit: 1, quiet: true });
  gotoStage(1, { quiet: true });
  updateHud();
  ui.toast('기록을 초기화했어요. 다시 힘차게 시작해요!', 2100);
});

/* ---------------------------------------------------------------- 퀴즈 */
function pickProblem(unitId, exclude = []) {
  const list = BY_UNIT[unitId];
  const st = stageState(unitId);
  let pool = list.filter(p => !st.solved.includes(p.id) && !exclude.includes(p.id));
  if (!pool.length) pool = list.filter(p => !exclude.includes(p.id));
  if (!pool.length) pool = list;
  return pool[Math.floor(Math.random() * pool.length)];
}

function showQuiz() {
  const q = activeQuiz;
  if (!q) return;
  const p = q.problem;
  q.answered = false;
  const countLabel = q.pids && q.pids.length > 1
    ? `문제 ${q.i + 1} / ${q.pids.length}`
    : (q.mode === 'gate' ? '수학 문' : '문제');
  ui.quizShow(p, { unitLabel: `${p.unit}단원`, countLabel });
}

function startGateQuiz(gate) {
  const p = pickProblem(stageId);
  activeQuiz = { mode: 'gate', gate, problem: p, pids: [p.id], i: 0, tries: 0, answered: false };
  sfx.gate();
  paused = true;
  showQuiz();
}

function startPortalQuiz(stage) {
  const opened = stage.gates.filter(g => !g.cleared);
  if (!opened.length) {
    ui.toast('🎉 이 단원은 이미 클리어했어요! 상점에서 꾸며 보세요.', 2100);
    return;
  }
  const picked = [];
  opened.forEach(() => {
    const p = pickProblem(stageId, picked);
    picked.push(p.id);
  });
  activeQuiz = { mode: 'portal', stage, pids: picked, i: 0, tries: 0, answered: false, gatesToOpen: opened.slice() };
  activeQuiz.problem = PROBLEM_BY_ID[picked[0]];
  sfx.gate();
  paused = true;
  showQuiz();
}

function startPractice(unitId) {
  const list = BY_UNIT[unitId];
  const st = stageState(unitId);
  const unsolved = list.filter(p => !st.solved.includes(p.id));
  const pool = (unsolved.length >= 4 ? unsolved : list).slice();
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const pids = pool.slice(0, 4).map(p => p.id);
  activeQuiz = { mode: 'practice', unitId, pids, i: 0, tries: 0, answered: false, problem: PROBLEM_BY_ID[pids[0]] };
  paused = true;
  showQuiz();
}

function startWrongRetry() {
  const wrong = store.wrongFor();
  if (!wrong.length) return;
  const open = wrong.filter(w => !w.fixed);
  const pids = (open.length ? open : wrong).slice(-6).map(w => w.pid).filter(id => PROBLEM_BY_ID[id]);
  if (!pids.length) { ui.toast('이 학년·학기에서 다시 풀 문제를 찾지 못했어요.', 1900); return; }
  ui.close('wrong');
  activeQuiz = { mode: 'practice', unitId: null, pids, i: 0, tries: 0, answered: false, problem: PROBLEM_BY_ID[pids[0]] };
  paused = true;
  showQuiz();
}

function markGateCleared(gate) {
  const stage = currentStage();
  world.setGateCleared(stage, gate.idx);
  gate.cleared = true;
  store.markGate(stageId, gate.idx);
  updateHud();
}

function answer(choiceIdx) {
  const q = activeQuiz;
  if (!q || q.answered) return;
  const p = q.problem;
  const ok = choiceIdx === p.answer;
  q.answered = true;
  ui.quizMark(choiceIdx, p.answer);

  if (ok) {
    sfx.correct();
    const firstTry = q.tries === 0;
    const coins = firstTry ? 15 : 6;
    const xp = firstTry ? 12 : 5;
    store.markSolved(p.unit, p.id);
    store.solveWrong(p.id);
    gain(coins, xp);
    if (q.mode === 'gate' && q.gate) markGateCleared(q.gate);
    if (q.mode === 'portal' && q.gatesToOpen && q.gatesToOpen[q.i]) markGateCleared(q.gatesToOpen[q.i]);

    let progress = '';
    if (q.mode === 'gate' || q.mode === 'portal') {
      const done = Object.keys(stageState().gates).length;
      progress = done >= 3
        ? '<div class="q-progress done">🎉 수학 문 3 / 3 완료! 단원 클리어!</div>'
        : `<div class="q-progress">🚪 수학 문 ${done} / 3 통과 — ${3 - done}개 더 통과하면 ${stageId}단원 클리어!</div>`;
    }
    ui.quizFeedback(
      `<div class="big-ans">✅ 정답! ${firstTry ? `M$ ${coins} · XP ${xp}` : `다시 풀어서 성공! M$ ${coins}`}</div>${progress}${p.explain}`,
      true
    );
    if (q.mode === 'gate') {
      ui.quizButtons({ next: '계속하기' });
      setTimeout(checkStageClear, 480);
    } else if (q.mode === 'portal') {
      const more = q.i + 1 < q.pids.length;
      ui.quizButtons({ next: more ? '다음 문제 →' : '계속하기' });
      setTimeout(checkStageClear, 480);
    } else {
      const last = q.i + 1 >= q.pids.length;
      ui.quizButtons({ next: last ? '끝내기' : '다음 문제 →' });
    }
  } else {
    sfx.wrong();
    store.addWrong(p, strip(p.choices[choiceIdx]));
    ui.quizFeedback(
      `<div class="big-ans">💡 아쉬워요! 정답은 <b>${p.choices[p.answer]}</b></div>${p.explain}`,
      false
    );
    ui.quizButtons({ retry: true, next: (q.mode === 'gate' || q.mode === 'portal') ? '나중에 풀기' : '넘어가기' });
  }
}

ui.el.quizChoices.addEventListener('click', (e) => {
  const btn = e.target.closest('.choice');
  if (!btn || btn.disabled) return;
  answer(Number(btn.getAttribute('data-i')));
});

ui.el.quizRetry.addEventListener('click', () => {
  if (!activeQuiz) return;
  activeQuiz.tries += 1;
  activeQuiz.answered = false;
  showQuiz();
});

ui.el.quizNext.addEventListener('click', () => {
  const q = activeQuiz;
  if (!q) return;
  if (q.mode === 'portal' && q.i + 1 < q.pids.length) {
    q.i += 1;
    q.tries = 0;
    q.answered = false;
    q.problem = PROBLEM_BY_ID[q.pids[q.i]];
    showQuiz();
    return;
  }
  if (q.mode === 'gate' || q.mode === 'portal') {
    closeQuiz();
    return;
  }
  if (q.i + 1 >= q.pids.length) {
    closeQuiz();
    ui.toast('👏 연습 끝! 정말 잘했어요.', 2000);
    return;
  }
  q.i += 1;
  q.tries = 0;
  q.answered = false;
  q.problem = PROBLEM_BY_ID[q.pids[q.i]];
  showQuiz();
});

function closeQuiz() {
  ui.close('quiz');
  activeQuiz = null;
  paused = false;
}

ui.onClose = (name) => {
  if (name === 'quiz') {
    activeQuiz = null;
    paused = false;
  }
};

/* ---------------------------------------------------------------- 단원 클리어 */
let pendingNextCourse = null;

function checkStageClear() {
  const st = stageState();
  if (!st || st.cleared) return;
  if (Object.keys(st.gates).length < 3) return;
  st.cleared = true;
  store.addCoins(200);
  store.addXp(80);
  store.save();
  updateHud();
  sfx.clear();
  const isLast = stageId === UNITS.length;
  const nextId = isLast ? null : stageId + 1;
  const upNext = isLast ? nextCourseKey(course.key) : null;
  pendingNextCourse = upNext;
  ui.celebrate({
    kicker: isLast ? 'GRAND CLEAR!' : 'STAGE CLEAR!',
    title: isLast ? `${course.title} 수학 완주!` : `${stageId}단원 클리어!`,
    emoji: isLast ? '🏆' : '🎉',
    stats: [
      { text: '+M$ 200', tone: 'gold' },
      { text: '+XP 80', tone: 'green' },
      { text: '수학 문 3 / 3' },
      { text: `푼 문제 ${st.solved.length}개` },
    ],
    unlock: isLast
      ? (upNext
        ? `${COURSE_BY_KEY[upNext].title}도 이어서 도전해 볼까요?`
        : '초등 1~6학년 모든 과정을 클리어했어요! 이제 넌 수학 박사! 🎓')
      : `${nextId}단원 · ${UNITS[nextId - 1].name}이 열렸어요!`,
    nextLabel: isLast
      ? (upNext ? `📚 ${COURSE_BY_KEY[upNext].label} 시작하기 →` : '이 과정 처음부터 보기')
      : '다음 단원으로! →',
    auto: nextId ? 8 : 0,
  });
  closeQuiz();
  if (nextId) beginAutoAdvance(nextId);
  store.setLastStage(stageId);
}

function beginAutoAdvance(nextId) {
  clearInterval(autoTimer);
  autoTimer = null;
  if (!nextId) return;
  let left = 8;
  autoTimer = setInterval(() => {
    left -= 1;
    if (left <= 0) {
      clearInterval(autoTimer);
      autoTimer = null;
      advanceTo(nextId);
    } else {
      ui.el.autoNote.textContent = `${left}초 뒤 자동으로 이동해요`;
    }
  }, 1000);
}

function advanceTo(nextId) {
  clearInterval(autoTimer);
  autoTimer = null;
  ui.hideCelebrate();
  if (nextId == null) return;
  const last = stageId === UNITS.length;
  gotoStage(last ? 1 : Math.min(UNITS.length, nextId));
}

ui.el.clearNext.addEventListener('click', () => {
  sfx.click();
  if (pendingNextCourse) {
    const key = pendingNextCourse;
    pendingNextCourse = null;
    clearInterval(autoTimer);
    autoTimer = null;
    ui.hideCelebrate();
    loadCourse(key, { unit: 1 });
    return;
  }
  const isLast = stageId === UNITS.length;
  advanceTo(isLast ? 1 : Math.min(UNITS.length, stageId + 1));
});
ui.el.clearStay.addEventListener('click', () => {
  clearInterval(autoTimer);
  autoTimer = null;
  pendingNextCourse = null;
  ui.hideCelebrate();
  sfx.click();
});

/* ---------------------------------------------------------------- 상호작용 */
let coinFx = 0;

function checkInteractions(dt) {
  const st = currentStage();
  const p = player.position;
  nearCooldown = Math.max(0, nearCooldown - dt);

  for (const c of st.coins) {
    if (c.taken) continue;
    const dx = p.x - c.sprite.position.x, dz = p.z - c.sprite.position.z;
    const dy = (p.y + 1.2) - c.sprite.position.y;
    if (dx * dx + dz * dz < 2.8 && Math.abs(dy) < 2.8) {
      world.collectCoin(c);
      store.addCoins(2);
      coinFx = 0.35;
      sfx.coin();
      updateHud();
    }
  }

  for (const cp of st.checkpoints) {
    if (cp.active) continue;
    const dx = p.x - cp.pos.x, dz = p.z - cp.pos.z;
    if (dx * dx + dz * dz < 7.6 && Math.abs(p.y - cp.pos.y) < 3.4) {
      world.setCheckpointActive(st, cp.idx);
      player.setSpawn(new THREE.Vector3(cp.pos.x, cp.pos.y + 0.05, cp.pos.z));
      sfx.gate();
      ui.toast('🚩 체크포인트 저장!', 1200);
    }
  }

  for (const jp of st.jumpPads) {
    jp.cooldown = Math.max(0, jp.cooldown - dt);
    if (jp.cooldown > 0) continue;
    const dx = p.x - jp.pos.x, dz = p.z - jp.pos.z;
    if (dx * dx + dz * dz < 3.4 && Math.abs(p.y - jp.pos.y) < 2.0) {
      player.boost(34);
      jp.cooldown = 0.8;
      sfx.jump();
      sfx.gate();
    }
  }

  if (!paused && nearCooldown === 0 && !anySheetOpen()) {
    for (const g of st.gates) {
      g.cooldown = Math.max(0, (g.cooldown || 0) - dt);
      if (g.cleared || g.cooldown > 0) continue;
      const dx = p.x - g.pos.x, dz = p.z - g.pos.z;
      if (dx * dx + dz * dz < 8.0 && Math.abs(p.y + 1.2 - g.pos.y) < 4.4) {
        g.cooldown = 2.5;
        nearCooldown = 1.2;
        startGateQuiz(g);
        return;
      }
    }
    if (st.portal) {
      st.portal.cooldown = Math.max(0, (st.portal.cooldown || 0) - dt);
      const dx = p.x - st.portal.pos.x, dz = p.z - st.portal.pos.z;
      if (st.portal.cooldown === 0 && dx * dx + dz * dz < 10 && Math.abs(p.y + 1.2 - st.portal.pos.y) < 5.2) {
        st.portal.cooldown = 4;
        nearCooldown = 1.2;
        if (stageState().cleared) {
          ui.toast('🎉 이 단원은 클리어! 🗺️ 이동에서 다음 단원으로 가 볼까요?', 2300);
        } else {
          ui.toast('✨ 마지막 관문! 남은 수학 문 문제를 풀어요.', 1900);
          startPortalQuiz(st);
        }
      }
    }
  }

  if (p.y < -26) {
    ui.flash();
    player.respawn();
    sfx.bump();
    ui.toast('괜찮아! 마지막 체크포인트로 돌아왔어요', 1500);
  }
}

/* ---------------------------------------------------------------- 카메라 & 루프 */
const camTarget = new THREE.Vector3();
const camWant = new THREE.Vector3();

function updateCamera(dt) {
  camTarget.set(player.position.x, player.position.y + 1.4, player.position.z);
  camWant.set(
    camTarget.x + Math.sin(camYaw) * Math.cos(camPitch) * camDist,
    camTarget.y + Math.sin(camPitch) * camDist,
    camTarget.z + Math.cos(camYaw) * Math.cos(camPitch) * camDist
  );
  const k = 1 - Math.exp(-dt * 9);
  camera.position.lerp(camWant, k);
  if (camera.position.y < player.position.y + 1.2) camera.position.y = player.position.y + 1.2;
  camera.lookAt(camTarget);
}

function updateShadow() {
  let top = -Infinity;
  for (const pl of currentStage().platforms) {
    const b = pl.box;
    if (player.position.x > b.minX - 0.4 && player.position.x < b.maxX + 0.4 &&
        player.position.z > b.minZ - 0.4 && player.position.z < b.maxZ + 0.4) {
      if (b.maxY <= player.position.y + 0.25 && b.maxY > top) top = b.maxY;
    }
  }
  if (top > -Infinity) {
    shadow.visible = true;
    shadow.position.set(player.position.x, top + 0.04, player.position.z);
    const h = Math.max(0, player.position.y - top);
    const s = Math.max(0.45, 1 - h * 0.04);
    shadow.scale.set(s, s, s);
    shadow.material.opacity = Math.max(0.06, 0.26 - h * 0.012);
  } else {
    shadow.visible = false;
  }
}

const clock = new THREE.Clock();
let time = 0;

function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(clock.getDelta(), 0.05);
  time += dt;

  if (!paused && !anySheetOpen()) {
    const input = getInput();
    const landed = player.update(dt, input, camYaw, allPlatforms, () => sfx.jump());
    if (landed) sfx.land();
    checkInteractions(dt);
  } else {
    jumpQueued = false;
  }

  if (avatar) {
    avatar.group.position.copy(player.position);
    avatar.group.rotation.y = player.facing;
    avatar.update(dt, { speed: player.speed, grounded: player.grounded, vy: player.vy, time });
  }

  world.update(time, dt);
  updateCamera(dt);
  updateShadow();

  if (hintTimer > 0) {
    hintTimer -= dt;
    if (hintTimer <= 0) ui.el.hint.classList.add('gone');
  }
  if (coinFx > 0) coinFx = Math.max(0, coinFx - dt);

  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

/* ---------------------------------------------------------------- 시작 */
function startGame() {
  applyAvatar();
  ui.setSound(store.sound);
  setMuted(!store.sound);
  const id = Math.min(Math.max(1, store.lastStage || 1), store.maxUnlocked());
  gotoStage(id, { quiet: true });
  updateHud();
  camera.position.set(
    player.position.x + Math.sin(camYaw) * Math.cos(camPitch) * camDist,
    player.position.y + 1.4 + Math.sin(camPitch) * camDist,
    player.position.z + Math.cos(camYaw) * Math.cos(camPitch) * camDist
  );
  camera.lookAt(player.position.x, player.position.y + 1.4, player.position.z);
  renderer.render(scene, camera);
  ui.bootDone();
  if (!store.profile.helpSeen) {
    ui.toast(`🧱 ${store.profile.name} 님, 수학 오비에 온 걸 환영해!`, 2400);
    setTimeout(() => {
      if (!anySheetOpen()) ui.toast('🚪 반짝이는 <b>수학 문</b>에 닿으면 문제가 나와요. 3개를 통과하면 단원 클리어!', 4600);
    }, 2600);
  }
  clock.getDelta();
  frame();
}

function boot() {
  document.body.classList.toggle('no-profile', !store.hasProfile);
  applyAvatar();
  ui.hud();
  ui.setSound(store.sound);
  setMuted(!store.sound);
  if (!store.hasProfile) {
    gotoStage(1, { quiet: true });
    renderer.render(scene, camera);
    ui.bootDone();
    ui.openSetup('first');
    frame();
  } else {
    startGame();
  }
}

/* ---------------------------------------------------------------- 점검용 (콘솔) */
window.__obby = {
  get stageId() { return stageId; },
  get ready() { return !!avatar && !!store.profile; },
  get world() { return world; },
  get UNITS() { return UNITS; },
  get PROBLEMS() { return PROBLEMS; },
  get course() { return course; },
  player, store, ui, COURSES,
  setCourse: (key, opts) => loadCourse(key, opts || {}),
  courseRows: () => COURSES.map(meta => ({ key: meta.key, label: meta.label, title: meta.title, progress: store.courseProgress(meta.key) })),
  warp: (id) => gotoStage(id),
  openCoursePicker,
  verify: async () => {
    const { verifyCourses } = await import('./verify.js?v=23');
    const courses = COURSES.map(meta => getCourse(meta.key));
    return verifyCourses(courses);
  },
  allCourses: () => COURSES.map(meta => getCourse(meta.key)),
  openGate: (i = 0) => startGateQuiz(currentStage().gates[i]),
  openPortal: () => startPortalQuiz(currentStage()),
  openProblem: (pid) => {
    const p = PROBLEM_BY_ID[pid];
    if (!p) return null;
    activeQuiz = { mode: 'practice', unitId: p.unit, pids: [pid], i: 0, tries: 0, answered: false, problem: p };
    paused = true;
    showQuiz();
    return p.id;
  },
  quizDom: () => ({
    tag: document.getElementById('quizTag').textContent,
    text: document.getElementById('quizText').textContent.slice(0, 40),
    choices: document.querySelectorAll('#quizChoices .choice').length,
    figure: document.querySelectorAll('#quizFigure svg').length,
    emptyChoice: [...document.querySelectorAll('#quizChoices .choice')].some(b => !b.textContent.trim()),
  }),
  answer: (i) => answer(i),
  quiz: () => activeQuiz,
  paused: () => paused,
  keys,
  cam: () => ({ yaw: camYaw, pitch: camPitch }),
  positions: () => world.stages.map(s => ({ id: s.id, start: s.start.toArray(), end: s.end.toArray() })),
  gaps: () => world.stages.map(s => {
    const pts = [{ x: s.start.x, y: s.start.y, z: s.start.z }];
    s.platforms.forEach(p => pts.push({ x: p.mesh.position.x, y: p.box.maxY, z: p.mesh.position.z }));
    let maxD = 0, maxUp = 0, worst = null;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      const d = Math.hypot(b.x - a.x, b.z - a.z);
      if (d > maxD) { maxD = d; worst = [i, +d.toFixed(2)]; }
      maxUp = Math.max(maxUp, b.y - a.y);
    }
    return { id: s.id, maxCenterGap: +maxD.toFixed(2), worst, maxUp: +maxUp.toFixed(2) };
  }),
  look: (patch) => {
    store.setLook(patch);
    applyAvatar();
    ui.refreshLook();
    ui.hud();
    return store.profile.look;
  },
  rename: (name) => { store.rename(name); ui.hud(); return store.profile.name; },
  switchUser: (id) => {
    store.switchTo(id);
    applyAvatar();
    loadCourse(store.courseKey, { quiet: true });
    gotoStage(Math.min(Math.max(1, store.lastStage || 1), store.maxUnlocked()), { quiet: true });
    updateHud();
    ui.renderUsers();
    ui.refreshLook();
    return store.profile.name;
  },
  addUser: (name, courseKey) => {
    const p = store.createProfile({ name, look: defaultLook('male'), courseKey: courseKey || '1-1' });
    applyAvatar();
    loadCourse(p.courseKey, { unit: 1, quiet: true });
    updateHud();
    ui.renderUsers();
    ui.refreshLook();
    return p.id;
  },
  selftest: () => {
    const st = currentStage();
    const start = st.start.clone();
    const savedPos = player.position.clone();
    const savedSpawn = player.spawn.clone();
    const savedFacing = player.facing;
    player.teleport(start);
    for (let i = 0; i < 60; i++) player.update(1 / 60, { x: 0, y: 1, jump: false }, 0, st.platforms, null);
    const forward = start.z - player.position.z;
    player.teleport(start);
    player.update(1 / 60, { x: 0, y: 0, jump: true }, 0, st.platforms, null);
    let maxY = 0;
    for (let i = 0; i < 90; i++) {
      player.update(1 / 60, { x: 0, y: 0, jump: false }, 0, st.platforms, null);
      maxY = Math.max(maxY, player.position.y - start.y);
    }
    player.teleport(savedPos);
    player.setSpawn(savedSpawn);
    player.setFacing(savedFacing);
    return { forward: +forward.toFixed(2), jumpHeight: +maxY.toFixed(2), speed: 11.2, jump: 17.4, gravity: 56 };
  },
  avatarInfo: () => {
    if (!avatar) return null;
    return { look: store.profile.look, equip: avatar.parts ? 'ok' : null, visible: avatar.group.visible,
      y: avatar.group.position.y, scale: avatar.group.scale.x };
  },
};

boot();
