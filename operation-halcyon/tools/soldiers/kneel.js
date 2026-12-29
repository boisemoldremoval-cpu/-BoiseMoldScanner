const { chromium } = require('/opt/node-tools/node_modules/playwright'); const path=require('path'),fs=require('fs');
(async()=>{const html=fs.readFileSync(process.argv[2],'utf8'),out=process.argv[3],gfx=process.argv[4]||'enhanced',only=process.argv[5];
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const page=await b.newPage({viewport:{width:1280,height:720}});const errs=[];page.on('pageerror',e=>errs.push(e.message));
const T=path.join(__dirname,'package');await page.route('**/*',r=>{const u=r.request().url();const ex=u.indexOf('/examples/js/');if(ex>=0)return r.fulfill({path:path.join(T,u.slice(ex))});if(u.includes('three.min.js'))return r.fulfill({path:path.join(T,'build/three.min.js')});
 if(u.startsWith('http://test/assets/')){const fp=path.join(__dirname,'..','halcyon',u.slice(12));return fs.existsSync(fp)?r.fulfill({path:fp}):r.fulfill({status:404,body:''});}
 if(u.startsWith('http://test/'))return r.fulfill({body:'<!doctype html><html><head><meta charset="utf-8"><style>[hidden]{display:none!important}</style></head><body>'+html+'</body></html>',contentType:'text/html'});return r.abort();});
await page.goto('http://test/');await page.evaluate(g=>{__halcyon.save.opts.gfx=g;__halcyon.save.opts.pixel=false;},gfx);await page.waitForTimeout(2500);
await page.evaluate(()=>__halcyon.startMission(0,0));await page.waitForTimeout(7000);
await page.evaluate(()=>{for(const s of ['#introCard','#engage'])document.querySelector(s).hidden=true;document.querySelector('#msgs').innerHTML='';const G=__halcyon.G;G.state='play';const p=G.player;
 p.pos.set(12*3+1.5,0,4*3+2.5);p.yaw=0;p.pitch=0;G.actors.forEach(a=>{a.group.visible=false});G.actors=[];['rattler','ks7','krait','grenade'].forEach(w=>{p.has[w]=true});p.ammo.grenade=3;});
await page.evaluate(()=>{const H=__halcyon,G=H.G,p=G.player;p.pos.set(12*3+1.5,0,4*3+2.5);p.yaw=0;p.pitch=-.12;
 window.__K=[0,1,2].map(i=>{const a=H.spawnActor(i===1?'trooper':'guard',p.pos.x-1.8+i*1.8,p.pos.z-3.6,{heading:Math.PI*(i===2?1:.5),gun:i===1?'ks7':'rattler'});a.state='idle';a.noAI=true;a.crouching=i<2;return a;});});
for(let i=0;i<10;i++){await page.evaluate(()=>window.__K.forEach((a,i)=>{a.crouching=i<2;}));await page.waitForTimeout(400);}
await page.screenshot({path:`${out}.png`});
console.log(await page.evaluate(()=>JSON.stringify(window.__K.map(a=>[+(a.crouchK||0).toFixed(2),a.pose]))));
console.log('errors',errs.slice(0,5));await b.close();})();
