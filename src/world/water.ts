import * as THREE from 'three';
import { FIELDS, OWN_FIELD, TANK, type P } from './layout';
import { Height, tankLevel } from './heightfield';
import { U } from './env';
import { canvas, tex } from './tex';
import { mulberry } from '../core/rng';
const FS = `varying vec3 vP;varying vec2 vF;uniform vec3 uSun,uSunCol,uTop,uHor,uFog,uDeep,uShal;uniform float uTime,uFogD,uNight,uAmp,uOp,uRain,uAmb;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float w(vec2 p){return n(p*vec2(.55,1.1)+uTime*.35)*.6+n(p*vec2(1.7,2.6)-uTime*vec2(.5,.3))*.3+uRain*n(p*9.+uTime*5.)*.35;}
void main(){vec3 V=normalize(cameraPosition-vP);vec2 p=vF;float d=distance(cameraPosition,vP),k=uAmp/(1.+d*.02);float a=w(p),b=w(p+vec2(.22,0)),c=w(p+vec2(0,.22));vec3 N=normalize(vec3((a-b)*k,1.,(a-c)*k));
float f=.04+.96*pow(1.-max(dot(N,V),0.),4.);vec3 R=reflect(-V,N);vec3 sky=mix(uHor,uTop,pow(clamp(R.y*1.6,0.,1.),.6));vec3 body=mix(uDeep,uShal,a*.6)*(.28+.5*uAmb*(1.-uNight*.55));
vec3 col=mix(body,sky*.93,clamp(f,.0,.86));float s=pow(max(dot(R,uSun),0.),340.);col+=uSunCol*s*2.4*(1.-uNight*.6);col+=vec3(.09)*smoothstep(.78,.86,a)*(1.-uNight)*uAmp*.4;
float fg=1.-exp(-uFogD*uFogD*d*d);col=mix(col,uFog,fg);gl_FragColor=vec4(col,mix(uOp,1.,max(f*.7,fg)));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
export const uRain = { value: 0 };
export function waterMat(deep: string, shal: string, amp: number, op: number) { return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, uRain, uDeep: { value: new THREE.Color(deep) }, uShal: { value: new THREE.Color(shal) }, uAmp: { value: amp }, uOp: { value: op } }, vertexShader: 'varying vec3 vP;varying vec2 vF;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vF=vec2(uv.x,uv.y);gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: FS }); }
/** දියපාර දිගේ තීරුවක්. uv.y ගලන දිශාවට. */
function ribbon(pts: P[], y: number[], w: number, flow = 1) { const pos: number[] = [], uv: number[] = [], idx: number[] = []; let L = 0; pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; if (i) L += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]); for (const s of [-1, 1]) { pos.push(p[0] + nx * w * s, y[i], p[1] + nz * w * s); uv.push(s * w, L * flow); } if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); const m = (g.index!.array as Uint16Array); if (m.length) { const v = (i: number) => new THREE.Vector3().fromArray(pos, i * 3); const n = v(m[1]).sub(v(m[0])).cross(v(m[2]).sub(v(m[0]))); if (n.y < 0) { for (let i = 0; i < m.length; i += 3) { const t = m[i]; m[i] = m[i + 1]; m[i + 1] = t; } } } return g; }
const polyGeo = (poly: P[], k: number, cx: number, cz: number) => { const g = new THREE.BufferGeometry(), pos: number[] = [], uv: number[] = []; const q = poly.map(([x, z]) => [cx + (x - cx) * k, cz + (z - cz) * k]); q.forEach(([x, z]) => { pos.push(x, 0, z); uv.push(x, z); }); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex([0, 2, 1, 0, 3, 2]); return g; };
export class Water {
  group = new THREE.Group(); tank: THREE.Mesh; own: THREE.Mesh; mud: THREE.Mesh; ditch: THREE.Mesh; lily: THREE.Group; leaves: THREE.InstancedMesh; private lv: { t: number; o: number; r: number }[] = []; private path: { p: P[]; y: number[]; L: number[] };
  shown = 0; ditchShown = 0; level = 10;
  constructor(public H: Height) {
    const add = (g: THREE.BufferGeometry, m: THREE.Material) => { const x = new THREE.Mesh(g, m); this.group.add(x); return x; };
    const tg = new THREE.CircleGeometry(1.035, 72).rotateX(-Math.PI / 2).scale(TANK.rx, 1, TANK.rz).translate(TANK.x, 0, TANK.z), tp = tg.attributes.position, tu = tg.attributes.uv; for (let i = 0; i < tp.count; i++) tu.setXY(i, tp.getX(i), tp.getZ(i));
    this.tank = add(tg, waterMat('#175a68', '#3b8d92', 1.5, 0.9));
    const cm = waterMat('#2c6a6c', '#5fa39a', 0.8, 0.74); add(ribbon(H.stream.pts, H.stream.y, 5.6, -1), cm); add(ribbon(H.canal.pts, H.canal.y.map((y) => y + 0.08), 1.9, -1), cm); this.ditch = add(ribbon(H.ditch.pts, H.ditch.y.map((y, i) => y - 0.02 - i * 0.06), 0.85, -1), cm); this.ditch.visible = false;
    const pm = waterMat('#4f6a58', '#8fae9e', 0.35, 0.62), merged: THREE.BufferGeometry[] = []; for (const f of FIELDS) if (f.kind === 'flood' || f.kind === 'young') merged.push(polyGeo(f.poly, 0.985, f.cx, f.cz).translate(0, f.y + 0.11, 0)); for (const g of merged) add(g, pm);
    const f = OWN_FIELD; this.mud = add(polyGeo(f.poly, 0.95, f.cx, f.cz), new THREE.MeshLambertMaterial({ color: '#6b4c32', transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); this.mud.position.y = f.y + 0.03; (this.mud.geometry as THREE.BufferGeometry).computeVertexNormals();
    this.own = add(polyGeo(f.poly, 0.985, f.cx, f.cz), waterMat('#4f7470', '#9dbdb0', 0.45, 0.6)); this.own.visible = false; this.mud.renderOrder = 1; this.own.renderOrder = 2;
    // නෙළුම් සහ ඕලු
    const r = mulberry(77), pad = tex(canvas(64, 64, (g) => { g.fillStyle = '#5f9a34'; g.beginPath(); g.moveTo(32, 32); g.arc(32, 32, 30, 0.25, 6.05); g.fill(); g.strokeStyle = '#8fc255'; g.lineWidth = 1.5; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(32, 32); g.lineTo(32 + Math.cos(0.4 + i * 0.5) * 28, 32 + Math.sin(0.4 + i * 0.5) * 28); g.stroke(); } }), false);
    const pads = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.5, 1.5).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: pad, alphaTest: 0.5 }), 420); const petal = new THREE.ConeGeometry(0.1, 0.42, 5); const fg: number[] = [], fi: number[] = [], fc: number[] = []; for (let i = 0; i < 14; i++) { const g = petal.clone().translate(0, 0.21, 0).rotateZ(i < 8 ? 0.95 : 0.4).rotateY((i * Math.PI * 2) / (i < 8 ? 8 : 6)), b = fg.length / 3; fg.push(...(g.attributes.position.array as Float32Array)); fi.push(...Array.from(g.index!.array, (v) => v + b)); for (let k = 0; k < g.attributes.position.count; k++) { const y = g.attributes.position.getY(k); fc.push(1, 0.55 + y * 0.6, 0.72 + y * 0.5); } }
    const flg = new THREE.BufferGeometry(); flg.setAttribute('position', new THREE.Float32BufferAttribute(fg, 3)); flg.setAttribute('color', new THREE.Float32BufferAttribute(fc, 3)); flg.setIndex(fi); flg.computeVertexNormals(); const flowers = new THREE.InstancedMesh(flg, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 110);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0); let nf = 0; for (let i = 0; i < 420; i++) { const c = Math.floor(r() * 11), a = 0.35 + c * 0.235 + (r() - 0.5) * 0.16, e = 0.8 + ((c * 37) % 10) * 0.006 - Math.abs(r() + r() - 1) * 0.16, s = 0.7 + r() * 0.9; V.set(TANK.x + Math.cos(a) * TANK.rx * e, r() * 0.02 + 0.02, TANK.z + Math.sin(a) * TANK.rz * e); Q.setFromAxisAngle(up, r() * 6.3); pads.setMatrixAt(i, M.compose(V, Q, S.setScalar(s))); if (i % 4 === 0 && nf < 110) { V.y = 0.12; flowers.setMatrixAt(nf++, M.compose(V, Q, S.setScalar(0.9 + r() * 0.7))); } } flowers.count = nf;
    this.lily = new THREE.Group(); this.lily.add(pads, flowers); this.group.add(this.lily);
    // ඇළේ දිශාව පෙන්වන පාවෙන කොළ
    this.leaves = new THREE.InstancedMesh(new THREE.CircleGeometry(0.13, 6).rotateX(-Math.PI / 2).scale(1.6, 1, 0.8), new THREE.MeshLambertMaterial({ color: '#d8a83a', side: THREE.DoubleSide }), 90); this.leaves.frustumCulled = false; const L = [0]; H.canal.pts.forEach((p, i) => { if (i) L.push(L[i - 1] + Math.hypot(p[0] - H.canal.pts[i - 1][0], p[1] - H.canal.pts[i - 1][1])); }); this.path = { p: H.canal.pts, y: H.canal.y, L }; for (let i = 0; i < 90; i++) this.lv.push({ t: r() * L[L.length - 1], o: (r() - 0.5) * 1.5, r: r() * 6 }); this.group.add(this.leaves);
  }
  setTank(store: number) { this.level = tankLevel(store); this.tank.position.y = this.level; this.lily.position.y = this.level; }
  update(dt: number, fieldWater: number, cleared: boolean) {
    this.shown += (fieldWater / 100 - this.shown) * Math.min(1, dt * 0.6); this.ditchShown = cleared ? 1 : 0; this.ditch.visible = cleared;
    const f = OWN_FIELD, k = this.shown; this.own.visible = k > 0.02; this.own.position.y = f.y - 0.02 + Math.min(1, k * 2.6) * 0.14; (this.mud.material as THREE.MeshLambertMaterial).opacity = Math.min(0.85, k * 3); this.mud.visible = k > 0.01;
    const { p, y, L } = this.path, T = L[L.length - 1], M = new THREE.Matrix4(); this.lv.forEach((l, i) => { l.t = (l.t + dt * 0.75) % T; let j = 1; while (L[j] < l.t) j++; const t = (l.t - L[j - 1]) / (L[j] - L[j - 1]), a = p[j - 1], b = p[j], n = Math.hypot(b[0] - a[0], b[1] - a[1]); M.makeRotationY(l.r + l.t * 0.3); M.setPosition(a[0] + (b[0] - a[0]) * t - ((b[1] - a[1]) / n) * l.o, y[j - 1] + (y[j] - y[j - 1]) * t + 0.12, a[1] + (b[1] - a[1]) * t + ((b[0] - a[0]) / n) * l.o); this.leaves.setMatrixAt(i, M); }); this.leaves.instanceMatrix.needsUpdate = true;
  }
}
