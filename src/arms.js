// Weapon finishes worked out per pixel: blued steel rubbed bright on its edges, tarnished and engraved brass, oiled walnut with real growth rings, checkered grips.
// Every tone follows the shape: curvature finds the edges hands and holsters polish, the baked _ao attribute finds the corners where oil and dirt stay.
import * as T from 'three';
import { grunge } from './surface.js';
let scr;
function scroll() { // R: leafy scrollwork cut into the metal (1 = untouched), G: border cuts. One tile spans the whole plate
  if (scr) return scr; const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 512, 256); x.lineCap = 'round';
  const curl = (X, Y, r, a, d, n) => { x.strokeStyle = 'rgba(0,0,0,.85)'; let p = null; for (let i = 0; i <= 40; i++) { const t = i / 40, q = r * (1 - t * .86), A = a + d * t * 7.2, U = X + Math.cos(A) * q, V = Y + Math.sin(A) * q; if (p) { x.lineWidth = 1 + 4.2 * Math.sin(t * 3.1); x.beginPath(); x.moveTo(...p); x.lineTo(U, V); x.stroke(); } if (i % 5 === 2 && t < .7) { x.lineWidth = 1.6; for (const k of [.35, .6]) { x.beginPath(); x.moveTo(U, V); x.quadraticCurveTo(U + Math.cos(A + d * k) * r * .3, V + Math.sin(A + d * k) * r * .3, U + Math.cos(A + d * (k + .8)) * r * .42, V + Math.sin(A + d * (k + .8)) * r * .42); x.stroke(); } } p = [U, V]; } if (n) curl(X + Math.cos(a) * r * 1.75, Y + Math.sin(a) * r * .9, r * .72, a + 3.14, -d, n - 1); };
  for (const [X, Y, r, a, d] of [[118, 128, 74, 0, 1], [256, 128, 60, 3.1, -1], [394, 128, 74, 3.14, 1]]) curl(X, Y, r, a, d, 1);
  x.lineWidth = 5; x.strokeStyle = 'rgba(0,0,0,.9)'; x.strokeRect(14, 14, 484, 228); x.lineWidth = 2; x.strokeRect(24, 24, 464, 208); for (let i = 0; i < 60; i++) { x.beginPath(); x.moveTo(16 + i * 8.2, 15); x.lineTo(20 + i * 8.2, 23); x.moveTo(16 + i * 8.2, 233); x.lineTo(20 + i * 8.2, 241); x.stroke(); }
  scr = new T.CanvasTexture(c); scr.anisotropy = 8; return scr;
}
const HEAD = 'varying vec3 vAp;varying vec3 vAn;varying float vAo;\n';
const LIB = `uniform sampler2D uG;uniform sampler2D uScr;float aW;float aD;float aH;float aR;
vec3 bump(vec3 n,float h){vec3 p=-vViewPosition,X=dFdx(p),Y=dFdy(p),a=cross(Y,n),b=cross(n,X);float d=dot(X,a);return normalize(abs(d)*n-sign(d)*(dFdx(h)*a+dFdy(h)*b)+n*1e-12);}
vec3 tri3(vec3 p,vec3 n){vec3 w=pow(abs(n),vec3(4.));w/=w.x+w.y+w.z;return texture2D(uG,p.zy).rgb*w.x+texture2D(uG,p.xz).rgb*w.y+texture2D(uG,p.xy).rgb*w.z;}
`;
// what the metal or wood does; sets the colour, aR roughness, aH height in metres
const WORK = {
  steel: `vec3 blue=mix(vec3(.078,.086,.102),vec3(.102,.104,.112),smoothstep(.35,.7,big.r));blue+=vec3(.004,.006,.014)*smoothstep(.45,.75,mid.r);
float rub=smoothstep(.36,.62,big.g*.2+mid.r*.55+.12)*.07;vec3 bare=vec3(.50,.48,.455)*(.8+.4*fine.g);float hit=smoothstep(.60,.78,scr.b)*smoothstep(.55,.7,mid.r)*.10;aW=clamp(aW+rub*smoothstep(.5,1.,vAo)+hit,0.,1.);
vec3 c=mix(blue,bare,aW);float rust=smoothstep(.66,.80,mid.r*.55+mid.g*.2+aD*.35)*.6;c=mix(c,vec3(.115,.052,.024)*(.6+.8*fine.g),rust);c=mix(c,vec3(.030,.024,.019),aD*.75);diffuseColor.rgb=c;aR=mix(.33+.20*mid.r+.12*(big.r-.5),.25,aW)+.35*aD+.4*rust;aH=(brush-.5)*.000022-hit*.00006+rust*(fine.g-.5)*.00008;`,
  bright: `vec3 c=vec3(.31,.30,.288)*(.82+.3*mid.r);c=mix(c,vec3(.56,.55,.53),aW);float rust=smoothstep(.62,.80,mid.r*.55+mid.g*.2+aD*.4)*.55;c=mix(c,vec3(.16,.085,.045)*(.6+.8*fine.g),rust);c=mix(c,vec3(.045,.038,.03),aD*.8);diffuseColor.rgb=c;aR=.24+.20*mid.r+.35*aD+.35*rust-.05*aW;aH=(brush-.5)*.00003;`,
  brass: `vec3 c=mix(vec3(.40,.235,.085),vec3(.53,.345,.135),smoothstep(.3,.7,big.r));c=mix(c,vec3(.26,.135,.055),smoothstep(.48,.72,mid.r)*.65);c=mix(c,vec3(.82,.60,.28),aW*.9);float ver=smoothstep(.50,.85,aD+mid.r*.25)*.35;c=mix(c,vec3(.050,.034,.018),aD*.85);c=mix(c,vec3(.085,.13,.095),ver*smoothstep(.5,.7,mid.r)*.6);diffuseColor.rgb=c;aR=.25+.26*mid.r+.38*aD-.07*aW;aH=(brush-.5)*.000018;`,
  walnut: ``, leather: `vec3 c=mix(vec3(.075,.036,.017),vec3(.125,.062,.030),big.r);c=mix(c,vec3(.24,.145,.085),clamp(aW*.8+smoothstep(.6,.8,mid.r)*.12,0.,1.));c*=1.-.6*aD;c*=.75+.4*fine.g;diffuseColor.rgb=c;aR=.52+.25*mid.r;aH=fine.g*.00012+mid.b*.00015;`,
  dark: `diffuseColor.rgb=vec3(.004);aR=.95;aH=0.;`,
};
const wood = q => `vec3 g=${q};float wob=(texture2D(uG,vec2(g.x*.9,g.y*2.+g.z)).r-.5)*.020+(texture2D(uG,vec2(g.x*2.6+.3,g.z*5.)).r-.5)*.006;float r=length(vec2(g.y+.052+wob,g.z*1.25+.013+wob*.6))+g.x*.035;
float ring=fract(r*165.),late=smoothstep(.25,.92,ring)*(1.-smoothstep(.95,1.,ring));float fw=fwidth(r*165.);late=mix(late,.42,smoothstep(.35,.9,fw));float fig=texture2D(uG,vec2(g.x*1.6+wob*9.,(g.y+g.z)*3.)).r,strk=texture2D(uG,vec2(g.x*4.,atan(g.y,g.z)*.8+g.y*30.)).g;float pore=smoothstep(.62,.80,texture2D(uG,vec2(g.x*7.,(g.y+g.z*1.3)*95.)).g)*(1.-smoothstep(.0004,.0014,foot));
vec3 c=mix(vec3(.150,.062,.026),vec3(.058,.022,.010),late*.62+smoothstep(.45,.72,fig)*.42);c*=.80+.40*strk;c*=1.-.45*pore;c=mix(c,vec3(.26,.135,.065),aW*.55);float hand=smoothstep(.42,.65,big.r);c*=mix(1.,.72,hand*.6);c*=1.-.70*aD;float dent=smoothstep(.66,.82,scr.b)*smoothstep(.5,.65,mid.r);c*=1.-.35*dent;diffuseColor.rgb=c;aR=.36+.16*mid.r+.10*late-.10*hand+.25*aD+.1*aW;aH=-pore*.00005-late*.000012-dent*.00018;`;
export function arm(m, kind, { checker = false, engraved = false } = {}) {
  m.map = m.roughnessMap = m.normalMap = null; m.color.set(0xffffff); m.envMapIntensity = kind === 'walnut' ? .9 : 1.1; m.metalness = /steel|bright|brass/.test(kind) ? 1 : 0; m.roughness = .4;
  m.onBeforeCompile = s => {
    s.uniforms.uG = { value: grunge() }; s.uniforms.uScr = { value: engraved ? scroll() : null };
    s.vertexShader = 'attribute float _ao;' + (engraved ? 'varying vec2 vEu;' : '') + HEAD + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAp=position;vAn=normal;vAo=_ao;' + (engraved ? 'vEu=uv;' : ''));
    s.fragmentShader = (engraved ? 'varying vec2 vEu;' : '') + HEAD + s.fragmentShader.replace('void main() {', LIB + 'void main() {').replace('#include <map_fragment>', `
vec3 N0=normalize(vAn),dpx=dFdx(vAp),dpy=dFdy(vAp),dnx=dFdx(N0),dny=dFdy(N0);float foot=max(length(dpx),length(dpy));
vec3 big=tri3(vAp*3.1,N0),mid=tri3(vAp*13.,N0),fine=tri3(vAp*52.,N0),scr=tri3(vAp*vec3(5.,8.,8.)+.37,N0);float brush=texture2D(uG,vec2(vAp.x*5.,(vAp.y+vAp.z*1.7)*140.)).g;
float curv=(dot(dpx,dnx)+dot(dpy,dny))/max(dot(dpx,dpx)+dot(dpy,dpy),1e-12);aW=smoothstep(70.,230.,curv+(mid.r-.5)*260.+(fine.g-.5)*90.)*smoothstep(.35,.8,vAo)*(1.-smoothstep(.0016,.0045,foot));
aD=smoothstep(.80,.30,vAo+(mid.r-.5)*.25);aR=.4;aH=0.;
{${kind === 'walnut' ? wood(checker ? 'vec3(vAp.y+vAp.x*.25,vAp.x*.8,vAp.z)' : 'vAp') : WORK[kind]}
${checker ? `float in0=smoothstep(-.088,-.084,vAp.y)*smoothstep(-.012,-.016,vAp.y)*smoothstep(.55,.85,abs(N0.z));vec2 k=vec2(vAp.x*1.6+vAp.y,vAp.x*1.6-vAp.y)*300.;vec2 t=abs(fract(k)-.5)*2.;float cut=max(smoothstep(.62,1.,t.x),smoothstep(.62,1.,t.y)),far=smoothstep(.0005,.0012,foot);cut=mix(cut,.35,far);diffuseColor.rgb*=mix(1.,mix(1.12,.42,cut),in0);aR=mix(aR,.62,in0*.7);aH-=cut*.00034*in0*(1.-far);` : ''}
${engraved ? `if(abs(N0.z)>.8){vec2 e=vEu;if(N0.z<0.)e.x=1.-e.x;if(e.x>0.&&e.x<1.&&e.y>0.&&e.y<1.){float v=1.-texture2D(uScr,e).r,k=1.-smoothstep(.0009,.0030,foot);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.055,.034,.016),v*.80);aR=mix(aR,.7,v*.7);aH-=v*.00028*k;}}` : ''}}
diffuseColor.rgb*=mix(.62,1.,smoothstep(.15,.95,vAo));`)
      .replace('#include <roughnessmap_fragment>', 'float gloss=fwidth(vAo)*0.;vec3 nd=fwidth(normalize(vNormal));float roughnessFactor=clamp(aR+min(.25,dot(nd,nd)*.6)+gloss,.14,1.);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{float q=1.-smoothstep(.0008,.0030,foot);if(q>0.)normal=bump(normal,aH*q);}')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n{float o=mix(.30,1.,smoothstep(.1,.95,vAo));reflectedLight.indirectDiffuse*=o;reflectedLight.indirectSpecular*=o*o;reflectedLight.directSpecular*=mix(.45,1.,vAo);}');
  }; m.customProgramCacheKey = () => 'arm' + kind + checker + engraved; return m;
}
const KIND = { gunsteel: ['steel'], worksteel: ['bright'], gunbrass: ['brass'], engraved: ['brass', { engraved: true }], walnut: ['walnut'], checker: ['walnut', { checker: true }], grip: ['leather'], hide: ['leather'], void: ['dark'] };
export const armoury = m => { const k = KIND[m.name]; if (k && !m.userData.armed) { m.userData.armed = true; arm(m, ...k); } return !!k; };
