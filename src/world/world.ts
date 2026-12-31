import * as THREE from 'three';
import { Colliders } from './colliders';
import { Env } from './env';
import { Height } from './heightfield';
import { Terrain } from './terrain';
import { Water, uRain } from './water';
import { Vegetation } from './vegetation';
import { buildVillage, type Built } from './buildings';
import { DOCK } from './layout';
export type Quality = 'low' | 'med' | 'high';
export const Q: Record<Quality, { map: number; grass: number; range: number; shadow: number; trees: number; near: number; far: number; dpr: number; shadowR: number; npc: number }> = {
  low: { map: 2048, grass: 9000, range: 22, shadow: 1024, trees: 0.5, near: 30, far: 380, dpr: 1.25, shadowR: 26, npc: 60 },
  med: { map: 4096, grass: 26000, range: 30, shadow: 2048, trees: 0.75, near: 80, far: 520, dpr: 1.5, shadowR: 48, npc: 110 },
  high: { map: 4096, grass: 42000, range: 38, shadow: 2048, trees: 1, near: 120, far: 700, dpr: 2, shadowR: 58, npc: 150 },
};
const tick = () => new Promise<void>((r) => setTimeout(r, 0));
/** ලෝකයේ සියලු කොටස් එකතු කරයි */
export class World {
  scene = new THREE.Scene(); col = new Colliders(); H!: Height; env!: Env; terrain!: Terrain; water!: Water; veg!: Vegetation; built!: Built; lamps: THREE.PointLight[] = []; rain!: THREE.LineSegments; night = 0; private rp!: Float32Array; private flies!: THREE.Points; q!: (typeof Q)[Quality];
  async load(ql: Quality, on: (p: number, s: string) => void) {
    const q = (this.q = Q[ql]); on(0.05, 'ගමේ පස් පෙරළනවා…'); await tick(); this.H = new Height(); on(0.3, 'පාරවල් සහ ලියැදි අඳිනවා…'); await tick(); this.env = new Env(this.scene, q.shadow, q.shadowR); this.terrain = new Terrain(this.H, q); this.scene.add(this.terrain.group, this.terrain.grass);
    on(0.6, 'වැවට වතුර පුරවනවා…'); await tick(); this.water = new Water(this.H); this.scene.add(this.water.group); on(0.68, 'ගෙවල් හදනවා…'); await tick(); this.built = buildVillage(this.H, this.col); this.scene.add(this.built.group); on(0.8, 'ගස් හිටවනවා…'); await tick(); this.veg = new Vegetation(this.H, this.col, q.trees); this.scene.add(this.veg.group);
    for (const p of this.built.lamps) { const l = new THREE.PointLight('#ffb765', 0, 13, 1.6); l.position.copy(p); this.lamps.push(l); this.scene.add(l); }
    const n = ql === 'low' ? 700 : 1600; this.rp = new Float32Array(n * 6); for (let i = 0; i < n; i++) { const x = (Math.random() - 0.5) * 34, y = Math.random() * 16, z = (Math.random() - 0.5) * 34; this.rp.set([x, y, z, x + 0.05, y + 0.55, z], i * 6); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.rp, 3)); this.rain = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#c8d8e4', transparent: true, opacity: 0.4 })); this.rain.frustumCulled = false; this.scene.add(this.rain);
    const fp = new Float32Array(60 * 3); for (let i = 0; i < 60; i++) fp.set([(Math.random() - 0.5) * 36, 0.5 + Math.random() * 2, (Math.random() - 0.5) * 36], i * 3); const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(fp, 3)); this.flies = new THREE.Points(fg, new THREE.PointsMaterial({ color: '#e8ff8a', size: 0.075, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); this.flies.frustumCulled = false; this.scene.add(this.flies); on(0.92, 'ගමේ අය අවදි වෙනවා…'); await tick();
  }
  update(o: { hour: number; weather: number; store: number; fieldWater: number; cleared: boolean; t: number; dt: number; focus: THREE.Vector3; cam: THREE.Vector3; indoor: boolean }) {
    this.night = this.env.update(o.hour, o.weather, o.t, o.dt, o.focus, o.cam); this.terrain.update(o.cam, o.focus, this.q.near + 40); this.veg.update(o.cam, this.q.near, this.q.far); this.water.setTank(o.store); this.water.update(o.dt, o.fieldWater, o.cleared); this.built.branches.visible = !o.cleared;
    const on = o.hour > 17.8 || o.hour < 6.1; this.lamps.forEach((l, i) => { l.intensity = on ? 9 + Math.sin(o.t * 9 + i) * 0.5 : 0; }); this.built.windowGlow.color.set(on && (o.hour > 17 && o.hour < 22.5 || o.hour > 4.8 && o.hour < 6.2) ? '#ffb050' : '#2a2622');
    this.built.boat.position.y = this.water.level - 10 + Math.sin(o.t * 0.9) * 0.025;
    const r = o.weather === 3 ? 1 : o.weather === 2 ? 0.45 : 0; uRain.value += (r - uRain.value) * Math.min(1, o.dt); this.rain.visible = r > 0 && !o.indoor; if (this.rain.visible) { const n = this.rp.length / 6, m = Math.floor(n * r); this.rain.geometry.setDrawRange(0, m * 2); for (let i = 0; i < m; i++) { const k = i * 6; let y = this.rp[k + 1] - 22 * o.dt; if (y < -3) y += 17; this.rp[k + 1] = y; this.rp[k + 4] = y + 0.55; } this.rain.geometry.attributes.position.needsUpdate = true; this.rain.position.copy(o.cam); this.rain.position.y -= 5; }
    const f = this.flies; (f.material as THREE.PointsMaterial).opacity = this.night > 0.6 && o.weather < 2 ? 0.55 + Math.sin(o.t * 2) * 0.35 : 0; f.visible = this.night > 0.6; f.position.set(Math.round(o.focus.x / 18) * 18 + Math.sin(o.t * 0.3), o.focus.y, Math.round(o.focus.z / 18) * 18);
    const M = new THREE.Matrix4(), B = this.built.birds; B.p.forEach((b, i) => { const d = Math.hypot(b.x - o.focus.x, b.z - o.focus.z); if (d < 8 && b.f === 0) b.f = 0.001; if (b.f > 0) { b.f += o.dt; b.x += Math.sin(b.a) * o.dt * 4; b.z += Math.cos(b.a) * o.dt * 4; if (b.f > 5) { b.f = 0; b.a += 2.4; } } const y = b.y + Math.sin(Math.min(1, b.f / 5) * Math.PI) * 5; M.makeRotationY(b.a + (b.f ? 0 : Math.sin(o.t * 0.2 + i) * 0.5)).setPosition(b.x, b.f ? y : Math.max(this.H.at(b.x, b.z), y), b.z); B.m.setMatrixAt(i, M); }); B.m.instanceMatrix.needsUpdate = true; void DOCK;
  }
  /** ඇවිදින උස: භූමිය හෝ වේදිකාව */
  ground(x: number, z: number, feet: number) { return Math.max(this.H.at(x, z), this.col.floorAt(x, z, feet)); }
}
