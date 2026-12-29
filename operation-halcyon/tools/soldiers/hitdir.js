const { chromium } = require('/opt/node-tools/node_modules/playwright'); const path=require('path'),fs=require('fs');
(async()=>{const html=fs.readFileSync(process.argv[2],'utf8'),out=process.argv[3],gfx=process.argv[4]||'enhanced',only=process.argv[5];
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const page=await b.newPage({viewport:{width:1280,height:720}});const errs=[];page.on('pageerror',e=>errs.push(e.message));
const T=path.join(__dirname,'package');await page.route('**/*',r=>{const u=r.request().url();const ex=u.indexOf('/examples/js/');if(ex>=0)return r.fulfill({path:path.join(T,u.slice(ex))});if(u.includes('three.min.js'))return r.fulfill({path:path.join(T,'build/three.min.js')});
 if(u.startsWith('http://test/assets/')){const fp=path.join(__dirname,'..','halcyon',u.slice(12));return fs.existsSync(fp)?r.fulfill({path:fp}):r.fulfill({status:404,body:''});}
 if(u.startsWith('http://test/'))return r.fulfill({body:'<!doctype html><html><head><meta charset="utf-8"><style>[hidden]{display:none!important}</style></head><body>'+html+'</body></html>',contentType:'text/html'});return r.abort();});
await page.goto('http://test/');await page.evaluate(g=>{__halcyon.save.opts.gfx=g;__halcyon.save.opts.pixel=false;},gfx);await page.waitForTimeout(2500);
await page.evaluate(()=>__halcyon.startMission(0,0));await page.waitForTimeout(7000);
await page.evaluate(()=>{for(const s of ['#introCard','#engage'])document.querySelector(s).hidden=true;const H=__halcyon,G=H.G;G.state='play';G.intro=99;const p=G.player;p.has.ks7=true;p.mag.ks7=30;H.switchWeapon('ks7');});
await page.waitForTimeout(1500);
await page.evaluate(()=>{const H=__halcyon,G=H.G,p=G.player;G.actors.forEach(a=>a.group.visible=false);G.actors.forEach(a=>a.dead=true);const f={x:-Math.sin(p.yaw),z:-Math.cos(p.yaw)},r={x:-f.z,z:f.x};
 H.damagePlayer(.05,new THREE.Vector3(p.pos.x+r.x*8,0,p.pos.z+r.z*8));H.damagePlayer(.05,new THREE.Vector3(p.pos.x-f.x*8,0,p.pos.z-f.z*8));});
await page.waitForTimeout(250);await page.screenshot({path:out+'-a.png'});await page.waitForTimeout(900);await page.screenshot({path:out+'-b.png'});
console.log('errors',JSON.stringify(errs));await b.close();})();
