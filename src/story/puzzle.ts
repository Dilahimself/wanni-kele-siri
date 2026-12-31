/** තුන්වක්කඩ ලී ආකෘතිය. වතුර ඒකක 6යි, දොරකින් 2යි. නිවැරදි පිළිවෙළ: කොකා (පහළ) → මාළුවා (මැද) → වී කරල (උඩ). */
export type Gate = 'low' | 'mid' | 'up';
export const ORDER: Gate[] = ['low', 'mid', 'up'];
export interface Puzzle { water: number; got: Record<Gate, number>; opened: Gate[]; stuck: boolean; tries: number; solved: boolean }
export const newPuzzle = (): Puzzle => ({ water: 6, got: { low: 0, mid: 0, up: 0 }, opened: [], stuck: false, tries: 0, solved: false });
/** උඩ දොරක් කලින් ඇරියොත් පහළට වතුර යන්නේ නැත */
export function open(p: Puzzle, g: Gate): 'ok' | 'wrong' | 'solved' | 'no' {
  if (p.solved || p.stuck || p.opened.includes(g)) return 'no';
  const good = ORDER[p.opened.length] === g; p.opened.push(g); p.water -= 2; p.got[g] += 2;
  if (!good) { p.stuck = true; p.tries++; return 'wrong'; }
  if (p.opened.length === 3) { p.solved = true; return 'solved'; } return 'ok';
}
export function reset(p: Puzzle) { if (p.solved) return; p.water = 6; p.got = { low: 0, mid: 0, up: 0 }; p.opened = []; p.stuck = false; }
export const showVerse = (p: Puzzle) => p.tries >= 2;
export const canAsk = (p: Puzzle) => p.tries >= 3;
export const nextGate = (p: Puzzle): Gate | null => (p.solved ? null : p.stuck ? ORDER[0] : ORDER[p.opened.length]);
/** අහපු කතාව: සිද්ධි පිළිවෙළ */
export const EVENTS = [{ id: 'complain', si: 'වතුර නැති පැමිණිල්ල මුරපොළට ලැබුණා', by: 'රාළහාමි · දවල්' }, { id: 'dry', si: 'පහළ ලියැද්ද වේළිලා තියෙනවා දැක්කා', by: 'ආච්චි · හවස් වෙද්දී' }, { id: 'box', si: 'සීයා පෙට්ටිය අරන් කැලේට ගියා', by: 'සෝමපාල · ඝන්ටාරයට පස්සේ' }];
export const eventsOk = (ids: string[]) => ids.length === 3 && ids.every((x, i) => x === EVENTS[i].id);
