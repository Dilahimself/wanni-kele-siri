/** සරල ගැටීම් පද්ධතිය: හරවන ලද කොටු, වටකුරු කණු සහ ඇවිදිය හැකි වේදිකා. */
export interface Box { x: number; z: number; hx: number; hz: number; c: number; s: number; y0: number; y1: number; cam: boolean }
export interface Circ { x: number; z: number; r: number; y0: number; y1: number; cam: boolean }
export interface Floor { x: number; z: number; hx: number; hz: number; c: number; s: number; y: number; y2?: number }
const CELL = 8, key = (a: number, b: number) => (a + 500) * 1000 + b + 500;
export class Colliders {
  boxes = new Map<number, Box[]>(); circs = new Map<number, Circ[]>(); floors: Floor[] = [];
  private put<T>(m: Map<number, T[]>, v: T, x: number, z: number, r: number) { for (let a = Math.floor((x - r) / CELL); a <= Math.floor((x + r) / CELL); a++) for (let b = Math.floor((z - r) / CELL); b <= Math.floor((z + r) / CELL); b++) { const k = key(a, b), l = m.get(k); if (l) l.push(v); else m.set(k, [v]); } }
  box(x: number, z: number, hx: number, hz: number, rot: number, y0: number, y1: number, cam = true) { this.put(this.boxes, { x, z, hx, hz, c: Math.cos(rot), s: Math.sin(rot), y0, y1, cam }, x, z, Math.hypot(hx, hz) + 0.6); }
  circ(x: number, z: number, r: number, y0: number, y1: number, cam = false) { this.put(this.circs, { x, z, r, y0, y1, cam }, x, z, r + 0.6); }
  floor(x: number, z: number, hx: number, hz: number, rot: number, y: number, y2?: number) { this.floors.push({ x, z, hx, hz, c: Math.cos(rot), s: Math.sin(rot), y, y2 }); }
  /** වේදිකාවක් ඇත්නම් එහි උස. y2 දී ඇත්නම් දේශීය z දිගේ බෑවුම. */
  floorAt(x: number, z: number, feet: number) { let best = -1e9; for (const f of this.floors) { const dx = x - f.x, dz = z - f.z; if (Math.abs(dx) + Math.abs(dz) > f.hx + f.hz + 1) continue; const lx = dx * f.c - dz * f.s, lz = dx * f.s + dz * f.c; if (Math.abs(lx) <= f.hx && Math.abs(lz) <= f.hz) { const y = f.y2 === undefined ? f.y : f.y + ((f.y2 - f.y) * (lz + f.hz)) / (2 * f.hz); if (y <= feet + 0.55 && y > best) best = y; } } return best; }
  resolve(p: { x: number; z: number }, r: number, y: number, h: number) {
    let hit = false;
    for (let it = 0; it < 3; it++) {
      const k = key(Math.floor(p.x / CELL), Math.floor(p.z / CELL)); let any = false;
      for (const b of this.boxes.get(k) ?? []) {
        if (y + h < b.y0 || y > b.y1 - 0.15) continue;
        const dx = p.x - b.x, dz = p.z - b.z; let lx = dx * b.c - dz * b.s, lz = dx * b.s + dz * b.c;
        const qx = Math.max(-b.hx, Math.min(b.hx, lx)), qz = Math.max(-b.hz, Math.min(b.hz, lz)); let ex = lx - qx, ez = lz - qz; const d = Math.hypot(ex, ez);
        if (d >= r) continue;
        if (d > 1e-5) { lx = qx + (ex / d) * r; lz = qz + (ez / d) * r; } else { const px = b.hx - Math.abs(lx), pz = b.hz - Math.abs(lz); if (px < pz) lx = Math.sign(lx || 1) * (b.hx + r); else lz = Math.sign(lz || 1) * (b.hz + r); }
        p.x = b.x + lx * b.c + lz * b.s; p.z = b.z - lx * b.s + lz * b.c; any = true;
      }
      for (const c of this.circs.get(k) ?? []) { if (y + h < c.y0 || y > c.y1) continue; const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = c.r + r; if (d < m) { const n = d > 1e-5 ? d : 1; p.x = c.x + ((d > 1e-5 ? dx : 1) / n) * m; p.z = c.z + (dz / n) * m; any = true; } }
      if (!any) break; hit = true;
    }
    return hit;
  }
  /** කැමරාවට ඉඩ තියෙනවාද? */
  solid(x: number, y: number, z: number, r = 0.18) {
    const k = key(Math.floor(x / CELL), Math.floor(z / CELL));
    for (const b of this.boxes.get(k) ?? []) { if (!b.cam || y < b.y0 - r || y > b.y1 + r) continue; const dx = x - b.x, dz = z - b.z; if (Math.abs(dx * b.c - dz * b.s) < b.hx + r && Math.abs(dx * b.s + dz * b.c) < b.hz + r) return true; }
    for (const c of this.circs.get(k) ?? []) if (c.cam && y > c.y0 - r && y < c.y1 + r && Math.hypot(x - c.x, z - c.z) < c.r + r) return true;
    return false;
  }
}
