import type { Game } from '../game';
import { esc } from './ui';
import { openMap, type Cat } from './guide';
import * as Pn from './panels';
import { currentStep } from '../story/missions';
import { isReady } from '../systems/farm';
import { hasT } from '../systems/treasure';
import { CROPS } from '../data/crops';
/** ළඟ කිසිවක් නැති විට E: “මට දැන් මොකද කරන්න තියෙන්නේ?” */
let hintN: Record<string, number> = {};
export function tips(g: Game): string[] { const s = g.s, o: string[] = [], rd = s.beds.filter(isReady), dry = s.beds.filter((b) => b.crop && b.moisture < CROPS[b.crop].wet[0]); if (s.needs.food < 25) o.push('බඩගිනියි. මල්ලෙන් කෑමක් කන්න, නැත්නම් නානාගේ හෝටලයට යන්න.'); if (s.needs.water < 25) o.push('තිබහයි. බෝතලයෙන් වතුර බොන්න, නැත්නම් ළිඳට යන්න.'); if (rd.length) o.push(`පාත්ති ${rd.length}ක අස්වැන්න නෙළන්න පුළුවන්.`); if (dry.length) o.push(`පාත්ති ${dry.length}කට වතුර ඕනෙ.`); return o; }
export function quick(g: Game) {
  if (g.inMenu || g.ui.modal || g.ui.talking) return; const s = g.s, c = currentStep(s), at = g.goalAt(true), k = c ? c.m.id + c.step.id : '', n = hintN[k] ?? 0, T = tips(g), B = (a: string, i: string, t: string, m = '') => `<button class="sp" data-q="${a}"><span class="i">${i}</span><span class="g"><b>${t}</b>${m ? `<small>${m}</small>` : ''}</span></button>`;
  g.ui.open('දැන් මොකද කරන්නේ?', `${c ? `<div class="now"><small>${esc(c.m.no)} · ${esc(c.m.si)}</small><b>${esc(c.step.si)}</b>${c.step.alt ? `<p>${esc(c.step.alt)}</p>` : ''}${c.step.hints.slice(0, n).map((h) => `<div class="clue">${esc(h)}</div>`).join('')}</div>${at ? B('go', '➡️', 'මට මඟ පෙන්වන්න', `මීටර් ${Math.round(Math.hypot(at[0] - g.p.x, at[1] - g.p.z))}ක් විතර`) : ''}${n < 3 ? B('hint', '💡', n ? 'තව ඉඟියක්' : 'මට ඉඟියක් දෙන්න') : ''}` : '<div class="now"><b>දැන් නිදහස්!</b><p>නිධන් හොයන්න, වගා කරන්න, නැත්නම් ගමේ අයට කතා කරන්න.</p></div>'}${T.map((t) => `<p class="tip">🔸 ${t}</p>`).join('')}${B('find', '🔍', 'තැනක් හරි කෙනෙක් හරි හොයන්න', 'කඩ, සේවා, වාහන, මිනිස්සු')}${B('tr', '🔎', 'සීයාගේ රහස් දහය', `${s.tr.found.length}/10 සොයාගත්තා`)}${B('bag', '🎒', 'බඩු මල්ල')}${B('note', '📖', 'සටහන් පොත')}${hasT(s, 'T07') ? B('flute', '🎶', 'බටනළාව වාදනය කරන්න') : ''}${s.tr.found.length ? B('wind', '🪽', s.tr.wind ? 'සුළං අඩිය නවත්තන්න' : 'සුළං අඩිය සක්‍රිය කරන්න') : ''}${B('ctl', '⌨️', 'පාලනය')}`, { nar: true });
  g.ui.on('[data-q]', (e) => { const a = e.dataset.q!; if (a === 'hint') { hintN = { ...hintN, [k]: n + 1 }; g.bark('CHOICE_06'); g.ui.close(); quick(g); return; } g.ui.close(); if (a === 'go' && at) { s.way = null; g.opt.trail = g.opt.marker = true; g.saveOpt(); g.guide.clear(); g.ui.toast('කහ පාට ඊතල දිගේ යන්න.', 'good', 3500); } if (a === 'find') openMap(g, '' as Cat); if (a === 'tr') Pn.notes(g, 'tr'); if (a === 'bag') Pn.bag(g); if (a === 'note') Pn.notes(g); if (a === 'flute') g.treasure.flute(); if (a === 'wind') g.wind(); if (a === 'ctl') Pn.controls(g); });
}
