import type { GameState } from '../core/state';
import { addItem, countItem } from '../systems/inventory';
export interface Step { id: string; si: string; alt?: string; hints: [string, string, string]; at?: [number, number] }
export interface Mission { id: string; no: string; si: string; giver: string; needs: string[]; steps: Step[]; fail: string; reward: (s: GameState) => void; rewardSi: string; world: string; next?: string }
/** ප්‍රධාන කතාවේ මෙහෙයුම් දත්ත. පියවර නියම අනුපිළිවෙළකට බැඳී නැත. */
export const MISSIONS: Record<string, Mission> = {
  m01: {
    id: 'm01', no: '01', si: 'වියළි ලියැද්ද', giver: 'achchi', needs: [],
    steps: [
      { id: 'tool', si: 'උදැල්ලක් හොයාගන්න', alt: 'සෝමපාල මාමාගෙන් එකක් ඉල්ලාගන්නත් පුළුවන්', at: [-106.6, 107.2], hints: ['ආච්චි කිව්වේ දොර මුල්ල ගැන.', 'ඉස්සරහ දොරෙන් එළියට එනකොටම බිත්තියට හේත්තු කරලා.', 'නැත්නම් වෙල ළඟ ඉන්න සෝමපාල මාමාගෙන් ඉල්ලන්න.'] },
      { id: 'clear', si: 'උඩ ලියැද්දේ වක්කඩ පිරිසිදු කරන්න', at: [-219, 48], hints: ['ඇළේ පාවෙන කොළ යන දිහාව බලන්න.', 'ගෙදරින් බටහිරට යන අඩිපාර ඇළ උඩින් වෙලට යනවා.', 'ඇළෙන් ලියැද්දට හැරෙන පටු කාණුවේ වියළි අතු හිරවෙලා.'] },
      { id: 'fish', si: 'මඩේ දිලිසෙන දේ බලන්න', at: [-227.6, 50.8], hints: ['වතුර එක්ක මොනවද ගසාගෙන ආවේ?', 'වක්කඩෙන් ලියැද්ද පැත්තට මීටර් කීපයක් ගිහින් බලන්න.', 'රන් පාටට දිලිසෙන පොඩි දෙයක් මඩ උඩ තියෙනවා.'] },
      { id: 'show', si: 'හමු වුණු දේ ආච්චිට පෙන්වන්න', hints: ['මේ මාළුවා ආච්චි අඳුනනවා ඇති.', 'ආච්චි වෙල ළඟට ඇවිත් ඉන්නවා.', 'ලියැද්ද අයිනේ ආච්චි එක්ක කතා කරන්න.'] },
    ],
    fail: 'අසාර්ථක වීමක් නැත. ඕනෑම වෙලාවක නැවත උත්සාහ කළ හැකියි.', rewardSi: 'සටහන් පොත සහ මුල් ඉඟිය', world: 'උඩ ලියැද්දට වතුර පැතිරෙයි',
    reward: (s) => { s.flags.notebook = true; addClue(s, 'fish'); }, next: 'm02',
  },
  m02: {
    id: 'm02', no: '02', si: 'අතේ තියෙන ටික', giver: 'achchi', needs: ['m01'],
    steps: [
      { id: 'seed', si: 'මාලිනී නැන්දාගේ කඩෙන් බීජ ගන්න', at: [-17, -13], hints: ['හන්දියේ නුග ගහ ළඟ කඩයක් තියෙනවා.', 'කඩේ අරින්නේ උදේ 6.30ට. වහන්නේ රෑ 7.30ට.', 'මුලින්ම හොඳ බණ්ඩක්කා. දින 4න් නෙළන්න පුළුවන්, මිලත් අඩුයි.'] },
      { id: 'till', si: 'ගෙදර පාත්තියක් සකසන්න', at: [-93, 108], hints: ['ගෙදර නැගෙනහිර පැත්තේ පාත්ති හයක් තියෙනවා.', 'උදැල්ල මල්ලේ තියෙන්න ඕනෙ.', 'පාත්තියක් ළඟ ඉඳන් “පස පෙරළන්න” ඔබන්න.'] },
      { id: 'plant', si: 'බීජ වපුරලා වතුර දාන්න', at: [-93, 108], hints: ['සකසපු පාත්තියට බීජ දාන්න.', 'ළිඳ ළඟින් බාල්දිය පුරවාගන්න.', 'වැපුරුවට පස්සේ ඒ පාත්තියටම වතුර දාන්න.'] },
      { id: 'meal', si: 'කෑමක් අරන් කන්න, නැත්නම් ගෙදර උයන්න', alt: 'ආච්චිගේ බත් මුලකුත් ඇති', at: [-114, 101.8], hints: ['බඩගින්නේ වැඩ කරන්න බෑ.', 'මල්ල ඇරලා කෑමක් තෝරලා කන්න.', 'සහල්, පරිප්පු, පොල් තියෙනවා නම් කුස්සියේ උයන්න පුළුවන්.'] },
      { id: 'back', si: 'ආච්චි එක්ක කතා කරන්න', hints: ['ආච්චි මොනවහරි හොයාගෙන වගේ.', 'උදේට මිදුලේ, හවසට ඉස්තෝප්පුවේ.', 'ගෙදර මිදුලේ ආච්චි ළඟට යන්න.'] },
    ],
    fail: 'සල්ලි ඉවර වුණොත් ආච්චිගෙන් කෑම වේලක් සහ බීජ ණයක් ඉල්ලන්න පුළුවන්.', rewardSi: 'රෙදි සිතියමේ වම් කොටස', world: 'ගෙවත්තේ වගාව ඇරඹේ',
    reward: (s) => addClue(s, 'map'), next: 'm02b',
  },
  m02b: {
    id: 'm02b', no: '02+', si: 'මුල් අස්වැන්න', giver: 'achchi', needs: ['m02'],
    steps: [
      { id: 'harvest', si: 'පාත්තියකින් අස්වැන්න නෙළන්න', at: [-93, 108], hints: ['පැළවලට හැමදාම වතුර ඕනෙ.', 'දවස ඉවර වුණාම ගෙදර ඇඳේ නිදාගන්න. පැළ එතකොටත් වැඩෙනවා.', 'පැහුණු පාත්තියේ “අස්වැන්න නෙළන්න” කියලා පෙන්වනවා.'] },
      { id: 'sell', si: 'අස්වැන්න මාලිනී නැන්දාට විකුණන්න', at: [-17, -13], hints: ['කඩේ බීජ විතරක් නෙවෙයි, එළවළුත් ගන්නවා.', 'කඩේ “විකුණන්න” පිටුව බලන්න.', 'දවසින් දවසට මිල වෙනස් වෙනවා.'] },
      { id: 'ruwan', si: 'වැවේ රුවන් අයියා එක්ක කතා කරන්න', at: [-70, -226], hints: ['වැවේ වතුර අඩුවෙද්දී මොනවද පේන්නේ?', 'රුවන් අයියා අලුයමයි හවසයි ඔරු තොටේ.', 'හන්දියෙන් උතුරට ගිහින් වැව් බැම්ම දිගේ යන්න.'] },
    ],
    fail: 'අස්වැන්න අඩු වුණොත් ගොවි පොතෙන් හේතුව බලලා ආයෙ වවන්න.', rewardSi: 'රු. 500ක් සහ දිය යට පඩිය ගැන ඉඟිය', world: '0.1 නිකුතුවේ කතාව මෙතැනින් නවතී. නිදහසේ සෙල්ලම් කරන්න.',
    reward: (s) => { s.money += 500; addClue(s, 'step'); },
  },
};
export const CLUES: Record<string, { si: string; text: string }> = {
  fish: { si: 'පිත්තල මාළුවා', text: 'වලිගයේ කැපුම් තුනයි. මහ වැස්සට කලින් දවසේ සීයාගේ අතේ තිබුණා. “එක්කෙනෙක්වත් වැව දිහා බැලුවෙ නෑ.”' },
  map: { si: 'රෙදි සිතියමේ වම් කොටස', text: 'වැවක් වගේ රවුමක්, එතනින් එන ඉරි තුනක්. දකුණු පැත්ත ඉරිලා ගිහින්.' },
  step: { si: 'දිය යට පඩිය', text: 'වැව අඩුවෙද්දී වතුර යටින් ගල් පියගැටයක් පේනවලු. ඒකේ වට තුනක රූපයක් කොටලා.' },
};
export function addClue(s: GameState, id: string) { if (!s.clues.includes(id)) s.clues.push(id); }
export const stepDone = (s: GameState, m: string, id: string) => s.missions[m]?.done.includes(id) ?? false;
export function currentStep(s: GameState): { m: Mission; step: Step } | null {
  for (const id of Object.keys(MISSIONS)) {
    const st = s.missions[id];
    if (st?.st !== 'accepted') continue;
    const step = MISSIONS[id].steps.find((x) => !st.done.includes(x.id));
    if (step) return { m: MISSIONS[id], step };
  }
  return null;
}
/** පියවරක් සටහන් කරයි. භාර නොගත් මෙහෙයුමක වුණත් කලින් කළ දේ මතක තියාගනී. */
export function markStep(s: GameState, m: string, id: string): boolean {
  const st = s.missions[m];
  if (!st || st.st === 'rewarded' || st.done.includes(id)) return false;
  st.done.push(id);
  if (MISSIONS[m].steps.every((x) => st.done.includes(x.id)) && st.st === 'accepted') st.st = 'done';
  return st.st !== 'locked';
}
export function acceptMission(s: GameState, m: string) {
  const st = s.missions[m];
  if (!st || (st.st !== 'locked' && st.st !== 'available') || !MISSIONS[m].needs.every((n) => s.missions[n].st === 'rewarded')) return false;
  st.st = MISSIONS[m].steps.every((x) => st.done.includes(x.id)) ? 'done' : 'accepted';
  return true;
}
export function claimReward(s: GameState, m: string): boolean {
  const st = s.missions[m];
  if (st?.st !== 'done') return false;
  st.st = 'rewarded'; MISSIONS[m].reward(s);
  const next = MISSIONS[m].next; if (next) acceptMission(s, next);
  return true;
}
/** ආරම්භය මඟ හැරියත් තත්ත්වය නිවැරදිව සකසයි. */
export function skipOpening(s: GameState) {
  if (!countItem(s, 'udalla')) addItem(s, 'udalla', 1);
  s.field.cleared = true; s.field.water = 60; s.flags.intro = true; s.flags.shoes = true; s.shoes = true; s.bottle = 4;
  for (const st of MISSIONS.m01.steps) markStep(s, 'm01', st.id);
  claimReward(s, 'm01');
}
