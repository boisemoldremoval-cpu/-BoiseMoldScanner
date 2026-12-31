const { chromium } = require('/opt/node-tools/node_modules/playwright'); const path=require('path'),fs=require('fs');
(async()=>{const html=fs.readFileSync(process.argv[2],'utf8'),out=process.argv[3],gfx=process.argv[4]||'enhanced',only=process.argv[5];
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const page=await b.newPage({viewport:{width:960,height:540}});const errs=[];page.on('pageerror',e=>errs.push(e.message));
const T=path.join(__dirname,'package');await page.route('**/*',r=>{const u=r.request().url();const ex=u.indexOf('/examples/js/');if(ex>=0)return r.fulfill({path:path.join(T,u.slice(ex))});if(u.includes('three.min.js'))return r.fulfill({path:path.join(T,'build/three.min.js')});
 if(u.startsWith('http://test/assets/')){const fp=path.join(__dirname,'..','halcyon',u.slice(12));return fs.existsSync(fp)?r.fulfill({path:fp}):r.fulfill({status:404,body:''});}
 if(u.startsWith('http://test/'))return r.fulfill({body:'<!doctype html><html><head><meta charset="utf-8"><style>[hidden]{display:none!important}</style></head><body>'+html+'</body></html>',contentType:'text/html'});return r.abort();});
await page.goto('http://test/');await page.evaluate(g=>{__halcyon.save.opts.gfx=g;__halcyon.save.opts.pixel=false;},gfx);await page.waitForTimeout(2500);
await page.evaluate(g=>{localStorage.setItem('op-halcyon-v1',JSON.stringify({opts:{gfx:g}}));},gfx);await page.reload();await page.waitForTimeout(12000);
await page.evaluate(()=>{__halcyon.startMission(1,0);});await page.waitForTimeout(7000);
const r=await page.evaluate(()=>{const H=__halcyon,G=H.G,p=G.player;G.intro=99;for(const s of ['#introCard','#engage'])document.querySelector(s).hidden=true;
 const a=G.actors.find(a=>a.hostile&&!a.dead);G.actors.forEach(b=>{b.hostile=false;b.state='idle';b.speed=0;});
 const LL=G.lamps.length?G.lamps:G.actors.filter(b=>b!==a).map(b=>({x:b.pos.x,z:b.pos.z}));for(const L of LL){if(L.red)continue;for(const [dx,dz] of [[4,0],[-4,0],[0,4],[0,-4]]){const c=H.cellAt(Math.floor((L.x+dx)/3),Math.floor((L.z+dz)/3)),c2=H.cellAt(Math.floor(L.x/3),Math.floor(L.z/3));if(c&&c2&&!c.wall&&!c.crate&&!c.furn&&!c2.wall&&!c2.crate&&!c2.furn){a.pos.set(L.x+.6,0,L.z);a.lastKnown&&a.lastKnown.copy(a.pos);a.path=null;p.pos.set(L.x+dx,0,L.z+dz);p.yaw=Math.atan2(-(L.x-p.pos.x),-(L.z-p.pos.z));p.pitch=-.3;window.__hold=[a,L.x+.6,L.z];return [L.x,L.z,dx,dz];}}}return null;});
for(let i=0;i<20;i++){await page.evaluate(()=>{const [a,x,z]=window.__hold;a.pos.set(x,0,z);});await page.waitForTimeout(100);}
await page.screenshot({path:`${out}.png`});console.log(JSON.stringify(r));
console.log('errors',JSON.stringify(errs));await b.close();})();
