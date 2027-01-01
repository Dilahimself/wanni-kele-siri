import { BUND_PATH, HOME, ROADS, smooth, type P } from '../world/layout';
/** පාරවල් අනුව මාර්ග සෙවීම */
const nodes: P[] = [], edges: number[][] = [];
function line(p: P[]) { let prev = -1; for (const q of p) { const i = nodes.push(q) - 1; edges.push([]); if (prev >= 0) { edges[prev].push(i); edges[i].push(prev); } prev = i; } }
for (const r of ROADS) line(smooth(r.pts, 7)); line(BUND_PATH);
for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) if (Math.hypot(nodes[i][0] - nodes[j][0], nodes[i][1] - nodes[j][1]) < 6 && !edges[i].includes(j)) { edges[i].push(j); edges[j].push(i); }
const near = (p: P) => { let b = 0, d = 1e9; nodes.forEach((n, i) => { const e = Math.hypot(n[0] - p[0], n[1] - p[1]); if (e < d) { d = e; b = i; } }); return b; };
const inHome = ([x, z]: P) => Math.abs(x - HOME[0]) < 5.2 && z > HOME[1] - 3.8 && z < HOME[1] + 6.4;
/** ගෙදර ඇතුළට දොරවල් හරහා */
function door([x, z]: P): P[] { const o: P[] = [[-108, 112.2]]; if (z > 107.7) return [...o, [-108, 109]]; o.push([-108, 109], [-108, 106]); if (x < -112) o.push([-111, 104.4], [-113, 104.4]); return o; }
export function route(a: P, b: P): P[] {
  const A = inHome(a), B = inHome(b); if (A && B) return [b]; const pre = A ? door(a).reverse() : [], post = B ? [...door(b), b] : [b]; const s: P = A ? [-108, 112.2] : a, e: P = B ? [-108, 112.2] : b; if (Math.hypot(s[0] - e[0], s[1] - e[1]) < 22) return [...pre, ...post];
  const S = near(s), E = near(e), dist = new Map<number, number>([[S, 0]]), from = new Map<number, number>(), open = new Set([S]);
  while (open.size) { let c = -1, m = 1e9; for (const i of open) { const f = dist.get(i)! + Math.hypot(nodes[i][0] - nodes[E][0], nodes[i][1] - nodes[E][1]); if (f < m) { m = f; c = i; } } if (c === E) break; open.delete(c); for (const n of edges[c]) { const d = dist.get(c)! + Math.hypot(nodes[c][0] - nodes[n][0], nodes[c][1] - nodes[n][1]); if (d < (dist.get(n) ?? 1e9)) { dist.set(n, d); from.set(n, c); open.add(n); } } }
  const path: P[] = []; for (let c: number | undefined = E; c !== undefined; c = from.get(c)) path.unshift(nodes[c]); if (path.length > 1 && Math.hypot(path[1][0] - s[0], path[1][1] - s[1]) < Math.hypot(path[1][0] - path[0][0], path[1][1] - path[0][1])) path.shift(); return [...pre, ...path, ...post];
}
export const routeLen = (p: P[]) => p.reduce((s, q, i) => s + (i ? Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), 0);

/** ගමන් මාර්ගයේ ඊළඟ හැරීම: දුර සහ පැත්ත */
export function nextTurn(p: P[], look = 140): { d: number; side: 'L' | 'R' } | null {
  let l = 0; for (let i = 1; i < p.length - 1; i++) { const a = p[i - 1], b = p[i]; l += Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > look) return null; let e = 0, m = 0; const y0 = Math.atan2(b[0] - a[0], b[1] - a[1]); for (let j = i; j < p.length - 1 && m < 16; j++) { const c = p[j], n = p[j + 1]; m += Math.hypot(n[0] - c[0], n[1] - c[1]); const y = Math.atan2(n[0] - c[0], n[1] - c[1]); e = Math.atan2(Math.sin(y - y0), Math.cos(y - y0)); if (Math.abs(e) > 0.75) return { d: l, side: e > 0 ? 'L' : 'R' }; } }
  return null;
}
/** මාර්ගයේ දෙන ලද දුරක ලක්ෂ්‍යය සහ දිශාව */
export function along(p: P[], d: number): { x: number; z: number; yaw: number } | null { for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d <= l && l > 0) { const t = d / l; return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) }; } d -= l; } return null; }
