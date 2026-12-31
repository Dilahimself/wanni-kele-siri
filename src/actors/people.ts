import { mulberry } from '../core/rng';
import type { Act } from './humanoid';
import { route } from './nav';
import { BANYAN, BUSSTOP, DOCK, FIELDS, GROUND, HOP, HOTEL, HOTEL_ROT, HOUSES, KITE, local, MARKET, PELA, SCHOOL, SHOP, type P } from '../world/layout';
import { marketDay } from '../systems/road';
/** ගමේ පිරිස: දිනයේ වෙලාවෙන් සම්පූර්ණයෙන්ම තීරණය වන ගමන්. සුරැකීමක් ඕනෙ නෑ. */
export type Job = 'farmer' | 'shopper' | 'elder' | 'diner' | 'bus' | 'wash' | 'guard' | 'market' | 'kid';
export interface Seg { /** පිටත් වන පැය */ from: number; at: P; yaw: number; act: Act; hidden?: boolean }
export interface Person { i: number; job: Job; look: number; home: P; speed: number; group: number; segs: Seg[]; name: string }
export const CROWD_N = 57;
const NAMES = ['බණ්ඩා', 'පියසීලි', 'කරුණාරත්න', 'මැණිකේ', 'සුනිල්', 'රම්‍යා', 'අප්පුහාමි', 'චන්ද්‍රා', 'නිමල්', 'සීතා', 'ජයතිස්ස', 'ලීලාවතී', 'රසිකා', 'තිලකරත්න', 'ෆාතිමා', 'සරත්', 'කමලා', 'විමලදාස', 'ශාන්ති', 'රාජු'];
const door = (i: number): P => { const h = HOUSES[i % HOUSES.length], k = h.d / 2 + 1.8, lx = h.w * 0.12; return [h.x + lx * Math.cos(h.rot) + k * Math.sin(h.rot), h.z - lx * Math.sin(h.rot) + k * Math.cos(h.rot)]; };
const LIVE = [0, 1, 2, 3, 4, 5, 6, 7, 10, 12], near = (p: P, k = 0) => LIVE.map(door).sort((a, b) => Math.hypot(a[0] - p[0], a[1] - p[1]) - Math.hypot(b[0] - p[0], b[1] - p[1]))[k];
const len = (a: P, b: P) => { let l = 0, q = a; for (const p of route(a, b)) { l += Math.hypot(p[0] - q[0], p[1] - q[1]); q = p; } return l; };
type Do = { at: P; yaw: number; act: Act; /** එන වෙලාව */ by: number };
/** එන වෙලාවෙන් පස්සට ගණන් කර පිටත් වන වෙලාව තීරණය කරයි. පැයක් = සැබෑ තත්පර 60. */
function plan(home: P, speed: number, dos: Do[], end: number): Seg[] { const o: Seg[] = []; if (!dos.length) return [{ from: end, at: home, yaw: 0, act: 'none', hidden: true }]; const T = (a: P, b: P) => len(a, b) / speed / 60 + 0.03, back = T(dos[dos.length - 1].at, home); let p = home, free = end - 24 + back; for (const d of dos) { const t = T(p, d.at), from = Math.max(free, d.by - t); o.push({ from, at: d.at, yaw: d.yaw, act: d.act }); free = from + t; p = d.at; } o.push({ from: Math.min(Math.max(end, free), o[0].from + 24 - back), at: home, yaw: 0, act: 'none', hidden: true }); return o; }
export function people(day = 1): Person[] {
  const r = mulberry(77), out: Person[] = [], add = (job: Job, look: number, home: P, group: number, dos: Do[], end: number, speed = 1.2 + r() * 0.35) => { const i = out.length; out.push({ i, job, look, home, speed, group, segs: plan(home, speed, dos, end), name: NAMES[(i * 7) % NAMES.length] }); }, j = (k = 1) => (r() - 0.5) * 2 * k;
  const dry = FIELDS.filter((f) => f.kind !== 'own' && f.kind !== 'flood'), west = dry.filter((f) => f.cx < -200).sort((a, b) => b.cx - a.cx), east = dry.filter((f) => f.cx > 60).sort((a, b) => a.cx - b.cx);
  for (let i = 0; i < 8; i++) { const f = (i < 5 ? west : east)[(i % 5) * 2], a: P = [f.cx + j(5), f.cz + j(5)], b: P = [f.cx + j(6), f.cz + j(6)], acts: Act[] = ['dig', 'sow', 'pick']; add('farmer', i % 6, near(a, i % 2), 0, [{ at: a, yaw: j(3), act: acts[i % 3], by: 6.6 + i * 0.1 }, { at: b, yaw: j(3), act: acts[(i + 1) % 3], by: 9 }, { at: [a[0] + 2, a[1] + 1.4], yaw: j(3), act: 'eat', by: 12.4 + i * 0.05 }, { at: a, yaw: j(3), act: acts[(i + 2) % 3], by: 15.4 }], 17.6 + i * 0.06); }
  for (let i = 0; i < 5; i++) { const a: P = [SHOP[0] - 3 + i * 1.5, SHOP[1] + 4.4 + (i % 2)], t = [7.2, 7.4, 9.6, 10.4, 16.2][i]; add('shopper', 6 + (i % 4), near(a, i), 0, [{ at: a, yaw: Math.PI + j(0.4), act: i % 2 ? 'none' : 'talk', by: t }], t + 1.5); }
  for (let i = 0; i < 4; i++) { const a: P = [BANYAN[0] - 6.4 + (i % 2) * 1.3, BANYAN[1] + 5 + Math.floor(i / 2) * 1.4]; add('elder', 4 + (i % 3), near(a, 2 + i), 0, [{ at: a, yaw: (i % 2 ? -1 : 1) * 1.5, act: 'talk', by: 8.4 + i * 0.2 }], i < 2 ? 11.6 : 18, 1.05); }
  for (let i = 0; i < 4; i++) { const a = local(HOTEL, HOTEL_ROT, -3 + i * 1.5, 5.6 + (i % 2) * 0.9); add('diner', i, near(a, i), 0, [{ at: a, yaw: HOTEL_ROT + Math.PI + j(0.6), act: i % 2 ? 'eat' : 'talk', by: 6.3 + i * 0.12 }, { at: [a[0] + 0.01, a[1]], yaw: HOTEL_ROT + Math.PI, act: i % 2 ? 'eat' : 'talk', by: 6.9 }, { at: near(a, i), yaw: 0, act: 'none', by: 9 }, { at: a, yaw: HOTEL_ROT + Math.PI + j(0.6), act: 'talk', by: 18.4 + i * 0.1 }], 21); }
  for (let i = 0; i < 3; i++) { const a: P = [BUSSTOP[0] + 1.6 + i * 1.1, BUSSTOP[1] + 0.8 - i * 0.4]; add('bus', [7, 1, 9][i], near(a, i + 1), 0, [{ at: a, yaw: -2.6, act: 'none', by: 6.2 + i * 0.3 }], 8.7); }
  for (let i = 0; i < 3; i++) { const a: P = [DOCK[0] + 5 + i * 1.8, DOCK[1] + 3.4 + (i % 2)]; add('wash', 6 + i, near(a, i), 0, [{ at: a, yaw: 3.4 + j(0.5), act: 'pick', by: 9.4 + i * 0.1 }], 11.4); }
  for (let i = 0; i < 2; i++) { const a: P = [PELA[0] - 4 + i * 9, PELA[1] + 6]; add('guard', 2 + i, near(a, i), 0, [{ at: a, yaw: j(2), act: i ? 'none' : 'talk', by: 19.4 }, { at: [a[0] + 2, a[1] + 1], yaw: j(2), act: 'none', by: 25 }], 29.2); }
  // පාසල් දරුවන් 12: තුන් හතර දෙනාගේ කණ්ඩායම් තුනක්
  for (let i = 0; i < 12; i++) { const g = Math.floor(i / 4), k = i % 4, sc: P = [SCHOOL[0] - 1 + (k % 2) * 1.6 - g * 0.6, SCHOOL[1] - 6 + g * 5 + Math.floor(k / 2) * 1.5], home = near([[24, 90], [40, 45], [-46, 20]][g] as P, k % 3), meet: P = [27 + (k % 2) * 1.2, 92 - g * 7 + Math.floor(k / 2) * 1.2];
    const play: Do = g === 0 ? { at: [local(GROUND, 0.25, 0, k === 0 ? 7.6 : k === 1 ? -9.4 : 0)[0] + (k > 1 ? (k === 2 ? 7 : -7) : 0), local(GROUND, 0.25, 0, k === 0 ? 7.6 : k === 1 ? -9.4 : k === 2 ? 2 : -2)[1]], yaw: k === 0 ? Math.PI + 0.25 : k === 1 ? 0.25 : k === 2 ? -1.6 : 1.6, act: k === 0 ? 'bat' : k === 1 ? 'crouch' : 'none', by: 15.5 } : g === 1 ? { at: [HOP[0] + (k % 2) * 1.6, HOP[1] + k * 0.9], yaw: 1.5 * (k % 2 ? -1 : 1), act: k === 1 ? 'none' : 'talk', by: 15.7 } : { at: [KITE[0] + k * 1.7 - 2.5, KITE[1] + (k % 2) * 2], yaw: 2.6, act: k % 2 ? 'fish' : 'wave', by: 15.8 };
    add('kid', 10 + (i % 4), home, g + 1, [{ at: meet, yaw: 0.6, act: 'talk', by: 6.05 + g * 0.05 }, { at: sc, yaw: 1.4, act: k ? 'none' : 'talk', by: 7.75 + g * 0.08 }, { at: [27 + (k % 2), 90 + k], yaw: 3, act: 'talk', by: 14.1 + g * 0.05 }, play], 18.05 + g * 0.05, 1.9); }
  // සතිපොළ අමුත්තන් 16: බස් එකෙන් බැස එති
  for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283, sell = i < 6, at: P = sell ? [MARKET[0] - 6 + (i % 3) * 6, MARKET[1] + (i < 3 ? -4.6 : 4.6)] : [MARKET[0] + Math.cos(a) * (2.4 + (i % 3)), MARKET[1] + Math.sin(a) * (1.2 + (i % 2) * 0.8)], g: P = [BUSSTOP[0] + 0.5, BUSSTOP[1] - 0.6]; add('market', i % 10, g, 0, marketDay(day) ? [{ at, yaw: sell ? (i < 3 ? 0 : Math.PI) : -a, act: sell ? 'talk' : i % 3 ? 'none' : 'talk', by: 7 + (i % 5) * 0.16 }, ...(sell ? [] : [{ at: [MARKET[0] - 5 + (i % 3) * 5, MARKET[1] + (i % 2 ? 2.4 : -2.4)] as P, yaw: i % 2 ? 0 : Math.PI, act: 'talk' as Act, by: 9.6 }])] : [], 12.8 + (i % 4) * 0.1); }
  return out;
}
export interface Pose { x: number; z: number; yaw: number; act: Act; speed: number; hidden: boolean }
const paths = new Map<string, { p: P[]; l: number }>();
/** පාර මැදින් නොව අයිනෙන්: side(x,z) දෙන දුරට වම් අතට */
export type Side = (x: number, z: number, nx: number, nz: number) => number;
function walk(a: P, b: P, side: Side) { const k = `${a.map((v) => v.toFixed(1))}|${b.map((v) => v.toFixed(1))}`; let q = paths.get(k); if (!q) { const raw: P[] = [a, ...route(a, b)], p = raw.map((c, i): P => { if (i < 2 || i > raw.length - 3) return c; const u = raw[i - 1], v = raw[i + 1], dx = v[0] - u[0], dz = v[1] - u[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l, o = side(c[0], c[1], nx, nz); return [c[0] + nx * o, c[1] + nz * o]; }); let l = 0; p.forEach((c, i) => { if (i) l += Math.hypot(c[0] - p[i - 1][0], c[1] - p[i - 1][1]); }); q = { p, l }; paths.set(k, q); } return q; }
export function poseOf(p: Person, hour: number, side: Side = () => 0): Pose {
  const n = p.segs.length; if (n === 1) return { x: p.home[0], z: p.home[1], yaw: 0, act: 'none', speed: 0, hidden: true }; let i = n - 1, h = hour; while (h < p.segs[0].from) h += 24; for (let k = 0; k < n; k++) if (p.segs[k].from <= h && (k === n - 1 || p.segs[k + 1].from > h)) i = k;
  const s = p.segs[i], q = p.segs[(i + n - 1) % n], w = walk(q.at, s.at, side), d = (h - s.from) * 60 * p.speed; if (d >= w.l) return { x: s.at[0], z: s.at[1], yaw: s.yaw, act: s.act, speed: 0, hidden: !!s.hidden };
  let e = d; for (let k = 1; k < w.p.length; k++) { const a = w.p[k - 1], b = w.p[k], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (e <= l) { const t = l ? e / l : 0, off = p.group ? ((p.i % 2) - 0.5) * 0.7 : 0, c = Math.min(1, d / 3, (w.l - d) / 3) * off, yaw = Math.atan2(b[0] - a[0], b[1] - a[1]); return { x: a[0] + (b[0] - a[0]) * t + Math.cos(yaw) * c, z: a[1] + (b[1] - a[1]) * t - Math.sin(yaw) * c, yaw, act: 'none', speed: p.speed, hidden: false }; } e -= l; }
  return { x: s.at[0], z: s.at[1], yaw: s.yaw, act: s.act, speed: 0, hidden: !!s.hidden };
}
