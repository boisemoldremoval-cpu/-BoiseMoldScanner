const { chromium } = require('/opt/node-tools/node_modules/playwright'); const path=require('path'),fs=require('fs');
(async()=>{const html=fs.readFileSync(process.argv[2],'utf8'),out=process.argv[3],gfx=process.argv[4]||'enhanced',only=process.argv[5];
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const page=await b.newPage({viewport:{width:800,height:450}});const errs=[];page.on('pageerror',e=>errs.push(e.message));
const T=path.join(__dirname,'package');await page.route('**/*',r=>{const u=r.request().url();const ex=u.indexOf('/examples/js/');if(ex>=0)return r.fulfill({path:path.join(T,u.slice(ex))});if(u.includes('three.min.js'))return r.fulfill({path:path.join(T,'build/three.min.js')});
 if(u.startsWith('http://test/assets/')){const fp=path.join(__dirname,'..','halcyon',u.slice(12));return fs.existsSync(fp)?r.fulfill({path:fp}):r.fulfill({status:404,body:''});}
 if(u.startsWith('http://test/'))return r.fulfill({body:'<!doctype html><html><head><meta charset="utf-8"><style>[hidden]{display:none!important}</style></head><body>'+html+'</body></html>',contentType:'text/html'});return r.abort();});
await page.goto('http://test/');await page.evaluate(g=>{__halcyon.save.opts.gfx=g;__halcyon.save.opts.pixel=false;},gfx);await page.waitForTimeout(2500);
await page.evaluate(()=>__halcyon.startMission(0,0));await page.waitForTimeout(7000);
await page.evaluate(()=>{for(const s of ['#introCard','#engage'])document.querySelector(s).hidden=true;document.querySelector('#msgs').innerHTML='';const G=__halcyon.G;G.state='play';const p=G.player;
 p.pos.set(12*3+1.5,0,4*3+2.5);p.yaw=0;p.pitch=0;G.actors.forEach(a=>{a.group.visible=false});G.actors=[];['rattler','ks7','krait','grenade'].forEach(w=>{p.has[w]=true});p.ammo.grenade=3;});
const W=only?only.split(','):['fists','pk9','rattler','ks7','krait','grenade'];
for(const w of W){
 await page.evaluate(w=>{const H=__halcyon,p=H.G.player;H.switchWeapon(w);p.switchT=0;p.weaponNameT=0;p.aim=false;p.vm3=null;},w);await page.waitForTimeout(1200);
 const ev=f=>page.evaluate(f);
 await ev(()=>{window.__fakeSpeed=0;});await page.waitForTimeout(900);await page.screenshot({path:`${out}-${w}-still.png`});
 await ev(()=>{window.__fakeSpeed=4.5;});await page.waitForTimeout(1300);await page.screenshot({path:`${out}-${w}-walkA.png`});
 await page.waitForTimeout(170);await page.screenshot({path:`${out}-${w}-walkB.png`});
 await page.waitForTimeout(600);await ev(()=>{window.__fakeSpeed=0;});await page.waitForTimeout(110);await page.screenshot({path:`${out}-${w}-stop.png`});
 await ev(()=>{window.__fakeSpeed=null;});
}
console.log('errors',errs.slice(0,5));await b.close();})();
