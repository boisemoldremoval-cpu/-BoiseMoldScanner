window.__bot = (function(){
 const H=__halcyon,G=H.G,S=3,V=THREE.Vector3;let path=null,goalKey='',lastShot=0,log=[],stuckT=0,lastPos=null,goalT=0;
 const cell=p=>[Math.floor(p.x/S),Math.floor(p.z/S)];
 function goal(){const p=G.player,f=G.flags,pend=t=>G.objs.some(o=>o.type===t&&o.status==='pending');
  const nearest=(L)=>L.sort((a,b)=>a.pos.distanceTo(p.pos)-b.pos.distanceTo(p.pos))[0];
  if(pend('rendezvous')){const a=G.actors.find(a=>a.kind==='ally');if(a)return{k:'ally',x:a.pos.x,z:a.pos.z,near:2.2};}
  // keycard first if a locked door exists and we have none
  const kc=G.pickups.find(q=>q.type==='key');if(kc&&!p.keycard&&G.doors.some(d=>d.locked))return{k:'keycard',x:kc.x,z:kc.z,near:.6};
  if(p.keycard){const ld=G.doors.find(d=>d.locked);if(ld&&G.objs.some(o=>o.type==='destroy'&&o.status==='pending')){const [dx,dz]=[ld.x,ld.z];const tgt=G.shootables.find(s=>s.kind==='target'&&!s.dead);const reach=(tx,tz)=>{const P=H.findPath(Math.floor(p.pos.x/S),Math.floor(p.pos.z/S),tx,tz)||[];const e=P.length?P[P.length-1]:[Math.floor(p.pos.x/S),Math.floor(p.pos.z/S)];return Math.abs(e[0]-tx)+Math.abs(e[1]-tz)<=1;};if(tgt&&!reach(Math.floor(tgt.pos.x/S),Math.floor(tgt.pos.z/S)))return{k:'lockeddoor',x:dx*S+1.5,z:dz*S+1.5,near:3.3,door:ld};}}
  if(pend('collect')){const q=G.pickups.find(q=>q.type==='intel');if(q)return{k:'intel',x:q.x,z:q.z,near:.6};}
  if(pend('destroy')){const t=nearest(G.shootables.filter(s=>s.kind==='target'&&!s.dead));if(t)return{k:'target',x:t.pos.x,z:t.pos.z,near:4,obj:t};}
  if(pend('kill')){const b=G.actors.find(a=>a.kind==='boss'&&!a.dead);if(b)return{k:'boss',x:b.pos.x,z:b.pos.z,near:6,act:b};}
  if(pend('killall')){const w=nearest(G.actors.filter(a=>a.watchtower&&!a.dead));if(w)return{k:'tower',x:w.pos.x,z:w.pos.z,near:6,act:w};}
  for(let z=0;z<G.Hh;z++)for(let x=0;x<G.W;x++){const c=G.grid[z*G.W+x];if(c.exit)return{k:'exit',x:x*S+1.5,z:z*S+1.5,near:.3};}
  return null;}
 function face(tx,ty,tz){const p=G.player,dx=tx-p.pos.x,dz=tz-p.pos.z;p.yaw=Math.atan2(-dx,-dz);p.pitch=Math.atan2(ty-p.eye,Math.hypot(dx,dz));}
 function step(dt){const p=G.player;if(G.state!=='play')return G.state;const HON=window.__botHonest;if(!HON)p.health=Math.max(p.health,.6);else{if(p.dead){window.__botDeaths=(window.__botDeaths||0)+1;H.respawnAtCheckpoint();path=null;return 'died';}window.__botDmg=window.__botDmg||0;if(window.__lastHp!=null&&p.health<window.__lastHp)window.__botDmg+=window.__lastHp-p.health;window.__lastHp=p.health;}
  if(window.__botStealth){for(const c of G.cameras){if(c.s.dead)continue;const cp=c.pivot.position;const d=Math.hypot(cp.x-p.pos.x,cp.z-p.pos.z);if(d<28&&H.hasLOS(p.pos.x,p.eye,p.pos.z,cp.x,cp.y,cp.z)){face(cp.x,cp.y,cp.z);if(G.time-lastShot>.3){lastShot=G.time;H.damageShootable(c.s,1,cp.clone(),'player');G.stats.shots++;}return 'shoot-camera';}}}
  // fight: shoot the nearest guard who can see us or is alert within range
  const now=G.time;const foes=G.actors.filter(a=>a.hostile&&!a.dead&&a.pos.distanceTo(p.pos)<24&&H.hasLOS(p.pos.x,p.eye,p.pos.z,a.pos.x,(a.pos.y||0)+1.4,a.pos.z)).sort((a,b)=>a.pos.distanceTo(p.pos)-b.pos.distanceTo(p.pos));
  if(HON&&foes.length){const a=foes[0];p.speedNow=0;if(window.__botTgt!==a){window.__botTgt=a;window.__botReact=G.time+.45;}if(G.time<window.__botReact)return 'react';const er=.035;face(a.pos.x+(Math.random()-.5)*er*8,(a.pos.y||0)+1.25+(Math.random()-.5)*.25,a.pos.z+(Math.random()-.5)*er*8);if(!(p.fireCD>0)&&!(p.reload>0)&&!(p.switchT>0))H.playerFire();return 'fight-real';}
  if(foes.length&&now-lastShot>.45){const a=foes[0];face(a.pos.x,1.4,a.pos.z);lastShot=now;H.sfx(H.G.player.weapon==='pk9'?'silenced':'rifle');H.hitActor(a,'body',3,new V(Math.sin(p.yaw)*-1,0,Math.cos(p.yaw)*-1),a.pos.clone().setY(1.3),'player');G.stats.shots++;G.stats.hits=(G.stats.hits||0)+1;return 'fight';}
  const g=goal();if(!g)return 'nogoal';const key=g.k+Math.round(g.x)+','+Math.round(g.z);if(key!==goalKey){goalKey=key;path=null;goalT=0;log.push([+G.time.toFixed(1),'goal',g.k]);}
  goalT+=dt;const d=Math.hypot(g.x-p.pos.x,g.z-p.pos.z);
  if(g.obj&&d<12&&H.hasLOS(p.pos.x,p.eye,p.pos.z,g.obj.pos.x,g.obj.pos.y,g.obj.pos.z)){face(g.obj.pos.x,g.obj.pos.y,g.obj.pos.z);if(now-lastShot>.35){lastShot=now;H.damageShootable(g.obj,1,g.obj.pos.clone(),'player');G.stats.shots++;}return 'shoot-target';}
  if(g.act&&d<16&&H.hasLOS(p.pos.x,p.eye,p.pos.z,g.act.pos.x,1.4,g.act.pos.z)){face(g.act.pos.x,(g.act.pos.y||0)+1.25,g.act.pos.z);if(window.__botHonest){if(!(p.fireCD>0)&&!(p.reload>0))H.playerFire();return 'shoot-actor';}if(now-lastShot>.4){lastShot=now;H.hitActor(g.act,'body',3,new V(0,0,1),g.act.pos.clone().setY(1.3),'player');}return 'shoot-actor';}
  if(g.door&&d<g.near+.9){H.tryDoor(g.door,true);return 'use-door';}
  if(d<g.near)return 'at-'+g.k;
  const [cx,cz]=cell(p.pos),[tx,tz]=cell({x:g.x,z:g.z});
  if(!path||!path.length){path=H.findPath(cx,cz,tx,tz)||[];if(!path.length&&(cx!==tx||cz!==tz)){if(g.door){H.tryDoor(g.door,true);return 'use-door-far';}return 'nopath-'+g.k;}}
  let tgt=path.length?{x:path[0][0]*S+1.5,z:path[0][1]*S+1.5}:{x:g.x,z:g.z};if(path.length&&Math.hypot(tgt.x-p.pos.x,tgt.z-p.pos.z)<.5){path.shift();return 'walk';}
  const dx=tgt.x-p.pos.x,dz=tgt.z-p.pos.z,L=Math.hypot(dx,dz)||1,sp=Math.min(L,4.2*dt);
  // open doors ahead
  const ahead=H.cellAt(Math.floor((p.pos.x+dx/L*1.6)/S),Math.floor((p.pos.z+dz/L*1.6)/S));if(ahead&&ahead.door)H.tryDoor(ahead.door,true);
  p.yaw=Math.atan2(-dx,-dz);p.pitch*=.8;H.moveCircle(p.pos,dx/L*sp,dz/L*sp,.4,true);p.speedNow=4.2;
  if(lastPos&&Math.hypot(lastPos.x-p.pos.x,lastPos.z-p.pos.z)<.01){stuckT+=dt;if(stuckT>1.5){path=null;stuckT=0;log.push([+G.time.toFixed(1),'repath']);}}else stuckT=0;lastPos={x:p.pos.x,z:p.pos.z};
  return 'walk';}
 return {step,log,goal};})();
