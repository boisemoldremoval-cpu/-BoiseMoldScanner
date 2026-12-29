const { chromium } = require('/opt/node-tools/node_modules/playwright'); const path=require('path'),fs=require('fs');
(async()=>{const html=fs.readFileSync(process.argv[2],'utf8'),out=process.argv[3],gfx=process.argv[4]||'enhanced',only=process.argv[5];
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const page=await b.newPage({viewport:{width:1280,height:720}});const errs=[];page.on('pageerror',e=>errs.push(e.message));
const T=path.join(__dirname,'package');await page.route('**/*',r=>{const u=r.request().url();const ex=u.indexOf('/examples/js/');if(ex>=0)return r.fulfill({path:path.join(T,u.slice(ex))});if(u.includes('three.min.js'))return r.fulfill({path:path.join(T,'build/three.min.js')});
 if(u.startsWith('http://test/assets/')){const fp=path.join(__dirname,'..','halcyon',u.slice(12));return fs.existsSync(fp)?r.fulfill({path:fp}):r.fulfill({status:404,body:''});}
 if(u.startsWith('http://test/'))return r.fulfill({body:'<!doctype html><html><head><meta charset="utf-8"><style>[hidden]{display:none!important}</style></head><body>'+html+'</body></html>',contentType:'text/html'});return r.abort();});
await page.goto('http://test/');await page.evaluate(g=>{__halcyon.save.opts.gfx=g;__halcyon.save.opts.pixel=false;},gfx);await page.waitForTimeout(2500);
await page.evaluate(()=>__halcyon.startMission(0,0));await page.waitForTimeout(7000);
for(const mi of (process.argv[5]?[+process.argv[5]]:[0,1,2])){
 await page.evaluate(([w,sp])=>{window.__W=w;if(sp)window.__SP=JSON.parse(sp);},[process.argv[6]||'ks7',process.argv[7]||'']);await page.evaluate(m=>{__halcyon.startMission(m,0);},mi);await page.waitForTimeout(6000);
 await page.evaluate(()=>{const G=__halcyon.G;G.intro=99;});await page.waitForTimeout(1500);
 await page.evaluate(()=>{const H=__halcyon,G=H.G,p=G.player;const W=window.__W||'ks7';p.has[W]=true;p.mag[W]=30;p.ammo.rifle=90;p.ammo['9mm']=90;p.ammo.magnum=30;H.switchWeapon(W);p.health=1e9;});
 await page.waitForTimeout(1200);
 // a guard 5 m away, facing us, in the open
 const ok=await page.evaluate(()=>{const H=__halcyon,G=H.G,p=G.player;const a=G.actors.filter(a=>a.hostile&&!a.dead).sort((a,b)=>a.pos.distanceTo(p.pos)-b.pos.distanceTo(p.pos))[0];if(!a)return false;
  const dir=[[1,0],[-1,0],[0,1],[0,-1]];let best=null;for(const [dx,dz] of dir){const tx=a.pos.x+dx*5,tz=a.pos.z+dz*5;if(H.hasLOS(a.pos.x,1.6,a.pos.z,tx,1.6,tz)){best=[tx,tz];break;}}
  if(!best)return false;p.pos.x=best[0];p.pos.z=best[1];p.yaw=Math.atan2(-(a.pos.x-p.pos.x),-(a.pos.z-p.pos.z));p.pitch=-.04;window.__cg=a;return true;});
 await page.evaluate(()=>{const e=document.getElementById("engage");if(e)e.remove();});await page.waitForTimeout(2500);await page.screenshot({path:`${out}-m${mi}-a.png`});
 await page.evaluate(()=>{const p=__halcyon.G.player;p.yaw+=Math.PI*.75;});await page.keyboard.down('KeyW');await page.waitForTimeout(1400);await page.screenshot({path:`${out}-m${mi}-b.png`});await page.keyboard.down('ShiftLeft');await page.waitForTimeout(1600);await page.screenshot({path:`${out}-m${mi}-s.png`});console.log('sprintK',await page.evaluate(()=>__halcyon.G.player.sprintK));await page.keyboard.up('ShiftLeft');await page.keyboard.up('KeyW');
 // the player fires at him
 await page.evaluate(()=>{const H=__halcyon,a=window.__cg;if(a)H.hitActor(a,'body',.4,new THREE.Vector3(0,0,1),a.pos.clone().setY(1.3),'player');});
 await page.waitForTimeout(400);await page.screenshot({path:`${out}-m${mi}-c.png`});
 console.log('m',mi,ok);
}
console.log('errors',JSON.stringify(errs));await b.close();})();
