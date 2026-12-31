const { chromium } = require('/opt/node-tools/node_modules/playwright'); const path=require('path'),fs=require('fs');
(async()=>{const html=fs.readFileSync(process.argv[2],'utf8'),out=process.argv[3],gfx=process.argv[4]||'enhanced',only=process.argv[5];
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const page=await b.newPage({viewport:{width:960,height:540}});const errs=[];page.on('pageerror',e=>errs.push(e.message));
const T=path.join(__dirname,'package');await page.route('**/*',r=>{const u=r.request().url();const ex=u.indexOf('/examples/js/');if(ex>=0)return r.fulfill({path:path.join(T,u.slice(ex))});if(u.includes('three.min.js'))return r.fulfill({path:path.join(T,'build/three.min.js')});
 if(u.startsWith('http://test/assets/')){const fp=path.join(__dirname,'..','halcyon',u.slice(12));return fs.existsSync(fp)?r.fulfill({path:fp}):r.fulfill({status:404,body:''});}
 if(u.startsWith('http://test/'))return r.fulfill({body:'<!doctype html><html><head><meta charset="utf-8"><style>[hidden]{display:none!important}</style></head><body>'+html+'</body></html>',contentType:'text/html'});return r.abort();});
await page.goto('http://test/');await page.evaluate(g=>{__halcyon.save.opts.gfx=g;__halcyon.save.opts.pixel=false;},gfx);await page.waitForTimeout(2500);
await page.evaluate(()=>{localStorage.setItem('op-halcyon-v1',JSON.stringify({opts:{gfx:'enhanced'}}));});await page.reload();await page.waitForTimeout(12000);
for(const mi of [0,1,2]){await page.evaluate(m=>{__halcyon.startMission(m,0);},mi);await page.waitForTimeout(7000);
const lo=await page.evaluate(()=>{const H=__halcyon;if(!H.ART.src)return 'n/a';return Object.values(H.ART.src).filter(s=>s.includes('/lo/')).length+'/'+Object.keys(H.ART.src).length;});
await page.evaluate(()=>{const G=__halcyon.G;G.intro=99;for(const s of ['#introCard','#engage'])document.querySelector(s).hidden=true;const a=G.actors.find(a=>a.hostile&&!a.dead);if(a){G.player.pos.set(a.pos.x+3.2,0,a.pos.z);G.player.yaw=Math.atan2(-(a.pos.x-G.player.pos.x),-(a.pos.z-G.player.pos.z));G.player.pitch=-.05;a.state='idle';}});await page.waitForTimeout(1500);await page.screenshot({path:`${out}-m${mi}.png`});console.log('m',mi,'lo',lo);}
console.log('errors',JSON.stringify(errs));await b.close();})();
