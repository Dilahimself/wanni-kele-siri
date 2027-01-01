import type { GameState } from '../core/state';
import { addItem, canAdd } from './inventory';
import { BUSSTOP, DOCK, HOME, KAMATHA, MADUWA, MILL, SAMITHI, type P } from '../world/layout';
/** සීයාගේ රහස් දහය (05.1) */
export type TId = 'T01' | 'T02' | 'T03' | 'T04' | 'T05' | 'T06' | 'T07' | 'T08' | 'T09' | 'T10';
export interface TDef { id: TId; si: string; icon: string; hint: string; at: P; yaw: number; /** පෙට්ටියේ ලකුණ */ mark: string; ask: string; opts: string[]; ans: string[]; /** දර්ශන කෝණයක් ගළපන එකක් නම් */ dial?: number; gift: string; line: string }
export const TREASURES: TDef[] = [
  { id: 'T01', si: 'පිත්තල සීනුව', icon: '🔔', hint: 'පිපෙන්නේ පාට තුනයි. වැටේ ඇණ ගණන් කරලා බලන්න.', at: [HOME[0] - 3, HOME[1] + 17.5], yaw: 2.9, mark: '🌼', ask: 'ලී රෝදයේ මල් තුන පිළිවෙළට තියන්න.', opts: ['සුදු ඉද්ද', 'කහ දාස්පෙතියා', 'රතු වද මල්'], ans: ['සුදු ඉද්ද', 'කහ දාස්පෙතියා', 'රතු වද මල්'], gift: 'පාපැදියට අලුත් සීනු හඬක්', line: 'HINT_01' },
  { id: 'T02', si: 'ඔරුකාරයාගේ මාලිමාව', icon: '🧭', hint: 'ගොඩින් බලද්දි ලකුණු දෙකයි. දියෙන් බැලුවොත් එකයි.', at: [DOCK[0] + 13, DOCK[1] + 8], yaw: 0, mark: '🌙', ask: 'අඩ සඳ දෙක එකට පේන තැනට හරවන්න.', opts: [], ans: [], dial: 68, gift: 'තොටේ ඉඳන් වැව් බැම්මේ සොරොව්වට කෙටි මඟ', line: 'HINT_02' },
  { id: 'T03', si: 'පරණ ටිකට් අච්චුව', icon: '🎫', hint: 'ආපහු යන බස් එකේ ගමන කියවන්න.', at: [BUSSTOP[0] + 5.5, BUSSTOP[1] - 3], yaw: 2.6, mark: '🚌', ask: 'ප්‍රවේශපත් කවුළුවේ අංක තුන.', opts: ['2', '4', '7'], ans: ['4', '7', '2'], gift: 'බස් ගමන් තුනක් නොමිලේ', line: 'HINT_03' },
  { id: 'T04', si: 'පියාපත් රටාව', icon: '🦋', hint: 'මල මත දෙකක්. වතුරේ තව දෙකක්.', at: [90, 203], yaw: -1.2, mark: '🦋', ask: 'කැඩුණු රටාවේ කොටස් තුන පිළිවෙළට තියන්න.', opts: ['මැද කොටස', 'දකුණු තටුව', 'වම් තටුව'], ans: ['වම් තටුව', 'දකුණු තටුව', 'මැද කොටස'], gift: 'ගෙදර මිදුලට සමනල මල් පාත්තියක්', line: 'HINT_04' },
  { id: 'T05', si: 'මෝලේ පුංචි දැති රෝදය', icon: '⚙️', hint: 'ලොකු එක වටයක් යද්දී පොඩි එක කී වතාවක් යයිද?', at: [MILL[0] + 7, MILL[1] + 6], yaw: 0.6, mark: '⚙', ask: 'පොඩි රෝදය කී වටයක් කරකවන්නද?', opts: ['1', '2', '3', '4'], ans: ['3'], gift: 'දිනේෂ්ගෙන් නොමිලේ අලුත්වැඩියාවක්', line: 'HINT_05' },
  { id: 'T06', si: 'ගොපල්ලාගේ ලී මුද්‍රාව', icon: '🐄', hint: 'මඩේ පුංචි පා සලකුණු අම්මා ළඟින් නවතිනවා.', at: [-172, -172], yaw: 0.4, mark: '🐾', ask: 'වසු පැටියාගේ සලකුණු ගිය පෙට්ටිය තෝරන්න.', opts: ['පළවෙනි මං තීරුව', 'දෙවෙනි මං තීරුව', 'තුන්වෙනි මං තීරුව'], ans: ['දෙවෙනි මං තීරුව'], gift: 'ගොපල්ලාගේ සිතියම: ඉතිරි නිධන්වල ප්‍රදේශ කුඩා වෙනවා', line: 'HINT_06' },
  { id: 'T07', si: 'වැහි බටනළාව', icon: '🎶', hint: 'දිග එකෙන් පටන් අරන් කෙටි එකෙන් නවතින්න.', at: [291, -214], yaw: -0.8, mark: '🎋', ask: 'බට හතර පිළිවෙළට තට්ටු කරන්න.', opts: ['1', '2', '3', '4'], ans: ['3', '1', '4', '2'], gift: 'E මෙනුවෙන් බටනළාව වාදනය කරන්න පුළුවන්', line: 'HINT_07' },
  { id: 'T08', si: 'හඳ එළියේ වී කරල', icon: '🌾', hint: 'ගහේ හෙවණ ගහට වඩා දිග දවසක කමත බලන්න.', at: [KAMATHA[0] + 5, KAMATHA[1] - 9], yaw: -0.3, mark: '🌕', ask: 'සිදුරෙන් බලලා වියළි ගහයි පැලයි එක රේඛාවකට ගන්න.', opts: [], ans: [], dial: 31, gift: 'විශේෂ බිත්තර වී මල්ලක්', line: 'HINT_08' },
  { id: 'T09', si: 'ගමේ පොදු යතුර', icon: '🗝️', hint: 'රොටිය, රෝදය, දෑකැත්ත. මේ තුනම එකම අතේ තිබුණා.', at: [SAMITHI[0] + 8, SAMITHI[1] + 5], yaw: 0.2, mark: '🔒', ask: 'ලී අගුලේ අංක තුන.', opts: ['1', '5', '8'], ans: ['5', '1', '8'], gift: 'මල්ලට අමතර කොටු හතරක්', line: 'HINT_09' },
  { id: 'T10', si: 'සීයාගේ පෙට්ටිය', icon: '📦', hint: 'අන්තිම එකාගෙ පිපාසෙ නිවුණාමයි පළවෙනියාගෙ වාරෙ.', at: MADUWA, yaw: 0, mark: '', ask: '', opts: [], ans: [], gift: 'පවුලේ කතා පොත', line: 'HINT_10' },
];
/** T09ට අංක සොයාගන්නා තැන් */
export const NOTES9: Record<string, { si: string; n: string }> = { roti: { si: 'නානාගේ බිල්පතේ රොටිය පිටුපස', n: '5' }, wheel: { si: 'දිනේෂ්ගේ බිත්තියේ රෝදය යට', n: '1' }, sickle: { si: 'සමිතියේ දෑකැත්ත යට', n: '8' } };
export interface Treasures { found: TId[]; near: TId[]; notes: string[]; tries: Partial<Record<TId, number>>; /** සුළං අඩිය සක්‍රියද */ wind: boolean; bus: number; fix: number }
export const newTreasures = (): Treasures => ({ found: [], near: [], notes: [], tries: {}, wind: false, bus: 0, fix: 0 });
export const tdef = (id: TId) => TREASURES.find((t) => t.id === id)!;
export const hasT = (s: GameState, id: TId) => s.tr.found.includes(id);
/** පළමු වතාවට පමණයි. ත්‍යාගය දෙවරක් නොලැබේ. */
export function find(s: GameState, id: TId): { ok: boolean; first: boolean } {
  if (hasT(s, id)) return { ok: false, first: false }; const first = !s.tr.found.length; s.tr.found.push(id); if (first) s.tr.wind = true; if (!s.tr.near.includes(id)) s.tr.near.push(id);
  if (id === 'T03') s.tr.bus += 3; if (id === 'T05') s.tr.fix++; if (id === 'T08') { if (canAdd(s, 'paddySeed', 1)) addItem(s, 'paddySeed', 1); else s.flags.t08owed = true; } return { ok: true, first };
}
/** කතාවේ M13 අවසන් නම් T10. පරණ සුරැකුම්වලටත් එක් වරයි. */
export const syncT10 = (s: GameState) => (s.missions.m13?.st === 'rewarded' || s.missions.m13?.st === 'done') && !hasT(s, 'T10') ? find(s, 'T10') : null;
export type Answer = 'ok' | 'wrong';
export function answer(s: GameState, id: TId, a: string[] | number): Answer { const t = tdef(id), good = typeof a === 'number' ? t.dial !== undefined && Math.abs(a - t.dial) <= 3 : t.ans.length > 0 && a.length === t.ans.length && a.every((x, i) => x === t.ans[i]); if (!good) s.tr.tries[id] = (s.tr.tries[id] ?? 0) + 1; return good ? 'ok' : 'wrong'; }
/** උත්සාහ තුනක් වැරදුණාම ඊළඟ පියවර පමණයි */
export const canHelp = (s: GameState, id: TId) => (s.tr.tries[id] ?? 0) >= 3;
export function helpStep(id: TId, a: string[]): string { const t = tdef(id); let i = 0; while (i < a.length && a[i] === t.ans[i]) i++; return t.ans[i] ?? ''; }
/** දුර අනුව මට්ටම. ඇතුල් වෙන සීමාවට වඩා මීටර් 5ක් ඈත් වෙනකම් එළියට එන්නේ නෑ. */
export const BANDS = [70, 35, 12, 3];
export function band(d: number, prev: number): number { let b = 0; for (const x of BANDS) if (d <= x) b++; while (b < prev && d <= BANDS[prev - 1] + (prev === 4 ? 0.8 : 5)) return prev; return b; }
/** නොසොයාගත් එකක නිවැරදි තැන වෙනුවට දළ ප්‍රදේශය */
export function area(s: GameState, id: TId): { at: P; r: number } { const t = tdef(id), r = hasT(s, 'T06') ? 24 : 55, n = +id.slice(1), a = n * 2.4; return { at: [t.at[0] + Math.cos(a) * r * 0.55, t.at[1] + Math.sin(a) * r * 0.55], r }; }
export const slots = (s: GameState) => (hasT(s, 'T09') ? 20 : 16);
export const okTreasures = (t: Treasures) => !!t && Array.isArray(t.found) && new Set(t.found).size === t.found.length && t.found.every((i) => TREASURES.some((d) => d.id === i)) && Array.isArray(t.notes) && Array.isArray(t.near) && [t.bus, t.fix].every((n) => Number.isFinite(n) && n >= 0 && n < 99);
// ———— බස් ගමන්
export interface Stop { id: string; si: string; at: P }
export const STOPS: Stop[] = [{ id: 'jn', si: 'හන්දිය', at: [15, 4.6] }, { id: 'home', si: 'ගෙදර ළඟ', at: [-92, 121] }, { id: 'sam', si: 'සමිති ශාලාව', at: [-248, 27] }, { id: 'kam', si: 'කමත සහ ධාවන වටය', at: [-438, 34] }, { id: 'hosp', si: 'සායනය', at: [87, 190] }, { id: 'sch', si: 'පාසල', at: [90, 240] }, { id: 'tem', si: 'පන්සල', at: [236, -84] }];
export const FARE = 30;
export const busOn = (h: number) => h >= 5.5 && h < 20.5;
