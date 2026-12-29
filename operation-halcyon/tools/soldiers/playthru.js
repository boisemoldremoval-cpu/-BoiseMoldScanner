const { chromium } = require('/opt/node-tools/node_modules/playwright'); const path=require('path'),fs=require('fs');
(async()=>{const html=fs.readFileSync(process.argv[2],'utf8'),out=process.argv[3],gfx=process.argv[4]||'enhanced',only=process.argv[5];
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const page=await b.newPage({viewport:{width:960,height:540}});const errs=[];page.on('crash',()=>console.log('PAGE CRASH event'));page.on('console',m=>{const t=m.text();if(/context|webgl|memory|findPath/i.test(t))console.log('CONSOLE',t.slice(0,200));});page.on('pageerror',e=>errs.push(e.message));
const T=path.join(__dirname,'package');await page.route('**/*',r=>{const u=r.request().url();const ex=u.indexOf('/examples/js/');if(ex>=0)return r.fulfill({path:path.join(T,u.slice(ex))});if(u.includes('three.min.js'))return r.fulfill({path:path.join(T,'build/three.min.js')});
 if(u.startsWith('http://test/assets/')){const fp=path.join(__dirname,'..','halcyon',u.slice(12));return fs.existsSync(fp)?r.fulfill({path:fp}):r.fulfill({status:404,body:''});}
 if(u.startsWith('http://test/'))return r.fulfill({body:'<!doctype html><html><head><meta charset="utf-8"><style>[hidden]{display:none!important}</style></head><body>'+html+'</body></html>',contentType:'text/html'});return r.abort();});
await page.goto('http://test/');await page.evaluate(g=>{__halcyon.save.opts.gfx=g;__halcyon.save.opts.pixel=false;},gfx);await page.waitForTimeout(2500);
const mi=+process.argv[5],df=+(process.argv[6]||0);const shotsAt=[];
await page.evaluate(m=>{__halcyon.save.opts.barks=false;__halcyon.startMission(m[0],m[1]);},[mi,df]);await page.waitForTimeout(5000);
await page.evaluate(()=>{const G=__halcyon.G;G.intro=99;for(const s of ['#introCard','#engage'])document.querySelector(s).hidden=true;});await page.waitForTimeout(1500);
if(process.env.STEALTH)await page.evaluate(()=>{window.__botStealth=1;});if(process.env.HONEST)await page.evaluate(()=>{window.__botHonest=1;});await page.addScriptTag({content:fs.readFileSync(path.join(__dirname,'playthru_bot.js'),'utf8')});
let last='',n=0,shots=0,objPrev='';const t0=Date.now();const states={};setInterval(async()=>{try{const m=await page.evaluate(()=>{const G=__halcyon.G;return [performance.memory?Math.round(performance.memory.usedJSHeapSize/1e6):0,G.parts.length,G.fx.length,G.decals.length,__halcyon.renderer?__halcyon.renderer.info.memory.geometries:0,__halcyon.renderer?__halcyon.renderer.info.memory.textures:0].join(" ")});console.log("   mem",m);}catch(e){}},4000);
while(Date.now()-t0<(+process.env.WALL||540000)){const r=await page.evaluate(()=>{const s=__bot.step(.12);const G=__halcyon.G;const bad=G.actors.filter(a=>!isFinite(a.pos.x+a.pos.z)).map(a=>a.kind+':'+(a.name||''));if(!isFinite(G.player.pos.x+G.player.pos.z))bad.push('PLAYER');if(bad.length&&!window.__badlog){window.__badlog=1;console.log('CONSOLE NaN '+bad.join(','));}const lg=__bot.log;return {g:lg.length?lg[lg.length-1].join(' '):'',s,state:G.state,objs:G.objs?G.objs.map(o=>o.letter+':'+o.status).join(' '):'',t:+G.time.toFixed(1),hp:+G.player.health.toFixed(2)};});
 states[r.s]=(states[r.s]||0)+1; if(r.g!==globalThis.__lg){globalThis.__lg=r.g;console.log('  ',r.g);}
 if(r.objs!==objPrev){console.log(r.t,'OBJ',r.objs);objPrev=r.objs;await page.screenshot({path:`${out}-m${mi}d${df}-obj${n++}.png`});}
 if(r.state!=='play'){console.log('state',r.state,'at',r.t);break;}
 if(r.s.startsWith('nopath')&&r.s!==last){console.log(r.t,'NOPATH',r.s);}
 if(r.s!==last&&/shoot|at-/.test(r.s)&&shots<12){await page.screenshot({path:`${out}-m${mi}d${df}-ev${shots++}.png`});}
 last=r.s;await page.waitForTimeout(60);}
await page.waitForTimeout(2500);await page.screenshot({path:`${out}-m${mi}d${df}-end.png`});
console.log('log',JSON.stringify(await page.evaluate(()=>__bot.log)));console.log('steps',JSON.stringify(states));console.log('honest',await page.evaluate(()=>JSON.stringify({deaths:window.__botDeaths||0,gameDmg:+__halcyon.G.flags.damage.toFixed(2),dmg:+(window.__botDmg||0).toFixed(2),stats:__halcyon.G.stats})));
console.log('menu',await page.evaluate(()=>document.querySelector('#menu').innerText.slice(0,1200).replace(/\s+/g,' ')));
console.log('errors',JSON.stringify(errs));await b.close();})();
