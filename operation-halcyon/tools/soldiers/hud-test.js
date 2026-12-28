// node hud.js <html> <outprefix>  : stages the modern HUD states and screenshots them
const { chromium } = require('/opt/node-tools/node_modules/playwright'); const path=require('path'),fs=require('fs');
(async()=>{const html=fs.readFileSync(process.argv[2],'utf8'),out=process.argv[3];
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const page=await b.newPage({viewport:{width:960,height:540}});const errs=[];page.on('pageerror',e=>errs.push(e.message));
const T=path.join(__dirname,'package');await page.route('**/*',r=>{const u=r.request().url();const ex=u.indexOf('/examples/js/');if(ex>=0)return r.fulfill({path:path.join(T,u.slice(ex))});if(u.includes('three.min.js'))return r.fulfill({path:path.join(T,'build/three.min.js')});
 if(u.startsWith('http://test/assets/')){const fp=path.join(__dirname,'..','halcyon',u.slice(12));return fs.existsSync(fp)?r.fulfill({path:fp}):r.fulfill({status:404,body:''});}
 if(u.startsWith('http://test/'))return r.fulfill({body:'<!doctype html><html><head><meta charset="utf-8"><style>[hidden]{display:none!important}</style></head><body>'+html+'</body></html>',contentType:'text/html'});return r.abort();});
await page.goto('http://test/');await page.evaluate(()=>{__halcyon.save.opts.gfx='enhanced';});await page.waitForTimeout(2500);
await page.evaluate(()=>__halcyon.startMission(0,0));await page.waitForTimeout(7000);
await page.evaluate(()=>{for(const s of ['#introCard','#engage'])document.querySelector(s).hidden=true;document.querySelector('#msgs').innerHTML='';const H=__halcyon,G=H.G;G.state='play';const p=G.player;p.has.ks7=true;H.switchWeapon('ks7');p.switchT=0;p.weaponNameT=0;});
await page.waitForTimeout(1500);
const st=[['moving',`p.speedNow=5;p.bloom=.6;`],['lowammo',`p.mag.ks7=4;p.hitT=.15;`],['kill',`p.mag.ks7=0;p.killT=.4;p.hitT=.15;p.hitHead=true;`],
 ['grenade',`p.mag.ks7=20;const m=G.grenades[0]||(()=>{const g={m:new THREE.Object3D(),v:new THREE.Vector3(),fuse:99,src:'x'};G.grenades.push(g);return g;})();m.m.position.set(p.pos.x+2,.2,p.pos.z+2);m.fuse=99;m.v.set(0,0,0);
  const a=G.actors.find(a=>a.hostile&&!a.dead); if(a) a.firedT=0; H.damagePlayer(.15,{x:p.pos.x-5,z:p.pos.z+3});`]];
for(const [n,js] of st){ await page.evaluate(js=>{const H=__halcyon,G=H.G,p=G.player;window.__hold&&clearInterval(window.__hold);window.__hold=setInterval(()=>{new Function('H','G','p','THREE',js)(H,G,p,window.THREE);},30);},js);
 await page.waitForTimeout(700); await page.screenshot({path:`${out}-${n}.png`}); }
console.log('errors',errs.slice(0,5));await b.close();})();
