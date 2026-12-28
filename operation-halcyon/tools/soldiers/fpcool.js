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
 const ev=(f,a)=>page.evaluate(f,a);
 const freeze=async(tag,setup,wait)=>{await ev(setup);await page.waitForTimeout(wait);await page.screenshot({path:`${out}-${w}-${tag}.png`});};
 // inspect: start it and freeze at fractions by holding inspectT
 for(const f of [.3,.6,.72]){ await ev(f=>{const p=__halcyon.G.player;window.__hold&&clearInterval(window.__hold);window.__hold=setInterval(()=>{p.inspectT=3.2*(1-f);},8);},f); await page.waitForTimeout(800); await page.screenshot({path:`${out}-${w}-insp${Math.round(f*100)}.png`}); }
 await ev(()=>{clearInterval(window.__hold);__halcyon.G.player.inspectT=0;});await page.waitForTimeout(500);
 // rack mid-pull
 await ev(()=>{const p=__halcyon.G.player;window.__hold=setInterval(()=>{p.switchT=0;p.rackT=.55*.5;},8);});await page.waitForTimeout(600);await page.screenshot({path:`${out}-${w}-rack.png`});
 await ev(()=>{clearInterval(window.__hold);__halcyon.G.player.rackT=0;});await page.waitForTimeout(400);
 // fire: real shots
 await ev(()=>{const p=__halcyon.G.player;p.mag[p.weapon]=30;p.fireCD=0;__halcyon.playerFire();window.__hold=setInterval(()=>{p.flash=1;},4);});await page.waitForTimeout(40);await page.screenshot({path:`${out}-${w}-shot.png`});console.log(w,await ev(()=>{const H=__halcyon,p=H.G.player,vm=H.getVM(),ud=vm.userData,V=ud.muzzle.getWorldPosition(ud.muzzle.position.clone());const pr=V.clone().project(H.vCam);return JSON.stringify({flash:+p.flash.toFixed(3),mz:V.toArray().map(v=>+v.toFixed(3)),proj:pr.toArray().map(v=>+v.toFixed(2)),kids:ud.muzzle.children.map(c=>c.type+':'+c.visible+':'+c.scale.x.toFixed(3)),cam:H.vCam.position.toArray(),fov:H.vCam.fov});}));
 await page.waitForTimeout(90);await page.screenshot({path:`${out}-${w}-shot2.png`});await ev(()=>clearInterval(window.__hold));
}
console.log('errors',errs.slice(0,5));await b.close();})();
