import * as THREE from 'three';
/** අහස, හිරු එළිය සහ මීදුම වේලාවට හා කාලගුණයට අනුව */
export const U = {
  uTime: { value: 0 }, uSun: { value: new THREE.Vector3(0.4, 0.7, 0.3) }, uSunCol: { value: new THREE.Color('#fff1d0') }, uTop: { value: new THREE.Color('#3f8fd6') }, uHor: { value: new THREE.Color('#cfe6ee') },
  uFog: { value: new THREE.Color('#cfe6ee') }, uFogD: { value: 0.0021 }, uCloud: { value: 0.35 }, uNight: { value: 0 }, uWind: { value: 1 }, uAmb: { value: 1 },
};
type Key = { h: number; top: string; hor: string; sun: string; si: number; hemi: number; g: string };
const K: Key[] = [
  { h: 0, top: '#060d1f', hor: '#16263d', sun: '#8fb2e6', si: 0.75, hemi: 0.85, g: '#34445e' }, { h: 4.6, top: '#0a1530', hor: '#24344f', sun: '#8fb2e6', si: 0.7, hemi: 0.85, g: '#2a3850' },
  { h: 5.6, top: '#3a5b8c', hor: '#f0b58a', sun: '#ffb070', si: 1.0, hemi: 0.95, g: '#6d6650' }, { h: 6.8, top: '#4d92cf', hor: '#f7dcb4', sun: '#ffd596', si: 2.5, hemi: 1.25, g: '#8a7a50' },
  { h: 9, top: '#2f86dc', hor: '#bfe0f2', sun: '#fff0d0', si: 3.1, hemi: 1.45, g: '#8f8250' }, { h: 13, top: '#2a80dc', hor: '#c4e3f3', sun: '#fff6e2', si: 3.3, hemi: 1.5, g: '#96854f' },
  { h: 16.4, top: '#4490d2', hor: '#f1e2c0', sun: '#ffe2a8', si: 2.9, hemi: 1.35, g: '#93804e' }, { h: 17.9, top: '#45689c', hor: '#ffb469', sun: '#ff9d4e', si: 1.9, hemi: 1.05, g: '#7c6348' },
  { h: 18.7, top: '#243455', hor: '#a8627a', sun: '#c98a9a', si: 0.6, hemi: 0.7, g: '#443e48' }, { h: 19.6, top: '#081127', hor: '#1a2a44', sun: '#8fb2e6', si: 0.75, hemi: 0.85, g: '#2a3850' }, { h: 24, top: '#060d1f', hor: '#16263d', sun: '#8fb2e6', si: 0.75, hemi: 0.85, g: '#2a3850' },
];
const a = new THREE.Color(), b = new THREE.Color(), GREY = new THREE.Color('#8d99a0');
const mix = (out: THREE.Color, p: string, q: string, t: number) => out.copy(a.set(p)).lerp(b.set(q), t);
export class Env {
  sun = new THREE.DirectionalLight('#fff', 3); hemi = new THREE.HemisphereLight('#cfe6ff', '#8a7a50', 1.3); dome: THREE.Mesh; fog = new THREE.FogExp2('#cfe6ee', 0.002); overcast = 0;
  constructor(scene: THREE.Scene, shadow: number, private range: number) {
    this.sun.castShadow = shadow > 0; this.sun.shadow.mapSize.set(shadow || 512, shadow || 512); const c = this.sun.shadow.camera; c.left = c.bottom = -range; c.right = c.top = range; c.near = 1; c.far = 260; this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.06; this.sun.shadow.intensity = 0.82;
    scene.add(this.sun, this.sun.target, this.hemi); scene.fog = this.fog;
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U, vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}', fragmentShader: `
varying vec3 d;uniform vec3 uSun,uSunCol,uTop,uHor;uniform float uTime,uCloud,uNight;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+vec2(17.,9.);a*=.5;}return s;}
void main(){vec3 r=normalize(d);float y=max(r.y,0.);vec3 c=mix(uHor,uTop,pow(clamp(y*1.7,0.,1.),.62));
float s=max(dot(r,uSun),0.);c+=uSunCol*(pow(s,900.)*4.*(1.-uCloud)+pow(s,14.)*.22*(1.-uNight*.7));
if(r.y>.0){vec2 q=r.xz/(r.y+.16)*1.25+uTime*.0025;float f=fb(q),f2=fb(q+uSun.xz*.16);float cov=smoothstep(.58-uCloud*.5,.8-uCloud*.38,f+.06);float lit=clamp(.62+(f-f2)*3.2,0.,1.);
vec3 cc=mix(uHor*.62,mix(vec3(1.),uSunCol,.35)*(1.02-uNight*.8),lit);cc=mix(cc,uHor*.72,smoothstep(.6,1.,uCloud));c=mix(c,cc,cov*smoothstep(.0,.16,r.y)*.94);
if(uNight>.1){vec2 g=floor(r.xz/(r.y+.4)*130.);float st=step(.9965,h(g));c+=st*uNight*(1.-cov)*(.5+.5*sin(uTime*2.+h(g+3.)*40.))*.8;}}
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); this.dome.frustumCulled = false; this.dome.renderOrder = -10; scene.add(this.dome);
  }
  update(hour: number, weather: number, t: number, dt: number, focus: THREE.Vector3, cam: THREE.Vector3) {
    let i = 0; while (i < K.length - 2 && K[i + 1].h <= hour) i++; const p = K[i], q = K[i + 1], f = (hour - p.h) / (q.h - p.h);
    const target = [0.12, 0.6, 0.85, 1][weather]; this.overcast += (target - this.overcast) * (dt > 5 ? 1 : Math.min(1, dt * 0.25)); const o = Math.max(0, (this.overcast - 0.35) / 0.65);
    const night = hour < 5 || hour > 19.4 ? 1 : hour < 6 ? 6 - hour : hour > 18.4 ? hour - 18.4 : 0;
    mix(U.uTop.value, p.top, q.top, f); mix(U.uHor.value, p.hor, q.hor, f); mix(U.uSunCol.value, p.sun, q.sun, f);
    const g = 1 - night * 0.86; U.uTop.value.lerp(b.copy(GREY).multiplyScalar(0.72 * g), o * 0.85); U.uHor.value.lerp(b.copy(GREY).multiplyScalar(1.05 * g), o * 0.8);
    const day = (hour - 6) / 12, ang = night > 0.6 ? 0.9 : Math.PI * Math.min(0.96, Math.max(0.04, day)); U.uSun.value.set(Math.cos(ang) * 0.95, Math.max(0.14, Math.sin(ang)), 0.42).normalize();
    const si = p.si + (q.si - p.si) * f; this.sun.intensity = si * (1 - o * 0.72); this.sun.color.copy(U.uSunCol.value); this.hemi.intensity = (p.hemi + (q.hemi - p.hemi) * f) * (1 + o * 0.15); this.hemi.color.copy(U.uTop.value).lerp(b.set('#ffffff'), 0.45 * g); mix(this.hemi.groundColor, p.g, q.g, f);
    this.sun.position.copy(focus).addScaledVector(U.uSun.value, 120); this.sun.target.position.copy(focus);
    const st = (2 * this.range) / this.sun.shadow.mapSize.x * 4; for (const v of [this.sun.position, this.sun.target.position]) { v.x = Math.round(v.x / st) * st; v.z = Math.round(v.z / st) * st; }
    const mist = hour > 4.5 && hour < 8 ? 1 - Math.abs(hour - 6) / 2 : 0; U.uFogD.value = 0.00135 + mist * 0.0016 + (weather === 3 ? 0.0065 : weather === 2 ? 0.002 : 0) * o; this.fog.density += (U.uFogD.value - this.fog.density) * Math.min(1, dt > 5 ? 1 : dt * 0.6); U.uFogD.value = this.fog.density;
    this.fog.color.copy(U.uHor.value); U.uFog.value.copy(U.uHor.value); U.uTime.value = t; U.uCloud.value = this.overcast; U.uNight.value = night; U.uWind.value = 1 + o * 1.6; U.uAmb.value = this.hemi.intensity; this.dome.position.copy(cam); return night;
  }
}
