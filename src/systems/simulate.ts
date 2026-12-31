import { type GameState, clamp, dayOf } from '../core/state';
import { ITEMS, type ItemId } from '../data/items';
import { rollDayWeather, stepWeather } from './weather';
import { stepBeds } from './farm';
import { stepShopDay } from './economy';
import { stepCreditDay } from './credit';
import { addItem, canAdd, countItem, removeItem, stepSpoil } from './inventory';
import type { Result } from './farm';

export const TANK_MAX = 1000;
export function stepTank(s: GameState, hour: number) {
  const w = s.weather.now, day = hour >= 6 && hour < 18, t = s.tank;
  const inflow = w === 3 ? 7 : w === 2 ? 2.5 : 0;
  const evap = day ? (w === 0 ? 0.35 : 0.15) : 0.05;
  const release = Math.min(t.store, hour >= 6 && hour < 12 && t.store > 60 ? 1 : 0);
  let next = Math.max(0, t.store + inflow - evap - release);
  if (next > TANK_MAX) { t.spilled += next - TANK_MAX; next = TANK_MAX; }
  t.store = next;
  if (s.field.cleared) s.field.water = clamp(s.field.water + (release ? 4 : -0.4) + (w >= 2 ? 3 : 0));
}
/** ලෝකයේ එක් පැයක්. අවදියෙන් සිටියත් නිදාගත්තත් එකම ගණනයයි. */
export function stepWorldHour(s: GameState, hour: number): string[] {
  if (hour === 0) {
    s.weather.slots = s.weather.next;
    s.weather.dryDays = s.weather.slots.some((x) => x >= 2) ? 0 : s.weather.dryDays + 1;
    s.weather.next = rollDayWeather(s, dayOf(s) + 1);
    stepShopDay(s); stepCreditDay(s);
    s.needs.protein = Math.round(s.needs.protein * 0.4);
  }
  stepWeather(s, hour); stepTank(s, hour); stepBeds(s, hour);
  return stepSpoil(s);
}
export function stepNeedsHour(s: GameState, asleep: boolean, hardSun = false) {
  const n = s.needs;
  if (asleep) { n.rest = clamp(n.rest + 12); n.food = clamp(n.food - 1.5); n.water = clamp(n.water - 1.8); n.health = clamp(n.health + (n.food > 15 && n.water > 15 ? 2 : 0)); }
  else { n.food = clamp(n.food - 3); n.water = clamp(n.water - 4 - (hardSun ? 2 : 0)); n.rest = clamp(n.rest - 4); }
  if (n.food <= 0 || n.water <= 0) { n.starveH++; if (n.starveH > 1) n.health = clamp(n.health - 6); } else n.starveH = 0;
}
/** මිනිත්තු ගණනක් ඉදිරියට. පැය මායිම් සියල්ල පියවරෙන් පියවර ගණනය කරයි. */
export function advance(s: GameState, mins: number, opt: { asleep?: boolean; hardSun?: boolean } = {}) {
  const spoiled: string[] = [];
  let left = mins;
  while (left > 1e-9) {
    const toHour = 60 - (s.minutes % 60), step = Math.min(left, toHour);
    left -= step;
    if (step >= toHour - 1e-9) {
      s.minutes = Math.round((s.minutes + step) / 60) * 60;
      spoiled.push(...stepWorldHour(s, (s.minutes / 60) % 24)); stepNeedsHour(s, !!opt.asleep, opt.hardSun);
    } else s.minutes += step;
  }
  return spoiled;
}
export function eat(s: GameState, id: ItemId): Result {
  const d = ITEMS[id];
  if (d.kind !== 'food' || !removeItem(s, id, 1)) return { ok: false, msg: 'මේක කන්න බෑ.' };
  const n = s.needs; n.food = clamp(n.food + (d.sat ?? 0)); n.water = clamp(n.water + (d.water ?? 0)); n.protein = clamp(n.protein + (d.protein ?? 0));
  return { ok: true, msg: d.sat ? `${d.si} කෑවා.` : 'වතුර බිව්වා.' };
}
export function drink(s: GameState): Result {
  if (s.bottle <= 0) return { ok: false, msg: 'බෝතලය හිස්. ළිඳෙන් පුරවාගන්න.' };
  s.bottle--; s.needs.water = clamp(s.needs.water + 30); return { ok: true, msg: 'වතුර බිව්වා.' };
}
export const RECIPE: ItemId[] = ['rice', 'dhal', 'coconut'];
export function cook(s: GameState): Result {
  const miss = RECIPE.filter((i) => !countItem(s, i));
  if (miss.length) return { ok: false, msg: `තව ඕනෙ: ${miss.map((i) => ITEMS[i].si).join(', ')}` };
  if (!canAdd(s, 'riceDhal', 3)) return { ok: false, msg: 'මල්ලේ ඉඩ මදි.' };
  RECIPE.forEach((i) => removeItem(s, i, 1)); addItem(s, 'riceDhal', 3);
  return { ok: true, msg: 'බත් සහ පරිප්පු වේල් තුනක් ඉව්වා.' };
}
