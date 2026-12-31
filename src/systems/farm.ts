import { type Bed, type GameState, clamp, emptyBed, totalHours, dayOf } from '../core/state';
import { CROPS, type CropId, cropFromSeed } from '../data/crops';
import { type ItemId, ITEMS } from '../data/items';
import { addItem, canAdd, countItem, removeItem } from './inventory';
export type Result = { ok: true; msg: string; qty?: number } | { ok: false; msg: string };
const no = (msg: string): Result => ({ ok: false, msg });

export const isReady = (b: Bed) => !!b.crop && b.ageH >= CROPS[b.crop].days * 24;
export const growth = (b: Bed) => (b.crop ? Math.min(1, b.ageH / (CROPS[b.crop].days * 24)) : 0);
export const care = (b: Bed) => (b.careN ? b.careSum / b.careN : 0.7);
/** අස්වැන්න = මූලික × (0.4 + 0.6 × රැකවරණය) × (1 − හානිය) */
export const yieldOf = (base: number, c: number, dmg: number) => Math.round(base * (0.4 + 0.6 * clamp(c, 0, 1)) * (1 - clamp(dmg, 0, 1)));

export function stepBeds(s: GameState, hour: number) {
  const w = s.weather.now, day = hour >= 6 && hour < 18;
  for (const b of s.beds) {
    const rain = w === 3 ? 14 : w === 2 ? 7 : 0;
    const evap = day ? (w === 0 ? 2.6 : w === 1 ? 1.6 : 0.4) : 0.5;
    b.moisture = clamp(b.moisture + rain - evap - (b.moisture > 82 ? 9 : 0));
    b.weeds = clamp(b.weeds + (b.tilled ? 0.35 : 0.15));
    if (!b.crop) continue;
    const c = CROPS[b.crop];
    b.nutrition = clamp(b.nutrition - 0.28);
    const [lo, hi] = c.wet;
    const mo = b.moisture < lo ? b.moisture / lo : b.moisture > hi ? Math.max(0, 1 - (b.moisture - hi) / 25) : 1;
    b.careSum += 0.5 * mo + 0.25 * Math.min(1, b.nutrition / 40) + 0.25 * (1 - b.weeds / 100); b.careN++;
    if (b.moisture < lo) b.dryH++;
    if (b.moisture > hi) b.wetH++;
    if (b.moisture < 8 || b.moisture > 94) b.damage = Math.min(0.6, b.damage + 0.003);
    b.ageH = Math.min(c.days * 24, b.ageH + (b.moisture > 8 ? 1 : 0.3));
  }
}
export function till(s: GameState, b: Bed): Result {
  if (b.crop) return no('මේකේ දැනටම වගාවක් තියෙනවා.');
  if (b.tilled) return no('පාත්තිය සකසලා ඉවරයි.');
  if (!countItem(s, 'udalla')) return no('උදැල්ලක් ඕනෙ.');
  b.tilled = true; b.weeds = 0; b.nutrition = clamp(b.nutrition + 10);
  return { ok: true, msg: 'පාත්තිය සැකසුවා. දැන් බීජ දාන්න.' };
}
export function plant(s: GameState, b: Bed, seed: ItemId): Result {
  const crop = cropFromSeed(seed);
  if (!crop) return no('මේක වපුරන්න බෑ.');
  if (!b.tilled) return no('මුලින් උදැල්ලෙන් පස පෙරළන්න.');
  if (b.crop) return no('මේකේ දැනටම වගාවක් තියෙනවා.');
  if (!removeItem(s, seed, 1)) return no('බීජ නෑ.');
  Object.assign(b, { crop, ageH: 0, damage: 0, harvestsLeft: CROPS[crop].harvests, careSum: 0, careN: 0, dryH: 0, wetH: 0 });
  return { ok: true, msg: `${CROPS[crop].si} වැපුරුවා. තව දින ${CROPS[crop].days}කින් මුල් අස්වැන්න.` };
}
export function waterBed(s: GameState, b: Bed): Result {
  if (s.bucket <= 0) return no('බාල්දිය හිස්. ළිඳෙන් පුරවාගන්න.');
  s.bucket--; b.moisture = clamp(b.moisture + 34); b.lastWatered = totalHours(s);
  return { ok: true, msg: b.moisture > 85 ? 'වතුර වැඩියි වගේ. දැන් ඇති.' : 'පාත්තියට වතුර දැම්මා.' };
}
export function weed(b: Bed): Result { b.weeds = 0; return { ok: true, msg: 'වල් පැළ ගැලෙව්වා.' }; }
export function fertilise(s: GameState, b: Bed): Result {
  if (!removeItem(s, 'compost', 1)) return no('පොහොර නෑ.');
  b.nutrition = clamp(b.nutrition + 45);
  return { ok: true, msg: 'පොහොර දැම්මා.' };
}
export function reason(b: Bed): string {
  const n = Math.max(1, b.careN), r: string[] = [];
  if (b.dryH / n > 0.2) r.push('වතුර මදි වුණා');
  if (b.wetH / n > 0.2) r.push('වතුර වැඩි වුණා');
  if (b.nutrition < 40) r.push('පස කෙට්ටු වුණා');
  if (b.weeds > 45) r.push('වල් පැළ වැඩියි');
  if (b.damage > 0.1) r.push('පැළවලට හානි වුණා');
  return r.length ? r.join(', ') : 'හොඳට බලාගත්තා';
}
export function harvest(s: GameState, b: Bed): Result {
  if (!isReady(b)) return no('තාම නෙළන්න කල් වැඩියි.');
  const crop = b.crop as CropId, c = CROPS[crop];
  const qty = Math.max(1, yieldOf(c.base, care(b), b.damage));
  if (!canAdd(s, c.out, qty)) return no('මල්ලේ ඉඩ මදි. මොනවහරි විකුණලා එන්න.');
  addItem(s, c.out, qty);
  s.ledger.unshift({ day: dayOf(s), text: `පාත්තිය ${b.id}: ${c.si} ${qty}ක්. ${reason(b)}.` }); s.ledger.length = Math.min(s.ledger.length, 30);
  s.stats.harvested += qty; b.harvestsLeft--;
  if (b.harvestsLeft <= 0) Object.assign(b, emptyBed(b.id), { moisture: b.moisture, nutrition: Math.max(20, b.nutrition - 10) });
  else b.ageH = (c.days - c.regrow) * 24;
  return { ok: true, qty, msg: `${ITEMS[c.out].si} ${qty}ක් නෙළුවා.` };
}
