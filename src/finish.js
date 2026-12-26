// Surface detail painted at load time: tarnished metal, oiled walnut, woven cloth and skin grain.
import * as T from 'three';
import { rim } from './sky.js';
let pat, por, wal, wea;
export function pores() { // fine skin grain, so faces keep their texture up close
  if (por) return por; const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), d = x.createImageData(256, 256), h = new Float32Array(65536).fill(.62);
  for (let i = 0; i < 2600; i++) { const X = Math.random() * 256, Y = Math.random() * 256, r = 1 + Math.random() * 1.9, k = .1 + Math.random() * .3; for (let j = -4; j <= 4; j++) for (let l = -4; l <= 4; l++) h[(Y + j + 256 & 255) * 256 + (X + l + 256 & 255)] -= k * Math.exp(-(j * j + l * l) / r); }
  for (let i = 0; i < 65536; i++) { d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = Math.max(0, h[i]) * 255; d.data[i * 4 + 3] = 255; } x.putImageData(d, 0, 0); por = new T.CanvasTexture(c); por.wrapS = por.wrapT = T.RepeatWrapping; por.repeat.set(22, 22); por.anisotropy = 4; return por;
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
export function shadowFor(u) { const m = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }); m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace(...SWAY).replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed=loosen(transformed);'); }; m.customProgramCacheKey = () => 'swayDepth'; return m; }
// kind: '' only swings, 'cloth' | 'hide' | 'skin' also get surface depth. marks: face landmarks in the bind pose
const FOLDS = `
uniform vec3 uJoint[4];uniform vec4 uFlex;uniform float uSuit;uniform float uCuff;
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
export function living(m, u, kind, sway, marks) {
  const suit = kind === 'suit'; if (suit) kind = 'cloth'; const D = kind === 'cloth' || kind === 'hide' || kind === 'skin'; if (D) { u.uCloth ||= { value: clothMap() }; if (!m.bumpMap) { m.bumpMap = pores(); m.bumpScale = kind === 'hide' ? .5 : .12; } }
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u, marks || {}); if (sway) s.vertexShader = s.vertexShader.replace(...SWAY).replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed=loosen(transformed);');
    if (!D) return; s.vertexShader = 'varying vec3 vBp;varying vec3 vBn;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBp=position;vBn=normal;');
    let f = 'float sq(float x){return x*x;}varying vec3 vBp;varying vec3 vBn;uniform sampler2D uCloth;' + (suit ? FOLDS : '') + (kind === 'skin' ? 'uniform vec3 uEye;uniform vec4 uTone;uniform vec3 uLines;' : '') + `
float hash2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float freck(vec2 p){vec2 c=floor(p),f=fract(p);float h=hash2(c);vec2 o=.3+.4*vec2(hash2(c+7.),hash2(c+19.));return step(.62,h)*smoothstep(.12+.14*h,.04,length(f-o));}
vec3 tri(float k){vec3 w=pow(abs(normalize(vBn)),vec3(4.));w/=w.x+w.y+w.z;return texture2D(uCloth,vBp.zy*k).rgb*w.x+texture2D(uCloth,vBp.xz*k).rgb*w.y+texture2D(uCloth,vBp.xy*k).rgb*w.z;}\n` + s.fragmentShader;
    if (kind === 'cloth') f = f.replace('#include <map_fragment>', `#include <map_fragment>
vec3 fin=tri(5.5),big=tri(1.9);float nearK=1.-smoothstep(2.5,9.,vViewPosition.z);
${suit ? `float fh=folds(vBp,vBn,big.b-.5);diffuseColor.rgb*=mix(.84,1.12,smoothstep(.0002,.0040,fh))*.95;
#ifdef USE_MAP
if(uSuit>.5){vec2 w=vMapUv;float tr=max(step(.539,w.x)*step(w.x,.727)*step(w.y,.512),step(.305,w.x)*step(w.x,.482)*step(.466,w.y));float ln=abs(fract(w.x*72.)-.5),fw=fwidth(w.x*72.);vec3 leg=diffuseColor.rgb*vec3(.62,.66,.74)+vec3(.010);leg=mix(leg,vec3(.30,.255,.19),(1.-smoothstep(.045,.045+fw*1.2,ln))*.42*clamp(.25/max(fw,.01),.25,1.));vec3 jk=diffuseColor.rgb*vec3(1.22,1.10,.98)*(.86+.30*smoothstep(.45,.9,fin.r))*mix(vec3(1.),vec3(1.10,.98,.86),big.b);diffuseColor.rgb=mix(max(diffuseColor.r,diffuseColor.g)<.2?jk:diffuseColor.rgb,leg,tr);}
#endif
` : ''}diffuseColor.rgb*=mix(1.,.62+.72*fin.r,.35+.65*nearK)*(.7+.42*big.g)*(.92+.16*big.b);float mud=(1.-smoothstep(.04,.62,vBp.y+(big.b-.5)*.5));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.115,.082,.052)*(.7+.6*fin.r),mud*.6);`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{float hh=big.g*${suit ? '.006' : '.011'}+fin.r*.0007*nearK+0.;normal=perturbNormalArb(-vViewPosition,normal,vec2(dFdx(hh),dFdy(hh)),faceDirection);${suit ? 'normal=crease(-vViewPosition,normal,fh*mix(1.,.6,smoothstep(3.,12.,vViewPosition.z)));' : ''}}`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+.12-.2*big.b,.3,1.);').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n{float rim=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.);reflectedLight.indirectDiffuse+=diffuseColor.rgb*rim*.5*ambientLightColor+diffuseColor.rgb*rim*.05;}');
    if (kind === 'hide') f = f.replace('#include <map_fragment>', `#include <map_fragment>
vec3 big=tri(3.1),wide=tri(1.3);float worn=smoothstep(.56,.8,big.b*.6+wide.g*.5);
diffuseColor.rgb*=.62+.62*wide.b;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.9+vec3(.035,.02,.01),worn*.55);float mud=1.-smoothstep(.015,.30,vBp.y+(wide.b-.5)*.32+(big.b-.5)*.12);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.125,.09,.058)*(.65+.7*big.g),mud*.72);`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{float hh=big.g*.0032;normal=perturbNormalArb(-vViewPosition,normal,vec2(dFdx(hh),dFdy(hh)),faceDirection);}`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(clamp(roughnessFactor*(1.05-.45*worn),.24,1.),.95,mud*.8);');
    if (kind === 'skin') f = f.replace('#include <map_fragment>', `#include <map_fragment>
vec3 q=vBp-uEye;float ax=abs(q.x),head=smoothstep(-.17,-.12,q.y)*step(-.2,q.z);vec3 mot=tri(9.);
float cheek=exp(-(sq(ax-.044)/.0005+sq(q.y+.036)/.0004))*step(-.03,q.z),nose=exp(-(q.x*q.x/.00022+sq(q.y+.036)/.00016))*step(.0,q.z);
float jawz=smoothstep(-.030,-.056,q.y)*smoothstep(-.135,-.105,q.y)*smoothstep(-.075,-.035,q.z),socket=exp(-(sq(ax-.031)/.00034+sq(q.y+.004)/.00013))*step(-.02,q.z);
diffuseColor.rgb*=.95+.1*mot.b;diffuseColor.rgb*=mix(vec3(1.),vec3(.88,.775,.69),uTone.y);diffuseColor.rgb*=mix(vec3(1.),vec3(1.12,.80,.74),(cheek*.9+nose*.8)*uTone.x*head);
float hairs=smoothstep(.42,.7,texture2D(uCloth,vBp.xy*37.+vBp.zz*11.).r);diffuseColor.rgb*=mix(vec3(1.),vec3(.70,.72,.76)-.16*hairs,jawz*uTone.y*head);
float fr=(freck(q.xy*260.)+.7*freck(q.xy*410.+3.))*uTone.z*step(ax,.07)*smoothstep(-.07,-.03,q.y)*smoothstep(.015,-.005,q.y)*head;diffuseColor.rgb*=1.-.2*fr;diffuseColor.rgb*=1.-.22*socket*head;`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{float top=smoothstep(.026,.036,q.y)*smoothstep(.078,.06,q.y)*smoothstep(.06,.03,ax)*step(.0,q.z),mid=smoothstep(.016,.006,abs(ax-.0075)*2.)*smoothstep(.0,.014,q.y)*smoothstep(.04,.026,q.y)*step(.0,q.z);
float fold=smoothstep(.006,.0,abs(ax-(.021+(-.028-q.y)*.42)))*smoothstep(-.026,-.036,q.y)*smoothstep(-.072,-.056,q.y)*step(-.01,q.z),crow=smoothstep(.046,.052,ax)*smoothstep(.066,.058,ax)*smoothstep(.018,.006,abs(q.y+.002));
float hh=-.00085*top*(.12+uLines.x)*pow(.5+.5*sin(q.y*560.+sin(q.x*50.)*.8),3.)-.0011*mid*uLines.y*pow(.5+.5*cos((ax-.0075)*700.),2.)-.0011*fold*(.25+uLines.z)-.0006*crow*uLines.z*pow(.5+.5*sin(q.y*700.),3.);
normal=perturbNormalArb(-vViewPosition,normal,vec2(dFdx(hh),dFdy(hh)),faceDirection);}`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
{float oil=exp(-(q.x*q.x/.0006))*smoothstep(-.05,-.02,q.y)*step(.0,q.z)*head,lip=exp(-(q.x*q.x/.0006+sq(q.y+.071)/.00006))*step(.0,q.z);roughnessFactor=clamp(roughnessFactor-.16*oil-.26*lip+(mot.b-.5)*.16,.3,1.);}`).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
{float nl=dot(normal,directionalLights[0].direction);float wrapL=smoothstep(-.35,.25,nl)*smoothstep(.45,.0,nl);reflectedLight.directDiffuse+=diffuseColor.rgb*mix(vec3(.55,.13,.07),vec3(.30,.16,.10),uTone.w)*wrapL*.22*directionalLights[0].color*.32;}
#endif`);
    s.uniforms.uRim = rim; f = 'uniform float uRim;\n' + f.replace('#include <opaque_fragment>', `{float ed=1.-saturate(dot(normal,normalize(vViewPosition)));outgoingLight+=uRim*(vec3(.10,.135,.21)*pow(ed,2.2)+diffuseColor.rgb*vec3(.16,.18,.23));}\n#include <opaque_fragment>`);
    s.fragmentShader = f; }; m.customProgramCacheKey = () => 'live' + kind + (suit ? 's' : '') + (sway ? 1 : 0); return m;
}
