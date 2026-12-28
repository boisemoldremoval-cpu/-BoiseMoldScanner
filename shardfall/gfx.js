// Shardfall graphics core: PBR materials with procedural detail, image-based light, HDR post pipeline.
// moving parts. mvP: pivot, amount. mvA: kind, speed, axis as two angles. iQ: turret angle, recoil, running spin, activity
const MVF = `
attribute vec4 mvP;attribute vec4 mvA;attribute vec4 iQ;
vec3 RA(vec3 p,vec3 a,float t){float c=cos(t),s=sin(t);return p*c+cross(a,p)*s+a*dot(a,p)*(1.-c);}
void TR(inout vec3 p,inout vec3 n,inout vec3 A,inout vec3 B,vec3 c,vec3 a,float t){p=c+RA(p-c,a,t);n=RA(n,a,t);A=RA(A,a,t);B=RA(B,a,t);}
vec2 R2(vec2 v,float t){float c=cos(t),s=sin(t);return vec2(v.x*c-v.y*s,v.y*c+v.x*s);}
// a crane at work: swings to a spot, rocks to a stop, waits, picks the next
float HS(float i){return 2.*fract(sin(i*12.9898)*43758.5453)-1.;}
float HD(float x,float s){float i=floor(x),f=x-i,a=HS(i+s),b=HS(i+1.+s),r=max(0.,f-.45);return mix(a,b,smoothstep(0.,.45,f))+(b-a)*.07*sin(r*34.)*exp(-r*9.);}
// moves a vertex p with its normal n and two more directions A, B
void MV(inout vec3 p,inout vec3 n,inout vec3 A,inout vec3 B){
float k=mvA.x;vec3 ex=vec3(1.,0.,0.),ey=vec3(0.,1.,0.);
if(k>12.5){ // crawler track: shoes run round the belt by the distance rolled. iP.x distance, iP.y extra for turning
float S=mvA.y,R=mvA.z,y=p.y-mvP.y,z=p.z,zc=clamp(z,-S,S),r=length(vec2(y,z-zc)),pi=3.14159265,a=atan(z-zc,y),per=4.*S+2.*pi*R,s=abs(z)<=S?(y>0.?z+S:3.*S+pi*R-z):z>0.?2.*S+R*a:4.*S+2.*pi*R+R*a,b;
if(abs(z)<=S)a=y>0.?0.:pi;s=mod(s+mod(iP.x-iP.y*mvA.w,mvP.w),per);
if(s<2.*S){b=0.;z=s-S;}else if(s<2.*S+pi*R){b=(s-2.*S)/R;z=S;}else if(s<4.*S+pi*R){b=pi;z=3.*S+pi*R-s;}else{b=pi+(s-4.*S-pi*R)/R;z=-S;}
p.y=mvP.y+cos(b)*r;p.z=z+sin(b)*r;b-=a;n=RA(n,ex,b);A=RA(A,ex,b);B=RA(B,ex,b);}
else if(k>.5){float md=floor(iQ.w*.1),aw=mod(iQ.w,10.)>8.5?0.:iQ.w-md*10.,ck=md>.5?iQ.z*mvA.y:time*mvA.y+iQ.z; // buildings run on their own clock: iQ.w is 10 steel, 20 flesh, 30 gold, plus how hard it works (0 to 1), or plus 9 once its lights are out
float am=mvP.w,T=ck+dot(mvP.xyz,vec3(3.1,1.7,2.3));vec3 c=mvP.xyz,a=vec3(sin(mvA.z)*cos(mvA.w),cos(mvA.z),sin(mvA.z)*sin(mvA.w));float t=0.;vec3 o=vec3(0.);
if(k<1.5){t=md>.5?ck:time*mvA.y+iQ.z*sign(mvA.y);o.y=am*sin(time*1.4+c.x*3.+c.z*2.);}
else if(md==1.&&(k<3.5||k>4.5&&k<5.5&&mvA.y<2.)){float w=am*HD(ck*.5,floor(c.x*7.+iP.x));if(k<3.5)t=w;else o=a*w;}
else if(k<3.5){t=am*sin(T)+iQ.y*fract(k)*10.*sign(am);if(fract(k)<.05)t=am*sin(T);}
else if(k<4.5){t=iQ.x;p.z-=am*iQ.y;}
else if(k<5.5)o=a*am*sin(T);
else if(k<7.5)t=am*(sin(T)*aw+.18*sin(T*.21));
else if(k<8.5)o=-a*am*iQ.y;
else if(k<9.5)o=a*am*fract(ck);
else if(k<10.5){float h=max(0.,p.y-c.y),q=T+dot(p.xz,vec2(2.1,1.3));o=vec3(sin(q-h*1.9),0.,cos(q*.83-h*1.6))*am*h*h/(.45+h)*1.3;o.y=-.22*am*h*abs(o.x+o.z);}
else if(k<11.5){float b=fract(T*.159),bt=exp(-pow((b-.16)*13.,2.))+.6*exp(-pow((b-.42)*11.,2.))-.25;p=c+(p-c)*(1.+am*(md==2.?1.9*bt:.7*sin(T)+.3*sin(T*2.3)));} // flesh beats like a heart
else o=a*am*smoothstep(0.,1.,md>.5?iQ.y:iQ.w);
if(t!=0.)TR(p,n,A,B,c,a,t);p+=o;}
if(iQ.w>19.&&iQ.w<21.5){float s=pow(.5+.5*sin(p.y*2.6-iQ.z*2.4),3.);p.xz*=1.+(.014+.030*(iQ.w-20.))*s*smoothstep(.1,.7,p.y);} // a swallow travels up the body
// how it walks. 1 runs, 2 strides, 3 crawls and bites, 4 runs and slashes, 5 crawls and shoots, 6 floats. iP.x: 2 pi per full step, iP.y: how much it is moving
float gl=abs(lg.x),g=gl>.5?gl:lg.z<-.5?-lg.z:0.;
if(g>.5){float h=abs(lg.y),m=iP.y,W=6.2831853,u=iP.x/W;bool cr=g>2.5&&g<3.5||g>4.5&&g<5.5,wk=g>1.5&&g<2.5,fl=g>5.5,ml=g>2.5&&g<4.5;
float L=h*(cr?mix(.95,.55,clamp((h-.3)/.6,0.,1.))*(h>1.5?.5:1.):wk?.42:.52),D=cr?.5:wk?.56:.42,c2=cos(2.*W*(u-D*.5)),md=cos(W*(u-D*.5));
vec3 bo=fl?vec3(0.):m*h*(cr?vec3(0.,.035*c2,0.):wk?vec3(.07*md,.035*c2-.06,0.):vec3(.025*md,-.045*c2-.075,0.));
if(gl>.5){float ph=fract(u+(lg.x>0.?0.:.5)),s=max(0.,(ph-D)/(1.-D)),e=s*s*(3.-2.*s),f=ph<D?L*(1.-2.*ph/D):L*(2.*e-1.),l=ph<D?0.:sin(3.14159*pow(s,.8));
if(cr){float w=clamp((h-p.y)/h,0.,1.);p.z+=f*m*w;p.y+=l*m*w*h*.34;p.x+=sign(p.x)*l*m*w*h*.08;p+=bo*(1.-w);}
else{ // thigh, shin and foot: solve the knee for where the foot has to be
float off=smoothstep(D-.16,D,ph)*(1.-smoothstep(0.,.5,s)),ft=(ph<D?.3*max(0.,1.-ph/.12)-.75*off:mix(-.75,.3,e))*m,a1=h*.45,b1=h*.35;
vec2 H=vec2(0.,h+bo.y),q=vec2(f*m,h*(.2+m*(l*(wk?.24:.44)+off*.13)))-H;float d=clamp(length(q),h*.3,h*.79999),th=atan(q.x,-q.y)+acos(clamp((a1*a1+d*d-b1*b1)/(2.*a1*d),-1.,1.)),sh=th-3.14159265+acos(clamp((a1*a1+b1*b1-d*d)/(2.*a1*b1),-1.,1.));
vec2 v=p.zy,kr=vec2(0.,h*.55),ar=vec2(0.,h*.2),p1=H+R2(v-vec2(0.,h),th),kn=H+R2(kr-vec2(0.,h),th),p2=kn+R2(v-kr,sh),p3=kn+R2(ar-kr,sh)+R2(v-ar,ft);
float w1=smoothstep(h*.49,h*.61,p.y),w2=smoothstep(h*.14,h*.23,p.y),t=-mix(ft,mix(sh,th,w1),w2);p.x+=bo.x*clamp(p.y/h,0.,1.);p.zy=mix(p3,mix(p2,p1,w1),w2);n=RA(n,ex,t);A=RA(A,ex,t);B=RA(B,ex,t);}}
else{float w=smoothstep(h*.95,h*1.25+.05,p.y),q=time*.7+iQ.z;vec3 c=vec3(0.,h,0.);
float y=w*((cr||fl?.04:.17)*m*cos(W*u)+(sin(q*.4)+sin(q*.23+2.))*.08*(1.-m)+clamp(iQ.x,-.9,.9)*(cr?.25:.45)),r=w*((cr?0.:wk?.05:fl?.1:.16)*m+sin(q*1.7)*.02+iQ.y*(ml?.2:-.1));
TR(p,n,A,B,c,ex,r);TR(p,n,A,B,c,ey,y);if(wk)TR(p,n,A,B,c,vec3(0.,0.,1.),-w*m*md*.045);p.xz*=1.+w*.014*sin(q*1.7);p.y+=w*h*.022*sin(q*1.7+.6);if(ml)p.z+=iQ.y*h*.12;p+=bo;}}
else if(lg.z>.001){float ax=abs(p.x);p.y+=sin(iP.x*.55-ax*.9)*ax*lg.z*.42*(.72+.28*sin(iP.x*.09));} // wings: the tip lags behind the root, strong beats and lazy ones
if(lg.x==0.&&lg.y<-50.){float h=max(0.,p.y-.3),q=time*1.1+iQ.z+p.y*1.3;p.xz+=vec2(sin(q+p.x*1.2),cos(q*.8+p.z*1.2))*h*h*(-lg.y-50.);}}`;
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
uniform sampler2D plateC,plateN,rustC,hideC,hideN,rockC,rockN,paintC,paintN,skinC,skinN;
float panel(vec2 o){vec2 c=o*1.45+vec2(.31,.17);c.x+=step(.5,fract(c.y*.5))*.37;vec2 q=abs(fract(c)-.5);float l=.5-max(q.x,q.y);return 1.-smoothstep(.012,.032,l);}
float pd(vec2 o){vec2 c=o*1.45+vec2(.31,.17);c.x+=step(.5,fract(c.y*.5))*.37;vec2 q=abs(fract(c)-.5);return .5-max(q.x,q.y);}
vec2 pc2(vec2 o){vec2 c=o*1.45+vec2(.31,.17);c.x+=step(.5,fract(c.y*.5))*.37;return floor(c);}
float rivet(vec2 o){vec2 c=o*1.45+vec2(.31,.17);c.x+=step(.5,fract(c.y*.5))*.37;vec2 q=abs(abs(fract(c)-.5)-.41);return 1.-smoothstep(.018,.034,length(q));}
float BH(vec2 o,float mt){return (rivet(o)*.010-panel(o)*.016)*mt;}`;
  const GHF = `
uniform sampler2D plateC,plateN,dirtC,dirtN,gravC,gravN,hideC,hideN,rockC,rockN,crackC,crackN,foundT;`;
  const U = { fogT: { value: null }, foundT: { value: null }, fogA: { value: 1 }, time: { value: 0 } }, mats = {}, TX = {};
  function textures(ren) {
    const px = new R3.DataTexture(new Uint8Array([128, 128, 200, 255]), 1, 1, R3.RGBAFormat); px.needsUpdate = true; const jobs = [];
    for (const k in TEX) for (const s in TEX[k]) { const u = TX[k + s.toUpperCase()] = { value: px }, im = new Image(); jobs.push(new Promise(ok => { im.onload = () => { const t = new R3.Texture(im); t.wrapS = t.wrapT = R3.RepeatWrapping; t.format = R3.RGBFormat; t.anisotropy = Math.min(8, ren.capabilities.getMaxAnisotropy()); t.needsUpdate = true; u.value = t; ok(); }; im.onerror = ok; im.src = TEX[k][s]; })); }
    return Promise.all(jobs);
  }
  // kind: body | team | glow | ground
  function patch(m, kind, N) {
    m.customProgramCacheKey = () => 'sf-' + kind; m.defines = m.defines || {}; if (kind === 'ground') m.defines.GND = 1;
    m.onBeforeCompile = s => {
      s.uniforms.foundT = U.foundT; s.uniforms.fogT = U.fogT; s.uniforms.fogA = U.fogA; s.uniforms.time = U.time; Object.assign(s.uniforms, TX);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
varying vec3 vW;varying vec3 vO;varying vec3 vON;varying vec2 vMR;varying vec3 oX;varying vec3 oY;attribute vec2 mr;attribute vec3 lg;attribute vec2 iP;varying vec2 vT;uniform float time;varying float vCut;${MVF}`).replace('#include <beginnormal_vertex>', '\n#define MVD\nvec3 objectNormal=normal,mvQ=position,oXA=vec3(1.,0.,0.),oYA=vec3(0.,1.,0.);MV(mvQ,objectNormal,oXA,oYA);\n').replace('#include <begin_vertex>', `#include <begin_vertex>
vO=position;vON=normal;vMR=mr;vT=uv;
#ifndef MVD
vec3 mvN=normal,mvQ=position,oXA=vec3(1.,0.,0.),oYA=vec3(0.,1.,0.);MV(mvQ,mvN,oXA,oYA);${kind === 'glow' ? 'if(mod(iQ.w,10.)>8.5)mvQ=vec3(0.,-60.,0.);' : ''}
#endif
transformed=mvQ;vec4 wF=vec4(transformed,1.);mat3 oM=mat3(modelViewMatrix);
#ifdef USE_INSTANCING
oM=oM*mat3(instanceMatrix);
#endif
oX=normalize(oM*oXA);oY=normalize(oM*oYA);
// a building under construction is cut flat at the height reached so far (iP.y below 0; below -100 for Auric)
vCut=iP.y<-100.?-iP.y-100.:iP.y<0.?-iP.y:999.;if(wF.y>vCut){wF.y=vCut+(wF.y-vCut)*.012;transformed.y=wF.y;}if(iP.y<-100.)vCut+=1000.;
#ifdef USE_INSTANCING
wF=instanceMatrix*wF;
#endif
vW=(modelMatrix*wF).xyz;`);
      let f = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;varying vec3 vO;varying vec3 vON;varying vec2 vMR;varying vec3 oX;varying vec3 oY;uniform sampler2D fogT;uniform float fogA;uniform float time;varying vec2 vT;varying float vCut;' + NOISE + TXF + (kind === 'ground' ? GHF : kind === 'glow' ? '' : kind === 'scan' ? 'uniform sampler2D scanC,scanN;' : BHF));
      if (kind === 'body' || kind === 'team') f = f.replace('#include <color_fragment>', `#include <color_fragment>
vec3 tw=TW(vON),an=abs(vON);vec2 ou=an.y>an.x&&an.y>an.z?vO.xz:an.x>an.z?vO.zy:vO.xy;
float sc=step(1.,vMR.y),rg=vMR.y-sc,met=vMR.x,mt=step(.1,met),org=step(met,.02)*step(rg,.5),stone=step(met,.02)*(1.-org),gold=step(.8,met),grime=fb(ou*2.7+vO.y);
vec4 dn=vec4(0.,0.,0.,.6);float wear=0.,dust=0.;vec3 lit=vec3(0.);
// baked occlusion and curvature: worn edges, dirt in the creases
float fly=step(vT.x,-.001),has=step(.001,abs(vT.x)),ao=mix(1.,abs(vT.x),has),edg=clamp(vT.y*1.7,0.,1.)*has,cre=clamp(max(-vT.y*1.3,0.)+max(0.,.62-ao)*.9,0.,1.)*has;
#ifndef LITE
float brk=vn(ou*11.+vO.y*6.)*.6+vn(ou*27.+vO.z*9.)*.4;
#else
float brk=vn(ou*11.+vO.y*6.);
#endif
float scuff=smoothstep(.40,.56,edg*.8+brk*.5-.13);float bone=${kind === 'team' ? '0.' : 'smoothstep(.24,.34,vColor.r)*step(vMR.x,.02)*step(vMR.y-step(1.,vMR.y),.5)'};${kind === 'team' ? 'diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.55,.15))),diffuseColor.rgb,mix(.76,.66,org))*mix(.86,.64,org);' : ''}
if(mt>.5){vec3 q=vO*mix(.55,.9,sc);vec3 c=TC(plateC,q,tw);dn=TN(plateN,q,tw);float l=dot(c,vec3(.33))/.085;diffuseColor.rgb*=mix(1.,clamp(l,.25,2.),mix(.7,.35,gold));
vec3 r=TC(rustC,vO*.38+.37,tw);float rs=smoothstep(.02,.10,r.r-r.b)*(1.-gold)*smoothstep(.75,.0,vO.y*.55+grime*.4-.1);diffuseColor.rgb=mix(diffuseColor.rgb,r*1.5,rs*(1.-.5*sc)*${kind === 'team' ? '.35' : '.7'});

#ifndef LITE
if(gold<.5){vec3 pq=vO*mix(.42,.8,sc)+.13;vec3 pc=TC(paintC,pq,tw);vec4 pn=TN(paintN,pq,tw);float chip=smoothstep(-.004,.03,pc.r-pc.g)*${kind === 'team' ? '1.' : '.55'};diffuseColor.rgb*=mix(1.,clamp(pc.g/.09,.45,1.5),${kind === 'team' ? '.8' : '.35'});diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.062,.045),chip);dn.xyz=mix(dn.xyz,pn.xyz*1.3,${kind === 'team' ? '.7' : '.3'});dn.w=mix(dn.w,pn.w,.5)+chip*.25;}
else{diffuseColor.rgb*=vec3(.98,.90,.78);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.075,.052,.030),smoothstep(.40,.70,grime-l*.08+.06)*.70);dn.w+=smoothstep(.45,.7,grime)*.35;}
#endif
wear=smoothstep(.17,.32,r.b)*(1.-gold);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.35,.36),wear*.55);
float pan=mix(panel(ou),panel(ou*2.3)*.55,sc);diffuseColor.rgb*=1.-pan*.62;${kind === 'body' ? `lit+=gold*pow(pan,3.)*step(.45,h21(pc2(ou)+9.))*vec3(.08,.40,1.)*(.10+1.5*pow(.5+.5*sin(vW.y*2.2+vW.x*.5-time*1.7),6.));if(gold<.5&&sc<.5&&an.y<.5){vec2 wc=ou*vec2(3.1,3.7),wi=floor(wc),wf=abs(fract(wc)-.5);float on=step(.80,h21(wi+floor(vO.z*.5)*7.))*step(.55,vO.y)*(1.-smoothstep(.24,.29,max(wf.x,wf.y*1.4)));float fl=.75+.25*step(.12,vn(vec2(time*2.,wi.x*9.+wi.y)));lit+=on*mix(vec3(1.,.62,.25),vec3(.5,.8,1.),step(.6,h21(wi+4.)))*1.5*fl;diffuseColor.rgb*=1.-on*.8;}` : ''}diffuseColor.rgb*=1.-(1.-gold)*(1.-sc)*.22*step(.5,h21(floor(ou*1.45+vec2(.31,.17))+floor(vO.y*2.)));diffuseColor.rgb*=1.+rivet(ou)*.5*(1.-sc);
#ifndef BARE
float cel=h21(pc2(ou)+2.);${kind === 'team' ? 'diffuseColor.rgb*=mix(1.,.86+.42*cel,1.-sc*.4);float ins=1.-smoothstep(.005,.014,abs(pd(ou*mix(1.,2.3,sc))-.085));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.43,.48),ins*.34*step(.35,cel));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.26,.24,.22),scuff*.7);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.46,.47,.49),smoothstep(.55,.9,scuff*edg*1.5));' : 'diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.44,.45,.47),vec3(1.,.77,.38),gold),scuff*mix(.8,.72,gold));diffuseColor.rgb*=mix(vec3(1.34),vec3(1.56,1.60,2.0),gold);float fil=panel(ou*5.3)*gold*step(.62,cel);diffuseColor.rgb*=1.-fil*.42;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.022,.070,.058),gold*smoothstep(.35,.9,cre+brk*.35-.15)*.7);'}
wear=max(wear,scuff*.9);float drip=smoothstep(.56,.84,vn(vec2(ou.x*8.,ou.y*.8+cel*9.)))*step(an.y,.6);diffuseColor.rgb*=1.-.28*drip*(1.-sc*.6);diffuseColor.rgb*=mix(vec3(1.),vec3(.30,.26,.23),cre*.62*(1.-gold*.5));dn.w+=cre*.18+drip*.1;
#endif
}
if(org>.5){vec3 q=vO*.62;vec3 c=TC(hideC,q,tw);dn=TN(hideN,q,tw);diffuseColor.rgb*=mix(vec3(1.),clamp(c/.042,0.,3.2),.62);
#ifndef LITE
vec3 sq=vO*1.15+.2;float sk=dot(TC(skinC,sq,tw),vec3(.4,.5,.1))/.152;vec4 sn=TN(skinN,sq,tw);diffuseColor.rgb*=mix(1.,clamp(sk,.4,1.8),.8);dn.xyz=dn.xyz*.55+sn.xyz*1.1;dn.w=mix(dn.w,sn.w,.6);diffuseColor.rgb*=mix(vec3(1.),vec3(.78,.62,.58),smoothstep(.45,.7,vn(ou*7.+vO.y*3.)));
vec2 sv=vor(ou*mix(7.,3.6,1.-sc)+vO.y*.7);float scl=smoothstep(.02,.24,sv.y);diffuseColor.rgb*=mix(1.,mix(.46,1.16,scl)*(.82+.36*sv.x),1.-bone);dn.w+=(1.-scl)*.22*(1.-bone)-scl*.10*(1.-bone);
float str=vn(vec2((vO.x+vO.z)*34.,vO.y*3.));diffuseColor.rgb*=mix(1.,.70+.5*str,bone);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.085,.04),bone*smoothstep(.2,.8,cre+brk*.3-.1)*.8);
diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.7+vec3(.045,.012,.008),edg*.75*(.5+brk*.7));diffuseColor.rgb*=mix(vec3(1.),vec3(.34,.20,.20),cre*.75*(1.-bone));dn.w-=cre*.22*(1.-bone);${kind === 'body' ? 'float vv=1.-smoothstep(.0,.05,abs(vn(ou*2.6+vO.y*1.7)-.5));lit+=vec3(1.,.13,.05)*vv*(1.-bone)*.42*pow(.5+.5*sin(vO.y*2.6-time*2.1+vW.x),5.);' : ''}
#endif
}
if(stone>.5){vec3 q=vO*.42;vec3 c=TC(rockC,q,tw);dn=TN(rockN,q,tw);c=mix(vec3(dot(c,vec3(.3,.6,.1))),c,.55);diffuseColor.rgb*=c/.27;}
diffuseColor.rgb*=mix(.42,1.16,smoothstep(-.1,1.,vO.y+grime*.45));
#ifndef BARE
if(sc>.5){ // units are small on screen, so their materials must read from afar: two-tone plating, tarnish and shade in broad strokes, not only fine grain
float c1=h21(pc2(ou*2.3)+11.),c3=h21(pc2(ou*2.3)+23.),b1=fb(ou*2.1+vO.y*1.7+3.),low=1.-smoothstep(.10,.95,vO.y+(b1-.5)*.5);
${kind === 'team' ? `if(mt>.5){float L=dot(diffuseColor.rgb,vec3(.3,.55,.15));diffuseColor.rgb=mix(vec3(L)*vec3(.95,1.,1.06),diffuseColor.rgb,1.18)*mix(.62,1.02,b1*1.1)*mix(.82,1.12,c3);diffuseColor.rgb=max(diffuseColor.rgb,vec3(.004));
float bare=smoothstep(.71,.74,c1+.08*(1.-an.y)-.17*fly);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.105,.108,.112)*(.55+.8*b1)*(.8+.5*c3),bare*.93);dn.w+=bare*.04+.10*b1;
float worn=smoothstep(.50,.72,edg*.7+b1*.62);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.29,.275),worn*.42);
float soot=smoothstep(.46,.80,low*.62+b1*.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.040,.034,.030),soot*.66);dn.w+=soot*.25;}
else if(org>.5){float mo=smoothstep(.36,.66,b1+(brk-.5)*.25);diffuseColor.rgb=mix(diffuseColor.rgb*.80,vec3(.105,.022,.024)*(.6+.8*brk),(1.-mo)*.62+cre*.3);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.5+vec3(.03,.02,.03),edg*.5);dn.w-=.06*mo;}` : `if(gold>.5){diffuseColor.rgb*=mix(.34,1.0,smoothstep(.26,.66,b1))*mix(.64,1.10,c1);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.115,.060,.024),smoothstep(.42,.78,low*.55+cre*.6+(1.-b1)*.28)*.72);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.72,.40),smoothstep(.55,.95,edg+brk*.25-.1)*.55);dn.w+=(.62-b1)*.38+cre*.25;}
else if(mt>.5){diffuseColor.rgb*=mix(.58,1.16,b1)*mix(.78,1.22,c1);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.095,.045,.020)*(.6+.8*brk),smoothstep(.52,.74,low*.35+(1.-b1)*.62)*.55);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.42,.41),smoothstep(.55,.9,edg+brk*.2-.1)*.5);}
else if(org>.5){diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.55,.42,.46),vec3(1.18,1.02,.92),b1),1.-bone*.6);}`}
diffuseColor.rgb*=mix(1.,.62,low*(1.-fly));}
else{ // buildings: the same idea in larger strokes. Whole plates replaced or stripped, rust and soot run down the walls, roofs bleach and gather dust
float c1=h21(pc2(ou)+11.),c3=h21(pc2(ou)+23.),b1=fb(ou*1.15+vO.y*.9+3.),b2=fb(ou*2.7+vO.y+9.),low=1.-smoothstep(.10,1.5,vO.y+(b1-.5)*.8),wall=1.-smoothstep(.35,.75,an.y);
float run=smoothstep(.50,.80,vn(vec2(ou.x*4.6+c3*7.,ou.y*.55+c1*5.))+.12*(b2-.5))*wall;
${kind === 'team' ? `if(mt>.5){float L=dot(diffuseColor.rgb,vec3(.3,.55,.15));diffuseColor.rgb=max(mix(vec3(L),diffuseColor.rgb,1.14)*mix(.54,.98,b1*1.1)*mix(.78,1.12,c3),vec3(.004));
float bare=smoothstep(.73,.75,c1);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.105,.108,.112),vec3(.19,.165,.135),step(.88,c1))*(.5+.9*b2),bare*.92);dn.w+=.08*b1;
float flake=smoothstep(.56,.62,b2*.72+edg*.42+(brk-.5)*.22);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.155,.115,.085)*(.6+.8*brk),flake*.75);dn.w+=flake*.2;
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.042,.022),run*.62);float soot=smoothstep(.48,.85,low*.60+b1*.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.045,.036,.030),soot*.62);dn.w+=soot*.2+run*.15;}
else if(org>.5){float mo=smoothstep(.38,.64,b2+(brk-.5)*.25);diffuseColor.rgb=mix(diffuseColor.rgb*1.05,vec3(.095,.020,.024)*(.6+.8*brk),(1.-mo)*.46+cre*.25);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.5+vec3(.03,.02,.03),edg*.5);}` : `if(gold>.5){diffuseColor.rgb*=mix(.44,1.06,smoothstep(.26,.66,b1))*mix(.66,1.10,c1);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.105,.056,.024),smoothstep(.48,.88,low*.38+cre*.6+(1.-b2)*.34)*.66);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.040,.085,.066),smoothstep(.52,.78,run*.45+cre*.5+(b2-.3)*.4)*.55);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.72,.40),smoothstep(.55,.95,edg+brk*.25-.1)*.5);dn.w+=(.62-b1)*.40+cre*.25+run*.2;}
else if(mt>.5){diffuseColor.rgb*=mix(.55,1.12,b1)*mix(.72,1.20,c1);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.120,.055,.024)*(.6+.8*brk),clamp(run*.55+smoothstep(.52,.74,low*.32+(1.-b2)*.62)*.55,0.,.8));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.42,.41),smoothstep(.55,.9,edg+brk*.2-.1)*.45);dn.w+=run*.2;}
else if(org>.5){diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.50,.38,.42),vec3(1.22,1.02,.90),b1)*mix(.75,1.15,b2),1.-bone*.55);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.10,.06)*(.6+.7*brk),bone*smoothstep(.45,.75,1.-b2)*.55);}
else if(stone>.5){diffuseColor.rgb*=mix(.58,1.12,b1);}`}
diffuseColor.rgb*=mix(1.,.66,low);}
{ // weather: sun-faded paint, hairline scratches, uneven polish, and local soil caked low down and settled on flat tops
float up=clamp(vON.y,0.,1.),n1=fb(ou*1.9+7.),n2=vn(mat2(.8,.6,-.6,.8)*ou*7.3+n1*5.)*.55+vn(mat2(.3,.95,-.95,.3)*ou*19.+n1*9.)*.45,hh=vO.y/mix(1.15,.62,sc);
${kind === 'team' ? 'float fl=dot(diffuseColor.rgb,vec3(.3,.55,.15));diffuseColor.rgb=mix(diffuseColor.rgb,(vec3(fl)*1.2+vec3(.016))*vec3(.80,1.04,1.14),mt*(1.-.75*sc)*(.04+.24*smoothstep(.3,.7,n1)*(.35+.65*up)));' : ''}
#ifndef LITE
float hs=smoothstep(.90,.985,vn(vec2(dot(ou,vec2(.82,.57))*95.,dot(ou,vec2(-.57,.82))*3.3)))+smoothstep(.93,.99,vn(vec2(dot(ou,vec2(.34,-.94))*120.+5.,dot(ou,vec2(.94,.34))*4.1)));
diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.30,.31,.32),vec3(.80,.66,.42),gold),clamp(hs,0.,1.)*mt*.34);
#endif
${kind === 'body' ? 'diffuseColor.rgb*=1.-.34*mt*sc*(1.-gold);' : ''}
if(gold>.5){float gl=dot(diffuseColor.rgb,vec3(.33));diffuseColor.rgb=mix(vec3(gl),diffuseColor.rgb,.90)*mix(.84,1.16,n1)*mix(.82,1.10,h21(pc2(ou)+5.));dn.w+=(n1-.5)*.34-.30+(n2-.5)*.08+.22*h21(pc2(ou)+7.)+cre*.35;}else dn.w+=mt*((n1-.45)*.42+(n2-.5)*.12);
if(org>.5)dn.w+=(1.-bone)*mix(.20,-.16,smoothstep(.40,.62,n1));
float mud=1.-smoothstep(.02,.42,hh+(n1-.5)*.55),top=smoothstep(.55,.95,up)*smoothstep(.40,.66,n1+n2*.16);
dust=mud*.80+top*.40+cre*.25*(.4+n1);dust=smoothstep(.20,.74,dust+(n2-.5)*.46)*.78*mix(1.,.40,org)*mix(1.,.55,stone)*mix(1.,.30,gold)*(1.-fly)${kind === 'team' ? '*.42' : ''};
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.150,.094,.055)*(.62+.75*n2),dust);dn.w+=dust*.5;
}
#endif`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(rg+.05*gold+(dn.w-.55)*mix(.8,.75,gold)-wear*.1,mix(.36,.15,max(gold,1.-mt)),1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=mix(clamp(met,0.,1.),1.,gold)*(1.-dust*.9);')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
vec3 oZ=cross(oX,oY);normal=normalize(normal+(oX*dn.x+oY*dn.y+oZ*dn.z)*mix(mix(1.4,1.15,gold),2.6,org)*mix(1.,.8,sc));
#ifndef BARE
if(mt>.5&&sc<.5){float e=.018;float b0=BH(ou,mt),bx=BH(ou+vec2(e,0.),mt)-b0,by=BH(ou+vec2(0.,e),mt)-b0;vec3 tU=an.y>an.x&&an.y>an.z?oX:an.x>an.z?oZ:oX,tV=an.y>an.x&&an.y>an.z?oZ:oY;normal=normalize(normal-(tU*bx+tV*by)*(1./e));}
#endif`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance+=lit;float rim=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);vec3 wn=normalize((vec4(normal,0.)*viewMatrix).xyz);float sunR=rim*smoothstep(-.1,.8,dot(wn,normalize(vec3(-.6,.5,-.45)))),bkR=rim*smoothstep(.0,.9,dot(wn,normalize(vec3(.75,.35,-.2))));totalEmissiveRadiance+=vec3(1.,.80,.52)*sunR*.15+vec3(.34,.55,1.)*bkR*.09;totalEmissiveRadiance+=${kind === 'team' ? 'diffuseColor.rgb*.03+diffuseColor.rgb*rim*.10' : 'vec3(.45,.5,.6)*rim*.03+diffuseColor.rgb*vec3(1.25,.7,.6)*rim*org*.35'};`);
      if (kind === 'scan') f = f.replace('#include <color_fragment>', `vec4 dn=texture2D(scanN,vT);diffuseColor.rgb=S(scanC,vT)*1.2;{float hl=dot(diffuseColor.rgb,vec3(.33)),sa0=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b))-min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b));diffuseColor.rgb*=mix(vec3(1.),vec3(.52,.45,.38),smoothstep(.12,.36,hl)*(1.-smoothstep(.15,.4,sa0)));}diffuseColor.rgb*=mix(.55,1.1,smoothstep(-.1,.7,vO.y+vn(vO.xz*2.)*.3));`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(dn.b*1.05,.42,1.);')
        .replace('#include <normal_fragment_maps>', `vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);vec2 ux=dFdx(vT),uy=dFdy(vT);vec3 qa=cross(dy,normal),qb=cross(normal,dx),tt=qa*ux.x+qb*uy.x,bb=qa*ux.y+qb*uy.y;float mx=max(dot(tt,tt),dot(bb,bb));vec2 nn=(dn.xy-.5)*2.4;if(mx>1e-20)normal=normalize((tt*nn.x+bb*nn.y)*inversesqrt(mx)*sign(dot(cross(dx,dy),normal))+normal);`);
      if (kind === 'ground') f = f.replace('#include <color_fragment>', `#include <color_fragment>
vec4 F0=texture2D(fogT,vW.xz/${N}.);vec3 gn=normalize(vON),fn=normalize(cross(dFdx(vW),dFdy(vW)));fn*=sign(fn.y);/* the true face, so ground texture never smears down a cliff */gn=normalize(mix(gn,fn,.65));float slope=smoothstep(.09,.22,1.-gn.y);
float mac=fb(vW.xz*.16+3.),det=vn(vW.xz*.9);vec3 wp=vW*.15;vec4 dn;vec3 dc;
vec3 cA=S(dirtC,vW.xz*.115),cB=S(gravC,vW.xz*.17+.3);vec4 nA=TN(dirtN,vW*.115,vec3(0,1,0)),nB=TN(gravN,vW*.17+.3,vec3(0,1,0));
#ifndef LITE
float big=dot(S(dirtC,vW.zx*.023),vec3(.33))/.155;cA=mix(cA,S(dirtC,vW.zx*.071+.4),smoothstep(.4,.6,det));
#else
float big=1.;
#endif
float gk=smoothstep(.34,.56,mac+(dot(cB,vec3(.33))-.08)*1.2);dc=mix(cA/.155,cB/.052*min(1.,1.5/max(dot(cB,vec3(.33))/.052,.01)*.75+.25)*vec3(.60,.61,.63),gk);dn=mix(nA,nB,gk);dc*=mix(.6,1.35,clamp(big*.5,0.,1.));dc*=diffuseColor.rgb;
// zones: cracked flats, rust-red earth, pale ridges; low ground cool, high ground warm
float lv=clamp(vW.y*.42,0.,1.),cav=clamp(-vMR.x*2.4,0.,1.),rdg=clamp(vMR.x*2.6,0.,1.);
float zc=fb(vW.xz*.085+57.),ck=smoothstep(.49,.55,zc+(det-.5)*.05),red=smoothstep(.46,.62,fb(vW.zx*.075+21.));
vec3 cn=texture2D(crackN,vW.xz*.17).xyz;float ch=cn.z;vec3 cC=S(crackC,vW.xz*.17)/.45;
dc=mix(vec3(dot(dc,vec3(.33))),dc,.82)*mix(vec3(.60,.68,.82),vec3(.90,.76,.60),smoothstep(.35,.65,mac+lv*.12-.05));dc*=mix(vec3(1.),vec3(1.18,.74,.58),red*.6);
vec3 cd=cC*mix(vec3(.066,.064,.066),vec3(.112,.082,.062),clamp(red+lv*.4,0.,1.))*mix(.10,1.12,smoothstep(.10,.62,ch));dc=mix(dc,cd,ck);dn=mix(dn,vec4(cn.x-.5,0.,cn.y-.5,.82)*vec4(1.5,1.,1.5,1.),ck);
float crk=1.-smoothstep(.10,.34,ch);dc*=mix(.62,1.08,smoothstep(.0,.55,dn.w));float ember=smoothstep(.60,.66,zc)*ck*(1.-smoothstep(.0,.06,slope));float wet=smoothstep(.60,.68,fb(vW.xz*.21+31.))*(1.-ck)*(1.-smoothstep(.0,.03,slope));
vec2 tc=vW.xz/2.6+(vec2(vn(vW.xz*.55),vn(vW.zx*.55+9.))-.5)*.022,ti=floor(tc),tf=abs(fract(tc)-.5);float gle=0.;float ph=vn(ti*.23+17.)+h21(ti)*.10;float pm=step(.68,ph)*(1.-smoothstep(.0,.05,slope));
if(pm>.01){float ed=max(tf.x,tf.y)+smoothstep(.72,.80,vn(vW.xz*4.3+5.))*.020+(vn(vW.xz*17.)-.5)*.004,sm=1.-smoothstep(.478,.486,ed);vec3 p=S(plateC,vW.xz*.192);vec4 pn=TN(plateN,vW*.192,vec3(0,1,0));float hz=step(.90,h21(ti+3.))*step(.36,ed)*step(.5,fract((tc.x+tc.y)*3.));p=mix(p*vec3(1.25,1.3,1.4),vec3(.36,.24,.03)*(.4+p*4.),hz*.75);float cov=smoothstep(.52,.7,fb(vW.xz*.7+9.));float bolt=1.-smoothstep(.014,.022,length(abs(tf-.43)));p*=mix(.22,1.,sm)*(.78+.40*h21(ti+9.))*mix(vec3(1.),mix(vec3(.82,.92,1.10),vec3(1.08,.92,.78),h21(ti+14.)),.8);float bay=step(.955,h21(ti+31.));if(bay>.5){vec2 q=(fract(tc)-.5);float rg=length(q);p=mix(p,vec3(.42,.40,.36)*(.35+p*4.),(smoothstep(.012,.0,abs(rg-.30))+smoothstep(.012,.0,abs(q.x))*step(rg,.24)*step(.10,rg))*.8*smoothstep(.3,.5,vn(vW.xz*3.7)));}p*=1.+.7*(smoothstep(.452,.462,ed)-smoothstep(.464,.474,ed));p*=.80+.34*vn(vW.xz*1.7);float gr=step(.86,h21(ti+6.))*(1.-smoothstep(.33,.345,ed));if(gr>.01){float sl=smoothstep(.28,.42,abs(fract(vW.x*3.6+ti.y*.5)-.5)),sb=step(.44,abs(fract(vW.z*.9)-.5));float hole=(1.-sl)*(1.-sb)*gr;p*=1.-hole*.93;p*=1.+.5*gr*(smoothstep(.40,.44,abs(fract(vW.x*3.6+ti.y*.5)-.5)));gle=hole*(.35+.65*vn(vW.xz*1.3+time*.35));}pn.xz+=(h22(ti+2.)-.5)*.16;p+=bolt*.05;dc=mix(p,dc,cov);dn=mix(pn,dn,cov);gle*=1.-cov;pm*=1.-cov;}
if(slope>.01){vec3 w=TW(vec3(gn.x,gn.y*.35,gn.z));wp=vW*.24+vec3(0.,det*.06,0.);vec3 c=TC(rockC,wp,w)/.19;vec4 n=TN(rockN,wp,w)*vec4(2.5,2.5,2.5,1.);float ly=vW.y*1.15+vn(vW.xz*.45)*2.2+vn(vW.xz*2.1+vW.y)*.35,str=vn(vec2(ly*2.3,mac*4.)),lip=smoothstep(.72,.98,fract(ly)),und=1.-smoothstep(.0,.22,fract(ly));c*=mix(vec3(.40,.35,.36),vec3(1.10,.90,.72),str)*(1.+.32*lip*det-.34*und*(.4+det))*diffuseColor.rgb*1.3;float lm=dot(c,vec3(.33));c*=mix(.62,1.25,smoothstep(.03,.24,lm));dc=mix(dc,c,slope);dn=mix(dn,n,slope);}
dc*=mix(mix(vec3(.30,.29,.38),vec3(.62,.60,.66),slope),vec3(1.),vMR.y);dc*=1.-.35*cav;dc=mix(dc,dc*1.5+vec3(.020,.016,.011),rdg*(.25+.6*det)*(1.-pm));
float F1=smoothstep(.15,.85,F0.b+(det-.5)*.3),F2=smoothstep(.15,.85,F0.a+(det-.5)*.3),vein0=max(crk,0.)*(1.-pm)*(1.-smoothstep(.1,.4,slope));dc*=1.-.6*vein0*max(F1,F2);dc=mix(dc,dc*vec3(.62,.80,1.25),F1*.6*(1.-pm));dc=mix(dc,dc*vec3(.80,1.18,.45),F2*.7*(1.-pm));
// ground dug up around a building: churned soil, a dark trench against the footing, a bright spill bank outside it
vec4 FD=texture2D(foundT,vW.xz/${N}.);float fz=(vn(vW.xz*3.3)-.5)*.26+(vn(vW.xz*8.)-.5)*.12,f1=max(FD.r,FD.b),so=smoothstep(.10,.34,max(f1,FD.a*.72)+fz*.8)*step(.03,max(f1,FD.a));
if(so>.01){vec3 e=S(gravC,vW.xz*.33+.2)/.052;vec4 en=TN(gravN,vW*.33+.2,vec3(0,1,0));dc=mix(dc,e*vec3(.060,.045,.034)*(.65+.7*vn(vW.xz*1.9)),so*.88);dn=mix(dn,en*vec4(1.5,1.,1.5,1.05),so);pm*=1.-so;gle*=1.-so;vein0*=1.-so;crk*=1.-so;float bank=smoothstep(.30,.46,f1+fz*.5)*(1.-smoothstep(.52,.66,f1+fz*.3));dc*=1.+.55*bank;dc*=1.-.72*smoothstep(.60,.78,f1+fz*.12);}
dc*=1.-.6*smoothstep(.45,.85,FD.g);
float gw=smoothstep(.3,.62,F0.g+(det-.5)*.35);float gl=0.;
if(gw>.01){vec2 gv=vor(vW.xz*.8+fb(vW.xz*.8)*1.4);gl=1.-smoothstep(.02,.22,gv.y);vec3 c=S(hideC,vW.xz*.21)/.042;vec4 n=TN(hideN,vW*.21,vec3(0,1,0))*vec4(2.6,1.,2.6,1.);c*=mix(vec3(.040,.020,.030),vec3(.085,.040,.052),gv.x);c=mix(c,vec3(.10,.045,.035),gl*.7);dc=mix(dc,c,gw);n.w=.28;dn=mix(dn,n,gw);pm*=1.-gw;}
wet*=1.-gw;dc*=mix(1.,.42,wet);dn.xyz*=1.-.93*wet;dn.w=mix(dn.w,.05,wet);
#ifndef LITE
dn.xz+=wet*.012*vec2(sin(vW.x*5.+time*1.3+vW.z*3.),cos(vW.z*6.-time*1.1));
#endif
diffuseColor.rgb=dc;float cloud=smoothstep(.42,.72,fb(vW.xz*.035+vec2(time*.011,time*.006)));`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(dn.w*mix(1.1,.75,pm),.06,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=pm*.75;')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
normal=normalize(normal+mat3(viewMatrix)*dn.xyz*2.3);`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance+=vec3(1.,.36,.09)*gle*.16*pm;{float br=.62+.38*sin(time*.9+vW.x*.7+vn(vW.xz*.8)*6.);float c2=crk*crk*(1.-gw)*(1.-pm);totalEmissiveRadiance+=(vec3(3.4,.62,.05)*c2*br+vec3(.16,.030,.004)*(1.-smoothstep(.2,.95,ch)))*ember*(1.-gw)*(1.-pm);totalEmissiveRadiance+=(vec3(.08,.60,2.6)*F1+vec3(.34,1.5,.05)*F2)*c2*br*1.2*(1.-smoothstep(.1,.4,slope));}totalEmissiveRadiance+=vec3(.30,.05,.06)*gl*gw*(.05+.10*pow(.5+.5*sin(time*1.8-length(vW.xz-48.)*.8),4.));`)
        .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.directDiffuse*=1.-.18*cloud;reflectedLight.indirectSpecular*=1.+wet*1.6;');
      if (kind === 'glow') f = f.replace('#include <color_fragment>', `#include <color_fragment>
vec3 gN=normalize(oX*vON.x+oY*vON.y+cross(oX,oY)*vON.z);float fc0=clamp(gN.z,0.,1.),fr=.5+.5*dot(normalize(vON),normalize(vec3(-.4,.8,.45)));
vec3 ve=-normalize((viewMatrix*vec4(vW,1.)).xyz),oZ=cross(oX,oY),vo=vec3(dot(ve,oX),dot(ve,oY),dot(ve,oZ));
float sw=vn(vO.xy*5.+vO.z*4.+time*.22),vein=1.-smoothstep(.0,.16,abs(vn(vO.xz*4.3+vO.y*3.-time*.15)-.5));vec3 deep=diffuseColor.rgb*diffuseColor.rgb*.35;
diffuseColor.rgb=mix(deep*.7,diffuseColor.rgb*mix(.62,1.14,fb(vO.xz*1.9+vO.y*1.6-time*.07))*(1.05+.2*sin(time*2.2+vW.x*1.7+vW.z)),clamp(fc0*fc0*(.35+.75*sw)+vein*.35*fc0,0.,1.))*mix(.7,1.7,fr*fr);
#ifndef LITE
{vec3 base=vColor*vColor;float s1=1.-abs(vn((vO.xz-vo.xz*.10)*7.+vO.y*5.+time*.3)*2.-1.),s2=1.-abs(vn((vO.xy-vo.xy*.22)*10.-time*.24+vO.z*3.)*2.-1.),s3=vn((vO.xz-vo.xz*.05)*31.+vO.y*17.);
diffuseColor.rgb*=.74+.4*s1;diffuseColor.rgb+=vColor*(pow(s1,7.)*.9+pow(s2,10.)*1.5)*(.25+fc0)+vec3(1.)*pow(s2*s1,12.)*1.4+vec3(1.)*smoothstep(.93,.99,s3)*(.4+.6*sin(time*3.+vO.x*40.))*.8;}
#endif
diffuseColor.rgb*=mix(.42,.92,smoothstep(.15,.95,fc0));diffuseColor.rgb+=vec3(1.,.93,.8)*(pow(clamp(dot(gN,normalize(vec3(-.42,.62,.66))),0.,1.),70.)*1.6+pow(1.-fc0,4.)*.12);if(vMR.x>.5)diffuseColor.rgb*=vMR.x<1.5?.25+3.2*pow(.5+.5*sin(time*4.2+vO.x*5.+vO.z*3.),12.):.72+.6*pow(.5+.5*sin(time*2.4-vO.y*1.8+vO.x),3.);`);
      // fine bumps smaller than a pixel become roughness instead of glitter
      if (kind !== 'glow') f = f.replace('#include <emissivemap_fragment>', '{vec3 ax=dFdx(normal),ay=dFdy(normal);roughnessFactor=sqrt(sqrt(min(1.,pow(roughnessFactor,4.)+min(.36,.9*(dot(ax,ax)+dot(ay,ay))))));}\n#include <emissivemap_fragment>');
      if (kind !== 'ground') f = f.replace('#include <tonemapping_fragment>', `{float au=step(1000.,vCut),hc=mod(vCut,1000.);if(hc<900.){float n=vn(vO.xz*7.),cap=smoothstep(hc-.02,hc+.03,vO.y),e=smoothstep(hc-.09,hc-.01,vO.y)*(1.-cap);vec2 gq=abs(fract(vO.xz*3.5)-.5);float bm=smoothstep(.34,.42,max(gq.x,gq.y));vec3 st=mix(vec3(.022,.024,.028),vec3(.20,.17,.14),bm)*(.7+.6*n);gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(st,vec3(.10,.42,.85)*(.35+.65*vn(vO.xz*9.+time*3.)),au),cap*mix(.96,.8,au));gl_FragColor.rgb+=mix(vec3(1.5,.55,.12),vec3(.35,1.15,2.2),au)*e*(.35+.65*vn(vO.xz*9.+time*3.));}}
#include <tonemapping_fragment>`);
      f = f.replace('#include <tonemapping_fragment>', `float fv=mix(1.,texture2D(fogT,vW.xz/${N}.).r,fogA);vec3 fc=gl_FragColor.rgb;float lum=dot(fc,vec3(.3,.5,.2));gl_FragColor.rgb=mix(vec3(.0015,.0015,.002),mix(vec3(lum)*vec3(.58,.62,.70),fc,smoothstep(.45,1.,fv)),fv*fv);
#include <tonemapping_fragment>`);
      s.fragmentShader = f;
    }; return m;
  }
  // depth with the same motion, for shadows and ambient occlusion
  const depth = () => { const m = new R3.MeshDepthMaterial({ depthPacking: R3.RGBADepthPacking }); m.customProgramCacheKey = () => 'sf-depth'; m.onBeforeCompile = s => { s.uniforms.time = U.time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 lg;attribute vec2 iP;uniform float time;' + MVF).replace('#include <begin_vertex>', `#include <begin_vertex>
vec3 mvN=vec3(0.,1.,0.),mvX=mvN,mvY=mvN;MV(transformed,mvN,mvX,mvY);if(iP.y<0.)transformed.y=min(transformed.y,iP.y<-100.?-iP.y-100.:-iP.y);`); }; return m; };
  function materials(N, env) {
    // Soft sun shadows: sharp where an object touches the ground, wider the further the shadow falls.
    // A few taps find how far away the caster is, then a disk of that width is averaged. Each tap's bias grows
    // with its distance from the centre, so flat ground never shades itself. Some sun always gets through.
    // shadowRadius carries shadow-map texels per world unit; the sun camera is 105 units deep.
    const C = R3.ShaderChunk;
    if (!C.shadowmap_pars_fragment.includes('softSun')) {
      C.shadowmap_pars_fragment = C.shadowmap_pars_fragment.replace(/float getShadow\(/, `// how much nearer the sun a tap may be before it counts as a blocker; o is the tap's offset in world units
#ifdef GND
#define SLACK(o) (max(0.,-(o).y)*.0101+length(o)*.0016)
#else
#define SLACK(o) (length(o)*.0085)
#endif
float softSun(sampler2D m,vec2 sz,float bias,float tpw,vec4 c){
vec3 p=c.xyz/c.w;if(p.x<=0.||p.x>=1.||p.y<=0.||p.y>=1.||p.z>=1.)return 1.;p.z+=bias;
float uw=tpw/sz.x,a=6.2832*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))),n=0.,far=0.;
for(int i=0;i<BTAP;i++){float k=sqrt((float(i)+.5)/float(BTAP))*.55,t=float(i)*2.4+a,_=0.;vec2 o=vec2(cos(t),sin(t))*k;float d=unpackRGBAToDepth(texture2D(m,p.xy+o*uw));if(d<p.z-SLACK(o)){n+=1.;far+=p.z-d;}}
if(n<.5)return 1.;float D=far/n*105.,w=clamp(D*.10,.03,.5),l=0.;
for(int i=0;i<STAP;i++){float k=sqrt((float(i)+.5)/float(STAP))*w,t=float(i)*2.4+a;vec2 o=vec2(cos(t),sin(t))*k;l+=step(p.z-SLACK(o),unpackRGBAToDepth(texture2D(m,p.xy+o*uw)));}
return mix(1.,smoothstep(0.,1.,l/float(STAP)),mix(1.,.40,smoothstep(3.,6.,D)));}/* tall cliffs shade lightly, nearby things firmly */
float getShadow(`).replace(/^/, '#ifdef LITE\n#define BTAP 5\n#define STAP 8\n#else\n#define BTAP 10\n#define STAP 20\n#endif\n');
      C.lights_fragment_begin = C.lights_fragment_begin.replace(/\?\s*getShadow\(\s*(directionalShadowMap[\s\S]*?\))\s*:\s*1\.0/, '? mix( 0.04, 1.0, softSun( $1 ) : 1.0');
    }
    const std = o => new R3.MeshStandardMaterial({ shadowSide: R3.FrontSide, envMap: env, envMapIntensity: 1, ...o });
    mats.body = patch(std({ vertexColors: true }), 'body', N); mats.team = patch(std({ vertexColors: true }), 'team', N); mats.scan = patch(std({ metalness: 0 }), 'scan', N); mats.glow = patch(new R3.MeshBasicMaterial({ vertexColors: true }), 'glow', N); mats.ground = patch(std({ vertexColors: true, envMapIntensity: .55 }), 'ground', N); return mats;
  }
  // sky dome used only for reflections and ambient light
  function env(ren) {
    // a captured midday sky, turned so its sun matches ours; the ground half is tinted to this planet's soil
    const b = atob(SKY), px = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) px[i] = b.charCodeAt(i);
    const sky = new R3.DataTexture(px, 256, 128, R3.RGBFormat); sky.wrapS = R3.RepeatWrapping; sky.magFilter = sky.minFilter = R3.LinearFilter; sky.needsUpdate = true;
    const sc = new R3.Scene(), g = new R3.SphereGeometry(50, 48, 32), m = new R3.ShaderMaterial({ uniforms: { sky: { value: sky } }, side: R3.BackSide, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 d;uniform sampler2D sky;void main(){vec3 n=normalize(d);vec3 q=texture2D(sky,vec2(atan(n.z,n.x)*.159155+1.022,acos(clamp(n.y,-1.,1.))*.31831)).rgb,c=q*q*8.*.62;c=mix(c*vec3(.32,.27,.21),c,smoothstep(-.03,.05,n.y));float s=max(0.,dot(n,normalize(vec3(-37.,40.,-19.))));c+=vec3(1.,.86,.64)*(pow(s,70.)*11.+pow(s,8.)*.35);gl_FragColor=vec4(c,1.);\n#include <encodings_fragment>\n}' });
    sc.add(new R3.Mesh(g, m)); const p = new R3.PMREMGenerator(ren), t = p.fromScene(sc, .02).texture; p.dispose(); g.dispose(); sky.dispose(); return t;
  }

  // ---------- post: HDR scene -> ambient occlusion -> bloom pyramid -> filmic composite ----------
  const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
  class Post {
    constructor(ren) {
      this.ren = ren; this.cam = new R3.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.sc = new R3.Scene(); this.q = new R3.Mesh(new R3.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.sc.add(this.q); this.b = []; this.depthM = depth();
      const sm = (u, f, o = {}) => new R3.ShaderMaterial({ uniforms: Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }])), vertexShader: VS, fragmentShader: 'varying vec2 u;\n' + f, depthTest: false, depthWrite: false, ...o });
      this.pre = sm({ t: null, px: new R3.Vector2() }, 'uniform sampler2D t;uniform vec2 px;vec3 g(vec2 o){vec3 c=min(texture2D(t,u+o*px).rgb,vec3(12.));float l=max(c.r,max(c.g,c.b));return c*max(0.,l-.95)/(l+.001)/(1.+l*.12);}void main(){gl_FragColor=vec4((g(vec2(-1,-1))+g(vec2(1,-1))+g(vec2(-1,1))+g(vec2(1,1)))*.25,1.);}');
      this.dn = sm({ t: null, px: new R3.Vector2() }, 'uniform sampler2D t;uniform vec2 px;void main(){vec3 c=texture2D(t,u).rgb*4.;c+=texture2D(t,u+px*vec2(1,1)).rgb+texture2D(t,u+px*vec2(-1,1)).rgb+texture2D(t,u+px*vec2(1,-1)).rgb+texture2D(t,u+px*vec2(-1,-1)).rgb;gl_FragColor=vec4(c/8.,1.);}');
      this.up = sm({ t: null, px: new R3.Vector2() }, 'uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){float w=(i==0?2.:1.)*(j==0?2.:1.);c+=texture2D(t,u+px*vec2(float(i),float(j))).rgb*w;}gl_FragColor=vec4(c/16.,1.);}', { blending: R3.CustomBlending, blendSrc: R3.OneFactor, blendDst: R3.OneFactor, transparent: true });
      this.ao = sm({ t: null, px: new R3.Vector2(), nf: new R3.Vector2(), pr: new R3.Vector2() }, `#include <packing>
uniform sampler2D t;uniform vec2 px,nf,pr;vec3 P(vec2 q){float z=perspectiveDepthToViewZ(unpackRGBAToDepth(texture2D(t,q)),nf.x,nf.y);return vec3((q*2.-1.)*pr*-z,z);}
void main(){vec3 p=P(u);vec3 a=P(u+vec2(px.x,0.))-p,a2=p-P(u-vec2(px.x,0.)),b=P(u+vec2(0.,px.y))-p,b2=p-P(u-vec2(0.,px.y));vec3 n=normalize(cross(abs(a.z)<abs(a2.z)?a:a2,abs(b.z)<abs(b2.z)?b:b2));
float r0=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832,o=0.;float sr=1.05/(-p.z);for(int i=0;i<14;i++){float f=(float(i)+.5)/14.,g=r0+float(i)*2.39996;vec2 d=vec2(cos(g),sin(g))*sqrt(f)*sr/pr;vec3 v=P(u+d)-p;float L=length(v)+.0001;o+=max(0.,dot(n,v/L)-.12)*smoothstep(1.7,.3,L);}gl_FragColor=vec4(vec3(clamp(1.-o/14.*2.3,0.,1.)),1.);}`);
      this.fin = sm({ t: null, b: null, a: null, ap: new R3.Vector2(), useA: 0, k: .25, exp: 1, asp: 1, tm: 0, px: new R3.Vector2(), sw: [0, 1, 2, 3].map(() => new R3.Vector4()) }, `uniform sampler2D t,b,a;uniform vec2 ap,px;uniform vec4 sw[4];uniform float useA,k,exp,asp,tm;
vec3 aces(vec3 v){v*=.6;v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v;v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.4329510)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*v,0.,1.);}
void main(){vec2 u0=u,uv=u;for(int i=0;i<4;i++){vec4 s=sw[i];if(s.w>0.){vec2 d=(uv-s.xy)*vec2(asp,1.);float L=length(d),e=(L-s.z)/(.018+s.z*.22);uv-=d/(L+.0001)/vec2(asp,1.)*s.w*exp2(-e*e*3.)*sign(1.);}}
#define u uv
vec3 c=texture2D(t,u).rgb;
#ifndef SOFT
vec3 n1=texture2D(t,u+vec2(px.x,0.)).rgb,n2=texture2D(t,u-vec2(px.x,0.)).rgb,n3=texture2D(t,u+vec2(0.,px.y)).rgb,n4=texture2D(t,u-vec2(0.,px.y)).rgb;vec3 lo=min(c,min(min(n1,n2),min(n3,n4))),hi=max(c,max(max(n1,n2),max(n3,n4)));c=clamp(c+(c*4.-n1-n2-n3-n4)*.11,lo*.9,hi*1.06);
#endif
if(useA>.5){float o=0.;for(int i=0;i<4;i++)for(int j=0;j<4;j++)o+=texture2D(a,u+ap*(vec2(float(i),float(j))-1.5)).r;o/=16.;float l=dot(c,vec3(.33));c*=mix(vec3(o)*vec3(1.,.96,.98)+(1.-o)*vec3(.02,.0,.035),vec3(1.),smoothstep(1.,3.,l));}
c+=texture2D(b,u).rgb*k;c=aces(c*exp*1.55);c=pow(c,vec3(1./2.2));float l1=dot(c,vec3(.3,.59,.11)),sa=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));c=mix(vec3(l1),c,1.10+.28*(1.-sa));c=mix(c,c*c*(3.-2.*c),.50);c+=(vec3(-.012,.002,.026)*(1.-smoothstep(0.,.45,l1))+vec3(.030,.012,-.026)*smoothstep(.4,.9,l1));c=clamp(c,0.,1.);
#undef u
vec2 v=(u0-.5)*vec2(min(asp,1.5),1.);c*=1.-dot(v,v)*.5;c+=(fract(sin(dot(gl_FragCoord.xy+tm,vec2(12.9898,78.233)))*43758.5453)-.5)/160.;gl_FragColor=vec4(c,1.);}`);
      this.ao.extensions = { derivatives: true };
    }
    size(w, h, q, ao = q > 2) {
      [this.main, this.dr, this.ar, ...this.b].forEach(r => r && r.dispose()); const o = { type: R3.HalfFloatType, minFilter: R3.LinearFilter, magFilter: R3.LinearFilter, format: R3.RGBAFormat }; w = Math.max(8, w | 0); h = Math.max(8, h | 0); this.w = w; this.h = h;
      this.main = q >= 2 ? new R3.WebGLMultisampleRenderTarget(w, h, o) : new R3.WebGLRenderTarget(w, h, o); if (q >= 2) this.main.samples = 4; this.b = []; for (let i = 1; i < 7; i++) this.b.push(new R3.WebGLRenderTarget(Math.max(2, w >> i), Math.max(2, h >> i), { ...o, depthBuffer: false }));
      this.dr = this.ar = null; if (ao) { const W = w >> 1, H = h >> 1; this.dr = new R3.WebGLRenderTarget(W, H, { minFilter: R3.NearestFilter, magFilter: R3.NearestFilter }); this.ar = new R3.WebGLRenderTarget(W, H, { minFilter: R3.LinearFilter, magFilter: R3.LinearFilter, depthBuffer: false }); }
    }
    pass(m, to, clear = true) { this.q.material = m; this.ren.setRenderTarget(to); this.ren.autoClear = clear; this.ren.render(this.sc, this.cam); this.ren.autoClear = true; }
    render(scene, cam, hide, time, waves = []) {
      const r = this.ren; r.setRenderTarget(this.main); r.render(scene, cam); this.info = { calls: r.info.render.calls, tris: r.info.render.triangles };
      if (this.dr) { const vis = hide.map(o => o.visible), bg = scene.background; hide.forEach(o => o.visible = false); scene.background = null; scene.overrideMaterial = this.depthM; r.shadowMap.autoUpdate = false; r.setClearColor(0xffffff, 1); r.setRenderTarget(this.dr); r.clear(); r.render(scene, cam); r.setClearColor(0, 1); r.shadowMap.autoUpdate = true; scene.overrideMaterial = null; scene.background = bg; hide.forEach((o, i) => o.visible = vis[i]); const u = this.ao.uniforms, t = Math.tan(cam.fov * Math.PI / 360); u.t.value = this.dr.texture; u.px.value.set(1 / this.dr.width, 1 / this.dr.height); u.nf.value.set(cam.near, cam.far); u.pr.value.set(t * cam.aspect, t); this.pass(this.ao, this.ar); }
      const b = this.b, st = (m, s) => { m.uniforms.t.value = s.texture; m.uniforms.px.value.set(1 / s.width, 1 / s.height); return m; }; this.pass(st(this.pre, this.main), b[0]); for (let i = 1; i < b.length; i++) this.pass(st(this.dn, b[i - 1]), b[i]); for (let i = b.length - 1; i > 0; i--) this.pass(st(this.up, b[i]), b[i - 1], false);
      const f = this.fin.uniforms; f.t.value = this.main.texture; f.b.value = b[0].texture; f.useA.value = this.ar ? 1 : 0; f.a.value = this.ar ? this.ar.texture : null; if (this.ar) f.ap.value.set(1 / this.ar.width, 1 / this.ar.height); f.asp.value = cam.aspect; f.px.value.set(1 / this.w, 1 / this.h); for (let i = 0; i < 4; i++) waves[i] ? f.sw.value[i].set(...waves[i]) : f.sw.value[i].set(0, 0, 0, 0); f.tm.value = (time * 60 | 0) % 100; this.pass(this.fin, null);
    }
  }
  // soft dark or tinted decals (contact shadow, scorch) and shield bubbles
  const decal = () => new R3.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, vertexShader: 'attribute vec4 iC;varying vec2 p,w;varying vec4 c;void main(){p=uv*2.-1.;c=iC;vec4 q=instanceMatrix*vec4(position,1.);w=q.xz;gl_Position=projectionMatrix*modelViewMatrix*q;}', fragmentShader: `varying vec2 p,w;varying vec4 c;${NOISE}
void main(){float d=length(p);if(d>1.)discard;float a=1.-d,s=a*a*(3.-2.*a);if(c.r+c.g+c.b>.0005){float n=vn(w*2.3)*.55+vn(w*6.1)*.3+vn(w*15.)*.15;s=smoothstep(.12,.62,a+(n-.5)*.95)*smoothstep(0.,.25,a)*(.7+.5*n);}gl_FragColor=vec4(c.rgb,c.a*s);}` }); // plain ones are soft shadows, coloured ones burns and stains with ragged edges
  const pool = () => new R3.ShaderMaterial({ transparent: true, depthWrite: false, blending: R3.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6, vertexShader: 'attribute vec4 iC;varying vec2 p;varying vec4 c;void main(){p=uv*2.-1.;c=iC;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 p;varying vec4 c;void main(){float d=dot(p,p);if(d>1.)discard;float a=1.-d;gl_FragColor=vec4(c.rgb*c.a*a*a*a,1.);}' });
  // cloaked units: a bent, rippling outline of light
  const ghost = () => new R3.ShaderMaterial({ transparent: true, depthWrite: false, blending: R3.AdditiveBlending, uniforms: { time: U.time }, vertexShader: 'varying vec3 n,v,o;uniform float time;attribute vec3 lg;attribute vec2 iP;' + MVF + 'void main(){o=position;vec3 p=position,m=normal,A=m,B=m;MV(p,m,A,B);vec4 q=modelViewMatrix*instanceMatrix*vec4(p,1.);v=-normalize(q.xyz);n=normalize(normalMatrix*mat3(instanceMatrix)*m);gl_Position=projectionMatrix*q;}', fragmentShader: 'varying vec3 n,v,o;uniform float time;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(v))),1.7);float r=.5+.5*sin(o.y*16.-time*5.+sin(o.x*9.+time*2.)*1.5);gl_FragColor=vec4(vec3(.32,.62,1.)*(f*(.65+.7*r)+.035),1.);}' });
  // blueprint of a building. iP.y: 0 legal spot, 1 blocked, 2 ordered but not started, 3 warping in
  const plan = () => new R3.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { time: U.time }, vertexShader: 'attribute vec2 iP;varying vec3 n,v,o;varying float s;void main(){o=position;s=iP.y;vec4 q=modelViewMatrix*instanceMatrix*vec4(position,1.);v=-normalize(q.xyz);n=normalize(normalMatrix*mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*q;}', fragmentShader: 'varying vec3 n,v,o;varying float s;uniform float time;void main(){float d=abs(dot(normalize(n),normalize(v))),f=pow(1.-d,2.);vec3 c=s<.5?vec3(.16,1.,.36):s<1.5?vec3(1.,.13,.07):s<2.5?vec3(.95,.72,.25):vec3(.28,.72,1.);float l=smoothstep(.75,1.,sin(o.y*26.-time*4.));float a=(s>1.5?.10:.24)+f*.6+l*.12;gl_FragColor=vec4(c*(.35+d*.55+f*1.3+l*.5),min(.85,a));}' });
  const ribbon = () => new R3.ShaderMaterial({ transparent: true, depthWrite: false, blending: R3.AdditiveBlending, side: R3.DoubleSide, vertexShader: 'varying vec2 p;varying vec3 c;void main(){p=uv;c=instanceColor;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 p;varying vec3 c;void main(){float x=1.-abs(p.x*2.-1.),e=smoothstep(0.,.18,p.y)*smoothstep(1.,.9,p.y);gl_FragColor=vec4((c*pow(x,2.4)*.9+vec3(dot(c,vec3(.33)))*pow(x,14.)*1.6)*e,1.);}' });
  // light flare: hot core, soft halo and thin streaks, turned to the camera and drawn in one call
  const flare = () => new R3.ShaderMaterial({ transparent: true, depthWrite: false, blending: R3.AdditiveBlending, vertexShader: 'attribute vec4 iA;attribute vec4 iC;varying vec2 p;varying vec3 c;varying float s;void main(){p=position.xy*2.;c=iC.rgb;s=iC.w;vec4 q=viewMatrix*vec4(iA.xyz,1.);q.xyz*=1.-min(.4,iA.w*.35)/length(q.xyz);q.xy+=position.xy*2.*iA.w;gl_Position=projectionMatrix*q;}', fragmentShader: 'varying vec2 p;varying vec3 c;varying float s;void main(){float d=length(p);if(d>1.)discard;float f=1.-d,h=f*f*f*.42+exp(-d*d*34.)*.9;float st=exp(-abs(p.y)*30.)*(1.-abs(p.x))+.55*exp(-abs(p.x)*34.)*(1.-abs(p.y));h+=st*f*s;gl_FragColor=vec4(c*h+vec3(dot(c,vec3(.33)))*exp(-d*d*90.)*.8,1.);}' });
  // battle particles, one draw call. kd: velocity, then kind + age (0 to 1). Kinds: 0 spark (a streak along its path), 1 smoke, 2 fireball that cools into soot, 3 flame, 4 liquid drop
  const puff = { vertexShader: `attribute vec4 col;attribute float sz;attribute vec4 kd;varying vec4 c;varying vec4 t;varying vec2 dr;uniform float k;
void main(){c=col;t=vec4(fract(kd.w),floor(kd.w),fract(kd.x*3.17+kd.z*5.31),1.);vec4 p=modelViewMatrix*vec4(position,1.);float z=sz*k/-p.z;dr=vec2(1.,0.);
if(t.y<.5||t.y>3.5){vec4 q=modelViewMatrix*vec4(position+kd.xyz*(t.y<.5?.045:.03),1.);vec2 e=(q.xy/-q.z-p.xy/-p.z)*k;float L=length(e);if(L>.5)dr=e/L;t.w=z/(z+L);z+=L;}
gl_PointSize=z;gl_Position=projectionMatrix*p;}`, fragmentShader: `varying vec4 c;varying vec4 t;varying vec2 dr;${NOISE}
vec3 heat(vec3 h,float T){return pow(max(h,vec3(.02)),vec3(mix(2.1,.45,T)))*T*T*2.6+vec3(1.,.93,.8)*pow(T,6.)*1.6;}
void main(){vec2 q=gl_PointCoord*2.-1.;q.y=-q.y;float d=length(q);if(d>1.)discard;float A=t.x;
if(t.y<.5){float x=dot(q,dr),y=dot(q,vec2(-dr.y,dr.x))/t.w,e=1.-smoothstep(.2,1.,abs(x)),a=exp(-y*y*5.)*mix(1.,e*(.45+.55*x),1.-t.w);gl_FragColor=vec4(c.rgb*max(a,0.)*mix(1.5,.8,t.w)*(1.-smoothstep(.75,1.,d)),0.);return;}
if(t.y>3.5){float x=dot(q,dr)*mix(1.,1.15,1.-t.w),y=dot(q,vec2(-dr.y,dr.x))/t.w;float r=length(vec2(x,y));if(r>.8)discard;float a=smoothstep(.8,.55,r),l=clamp(.5+.6*(q.y-q.x*.6),0.,1.),s=pow(max(0.,1.-length(vec2(x+.25,y-.3))*1.7),4.);gl_FragColor=vec4((c.rgb*(.35+l)+vec3(.55)*s)*a,a)*c.a;return;}
float s=t.z*6.283+A*(t.z>.5?.9:-.9);vec2 u=vec2(q.x*cos(s)-q.y*sin(s),q.y*cos(s)+q.x*sin(s))+t.z*40.;float n=vn(u*1.7)*.55+vn(u*3.9-A*1.5)*.30+vn(u*8.3)*.15;
float a=smoothstep(1.,.2,d+(n-.5)*(.9+.7*A)),l=.5+.8*clamp(dot(vec3(q.x,q.y,sqrt(max(0.,1.-d*d))),normalize(vec3(-.55,.7,.5)))+(n-.5)*1.3,0.,1.);
if(t.y<1.5){gl_FragColor=vec4(c.rgb*a*l*1.5,c.a*a);return;}
if(t.y<2.5){float T=clamp(1.18-A*2.3-d*.55+(n-.5)*1.9,0.,1.),o=a*c.a*(1.-smoothstep(.5,1.,A));vec3 h=heat(c.rgb,T)*(1.-smoothstep(.35,.6,A));gl_FragColor=vec4((vec3(.075,.064,.055)*l*1.6+h)*o,o*(1.-.45*T));return;}
float T=clamp(1.1-d*.95-A*.75+(n-.5)*1.7,0.,1.);gl_FragColor=vec4(heat(c.rgb,T)*c.a,.35*T*c.a);}` };
  const bubble = () => new R3.ShaderMaterial({ transparent: true, depthWrite: false, blending: R3.AdditiveBlending, uniforms: { time: U.time }, vertexShader: 'attribute vec4 iC;varying vec4 c;varying vec3 n,v,o;void main(){c=iC;o=position;vec4 q=modelViewMatrix*instanceMatrix*vec4(position,1.);v=-normalize(q.xyz);n=normalize(normalMatrix*mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*q;}', fragmentShader: 'varying vec4 c;varying vec3 n,v,o;uniform float time;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(v))),2.2);float h=pow(.5+.5*sin(o.y*46.-time*14.),6.)*.25;gl_FragColor=vec4(c.rgb*(f*2.4+h)*c.a,1.);}' });
  return { U, TX, depth, textures, materials, env, Post, decal, pool, ghost, plan, ribbon, flare, puff, bubble, mats };
})();
