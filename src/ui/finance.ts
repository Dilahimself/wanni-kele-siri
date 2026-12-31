import type { Game } from '../game';
import { esc } from './ui';
import { clock } from './panels';
import { dayOf } from '../core/state';
import { borrow, DUE_HOUR, extend, LOAN_DAYS, nextDue, overdue, owed, payTab, RATE, repay, repayGoods, TAB_DAYS, TAB_MAX } from '../systems/credit';
import { isReady } from '../systems/farm';
import { sellPrice } from '../systems/economy';
import { CROPS } from '../data/crops';
const rs = (n: number) => `රු. ${n.toLocaleString('en-US')}`, dayAt = (m: number) => Math.floor(m / 1440) + 1;
let range = 'week';
/** ගෙවිය යුතු දිනයට කලින් පාත්තිවලින් බලාපොරොත්තු විය හැකි දළ මුදල */
function expect(g: Game) { let v = 0; for (const b of g.s.beds) if (b.crop) { const c = CROPS[b.crop]; v += sellPrice(g.s, b.crop) * 6 * Math.max(1, b.harvestsLeft || (isReady(b) ? 1 : 0)); void c; } return v; }
export function book(g: Game, hl = '') {
  const s = g.s, d = dayOf(s), from = range === 'day' ? d : range === 'week' ? d - 6 : d - 23, l = s.txs.filter((t) => dayAt(t.at) >= from), inn = l.filter((t) => t.amt > 0).reduce((a, t) => a + t.amt, 0), out = l.filter((t) => t.amt < 0).reduce((a, t) => a - t.amt, 0), n = s.loan && nextDue(s.loan);
  g.ui.open('සල්ලි පොත', `<div class="row"><div class="g"><b>අතේ මුදල</b></div><b>${rs(s.money)}</b></div><div class="row"><div class="g"><b>${s.loan?.kind === 'red' ? 'තාත්තාගේ රතු පොත' : 'සමිති ණය'}</b><small>${s.loan ? `මුල ${rs(s.loan.principal)} · පොලිය ${rs(s.loan.interest)} · ඊළඟට ${rs(n!.amt)}, දවස ${dayAt(n!.at)} හවස 6${overdue(s) ? ' · <b>පරක්කුයි</b>' : ''}` : 'නැත'}</small></div><b>${rs(owed(s.loan))}</b></div><div class="row"><div class="g"><b>මාලිනීගේ ණය පොත</b><small>${s.tab.owe ? `දවස ${dayAt(s.tab.due)}ට කලින් · පොලී නැත` : `සීමාව ${rs(TAB_MAX)}, දින ${TAB_DAYS}`}</small></div><b>${rs(s.tab.owe)}</b>${s.tab.owe ? '<button class="btn sm" id="pt">ගෙවන්න</button>' : ''}</div><div class="pick" style="margin-top:14px">${[['day', 'අද'], ['week', 'සතිය'], ['season', 'කන්නය']].map(([k, t]) => `<button data-r="${k}" class="${range === k ? 'on' : ''}">${t}</button>`).join('')}</div><p class="muted">ලැබුණු ${rs(inn)} · ගෙවූ ${rs(out)}</p>${l.length ? l.slice(0, 60).map((t) => `<div class="row"><small>දවස ${dayAt(t.at)}<br>${clock(t.at % 1440)}</small><div class="g">${esc(t.what)}<small>${esc(t.who)} · ඉතිරි ${rs(t.bal)}</small></div><b style="color:${t.amt < 0 ? '#a33' : '#3d6a2a'}">${t.amt > 0 ? '+' : ''}${t.amt || '—'}</b></div>`).join('') : '<p class="muted">මේ කාලයේ ගනුදෙනු නෑ.</p>'}`, { nar: true }); void hl;
  g.ui.on('[data-r]', (e) => { range = e.dataset.r!; book(g); }); g.ui.on('#pt', () => { const r = payTab(s); g.result(r); if (r.ok) g.snd.coin(); g.refresh(); book(g); });
}
/** සමිතියේ ණය තිරය: තහවුරු කරන්න කලින් මුල, ගාස්තුව, මුළු ගණන, දිනය එකට */
export function loans(g: Game, amt = 0) {
  const s = g.s, l = s.loan, d = dayOf(s); let h = '';
  if (l) { const n = nextDue(l); h = `<div class="clue"><h3>${l.kind === 'red' ? 'තාත්තාගේ රතු පොත' : 'වගා ණය'}</h3>ඉතිරි මුල ${rs(l.principal)} · පොලිය ${rs(l.interest)}<br><b>මුළු ඉතිරිය ${rs(owed(l))}</b><br>ඊළඟ ගෙවීම ${rs(n.amt)} · දවස ${dayAt(n.at)} හවස 6${l.ext ? '<br>දිගුව පාවිච්චි කරලා' : ''}</div><p class="muted">ගෙවන මුදල මුලින් පොලියට, ඉතිරිය මුලට. පරක්කු වුණත් පොලිය වැඩි වෙන්නේ නෑ.</p><div class="acts">${[500, 1000].filter((x) => x < owed(l)).map((x) => `<button class="btn alt" data-p="${x}" ${s.money < x ? 'disabled' : ''}>${rs(x)}</button>`).join('')}<button class="btn" data-p="${owed(l)}" ${s.money < owed(l) ? 'disabled' : ''}>ඔක්කොම ${rs(owed(l))}</button></div><div class="acts"><button class="btn alt" id="gd">එළවළු ණයට බැර කරන්න</button>${l.ext ? '' : '<button class="btn alt" id="ex">දින 7ක් කල් ඉල්ලන්න</button>'}</div>`; }
  else if (!amt) h = `<p>එක වගා වටයකට එක ණයයි. මුලට එක වරක් ${RATE * 100}%ක් විතරයි.</p><div class="acts">${[1000, 2000, 3000, 5000].map((x) => `<button class="btn alt" data-a="${x}">${rs(x)}</button>`).join('')}</div>`;
  else h = `<div class="row"><div class="g">අතට ලැබෙන මුල</div><b>${rs(amt)}</b></div><div class="row"><div class="g">එක් වරක පොලිය (${RATE * 100}%)</div><b>${rs(Math.round(amt * RATE))}</b></div><div class="row"><div class="g"><b>මුළු ගෙවීම</b></div><b>${rs(amt + Math.round(amt * RATE))}</b></div><div class="row"><div class="g">ගෙවන්න ඕනෙ දිනය</div><b>දවස ${d + LOAN_DAYS}, හවස ${DUE_HOUR - 12}</b></div><div class="row"><div class="g">දැනට වවලා තියෙන බෝගවලින් දළ බලාපොරොත්තුව<small>අවිනිශ්චිතයි. වතුර, මිල අනුව වෙනස් වෙනවා.</small></div><b>${rs(expect(g))}</b></div><p class="muted">මේ ක්‍රීඩාවේ කල්පිත කොන්දේසි. ගෙදර, ලියැද්ද හෝ කතාවේ බඩු අහිමි වෙන්නේ නෑ.</p><div class="acts"><button class="btn" id="yes">ණය ගන්නවා</button><button class="btn alt" id="no">එපා</button></div>`;
  g.ui.open('ගොවි සමිතිය · ණය', h, { nar: true });
  const did = (r: { ok: boolean; msg: string }, v?: string) => { g.result(r); if (r.ok) { g.snd.coin(); if (v) g.bark(v, true); } g.refresh(); loans(g); };
  g.ui.on('[data-a]', (e) => loans(g, +e.dataset.a!)); g.ui.on('#yes', () => did(borrow(s, amt))); g.ui.on('#no', () => loans(g)); g.ui.on('[data-p]', (e) => did(repay(s, +e.dataset.p!), 'SHOP_06')); g.ui.on('#gd', () => did(repayGoods(s), 'SHOP_06')); g.ui.on('#ex', () => did(extend(s), 'SHOP_07'));
}
