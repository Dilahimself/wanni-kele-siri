import type { World } from '../world/world';
import type { GameState } from '../core/state';
import { clamp } from '../core/state';
import { TANK } from '../world/layout';
export const SPEED = { slow: 1.5, walk: 2.6, run: 5.2, crouch: 1.1 };
/** තත්පරයට ස්ථිර පියවර 60කින් ගණනය වන චලනය */
export class Player {
  x = 0; y = 0; z = 0; px = 0; py = 0; pz = 0; vy = 0; yaw = 0; speed = 0; vx = 0; vz = 0; grounded = true; crouch = false; swim = false; readonly r = 0.27; readonly h = 1.3; steps = 0; onStep: (surf: 'soil' | 'water' | 'floor') => void = () => {};
  constructor(private w: World) {}
  place(x: number, z: number, yaw: number) { this.x = this.px = x; this.z = this.pz = z; this.yaw = yaw; this.y = this.py = this.w.ground(x, z, this.w.H.at(x, z) + 0.5); this.vy = this.vx = this.vz = this.speed = 0; }
  jump(s: GameState) { if (this.grounded && !this.swim && s.needs.stamina > 6) { this.vy = 4.3; this.grounded = false; s.needs.stamina = clamp(s.needs.stamina - 4); } }
  step(dt: number, a: { x: number; y: number; run: boolean; slow: boolean }, camYaw: number, s: GameState, load: number, lock: boolean, npcs: { x: number; z: number; visible: boolean; r?: number }[]) {
    this.px = this.x; this.py = this.y; this.pz = this.z; const W = this.w, mv = !lock && (a.x !== 0 || a.y !== 0), water = W.water.level, inTank = Math.hypot((this.x - TANK.x) / TANK.rx, (this.z - TANK.z) / TANK.rz) < 1.02, g0 = W.H.at(this.x, this.z), depth = inTank && W.ground(this.x, this.z, this.y) <= g0 + 0.01 ? water - g0 : 0; this.swim = depth > 0.85;
    const run = a.run && mv && s.needs.stamina > 1 && !this.crouch; let v = mv ? (this.crouch ? SPEED.crouch : run ? SPEED.run : a.slow ? SPEED.slow : SPEED.walk) : 0; v *= 1 - Math.max(0, load - 0.6) * 0.5; if (depth > 0.2) v *= this.swim ? 0.42 : 0.65; else if (s.weather.wet > 0.6 && W.H.roadD[W.H.k(this.x, this.z)] > 0) v *= 0.88; if (s.needs.rest < 10 || s.needs.food < 5 || s.needs.water < 5) v *= 0.8;
    const st = s.needs; st.stamina = clamp(st.stamina + dt * (this.swim && mv ? -5 : run ? -6 : mv ? 3 : 8) * (st.protein > 50 && !run ? 1.15 : 1));
    let dx = 0, dz = 0; if (mv) { const sn = Math.sin(camYaw), cs = Math.cos(camYaw); dx = -a.x * cs - a.y * sn; dz = a.x * sn - a.y * cs; const t = Math.atan2(dx, dz); let d = t - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); this.yaw += d * Math.min(1, dt * 11); }
    const k = Math.min(1, dt * (mv ? 11 : 14) * (this.grounded ? 1 : 0.25)); this.vx += (dx * v - this.vx) * k; this.vz += (dz * v - this.vz) * k; const n = { x: this.x + this.vx * dt, z: this.z + this.vz * dt };
    for (const q of npcs) { if (!q.visible) continue; const ex = n.x - q.x, ez = n.z - q.z, l = Math.hypot(ex, ez), m = q.r ?? 0.5; if (l < m && l > 0.001) { n.x = q.x + (ex / l) * m; n.z = q.z + (ez / l) * m; } }
    W.col.resolve(n, this.r, this.y, this.h); n.x = Math.max(-575, Math.min(575, n.x)); n.z = Math.max(-575, Math.min(575, n.z));
    // තද බෑවුම් සහ ගැඹුරු දියපාර
    const gn = W.ground(n.x, n.z, this.y), md = Math.hypot(n.x - this.x, n.z - this.z); if (this.grounded && md > 1e-4 && (gn - this.y) / md > 1.5 && gn - this.y > 0.06 && gn <= W.H.at(n.x, n.z) + 0.01) { const tx = { x: n.x, z: this.z }, tz = { x: this.x, z: n.z }; const up = (q: { x: number; z: number }) => W.ground(q.x, q.z, this.y) - this.y; if (up(tx) < 0.05) Object.assign(n, tx); else if (up(tz) < 0.05) Object.assign(n, tz); else { n.x = this.x; n.z = this.z; } }
    const moved = Math.hypot(n.x - this.x, n.z - this.z); this.speed += (moved / dt - this.speed) * Math.min(1, dt * 12); this.x = n.x; this.z = n.z;
    let g = W.ground(this.x, this.z, this.y); if (this.swim) g = Math.max(g, water - 0.95); if (this.grounded && this.vy <= 0) { if (this.y - g > 0.6) this.grounded = false; else { this.y += (g - this.y) * Math.min(1, dt * 20); this.vy = 0; } } if (!this.grounded) { this.vy -= 12.5 * dt; this.y += this.vy * dt; if (this.y <= g) { this.y = g; this.grounded = true; this.vy = 0; } }
    if (this.grounded && moved > 0) { this.steps += moved; if (this.steps > (run ? 1.5 : 0.95)) { this.steps = 0; this.onStep(depth > 0.05 ? 'water' : W.col.floorAt(this.x, this.z, this.y + 0.1) > g0 + 0.05 ? 'floor' : 'soil'); } }
  }
}
