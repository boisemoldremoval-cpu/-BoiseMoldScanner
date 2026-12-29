async function f(){const H=__halcyon,G=H.G,p=G.player,A=H.AU;A.init();await A.ctx.resume();const said=[];
 if(window.speechSynthesis){speechSynthesis.speak=u=>said.push([u.text,+u.volume.toFixed(2)]);speechSynthesis.cancel=()=>{};Object.defineProperty(speechSynthesis,'speaking',{get:()=>false});}
 const w=ms=>new Promise(r=>setTimeout(r,ms));for(let i=0;i<40&&!A.buf.v_pain;i++)await w(250);
 const o={pain:(A.buf.v_pain||[]).length,die:(A.buf.v_die||[]).length};p.health=1e9;
 const hs=G.actors.filter(a=>a.hostile&&!a.dead);for(const a of hs)H.alertActor?H.alertActor(a,p.pos):0;
 let reloads=0;const t0=G.time;while(G.time-t0<25){for(const a of hs)if(a.reloadT&&!a._rl){a._rl=1;reloads++;}await w(200);}
 o.n=hs.length;o.alive=hs.filter(a=>!a.dead).length;const a=hs.filter(a=>!a.dead).sort((x,y)=>x.pos.distanceTo(p.pos)-y.pos.distanceTo(p.pos))[0];if(a){H.hitActor(a,'body',.3,new THREE.Vector3(0,0,1),a.pos.clone().setY(1.2),'player');H.killActor(a,'body',new THREE.Vector3(0,0,1),'player');}await w(1500);
 o.reloads=reloads;o.said=said;o.health=p.health>1e8;return JSON.stringify(o);}
