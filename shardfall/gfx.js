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
  const BHF = `
float panel(vec2 o){vec2 c=o*1.45+vec2(.31,.17);c.x+=step(.5,fract(c.y*.5))*.37;vec2 q=abs(fract(c)-.5);float l=.5-max(q.x,q.y);return 1.-smoothstep(.012,.032,l);}
float BH(vec2 o,float org,float mt){float h=fb(o*5.)*.012-panel(o)*.014*mt;if(org>.5){vec2 c=vor(o*5.);h+=(1.-c.x)*.045;}return h;}`;
  const GHF = `
float crack(vec2 g,float m){float k=smoothstep(.40,.56,vn(g*.21+m*3.+5.));vec2 c=vor(g*.55+fb(g*1.3)*.55);return (1.-smoothstep(.01,.07,c.y))*k;}
float GH(vec2 g,float m,float sl,float gw){float h=fb(g*1.9)*.24+fb(g*6.+3.)*.055;h-=crack(g,m)*.09*(1.-sl);if(gw>.01){vec2 c=vor(g*1.35+fb(g*1.9)*.5);h+=gw*((1.-c.x)*.16+(1.-smoothstep(.02,.2,c.y))*.05);}return h;}`;
  const U = { fogT: { value: null }, fogA: { value: 1 }, time: { value: 0 } }, mats = {};
  // kind: body | team | glow | ground
  function patch(m, kind, N) {
    m.customProgramCacheKey = () => 'sf-' + kind; m.defines = m.defines || {};
    m.onBeforeCompile = s => {
      s.uniforms.fogT = U.fogT; s.uniforms.fogA = U.fogA; s.uniforms.time = U.time;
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
      let f = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;varying vec3 vO;varying vec3 vON;varying vec2 vMR;varying vec3 oX;varying vec3 oY;uniform sampler2D fogT;uniform float fogA;uniform float time;' + NOISE + (kind === 'ground' ? GHF : BHF));
      if (kind === 'body' || kind === 'team') f = f.replace('#include <color_fragment>', `#include <color_fragment>
vec3 an=abs(vON);vec2 ou=an.y>an.x&&an.y>an.z?vO.xz:an.x>an.z?vO.zy:vO.xy;
float met=vMR.x,grime=fb(ou*3.1+vO.y),fine=vn(ou*34.);
float dirt=smoothstep(.0,.9,1.-vO.y)*.28;diffuseColor.rgb*=mix(.72,1.18,grime)*(1.-dirt*grime);
float mt=step(.3,met)*step(met,.95),pan=panel(ou)*mt;diffuseColor.rgb*=1.-pan*.5;diffuseColor.rgb*=1.-mt*.16*step(.5,h21(floor(ou*1.45+vec2(.31,.17))+floor(vO.y*2.)));float wear=smoothstep(.62,.74,fb(ou*7.3+2.))*step(.3,met);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.52,.5),wear*.35);
float org=step(met,.02)*step(vMR.y,.45);vec2 vc=org>0.?vor(ou*5.):vec2(0.,1.);diffuseColor.rgb*=1.-org*.5*(1.-smoothstep(.02,.2,vc.y));`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vMR.y+(grime-.5)*.4-wear*.15+org*vc.x*.2,.08,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=clamp(met+wear*.3,0.,1.);')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
#ifndef BARE
float e=.02;float b0=BH(ou,org,mt),bx=BH(ou+vec2(e,0.),org,mt)-b0,by=BH(ou+vec2(0.,e),org,mt)-b0;vec3 oZ=cross(oX,oY);vec3 tU=an.y>an.x&&an.y>an.z?oX:an.x>an.z?oZ:oX,tV=an.y>an.x&&an.y>an.z?oZ:oY;normal=normalize(normal-(tU*bx+tV*by)*(1./e));
#endif`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
float rim=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);totalEmissiveRadiance+=${kind === 'team' ? 'diffuseColor.rgb*.16+diffuseColor.rgb*rim*.7' : 'vec3(.9,.62,.55)*rim*.10+diffuseColor.rgb*rim*org*.5'};`);
      if (kind === 'ground') f = f.replace('#include <color_fragment>', `#include <color_fragment>
vec4 F0=texture2D(fogT,vW.xz/${N}.);vec3 gn=normalize(vON);float slope=smoothstep(.1,.42,1.-gn.y);vec2 gu=mix(vW.xz,vec2(vW.x+vW.z,vW.y*1.7),step(.5,slope));
float mac=fb(vW.xz*.16+3.),det=fb(gu*1.9),gr=vn(gu*17.);
float rip=sin(gu.x*3.4+gu.y*7.+det*7.)*.5+.5;float sand=(1.-slope)*smoothstep(.42,.62,mac);
float crk=crack(gu,mac)*(1.-slope*.7);sand*=1.-crk;
float str=sin(vW.y*13.+det*5.+mac*6.)*.5+.5;
vec3 dc=diffuseColor.rgb;dc*=mix(.62,1.32,det)*mix(.86,1.12,gr);dc=mix(dc,dc*vec3(1.25,1.08,.92),sand*(.35+.3*rip));dc=mix(dc,mix(dc*vec3(.5,.42,.5),dc*vec3(1.25,.95,.85),str),slope*.75);
vec2 pv=vor(gu*2.3+det);float peb=(1.-smoothstep(.07,.13,pv.x))*smoothstep(.62,.72,vn(gu*.6+9.))*(1.-slope);dc=mix(dc,vec3(.17,.12,.14)*(.6+gr),peb);dc*=1.-crk*.72;
float vein=crk*smoothstep(.63,.74,fb(vW.xz*.09+31.));
float gw=smoothstep(.3,.62,F0.g+(det-.5)*.35);vec2 gv=gw>.01?vor(vW.xz*1.35+det*.5):vec2(0.,1.);float gl=1.-smoothstep(.02,.17,gv.y);
dc=mix(dc,mix(vec3(.12,.018,.07),vec3(.34,.05,.16),gv.x*.9+gr*.2),gw*.93);diffuseColor.rgb=dc;
float cloud=smoothstep(.42,.72,fb(vW.xz*.035+vec2(time*.011,time*.006)));`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(.95,.72,det*slope),.28+.3*gr,gw*.85);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=0.;')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
#ifndef BARE
float e=.035;float g0=GH(gu,mac,slope,gw),gx=GH(gu+vec2(e,0.),mac,slope,gw)-g0,gy=GH(gu+vec2(0.,e),mac,slope,gw)-g0;vec3 gT=mix(vec3(1.,0.,0.),normalize(vec3(gn.z+.001,0.,-gn.x)),slope),gB=mix(vec3(0.,0.,1.),vec3(0.,1.,0.),slope);normal=normalize(normal-mat3(viewMatrix)*(gT*gx+gB*gy)*(.85/e));
#endif`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance+=vec3(.05,.95,.85)*vein*(1.-gw)*(.55+.35*sin(time*1.3+mac*20.))+vec3(.95,.10,.28)*gl*gw*(.10+.16*pow(.5+.5*sin(time*1.8-length(vW.xz-48.)*.8+gv.x*3.),4.));`)
        .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.directDiffuse*=1.-.42*cloud;');
      if (kind === 'glow') f = f.replace('#include <color_fragment>', `#include <color_fragment>
float fr=.5+.5*dot(normalize(vON),normalize(vec3(-.4,.8,.45)));diffuseColor.rgb*=mix(.28,2.7,fr*fr*fr)*(1.3+.25*sin(time*2.2+vW.x*1.7+vW.z))*mix(.85,1.25,vn(vO.xy*9.+vO.z*5.));`);
      f = f.replace('#include <tonemapping_fragment>', `float fv=mix(1.,texture2D(fogT,vW.xz/${N}.).r,fogA);vec3 fc=gl_FragColor.rgb;float lum=dot(fc,vec3(.3,.5,.2));gl_FragColor.rgb=mix(vec3(.0065,.003,.008),mix(vec3(lum)*vec3(.62,.55,.75),fc,smoothstep(.45,1.,fv)),fv*fv);
#include <tonemapping_fragment>`);
      s.fragmentShader = f;
    }; return m;
  }
  function materials(N, env) {
    const std = o => new R3.MeshStandardMaterial({ envMap: env, envMapIntensity: 1, ...o });
    mats.body = patch(std({ vertexColors: true }), 'body', N); mats.team = patch(std({ color: '#fff' }), 'team', N); mats.glow = patch(new R3.MeshBasicMaterial({ vertexColors: true }), 'glow', N); mats.ground = patch(std({ vertexColors: true, envMapIntensity: .55 }), 'ground', N); return mats;
  }
  // sky dome used only for reflections and ambient light
  function env(ren) {
    const sc = new R3.Scene(), g = new R3.SphereGeometry(50, 32, 24), m = new R3.ShaderMaterial({ side: R3.BackSide, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 d;void main(){vec3 n=normalize(d);float y=n.y;vec3 c=mix(vec3(.95,.46,.30),vec3(.20,.20,.42),smoothstep(0.,.65,y));c=mix(c,vec3(.24,.10,.09),1.-smoothstep(-.25,.02,y));float s=max(0.,dot(n,normalize(vec3(-.5,.62,-.42))));c+=vec3(1.,.72,.45)*(pow(s,60.)*9.+pow(s,6.)*.6);float k=max(0.,dot(n,normalize(vec3(.8,.35,.5))));c+=vec3(.25,.6,.75)*pow(k,8.)*.8;gl_FragColor=vec4(c,1.);\n#include <encodings_fragment>\n}' });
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
c+=texture2D(b,u).rgb*k;c=aces(c*exp*1.55);c=pow(c,vec3(1./2.2));c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.13);c=mix(c,c*c*(3.-2.*c),.22);vec2 v=(u-.5)*vec2(min(asp,1.5),1.);c*=1.-dot(v,v)*.42;c+=(fract(sin(dot(gl_FragCoord.xy+tm,vec2(12.9898,78.233)))*43758.5453)-.5)/160.;gl_FragColor=vec4(c,1.);}`);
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
  return { U, materials, env, Post, decal, bubble, mats };
})();
