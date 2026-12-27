import * as T from 'three';
import { noise, smooth, lerp, clamp, rng } from './util.js';
export const LH = 3, CELL = 4, SEA = -0.9, RADIUS = 72;
// Places of interest. Each sits on a flattened terrace so buildings line up with the grid.
export const POIS = [
  { name: 'Tidewick', x: 2, z: 42, r: 15, level: 0 },
  { name: 'Lantern Rise', x: -2, z: -42, r: 13, level: 2 },
  { name: 'Rustyard', x: 42, z: -4, r: 14, level: 1 },
  { name: 'Glasshouse', x: -42, z: 2, r: 14, level: 1 },
];
const N = 176, HALF = N / 2;
const H = new Float32Array((N + 1) * (N + 1));
function raw(x, z) {
  const r = Math.hypot(x, z);
  let v = .15 + noise(x * .035 + 40, z * .035 + 9) * 1.75 + noise(x * .09, z * .09) * .22;
  v = lerp(v, 2.35, smooth(27, 13, r));
  for (const p of POIS) v = lerp(v, p.level + .35, smooth(p.r + 9, p.r - 1, Math.hypot(x - p.x, z - p.z)));
  const f = Math.floor(v);
  let h = (f + smooth(.68, 1, v - f)) * LH;
  h = lerp(h, 3, smooth(9.5, 6.2, r)); h = lerp(h, 1.2, smooth(5.4, 3.6, r));   // the vent
  const c = r + (noise(x * .06 + 7, z * .06) - .5) * 10;
  return lerp(h, -4, smooth(59, 74, c));
}
for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) H[j * (N + 1) + i] = raw(i - HALF, j - HALF);
export function height(x, z) {
  x = clamp(x + HALF, 0, N - .001); z = clamp(z + HALF, 0, N - .001);
  const i = x | 0, j = z | 0, u = x - i, v = z - j, k = j * (N + 1) + i, a = H[k], b = H[k + 1], c = H[k + N + 1], d = H[k + N + 2];
  return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
}
export const slope = (x, z) => Math.hypot(height(x + .5, z) - height(x - .5, z), height(x, z + .5) - height(x, z - .5));
export const LAVA_R = 4.3, LAVA_Y = 1.75;

const C = h => new T.Color(h);
const grassA = C(0x8fae3c), grassB = C(0xc9b04a), grassC = C(0x5f9146), cliff = C(0x4d4650), cliff2 = C(0x6d5c62), sand = C(0xf0cf97), ash = C(0x3a3238), path = C(0xb98d5c), wet = C(0x9c8a6d);
export function groundColor(x, z, out = new T.Color()) {
  const y = height(x, z), r = Math.hypot(x, z), n = noise(x * .12 + 3, z * .12), s = slope(x, z);
  out.copy(grassA).lerp(grassB, smooth(.45, .8, n)).lerp(grassC, smooth(.45, .1, n) * .8);
  for (const p of POIS) {
    const d = Math.hypot(x - p.x, z - p.z); out.lerp(path, smooth(p.r * .8, p.r * .25, d + noise(x * .5, z * .5) * 5) * .75);
    const l = Math.hypot(p.x, p.z), t = clamp((x * p.x + z * p.z) / l, 12, l), dl = Math.hypot(x - p.x / l * t, z - p.z / l * t);
    out.lerp(path, smooth(2.6, 1.2, dl + (noise(x * .4, z * .4) - .5) * 2) * .8);
  }
  out.lerp(C(0x7d6a52), smooth(20, 12, r + n * 5) * .6).lerp(ash, smooth(11.5, 8, r + n * 2));
  out.lerp(sand, smooth(-.02, -.35, y)); out.lerp(wet, smooth(SEA + .15, SEA - .3, y));
  out.lerp(n > .5 ? cliff : cliff2, smooth(.42, .75, s) * (y > -.3 ? 1 : 0));
  return out;
}
// How much of each scanned layer shows at a point: [dirt, rock, sand, ash]; grass is whatever is left.
export function layers(x, z) {
  const y = height(x, z), r = Math.hypot(x, z), n = noise(x * .12 + 3, z * .12), n2 = noise(x * .45, z * .45), s = slope(x, z);
  let dirt = smooth(.66, .86, n * .75 + n2 * .3);
  for (const p of POIS) {
    const d = Math.hypot(x - p.x, z - p.z); dirt = Math.max(dirt, smooth(p.r * .85, p.r * .3, d + n2 * 5) * .92);
    const l = Math.hypot(p.x, p.z), t = clamp((x * p.x + z * p.z) / l, 12, l), dl = Math.hypot(x - p.x / l * t, z - p.z / l * t); dirt = Math.max(dirt, smooth(2.7, 1, dl + (n2 - .5) * 2.4));
  }
  const ash = smooth(15, 9.5, r + (n2 - .5) * 7), sand = smooth(.05, -.4, y + (n2 - .5) * .35), rock = smooth(.38, .72, s + (n2 - .5) * .22) * smooth(-1.2, -.2, y);
  const o = [dirt, rock, sand, ash]; o[3] *= 1 - o[1]; o[2] *= 1 - o[1]; o[0] *= (1 - o[1]) * (1 - o[2]) * (1 - o[3]); return o;
}
export function buildTerrain(scene, tex) {
  const g = new T.PlaneGeometry(N, N, N, N).rotateX(-Math.PI / 2), p = g.attributes.position, w = new Float32Array(p.count * 4);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, H[Math.round(z + HALF) * (N + 1) + Math.round(x + HALF)]); w.set(layers(x, z), i * 4); }
  g.setAttribute('lay', new T.BufferAttribute(w, 4)); g.computeVertexNormals();
  const m = new T.MeshStandardMaterial({ roughness: 1, normalMap: tex.grass_n }), names = ['grass', 'dirt', 'rock', 'sand', 'ash'];
  m.onBeforeCompile = s => {
    for (const n of names) { s.uniforms[n + 'D'] = { value: tex[n + '_d'] }; s.uniforms[n + 'N'] = { value: tex[n + '_n'] }; }
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 lay;varying vec4 vL;varying vec3 vW;varying vec3 vWN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;vL=lay;vWN=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vL;varying vec3 vW;varying vec3 vWN;uniform sampler2D ${names.flatMap(n => [n + 'D', n + 'N']).join(',')};
float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
float n1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
vec2 rot(vec2 p){return vec2(p.x*.8-p.y*.6,p.x*.6+p.y*.8);}
vec2 gX,gY;vec3 tg(sampler2D t,vec2 p,float k){return textureGrad(t,p,gX*k,gY*k).rgb;}
vec3 two(sampler2D t,vec2 p,float k,float s){if(k<.02)return tg(t,p,s);if(k>.98)return tg(t,rot(p)*.61+.37,s*.61);return mix(tg(t,p,s),tg(t,rot(p)*.61+.37,s*.61),k);}   // breaks up visible tiling
vec4 gW;float gK;vec3 gN;vec3 gTw;float gH;float gPeb;
vec2 cXa,cYa,cXb,cYb,cXc,cYc;vec3 cliffT2(sampler2D t,vec2 a,vec2 b,vec2 c,vec3 w,float k){vec3 o=vec3(0.);if(w.z>.02)o+=textureGrad(t,c,cXc*k,cYc*k).rgb*w.z;if(w.x>.02)o+=textureGrad(t,a,cXa*k,cYa*k).rgb*w.x;if(w.y>.02)o+=textureGrad(t,b,cXb*k,cYb*k).rgb*w.y;return o;}
float peb(vec2 p,out float sh){vec2 c=floor(p),f=fract(p)-.5;float h=h1(c);vec2 o=(vec2(h1(c+3.1),h1(c+8.7))-.5)*.5;float r=.06+.15*pow(h1(c+5.3),2.),an2=h*6.3,cs=cos(an2),sn=sin(an2);vec2 e=mat2(cs,sn,-sn,cs)*(f-o);float d=length(e*vec2(1.,1.1+.7*h))*(1.+.16*sin(atan(e.y,e.x)*3.+h*9.)+.09*sin(atan(e.y,e.x)*5.));sh=smoothstep(r*1.9,r*.9,length(f-o+vec2(.05,.04)));return step(.70,h)*sqrt(max(0.,1.-d*d/(r*r)));}`)
      .replace('#include <color_fragment>', `
gK=smoothstep(.3,.7,n1(vW.xz*.13));vec3 vv=normalize(cameraPosition-vW);float Dc=distance(cameraPosition,vW),nearK=1.-smoothstep(8.,20.,Dc);vec2 uv=vW.xz*.32;
gX=dFdx(uv);gY=dFdy(uv);bool gr=vL.x<.995&&vL.y<.98,di=vL.x>.004,ro=vL.y>.004,sa=vL.z>.004,as=vL.w>.004;
if(nearK>0.){float h0=vL.x<.5?tg(grassN,uv,1.).b:tg(dirtN,uv*.9,.9).b;uv+=vec2(vv.x,vv.z)/max(vv.y,.35)*(h0-.55)*.022*nearK;}      // nearer grains hide further ones
vec3 an=abs(normalize(vWN));vec3 cw=max(an.xzy*vec3(1.,1.,.86)+vec3(.10,-.10,0.)*(n1(vW.xz*1.9+vW.y)-.5),0.);cw=pow(cw/max(cw.x,max(cw.y,cw.z)),vec3(22.));cw/=cw.x+cw.y+cw.z+1e-5;float bend=(n1(vW.xz*.22)-.5)*.5;vec2 r1=vec2(vW.z,vW.y+bend)*.21,r2=vec2(vW.x+.37,vW.y+bend)*.21;vec2 r3=vW.xz*.21+.13;cXc=dFdx(r3);cYc=dFdy(r3);cXa=dFdx(r1);cYa=dFdy(r1);cXb=dFdx(r2);cYb=dFdy(r2);
vec3 F=vec3(.5,.5,.6),ng=gr?two(grassN,uv,gK,1.):F,nd=di?two(dirtN,uv*.9,gK,.9):F,ns=sa?two(sandN,uv*.8,gK,.8):F,na=as?two(ashN,uv*.9,gK,.9):F;
vec3 cg=gr?two(grassD,uv,gK,1.):vec3(.1),cd=di?two(dirtD,uv*.9,gK,.9):vec3(0.),cs=sa?two(sandD,uv*.8,gK,.8):vec3(0.),ca=as?two(ashD,uv*.9,gK,.9):vec3(0.);
gW=clamp(vL*1.6-vec4(ng.b*.75)*(1.-vL),0.,1.);gW=smoothstep(0.,1.,gW);                                      // the lower layer shows through hollows first
float broad=n1(vW.xz*.06+4.),clump=n1(vW.xz*1.7)*.6+n1(vW.xz*4.3)*.4;
vec3 c=mix(cg,dot(cg,vec3(.34,.56,.10))*mix(vec3(.80,1.34,.40),vec3(1.12,1.30,.50),broad),.80)*1.5*(.68+.60*clump);
vec3 nm=ng;nm=mix(nm,nd,gW.x);nm=mix(nm,ns,gW.z);nm=mix(nm,na,gW.w);gH=nm.b;nm=nm*2.-1.;gTw=vec3(nm.x,0.,-nm.y)*1.25;
c=mix(c,cd*vec3(1.16,1.04,.90),gW.x);c=mix(c,cs*vec3(1.12,1.03,.88),gW.z);c=mix(c,ca*.72,gW.w);
gPeb=0.;float pm=(gW.x*.9+gW.w*.7+gW.z*.35)*(1.-gW.y)*nearK;if(pm>.02){float sh,sh2,on=step(.35,n1(vW.xz*.7)),p1=peb(vW.xz*3.1,sh)*on,p2=peb(vW.xz*8.3+4.,sh2);gPeb=max(p1,p2*.45)*pm;c*=1.-.45*max(sh*on,sh2*.6)*pm*step(gPeb,.01);c=mix(c,mix(vec3(.085,.068,.048),vec3(.17,.135,.095),h1(floor(vW.xz*3.1)))*(.75+.5*n1(vW.xz*37.)),step(.02,gPeb)*.85);}
if(ro){vec3 cn1=cliffT2(rockN,r1,r2,r3,cw,1.),cn2=cliffT2(rockN,r1*3.1+.2,r2*3.1+.6,r3*3.1,cw,3.1),cr=cliffT2(rockD,r1,r2,r3,cw,1.);float ch=cn1.b*.86+cn2.b*.14,strata=n1(vec2(vW.y*3.4+bend*3.,vW.x*.05+vW.z*.05));cr*=.50+1.35*cliffT2(rockD,r1*3.1+.2,r2*3.1+.6,r3*3.1,cw,3.1).g;cr*=.80+.40*n1(cw.x>cw.y?r1*140.:r2*140.);
cr=mix(vec3(dot(cr,vec3(.3,.6,.1))),cr,.46)*mix(vec3(.82,.78,.76),vec3(1.22,1.10,.96),strata)*mix(.34,1.12,smoothstep(.08,.7,ch));float ledge=smoothstep(.62,.80,n1(vW.xz*1.3)*.42+n1((cw.x>cw.y?r1:r2)*22.)*.38+.28*ch)*an.y;cr=mix(cr,vec3(.075,.09,.03)*(.5+cn2.b),ledge*.5);c=mix(c,cr*1.25,gW.y);gH=mix(gH,ch,gW.y);
vec2 q=(cn1.xy*2.-1.)*1.25+(cn2.xy*2.-1.)*.45;gTw=mix(gTw,vec3(q.x*(cw.y+cw.z),q.y*(1.-cw.z),q.x*cw.x-q.y*cw.z)*1.45,gW.y);}
c*=mix(mix(.5,1.,smoothstep(.05,.6,gH)),1.,gW.y);
c*=.86+.34*n1(vW.xz*.045+9.);float wet=smoothstep(-.35,-.95,vW.y);c*=1.-.45*wet;diffuseColor.rgb*=c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(.96,.80,gW.y)+.04*step(.02,gPeb),.35,smoothstep(-.35,-.95,vW.y));')
      .replace('#include <normal_fragment_maps>', `
vec3 wn=normalize(vWN);normal=normalize((viewMatrix*vec4(normalize(wn+gTw),0.)).xyz);
if(gPeb>.02){vec3 p=-vViewPosition,sx=dFdx(p),sy=dFdy(p),a=cross(sy,normal),b=cross(normal,sx);float h=gPeb*.022,d=dot(sx,a);normal=normalize(abs(d)*normal-sign(d)*(dFdx(h)*a+dFdy(h)*b));}`)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse*=mix(.5,1.,smoothstep(.0,.55,gH));');
  };
  const mesh = new T.Mesh(g, m); mesh.receiveShadow = true; scene.add(mesh);
  // sea
  const water = new T.ShaderMaterial({
    transparent: true, uniforms: { t: { value: 0 }, sun: { value: new T.Vector3(.5, .5, .5) }, fogC: { value: new T.Color() }, hor: { value: new T.Color() }, zen: { value: new T.Color() }, sunC: { value: new T.Color() }, lum: { value: 1 } },
    vertexShader: `varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`,
    fragmentShader: `uniform float t,lum;uniform vec3 sun,fogC,hor,zen,sunC;varying vec3 w;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){vec2 p=w.xz*.35;float D=distance(cameraPosition,w),q=1./(1.+D*.022);float a=n(p+t*.25),b=n(p*2.3-t*.35),d=n(p*.27+t*.06);vec3 N=normalize(vec3(((a-.5)*.3+(b-.5)*.22)*q+(d-.5)*.035+(n(p*7.+t*.9)-.5)*.26*q+(n(p*19.-t*1.4)-.5)*.16*q*q,1.,((n(p+9.-t*.2)-.5)*.3+(n(p*2.1+t*.3)-.5)*.22)*q+(n(p*.31-t*.05+4.)-.5)*.035+(n(p*8.3-t*.8)-.5)*.24*q+(n(p*17.+t*1.3)-.5)*.15*q*q));
vec3 V=normalize(cameraPosition-w);float fr=.02+.98*pow(1.-max(dot(N,V),0.),5.);float r=length(w.xz);vec3 R=reflect(-V,N);
vec3 sky=mix(hor,zen,1.-exp(-abs(R.y)*4.2));
vec3 c=mix(vec3(.05,.17,.165),vec3(.010,.050,.075),smoothstep(66.,96.,r))*lum;c=mix(c,sky,clamp(fr,0.,.85));
c+=sunC*1.3*pow(max(dot(R,sun),0.),mix(120.,620.,q))*1.1;
float edge=r+(n(w.xz*.12)-.5)*7.;float foam=smoothstep(.6,.95,sin(edge*1.1-t*1.1)*.5+.5)*smoothstep(74.,66.,r)*smoothstep(.42,.72,n(p*5.+t*.3)*.6+n(p*13.-t*.4)*.4);c=mix(c,vec3(.8,.78,.74)*lum,foam*.55);
c=mix(c,fogC,smoothstep(140.,560.,D)*.9);gl_FragColor=vec4(c,mix(.7,.99,smoothstep(64.,82.,r)));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`
  });
  const sea = new T.Mesh(new T.CircleGeometry(600, 64).rotateX(-Math.PI / 2), water); sea.position.y = SEA; scene.add(sea);
  // molten vent
  const lava = new T.ShaderMaterial({
    uniforms: { t: water.uniforms.t }, vertexShader: `varying vec2 w;void main(){w=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float t;varying vec2 w;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){float a=n(w*1.1+vec2(t*.15,sin(t*.2)))*.6+n(w*2.7-t*.2)*.4;vec3 c=mix(vec3(.03,.012,.01),vec3(3.2,.55,.05),smoothstep(.36,.56,a));c=mix(c,vec3(9.,3.6,.7),smoothstep(.6,.78,a));gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`
  });
  const lm = new T.Mesh(new T.CircleGeometry(5.2, 40).rotateX(-Math.PI / 2), lava); lm.position.y = LAVA_Y; scene.add(lm);
  return { mesh, water, sea };
}
export function buildGrass(scene, time, density = 1, blocked = () => false) {
  const g = new T.BufferGeometry(), v = [], c = [], n = [], push = (x, y, z, k) => { v.push(x, y, z); c.push(k, k, k); n.push(0, 1, 0); };
  for (let k = 0; k < 9; k++) { // blades that arch over in three smooth steps
    const a = k * 2.4, r = .03 + .17 * ((k * 7 % 10) / 10), x = Math.cos(a) * r, z = Math.sin(a) * r, hh = .2 + .035 * (k * 5 % 6), w = .0085, dx = Math.cos(a * 1.7) * w, dz = Math.sin(a * 1.7) * w, lx = Math.cos(a * 2.3) * .05, lz = Math.sin(a * 2.3) * .05, m = .55 * hh;
    const at = [[0, 1], [.38, .92], [.72, .62]].map(([u, t]) => [x + lx * 1.7 * u * u, hh * (u - .10 * u * u), z + lz * 1.7 * u * u, dx * t, dz * t, .42 + .8 * u]), P = (q, e) => push(q[0] + q[3] * e, q[1], q[2] + q[4] * e, q[5]);
    for (let u = 0; u < 2; u++) { const A = at[u], B = at[u + 1]; P(A, -1); P(A, 1); P(B, 1); P(A, -1); P(B, 1); P(B, -1); } P(at[2], -1); P(at[2], 1); push(x + lx * 1.7, hh * .9, z + lz * 1.7, 1.22);
  }
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
  const m = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .7 }); { const L = v.length / 9 | 0, e = []; for (let i = 0; i < L; i++) e.push(...[[-1, 1, 1], [-1, 1, -1], [-1, 1, 1], [-1, 1, -1], [-1, 1, 0]][i % 5]); g.setAttribute('edge', new T.Float32BufferAttribute(e, 1)); }
  m.onBeforeCompile = s => {
    s.uniforms.t = time; s.vertexShader = 'uniform float t;attribute float edge;varying vec4 vB;varying vec2 vE;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
vec3 ip=vec3(instanceMatrix[3]);float sw=sin(t*1.6+ip.x*.35+ip.z*.22)*.16+sin(t*3.3+ip.x*.9)*.05;float bend=position.y*position.y*9.;transformed.x+=sw*bend*.5;transformed.z+=sw*bend*.22;
float far=distance(ip,cameraPosition);transformed*=(1.-smoothstep(46.,62.,far))*smoothstep(.45,1.7,far); // blades right in front of the lens fold awayvB=vec4(ip.xz+position.xz*7.,position.y,edge);vec3 sd=normalize(vec3(position.x+.001,.0,position.z));vE=(mat3(instanceMatrix)*sd).xz;`);
    s.fragmentShader = 'varying vec4 vB;varying vec2 vE;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
{float h=clamp(vB.z*2.6,0.,1.),v=fract(sin(dot(floor(vB.xy*3.),vec2(12.9,78.2)))*437.5),rib=1.-smoothstep(.0,.35,abs(vB.w));diffuseColor.rgb*=mix(vec3(.55,.62,.45),mix(vec3(1.12,1.2,.82),vec3(1.12,1.12,.66),v),h);diffuseColor.rgb*=1.+.28*rib-.18*smoothstep(.6,1.,abs(vB.w))+.12*sin(vB.z*220.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.33,.14),smoothstep(.75,1.,h)*step(.6,v)*.3);}`)
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal+(viewMatrix*vec4(vE.x*.55+vB.w*.25,0.,vE.y*.55,0.)).xyz);')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*.16*clamp(vB.z*3.,0.,1.)*pow(max(dot(normalize(vViewPosition),-directionalLights[0].direction)*.5+.5,0.),4.);
#endif`); // light both sides alike
  };
  const R = rng(5), M = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), p = new T.Vector3(), s = new T.Vector3(), col = new T.Color(), cells = new Map(), C = 12;
  const max = 26000 * density | 0; let i = 0, tries = 0;
  while (i < max && tries++ < max * 5) {
    const x = (R() - .5) * 132, z = (R() - .5) * 132, y = height(x, z), l = layers(x, z), bare = l[0] + l[1] * 2 + l[2] * 1.4 + l[3] * 1.5;
    if (y < -.1 || bare > .25 + R() * .55 || noise(x * .15 + 50, z * .15) < .2 + R() * .15 || blocked(x, z)) continue;
    q.setFromAxisAngle(up, R() * 6.28); const k = .65 + R() * .8, dry = noise(x * .06 + 4, z * .06) * .8 + R() * .3;
    M.compose(p.set(x, y - .02, z), q, s.set(k * 1.25, k, k * 1.25)); col.setRGB(.17 + dry * .2, .21 + dry * .11, .055 + dry * .03).multiplyScalar(.85 + R() * .4);
    const key = Math.floor(x / C) + ',' + Math.floor(z / C); let c = cells.get(key); if (!c) cells.set(key, c = { m: [], c: [], x: (Math.floor(x / C) + .5) * C, z: (Math.floor(z / C) + .5) * C }); c.m.push(...M.elements); c.c.push(col.r, col.g, col.b); i++;
  }
  return [...cells.values()].map(c => { const n = c.m.length / 16, mesh = new T.InstancedMesh(g, m, n); mesh.instanceMatrix.array.set(c.m); mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(c.c), 3); mesh.computeBoundingSphere(); mesh.receiveShadow = true; mesh.full = n; mesh.cx = c.x; mesh.cz = c.z; scene.add(mesh); return mesh; }); // small patches, so off-screen grass costs nothing
}
// Thick short grass, clover and wildflowers that fill the ground around the camera. One patch wraps round as you move, so it costs the same anywhere on the island.
export function buildField(scene, time, blocked) {
  const W = N + 1, d = new Uint16Array(W * W * 4), hf = T.DataUtils.toHalfFloat, S = 32;
  for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { const x = i - HALF, z = j - HALF, y = H[j * W + i], l = layers(x, z), k = (j * W + i) * 4, bare = l[0] + l[1] * 2 + l[2] * 1.4 + l[3] * 1.5; d[k] = hf(y); d[k + 1] = hf(blocked(x, z, .05) || y < -.25 ? 0 : clamp(1.4 - bare * 1.5, 0, 1)); d[k + 2] = hf(noise(x * .06 + 4, z * .06)); d[k + 3] = hf(1); }
  const map = new T.DataTexture(d, W, W, T.RGBAFormat, T.HalfFloatType); map.magFilter = map.minFilter = T.LinearFilter; map.needsUpdate = true;
  const uni = { t: time, uMap: { value: map }, uC: { value: new T.Vector3() } }, R = rng(91), out = [];
  const make = (tris, cap, flower) => { // tris: [x,y,z,edge,part] per vertex; part 0 blade, 1 petal, 2 heart
    const g = new T.InstancedBufferGeometry(), p = [], a = [], n = []; for (const v of tris) { p.push(v[0], v[1], v[2]); a.push(v[3], v[4]); n.push(0, 1, 0); }
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('kind', new T.Float32BufferAttribute(a, 2));
    const o = new Float32Array(cap * 4); for (let i = 0; i < cap; i++) { o[i * 4] = R() * S; o[i * 4 + 1] = R() * S; o[i * 4 + 2] = R() * 6.283; o[i * 4 + 3] = R(); } g.setAttribute('seat', new T.InstancedBufferAttribute(o, 4)); g.instanceCount = cap;
    const m = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .75 });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, uni); s.vertexShader = 'uniform float t;uniform sampler2D uMap;uniform vec3 uC;attribute vec2 kind;attribute vec4 seat;varying vec4 vF;varying vec3 vT;\n' + s.vertexShader.replace('#include <begin_vertex>', `
vec2 c0=uC.xz-${(S / 2).toFixed(1)};vec2 at=c0+mod(seat.xy-c0,${S.toFixed(1)});vec4 gd=texture2D(uMap,(at+${(HALF + .5).toFixed(1)})/${W.toFixed(1)});vec2 ex=vec2(${(1 / W).toFixed(7)},0.);
float sx=texture2D(uMap,(at+${(HALF + .5).toFixed(1)})/${W.toFixed(1)}+ex.xy).r-gd.r,sz=texture2D(uMap,(at+${(HALF + .5).toFixed(1)})/${W.toFixed(1)}+ex.yx).r-gd.r;
float rr=length(at-uC.xz),k=smoothstep(.12,.7,gd.g-seat.w*.2)*(1.-smoothstep(${(S / 2 - 6).toFixed(1)},${(S / 2 - .5).toFixed(1)},rr))*(1.-smoothstep(.7,1.1,length(vec2(sx,sz))));k*=(.8+.75*fract(seat.w*17.3))*smoothstep(.35,1.5,distance(vec3(at.x,gd.r+.15,at.y),cameraPosition));${flower ? 'k*=step(.52,gd.b+.35*fract(seat.w*31.7));' : ''}
float cs=cos(seat.z),sn=sin(seat.z);vec3 q=position*k;q.xz=mat2(cs,sn,-sn,cs)*q.xz;float sw=(sin(t*1.6+at.x*.35+at.y*.22)*.16+sin(t*3.3+at.x*.9)*.05)*q.y*q.y*9.;q.x+=sw*.5;q.z+=sw*.22;
vec3 transformed=vec3(at.x+q.x,gd.r+q.y-.012+sx*q.x+sz*q.z,at.y+q.z);if(k<.02)transformed=vec3(0.,-60.,0.);vF=vec4(kind,position.y,seat.w);vT=vec3(gd.b,normalize(vec2(q.x+.0001,q.z)));`);
      s.fragmentShader = 'varying vec4 vF;varying vec3 vT;\n' + s.fragmentShader.replace('#include <color_fragment>', `{float h=clamp(vF.z*4.5,0.,1.),v=fract(vF.w*43.7);vec3 base=mix(vec3(.105,.175,.034),vec3(.235,.235,.075),clamp(vT.x*.85+v*.3-.1,0.,1.));diffuseColor.rgb=base*mix(.50,1.40,h)*(1.+.25*(1.-smoothstep(0.,.4,abs(vF.x))));
if(vF.y>.5){float w=fract(vF.w*7.9);diffuseColor.rgb=vF.y>1.5?vec3(.75,.42,.04):w<.45?vec3(.78,.76,.68):w<.75?vec3(.74,.50,.05):vec3(.36,.24,.62);diffuseColor.rgb*=.72+.28*abs(vF.x);}}`)
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal+(viewMatrix*vec4(vT.y*.45,0.,vT.z*.45,0.)).xyz);')
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*.14*clamp(vF.z*5.,0.,1.)*pow(max(dot(normalize(vViewPosition),-directionalLights[0].direction)*.5+.5,0.),4.);
#endif`);
    }; m.customProgramCacheKey = () => 'field' + flower;
    const e = new T.Mesh(g, m); e.frustumCulled = false; e.receiveShadow = true; e.full = cap; scene.add(e); out.push(e);
  };
  const b = []; for (let i = 0; i < 11; i++) { const a = i * 2.4, r = .02 + .27 * ((i * 7 % 11) / 11), x = Math.cos(a) * r, z = Math.sin(a) * r, h = .10 + .022 * (i * 4 % 7), w = .0068, dx = Math.cos(a * 1.7) * w, dz = Math.sin(a * 1.7) * w, lx = Math.cos(a * 2.9) * .045, lz = Math.sin(a * 2.9) * .045, m = h * .55; const A = [x - dx, 0, z - dz, -1, 0], B = [x + dx, 0, z + dz, 1, 0], C = [x + dx * .8 + lx * .35, m, z + dz * .8 + lz * .35, 1, 0], D = [x - dx * .8 + lx * .35, m, z - dz * .8 + lz * .35, -1, 0], E = [x + lx * 1.3, h, z + lz * 1.3, 0, 0]; b.push(A, B, C, A, C, D, D, C, E); }
  make(b, 19000, 0);
  const f = []; for (const [ox, oz, h] of [[0, 0, .24], [.07, .04, .19], [-.05, .06, .21]]) { f.push([ox - .003, 0, oz, -1, 0], [ox + .003, 0, oz, 1, 0], [ox, h, oz, 0, 0]); for (let i = 0; i < 6; i++) { const a = i * 1.047 + h * 20, c = Math.cos(a), s = Math.sin(a), l = .021, w = .0085; f.push([ox, h, oz, 0, 1], [ox + c * l - s * w, h + .005, oz + s * l + c * w, 1, 1], [ox + c * l + s * w, h + .005, oz + s * l - c * w, 1, 1]); } for (let i = 0; i < 4; i++) { const a = i * 1.571, c = .006; f.push([ox, h + .009, oz, 0, 2], [ox + Math.cos(a) * c, h + .004, oz + Math.sin(a) * c, 1, 2], [ox + Math.cos(a + 1.571) * c, h + .004, oz + Math.sin(a + 1.571) * c, 1, 2]); } }
  make(f, 1500, 1);
  return { center: uni.uC.value, density(q) { for (const e of out) e.geometry.instanceCount = e.full * Math.min(1, .3 + q * .55) | 0; } };
}
