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
vec3 two(sampler2D t,vec2 p,float k){return mix(texture2D(t,p).rgb,texture2D(t,rot(p)*.61+.37).rgb,k);}   // breaks up visible tiling
vec4 gW;float gK;vec2 gRock;vec3 gN;`)
      .replace('#include <color_fragment>', `
gK=smoothstep(.3,.7,n1(vW.xz*.13));vec2 uv=vW.xz*.32;vec3 an=abs(vWN);gRock=(an.x>an.z?vW.zy:vW.xy)*.22;
vec3 cg=two(grassD,uv,gK),cd=two(dirtD,uv*.9,gK),cr=texture2D(rockD,gRock).rgb*.62+texture2D(rockD,rot(gRock)*.37).rgb*.45,cs=two(sandD,uv*.8,gK),ca=two(ashD,uv*.9,gK);
float hg=dot(cg,vec3(.33));gW=clamp(vL*1.5-vec4(hg*.7)*(1.-vL),0.,1.);                                      // height-aware edges between layers
vec3 grassT=cg*mix(vec3(.80,.92,.52),vec3(1.12,1.02,.58),n1(vW.xz*.06+4.))*1.15;
vec3 c=grassT;c=mix(c,cd*vec3(1.02,.94,.84),gW.x);c=mix(c,cs*vec3(1.08,1.,.86),gW.z);c=mix(c,ca*.62,gW.w);cr=mix(vec3(dot(cr,vec3(.3,.6,.1))),cr,.62);c=mix(c,cr*vec3(.92,.9,.88),gW.y);
c*=.82+.36*n1(vW.xz*.045+9.);float wet=smoothstep(-.35,-.95,vW.y);c*=1.-.45*wet;diffuseColor.rgb*=c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(.96,.82,gW.y),.35,smoothstep(-.35,-.95,vW.y));')
      .replace('#include <normal_fragment_maps>', `
vec3 ng=two(grassN,uv,gK),nd=two(dirtN,uv*.9,gK),nr=texture2D(rockN,gRock).rgb,ns=two(sandN,uv*.8,gK),na=two(ashN,uv*.9,gK);
vec3 nm=ng;nm=mix(nm,nd,gW.x);nm=mix(nm,ns,gW.z);nm=mix(nm,na,gW.w);nm=mix(nm,nr,gW.y);nm=nm*2.-1.;
vec3 wn=normalize(vWN);vec3 tw=gW.y>.5?(an.x>an.z?vec3(0.,nm.y,nm.x):vec3(nm.x,nm.y,0.)):vec3(nm.x,0.,-nm.y);
normal=normalize((viewMatrix*vec4(normalize(wn+tw*.95),0.)).xyz);`);
  };
  const mesh = new T.Mesh(g, m); mesh.receiveShadow = true; scene.add(mesh);
  // sea
  const water = new T.ShaderMaterial({
    transparent: true, uniforms: { t: { value: 0 }, sun: { value: new T.Vector3(.5, .5, .5) }, fogC: { value: new T.Color() } },
    vertexShader: `varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`,
    fragmentShader: `uniform float t;uniform vec3 sun,fogC;varying vec3 w;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){vec2 p=w.xz*.35;float D=distance(cameraPosition,w),q=1./(1.+D*.022);float a=n(p+t*.25),b=n(p*2.3-t*.35),d=n(p*.27+t*.06);vec3 N=normalize(vec3(((a-.5)*.3+(b-.5)*.22)*q+(d-.5)*.07+(n(p*7.+t*.9)-.5)*.16*q*q,1.,((n(p+9.-t*.2)-.5)*.3+(n(p*2.1+t*.3)-.5)*.22)*q+(n(p*.31-t*.05+4.)-.5)*.07));
vec3 V=normalize(cameraPosition-w);float fr=.02+.98*pow(1.-max(dot(N,V),0.),5.);float r=length(w.xz);vec3 R=reflect(-V,N);
vec3 sky=mix(vec3(.62,.58,.52),vec3(.17,.27,.40),smoothstep(0.,.45,abs(R.y)));
vec3 c=mix(vec3(.05,.17,.165),vec3(.010,.050,.075),smoothstep(66.,96.,r));c=mix(c,sky,clamp(fr,0.,.85));
c+=vec3(6.,4.2,2.7)*pow(max(dot(R,sun),0.),mix(90.,340.,q))*.9;
float edge=r+(n(w.xz*.12)-.5)*7.;float foam=smoothstep(.6,.95,sin(edge*1.1-t*1.1)*.5+.5)*smoothstep(74.,66.,r)*smoothstep(.42,.72,n(p*5.+t*.3)*.6+n(p*13.-t*.4)*.4);c=mix(c,vec3(.8,.78,.74),foam*.55);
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
  for (let k = 0; k < 9; k++) { // curved two-segment blades
    const a = k * 2.4, r = .03 + .17 * ((k * 7 % 9) / 9), x = Math.cos(a) * r, z = Math.sin(a) * r, hh = .2 + .035 * (k * 5 % 6), w = .011, dx = Math.cos(a * 1.7) * w, dz = Math.sin(a * 1.7) * w, lx = Math.cos(a * 2.3) * .05, lz = Math.sin(a * 2.3) * .05, m = .55 * hh;
    push(x - dx, 0, z - dz, .42); push(x + dx, 0, z + dz, .42); push(x + dx * .8 + lx * .35, m, z + dz * .8 + lz * .35, .85);
    push(x - dx, 0, z - dz, .42); push(x + dx * .8 + lx * .35, m, z + dz * .8 + lz * .35, .85); push(x - dx * .8 + lx * .35, m, z - dz * .8 + lz * .35, .85);
    push(x - dx * .8 + lx * .35, m, z - dz * .8 + lz * .35, .85); push(x + dx * .8 + lx * .35, m, z + dz * .8 + lz * .35, .85); push(x + lx * 1.5, hh, z + lz * 1.5, 1.2);
  }
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
  const m = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .85 });
  m.onBeforeCompile = s => {
    s.uniforms.t = time; s.vertexShader = 'uniform float t;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
vec3 ip=vec3(instanceMatrix[3]);float sw=sin(t*1.6+ip.x*.35+ip.z*.22)*.16+sin(t*3.3+ip.x*.9)*.05;float bend=position.y*position.y*9.;transformed.x+=sw*bend*.5;transformed.z+=sw*bend*.22;
float far=distance(ip,cameraPosition);transformed*=1.-smoothstep(46.,62.,far);`);
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);'); // light both sides alike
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
