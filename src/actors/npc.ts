import * as THREE from 'three';
import { Animator, buildHumanoid, type Act } from './humanoid';
import { LOOKS, type LookName } from './looks';
import { route } from './nav';
import { BUSSTOP, GROUND, HOTEL, HOTEL_ROT, JLOT, local, type P } from '../world/layout';
import type { World } from '../world/world';
export interface Spot { from: number; to: number; at: P; yaw: number; act: Act; where: string; /** ගේ ඇතුළේ — නොපෙනේ */ hidden?: boolean; lie?: boolean; dy?: number }
export interface NpcDef { id: string; si: string; look: LookName; plan: Spot[] }
const S = (from: number, to: number, at: P, yaw: number, act: Act, where: string, o: Partial<Spot> = {}): Spot => ({ from, to, at, yaw, act, where, ...o });
const home = (x: number, z: number) => (from: number, to: number) => S(from, to, [x, z], 0, 'none', 'ගෙදර', { hidden: true });
const hM = home(-44, -61), hR = home(-70, -135), hS = home(-152, 97), hW = home(28, -124), hV = home(50, 208), hT = home(-61, 30), hD = home(101, 186), hK = home(-88, -53), hN = home(36.4, 43.6), hJ = home(26, 64), hL = home(189, -124), hF = home(-137, -43), hX = home(-72, 36), hU = home(-30, -150); const nH = local(HOTEL, HOTEL_ROT, 1.2, 1), nK = local(HOTEL, HOTEL_ROT, 2.7, 1.3);
/** දින චර්යා. පැය 24ක් සම්පූර්ණයෙන් ආවරණය වේ. */
export const NPCS: NpcDef[] = [
  { id: 'achchi', si: 'කුසුමා ආච්චි', look: 'achchi', plan: [S(4.8, 9, [-106.4, 114.6], 2.4, 'sweep', 'ගෙදර මිදුලේ'), S(9, 12, [-113.6, 108.35], 0, 'sit', 'ඉස්තෝප්පුවේ', { dy: 0.1 }), S(12, 14, [-114, 102.3], Math.PI, 'talk', 'කුස්සියේ'), S(14, 18.4, [-113.6, 108.35], 0, 'sit', 'ඉස්තෝප්පුවේ', { dy: 0.1 }), S(18.4, 21, [-114, 102.3], Math.PI, 'talk', 'කුස්සියේ'), S(21, 28.8, [-113.6, 105.6], 1.57, 'sleep', 'නිදි', { lie: true })] },
  { id: 'malini', si: 'මාලිනී නැන්දා', look: 'malini', plan: [S(5.6, 19.6, [-19.4, -20.1], 0, 'none', 'කඩේ'), hM(19.6, 29.6)] },
  { id: 'ruwan', si: 'රුවන් අයියා', look: 'ruwan', plan: [S(4.9, 9.5, [-62, -229.6], 3.6, 'fish', 'වැවේ ඔරු තොටේ'), S(9.5, 15.5, [7.6, -15.4], 0.4, 'talk', 'නුග ගහ යට'), S(15.5, 18.8, [-62, -229.6], 3.6, 'fish', 'වැවේ ඔරු තොටේ'), hR(18.8, 28.9)] },
  { id: 'somapala', si: 'සෝමපාල මාමා', look: 'somapala', plan: [S(5.2, 11, [-212.6, 65], 4, 'none', 'වෙල ළඟ'), hS(11, 13.5), S(13.5, 15.6, [18.6, -16], -0.6, 'talk', 'නුග ගහ යට'), S(15.6, 18.3, [-258, 16.5], 0, 'talk', 'සමිති ශාලාවේ'), hS(18.3, 29.2)] },
  { id: 'wije', si: 'විජේ මුදලාලි', look: 'wije', plan: [S(7.5, 11.5, [-13.4, -14], 2.9, 'talk', 'කඩේ ඉස්සරහ'), hW(11.5, 15), S(15, 18.5, [-3.5, 6], 0.4, 'none', 'හන්දියේ'), hW(18.5, 31.5)] },
  { id: 'weda', si: 'සිරිවර්ධන වෙද මහතා', look: 'weda', plan: [S(6.5, 11.5, [56, 206.5], -0.6, 'none', 'වෙද ගෙදර ඉස්සරහ'), hV(11.5, 15.5), S(15.5, 18.2, [10.5, -16.2], -0.2, 'none', 'නුග ගහ යට'), hV(18.2, 30.5)] },
  { id: 'tharaka', si: 'තාරකා', look: 'tharaka', plan: [S(7.6, 13.6, [111, 255], -1.4, 'talk', 'පාසල ළඟ'), hT(13.6, 15.2), S(15.2, 18.3, [249, -94], 1.9, 'none', 'පන්සල් දොරටුව ළඟ'), hT(18.3, 31.6)] },
  { id: 'doctor', si: 'දොස්තර නෝනා', look: 'doctor', plan: [S(8, 16, [97.5, 188], -1.4, 'none', 'සායනය ඉස්සරහ'), S(16, 17.8, [-7, -13.6], 2.6, 'none', 'කඩේ ළඟ'), hD(17.8, 32)] },
  { id: 'nana', si: 'ෆාරුක් නානා', look: 'nana', plan: [S(5.9, 11, nH, HOTEL_ROT, 'talk', 'හෝටලයේ'), S(11, 15, nK, HOTEL_ROT, 'none', 'හෝටලයේ ලිප ළඟ'), S(15, 17.5, nH, HOTEL_ROT, 'none', 'හෝටලයේ'), S(17.5, 21.6, nK, HOTEL_ROT, 'talk', 'කොත්තු තලය ළඟ'), hN(21.6, 29.9)] },
  { id: 'jayasena', si: 'ජයසේන රාළහාමි', look: 'jayasena', plan: [S(7, 12, [22.6, 63], -1.57, 'none', 'මුරපොළ ඉස්සරහ'), S(12, 14, [21, 11.5], -2.2, 'none', 'නානාගේ හෝටලේ ළඟ'), S(14, 18.5, [22.6, 63], -1.57, 'none', 'මුරපොළ ඉස්සරහ'), hJ(18.5, 31)] },
  { id: 'niluka', si: 'නිලූකා', look: 'niluka', plan: [S(6.2, 11, [216, -52], -0.6, 'none', 'කැලේ පාරේ මුලදී'), hL(11, 15.5), S(15.5, 22.5, [115, 97.2], 0.4, 'none', 'වෙලේ පැල ළඟ'), hL(22.5, 30.2)] },
  { id: 'renuka', si: 'සමිතියේ ලේකම් රේණුකා', look: 'renuka', plan: [S(8, 12, [-264.5, 15.6], 0.2, 'none', 'සමිති ශාලාවේ'), S(12, 13.5, [-6.4, -3], 0.8, 'none', 'හන්දියේ'), S(13.5, 18.4, [-264.5, 15.6], 0.2, 'none', 'සමිති ශාලාවේ'), hF(18.4, 32)] },
  { id: 'dinesh', si: 'දිනේෂ්', look: 'dinesh', plan: [S(7, 9, [HOTEL[0] - 5.4, HOTEL[1] - 3.4], -0.8, 'talk', 'නානාගේ හෝටලය ඉස්සරහ'), S(9, 17, [JLOT[0] - 0.4, JLOT[1] + 5.2], Math.PI, 'none', 'වැඩපොළේ'), S(17, 18.6, [GROUND[0] + 5.6, GROUND[1] - 5], -0.6, 'none', 'පිට්ටනියේ'), hX(18.6, 31)] },
  { id: 'sumana', si: 'සුමනා කිරි අම්මා', look: 'sumana', plan: [S(7.5, 11, BUSSTOP, 1.6, 'none', 'බස් නැවතුමේ'), hU(11, 31.5)] },
  { id: 'kid', si: 'සඳු', look: 'girl', plan: [S(6.4, 7.6, [6, -14], 1, 'none', 'නුග ගහ යට'), S(7.6, 13.4, [108, 250], -1.4, 'none', 'පාසලේ'), S(13.4, 15.4, [14.5, -14.6], 0, 'talk', 'නුග ගහ යට'), S(15.4, 18.3, [GROUND[0] + 9.4, GROUND[1] + 1], 1.4, 'none', 'පිට්ටනියේ'), hK(18.3, 30.4)] },
];
export class Npc {
  g = new THREE.Group(); anim: Animator; private look: LookName; x = 0; z = 0; y = 0; yaw = 0; path: P[] = []; spot!: Spot; talkT = 0; visible = true; override: { at: P; yaw: number; act: Act } | null = null; private key = ''; speed = 0; props: THREE.Object3D[] = []; face: { x: number; z: number } | null = null;
  constructor(public def: NpcDef, private w: World) { this.look = def.look; const r = buildHumanoid(LOOKS[def.look]); this.g.add(r.root); this.anim = new Animator(r); w.scene.add(this.g); }
  setLook(l: LookName) { if (l === this.look) return; this.look = l; this.g.remove(this.anim.rig.root); this.anim.rig.mesh.geometry.dispose(); const r = buildHumanoid(LOOKS[l]); this.g.add(r.root); this.anim = new Animator(r); }
  get height() { return this.anim.rig.height; }
  find(h: number) { return this.def.plan.find((s) => (h >= s.from && h < s.to) || (h + 24 >= s.from && h + 24 < s.to)) ?? this.def.plan[0]; }
  update(dt: number, t: number, hour: number, warp: boolean, far: boolean) {
    this.spot = this.find(hour); const o = this.override, at = o?.at ?? this.spot.at, key = `${at[0]},${at[1]}`;
    if (key !== this.key || warp) { const first = !this.key; this.key = key; if (first || warp) { [this.x, this.z] = at; this.path = []; } else { const p = route([this.x, this.z], at); /* පාරේ අයිනෙන්, රථවලට ඉඩ දීලා */ this.path = p.map((c, i): P => { if (i < 3 || i > p.length - 4) return c; const dx = p[i + 1][0] - p[i - 1][0], dz = p[i + 1][1] - p[i - 1][1], l = Math.hypot(dx, dz) || 1, H = this.w.H; for (const o of [1.4, 2, 2.6, 3.2]) { const q: P = [c[0] - (dz / l) * o, c[1] + (dx / l) * o], k = H.k(...q); if (H.streamD[k] < 7 || H.canalD[k] < 3.2) return c; if (H.roadD[k] > 0.3) return q; } return c; }); } }
    let sp = 0; this.talkT -= dt; if (this.path.length && this.talkT <= 0) { const [tx, tz] = this.path[0], dx = tx - this.x, dz = tz - this.z, d = Math.hypot(dx, dz); sp = o ? 2.6 : 1.45; const m = sp * dt; if (d <= m + 0.02) { this.x = tx; this.z = tz; this.path.shift(); } else { this.x += (dx / d) * m; this.z += (dz / d) * m; } this.turn(Math.atan2(dx, dz), dt); } else if (this.talkT > 0 && this.face) this.turn(Math.atan2(this.face.x - this.x, this.face.z - this.z), dt); else if (!this.path.length) this.turn(o?.yaw ?? this.spot.yaw, dt);
    const there = !this.path.length, sit = there && !o && this.spot.act === 'sit', lie = there && !o && !!this.spot.lie; this.visible = !(there && !o && this.spot.hidden); this.g.visible = this.visible && !far; this.speed += (sp - this.speed) * Math.min(1, dt * 8); if (!this.g.visible) return;
    this.y = this.w.ground(this.x, this.z, this.w.H.at(this.x, this.z) + 0.5); this.g.position.set(this.x, this.y + (lie ? 0.16 : sit ? this.spot.dy ?? 0 : 0), this.z); this.g.rotation.set(lie ? -Math.PI / 2 : 0, this.yaw, 0, 'YXZ'); const act: Act = !there ? 'none' : this.talkT > 0 && !sit && !lie ? 'talk' : o ? o.act : this.spot.act; this.anim.update(Math.min(dt, 0.1), t, this.speed, act); this.props.forEach((p) => (p.visible = act === (p.userData.act as Act)));
  }
  private turn(a: number, dt: number) { const d = Math.atan2(Math.sin(a - this.yaw), Math.cos(a - this.yaw)); this.yaw += d * Math.min(1, dt * 7); }
}
