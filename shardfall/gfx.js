// Shardfall graphics core: PBR materials with procedural detail, image-based light, HDR post pipeline.
const GFX = (() => {
  const R3 = THREE, NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h22(vec2 p){float n=h21(p);return vec2(n,h21(p+n+3.7));}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
#ifdef BARE
#define OCT 1
#elif defined(LITE)
#define OCT 2
#else
#define OCT 4
#endif
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<OCT;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
#ifdef BARE
vec2 vor(vec2 p){return vec2(.5,1.);}
#else
vec2 vor(vec2 p){vec2 n=floor(p),f=fract(p);float a=8.,b=8.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(float(i),float(j)),o=h22(n+g);vec2 r=g+o-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return vec2(sqrt(a),sqrt(b)-sqrt(a));}
#endif`;
  // photo-scanned layers: c = colour, n = normal.xy + roughness. TN returns a normal offset in object or world axes.
  const TXF = `
vec3 S(sampler2D t,vec2 u){vec3 c=texture2D(t,u).rgb;return c*c;}
vec3 TW(vec3 n){n=abs(n);
#ifdef LITE
return n.y>n.x&&n.y>n.z?vec3(0,1,0):n.x>n.z?vec3(1,0,0):vec3(0,0,1);
#else
n=pow(n,vec3(5.));return n/(n.x+n.y+n.z);
#endif
}
vec3 TC(sampler2D t,vec3 p,vec3 w){vec3 c=vec3(0.);if(w.x>.01)c+=S(t,p.zy)*w.x;if(w.y>.01)c+=S(t,p.xz)*w.y;if(w.z>.01)c+=S(t,p.xy)*w.z;return c;}
vec4 TN(sampler2D t,vec3 p,vec3 w){vec4 r=vec4(0.);if(w.x>.01){vec3 a=texture2D(t,p.zy).xyz;r+=vec4(0.,a.y-.5,a.x-.5,a.z)*w.x;}if(w.y>.01){vec3 a=texture2D(t,p.xz).xyz;r+=vec4(a.x-.5,0.,a.y-.5,a.z)*w.y;}if(w.z>.01){vec3 a=texture2D(t,p.xy).xyz;r+=vec4(a.x-.5,a.y-.5,0.,a.z)*w.z;}return r;}`;
  const BHF = `
uniform sampler2D plateC,plateN,rustC,hideC,hideN,rockC,rockN;
float panel(vec2 o){vec2 c=o*1.45+vec2(.31,.17);c.x+=step(.5,fract(c.y*.5))*.37;vec2 q=abs(fract(c)-.5);float l=.5-max(q.x,q.y);return 1.-smoothstep(.012,.032,l);}
float rivet(vec2 o){vec2 c=o*1.45+vec2(.31,.17);c.x+=step(.5,fract(c.y*.5))*.37;vec2 q=abs(abs(fract(c)-.5)-.41);return 1.-smoothstep(.018,.034,length(q));}
float BH(vec2 o,float mt){return (rivet(o)*.010-panel(o)*.016)*mt;}`;
  const GHF = `
uniform sampler2D plateC,plateN,dirtC,dirtN,gravC,gravN,hideC,hideN,rockC,rockN;`;
  const U = { fogT: { value: null }, fogA: { value: 1 }, time: { value: 0 } }, mats = {}, TX = {};
  function textures(ren) {
    const px = new R3.DataTexture(new Uint8Array([128, 128, 200, 255]), 1, 1, R3.RGBAFormat); px.needsUpdate = true; const jobs = [];
    for (const k in TEX) for (const s in TEX[k]) { const u = TX[k + s.toUpperCase()] = { value: px }, im = new Image(); jobs.push(new Promise(ok => { im.onload = () => { const t = new R3.Texture(im); t.wrapS = t.wrapT = R3.RepeatWrapping; t.format = R3.RGBFormat; t.anisotropy = Math.min(8, ren.capabilities.getMaxAnisotropy()); t.needsUpdate = true; u.value = t; ok(); }; im.onerror = ok; im.src = TEX[k][s]; })); }
    return Promise.all(jobs);
  }
  // kind: body | team | glow | ground
  function patch(m, kind, N) {
    m.customProgramCacheKey = () => 'sf-' + kind; m.defines = m.defines || {};
    m.onBeforeCompile = s => {
      s.uniforms.fogT = U.fogT; s.uniforms.fogA = U.fogA; s.uniforms.time = U.time; Object.assign(s.uniforms, TX);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
varying vec3 vW;varying vec3 vO;varying vec3 vON;varying vec2 vMR;varying vec3 oX;varying vec3 oY;attribute vec2 mr;attribute vec3 lg;attribute vec2 iP;`).replace('#include <begin_vertex>', `#include <begin_vertex>
vO=position;vON=normal;vMR=mr;
float lift=clamp((lg.y-position.y)/max(lg.y,.01),0.,1.);transformed.z+=sin(iP.x)*lg.x*iP.y*lift*lg.y*.62;transformed.y+=max(0.,cos(iP.x)*lg.x)*iP.y*lift*lg.y*.3;transformed.y+=sin(iP.x*.55)*lg.z*abs(position.x)*.42;
vec4 wF=vec4(transformed,1.);mat3 oM=mat3(modelViewMatrix);
#ifdef USE_INSTANCING
oM=oM*mat3(instanceMatrix);
#endif
oX=normalize(oM[0]);oY=normalize(oM[1]);
#ifdef USE_INSTANCING
wF=instanceMatrix*wF;
#endif
vW=(modelMatrix*wF).xyz;`);
      let f = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;varying vec3 vO;varying vec3 vON;varying vec2 vMR;varying vec3 oX;varying vec3 oY;uniform sampler2D fogT;uniform float fogA;uniform float time;' + NOISE + TXF + (kind === 'ground' ? GHF : kind === 'glow' ? '' : BHF));
      if (kind === 'body' || kind === 'team') f = f.replace('#include <color_fragment>', `#include <color_fragment>
vec3 tw=TW(vON),an=abs(vON);vec2 ou=an.y>an.x&&an.y>an.z?vO.xz:an.x>an.z?vO.zy:vO.xy;
float sc=step(1.,vMR.y),rg=vMR.y-sc,met=vMR.x,mt=step(.1,met),org=step(met,.02)*step(rg,.5),stone=step(met,.02)*(1.-org),gold=step(.8,met),grime=fb(ou*2.7+vO.y);
vec4 dn=vec4(0.,0.,0.,.6);float wear=0.;
if(mt>.5){vec3 q=vO*mix(.55,.9,sc);vec3 c=TC(plateC,q,tw);dn=TN(plateN,q,tw);float l=dot(c,vec3(.33))/.085;diffuseColor.rgb*=mix(1.,clamp(l,.25,2.),mix(.7,.35,gold));
vec3 r=TC(rustC,vO*.38+.37,tw);float rs=smoothstep(.02,.10,r.r-r.b)*(1.-gold)*smoothstep(.75,.0,vO.y*.55+grime*.4-.1);diffuseColor.rgb=mix(diffuseColor.rgb,r*1.5,rs*(1.-.5*sc)*${kind === 'team' ? '.35' : '.7'});
wear=smoothstep(.17,.32,r.b)*(1.-gold);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.35,.36),wear*.55);
float pan=panel(ou)*(1.-sc);diffuseColor.rgb*=1.-pan*.62;diffuseColor.rgb*=1.-(1.-gold)*(1.-sc)*.22*step(.5,h21(floor(ou*1.45+vec2(.31,.17))+floor(vO.y*2.)));diffuseColor.rgb*=1.+rivet(ou)*.5*(1.-sc);}
if(org>.5){vec3 q=vO*.62;vec3 c=TC(hideC,q,tw);dn=TN(hideN,q,tw);diffuseColor.rgb*=mix(vec3(1.),clamp(c/.042,0.,3.2),.85);}
if(stone>.5){vec3 q=vO*.42;vec3 c=TC(rockC,q,tw);dn=TN(rockN,q,tw);c=mix(vec3(dot(c,vec3(.3,.6,.1))),c,.55);diffuseColor.rgb*=c/.27;}
diffuseColor.rgb*=mix(.55,1.12,smoothstep(-.1,.9,vO.y+grime*.5));`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(rg+(dn.w-.55)*mix(.7,.35,gold)-wear*.1,.1,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=clamp(met,0.,1.);')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
vec3 oZ=cross(oX,oY);normal=normalize(normal+(oX*dn.x+oY*dn.y+oZ*dn.z)*mix(mix(1.3,.6,gold),2.6,org)*mix(1.,.6,sc));
#ifndef BARE
if(mt>.5&&sc<.5){float e=.018;float b0=BH(ou,mt),bx=BH(ou+vec2(e,0.),mt)-b0,by=BH(ou+vec2(0.,e),mt)-b0;vec3 tU=an.y>an.x&&an.y>an.z?oX:an.x>an.z?oZ:oX,tV=an.y>an.x&&an.y>an.z?oZ:oY;normal=normalize(normal-(tU*bx+tV*by)*(1./e));}
#endif`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance+=diffuseColor.rgb*gold*.10;float rim=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);totalEmissiveRadiance+=${kind === 'team' ? 'diffuseColor.rgb*.04+diffuseColor.rgb*rim*.4' : 'vec3(.45,.5,.6)*rim*.07+diffuseColor.rgb*rim*org*.6'};`);
      if (kind === 'ground') f = f.replace('#include <color_fragment>', `#include <color_fragment>
vec4 F0=texture2D(fogT,vW.xz/${N}.);vec3 gn=normalize(vON);float slope=smoothstep(.06,.26,1.-gn.y);
float mac=fb(vW.xz*.16+3.),det=vn(vW.xz*.9);vec3 wp=vW*.15;vec4 dn;vec3 dc;
vec3 cA=S(dirtC,vW.xz*.115),cB=S(gravC,vW.xz*.17+.3);vec4 nA=TN(dirtN,vW*.115,vec3(0,1,0)),nB=TN(gravN,vW*.17+.3,vec3(0,1,0));
#ifndef LITE
float big=dot(S(dirtC,vW.zx*.023),vec3(.33))/.155;cA=mix(cA,S(dirtC,vW.zx*.071+.4),smoothstep(.4,.6,det));
#else
float big=1.;
#endif
float gk=smoothstep(.34,.56,mac+(dot(cB,vec3(.33))-.08)*1.2);dc=mix(cA/.155,cB/.052*vec3(.60,.61,.63),gk);dn=mix(nA,nB,gk);dc*=mix(.6,1.35,clamp(big*.5,0.,1.));dc*=diffuseColor.rgb;
vec2 tc=vW.xz/2.6,ti=floor(tc),tf=abs(fract(tc)-.5);float ph=vn(ti*.23+17.)+h21(ti)*.10;float pm=step(.68,ph)*(1.-smoothstep(.0,.05,slope));
if(pm>.01){float ed=max(tf.x,tf.y),sm=1.-smoothstep(.472,.488,ed);vec3 p=S(plateC,vW.xz*.192);vec4 pn=TN(plateN,vW*.192,vec3(0,1,0));float hz=step(.90,h21(ti+3.))*step(.36,ed)*step(.5,fract((tc.x+tc.y)*3.));p=mix(p*vec3(1.25,1.3,1.4),vec3(.36,.24,.03)*(.4+p*4.),hz*.75);float cov=smoothstep(.52,.7,fb(vW.xz*.7+9.));float bolt=1.-smoothstep(.014,.022,length(abs(tf-.43)));p*=mix(.22,1.,sm);p+=bolt*.05;dc=mix(p,dc,cov);dn=mix(pn,dn,cov);pm*=1.-cov;}
if(slope>.01){vec3 w=TW(vec3(gn.x,gn.y*.35,gn.z));vec3 c=TC(rockC,wp,w)/.19;vec4 n=TN(rockN,wp,w)*vec4(1.6,1.6,1.6,1.);float str=vn(vec2(vW.y*3.1+det*1.4,mac*3.));c*=mix(.55,1.15,str)*mix(vec3(.80,.82,.88),vec3(1.05,.95,.82),str)*diffuseColor.rgb*.95;dc=mix(dc,c,slope);dn=mix(dn,n,slope);}
float gw=smoothstep(.3,.62,F0.g+(det-.5)*.35);float gl=0.;
if(gw>.01){vec2 gv=vor(vW.xz*.8+fb(vW.xz*.8)*1.4);gl=1.-smoothstep(.02,.22,gv.y);vec3 c=S(hideC,vW.xz*.21)/.042;vec4 n=TN(hideN,vW*.21,vec3(0,1,0))*vec4(2.6,1.,2.6,1.);c*=mix(vec3(.040,.020,.030),vec3(.085,.040,.052),gv.x);c=mix(c,vec3(.10,.045,.035),gl*.7);dc=mix(dc,c,gw);n.w=.28;dn=mix(dn,n,gw);pm*=1.-gw;}
diffuseColor.rgb=dc;float cloud=smoothstep(.42,.72,fb(vW.xz*.035+vec2(time*.011,time*.006)));`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(dn.w*mix(1.1,.75,pm),.18,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=pm*.75;')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
normal=normalize(normal+mat3(viewMatrix)*dn.xyz*1.5);`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance+=vec3(.30,.05,.06)*gl*gw*(.05+.10*pow(.5+.5*sin(time*1.8-length(vW.xz-48.)*.8),4.));`)
        .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.directDiffuse*=1.-.42*cloud;');
      if (kind === 'glow') f = f.replace('#include <color_fragment>', `#include <color_fragment>
float fr=.5+.5*dot(normalize(vON),normalize(vec3(-.4,.8,.45)));diffuseColor.rgb*=mix(.22,2.1,fr*fr*fr)*(1.15+.25*sin(time*2.2+vW.x*1.7+vW.z))*mix(.85,1.25,vn(vO.xy*9.+vO.z*5.));`);
      f = f.replace('#include <tonemapping_fragment>', `float fv=mix(1.,texture2D(fogT,vW.xz/${N}.).r,fogA);vec3 fc=gl_FragColor.rgb;float lum=dot(fc,vec3(.3,.5,.2));gl_FragColor.rgb=mix(vec3(.0015,.0015,.002),mix(vec3(lum)*vec3(.58,.62,.70),fc,smoothstep(.45,1.,fv)),fv*fv);
#include <tonemapping_fragment>`);
      s.fragmentShader = f;
    }; return m;
  }
  function materials(N, env) {
    const std = o => new R3.MeshStandardMaterial({ envMap: env, envMapIntensity: 1, ...o });
    mats.body = patch(std({ vertexColors: true }), 'body', N); mats.team = patch(std({ vertexColors: true }), 'team', N); mats.glow = patch(new R3.MeshBasicMaterial({ vertexColors: true }), 'glow', N); mats.ground = patch(std({ vertexColors: true, envMapIntensity: .55 }), 'ground', N); return mats;
  }
  // sky dome used only for reflections and ambient light
  function env(ren) {
    const sc = new R3.Scene(), g = new R3.SphereGeometry(50, 32, 24), m = new R3.ShaderMaterial({ side: R3.BackSide, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 d;void main(){vec3 n=normalize(d);float y=n.y;vec3 c=mix(vec3(.62,.56,.48),vec3(.16,.19,.25),smoothstep(0.,.65,y));c=mix(c,vec3(.13,.11,.09),1.-smoothstep(-.25,.02,y));float s=max(0.,dot(n,normalize(vec3(-.5,.62,-.42))));c+=vec3(1.,.90,.74)*(pow(s,60.)*11.+pow(s,6.)*.6);float k=max(0.,dot(n,normalize(vec3(.8,.35,.5))));c+=vec3(.35,.5,.7)*pow(k,8.)*.7;gl_FragColor=vec4(c,1.);\n#include <encodings_fragment>\n}' });
    sc.add(new R3.Mesh(g, m)); const p = new R3.PMREMGenerator(ren), t = p.fromScene(sc, .02).texture; p.dispose(); g.dispose(); return t;
  }

  // ---------- post: HDR scene -> ambient occlusion -> bloom pyramid -> filmic composite ----------
  const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
  class Post {
    constructor(ren) {
      this.ren = ren; this.cam = new R3.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.sc = new R3.Scene(); this.q = new R3.Mesh(new R3.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.sc.add(this.q); this.b = []; this.depthM = new R3.MeshDepthMaterial({ depthPacking: R3.RGBADepthPacking });
      const sm = (u, f, o = {}) => new R3.ShaderMaterial({ uniforms: Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }])), vertexShader: VS, fragmentShader: 'varying vec2 u;\n' + f, depthTest: false, depthWrite: false, ...o });
      this.pre = sm({ t: null, px: new R3.Vector2() }, 'uniform sampler2D t;uniform vec2 px;vec3 g(vec2 o){vec3 c=min(texture2D(t,u+o*px).rgb,vec3(12.));float l=max(c.r,max(c.g,c.b));return c*max(0.,l-.95)/(l+.001)/(1.+l*.12);}void main(){gl_FragColor=vec4((g(vec2(-1,-1))+g(vec2(1,-1))+g(vec2(-1,1))+g(vec2(1,1)))*.25,1.);}');
      this.dn = sm({ t: null, px: new R3.Vector2() }, 'uniform sampler2D t;uniform vec2 px;void main(){vec3 c=texture2D(t,u).rgb*4.;c+=texture2D(t,u+px*vec2(1,1)).rgb+texture2D(t,u+px*vec2(-1,1)).rgb+texture2D(t,u+px*vec2(1,-1)).rgb+texture2D(t,u+px*vec2(-1,-1)).rgb;gl_FragColor=vec4(c/8.,1.);}');
      this.up = sm({ t: null, px: new R3.Vector2() }, 'uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){float w=(i==0?2.:1.)*(j==0?2.:1.);c+=texture2D(t,u+px*vec2(float(i),float(j))).rgb*w;}gl_FragColor=vec4(c/16.,1.);}', { blending: R3.CustomBlending, blendSrc: R3.OneFactor, blendDst: R3.OneFactor, transparent: true });
      this.ao = sm({ t: null, px: new R3.Vector2(), nf: new R3.Vector2(), pr: new R3.Vector2() }, `#include <packing>
uniform sampler2D t;uniform vec2 px,nf,pr;vec3 P(vec2 q){float z=perspectiveDepthToViewZ(unpackRGBAToDepth(texture2D(t,q)),nf.x,nf.y);return vec3((q*2.-1.)*pr*-z,z);}
void main(){vec3 p=P(u);vec3 a=P(u+vec2(px.x,0.))-p,a2=p-P(u-vec2(px.x,0.)),b=P(u+vec2(0.,px.y))-p,b2=p-P(u-vec2(0.,px.y));vec3 n=normalize(cross(abs(a.z)<abs(a2.z)?a:a2,abs(b.z)<abs(b2.z)?b:b2));
float r0=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832,o=0.;float sr=1.05/(-p.z);for(int i=0;i<14;i++){float f=(float(i)+.5)/14.,g=r0+float(i)*2.39996;vec2 d=vec2(cos(g),sin(g))*sqrt(f)*sr/pr;vec3 v=P(u+d)-p;float L=length(v)+.0001;o+=max(0.,dot(n,v/L)-.12)*smoothstep(1.7,.3,L);}gl_FragColor=vec4(vec3(clamp(1.-o/14.*2.3,0.,1.)),1.);}`);
      this.fin = sm({ t: null, b: null, a: null, ap: new R3.Vector2(), useA: 0, k: .25, exp: 1, asp: 1, tm: 0 }, `uniform sampler2D t,b,a;uniform vec2 ap;uniform float useA,k,exp,asp,tm;
vec3 aces(vec3 v){v*=.6;v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v;v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.4329510)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*v,0.,1.);}
void main(){vec3 c=texture2D(t,u).rgb;if(useA>.5){float o=0.;for(int i=0;i<4;i++)for(int j=0;j<4;j++)o+=texture2D(a,u+ap*(vec2(float(i),float(j))-1.5)).r;o/=16.;float l=dot(c,vec3(.33));c*=mix(vec3(o)*vec3(1.,.96,.98)+(1.-o)*vec3(.03,.0,.03),vec3(1.),smoothstep(1.,3.,l));}
c+=texture2D(b,u).rgb*k;c=aces(c*exp*1.55);c=pow(c,vec3(1./2.2));c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.02);c=mix(c,c*c*(3.-2.*c),.42);vec2 v=(u-.5)*vec2(min(asp,1.5),1.);c*=1.-dot(v,v)*.42;c+=(fract(sin(dot(gl_FragCoord.xy+tm,vec2(12.9898,78.233)))*43758.5453)-.5)/160.;gl_FragColor=vec4(c,1.);}`);
      this.ao.extensions = { derivatives: true };
    }
    size(w, h, q) {
      [this.main, this.dr, this.ar, ...this.b].forEach(r => r && r.dispose()); const o = { type: R3.HalfFloatType, minFilter: R3.LinearFilter, magFilter: R3.LinearFilter, format: R3.RGBAFormat }; w = Math.max(8, w | 0); h = Math.max(8, h | 0); this.w = w; this.h = h;
      this.main = q >= 2 ? new R3.WebGLMultisampleRenderTarget(w, h, o) : new R3.WebGLRenderTarget(w, h, o); if (q >= 2) this.main.samples = 4; this.b = []; for (let i = 1; i < 7; i++) this.b.push(new R3.WebGLRenderTarget(Math.max(2, w >> i), Math.max(2, h >> i), { ...o, depthBuffer: false }));
      this.dr = this.ar = null; if (q >= 3) { const W = w >> 1, H = h >> 1; this.dr = new R3.WebGLRenderTarget(W, H, { minFilter: R3.NearestFilter, magFilter: R3.NearestFilter }); this.ar = new R3.WebGLRenderTarget(W, H, { minFilter: R3.LinearFilter, magFilter: R3.LinearFilter, depthBuffer: false }); }
    }
    pass(m, to, clear = true) { this.q.material = m; this.ren.setRenderTarget(to); this.ren.autoClear = clear; this.ren.render(this.sc, this.cam); this.ren.autoClear = true; }
    render(scene, cam, hide, time) {
      const r = this.ren; r.setRenderTarget(this.main); r.render(scene, cam); this.info = { calls: r.info.render.calls, tris: r.info.render.triangles };
      if (this.dr) { const vis = hide.map(o => o.visible), bg = scene.background; hide.forEach(o => o.visible = false); scene.background = null; scene.overrideMaterial = this.depthM; r.shadowMap.autoUpdate = false; r.setClearColor(0xffffff, 1); r.setRenderTarget(this.dr); r.clear(); r.render(scene, cam); r.setClearColor(0, 1); r.shadowMap.autoUpdate = true; scene.overrideMaterial = null; scene.background = bg; hide.forEach((o, i) => o.visible = vis[i]); const u = this.ao.uniforms, t = Math.tan(cam.fov * Math.PI / 360); u.t.value = this.dr.texture; u.px.value.set(1 / this.dr.width, 1 / this.dr.height); u.nf.value.set(cam.near, cam.far); u.pr.value.set(t * cam.aspect, t); this.pass(this.ao, this.ar); }
      const b = this.b, st = (m, s) => { m.uniforms.t.value = s.texture; m.uniforms.px.value.set(1 / s.width, 1 / s.height); return m; }; this.pass(st(this.pre, this.main), b[0]); for (let i = 1; i < b.length; i++) this.pass(st(this.dn, b[i - 1]), b[i]); for (let i = b.length - 1; i > 0; i--) this.pass(st(this.up, b[i]), b[i - 1], false);
      const f = this.fin.uniforms; f.t.value = this.main.texture; f.b.value = b[0].texture; f.useA.value = this.ar ? 1 : 0; f.a.value = this.ar ? this.ar.texture : null; if (this.ar) f.ap.value.set(1 / this.ar.width, 1 / this.ar.height); f.asp.value = cam.aspect; f.tm.value = (time * 60 | 0) % 100; this.pass(this.fin, null);
    }
  }
  // soft dark or tinted decals (contact shadow, scorch) and shield bubbles
  const decal = () => new R3.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, vertexShader: 'attribute vec4 iC;varying vec2 p;varying vec4 c;void main(){p=uv*2.-1.;c=iC;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 p;varying vec4 c;void main(){float d=length(p);if(d>1.)discard;float a=1.-d;gl_FragColor=vec4(c.rgb,c.a*a*a*(3.-2.*a));}' });
  const bubble = () => new R3.ShaderMaterial({ transparent: true, depthWrite: false, blending: R3.AdditiveBlending, uniforms: { time: U.time }, vertexShader: 'attribute vec4 iC;varying vec4 c;varying vec3 n,v,o;void main(){c=iC;o=position;vec4 q=modelViewMatrix*instanceMatrix*vec4(position,1.);v=-normalize(q.xyz);n=normalize(normalMatrix*mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*q;}', fragmentShader: 'varying vec4 c;varying vec3 n,v,o;uniform float time;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(v))),2.2);float h=pow(.5+.5*sin(o.y*46.-time*14.),6.)*.25;gl_FragColor=vec4(c.rgb*(f*2.4+h)*c.a,1.);}' });
  return { U, textures, materials, env, Post, decal, bubble, mats };
})();
