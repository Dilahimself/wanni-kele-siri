import * as THREE from 'three';
import type { World } from '../world/world';
import { BUSSTOP, ROADS, smooth, type P } from '../world/layout';
import { VEH, type VKind } from '../data/vehicles';
import { buildVehicle, SEAT, type VehModel } from '../world/vehmodels';
import { brakeOf, guard } from '../player/drive';
import { Animator } from './humanoid';
import { crowdRig } from './crowd';
const rd = (i: string) => ROADS.find((r) => r.id === i)!.pts, rev = (p: P[]) => [...p].reverse(), J = (a: P[], b: P[]): P[] => smooth([...a, ...b.slice(1)], 3).filter((p) => Math.abs(p[0]) < 585 && Math.abs(p[1]) < 585);
/** ගමන් මාර්ග. සියල්ල හන්දියෙන් යයි; ආපසු එන්නේ අනිත් පැත්තෙන්. */
export const LINES_T: P[][] = [J(rev(rd('west')), rd('south')), J(rev(rd('south')), rd('east').slice(0, -1)), J(rev(rd('bund')), rd('west')), J(rev(rd('east').slice(0, -1)), rd('west')), J(rev(rd('home')).slice(4), rd('south').slice(0, 5))];
interface Def { kind: VKind; col: string; line: number; at: number; look: number; on: (h: number) => boolean; name: string }
const day = (a: number, b: number) => (h: number) => (a < b ? h >= a && h < b : h >= a || h < b);
export const AI: Def[] = [
  { kind: 'cycle', col: '#3a4a7a', line: 4, at: 60, look: 2, on: day(5.3, 9), name: 'කිරි පාපැදිය' }, { kind: 'bus', col: '#a8322a', line: 0, at: 240, look: 0, on: day(5.5, 20.5), name: 'මැදවච්චිය බස් එක' }, { kind: 'tuk', col: '#c8322a', line: 3, at: 120, look: 1, on: day(6, 22), name: 'ත්‍රිරෝද රථයක්' }, { kind: 'van', col: '#f0d9a0', line: 1, at: 330, look: 3, on: day(5.4, 10), name: 'පාන් වෑන් එක' }, { kind: 'moto', col: '#2f4f8a', line: 2, at: 140, look: 1, on: day(6.5, 21), name: 'යතුරුපැදියක්' },
  { kind: 'lorry', col: '#d98a2a', line: 0, at: 700, look: 0, on: (h) => (h >= 8 && h < 18) || h >= 22 || h < 4, name: 'ගෝනි ලොරියක්' }, { kind: 'tractor', col: '#3a7a3a', line: 3, at: 420, look: 0, on: day(6, 17.5), name: 'ට්‍රැක්ටරයක්' }, { kind: 'scooter', col: '#7a3a6a', line: 1, at: 90, look: 9, on: day(7, 19), name: 'ස්කූටරයක්' }, { kind: 'cycle', col: '#8a3a2a', line: 2, at: 40, look: 5, on: day(10, 18.5), name: 'පාපැදියක්' }, { kind: 'car', col: '#cfd6d8', line: 0, at: 460, look: 0, on: day(8, 21), name: 'මෝටර් රථයක්' }, { kind: 'tuk', col: '#2f6fa8', line: 1, at: 200, look: 2, on: day(16.5, 22), name: 'ත්‍රිරෝද රථයක්' },
];
export interface Car { d: Def; u: number; dir: 1 | -1; v: number; x: number; z: number; y: number; yaw: number; off: number; stuck: number; stop: number; done: boolean; m?: VehModel; an?: Animator; on: boolean; stopped: string; kind: VKind }
const cum = LINES_T.map((l) => { let s = 0; return l.map((p, i) => (s += i ? Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) : 0)); });
export const lineLen = (i: number) => cum[i][cum[i].length - 1];
export function at(i: number, u: number): [number, number, number] { const l = LINES_T[i], c = cum[i]; let a = 0, b = c.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (c[m] <= u) a = m; else b = m; } const t = Math.max(0, Math.min(1, (u - c[a]) / (c[b] - c[a] || 1))), p = l[a], q = l[b]; return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, Math.atan2(q[0] - p[0], q[1] - p[1])]; }
export interface Ob { x: number; z: number; r?: number; veh?: boolean }
/** රථයක දිග දිගේ රවුම් */
export const circles = (x: number, z: number, yaw: number, k: VKind): Ob[] => { const d = VEH[k], r = d.w / 2 + 0.05, n = Math.max(1, Math.round(d.l / d.w)), o: Ob[] = []; for (let i = 0; i < n; i++) { const a = n === 1 ? 0 : (i / (n - 1) - 0.5) * (d.l - d.w); o.push({ x: x + Math.sin(yaw) * a, z: z + Math.cos(yaw) * a, r, veh: true }); } if (k === 'tractor') o.push({ x: x - Math.sin(yaw) * 3.6, z: z - Math.cos(yaw) * 3.6, r: 0.9, veh: true }); return o; };
/** ගමන් මාර්ගය දිගේම (වංගුව ඇතුළුව) බාධක සොයා ආරක්ෂිත වේගය දෙයි */
export function ahead(c: Car, obs: Ob[]) { if (!obs.length) return 99; const d = VEH[c.d.kind], L = lineLen(c.d.line), b = brakeOf(d, 0.8, 0.3) * 0.8, nose = d.l / 2, far = nose + 3 + (c.v * c.v) / (2 * b) + c.v; let m = 99; for (let s = 0; s <= far; s += 0.8) { const [x, z, a] = at(c.d.line, Math.max(0, Math.min(L, c.u + c.dir * s))), y = c.dir > 0 ? a : a + Math.PI, px = x + Math.cos(y) * c.off, pz = z - Math.sin(y) * c.off, sx = Math.sin(y), cz = Math.cos(y); for (const o of obs) { const dx = o.x - px, dz = o.z - pz, al = dx * sx + dz * cz; if (Math.abs(al) > 0.8 || (s < 0.7 && al < 0)) continue; const r = o.r ?? 0.25; if (Math.abs(dx * cz - dz * sx) > d.w / 2 + 0.3 + r) continue; const gap = s + al - nose - r - 0.9; m = Math.min(m, gap <= 0 ? 0 : Math.sqrt(2 * b * gap)); } } return m; }
/** රථ වම් පැත්තෙන්. ඉදිරියේ කෙනෙක්, රථයක් හෝ හන්දියේ ප්‍රමුඛ රථයක් ඇත්නම් නවතී. */
export function stepCar(c: Car, dt: number, wet: number, obs: Ob[], cars: Car[]) {
  const d = VEH[c.d.kind], L = lineLen(c.d.line), [px, pz, a0] = at(c.d.line, c.u), h = c.dir > 0 ? a0 : a0 + Math.PI, [ax, az, a1] = at(c.d.line, Math.max(0, Math.min(L, c.u + c.dir * (5 + c.v * 1.2)))); void ax; void az; const bend = Math.abs(Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0))), jd = Math.hypot(px, pz), school = Math.hypot(px - 92, pz - 252);
  let lim = Math.min(d.kmh, 32) / 3.6 * (wet > 0.5 ? 0.75 : 1) / (1 + bend * 1.6); if (jd < 40) lim = Math.min(lim, 5.4); if (school < 45) lim = Math.min(lim, 4.2); const big = d.w > 1.6, want = c.stuck > 6 ? -1.7 : big ? 1.15 : 1.35; c.off += Math.max(-dt * 0.9, Math.min(dt * 0.9, want - c.off));
  const list = c.stuck > 6 ? obs.filter((o) => !o.veh) : obs, near = list.filter((o) => Math.abs(o.x - c.x) < 30 && Math.abs(o.z - c.z) < 30); let g = ahead(c, near);
  for (const q of cars) { if (q === c || !q.on) continue; const dx = q.x - c.x, dz = q.z - c.z, r = Math.hypot(dx, dz); if (r > 34) continue; const same = Math.cos(q.yaw - c.yaw), ah = dx * Math.sin(c.yaw) + dz * Math.cos(c.yaw); if (same > 0.35 && ah > 0) g = Math.min(g, guard(c.x, c.z, c.yaw, 1, d, 0.8, 0.3, circles(q.x, q.z, q.yaw, q.d.kind).map((o) => ({ ...o, r: 0.7 })))); else if (same > -0.75 && same <= 0.35 && Math.hypot(q.x, q.z) < 15 && jd > 13 && jd < 30 && ah > 0 && cars.indexOf(q) < cars.indexOf(c)) g = Math.min(g, Math.max(0, (jd - 14) * 0.5)); }
  if (c.stop > 0) { c.stop -= dt; g = 0; } const t = Math.min(lim, g); c.v = t < c.v ? Math.max(t, c.v - Math.max(d.brk * 0.8, 2.2) * dt) : Math.min(t, c.v + Math.min(d.acc, 1.8) * dt); if (g < 0.05 && c.v < 0.05) c.v = 0; if (c.stuck > 6 && c.v < 1.1 && ahead(c, near.filter((o) => !o.veh)) > 1.2) c.v = 1.1;
  c.stuck = c.v < 0.12 && c.stop <= 0 ? c.stuck + dt : c.v < 1.3 && c.stuck > 6 ? Math.min(14, c.stuck + dt) > 13 ? 0 : c.stuck + dt : 0; c.u += c.v * c.dir * dt; if (c.u <= 0 || c.u >= L) { c.u = Math.max(0, Math.min(L, c.u)); c.done = true; c.v = 0; }
  const [x, z, a] = at(c.d.line, c.u), y = c.dir > 0 ? a : a + Math.PI; void h; c.yaw += Math.atan2(Math.sin(y - c.yaw), Math.cos(y - c.yaw)) * Math.min(1, dt * 5); c.x = x + Math.cos(y) * c.off; c.z = z - Math.sin(y) * c.off;
}
export const newCar = (d: Def, i: number): Car => { const u = d.at % lineLen(d.line), dir: 1 | -1 = i % 2 ? 1 : -1, [x, z, a] = at(d.line, u); return { d, u, dir, v: 0, x, z, y: 0, yaw: dir > 0 ? a : a + Math.PI, off: 1.3, stuck: 0, stop: 0, done: false, on: false, stopped: '', kind: d.kind }; };
export class Traffic {
  cars: Car[] = AI.map(newCar); onStop: (c: Car) => void = () => {}; private horn = 0; onHorn: (c: Car) => void = () => {}; private made = 0;
  constructor(private w: World, private max: number, private range: number) {}
  update(dt: number, t: number, hour: number, wet: number, night: boolean, obs: Ob[], cam: THREE.Vector3) {
    this.horn -= dt; let n = 0; this.made = 0; for (const c of this.cars) {
      const want = c.d.on(hour) && n < this.max, d0 = Math.hypot(c.x - cam.x, c.z - cam.z); if (want) n++; if (want !== c.on && (d0 > 75 || !c.m)) { c.on = want; if (c.m) c.m.g.visible = want; } else if (c.on && !want) n++; if (!c.on) continue;
      if (c.done) { if (d0 > 60) { c.done = false; c.dir = c.dir > 0 ? -1 : 1; c.yaw += Math.PI; c.stopped = ''; } }
      else for (let k = 0, m = Math.max(1, Math.ceil(dt / 0.034)); k < m; k++) stepCar(c, dt / m, wet, obs, this.cars);
      if (c.d.kind === 'bus') { const r = Math.hypot(c.x - BUSSTOP[0], c.z - BUSSTOP[1]), key = `${c.dir}`; if (r < 11 && c.stopped !== key) { c.stopped = key; c.stop = 9; this.onStop(c); } if (r > 60) c.stopped = ''; } else if (c.d.kind === 'van' && Math.hypot(c.x, c.z) < 16 && c.stopped !== `${c.dir}`) { c.stopped = `${c.dir}`; c.stop = 6; this.onStop(c); } else if (Math.hypot(c.x, c.z) > 60) c.stopped = '';
      if (c.stuck > 3 && this.horn <= 0 && d0 < 40) { this.horn = 5; this.onHorn(c); }
      const d = Math.hypot(c.x - cam.x, c.z - cam.z), see = d < this.range; if (!c.m) { if (!see || this.made) continue; this.made++; c.m = buildVehicle(c.d.kind, c.d.col, this.w.built.mats); this.w.scene.add(c.m.g); const q = SEAT[c.d.kind]; if (!['lorry', 'car', 'van', 'bus', 'cab', 'bowser'].includes(c.d.kind)) { const r = crowdRig(c.d.look); c.an = new Animator(r); r.root.position.set(q.x, q.y - r.rest.hips.y * r.def.tall + 0.06, q.z); c.m.body.add(r.root); } }
      c.m.g.visible = see; if (!see) continue; const f = this.w.H.at(c.x, c.z); c.y = this.w.ground(c.x, c.z, (Math.abs(c.y - f) < 5 ? Math.max(c.y, f) : f) + 0.4); pose(c.m, this.w, c.x, c.y, c.z, c.yaw, VEH[c.d.kind].wb, 0); c.m.spin.forEach((o) => (o.rotation.x += (c.v * dt) / (VEH[c.d.kind].wheel / (o.userData.r ?? 1)))); bull(c.m, t, c.v); (c.m.lamp.material as THREE.MeshBasicMaterial).color.set(night ? '#fff6d0' : '#d8d2bc'); if (c.an) { c.an.pedal += (c.v * dt) / 0.8; c.an.update(Math.min(dt, 0.1), t, 0, SEAT[c.d.kind].pose); } }
  }
  obs(): Ob[] { return this.cars.filter((c) => c.on).flatMap((c) => circles(c.x, c.z, c.yaw, c.d.kind)); }
}
/** රථය භූමියට හරවා තබයි */
export function pose(m: VehModel, w: World, x: number, y: number, z: number, yaw: number, wb: number, lean: number) { const sx = Math.sin(yaw), cz = Math.cos(yaw), a = w.ground(x + sx * wb * 0.5, z + cz * wb * 0.5, y + 0.45), b = w.ground(x - sx * wb * 0.5, z - cz * wb * 0.5, y + 0.45), p = -Math.atan2(a - b, wb); m.g.position.set(x, (a + b) / 2 > y - 0.6 ? (a + b) / 2 : y, z); m.g.rotation.set(Math.max(-0.4, Math.min(0.4, p)), yaw, lean, 'YXZ'); }
export function bull(m: VehModel, t: number, v: number) { if (!m.bull) return; m.bull.legs.forEach((l, i) => (l.rotation.x = v > 0.05 ? Math.sin(t * (3 + v * 1.6) + [0, 3.14, 4.4, 1.3][i]) * 0.42 : 0)); m.bull.g.position.y = v > 0.05 ? Math.abs(Math.sin(t * (3 + v * 1.6))) * 0.02 : 0; }
