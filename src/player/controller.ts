import type { World } from '../world/world';
import type { GameState } from '../core/state';
import { clamp } from '../core/state';
import { TANK } from '../world/layout';
import { SPEED, stepSplit } from './move';
export { SPEED } from './move';
/** තත්පරයට ස්ථිර පියවර 60කින් ගණනය වන චලනය */
export class Player {
  x = 0; y = 0; z = 0; px = 0; py = 0; pz = 0; vy = 0; yaw = 0; speed = 0; vx = 0; vz = 0; grounded = true; crouch = false; swim = false; /** ගෙතුළ හෝ සෙනඟ මැද */ room = false; readonly r = 0.27; readonly h = 1.3; steps = 0; onStep: (surf: 'soil' | 'water' | 'floor') => void = () => {};
  constructor(private w: World) {}
  place(x: number, z: number, yaw: number) { this.x = this.px = x; this.z = this.pz = z; this.yaw = yaw; this.y = this.py = this.w.ground(x, z, this.w.H.at(x, z) + 0.5); this.vy = this.vx = this.vz = this.speed = 0; }
  private coyote = 0; private air = 0; private cap = 99; /** Space තද කරගෙනද */ hold = false;
  /** කෙටි එබීම කුඩා පිම්මක්; තද කරගෙන සිටියොත් දිගු පිම්මක් */
  jump(s: GameState) { if ((this.grounded || this.coyote > 0) && !this.swim && this.vy <= 0) { const b = s.tr.wind ? SPEED.boot : SPEED; this.vy = Math.sqrt(2 * SPEED.g * b.jump); this.cap = b.leap / ((2 * this.vy) / SPEED.g); const v = Math.hypot(this.vx, this.vz); if (v > this.cap) { this.vx *= this.cap / v; this.vz *= this.cap / v; } this.grounded = false; this.coyote = 0; this.air = 0; this.hold = true; } }
  step(dt: number, a: { x: number; y: number; run: boolean; slow: boolean; fast?: boolean }, camYaw: number, s: GameState, load: number, lock: boolean, npcs: { x: number; z: number; visible: boolean; r?: number }[]) {
    this.px = this.x; this.py = this.y; this.pz = this.z; const W = this.w, mv = !lock && (a.x !== 0 || a.y !== 0), water = W.water.level, inTank = Math.hypot((this.x - TANK.x) / TANK.rx, (this.z - TANK.z) / TANK.rz) < 1.02, g0 = W.H.at(this.x, this.z), depth = inTank && W.ground(this.x, this.z, this.y) <= g0 + 0.01 ? water - g0 : 0; this.swim = depth > 0.85;
    const run = (a.run || !!a.fast) && mv && !this.crouch, b = s.tr.wind ? SPEED.boot : SPEED; let v = mv ? (this.crouch ? SPEED.crouch : a.slow ? SPEED.slow : a.fast ? b.fast : run ? b.run : b.walk) : 0; v *= 1 - Math.max(0, load - 0.75) * 0.3; if (depth > 0.2) v = Math.min(v, this.swim ? 2.6 : 3.4); if (this.room) v = Math.min(v, 3.6); if (!this.grounded) v = Math.min(v, this.cap);
    let dx = 0, dz = 0; if (mv) { const sn = Math.sin(camYaw), cs = Math.cos(camYaw); dx = -a.x * cs - a.y * sn; dz = a.x * sn - a.y * cs; const t = Math.atan2(dx, dz); let d = t - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); this.yaw += d * Math.min(1, dt * 11); }
    const k = Math.min(1, dt * (mv ? 9 : 14) * (this.grounded ? 1 : 0.3)); this.vx += (dx * v - this.vx) * k; this.vz += (dz * v - this.vz) * k; const n = { x: this.x + this.vx * dt, z: this.z + this.vz * dt };
    for (const q of npcs) { if (!q.visible) continue; const ex = n.x - q.x, ez = n.z - q.z, l = Math.hypot(ex, ez), m = q.r ?? 0.5; if (l < m && l > 0.001) { n.x = q.x + (ex / l) * m; n.z = q.z + (ez / l) * m; } }
    stepSplit(this.x, this.z, n, 0.14, (q) => W.col.resolve(q, this.r, this.y, this.h)); n.x = Math.max(-575, Math.min(575, n.x)); n.z = Math.max(-575, Math.min(575, n.z));
    // තද බෑවුම් සහ ගැඹුරු දියපාර
    const gn = W.ground(n.x, n.z, this.y), md = Math.hypot(n.x - this.x, n.z - this.z); if (this.grounded && md > 1e-4 && (gn - this.y) / md > 1.5 && gn - this.y > 0.06 && gn <= W.H.at(n.x, n.z) + 0.01) { const tx = { x: n.x, z: this.z }, tz = { x: this.x, z: n.z }; const up = (q: { x: number; z: number }) => W.ground(q.x, q.z, this.y) - this.y; if (up(tx) < 0.05) Object.assign(n, tx); else if (up(tz) < 0.05) Object.assign(n, tz); else { n.x = this.x; n.z = this.z; } }
    const moved = Math.hypot(n.x - this.x, n.z - this.z); this.speed += (moved / dt - this.speed) * Math.min(1, dt * 12); this.x = n.x; this.z = n.z;
    let g = W.ground(this.x, this.z, this.y); if (this.swim) g = Math.max(g, water - 0.95); if (this.grounded && this.vy <= 0) { if (this.y - g > 0.6) { this.grounded = false; this.coyote = 0.12; this.cap = 99; } else { this.y += (g - this.y) * Math.min(1, dt * 20); this.vy = 0; } } if (!this.grounded) { this.coyote -= dt; this.air += dt; if (!this.hold && this.vy > 2.6 && this.air > 0.05) this.vy = 2.6; if (this.vy > 0 && W.col.solid(this.x, this.y + this.h + 0.12, this.z)) this.vy = 0; this.vy -= SPEED.g * dt; this.y += this.vy * dt; if (this.y <= g) { this.y = g; this.grounded = true; this.vy = 0; } }
    if (this.grounded && moved > 0) { this.steps += moved; if (this.steps > (run ? 2.1 : 1)) { this.steps = 0; this.onStep(depth > 0.05 ? 'water' : W.col.floorAt(this.x, this.z, this.y + 0.1) > g0 + 0.05 ? 'floor' : 'soil'); } }
  }
}
