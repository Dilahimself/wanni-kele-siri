import * as THREE from 'three';
import type { World } from '../world/world';
/** තෙවන පුද්ගල කැමරාව. ඉඩ අඩු නම් මෘදුව ළං වේ. */
export class FollowCam {
  yaw = Math.PI; pitch = 0.16; dist = 3.8; cur = 3.8; shake = 0; cine: { p: THREE.Vector3; l: THREE.Vector3 } | null = null; private at = new THREE.Vector3(); inside = false; /** වේගයට අමතර කෝණය */ wide = 0;
  constructor(public cam: THREE.PerspectiveCamera, private w: World) {}
  look(d: { x: number; y: number }) { this.yaw -= d.x; this.pitch = Math.max(-0.55, Math.min(1.15, this.pitch + d.y)); }
  private free(x: number, y: number, z: number) { return y > this.w.H.at(x, z) + 0.22 && !this.w.col.solid(x, y, z); }
  update(dt: number, x: number, y: number, z: number, h: number, portrait: boolean, wide: boolean) {
    const c = this.cam, fov = (portrait ? 66 : 60) + (this.cine ? 0 : Math.round(this.wide * 4) / 4); if (c.fov !== fov) { c.fov = fov; c.updateProjectionMatrix(); }
    if (this.cine) { c.position.copy(this.cine.p); c.lookAt(this.cine.l); return; }
    const want = (this.inside ? 2.3 : this.dist) * (portrait ? 1.28 : 1) * (wide ? 1.35 : 1), tx = x, ty = y + h * 1.02 + 0.1, tz = z, cp = Math.cos(this.pitch), dx = -Math.sin(this.yaw) * cp, dy = Math.sin(this.pitch), dz = -Math.cos(this.yaw) * cp, sx = -Math.cos(this.yaw) * 0.36, szz = Math.sin(this.yaw) * 0.36;
    let ok = 0.45; for (let d = 0.45; d <= want; d += 0.12) { const s = Math.min(1, d / 1.2); if (!this.free(tx + dx * d + sx * s, ty + dy * d, tz + dz * d + szz * s)) break; ok = d; }
    this.cur += (ok - this.cur) * (ok < this.cur ? Math.min(1, dt * 18) : Math.min(1, dt * 3.5)); const d = this.cur, s = Math.min(1, d / 1.2); c.position.set(tx + dx * d + sx * s, ty + dy * d, tz + dz * d + szz * s); this.at.set(tx + sx * 0.9 * s, ty + 0.05, tz + szz * 0.9 * s); c.lookAt(this.at.x - dx * 2, this.at.y - dy * 2, this.at.z - dz * 2);
  }
}
