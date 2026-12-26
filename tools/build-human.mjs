// Builds a game-ready human GLB from the CC0 MakeHuman data: shape -> dress -> T-pose -> bind to the animation library's skeleton.
import fs from 'fs';import * as T from 'three';import sharp from 'sharp';import {Document,NodeIO} from '@gltf-transform/core';import {load} from './mhp.mjs';
const S=process.env.S,A=S+'/mh/ara/package/assets/',spec=JSON.parse(process.argv[2]),OUT=process.argv[3];
const b=load(A+'base.pack'),t=load(A+'targets.pack'),cat=JSON.parse(fs.readFileSync(A+'catalog.json'));
const V=(a,i)=>new T.Vector3(a[i*3],a[i*3+1],a[i*3+2]);
const mul=(c,k)=>c.map(x=>x*k);const DYE={ // period cloth: brown tweed with cream linen and a burgundy tie / cream-and-wine stripes over dark leather trousers
 tweed:(L,s,r,g,b)=>L>.6?[.93*L,.86*L,.72*L]:s>.13&&b>g*1.15?[.42*L*2,.07*L*2,.07*L*2]:mul([.60,.41,.25],.10+L*1.35),
 blouse:(L,s,r,g,b,jean)=>jean?mul([.36,.215,.125],.32+Math.min(L,.7)*1.15):r>g*1.35&&L<.3?mul([.36,.09,.08],.5+L*1.6):mul([.98,.90,.76],.40+L*1.1)};
// ---- shape
const pos=new Float32Array(b.positions);
for(const [name,w] of Object.entries(spec.targets)){const e=t.meta.targets[name];if(!e)throw 'no target '+name;const [o,c,s]=e;let ix=0,ax=0,ay=0,az=0;const s16=(l,h)=>((l|h<<8)<<16)>>16;for(let i=o;i<o+c;i++){ix=t.meta.format==2?ix+t.idx[i]:t.idx[i];ax+=s16(t.xlo[i],t.xhi[i]);ay+=s16(t.ylo[i],t.yhi[i]);az+=s16(t.zlo[i],t.zhi[i]);pos[ix*3]+=s16(ax&255,ax>>8)*s*w;pos[ix*3+1]+=s16(ay&255,ay>>8)*s*w;pos[ix*3+2]+=s16(az&255,az>>8)*s*w}}
// ---- target skeleton
const ref=await new NodeIO().read(S+'/ex/universal_animation_library_2standard/Universal Animation Library 2 [Standard]/Unreal-Godot/UAL2_Standard.glb');
const R={};(function walk(n,q,p,par){const lq=new T.Quaternion(...n.getRotation()),lp=new T.Vector3(...n.getTranslation());const wq=q.clone().multiply(lq),wp=lp.applyQuaternion(q).add(p);const nm=n.getName();if(!n.getMesh())R[nm]={q:wq,p:wp,par};for(const c of n.listChildren())walk(c,wq,wp,nm)})(ref.getRoot().listScenes()[0].listChildren()[0],new T.Quaternion(),new T.Vector3(),null);
const map={};const sd=[['L','_l'],['R','_r']];const put=(ue,...mh)=>mh.forEach(m=>map[m]=ue);
put('pelvis','root','pelvis.L','pelvis.R');put('spine_01','spine05','spine04');put('spine_02','spine03');put('spine_03','spine02','spine01');put('neck_01','neck01','neck02','neck03');put('Head','head');
for(const [a,u] of sd){put('clavicle'+u,'clavicle.'+a);put('upperarm'+u,'shoulder01.'+a,'upperarm01.'+a,'upperarm02.'+a);put('lowerarm'+u,'lowerarm01.'+a,'lowerarm02.'+a);put('hand'+u,'wrist.'+a,...[1,2,3,4].map(i=>`metacarpal${i}.${a}`));put('thigh'+u,'upperleg01.'+a,'upperleg02.'+a);put('calf'+u,'lowerleg01.'+a,'lowerleg02.'+a);put('foot'+u,'foot.'+a);['thumb','index','middle','ring','pinky'].forEach((f,i)=>{for(let k=1;k<4;k++)put(`${f}_0${k}${u}`,`finger${i+1}-${k}.${a}`)})}
const bones=b.meta.bones,byN=Object.fromEntries(bones.map(x=>[x.name,x]));const ue=n=>{while(n&&!map[n]){if(/^toe/.test(n))return 'ball_'+n.slice(-1).toLowerCase();n=byN[n].parent}return map[n]||'pelvis'};
const J=(j,p=pos)=>{const l=b.meta.joints[j],v=new T.Vector3();for(const i of l)v.add(V(p,i));return v.divideScalar(l.length)};
const head={},H=(u,j)=>head[u]=J(j);
head.root=new T.Vector3(0,-1e-3,0);H('pelvis','root____head');H('spine_01','spine05____head');H('spine_02','spine03____head');H('spine_03','spine02____head');H('neck_01','neck01____head');H('Head','head____head');
for(const [a,u] of sd){H('clavicle'+u,`clavicle.${a}____head`);H('upperarm'+u,`upperarm01.${a}____head`);H('lowerarm'+u,`lowerarm01.${a}____head`);H('hand'+u,`wrist.${a}____head`);H('thigh'+u,`upperleg01.${a}____head`);H('calf'+u,`lowerleg01.${a}____head`);H('foot'+u,`foot.${a}____head`);H('ball'+u,`toe1-1.${a}____head`);head['ball'+u].x=J(`toe3-1.${a}____head`).x;
 ['thumb','index','middle','ring','pinky'].forEach((f,i)=>{for(let k=1;k<4;k++)H(`${f}_0${k}${u}`,`finger${i+1}-${k}.${a}____head`)})}
const order=[],par={};(function w(n){const nm=n.getName();if(head[nm]){order.push(nm);let p=R[nm].par;while(p&&!head[p])p=R[p].par;par[nm]=p}n.listChildren().forEach(w)})(ref.getRoot().listScenes()[0].listChildren()[0]);
const child={pelvis:'spine_01',spine_01:'spine_02',spine_02:'spine_03',spine_03:'neck_01',neck_01:'Head'};for(const [,u] of sd){Object.assign(child,{['clavicle'+u]:'upperarm'+u,['upperarm'+u]:'lowerarm'+u,['lowerarm'+u]:'hand'+u,['hand'+u]:'middle_01'+u,['thigh'+u]:'calf'+u,['calf'+u]:'foot'+u,['foot'+u]:'ball'+u});for(const f of ['thumb','index','middle','ring','pinky'])for(const k of [1,2])child[`${f}_0${k}${u}`]=`${f}_0${k+1}${u}`}
const rot={},np={};
for(const n of order){const pr=par[n]?rot[par[n]]:new T.Quaternion();let q=pr.clone();const c=child[n];
 if(c&&!/^(pelvis|spine|neck|foot|ball)/.test(n)){const d=head[c].clone().sub(head[n]).normalize().applyQuaternion(pr),g=R[c].p.clone().sub(R[n].p).normalize();
  if(/^hand/.test(n)){const u=n.slice(-2),fr=(x,y)=>{const z=x.clone().cross(y).normalize(),y2=z.clone().cross(x).normalize();return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y2,z))};const s1=head['index_01'+u].clone().sub(head['pinky_01'+u]).applyQuaternion(pr).normalize(),s2=R['index_01'+u].p.clone().sub(R['pinky_01'+u].p).normalize();q=fr(g,s2).multiply(fr(d,s1).invert()).multiply(pr)}
  else q=new T.Quaternion().setFromUnitVectors(d,g).multiply(pr)}
 rot[n]=q;const p=par[n];np[n]=p?head[n].clone().sub(head[p]).applyQuaternion(rot[p]).add(np[p]):head[n].clone()}
// ---- weights reduced to that skeleton
const bi=Object.fromEntries(order.map((n,i)=>[n,i])),b2=bones.map(x=>bi[ue(x.name)]);
const vw=i=>{const m=new Map();for(let k=b.wOff[i];k<b.wOff[i+1];k++){const j=b2[b.wBone[k]];m.set(j,(m.get(j)||0)+b.wVal[k])}return m};
const norm=m=>{const l=[...m].sort((x,y)=>y[1]-x[1]).slice(0,4),s=l.reduce((a,x)=>a+x[1],0)||1;return l.length?l.map(x=>[x[0],x[1]/s]):[[0,1]]};
const K=.1*(spec.scale||1);const M=order.map(n=>[rot[n],head[n],np[n]]);
const pose=(v,w)=>{const o=new T.Vector3();for(const [j,k] of w)o.addScaledVector(v.clone().sub(M[j][1]).applyQuaternion(M[j][0]).add(M[j][2]),k);return o};
// ---- pieces
const parts=[],del=new Uint8Array(b.meta.vertexCount);
function addProxy(file,mat,opt={}){const x=load(A+file),n=x.meta.vertexCount,sc=x.meta.scale.map(([a,c,d],k)=>Math.abs(pos[a*3+k]-pos[c*3+k])/d),P=[],W=[];
 for(let i=0;i<n;i++){const v=new T.Vector3(x.offsets[i*3]*sc[0],x.offsets[i*3+1]*sc[1],x.offsets[i*3+2]*sc[2]),m=new Map();let tot=0;for(let k=0;k<3;k++){const r=x.refs[i*3+k],w=x.weights[i*3+k];v.addScaledVector(V(pos,r),w);if(w>0)for(const [j,q] of vw(r))m.set(j,(m.get(j)||0)+q*w)}P.push(v);W.push(norm(m))}
 if(!opt.keep)for(const d of x.deleteVerts)del[d]=1;const F=[];let o=0;for(const s of x.faceSizes){const f=[];for(let k=0;k<s;k++)f.push([x.faceVerts[o+k],x.faceUVs[o+k]]);o+=s;F.push(f)}
 parts.push({name:opt.name,P,W,F,uv:x.uvs,mat,...opt})}
const find=(l,id)=>cat[l].find(x=>x.id==id);
for(const o of spec.wear){const e=find(o.list,o.id);if(!e)throw 'no '+o.id;addProxy(e.file,{...e.material,...o.mat},{name:o.name||o.list,tint:o.tint,size:o.size,keep:o.keep,sat:o.sat,dye:o.dye&&DYE[o.dye]})}
{const e=find('eyes',spec.eyes);addProxy(cat.eyeMesh,e.material,{name:'eyes',size:256})}
{const e=find('skins',spec.skin),P=[],W=[];for(let i=0;i<13380;i++){P.push(V(pos,i));W.push(norm(vw(i)))}const F=[];for(let f=0;f<b.meta.faceCount;f++){const q=[0,1,2,3].map(k=>[b.faceVerts[f*4+k],b.faceUVs[f*4+k]]);if(q.some(x=>x[0]>=13380)||q.every(x=>del[x[0]]))continue;F.push(q)}parts.push({name:'skin',P,W,F,uv:b.uvs,mat:{...e.material},size:1024})}
// ---- plate carrier: an inflated shell of the torso with a rim, plus pouches
if(spec.vest){const v=spec.vest,nr=Array.from({length:13380},()=>new T.Vector3()),fs4=[];for(let f=0;f<b.meta.faceCount;f++){const q=[0,1,2,3].map(k=>b.faceVerts[f*4+k]);if(q.some(x=>x>=13380))continue;fs4.push(q);const a=V(pos,q[0]),n=V(pos,q[1]).sub(a).cross(V(pos,q[2]).sub(a));q.forEach(x=>nr[x].add(n))}
 const yT=head.neck_01.y,yB=head.spine_01.y,tor=new Set(['spine_01','spine_02','spine_03','clavicle_l','clavicle_r','pelvis'].map(n=>bi[n]));const ok=i=>{const m=vw(i),p0=V(pos,i);let a=0;for(const [j,w] of m)if(tor.has(j))a+=w;const sx=Math.abs(p0.x),fr=nr[i].z>0;return a>.8&&p0.y>yB+.75&&p0.y<yT-(sx<.6?(fr?1.05:.45):.05)&&!(sx>(fr?1.12:1.2)&&p0.y>yT-2.15)};
 const sel=fs4.filter(q=>q.every(ok)),ids=new Map(),P=[],W=[],uv=[],F=[];const zF=Math.max(...sel.flat().map(i=>pos[i*3+2]))+.12,zB=Math.min(...sel.flat().map(i=>pos[i*3+2]))-.12;const mk=(i,off)=>{const k=i+'_'+off;let x=ids.get(k);if(x===undefined){ids.set(k,x=P.length);const p0=V(pos,i),n=nr[i].clone().normalize(),q0=p0.clone().addScaledVector(n,off);if(off>0&&p0.y>yB+.9&&p0.y<yT-.5){const k=Math.min(1,Math.max(0,(1.35-Math.abs(p0.x))/.45))*Math.min(1,Math.abs(n.z)*1.6)*.85;const zt=n.z>0?zF-.12*p0.x*p0.x:zB+.1*p0.x*p0.x;q0.z+=(zt-q0.z)*k}P.push(q0);W.push(norm(vw(i)));uv.push(Math.atan2(p0.x,p0.z)*1.6,p0.y*.75)}return [x,x]};
 const D=v.thick||.3,ec=new Map();for(const q of sel){F.push(q.map(i=>mk(i,D)));for(let k=0;k<4;k++){const a=q[k],c=q[(k+1)%4],key=Math.min(a,c)+'_'+Math.max(a,c);ec.has(key)?ec.set(key,null):ec.set(key,[a,c])}}
 for(const e of ec.values())if(e)F.push([mk(e[1],D),mk(e[0],D),mk(e[0],0),mk(e[1],0)]);
 const sm=nr.map(()=>null);
 const front=(x,y)=>{let bz=-9;for(const q of sel)for(const i of q){const p0=V(pos,i);if(Math.hypot(p0.x-x,p0.y-y)<.35&&p0.z>bz)bz=p0.z}return y>yB+.9?zF-.12*x*x:bz+D},back=(x,y)=>{let bz=9;for(const q of sel)for(const i of q){const p0=V(pos,i);if(Math.hypot(p0.x-x,p0.y-y)<.35&&p0.z<bz)bz=p0.z}return y>yB+.9?zB:bz-D};
 const boxP=(cx,cy,cz,w,h,d,bone,u=1)=>{const bev=.07;const o=P.length;const ring=(z,s)=>{for(const [sx,sy] of [[-1,-1],[1,-1],[1,1],[-1,1]]){P.push(new T.Vector3(cx+sx*(w/2-s),cy+sy*(h/2-s),z));W.push([[bi[bone],1]]);uv.push((cx+sx*w/2)*u,(cy+sy*h/2+(z-cz))*u)}};const sg=d>0?1:-1;ring(cz-.12*sg,0);ring(cz+d-bev*sg,0);ring(cz+d,bev);const f=(a,c,e,g)=>{const q=[a,c,e,g].map(i=>[o+i,o+i]);F.push(sg>0?q:q.reverse())};for(let r=0;r<2;r++)for(let k=0;k<4;k++)f(r*4+k,r*4+(k+1)%4,r*4+4+(k+1)%4,r*4+4+k);f(8,9,10,11)};
 const y1=yB+1.25,y2=yB+2.35;for(const x of [-.72,-.24,.24,.72])boxP(x,y1,front(x,y1)-.05,.42,.8,.26,'spine_02');boxP(-.5,y2,front(-.5,y2)-.05,.62,.55,.2,'spine_03');boxP(.45,y2+.1,front(.45,y2)-.05,.3,.75,.24,'spine_03');
 boxP(0,yB+2.1,back(0,yB+2.1)+.12,1.5,2,-.55,'spine_03');boxP(0,yB+1.55,back(0,yB+1.6)-.38,1.05,.8,-.28,'spine_03');
 parts.push({name:'vest',P,W,F,uv,mat:{roughness:.95,doubleSided:true,alpha:'opaque'},tint:v.color,tile:1})}
// ---- write
const doc=new Document(),buf=doc.createBuffer(),scene=doc.createScene(),arm=doc.createNode('Armature'),mn=Math.min(...parts.flatMap(p=>p.P.map((v,i)=>pose(v,p.W[i]).y)));scene.addChild(arm);
const nodes={},ibm=[];for(const n of order){const nd=nodes[n]=doc.createNode(n),p=par[n],wp=np[n].clone();if(n=='root')wp.set(0,0,0);else wp.y-=mn;wp.multiplyScalar(K);np[n+'#']=wp;const iq=p?R[p].q.clone().invert():new T.Quaternion();nd.setTranslation((p?wp.clone().sub(np[p+'#']).applyQuaternion(iq):wp).toArray()).setRotation(iq.multiply(R[n].q).toArray());(p?nodes[p]:arm).addChild(nd);ibm.push(...new T.Matrix4().compose(wp,R[n].q,new T.Vector3(1,1,1)).invert().elements)}
const skin=doc.createSkin().setInverseBindMatrices(doc.createAccessor().setType('MAT4').setBuffer(buf).setArray(new Float32Array(ibm)));for(const n of order)skin.addJoint(nodes[n]);
const mesh=doc.createMesh('human');const texes={};const tex=async(f,size,p,normal)=>{const k=f+(p.tint||'');if(texes[k])return texes[k];let im=sharp(A+'textures/'+f).resize(size,size,{fit:'fill',withoutEnlargement:true});const meta=await sharp(A+'textures/'+f).metadata();if(p.sat!==undefined&&!normal)im=im.modulate({saturation:p.sat});if(p.dye&&!normal){const {data,info}=await im.ensureAlpha().raw().toBuffer({resolveWithObject:true}),D=p.dye,bl=await sharp(A+'textures/'+f).resize(size,size,{fit:'fill',withoutEnlargement:true}).blur(14).ensureAlpha().raw().toBuffer();for(let i=0;i<data.length;i+=4){const r=data[i]/255,g=data[i+1]/255,b2=data[i+2]/255,L=.3*r+.59*g+.11*b2,sat=Math.max(r,g,b2)-Math.min(r,g,b2),y=(Math.floor(i/4/info.width)+.5)/info.height,c=D(L,sat,r,g,b2,bl[i+2]>bl[i]*1.05);for(let k=0;k<3;k++)data[i+k]=Math.max(0,Math.min(255,c[k]*255))}im=sharp(data,{raw:info}).png();im=sharp(await im.toBuffer())}const al=meta.hasAlpha&&!normal&&p.mat.alpha!='opaque';const buf2=al?await im.webp({quality:82,alphaQuality:90}).toBuffer():await im.removeAlpha().jpeg({quality:84}).toBuffer();return texes[k]=doc.createTexture(f).setImage(buf2).setMimeType(al?'image/webp':'image/jpeg')};
let tris=0;
for(const p of parts){const nrm=p.P.map(()=>new T.Vector3());const Q=p.P.map((v,i)=>{const o=pose(v,p.W[i]);o.y-=mn;return o.multiplyScalar(K)});
 for(const f of p.F)for(let k=1;k<f.length-1;k++){const [a,c,d]=[f[0][0],f[k][0],f[k+1][0]],n=Q[c].clone().sub(Q[a]).cross(Q[d].clone().sub(Q[a]));nrm[a].add(n);nrm[c].add(n);nrm[d].add(n)}
 const key=new Map(),PP=[],NN=[],UU=[],JJ=[],WW=[],I=[];const idx=([v,u])=>{const k=v+'_'+u;let i=key.get(k);if(i===undefined){key.set(k,i=key.size);PP.push(...Q[v].toArray());NN.push(...nrm[v].clone().normalize().toArray());UU.push(p.uv[u*2],p.tile?p.uv[u*2+1]:1-p.uv[u*2+1]);const w=p.W[v];for(let q=0;q<4;q++){JJ.push(w[q]?.[0]||0);WW.push(w[q]?.[1]||0)}}return i};
 for(const f of p.F)for(let k=1;k<f.length-1;k++)I.push(idx(f[0]),idx(f[k]),idx(f[k+1]));tris+=I.length/3;
 const ac=(a,ty,C)=>doc.createAccessor().setType(ty).setBuffer(buf).setArray(new C(a));
 const m=doc.createMaterial(p.name).setRoughnessFactor(p.mat.roughness).setMetallicFactor(0).setDoubleSided(!!p.mat.doubleSided).setAlphaMode(p.mat.alpha=='mask'?'MASK':'OPAQUE').setAlphaCutoff(.4);if(p.tint)m.setBaseColorFactor([...p.tint,1]);
 if(p.tile){const im=await sharp(S+'/work/fabric.jpg').toBuffer(),nm=await sharp(S+'/work/fabric_n.jpg').toBuffer();m.setBaseColorTexture(doc.createTexture('fabric').setImage(im).setMimeType('image/jpeg')).setNormalTexture(doc.createTexture('fabric_n').setImage(nm).setMimeType('image/jpeg'))}
 if(p.mat.diffuse)m.setBaseColorTexture(await tex(p.mat.diffuse,p.size||1024,p));if(p.mat.normal)m.setNormalTexture(await tex(p.mat.normal,p.size||1024,p,1));
 mesh.addPrimitive(doc.createPrimitive().setMaterial(m).setIndices(ac(I,'SCALAR',Uint32Array)).setAttribute('POSITION',ac(PP,'VEC3',Float32Array)).setAttribute('NORMAL',ac(NN,'VEC3',Float32Array)).setAttribute('TEXCOORD_0',ac(UU,'VEC2',Float32Array)).setAttribute('JOINTS_0',ac(JJ,'VEC4',Uint8Array)).setAttribute('WEIGHTS_0',ac(WW,'VEC4',Float32Array)));}
arm.addChild(doc.createNode('Body').setMesh(mesh).setSkin(skin));
const {EXTTextureWebP}=await import('@gltf-transform/extensions');doc.createExtension(EXTTextureWebP).setRequired(true);
await new NodeIO().registerExtensions([EXTTextureWebP]).write(OUT,doc);console.log(OUT,'tris',tris,'height',(Math.max(...parts.flatMap(p=>p.P.map((v,i)=>pose(v,p.W[i]).y)))-mn)*K,(fs.statSync(OUT).size/1e6).toFixed(2)+'MB');
