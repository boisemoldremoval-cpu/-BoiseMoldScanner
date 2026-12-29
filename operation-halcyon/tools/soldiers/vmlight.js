const { chromium } = require('/opt/node-tools/node_modules/playwright'); const path=require('path'),fs=require('fs');
(async()=>{const html=fs.readFileSync(process.argv[2],'utf8'),out=process.argv[3],gfx=process.argv[4]||'enhanced',only=process.argv[5];
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const page=await b.newPage({viewport:{width:960,height:540}});const errs=[];page.on('pageerror',e=>errs.push(e.message));
const T=path.join(__dirname,'package');await page.route('**/*',r=>{const u=r.request().url();const ex=u.indexOf('/examples/js/');if(ex>=0)return r.fulfill({path:path.join(T,u.slice(ex))});if(u.includes('three.min.js'))return r.fulfill({path:path.join(T,'build/three.min.js')});
 if(u.startsWith('http://test/assets/')){const fp=path.join(__dirname,'..','halcyon',u.slice(12));return fs.existsSync(fp)?r.fulfill({path:fp}):r.fulfill({status:404,body:''});}
 if(u.startsWith('http://test/'))return r.fulfill({body:'<!doctype html><html><head><meta charset="utf-8"><style>[hidden]{display:none!important}</style></head><body>'+html+'</body></html>',contentType:'text/html'});return r.abort();});
await page.goto('http://test/');await page.evaluate(g=>{__halcyon.save.opts.gfx=g;__halcyon.save.opts.pixel=false;},gfx);await page.waitForTimeout(2500);
const mi=+process.argv[5];
await page.evaluate(m=>{__halcyon.startMission(m,0);},mi);await page.waitForTimeout(5000);
await page.evaluate(()=>{const G=__halcyon.G;G.intro=99;for(const s of ['#introCard','#engage'])document.querySelector(s).hidden=true;G.actors.forEach(a=>{a.dead=true;if(a.mesh)a.mesh.visible=false;});});
const spots=await page.evaluate(()=>{const H=__halcyon,G=H.G;const L=G.lamps.filter(l=>!l.red);let far=null,fd=0,near=null,nd=99;for(let z=0;z<G.Hh;z++)for(let x=0;x<G.W;x++){const c=G.grid[z*G.W+x];if(c.wall||c.crate||c.furn||c.door||c.solidObj)continue;const wx=x*3+1.5,wz=z*3+1.5;const md=Math.min(...L.map(q=>Math.hypot(q.x-wx,q.z-wz)));if(md>fd){fd=md;far=[wx,wz];}if(md<nd){nd=md;near=[wx,wz];}}return [near,far];});
let i=0;for(const s of spots){await page.evaluate(s=>{const p=__halcyon.G.player;p.pos.set(s[0],0,s[1]);p.pitch=-.1;},s);await page.waitForTimeout(3500);await page.screenshot({path:`${out}-${i++}.png`});console.log('k',await page.evaluate(()=>__halcyon.VML.k.toFixed(2)));}
console.log('errors',JSON.stringify(errs));await b.close();})();
