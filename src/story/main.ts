import * as THREE from 'three';
import type { Game, Target } from '../game';
import type { Npc } from '../actors/npc';
import type { Act } from '../actors/humanoid';
import { clamp, dayOf, type GameState, hourOf } from '../core/state';
import { DIGS, HOME, HOTEL, HOTEL_ROT, local, MADUWA, MADUWA_ROT, PELA, PILLAR, REED_CLUE, ROCK_CLUE, SAMITHI, STAKES, STEPS, TAMARIND, TREE_CLUE, type P } from '../world/layout';
import { addItem, countItem, removeItem } from '../systems/inventory';
import { pay, SELL_KINDS, sellWije, shopOpen, wijeOffer, WIJE_MIN } from '../systems/economy';
import { canWork, supply, WAGE, wage, WORK_H } from '../systems/credit';
import { ITEMS } from '../data/items';
import { addClue, claimReward, stepDone } from './missions';
import * as Pz from '../ui/story-panels';
import * as Fn from '../ui/finance';
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const on = (s: GameState, m: string) => s.missions[m]?.st === 'accepted', done = (s: GameState, m: string) => s.missions[m]?.st === 'rewarded', st = (s: GameState, m: string, i: string) => on(s, m) && !stepDone(s, m, i);
/** වැව මේ ගණනට වඩා පිරිලා නම් පඩිය වතුර යට */
export const STEP_SEEN = 450;
const veg = (s: GameState) => SELL_KINDS.reduce((a, i) => a + countItem(s, i), 0), eve = (s: GameState) => hourOf(s) >= 15.2 && hourOf(s) < 18.3;
const H = (a: number, b: number): P => local(MADUWA, MADUWA_ROT, a, b);
/** කතාව අනුව චරිත ඉන්න ඕනෙ තැන්. සුරැකුමෙන් ආවත් එකම ප්‍රතිඵලය. */
export function cast(s: GameState): Record<string, { at: P; yaw: number; act: Act }> {
  const c: Record<string, { at: P; yaw: number; act: Act }> = {}, h = hourOf(s);
  if (on(s, 'm01') && s.flags.intro) c.achchi = { at: [-215.6, 55.4], yaw: -2.1, act: 'none' };
  if (on(s, 'm10')) { const d = (i: string) => stepDone(s, 'm10', i); c.tharaka = !d('tree') ? { at: [TREE_CLUE[0] - 5.5, TREE_CLUE[1] + 4], yaw: 1.2, act: 'none' } : !d('rock') ? { at: [ROCK_CLUE[0] - 3, ROCK_CLUE[1] + 4.4], yaw: 2.4, act: 'none' } : !d('reed') ? { at: [REED_CLUE[0] - 4, REED_CLUE[1] + 1.6], yaw: 1.2, act: 'none' } : { at: H(0.6, 4.6), yaw: MADUWA_ROT + 3.1, act: 'none' }; }
  if (st(s, 'm11', 'tape') || on(s, 'm12') || on(s, 'm13')) c.tharaka = { at: H(-1.6, 1.3), yaw: MADUWA_ROT + 2.6, act: 'none' };
  if (on(s, 'm15') && stepDone(s, 'm15', 'meet') && h > 5.8 && h < 18) { c.somapala = { at: [DIGS[0][0] + 1.6, DIGS[0][1] + 2.4], yaw: -2.5, act: 'dig' }; c.ruwan = { at: [DIGS[1][0] + 1.7, DIGS[1][1] + 2.2], yaw: -2.4, act: 'dig' }; c.renuka = { at: [DIGS[1][0] + 2.6, DIGS[1][1] - 6], yaw: -1.4, act: 'none' }; if (s.ending === 'havul') c.wije = { at: [DIGS[2][0] + 1.6, DIGS[2][1] + 2.4], yaw: -2.4, act: 'dig' }; }
  return c;
}
/** මෙහෙයුමක් ඉවර කර ත්‍යාගය දෙයි */
function finish(g: Game, m: string, msg: string) { if (!claimReward(g.s, m)) return; g.snd.good(); g.ui.toast(msg, 'good', 6500); g.refresh(); void g.autosave(true); }
const pk = async (g: Game, o: string[]) => g.pick(o);
// ———— චරිත සමඟ කතාව. true නම් සාමාන්‍ය කතාබහ අවශ්‍ය නැත.
export async function storyTalk(g: Game, n: Npc): Promise<boolean> {
  const s = g.s, id = n.def.id;
  if (id === 'somapala') {
    if (st(s, 'm03', 'ask')) { await g.scene('M03_01'); g.step('m03', 'ask'); return true; }
    if (on(s, 'm03') && ['up', 'mid', 'low'].every((x) => stepDone(s, 'm03', x))) { await g.scene('M03_03'); g.step('m03', 'tell'); finish(g, 'm03', 'ලකුණු තුන සටහන් පොතට ලිව්වා. දැන් පැති තුනකට යන්න පුළුවන්.'); return true; }
    if (on(s, 'm14')) { const meet = hourOf(s) >= 15.6 && hourOf(s) < 18.3 && Math.hypot(n.x - SAMITHI[0], n.z - SAMITHI[1]) < 16; const k = await pk(g, [meet ? 'සමිතිය ඉස්සරහා ලිපිය පෙන්වන්න' : 'තනිව එදා ගැන අහන්න', 'පස්සේ කතා කරමු']); if (k) return true; await truth(g, n, meet); return true; }
  }
  if (id === 'nana') {
    if (st(s, 'm04', 'ask')) { await g.line('M04_01'); g.step('m04', 'ask'); }
    if (on(s, 'm04') && stepDone(s, 'm04', 'ask') && !stepDone(s, 'm04', 'help')) {
      const v = veg(s), k = await pk(g, [`එළවළු 3ක් දෙන්න${v < 3 ? ` (දැනට ${v}යි)` : ''}`, 'තේ අල්ලන වැඩ මුරයක් කරන්න · පැයක්', 'පස්සේ එන්නම්']);
      if (k === 0) { if (v < 3) { await g.say('ෆාරුක් නානා', 'තුනක්වත් ඕනෙ. නැත්නම් මේ තේ ටික අල්ලන්නකො!'); return true; } let q = 3; for (const i of SELL_KINDS) { const c = Math.min(q, countItem(s, i)); if (c) removeItem(s, i, c); q -= c; } await g.scene('M04_02'); g.step('m04', 'help'); }
      else if (k === 1) { await g.scene('M04_03'); g.ui.endTalk(); await g.fade('තේ, රොටී, පරිප්පු… පැයක් ගියේ දැනුණෙත් නෑ.', () => { g.advance(60); s.needs.food = clamp(s.needs.food + 30); s.needs.water = clamp(s.needs.water + 30); }); g.step('m04', 'help'); }
      else return true;
    }
    if (on(s, 'm04') && stepDone(s, 'm04', 'help')) { await g.scene('M04_04', 'M04_05'); g.step('m04', 'book'); finish(g, 'm04', 'සීයාගේ කවි පදය ලැබුණා. නානාගෙන් කෑමට 10%ක් අඩුයි.'); return true; }
  }
  if (id === 'ruwan' && on(s, 'm05')) {
    if (st(s, 'm05', 'ask')) { await g.line('M05_01'); g.step('m05', 'ask'); }
    if (s.tank.store > STEP_SEEN) { await g.line('M05_02'); g.ui.endTalk(); await Pz.photo(g); await g.scene('M05_03'); g.step('m05', 'look'); finish(g, 'm05', 'පඩියේ වට තුන සටහන් පොතට ඇන්දා.'); } else await g.say('රුවන් අයියා', 'දැන් වතුර අඩුයි. තොටට බටහිරින් ඉවුර දිගේ ගිහින් බලන්න.'); return true;
  }
  if (id === 'tharaka') {
    if (on(s, 'm06')) {
      if (!eve(s) || Math.hypot(n.x - PILLAR[0], n.z - PILLAR[1]) > 14) { await g.say('තාරකා', 'හවස පන්සල ළඟ ගල් කණුවට එන්නකො. හෙවණ දික් වෙන වෙලාවට දෙයක් පෙන්වන්නං.'); return true; }
      if (s.weather.now >= 1) { await g.scene('M06_02', 'M06_03'); g.step('m06', 'ask'); g.step('m06', 'mark'); finish(g, 'm06', 'රෙදි සිතියමේ දකුණු කොටස ලැබුණා.'); return true; }
      await g.scene('M06_01'); g.step('m06', 'ask'); return true;
    }
    if (on(s, 'm07')) { await g.line('M07_01'); g.ui.endTalk(); if (await Pz.turnMap(g)) { await g.scene('M07_03'); g.step('m07', 'turn'); finish(g, 'm07', 'පරණ ඇළේ සටහන සම්පූර්ණයි.'); } return true; }
    if (on(s, 'm12')) { await puzzle(g); return true; }
  }
  if (id === 'niluka' && on(s, 'm08')) { if (hourOf(s) < 15.4 || Math.hypot(n.x - PELA[0], n.z - PELA[1]) > 12) { await g.say('නිලූකා', 'මුරේ පටන් ගන්නේ හවසට. 3.30න් පස්සේ වෙලේ පැල ළඟට එන්න.'); return true; } const k = await pk(g, ['මුරයට ඉන්නවා · උදේ වෙනකම්', 'තව ටිකකින් එන්නම්']); if (k === 0) await nightWatch(g); return true; }
  if (id === 'jayasena' && on(s, 'm09')) { await stories(g); return true; }
  if (id === 'renuka') { if (st(s, 'm15', 'meet')) { await meeting(g); return true; } }
  return false;
}
// ———— අමතර තේරීම්
export function storyOpts(g: Game, n: Npc): [string, () => Promise<void>][] {
  const s = g.s, id = n.def.id, o: [string, () => Promise<void>][] = [];
  if (id === 'nana') { const k = s.flags.nanaPal ? 0.9 : 1; for (const [i, p] of [['kottu', 220], ['tea', 50]] as const) { const c = Math.round((p * k) / 5) * 5; o.push([`${ITEMS[i].si} · රු. ${c}`, async () => { if (s.money < c) { await g.say(n.def.si, 'සල්ලි පස්සේ හොයමු. දැන් වතුර එකක් බීලා යන්න.'); s.needs.water = clamp(s.needs.water + 30); return; } if (i === 'kottu' && hourOf(s) > 17) await g.scene('SHOP_08'); if (!addItem(s, i, 1)) { g.ui.toast('මල්ලේ ඉඩ මදි.', 'bad'); return; } pay(s, -c, 'නානාගේ හෝටලය', ITEMS[i].si); g.snd.coin(); g.ui.toast(`${ITEMS[i].si} මල්ලට දැම්මා.`, 'good'); }]); } }
  if (id === 'wije') { const w = wijeOffer(s); if (w.qty) o.push([`අස්වැන්න තොගයට දෙන්න · ගෙඩි ${w.qty}`, async () => { if (w.qty < WIJE_MIN) { await g.say(n.def.si, `ගෙඩි ${WIJE_MIN}ක්වත් නැත්නම් මට තරාදිය දිගහැරලා වැඩක් නෑ.`); return; } await g.line('SHOP_04'); const k = await pk(g, [`දෙන්න · ඔක්කොම රු. ${w.total}`, 'අද නම් අමාරුයි']); if (k) { await g.scene('CHOICE_02'); return; } await g.line('CHOICE_05'); const r = sellWije(s, `w${Math.floor(s.minutes)}-${s.txs.length}-${Math.random().toString(36).slice(2, 7)}`); g.result(r); if (r.ok) { g.snd.coin(); g.step('m02b', 'sell'); await g.scene('SHOP_05'); } }]); }
  if (id === 'somapala' && done(s, 'm01')) o.push([`කුලී වැඩක් · පැය ${WORK_H}යි, රු. ${WAGE} සහ කෑමක්`, async () => { const r = canWork(s); if (!r.ok) { await g.say(n.def.si, r.msg); return; } const k = await pk(g, ['බාරගන්නවා · ශක්තියෙන් 45ක් යනවා', 'අද නම් අමාරුයි']); if (k) { await g.scene('CHOICE_02'); return; } await g.scene('CHOICE_01'); g.ui.endTalk(); await g.fade('වල් නෙළනවා… අව්ව නැඟගෙන එනවා…', () => { g.advance(WORK_H * 60); wage(s); s.needs.stamina = Math.min(s.needs.stamina, 55); }); g.snd.coin(); g.ui.toast(`රු. ${WAGE}ක් සහ බත් එකක් ලැබුණා.`, 'good', 5000); }]);
  if (id === 'renuka') { o.push(['ණය සහ ගෙවීම්', async () => { g.ui.endTalk(); Fn.loans(g); }]); if (s.ending === 'havul') o.push([`සතියේ එළවළු 5 දෙන්න · දවස ${s.supply.due}ට කලින්`, async () => { g.result(supply(s)); }]); if (s.ending === 'secret' && !s.flags.confessed) o.push(['හැමෝටම ඇත්ත කියන්න', async () => { await confess(g, n); }]); }
  if (id === 'malini' && s.tab.owe) o.push([`ණය පොත ගෙවන්න · රු. ${s.tab.owe}`, async () => { g.ui.endTalk(); if (shopOpen(s)) Fn.book(g, 'tab'); }]);
  return o;
}
// ———— ලෝකයේ ඇති දේ
export function storyTargets(g: Game): Target[] {
  const s = () => g.s, T: Target[] = [];
  STAKES.forEach(([x, z], i) => { const id = ['up', 'mid', 'low'][i], sym = ['වී කරලක්', 'මාළුවෙක්', 'කොකෙක්'][i], cm = [12, 7, 2][i]; T.push({ x, z, r: 2, pri: 2, label: () => (st(s(), 'm03', id) ? 'වතුර මැන, ලකුණ බලන්න' : on(s(), 'm03') ? null : done(s(), 'm03') ? `කෝටුව · ${sym}` : null), act: () => { if (!st(s(), 'm03', id)) return; g.work('pick', 1.4, 'වතුර මනිනවා', undefined, [x, z], () => { g.step('m03', id); g.ui.toast(`ලකුණ: ${sym}. වතුර සෙන්ටිමීටර් ${cm}යි.`, 'good', 5000); if (['up', 'mid', 'low'].every((q) => stepDone(s(), 'm03', q))) void g.solo(async () => { await g.scene('M03_02'); }); }, () => g.snd.splash()); } }); });
  T.push({ x: STEPS[0], z: STEPS[1] + 3, r: 3.2, pri: 2, label: () => (st(s(), 'm05', 'look') ? (s().tank.store > STEP_SEEN ? 'වතුර වැඩියි · රුවන්ගෙන් පින්තූරය ඉල්ලන්න' : 'පඩියේ රූපය බලන්න') : null), act: () => { if (s().tank.store > STEP_SEEN) { g.ui.toast('පඩිය වතුර යට. රුවන් අයියා ළඟ පරණ ඡායාරූපයක් ඇති.'); return; } void g.solo(async () => { const y = g.world.H.at(...STEPS); g.look(V(STEPS[0] + 0.4, y + 2.3, STEPS[1] + 3), V(STEPS[0], y + 0.2, STEPS[1])); await g.wait(1.2); g.step('m05', 'ask'); await g.scene('M05_03'); g.look(null); g.step('m05', 'look'); finish(g, 'm05', 'පඩියේ වට තුන සටහන් පොතට ඇන්දා.'); }); } });
  T.push({ x: PILLAR[0], z: PILLAR[1], r: 2.4, label: () => (st(s(), 'm06', 'ask') && !eve(s()) ? (hourOf(s()) < 15.2 ? 'හවස වෙනකම් ඉඳගෙන ඉන්න' : 'අද වෙලාව ගියා · හෙට හවස එන්න') : 'ගල් කණුව බලන්න'), act: () => { if (st(s(), 'm06', 'ask') && hourOf(s()) < 15.2) void g.solo(async () => { await g.say(s().look.name, 'හෙවණ දික් වෙනකම් මෙතන ටිකක් ඉමු.'); g.ui.endTalk(); await g.fade('හෙවණ හෙමින් කරකැවෙනවා…', () => { g.advance((15.6 - hourOf(s())) * 60, true); }); }); else g.ui.toast('පරණ ගල් කණුවක්. උඩ කොටසේ ඇහැක් වගේ රවුමක් කැටයම් කරලා.', '', 4500); } });
  T.push({ x: PILLAR[0] + 4.6, z: PILLAR[1] - 2.2, r: 1.8, pri: 3, label: () => (st(s(), 'm06', 'mark') && stepDone(s(), 'm06', 'ask') ? (eve(s()) && s().weather.now < 1 ? 'හෙවණ ඉවර වෙන තැන සටහන් කරන්න' : 'හෙවණ පේන්නේ නෑ · තාරකා එක්ක කතා කරන්න') : null), act: () => { if (!eve(s()) || s().weather.now >= 1) { g.ui.toast('හවස 3.15 සිට 6.15 අතර අව්ව තියෙන වෙලාවක බලන්න.'); return; } g.work('pick', 1.6, 'සටහන් කරනවා', undefined, [PILLAR[0] + 4.6, PILLAR[1] - 2.2], () => void g.solo(async () => { g.step('m06', 'mark'); await g.scene('M06_03'); finish(g, 'm06', 'රෙදි සිතියමේ දකුණු කොටස ලැබුණා.'); })); } });
  const clue = (id: string, at: P, dx: number, dz: number, lab: string, snd: () => void, cap: string) => T.push({ x: at[0] + dx, z: at[1] + dz, r: 3.6, pri: 2, label: () => (!st(s(), 'm10', id) ? null : id === 'reed' && !(stepDone(s(), 'm10', 'tree') && stepDone(s(), 'm10', 'rock')) ? 'හුළඟ නැවතිලා · අනිත් දෙක මුලින්' : lab), act: () => { if (id === 'reed' && !(stepDone(s(), 'm10', 'tree') && stepDone(s(), 'm10', 'rock'))) return; void g.solo(async () => { snd(); g.leaves(at); g.ui.toast(cap, '', 5000); await g.wait(1.7); g.step('m10', id); if (id !== 'reed' && stepDone(s(), 'm10', 'tree') && stepDone(s(), 'm10', 'rock')) await g.scene('M10_01'); if (id === 'reed') await g.scene('M10_02', 'M10_03'); }); } });
  clue('tree', TREE_CLUE, 0, 0, 'දිවුල් ගහ යට බලන්න', () => g.snd.thud(), '🔊 දිවුල් ගෙඩියක් බිමට වැටුණා. කොළත් හෙලවෙනවා.'); clue('rock', ROCK_CLUE, 0, 2.4, 'පැළුණු ගලට කතා කරන්න', () => g.snd.echo(), '🔊 කටහඬ ගල් දෙක අතරින් ආයෙ ආයෙ ඇහෙනවා.'); clue('reed', REED_CLUE, -0.6, 1.4, 'බට පඳුරට ඇහුම්කන් දෙන්න', () => g.snd.reeds(), '🔊 හුළඟ එනකොට බට පඳුර නළාවක් වගේ හඬනවා.');
  const [sx, sz] = H(1.9, 1.2); T.push({ x: sx, z: sz, r: 1.6, pri: 2, label: () => (st(s(), 'm11', 'tape') ? 'රාක්කයේ හඬපටය ගන්න' : st(s(), 'm11', 'play') ? 'හඬපටයේ අකුරු පිටපත කියවන්න' : null), act: () => { if (st(s(), 'm11', 'tape')) g.work('pick', 1, 'දූවිලි පිහිනවා', undefined, [sx, sz], () => void g.solo(async () => { g.step('m11', 'tape'); await g.scene('M11_01'); }), () => g.snd.rustle()); else void g.solo(async () => { await Pz.transcript(g); g.step('m11', 'play'); finish(g, 'm11', 'අඩු පදය ලැබුණා. දැන් මඩුවේ ලී ආකෘතිය තේරෙනවා.'); }); } });
  const [px, pz] = H(-0.6, 0.4); T.push({ x: px, z: pz, r: 1.7, pri: 2, label: () => (on(s(), 'm12') ? 'ලී ආකෘතිය බලන්න' : done(s(), 'm12') ? null : done(s(), 'm10') ? 'ලී ආකෘතියක් · ලකුණු තුනක්' : null), act: () => { if (on(s(), 'm12')) void g.solo(() => puzzle(g)); else g.ui.toast('ලී දොරවල් තුනයි. වී කරල, මාළුවා, කොකා. පිළිවෙළ දන්නේ නෑ.', '', 4500); } });
  const [cx, cz] = H(1.6, -0.7); T.push({ x: cx, z: cz, r: 1.8, pri: 4, label: () => (on(s(), 'm13') ? 'පෙට්ටිය අරින්න' : null), act: () => void g.solo(async () => { g.snd.latch(); await g.scene('M13_01'); g.ui.endTalk(); if (await Pz.chest(g)) { g.step('m13', 'open'); finish(g, 'm13', 'සීයා හොරකම් කරලා නෑ. මේ සමිතියේ අරමුදල.'); } }) });
  DIGS.forEach((at, i) => { const id = `dig${i + 1}`; T.push({ x: at[0], z: at[1], r: 3, pri: 2, label: () => (st(s(), 'm15', id) && stepDone(s(), 'm15', 'meet') ? (countItem(s(), 'udalla') ? 'පරණ ඇළේ පස් ඉවත් කරන්න' : 'උදැල්ලක් ඕනෙ') : null), act: () => { if (!countItem(s(), 'udalla')) { g.ui.toast('උදැල්ල අරන් එන්න.', 'bad'); return; } g.work('dig', 5, 'ගමම එකතු වෙලා හාරනවා', 'udalla', at, () => { g.step('m15', id); g.advance(40); }, () => g.snd.dig()); } }); });
  return T;
}
/** ගෙදර ගුවන්විදුලිය: හඬපටය තිබේ නම් එය */
export function radioStory(g: Game): boolean { const s = g.s; if (!st(s, 'm11', 'play') || !stepDone(s, 'm11', 'tape')) return false; void g.solo(async () => { const a = g.actor('achchi')!; await g.fade('', () => { const y = g.world.H.at(...HOME) + 0.45; g.place('achchi', [-109.7, 104.3], -0.75); g.p.place(-109.5, 106.4, -2.2); g.look(V(-107.4, y + 1.75, 104.6), V(-110.7, y + 0.95, 105.5)); }); a.talkT = 0; await g.scene('M11_02'); g.snd.click(); g.snd.hiss(4200, 1.4, 0.12, 0.6); await g.wait(0.9); await g.scene('M11_03', 'M11_04'); g.look(null); g.release(); g.step('m11', 'play'); finish(g, 'm11', 'අඩු පදය ලැබුණා. මඩුවේ ලී ආකෘතියට ආපහු යමු.'); }); return true; }
/** මඩුවට ළඟා වීම */
export function storyTick(g: Game) { const s = g.s; if (s.missions.m15.st === 'done') { void g.solo(() => finale(g)); return; } if (st(s, 'm10', 'hut') && stepDone(s, 'm10', 'reed') && Math.hypot(g.p.x - MADUWA[0], g.p.z - MADUWA[1]) < 6.5) { g.step('m10', 'hut'); finish(g, 'm10', 'පරණ පැල් මඩුව හොයාගත්තා!'); } }
/** ලෝකයේ පෙනෙන දේ තත්ත්වය අනුව */
export function storyView(g: Game, t: number) { const s = g.s, q = g.world.built.places; q.digs.forEach((d, i) => (d.visible = !stepDone(s, 'm15', `dig${i + 1}`) && !done(s, 'm15'))); q.ditch.visible = done(s, 'm15'); q.mark.visible = st(s, 'm06', 'mark') && stepDone(s, 'm06', 'ask') && eve(s) && s.weather.now < 1; q.mark.position.y = Math.sin(t * 3) * 0.02; const ch = !!s.flags.chest; q.chest.visible = ch; q.chestLid.rotation.x = done(s, 'm13') ? -1.9 : 0; q.cupboard.rotation.y = MADUWA_ROT + (ch ? -1.7 : 0); q.tape.visible = !stepDone(s, 'm11', 'tape'); const sh = !['m01', 'm02'].some((m) => on(s, m)) && s.missions.m03.st !== 'locked'; q.stakes.forEach((o) => { o.visible = sh; (o.userData.post as THREE.Object3D).visible = sh; }); }
// ———— දර්ශන
async function puzzle(g: Game) { if (!g.s.flags.m12seen) { g.s.flags.m12seen = true; await g.scene('M12_01'); } g.ui.endTalk(); if (await Pz.gates(g)) { g.snd.latch(); await g.wait(0.6); await g.scene('M12_04'); g.step('m12', 'solve'); finish(g, 'm12', 'බිත්ති අල්මාරිය ඇරුණා. ඇතුළේ පෙට්ටියක්!'); } }
async function nightWatch(g: Game) {
  const s = g.s, q = g.world.built.places; await g.scene('M08_01'); g.step('m08', 'ask'); g.ui.endTalk(); const n = g.actor('niluka')!, py = g.world.H.at(PELA[0], PELA[1]);
  await g.fade('රෑ 8.40 · ගෙම්බෝ විතරයි', () => { g.advance(((20.67 - hourOf(s) + 24) % 24) * 60); g.p.place(PELA[0] - 2.4, PELA[1] + 5.2, 0.9); g.place('niluka', [PELA[0] - 3.8, PELA[1] + 4.4], 0.9); g.look(V(PELA[0] - 7, py + 4.2, PELA[1] + 1), V(TAMARIND[0] - 10, py + 0.6, TAMARIND[1] - 14)); g.expo(2.3); });
  n.face = null; await g.wait(1.4); g.snd.elephants(); await g.wait(1.6); await g.scene('WILD_03'); g.ui.endTalk();
  q.elephants.forEach((e) => (e.visible = true)); const A = V(TAMARIND[0] - 5, 0, TAMARIND[1] - 5), B = V(TAMARIND[0] - 7, 0, TAMARIND[1] - 34); await g.tween(8.5, (k) => { q.elephants.forEach((e, i) => { const u = k - i * 0.16, x = A.x + (B.x - A.x) * u + [0, 2.4, -1.4][i], z = A.z + (B.z - A.z) * u; e.position.set(x, g.world.H.at(x, z) + Math.abs(Math.sin(k * 26 + i * 2)) * 0.05, z); e.rotation.set(0, Math.atan2(B.x - A.x, B.z - A.z), Math.sin(k * 26 + i * 2) * 0.025); }); }); q.elephants.forEach((e) => (e.visible = false));
  for (;;) { const k = await pk(g, ['වැව පැත්තෙන්', 'සියඹලා ගහ පැත්තෙන්', 'ගල් තලාව පැත්තෙන්', 'ආයෙ අහන්න']); if (k === 1) break; if (k === 3) await g.line('CHOICE_03'); g.snd.elephants(); await g.say('නිලූකා', 'හෙමින්. ආයෙත් අහන්න. අතු කැඩෙන සද්දෙ එක පැත්තකින් විතරයි.'); }
  g.step('m08', 'mark'); await g.scene('M08_02', 'M08_03'); g.ui.endTalk(); await g.fade('පැලේ රැයක්…', () => { g.expo(); g.look(null); g.advance(((5.9 - hourOf(s) + 24) % 24) * 60, true); s.needs.food = Math.max(45, s.needs.food); s.needs.water = Math.max(45, s.needs.water); g.place('niluka', [PELA[0] - 3.8, PELA[1] + 4.4], 1.6); }); await g.scene('WILD_04'); g.release(); finish(g, 'm08', 'ගල් තලාව වටේ ආරක්ෂිත අඩිපාර සිතියමට ඇතුළත් කළා.');
}
async function stories(g: Game) {
  const s = g.s; if (!stepDone(s, 'm09', 'hear')) { await g.say('ජයසේන රාළහාමි', 'පරණ පැමිණිලි පොත මං ළඟ. ආච්චිටයි සෝමපාලටයි පණිවිඩයක් යවලා අහගෙනම බලමු.'); g.ui.endTalk(); await g.fade('ටික වෙලාවකට පස්සේ…', () => { g.advance(20); g.p.place(19.2, 65.6, 1.9); g.place('jayasena', [22.8, 63], -1.57); g.place('somapala', [20.4, 61], 0.9); g.place('achchi', [19.6, 63.4], 1.57); const y = g.world.H.at(20, 63); g.look(V(16.4, y + 2, 66.6), V(21.6, y + 1.05, 62.4)); }); await g.scene('M09_01', 'M09_02', 'M09_03', 'M09_04'); g.ui.endTalk(); g.step('m09', 'hear'); g.look(null); }
  if (await Pz.events(g)) { g.step('m09', 'order'); finish(g, 'm09', 'පෙට්ටිය ගෙනිච්චේ වතුර නැති වුණාට පස්සේ. සීයා වතුර හොරකම් කළේ නෑ.'); } if (Object.values(g.held).length) { await g.fade('', () => g.release()); }
}
async function truth(g: Game, n: Npc, meet: boolean) { const y = g.world.H.at(n.x, n.z), a = Math.atan2(g.p.x - n.x, g.p.z - n.z); g.snd.hush = true; g.snd.duck(false); await g.line(meet ? 'M14_02' : 'M14_01'); g.look(V(n.x + Math.sin(a + 0.95) * 1.75, y + 1.45, n.z + Math.cos(a + 0.95) * 1.75), V(n.x, y + 1.28, n.z)); await g.wait(0.7); await g.scene('M14_03', 'M14_04', 'M14_05'); g.look(null); g.snd.hush = false; g.snd.duck(false); if (meet) for (const k of ['renuka', 'achchi']) g.s.trust[k] = clamp((g.s.trust[k] ?? 35) + 3); g.step('m14', 'truth'); finish(g, 'm14', 'එදා රෑ ඇත්ත දැන් දන්නවා. සමිතියේ රැස්වීමක් කැඳෙව්වා.'); }
async function meeting(g: Game) {
  const s = g.s; await g.scene('M15_01'); const cost = Math.min(1000, s.money);
  const k = await pk(g, ['ගමේ බිස්ස · අරමුදලෙන් බීජ හුවමාරුවක්', 'හවුල් අස්වැන්න · විජේගේ මඩුවෙන් එකතු කරන තැනක්', `වහපු පෙට්ටිය · ලිපිය හංගලා, තමන්ගේ රු. ${cost}ක් දෙන්න`, 'තව ටිකක් හිතන්න ඕනෙ']);
  if (k === 3) { await g.scene('CHOICE_04'); return; }
  if (k === 0) { s.ending = 'bissa'; await g.scene('M15_02', 'M15_03'); }
  if (k === 1) { s.ending = 'havul'; s.supply = { due: dayOf(s) + 8, missed: false }; g.ui.endTalk(); await g.fade('', () => { g.place('wije', [g.p.x + 1.7, g.p.z + 0.6], Math.atan2(-1.7, -0.6)); }); await g.scene('M15_04', 'M15_05'); g.release(); }
  if (k === 2) { s.ending = 'secret'; await g.scene('M15_06'); if (cost) pay(s, -cost, 'ගොවි සමිතිය', 'පරණ ඇළේ වැඩේට'); }
  g.step('m15', 'meet'); g.ui.toast('ගෙවල් දහතුනෙන්ම කට්ටිය එනවා. කෝටු තුන ළඟ පරණ ඇළ හාරමු.', 'good', 6500); void g.autosave(true);
}
/** අවසාන දර්ශනය මුල් දර්ශනයේ ලියැද්දේමයි */
async function finale(g: Game) {
  const s = g.s, q = g.world.built.places; g.ui.endTalk(); const y = g.world.H.at(-221.6, 50), boat = (k: number) => { const x = -221.2 - k * 7; q.boat.position.set(x, 7.55 - ((-219 - x) / 9.5) * 0.06 + 0.03 + Math.sin(k * 60) * 0.012, 48.15 + Math.sin(k * 9) * 0.22); q.boat.rotation.y = -1.57 + Math.sin(k * 11) * 0.3; };
  const A: [THREE.Vector3, THREE.Vector3] = [V(-215, y + 3.4, 56), V(-232, y, 45)], B: [THREE.Vector3, THREE.Vector3] = [V(-225.2, y + 1.65, 44.7), V(-221.9, y + 0.35, 49.1)];
  await g.fade('පහුවදා උදේ', () => { g.advance(((6.5 - hourOf(s) + 24) % 24) * 60, true); s.weather.now = 0; g.world.env.overcast = 0.15; s.field.cleared = true; s.field.water = 100; g.world.water.shown = 1; claimReward(s, 'm15'); s.needs.food = Math.max(60, s.needs.food); s.needs.water = Math.max(60, s.needs.water); s.needs.stamina = 100; g.p.place(-219.4, 50.9, -2.7); g.place('achchi', [-220.6, 50.6], -2.9); g.place('kid', [-221.9, 49.75], 3, 'crouch'); q.boat.visible = true; q.boat.scale.setScalar(1.35); boat(0); g.look(...A); }, 2.2);
  g.snd.theme(); void g.tween(36, boat); await g.pan(A, B, 5); g.actor('kid')!.override!.act = 'none'; if (s.ending === 'secret') await g.scene('M15_07'); await g.scene('M15_09', 'M15_10'); g.ui.endTalk(); await g.pan(B, [V(-213, y + 6.2, 59), V(-238, y + 1, 42)], 5); g.title(true); await g.wait(4); g.title(false); q.boat.visible = false; g.look(null); g.release();
  addClue(s, 'end'); void g.autosave(true); g.snd.good(); g.ui.toast({ bissa: 'ගමේ බිස්ස: බීජ මිල 20%ක් අඩුයි. නිදහසේ ගොවිතැන් කරන්න.', havul: 'හවුල් අස්වැන්න: එළවළු මිල 15%ක් වැඩියි. සතියකට වරක් රේණුකාට එළවළු 5ක් දෙන්න.', secret: 'ගමට වතුර ලැබුණා. ලිපිය ගැන රේණුකා එක්ක පස්සේ කතා කරන්නත් පුළුවන්.' }[s.ending ?? 'bissa'], 'good', 9000);
}
async function confess(g: Game, n: Npc) { g.ui.endTalk(); await g.fade('ගමේ රැස්වීම', () => { g.place('achchi', [n.x + 2, n.z + 1.6], -2.4); g.place('somapala', [n.x - 2, n.z + 1.8], 2.4); }); await g.scene('M15_08'); g.s.flags.confessed = true; for (const k of ['achchi', 'somapala', 'renuka', 'malini', 'nana']) g.s.trust[k] = clamp((g.s.trust[k] ?? 35) + 10); g.ui.endTalk(); await g.fade('', () => g.release()); g.ui.toast('ලිපිය හැමෝටම කියෙව්වා. ගමේ විශ්වාසය ආපහු හැදෙනවා.', 'good', 6500); void g.autosave(true); }
/** නානාගේ හෝටලය ළඟ කොත්තු හඬ */
export const kottuAt = (g: Game) => { const h = hourOf(g.s); return h > 17.6 && h < 21.4 ? clamp(1 - Math.hypot(g.p.x - HOTEL[0], g.p.z - HOTEL[1]) / 34, 0, 1) : 0; };
void HOTEL_ROT;
