// 12개 과정(초1-1 ~ 초6-2)을 하나로 묶어 주는 곳
import { COURSES, COURSE_BY_KEY, DEFAULT_COURSE, nextCourseKey } from '../curriculum.js';
import { buildCourse } from './bank.js';
import { C11, C12 } from './lower1.js';
import { C21, C22 } from './lower2.js';
import { C31, C32 } from './lower3.js';
import { C41 } from './grade4.js';
import { C42 } from './grade42.js';
import { C51, C52 } from './upper5.js';
import { C61, C62 } from './upper6.js';

const DEFS = [C11, C12, C21, C22, C31, C32, C41, C42, C51, C52, C61, C62];

export const COURSE_DATA = {};
DEFS.forEach(def => { COURSE_DATA[def.key] = buildCourse(def); });

/** 학년·학기 정보 + 단원 + 문제를 한 번에 */
export function getCourse(key) {
  const meta = COURSE_BY_KEY[key] || COURSE_BY_KEY[DEFAULT_COURSE];
  const data = COURSE_DATA[meta.key];
  return { ...meta, units: data.units, problems: data.problems };
}

export function courseUnits(key) {
  return getCourse(key).units;
}

export function courseProblems(key) {
  return getCourse(key).problems;
}

export function problemsById(key) {
  return Object.fromEntries(courseProblems(key).map(p => [p.id, p]));
}

export function problemsByUnit(key) {
  const units = courseUnits(key);
  const out = {};
  units.forEach(u => { out[u.id] = []; });
  courseProblems(key).forEach(p => { (out[p.unit] = out[p.unit] || []).push(p); });
  return out;
}

/** 모든 과정·모든 문제(점검용) */
export function allCourses() {
  return COURSES.map(c => getCourse(c.key));
}

export { COURSES, COURSE_BY_KEY, DEFAULT_COURSE, nextCourseKey };
