// World surfaces with real relief: bricks, boards and tiles you can see into, plus grain, grime and moss that ignore texture seams.
import * as T from 'three';
export const relief = { value: 14 }; // ray steps, set by the quality preset; 0 turns see-into relief off
// Twigs and trunks between the lens and the fighter dissolve instead of blocking the view.
export const NEAR = `{float nf=smoothstep(1.,1.7,length(vViewPosition));if(nf<1.&&fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))>=nf)discard;}`;
let gru;
export function grunge() { // R broad blotches, G fine pitting, B scratches and streaks; tiles
  if (gru) return gru; const S = 256, d = new Uint8Array(S * S * 4), P = Math.PI * 2, H = {}, r2 = (i, j, n) => { i = (i % n + n) % n; j = (j % n + n) % n; return H[n * 1e6 + i * 1e3 + j] ??= Math.random(); };
  const val = (u, v, n) => { const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y); let a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); return (r2(i, j, n) * (1 - a) + r2(i + 1, j, n) * a) * (1 - b) + (r2(i, j + 1, n) * (1 - a) + r2(i + 1, j + 1, n) * a) * b; };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = x / S, v = y / S, i = (y * S + x) * 4, a = val(u, v, 4) * .5 + val(u, v, 9) * .27 + val(u, v, 21) * .15 + val(u, v, 47) * .08, b = val(u, v, 64) * .5 + val(u, v, 128) * .5, w = u + .02 * Math.sin(P * 2 * v), c = Math.abs(val(w, v, 6) - val(v, w, 9)); d[i] = a * 255; d[i + 1] = b * 255; d[i + 2] = Math.min(1, c * 2.2) * 255; d[i + 3] = 255; }
  gru = new T.DataTexture(d, S, S); gru.wrapS = gru.wrapT = T.RepeatWrapping; gru.magFilter = T.LinearFilter; gru.minFilter = T.LinearMipmapLinearFilter; gru.generateMipmaps = true; gru.anisotropy = 4; gru.needsUpdate = true; return gru;
}
export function stone(detail, tex, seed, flat) { // a light sculpted rock wearing the cliff's own scanned texture
  const g = new T.IcosahedronGeometry(1, detail), p = g.attributes.position, v = new T.Vector3(), u = [], cut = []; let s = seed; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 9; i++) cut.push([new T.Vector3(R() - .5, R() - .5, R() - .5).normalize(), .62 + R() * .3]);
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); let r = 1; for (const [n, d] of cut) { const k = v.dot(n); if (k > .05) r = Math.min(r, d / k); } r *= 1 + .035 * Math.sin(v.x * 9 + seed) * Math.sin(v.y * 11) + .02 * Math.sin(v.z * 23 + v.y * 17); v.multiplyScalar(r); v.y *= flat; p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); const n = g.attributes.normal; for (let i = 0; i < p.count; i += 3) { let x = 0, y = 0, z = 0; for (let k = 0; k < 3; k++) { x += Math.abs(n.getX(i + k)); y += Math.abs(n.getY(i + k)); z += Math.abs(n.getZ(i + k)); } for (let k = 0; k < 3; k++) { const a = p.getX(i + k), b = p.getY(i + k), c = p.getZ(i + k); y > x && y > z ? u.push(a * .3, c * .3) : x > z ? u.push(c * .3, b * .3) : u.push(a * .3, b * .3); } } g.setAttribute('uv', new T.Float32BufferAttribute(u, 2));
  return g;
}
const BUMP = `vec3 dent(vec3 n,float h){vec3 p=-vViewPosition,sx=dFdx(p),sy=dFdy(p),a=cross(sy,n),b=cross(n,sx);float d=dot(sx,a);vec3 g=sign(d)*(dFdx(h)*a+dFdy(h)*b);return normalize(abs(d)*n-g);}\n`;
const POS = ['#include <begin_vertex>', `#include <begin_vertex>
vLp=position;vLn=normal;vec4 wp4=vec4(transformed,1.);vec3 wn3=normal;
#ifdef USE_INSTANCING
wp4=instanceMatrix*wp4;wn3=mat3(instanceMatrix)*wn3;
#endif
vWp=(modelMatrix*wp4).xyz;vWn=mat3(modelMatrix)*wn3;`], HEAD = 'varying vec3 vLp;varying vec3 vLn;varying vec3 vWp;varying vec3 vWn;\n';
// Relief for the four building materials. depth: metres from the highest to the lowest point. kind picks the ageing.
export function built(m, kind, depth) {
  m.onBeforeCompile = s => { s.uniforms.uSteps = relief; s.uniforms.uG = { value: grunge() }; s.vertexShader = HEAD + s.vertexShader.replace(...POS);
    s.fragmentShader = HEAD + 'uniform float uSteps;uniform sampler2D uG;vec2 pUv;float pH;float pSun;float plas=0.;float plH=0.;\n' + s.fragmentShader.replace('void main() {', BUMP + `
void sink(vec3 n){pUv=vMapUv;pSun=1.;vec2 gx=dFdx(vMapUv),gy=dFdy(vMapUv);float D=length(vViewPosition),near=1.-smoothstep(9.,17.,D);const float LO=${kind === 'brick' ? '.42' : '0.'};pH=max(LO,textureGrad(normalMap,pUv,gx,gy).b);if(uSteps<1.||near<=0.)return;
mat3 tb=getTangentFrame(-vViewPosition,n,vMapUv);vec3 V=normalize(vViewPosition);vec3 v=vec3(dot(tb[0],V),dot(tb[1],V),max(dot(tb[2],V),.22));vec2 full=v.xy/v.z*${(depth * .46).toFixed(4)}*near;
float n2=floor(mix(uSteps,uSteps*.5,clamp(v.z,0.,1.)))+2.,st=1./n2,z=0.,h=pH,ph=h,pz=0.;vec2 u=pUv;for(int i=0;i<34;i++){if(1.-h<=z||float(i)>=n2)break;pz=z;ph=h;z+=st;u=vMapUv-full*z;h=max(LO,textureGrad(normalMap,u,gx,gy).b);}
float a=(1.-h)-z,b=(1.-ph)-pz,k=b-a>1e-4?clamp(b/(b-a),0.,1.):0.;z=mix(pz,z,k);pUv=vMapUv-full*z;pH=1.-z;
#if NUM_DIR_LIGHTS > 0
vec3 L=directionalLights[0].direction;vec3 l=vec3(dot(tb[0],L),dot(tb[1],L),dot(tb[2],L));if(l.z>.04){vec2 sd=l.xy/max(l.z,.2)*${(depth * .46).toFixed(4)};float occ=0.;for(int i=1;i<=5;i++){float t=float(i)*.2*(1.-pH);occ=max(occ,textureGrad(normalMap,pUv+sd*t,gx,gy).b-(pH+t)-.03);}pSun=1.-near*smoothstep(0.,.16,occ)*.85;}
#endif
}
void main() {`).replace('#include <map_fragment>', `
vec3 fn=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));sink(fn);vec4 tx=textureGrad(map,pUv,dFdx(vMapUv),dFdy(vMapUv));${kind === 'brick' ? 'float hole=smoothstep(.40,.16,textureGrad(normalMap,pUv,dFdx(vMapUv),dFdy(vMapUv)).b);tx.rgb=mix(tx.rgb,max(tx.rgb,vec3(.16,.13,.105)),hole);tx.rgb=mix(vec3(dot(tx.rgb,vec3(.30,.50,.20))),tx.rgb,.58)*vec3(1.05,.98,.92);' : kind === 'tile' ? 'tx.rgb=mix(vec3(dot(tx.rgb,vec3(.30,.55,.15))),tx.rgb,.62)*vec3(.94,.80,.72);' : ''}diffuseColor*=tx;
vec3 aw=abs(normalize(vWn));vec2 gp=aw.y>.6?vWp.xz:(aw.x>aw.z?vWp.zy:vWp.xy);vec3 gA=texture2D(uG,gp*.11).rgb,gB=texture2D(uG,gp*.93+.3).rgb,gS=texture2D(uG,vec2((vWp.x+vWp.z)*.9,vWp.y*.07)).rgb;
float wall=1.-smoothstep(.45,.75,aw.y),foot=wall*(1.-smoothstep(.0,.75+.5*gA.r,vLp.y)),deep=(1.-pH)*${kind === 'brick' ? '.62' : '1.'},up=smoothstep(.5,.9,normalize(vWn).y);
diffuseColor.rgb*=mix(1.,.42,deep*deep*.9);diffuseColor.rgb*=.74+.52*gA.r;
${{ brick: `diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.115,.09)*(.6+gB.r),foot*.32);float run=wall*smoothstep(.52,.75,gS.r)*.4;diffuseColor.rgb*=1.-run;float moss=smoothstep(.56,.70,gA.r*.72+deep*.16+gB.r*.16);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.055,.065,.026)*(.6+.9*gB.g),moss*.45);diffuseColor.rgb*=1.3;
vec3 gP=texture2D(uG,gp*.052+.41).rgb;float pf=gP.r*.80+gB.r*.16+gA.r*.10-foot*.22-run*.12;float pl=smoothstep(.575,.59,pf)*wall,rim=pl*(1.-smoothstep(.59,.625,pf));float crk=smoothstep(.050,.012,texture2D(uG,gp*.21+.13).b)*pl;vec3 lime=mix(vec3(.40,.365,.30),vec3(.50,.47,.41),gA.g)*(.72+.5*gB.r);lime=mix(lime,vec3(.27,.235,.18),smoothstep(.35,.75,gS.r)*.55);lime*=1.-.35*crk;lime*=1.-.30*rim;diffuseColor.rgb=mix(diffuseColor.rgb,lime*(.80+.4*gB.g),pl);pH=mix(pH,.96,pl);pSun=mix(pSun,1.,pl);plas=pl;plH=pl*.010-crk*.0025+pl*gB.r*.004;`,
      wood: `float gr=texture2D(uG,pUv*vec2(9.,.55)).g;diffuseColor.rgb*=.72+.56*gr;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.4)))*vec3(1.25,1.2,1.1),smoothstep(.45,.8,gA.r)*.35);diffuseColor.rgb*=1.-.35*foot;diffuseColor.rgb*=vec3(2.9,2.6,2.25);`,
      metal: `float rs=smoothstep(.60,.68,gA.r*.42+gS.r*.27*wall+gB.r*.24+gB.g*.10+foot*.07+deep*.05);vec3 rust=mix(vec3(.20,.065,.022),vec3(.27,.115,.045),gB.g);diffuseColor.rgb=mix(diffuseColor.rgb*(.8+.3*gB.g),rust,rs*.88);`,
      tile: `float moss=smoothstep(.50,.70,gA.r*.62+deep*.30+gB.r*.12);diffuseColor.rgb=mix(diffuseColor.rgb*(.72+.5*gB.r),vec3(.065,.07,.03)*(.6+.9*gB.g),moss*.55*step(.0,normalize(vWn).y));` }[kind]}`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=roughness;${kind === 'metal' ? 'roughnessFactor=mix(roughnessFactor*(.75+.5*gB.r),.95,rs);' : kind === 'wood' ? 'roughnessFactor=clamp(.62+.5*gA.r-.15*pH,.4,1.);' : 'roughnessFactor=clamp(roughnessFactor+.12*(gB.r-.6)+.08*deep,.3,1.);'}`)
      .replace('#include <metalnessmap_fragment>', `float metalnessFactor=metalness;${kind === 'metal' ? 'metalnessFactor*=1.-rs;' : ''}`)
      .replace('#include <normal_fragment_maps>', `{vec3 q=vec3(textureGrad(normalMap,pUv,dFdx(vMapUv),dFdy(vMapUv)).xy*2.-1.,0.);q.xy*=1.25;q.z=sqrt(max(.05,1.-min(.95,dot(q.xy,q.xy))));mat3 tb=getTangentFrame(-vViewPosition,normal,vMapUv);
#ifdef DOUBLE_SIDED
tb[0]*=faceDirection;tb[1]*=faceDirection;
#endif
${kind === 'brick' ? 'q=normalize(mix(q,vec3(0.,0.,1.),plas));' : ''}normal=normalize(tb*q);${kind === 'brick' ? 'normal=dent(normal,plH*(1.-smoothstep(10.,26.,length(vViewPosition))));' : ''}float fine=1.-smoothstep(3.,9.,length(vViewPosition));if(fine>0.)normal=dent(normal,(texture2D(uG,gp*2.6).g*.0022+gB.b*.0012)*fine);}`)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse*=pSun;reflectedLight.directSpecular*=pSun;float cav=mix(1.,.5,(1.-pH)*(1.-pH));reflectedLight.indirectDiffuse*=cav;reflectedLight.indirectSpecular*=cav;');
  }; m.customProgramCacheKey = () => 'built' + kind; return m;
}
// Scanned props, bark and metalwork: extra grain up close, dust on top, dirt below. size: metres one grain tile covers.
export function grained(m, { size = .35, bump = .0014, dust = .3, dirt = .35, bark = 0, tint = 1, grey = 0, matte = 0 } = {}) {
  const was = m.onBeforeCompile, key = ['grain', size, bump, dust, dirt, bark, tint, grey, matte].join();
  m.onBeforeCompile = (s, r) => { was?.call(m, s, r); s.uniforms.uG = { value: grunge() }; s.vertexShader = HEAD + s.vertexShader.replace(...POS); s.fragmentShader = HEAD + 'uniform sampler2D uG;vec3 gT;\n' + s.fragmentShader.replace('void main() {', BUMP + `vec3 tri(float k){vec3 w=pow(abs(normalize(vLn)),vec3(4.));w/=w.x+w.y+w.z;return texture2D(uG,vLp.zy*k).rgb*w.x+texture2D(uG,vLp.xz*k).rgb*w.y+texture2D(uG,vLp.xy*k).rgb*w.z;}\nvoid main() {`)
    .replace('#include <map_fragment>', `#include <map_fragment>
${bark ? NEAR : ''}
gT=tri(${(1 / size).toFixed(3)});vec3 gW=tri(${(.22 / size).toFixed(3)});float upW=smoothstep(.45,.95,normalize(vWn).y);
${bark ? `float an=atan(vLp.z,vLp.x);float fis=texture2D(uG,vec2(an*.9548,vLp.y*.35+gW.r*.25)).b*.6+texture2D(uG,vec2(an*2.2282,vLp.y*.9)).r*.5;float crk=smoothstep(.30,.62,fis);diffuseColor.rgb*=mix(.34,1.08,crk)*(.72+.5*gW.r);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.05,.058,.024)*(.6+gT.g),smoothstep(.52,.74,gW.r+.18*(1.-smoothstep(.0,1.2,vLp.y)))*.4);` : ''}
${grey ? `diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.6,.1)))*vec3(1.06,1.,.93),${grey.toFixed(2)});` : ''}diffuseColor.rgb*=${tint.toFixed(2)}*(.80+.40*gW.r)*(.88+.24*gT.g);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.25,.18)*(.7+.6*gT.r),upW*${dust.toFixed(2)}*smoothstep(.35,.7,gW.r));diffuseColor.rgb*=1.-${dirt.toFixed(2)}*smoothstep(.3,-.7,normalize(vWn).y);`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor*(.8+.42*gW.r)+.06*(gT.g-.5),' + (matte ? '.8' : '.12') + ',1.);')
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n{float D=length(vViewPosition),k=1.-smoothstep(5.,14.,D);if(k>0.)normal=dent(normal,(gT.g*.55+gT.b*.45)*${bump.toFixed(5)}*k${bark ? '+crk*.02*(1.-smoothstep(10.,24.,D))' : ''});}`); };
  m.customProgramCacheKey = () => key + (was ? was.toString().length : 0); return m;
}
