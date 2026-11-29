// 교육과정 — 초등학교 1~6학년 1·2학기(12개 과정)의 학년·학기 정보
// 단원 이름과 문제는 problems/index.js 에서 합쳐 집니다.

export const COURSES = [
  { key: '1-1', grade: 1, semester: 1, label: '초1-1', title: '1학년 1학기', emoji: '1️⃣', color: '#ff8a3d' },
  { key: '1-2', grade: 1, semester: 2, label: '초1-2', title: '1학년 2학기', emoji: '1️⃣', color: '#f59e0b' },
  { key: '2-1', grade: 2, semester: 1, label: '초2-1', title: '2학년 1학기', emoji: '2️⃣', color: '#38bdf8' },
  { key: '2-2', grade: 2, semester: 2, label: '초2-2', title: '2학년 2학기', emoji: '2️⃣', color: '#0ea5e9' },
  { key: '3-1', grade: 3, semester: 1, label: '초3-1', title: '3학년 1학기', emoji: '3️⃣', color: '#34d399' },
  { key: '3-2', grade: 3, semester: 2, label: '초3-2', title: '3학년 2학기', emoji: '3️⃣', color: '#10b981' },
  { key: '4-1', grade: 4, semester: 1, label: '초4-1', title: '4학년 1학기', emoji: '4️⃣', color: '#a78bfa' },
  { key: '4-2', grade: 4, semester: 2, label: '초4-2', title: '4학년 2학기', emoji: '4️⃣', color: '#8b5cf6' },
  { key: '5-1', grade: 5, semester: 1, label: '초5-1', title: '5학년 1학기', emoji: '5️⃣', color: '#f472b6' },
  { key: '5-2', grade: 5, semester: 2, label: '초5-2', title: '5학년 2학기', emoji: '5️⃣', color: '#ec4899' },
  { key: '6-1', grade: 6, semester: 1, label: '초6-1', title: '6학년 1학기', emoji: '6️⃣', color: '#fbbf24' },
  { key: '6-2', grade: 6, semester: 2, label: '초6-2', title: '6학년 2학기', emoji: '6️⃣', color: '#f97316' },
];

export const COURSE_KEYS = COURSES.map(c => c.key);
export const COURSE_BY_KEY = Object.fromEntries(COURSES.map(c => [c.key, c]));
export const DEFAULT_COURSE = '1-1';

export const courseIndex = (key) => COURSE_KEYS.indexOf(key);
export const nextCourseKey = (key) => {
  const i = courseIndex(key);
  return i >= 0 && i + 1 < COURSE_KEYS.length ? COURSE_KEYS[i + 1] : null;
};

// 학년별 색 (학년·학기 고르기 화면에서 사용)
export const GRADE_COLORS = ['#ff8a3d', '#38bdf8', '#34d399', '#a78bfa', '#f472b6', '#fbbf24'];
