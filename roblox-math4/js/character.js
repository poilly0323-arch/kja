// 로블록스 스타일 블록 캐릭터 — 남자/여자 체형, 머리·얼굴·옷·액세서리, 걷기 애니메이션
// 그리고 모달 안에서 돌려 볼 수 있는 3D 미리보기(CharacterStudio).
import * as THREE from './vendor/three.module.js?v=20';

const SKIN_LIGHT = '#ffe3c6';
const OUTLINE = '#1b2333';

/* ---------------------------------------------------------------- 얼굴 텍스처 */
function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.lineTo(x + w - r, y);
  g.quadraticCurveTo(x + w, y, x + w, y + r);
  g.lineTo(x + w, y + h - r);
  g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  g.lineTo(x + r, y + h);
  g.quadraticCurveTo(x, y + h, x, y + h - r);
  g.lineTo(x, y + r);
  g.quadraticCurveTo(x, y, x + r, y);
  g.closePath();
}

function faceTexture(face, gender) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 128, 128);
  g.strokeStyle = OUTLINE;
  g.fillStyle = OUTLINE;
  g.lineCap = 'round';
  g.lineJoin = 'round';

  const lash = gender === 'female';
  const eye = (cx, cy, rx, ry, open = true) => {
    if (open) {
      g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffffff';
      g.beginPath(); g.ellipse(cx - rx * 0.28, cy - ry * 0.34, rx * 0.3, ry * 0.3, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = OUTLINE;
    } else {
      g.lineWidth = 6;
      g.beginPath(); g.moveTo(cx - rx, cy); g.quadraticCurveTo(cx, cy - ry * 1.6, cx + rx, cy); g.stroke();
    }
    if (lash) {
      g.lineWidth = 3.4;
      g.beginPath(); g.moveTo(cx - rx - 3, cy - ry * 0.85); g.lineTo(cx - rx - 9, cy - ry * 1.55); g.stroke();
      g.beginPath(); g.moveTo(cx + rx + 3, cy - ry * 0.85); g.lineTo(cx + rx + 9, cy - ry * 1.55); g.stroke();
    }
  };
  const brow = (cx, cy, tilt = 0) => {
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(cx - 11, cy + tilt * 4);
    g.lineTo(cx + 11, cy - tilt * 4);
    g.stroke();
  };
  const mouthSmile = (w = 20, y = 84, bend = 13) => {
    g.lineWidth = 6;
    g.beginPath(); g.moveTo(64 - w, y); g.quadraticCurveTo(64, y + bend, 64 + w, y); g.stroke();
  };

  if (face === 'happy') {
    eye(42, 54, 12, 8, false);
    eye(86, 54, 12, 8, false);
    g.beginPath(); g.moveTo(46, 80); g.quadraticCurveTo(64, 104, 82, 80); g.closePath(); g.fill();
    g.fillStyle = '#f472b6';
    g.beginPath(); g.ellipse(64, 89, 11, 6, 0, 0, Math.PI * 2); g.fill();
  } else if (face === 'wink') {
    eye(42, 54, 11, 13, true);
    eye(86, 54, 11, 10, false);
    mouthSmile(17, 86, 11);
    g.fillStyle = 'rgba(244,114,182,0.55)';
    g.beginPath(); g.arc(30, 74, 9, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(98, 74, 9, 0, Math.PI * 2); g.fill();
  } else if (face === 'cool') {
    g.fillRect(28, 50, 30, 6);
    g.fillRect(70, 50, 30, 6);
    g.beginPath(); g.ellipse(42, 62, 10, 7, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(86, 62, 10, 7, 0, 0, Math.PI * 2); g.fill();
    g.lineWidth = 5.5;
    g.beginPath(); g.moveTo(50, 88); g.lineTo(80, 84); g.stroke();
  } else if (face === 'surprise') {
    g.lineWidth = 5;
    brow(42, 38, -1); brow(86, 38, 1);
    eye(42, 58, 14, 15, true);
    eye(86, 58, 14, 15, true);
    g.beginPath(); g.ellipse(64, 92, 9, 12, 0, 0, Math.PI * 2); g.fill();
  } else if (face === 'shy') {
    eye(42, 56, 12, 7, false);
    eye(86, 56, 12, 7, false);
    mouthSmile(13, 86, 8);
    g.fillStyle = 'rgba(244,114,182,0.5)';
    g.beginPath(); g.arc(28, 72, 10, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(100, 72, 10, 0, Math.PI * 2); g.fill();
  } else {
    eye(42, 54, 11, 13, true);
    eye(86, 54, 11, 13, true);
    brow(42, 36, -0.25); brow(86, 36, 0.25);
    mouthSmile(20, 84, 13);
  }

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/* ---------------------------------------------------------------- 무늬 텍스처 */
function patternTexture(pattern, color) {
  if (pattern === 'plain') return null;
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 128, 128);
  const col = color || '#ffffff';
  g.fillStyle = col;
  g.strokeStyle = col;

  if (pattern === 'stripes') {
    for (let i = 0; i < 4; i++) g.fillRect(0, 16 + i * 28, 128, 10);
  } else if (pattern === 'heart') {
    g.beginPath();
    g.moveTo(64, 104);
    g.bezierCurveTo(12, 68, 26, 22, 64, 46);
    g.bezierCurveTo(102, 22, 116, 68, 64, 104);
    g.closePath();
    g.fill();
  } else if (pattern === 'star') {
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 46 : 20;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const x = 64 + Math.cos(a) * r, y = 66 + Math.sin(a) * r;
      if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.closePath();
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/* ---------------------------------------------------------------- 재질 도우미 */
const mat = (color, opts = {}) => new THREE.MeshLambertMaterial({ color, ...opts });
const box = (w, h, d, material) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);

function disposeTree(root) {
  root.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) {
      const list = Array.isArray(o.material) ? o.material : [o.material];
      list.forEach(m => {
        if (m.map) m.map.dispose();
        m.dispose();
      });
    }
  });
}

/* ---------------------------------------------------------------- 머리 스타일 */
function buildHair(style, m, head) {
  const group = new THREE.Group();
  const sway = [];
  const hw = head.w / 2, hh = head.h / 2, hd = head.d / 2;
  const cap = (w, h, d, y, z = 0) => {
    const mesh = box(w, h, d, m);
    mesh.position.set(0, y, z);
    group.add(mesh);
    return mesh;
  };
  const lock = (side, h = 0.5, w = 0.09, y = -0.05, z = hd * 0.32) => {
    const mesh = box(w, h, 0.26, m);
    mesh.position.set(side * (hw + 0.03), y, z);
    group.add(mesh);
    return mesh;
  };
  const backPanel = (w, h, y, z = -hd - 0.02) => {
    const mesh = box(w, h, 0.1, m);
    mesh.position.set(0, y, z);
    group.add(mesh);
    return mesh;
  };
  const fringe = (h = 0.16, w = head.w * 0.92, y = hh + 0.04) => {
    const mesh = box(w, h, 0.1, m);
    mesh.position.set(0, y, hd - 0.01);
    group.add(mesh);
    return mesh;
  };

  if (style === 'spiky') {
    cap(head.w + 0.04, 0.2, head.d + 0.04, hh - 0.02);
    fringe(0.14);
    lock(-1, 0.28, 0.08, hh - 0.22);
    lock(1, 0.28, 0.08, hh - 0.22);
    for (let i = 0; i < 7; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.44, 4), m);
      const a = (i / 7) * Math.PI * 2;
      spike.position.set(Math.cos(a) * hw * 0.62, hh + 0.2, Math.sin(a) * hd * 0.64);
      spike.rotation.z = Math.cos(a) * 0.4;
      spike.rotation.x = -Math.sin(a) * 0.4;
      group.add(spike);
    }
  } else if (style === 'flat') {
    cap(head.w + 0.05, 0.22, head.d + 0.05, hh - 0.01);
    fringe(0.2, head.w * 0.98, hh + 0.06);
    lock(-1, 0.4); lock(1, 0.4);
    backPanel(head.w * 0.92, 0.36, -0.06);
  } else if (style === 'buzz') {
    cap(head.w + 0.05, 0.16, head.d + 0.05, hh - 0.05);
    fringe(0.1, head.w * 0.9, hh - 0.02);
  } else if (style === 'cap') {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(hw + 0.08, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), m);
    dome.position.y = hh - 0.05;
    dome.scale.y = 0.78;
    group.add(dome);
    const brim = box(head.w + 0.4, 0.09, 0.56, m);
    brim.position.set(0, hh + 0.03, hd + 0.2);
    group.add(brim);
    const button = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), m);
    button.position.set(0, hh + 0.4, 0);
    group.add(button);
    lock(-1, 0.22, 0.1, hh - 0.2);
    lock(1, 0.22, 0.1, hh - 0.2);
  } else if (style === 'mohawk') {
    cap(head.w + 0.04, 0.12, head.d + 0.04, hh - 0.08);
    const fin = box(0.26, 0.62, head.d * 0.92, m);
    fin.position.set(0, hh + 0.3, -0.02);
    group.add(fin);
    const tip = box(0.2, 0.3, head.d * 0.5, m);
    tip.position.set(0, hh + 0.68, -0.08);
    group.add(tip);
  } else if (style === 'side') {
    cap(head.w + 0.05, 0.22, head.d + 0.05, hh - 0.02);
    const fr = box(head.w * 0.7, 0.16, 0.1, m);
    fr.position.set(-0.1, hh + 0.08, hd - 0.01);
    fr.rotation.z = 0.24;
    group.add(fr);
    lock(1, 0.4);
    backPanel(head.w * 0.9, 0.34, -0.08);
  } else if (style === 'ponytail') {
    cap(head.w + 0.05, 0.22, head.d + 0.05, hh - 0.01);
    fringe(0.17, head.w * 0.98, hh + 0.06);
    lock(-1, 0.56, 0.09, -0.06);
    lock(1, 0.56, 0.09, -0.06);
    backPanel(head.w * 0.94, 0.4, -0.04);
    const pivot = new THREE.Group();
    pivot.position.set(0, hh - 0.12, -hd - 0.04);
    const tie = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), m);
    pivot.add(tie);
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.19, 1.0, 9), m);
    tail.position.set(0, -0.56, -0.06);
    tail.rotation.x = -0.12;
    pivot.add(tail);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.14, 9, 7), m);
    tip.position.set(0, -1.06, -0.12);
    pivot.add(tip);
    group.add(pivot);
    sway.push({ obj: pivot, axis: 'x', base: 0, amp: 0.12 });
  } else if (style === 'bob') {
    cap(head.w + 0.05, 0.22, head.d + 0.05, hh - 0.01);
    fringe(0.19, head.w * 0.98, hh + 0.06);
    lock(-1, 0.78, 0.1, -0.12);
    lock(1, 0.78, 0.1, -0.12);
    backPanel(head.w * 0.97, 0.72, -0.14);
  } else if (style === 'twintails') {
    cap(head.w + 0.05, 0.22, head.d + 0.05, hh - 0.01);
    fringe(0.17, head.w * 0.98, hh + 0.06);
    lock(-1, 0.36, 0.09, -0.04);
    lock(1, 0.36, 0.09, -0.04);
    backPanel(head.w * 0.84, 0.28, -0.02);
    [-1, 1].forEach(s => {
      const pivot = new THREE.Group();
      pivot.position.set(s * (hw + 0.12), hh - 0.18, -0.02);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), m);
      pivot.add(ball);
      const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 1.0, 9), m);
      tail.position.set(s * 0.1, -0.58, 0);
      tail.rotation.z = s * 0.22;
      pivot.add(tail);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), m);
      tip.position.set(s * 0.21, -1.08, 0);
      pivot.add(tip);
      group.add(pivot);
      sway.push({ obj: pivot, axis: 'z', base: 0, amp: 0.1 });
    });
  } else if (style === 'long') {
    cap(head.w + 0.05, 0.22, head.d + 0.05, hh - 0.01);
    fringe(0.18, head.w * 0.98, hh + 0.06);
    lock(-1, 1.15, 0.1, -0.36);
    lock(1, 1.15, 0.1, -0.36);
    const back = backPanel(head.w * 0.97, 1.2, -0.4);
    sway.push({ obj: back, axis: 'x', base: 0, amp: 0.04 });
  } else if (style === 'buns') {
    cap(head.w + 0.05, 0.22, head.d + 0.05, hh - 0.01);
    fringe(0.17, head.w * 0.98, hh + 0.06);
    [-1, 1].forEach(s => {
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.29, 12, 10), m);
      bun.position.set(s * (hw - 0.02), hh + 0.26, -0.06);
      group.add(bun);
    });
  } else if (style === 'sport') {
    // ⚽ 스포츠 소년 — 짧은 머리 + 스포티한 머리띠
    cap(head.w + 0.05, 0.18, head.d + 0.05, hh - 0.04);
    fringe(0.12, head.w * 0.94, hh - 0.01);
    const bandMat = new THREE.MeshLambertMaterial({ color: '#22c55e' });
    const band = new THREE.Mesh(new THREE.CylinderGeometry(hw + 0.11, hw + 0.11, 0.14, 18, 1, true), bandMat);
    band.position.y = hh + 0.04;
    group.add(band);
    const bandTail = box(0.16, 0.44, 0.08, bandMat);
    bandTail.position.set(0, hh - 0.2, -hd - 0.06);
    group.add(bandTail);
  } else if (style === 'astro') {
    // 🚀 우주 탐험가 — 투명 우주 헬멧 + 안테나
    cap(head.w + 0.06, 0.2, head.d + 0.06, hh - 0.02);
    const glass = new THREE.Mesh(
      new THREE.SphereGeometry(hw + 0.22, 18, 14),
      new THREE.MeshLambertMaterial({ color: '#bfe3ff', transparent: true, opacity: 0.32, emissive: '#5aa9ff', emissiveIntensity: 0.3 })
    );
    glass.position.y = 0.02;
    group.add(glass);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(hw + 0.2, 0.07, 8, 22), new THREE.MeshLambertMaterial({ color: '#e2e8f0' }));
    ring.position.y = -hh * 0.66;
    ring.rotation.x = Math.PI / 2;
    group.add(ring);
    const antennaMat = new THREE.MeshLambertMaterial({ color: '#f59e0b' });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.4, 8), antennaMat);
    pole.position.set(hw * 0.6, hh + 0.38, 0);
    group.add(pole);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), antennaMat);
    bulb.position.set(hw * 0.6, hh + 0.6, 0);
    group.add(bulb);
  } else if (style === 'rock') {
    // 🎸 락스타 — 크게 넘긴 앞머리
    cap(head.w + 0.06, 0.24, head.d + 0.06, hh - 0.01);
    const wave = box(head.w * 0.95, 0.3, 0.16, m);
    wave.position.set(-0.06, hh + 0.2, hd - 0.02);
    wave.rotation.z = 0.3;
    group.add(wave);
    const wave2 = box(head.w * 0.6, 0.26, 0.14, m);
    wave2.position.set(0.2, hh + 0.34, hd - 0.06);
    wave2.rotation.z = -0.35;
    group.add(wave2);
    lock(-1, 0.72, 0.1, -0.1);
    lock(1, 0.72, 0.1, -0.1);
    backPanel(head.w * 0.94, 0.6, -0.18);
  } else if (style === 'ribbon') {
    // 🎀 리본 공주 — 큰 리본 + 긴 머리
    cap(head.w + 0.05, 0.22, head.d + 0.05, hh - 0.01);
    fringe(0.18, head.w * 0.98, hh + 0.06);
    lock(-1, 0.9, 0.1, -0.2);
    lock(1, 0.9, 0.1, -0.2);
    backPanel(head.w * 0.96, 0.9, -0.3);
    const bowMat = new THREE.MeshLambertMaterial({ color: '#f472b6' });
    [-0.26, 0.26].forEach(s => {
      const loop = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), bowMat);
      loop.scale.set(1.5, 1, 0.8);
      loop.position.set(s, hh + 0.2, -hd * 0.5);
      group.add(loop);
    });
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), bowMat);
    knot.position.set(0, hh + 0.2, -hd * 0.5);
    group.add(knot);
  } else if (style === 'magic') {
    // 🌟 마법 소녀 — 뾰족 모자 + 별
    cap(head.w + 0.05, 0.2, head.d + 0.05, hh - 0.02);
    fringe(0.17, head.w * 0.98, hh + 0.05);
    const hatMat = new THREE.MeshLambertMaterial({ color: '#a855f7' });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(hw + 0.34, hw + 0.34, 0.08, 20), hatMat);
    brim.position.y = hh + 0.16;
    group.add(brim);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(hw * 0.78, 0.9, 16), hatMat);
    cone.position.y = hh + 0.62;
    cone.rotation.z = 0.22;
    group.add(cone);
    const starMat = new THREE.MeshLambertMaterial({ color: '#fde047', emissive: '#6b4d00' });
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.13), starMat);
    star.position.set(hw * 0.6, hh + 0.92, 0.16);
    group.add(star);
    [-1, 1].forEach(s => {
      const strand = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 1.0, 9), m);
      strand.position.set(s * (hw + 0.02), -0.3, -0.06);
      group.add(strand);
    });
  } else if (style === 'street') {
    // 🎧 스트릿 걸 — 헤드폰 + 단발
    cap(head.w + 0.05, 0.22, head.d + 0.05, hh - 0.01);
    fringe(0.19, head.w * 0.98, hh + 0.06);
    lock(-1, 0.5, 0.1, -0.04);
    lock(1, 0.5, 0.1, -0.04);
    backPanel(head.w * 0.96, 0.42, -0.06);
    const hpMat = new THREE.MeshLambertMaterial({ color: '#0ea5e9' });
    const arch = new THREE.Mesh(new THREE.TorusGeometry(hw + 0.12, 0.055, 8, 20, Math.PI), hpMat);
    arch.position.y = -hh * 0.15;
    group.add(arch);
    [-1, 1].forEach(s => {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.16, 14), hpMat);
      cup.position.set(s * (hw + 0.14), 0, 0);
      cup.rotation.z = Math.PI / 2;
      group.add(cup);
    });
  } else if (style === 'wavy') {
    cap(head.w + 0.05, 0.22, head.d + 0.05, hh - 0.01);
    fringe(0.18, head.w * 0.98, hh + 0.06);
    [-1, 1].forEach(s => {
      for (let i = 0; i < 3; i++) {
        const curl = new THREE.Mesh(new THREE.SphereGeometry(0.3 - i * 0.03, 10, 8), m);
        curl.position.set(s * (hw + 0.03), -0.08 - i * 0.44, -0.05 - i * 0.02);
        group.add(curl);
      }
    });
    backPanel(head.w * 0.9, 1.0, -0.4);
  }

  return { group, sway };
}

/* ---------------------------------------------------------------- 캐릭터 */
export function createCharacter(look) {
  const gender = look.gender === 'female' ? 'female' : 'male';
  const girl = gender === 'female';

  const group = new THREE.Group();
  const mSkin = mat(look.skin || SKIN_LIGHT);
  const mShirt = mat(look.shirt || '#2f6fed');
  const mPants = mat(look.pants || '#1e293b');
  const mHair = mat(look.hairColor || '#241a15');
  const mEyes = mat(OUTLINE);

  /* --- 크기 --- */
  const P = girl
    ? { legH: 1.42, legW: 0.58, legD: 0.66, legX: 0.3, torsoW: 1.66, waistW: 1.32, torsoD: 0.8, torsoH: 1.66, armW: 0.42, armD: 0.56, armH: 1.5, headW: 0.92, headH: 0.88, headD: 0.9 }
    : { legH: 1.5, legW: 0.64, legD: 0.7, legX: 0.34, torsoW: 1.9, waistW: 1.58, torsoD: 0.84, torsoH: 1.7, armW: 0.52, armD: 0.64, armH: 1.62, headW: 0.97, headH: 0.92, headD: 0.94 };

  const hipY = P.legH;
  const chestH = P.torsoH * 0.66;
  const waistH = P.torsoH * 0.34;
  const chestY = hipY + waistH + chestH / 2;
  const shoulderY = hipY + P.torsoH - 0.06;
  const neckY = hipY + P.torsoH + 0.12;
  const headY = neckY + 0.1 + P.headH / 2;

  /* --- 다리 --- */
  const mLegs = girl && look.skirt ? mSkin : mPants;
  const makeLeg = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * P.legX, hipY, 0);
    const thigh = box(P.legW, P.legH * 0.52, P.legD, mLegs);
    thigh.position.y = -P.legH * 0.26;
    const shin = box(P.legW * 0.92, P.legH * 0.5, P.legD * 0.94, mLegs);
    shin.position.y = -P.legH * 0.74;
    const foot = box(P.legW * 0.98, 0.18, P.legD * 1.12, mat(girl ? '#f8fafc' : '#e2e8f0'));
    foot.position.set(0, -P.legH + 0.06, 0.04);
    pivot.add(thigh, shin, foot);
    group.add(pivot);
    return pivot;
  };
  const legL = makeLeg(-1), legR = makeLeg(1);

  /* --- 몸통 --- */
  const hips = box(P.waistW + 0.08, 0.3, P.torsoD * 0.94, girl && look.skirt ? mSkin : mPants);
  hips.position.y = hipY + 0.12;
  group.add(hips);

  const waist = box(P.waistW, waistH, P.torsoD * 0.92, mShirt);
  waist.position.y = hipY + 0.24 + waistH / 2;
  group.add(waist);

  const chest = box(P.torsoW, chestH, P.torsoD, mShirt);
  chest.position.y = chestY + 0.06;
  group.add(chest);

  // 셔츠 무늬
  const patternMap = patternTexture(look.pattern || 'plain', '#ffffff');
  if (patternMap) {
    const decal = new THREE.Mesh(
      new THREE.PlaneGeometry(P.torsoW * 0.5, chestH * 0.56),
      new THREE.MeshBasicMaterial({ map: patternMap, transparent: true, opacity: 0.9 })
    );
    decal.position.set(0, chestY + 0.06, P.torsoD / 2 + 0.012);
    group.add(decal);
  }

  // 목
  const neck = box(0.3, 0.26, 0.3, mSkin);
  neck.position.y = neckY;
  group.add(neck);

  /* --- 머리 --- */
  const headGroup = new THREE.Group();
  headGroup.position.y = headY;
  group.add(headGroup);

  const headMesh = box(P.headW, P.headH, P.headD, mSkin);
  headGroup.add(headMesh);

  const faceMap = faceTexture(look.face || 'smile', gender);
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(P.headW * 0.86, P.headH * 0.8),
    new THREE.MeshBasicMaterial({ map: faceMap, transparent: true })
  );
  face.position.set(0, 0.02, P.headD / 2 + 0.012);
  headGroup.add(face);

  // 귀 (살짝 튀어나오게)
  [-1, 1].forEach(s => {
    const ear = box(0.08, 0.24, 0.2, mSkin);
    ear.position.set(s * (P.headW / 2 + 0.03), 0.02, 0);
    headGroup.add(ear);
  });

  const headInfo = { w: P.headW, h: P.headH, d: P.headD };
  const femaleHair = ['ponytail', 'bob', 'twintails', 'long', 'buns', 'wavy', 'ribbon', 'magic', 'street'];
  const maleHair = ['spiky', 'flat', 'buzz', 'cap', 'mohawk', 'side', 'sport', 'astro', 'rock'];
  const hair = buildHair(gender === 'female'
    ? (femaleHair.includes(look.hair) ? look.hair : 'ponytail')
    : (maleHair.includes(look.hair) ? look.hair : 'spiky'), mHair, headInfo);
  headGroup.add(hair.group);

  /* --- 팔 --- */
  const makeArm = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * (P.torsoW / 2 + P.armW / 2 - 0.01), shoulderY, 0);
    const upper = box(P.armW, P.armH * 0.52, P.armD, mSkin);
    upper.position.y = -P.armH * 0.26;
    const lower = box(P.armW * 0.92, P.armH * 0.48, P.armD * 0.92, mSkin);
    lower.position.y = -P.armH * 0.74;
    pivot.add(upper, lower);
    group.add(pivot);
    return pivot;
  };
  const armL = makeArm(-1), armR = makeArm(1);

  /* --- 치마 --- */
  let skirt = null;
  if (girl && look.skirt) {
    skirt = new THREE.Mesh(
      new THREE.CylinderGeometry(P.waistW * 0.58, P.waistW * 0.7, 0.6, 14, 1, false),
      mat(look.pants || '#7c3aed')
    );
    skirt.position.y = hipY + 0.0;
    group.add(skirt);
  }

  /* --- 액세서리 --- */
  const accHead = new THREE.Group();
  accHead.position.y = P.headH / 2;
  headGroup.add(accHead);
  const accFace = new THREE.Group();
  accFace.position.y = 0.04;
  headGroup.add(accFace);
  const accBack = new THREE.Group();
  accBack.position.set(0, shoulderY - 0.02, -P.torsoD / 2 - 0.06);
  group.add(accBack);

  // 왕관
  const crown = new THREE.Group();
  const gold = new THREE.MeshLambertMaterial({ color: '#facc15', emissive: '#4a3400' });
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.15, 16), gold);
  crown.add(band);
  for (let i = 0; i < 5; i++) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.3, 4), gold);
    const a = (i / 5) * Math.PI * 2;
    spike.position.set(Math.cos(a) * 0.4, 0.19, Math.sin(a) * 0.4);
    crown.add(spike);
  }
  crown.position.y = 0.05;
  crown.visible = false;
  accHead.add(crown);

  // 고양이 귀
  const catEars = new THREE.Group();
  [-1, 1].forEach(s => {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.38, 4), mHair);
    ear.position.set(s * 0.34, 0.2, 0);
    ear.rotation.z = s * -0.2;
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.2, 4), mat('#f9a8d4'));
    inner.position.set(s * 0.34, 0.18, 0.06);
    inner.rotation.z = s * -0.2;
    catEars.add(ear, inner);
  });
  catEars.position.y = 0.02;
  catEars.visible = false;
  accHead.add(catEars);

  // 마법사 모자
  const tophat = new THREE.Group();
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.1, 18), mat('#2b2450'));
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 0.78, 18), mat('#3b3168'));
  tube.position.y = 0.42;
  const star = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.03), gold);
  star.position.set(0, 0.44, 0.52);
  tophat.add(brim, tube, star);
  tophat.position.y = 0.04;
  tophat.visible = false;
  accHead.add(tophat);

  // 선글라스
  const shades = new THREE.Group();
  const lens = new THREE.MeshLambertMaterial({ color: '#111827' });
  const l1 = box(0.36, 0.22, 0.06, lens); l1.position.set(-0.24, 0, 0.03);
  const l2 = box(0.36, 0.22, 0.06, lens); l2.position.set(0.24, 0, 0.03);
  const bridge = box(0.14, 0.05, 0.05, lens); bridge.position.set(0, 0.03, 0.03);
  shades.add(l1, l2, bridge);
  shades.position.z = P.headD / 2 + 0.04;
  shades.visible = false;
  accFace.add(shades);

  // 망토
  const cape = new THREE.Group();
  const capeGeo = new THREE.PlaneGeometry(P.torsoW * 1.05, 1.9, 6, 6);
  const pos = capeGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i);
    pos.setZ(i, Math.abs(x) * 0.22 - (y + 0.95) * 0.06);
  }
  capeGeo.computeVertexNormals();
  const capeMesh = new THREE.Mesh(capeGeo, new THREE.MeshLambertMaterial({ color: '#e5484d', side: THREE.DoubleSide }));
  capeMesh.position.y = -0.95;
  cape.add(capeMesh);
  cape.visible = false;
  accBack.add(cape);

  // 천사 날개
  const wings = new THREE.Group();
  const wingMat = new THREE.MeshLambertMaterial({ color: '#f8fafc', side: THREE.DoubleSide, emissive: '#1e293b' });
  [-1, 1].forEach(s => {
    const wing = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const feather = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 1.1 - i * 0.18), wingMat);
      feather.position.set(s * (0.25 + i * 0.22), -0.25 - i * 0.12, -0.02 * i);
      feather.rotation.z = s * (0.5 - i * 0.18);
      feather.rotation.y = s * 0.3;
      wing.add(feather);
    }
    wings.add(wing);
  });
  wings.position.set(0, 0.1, 0.08);
  wings.visible = false;
  accBack.add(wings);

  // 아기 용 펫
  const pet = new THREE.Group();
  const petBody = box(0.52, 0.44, 0.68, mat('#3fbf5f'));
  const petHead = box(0.4, 0.36, 0.4, mat('#4ade80'));
  petHead.position.set(0, 0.12, 0.5);
  const petEyeL = box(0.08, 0.09, 0.03, mEyes); petEyeL.position.set(-0.1, 0.18, 0.71);
  const petEyeR = box(0.08, 0.09, 0.03, mEyes); petEyeR.position.set(0.1, 0.18, 0.71);
  const horn = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.18, 4), mat('#fde68a'));
  horn.position.set(0, 0.36, 0.48);
  const wingL = box(0.06, 0.32, 0.36, mat('#a7f3d0'));
  wingL.position.set(-0.3, 0.18, -0.05); wingL.rotation.z = 0.5;
  const wingR = box(0.06, 0.32, 0.36, mat('#a7f3d0'));
  wingR.position.set(0.3, 0.18, -0.05); wingR.rotation.z = -0.5;
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.5, 5), mat('#22c55e'));
  tail.position.set(0, 0.02, -0.42); tail.rotation.x = -1.2;
  pet.add(petBody, petHead, petEyeL, petEyeR, horn, wingL, wingR, tail);
  pet.position.set((look.gender === 'female' ? 0.86 : 1.02), 2.55, 0.18);
  pet.scale.setScalar(1.15);
  pet.visible = false;
  group.add(pet);

  /* --- 장착 상태 --- */
  function setEquip(kinds) {
    crown.visible = kinds.head === 'crown';
    catEars.visible = kinds.head === 'catEars';
    tophat.visible = kinds.head === 'tophat';
    shades.visible = kinds.face === 'shades';
    cape.visible = kinds.back === 'cape';
    wings.visible = kinds.back === 'wings';
    pet.visible = kinds.pet === 'dragon';
  }

  /* --- 애니메이션 --- */
  let phase = Math.random() * 6;
  const lerp = (a, b, t) => a + (b - a) * t;

  function update(dt, { speed = 0, grounded = true, vy = 0, time = 0 } = {}) {
    phase += dt * (2 + speed * 1.05);
    const walking = speed > 0.6 && grounded;
    const swing = Math.sin(phase * 5.4);
    const k = 1 - Math.exp(-dt * 14);

    legL.rotation.x = lerp(legL.rotation.x, grounded ? (walking ? swing * 0.7 : 0) : -0.42, k);
    legR.rotation.x = lerp(legR.rotation.x, grounded ? (walking ? -swing * 0.7 : 0) : 0.42, k);
    armL.rotation.x = lerp(armL.rotation.x, grounded ? (walking ? -swing * 0.62 : Math.sin(time * 1.6) * 0.05) : -2.0, k);
    armR.rotation.x = lerp(armR.rotation.x, grounded ? (walking ? swing * 0.62 : -Math.sin(time * 1.6) * 0.05) : -2.0, k);
    armL.rotation.z = lerp(armL.rotation.z, grounded ? -0.04 : -0.3, k);
    armR.rotation.z = lerp(armR.rotation.z, grounded ? 0.04 : 0.3, k);

    const bob = grounded && walking ? Math.abs(Math.sin(phase * 5.4)) * 0.06 : 0;
    headGroup.position.y = headY + bob + (grounded ? 0 : 0.03);
    chest.position.y = chestY + 0.06;
    waist.position.y = hipY + 0.24 + waistH / 2;
    hips.position.y = hipY + 0.12 + bob * 0.4;
    group.rotation.z = lerp(group.rotation.z, walking ? swing * 0.03 : 0, k);

    // 머리카락 흔들림
    for (const s of hair.sway) {
      const v = Math.sin(time * 3.2 + phase) * s.amp * (0.5 + Math.min(1, speed * 0.08));
      s.obj.rotation[s.axis] = s.base + v + (grounded ? 0 : s.amp * 1.4);
    }
    // 치마 펄럭임
    if (skirt) skirt.rotation.y = Math.sin(time * 2) * 0.03;

    if (cape.visible) {
      const flap = Math.sin(time * 6) * 0.14 + (grounded ? 0 : 0.45) + Math.min(0.45, speed * 0.04);
      cape.rotation.x = lerp(cape.rotation.x, -0.1 - flap, 1 - Math.exp(-dt * 8));
      capeMesh.rotation.z = Math.sin(time * 4.2) * 0.06;
    }
    if (wings.visible) {
      const flap = Math.sin(time * 7) * 0.35 + (grounded ? 0.05 : 0.3);
      wings.children.forEach((w, i) => { w.rotation.y = (i === 0 ? 1 : -1) * flap; });
    }
    if (pet.visible) {
      pet.position.y = 2.55 + Math.sin(time * 2.4) * 0.16;
      pet.position.x = (gender === 'female' ? 0.86 : 1.02) + Math.cos(time * 1.1) * 0.12;
      pet.rotation.y = Math.sin(time * 1.3) * 0.4;
      wingL.rotation.z = 0.5 + Math.sin(time * 9) * 0.45;
      wingR.rotation.z = -0.5 - Math.sin(time * 9) * 0.45;
    }
  }

  // 처음 한 번 장착 정보 없이 렌더
  setEquip({ head: null, face: null, back: null, pet: null });
  if (look.equip) setEquip(look.equip);

  return {
    group, update, setEquip,
    parts: { headGroup, headMesh, chest, waist, hips, legL, legR, armL, armR, skirt },
    height: headY + P.headH / 2,
    dispose() { disposeTree(group); },
  };
}

/* ---------------------------------------------------------------- 미리보기 */
export class CharacterStudio {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    this.camera.position.set(0, 3.1, 11.4);
    this.camera.lookAt(0, 2.35, 0);

    this.scene.add(new THREE.HemisphereLight('#eaf6ff', '#4b6b4f', 1.35));
    const key = new THREE.DirectionalLight('#fff8e1', 1.5);
    key.position.set(3, 7, 6);
    this.scene.add(key);
    const rim = new THREE.DirectionalLight('#cfe7ff', 0.7);
    rim.position.set(-5, 4, -6);
    this.scene.add(rim);

    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(2.1, 40),
      new THREE.MeshBasicMaterial({ color: '#9ec9ff', transparent: true, opacity: 0.35 })
    );
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.01;
    this.scene.add(disc);

    this.spin = 0;
    this.dragging = false;
    this.lastX = 0;
    this.time = 0;
    this.character = null;
    this.raf = 0;
    this._bindDrag();
    this._loop = this._loop.bind(this);
    this.raf = requestAnimationFrame(this._loop);
  }

  _bindDrag() {
    const c = this.canvas;
    c.style.touchAction = 'none';
    c.addEventListener('pointerdown', (e) => {
      this.dragging = true;
      this.lastX = e.clientX;
      c.setPointerCapture(e.pointerId);
    });
    c.addEventListener('pointermove', (e) => {
      if (!this.dragging) return;
      this.spin += (e.clientX - this.lastX) * 0.012;
      this.lastX = e.clientX;
    });
    ['pointerup', 'pointercancel'].forEach(ev => c.addEventListener(ev, () => { this.dragging = false; }));
  }

  setLook(look) {
    if (this.character) {
      this.scene.remove(this.character.group);
      this.character.dispose();
      this.character = null;
    }
    this.character = createCharacter(look);
    this.character.group.rotation.y = this.spin;
    this.scene.add(this.character.group);
  }

  setEquip(kinds) {
    if (this.character) this.character.setEquip(kinds || {});
  }

  resize() {
    const w = this.canvas.clientWidth || 240;
    const h = this.canvas.clientHeight || 300;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  _loop(now) {
    this.raf = requestAnimationFrame(this._loop);
    const sheet = this.canvas.closest('.sheet');
    if (!this.canvas.isConnected || !sheet || !sheet.classList.contains('open')) return;
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (this.canvas.width !== Math.floor(w * this.renderer.getPixelRatio()) ||
        this.canvas.height !== Math.floor(h * this.renderer.getPixelRatio())) {
      this.resize();
    }
    const dt = 1 / 60;
    this.time += dt;
    if (!this.dragging) this.spin += dt * 0.35;
    if (this.character) {
      this.character.group.rotation.y = this.spin;
      this.character.update(dt, { speed: 0, grounded: true, time: this.time });
    }
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    if (this.character) this.character.dispose();
    this.renderer.dispose();
  }
}
