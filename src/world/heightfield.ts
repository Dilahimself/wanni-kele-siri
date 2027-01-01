import { CANAL, DITCH, FIELDS, HALF, inPoly, PADS, ROADS, ROCK, segDist, smooth, STREAM, STRIP, TANK, type P } from './layout';
export const STEP = 1.5, N = 800, G = N + 1;
const h2 = (x: number, y: number) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
export function noise(x: number, z: number) { const X = Math.floor(x), Z = Math.floor(z), fx = x - X, fz = z - Z, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz); const a = h2(X, Z), b = h2(X + 1, Z), c = h2(X, Z + 1), d = h2(X + 1, Z + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
export const fbm = (x: number, z: number) => noise(x, z) * 0.55 + noise(x * 2.1 + 7, z * 2.1) * 0.3 + noise(x * 4.3, z * 4.3 + 3) * 0.15;
const ss = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const slope = (z: number) => 8 - z * 0.007;
export const base = (x: number, z: number) => slope(z) + (fbm(x / 70, z / 70) - 0.5) * 1.8 + ss(200, 600, Math.hypot(x - 40, z)) * fbm(x / 130 + 9, z / 130) * 7 + 5 * Math.exp(-((x - ROCK[0]) ** 2 + (z - ROCK[1]) ** 2) / 7000);
export const tankLevel = (store: number) => 8.2 + 3.2 * Math.pow(Math.max(0, store) / 1000, 0.6);
export const BUND_TOP = 12.9;

export interface Line { pts: P[]; y: number[] }
export class Height {
  h = new Float32Array(G * G); roadD = new Float32Array(G * G).fill(99); streamD = new Float32Array(G * G).fill(99); canalD = new Float32Array(G * G).fill(99);
  fieldIx = new Int16Array(G * G).fill(-1); bund = new Float32Array(G * G); tankR = new Float32Array(G * G);
  stream!: Line; canal!: Line; ditch!: Line; roads: Line[] = [];
  constructor() { this.build(); }
  private raster(l: Line, D: Float32Array, Y: Float32Array | null, reach: number) {
    for (let i = 0; i < l.pts.length - 1; i++) {
      const a = l.pts[i], b = l.pts[i + 1];
      const c0 = Math.max(0, Math.floor((Math.min(a[0], b[0]) - reach + HALF) / STEP)), c1 = Math.min(N, Math.ceil((Math.max(a[0], b[0]) + reach + HALF) / STEP));
      const r0 = Math.max(0, Math.floor((Math.min(a[1], b[1]) - reach + HALF) / STEP)), r1 = Math.min(N, Math.ceil((Math.max(a[1], b[1]) + reach + HALF) / STEP));
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) { const [d, t] = segDist(c * STEP - HALF, r * STEP - HALF, a, b), k = r * G + c; if (d < D[k]) { D[k] = d; if (Y) Y[k] = lerp(l.y[i], l.y[i + 1], t); } }
    }
  }
  private line(pts: P[], drop: number, down: boolean): Line {
    const p = smooth(pts); let y = p.map(([x, z]) => base(x, z) - drop);
    for (let k = 0; k < 6; k++) y = y.map((v, i) => (y[Math.max(0, i - 1)] + v * 2 + y[Math.min(y.length - 1, i + 1)]) / 4);
    if (down) for (let i = 1; i < y.length; i++) y[i] = Math.min(y[i], y[i - 1] - 0.001);
    return { pts: p, y };
  }
  private build() {
    const { h } = this, roadY = new Float32Array(G * G), sY = new Float32Array(G * G), cY = new Float32Array(G * G), roadW = new Float32Array(G * G);
    this.stream = this.line(STREAM, 0.9, true); this.canal = this.line(CANAL, 0.35, true);
    const at = (l: Line, x: number, z: number) => { let b = 1e9, y = 0; l.pts.forEach((p, i) => { const d = Math.hypot(p[0] - x, p[1] - z); if (d < b) { b = d; y = l.y[i]; } }); return y; };
    this.ditch = { pts: DITCH, y: DITCH.map(() => at(this.canal, DITCH[0][0], DITCH[0][1])) };
    this.raster(this.stream, this.streamD, sY, 16); this.raster(this.canal, this.canalD, cY, 9); this.raster(this.ditch, this.canalD, cY, 5);
    for (const r of ROADS) { const l = this.line(r.pts, 0, false); this.roads.push(l); const d = new Float32Array(G * G).fill(99), y = new Float32Array(G * G); this.raster(l, d, y, 9); for (let k = 0; k < d.length; k++) if (d[k] - r.w / 2 < this.roadD[k]) { this.roadD[k] = d[k] - r.w / 2; roadY[k] = y[k]; roadW[k] = r.w; } }
    // ලියැදි: එක් එක් ලියැද්දට සමතලා උසක්
    const fy = FIELDS.map((f) => { let y = base(f.cx, f.cz) - 0.25; if (f.kind === 'own') y = this.ditch.y[0] - 0.22; f.y = Math.round(y * 8) / 8; return f.y; });
    const padY = PADS.map(([x, z]) => base(x, z));
    const fieldD = new Float32Array(G * G).fill(99);
    FIELDS.forEach((f, ix) => {
      const xs = f.poly.map((p) => p[0]), zs = f.poly.map((p) => p[1]), m = 3;
      for (let r = Math.floor((Math.min(...zs) - m + HALF) / STEP); r <= (Math.max(...zs) + m + HALF) / STEP; r++) for (let c = Math.floor((Math.min(...xs) - m + HALF) / STEP); c <= (Math.max(...xs) + m + HALF) / STEP; c++) {
        const x = c * STEP - HALF, z = r * STEP - HALF, k = r * G + c, d = Math.min(...f.poly.map((p, i) => segDist(x, z, p, f.poly[(i + 1) % 4])[0])), sd = inPoly(x, z, f.poly) ? -d : d;
        if (sd < fieldD[k]) { fieldD[k] = sd; this.fieldIx[k] = ix; }
      }
    });
    for (let r = 0; r < G; r++) for (let c = 0; c < G; c++) {
      const x = c * STEP - HALF, z = r * STEP - HALF, k = r * G + c; let y = base(x, z);
      PADS.forEach(([px, pz, pr], i) => { const d = Math.hypot(x - px, z - pz); if (d < pr * 1.6) y = lerp(padY[i], y, ss(pr * 0.7, pr * 1.6, d)); });
      const rd = this.roadD[k]; if (rd < 6) y = lerp(roadY[k] + 0.02, y, ss(0, 6, rd));
      // ලියැදි සහ නියර
      const fd = fieldD[k];
      if (fd < 3) { const Y = fy[this.fieldIx[k]]; if (fd < -1.3) y = Y; else if (fd <= 0.4) y = Y + 0.42; else y = lerp(Y + 0.42, y, ss(0.4, 3, fd)); }
      if (fd > 0.4) this.fieldIx[k] = -1;
      // වැව
      const dx = x - TANK.x, dz = z - TANK.z, er = Math.hypot(dx / TANK.rx, dz / TANK.rz); this.tankR[k] = er;
      if (er < 1.6) {
        const a = Math.atan2(dz / TANK.rz, dx / TANK.rx), len = Math.hypot(dx, dz), s = ss(-0.42, -0.05, Math.sin(a)), d = ((er - 1.08) * len) / Math.max(er, 0.01);
        if (er < 1) y = Math.min(10.9 - 4 * (1 - er * er) + (fbm(x / 9, z / 9) - 0.5) * 0.35, 11);
        else { const y0 = y; const rim = Math.max(y, 10.9 + (er - 1) * 9); y = lerp(rim, er < 1.08 ? Math.max(y, 10.9) : y, s); if (er < 1.2) y = lerp(Math.max(y, 11.6 - Math.abs(er - 1.04) * 20), y, s); /* ඈත ඉවුර හෙමින් සාමාන්‍ය බිමට; කලින් මෙතන මීටර් 4ක බිත්තියක් තිබුණා */ y = lerp(y, y0, ss(1.22, 1.58, er)); }
        const p = 1 - ss(2.6, 9, Math.abs(d)); if (p > 0 && s > 0) { y = Math.max(y, lerp(y, BUND_TOP, p * s)); this.bund[k] = p * s; }
      }
      // දිය මාර්ග කැපීම
      const sd = this.streamD[k]; if (sd < 11) { const bed = sY[k] - 1.3; y = sd < 2.4 ? bed : Math.min(y, lerp(bed, Math.max(y, sY[k] + 0.35), ss(2.4, 7, sd))); if (sd > 4.2 && sd < 7) y = Math.max(y, sY[k] + 0.22); }
      const cd = this.canalD[k]; if (cd < 6 && this.bund[k] < 0.75) { const bed = cY[k] - 0.6; const bank = Math.max(y, cY[k] + 0.35); y = cd < 0.8 ? bed : cd < 2.2 ? lerp(bed, bank, ss(0.8, 2.2, cd)) : lerp(bank, y, ss(2.4, 6, cd)); }
      h[k] = y;
    }
  }
  k(x: number, z: number) { return Math.max(0, Math.min(N, Math.round((z + HALF) / STEP))) * G + Math.max(0, Math.min(N, Math.round((x + HALF) / STEP))); }
  at(x: number, z: number) {
    if (x > 1500) return STRIP.y;
    const fx = Math.max(0, Math.min(N - 0.001, (x + HALF) / STEP)), fz = Math.max(0, Math.min(N - 0.001, (z + HALF) / STEP)), c = Math.floor(fx), r = Math.floor(fz), u = fx - c, v = fz - r, k = r * G + c, H = this.h;
    // ත්‍රිකෝණ බෙදීම දර්ශනයට සමානයි
    return u + v <= 1 ? H[k] + (H[k + 1] - H[k]) * u + (H[k + G] - H[k]) * v : H[k + G + 1] + (H[k + G] - H[k + G + 1]) * (1 - u) + (H[k + 1] - H[k + G + 1]) * (1 - v);
  }
  /** නවාතැන් සඳහා: ගස් වැවිය නොහැකි තැන්ද? */
  blocked(x: number, z: number, m = 1.5) { const k = this.k(x, z); return this.roadD[k] < m || this.streamD[k] < 5.5 + m || this.canalD[k] < 2 + m || this.fieldIx[k] >= 0 || this.bund[k] > 0.1 || this.tankR[k] < 1.03; }
}
