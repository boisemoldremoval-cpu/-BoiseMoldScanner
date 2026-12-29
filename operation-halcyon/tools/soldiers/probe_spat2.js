async function f(){const H=__halcyon,G=H.G,p=G.player,A=H.AU;A.init();await A.ctx.resume();const w=ms=>new Promise(r=>setTimeout(r,ms));
 for(let i=0;i<40&&!A.buf.g_pistol;i++)await w(250);A.ambience(null);
 const fw={x:-Math.sin(p.yaw),z:-Math.cos(p.yaw)},rt={x:-fw.z,z:fw.x};
 const save={ctx:A.ctx,fx:A.fx,wet:A.wet,echoIn:A.echoIn,spats:A.spats,master:A.master};
 const render=async(pos,withFx)=>{const oc=new OfflineAudioContext(2,44100*2.5,44100);A.ctx=oc;A.spats={};A.fx=oc.createGain();A.fx.connect(oc.destination);
  if(withFx){A.echoIn=oc.createGain();const dl=oc.createDelay(2),fb=oc.createGain(),lp=oc.createBiquadFilter();dl.delayTime.value=.46;fb.gain.value=.38;lp.type='lowpass';lp.frequency.value=1400;A.echoIn.connect(dl);dl.connect(lp);lp.connect(fb);fb.connect(dl);lp.connect(A.fx);}else A.echoIn=null;
  A.wet=null;H.sfx('pistol',pos);const b=await oc.startRendering();const L=b.getChannelData(0),R=b.getChannelData(1);let el=0,er=0,late=0,early=0;for(let i=0;i<L.length;i++){const e=L[i]*L[i]+R[i]*R[i];el+=L[i]*L[i];er+=R[i]*R[i];if(i>44100*.6)late+=e;else early+=e;}
  let first=0;for(let i=0;i<L.length;i++)if(Math.abs(L[i])+Math.abs(R[i])>.01){first=i/44100;break;}
  return {L:+el.toFixed(2),R:+er.toFixed(2),late:+late.toFixed(3),early:+early.toFixed(2),onset:+first.toFixed(3)};};
 const at=(k,f2)=>new THREE.Vector3(p.pos.x+rt.x*k+fw.x*f2,1.4,p.pos.z+rt.z*k+fw.z*f2);
 const o={};o.right=await render(at(8,2));o.left=await render(at(-8,2));o.front=await render(at(0,8));o.far40=await render(at(0,40));o.near=await render(null);o.echoOutdoor=await render(null,true);
 let occ=null;for(let a=0;a<6.28&&!occ;a+=.2){const d=new THREE.Vector3(Math.sin(a),0,Math.cos(a));const h=H.castRay(new THREE.Vector3(p.pos.x,1.6,p.pos.z),d,20);if(h&&h.t>2&&h.t<9){const q=new THREE.Vector3(p.pos.x+d.x*(h.t+3.2),1.4,p.pos.z+d.z*(h.t+3.2));const c2=G.grid[Math.floor(q.z/3)*G.W+Math.floor(q.x/3)];if(c2&&!c2.wall&&!c2.crate&&!H.hasLOS(p.pos.x,1.6,p.pos.z,q.x,q.y,q.z))occ={q,dd:Math.hypot(q.x-p.pos.x,q.z-p.pos.z)};}}
 if(occ){o.walled=await render(occ.q);const dq={x:(occ.q.x-p.pos.x)/occ.dd,z:(occ.q.z-p.pos.z)/occ.dd};let cl=null;for(let a=0;a<6.28;a+=.2){const d={x:Math.sin(a),z:Math.cos(a)};const q=new THREE.Vector3(p.pos.x+d.x*occ.dd,1.4,p.pos.z+d.z*occ.dd);if(H.hasLOS(p.pos.x,1.6,p.pos.z,q.x,q.y,q.z)&&Math.abs((d.x*-fw.z+d.z*fw.x)-(dq.x*-fw.z+dq.z*fw.x))<.3){cl=q;break;}}if(cl)o.clearSameSide=await render(cl);}
 Object.assign(A,save);return JSON.stringify(o);}
