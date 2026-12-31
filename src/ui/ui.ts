export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const el = (id: string) => document.getElementById(id)!;
/** DOM තිර. කැන්වසයට උඩින් HTML අකුරු යොදා සිංහල හැඩගැන්වීම බ්‍රවුසරයටම බාර දෙයි. */
export class UI {
  modal = false; private adv: (() => void) | null = null; private pick: ((i: number) => void) | null = null; private n = 0; private at = 0; private closeCb: (() => void) | null = null; private back: HTMLElement | null = null; token = 0; log: { who: string; text: string; id?: string }[] = []; private cur = ''; onReplay: (id: string) => void = () => {}; onSkip: () => void = () => {}; onLog: () => void = () => {}; onClick: () => void = () => {}; /** ක්‍රීඩකයාට ගැළපෙන ආමන්ත්‍රණ */ adapt: (s: string) => string = (s) => s;
  constructor() {
    el('ui').innerHTML = `
<div id="hud" class="hide">
 <div id="clock" class="chip"><span class="ic"></span><div><span class="t"></span><small class="d"></small></div></div><div id="money" class="chip"></div><button id="pauseB" class="round" aria-label="විරාමය">⏸</button>
 <div id="goal" class="chip hide"></div><div id="quick"><button class="round" id="qBag" aria-label="බඩු මල්ල">🎒</button><button class="round" id="qMap" aria-label="සිතියම">🗺️</button><button class="round" id="qNote" aria-label="සටහන් පොත">📖</button><button class="round" id="qTorch" aria-label="විදුලි පන්දම">🔦</button></div>
 <button id="needs" class="chip" aria-label="මගේ තත්ත්වය"></button><div id="marker" class="hide"><span></span></div>
 <button id="prompt" class="chip hide"></button><div id="prog" class="chip hide"><span></span><div class="bar" style="--c:var(--gold)"><i></i></div></div>
 <div id="joyZone"></div><div id="touchB"><button class="round" id="tAct" aria-label="ක්‍රියාව">✋</button><button class="round" id="tRun" aria-label="දුවන්න">🏃</button><button class="round" id="tJump" aria-label="පනින්න">⤴</button><button class="round" id="tCr" aria-label="පහත් වෙන්න">⤵</button></div>
 <div id="drv" class="chip hide" aria-live="off"></div><div id="pedals"><button class="round" id="tGas" aria-label="වේගය">▲</button><button class="round" id="tBrk" aria-label="තිරිංග">▼</button><button class="round" id="tFlip" aria-label="ඉස්සරහට හෝ පස්සට">R</button><button class="round" id="tBell" aria-label="නළාව">🔔</button><button class="round" id="tMenu" aria-label="රථයේ මෙනුව">☰</button><button class="round" id="tOff" aria-label="බහින්න">⏏</button><button class="round" id="tLamp" aria-label="ආලෝකය">💡</button><button class="round" id="tRear" aria-label="පසුපස බලන්න">↩</button></div>
</div><div id="stick"><div id="knob"></div></div>
<div id="title"><div><h1>වන්නි කැලේ සිරි</h1><p>වතුරේ ලියූ සිතියම</p></div></div><div id="black"></div>
<div id="dlg" class="hide" role="dialog" aria-live="polite"><div class="box"><div class="who"></div><p></p><div class="vb"><button data-v="re">🔁 නැවත අහන්න</button><button data-v="log">📜 සංවාද පොත</button><button data-v="sk">⏭ මඟ හරින්න</button><span class="more"></span></div></div><div class="ch"></div></div><button id="skip" class="btn alt hide">මඟ හරින්න</button>
<div id="menu" class="hide"></div><div id="modal" class="hide"></div><div id="toasts" role="status" aria-live="polite"></div><div id="load"><h1>වන්නි කැලේ සිරි</h1><div class="s">සූදානම් වෙනවා…</div><div class="bar"><i style="width:4%"></i></div></div>`;
    el('dlg').querySelector('.box')!.addEventListener('click', () => this.advance());
    el('dlg').querySelectorAll<HTMLElement>('.vb button').forEach((b) => (b.onclick = (e) => { e.stopPropagation(); const k = b.dataset.v; if (k === 're' && this.cur) this.onReplay(this.cur); if (k === 'log') this.onLog(); if (k === 'sk' && this.adv) { const a = this.adv; this.adv = null; this.onSkip(); a(); } b.blur(); }));
    el('modal').addEventListener('click', (e) => { if (e.target === el('modal')) this.close(); });
    addEventListener('keydown', (e) => { if (!this.talking || this.modal) return; if (this.pick) { const k = +e.key; if (k >= 1 && k <= this.n) this.choose_(k - 1); } else if (['KeyE', 'Space', 'Enter'].includes(e.code) && !e.repeat) { e.preventDefault(); this.advance(); } });
  }
  get talking() { return !!this.adv || !!this.pick; }
  /** ස්පර්ශයකින් තිරය ඇරුණු ගමන්ම එන click එක නොසලකයි */
  private early() { return performance.now() - this.at < 300; }
  private advance() { const a = this.adv; if (a && !this.early()) { this.adv = null; this.onClick(); a(); } }
  private choose_(i: number) { const p = this.pick; if (p && !this.early()) { this.pick = null; this.onClick(); p(i); } }
  /** සංවාද පොතට පමණක් */
  note(who: string, text: string, id?: string) { this.log.push({ who, text, id }); if (this.log.length > 80) this.log.shift(); }
  auto(tok: number) { if (tok === this.token && this.adv && !this.modal) { const a = this.adv; this.adv = null; a(); } }
  /** id තිබේ නම් හඬ පිටපතේ පෙළ එලෙසම පෙන්වයි */
  say(who: string, text0: string, id = '') { const d = el('dlg'), text = id ? text0 : this.adapt(text0); this.token++; this.cur = id; this.note(who, text, id || undefined); (d.querySelector('[data-v=re]') as HTMLElement).classList.toggle('off', !id); d.querySelector('.vb')!.classList.remove('hide'); if (d.classList.contains('hide')) this.at = performance.now(); d.classList.remove('hide'); d.querySelector('.who')!.textContent = who; d.querySelector('p')!.textContent = text; d.querySelector('.more')!.textContent = document.body.classList.contains('touch') ? 'තට්ටු කරන්න ▸' : 'E ▸'; d.querySelector('.ch')!.innerHTML = ''; return new Promise<void>((r) => (this.adv = r)); }
  choose(opts: string[]) { const c = el('dlg').querySelector('.ch') as HTMLElement; el('dlg').classList.remove('hide'); el('dlg').querySelector('.vb')!.classList.add('hide'); c.innerHTML = ''; this.n = opts.length; opts.forEach((o, i) => { const b = document.createElement('button'); b.textContent = `${i + 1}. ${o}`; b.onclick = () => this.choose_(i); c.append(b); }); return new Promise<number>((r) => (this.pick = r)); }
  endTalk() { el('dlg').classList.add('hide'); this.adv = null; this.pick = null; }
  toast(t0: string, kind: '' | 'good' | 'bad' = '', ms = 3200, raw = false) { const t = raw ? t0 : this.adapt(t0); const b = el('toasts'); if ([...b.children].some((c) => c.textContent === t)) return; const d = document.createElement('div'); d.className = `toast ${kind}`; d.textContent = t; b.append(d); while (b.children.length > 3) b.firstChild!.remove(); setTimeout(() => d.remove(), ms); }
  open(title: string, html: string, o: { nar?: boolean; tabs?: [string, string][]; tab?: string; onTab?: (t: string) => void; onClose?: () => void; noClose?: boolean } = {}) {
    if (!this.modal) this.back = document.activeElement as HTMLElement; const old = el('modal').querySelector('.body')?.scrollTop ?? 0, same = el('modal').querySelector('h2')?.textContent === title && this.modal; this.modal = true; this.closeCb = o.onClose ?? null; const m = el('modal'); if (m.classList.contains('hide')) { m.style.pointerEvents = 'none'; setTimeout(() => (m.style.pointerEvents = ''), 260); } m.classList.remove('hide', 'pv');
    m.innerHTML = `<section class="panel ${o.nar ? 'nar' : ''}" role="dialog" aria-modal="true" aria-label="${title}"><header><h2>${title}</h2>${o.noClose ? '' : '<button class="x" aria-label="වහන්න">✕</button>'}</header>${o.tabs ? `<div class="tabs">${o.tabs.map(([k, t]) => `<button data-t="${k}" class="${k === o.tab ? 'on' : ''}">${t}</button>`).join('')}</div>` : ''}<div class="body">${html}</div></section>`;
    m.querySelector('.x')?.addEventListener('click', () => { this.onClick(); this.close(); }); m.querySelectorAll<HTMLElement>('.tabs button').forEach((b) => (b.onclick = () => { this.onClick(); o.onTab?.(b.dataset.t!); })); if (same) m.querySelector('.body')!.scrollTop = old; else (m.querySelector('.x') as HTMLElement | null)?.focus({ preventScroll: true }); return m.querySelector('.body') as HTMLElement;
  }
  close() { if (!this.modal) return; this.modal = false; el('modal').classList.add('hide'); el('modal').innerHTML = ''; const c = this.closeCb; this.closeCb = null; this.back?.blur?.(); c?.(); }
  on(sel: string, f: (e: HTMLElement) => void) { el('modal').querySelectorAll<HTMLElement>(sel).forEach((b) => (b.onclick = () => { this.onClick(); f(b); })); }
  black(on: boolean, text = '') { const b = el('black'); if (text || !on) { if (text) b.textContent = text; } else b.textContent = ''; b.classList.toggle('on', on); }
  loadP(p: number, s: string) { (el('load').querySelector('i') as HTMLElement).style.width = `${p * 100}%`; el('load').querySelector('.s')!.textContent = s; }
}
export const bar = (v: number, c: string) => `<div class="bar" style="--c:${c}"><i style="width:${Math.max(0, Math.min(100, v))}%"></i></div>`;
