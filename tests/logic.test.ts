import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { newGame, type GameState } from '../src/core/state';
import { advance, cook, eat, stepTank } from '../src/systems/simulate';
import { harvest, isReady, plant, till, waterBed, yieldOf } from '../src/systems/farm';
import { buy, sell, sellPrice } from '../src/systems/economy';
import { addItem, bagKg, countItem } from '../src/systems/inventory';
import { acceptMission, claimReward, currentStep, markStep, MISSIONS, skipOpening } from '../src/story/missions';
import { pack, unpack } from '../src/save/schema';
import { autosave, list, readSlot, writeSlot } from '../src/save/db';

const at = (h: number, seed = 7) => { const s = newGame(seed); advance(s, h * 60 - s.minutes); return s; };
const world = (s: GameState) => ({ beds: s.beds, tank: s.tank, weather: s.weather, shop: s.shop, rng: s.rng, field: s.field });

describe('කාලය සහ ලෝකය', () => {
  it('පැය අටක නින්ද = පැය අටක් අවදියෙන් (වගාව, ජලය)', () => {
    const a = at(9); a.beds[0].tilled = true; addItem(a, 'seedOkra', 1); plant(a, a.beds[0], 'seedOkra');
    const b = structuredClone(a);
    advance(a, 480, { asleep: true }); for (let i = 0; i < 480 * 4; i++) advance(b, 0.25);
    expect(world(a)).toEqual(world(b)); expect(a.minutes).toBeCloseTo(b.minutes, 5);
  });
  it('කාලගුණය එක් පියවරකට වඩා පනින්නේ නැත', () => {
    const s = newGame(99); let p = s.weather.now, seen = new Set<number>();
    for (let i = 0; i < 24 * 48; i++) { advance(s, 60); expect(Math.abs(s.weather.now - p)).toBeLessThanOrEqual(1); p = s.weather.now; seen.add(p); }
    expect(seen.size).toBe(4);
  });
  it('වැවේ ගබඩාව 0–1000 අතර, වැඩි කොටස පිටවානෙන්', () => {
    const s = newGame(); s.weather.now = 3; s.tank.store = 998; for (let i = 0; i < 5; i++) stepTank(s, 2);
    expect(s.tank.store).toBeLessThanOrEqual(1000); expect(s.tank.spilled).toBeGreaterThan(0);
    s.weather.now = 0; s.tank.store = 0.1; stepTank(s, 8); expect(s.tank.store).toBeGreaterThanOrEqual(0);
  });
});
describe('වගාව', () => {
  it('උදාහරණ සූත්‍රය: 10, 0.5, 0.2 → 6', () => expect(yieldOf(10, 0.5, 0.2)).toBe(6));
  it('සකසා, වපුරා, වතුර දමා නෙළීම. නෙළූ පසු පමණක් මල්ලට', () => {
    const s = at(7), b = s.beds[0];
    expect(till(s, b).ok).toBe(false); addItem(s, 'udalla', 1); expect(till(s, b).ok).toBe(true);
    expect(buy(s, 'seedOkra', 1, 't1').ok).toBe(true); expect(plant(s, b, 'seedOkra').ok).toBe(true);
    for (let d = 0; d < 4; d++) { s.bucket = 2; if (b.moisture < 60) waterBed(s, b); expect(countItem(s, 'okra')).toBe(0); advance(s, 1440); }
    expect(isReady(b)).toBe(true); const r = harvest(s, b); expect(r.ok).toBe(true); expect(countItem(s, 'okra')).toBeGreaterThan(5);
    expect(harvest(s, b).ok).toBe(false); expect(b.harvestsLeft).toBe(2);
  });
  it('රැකවරණය අඩු නම් අස්වැන්න අඩුයි', () => expect(yieldOf(10, 0.2, 0.3)).toBeLessThan(yieldOf(10, 0.9, 0)));
  it('පාත්ති හයෙන් දිනකට ශුද්ධ ආදායම රු. 600–1000 අතරට ආසන්නයි', () => {
    let sum = 0; const runs = 8, days = 24;
    for (let r = 0; r < runs; r++) {
      const s = at(7, 100 + r); addItem(s, 'udalla', 1); const start = s.money; let tx = 0;
      const seeds = ['seedOkra', 'seedBean', 'seedBrinjal'] as const, outs = ['okra', 'bean', 'brinjal'] as const;
      for (let d = 0; d < days; d++) {
        s.beds.forEach((b, i) => {
          if (isReady(b)) harvest(s, b);
          if (!b.crop) { if (!b.tilled) till(s, b); buy(s, seeds[i % 3], 1, `b${tx++}`); plant(s, b, seeds[i % 3]); }
          s.bucket = 5; if (b.moisture < 62) waterBed(s, b); if (b.weeds > 40) b.weeds = 0;
        });
        for (const o of outs) { const n = countItem(s, o); if (n) sell(s, o, n, `s${tx++}`); }
        advance(s, 1440);
      }
      sum += (s.money - start) / days;
    }
    const avg = sum / runs; console.log('දිනක සාමාන්‍ය ශුද්ධ ආදායම', Math.round(avg));
    expect(avg).toBeGreaterThan(600); expect(avg).toBeLessThan(1000);
  });
});
describe('කඩය', () => {
  it('වසා ඇති විට, මුදල් මදි විට, තොග නැති විට, මල්ල පිරුණු විට ප්‍රතික්ෂේප කරයි', () => {
    const n = at(22); expect(buy(n, 'rice', 1, 'a').ok).toBe(false);
    const s = at(9); s.money = 10; expect(buy(s, 'rice', 1, 'a').ok).toBe(false); expect(s.money).toBe(10);
    s.money = 9999; s.shop.stock.rice = 0; expect(buy(s, 'rice', 1, 'a').ok).toBe(false);
    s.shop.stock.rice = 99; const k = bagKg(s); expect(buy(s, 'rice', 25, 'a').ok).toBe(false); expect(bagKg(s)).toBe(k); expect(s.money).toBe(9999);
  });
  it('දෙවරක් තට්ටු කළත් එක ගනුදෙනුවයි', () => {
    const s = at(9), m = s.money; expect(buy(s, 'rice', 1, 'x').ok).toBe(true); const m2 = s.money; expect(buy(s, 'rice', 1, 'x').ok).toBe(false);
    expect(s.money).toBe(m2); expect(m2).toBeLessThan(m); expect(countItem(s, 'rice')).toBe(1);
  });
  it('විකුණුම් මිල 70% යි, නැති බඩු විකුණන්න බෑ', () => {
    const s = at(9); s.shop.mult.okra = 1; expect(sellPrice(s, 'okra')).toBe(Math.floor(104 * 0.7)); expect(sell(s, 'okra', 1, 'q').ok).toBe(false);
  });
  it('ඉවීම සහ කෑම', () => { const s = at(9); expect(cook(s).ok).toBe(false); (['rice', 'dhal', 'coconut'] as const).forEach((i) => addItem(s, i, 1)); expect(cook(s).ok).toBe(true); const f = s.needs.food; eat(s, 'riceDhal'); expect(s.needs.food).toBeGreaterThan(f); expect(countItem(s, 'riceDhal')).toBe(2); });
});
describe('කතාව', () => {
  it('ත්‍යාගය එක් වරක් පමණයි', () => {
    const s = newGame(); MISSIONS.m01.steps.forEach((x) => markStep(s, 'm01', x.id)); expect(claimReward(s, 'm01')).toBe(true); expect(claimReward(s, 'm01')).toBe(false); expect(s.clues).toEqual(['fish']); expect(s.missions.m02.st).toBe('accepted');
  });
  it('කලින් කළ පියවර මතක තියාගනී, ඕනෑම අනුපිළිවෙළක්', () => {
    const s = newGame(); ['meal', 'seed', 'till'].forEach((x) => markStep(s, 'm02', x)); expect(acceptMission(s, 'm02')).toBe(false); skipOpening(s);
    expect(currentStep(s)?.step.id).toBe('plant'); markStep(s, 'm02', 'plant'); markStep(s, 'm02', 'back'); claimReward(s, 'm02');
    const m = s.money; ['ruwan', 'sell', 'harvest'].forEach((x) => markStep(s, 'm02b', x)); expect(claimReward(s, 'm02b')).toBe(true); expect(claimReward(s, 'm02b')).toBe(false); expect(s.money).toBe(m + 500);
  });
  it('ආරම්භය මඟ හැරියත් තත්ත්වය හරියි', () => { const s = newGame(); skipOpening(s); expect(countItem(s, 'udalla')).toBe(1); expect(s.field.cleared).toBe(true); expect(s.clues).toContain('fish'); });
});
describe('සුරැකීම', () => {
  it('ලියා ආපසු කියවීම සමානයි', async () => { const s = at(30); await writeSlot('slot1', s); expect((await readSlot('slot1')).save?.state).toEqual(s); });
  it('එකවර සුරැකුම් කීපයක් ගැටෙන්නේ නැත', async () => { const a = at(8), b = at(12); const r = await Promise.all([writeSlot('slot2', a), writeSlot('slot3', b), autosave(a)]); expect(r.every((x) => x.ok)).toBe(true); expect((await readSlot('slot3')).save?.state).toEqual(b); });
  it('ස්වයංක්‍රීය පිටපත් දෙක මාරු වෙයි', async () => { const s = at(8); await autosave(s); await autosave(s); const l = await list(); expect(l.auto1?.save && l.auto2?.save).toBeTruthy(); });
  it('දූෂිත, අලුත් අනුවාද සහ අමුතු ගොනු ප්‍රතික්ෂේප කරයි', () => {
    expect(unpack(null).ok).toBe(false); expect(unpack({ app: 'x' }).ok).toBe(false);
    const f = pack(newGame()); expect(unpack({ ...f, v: 99 }).ok).toBe(false);
    const g = structuredClone(f); g.state.money = NaN; expect(unpack(g).ok).toBe(false);
    const h = structuredClone(f); (h.state.bag[0] as { id: string }).id = 'constructor'; expect(unpack(h).ok).toBe(false);
  });
  it('පරණ අනුවාදයක නැති ක්ෂේත්‍ර පුරවයි', () => { const f = pack(newGame()); f.v = 0; delete (f.state as Partial<GameState>).ledger; const u = unpack(f); expect(u.ok && u.save.state.ledger).toEqual([]); });
});
