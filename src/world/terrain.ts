import * as THREE from 'three';
import { BEDS, FIELDS, GROUND, KAMATHA, START, HALF, HOME, HOUSES, PADS, ROCK, SHOP, TEMPLE } from './layout';
import { fbm, G, Height, N, noise, STEP } from './heightfield';
import { canvas, tex, texBlades, texDetail } from './tex';
import { U } from './env';
const ss = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
type C3 = [number, number, number];
const mix = (a: C3, b: C3, t: number): C3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const FIELD_COL: Record<string, string> = { gold: '#dda62f', green: '#7fae35', young: '#8fae48', flood: '#6f6a48', mud: '#7a5b3c', own: '#a98a62' };
export const forestness = (x: number, z: number) => Math.min(1, ss(300, 430, Math.max(Math.abs(x), Math.abs(z))) + ss(170, 70, Math.hypot(x - ROCK[0], z - ROCK[1])) + ss(250, 360, x) * ss(-160, -240, z));
/** භූමියේ වර්ණ සිතියම: පාර, ලියැදි, තණකොළ, වැව් පතුල. ක්‍රීඩා සිතියමටත් මේකම භාවිත වේ. */
export function paint(H: Height, size: number) {
  const cover = new Uint8Array(G * G * 4), img = new ImageData(G, G);
  for (let r = 0; r < G; r++) for (let c = 0; c < G; c++) {
    const x = c * STEP - HALF, z = r * STEP - HALF, k = r * G + c, n = fbm(x / 26, z / 26), n2 = noise(x / 5, z / 5);
    let col: C3 = mix([98, 146, 46], [140, 166, 60], ss(0.35, 0.68, n)); col = mix(col, [186, 146, 84], ss(0.6, 0.82, fbm(x / 44 + 31, z / 44)) * 0.55);
    let grass = 0.5 + n2 * 0.5; const f = forestness(x, z);
    col = mix(col, [92, 104, 44], f * 0.75); if (f > 0.5 && n2 > 0.55) col = mix(col, [140, 106, 62], 0.35);
    for (const [px, pz, pr] of PADS) { const d = Math.hypot(x - px, z - pz); if (d < pr) { const t = ss(pr, pr * 0.62, d + (n2 - 0.5) * 4); if (pr > 9.5 || d < 7) { col = mix(col, [196, 140, 88], t * 0.92); grass *= 1 - t; } } }
    const er = H.tankR[k]; if (er < 1.06 && H.h[k] < 11.4) { const t = ss(1.03, 0.97, er); col = mix(col, mix([150, 122, 82], [96, 88, 62], ss(0.96, 0.7, er)), t); grass *= er > 0.93 ? 0.35 : 0; }
    if (H.bund[k] > 0.05) { col = mix(col, [112, 146, 50], 0.8); grass = 0.9; }
    if (H.streamD[k] < 9) { const t = ss(4.5, 2.6, H.streamD[k]); col = mix(mix(col, [96, 140, 48], 0.6), [98, 84, 58], t); grass = t > 0.4 ? 0 : 1; }
    if (H.canalD[k] < 5) { const t = ss(1.9, 1, H.canalD[k]); col = mix(mix(col, [104, 148, 50], 0.6), [104, 88, 60], t); grass = t > 0.3 ? 0 : 0.95; }
    if (H.roadD[k] < 1) grass *= ss(-0.2, 0.9, H.roadD[k]); for (const [bx, bz] of BEDS) if (Math.abs(x - bx) < 3.2 && Math.abs(z - bz) < 3) grass = 0;
    let rice = 0; const fi = H.fieldIx[k]; if (fi >= 0) { const F = FIELDS[fi], inside = Math.abs(H.h[k] - F.y) < 0.12; grass = inside ? 0 : 0.7; col = inside ? col : [112, 150, 52]; if (inside) rice = F.kind === 'gold' ? 0.82 : F.kind === 'green' ? 0.72 : F.kind === 'young' ? 0.42 : 0; }
    if (Math.abs(x) > 590 || Math.abs(z) > 590) grass = 0;
    const o = k * 4, j = 0.93 + n2 * 0.14; img.data[o] = col[0] * j; img.data[o + 1] = col[1] * j; img.data[o + 2] = col[2] * j; img.data[o + 3] = 255; cover[o] = grass * 255; cover[o + 1] = rice * 255; cover[o + 3] = 255;
  }
  const small = canvas(G, G, (g) => g.putImageData(img, 0, 0));
  const S = size / (2 * HALF), X = (v: number) => (v + HALF) * S;
  const big = canvas(size, size, (g, r) => {
    g.imageSmoothingQuality = 'high'; g.drawImage(small, 0.5, 0.5, N, N, 0, 0, size, size); g.lineJoin = g.lineCap = 'round';
    for (const F of FIELDS) {
      const p = new Path2D(); F.poly.forEach(([x, z], i) => { const nx = F.cx + (x - F.cx) * 0.955, nz = F.cz + (z - F.cz) * 0.955; if (i) p.lineTo(X(nx), X(nz)); else p.moveTo(X(nx), X(nz)); }); p.closePath();
      g.fillStyle = FIELD_COL[F.kind]; g.fill(p); g.save(); g.clip(p);
      for (let i = 0; i < 260; i++) { const x = F.cx + (r() - 0.5) * 40, z = F.cz + (r() - 0.5) * 40; g.strokeStyle = F.kind === 'own' ? `rgba(80,52,28,${r() * 0.4})` : r() < 0.5 ? `rgba(40,60,10,${r() * 0.25})` : `rgba(255,240,150,${r() * 0.22})`; g.lineWidth = S * (0.12 + r() * 0.2); g.beginPath(); g.moveTo(X(x), X(z)); g.lineTo(X(x + (F.kind === 'own' ? (r() - 0.5) * 3 : 2.4)), X(z + (F.kind === 'own' ? (r() - 0.5) * 3 : 0.3))); g.stroke(); } g.restore();
    }
    // ගුරු පාරවල්
    const stroke = (l: { pts: [number, number][] }, w: number, c: string) => { g.strokeStyle = c; g.lineWidth = w * S; g.beginPath(); l.pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), X(z)) : g.moveTo(X(x), X(z)))); g.stroke(); };
    const W = [5.6, 3.2, 4.4, 5, 4, 2.2, 2.6, 2.6, 6.6];
    H.roads.forEach((l, i) => { stroke(l, W[i] + 1.7, 'rgba(150,104,58,.4)'); }); H.roads.forEach((l, i) => stroke(l, W[i] + 0.5, 'rgba(176,102,58,.8)')); H.roads.forEach((l, i) => stroke(l, W[i] - 0.3, '#c27a4a'));
    const j = g.createRadialGradient(X(1), X(-4), 0, X(1), X(-4), 17 * S); j.addColorStop(0, '#c98554'); j.addColorStop(0.75, '#c27a4a'); j.addColorStop(1, 'rgba(194,122,74,0)'); g.fillStyle = j; g.beginPath(); g.arc(X(1), X(-4), 17 * S, 0, 7); g.fill();
    H.roads.forEach((l, i) => { for (const s of [-1, 1]) { g.strokeStyle = 'rgba(120,62,34,.34)'; g.lineWidth = 0.34 * S; g.beginPath(); l.pts.forEach(([x, z], k) => { const q = l.pts[Math.min(k + 1, l.pts.length - 1)], p = l.pts[Math.max(0, k - 1)], a = Math.atan2(q[1] - p[1], q[0] - p[0]), o = s * Math.min(0.85, W[i] * 0.2); const xx = X(x - Math.sin(a) * o), zz = X(z + Math.cos(a) * o); if (k) g.lineTo(xx, zz); else g.moveTo(xx, zz); }); g.stroke(); } l.pts.forEach(([x, z]) => { for (let q = 0; q < 5; q++) { g.fillStyle = r() < 0.5 ? 'rgba(232,170,118,.3)' : 'rgba(110,58,32,.24)'; g.beginPath(); g.ellipse(X(x + (r() - 0.5) * W[i] * 0.9), X(z + (r() - 0.5) * W[i] * 0.9), (0.15 + r() * 0.7) * S, (0.1 + r() * 0.4) * S, r() * 3, 0, 7); g.fill(); } }); });
    // ධාවන වටයේ තාර, මැද ඉරි, කහ ආරම්භක කොටුව
    { const t = H.roads[8]; stroke(t, 6.3, '#6a625a'); stroke(t, 5.7, '#54504c'); g.setLineDash([3 * S, 4 * S]); stroke(t, 0.18, '#e8dfc4'); g.setLineDash([]); g.strokeStyle = '#ffce2a'; g.lineWidth = 0.35 * S; g.strokeRect(X(START[0] - 2.6), X(START[1] - 5), 5.2 * S, 10 * S); for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#fff' : '#222'; g.fillRect(X(START[0] - 2.7 + i * 0.45), X(START[1] + 5.2), 0.45 * S, 0.8 * S); } }
    { g.fillStyle = '#7fae4a'; g.beginPath(); g.arc(X(GROUND[0]), X(GROUND[1]), 12 * S, 0, 7); g.fill(); g.fillStyle = '#c9a26a'; g.save(); g.translate(X(GROUND[0]), X(GROUND[1])); g.rotate(0.25); g.fillRect(-1.3 * S, -8 * S, 2.6 * S, 16 * S); g.restore(); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 0.16 * S; g.beginPath(); g.arc(X(GROUND[0]), X(GROUND[1]), 11.6 * S, 0, 7); g.stroke(); g.fillStyle = '#c59a66'; g.beginPath(); g.arc(X(KAMATHA[0]), X(KAMATHA[1]), 7.5 * S, 0, 7); g.fill(); }
    void HOME; void SHOP; void HOUSES; void TEMPLE;
  }, 3);
  return { big, cover };
}
export class Terrain {
  group = new THREE.Group(); map: THREE.Texture; canvas: HTMLCanvasElement; chunks: { hi: THREE.Mesh; lo: THREE.Mesh; x: number; z: number; detail: boolean }[] = []; grass: THREE.Mesh; private uC = { value: new THREE.Vector2() };
  constructor(public H: Height, q: { map: number; grass: number; range: number }) {
    const { big, cover } = paint(H, q.map); this.canvas = big; const map = (this.map = tex(big, false)); map.anisotropy = 8; map.flipY = false;
    const det = texDetail(); det.wrapS = det.wrapT = THREE.RepeatWrapping;
    const mat = new THREE.MeshLambertMaterial({ map });
    mat.onBeforeCompile = (s) => { s.uniforms.uDet = { value: det }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position.xz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vW;uniform sampler2D uDet;').replace('#include <map_fragment>', '#include <map_fragment>\nfloat dd=texture2D(uDet,vW*.42).r*.5+texture2D(uDet,vW*.071).r*.5+texture2D(uDet,vW*1.9).r*.35-.175;diffuseColor.rgb*=.62+dd*.92;'); };
    const mk = (cx: number, cz: number, st: number) => {
      const n = 40 / st, V = n + 1, pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = []; const h = (c: number, r: number) => H.h[Math.max(0, Math.min(N, r)) * G + Math.max(0, Math.min(N, c))];
      const push = (c: number, r: number, dy: number) => { const x = c * STEP - HALF, z = r * STEP - HALF; pos.push(x, h(c, r) + dy, z); const nx = h(c - 1, r) - h(c + 1, r), nz = h(c, r - 1) - h(c, r + 1), l = Math.hypot(nx, 2 * STEP, nz); nor.push(nx / l, (2 * STEP) / l, nz / l); uv.push((x + HALF) / (2 * HALF), (z + HALF) / (2 * HALF)); };
      for (let r = 0; r <= n; r++) for (let c = 0; c <= n; c++) push(cx * 40 + c * st, cz * 40 + r * st, 0);
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { const a = r * V + c; idx.push(a, a + V, a + 1, a + 1, a + V, a + V + 1); }
      const edge: [number, number][] = []; for (let i = 0; i <= n; i++) edge.push([i, 0]); for (let i = 1; i <= n; i++) edge.push([n, i]); for (let i = n - 1; i >= 0; i--) edge.push([i, n]); for (let i = n - 1; i >= 0; i--) edge.push([0, i]);
      const b0 = pos.length / 3; edge.forEach(([c, r]) => push(cx * 40 + c * st, cz * 40 + r * st, -1.6)); for (let i = 0; i < edge.length - 1; i++) { const a = edge[i][1] * V + edge[i][0], b = edge[i + 1][1] * V + edge[i + 1][0]; idx.push(a, b, b0 + i, b, b0 + i + 1, b0 + i); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; return m;
    };
    for (let cz = 0; cz < 20; cz++) for (let cx = 0; cx < 20; cx++) {
      const x = cx * 60 - HALF + 30, z = cz * 60 - HALF + 30; let detail = false; for (let r = 0; r <= 40 && !detail; r += 3) for (let c = 0; c <= 40; c += 3) { const k = (cz * 40 + r) * G + cx * 40 + c; if (H.roadD[k] < 4 || H.streamD[k] < 9 || H.canalD[k] < 6 || H.fieldIx[k] >= 0 || H.bund[k] > 0.02) { detail = true; break; } }
      const lo = mk(cx, cz, 4), hi = detail ? mk(cx, cz, 1) : lo; this.group.add(lo); if (detail) this.group.add(hi); this.chunks.push({ hi, lo, x, z, detail });
    }
    // ලෝක මායිමෙන් පිටත තලය
    const far = new THREE.Mesh(new THREE.RingGeometry(1, 1, 4), mat); void far; const outer = new THREE.Mesh(new THREE.RingGeometry(560, 1500, 48, 1).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#5d7a35' })); outer.position.y = 4.5; this.group.add(outer);
    this.grass = this.makeGrass(cover, q.grass, q.range);
  }
  private makeGrass(cover: Uint8Array, count: number, R: number) {
    const hf = new Uint16Array(G * G); for (let i = 0; i < hf.length; i++) hf[i] = THREE.DataUtils.toHalfFloat(this.H.h[i]); const ht = new THREE.DataTexture(hf, G, G, THREE.RedFormat, THREE.HalfFloatType); ht.minFilter = ht.magFilter = THREE.LinearFilter; ht.needsUpdate = true;
    const ct = new THREE.DataTexture(cover, G, G); ct.minFilter = ct.magFilter = THREE.LinearFilter; ct.needsUpdate = true;
    const g = new THREE.InstancedBufferGeometry(), P: number[] = [], UVs: number[] = [], I: number[] = []; [0, 1.57].forEach((a, k) => { const c = Math.cos(a) * 0.5, s = Math.sin(a) * 0.5; P.push(-c, 0, -s, c, 0, s, c, 1, s, -c, 1, -s); UVs.push(0, 0, 1, 0, 1, 1, 0, 1); I.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3); });
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UVs, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(8).fill([0, 1, 0]).flat(), 3)); g.setIndex(I);
    const o = new Float32Array(count * 3); for (let i = 0; i < count; i++) { o[i * 3] = Math.random(); o[i * 3 + 1] = Math.random(); o[i * 3 + 2] = Math.random(); } g.setAttribute('off', new THREE.InstancedBufferAttribute(o, 3)); g.instanceCount = count;
    const m = new THREE.MeshLambertMaterial({ map: texBlades(), alphaTest: 0.35, side: THREE.DoubleSide });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uH: { value: ht }, uCov: { value: ct }, uCol: { value: this.map }, uC: this.uC, uTime: U.uTime, uWind: U.uWind });
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec3 off;uniform sampler2D uH,uCov,uCol;uniform vec2 uC;uniform float uTime,uWind;varying vec3 vT;varying float vY;`).replace('#include <begin_vertex>', `
float R=${R.toFixed(1)};vec2 w=mod(off.xy*2.*R-uC,2.*R)-R+uC;vec2 guv=((w+600.)/1.5+.5)/801.;vec4 cv=texture2D(uCov,guv);float gy=texture2D(uH,guv).r;
float rice=step(.2,cv.g);float hh=mix(.4*step(off.z*.92+.08,cv.r)*(.5+off.z*.8),cv.g*(.95+.25*off.z),rice);float fd=1.-smoothstep(R*.72,R*.98,length(w-uC));hh*=fd;
float an=off.z*43.;mat2 ro=mat2(cos(an),-sin(an),sin(an),cos(an));vec2 xz=ro*position.xz*mix(.75,.8,rice)*step(.03,hh);float sw=sin(uTime*1.7+w.x*.22+w.y*.13)*.5+sin(uTime*3.1+w.x*.9)*.16;xz+=vec2(1.,.35)*sw*.16*uWind*uv.y*uv.y*hh*1.4;
vec3 transformed=vec3(w.x+xz.x,gy+position.y*hh-.03,w.y+xz.y);vT=texture2D(uCol,(w+600.)/1200.).rgb;vT=mix(vT,vT*vec3(1.02,1.12,.86),1.-rice);vY=uv.y;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vT;varying float vY;').replace('#include <map_fragment>', 'vec4 tx=texture2D(map,vMapUv);diffuseColor=vec4(vT*mix(1.,tx.r*1.1,.6)*mix(.92,1.75,vY),tx.a);').replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;');
    };
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.receiveShadow = true; return mesh;
  }
  update(cam: THREE.Vector3, focus: THREE.Vector3, near: number) { this.uC.value.set(focus.x, focus.z); for (const c of this.chunks) { if (!c.detail) continue; const d = Math.max(Math.abs(cam.x - c.x), Math.abs(cam.z - c.z)) < near; c.hi.visible = d; c.lo.visible = !d; } }
}
