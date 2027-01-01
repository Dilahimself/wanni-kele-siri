import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { HOP, KITE, MARKET, GROUND, JLOT, KAMATHA, MILL, SLOT, BANYAN, BEDS, HOME, HOTEL, HOUSES, MADUWA, PILLAR, REED_CLUE, ROCK_CLUE, TAMARIND, TREE_CLUE, PELA, ROCK, SHOP, TANK, TEMPLE, WELL, type P } from './layout';
import { fbm, Height, noise } from './heightfield';
import { forestness } from './terrain';
import { mulberry } from '../core/rng';
import { texBanana, texFrond, texLeaves, texWood } from './tex';
import type { Colliders } from './colliders';
import { U } from './env';
const BG = THREE.BufferGeometry; type Rand = () => number;
import { STOPS, TREASURES } from '../systems/treasure';
/** නිධන් පෙට්ටි සහ බස් නැවතුම් වැහෙන්න ගස් නෑ */
const CLEAR = [...TREASURES, ...STOPS].map((t) => t.at);
export function paintGeo(g: THREE.BufferGeometry, f: (x: number, y: number, z: number) => THREE.Color) { const p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const k = f(p.getX(i), p.getY(i), p.getZ(i)); c.set([k.r, k.g, k.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; }
const C = new THREE.Color();
function tube(pts: THREE.Vector3[], rad: (t: number) => number, seg: number, sides: number, col: string) {
  const cv = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(cv, seg, 1, sides, false), p = g.attributes.position, uv = g.attributes.uv, c = new THREE.Vector3(), v = new THREE.Vector3(); const L = cv.getLength();
  for (let i = 0; i < p.count; i++) { const t = Math.floor(i / (sides + 1)) / seg; cv.getPointAt(t, c); v.fromBufferAttribute(p, i).sub(c).multiplyScalar(rad(t)).add(c); p.setXYZ(i, v.x, v.y, v.z); uv.setXY(i, uv.getY(i) * 2, uv.getX(i) * L * 0.5); }
  return paintGeo(g, () => C.set(col));
}
/** කොළ පත් — ගෝලාකාර අභිලම්බ සමඟ මෘදු ආලෝකයක් */
function cards(blobs: { x: number; y: number; z: number; r: number }[], per: number, size: number, r: Rand, squash = 0.8) {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], col: number[] = [], idx: number[] = [], n = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), t = new THREE.Vector3(); let lo = 1e9, hi = -1e9; blobs.forEach((q) => { lo = Math.min(lo, q.y - q.r); hi = Math.max(hi, q.y + q.r); });
  for (const q of blobs) for (let i = 0; i < per; i++) {
    const y = 1 - (2 * (i + 0.5)) / per, th = i * 2.39996 + r() * 0.5, s = Math.sqrt(1 - y * y); n.set(Math.cos(th) * s, y, Math.sin(th) * s); const px = q.x + n.x * q.r, py = q.y + n.y * q.r * squash, pz = q.z + n.z * q.r;
    t.set(r() - 0.5, r() - 0.5, r() - 0.5).normalize(); const f = n.clone().lerp(t, 0.55).normalize(); a.crossVectors(f, t.set(r() - 0.5, 1, r() - 0.5)).normalize(); b.crossVectors(f, a).normalize(); const S = size * (0.8 + r() * 0.45), k = pos.length / 3, sh = 0.5 + 0.55 * ((py - lo) / (hi - lo)) + (r() - 0.5) * 0.14; n.y += 0.5; n.normalize();
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(px + (a.x * u + b.x * v) * S * 0.5, py + (a.y * u + b.y * v) * S * 0.5, pz + (a.z * u + b.z * v) * S * 0.5); nor.push(n.x, n.y, n.z); uv.push((u + 1) / 2, (v + 1) / 2); col.push(sh, sh, sh * 0.94); } idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  const g = new BG(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
}
function fronds(n: number, len: number, w: number, y: number, r: Rand, droop: number, up: number, ox = 0, oz = 0) {
  const gs: THREE.BufferGeometry[] = []; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 * (n > 9 ? 2 : 1) + r() * 0.5, e = up * (i > n / 2 ? 0.55 : 1) + r() * 0.25, L = len * (0.85 + r() * 0.25), pos: number[] = [], nor: number[] = [], uv: number[] = [], col: number[] = [], idx: number[] = [], S = 6;
    for (let k = 0; k <= S; k++) { const t = k / S, x = L * t * Math.cos(e * (1 - t * 0.5)), yy = L * t * Math.sin(e) - droop * t * t * L; for (const s of [-1, 0, 1]) { const zz = s * w * 0.5, yv = yy - Math.abs(s) * w * 0.13; pos.push(ox + x * Math.cos(a) - zz * Math.sin(a), y + yv, oz + x * Math.sin(a) + zz * Math.cos(a)); nor.push(Math.cos(a) * 0.3 - Math.sin(a) * s * 0.35, 0.9, Math.sin(a) * 0.3 + Math.cos(a) * s * 0.35); uv.push(0.5 + s * 0.5, t); const c = 0.72 + 0.4 * t; col.push(c, c, c * 0.92); } if (k) { const b = k * 3; for (const q of [0, 1]) idx.push(b - 3 + q, b - 2 + q, b + q, b - 2 + q, b + 1 + q, b + q); } }
    const g = new BG(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); gs.push(g); }
  return mergeGeometries(gs)!;
}
const V3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const leafMat = (map: THREE.Texture, sway = 1) => { const m = new THREE.MeshLambertMaterial({ map, alphaTest: 0.42, side: THREE.DoubleSide, vertexColors: true }); m.onBeforeCompile = (s) => { s.uniforms.uTime = U.uTime; s.uniforms.uWind = U.uWind; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime,uWind;').replace('#include <begin_vertex>', `#include <begin_vertex>\nfloat ph=0.;\n#ifdef USE_INSTANCING\nph=instanceMatrix[3].x*.31+instanceMatrix[3].z*.17;\n#endif\nfloat q=uv.y*.4+position.y*.08;transformed.x+=sin(uTime*1.3+ph+position.y*.6)*.06*uWind*q*${sway.toFixed(2)};transformed.z+=cos(uTime*1.05+ph+position.x)*.045*uWind*q*${sway.toFixed(2)};transformed.y+=sin(uTime*2.3+ph+position.x*2.)*.02*uWind;`); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'); }; return m; };
interface Kind { hi: THREE.BufferGeometry; lo: THREE.BufferGeometry; leaf: THREE.Material; r: number; h: number }
const two = (a: THREE.BufferGeometry, b: THREE.BufferGeometry) => mergeGeometries([a.index ? a : a, b], true)!;
export type TreeName = 'broad' | 'tall' | 'small' | 'palm' | 'palmyra' | 'banana' | 'shrub' | 'golden' | 'frang' | 'hibis';
export class Vegetation {
  group = new THREE.Group(); bark: THREE.Material; kinds: Record<TreeName, Kind>; private cells: { x: number; z: number; hi: THREE.InstancedMesh; lo: THREE.InstancedMesh }[] = [];
  constructor(H: Height, col: Colliders, density: number) {
    this.bark = new THREE.MeshLambertMaterial({ map: texWood(), vertexColors: true }); const r = mulberry(42);
    const green = leafMat(texLeaves(5, [92, 46, 40])), dark = leafMat(texLeaves(6, [104, 40, 33])), lime = leafMat(texLeaves(8, [80, 50, 42])), frond = leafMat(texFrond(), 2), ban = leafMat(texBanana(), 1.6), gold = leafMat(texLeaves(12, [74, 46, 40], '#ffc91c')), white = leafMat(texLeaves(13, [98, 40, 38], '#fffaf0')), red = leafMat(texLeaves(14, [104, 46, 32], '#f0305a'));
    const trunk = (h: number, w: number, c = '#8a6a4c') => { const g = [tube([V3(0, -0.4, 0), V3(0.1, h * 0.5, 0.05), V3(-0.05, h, 0)], (t) => w * (1.35 - t * 0.75) + (t < 0.12 ? w * 0.5 * (1 - t / 0.12) : 0), 5, 7, c)]; for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.4; g.push(tube([V3(0, h * 0.72, 0), V3(Math.cos(a) * h * 0.2, h * 0.95, Math.sin(a) * h * 0.2), V3(Math.cos(a) * h * 0.42, h * 1.16, Math.sin(a) * h * 0.42)], (t) => w * 0.55 * (1 - t * 0.6), 3, 5, c)); } return mergeGeometries(g)!; };
    const blob = (n: number, R: number, y: number, rr: number) => [{ x: 0, y: y + R * 0.35, z: 0, r: rr * 1.1 }, ...Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.283 + r() * 0.5; return { x: Math.cos(a) * R, y: y + (r() - 0.5) * R * 0.5, z: Math.sin(a) * R, r: rr * (0.85 + r() * 0.3) }; })];
    const loT = (h: number, w: number, c = '#7d6046') => paintGeo(new THREE.CylinderGeometry(w * 0.7, w, h, 4, 1, true).translate(0, h / 2 - 0.2, 0), () => C.set(c)); const loC = (y: number, R: number, n = 7) => cards([{ x: 0, y, z: 0, r: R * 0.55 }], n, R * 1.55, r, 0.7);
    const palmTop = V3(1.1, 8.6, 0.3), palmT = tube([V3(0, -0.4, 0), V3(0.15, 2.6, 0), V3(0.55, 6, 0.1), palmTop], (t) => 0.2 - t * 0.08 + (t < 0.08 ? 0.14 * (1 - t / 0.08) : 0), 10, 7, '#a08a6c'); const nuts = Array.from({ length: 6 }, (_, i) => paintGeo(new THREE.SphereGeometry(0.17, 7, 5).translate(1.1 + Math.cos(i) * 0.3, 8.3 - (i % 2) * 0.16, 0.3 + Math.sin(i) * 0.3), () => C.set(i % 2 ? '#c98a2a' : '#87963a')));
    const hangs = (g: THREE.BufferGeometry[]) => mergeGeometries(g.map((x) => { x.deleteAttribute('uv1'); return x; }))!;
    this.kinds = {
      broad: { hi: two(trunk(3.4, 0.28), cards(blob(5, 1.9, 5, 1.55), 15, 1.9, r)), lo: two(loT(4, 0.3), loC(5.4, 3.2)), leaf: green, r: 0.4, h: 4 },
      tall: { hi: two(trunk(5.6, 0.32, '#7b6552'), cards(blob(6, 2.5, 7.6, 1.9), 16, 2.3, r)), lo: two(loT(6, 0.34), loC(8, 4.2)), leaf: dark, r: 0.45, h: 5 },
      small: { hi: two(trunk(1.5, 0.15), cards(blob(4, 0.95, 2.4, 0.9), 12, 1.25, r)), lo: two(loT(1.8, 0.16), loC(2.5, 1.8)), leaf: lime, r: 0.22, h: 2 },
      palm: { hi: two(hangs([palmT, ...nuts]), fronds(17, 3.9, 1.5, 8.6, r, 0.62, 0.75, 1.1, 0.3)), lo: two(tube([V3(0, -0.4, 0), V3(0.4, 5, 0), palmTop], () => 0.16, 3, 4, '#a08a6c'), fronds(8, 3.9, 1.7, 8.6, r, 0.62, 0.7, 1.1, 0.3)), leaf: frond, r: 0.24, h: 7 },
      palmyra: { hi: two(tube([V3(0, -0.4, 0), V3(0, 6, 0), V3(0.1, 12, 0)], (t) => 0.27 - t * 0.07, 6, 7, '#6d6258'), fronds(20, 2, 1.5, 12, r, 0.3, 1.1)), lo: two(loT(12, 0.24), fronds(9, 2.1, 1.7, 12, r, 0.3, 0.9)), leaf: frond, r: 0.3, h: 8 },
      banana: { hi: two(tube([V3(0, -0.2, 0), V3(0, 1, 0), V3(0.05, 1.9, 0)], (t) => 0.16 - t * 0.06, 3, 6, '#9aa553'), fronds(9, 2.2, 0.78, 1.85, r, 0.45, 1.15)), lo: two(loT(1.9, 0.14, '#9aa553'), fronds(5, 2.2, 0.8, 1.85, r, 0.45, 1.1)), leaf: ban, r: 0.2, h: 2 },
      shrub: { hi: two(loT(0.4, 0.06), cards(blob(3, 0.45, 0.5, 0.5), 9, 0.85, r)), lo: two(loT(0.4, 0.06), loC(0.55, 0.9, 5)), leaf: green, r: 0, h: 0 },
      golden: { hi: two(trunk(3.4, 0.28), cards(blob(6, 2.1, 5.2, 1.7), 17, 1.9, r)), lo: two(loT(4, 0.3), loC(5.6, 3.6, 10)), leaf: gold, r: 0.4, h: 4 },
      frang: { hi: two(trunk(1.7, 0.2, '#a39684'), cards(blob(5, 1.4, 2.8, 1.05), 14, 1.4, r)), lo: two(loT(2, 0.2), loC(3, 2.4, 9)), leaf: white, r: 0.3, h: 3 },
      hibis: { hi: two(loT(0.8, 0.07), cards(blob(4, 0.75, 0.95, 0.75), 13, 1.0, r)), lo: two(loT(0.8, 0.07), loC(1, 1.4, 7)), leaf: red, r: 0.5, h: 1.6 },
    };
    const list: Record<string, { x: number; z: number; s: number; a: number }[]> = {}; const near = (x: number, z: number, p: P, d: number) => Math.hypot(x - p[0], z - p[1]) < d;
    const ok = (x: number, z: number, m: number) => !H.blocked(x, z, m) && !near(x, z, HOME, 15) && !near(x, z, SHOP, 11) && !near(x, z, BANYAN, 14) && !near(x, z, TEMPLE, 27) && !near(x, z, PELA, 6) && !near(x, z, HOTEL, 9) && !near(x, z, JLOT, 14) && !near(x, z, SLOT, 15) && !near(x, z, GROUND, 15) && !CLEAR.some((p) => near(x, z, p, 3.6)) && !near(x, z, MARKET, 12) && !near(x, z, KITE, 11) && !near(x, z, HOP, 6) && !near(x, z, KAMATHA, 10) && !near(x, z, MILL, 9) && !near(x, z, MADUWA, 8) && !near(x, z, PILLAR, 7) && ![REED_CLUE, ROCK_CLUE, TREE_CLUE, TAMARIND].some((q) => near(x, z, q, 5)) && !near(x, z, ROCK, 48) && !near(x, z, WELL, 4) && !near(x, z, [1, -4], 17) && !HOUSES.some((h) => near(x, z, [h.x, h.z], 8)) && !BEDS.some((b) => near(x, z, b, 6));
    const put = (k: TreeName, x: number, z: number, s = 1) => { (list[k] ??= []).push({ x, z, s: s * (0.85 + r() * 0.35), a: r() * 6.28 }); const K = this.kinds[k]; if (K.r) { const y = H.at(x, z); col.circ(x, z, K.r * s, y - 1, y + K.h * s); } };
    const tryPut = (k: TreeName, x: number, z: number, s = 1, m = 2) => { if (ok(x, z, m)) put(k, x, z, s); };
    // කැලය සහ ගෙවතු
    for (let gx = -590; gx < 590; gx += 8.5) for (let gz = -590; gz < 590; gz += 8.5) {
      const x = gx + r() * 8, z = gz + r() * 8, f = forestness(x, z), v = fbm(x / 38 + 50, z / 38), d = Math.max(Math.abs(x), Math.abs(z)); let p = f > 0.4 ? (d < 470 ? 0.9 : 0.36) * f : v > 0.5 ? 0.62 : 0.1; p *= density; if (r() > p) { if (r() < 0.05 * density && d < 470) tryPut('shrub', x, z, 1 + r(), 1.4); continue; }
      const q = r(); if (f > 0.4) tryPut(q < 0.46 ? 'broad' : q < 0.72 ? 'tall' : q < 0.9 ? 'small' : q < 0.95 ? 'palmyra' : 'shrub', x, z, 1.35 + r() * 0.5); else tryPut(q < 0.32 ? 'palm' : q < 0.55 ? 'broad' : q < 0.8 ? 'small' : q < 0.88 ? 'banana' : 'shrub', x, z, 1.12);
    }
    for (const h of HOUSES) for (let i = 0; i < 15; i++) { const a = r() * 6.28, d = 8.5 + r() * 9; tryPut(i < 5 ? 'palm' : i < 9 ? 'banana' : i < 11 ? 'small' : i < 13 ? 'shrub' : 'hibis', h.x + Math.cos(a) * d, h.z + Math.sin(a) * d, 1, 1.6); }
    // ගෙදර වත්ත
    ([['palm', -127, 93], ['palm', -122, 84], ['palm', -98, 82], ['palm', -131, 108], ['palm', -80, 98], ['banana', -101.5, 92.5], ['banana', -99.5, 90], ['banana', -104, 89.5], ['banana', -121, 91], ['banana', -123.5, 95], ['hibis', -118.6, 113.4], ['hibis', -120.4, 114.8], ['hibis', -119, 116.4], ['hibis', -83, 112], ['broad', -90, 86], ['small', -82, 104], ['frang', -132, 120]] as [TreeName, number, number][]).forEach(([k, x, z]) => put(k, x, z));
    ([['golden', 246, -120], ['golden', 252, -133], ['frang', 247, -96], ['frang', 292, -88], ['frang', 250, -82], ['tall', 300, -128], ['tall', 292, -140]] as [TreeName, number, number][]).forEach(([k, x, z]) => put(k, x, z, 1.15));
    for (let i = 0; i < 26; i++) { const t = r() * 6.28; tryPut('palm', TANK.x + Math.cos(t) * TANK.rx * 1.3, TANK.z + Math.sin(t) * TANK.rz * 1.36); }
    const CELL = 120, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), up = V3(0, 1, 0);
    for (const k of Object.keys(list) as TreeName[]) { const by = new Map<string, typeof list[string]>(); for (const t of list[k]) { const id = `${Math.floor(t.x / CELL)}|${Math.floor(t.z / CELL)}`; const l = by.get(id); if (l) l.push(t); else by.set(id, [t]); }
      for (const [id, l] of by) { const [a, b] = id.split('|').map(Number), K = this.kinds[k], mk = (g: THREE.BufferGeometry, sh: boolean) => { const m = new THREE.InstancedMesh(g, [this.bark, K.leaf], l.length); l.forEach((t, i) => { Q.setFromAxisAngle(up, t.a); m.setMatrixAt(i, M.compose(V3(t.x, H.at(t.x, t.z) - 0.05, t.z), Q, V3(t.s, t.s * (0.92 + noise(t.x, t.z) * 0.2), t.s))); }); m.castShadow = sh; m.receiveShadow = sh; m.computeBoundingSphere(); this.group.add(m); return m; }; this.cells.push({ x: (a + 0.5) * CELL, z: (b + 0.5) * CELL, hi: mk(K.hi, true), lo: mk(K.lo, false) }); } }
    this.banyan(H, col, dark, r); void Object;
  }
  private banyan(H: Height, col: Colliders, leaf: THREE.Material, r: Rand) {
    const [x, z] = BANYAN, y = H.at(x, z), wood: THREE.BufferGeometry[] = [], blobs: { x: number; y: number; z: number; r: number }[] = [{ x: 0, y: 9.4, z: 0, r: 4 }]; wood.push(tube([V3(0, -0.4, 0), V3(0.1, 2, 0), V3(0, 4.4, 0)], (t) => 1.7 - t * 0.8 + (t < 0.3 ? (0.3 - t) * 3.4 : 0), 8, 14, '#94795a'));
    for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283 + r() * 0.2; wood.push(tube([V3(Math.cos(a) * 3.4, -0.3, Math.sin(a) * 3.4), V3(Math.cos(a) * 1.7, 0.6, Math.sin(a) * 1.7), V3(Math.cos(a + 0.2) * 1.05, 2.4, Math.sin(a + 0.2) * 1.05), V3(Math.cos(a + 0.4) * 0.8, 4.6, Math.sin(a + 0.4) * 0.8)], (t) => 0.42 - t * 0.2, 8, 6, i % 2 ? '#a58a68' : '#86694c')); }
    for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283, R = 6.3 + r() * 1.8, by = 6.6 + r() * 1.4; wood.push(tube([V3(Math.cos(a) * 0.5, 3.6, Math.sin(a) * 0.5), V3(Math.cos(a) * R * 0.5, 5.4, Math.sin(a) * R * 0.5), V3(Math.cos(a) * R, by, Math.sin(a) * R)], (t) => 0.55 - t * 0.38, 7, 7, '#8d7153')); blobs.push({ x: Math.cos(a) * R, y: by + 0.8, z: Math.sin(a) * R, r: 2.9 + r() * 0.5 }, { x: Math.cos(a + 0.3) * R * 0.55, y: by + 1.9, z: Math.sin(a + 0.3) * R * 0.55, r: 2.8 }); for (let k = 0; k < 5; k++) { const d = R * (0.5 + r() * 0.55), b = a + (r() - 0.5) * 0.5, e = r() < 0.25 ? -0.2 : 1.5 + r() * 2.4; wood.push(tube([V3(Math.cos(b) * d, by - 0.4, Math.sin(b) * d), V3(Math.cos(b) * d + 0.1, (by + e) / 2, Math.sin(b) * d), V3(Math.cos(b) * d, e, Math.sin(b) * d)], (t) => 0.055 - t * 0.025, 4, 4, '#7d6448')); } }
    const m = new THREE.Mesh(two(mergeGeometries(wood)!, cards(blobs, 26, 2.7, r, 0.72)), [this.bark, leaf]); m.position.set(x, y, z); m.scale.setScalar(1.28); m.castShadow = m.receiveShadow = true; this.group.add(m); col.circ(x, z, 2.4, y - 1, y + 6, true);
  }
  update(cam: THREE.Vector3, near: number, far: number) { for (const c of this.cells) { const d = Math.max(0, Math.hypot(cam.x - c.x, cam.z - c.z) - 60); c.hi.visible = d < near; c.lo.visible = d >= near && d < far; } }
}
