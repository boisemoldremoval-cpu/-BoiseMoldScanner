const { chromium } = require('/opt/node-tools/node_modules/playwright'); const path=require('path'),fs=require('fs');
(async()=>{const html=fs.readFileSync(process.argv[2],'utf8'),out=process.argv[3],gfx=process.argv[4]||'enhanced',only=process.argv[5];
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const page=await b.newPage({viewport:{width:800,height:450}});const errs=[];page.on('pageerror',e=>errs.push(e.message));
const T=path.join(__dirname,'package');await page.route('**/*',r=>{const u=r.request().url();const ex=u.indexOf('/examples/js/');if(ex>=0)return r.fulfill({path:path.join(T,u.slice(ex))});if(u.includes('three.min.js'))return r.fulfill({path:path.join(T,'build/three.min.js')});
 if(u.startsWith('http://test/assets/')){const fp=path.join(__dirname,'..','halcyon',u.slice(12));return fs.existsSync(fp)?r.fulfill({path:fp}):r.fulfill({status:404,body:''});}
 if(u.startsWith('http://test/'))return r.fulfill({body:'<!doctype html><html><head><meta charset="utf-8"><style>[hidden]{display:none!important}</style></head><body>'+html+'</body></html>',contentType:'text/html'});return r.abort();});
await page.goto('http://test/');await page.evaluate(g=>{__halcyon.save.opts.gfx=g;__halcyon.save.opts.pixel=false;},gfx);await page.waitForTimeout(2500);
const res=[];for(const mi of (process.env.MI||"0,1,2").split(",").map(Number)){
await page.evaluate(m=>{__halcyon.startMission(m,1);},mi);await page.waitForTimeout(5000);
await page.evaluate(()=>{const G=__halcyon.G;G.intro=99;for(const s of ['#introCard','#engage'])document.querySelector(s).hidden=true;});
const r=await page.evaluate(async()=>{const H=__halcyon,G=H.G,p=G.player;p.armor=0;p.health=1;
let best=null,bn=-1;for(let z=0;z<G.Hh;z++)for(let x=0;x<G.W;x++){const c=G.grid[z*G.W+x];if(!H.cellAt(x,z)||c.wall||c.crate||c.furn||c.door||c.solidObj)continue;const wx=x*3+1.5,wz=z*3+1.5;const n=G.actors.filter(a=>a.hostile&&!a.dead&&Math.hypot(a.pos.x-wx,a.pos.z-wz)<20&&H.hasLOS(wx,1.6,wz,a.pos.x,1.4,a.pos.z)).length;if(n>bn){bn=n;best=[wx,wz];}}
p.pos.set(best[0],0,best[1]);G.actors.forEach(a=>{if(a.hostile&&!a.dead)H.alertActor(a,p.pos);});const d0=G.flags.damage;
const ev=[];let lf=null,lp=null;const brg=a=>Math.atan2(a.pos.x-p.pos.x,a.pos.z-p.pos.z);
for(let i=0;i<400;i++){p.health=1;p.dead=false;await new Promise(r=>setTimeout(r,100));
 const S=G.squad||{};
 if(S.lastFlank&&S.lastFlank!==lf){lf=S.lastFlank;ev.push({t:+(i/10).toFixed(1),k:'flank',b0:+brg(lf.a).toFixed(2),a:lf.a});}
 if(S.lastPush&&S.lastPush!==lp){lp=S.lastPush;ev.push({t:+(i/10).toFixed(1),k:'push',d0:+Math.hypot(lp.a.pos.x-p.pos.x,lp.a.pos.z-p.pos.z).toFixed(1),a:lp.a});}
 for(const e of ev){if(e.k==='flank'&&i/10-e.t<=10){e.b1=+brg(e.a).toFixed(2);e.cover=!!e.a.cover;e.phase=e.a.cover&&e.a.cover.phase;e.dead=e.a.dead;}if(e.k==='push'&&i/10-e.t<=6){e.d1=+Math.hypot(e.a.pos.x-p.pos.x,e.a.pos.z-p.pos.z).toFixed(1);}}}
ev.forEach(e=>delete e.a);
const stuck=G.actors.filter(a=>a.hostile&&!a.dead&&!H.cellAt(Math.floor(a.pos.x/3),Math.floor(a.pos.z/3))).length;
return {inView:bn,dmg:+(G.flags.damage-d0).toFixed(2),ev,stuck};});
res.push([mi,JSON.stringify(r)]);console.log(mi,JSON.stringify(r));}
console.log(JSON.stringify(res));console.log('errors',JSON.stringify(errs));await b.close();})();
