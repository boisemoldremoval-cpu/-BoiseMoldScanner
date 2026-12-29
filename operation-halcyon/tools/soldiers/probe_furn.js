async function f(){const H=__halcyon,G=H.G;const out={};
 const cell=(x,z)=>G.grid[z*G.W+x];
 const pass=c=>c&&!c.wall&&!c.crate&&!c.solidObj&&!c.furn;
 const [sx,sz]=[Math.floor(G.player.pos.x/3),Math.floor(G.player.pos.z/3)];const seen=new Set([sx+','+sz]);const q=[[sx,sz]];
 while(q.length){const [x,z]=q.shift();for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const k=(x+dx)+','+(z+dz);if(seen.has(k))continue;if(!pass(cell(x+dx,z+dz)))continue;seen.add(k);q.push([x+dx,z+dz]);}}
 let total=0,unreach=[];for(let z=0;z<G.Hh;z++)for(let x=0;x<G.W;x++){const c=cell(x,z);if(pass(c)){total++;if(!seen.has(x+','+z))unreach.push(c.ch+x+','+z);}}
 out.reach={total,unreach:unreach.slice(0,8),n:unreach.length};
 let fc=null;for(let z=0;z<G.Hh&&!fc;z++)for(let x=0;x<G.W;x++){const c=cell(x,z);if(c&&c.furn){fc=c.furn;break;}}
 out.furnCount=G.grid.filter(c=>c.furn).length;
 if(fc){const cx=(fc.x0+fc.x1)/2,cz=(fc.z0+fc.z1)/2;const p=new G.player.pos.constructor(fc.x0-1.5,0,cz);
  for(let i=0;i<40;i++)H.moveCircle?H.moveCircle(p,.05,0,.4,true):0;out.stopX=+(p.x-fc.x0).toFixed(2);
  out.losLow=H.hasLOS?H.hasLOS(fc.x0-2,.6,cz,fc.x1+2,.6,cz):'n/a';out.losHigh=H.hasLOS?H.hasLOS(fc.x0-2,fc.h+.5,cz,fc.x1+2,fc.h+.5,cz):'n/a';out.h=fc.h;}
 return JSON.stringify(out);}
