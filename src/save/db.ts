import type { GameState } from '../core/state';
import { pack, unpack, type SaveFile } from './schema';
const DB = 'wanni-kele-siri', STORE = 'saves';
export const MANUAL = ['slot1', 'slot2', 'slot3'] as const, AUTO = ['auto1', 'auto2'] as const;
export type SlotKey = (typeof MANUAL)[number] | (typeof AUTO)[number];
function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    let r: IDBOpenDBRequest;
    try { r = indexedDB.open(DB, 1); } catch (e) { rej(e); return; }
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
async function run<T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((res, rej) => {
      const tx = db.transaction(STORE, mode), q = f(tx.objectStore(STORE));
      tx.oncomplete = () => res(q.result); tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error ?? new Error('abort'));
    });
  } finally { db.close(); }
}
const getRaw = (k: string) => run<unknown>('readonly', (s) => s.get(k));
export async function readSlot(k: SlotKey): Promise<{ save?: SaveFile; bad?: string }> {
  const raw = await getRaw(k);
  if (raw === undefined) return {};
  const u = unpack(raw);
  return u.ok ? { save: u.save } : { bad: u.msg };
}
/** මුලින් තාවකාලික යතුරකට ලියා, කියවා තහවුරු කළ පසු පමණයි පරණ පිටපත මාරු කරන්නේ. */
let chain: Promise<unknown> = Promise.resolve();
export function writeSlot(k: SlotKey, state: GameState): Promise<{ ok: boolean; msg: string }> {
  // ලිවීම් දෙකක් එකිනෙක මත නොවැටෙන්න පෝලිමක්
  const snap = structuredClone(state), p = chain.then(() => write(k, snap)); chain = p; return p;
}
async function write(k: SlotKey, state: GameState): Promise<{ ok: boolean; msg: string }> {
  const file = pack(state);
  try {
    await run('readwrite', (s) => s.put(file, 'tmp'));
    const back = await getRaw('tmp');
    if (JSON.stringify(back) !== JSON.stringify(file)) return { ok: false, msg: 'සුරැකුම තහවුරු කරගන්න බැරි වුණා. පරණ පිටපත එහෙමම තියෙනවා.' };
    await run('readwrite', (s) => { s.put(file, k); return s.delete('tmp'); });
    return { ok: true, msg: 'සුරැකුවා.' };
  } catch (e) {
    const full = (e as DOMException)?.name === 'QuotaExceededError';
    return { ok: false, msg: full ? 'උපාංගයේ ඉඩ මදි. සුරැකුම ගොනුවක් විදිහට බාගන්න.' : 'මේ බ්‍රවුසරයේ සුරකින්න බැරි වුණා. සුරැකුම ගොනුවක් විදිහට බාගන්න.' };
  }
}
let autoIx = -1;
export async function autosave(state: GameState) {
  if (autoIx < 0) { const a = await list().catch(() => ({} as Awaited<ReturnType<typeof list>>)); autoIx = (a.auto1?.save?.at ?? 0) <= (a.auto2?.save?.at ?? 0) ? 0 : 1; }
  const r = await writeSlot(AUTO[autoIx], state);
  if (r.ok) autoIx = 1 - autoIx;
  return r;
}
export async function list(): Promise<Partial<Record<SlotKey, { save?: SaveFile; bad?: string }>>> {
  const out: Partial<Record<SlotKey, { save?: SaveFile; bad?: string }>> = {};
  for (const k of [...MANUAL, ...AUTO]) out[k] = await readSlot(k);
  return out;
}
export async function latest(): Promise<SaveFile | null> {
  try { return Object.values(await list()).map((x) => x?.save).filter((x): x is SaveFile => !!x).sort((a, b) => b.at - a.at)[0] ?? null; } catch { return null; }
}
