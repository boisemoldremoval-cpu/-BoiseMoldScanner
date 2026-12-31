import * as T from 'three';
const hot = (c: T.ColorRepresentation, k: number) => new T.Color(c).multiplyScalar(k);
const FLOOR_VS = 'varying vec2 u; void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const flat = new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
function floorMat(body: string, color: T.Color, add = true) {
  return new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: add ? T.AdditiveBlending : T.NormalBlending, uniforms: { c: { value: color }, p: { value: 0 }, asp: { value: 1 } }, vertexShader: FLOOR_VS, fragmentShader: `uniform vec3 c;uniform float p,asp;varying vec2 u;void main(){float a=0.;float l=length(u);${body} gl_FragColor=vec4(c,a);}` });
}
/** Warning shapes: outline shows the danger area, the fill grows until it lands. */
export const zoneMat = (shape: 'circle' | 'line', color: string) => floorMat(shape === 'circle'
  ? 'if(l>1.)discard;a=smoothstep(.9,.97,l)*.95+.1;if(l<p)a+=.3+.35*smoothstep(p-.12,p,l);'
  : 'float e=max(abs(u.x),1.-(1.-abs(u.y))*asp);a=smoothstep(.82,.95,e)*.9+.1;if((1.-u.y)*.5<p)a+=.3;', hot(color, 1.5));
const N = 900;
interface Bit { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; max: number; s: number; g: number }
export class Fx {
  group = new T.Group();
  private bits: Bit[] = Array.from({ length: N }, () => ({ x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, life: 0, max: 1, s: 0, g: 0 }));
  private next = 0;
  private mesh = new T.InstancedMesh(new T.TetrahedronGeometry(1), new T.MeshBasicMaterial({ toneMapped: false }), N);
  private segs = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }), 240);
  private segLife = new Float32Array(240); private segN = 0;
  private temps: { o: T.Object3D; t: number; dur: number; up: (k: number) => void; free: () => void }[] = [];
  private lights: { l: T.PointLight; t: number; dur: number; i: number }[] = [];
  shake = 0;
  constructor() {
    this.mesh.frustumCulled = this.segs.frustumCulled = false;
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage); this.segs.instanceMatrix.setUsage(T.DynamicDrawUsage);
    const z = new T.Matrix4().makeScale(0, 0, 0), c = new T.Color(1, 1, 1);
    for (let i = 0; i < N; i++) { this.mesh.setMatrixAt(i, z); this.mesh.setColorAt(i, c); }
    for (let i = 0; i < 240; i++) { this.segs.setMatrixAt(i, z); this.segs.setColorAt(i, c); }
    this.group.add(this.mesh, this.segs);
    for (let i = 0; i < 3; i++) { const l = new T.PointLight(0xffffff, 0, 14, 1.6); this.lights.push({ l, t: 1, dur: 1, i: 0 }); this.group.add(l); }
  }
  burst(x: number, y: number, z: number, color: T.ColorRepresentation, n: number, speed: number, size = 0.07, o: { g?: number; life?: number; up?: number; glow?: number } = {}) {
    const c = hot(color, o.glow ?? 2.2);
    for (let i = 0; i < n; i++) {
      const b = this.bits[this.next], a = Math.random() * 6.283, v = speed * (0.35 + Math.random() * 0.8), e = Math.random();
      Object.assign(b, { x, y, z, vx: Math.sin(a) * v * (1 - e * 0.5), vz: Math.cos(a) * v * (1 - e * 0.5), vy: e * v * 0.8 + (o.up ?? 1.5), max: (o.life ?? 0.55) * (0.6 + Math.random() * 0.7), s: size * (0.6 + Math.random() * 0.9), g: o.g ?? 12 });
      b.life = b.max; this.mesh.setColorAt(this.next, c); this.next = (this.next + 1) % N;
    }
    this.mesh.instanceColor!.needsUpdate = true;
  }
  private temp(o: T.Object3D, dur: number, up: (k: number) => void, free: () => void) { this.group.add(o); up(0); this.temps.push({ o, t: 0, dur, up, free }); }
  ring(x: number, z: number, r: number, color: T.ColorRepresentation, dur = 0.45) {
    const m = floorMat('if(l>1.)discard;a=smoothstep(p-.35,p,l)*(1.-smoothstep(p,p+.03,l))*(1.-p*p)*.8;', hot(color, 1.4)), o = new T.Mesh(flat, m);
    o.position.set(x, 0.12, z); o.scale.setScalar(r);
    this.temp(o, dur, k => { m.uniforms.p.value = 1 - (1 - k) ** 2; }, () => m.dispose());
  }
  slash(x: number, z: number, a: number, r: number, color: T.ColorRepresentation, flip: boolean, wide = 1) {
    const m = floorMat(`if(l>1.)discard;float an=atan(u.x,-u.y)${flip ? '*-1.' : ''};float w=${(1.25 * wide).toFixed(2)};float h=mix(-w,w,p);a=smoothstep(.45,.98,l)*step(-w,an)*step(an,h)*smoothstep(h-1.7,h,an)*(1.-p*.75);`, hot(color, 2.6)), o = new T.Mesh(flat, m);
    o.position.set(x, 1.05, z); o.rotation.y = a + Math.PI; o.rotation.z = flip ? 0.12 : -0.12; o.scale.setScalar(r);
    this.temp(o, 0.2, k => { m.uniforms.p.value = Math.min(1, k * 1.35); m.uniforms.c.value.multiplyScalar(k > 0.7 ? 0.8 : 1); }, () => m.dispose());
  }
  private seg(ax: number, ay: number, az: number, bx: number, by: number, bz: number, w: number, c: T.Color) {
    const o = new T.Object3D(); o.position.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2); o.lookAt(bx, by, bz); o.scale.set(w, w, Math.hypot(bx - ax, by - ay, bz - az)); o.updateMatrix();
    const i = this.segN++ % 240; this.segs.setMatrixAt(i, o.matrix); this.segs.setColorAt(i, c); this.segLife[i] = 0.09 + Math.random() * 0.1;
    this.segs.instanceMatrix.needsUpdate = true; this.segs.instanceColor!.needsUpdate = true;
  }
  bolt(x: number, z: number, x2: number, z2: number, color: T.ColorRepresentation = '#8fd3ff') {
    const c = hot(color, 3);
    for (let k = 0; k < 2; k++) { let p = [x, 1.1, z]; for (let i = 1; i <= 7; i++) { const f = i / 7, j = i < 7 ? 0.45 : 0, q = [x + (x2 - x) * f + (Math.random() - 0.5) * j, 1.1 + (Math.random() - 0.5) * j, z + (z2 - z) * f + (Math.random() - 0.5) * j]; this.seg(p[0], p[1], p[2], q[0], q[1], q[2], k ? 0.03 : 0.07, c); p = q; } }
    this.light(x2, 1.5, z2, color, 30, 0.18);
  }
  pillar(x: number, z: number, r: number, color: T.ColorRepresentation, dur = 0.55, h = 22) {
    const m = new T.MeshBasicMaterial({ color: hot(color, 1.5), transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, toneMapped: false }), g = new T.CylinderGeometry(1, 1, h, 20, 1, true), o = new T.Mesh(g, m);
    o.position.set(x, h / 2, z);
    this.temp(o, dur, k => { const s = r * (1 - k * k) * (k < 0.1 ? k * 10 : 1); o.scale.set(s, 1, s); m.opacity = 0.42 * (1 - k); }, () => { m.dispose(); g.dispose(); });
  }
  light(x: number, y: number, z: number, color: T.ColorRepresentation, i = 60, dur = 0.35) { const s = this.lights.reduce((a, b) => (a.t / a.dur > b.t / b.dur ? a : b)); s.l.position.set(x, y, z); s.l.color.set(color); s.i = i; s.t = 0; s.dur = dur; }
  boom(x: number, z: number, r: number, color: T.ColorRepresentation) { this.ring(x, z, r * 1.15, color, 0.5); this.burst(x, 0.7, z, color, 34, r * 3.6, 0.13, { life: 0.6 }); this.burst(x, 0.6, z, '#ffffff', 10, r * 2.2, 0.09, { life: 0.35 }); this.light(x, 2, z, color, 120, 0.45); this.shake = Math.max(this.shake, 0.32); }
  clear() { for (const t of this.temps) { this.group.remove(t.o); t.free(); } this.temps = []; for (const b of this.bits) b.life = 0; this.shake = 0; }
  update(dt: number) {
    const m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), p = new T.Vector3(), s = new T.Vector3();
    for (let i = 0; i < N; i++) {
      const b = this.bits[i];
      if (b.life <= 0 && b.s === 0) continue;
      b.life -= dt;
      if (b.life <= 0) { b.s = 0; this.mesh.setMatrixAt(i, m.makeScale(0, 0, 0)); continue; }
      b.vy -= b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      if (b.y < 0.05 && b.g > 0) { b.y = 0.05; b.vy *= -0.35; b.vx *= 0.6; b.vz *= 0.6; }
      this.mesh.setMatrixAt(i, m.compose(p.set(b.x, b.y, b.z), q.setFromEuler(e.set(b.x * 3, b.life * 9, b.z * 3)), s.setScalar(b.s * Math.min(1, (b.life / b.max) * 1.8))));
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 240; i++) if (this.segLife[i] > 0 && (this.segLife[i] -= dt) <= 0) { this.segs.setMatrixAt(i, new T.Matrix4().makeScale(0, 0, 0)); this.segs.instanceMatrix.needsUpdate = true; }
    this.temps = this.temps.filter(t => { t.t += dt; if (t.t >= t.dur) { this.group.remove(t.o); t.free(); return false; } t.up(t.t / t.dur); return true; });
    for (const l of this.lights) { l.t += dt; l.l.intensity = l.t < l.dur ? l.i * (1 - l.t / l.dur) : 0; }
    this.shake = Math.max(0, this.shake - dt * 1.1);
  }
}
