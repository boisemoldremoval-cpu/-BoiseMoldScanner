async function f(){const H=__halcyon,G=H.G,R=H.renderer,S=H.scene;const actorTop=new Map();for(const a of G.actors){let t=a.group;if(!t)continue;while(t.parent&&t.parent!==S)t=t.parent;actorTop.set(t,a.kind);}
const tally={},ex={};const orig=R.renderBufferDirect;let on=false;
R.renderBufferDirect=function(cam,scene,geo,mat,obj,grp){if(on){let t=obj;while(t.parent&&t.parent!==S)t=t.parent;const pass=scene!==S?'vm:':'';
 let k=actorTop.has(t)?'actor':obj.isSprite?'sprite':obj.isInstancedMesh?'instanced':(mat.transparent?'transp':'opaque')+(t===obj?'-root':'-grp');k=pass+k;tally[k]=(tally[k]||0)+1;
 if(!ex[k])ex[k]={};const e=(geo.type||'')+'/'+geo.attributes.position.count+'/'+(mat.map&&mat.map.image?mat.map.image.width:'-');ex[k][e]=(ex[k][e]||0)+1;}return orig.apply(this,arguments);};
let bestN=0,best=null;for(let z=0;z<G.Hh;z++)for(let x=0;x<G.W;x++){const c=G.grid[z*G.W+x];if(c.wall||c.crate||c.furn||c.door||c.solidObj)continue;}
const cells=[];for(let z=0;z<G.Hh;z++)for(let x=0;x<G.W;x++){const c=G.grid[z*G.W+x];if(!(c.wall||c.crate||c.furn||c.door||c.solidObj))cells.push([x,z]);}
const res=[];for(const f of [.3,.6]){const [x,z]=cells[Math.floor(f*cells.length)];for(const yaw of [0,1.57,3.14,4.71]){G.player.pos.set(x*3+1.5,0,z*3+1.5);G.player.yaw=yaw;await new Promise(r=>setTimeout(r,300));on=true;await new Promise(r=>requestAnimationFrame(()=>r()));on=false;}}
R.renderBufferDirect=orig;const top=k=>Object.entries(ex[k]||{}).sort((a,b)=>b[1]-a[1]).slice(0,4).map(e=>e[0]+'x'+e[1]).join(',');
return JSON.stringify(Object.entries(tally).sort((a,b)=>b[1]-a[1]).map(([k,v])=>[k,Math.round(v/8),top(k)]));}
