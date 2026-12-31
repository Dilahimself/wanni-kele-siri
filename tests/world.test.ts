import { describe, expect, it } from 'vitest';
import { Height, tankLevel } from '../src/world/heightfield';
import { Colliders } from '../src/world/colliders';
import { BEDS, findBridges, HOME, OWN_FIELD, ROADS, SHOP, smooth, VAKKADA, inPoly, FISH, DOCK, TANK } from '../src/world/layout';
import { route, routeLen } from '../src/actors/nav';
import { NPCS } from '../src/actors/npc';
import { Player } from '../src/player/controller';
import { newGame } from '../src/core/state';
import type { World } from '../src/world/world';
const H = new Height();
const fake = (h: (x: number, z: number) => number, level = -99) => { const col = new Colliders(); return { col, w: { H: { at: h, k: () => 0, roadD: [9] }, col, water: { level }, ground: (x: number, z: number, f: number) => Math.max(h(x, z), col.floorAt(x, z, f)) } as unknown as World }; };
const go = { x: 0, y: -1, run: false, slow: false };
describe('ලෝකය', () => {
  it('භූමියේ NaN නැත, වැව් බැම්ම වතුර මට්ටමට වඩා උසයි', () => { expect(H.h.every(Number.isFinite)).toBe(true); for (let i = 1; i < 20; i++) { const a = (i / 20) * Math.PI; expect(H.at(TANK.x + Math.cos(a) * TANK.rx * 1.08, TANK.z + Math.sin(a) * TANK.rz * 1.08)).toBeGreaterThan(tankLevel(1000)); } });
  it('වැව අඩු වෙද්දී ජල මට්ටම පහළට', () => expect(tankLevel(200)).toBeLessThan(tankLevel(900)));
  it('දිය මාර්ග පහළට ගලයි', () => { for (const l of [H.stream, H.canal]) for (let i = 1; i < l.y.length; i++) expect(l.y[i]).toBeLessThan(l.y[i - 1]); });
  it('පාරක් දියපාරක් කැපෙන හැම තැනම පාලමක්', () => { const b = findBridges(); expect(b.filter((x) => x.big).length).toBeGreaterThanOrEqual(2); for (const r of ROADS) for (const [x, z] of smooth(r.pts)) if (Math.abs(x) < 580 && Math.abs(z) < 580 && H.streamD[H.k(x, z)] < 2) expect(b.some((q) => Math.hypot(q.x - x, q.z - z) < 8)).toBe(true); });
  it('මාළුවා තියෙන්නේ අපේ ලියැද්ද ඇතුළේ', () => expect(inPoly(...FISH, OWN_FIELD.poly)).toBe(true));
  it('ප්‍රධාන තැන් අතර මාර්ග තියෙනවා', () => { for (const [a, b] of [[HOME, VAKKADA], [HOME, SHOP], [SHOP, DOCK], [HOME, BEDS[0]]] as const) { const p = route([...a], [...b]); expect(p[p.length - 1]).toEqual(b); expect(routeLen(p)).toBeLessThan(700); } });
  it('හැම චරිතයකටම පැය 24ම එක තැනක්', () => { for (const n of NPCS) for (let h = 0; h < 24; h += 0.25) expect(n.plan.filter((s) => (h >= s.from && h < s.to) || (h + 24 >= s.from && h + 24 < s.to)).length, `${n.id} ${h}`).toBe(1); });
});
describe('චලනය', () => {
  const run = (w: World, n: number, a = go, yaw = 0) => { const p = new Player(w), s = newGame(); p.place(0, 0, 0); for (let i = 0; i < n; i++) p.step(1 / 60, a, yaw, s, 0, false, []); return { p, s }; };
  it('සාමාන්‍ය ගමන 2.6 m/s, දිවීම 5.2 m/s', () => { const f = fake(() => 0); expect(run(f.w, 300).p.z).toBeGreaterThan(12); expect(run(f.w, 300).p.z).toBeLessThan(13.1); expect(run(f.w, 300, { ...go, run: true }).p.z).toBeGreaterThan(24.5); });
  it('බිත්තියක් හරහා යන්නේ නැත', () => { const f = fake(() => 0); f.col.box(0, 3, 4, 0.1, 0, -1, 3); expect(run(f.w, 400, { ...go, run: true }).p.z).toBeLessThan(2.7); });
  it('ගසක් වටේ සිරවී ගස තුළට නොයයි', () => { const f = fake(() => 0); f.col.circ(0, 3, 0.4, -1, 5); const { p } = run(f.w, 300); expect(Math.hypot(p.x, p.z - 3)).toBeGreaterThan(0.6); });
  it('පඩිපෙළක් නැඟිය හැකියි, තද බෑවුමක් නැඟිය නොහැකියි', () => { const f = fake(() => 0); f.col.floor(0, 4, 2, 2, 0, 0.45); const q = run(f.w, 90).p; expect(q.y).toBeGreaterThan(0.4); const c = fake((_x, z) => Math.max(0, (z - 3) * 3)); expect(run(c.w, 400).p.y).toBeLessThan(1); });
  it('දිවීමේදී ශක්තිය අඩු වී ඇවිදීමට මාරු වෙයි', () => { const f = fake(() => 0), { p, s } = run(f.w, 60 * 22, { ...go, run: true }); expect(s.needs.stamina).toBeLessThan(5); expect(p.z).toBeLessThan(5.2 * 22 - 5); });
});
