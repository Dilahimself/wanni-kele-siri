import { type GameState, SAVE_VERSION, newGame } from '../core/state';
import { ITEMS } from '../data/items';
import { CROPS } from '../data/crops';
import { ensureFleet, okRoad } from '../systems/road';
import { okTreasures, syncT10 } from '../systems/treasure';
export interface SaveFile { app: 'wanni-kele-siri'; v: number; at: number; state: GameState }
export const pack = (state: GameState): SaveFile => ({ app: 'wanni-kele-siri', v: SAVE_VERSION, at: Date.now(), state: structuredClone(state) });
const num = (v: unknown, a: number, b: number) => typeof v === 'number' && Number.isFinite(v) && v >= a && v <= b;
/** ආයාත කළ හෝ කියවූ සුරැකුමක් පරීක්ෂා කරයි. වැරදි නම් හේතුව සිංහලෙන්. */
export function unpack(raw: unknown): { ok: true; save: SaveFile } | { ok: false; msg: string } {
  const bad = (msg: string) => ({ ok: false as const, msg });
  const f = raw as SaveFile;
  if (!f || typeof f !== 'object' || f.app !== 'wanni-kele-siri' || !f.state || typeof f.state !== 'object') return bad('මේක “වන්නි කැලේ සිරි” සුරැකුමක් නෙවෙයි.');
  if (!num(f.v, 0, 1e6)) return bad('සුරැකුමේ අනුවාදය හඳුනාගන්න බෑ.');
  if (f.v > SAVE_VERSION) return bad('මේ සුරැකුම අලුත් අනුවාදයකින්. ගේම් එක යාවත්කාලීන කරලා බලන්න.');
  const s = migrate(f.state, f.v);
  try {
    if (!num(s.minutes, 0, 1e8) || !num(s.money, 0, 1e9) || !num(s.rng, 0, 2 ** 32) || !num(s.tank.store, 0, 1000)) return bad('සුරැකුමේ අගයන් වැරදියි.');
    if (!Array.isArray(s.bag) || s.bag.length > 20 || !s.bag.every((b) => Object.hasOwn(ITEMS, b.id) && num(b.qty, 1, 999))) return bad('සුරැකුමේ බඩු මල්ල හානි වෙලා.');
    if (!Array.isArray(s.beds) || s.beds.length > 60 || !s.beds.every((b) => (b.crop === null || Object.hasOwn(CROPS, b.crop)) && num(b.moisture, 0, 100) && num(b.ageH, 0, 1e5))) return bad('සුරැකුමේ වගා විස්තර හානි වෙලා.');
    if (!num(s.pos.x, -700, 3100) || !num(s.pos.z, -2100, 2100) || !num(s.pos.yaw, -1e6, 1e6)) return bad('සුරැකුමේ ස්ථානය වැරදියි.');
    if (!['health', 'stamina', 'food', 'water', 'rest', 'protein'].every((k) => num((s.needs as unknown as Record<string, unknown>)[k], 0, 100))) return bad('සුරැකුමේ ශරීර ලකුණු වැරදියි.');
    if (typeof s.look.name !== 'string' || !['boy', 'girl'].includes(s.look.kind)) return bad('සුරැකුමේ චරිතය හානි වෙලා.');
    s.look.name = s.look.name.slice(0, 16);
    if (!Array.isArray(s.clues) || !Array.isArray(s.txDone) || !Array.isArray(s.ledger) || !Array.isArray(s.weather.slots) || !num(s.weather.now, 0, 3)) return bad('සුරැකුම හානි වෙලා.');
    if (!Object.values(s.missions).every((m) => Array.isArray(m?.done)) || !['m01', 'm02', 'm02b', 'm15'].every((m) => s.missions[m])) return bad('සුරැකුමේ කතාව හානි වෙලා.');
    if (!Array.isArray(s.txs) || !num(s.tab?.owe, 0, 1e6) || (s.loan && (!num(s.loan.principal, 0, 1e6) || !num(s.loan.interest, 0, 1e6) || !num(s.loan.due, 0, 1e8))) || !['p1', 'p2'].includes(s.voice)) return bad('සුරැකුමේ ණය හෝ ගිණුම් විස්තර හානි වෙලා.');
    if (!okTreasures(s.tr)) return bad('සුරැකුමේ නිධන් විස්තර හානි වෙලා.'); if (s.way && (!num(s.way.x, -700, 700) || !num(s.way.z, -700, 700) || typeof s.way.si !== 'string')) s.way = null;
    if (!okRoad(s.road)) return bad('සුරැකුමේ වාහන විස්තර හානි වෙලා.');
  } catch { return bad('සුරැකුම හානි වෙලා.'); }
  return { ok: true, save: { ...f, v: SAVE_VERSION, state: s } };
}
/** පරණ අනුවාදවල නැති ක්ෂේත්‍ර අලුත් මූලික අගයන්ගෙන් පුරවයි. */
export function migrate(s: GameState, from: number): GameState {
  const d = newGame(typeof s.seed === 'number' ? s.seed : 1) as unknown as Record<string, unknown>;
  const src = s as unknown as Record<string, unknown>, out: Record<string, unknown> = {};
  for (const k of Object.keys(d)) {
    const a = d[k], b = src[k];
    out[k] = b === undefined ? a : a && typeof a === 'object' && !Array.isArray(a) && b && typeof b === 'object' ? { ...(a as object), ...(b as object) } : b;
  }
  // 0.1 සුරැකුම්: හඬ චරිතයට ගැළපෙන්න. අලුත් ණයක් පවරන්නේ නැත.
  if (from < 2 && !src.voice) out.voice = (out.look as { kind?: string })?.kind === 'girl' ? 'p2' : 'p1';
  out.v = SAVE_VERSION;
  // 0.3: ලැයිස්තුවේ නැති රථ පමණක් එක් වරක් එකතු වේ. පරණ සුරැකුමක අලුත් ණයක් නැත.
  const g = structuredClone(out) as unknown as GameState; if (g.road && typeof g.road.v === 'object') ensureFleet(g);
  // 0.4: වෙහෙස තීරුවක් නෑ. M13 අවසන් නම් T10 එක් වරක් ලැබේ.
  if (g.needs) g.needs.stamina = g.needs.rest = 100; if (g.missions && g.tr && Array.isArray(g.tr.found)) syncT10(g); return g;
}
