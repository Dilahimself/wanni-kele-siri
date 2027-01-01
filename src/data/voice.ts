import raw from './lines.json';
/** හඬ අංකය → චරිතය. දෙබස් lines.json හි CSV පිටපතෙන්මයි. */
export const VOICE_WHO: Record<string, { si: string; npc?: string }> = {
  p: { si: '' }, k: { si: 'කුසුමා ආච්චි', npc: 'achchi' }, m: { si: 'මාලිනී නැන්දා', npc: 'malini' }, s: { si: 'සෝමපාල මාමා', npc: 'somapala' },
  n: { si: 'ෆාරුක් නානා', npc: 'nana' }, r: { si: 'රුවන් අයියා', npc: 'ruwan' }, t: { si: 'තාරකා', npc: 'tharaka' }, l: { si: 'නිලූකා', npc: 'niluka' },
  j: { si: 'ජයසේන රාළහාමි', npc: 'jayasena' }, g: { si: 'සීයා' }, f: { si: 'ලේකම් රේණුකා', npc: 'renuka' }, v: { si: 'විජේ මුදලාලි', npc: 'wije' }, c: { si: 'සඳු', npc: 'kid' }, x: { si: 'ගුවන්විදුලිය' }, d: { si: 'දිනේෂ්', npc: 'dinesh' }, h: { si: 'සුමනා කිරි අම්මා', npc: 'sumana' },
};
export interface Line { v: string; t: string; /** හඬ → [තත්පර, වචන ආරම්භ වේලාවන්] */ a: Record<string, [number, number[]]> }
export const LINES = raw as unknown as Record<string, Line>;
export type PV = 'p1' | 'p2';
/** මේ හඬින් පටිගත කර තිබේද? */
export const hasVoice = (id: string, pv: PV) => { const l = LINES[id]; return !!l && !!l.a[l.v === 'p' ? pv : l.v]; };
export const fileOf = (id: string, pv: PV) => `${id}_${LINES[id].v === 'p' ? pv : LINES[id].v}`;
export type Mouth = 'a' | 'i' | 'u' | 'm';
/** සිංහල වචනයක හඬ අනුව තොල් හැඩ පෙළ */
export function mouths(word: string): Mouth[] {
  const o: Mouth[] = [];
  for (let i = 0; i < word.length; i++) {
    const c = word[i], n = word[i + 1] ?? '';
    if ('මබපඹභඵ'.includes(c)) o.push('m');
    if ('අආඇඈ'.includes(c)) o.push('a'); else if ('ඉඊඑඒ'.includes(c)) o.push('i'); else if ('උඌඔඕ'.includes(c)) o.push('u');
    else if (c >= 'ක' && c <= 'ෆ') { if ('ිීෙේ'.includes(n)) o.push('i'); else if ('ුූොෝ'.includes(n)) o.push('u'); else if (n !== '්') o.push('a'); }
  }
  return o.length ? o : ['a'];
}
/** දෙන ලද මොහොතේ තොල් හැඩය. වචනය තුළ කාලය හැඩ ගණනට බෙදයි. */
export function mouthAt(l: Line, voice: string, t: number): Mouth {
  const w = l.a[voice]?.[1]; if (!w) return 'a';
  let i = 0; while (i < w.length - 1 && w[i + 1] <= t) i++;
  const end = w[i + 1] ?? l.a[voice][0] - 0.15, m = mouths(l.t.split(/\s+/)[i] ?? ''), k = (t - w[i]) / Math.max(0.05, end - w[i]);
  return m[Math.max(0, Math.min(m.length - 1, Math.floor(k * m.length)))];
}
