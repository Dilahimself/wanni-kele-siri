import { type GameState, type Slot, totalHours } from '../core/state';
import { ITEMS, type ItemId } from '../data/items';
import { slots } from './treasure';
export const MAX_SLOTS = 16, MAX_KG = 20, STACK = 30;
export const countItem = (s: GameState, id: ItemId) => s.bag.reduce((n, b) => n + (b.id === id ? b.qty : 0), 0);
export const bagKg = (s: GameState) => s.bag.reduce((n, b) => n + ITEMS[b.id].kg * b.qty, 0);
function expiry(s: GameState, id: ItemId) { const d = ITEMS[id].keepDays; return d ? (Math.floor(totalHours(s) / 24) + d + 1) * 24 : undefined; }
export function canAdd(s: GameState, id: ItemId, qty: number) {
  if (bagKg(s) + ITEMS[id].kg * qty > MAX_KG + 1e-6) return false;
  const exp = expiry(s, id);
  const room = s.bag.reduce((n, b) => n + (b.id === id && b.exp === exp ? STACK - b.qty : 0), 0);
  return Math.ceil(Math.max(0, qty - room) / STACK) + s.bag.length <= slots(s);
}
export function addItem(s: GameState, id: ItemId, qty: number) {
  if (!canAdd(s, id, qty)) return false;
  const exp = expiry(s, id);
  for (const b of s.bag) if (b.id === id && b.exp === exp && qty > 0) { const k = Math.min(qty, STACK - b.qty); b.qty += k; qty -= k; }
  while (qty > 0) { const k = Math.min(qty, STACK); const n: Slot = { id, qty: k }; if (exp !== undefined) n.exp = exp; s.bag.push(n); qty -= k; }
  return true;
}
export function removeItem(s: GameState, id: ItemId, qty: number) {
  if (countItem(s, id) < qty) return false;
  for (const b of s.bag.filter((b) => b.id === id).sort((a, b) => (a.exp ?? 1e9) - (b.exp ?? 1e9))) { const k = Math.min(qty, b.qty); b.qty -= k; qty -= k; }
  s.bag = s.bag.filter((b) => b.qty > 0);
  return true;
}
export function stepSpoil(s: GameState): string[] {
  const h = totalHours(s), out: string[] = [];
  for (const b of s.bag) if (b.exp !== undefined && h >= b.exp) out.push(ITEMS[b.id].si);
  if (out.length) s.bag = s.bag.filter((b) => b.exp === undefined || h < b.exp);
  return out;
}
export const spoilsSoon = (s: GameState, b: Slot) => b.exp !== undefined && b.exp - totalHours(s) <= 12;
