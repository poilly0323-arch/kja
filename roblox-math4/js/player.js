// 플레이어 물리 — 발판 위를 걷고, 점프하고, 떨어지면 마지막 체크포인트로 돌아온다.
import * as THREE from './vendor/three.module.js?v=22';

const SPEED = 11.2;
const GRAVITY = 56;
const JUMP = 17.4;
const HEIGHT = 2.0;   // 충돌 판정 몸 높이 (게임 캐릭터는 화면의 0.52배)
const RADIUS = 0.42;

export function createPlayer(startPos) {
  const pos = startPos.clone();
  const spawn = startPos.clone();
  let vx = 0, vz = 0, vy = 0;
  let grounded = false;
  let coyote = 0;
  let jumpBuffer = 0;
  let facing = Math.PI;
  let speed = 0;
  let standing = null;

  function blocked(x, z, feet, platforms) {
    for (const p of platforms) {
      const b = p.box;
      if (feet < b.maxY - 0.16 && feet + HEIGHT > b.minY + 0.06) {
        if (x > b.minX - RADIUS && x < b.maxX + RADIUS && z > b.minZ - RADIUS && z < b.maxZ + RADIUS) return true;
      }
    }
    return false;
  }

  function support(x, z, fromY, platforms) {
    let top = -Infinity, plat = null;
    for (const p of platforms) {
      const b = p.box;
      if (b.maxY <= fromY + 0.5 && b.maxY > top) {
        if (x > b.minX - 0.34 && x < b.maxX + 0.34 && z > b.minZ - 0.34 && z < b.maxZ + 0.34) {
          top = b.maxY;
          plat = p;
        }
      }
    }
    return { top, plat };
  }

  return {
    get position() { return pos; },
    get grounded() { return grounded; },
    get speed() { return speed; },
    get vy() { return vy; },
    get facing() { return facing; },
    get spawn() { return spawn; },

    setSpawn(v) { spawn.copy(v); },
    setFacing(a) { facing = a; },
    boost(v) { vy = v; grounded = false; standing = null; },

    respawn() {
      pos.copy(spawn);
      vx = vz = vy = 0;
      grounded = false;
      standing = null;
    },

    teleport(v) {
      pos.copy(v);
      vx = vz = vy = 0;
      grounded = false;
      standing = null;
    },

    /**
     * @returns {boolean} 착지했는지
     */
    update(dt, input, camYaw, platforms, onJump) {
      const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw);
      const rx = Math.cos(camYaw), rz = -Math.sin(camYaw);
      let wx = fx * input.y + rx * input.x;
      let wz = fz * input.y + rz * input.x;
      const len = Math.hypot(wx, wz);
      if (len > 1) { wx /= len; wz /= len; }

      const k = 1 - Math.exp(-dt * 18);
      vx += (wx * SPEED - vx) * k;
      vz += (wz * SPEED - vz) * k;

      const nx = pos.x + vx * dt;
      if (!blocked(nx, pos.z, pos.y, platforms)) pos.x = nx; else vx *= 0.2;
      const nz = pos.z + vz * dt;
      if (!blocked(pos.x, nz, pos.y, platforms)) pos.z = nz; else vz *= 0.2;

      // 움직이는 발판을 타고 있으면 같이 이동
      if (standing && standing.move && grounded) {
        pos.x += standing.dx;
        pos.y += standing.dy;
      }

      if (input.jump) jumpBuffer = 0.16;
      else jumpBuffer = Math.max(0, jumpBuffer - dt);
      if (jumpBuffer > 0 && (grounded || coyote > 0)) {
        vy = JUMP;
        grounded = false;
        coyote = 0;
        jumpBuffer = 0;
        if (onJump) onJump();
      }
      input.jump = false;

      const prevY = pos.y;
      vy -= GRAVITY * dt;
      pos.y += vy * dt;

      const s = support(pos.x, pos.z, prevY, platforms);
      let landed = false;
      if (vy <= 0 && s.plat && pos.y <= s.top + 0.02) {
        if (!grounded && vy < -7) landed = true;
        pos.y = s.top;
        vy = 0;
        grounded = true;
        standing = s.plat;
      } else {
        grounded = false;
        standing = null;
      }
      coyote = grounded ? 0.13 : Math.max(0, coyote - dt);

      speed = Math.hypot(vx, vz);
      if (speed > 0.4) facing = Math.atan2(vx, vz);
      return landed;
    },
  };
}

export { THREE };
