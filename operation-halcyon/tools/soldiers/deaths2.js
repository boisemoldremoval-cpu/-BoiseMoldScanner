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
await page.evaluate(()=>{const H=__halcyon,G=H.G,p=G.player;p.pos.set(12*3+1.5,0,4*3+2.5);p.yaw=0;p.pitch=-.1;
 window.__D=[0,1,2,3,4].map(i=>{const a=H.spawnActor(i%2?'trooper':'guard',p.pos.x-3.6+i*1.8,p.pos.z-5,{heading:Math.PI*.95,gun:i%2?'ks7':'pistol'});a.state='idle';a.noAI=true;return a;});});
await page.waitForTimeout(2500);await page.screenshot({path:`${out}-a.png`});
await page.evaluate(()=>{const H=__halcyon,V=H.G.player.pos.constructor;window.__D.forEach((a,i)=>{const zone=['head','body','body','legs','body'][i];H.killActor(a,zone,new V(0,0,-1),'player');});});
for(const t of [250,600,1100,2500]){await page.waitForTimeout(t===250?250:t-[250,600,1100,2500][[250,600,1100,2500].indexOf(t)-1]);await page.screenshot({path:`${out}-${t}.png`});}
console.log(await page.evaluate(()=>JSON.stringify(window.__D.map(a=>[a.deathType,+a.deathT.toFixed(2),+a.group.position.y.toFixed(2)]))));
console.log('errors',errs.slice(0,5));await b.close();})();
