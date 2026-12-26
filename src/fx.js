// Sparks, smoke, debris, tracers, blood-free hit puffs, steam, embers and the ash wall.
import * as T from 'three';
import { lit } from './sky.js';
import { rand, Pool, lerp, clamp } from './util.js';
const softTex = () => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); for (let i = 0; i < 26; i++) { const a = rand(6.28), r = rand(26), s = rand(16, 36), g = x.createRadialGradient(64 + Math.cos(a) * r, 64 + Math.sin(a) * r, 0, 64 + Math.cos(a) * r, 64 + Math.sin(a) * r, s); g.addColorStop(0, 'rgba(255,255,255,.17)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); } const t = new T.CanvasTexture(c); return t; };
class Sprites { // camera-facing particles in one draw call
  constructor(scene, cap, additive) {
    this.cap = cap; this.list = []; const g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    this.a = new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4); this.c = new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4); this.r = new T.InstancedBufferAttribute(new Float32Array(cap), 1); g.setAttribute('pos', this.a); g.setAttribute('col', this.c); g.setAttribute('rot', this.r); g.instanceCount = 0; this.g = g;
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: additive ? T.AdditiveBlending : T.NormalBlending, uniforms: { map: { value: softTex() }, lit }, vertexShader: `attribute vec4 pos,col;attribute float rot;varying vec2 u;varying vec4 c;void main(){u=uv;c=col;vec4 m=viewMatrix*vec4(pos.xyz,1.);float s=sin(rot),k=cos(rot);m.xy+=mat2(k,s,-s,k)*position.xy*pos.w;gl_Position=projectionMatrix*m;}`, fragmentShader: additive ? `varying vec2 u;varying vec4 c;void main(){float d=length(u-.5)*2.;gl_FragColor=vec4(c.rgb,c.a*pow(max(0.,1.-d),2.2));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` : `uniform sampler2D map;uniform float lit;varying vec2 u;varying vec4 c;void main(){float a=texture2D(map,u).a;gl_FragColor=vec4(c.rgb*lit,c.a*min(1.,a*1.5));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
    this.mesh = new T.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = additive ? 9 : 8; scene.add(this.mesh);
  }
  add(p) { if (this.list.length < this.cap) { p.t = 0; p.rot = rand(6.28); p.vr ||= rand(-.6, .6); this.list.push(p); } }
  update(dt) {
    const L = this.list; for (let i = L.length; i--;) { const p = L[i]; p.t += dt; if (p.t >= p.life) { L[i] = L[L.length - 1]; L.pop(); continue; } const k = Math.exp(-(p.drag || 0) * dt); p.vx *= k; p.vy = p.vy * k - (p.g || 0) * dt; p.vz *= k; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rot += p.vr * dt; }
    for (let i = 0; i < L.length; i++) { const p = L[i], f = p.t / p.life, j = i * 4, fade = p.fadeIn ? Math.min(1, f * 5) : 1; this.a.array[j] = p.x; this.a.array[j + 1] = p.y; this.a.array[j + 2] = p.z; this.a.array[j + 3] = lerp(p.s0, p.s1, Math.sqrt(f)); this.c.array[j] = p.r; this.c.array[j + 1] = p.gr; this.c.array[j + 2] = p.b; this.c.array[j + 3] = p.a * (1 - f) * fade; this.r.array[i] = p.rot; }
    this.g.instanceCount = L.length; this.a.needsUpdate = this.c.needsUpdate = this.r.needsUpdate = true;
  }
}
export class FX {
  constructor(scene, A) {
    this.scene = scene; this.smoke = new Sprites(scene, 500); this.glow = new Sprites(scene, 600, true); this.chunks = []; this.tracers = [];
    const g = new T.BoxGeometry(1, 1, 1); this.pools = { timber: new Pool(scene, [{ geometry: new T.BoxGeometry(.16, 1, .1), material: new T.MeshStandardMaterial({ map: A.tex.planks_d, roughness: .9 }) }], 160), stone: new Pool(scene, [{ geometry: A.parts.rockB[0].geometry, material: A.parts.rockB[0].material }], 120), alloy: new Pool(scene, [{ geometry: new T.BoxGeometry(.6, .5, .03), material: new T.MeshStandardMaterial({ color: 0x8a9196, metalness: .8, roughness: .45 }) }], 100) };
    this.brass = new Pool(scene, [{ geometry: new T.CylinderGeometry(.011, .011, .055, 8), material: new T.MeshStandardMaterial({ color: 0xc99a45, metalness: 1, roughness: .28 }) }], 80);
    this.tr = Array.from({ length: 24 }, () => { const m = new T.Mesh(new T.CylinderGeometry(.012, .012, 1, 5).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: new T.Color(6, 4.2, 2.2), transparent: true, depthWrite: false })); m.visible = false; scene.add(m); return m; });
    this.light = new T.PointLight(0xffb060, 0, 14, 1.8); scene.add(this.light);
    this.wall = this.ashWall();
  }
  puff(x, y, z, n, c, o = {}) { for (let i = 0; i < n; i++) this.smoke.add({ x: x + rand(-.1, .1), y, z: z + rand(-.1, .1), vx: rand(-1, 1) * (o.v || 1), vy: rand(.2, 1.4) * (o.up || 1), vz: rand(-1, 1) * (o.v || 1), drag: 2.4, life: rand(.5, 1.2) * (o.life || 1), s0: o.s0 || .15, s1: (o.s1 || .9) * rand(.7, 1.3), r: c[0], gr: c[1], b: c[2], a: o.a || .5 }); }
  sparks(x, y, z, n, nx = 0, ny = 1, nz = 0) { for (let i = 0; i < n; i++) this.glow.add({ x, y, z, vx: nx * 3 + rand(-3, 3), vy: ny * 3 + rand(-1, 4), vz: nz * 3 + rand(-3, 3), g: 12, drag: 1, life: rand(.15, .5), s0: .07, s1: .03, r: 8, gr: 3.6, b: 1, a: 1 }); }
  impact(h, mat) { const n = h.n; if (mat === 'alloy') { this.sparks(h.x, h.y, h.z, 9, ...n); this.puff(h.x, h.y, h.z, 1, [.35, .35, .35], { s1: .4 }); } else { const c = mat === 'timber' ? [.45, .33, .2] : mat === 'stone' ? [.5, .47, .44] : [.3, .24, .17]; this.puff(h.x + n[0] * .1, h.y + n[1] * .1, h.z + n[2] * .1, 4, c, { s1: .6, a: .6 }); if (mat === 'stone') this.sparks(h.x, h.y, h.z, 3, ...n); this.chunk(h.x, h.y, h.z, mat === 'timber' ? 'timber' : 'stone', 2, 1.6, .12); } }
  hitActor(x, y, z, plate) { if (plate) this.sparks(x, y, z, 7); this.puff(x, y, z, 4, plate ? [.4, .42, .45] : [.32, .3, .28], { s1: .45, a: .5 }); }
  chunk(x, y, z, k, n, v, s) { const p = this.pools[k] || this.pools.stone; for (let i = 0; i < n; i++) { const it = p.add(new T.Matrix4(), new T.Color().setScalar(rand(.7, 1.05))); if (!it) return; this.chunks.push({ it, p, x, y, z, vx: rand(-v, v), vy: rand(1, v * 1.6), vz: rand(-v, v), rx: rand(6), ry: rand(6), wx: rand(-9, 9), wy: rand(-9, 9), s: s * rand(.6, 1.4), t: rand(1.4, 2.6), floor: y - 6 }); } }
  shell(x, y, z, yaw) { const it = this.brass.add(new T.Matrix4()); if (it) this.chunks.push({ it, p: this.brass, x, y, z, vx: Math.cos(yaw) * rand(1.5, 2.6), vy: rand(1.6, 2.6), vz: -Math.sin(yaw) * rand(1.5, 2.6), rx: 0, ry: yaw, wx: rand(-20, 20), wy: rand(-20, 20), s: 1, t: 1.4 }); }
  debris(x, y, z, color, n, spread) { const k = color === 0xc98a4b ? 'timber' : color === 0x8a9196 ? 'alloy' : 'stone'; for (let i = 0; i < n; i++) this.chunk(x + rand(-spread, spread), y + rand(-1, 1.2), z + rand(-spread, spread), k, 1, 2.2, k === 'stone' ? .32 : .75); this.puff(x, y, z, 9, k === 'timber' ? [.42, .33, .23] : [.42, .4, .38], { v: 2, s0: .8, s1: 3, a: .42, life: 1.4 }); }
  muzzle(p, dir, big = 1) {
    this.glow.add({ x: p.x + dir.x * .12, y: p.y + dir.y * .12, z: p.z + dir.z * .12, vx: 0, vy: 0, vz: 0, life: .055, s0: .5 * big, s1: .34 * big, r: 14, gr: 7.5, b: 2.4, a: 1 });
    for (let i = 0; i < 3; i++) this.glow.add({ x: p.x + dir.x * .1 * i, y: p.y + dir.y * .1 * i, z: p.z + dir.z * .1 * i, vx: dir.x * 5, vy: dir.y * 5, vz: dir.z * 5, life: .05, s0: .2 * big, s1: .1, r: 16, gr: 9, b: 3, a: 1 });
    this.smoke.add({ x: p.x + dir.x * .2, y: p.y + dir.y * .2, z: p.z + dir.z * .2, vx: dir.x * 1.6, vy: .5, vz: dir.z * 1.6, drag: 3, life: .6, s0: .1, s1: .7 * big, r: .55, gr: .54, b: .52, a: .2 }); this.light.position.copy(p); this.light.intensity = 26 * big;
  }
  tracer(a, b) { const m = this.tr.find(t => !t.visible) || this.tr[0], d = a.distanceTo(b); if (d < 3) return; m.visible = true; this.tracers.push({ m, a: a.clone(), b: b.clone(), d, t: 0 }); }
  explode(x, y, z) { this.light.position.set(x, y + 1, z); this.light.intensity = 260; for (let i = 0; i < 24; i++) this.glow.add({ x, y: y + .3, z, vx: rand(-5, 5), vy: rand(0, 6), vz: rand(-5, 5), drag: 4, life: rand(.18, .5), s0: 1, s1: 2.6, r: 7, gr: 2.6, b: .6, a: .9 }); this.sparks(x, y + .4, z, 40); this.puff(x, y + .5, z, 22, [.12, .11, .1], { v: 4, up: 2.4, s0: 1, s1: 4.5, a: .75, life: 2 }); this.puff(x, y + .2, z, 14, [.36, .3, .23], { v: 6, s0: .6, s1: 3, a: .5, life: 1.6 }); this.chunk(x, y + .2, z, 'stone', 14, 6, .18); }
  steam(v) { this.smoke.add({ x: v.x + rand(-.5, .5), y: v.y, z: v.z + rand(-.5, .5), vx: rand(-.3, .3), vy: rand(3, 5), vz: rand(-.3, .3), drag: .6, life: rand(1.4, 2.4), s0: .6, s1: 3.2, r: .8, gr: .76, b: .7, a: .22, fadeIn: 1 }); }
  ashWall() {
    this.ring = { x: { value: 0 }, r: { value: 90 } };
    const m = new T.ShaderMaterial({ transparent: true, side: T.DoubleSide, depthWrite: false, uniforms: { t: { value: 0 }, lit }, vertexShader: `varying vec3 w;varying float h;void main(){h=position.y+.5;vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`, fragmentShader: `uniform float t,lit;varying vec3 w;varying float h;
float h1(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5);}
float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+1.),f.x),f.y),f.z);}
float f(vec3 p){return n(p)*.5+n(p*2.1+3.)*.26+n(p*4.3+7.)*.15+n(p*9.1)*.09;}
void main(){float d=distance(cameraPosition,w);vec3 p=w*vec3(.075,.055,.075)+vec3(0.,-t*.12,t*.05);float a=f(p+f(p*1.7+t*.05)*.9);float y=h*46.;
float dens=smoothstep(1.,.0,y/(20.+a*20.));vec3 c=mix(vec3(.13,.10,.085),vec3(.50,.41,.33),smoothstep(.3,.72,a));c*=(.75+.45*smoothstep(0.,26.,y))*lit;
float glow=exp(-max(y-10.,0.)*.22);c+=vec3(1.5,.36,.06)*glow*smoothstep(.62,.36,a)*.35;
float al=clamp(dens*(.35+a*1.25),0.,.94)*smoothstep(.5,7.,d);gl_FragColor=vec4(c,al);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
    const w = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 96, 1, true), m); w.scale.set(90, 46, 90); w.position.y = 14; w.renderOrder = 7; w.frustumCulled = false; this.scene.add(w); return w;
  }
  update(dt, cam) {
    this.smoke.update(dt); this.glow.update(dt); this.light.intensity *= Math.exp(-dt * 26); this.wall.material.uniforms.t.value += dt;
    for (let i = this.tracers.length; i--;) { const q = this.tracers[i]; q.t += dt * 240; const s = Math.max(0, q.t - 7), e = Math.min(q.d, q.t); if (s >= q.d) { q.m.visible = false; this.tracers.splice(i, 1); continue; } q.m.position.lerpVectors(q.a, q.b, (s + e) / 2 / q.d); q.m.scale.set(1, 1, Math.max(.01, e - s)); q.m.lookAt(q.b); }
    const M = this.M ||= new T.Matrix4(), E = this.E ||= new T.Euler(), Q = this.Q ||= new T.Quaternion(), P = this.P ||= new T.Vector3(), S = this.S ||= new T.Vector3();
    for (let i = this.chunks.length; i--;) { const c = this.chunks[i]; c.t -= dt; if (c.t <= 0) { c.p.remove(c.it); this.chunks.splice(i, 1); continue; } c.vy -= 16 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; const g = this.groundAt(c.x, c.y, c.z); if (c.y < g + .04) { c.y = g + .04; c.vy *= -.3; c.vx *= .6; c.vz *= .6; c.wx *= .5; c.wy *= .5; } c.rx += c.wx * dt; c.ry += c.wy * dt; const s = c.s * Math.min(1, c.t * 3); c.p.set(c.it, M.compose(P.set(c.x, c.y, c.z), Q.setFromEuler(E.set(c.rx, c.ry, 0)), S.setScalar(s))); }
  }
  clear() { for (const c of this.chunks) c.p.remove(c.it); this.chunks.length = 0; this.smoke.list.length = this.glow.list.length = 0; }
}
