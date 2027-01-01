import { DEF_K, TRAIL, VEH, type VDef, type VKind } from '../data/vehicles';
import type { World } from '../world/world';
import { JLOT, KAMATHA, onStrip, SHOP, SLOT, TANK, type P } from '../world/layout';
import { capKg, hasKit } from '../systems/road';
import type { VState } from '../systems/road';
export type { VState };
export interface DriveIn { thr: number; brk: number; steer: number; hand: boolean; /** පාර දිගේ යන ආධාරකයේ රෝද කෝණය */ ang?: number }
/** ලොකු රථවලට යන්න පුළුවන් අංගන */
const YARDS: P[] = [JLOT, SLOT, KAMATHA, SHOP];
export const SURF = { tar: 1, gravel: 0.8, wetTar: 0.72, mud: 0.45, field: 0.5 } as const;
/** බර අනුපාතය r සමඟ ත්වරණ සහ තිරිංග අගයන් (09.3) */
/** වේගයේ කොටස අනුව ඇදීම. u = වේගය / උපරිමය. CT 100: 400 දක්වා තත්පර 2.6, එතැනින් 1,050ට තව 3ක් (10×). */
const pull = (d: VDef, u: number) => (u >= 1 ? 0 : d.si === 'CT 100' ? (u < 0.38 ? 0.9 : Math.max(0.3, 1.62 * (1 - ((u - 0.38) / 0.62) ** 5))) : Math.max(0.14, 1 - u * u));
export const accelOf = (d: VDef, g: number, r: number, v: number, K = 1) => ((d.acc * g) / (1 + 0.6 * r)) * pull(d, v / ((d.kmh / 3.6) * K)) * K;
export const brakeOf = (d: VDef, g: number, r: number) => (d.brk * g) / (1 + 0.35 * r);
export const stopDist = (d: VDef, v: number, g: number, r: number) => (v * v) / (2 * brakeOf(d, g, r));
export const fuelUse = (d: VDef, m: number, r: number) => (m / 1000) * d.fuel * (1 + 0.3 * r);
/** ගියරය: වේගය අනුව. නවතා තිබේ නම් 1. */
export const gearOf = (k: VKind, kmh: number) => { const d = VEH[k], n = k === 'ct100' || k === 'moto' ? 4 : k === 'cycle' || k === 'cart' || k === 'scooter' || k === 'moped' ? 1 : 4; if (n === 1) return 1; const t = kmh / d.kmh; return t < 0.2 ? 1 : t < 0.42 ? 2 : t < 0.68 ? 3 : 4; };
/** ස්වයංක්‍රීය මාරුව. පහළට මාරු වෙන්නේ වේගය 18%ක් අඩු වුණාම, නැත්නම් සීමාව ළඟ ගියර් එහෙට මෙහෙට පනිනවා. */
export const autoGear = (k: VKind, kmh: number, cur: number) => { const up = gearOf(k, kmh); return up > cur ? up : Math.min(cur, gearOf(k, kmh * 1.22)); };
/** වේග පාලන කලාප: ඇතුළු වීමට පෙරම අඩු වේ */
export interface Zone { x: number; z: number; r: number; kmh: number; on?: () => boolean }
export function zoneLimit(x: number, z: number, zs: Zone[], b = 1.6) { let m = 1e3; for (const q of zs) { if (q.on && !q.on()) continue; const d = Math.max(0, Math.hypot(x - q.x, z - q.z) - q.r), v = q.kmh / 3.6; m = Math.min(m, Math.sqrt(v * v + 2 * b * d)); } return m; }
/** k² තිරිංගවලින් ක්‍රීඩකයාට හුරු කොටස විතරක් කලින් බලන පාලනයට ගනී */
export const softBrake = (d: VDef, g: number, r: number, K: number) => Math.min(70, brakeOf(d, g, r) * Math.min(12, K * K));
/** ඉදිරියේ කෙනෙක් සිටී නම් ආරක්ෂිත උපරිම වේගය */
export function guard(x: number, z: number, yaw: number, dir: number, d: VDef, g: number, r: number, ppl: { x: number; z: number; r?: number }[], K = 1, far = 34, back = 0) {
  let m = 1e3; const sx = Math.sin(yaw) * dir, cz = Math.cos(yaw) * dir, b = softBrake(d, g, r, K) * 0.85, nose = d.l / 2 + back;
  for (const p of ppl) { const dx = p.x - x, dz = p.z - z, rr = p.r ?? 0.25, a = dx * sx + dz * cz - nose - rr + 0.25, lat = Math.abs(dx * cz - dz * sx); if (a < -nose * 0.6 || a > far || lat > d.w / 2 + 0.3 + rr + Math.min(1.7, a * 0.05)) continue; m = Math.min(m, Math.sqrt(Math.max(0, 2 * b * (a - 1.1)))); if (a < 1.1) m = 0; }
  return m;
}
/** ඉදිරි පාරේ වංගු සහ කෙළවර අනුව වේගය. pts: පාර, i: ළඟම ලක්ෂ්‍යය, f: යන දිශාව */
export function bendLimit(pts: P[], i: number, f: 1 | -1, v: number, b: number, lat: number, loop: boolean, endV = 7) {
  let m = 1e3, s = 0; const n = pts.length, at = (j: number): P | null => (loop ? pts[((j % (n - 1)) + (n - 1)) % (n - 1)] : pts[j] ?? null), far = (v * v) / (2 * b) + v * 0.5 + 14;
  for (let j = i; s < far; j += f) { const p = at(j), q = at(j + f); if (!p || !q) { m = Math.min(m, Math.sqrt(endV * endV + 2 * b * Math.max(0, s - 8))); break; } const o = at(j - 2 * f) ?? p, e = at(j + 2 * f) ?? q, a0 = Math.atan2(p[0] - o[0], p[1] - o[1]), a1 = Math.atan2(e[0] - p[0], e[1] - p[1]); if (o !== p) { const da = Math.abs(Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0))), L = (Math.hypot(p[0] - o[0], p[1] - o[1]) + Math.hypot(e[0] - p[0], e[1] - p[1])) / 2; if (da > 0.02) { const vc = Math.max(5.5, Math.sqrt((lat * L) / da)); m = Math.min(m, Math.sqrt(vc * vc + 2 * b * Math.max(0, s - 4))); } } s += Math.hypot(q[0] - p[0], q[1] - p[1]); }
  return m;
}
export interface Pose { x: number; z: number; yaw: number }
type Obst = { x: number; z: number; r?: number };
export class Drive {
  v = 0; steer = 0; lean = 0; dir: 1 | -1 = 1; dist = 0; wheel = 0; y = 0; pitch = 0; hand = false; skid = false; hit = 0; surf = 'gravel'; blocked = ''; px = 0; pz = 0; py = 0; pyaw = 0; gear = 1; out = false; /** R එබුවාම නවතින තුරු බලා සිටින දිශාව */ want: 0 | 1 | -1 = 0; /** පැඩල් අතහරින තුරු */ lock = false; touch = 0; jack = false; still = 0; stuck = false; good: Pose[] = []; tr = 0;
  private gx = 0; private gz = 0; private sx0 = 0; private sz0 = 0; readonly K: () => number; readonly off: [number, number][];
  readonly d: VDef;
  constructor(public s: VState, public kind: VKind, private w: World) { this.d = VEH[kind]; this.y = this.py = w.ground(s.x, s.z, w.H.at(s.x, s.z) + 0.6); this.px = s.x; this.pz = s.z; this.pyaw = s.yaw; this.tr = TRAIL[kind] ? s.tr ?? 0 : 0; this.K = () => (this.dir < 0 ? 1 : s.k ?? DEF_K); const L = Math.max(0, this.d.l / 2 - this.d.w / 2), n = L > 0.3 ? Math.ceil((2 * L) / (this.d.w * 0.8)) + 1 : 1; this.off = Array.from({ length: n }, (_, i) => [n === 1 ? 0 : -L + (2 * L * i) / (n - 1), (this.d.w / 2) * 0.92]); }
  /** රෝද යට ග්‍රහණය */
  grip(x: number, z: number, wet: number, track: (x: number, z: number) => boolean): number {
    const H = this.w.H, k = H.k(x, z); let g: number; if (track(x, z)) { g = wet > 0.5 ? SURF.wetTar : SURF.tar; this.surf = 'tar'; } else if (H.roadD[k] < 0.6 || this.w.col.floorAt(x, z, this.y + 0.5) > H.at(x, z) - 0.05) { g = wet > 0.6 ? 0.6 : SURF.gravel; this.surf = 'gravel'; } else { g = wet > 0.5 ? SURF.mud : SURF.field; this.surf = wet > 0.5 ? 'mud' : 'field'; }
    if (g < 0.62 && hasKit(this.s, this.kind, 'mud')) g = 0.62; return this.kind === 'tractor' || this.kind === 'harvester' || this.kind === 'hand' ? Math.max(0.65, g) : g;
  }
  private bad(x: number, z: number, y = this.y): string {
    if (onStrip(x)) return ''; const H = this.w.H, k = H.k(x, z), fl = this.w.col.floorAt(x, z, y + 0.6), hg = H.at(x, z); if (Math.abs(x) > 588 || Math.abs(z) > 588) return 'ගම් සීමාව මෙතනින් ඉවරයි.';
    if (fl < hg - 0.05) { if (H.streamD[k] < 4.4) return 'දියපාරෙන් පදවන්න බෑ. පාලමෙන් යන්න.'; if (Math.hypot((x - TANK.x) / TANK.rx, (z - TANK.z) / TANK.rz) < 1.03 && hg < this.w.water.level + 0.12) return 'වැවට පදවන්න බෑ.'; if (H.canalD[k] < 1.3) return 'ඇළ හරහා යන්න බෑ. බෝක්කුවෙන් යන්න.'; }
    if (!this.d.field && H.fieldIx[k] >= 0 && H.roadD[k] > 0.2) return 'වෙලට මේ රථය දාන්න බෑ.'; if (this.d.big && !this.d.field && H.roadD[k] > 12 && this.kind !== 'cab' && !YARDS.some((q) => Math.hypot(x - q[0], z - q[1]) < 27)) return 'මේ ලොකු රථයට පටු තැන් හරියන්නේ නෑ.'; return '';
  }
  /** සම්පූර්ණ හැඩය (ට්‍රේලරයත්) බිත්තිවලින් එළියට තල්ලු වෙන ප්‍රමාණය */
  private push(x: number, z: number, yaw: number, tr = this.tr, y = this.y) {
    let ox = 0, oz = 0, m = 0, at = 0; const t = (px: number, pz: number, r: number, o: number) => { const p = { x: px, z: pz }; this.w.col.resolve(p, r, y + 0.25, this.d.h - 0.3); const ex = p.x - px, ez = p.z - pz, e = Math.hypot(ex, ez); if (e > m) { m = e; ox = ex; oz = ez; at = o; } };
    for (const [o, r] of this.off) t(x + Math.sin(yaw) * o, z + Math.cos(yaw) * o, r, o); const T = TRAIL[this.kind]; if (T) { const px = x + Math.sin(yaw) * T.at, pz = z + Math.cos(yaw) * T.at, a = yaw + tr; for (const q of [0.75, T.len * 0.62 + 0.45, T.len + 0.45 - T.w * 0.4]) t(px - Math.sin(a) * q, pz - Math.cos(a) * q, T.w * 0.42, -9); } return { ox, oz, m, at };
  }
  /** පැඩල් දෙක D/R අනුව. R එබුවම නවතිනකන් තිරිංග, ඊට පස්සේ පැඩල් අතහැර ආයෙ එබිය යුතුයි. */
  pedals(w: number, s: number, steer: number, hand: boolean): DriveIn {
    if (this.want) { if (this.v > 0.14) return { thr: 0, brk: 1, steer, hand }; this.v = 0; this.dir = this.want; this.want = 0; this.lock = true; }
    if (this.lock) { if (w || s) return { thr: 0, brk: 1, steer, hand }; this.lock = false; } if (this.dir > 0) return { thr: w, brk: s, steer, hand };
    if (w) { this.want = 1; return { thr: 0, brk: 1, steer, hand }; } return { thr: s, brk: s ? 0 : 1, steer, hand };
  }
  /** R */ shift() { this.want = this.want ? 0 : this.dir > 0 ? -1 : 1; if (this.want === this.dir) this.want = 0; }
  /** ස්ථිර පියවර. load: දළ කිලෝ. cap: කලාප හා මිනිසුන් අනුව වේග සීමාව (m/s) */
  step(dt: number, i: DriveIn, load: number, wet: number, cap: number, track: (x: number, z: number) => boolean) {
    const s = this.s, d = this.d, K = this.K(); this.px = s.x; this.pz = s.z; this.py = this.y; this.pyaw = s.yaw; const r = Math.min(1, load / capKg(s, this.kind)), g = this.grip(s.x, s.z, wet, track), sx = Math.sin(s.yaw), cz = Math.cos(s.yaw), h1 = this.w.ground(s.x + sx * d.wb * 0.5, s.z + cz * d.wb * 0.5, this.y + 0.5), h0 = this.w.ground(s.x - sx * d.wb * 0.5, s.z - cz * d.wb * 0.5, this.y + 0.5), grade = Math.max(-0.5, Math.min(0.5, (h1 - h0) / d.wb));
    this.pitch += (Math.atan(grade) - this.pitch) * Math.min(1, dt * 9); this.out = d.fuel > 0 && s.fuel <= 0; const rough = this.surf === 'field' || this.surf === 'mud', max = this.dir < 0 ? d.rev / 3.6 : (d.kmh / 3.6) * (rough ? Math.min(K, 1.5) : K), slow = rough ? (d.field ? 0.75 : 0.5) : 1; let lim = Math.min(cap, max * slow); if (this.surf === 'field' && this.kind === 'cycle') lim = Math.min(lim, 1.9);
    // k ගුණයක ත්වරණය, k² ගුණයක තිරිංග: එකම සාපේක්ෂ වේගයෙන් එකම දුරකදී නවතී
    const b0 = brakeOf(d, g, r), b = K === 1 ? b0 : Math.min(b0 * K * K, Math.max(b0 * 1.5, this.v / 0.08)); let a = 0; const go = i.thr > 0 && !this.out && !this.hand; if (go) a += this.dir < 0 ? (d.acc * g * 0.6) / (1 + 0.6 * r) : accelOf(d, g, r, this.v, K) * i.thr; a -= 9.81 * K * Math.sin(Math.atan(grade)) * this.dir * (this.v > 0.05 || i.thr > 0 ? 0.55 : 0); const braking = i.brk > 0 || i.hand || this.hand; a -= this.v > 0.01 && !braking ? (this.out ? 1.4 * K : i.thr > 0 ? 0.03 * K : ((this.kind === 'cycle' ? 0.12 : 0.75) + (this.v / K) * 0.012) * K) : 0;
    let v = this.v + a * dt; if (braking) v = Math.max(0, v - b * Math.max(i.brk, i.hand || this.hand ? 1 : 0) * dt); if (v > lim) v = Math.max(lim, Math.min(v, this.v - Math.max(b, 2) * dt)); this.v = Math.max(0, v); if (this.v < 0.04 && i.thr <= 0) this.v = 0;
    // හැසිරවීම: අවම අරය සහ වේගයට අනුව පාර්ශ්වික ග්‍රහණ සීමාව
    const hard = 1 + (Math.min(6, K * K) - 1) * Math.min(1, this.v / 20), m0 = Math.atan(d.wb / d.R), lat = 0.52 * 9.81 * g * hard * (this.kind === 'tuk' ? 0.72 : 1), m1 = Math.atan((d.wb * lat) / Math.max(1, this.v * this.v)), m = Math.min(m0, m1); this.skid = m1 < m0 && Math.abs(i.steer) > 0.9 && this.v > 7 && g < 0.6; if (this.skid) this.v = Math.max(0, this.v - 1.6 * dt); const want = i.ang !== undefined ? Math.max(-m, Math.min(m, i.ang)) : Math.max(-1, Math.min(1, i.steer)) * m; this.steer += (want - this.steer) * Math.min(1, dt * (i.ang !== undefined ? 12 : d.two ? 7 : d.big ? 3.6 : 5.5)); if (Math.abs(this.steer) > m) this.steer = Math.sign(this.steer) * m;
    const wr = ((this.v * this.dir) / d.wb) * Math.tan(this.steer); this.lean += ((d.two ? Math.atan((this.v * wr) / (9.81 * hard)) : (-(this.v * wr) / hard) * (this.kind === 'tuk' ? 0.02 : 0.012)) - this.lean) * Math.min(1, dt * 6);
    // ගිය මඟ මුළුමනින්ම පරීක්ෂා කරන කුඩා පියවර. වේගය කීයක් වුණත් තුනී බිත්තියක්වත් මඟහැරෙන්නේ නෑ.
    this.hit = 0; this.blocked = ''; this.touch = Math.max(0, this.touch - dt); this.jack = false; const N = Math.max(1, Math.ceil((this.v * dt) / 0.28)), h = dt / N, L = Math.max(0, d.l / 2 - d.w / 2); let mv = 0; const bump = (vn: number) => { if (this.touch <= 0) this.hit = Math.max(this.hit, vn); this.touch = 0.35; };
    for (let n = 0; n < N && this.v > 0; n++) {
      const ds = this.v * this.dir * h; let yaw = s.yaw + (ds / d.wb) * Math.tan(this.steer), tr = this.tr; if (TRAIL[this.kind]) { tr += -(ds * Math.sin(tr)) / 2.6 - (yaw - s.yaw); if (this.dir < 0 && Math.abs(tr) > 1.05 && Math.abs(tr) > Math.abs(this.tr)) { this.jack = true; this.v = 0; break; } tr = Math.max(-1.25, Math.min(1.25, tr)); }
      const nx = s.x + Math.sin(yaw) * ds, nz = s.z + Math.cos(yaw) * ds, bad = this.bad(nx + Math.sin(yaw) * L * this.dir, nz + Math.cos(yaw) * L * this.dir) || this.bad(nx, nz); if (bad) { /* නොපෙනෙන සීමාවක්: නවතී, හානියක් නැත */ this.blocked = bad; bump(Math.min(1, this.v)); this.v = 0; break; }
      const q = this.push(nx, nz, yaw, tr); let X = nx, Z = nz; if (q.m > 0.002) {
        const into = Math.max(0, -((q.ox * Math.sin(yaw) + q.oz * Math.cos(yaw)) * this.dir) / q.m); X += q.ox; Z += q.oz; if (into > 0.05) { bump(this.v * into); this.v *= Math.sqrt(Math.max(0, 1 - into * into)) * (1 - into * 0.05); } else this.touch = Math.max(this.touch, 0.12);
        // තාප්පය දිගේ හැරෙන්න. හැරීමෙන් රථය වෙන දෙයක් ඇතුළට යනවා නම් හැරෙන්නේ නෑ.
        const y1 = yaw; if (into < 0.97 && q.at !== -9 && q.at * this.dir > 0.05) { const side = q.ox * Math.cos(yaw) - q.oz * Math.sin(yaw); yaw += Math.sign(side) * Math.sign(q.at) * Math.min(0.03, Math.abs(ds) * 0.25 + 0.002); }
        let again = this.push(X, Z, yaw, tr).m; if (again > 0.02 && yaw !== y1) { yaw = y1; again = this.push(X, Z, yaw, tr).m; } if (again > 0.02 && again > this.push(s.x, s.z, s.yaw, this.tr).m - 1e-4) { bump(this.v); this.v = 0; break; }
      }
      const gy = this.w.ground(X, Z, this.y + 0.35); if (gy - this.y > 0.5) { bump(this.v); this.v = 0; break; } const one = Math.hypot(X - s.x, Z - s.z); mv += Math.min(one, Math.abs(ds) + 1e-6); s.x = X; s.z = Z; s.yaw = yaw; this.tr = tr; this.y += (gy - this.y) * Math.min(1, Math.max(h * 14, one * 1.2));
    }
    if (TRAIL[this.kind]) s.tr = this.tr; this.dist += mv; this.wheel += (mv / d.wheel) * this.dir; if (d.fuel) s.fuel = Math.max(0, s.fuel - fuelUse(d, mv, r)); if (mv && this.surf !== 'tar') s.cond = Math.max(0, s.cond - mv * 0.0006); if (this.hit > 2) s.cond = Math.max(0, s.cond - Math.min(25, this.hit * 0.9));
    if (!mv) this.y += (this.w.ground(s.x, s.z, this.y + 0.35) - this.y) * Math.min(1, dt * 14); this.gear = gearOf(this.kind, (this.v * 3.6) / K); if (i.hand) this.hand = this.v < 0.3 || this.hand;
    // හිරවීම: පැඩලය තද කරලා තත්පර 1.2ක් යද්දීත් මීටර් 0.25ක්වත් ගිහින් නෑ
    if (go && !braking && cap > 0.6) { if (Math.hypot(s.x - this.sx0, s.z - this.sz0) > 0.25) { this.sx0 = s.x; this.sz0 = s.z; this.still = 0; this.stuck = false; } else { this.still += dt; if (this.still > 1.2) this.stuck = true; } } else if (!this.jack) this.still = 0; if (this.stuck && Math.hypot(s.x - this.sx0, s.z - this.sz0) > 1) this.stuck = false;
    if (!this.touch && this.v > 0 && Math.hypot(s.x - this.gx, s.z - this.gz) >= 5 && (onStrip(s.x) || this.w.H.roadD[this.w.H.k(s.x, s.z)] < 0)) { this.gx = s.x; this.gz = s.z; this.good.push({ x: s.x, z: s.z, yaw: s.yaw }); if (this.good.length > 20) this.good.shift(); }
  }
  /** මේ තැන රථයට (ට්‍රේලරයත් එක්ක) හිස්ද? */
  clear(x: number, z: number, yaw: number, obs: Obst[], tr = 0, y = this.w.ground(x, z, this.w.H.at(x, z) + 0.6)) {
    const L = Math.max(0, this.d.l / 2 - this.d.w / 2); for (const o of [0, L, -L]) if (this.bad(x + Math.sin(yaw) * o, z + Math.cos(yaw) * o, y)) return false; if (this.push(x, z, yaw, tr, y).m > 0.02) return false; for (const o of [L, -L]) if (Math.abs(this.w.ground(x + Math.sin(yaw) * o, z + Math.cos(yaw) * o, y + 0.5) - y) > 0.3 + L * 0.3) return false; const T = TRAIL[this.kind], C = this.off.map(([o, r]) => [x + Math.sin(yaw) * o, z + Math.cos(yaw) * o, r]); if (T) for (const q of [1, T.len]) C.push([x + Math.sin(yaw) * (T.at - q), z + Math.cos(yaw) * (T.at - q), T.w / 2]); return !obs.some((p) => C.some((c) => Math.hypot(p.x - c[0], p.z - c[1]) < c[2] + (p.r ?? 0.3) + 0.05));
  }
  /** ඉදිරියට හෝ පසුපසට අවම මීටර් 3ක් යා හැකිද */
  room(p: Pose, obs: Obst[]) { return ([1, -1] as const).some((k) => [1, 2, 3].every((q) => this.clear(p.x + Math.sin(p.yaw) * q * k, p.z + Math.cos(p.yaw) * q * k, p.yaw, obs))); }
  /** මුදාගැනීමේ තැන: මුලින් මීටර් 0.5–3 ඇතුළත, නැත්නම් අවසන් හොඳ පිහිටීම්, නැත්නම් අංගනයක්. බිත්ති හරහා නොයයි. */
  rescue(obs: Obst[], bays: Pose[]): (Pose & { how: 'near' | 'back' | 'bay' }) | null {
    const s = this.s, y0 = this.y, path = (a: number, D: number) => { for (let q = 0.1; q <= D; q += 0.15) { const p = { x: s.x + Math.sin(a) * q, z: s.z + Math.cos(a) * q }, c = { ...p }; this.w.col.resolve(c, 0.1, y0 + 0.25, 1.2); if (Math.hypot(c.x - p.x, c.z - p.z) > 0.005) return false; } return true; };
    for (let D = 0.5; D <= 3.01; D += 0.25) for (const t of [Math.PI, Math.PI / 2, -Math.PI / 2, 2.4, -2.4, 0, 0.8, -0.8]) { const a = s.yaw + t; if (!path(a, D)) continue; for (const e of [0, 0.35, -0.35, 0.8, -0.8]) { const p = { x: s.x + Math.sin(a) * D, z: s.z + Math.cos(a) * D, yaw: s.yaw + e }; if (Math.abs(this.w.ground(p.x, p.z, y0 + 0.5) - y0) < 0.7 && this.clear(p.x, p.z, p.yaw, obs) && this.room(p, obs)) return { ...p, how: 'near' }; } }
    for (const p of [...this.good].reverse()) if (this.clear(p.x, p.z, p.yaw, obs) && this.room(p, obs)) return { ...p, how: 'back' };
    for (const p of [...bays].sort((a, b) => Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(b.x - s.x, b.z - s.z))) for (const e of [0, Math.PI]) { const q = { ...p, yaw: p.yaw + e }; if (this.clear(q.x, q.z, q.yaw, obs) && this.room(q, obs)) return { ...q, how: 'bay' }; } return null;
  }
  /** එකම රථය අලුත් තැනකට. තොගය, හානි, ඉන්ධන වෙනස් නොවේ. */
  put(p: Pose) { const s = this.s; s.x = this.px = p.x; s.z = this.pz = p.z; s.yaw = this.pyaw = p.yaw; this.y = this.py = this.w.ground(p.x, p.z, this.w.H.at(p.x, p.z) + 0.6); this.v = this.steer = this.lean = this.hit = 0; this.tr = 0; if (TRAIL[this.kind]) s.tr = 0; this.want = 0; this.dir = 1; this.lock = true; this.stuck = this.jack = false; this.still = 0; this.sx0 = p.x; this.sz0 = p.z; s.down = false; }
  /** නවතා ඇති විට පමණක් දිශාව මාරු */
  flip() { if (this.v > 0.4) return false; this.v = 0; this.dir = this.dir > 0 ? -1 : 1; return true; }
}
/** බැසීමට ආරක්ෂිත පැත්තක් */
export function exitSpot(s: VState, d: VDef, w: World): { x: number; z: number } | null {
  if (onStrip(s.x)) return { x: s.x + 1.5, z: s.z }; for (const [a, o] of [[1, d.w / 2 + 0.55], [-1, d.w / 2 + 0.55], [0, d.l / 2 + 0.7]] as const) { const x = a ? s.x + Math.cos(s.yaw) * o * a : s.x - Math.sin(s.yaw) * o, z = a ? s.z - Math.sin(s.yaw) * o * a : s.z - Math.cos(s.yaw) * o, p = { x, z }, y0 = w.ground(s.x, s.z, w.H.at(s.x, s.z) + 0.6), y = w.ground(x, z, y0 + 0.5); w.col.resolve(p, 0.3, y, 1.4); if (Math.hypot(p.x - x, p.z - z) > 0.25 || Math.abs(y - y0) > 0.9) continue; const k = w.H.k(x, z); if (w.col.floorAt(x, z, y + 0.3) < w.H.at(x, z) - 0.05 && (w.H.streamD[k] < 4 || w.H.canalD[k] < 1)) continue; if (Math.hypot((x - TANK.x) / TANK.rx, (z - TANK.z) / TANK.rz) < 1.02 && w.H.at(x, z) < w.water.level) continue; return p; }
  return null;
}
