import type { Sound } from './audio';
import { fileOf, hasVoice, LINES, mouthAt, type Mouth, type PV } from '../data/voice';
/** පටිගත කළ දෙබස්. ගොනුවක් නැතත් පෙළෙන් ඉදිරියට යයි. */
export class Voice {
  private cache = new Map<string, Promise<AudioBuffer | null>>(); private src: AudioBufferSourceNode | null = null; private an: AnalyserNode | null = null; private buf = new Float32Array(512); private t0 = 0; private n = 0; private open = 0;
  now: { id: string; pv: PV } | null = null; pv: PV = 'p1'; failed = 0;
  constructor(private s: Sound, private base = `${import.meta.env.BASE_URL}audio/si/`) {}
  private get(f: string) {
    let p = this.cache.get(f);
    if (!p) { p = fetch(`${this.base}${f}.mp3`).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); }).then((b) => this.s.ctx!.decodeAudioData(b)).catch(() => { this.failed++; this.cache.delete(f); return null; }); this.cache.set(f, p); while (this.cache.size > 24) this.cache.delete(this.cache.keys().next().value!); }
    return p;
  }
  /** ඊළඟ දර්ශනයේ හඬ පමණක් කලින් ගෙන්වයි */
  preload(ids: string[]) { if (this.s.ctx && this.s.vols.voice > 0) for (const id of ids) if (hasVoice(id, this.pv)) void this.get(fileOf(id, this.pv)); }
  /** හඬ අවසන් වූ විට ඉටු වේ. true = සැබැවින්ම වාදනය විය. */
  async play(id: string, delay = 0.25): Promise<boolean> {
    this.stop(); const l = LINES[id], c = this.s.ctx; if (!l || !c || !hasVoice(id, this.pv) || this.s.vols.voice <= 0) return false; const n = ++this.n, pv = this.pv, b = await this.get(fileOf(id, pv)); if (!b || n !== this.n || c.state !== 'running') return false;
    const src = c.createBufferSource(), an = c.createAnalyser(); an.fftSize = 512; src.buffer = b; src.connect(an).connect(this.s.bus.voice); this.src = src; this.an = an; this.t0 = c.currentTime + delay; this.now = { id, pv }; this.s.duck(true); src.start(this.t0);
    return new Promise((r) => { src.onended = () => { if (this.src === src) { this.src = this.an = null; this.now = null; this.s.duck(false); } r(true); }; });
  }
  stop() { this.n++; const s = this.src; if (s) { this.src = this.an = null; this.now = null; this.s.duck(false); try { s.stop(); } catch { /* දැනටම නැවතුණා */ } } }
  /** රාමුවකට වරක්: කට ඇරෙන තරම (හඬේ සැර අනුව) සහ හැඩය (වචනය අනුව) */
  mouth(dt: number): { open: number; shape: Mouth } {
    let v = 0, shape: Mouth = 'm'; if (this.an && this.now) { this.an.getFloatTimeDomainData(this.buf); let q = 0; for (const x of this.buf) q += x * x; v = Math.min(1, Math.sqrt(q / this.buf.length) * 7); const l = LINES[this.now.id], t = this.s.ctx!.currentTime - this.t0; if (t > 0) shape = mouthAt(l, l.v === 'p' ? this.now.pv : l.v, t); if (v < 0.06) v = 0; if (shape === 'm') v *= 0.15; }
    this.open += (v - this.open) * Math.min(1, dt * 22); return { open: this.open, shape };
  }
}
