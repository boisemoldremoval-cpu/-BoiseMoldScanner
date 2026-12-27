// The day: a sun that crosses the sky while you play, dusk, moonlit night and dawn. Drives sunlight, sky, clouds, fog, sea, reflections and lamps.
import * as T from 'three';
import { lerp, clamp, damp, smooth } from './util.js';
export const rim = { value: 0 }; // edge light on the fighters: faint by day so they stand out in dark rooms, strong under the moon
export const lit = { value: 1 }; // how bright unlit effects such as smoke should be
// sun height in degrees: overhead colour, horizon colour, sunlight, its strength, haze
const KEYS = [
  [-16, [.016, .026, .058], [.045, .062, .105], [.4, .5, 1], 0, [.035, .046, .072]],
  [-6, [.040, .062, .150], [.200, .130, .160], [1, .30, .12], 0, [.110, .092, .120]],
  [-1.5, [.075, .115, .240], [.520, .250, .150], [1, .52, .32], .2, [.270, .190, .180]],
  [4, [.110, .180, .340], [.720, .420, .220], [1, .69, .47], 2.9, [.460, .350, .280]],
  [11, [.140, .240, .420], [.700, .560, .420], [1, .75, .52], 4.1, [.580, .500, .420]],
  [20, [.150, .275, .480], [.630, .600, .550], [1, .845, .67], 4.7, [.630, .600, .550]],
  [38, [.120, .270, .560], [.560, .640, .720], [1, .93, .83], 5.1, [.580, .610, .640]],
];
const FRAG = `uniform vec3 zen,hor,sunC,sun,moon;uniform float t,night,disc;varying vec3 vD;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
float fb(vec2 p){float a=0.,k=.5;for(int i=0;i<5;i++){a+=k*n2(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;k*=.5;}return a;}
void main(){vec3 d=normalize(vD);float y=max(d.y,0.),mu=max(dot(d,sun),0.),low=1.-smoothstep(.02,.45,sun.y);
vec3 c=mix(hor,zen,1.-exp(-y*4.2));float side=pow(mu*.5+.5*max(dot(normalize(d.xz+1e-4),normalize(sun.xz)),0.),3.);
c+=sunC*(pow(mu,6.)*.045+pow(mu,42.)*.10+pow(mu,420.)*.35)*smoothstep(-.02,.03,d.y+.03);c=mix(c,c*vec3(1.35,.92,.72),low*(1.-night)*side*exp(-y*5.)*.7);
if(night>.01&&d.y>0.){vec3 g=d*170.,q=floor(g);float s=h3(q),r=length(fract(g)-.5);c+=vec3(.75,.85,1.)*step(.9935,s)*smoothstep(.42,.05,r)*night*(.35+.9*fract(s*917.))*(.75+.25*sin(t*3.+s*900.))*smoothstep(.02,.22,d.y)*disc;c+=vec3(.05,.06,.10)*night*smoothstep(.30,.0,abs(dot(d,vec3(.52,.32,-.79))))*fb(d.xz*5.+d.y*3.);}
float m=dot(d,moon);if(m>.9){float r=acos(min(1.,m))/.026;vec3 e=normalize(cross(moon,vec3(0.,1.,0.)));vec2 p=vec2(dot(d,e),dot(d,cross(e,moon)))/.026;c+=vec3(.30,.40,.62)*night*(exp(-r*.32)*.16);c=mix(c,vec3(1.35,1.38,1.42)*(.55+.55*fb(p*1.7+5.))*night+c*(1.-night),smoothstep(1.,.93,r)*disc*night);}
c+=sunC*disc*9.*smoothstep(.99972,.99984,dot(d,sun))*smoothstep(-.012,.004,d.y);
if(d.y>.015){vec2 p=d.xz/(d.y+.14)*1.15+vec2(t*.006,t*.0035);float a=fb(p+fb(p*.7+7.)*.8),cov=smoothstep(.50,.78,a)*smoothstep(.015,.17,d.y);float thick=smoothstep(.55,.95,a),toward=fb(p+sun.xz*.16+fb(p*.7+7.)*.8);
vec3 shade=mix(hor,zen,.42)*.85+vec3(.012,.015,.022)*night,light=hor*.55+sunC*(.13+.16*pow(mu,5.))+vec3(.045,.056,.085)*night;vec3 cl=mix(light,shade,clamp(thick*.6+(toward-a)*2.6+.15,0.,1.));cl+=sunC*pow(mu,22.)*.28*(1.-thick);c=mix(c,cl,cov*.82);}
if(d.y<0.)c=mix(hor,vec3(.055,.055,.035)*(hor+zen+sunC*.35)*2.,smoothstep(0.,-.22,d.y));
gl_FragColor=vec4(c,1.);}`;
// Haze: thickens with distance, thins with height, and glows where you look towards the sun.
export function haze() {
  const C = T.ShaderChunk; C.fog_pars_vertex = C.fog_pars_vertex.replace('varying float vFogDepth;', 'varying float vFogDepth;varying float vFogY;'); C.fog_vertex = C.fog_vertex.replace('vFogDepth = - mvPosition.z;', 'vFogDepth=length(mvPosition.xyz);vFogY=dot(mvPosition.xyz,vec3(viewMatrix[1][0],viewMatrix[1][1],viewMatrix[1][2]));');
  C.fog_pars_fragment = C.fog_pars_fragment.replace('varying float vFogDepth;', 'varying float vFogDepth;varying float vFogY;');
  C.fog_fragment = `#ifdef USE_FOG
{float far=max(0.,vFogDepth-7.),dn=clamp(1.-(vFogY+cameraPosition.y-2.)*.045,.25,1.5),fk=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth-far*.0034*dn);vec3 fc=fogColor;
#if defined(STANDARD) && NUM_DIR_LIGHTS > 0
float mu=max(dot(normalize(-vViewPosition),directionalLights[0].direction),0.);fc+=directionalLights[0].color*(.035*pow(mu,3.)+.07*pow(mu,14.));
#endif
gl_FragColor.rgb=mix(gl_FragColor.rgb,fc,fk);}
#endif`;
}
export class Day {
  constructor(game) {
    this.g = game; const u = this.u = { zen: { value: new T.Color() }, hor: { value: new T.Color() }, sunC: { value: new T.Color() }, sun: { value: new T.Vector3(0, 1, 0) }, moon: { value: new T.Vector3(-.50, .60, -.62).normalize() }, t: { value: 0 }, night: { value: 0 }, disc: { value: 1 } };
    const mat = uni => new T.ShaderMaterial({ uniforms: uni, side: T.BackSide, depthWrite: false, depthTest: false, fog: false, vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: FRAG });
    this.mesh = new T.Mesh(new T.SphereGeometry(700, 32, 20), mat(u)); this.mesh.renderOrder = -20; this.mesh.frustumCulled = false; game.scene.add(this.mesh);
    this.small = new T.Scene(); this.small.add(new T.Mesh(new T.SphereGeometry(10, 24, 16), mat({ ...u, disc: { value: 0 } }))); this.pm = new T.PMREMGenerator(game.renderer);
    this.dir = new T.Vector3(); this.fog = new T.Color(); this.last = new T.Vector3(); this.bakedAt = -9; this.hour = 8.6; this.clock = 0;
    this.lamps = [0, 1].map(() => { const l = new T.PointLight(0xffa552, 0, 13, 1.7); game.scene.add(l); return l; }); this.seek = 0;
  }
  start(h) { this.hour = h ?? [5.9, 7.4, 9.5, 12, 14.5, 16.3, 17.3, 18.2, 21.5, 2][Math.random() * 10 | 0] + Math.random() * .5; this.bakedAt = -9; this.update(0); }
  get name() { const h = this.hour; return h < 5 || h >= 19.4 ? 'Night' : h < 6.8 ? 'Dawn' : h < 11 ? 'Morning' : h < 13.5 ? 'Midday' : h < 16.4 ? 'Afternoon' : h < 18.2 ? 'Golden hour' : 'Dusk'; }
  update(dt, run = true) {
    const g = this.g, u = this.u; if (run) this.hour = (this.hour + dt / (this.hour > 19.5 || this.hour < 5 ? 22 : 38)) % 24; this.clock += dt; u.t.value = this.clock; // an hour passes every 38 seconds, quicker through the night
    const a = (this.hour - 6) / 12 * Math.PI, s = u.sun.value.set(Math.cos(a), Math.sin(a) * .62, Math.sin(a) * .785).normalize(), e = Math.asin(s.y) * 57.3; let i = 0; while (i < KEYS.length - 2 && e > KEYS[i + 1][0]) i++;
    const A = KEYS[i], B = KEYS[i + 1], k = clamp((e - A[0]) / (B[0] - A[0]), 0, 1), mix = (c, n) => c.setRGB(lerp(A[n][0], B[n][0], k), lerp(A[n][1], B[n][1], k), lerp(A[n][2], B[n][2], k)); mix(u.zen.value, 1); mix(u.hor.value, 2); mix(this.fog, 5);
    const power = lerp(A[4], B[4], k), night = u.night.value = smooth(-3, -12, e), moon = smooth(-5, -11, e), L = g.sun; mix(u.sunC.value, 3).multiplyScalar(power);
    if (moon > 0) { this.dir.copy(u.moon.value); L.color.setRGB(.50, .66, 1); L.intensity = 3.4 * moon; } else { this.dir.copy(s); this.dir.y = Math.max(this.dir.y, .045); this.dir.normalize(); mix(L.color, 3); L.intensity = power; } // one light: the sun fades out below the horizon before the moon fades in
    this.dark = smooth(9, -4, e); rim.value = lerp(.30, 1, smooth(4, -9, e)); lit.value = lerp(1, .13, smooth(8, -9, e)); g.renderer.toneMappingExposure = lerp(.98, 1.95, smooth(6, -11, e)); { const dusk = smooth(16, 5, e) * smooth(-9, -1, e); g.scene.environmentIntensity = lerp(1.25, 8, smooth(4, -14, e)) * (1 + .75 * dusk); g.renderer.toneMappingExposure *= 1 + .32 * dusk; } // low sun: the sky carries more of the light this.mesh.position.copy(g.camera.position);
    const W = g.world.terrain.water.uniforms; W.sun.value.copy(this.dir); W.fogC.value.copy(this.fog); W.hor.value.copy(u.hor.value); W.zen.value.copy(u.zen.value); W.sunC.value.copy(L.color).multiplyScalar(L.intensity); W.lum.value = lit.value;
    const step = g.set.quality === 'low' ? .05 : .022; if (this.last.distanceTo(s) > step || this.bakedAt < 0) this.bake(); this.lights(dt);
  }
  bake() { const g = this.g, o = this.rt; this.last.copy(this.u.sun.value); this.bakedAt = 1; this.rt = this.pm.fromScene(this.small, 0, .1, 50, { size: 128 }); g.scene.environment = this.rt.texture; o?.dispose(); }
  lights(dt) { // the two nearest lanterns really light their surroundings
    const g = this.g, c = g.focus || g.camera.position; g.world.lampGlow.emissiveIntensity = lerp(1.6, 9, this.dark);
    if ((this.seek -= dt) <= 0) { this.seek = .4; const near = []; for (const o of g.world.props) if (!o.dead && (o.k === 'lamp' || o.k === 'table')) { const d = Math.hypot(o.x - c.x, (o.y - (c.y || 0)) * 2, o.z - c.z); if (d < 32) near.push([d, o]); } near.sort((p, q) => p[0] - q[0]); const want = near.slice(0, 2).map(q => q[1]); for (const o of want) if (!this.lamps.some(l => l.o === o)) { const f = this.lamps.find(l => !want.includes(l.o)); if (f) f.next = o; } for (const l of this.lamps) if (l.o && !want.includes(l.o)) l.off = true; }
    for (const l of this.lamps) { if (l.o?.dead) l.off = true; if (l.next && (l.off || !l.o) && l.intensity < .05) { const o = l.o = l.next, t = o.k === 'table', x = t ? -.42 : .42, y = t ? 1.05 : 2.3, cs = Math.cos(o.ry), sn = Math.sin(o.ry); l.next = null; l.off = false; l.position.set(o.x + x * cs, o.y + y, o.z - x * sn); } l.intensity = damp(l.intensity, l.off || !l.o ? 0 : lerp(1.2, l.o.k === 'table' ? 9 : 15, this.dark) * (1 + .05 * Math.sin(this.clock * 11 + l.position.x)), 9, dt); if (l.off && l.intensity < .05 && !l.next) { l.o = null; l.off = false; } }
  }
}
