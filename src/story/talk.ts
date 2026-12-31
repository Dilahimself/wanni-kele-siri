import type { Game } from '../game';
import type { Npc } from '../actors/npc';
import { clamp, dayOf, hourOf, totalHours } from '../core/state';
import { addItem, countItem, removeItem } from '../systems/inventory';
import { cropFromSeed } from '../data/crops';
import { ITEMS } from '../data/items';
import { claimReward, markStep, stepDone } from './missions';
import * as Pn from '../ui/panels';
import { shopOpen } from '../systems/economy';
import { storyOpts, storyTalk } from './main';
/** දවසේ වෙලාව අනුව වෙනස් වන සාමාන්‍ය කතාබහ */
const CHAT: Record<string, { am: string[]; pm: string[]; hi: string }> = {
  achchi: { hi: 'මොකද පුතේ?', am: ['මිදුල අතුගාලා ඉවර වෙනකොට කොළ ටික ආයෙත් වැටිලා. මේක ඉවර වෙන වැඩක් නෙවෙයි.', 'වල් පැළ ලොකු වෙන්න කලින් ගලවන්න. ඔය පස අපිට බොරු කරන්නෙ නෑ.', 'උදේ වතුර දැම්මම දවල් අව්වට ඔරොත්තු දෙනවා.'], pm: ['සීයා හවසට ඔය පුටුවෙ ඉඳන් වැව දිහා බලාගෙන ඉන්නවා. මං හිතුවෙ මහන්සියට කියලා.', 'රෑ වෙන්න කලින් ගෙදර එන්න. අලි වෙල් යාය දිහාවට එන කාලෙ.', 'අද හවස රේඩියෝ එකේ කාලගුණේ අහගන්න.'] },
  malini: { hi: 'එන්න එන්න! මොනවද ඕනෙ?', am: ['බණ්ඩක්කා බීජ තමයි ඉස්සෙල්ලම වැඩෙන්නෙ. අලුතෙන් වවන අයට හොඳයි.', 'උදේට පාන් ඉවර වෙනවා ඉක්මනට. ඔයා වෙලාවට ආවා.'], pm: ['දින තුනකට සැරයක් තමයි තොග එන්නෙ. ඉවර වුණොත් මට බනින්න එපා.', 'ඔයාලගෙ සීයා මේ කඩෙන් කවදාවත් ණයට බඩු ගත්තෙ නෑ. ඒකයි මට ඒ කතාව විශ්වාස නැත්තෙ.'] },
  ruwan: { hi: 'ආ, මල්ලි! මාළු අල්ලන්නද ආවෙ?', am: ['වතුර මෙච්චර අඩු වෙලා මං දැක්කෙ අවුරුදු ගාණකට පස්සෙ.', 'නෙළුම් අස්සෙ තමයි ලූලා ඉන්නෙ. හැබැයි උන් හොරු.'], pm: ['හවසට සුළඟ බහිනකොට වැව කණ්ණාඩියක් වගේ.', 'තද වැස්සට ඔරුව ගොඩට ගන්නවා. වැව එක්ක සෙල්ලම් නෑ.'] },
  somapala: { hi: 'හ්ම්. මොකද බන්?', am: ['වතුර කියන්නෙ සල්ලි වගේ. තියෙනකොට කවුරුත් ගණන් හදන්නෙ නෑ.', 'උඹලගෙ ලියැද්ද හොඳ එකක්. වතුර ටික ආවොත් විතරයි.'], pm: ['අන්තිම ලියැද්ද ගැන අහන්න එපා. ඒක පරණ කතාවක්.', 'සමිතියෙ රැස්වීමකට ආවොත් තේ එකක්වත් ලැබෙනවා.'] },
  wije: { hi: 'ආ ළමයෝ! අස්වැන්නක් තියෙනවද?', am: ['මම මිල කියනකොට හැමෝම මූණ අකුළගන්නවා. පෙට්‍රල් ගාණ කවුරුත් අහන්නෙ නෑ.'], pm: ['අර කැලේ පැත්තෙ පරණ මඩුව තියෙන ඉඩම විකුණන්නයි හිතාගෙන ඉන්නෙ.'] },
  weda: { hi: 'ආයුබෝවන් දරුවෝ.', am: ['උදේ පින්නෙ ඇවිදින එක හොඳයි. හැබැයි වතුර බෝතලේ අමතක කරන්න එපා.'], pm: ['නුග ගහ යට හුළං ටික වැදුණම මට අවුරුදු විස්සක් අඩු වෙනවා වගේ.'] },
  tharaka: { hi: 'හෙලෝ! ගමේ සිතියම තාම ඉවර නෑ.', am: ['ළමයි එක්ක ගමේ පරණ නම් එකතු කරනවා. හැම ලියැද්දකටම නමක් තියෙනවා, දන්නවද?'], pm: ['හවස හෙවණ දිහා බලන්න. සමහර දේවල් පේන්නෙ ඒ වෙලාවට විතරයි.'] },
  doctor: { hi: 'කොහොමද? ඔක්කොම හොඳින්ද?', am: ['තද අව්වෙ වැඩ කරනවා නම් අතරමඟ විවේක ගන්න, හරිද?'], pm: ['අද කවුරුත් අසනීප නෑ. ඒ කියන්නෙ හොඳ දවසක්.'] },
  nana: { hi: 'එන්න එන්න! වාඩි වෙන්න!', am: ['තේ හදනකොට පිරිස බලන්න එපා, සුවඳ බලන්න.', 'උදේ තේ එක වැරදුණොත් මුළු දවසම වැරදෙනවා.'], pm: ['හවසට කොත්තු තලේ රත් වෙනකොට මුළු හන්දියම දන්නවා.', 'දුව හෝටලේ බලනකොට ගණන් හරියනවා. මං බලනකොට කතාව හරියනවා.'] },
  jayasena: { hi: 'ආයුබෝවන්. මොකක් හරි ගැටලුවක්ද?', am: ['මේ ගමේ ලොකුම නඩුව හරක් පැනපු වැටවල්. ඒකත් හොඳයි.'], pm: ['රෑට කැලේ පාරේ යන්න එපා. සතුන්ගේ වෙලාව ඒක.'] },
  niluka: { hi: 'ආයුබෝවන්. කැලේ පැත්තට යනවද?', am: ['අලියෙක් දැක්කොත් ඈතින් නවතින්න. පාර එයාලගෙත් එකක්.'], pm: ['රෑ මුරේදි සද්ද නොකර ඉන්න ඕනෙ. ඇස්වලට වඩා කන් වැඩ කරනවා.'] },
  renuka: { hi: 'ආයුබෝවන්. සමිතියට මොනවහරි ඕනෙද?', am: ['වතුර වාර ලැයිස්තුව හැමෝටම පේන්න ගහලා තියෙනවා.'], pm: ['ගිණුම් පොත හරියට තිබ්බොත් රණ්ඩු බාගයක් අඩුයි.'] },
  dinesh: { hi: 'ආ, මොකද වෙන්නෙ?', am: ['වංගුවකට කලින් වේගෙ අඩු කරන්න. වංගුව ඇතුළෙදි තිරිංග තද කරන්න එපා.', 'බොරළු පාරේ නවතින්න තව ටිකක් දුර ඕනෙ. වැස්සට තවත් වැඩියි.'], pm: ['කමත ළඟින් යන වටේට ගියාද? වංගු දෙක පළල්, ඒත් රැවටෙන්න එපා.', 'තෙල් ඉවර වෙන්න කලින් පොම්පෙට එන්න. තල්ලු කරගෙන එන එක විහිළුවක් නෙවෙයි.'] },
  sumana: { hi: 'එන්න දරුවෝ, වාඩි වෙන්න.', am: ['බස් එක එන්න කලින් මල්ල බිම තියන්න. නැත්නම් මඟදි අමතක වෙනවා.', 'ඉස්සර අපි මේ පාරේ කරත්තෙන් ගියේ. පැය බාගයක් යනවා, කතා සියයක් ඇහෙනවා.'], pm: ['බස් එක පරක්කු නම් පැණි කන්න. ඉක්මනට එනවා.'] },
  kid: { hi: 'අයියේ, බලන්න!', am: ['මම හෙට ඉස්කෝලෙට ගල් කැටයක් ගේනවා. ඒකේ ඇහැක් තියෙනවා!'], pm: ['මේ එල්ලෙන මුල්වල පැද්දෙන්න එපා කියලා ආච්චි කිව්වා. ඒත් මං පැද්දුණා!'] },
};
export async function talkTo(g: Game, n: Npc) {
  const s = g.s, id = n.def.id, c = CHAT[id], h = hourOf(s), day = dayOf(s), say = (t: string) => g.ui.say(n.def.si, t), me = (t: string) => g.ui.say(s.look.name, t); if (s.talked[id] !== day) { s.talked[id] = day; if (id !== 'kid') s.trust[id] = clamp((s.trust[id] ?? 35) + 1); }
  if (id === 'achchi' && s.missions.m01.st === 'accepted') { await say(!stepDone(s, 'm01', 'tool') ? 'දොර මුල්ලෙ උදැල්ල තියෙනවා. ඒක ගෙනාවොත් මේ අතු ටික ඇදලා දාන්න පුළුවන්.' : !s.field.cleared ? 'අර කොළ යන දිහා බලන්න. වතුර එන්නෙ මෙතෙන්ට. ඒත් අතු ගොඩකින් හිරවෙලා.' : 'වතුර ආවා! ඔය මඩ උඩ මොකක්ද දිලිසෙන්නෙ?'); return; }
  if (id === 'achchi' && s.missions.m02.st === 'accepted' && ['seed', 'till', 'plant', 'meal'].every((x) => stepDone(s, 'm02', x)) && !stepDone(s, 'm02', 'back')) {
    await g.scene('M02_03'); await me('මේක සිතියමක් නේ! ඒත් දකුණු පැත්ත ඉරිලා.'); await say('අනිත් කෑල්ල කොහෙද කියලා මං දන්නෙ නෑ. හැබැයි උන්දැ රුවන්ගෙ තාත්තා එක්ක වැවේ ඔරු පැද්දා හැමදාම.');
    markStep(s, 'm02', 'back'); if (claimReward(s, 'm02')) { s.trust.achchi = clamp(s.trust.achchi + 5); g.snd.good(); g.ui.toast('රෙදි සිතියමේ වම් කොටස ලැබුණා. සටහන් පොත බලන්න.', 'good', 6000); void g.autosave(true); } return;
  }
  if (await storyTalk(g, n)) return; const say2 = c.hi; if (id === 'malini' && shopOpen(s) && s.missions.m02.st === 'accepted' && !s.flags.maliniHi) { s.flags.maliniHi = true; await g.scene('M02_01'); } void say(say2); const o: [string, () => Promise<void>][] = [...storyOpts(g, n), ...g.road.opts(n)];
  if (id === 'malini') o.push(['බඩු ගන්න / විකුණන්න', async () => { g.ui.endTalk(); if (shopOpen(s)) { Pn.shop(g); g.bark('SHOP_01'); } else await say('තාම අරින්නෙ නෑ පුතේ. 6.30ට එන්න.'); }]);
  if (id === 'ruwan' && !s.flags.ruwanStep) o.push(['සීයාත් ඔයාලගේ තාත්තාත් වැවේ මොනවද කළේ?', async () => { if (s.missions.m02.st !== 'rewarded') { await say('ඒ කාලෙ කතා ආච්චිගෙන්ම අහන්න මල්ලි. මට කියන්න බය හිතෙනවා.'); return; } await say('ඒක ගැන ගමේ කවුරුත් අහන්නෙ නෑ. තාත්තා කිව්වෙ එක දෙයයි.'); await say('වැව අඩු වෙච්ච අවුරුද්දක වතුර යටින් ගල් පියගැටයක් පේනවලු. ඒකෙ වට තුනක් කොටලා තියෙනවලු.'); await me('වට තුනක්… මාළුවගෙ වලිගෙත් කැපුම් තුනක්!'); await say('මහ වැස්සට කලින් මං ඔරුව හදාගන්නම්. එදාට අපි ගිහින් බලමු.'); s.flags.ruwanStep = true; g.step('m02b', 'ruwan'); }]);
  if (id === 'somapala') { if (!countItem(s, 'udalla') && !s.flags.loan) o.push(['මාමේ, උදැල්ලක් ඉල්ලාගන්න පුළුවන්ද?', async () => { await say('හා, මේක ගනින්. හැබැයි හෙට හවසට කලින් ආපහු ගෙනෙන්න ඕනෙ.'); if (addItem(s, 'udalla', 1)) { s.flags.loan = true; s.talked.loanH = totalHours(s); g.step('m01', 'tool'); g.ui.toast('සෝමපාල මාමාගේ උදැල්ල ලැබුණා. හෙට හවසට කලින් ආපහු දෙන්න.', 'good', 5000); } }]); if (s.flags.loan && countItem(s, 'udalla') > 1) o.push(['මෙන්න මාමේ, උදැල්ල', async () => { removeItem(s, 'udalla', 1); const late = s.flags.loanLate; s.flags.loan = false; if (!late) s.trust.somapala = clamp(s.trust.somapala + 5); await say(late ? 'පරක්කු වුණත් ගෙනාවනේ. හරි.' : 'වෙලාවට ගෙනාවා. සීයා වගේමයි.'); }]); if (s.missions.m01.st === 'rewarded' && s.missions.m14.st === 'locked') o.push(['සීයා ගැන මොනවද දන්නේ?', async () => { await say('…මං මොකුත් දන්නෙ නෑ. එදා වැස්ස තද එකක්. ඇස් පේන්නෙත් නෑ.'); await say('ඔය කතාව අතාරින් දරුවෝ. වතුර ටික හරවගෙන වැඩේ බලාගන්න.'); }]); }
  if (id === 'achchi') { if (s.needs.food < 45 && !s.bag.some((b) => ITEMS[b.id].kind === 'food' && ITEMS[b.id].sat) && s.talked.meal !== day) o.push(['ආච්චියේ, කෑමක් තියෙනවද?', async () => { await say('මගෙ බත් මුට්ටිය කවදාවත් හිස් නෑ පුතේ. වාඩි වෙලා කන්න.'); s.talked.meal = day; s.needs.food = clamp(s.needs.food + 45); s.needs.water = clamp(s.needs.water + 15); g.step('m02', 'meal'); }]); if (s.money < 60 && !s.bag.some((b) => cropFromSeed(b.id)) && s.beds.every((b) => !b.crop)) o.push(['බීජ ගන්න සල්ලි නෑ ආච්චියේ', async () => { await say('බිස්සෙ බණ්ඩක්කා බීජ ටිකක් හංගලා තිබ්බා. ගනින්, අස්වැන්න ආවම මට එකක් උයලා දීපන්.'); addItem(s, 'seedOkra', 1); }]); }
  o.push(['කොහොමද තත්ත්වේ?', async () => { const l = h < 12 ? c.am : c.pm; await say(s.weather.now >= 2 && id !== 'kid' ? 'මේ වැස්ස හොඳයි. වැවට ටිකක් පිරෙයි.' : l[(day + Math.floor(h)) % l.length]); }]);
  if (id !== 'kid') o.push(['අනිත් අය කොහෙද ඉන්නේ?', async () => { await say(g.npcs.filter((q) => q !== n && ['achchi', 'malini', 'ruwan', 'somapala', 'tharaka', 'niluka'].includes(q.def.id)).map((q) => `${q.def.si} ${q.path.length ? `${q.spot.where} පැත්තට යනවා` : `${q.spot.where} ඇති`}.`).join(' ')); }]);
  o.push(['පස්සේ හමුවෙමු', async () => {}]); const k = await g.ui.choose(o.map((x) => x[0])); await o[k][1]();
}
