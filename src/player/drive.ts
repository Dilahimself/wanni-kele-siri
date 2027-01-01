import { VEH, type VDef, type VKind } from '../data/vehicles';
import type { World } from '../world/world';
import { JLOT, KAMATHA, SHOP, SLOT, TANK, type P } from '../world/layout';
import type { VState } from '../systems/road';
export type { VState };
export interface DriveIn { thr: number; brk: number; steer: number; hand: boolean }
/** ලොකු රථවලට යන්න පුළුවන් අංගන */
const YARDS: P[] = [JLOT, SLOT, KAMATHA, SHOP];
export const SURF = { tar: 1, gravel: 0.8, wetTar: 0.72, mud: 0.45, field: 0.5 } as const;
/** බර අනුපාතය r සමඟ ත්වරණ සහ තිරිංග අගයන් (09.3) */
export const accelOf = (d: VDef, g: number, r: number, v: number) => (d.acc * g / (1 + 0.6 * r)) * Math.max(0, 1 - (v / (d.kmh / 3.6)) ** 2);
export const brakeOf = (d: VDef, g: number, r: number) => (d.brk * g) / (1 + 0.35 * r);
export const stopDist = (d: VDef, v: number, g: number, r: number) => (v * v) / (2 * brakeOf(d, g, r));
export const fuelUse = (d: VDef, m: number, r: number) => (m / 1000) * d.fuel * (1 + 0.3 * r);
/** ගියරය: වේගය අනුව. නවතා තිබේ නම් 1. */
export const gearOf = (k: VKind, kmh: number) => { const d = VEH[k], n = k === 'ct100' || k === 'moto' ? 4 : k === 'cycle' || k === 'cart' || k === 'scooter' || k === 'moped' ? 1 : 4; if (n === 1) return 1; const t = kmh / d.kmh; return t < 0.2 ? 1 : t < 0.42 ? 2 : t < 0.68 ? 3 : 4; };
/** ස්වයංක්‍රීය මාරුව. පහළට මාරු වෙන්නේ වේගය 18%ක් අඩු වුණාම, නැත්නම් සීමාව ළඟ ගියර් එහෙට මෙහෙට පනිනවා. */
export const autoGear = (k: VKind, kmh: number, cur: number) => { const up = gearOf(k, kmh); return up > cur ? up : Math.min(cur, gearOf(k, kmh * 1.22)); };
/** වේග පාලන කලාප: ඇතුළු වීමට පෙරම අඩු වේ */
export interface Zone { x: number; z: number; r: number; kmh: number; on?: () => boolean }
export function zoneLimit(x: number, z: number, zs: Zone[]) { let m = 99; for (const q of zs) { if (q.on && !q.on()) continue; const d = Math.max(0, Math.hypot(x - q.x, z - q.z) - q.r), v = q.kmh / 3.6; m = Math.min(m, Math.sqrt(v * v + 2 * 1.6 * d)); } return m; }
/** ඉදිරියේ කෙනෙක් සිටී නම් ආරක්ෂිත උපරිම වේගය */
export function guard(x: number, z: number, yaw: number, dir: number, d: VDef, g: number, r: number, ppl: { x: number; z: number; r?: number }[]) {
  let m = 99; const sx = Math.sin(yaw) * dir, cz = Math.cos(yaw) * dir, b = brakeOf(d, g, r) * 0.85, nose = d.l / 2;
  for (const p of ppl) { const dx = p.x - x, dz = p.z - z, rr = p.r ?? 0.25, a = dx * sx + dz * cz - nose - rr + 0.25, lat = Math.abs(dx * cz - dz * sx); if (a < -nose * 0.6 || a > 34 || lat > d.w / 2 + 0.3 + rr + a * 0.05) continue; m = Math.min(m, Math.sqrt(Math.max(0, 2 * b * (a - 1.1)))); if (a < 1.1) m = 0; }
  return m;
}
export class Drive {
  v = 0; steer = 0; lean = 0; dir: 1 | -1 = 1; dist = 0; wheel = 0; y = 0; pitch = 0; hand = false; skid = false; hit = 0; surf = 'gravel'; blocked = ''; px = 0; pz = 0; py = 0; pyaw = 0; gear = 1; out = false;
  readonly d: VDef;
  constructor(public s: VState, public kind: VKind, private w: World) { this.d = VEH[kind]; this.y = this.py = w.ground(s.x, s.z, w.H.at(s.x, s.z) + 0.6); this.px = s.x; this.pz = s.z; this.pyaw = s.yaw; }
  /** රෝද යට ග්‍රහණය */
  grip(x: number, z: number, wet: number, track: (x: number, z: number) => boolean): number {
    const H = this.w.H, k = H.k(x, z); let g: number; if (track(x, z)) { g = wet > 0.5 ? SURF.wetTar : SURF.tar; this.surf = 'tar'; } else if (H.roadD[k] < 0.6 || this.w.col.floorAt(x, z, this.y + 0.5) > H.at(x, z) - 0.05) { g = wet > 0.6 ? 0.6 : SURF.gravel; this.surf = 'gravel'; } else { g = wet > 0.5 ? SURF.mud : SURF.field; this.surf = wet > 0.5 ? 'mud' : 'field'; }
    return this.kind === 'tractor' || this.kind === 'harvester' || this.kind === 'hand' ? Math.max(0.65, g) : g;
  }
  private bad(x: number, z: number): string {
    const H = this.w.H, k = H.k(x, z), fl = this.w.col.floorAt(x, z, this.y + 0.6), hg = H.at(x, z); if (Math.abs(x) > 588 || Math.abs(z) > 588) return 'ගම් සීමාව මෙතනින් ඉවරයි.';
    if (fl < hg - 0.05) { if (H.streamD[k] < 4.4) return 'දියපාරෙන් පදවන්න බෑ. පාලමෙන් යන්න.'; if (Math.hypot((x - TANK.x) / TANK.rx, (z - TANK.z) / TANK.rz) < 1.03 && hg < this.w.water.level + 0.12) return 'වැවට පදවන්න බෑ.'; if (H.canalD[k] < 1.3) return 'ඇළ හරහා යන්න බෑ. බෝක්කුවෙන් යන්න.'; }
    if (!this.d.field && H.fieldIx[k] >= 0) return 'වෙලට මේ රථය දාන්න බෑ.'; if (this.d.big && !this.d.field && H.roadD[k] > 12 && this.kind !== 'cab' && !YARDS.some((q) => Math.hypot(x - q[0], z - q[1]) < 27)) return 'මේ ලොකු රථයට පටු තැන් හරියන්නේ නෑ.'; return '';
  }
  /** ස්ථිර පියවර. load: දළ කිලෝ. cap: කලාප හා මිනිසුන් අනුව වේග සීමාව (m/s) */
  step(dt: number, i: DriveIn, load: number, wet: number, cap: number, track: (x: number, z: number) => boolean) {
    const s = this.s, d = this.d; this.px = s.x; this.pz = s.z; this.py = this.y; this.pyaw = s.yaw; const r = Math.min(1, load / d.kg), g = this.grip(s.x, s.z, wet, track), sx = Math.sin(s.yaw), cz = Math.cos(s.yaw), h1 = this.w.ground(s.x + sx * d.wb * 0.5, s.z + cz * d.wb * 0.5, this.y + 0.5), h0 = this.w.ground(s.x - sx * d.wb * 0.5, s.z - cz * d.wb * 0.5, this.y + 0.5), grade = Math.max(-0.5, Math.min(0.5, (h1 - h0) / d.wb));
    this.pitch += (Math.atan(grade) - this.pitch) * Math.min(1, dt * 9); this.out = d.fuel > 0 && s.fuel <= 0; const max = this.dir < 0 && d.two ? (this.kind === 'cycle' ? 4 : 6) / 3.6 : (d.kmh / 3.6) * (this.dir < 0 ? Math.min(0.22, 10 / d.kmh) : 1), slow = this.surf === 'field' || this.surf === 'mud' ? (d.field ? 0.75 : 0.5) : 1; let lim = Math.min(cap, max * slow); if (d.two && this.surf === 'field' && this.kind === 'cycle') lim = Math.min(lim, 1.9);
    const b = brakeOf(d, g, r); let a = 0; if (i.thr > 0 && !this.out && !this.hand) a += accelOf(d, g, r, this.v) * i.thr * (this.dir < 0 ? 0.6 : 1); a -= 9.81 * Math.sin(Math.atan(grade)) * this.dir * (this.v > 0.05 || i.thr > 0 ? 0.55 : 0); a -= this.v > 0.01 && !(i.brk > 0 || i.hand || this.hand) ? (this.kind === 'cycle' ? 0.12 : this.out ? 1.4 : i.thr > 0 ? 0.06 : 0.75) + this.v * 0.012 : 0;
    let v = this.v + a * dt; const br = i.brk > 0 || i.hand || this.hand ? b * Math.max(i.brk, i.hand || this.hand ? 1 : 0) : 0; if (br) v = Math.max(0, v - br * dt); if (v > lim) v = Math.max(lim, Math.min(v, this.v - Math.max(b, 2) * dt)); this.v = Math.max(0, v); if (this.v < 0.04 && i.thr <= 0) this.v = 0;
    // හැසිරවීම: අවම අරය සහ වේගයට අනුව පාර්ශ්වික ග්‍රහණ සීමාව
    const m0 = Math.atan(d.wb / d.R), lat = 0.52 * 9.81 * g * (this.kind === 'tuk' ? 0.72 : 1), m1 = Math.atan((d.wb * lat) / Math.max(1, this.v * this.v)), m = Math.min(m0, m1); this.skid = m1 < m0 && Math.abs(i.steer) > 0.9 && this.v > 7 && g < 0.6; if (this.skid) this.v -= 1.6 * dt; const want = Math.max(-1, Math.min(1, i.steer)) * m; this.steer += (want - this.steer) * Math.min(1, dt * (d.two ? 7 : d.big ? 3.6 : 5.5));
    const wr = (this.v * this.dir / d.wb) * Math.tan(this.steer); s.yaw += wr * dt; this.lean += ((d.two ? Math.atan((this.v * wr) / 9.81) : -(this.v * wr) * (this.kind === 'tuk' ? 0.02 : 0.012)) - this.lean) * Math.min(1, dt * 6);
    const nx = s.x + Math.sin(s.yaw) * this.v * this.dir * dt, nz = s.z + Math.cos(s.yaw) * this.v * this.dir * dt, L = Math.max(0, d.l / 2 - d.w / 2); this.hit = 0; this.blocked = '';
    const fx = nx + Math.sin(s.yaw) * L * this.dir, fz = nz + Math.cos(s.yaw) * L * this.dir; const bad = this.v > 0 ? this.bad(fx, fz) || this.bad(nx, nz) : '';
    if (bad) { this.blocked = bad; this.hit = this.v; this.v = 0; } else { let ox = 0, oz = 0; for (const o of L > 0.3 ? [L, -L] : [0]) { const p = { x: nx + Math.sin(s.yaw) * o, z: nz + Math.cos(s.yaw) * o }, q = { ...p }; this.w.col.resolve(p, d.w / 2 * 0.92, this.y + 0.25, d.h - 0.3); const ex = p.x - q.x, ez = p.z - q.z; if (Math.hypot(ex, ez) > Math.hypot(ox, oz)) { ox = ex; oz = ez; } } const push = Math.hypot(ox, oz), rise = this.w.ground(nx, nz, this.y + 0.35) - this.y; if (push > 0.002) { const into = -(ox * Math.sin(s.yaw) + oz * Math.cos(s.yaw)) * this.dir / push; if (into > 0.35) { this.hit = this.v * into; this.v *= 0.12; } } if (rise > 0.5) { this.hit = this.v; this.v = 0; } else { s.x = nx + ox; s.z = nz + oz; } }
    const mv = Math.hypot(s.x - this.px, s.z - this.pz); this.dist += mv; this.wheel += (mv / d.wheel) * this.dir; if (d.fuel) s.fuel = Math.max(0, s.fuel - fuelUse(d, mv, r)); if (mv && this.surf !== 'tar') s.cond = Math.max(0, s.cond - mv * 0.0006); if (this.hit > 2.5) s.cond = Math.max(0, s.cond - this.hit * 0.9);
    const gy = this.w.ground(s.x, s.z, this.y + 0.35); this.y += (gy - this.y) * Math.min(1, dt * 14); this.gear = gearOf(this.kind, this.v * 3.6); if (i.hand) this.hand = this.v < 0.3 || this.hand;
  }
  /** නවතා ඇති විට පමණක් දිශාව මාරු */
  flip() { if (this.v > 0.4) return false; this.v = 0; this.dir = this.dir > 0 ? -1 : 1; return true; }
}
/** බැසීමට ආරක්ෂිත පැත්තක් */
export function exitSpot(s: VState, d: VDef, w: World): { x: number; z: number } | null {
  for (const [a, o] of [[1, d.w / 2 + 0.55], [-1, d.w / 2 + 0.55], [0, d.l / 2 + 0.7]] as const) { const x = a ? s.x + Math.cos(s.yaw) * o * a : s.x - Math.sin(s.yaw) * o, z = a ? s.z - Math.sin(s.yaw) * o * a : s.z - Math.cos(s.yaw) * o, p = { x, z }, y0 = w.ground(s.x, s.z, w.H.at(s.x, s.z) + 0.6), y = w.ground(x, z, y0 + 0.5); w.col.resolve(p, 0.3, y, 1.4); if (Math.hypot(p.x - x, p.z - z) > 0.25 || Math.abs(y - y0) > 0.9) continue; const k = w.H.k(x, z); if (w.col.floorAt(x, z, y + 0.3) < w.H.at(x, z) - 0.05 && (w.H.streamD[k] < 4 || w.H.canalD[k] < 1)) continue; if (Math.hypot((x - TANK.x) / TANK.rx, (z - TANK.z) / TANK.rz) < 1.02 && w.H.at(x, z) < w.water.level) continue; return p; }
  return null;
}
