const { chromium } = require('/opt/node-tools/node_modules/playwright'); const path=require('path'),fs=require('fs');
(async()=>{const html=fs.readFileSync(process.argv[2],'utf8'),out=process.argv[3],gfx=process.argv[4]||'enhanced',only=process.argv[5];
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const page=await b.newPage({viewport:{width:960,height:540}});const errs=[];page.on('pageerror',e=>errs.push(e.message));
const T=path.join(__dirname,'package');await page.route('**/*',r=>{const u=r.request().url();const ex=u.indexOf('/examples/js/');if(ex>=0)return r.fulfill({path:path.join(T,u.slice(ex))});if(u.includes('three.min.js'))return r.fulfill({path:path.join(T,'build/three.min.js')});
 if(u.startsWith('http://test/assets/')){const fp=path.join(__dirname,'..','halcyon',u.slice(12));return fs.existsSync(fp)?r.fulfill({path:fp}):r.fulfill({status:404,body:''});}
 if(u.startsWith('http://test/'))return r.fulfill({body:'<!doctype html><html><head><meta charset="utf-8"><style>[hidden]{display:none!important}</style></head><body>'+html+'</body></html>',contentType:'text/html'});return r.abort();});
await page.goto('http://test/');await page.evaluate(g=>{__halcyon.save.opts.gfx=g;__halcyon.save.opts.pixel=false;},gfx);await page.waitForTimeout(2500);
await page.evaluate(()=>__halcyon.startMission(0,0));await page.waitForTimeout(7000);
const mi=+process.argv[5];
await page.evaluate(m=>__halcyon.startMission(m,0),mi);await page.waitForTimeout(7000);
await page.evaluate(()=>{for(const s of ['#introCard','#engage'])document.querySelector(s).hidden=true;const G=__halcyon.G;G.state='play';G.actors.forEach(a=>{a.group.visible=false;a.noAI=true;a.hostile=false});});
const spots=await page.evaluate(()=>{const G=__halcyon.G,r=[];let seed=5;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;for(let t=0;t<400&&r.length<4;t++){const x=1+Math.floor(rnd()*(G.W-2)),z=1+Math.floor(rnd()*(G.Hh-2));const c=G.grid[z*G.W+x];if(!c||c.wall||c.ch!=='.')continue;let open=0;for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const n=G.grid[(z+dz)*G.W+x+dx];if(n&&!n.wall)open++;}if(open>=2)r.push([x,z,rnd()*6.28]);}return r;});
let i=0;for(const [x,z,yaw] of spots){await page.evaluate(([x,z,yaw])=>{const p=__halcyon.G.player;p.pos.set(x*3+1.5,0,z*3+1.5);p.yaw=yaw;p.pitch=.08;p.health=1;document.querySelector('#msgs').innerHTML='';},[x,z,yaw]);await page.waitForTimeout(1800);await page.screenshot({path:`${out}-${i++}.png`});}
console.log('errors',errs.slice(0,5));await b.close();})();
