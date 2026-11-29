// 3D 오비 월드 — 단원마다 발판 코스, 동전, 수학 문 3개, 체크포인트, 마지막 포털
import * as THREE from './vendor/three.module.js?v=10';

const PALETTE = ['#ff9f43', '#feca57', '#48dbfb', '#1dd1a1', '#f368e0', '#ee5253', '#54a0ff', '#c8d6e5'];
const FONT = '"Pretendard", "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------------------------------------------------------------- 텍스처 */
function studTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, 64, 64);
  const grad = g.createRadialGradient(26, 24, 3, 32, 32, 24);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.7, '#f0f0f0');
  grad.addColorStop(1, '#d6d6d6');
  g.beginPath();
  g.arc(32, 32, 21, 0, Math.PI * 2);
  g.fillStyle = grad;
  g.fill();
  g.lineWidth = 3;
  g.strokeStyle = 'rgba(0,0,0,0.09)';
  g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

function coinTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(46, 40, 6, 64, 64, 60);
  grad.addColorStop(0, '#fff8cf');
  grad.addColorStop(0.55, '#ffd93b');
  grad.addColorStop(1, '#e2a300');
  g.beginPath();
  g.arc(64, 64, 56, 0, Math.PI * 2);
  g.fillStyle = grad;
  g.fill();
  g.lineWidth = 7;
  g.strokeStyle = '#a97400';
  g.stroke();
  g.fillStyle = '#7a4b00';
  g.font = `900 52px ${FONT}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('M$', 64, 68);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function cloudSeaTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 256, 256);
  const rnd = (() => { let a = 77; return () => { a = (a * 1103515245 + 12345) & 0x7fffffff; return a / 0x7fffffff; }; })();
  for (let i = 0; i < 42; i++) {
    const x = rnd() * 256, y = rnd() * 256, r = 18 + rnd() * 46;
    const grad = g.createRadialGradient(x, y, r * 0.2, x, y, r);
    grad.addColorStop(0, 'rgba(255,255,255,0.95)');
    grad.addColorStop(0.6, 'rgba(255,255,255,0.55)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(4, 4);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function glyphTexture(glyph, color) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.beginPath();
  g.arc(64, 64, 58, 0, Math.PI * 2);
  g.fillStyle = 'rgba(255,255,255,0.95)';
  g.fill();
  g.lineWidth = 9;
  g.strokeStyle = color;
  g.stroke();
  g.fillStyle = color;
  g.font = `900 80px ${FONT}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(glyph, 64, 70);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function labelSprite(lines, { size = 44, color = '#10203a', bg = 'rgba(255,255,255,0.96)', border = '#10203a', w = 640, h = 220, radius = 34 } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  if (bg) {
    const r = radius;
    g.beginPath();
    g.moveTo(r, 0);
    g.lineTo(w - r, 0);
    g.quadraticCurveTo(w, 0, w, r);
    g.lineTo(w, h - r);
    g.quadraticCurveTo(w, h, w - r, h);
    g.lineTo(r, h);
    g.quadraticCurveTo(0, h, 0, h - r);
    g.lineTo(0, r);
    g.quadraticCurveTo(0, 0, r, 0);
    g.closePath();
    g.fillStyle = bg;
    g.fill();
    if (border) {
      g.lineWidth = 8;
      g.strokeStyle = border;
      g.stroke();
    }
  }
  g.fillStyle = color;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const arr = Array.isArray(lines) ? lines : [lines];
  arr.forEach((line, i) => {
    const s = i === 0 ? size : size * 0.6;
    g.font = `900 ${s}px ${FONT}`;
    const y = h / 2 + (i - (arr.length - 1) / 2) * size * 1.2;
    g.fillText(line, w / 2, y);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  return sprite;
}

/* ---------------------------------------------------------------- 월드 */
export function buildWorld(UNITS) {
  const root = new THREE.Group();
  const stages = [];
  const studBase = studTexture();
  const coinTex = coinTexture();
  const matCache = new Map();
  const plain = (color) => {
    if (!matCache.has(color)) matCache.set(color, new THREE.MeshLambertMaterial({ color }));
    return matCache.get(color);
  };

  /* --- 하늘 --- */
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(1400, 24, 16),
    new THREE.ShaderMaterial({
      uniforms: {
        top: { value: new THREE.Color('#2f8fe0') },
        bottom: { value: new THREE.Color('#dff4ff') },
      },
      vertexShader: `varying float vY;
        void main(){ vec4 wp = modelMatrix * vec4(position, 1.0);
        vY = normalize(wp.xyz).y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform vec3 top; uniform vec3 bottom; varying float vY;
        void main(){ float t = clamp(vY * 1.3 + 0.22, 0.0, 1.0);
        gl_FragColor = vec4(mix(bottom, top, t), 1.0); }`,
      side: THREE.BackSide,
      depthWrite: false,
    })
  );
  root.add(sky);

  /* --- 아래쪽 잔디판 --- */
  const plateTex = studBase.clone();
  plateTex.repeat.set(220, 220);
  plateTex.needsUpdate = true;
  const plate = new THREE.Mesh(
    new THREE.PlaneGeometry(1600, 1600),
    new THREE.MeshLambertMaterial({ color: '#74cf5a', map: plateTex })
  );
  plate.rotation.x = -Math.PI / 2;
  plate.position.y = -150;
  plate.visible = false;   // 하늘 위 오비 — 잔디판은 쓰지 않아요
  root.add(plate);

  /* --- 구름 --- */
  const cloudMat = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#e4f1ff' });
  const cloudGeo = new THREE.SphereGeometry(1, 8, 6);
  const clouds = [];
  const rndCloud = mulberry32(7);
  for (let i = 0; i < 40; i++) {
    const cl = new THREE.Group();
    const n = 3 + Math.floor(rndCloud() * 3);
    for (let j = 0; j < n; j++) {
      const s = 3 + rndCloud() * 4.5;
      const m = new THREE.Mesh(cloudGeo, cloudMat);
      m.scale.set(s * 1.5, s * 0.72, s);
      m.position.set((rndCloud() - 0.5) * 15, (rndCloud() - 0.5) * 2.5, (rndCloud() - 0.5) * 9);
      cl.add(m);
    }
    cl.position.set((rndCloud() - 0.5) * 340, 24 + rndCloud() * 30, -rndCloud() * 1200 + 80);
    cl.userData.speed = 0.4 + rndCloud() * 0.8;
    clouds.push(cl);
    root.add(cl);
  }

  /* --- 구름 바다 (코스 아래를 덮어 하늘 위 오비처럼) --- */
  const seaTex = cloudSeaTexture();
  const sea = new THREE.Mesh(
    new THREE.PlaneGeometry(2400, 2400),
    new THREE.MeshLambertMaterial({ map: seaTex, transparent: true, depthWrite: false, emissive: '#eef7ff' })
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = -58;
  root.add(sea);

  const seaMat = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#eaf5ff' });
  const rndSea = mulberry32(4242);
  const addCloudCluster = (cx, cy, cz, scale = 1) => {
    const cl = new THREE.Group();
    const n = 3 + Math.floor(rndSea() * 3);
    for (let j = 0; j < n; j++) {
      const sc = (6 + rndSea() * 9) * scale;
      const m = new THREE.Mesh(cloudGeo, seaMat);
      m.scale.set(sc * 1.5, sc * 0.6, sc);
      m.position.set((rndSea() - 0.5) * 18 * scale, (rndSea() - 0.5) * 4, (rndSea() - 0.5) * 14 * scale);
      cl.add(m);
    }
    cl.position.set(cx, cy, cz);
    root.add(cl);
  };
  // 구름 바다 위로 솟은 뭉게구름
  for (let i = 0; i < 55; i++) {
    addCloudCluster((rndSea() - 0.5) * 760, -48 - rndSea() * 22, -rndSea() * 900 + 40, 1.4 + rndSea() * 1.6);
  }

  /* --- 단원별 코스 --- */
  UNITS.forEach((unit, ui) => {
    const rnd = mulberry32(1200 + ui * 911);
    const origin = new THREE.Vector3(0, 0, -ui * 185);
    const stage = {
      id: unit.id, name: unit.name, emoji: unit.emoji, color: unit.color,
      origin, start: new THREE.Vector3(origin.x, 0, origin.z + 2),
      platforms: [], coins: [], gates: [], checkpoints: [], jumpPads: [],
      portal: null, group: new THREE.Group(),
    };
    root.add(stage.group);
    const g = stage.group;

    const addPlatform = (x, y, z, sx, sz, color, opts = {}) => {
      const th = opts.thickness || 1.3;
      const topTex = studBase.clone();
      topTex.repeat.set(Math.max(1, sx / 1.7), Math.max(1, sz / 1.7));
      topTex.needsUpdate = true;
      const side = plain(color);
      const top = new THREE.MeshLambertMaterial({ color, map: topTex });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, th, sz), [side, side, top, side, side, side]);
      mesh.position.set(x, y - th / 2, z);
      g.add(mesh);
      const p = {
        mesh, sx, sz, thickness: th,
        base: { x, y, z },
        box: { minX: x - sx / 2, maxX: x + sx / 2, minY: y - th, maxY: y, minZ: z - sz / 2, maxZ: z + sz / 2 },
        move: opts.move || null,
        dx: 0, dy: 0,
      };
      stage.platforms.push(p);
      return p;
    };

    const addCoin = (x, y, z) => {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: coinTex, transparent: true, depthWrite: false }));
      sprite.scale.set(1.08, 1.08, 1);
      sprite.position.set(x, y, z);
      g.add(sprite);
      stage.coins.push({ sprite, taken: false, baseY: y, phase: rnd() * 6.28 });
    };

    const addCheckpoint = (x, y, z) => {
      const grp = new THREE.Group();
      grp.position.set(x, y, z);
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.1, 0.24, 20), new THREE.MeshLambertMaterial({ color: '#7dd3fc', emissive: '#0b3a5e' }));
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(1.5, 1.5, 10, 16, 1, true),
        new THREE.MeshBasicMaterial({ color: '#7dd3fc', transparent: true, opacity: 0.15, side: THREE.DoubleSide, depthWrite: false })
      );
      beam.position.y = 5;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.6, 8), plain('#e5e7eb'));
      pole.position.set(1.5, 1.8, 0);
      const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.9), new THREE.MeshLambertMaterial({ color: '#38bdf8', side: THREE.DoubleSide }));
      cloth.position.set(2.2, 3.0, 0);
      grp.add(pad, beam, pole, cloth);
      g.add(grp);
      stage.checkpoints.push({ group: grp, pad, beam, pos: grp.position.clone(), idx: stage.checkpoints.length, active: false });
    };

    const addJumpPad = (x, y, z) => {
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.8, 0.36, 18), new THREE.MeshLambertMaterial({ color: '#fde047', emissive: '#6b4d00' }));
      pad.position.set(x, y + 0.18, z);
      const arrow = labelSprite('▲', { size: 90, color: '#7c2d12', bg: null, w: 128, h: 128, radius: 0 });
      arrow.scale.set(2.2, 2.2, 1);
      arrow.position.set(0, 0.55, 0);
      pad.add(arrow);
      g.add(pad);
      stage.jumpPads.push({ mesh: pad, pos: pad.position.clone(), cooldown: 0 });
    };

    const addGate = (x, y, z, idx) => {
      const grp = new THREE.Group();
      grp.position.set(x, y, z);
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(2, 0.3, 12, 30),
        new THREE.MeshLambertMaterial({ color: unit.color, emissive: unit.color, emissiveIntensity: 0.35 })
      );
      const face = new THREE.Mesh(
        new THREE.PlaneGeometry(3.1, 3.1),
        new THREE.MeshBasicMaterial({ map: glyphTexture('?', '#10203a'), transparent: true, side: THREE.DoubleSide, depthWrite: false })
      );
      const halo = new THREE.Mesh(
        new THREE.CircleGeometry(2.4, 26),
        new THREE.MeshBasicMaterial({ color: unit.color, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false })
      );
      halo.position.z = -0.18;
      const tag = labelSprite('수학 문', { size: 46, color: '#ffffff', bg: 'rgba(16,32,58,0.86)', w: 320, h: 110 });
      tag.position.set(0, 3, 0);
      tag.scale.set(3.6, 1.24, 1);
      grp.add(ring, face, halo, tag);
      g.add(grp);
      stage.gates.push({ group: grp, ring, face, halo, tag, idx, cleared: false, pos: grp.position.clone(), baseY: y, cooldown: 0 });
    };

    /* 시작 발판 */
    addPlatform(origin.x, 0, origin.z, 11.5, 11.5, '#8ed6ff', { thickness: 2 });
    const sign = labelSprite([`${unit.emoji} ${unit.id}단원`, unit.name], {
      size: 54, color: '#10203a', bg: 'rgba(255,255,255,0.97)', border: unit.color, w: 720, h: 240,
    });
    sign.position.set(origin.x - 9.4, 6.4, origin.z - 5.5);
    sign.scale.set(9.4, 3.14, 1);
    g.add(sign);
    stage.sign = sign;

    const hint = labelSprite(`${unit.short}\n수학 문 3개를 통과하면 클리어!`.split('\n'), {
      size: 40, color: '#ffffff', bg: 'rgba(16,32,58,0.8)', border: null, w: 700, h: 200,
    });
    hint.position.set(origin.x + 9.2, 5.2, origin.z - 5.5);
    hint.scale.set(8.2, 2.35, 1);
    g.add(hint);

    /* 경로 */
    let px = 0, py = 0, pz = 0;
    const COUNT = 15;
    for (let i = 1; i <= COUNT; i++) {
      pz -= 4.6 + rnd() * 0.7;
      px += (rnd() - 0.5) * 4.0;
      px = Math.max(-7.5, Math.min(7.5, px));
      py += (rnd() - 0.42) * 1.15;
      py = Math.max(-1, Math.min(9, py));
      const last = i === COUNT;
      const sx = last ? 10 : 5.4 + rnd() * 1.6;
      const sz = last ? 10 : 5.4 + rnd() * 1.6;
      const color = PALETTE[(i + ui * 2) % PALETTE.length];
      let move = null;
      if (i === 8) move = { axis: 'x', amp: 2.2, speed: 0.9, phase: rnd() * 6.28 };
      if (i === 12) move = { axis: 'y', amp: 0.55, speed: 1.1, phase: rnd() * 6.28 };

      addPlatform(origin.x + px, py, origin.z + pz, sx, sz, color, { move });

      addCoin(origin.x + px + (rnd() - 0.5) * sx * 0.5, py + 1.9, origin.z + pz + (rnd() - 0.5) * sz * 0.4);
      if (rnd() > 0.35) addCoin(origin.x + px + (rnd() - 0.5) * sx * 0.6, py + 1.9, origin.z + pz + (rnd() - 0.5) * sz * 0.4);
      if (i % 3 === 0) addCoin(origin.x + px, py + 2.6, origin.z + pz + sz / 2 + 2.5);

      if (i === 5 || i === 10) addCheckpoint(origin.x + px, py + 0.12, origin.z + pz);
      if (i === 6 || i === 11) addJumpPad(origin.x + px, py, origin.z + pz + 0.6);
      if (i === 3 || i === 8 || i === 13) addGate(origin.x + px, py + 2.7, origin.z + pz, stage.gates.length);

      if (last) {
        const portal = new THREE.Group();
        portal.position.set(origin.x + px, py + 3.4, origin.z + pz);
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(3, 0.42, 14, 36),
          new THREE.MeshLambertMaterial({ color: unit.color, emissive: unit.color, emissiveIntensity: 0.5 })
        );
        const word = labelSprite('FINISH', { size: 64, color: '#ffffff', bg: 'rgba(16,32,58,0.5)', border: null, w: 512, h: 256, radius: 0 });
        word.scale.set(5.2, 2.6, 1);
        const halo = new THREE.Mesh(
          new THREE.CircleGeometry(2.7, 30),
          new THREE.MeshBasicMaterial({ color: unit.color, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false })
        );
        halo.position.z = -0.12;
        portal.add(ring, halo, word);
        g.add(portal);
        stage.portal = { group: portal, ring, pos: portal.position.clone(), cooldown: 0 };
      }
    }
    stage.end = new THREE.Vector3(origin.x + px, py + 1, origin.z + pz);

    /* 단원 테마 장식 — 코스 옆 허공에 띄워 배경처럼 보이게 */
    const deco = new THREE.Group();
    deco.position.set(origin.x, 0, origin.z);
    deco.scale.setScalar(1.5);
    const spots = [[-32, 15, -22], [33, 18, -33], [-30, 21, -44], [31, 14, -54], [-34, 23, -64]];
    const spot = (i) => spots[i % spots.length];

    if (unit.prop === 'pizza') {
      for (let i = 0; i < 3; i++) {
        const [dx, dy, dz] = spot(i);
        const slice = new THREE.Mesh(
          new THREE.CylinderGeometry(2.6, 2.6, 0.4, 12, 1, false, i * 2.1, 1.5),
          new THREE.MeshLambertMaterial({ color: '#fbbf24', emissive: '#3a2600' })
        );
        slice.position.set(dx, dy, dz);
        slice.rotation.set(Math.PI / 2.2, 0.4 * i, 0);
        deco.add(slice);
        for (let j = 0; j < 4; j++) {
          const pep = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.22, 10), plain('#dc2626'));
          pep.position.set(dx + (j - 1.5) * 1.1, dy + 0.4, dz + (j % 2) * 1.1);
          pep.rotation.x = Math.PI / 2;
          deco.add(pep);
        }
      }
    } else if (unit.prop === 'triangle') {
      [0, 1, 2].forEach(i => {
        const [dx, dy, dz] = spot(i);
        const cone = new THREE.Mesh(new THREE.ConeGeometry(2.4 + i * 0.5, 3.6 + i * 0.8, 3), plain(i === 1 ? '#38bdf8' : '#0ea5e9'));
        cone.position.set(dx, dy, dz);
        cone.rotation.y = i * 0.9;
        deco.add(cone);
      });
    } else if (unit.prop === 'coin') {
      for (let i = 0; i < 4; i++) {
        const [dx, dy, dz] = spot(i);
        const stack = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 0.4 + i * 0.5, 20), new THREE.MeshLambertMaterial({ color: '#fcd34d', emissive: '#4a3000' }));
        stack.position.set(dx, dy, dz);
        deco.add(stack);
      }
    } else if (unit.prop === 'box') {
      ['#34d399', '#10b981', '#6ee7b7', '#059669'].forEach((c, i) => {
        const [dx, dy, dz] = spot(i);
        const b = box3(2.6 + i * 0.5, 2.6 + i * 0.5, 2.6 + i * 0.5, plain(c));
        b.position.set(dx, dy, dz);
        b.rotation.y = i * 0.6;
        deco.add(b);
      });
    } else if (unit.prop === 'graph') {
      const vals = [2, 4.5, 3.5, 6.5, 5.5];
      vals.forEach((v, i) => {
        const [dx, dy, dz] = spot(i);
        const bar = box3(1.6, v, 1.6, plain(i % 2 ? '#f9a8d4' : '#f472b6'));
        bar.position.set(dx, dy + v / 2, dz);
        deco.add(bar);
      });
    } else {
      [5, 6, 8].forEach((n, i) => {
        const [dx, dy, dz] = spot(i);
        const poly = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 0.9, n), plain(i === 1 ? '#fbbf24' : '#f59e0b'));
        poly.position.set(dx, dy, dz);
        poly.rotation.x = Math.PI / 3;
        deco.add(poly);
      });
    }
    g.add(deco);
    stage.deco = deco;

    stages.push(stage);
  });

  function box3(w, h, d, material) {
    return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  }

  /* --- 애니메이션 --- */
  function update(t, dt) {
    for (const cl of clouds) {
      cl.position.x += cl.userData.speed * dt * 0.6;
      if (cl.position.x > 180) cl.position.x = -180;
    }
    for (const st of stages) {
      for (const p of st.platforms) {
        p.dx = 0; p.dy = 0;
        if (!p.move) continue;
        if (p.move.axis === 'x') {
          const nx = p.base.x + Math.sin(t * p.move.speed + p.move.phase) * p.move.amp;
          p.dx = nx - p.mesh.position.x;
          p.mesh.position.x = nx;
          p.box.minX += p.dx; p.box.maxX += p.dx;
        } else {
          const ny = p.base.y + Math.sin(t * p.move.speed + p.move.phase) * p.move.amp;
          p.dy = ny - p.mesh.position.y;
          p.mesh.position.y = ny;
          p.box.minY += p.dy; p.box.maxY += p.dy;
        }
      }
      for (const c of st.coins) {
        if (c.taken) continue;
        c.sprite.position.y = c.baseY + Math.sin(t * 2.2 + c.phase) * 0.2;
        const s = 1.08 + Math.sin(t * 3 + c.phase) * 0.05;
        c.sprite.scale.set(s, s, 1);
      }
      for (const gt of st.gates) {
        if (gt.cleared) continue;
        gt.group.rotation.y = Math.sin(t * 0.8 + gt.idx) * 0.2;
        gt.ring.rotation.z = t * 0.8;
        const s = 1 + Math.sin(t * 2.4 + gt.idx) * 0.04;
        gt.ring.scale.set(s, s, 1);
        gt.group.position.y = gt.baseY + Math.sin(t * 1.6 + gt.idx * 1.7) * 0.14;
      }
      if (st.portal) {
        st.portal.ring.rotation.z = t * 0.9;
        const s = 1 + Math.sin(t * 2) * 0.03;
        st.portal.ring.scale.set(s, s, 1);
      }
      st.deco.children.forEach((m, i) => { m.rotation.y += dt * (0.16 + (i % 3) * 0.05); });
      for (const cp of st.checkpoints) {
        if (cp.active) cp.beam.material.opacity = 0.2 + Math.sin(t * 3) * 0.06;
      }
    }
  }

  function setGateCleared(stage, idx) {
    const gate = stage.gates[idx];
    if (!gate || gate.cleared) return;
    gate.cleared = true;
    gate.ring.material.color.set('#22c55e');
    gate.ring.material.emissive.set('#22c55e');
    gate.face.material.map.dispose();
    gate.face.material.map = glyphTexture('✓', '#15803d');
    gate.face.material.needsUpdate = true;
    gate.halo.material.color.set('#22c55e');
    gate.halo.material.opacity = 0.24;
    if (gate.tag) {
      gate.tag.material.map.dispose();
      gate.group.remove(gate.tag);
      const tag = labelSprite('통과!', { size: 46, color: '#ffffff', bg: 'rgba(21,128,61,0.92)', w: 320, h: 110 });
      tag.position.copy(gate.tag.position);
      tag.scale.copy(gate.tag.scale);
      gate.group.add(tag);
      gate.tag = tag;
    }
  }

  function setCheckpointActive(stage, idx) {
    stage.checkpoints.forEach((cp, i) => {
      const on = i <= idx;
      cp.active = on;
      cp.pad.material.color.set(on ? '#22c55e' : '#7dd3fc');
      cp.beam.material.color.set(on ? '#22c55e' : '#7dd3fc');
      cp.beam.material.opacity = on ? 0.2 : 0.12;
    });
  }

  function collectCoin(c) {
    c.taken = true;
    c.sprite.visible = false;
  }

  return { root, stages, update, setGateCleared, setCheckpointActive, collectCoin };
}
