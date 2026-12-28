// Surface detail painted at load time: tarnished metal, oiled walnut, woven cloth and skin grain.
import * as T from 'three';
import { rim } from './sky.js';
let pat, por, wal, wea;
export function pores() { // fine skin grain, so faces keep their texture up close
  if (por) return por; const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), d = x.createImageData(256, 256), h = new Float32Array(65536).fill(.62);
  for (let i = 0; i < 2600; i++) { const X = Math.random() * 256, Y = Math.random() * 256, r = 1 + Math.random() * 1.9, k = .1 + Math.random() * .3; for (let j = -4; j <= 4; j++) for (let l = -4; l <= 4; l++) h[(Y + j + 256 & 255) * 256 + (X + l + 256 & 255)] -= k * Math.exp(-(j * j + l * l) / r); }
  for (let i = 0; i < 65536; i++) { d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = Math.max(0, h[i]) * 255; d.data[i * 4 + 3] = 255; } x.putImageData(d, 0, 0); por = new T.CanvasTexture(c); por.wrapS = por.wrapT = T.RepeatWrapping; por.repeat.set(44, 44); por.anisotropy = 4; return por;
}
export function patina() { // tarnish: soft dark blotches and fine scratches shared by all the brass and copper
  if (pat) return pat; const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#f4f4f4'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 230; i++) { const r = 4 + Math.random() * 20, X = Math.random() * 256, Y = Math.random() * 256; for (const a of [-256, 0, 256]) for (const b of [-256, 0, 256]) { const g = x.createRadialGradient(X + a, Y + b, 0, X + a, Y + b, r), d = Math.random() < .75; g.addColorStop(0, d ? 'rgba(84,72,58,.11)' : 'rgba(255,255,255,.3)'); g.addColorStop(1, 'rgba(120,110,90,0)'); x.fillStyle = g; x.fillRect(X + a - r, Y + b - r, 2 * r, 2 * r); } }
  for (let i = 0; i < 150; i++) { x.strokeStyle = `rgba(${i % 2 ? '60,50,40' : '255,255,255'},.22)`; x.lineWidth = .6; const X = Math.random() * 256, Y = Math.random() * 256, a = Math.random() * 6; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + Math.cos(a) * 22, Y + Math.sin(a) * 22); x.stroke(); }
  pat = new T.CanvasTexture(c); pat.wrapS = pat.wrapT = T.RepeatWrapping; pat.colorSpace = T.SRGBColorSpace; return pat;
}
const tile = (c, rx = 1, ry = 1) => { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.repeat.set(rx, ry); return t; };
export function walnut() { // long grain with darker figure and a few pores
  if (wal) return wal; const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#d9c4ae'; x.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 420; i++) { const y = Math.random() * 256, a = 2 + Math.random() * 5, p = Math.random() * 6.28, d = Math.random() < .62; x.strokeStyle = d ? `rgba(52,26,12,${.08 + Math.random() * .26})` : `rgba(255,226,190,${.05 + Math.random() * .2})`; x.lineWidth = .5 + Math.random() * 2.2; x.beginPath(); for (let k = 0; k <= 32; k++) { const X = k * 16, Y = y + Math.sin(k / 32 * 6.283 + p) * a + Math.sin(k / 32 * 12.566 + p * 2) * a * .4; k ? x.lineTo(X, Y) : x.moveTo(X, Y); } x.stroke(); }
  for (let i = 0; i < 500; i++) { x.fillStyle = 'rgba(30,14,6,.4)'; x.fillRect(Math.random() * 512, Math.random() * 256, 3 + Math.random() * 9, .8); } return wal = tile(c);
}
export function weave() { if (wea) return wea; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#efe9dd'; x.fillRect(0, 0, 128, 128); for (let i = 0; i < 128; i += 4) for (let j = 0; j < 128; j += 4) { x.fillStyle = `rgba(90,74,50,${((i + j) / 4 % 2 ? .22 : .04) + Math.random() * .1})`; x.fillRect(i, j, 3, 3); } return wea = tile(c, 5, 5); }
export function finish(m) { const n = m.name; if (/^(gunsteel|gunbrass|worksteel)$/.test(n)) { m.map = m.roughnessMap = patina(); m.envMapIntensity = 1.15; if (n !== 'gunbrass' && !m.userData.warm) { m.userData.warm = true; m.color.multiply(new T.Color(1.22, 1.04, .82)); } } if (n === 'walnut') { m.map = walnut(); m.envMapIntensity = 1.1; } if (n === 'cloth') m.map = weave(); return m; }
// ---- living surfaces: loose parts that swing, cloth with weave and folds, skin with colour and lines
let clo;
let fea; export function feather() { // a cock feather: pale quill, barbs that sweep towards the tip and split where they have been ruffled
  if (fea) return fea; const W = 128, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), gap = []; for (let i = 0; i < 9; i++) gap.push([Math.random() < .5 ? -1 : 1, .12 + Math.random() * .8, .006 + Math.random() * .012]);
  for (const s of [-1, 1]) for (let i = 0; i < 620; i++) { const t = i / 620, g = gap.some(q => q[0] === s && Math.abs(q[1] - t) < q[2]), fluff = t < .14, len = 60 * Math.pow(Math.sin(Math.min(1, t * 1.25 + .10) * Math.PI * .5), .6) * Math.pow(Math.max(0, 1 - Math.pow(t, 5)), .5) * (.93 + Math.random() * .1) * (g ? .45 : 1), y = H * (.98 - t * .9), up = fluff ? (Math.random() - .3) * 46 : 34 + 16 * t; const k = .55 + Math.random() * .6; x.strokeStyle = `rgba(${170 * k | 0},${170 * k | 0},${170 * k | 0},${fluff ? .5 : .95})`; x.lineWidth = fluff ? .7 : 1.25; x.beginPath(); x.moveTo(W / 2, y); x.quadraticCurveTo(W / 2 + s * len * .55, y - up * .35, W / 2 + s * len, y - up); x.stroke(); }
  x.strokeStyle = '#c9a98a'; x.lineCap = 'round'; for (let i = 0; i < 30; i++) { x.lineWidth = 4.5 * (1 - i / 32); x.beginPath(); x.moveTo(W / 2, H * (1 - i / 30 * .95)); x.lineTo(W / 2, H * (1 - (i + 1) / 30 * .95)); x.stroke(); } fea = new T.CanvasTexture(c); fea.colorSpace = T.SRGBColorSpace; fea.anisotropy = 8; return fea;
}
export const weaveMap = () => clothMap();
function clothMap() { // R herringbone thread, G soft folds, B wear and dust; every channel tiles
  if (clo) return clo; const S = 512, d = new Uint8Array(S * S * 4), P = Math.PI * 2, W = []; for (let i = 0; i < 26; i++) W.push([Math.round((Math.random() - .5) * 7), Math.round(1 + Math.random() * 4), Math.random() * P, Math.random()]);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = x / S, v = y / S, i = (y * S + x) * 4; const col = Math.floor(x / 32) % 2, tw = ((col ? x : -x) + y + S * 4) % 8, thread = (tw < 4 ? .72 : .34) + (x % 32 < 2 ? -.18 : 0) + (Math.random() - .5) * .22;
    const wx = u + .035 * Math.sin(P * (2 * v + .3)) + .02 * Math.sin(P * (5 * v + u)), f = .5 + .5 * Math.sin(P * (3 * v + 1 * wx) + 1.6 * Math.sin(P * (2 * wx + v))), f2 = .5 + .5 * Math.sin(P * (7 * v - 2 * wx) + 1.2 * Math.sin(P * 3 * wx)), fold = Math.pow(f, 2.2) * .68 + Math.pow(f2, 3) * .32; let g = 0; for (const [a, b, p, k] of W) g += Math.sin(P * (a * u + b * v) + p) * (.4 + k); g = .5 + g / 14;
    d[i] = clampB(thread); d[i + 1] = clampB(fold); d[i + 2] = clampB(g); d[i + 3] = 255; }
  clo = new T.DataTexture(d, S, S); clo.wrapS = clo.wrapT = T.RepeatWrapping; clo.magFilter = T.LinearFilter; clo.minFilter = T.LinearMipmapLinearFilter; clo.generateMipmaps = true; clo.anisotropy = 4; clo.needsUpdate = true; return clo;
}
const clampB = v => Math.max(0, Math.min(255, v * 255));
const SWAY = ['#include <common>', `#include <common>
attribute vec2 _sway; uniform vec3 uSway[7]; uniform vec2 uFlut;
vec3 loosen(vec3 p){int c=int(_sway.x+.5);if(c==0)return p;vec3 d=uSway[c]*_sway.y;p+=d;p.y+=dot(d.xz,d.xz)*1.4;
if(c==3||c==1){float k=_sway.y*uFlut.y;p.z+=k*(sin(p.y*19.+uFlut.x*9.+p.x*13.)*.5+sin(p.y*31.+uFlut.x*15.)*.25);p.x+=k*.35*sin(p.y*17.+uFlut.x*8.);}return p;}`];
const LIFE = ['#include <common>', `#include <common>
uniform vec3 uBody[4];uniform vec4 uFlex;uniform float uBreath;
vec3 flesh(vec3 p){float ax=abs(p.x),l=step(0.,p.x);vec3 S=uBody[0],E=uBody[1],H=uBody[2],K=uBody[3];vec2 o=p.xz-vec2(0.,-.015);float cy=p.y-(S.y-.125);float c=exp(-cy*cy/.013)*smoothstep(S.x+.03,S.x-.05,ax);
p.xz+=normalize(o+vec2(0.,1e-4))*c*uBreath*vec2(.0045,.0085);p.y+=c*uBreath*.0025+uBreath*.0035*exp(-pow(p.y-S.y-.01,2.)/.004)*smoothstep(.30,.10,ax);
float m=ax-mix(S.x,E.x,.56),f=mix(uFlex.y,uFlex.x,l);vec2 a=vec2(p.y-E.y,p.z-E.z);p.yz+=a/max(length(a),.02)*exp(-m*m/.0036)*f*(.0035+.0065*smoothstep(-.02,.04,a.y))*step(H.y+.2,p.y);
float k=mix(uFlex.w,uFlex.z,l),n=p.y-(K.y-.11);vec2 b=vec2(p.x-sign(p.x)*K.x,p.z-K.z);p.xz+=b/max(length(b),.02)*exp(-n*n/.006)*k*.0045*step(p.y,K.y+.05);n=p.y-mix(H.y,K.y,.45);p.xz+=b/max(length(b),.03)*exp(-n*n/.014)*k*.0055*step(p.y,H.y);return p;}`];
export function shadowFor(u) { const m = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }); m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace(...SWAY).replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed=loosen(transformed);'); }; m.customProgramCacheKey = () => 'swayDepth'; return m; }
export function innerShadow() { // skin casts from just under its surface, so a cheek or temple never shades itself in patches
  const m = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed-=normal*.005*(1.-smoothstep(.060,.068,abs(position.x))*step(position.z,.085));'); }; m.customProgramCacheKey = () => 'innerDepth'; return m;
}
// kind: '' only swings, 'cloth' | 'hide' | 'skin' also get surface depth. marks: face landmarks in the bind pose
const FOLDS = `
uniform vec3 uJoint[4];uniform vec4 uFlex;uniform float uSuit;uniform float uCuff;uniform vec4 uWear;uniform vec4 uLegs;
vec3 crease(vec3 P,vec3 N,float h){vec3 X=dFdx(P),Y=dFdy(P),a=cross(Y,N),b=cross(N,X);float d=dot(X,a);return normalize(abs(d)*N-sign(d)*(dFdx(h)*a+dFdy(h)*b)+N*1e-12);}
float cre(float s,float a,float k,float w){return pow(.5+.5*sin(s*k+w),1.7)*(.55+.45*sin(a*2.+w*.6+1.));}
float folds(vec3 p,vec3 n,float nz){ // creases gather inside the elbows and knees, fan out from the armpits and hips, and stack above the boots
float ax=abs(p.x),left=step(0.,p.x);vec3 S=uJoint[0],E=uJoint[1],H=uJoint[2],K=uJoint[3];float eb=mix(uFlex.y,uFlex.x,left),kb=mix(uFlex.w,uFlex.z,left),h=0.;
float arm=smoothstep(S.x-.02,S.x+.05,ax)*step(1.,p.y+.2);float s=ax-E.x,a=atan(p.y-E.y,p.z-E.z);
h+=arm*exp(-s*s/.0070)*cre(s,a,205.,sin(a+.6)*2.1+nz*5.)*(.0016+.0042*eb);h+=arm*exp(-sq(s-.13)/.0022)*cre(s,a,260.,nz*6.+cos(a)*1.2)*.0016;h+=arm*(1.-smoothstep(.02,.2,s+.22))*cre(s,a,120.,a*1.5+nz*5.)*.0016;
vec2 q=vec2(ax-(S.x+.012),p.y-(S.y-.105));float r=length(q),t=atan(q.y,q.x);h+=exp(-r*r/.016)*smoothstep(.025,.085,r)*sq(.5+.5*sin(t*8.+nz*7.+r*34.))*.0028*step(H.y+.06,p.y);
float leg=1.-smoothstep(H.y-.06,H.y+.02,p.y);s=p.y-K.y;a=atan(p.x-sign(p.x)*K.x,p.z-K.z);
h+=leg*exp(-s*s/.0105)*cre(s,a,150.,cos(a)*2.4+nz*5.)*(.0018+.0046*kb);h+=leg*exp(-sq(p.y-uCuff-.045)/.0026)*cre(p.y,a,165.,sin(a*2.)*1.3+nz*4.)*.0040;
q=vec2(ax-.015,p.y-(H.y-.085));r=length(q);t=atan(q.y,q.x);h+=exp(-r*r/.021)*smoothstep(.03,.09,r)*sq(.5+.5*sin(t*7.+nz*7.+r*26.))*.0032*(1.-smoothstep(H.y+.03,H.y+.09,p.y));return h*smoothstep(.02,.06,p.y);}
`;
export const lens = { value: 1500 }; // pixels per metre at one metre, so hairs thinner than a pixel can fade instead of flickering
const FLOW = (beard) => `
vec3 hf=${beard ? 'normalize(vec3(sign(position.x),-.12,-.15))' : 'uHair.w>.5?normalize(uHair.xyz-position):normalize(vec3(0.,-(.3+2.2*smoothstep(.04,-.03,position.z)),-1.+.8*smoothstep(.04,-.03,position.z)))'};
${beard ? '' : 'if(uHair.w>.5&&distance(position,uHair.xyz)<.066){vec3 r=position-uHair.xyz;hf=normalize(cross(normalize(vec3(0.,.42,-.9)),r)*1.4-r);}'}
hf-=normal*dot(hf,normal);
#ifdef USE_SKINNING
hf=(skinMatrix*vec4(hf,0.)).xyz;
#endif
vHt=normalMatrix*hf;`;
export function tress(m, u, kind) { // hair: light slides along the strand in two bands, a pale one on the surface and a coloured one from inside (Kajiya-Kay with Marschner's shifts)
  const own = kind !== 'base'; m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.uniforms.uCloth = u.uCloth; s.uniforms.uRim = rim; s.uniforms.uLens = lens;
    s.vertexShader = 'varying vec3 vHt;varying vec3 vBp;varying vec2 vHu;uniform vec4 uHair;\n' + (kind === 'lock' ? 'attribute vec2 _sway;varying float vCov;uniform float uLens;\n' : '') + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n' + (kind === 'lock' ? 'vCov=_sway.y*uLens/max(-mvPosition.z,.05);' : '')).replace('#include <skinnormal_vertex>', '#include <skinnormal_vertex>\n' + FLOW(kind === 'beard')).replace('#include <begin_vertex>', '#include <begin_vertex>\nvBp=position;vHu=uv;' + (kind === 'beard' ? 'transformed-=normal*(uv.y==.05&&uv.x==.1?.0011:.00012);' : ''));
    s.fragmentShader = 'varying vec3 vHt;varying vec3 vBp;varying vec2 vHu;uniform sampler2D uCloth;uniform vec3 uTint;uniform vec3 uGlow;uniform float uRim;\n' + (kind === 'lock' ? 'varying float vCov;\n' : '') + s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n' + (own ? 'normal=normalize(vNormal);' : '')).replace('#include <map_fragment>', `#include <map_fragment>
float hv=${kind === 'beard' ? '.35+.3*vHu.x' : own ? 'vHu.x' : 'clamp(.5+(dot(texture2D(map,vMapUv).rgb,vec3(.333))/(dot(texture2D(map,vMapUv,4.5).rgb,vec3(.333))+.0015)-1.)*.85,0.,1.)'},ht=${own ? 'vHu.y' : '.35'};
${own ? 'diffuseColor.rgb=uTint*mix(.42,1.25,smoothstep(0.,.75,ht))*(.62+.76*hv)' + (kind === 'beard' ? '*(1.7+1.5*fract(vHu.x*5.7));if(vHu.y<.051&&abs(vHu.x-.1)<.001){float st=texture2D(uCloth,vec2(vBp.y*9.+abs(vBp.x)*1.5,vBp.x*1.2)).r;diffuseColor.rgb=uTint*(.35+1.5*st*st);}' : ';diffuseColor.a=smoothstep(.10,.80,vCov)*(1.-.85*smoothstep(.55,1.,ht))*smoothstep(0.,.14,ht)*(.62+.38*fract(hv*7.31));if(diffuseColor.a<.04)discard;') : 'diffuseColor.rgb=uTint*(.30+.95*hv*hv+.25*hv);'}`).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
{vec3 T=normalize(vHt),V=normalize(vViewPosition),L=directLight.direction,H=normalize(L+V);float j=(hv-.5)*.34;vec3 A=normalize(T+normal*(.10+j)),B=normalize(T-normal*(.16-j));float a=dot(A,H),b=dot(B,H);float wrap=saturate(dot(normal,L)*.75+.25),s1=pow(max(1.-a*a,0.),46.),s2=pow(max(1.-b*b,0.),11.);
reflectedLight.directDiffuse*=.8;reflectedLight.directSpecular=directLight.color*wrap*(vec3(${own ? kind === 'beard' ? '.010' : '.026' : '.007'})*s1+uGlow*${own ? '.060' : '.022'}*s2*(.4+.8*hv));
float back=pow(saturate(dot(V,-L)),4.);reflectedLight.directDiffuse+=directLight.color*uGlow*back*.05*ht;
vec3 U=normalize(vec3(0.,.9,.45));float e=dot(B,normalize(U+V));reflectedLight.indirectDiffuse+=(irradiance+iblIrradiance)*(uGlow*.05+.006)*pow(max(1.-e*e,0.),14.);}
#endif`).replace('#include <opaque_fragment>', '{float ed=1.-saturate(abs(dot(normal,normalize(vViewPosition))));outgoingLight+=uRim*(vec3(.10,.135,.21)*pow(ed,2.2)*.8+diffuseColor.rgb*vec3(.16,.18,.23));}\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => 'tress' + kind; return m;
}
export function iris(m, u) { // eyes: the iris sits behind a clear dome, dark at its rim, lit on the far side; the lid shades the white
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.uniforms.uRim = rim; s.vertexShader = 'varying vec3 vBp;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBp=position;');
    s.fragmentShader = 'varying vec3 vBp;uniform vec3 uEye;uniform vec3 uIris;uniform float uRim;uniform float uLid;\n' + s.fragmentShader.replace('#include <map_fragment>', `
vec2 ec=vMapUv.x+(1.-vMapUv.y)<.8?vec2(.291,.708):vec2(.705,.298);if(distance(vMapUv,vec2(.291,.708))<distance(vMapUv,vec2(.705,.298)))ec=vec2(.291,.708);else ec=vec2(.705,.298);
vec3 vd=normalize(vViewPosition),px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);vec2 ux=dFdx(vMapUv),uy=dFdy(vMapUv);vec3 n0=normalize(cross(px,py)),r1=cross(py,n0),r2=cross(n0,px);vec3 tu=r1*ux.x+r2*uy.x,tv=r1*ux.y+r2*uy.y;float im=inversesqrt(max(max(dot(tu,tu),dot(tv,tv)),1e-9));vec2 vt=vec2(dot(tu*im,vd),dot(tv*im,vd))/max(dot(n0,vd),.35);
vec2 e0=(vMapUv-ec)/.114;float r0=length(e0),inI=smoothstep(1.06,.94,r0);vec2 e1=e0-vt*.20*inI*(1.-r0*r0*.8);float rr=length(e1),an=atan(e1.y,e1.x);
vec3 sc=texture2D(map,vMapUv).rgb;float sl=dot(sc,vec3(.333));sc=mix(vec3(sl),sc,.75)*vec3(1.04,.99,.95);vec3 q=vBp-uEye;float ax=abs(q.x);
float fib=.5+.5*sin(an*46.+sin(an*7.)*3.+rr*4.)*.55+.25*sin(an*91.+rr*9.);vec3 ir=uIris*mix(.55,1.35,fib*smoothstep(.30,.75,rr));ir=mix(ir,ir*vec3(1.7,1.15,.60),smoothstep(.62,.36,rr)*.75);ir*=mix(1.,.16,smoothstep(.72,1.,rr));ir*=.75+.75*saturate(-e1.y*sign(1.)*.5+.35);ir=mix(vec3(.004),ir,smoothstep(.31,.37,rr));
vec3 col=mix(sc,ir,inI);col*=1.-.5*exp(-pow((r0-1.02)/.09,2.));
float vn=pow(1.-abs(2.*fract(sin(q.y*900.+sin(q.x*700.)*1.8)*.5+q.x*60.)-1.),7.)*smoothstep(.95,1.7,r0);col*=mix(vec3(1.),vec3(1.,.66,.60),vn*.35);col*=mix(vec3(1.),vec3(.86,.72,.66),smoothstep(1.25,2.3,r0)*(1.-inI));float lid=smoothstep(.0070,-.0015,q.y+uLid*.004),cor=smoothstep(.007,.014,abs(ax-.0305));col*=mix(vec3(.13,.10,.09),vec3(1.),lid);col*=mix(vec3(1.),vec3(.80,.60,.55),cor*(1.-inI));diffuseColor.rgb*=col;`).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directSpecular*=0.;reflectedLight.indirectSpecular*=0.;').replace('#include <opaque_fragment>', 'outgoingLight+=uRim*diffuseColor.rgb*vec3(.3,.34,.42);\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => 'iris'; return m;
}
export function lashes(m, u, soft) { // lower lashes are finer and paler than the upper ones; painted brows only shade the skin beneath the real hairs
  const brow = m.name === 'eyebrows'; m.onBeforeCompile = s => { s.uniforms.uEye = u.uEye; s.vertexShader = 'varying vec3 vBp;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBp=position;'); s.fragmentShader = 'varying vec3 vBp;uniform vec3 uEye;\n' + s.fragmentShader.replace('#include <alphatest_fragment>', (brow ? 'diffuseColor.a*=.55;' : `float lo=smoothstep(.001,-.003,vBp.y-uEye.y);${soft ? 'diffuseColor.a*=1.-.62*lo;' : 'if(lo>.5)discard;'}`) + '\n#include <alphatest_fragment>'); };
  m.customProgramCacheKey = () => 'lash' + brow + soft; return m;
}
export function dew(m, u) { // the wet surface of the eye: mirrors the sky and keeps one soft window of light
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
{vec3 V=normalize(vViewPosition),R=reflect(-V,normal),up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);vec3 W=normalize(up*.40+vec3(-.26,0.,.86));float d=dot(R,W),g=smoothstep(.976,.986,d)+.035*smoothstep(.80,.95,d);reflectedLight.indirectSpecular+=(irradiance+iblIrradiance)*1.5*max(g-.028*smoothstep(.80,.95,d),0.);}`); };
  m.customProgramCacheKey = () => 'dew'; return m;
}
export function living(m, u, kind, sway, marks) {
  const suit = kind === 'suit'; if (suit) kind = 'cloth'; const D = kind === 'cloth' || kind === 'hide' || kind === 'skin'; if (D) { u.uCloth ||= { value: clothMap() }; if (!m.bumpMap) { m.bumpMap = pores(); m.bumpScale = kind === 'hide' ? .5 : .12; } }
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u, marks || {}); if (sway) s.vertexShader = s.vertexShader.replace(...SWAY).replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed=loosen(transformed);'); s.vertexShader = s.vertexShader.replace(...LIFE).replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed=flesh(transformed);');
    if (!D) return; s.vertexShader = 'varying vec3 vBp;varying vec3 vBn;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBp=position;vBn=normal;');
    let f = 'float sq(float x){return x*x;}varying vec3 vBp;varying vec3 vBn;uniform sampler2D uCloth;' + (suit ? FOLDS : '') + (kind === 'skin' ? 'uniform vec3 uEye;uniform vec4 uTone;uniform vec3 uLines;uniform vec3 uKn[12];uniform float uFlush;\nvec3 crease(vec3 P,vec3 N,float h){vec3 X=dFdx(P),Y=dFdy(P),a=cross(Y,N),b=cross(N,X);float d=dot(X,a);return normalize(abs(d)*N-sign(d)*(dFdx(h)*a+dFdy(h)*b)+N*1e-12);}\n' : '') + `
float hash2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float lump(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 a;for(int k=0;k<4;k++){vec2 o=vec2(k&1,k>>1);vec2 q=i.xy+o;a[k]=mix(hash2(q+i.z*17.3),hash2(q+(i.z+1.)*17.3),f.z);}return mix(mix(a.x,a.y,f.x),mix(a.z,a.w,f.x),f.y);}
float freck(vec2 p){vec2 c=floor(p),f=fract(p);float h=hash2(c);vec2 o=.3+.4*vec2(hash2(c+7.),hash2(c+19.));return step(.62,h)*smoothstep(.12+.14*h,.04,length(f-o));}
vec3 tri(float k){vec3 w=pow(abs(normalize(vBn)),vec3(4.));w/=w.x+w.y+w.z;return texture2D(uCloth,vBp.zy*k).rgb*w.x+texture2D(uCloth,vBp.xz*k).rgb*w.y+texture2D(uCloth,vBp.xy*k).rgb*w.z;}\n` + s.fragmentShader;
    if (kind === 'cloth') f = f.replace('#include <map_fragment>', `#include <map_fragment>
vec3 fin=tri(5.5),big=tri(1.9);float nearK=1.-smoothstep(2.5,9.,vViewPosition.z);
${suit ? `float fh=folds(vBp,vBn,big.b-.5);diffuseColor.rgb*=mix(.84,1.12,smoothstep(.0002,.0040,fh))*.95;
#ifdef USE_MAP
if(uSuit>.5){vec2 w=vMapUv;float tr=max(step(.539,w.x)*step(w.x,.727)*step(w.y,.512),step(.305,w.x)*step(w.x,.482)*step(.466,w.y));float ln=abs(fract(w.x*72.)-.5),fw=fwidth(w.x*72.);vec3 leg=diffuseColor.rgb*vec3(.62,.66,.74)+vec3(.010);leg=mix(leg,vec3(.30,.255,.19),(1.-smoothstep(.045,.045+fw*1.2,ln))*.42*clamp(.25/max(fw,.01),.25,1.));vec3 jk=diffuseColor.rgb*vec3(1.22,1.10,.98)*(.86+.30*smoothstep(.45,.9,fin.r))*mix(vec3(1.),vec3(1.10,.98,.86),big.b);jk=mix(jk,uWear.rgb*dot(jk,vec3(.3,.6,.1))*7.,uWear.a);diffuseColor.rgb=mix(max(diffuseColor.r,diffuseColor.g)<.2?jk:diffuseColor.rgb,leg,tr);}
else if(vBp.y>1.02){ // shirting: fine stripes woven straight along every pattern piece
vec2 w=vMapUv;float sl=step(.53,w.x)*step(.55,w.y),co=max(step(.04,w.x)*step(w.x,.142)*step(.25,w.y)*step(w.y,.52),step(.435,w.x)*step(w.x,.48)*step(.28,w.y)*step(w.y,.56));float t=max(sl,co)>.5?w.y*118.:abs(vBp.x)>.195?w.x*118.:asin(clamp(vBp.x/.205,-1.,1.))*.205*92.,fw=fwidth(t),d=abs(fract(t)-.5),e=abs(fract(t+.5)-.5);
float a1=(1.-smoothstep(.13-fw*.6,.13+fw*.6,d))*clamp(.5/max(fw,.01),.0,1.),a2=(1.-smoothstep(.035-fw*.6,.035+fw*.6,e))*clamp(.3/max(fw,.01),0.,1.);
diffuseColor.rgb=mix(mix(vec3(.60,.53,.42),mix(vec3(.19,.045,.045),uWear.rgb,uWear.a),a1*.86),vec3(.30,.22,.15),a2*.7)*mix(.84,1.12,smoothstep(.0002,.0040,fh));}
else{float lm=dot(diffuseColor.rgb,vec3(.333));diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.082,.043,.024),uLegs.rgb,uLegs.a)*(.8+.3*big.b),.72*step(vBp.y,1.0));}
#endif
` : ''}diffuseColor.rgb*=mix(1.,.62+.72*fin.r,.35+.65*nearK)*${suit ? '(.7+.42*big.g)' : '(.86+.17*big.g)'}*(.92+.16*big.b);float mud=(1.-smoothstep(.04,.62,vBp.y+(big.b-.5)*.5));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.115,.082,.052)*(.7+.6*fin.r),mud*.6);`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{float hh=big.g*${suit ? '.006' : '.011'}+fin.r*.0007*nearK+0.;normal=perturbNormalArb(-vViewPosition,normal,vec2(dFdx(hh),dFdy(hh)),faceDirection);${suit ? 'normal=crease(-vViewPosition,normal,fh*mix(1.,.6,smoothstep(3.,12.,vViewPosition.z)));' : ''}}`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+.12-.2*big.b,.3,1.);').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n{float rim=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.);reflectedLight.indirectDiffuse+=diffuseColor.rgb*rim*.5*ambientLightColor+diffuseColor.rgb*rim*.05;}');
    if (suit) f = f.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nif(!gl_FrontFacing||!(dot(normal,normal)>.5))normal=normalize(cross(dFdx(-vViewPosition),dFdy(-vViewPosition))); // the inside of collars and cuffs');
    if (kind === 'hide') f = f.replace('#include <map_fragment>', `#include <map_fragment>
vec3 big=tri(3.1),wide=tri(1.3);float worn=smoothstep(.56,.8,big.b*.6+wide.g*.5);
diffuseColor.rgb*=.62+.62*wide.b;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.9+vec3(.035,.02,.01),worn*.55);float mud=1.-smoothstep(.015,.30,vBp.y+(wide.b-.5)*.32+(big.b-.5)*.12);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.125,.09,.058)*(.65+.7*big.g),mud*.72);`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{float hh=big.g*.0032;normal=perturbNormalArb(-vViewPosition,normal,vec2(dFdx(hh),dFdy(hh)),faceDirection);}`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(clamp(roughnessFactor*(1.05-.45*worn),.24,1.),.95,mud*.8);');
    if (kind === 'skin') f = f.replace('#include <map_fragment>', `#include <map_fragment>
vec3 q=vBp-uEye;float ax=abs(q.x),head=smoothstep(-.17,-.12,q.y)*step(-.2,q.z);vec3 mot=tri(9.);
float cheek=exp(-(sq(ax-.044)/.0005+sq(q.y+.036)/.0004))*step(-.03,q.z),nose=exp(-(q.x*q.x/.00022+sq(q.y+.036)/.00016))*step(.0,q.z);
float jawz=smoothstep(-.030,-.056,q.y)*smoothstep(-.135,-.105,q.y)*smoothstep(-.075,-.035,q.z),socket=exp(-(sq(ax-.031)/.00034+sq(q.y+.004)/.00013))*step(-.02,q.z);
diffuseColor.rgb*=.95+.1*mot.b;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.42,.42,.16)))*vec3(1.30,.90,.70),uTone.w*.30);diffuseColor.rgb*=mix(vec3(1.),vec3(.88,.775,.69),uTone.y);diffuseColor.rgb*=mix(vec3(1.),vec3(1.12,.80,.74),(cheek*.5+nose*.36+cheek*uFlush*.8+nose*uFlush*.4)*uTone.x*head*(.75+.5*mot.g));
float brow=smoothstep(.022,.05,q.y)*step(-.03,q.z)*head;diffuseColor.rgb*=mix(vec3(1.),vec3(1.02,1.,.90),brow*.6);float ear=smoothstep(.066,.074,ax)*smoothstep(-.065,-.045,q.y)*smoothstep(.055,.035,q.y)*head;diffuseColor.rgb*=mix(vec3(1.),vec3(1.10,.84,.78),ear*.7);
float lum=dot(diffuseColor.rgb,vec3(.333)),scalp=uTone.w*head*smoothstep(.085,.035,lum)*smoothstep(-.03,-.06,q.z)*smoothstep(-.045,-.015,q.y);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.020,.012,.008),scalp);
float kn=0.,nail=0.,kc=0.;{float hx=abs(vBp.x);if(hx>uKn[0].x-.06&&vBp.y>uKn[0].y-.06){float up=smoothstep(-.1,.45,vBn.y);for(int i=0;i<12;i++){vec3 d=vec3(hx,vBp.y,vBp.z)-uKn[i];float g=exp(-d.x*d.x/.000026)*smoothstep(.013,.006,abs(d.z));kn=max(kn,g*(i<4?.8:1.));if(i>3)kc+=g*pow(.5+.5*cos(d.x*2300.+sin(d.z*500.)*.7),3.);if(i>7)nail=max(nail,smoothstep(.009,.012,d.x)*smoothstep(.0068,.0050,abs(d.z))*up);}kn*=up;kc*=up;}}diffuseColor.rgb*=mix(vec3(1.),vec3(1.05,.80,.74),kn*.55);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.18,1.02,1.),nail*.5);
float hairs=smoothstep(.42,.7,texture2D(uCloth,vBp.xy*37.+vBp.zz*11.).r);diffuseColor.rgb*=mix(vec3(1.),vec3(.70,.72,.76)-.16*hairs,jawz*uTone.y*head);
float fr=(freck(q.xy*260.)+.7*freck(q.xy*410.+3.))*uTone.z*step(ax,.07)*smoothstep(-.07,-.03,q.y)*smoothstep(.015,-.005,q.y)*head;diffuseColor.rgb*=1.-.2*fr;diffuseColor.rgb*=1.-.08*socket*head;
{diffuseColor.rgb*=mix(vec3(1.),vec3(.99,1.,1.10),uTone.y);float fz=step(-.02,q.z)*head,bl=lump(vBp*190.)*.6+lump(vBp*430.+7.)*.4;diffuseColor.rgb*=mix(vec3(.95,1.02,1.05),vec3(1.05,.955,.96),smoothstep(.25,.75,bl)*head+.5*(1.-head)); // blood under the skin is never even
float bag=exp(-(sq(ax-.030)/.00016+sq(q.y+.0135)/.00003)),crs=exp(-(sq(ax-.032)/.00016+sq(q.y-.0125)/.0000032)),lash=exp(-(sq(ax-.032)/.00012+sq(q.y-.0062)/.0000045)),wing=exp(-(sq(ax-.017)/.00002+sq(q.y+.043)/.00005)),und=exp(-(q.x*q.x/.0003+sq(q.y+.083)/.000022));
diffuseColor.rgb*=mix(vec3(1.),vec3(.80,.68,.72),bag*fz*mix(.42,.62,uTone.y));diffuseColor.rgb*=1.-fz*(.34*crs+.38*lash+.20*wing+.16*und);
vec2 bp2=vec2(ax-q.z*.9,q.y)*1150.;vec2 bc=floor(bp2),bf=fract(bp2);float bh=hash2(bc),nz=1.-smoothstep(.25,.7,fwidth(bp2.y));float beard=max(jawz,exp(-(q.x*q.x/.0006+sq(q.y+.056)/.00006))*fz)*(1.-exp(-(q.x*q.x/.0005+sq(q.y+.072)/.00006)))*uTone.y*head;
float dot1=step(.30,bh)*smoothstep(.36,.10,length((bf-.3-.4*vec2(hash2(bc+3.),hash2(bc+11.)))*vec2(1.,.62)));diffuseColor.rgb*=1.-beard*mix(.20,.62*dot1,nz);
vec2 ms=uTone.y>.5?vec2(-.041,-.022):vec2(.027,-.058);diffuseColor.rgb*=1.-.55*smoothstep(.0013,.0006,length(q.xy-ms))*fz;}`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{float top=smoothstep(.026,.036,q.y)*smoothstep(.078,.06,q.y)*smoothstep(.06,.03,ax)*step(.0,q.z),mid=smoothstep(.016,.006,abs(ax-.0075)*2.)*smoothstep(.0,.014,q.y)*smoothstep(.04,.026,q.y)*step(.0,q.z);
float fold=smoothstep(.006,.0,abs(ax-(.021+(-.028-q.y)*.42)))*smoothstep(-.026,-.036,q.y)*smoothstep(-.072,-.056,q.y)*step(-.01,q.z),crow=smoothstep(.046,.052,ax)*smoothstep(.066,.058,ax)*smoothstep(.018,.006,abs(q.y+.002));
float wz=step(-.02,q.z),bag=exp(-(sq(ax-.030)/.00013+sq(q.y+.0125)/.000016)),und=exp(-(sq(ax-.029)/.00016+sq(q.y+.0195)/.000010)),hol=exp(-(sq(ax-.050)/.00022+sq(q.y+.060)/.00030)),bone=exp(-(sq(ax-.050)/.00022+sq(q.y+.024)/.00010)),crs=exp(-(sq(ax-.032)/.00018+sq(q.y-.0125)/.0000030));
float hh=wz*(mix(.0002,.0006,uTone.y)*bag-mix(.00025,.0006,uTone.y)*und-mix(.0010,.0030,uTone.y)*hol+mix(.0008,.0012,uTone.y)*bone-.0006*crs)-.00085*top*(.12+.22*uTone.y+uLines.x)*pow(.5+.5*sin(q.y*560.+sin(q.x*50.)*.8),3.)-.0011*mid*uLines.y*pow(.5+.5*cos((ax-.0075)*700.),2.)-.0011*fold*(.35+.45*uTone.y+uLines.z)-.0006*crow*(uLines.z+.3*uTone.y)*pow(.5+.5*sin(q.y*700.),3.);
normal=perturbNormalArb(-vViewPosition,normal,vec2(dFdx(hh),dFdy(hh)),faceDirection);
float nr=1.-smoothstep(1.2,3.5,vViewPosition.z);float lipz=exp(-(q.x*q.x/.00055+sq(q.y+.071)/.00010))*step(.0,q.z);float por=texture2D(bumpMap,vBumpMapUv).r;float ch=(por*.000045+tri(23.).b*.00010+tri(71.).b*.00004)*(1.-lipz)*(1.-nail)-lipz*.00008*(.4+mot.g)*pow(.5+.5*sin(q.x*2400.+sin(q.y*420.+q.x*700.)*1.6),2.)-kc*.00017;normal=mix(normal,crease(-vViewPosition,normal,ch),nr);}`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
{float oil=exp(-(q.x*q.x/.0006))*smoothstep(-.05,-.02,q.y)*step(.0,q.z)*head,lip=exp(-(q.x*q.x/.0006+sq(q.y+.071)/.00006))*step(.0,q.z);roughnessFactor=clamp(roughnessFactor-.16*oil-.26*lip-.32*nail+(mot.b-.5)*.16+scalp*.4,.3,1.);}`).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
{vec3 L=directLight.direction,V=normalize(vViewPosition),H=normalize(L+V),C=mix(directLight.color,directionalLights[0].color,.2);float nl=dot(normal,L);vec3 tint=mix(vec3(.62,.16,.08),vec3(.36,.17,.10),uTone.w);
vec3 wrapL=smoothstep(vec3(-.42,-.16,-.10),vec3(.30,.22,.2),vec3(nl))*smoothstep(.55,.0,nl);reflectedLight.directDiffuse+=diffuseColor.rgb*tint*wrapL*.085*C;
float nh=saturate(dot(normal,H)),fr2=.03+.97*pow(1.-saturate(dot(V,H)),5.);reflectedLight.directSpecular*=.82;reflectedLight.directSpecular+=C*saturate(nl)*fr2*(1.-scalp)*pow(nh,95.)*.62*(.35+1.1*texture2D(bumpMap,vBumpMapUv).r)*(head*.6+.4);
float thru=ear+.35*nose;reflectedLight.directDiffuse+=directionalLights[0].color*thru*pow(saturate(dot(V,-normalize(L+normal*.35))),2.)*vec3(.20,.035,.015)*.6;}
#endif`);
    s.uniforms.uRim = rim; f = 'uniform float uRim;\n' + f.replace('#include <opaque_fragment>', `${kind === 'skin' ? '{vec3 q=vBp-uEye;outgoingLight*=1.-.8*exp(-(q.x*q.x/.0007+sq(q.y+.071)/.00005))*step(-.01,q.z)*smoothstep(.55,.9,abs(normalize(vBn).y));}' : ''}{float ed=1.-saturate(dot(normal,normalize(vViewPosition)));outgoingLight+=uRim*(vec3(.10,.135,.21)*pow(ed,2.2)+diffuseColor.rgb*vec3(.16,.18,.23));}\n#include <opaque_fragment>`);
    s.fragmentShader = f; }; m.customProgramCacheKey = () => 'live2' + kind + (suit ? 's' : '') + (sway ? 1 : 0); return m;
}
