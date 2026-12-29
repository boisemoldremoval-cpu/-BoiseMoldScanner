const { chromium } = require('/opt/node-tools/node_modules/playwright'); const path=require('path'),fs=require('fs');
(async()=>{const html=fs.readFileSync(process.argv[2],'utf8'),out=process.argv[3],gfx=process.argv[4]||'enhanced',only=process.argv[5];
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const page=await b.newPage({viewport:{width:1280,height:720}});const errs=[];page.on('pageerror',e=>errs.push(e.message));
const T=path.join(__dirname,'package');await page.route('**/*',r=>{const u=r.request().url();const ex=u.indexOf('/examples/js/');if(ex>=0)return r.fulfill({path:path.join(T,u.slice(ex))});if(u.includes('three.min.js'))return r.fulfill({path:path.join(T,'build/three.min.js')});
 if(u.startsWith('http://test/assets/')){const fp=path.join(__dirname,'..','halcyon',u.slice(12));return fs.existsSync(fp)?r.fulfill({path:fp}):r.fulfill({status:404,body:''});}
 if(u.startsWith('http://test/'))return r.fulfill({body:'<!doctype html><html><head><meta charset="utf-8"><style>[hidden]{display:none!important}</style></head><body>'+html+'</body></html>',contentType:'text/html'});return r.abort();});
await page.goto('http://test/');await page.evaluate(g=>{__halcyon.save.opts.gfx=g;__halcyon.save.opts.pixel=false;},gfx);await page.waitForTimeout(2500);
await page.evaluate(()=>__halcyon.startMission(0,0));await page.waitForTimeout(7000);
await page.evaluate(()=>__halcyon.startMission(0,0));await page.waitForTimeout(7000);
await page.evaluate(()=>{for(const s of ['#introCard','#engage'])document.querySelector(s).hidden=true;const H=__halcyon,G=H.G;G.state='play';G.actors.forEach(a=>{a.group.visible=false});G.actors=[];const p=G.player;
 p.pos.set(17*3+2.2,0,2*3+1.5);p.yaw=Math.PI/2;p.pitch=-.05;p.pitch=0;
 window.__C=[[11,1],[11,3],[12,2]].map(([x,z])=>{const a=H.spawnActor('guard',x*3+1.5,z*3+1.5,{alert:true,gun:'rattler'});a.lastKnown.copy(p.pos);return a;});});
const log=[];
for(let i=0;i<26;i++){await page.evaluate(()=>{const p=__halcyon.G.player;p.health=1;p.dead=false;});await page.waitForTimeout(700);
 const r=await page.evaluate(()=>window.__C.map(a=>(+(a.coverCD||0)).toFixed(1)+':'+(a.cover?a.cover.phase[0]+(a.crouching?'c':'')+(a.cover.pt.low?'L':'W'):(a.dead?'X':'-'))).join(' '));log.push(r);
 if(i>=12&&i%2===0)await page.screenshot({path:`${out}-${i}.png`});}
console.log(log.join(' | '));console.log(await page.evaluate(()=>{const H=__halcyon;return JSON.stringify(window.__C.map(a=>({uc:a.useCover,cd:+(a.coverCD||0).toFixed(2),st:a.state,sees:a.sees,lost:+(a.lostT||0).toFixed(1),pick:!!H.pickCover(a),n:H.coverPoints().length})));}));
console.log(await page.evaluate(()=>JSON.stringify(window.__C.map(a=>[+a.pos.x.toFixed(1),+a.pos.z.toFixed(1),+(a.crouchK||0).toFixed(2)]))));
console.log('errors',errs.slice(0,5));await b.close();})();
