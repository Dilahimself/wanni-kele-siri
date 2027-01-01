import * as THREE from 'three';
import type { World } from './world';
import { STRIP } from './layout';
import { canvas, tex } from './tex';
/** කිලෝමීටර් 4ක හිස් සෘජු පුහුණු පාර. පළමු වරට යන විට පමණක් හැදේ. */
export class Strip {
  g = new THREE.Group(); private made = false;
  constructor(private w: World) { this.g.visible = false; w.scene.add(this.g); }
  show(on: boolean) { if (on && !this.made) this.build(); this.g.visible = on; this.w.terrain.grass.visible = !on; }
  private build() {
    this.made = true; const S = STRIP, L = S.z1 - S.z0, mid = (S.z0 + S.z1) / 2, mat = (c: string) => new THREE.MeshLambertMaterial({ color: c }), add = (m: THREE.Object3D) => { this.g.add(m); return m; };
    const gt = tex(canvas(256, 256, (x, r) => { x.fillStyle = '#7f9f3e'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 1500; i++) { x.fillStyle = ['#6f9134', '#93ae4a', '#b09a58', '#5f7f2c'][Math.floor(r() * 4)]; x.globalAlpha = 0.35; const q = 2 + r() * 12; x.fillRect(r() * 256, r() * 256, q, q * 0.5); } }), true); gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.repeat.set(50, (L + 1200) / 18);
    const gr = new THREE.Mesh(new THREE.PlaneGeometry(900, L + 1200).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: gt })); gr.position.set(S.x, S.y - 0.06, mid); gr.receiveShadow = true; add(gr);
    const rt = tex(canvas(256, 256, (x, r) => { x.fillStyle = '#4d4a48'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 2200; i++) { x.fillStyle = r() < 0.5 ? '#5d5a57' : '#3e3c3b'; x.globalAlpha = 0.5; x.fillRect(r() * 256, r() * 256, 2, 3); } x.globalAlpha = 1; x.fillStyle = '#f0e6c8'; x.fillRect(125, 20, 6, 120); x.fillRect(8, 0, 5, 256); x.fillRect(243, 0, 5, 256); }), true); rt.wrapT = THREE.RepeatWrapping; rt.repeat.set(1, L / 14); rt.anisotropy = 8;
    const rd = new THREE.Mesh(new THREE.PlaneGeometry(S.half * 2, L).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: rt })); rd.position.set(S.x, S.y, mid); rd.receiveShadow = true; add(rd);
    const o = new THREE.Object3D(), inst = (geo: THREE.BufferGeometry, c: string, n: number, f: (i: number) => void) => { const m = new THREE.InstancedMesh(geo, mat(c), n); for (let i = 0; i < n; i++) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); f(i); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.frustumCulled = false; add(m); return m; };
    // දෙපස වැට: ගැටීමත් මෙතනමයි
    const col = this.w.col, n = L / 16; for (const s of [-1, 1]) for (let i = 0; i < n; i++) col.box(S.x + s * (S.half + 0.2), S.z0 + 8 + i * 16, 0.2, 8.05, 0, S.y - 1, S.y + 1.3, false); for (const z of [S.z0, S.z1]) for (let x = -12; x <= 12; x += 8) col.box(S.x + x, z, 4.05, 0.3, 0, S.y - 1, S.y + 1.3, false);
    for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.32, L), mat('#e9e3d2')); r.position.set(S.x + s * (S.half + 0.1), S.y + 0.72, mid); add(r); inst(new THREE.BoxGeometry(0.16, 0.9, 0.16), '#b5402c', L / 8, (i) => o.position.set(S.x + s * (S.half + 0.22), S.y + 0.42, S.z0 + 4 + i * 8)); } for (const z of [S.z0, S.z1]) { const e = new THREE.Mesh(new THREE.BoxGeometry(S.half * 2, 0.9, 0.4), mat('#d8a02a')); e.position.set(S.x, S.y + 0.5, z); add(e); }
    const H = (i: number) => { const q = Math.sin(i * 127.1) * 43758.5; return q - Math.floor(q); }, N = 420, at = (i: number) => { const s = i % 2 ? 1 : -1; o.position.set(S.x + s * (S.half + 7 + H(i) * 70), S.y, S.z0 - 100 + H(i + 900) * (L + 200)); const k = 0.8 + H(i + 300) * 0.9; o.scale.setScalar(k); return k; };
    inst(new THREE.CylinderGeometry(0.16, 0.26, 4, 6).translate(0, 2, 0), '#6a4a30', N, at); inst(new THREE.IcosahedronGeometry(2.1, 1).scale(1, 0.75, 1).translate(0, 4.6, 0), '#4f8838', N, at); inst(new THREE.IcosahedronGeometry(1.5, 1).scale(1, 0.7, 1).translate(0.7, 5.8, 0.3), '#6ea043', N, at);
    for (let m = 500; m < L; m += 500) for (const d of [1, -1]) { const t = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2), new THREE.MeshBasicMaterial({ map: tex(canvas(440, 200, (x) => { x.fillStyle = '#1e5a46'; x.fillRect(0, 0, 440, 200); x.strokeStyle = '#fff6dc'; x.lineWidth = 8; x.strokeRect(10, 10, 420, 180); x.fillStyle = '#fff6dc'; x.font = '700 92px "Noto Sans Sinhala",sans-serif'; x.textAlign = 'center'; x.fillText(`${((L - m) / 1000).toFixed(1)} කි.මී.`, 220, 132); }), true) })); t.position.set(S.x + d * (S.half + 2.6), S.y + 3.2, d > 0 ? S.z0 + m : S.z1 - m); t.rotation.y = d > 0 ? Math.PI : 0; add(t); }
  }
}
