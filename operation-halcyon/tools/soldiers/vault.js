const { chromium } = require('/opt/node-tools/node_modules/playwright'); const path=require('path'),fs=require('fs');
(async()=>{const html=fs.readFileSync(process.argv[2],'utf8'),out=process.argv[3],gfx=process.argv[4]||'enhanced',only=process.argv[5];
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const page=await b.newPage({viewport:{width:800,height:450}});const errs=[];page.on('pageerror',e=>errs.push(e.message));
const T=path.join(__dirname,'package');await page.route('**/*',r=>{const u=r.request().url();const ex=u.indexOf('/examples/js/');if(ex>=0)return r.fulfill({path:path.join(T,u.slice(ex))});if(u.includes('three.min.js'))return r.fulfill({path:path.join(T,'build/three.min.js')});
 if(u.startsWith('http://test/assets/')){const fp=path.join(__dirname,'..','halcyon',u.slice(12));return fs.existsSync(fp)?r.fulfill({path:fp}):r.fulfill({status:404,body:''});}
 if(u.startsWith('http://test/'))return r.fulfill({body:'<!doctype html><html><head><meta charset="utf-8"><style>[hidden]{display:none!important}</style></head><body>'+html+'</body></html>',contentType:'text/html'});return r.abort();});
await page.goto('http://test/');await page.evaluate(g=>{__halcyon.save.opts.gfx=g;__halcyon.save.opts.pixel=false;},gfx);await page.waitForTimeout(2500);
const res=[];for(const mi of [0,1,2]){
await page.evaluate(m=>{__halcyon.startMission(m,0);},mi);await page.waitForTimeout(5000);
await page.evaluate(()=>{const G=__halcyon.G;G.intro=99;for(const s of ['#introCard','#engage'])document.querySelector(s).hidden=true;G.actors.forEach(a=>{a.hostile=false;});});
const setup=await page.evaluate(()=>{const H=__halcyon,G=H.G,p=G.player;const W=G.W;
 for(let z=1;z<G.Hh-1;z++)for(let x=2;x<W-2;x++){const c=H.cellAt(x,z);if(!c||!c.crate||c.solidObj)continue;const a=H.cellAt(x-1,z),b=H.cellAt(x+1,z);const ok=q=>q&&!q.wall&&!q.crate&&!q.solidObj&&!q.furn&&!q.door;if(ok(a)&&ok(b)){p.pos.set((x-1)*3+1.5+.8,0,z*3+1.5);p.yaw=-Math.PI/2;p.pitch=-.1;window.__vc=[x,z];return {crate:[x,z],start:[p.pos.x,p.pos.z]};}}
 return null;});
if(!setup){res.push([mi,'no crate']);continue;}
await page.waitForTimeout(600);await page.screenshot({path:`${out}-m${mi}-a.png`});
await page.evaluate(()=>__halcyon.useAction());await page.waitForTimeout(280);await page.screenshot({path:`${out}-m${mi}-b.png`});
await page.waitForTimeout(900);await page.screenshot({path:`${out}-m${mi}-c.png`});
const r1=await page.evaluate(()=>{const H=__halcyon,p=H.G.player;const cx=Math.floor(p.pos.x/3),cz=Math.floor(p.pos.z/3);return {end:[+p.pos.x.toFixed(2),+p.pos.z.toFixed(2)],cell:[cx,cz],crateCell:window.__vc,vault:!!p.vault};});
// auto vault: sprint back the other way
await page.evaluate(()=>{const p=__halcyon.G.player;p.yaw=Math.PI/2;});
await page.keyboard.down('ShiftLeft');await page.keyboard.down('KeyW');await page.waitForTimeout(1600);await page.keyboard.up('KeyW');await page.keyboard.up('ShiftLeft');await page.waitForTimeout(500);
const r2=await page.evaluate(()=>{const p=__halcyon.G.player;return {cell:[Math.floor(p.pos.x/3),Math.floor(p.pos.z/3)]};});
res.push([mi,JSON.stringify({setup,r1,r2})]);console.log(mi,JSON.stringify({setup,r1,r2}));}
console.log(JSON.stringify(res));console.log('errors',JSON.stringify(errs));await b.close();})();
