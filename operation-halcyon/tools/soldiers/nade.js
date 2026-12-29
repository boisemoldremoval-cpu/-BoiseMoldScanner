const { chromium } = require('/opt/node-tools/node_modules/playwright'); const path=require('path'),fs=require('fs');
(async()=>{const html=fs.readFileSync(process.argv[2],'utf8'),out=process.argv[3],gfx=process.argv[4]||'enhanced',only=process.argv[5];
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const page=await b.newPage({viewport:{width:800,height:450}});const errs=[];page.on('pageerror',e=>errs.push(e.message));
const T=path.join(__dirname,'package');await page.route('**/*',r=>{const u=r.request().url();const ex=u.indexOf('/examples/js/');if(ex>=0)return r.fulfill({path:path.join(T,u.slice(ex))});if(u.includes('three.min.js'))return r.fulfill({path:path.join(T,'build/three.min.js')});
 if(u.startsWith('http://test/assets/')){const fp=path.join(__dirname,'..','halcyon',u.slice(12));return fs.existsSync(fp)?r.fulfill({path:fp}):r.fulfill({status:404,body:''});}
 if(u.startsWith('http://test/'))return r.fulfill({body:'<!doctype html><html><head><meta charset="utf-8"><style>[hidden]{display:none!important}</style></head><body>'+html+'</body></html>',contentType:'text/html'});return r.abort();});
await page.goto('http://test/');await page.evaluate(g=>{__halcyon.save.opts.gfx=g;__halcyon.save.opts.pixel=false;},gfx);await page.waitForTimeout(2500);
await page.evaluate(()=>__halcyon.startMission(0,0));await page.waitForTimeout(7000);
await page.evaluate(()=>__halcyon.startMission(0,0));await page.waitForTimeout(7000);
await page.evaluate(()=>{for(const s of ['#introCard','#engage'])document.querySelector(s).hidden=true;const H=__halcyon,G=H.G;G.state='play';G.actors.forEach(a=>{a.group.visible=false});G.actors=[];const p=G.player;
 p.pos.set(16*3+.9,0,2*3+1.5);p.yaw=Math.PI/2;p.pitch=.12;p.crouch=true;G.nadeCD=0;
 window.__N=[[11,1],[11,3],[10,2]].map(([x,z])=>{const a=H.spawnActor('guard',x*3+1.5,z*3+1.5,{alert:true,gun:'rattler'});a.lastKnown.copy(p.pos);a.nades=1;a.useCover=false;return a;});});
const log=[];let shot=0;
for(let i=0;i<40;i++){await page.evaluate(()=>{const p=__halcyon.G.player;p.health=1;p.dead=false;p.crouch=true;});await page.waitForTimeout(500);
 const r=await page.evaluate(()=>{const G=__halcyon.G;if(G.grenades[0])window.__gp=G.grenades[0].m.position.toArray().map(v=>+v.toFixed(1));return {n:G.grenades.length,t:window.__N.map(a=>(a.throwT>0?'T':'')+(a.sees?'s':'')+(+(a.blindT||0)).toFixed(0)).join(','),cd:+(G.nadeCD||0).toFixed(1)};});log.push(r.n+'/'+r.t+'/'+r.cd);
 if(r.n>0&&shot<3){await page.screenshot({path:`${out}-${shot++}.png`});}}
console.log('last grenade pos',await page.evaluate(()=>JSON.stringify([window.__gp,__halcyon.G.player.pos.toArray()])));
console.log('errors',errs.slice(0,5));await b.close();})();
