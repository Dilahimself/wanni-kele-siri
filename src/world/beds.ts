import * as THREE from 'three';
import type { Bed } from '../core/state';
import { growth, isReady } from '../systems/farm';
import { BEDS } from './layout';
import type { World } from './world';
import { Batch, ball, box, cyl } from './buildings';
import { mulberry } from '../core/rng';
import type { CropId } from '../data/crops';
const D = Math.PI / 180;
const leaf = (w: number, l: number) => { const g = new THREE.PlaneGeometry(w, l, 2, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / l + 0.5; p.setX(i, p.getX(i) * (1 - Math.abs(y - 0.42) * 1.35)); p.setZ(i, -Math.abs(p.getX(i)) * 0.35 - (y > 0.7 ? 0.04 : 0)); } g.translate(0, l / 2, 0); g.computeVertexNormals(); return g; };
/** වගා පාත්තිවල පෙනුම: පස, තෙතමනය, වල් පැළ, වර්ධන අදියර, ගෙඩි */
export class BedViews {
  private v: { g: THREE.Group; key: string }[] = []; constructor(private w: World) { BEDS.forEach(() => { const g = new THREE.Group(); w.scene.add(g); this.v.push({ g, key: '' }); }); }
  update(beds: Bed[]) { beds.forEach((b, i) => { const v = this.v[i]; if (!v) return; const key = [b.tilled, b.crop, Math.floor(growth(b) * 10), isReady(b), Math.floor(b.moisture / 18), Math.floor(b.weeds / 16), b.damage > 0.2].join(); if (key === v.key) return; v.key = key; v.g.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); v.g.clear(); v.g.add(this.make(b, BEDS[i])); }); }
  private make(b: Bed, [x, z]: [number, number]) {
    const y = this.w.H.at(x, z), B = new Batch().at(x, y, z), r = mulberry(b.id * 91), wet = b.moisture / 100, c = new THREE.Color(b.tilled ? '#8a5a38' : '#a5825c').lerp(new THREE.Color('#4a2d1a'), Math.min(1, wet * 1.05)), hx = '#' + c.getHexString();
    if (b.tilled) for (let i = 0; i < 4; i++) { const g = cyl(0.32, 0.4, 4.05, 9).rotateZ(90 * D).scale(1, 0.55, 1), p = g.attributes.position; for (let k = 0; k < p.count; k++) p.setY(k, p.getY(k) + (r() - 0.5) * 0.045); g.computeVertexNormals(); B.add('plain', g, hx, 0, 0.09, -1.27 + i * 0.85); } B.add('plain', box(4.15, 0.12, 3.4), hx, 0, 0.05);
    for (let i = 0; i < b.weeds / 4; i++) { const a = (r() - 0.5) * 3.8, q = (r() - 0.5) * 3.1; for (let k = 0; k < 3; k++) B.add('plain', leaf(0.05, 0.2 + r() * 0.2), r() < 0.5 ? '#9bb04a' : '#7d9a3c', a, 0.12, q, 0.5, k * 2.1 + r(), 0); }
    if (b.crop) for (let i = 0; i < 8; i++) this.plant(B, b.crop, Math.max(0.08, growth(b)), isReady(b), -1.5 + (i % 4), 0.22, i < 4 ? -0.85 : 0.85, r, b.damage > 0.2 || b.moisture < 14); return B.build({ ...this.w.built.mats });
  }
  private plant(B: Batch, c: CropId, g: number, ready: boolean, x: number, y: number, z: number, r: () => number, sick: boolean) {
    const G = sick ? ['#a8a045', '#b59a4a'] : ['#74c04a', '#93d65c', '#5cab42'], pk = () => G[Math.floor(r() * G.length)], fr = (geo: THREE.BufferGeometry, col: string, dx: number, dy: number, dz: number, rx = 0, rz = 0) => B.add('plain', geo, col, x + dx, y + dy, z + dz, rx, 0, rz);
    if (c === 'bean' || c === 'gourd') { const h = (c === 'gourd' ? 1.75 : 1.4) * g; for (const s of [-1, 1]) B.add('wood', cyl(0.018, 0.022, 1.9, 5), '#b98f55', x + s * 0.13, y + 0.8, z, 0, 0, s * 7 * D); if (c === 'gourd') { B.add('wood', cyl(0.018, 0.018, 1.1, 5), '#b98f55', x, y + 1.7, z, 0, 0, 90 * D); B.add('wood', cyl(0.018, 0.018, 1.7, 5), '#b98f55', x, y + 1.72, 0, 90 * D); } const n = Math.round(6 + g * 20); for (let i = 0; i < n; i++) { const t = i / n, a = i * 2.2; B.add('plain', leaf(0.17 + r() * 0.08, 0.2 + r() * 0.07), pk(), x + Math.cos(a) * 0.1, y + t * h, z + Math.sin(a) * 0.1, 0.7 + r() * 0.5, a, 0); } if (ready) for (let i = 0; i < (c === 'gourd' ? 2 : 6); i++) c === 'gourd' ? fr(cyl(0.035, 0.02, 0.85, 7), '#a9cf8a', (i - 0.5) * 0.5, 1.28, 0.12, 0, 0.08) : fr(new THREE.CapsuleGeometry(0.013, 0.17, 3, 5), '#8ccb52', Math.cos(i * 2) * 0.17, 0.5 + i * 0.13, Math.sin(i * 2) * 0.17, 0.2, 0.2); return; }
    const H = { okra: 1.15, brinjal: 0.75, chilli: 0.7 }[c as 'okra'] * (0.22 + g * 0.78), n = Math.round(4 + g * (c === 'okra' ? 9 : 17)), S = c === 'okra' ? 0.3 : c === 'brinjal' ? 0.27 : 0.15; B.add('plain', cyl(0.013, 0.026, H, 6), '#7f9a45', x, y + H / 2, z);
    for (let i = 0; i < n; i++) { const t = 0.25 + 0.75 * (i / n), a = i * 2.4 + r() * 0.4; B.add('plain', leaf(S * (0.6 + g * 0.6), S * (0.8 + g * 0.7)), pk(), x + Math.cos(a) * 0.05, y + H * t, z + Math.sin(a) * 0.05, 0.75 + r() * 0.55, a, 0); }
    if (g > 0.7 && !ready) for (let i = 0; i < 3; i++) fr(ball(0.026, 7, 5), c === 'brinjal' ? '#b48ad8' : c === 'okra' ? '#f6e27a' : '#fffbea', Math.cos(i * 2.1) * 0.13, H * (0.7 + i * 0.1), Math.sin(i * 2.1) * 0.13);
    if (ready) for (let i = 0; i < (c === 'chilli' ? 9 : 4); i++) { const a = i * 2.3, q = 0.15; if (c === 'okra') fr(new THREE.ConeGeometry(0.02, 0.18, 6), '#9ad25a', Math.cos(a) * 0.09, H * 0.6 + i * 0.12, Math.sin(a) * 0.09, 0.2, 0.2); if (c === 'brinjal') { fr(ball(0.055, 9, 7).scale(1, 1.6, 1), '#4a1f66', Math.cos(a) * q, H * 0.5 + (i % 2) * 0.12, Math.sin(a) * q); fr(ball(0.04, 7, 4).scale(1, 0.5, 1), '#6f9a3a', Math.cos(a) * q, H * 0.5 + (i % 2) * 0.12 + 0.08, Math.sin(a) * q); } if (c === 'chilli') fr(new THREE.ConeGeometry(0.014, 0.13, 6).rotateX(Math.PI), i % 3 ? '#58b03a' : '#d8301e', Math.cos(a) * q, H * 0.5 + (i % 4) * 0.08, Math.sin(a) * q); }
  }
}
