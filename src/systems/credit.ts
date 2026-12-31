import { type GameState, clamp, dayOf, hourOf, type Loan } from '../core/state';
import type { Result } from './farm';
import { addItem, canAdd, countItem, removeItem } from './inventory';
import { buyPrice, pay, SELL_KINDS, sellPrice, shopOpen } from './economy';
import { ITEMS, type ItemId } from '../data/items';
/** සියල්ල ක්‍රීඩාවේ කල්පිත කොන්දේසි. පොලිය දිනපතා හෝ පොලිය මත නැවත එකතු නොවේ. */
export const RATE = 0.04, LOAN_DAYS = 20, TAB_MAX = 800, TAB_DAYS = 5, GRACE_H = 48, DUE_HOUR = 18;
/** නියමිත දිනයේ සවස 6, මුළු මිනිත්තු ගණනින් */
export const dueAt = (day: number) => (day - 1) * 1440 + DUE_HOUR * 60;
export const owed = (l: Loan | null) => (l ? l.principal + l.interest : 0);
/** ඊළඟට ගෙවිය යුතු මුදල සහ දිනය */
export function nextDue(l: Loan): { amt: number; at: number } { if (l.plan?.length) { const left = owed(l), later = (l.plan.length - 1) * 1000; return { amt: Math.max(0, left - later), at: dueAt(l.plan[0]) }; } return { amt: owed(l), at: l.due }; }
export const overdue = (s: GameState) => !!s.loan && s.minutes > nextDue(s.loan).at + GRACE_H * 60;
export function borrow(s: GameState, amt: number): Result {
  if (s.loan) return { ok: false, msg: 'දැනට තියෙන ණය ඉවර කරලා ඊළඟ එක ගන්න.' };
  if (amt < 1000 || amt > 5000 || amt % 500) return { ok: false, msg: 'රු. 1,000 සිට 5,000 දක්වා විතරයි.' };
  const day = dayOf(s); s.loan = { kind: 'samithi', principal: amt, interest: Math.round(amt * RATE), due: dueAt(day + LOAN_DAYS), at: Math.floor(s.minutes), ext: false }; s.loans++; pay(s, amt, 'ගොවි සමිතිය', 'වගා ණය (ආදායමක් නොවේ)');
  return { ok: true, msg: `රු. ${amt}ක් අතට ලැබුණා.` };
}
/** මුලින් පොලියට, ඉතිරිය මුලට. වාරික පොත් වල කාලසටහනත් ඉදිරියට. */
function credit(s: GameState, amt: number) { const l = s.loan!, i = Math.min(l.interest, amt); l.interest -= i; l.principal -= amt - i; if (l.plan) while (l.plan.length > 1 && owed(l) <= (l.plan.length - 1) * 1000) l.plan.shift(); if (owed(l) <= 0) { if (l.kind === 'red') s.flags.redDone = true; s.loan = null; } }
export function repay(s: GameState, amt: number): Result {
  if (!s.loan) return { ok: false, msg: 'ගෙවන්න ණයක් නෑ.' }; amt = Math.min(Math.floor(amt), owed(s.loan)); if (amt <= 0 || s.money < amt) return { ok: false, msg: 'අතේ මුදල මදි.' };
  pay(s, -amt, 'ගොවි සමිතිය', 'ණය ගෙවීම'); credit(s, amt); return { ok: true, msg: s.loan ? `රු. ${amt}ක් ගෙව්වා. ඉතිරිය රු. ${owed(s.loan)}.` : 'ණය සම්පූර්ණයෙන්ම ඉවරයි!' };
}
/** අස්වැන්න ණයට බැර කිරීම. අතට මුදල් නොදේ. */
export function repayGoods(s: GameState): Result {
  if (!s.loan) return { ok: false, msg: 'ගෙවන්න ණයක් නෑ.' }; let val = 0, n = 0; const max = owed(s.loan);
  for (const id of SELL_KINDS) while (countItem(s, id) && val < max) { removeItem(s, id, 1); val += sellPrice(s, id); n++; }
  if (!n) return { ok: false, msg: 'බැර කරන්න අස්වැන්නක් මල්ලේ නෑ.' }; credit(s, Math.min(val, max)); s.txs.unshift({ at: Math.floor(s.minutes), who: 'ගොවි සමිතිය', what: `එළවළු ${n}ක් ණයට බැර (රු. ${Math.min(val, max)})`, amt: 0, bal: s.money });
  return { ok: true, msg: `එළවළු ${n}ක් බාරගෙන රු. ${Math.min(val, max)}ක් ණයෙන් අඩු කළා.` };
}
export function extend(s: GameState): Result { const l = s.loan; if (!l || l.ext) return { ok: false, msg: l ? 'දිගුවක් දෙන්නේ එක වතාවයි.' : 'ණයක් නෑ.' }; l.ext = true; l.due += 7 * 1440; if (l.plan) l.plan = l.plan.map((d) => d + 7); return { ok: true, msg: 'දින හතක් කල් දුන්නා. අමතර පොලියක් නෑ.' }; }
/** “තාත්තාගේ රතු පොත”: පෙර කන්නයේ ඉතිරිය. අතට මුදල් නොලැබේ. */
export function redBook(s: GameState) { s.loan = { kind: 'red', principal: 3000, interest: 0, due: dueAt(21), at: Math.floor(s.minutes), ext: false, plan: [7, 14, 21] }; s.flags.red = true; }
// ———— මාලිනීගේ ණය පොත: අත්‍යවශ්‍ය බඩු පමණි
export const TAB_ITEMS: ItemId[] = ['rice', 'dhal', 'coconut', 'biscuit', 'waterBottle', 'seedOkra', 'seedBean'];
export const tabLate = (s: GameState) => s.tab.owe > 0 && s.minutes > s.tab.due;
export function buyTab(s: GameState, id: ItemId, tx: string): Result {
  if (s.txDone.includes(tx)) return { ok: false, msg: 'මේ ගනුදෙනුව දැනටම ඉවරයි.' }; const c = buyPrice(s, id), st = s.shop.stock[id] ?? 0;
  if (!shopOpen(s)) return { ok: false, msg: 'කඩේ වහලා.' }; if (!TAB_ITEMS.includes(id)) return { ok: false, msg: 'පොතට දෙන්නේ අත්‍යවශ්‍ය බඩු විතරයි.' }; if (tabLate(s)) return { ok: false, msg: 'කලින් බිල ගෙවලා ඉමු පුතේ.' }; if (s.tab.owe + c > TAB_MAX) return { ok: false, msg: `පොතේ සීමාව රු. ${TAB_MAX}යි.` }; if (!st) return { ok: false, msg: 'තොග ඉවරයි.' }; if (!canAdd(s, id, 1)) return { ok: false, msg: 'මල්ලේ ඉඩ මදි.' };
  s.txDone.push(tx); if (s.tab.owe === 0) s.tab.due = Math.floor(s.minutes) + TAB_DAYS * 1440; s.tab.owe += c; s.shop.stock[id] = st - 1; addItem(s, id, 1); return { ok: true, msg: `${ITEMS[id].si} පොතට ලිව්වා. දැන් රු. ${s.tab.owe}යි.` };
}
export function payTab(s: GameState): Result { if (!s.tab.owe) return { ok: false, msg: 'පොතේ ණයක් නෑ.' }; const a = Math.min(s.money, s.tab.owe); if (a <= 0) return { ok: false, msg: 'අතේ සල්ලි නෑ.' }; pay(s, -a, 'මාලිනී ස්ටෝර්ස්', 'ණය පොත ගෙවීම'); s.tab.owe -= a; if (!s.tab.owe) s.trust.malini = clamp((s.trust.malini ?? 35) + 2); return { ok: true, msg: s.tab.owe ? `ඉතිරිය රු. ${s.tab.owe}.` : 'ණය පොත හරි.' }; }
/** අද මතක් කළ යුතු දේ */
export function reminders(s: GameState): string[] {
  const o: string[] = [], d = dayOf(s); if (s.loan) { const n = nextDue(s.loan), dd = Math.floor(n.at / 1440) + 1; if (overdue(s)) o.push('ණයේ සහන කාලයත් ඉවරයි. සමිතියේ රේණුකා එක්ක කතා කරලා විසඳුමක් ගන්න.'); else if (dd - d === 2 || dd === d || d > dd) o.push(`${d > dd ? 'ණය වාරිකය පරක්කුයි' : dd === d ? 'අද හවස 6ට කලින් ණයට' : 'තව දින දෙකකින් ණයට'} රු. ${n.amt}ක් ගෙවන්න තියෙනවා.`); }
  if (s.tab.owe) { const dd = Math.floor(s.tab.due / 1440) + 1; if (d >= dd - 1) o.push(`මාලිනී නැන්දාගේ පොතේ රු. ${s.tab.owe}ක් තියෙනවා.`); }
  if (s.ending === 'havul') { if (s.supply.missed) o.push('සමිතියට සතියේ එළවළු දුන්නේ නෑ. දෙනකම් හොඳ මිල නැවතිලා.'); else if (s.supply.due - d <= 1) o.push('හවුල් අස්වැන්න: සමිතියට එළවළු 5ක් දෙන්න කාලය හරි.'); }
  return o;
}
// ———— දින කුලිය
export const WORK_H = 3, WAGE = 450;
export function canWork(s: GameState): Result { const h = hourOf(s); if (h < 5.5 || h > 14) return { ok: false, msg: 'කුලී වැඩ පටන් ගන්නේ උදේ 5.30 සිට දවල් 2 වෙනකම්.' }; if (s.talked.wageDay === dayOf(s)) return { ok: false, msg: 'අද වැඩේ ඉවරයි. හෙට එන්න.' }; if (s.needs.rest < 20 || s.needs.food < 10 || s.needs.water < 10) return { ok: false, msg: 'මහන්සි වැඩියි. කාලා බීලා, විවේකයක් අරන් එන්න.' }; return { ok: true, msg: '' }; }
export function wage(s: GameState) { s.talked.wageDay = dayOf(s); pay(s, WAGE, 'සෝමපාල මාමා', 'දින කුලිය පැය 3'); s.needs.food = clamp(s.needs.food + 40); s.needs.water = clamp(s.needs.water + 25); }
// ———— හවුල් අස්වැන්න: සතියකට වරක් සැපයුම
export const SUPPLY_N = 5;
export function supply(s: GameState): Result { const n = SELL_KINDS.reduce((a, i) => a + countItem(s, i), 0); if (n < SUPPLY_N) return { ok: false, msg: `එළවළු ${SUPPLY_N}ක් ඕනෙ. දැනට ${n}යි.` }; let k = SUPPLY_N; for (const i of SELL_KINDS) { const q = Math.min(k, countItem(s, i)); if (q) removeItem(s, i, q); k -= q; } s.supply = { due: dayOf(s) + 7, missed: false }; s.trust.renuka = clamp((s.trust.renuka ?? 35) + 2); return { ok: true, msg: `බාරගත්තා. ඊළඟ එක දවස ${s.supply.due}ට.` }; }
export function stepCreditDay(s: GameState) { if (s.ending === 'havul' && dayOf(s) > s.supply.due) s.supply.missed = true; }
