import { type GameState, clamp, dayOf, hourOf } from '../core/state';
import { ITEMS, SHOP_LIST, SELLABLE, type ItemId } from '../data/items';
import { nextRandom } from '../core/rng';
import { addItem, canAdd, countItem, removeItem } from './inventory';
import type { Result } from './farm';
export const OPEN = 6.5, CLOSE = 19.5;
export const shopOpen = (s: GameState) => hourOf(s) >= OPEN && hourOf(s) < CLOSE;
export const buyPrice = (s: GameState, id: ItemId) => Math.round((ITEMS[id].price * (s.shop.mult[id] ?? 1)) / 5) * 5;
export const sellPrice = (s: GameState, id: ItemId) => Math.floor(ITEMS[id].price * (s.shop.mult[id] ?? 1) * 0.7);
export function stepShopDay(s: GameState) {
  for (const id of new Set([...SHOP_LIST, ...SELLABLE])) {
    const m = s.shop.mult[id] ?? 1;
    s.shop.mult[id] = clamp(m + (1 - m) * 0.25 + (nextRandom(s) - 0.5) * 0.24, 0.75, 1.35);
  }
  if (dayOf(s) >= s.shop.nextRestock) {
    for (const id of SHOP_LIST) s.shop.stock[id] = Math.max(s.shop.stock[id] ?? 0, ITEMS[id].stock ?? 10);
    s.shop.nextRestock = dayOf(s) + 3;
  }
}
/** සම්පූර්ණ ගනුදෙනුව එකවර. tx අංකය එකම නම් දෙවරක් සිදු නොවේ. */
function once(s: GameState, tx: string) { if (s.txDone.includes(tx)) return false; s.txDone.push(tx); if (s.txDone.length > 40) s.txDone.shift(); return true; }
export function buy(s: GameState, id: ItemId, qty: number, tx: string): Result {
  if (s.txDone.includes(tx)) return { ok: false, msg: 'මේ ගනුදෙනුව දැනටම ඉවරයි.' };
  if (!shopOpen(s)) return { ok: false, msg: 'කඩේ වහලා. උදේ 6.30ට අරිනවා.' };
  const cost = buyPrice(s, id) * qty, st = s.shop.stock[id] ?? 0;
  if (st < qty) return { ok: false, msg: `තොග ඉවරයි. අලුත් තොග ${s.shop.nextRestock} වෙනි දවසේ එනවා.` };
  if (s.money < cost) return { ok: false, msg: `තව රු. ${cost - s.money}ක් මදි.` };
  if (!canAdd(s, id, qty)) return { ok: false, msg: 'මල්ලේ ඉඩ මදි.' };
  once(s, tx); s.money -= cost; s.shop.stock[id] = st - qty; addItem(s, id, qty);
  return { ok: true, msg: `${ITEMS[id].si} ගත්තා. රු. ${cost}යි.` };
}
export function sell(s: GameState, id: ItemId, qty: number, tx: string): Result {
  if (s.txDone.includes(tx)) return { ok: false, msg: 'මේ ගනුදෙනුව දැනටම ඉවරයි.' };
  if (!shopOpen(s)) return { ok: false, msg: 'කඩේ වහලා. උදේ 6.30ට අරිනවා.' };
  if (!SELLABLE.includes(id)) return { ok: false, msg: 'මාලිනී නැන්දා මේවා ගන්නේ නෑ.' };
  if (qty < 1 || countItem(s, id) < qty) return { ok: false, msg: 'විකුණන්න ඒ තරම් නෑ.' };
  once(s, tx); const gain = sellPrice(s, id) * qty;
  removeItem(s, id, qty); s.money += gain; s.stats.sold += qty; s.stats.earned += gain;
  s.shop.mult[id] = clamp((s.shop.mult[id] ?? 1) - qty * 0.004, 0.75, 1.35);
  return { ok: true, msg: `${ITEMS[id].si} ${qty}ක් වික්කා. රු. ${gain}ක් ලැබුණා.` };
}
