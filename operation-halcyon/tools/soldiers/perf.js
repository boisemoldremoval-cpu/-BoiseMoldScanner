const { chromium } = require('/opt/node-tools/node_modules/playwright'); const path=require('path'),fs=require('fs');
(async()=>{const html=fs.readFileSync(process.argv[2],'utf8'),out=process.argv[3],gfx=process.argv[4]||'enhanced',only=process.argv[5];
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const page=await b.newPage({viewport:{width:800,height:450}});const errs=[];page.on('pageerror',e=>errs.push(e.message));
const T=path.join(__dirname,'package');await page.route('**/*',r=>{const u=r.request().url();const ex=u.indexOf('/examples/js/');if(ex>=0)return r.fulfill({path:path.join(T,u.slice(ex))});if(u.includes('three.min.js'))return r.fulfill({path:path.join(T,'build/three.min.js')});
 if(u.startsWith('http://test/assets/')){const fp=path.join(__dirname,'..','halcyon',u.slice(12));return fs.existsSync(fp)?r.fulfill({path:fp}):r.fulfill({status:404,body:''});}
 if(u.startsWith('http://test/'))return r.fulfill({body:'<!doctype html><html><head><meta charset="utf-8"><style>[hidden]{display:none!important}</style></head><body>'+html+'</body></html>',contentType:'text/html'});return r.abort();});
await page.goto('http://test/');await page.evaluate(g=>{__halcyon.save.opts.gfx=g;__halcyon.save.opts.pixel=false;},gfx);await page.waitForTimeout(2500);
const res=[];for(const mi of [0,1,2]){
await page.evaluate(m=>{__halcyon.startMission(m,2);},mi);await page.waitForTimeout(6000);
await page.evaluate(()=>{const G=__halcyon.G;G.intro=99;for(const s of ['#introCard','#engage'])document.querySelector(s).hidden=true;});
const r=await page.evaluate(async()=>{const H=__halcyon,G=H.G,p=G.player,R=H.renderer;R.info.autoReset=false;const out=[];
const cells=[];for(let z=0;z<G.Hh;z++)for(let x=0;x<G.W;x++){const c=G.grid[z*G.W+x];if(!(c.wall||c.crate||c.furn||c.door||c.solidObj))cells.push([x,z]);}
const pick=[0,.25,.5,.75,.99].map(f=>cells[Math.floor(f*(cells.length-1))]);
for(const [x,z] of pick){for(const yaw of [0,1.57,3.14,4.71]){p.pos.set(x*3+1.5,0,z*3+1.5);p.yaw=yaw;p.pitch=0;await new Promise(r=>setTimeout(r,350));R.info.reset();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));out.push([R.info.render.calls/2,R.info.render.triangles/2]);}}
const calls=out.map(o=>o[0]),tris=out.map(o=>o[1]);let meshes=0,lights=0,shadow=0;H.scene.traverse(o=>{if(o.isMesh)meshes++;if(o.isLight){lights++;if(o.castShadow)shadow++;}});
R.info.autoReset=true;return {calls:[Math.min(...calls),Math.round(calls.reduce((a,b)=>a+b)/calls.length),Math.max(...calls)],ktris:[Math.round(Math.min(...tris)/1e3),Math.round(tris.reduce((a,b)=>a+b)/tris.length/1e3),Math.round(Math.max(...tris)/1e3)],meshes,lights,shadow,geoms:R.info.memory.geometries,tex:R.info.memory.textures,programs:R.info.programs.length};});
res.push([mi,JSON.stringify(r)]);console.log(mi,JSON.stringify(r));}
console.log('errors',JSON.stringify(errs));await b.close();})();
