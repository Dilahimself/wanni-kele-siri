import { describe, expect, it } from 'vitest';
import { CROWD_N, people, poseOf } from '../src/actors/people';
import { NPCS } from '../src/actors/npc';
describe('ගමේ පිරිස', () => {
  it('72 දෙනයි, දරුවන් 12, කණ්ඩායම් 3, අමුත්තන් 16', () => { const p = people(7); expect(p.length).toBe(CROWD_N); expect(p.length + NPCS.length).toBe(72); const k = p.filter((x) => x.job === 'kid'); expect(k.length).toBe(12); expect(new Set(k.map((x) => x.group)).size).toBe(3); expect(p.filter((x) => x.job === 'market').length).toBe(16); });
  it('කිසිවෙක් තැනින් තැනට පනින්නේ නෑ, පැය 24 පුරාම', () => { for (const day of [1, 7]) for (const p of people(day)) { let q = poseOf(p, 0); for (let h = 0.02; h < 24; h += 0.02) { const c = poseOf(p, h), d = Math.hypot(c.x - q.x, c.z - q.z); expect(d, `${p.i} ${p.job} ${h.toFixed(2)}`).toBeLessThan(p.speed * 1.2 * 1.6 + 1.2); q = c; } } });
  it('දරුවන් රෑට ගෙදර, පාසල් වෙලාවට පාසලේ, හවසට සෙල්ලම්', () => { const k = people(1).filter((x) => x.job === 'kid'), at = (h: number) => k.map((p) => poseOf(p, h)); expect(at(22).every((c) => c.hidden)).toBe(true); expect(at(3).every((c) => c.hidden)).toBe(true); expect(at(10).every((c) => !c.hidden && Math.hypot(c.x - 106, c.z - 253) < 16)).toBe(true); expect(at(17).filter((c) => !c.hidden && !c.speed).length).toBeGreaterThanOrEqual(10); });
  it('සතිපොළ හත්වෙනි දවසේ විතරයි', () => { const m = (d: number) => people(d).filter((x) => x.job === 'market' && !poseOf(x, 9).hidden).length; expect(m(6)).toBe(0); expect(m(7)).toBe(16); expect(m(8)).toBe(0); });
  it('එකම වෙලාවට එකම තැන (සුරැකුමෙන් ආවත්)', () => { const a = people(3), b = people(3); for (const h of [6.5, 9, 17]) a.forEach((p, i) => expect(poseOf(p, h)).toEqual(poseOf(b[i], h))); });
});
