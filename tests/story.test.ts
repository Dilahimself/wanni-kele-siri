import { existsSync, readdirSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { dayOf, type GameState, newGame } from '../src/core/state';
import { claimReward, currentStep, markStep, MISSIONS, openMissions, skipOpening, stepDone, syncMissions } from '../src/story/missions';
import { canAsk, eventsOk, newPuzzle, nextGate, open, ORDER, reset, showVerse, type Gate } from '../src/story/puzzle';
import { borrow, buyTab, canWork, dueAt, extend, nextDue, overdue, owed, payTab, redBook, repay, repayGoods, supply, wage } from '../src/systems/credit';
import { sellWije, wijeOffer } from '../src/systems/economy';
import { addItem, countItem } from '../src/systems/inventory';
import { advance } from '../src/systems/simulate';
import { pack, unpack } from '../src/save/schema';
import { fileOf, hasVoice, LINES, mouthAt, mouths } from '../src/data/voice';
import { cast } from '../src/story/main';
const clear = (s: GameState, m: string) => { MISSIONS[m].steps.forEach((x) => markStep(s, m, x.id)); return claimReward(s, m); };
const at = (h: number) => { const s = newGame(5); s.minutes = h * 60; return s; };
describe('ප්‍රධාන කතාව', () => {
  it('04, 05, 06 අනුපිළිවෙළ හයෙන්ම අවසානය දක්වා යයි', () => {
    for (const o of [['m04', 'm05', 'm06'], ['m04', 'm06', 'm05'], ['m05', 'm04', 'm06'], ['m05', 'm06', 'm04'], ['m06', 'm04', 'm05'], ['m06', 'm05', 'm04']]) {
      const s = newGame(); skipOpening(s); expect(clear(s, 'm02')).toBe(true); expect(clear(s, 'm03')).toBe(true); expect(openMissions(s).map((m) => m.id)).toEqual(expect.arrayContaining(['m04', 'm05', 'm06']));
      o.forEach((m, i) => { expect(s.missions.m07.st).toBe('locked'); expect(clear(s, m), o.join() + i).toBe(true); expect(clear(s, m)).toBe(false); }); for (const m of ['m07', 'm08', 'm09', 'm10', 'm11', 'm12', 'm13', 'm14', 'm15']) { expect(s.missions[m].st, m).toBe('accepted'); expect(clear(s, m)).toBe(true); }
      expect(s.flags.finished).toBe(true); expect(s.missions.m02b.st).toBe('accepted');
    }
  });
  it('තෝරාගත් මෙහෙයුම පෙන්වයි, ඉවර වුණාම ඊළඟ එක', () => { const s = newGame(); skipOpening(s); clear(s, 'm02'); clear(s, 'm03'); s.track = 'm06'; expect(currentStep(s)?.m.id).toBe('m06'); clear(s, 'm06'); expect(currentStep(s)?.m.id).toBe('m02b'); });
  it('0.1 සුරැකුමක් කතාව ඉදිරියට ගෙන යයි, අලුත් ණයක් නෑ', () => {
    const s = newGame(3, { kind: 'girl' }); skipOpening(s); clear(s, 'm02'); clear(s, 'm02b'); const f = pack(s), o = f.state as unknown as Record<string, unknown>; f.v = 1; o.v = 1; for (const k of ['track', 'voice', 'txs', 'loan', 'loans', 'tab', 'ending', 'supply']) delete o[k]; for (const m of Object.keys(f.state.missions)) if (!['m01', 'm02', 'm02b'].includes(m)) delete f.state.missions[m];
    const u = unpack(f); expect(u.ok).toBe(true); if (!u.ok) return; const n = u.save.state; expect(n.loan).toBeNull(); expect(n.tab.owe).toBe(0); expect(n.voice).toBe('p2'); expect(n.money).toBe(s.money); syncMissions(n); expect(n.missions.m03.st).toBe('accepted');
  });
  it('චරිත නියමිත තැන්වලට යයි', () => { const s = newGame(); skipOpening(s); s.missions.m10.st = 'accepted'; const a = cast(s).tharaka.at; markStep(s, 'm10', 'tree'); expect(cast(s).tharaka.at).not.toEqual(a); expect(stepDone(s, 'm10', 'tree')).toBe(true); });
});
describe('තුන්වක්කඩ', () => {
  it('නිවැරදි පිළිවෙළ එකයි', () => { const all: Gate[][] = []; for (const a of ORDER) for (const b of ORDER) for (const c of ORDER) if (new Set([a, b, c]).size === 3) all.push([a, b, c]); expect(all.length).toBe(6); expect(all.filter((o) => { const p = newPuzzle(); o.forEach((g) => open(p, g)); return p.solved; })).toEqual([['low', 'mid', 'up']]); });
  it('දෙකකට පසු පදය, තුනකට පසු ඊළඟ පියවර, නැවත ඇරඹීම', () => { const p = newPuzzle(); for (let i = 1; i <= 3; i++) { expect(open(p, 'up')).toBe('wrong'); expect(open(p, 'low')).toBe('no'); expect(showVerse(p)).toBe(i >= 2); expect(canAsk(p)).toBe(i >= 3); reset(p); expect(p.water).toBe(6); } expect(nextGate(p)).toBe('low'); ORDER.forEach((g) => open(p, g)); expect(p.solved).toBe(true); expect(p.got).toEqual({ low: 2, mid: 2, up: 2 }); expect(p.water).toBe(0); });
  it('සිද්ධි පිළිවෙළ', () => { expect(eventsOk(['complain', 'dry', 'box'])).toBe(true); expect(eventsOk(['box', 'dry', 'complain'])).toBe(false); });
});
describe('ණය', () => {
  it('රු. 3,000 → 3,120; රු. 1,000 ගෙවූ විට පොලිය 120, මුල 880', () => { const s = at(24 + 9); expect(dayOf(s)).toBe(2); const m = s.money; borrow(s, 3000); expect(s.money).toBe(m + 3000); expect(owed(s.loan)).toBe(3120); expect(s.loan!.due).toBe(dueAt(22)); repay(s, 1000); expect(s.loan!.interest).toBe(0); expect(s.loan!.principal).toBe(2120); advance(s, 60 * 24 * 5); expect(owed(s.loan)).toBe(2120); expect(borrow(s, 1000).ok).toBe(false); });
  it('පැය 48 සහන කාලය, එක් දිගුවක්', () => { const s = at(9); borrow(s, 1000); s.minutes = s.loan!.due + 47 * 60; expect(overdue(s)).toBe(false); s.minutes += 120; expect(overdue(s)).toBe(true); expect(extend(s).ok).toBe(true); expect(extend(s).ok).toBe(false); expect(overdue(s)).toBe(false); expect(owed(s.loan)).toBe(1040); });
  it('රතු පොත: අතට මුදල් නෑ, දින 7, 14, 21', () => { const s = newGame(), m = s.money; redBook(s); expect(s.money).toBe(m); expect(nextDue(s.loan!)).toEqual({ amt: 1000, at: dueAt(7) }); repay(s, 1000); expect(nextDue(s.loan!)).toEqual({ amt: 1000, at: dueAt(14) }); s.money = 9999; repay(s, 5000); expect(s.loan).toBeNull(); expect(s.money).toBe(7999); expect(s.flags.redDone).toBe(true); });
  it('එළවළු බැර කළ විට අතට මුදල් නෑ', () => { const s = at(9); borrow(s, 1000); addItem(s, 'okra', 5); const m = s.money, o = owed(s.loan); expect(repayGoods(s).ok).toBe(true); expect(s.money).toBe(m); expect(owed(s.loan)).toBeLessThan(o); expect(countItem(s, 'okra')).toBe(0); });
  it('මාලිනීගේ පොත: සීමාව, දෙවරක් තට්ටු කිරීම, ගෙවීම', () => { const s = at(9), m = s.money; expect(buyTab(s, 'rice', 'a').ok).toBe(true); expect(buyTab(s, 'rice', 'a').ok).toBe(false); expect(s.money).toBe(m); let i = 0; while (buyTab(s, 'dhal', `b${i++}`).ok && i < 30); expect(s.tab.owe).toBeLessThanOrEqual(800); payTab(s); expect(s.tab.owe).toBe(0); });
  it('ගනුදෙනු පොත අතේ මුදලට ගැළපේ', () => { const s = at(9), m = s.money; borrow(s, 2000); repay(s, 500); wage(s); addItem(s, 'okra', 6); const o = wijeOffer(s); expect(sellWije(s, 'k').ok).toBe(true); expect(o.total).toBeGreaterThan(0); expect(s.money).toBe(m + s.txs.reduce((a, t) => a + t.amt, 0)); expect(canWork(s).ok).toBe(false); });
  it('හවුල් අස්වැන්න: සතියේ සැපයුම මඟ හැරුණොත් මිල වාසිය නවතී', () => { const s = at(9); s.ending = 'havul'; s.supply = { due: 2, missed: false }; advance(s, 60 * 72); expect(s.supply.missed).toBe(true); expect(supply(s).ok).toBe(false); addItem(s, 'okra', 5); expect(supply(s).ok).toBe(true); expect(s.supply.missed).toBe(false); });
});
describe('හඬ', () => {
  it('සෑම දෙබසකටම ගොනුවක් ඇත, හිස් නැත', () => { for (const id of Object.keys(LINES)) for (const pv of ['p1', 'p2'] as const) { if (!hasVoice(id, pv)) { /* 0.4: ඉඟි පිරිමි හඬින් පමණි */ expect(id).toMatch(/^HINT_/); continue; } const f = `public/audio/si/${fileOf(id, pv)}.mp3`; expect(existsSync(f), f).toBe(true); expect(statSync(f).size, f).toBeGreaterThan(6000); } expect(readdirSync('public/audio/si').length).toBe(193); });
  it('කතාවේ භාවිත කරන සියලු අංක පිටපතේ ඇත', async () => { const { readFileSync } = await import('node:fs'); const src = ['src/story/main.ts', 'src/ui/story-panels.ts', 'src/game.ts', 'src/ui/panels.ts', 'src/ui/finance.ts', 'src/story/talk.ts', 'src/story/road.ts', 'src/systems/treasure.ts', 'src/story/treasure.ts', 'src/ui/quick.ts'].map((f) => readFileSync(f, 'utf8')).join(''), used = new Set(src.match(/\b(M\d\d|S\d\d|SHOP|WILD|CHOICE|YARD|JUNCTION|PLAY|LEND|TAKEN|ROAD|HINT)_\d\d\b/g)); for (const u of used) expect(LINES[u], u).toBeDefined(); const un = Object.keys(LINES).filter((k) => !used.has(k)); console.log('භාවිත නොකළ', un.join(' ')); expect(un.length).toBeLessThan(5); });
  it('වචන වේලාවන් ඉදිරියට යයි, තොල් හැඩ නිවැරදියි', () => { for (const l of Object.values(LINES)) for (const [v, [d, w]] of Object.entries(l.a)) { expect(w.length).toBe(l.t.split(/\s+/).length); for (let i = 1; i < w.length; i++) expect(w[i]).toBeGreaterThanOrEqual(w[i - 1]); expect(w[w.length - 1]).toBeLessThan(d); expect(['a', 'i', 'u', 'm']).toContain(mouthAt(l, v, d / 2)); } expect(mouths('මං')[0]).toBe('m'); expect(mouths('උඩ')[0]).toBe('u'); });
});
