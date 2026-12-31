const { chromium } = require('/opt/node-tools/node_modules/playwright'); const path=require('path'),fs=require('fs');
(async()=>{const html=fs.readFileSync(process.argv[2],'utf8'),out=process.argv[3],gfx=process.argv[4]||'enhanced',only=process.argv[5];
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const page=await b.newPage({viewport:{width:960,height:540}});const errs=[];page.on('pageerror',e=>errs.push(e.message));
const T=path.join(__dirname,'package');await page.route('**/*',r=>{const u=r.request().url();const ex=u.indexOf('/examples/js/');if(ex>=0)return r.fulfill({path:path.join(T,u.slice(ex))});if(u.includes('three.min.js'))return r.fulfill({path:path.join(T,'build/three.min.js')});
 if(u.startsWith('http://test/assets/')){const fp=path.join(__dirname,'..','halcyon',u.slice(12));return fs.existsSync(fp)?r.fulfill({path:fp}):r.fulfill({status:404,body:''});}
 if(u.startsWith('http://test/'))return r.fulfill({body:'<!doctype html><html><head><meta charset="utf-8"><style>[hidden]{display:none!important}</style></head><body>'+html+'</body></html>',contentType:'text/html'});return r.abort();});
await page.goto('http://test/');await page.evaluate(g=>{__halcyon.save.opts.gfx=g;__halcyon.save.opts.pixel=false;},gfx);await page.waitForTimeout(2500);
await page.evaluate(g=>{localStorage.setItem('op-halcyon-v1',JSON.stringify({opts:{gfx:g}}));},gfx);await page.reload();await page.waitForTimeout(12000);
await page.evaluate(()=>{__halcyon.startMission(2,0);});await page.waitForTimeout(7000);
const r0=await page.evaluate(()=>{const H=__halcyon,G=H.G,p=G.player;G.intro=99;for(const s of ['#introCard','#engage'])document.querySelector(s).hidden=true;G.actors.forEach(a=>{a.hostile=false;a.state='idle';});
 const cs=G.shootables.filter(s=>s.kind==='crate');for(const s of cs){for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const c1=H.cellAt(s.cx+dx,s.cz+dz),c2=H.cellAt(s.cx+2*dx,s.cz+2*dz);const ok=q=>q&&!q.wall&&!q.crate&&!q.furn&&!q.solidObj;if(ok(c1)&&ok(c2)){p.pos.set(s.pos.x+dx*5,0,s.pos.z+dz*5);p.yaw=Math.atan2(dx,dz);p.pitch=-.22;window.__cs=s;return {crates:cs.length,at:[s.cx,s.cz]};}}}return null;});
console.log(JSON.stringify(r0));await page.waitForTimeout(800);await page.screenshot({path:`${out}-0.png`});
// shoot it with the rifle until it breaks
const shots=await page.evaluate(async()=>{const H=__halcyon,G=H.G,p=G.player;H.givePickup({kind:'weapon',id:'ks7'});H.switchWeapon('ks7');await new Promise(r=>setTimeout(r,900));let n=0;const s=window.__cs;
 for(let i=0;i<60&&!s.dead;i++){p.fireCD=0;p.reload=0;p.switchT=0;p.ammo&&(p.ammo.ks7=30);H.playerFire();n++;await new Promise(r=>setTimeout(r,60));}return {shots:n,dead:s.dead};});
console.log('shoot',JSON.stringify(shots));await page.waitForTimeout(150);await page.screenshot({path:`${out}-1.png`});await page.waitForTimeout(500);await page.screenshot({path:`${out}-2.png`});await page.waitForTimeout(2500);await page.screenshot({path:`${out}-3.png`});
const r1=await page.evaluate(()=>{const H=__halcyon,G=H.G,s=window.__cs;const c=H.cellAt(s.cx,s.cz);const pcs=[];G.scene;let bad=0,asleep=0,n=0;
 const L=window.__dbg||null;return {crateFlag:c.crate,los:H.hasLOS(s.pos.x-4,1,s.pos.z,s.pos.x+4,1,s.pos.z)};});
console.log('after',JSON.stringify(r1));
console.log('errors',JSON.stringify(errs));await b.close();})();
