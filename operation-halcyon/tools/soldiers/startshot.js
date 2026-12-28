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
for(const t of [100,600,1500]){await page.waitForTimeout(t);await page.screenshot({path:`${out}-${t}.png`});
console.log(t,await page.evaluate(()=>{const H=__halcyon,p=H.G.player,vm=H.getVM(),ud=vm.userData;return JSON.stringify({gt:+H.G.time.toFixed(2),fcd:+p.fireCD.toFixed(2),vm3:!!p.vm3,v3:!!ud.v3,same:vm===H.getVM(),w:p.weapon,sw:p.switchT,rack:p.rackT,insp:p.inspectT,vmpos:vm.position.toArray().map(v=>+v.toFixed(2)),rot:ud.gun.rotation.toArray().slice(0,3).map(v=>+(+v).toFixed(2)),vis:vm.visible,st:H.G.state,dead:p.dead,aimK:p.vm3&&p.vm3.aimK});}));}
console.log('errors',errs.slice(0,5));await b.close();})();
