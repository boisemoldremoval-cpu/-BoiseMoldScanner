const { chromium } = require('/opt/node-tools/node_modules/playwright'); const path=require('path'),fs=require('fs');
(async()=>{const html=fs.readFileSync(process.argv[2],'utf8'),out=process.argv[3],gfx=process.argv[4]||'enhanced',only=process.argv[5];
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const page=await b.newPage({viewport:{width:960,height:540}});const errs=[];page.on('pageerror',e=>errs.push(e.message));
const T=path.join(__dirname,'package');await page.route('**/*',r=>{const u=r.request().url();const ex=u.indexOf('/examples/js/');if(ex>=0)return r.fulfill({path:path.join(T,u.slice(ex))});if(u.includes('three.min.js'))return r.fulfill({path:path.join(T,'build/three.min.js')});
 if(u.startsWith('http://test/assets/')){const fp=path.join(__dirname,'..','halcyon',u.slice(12));return fs.existsSync(fp)?r.fulfill({path:fp}):r.fulfill({status:404,body:''});}
 if(u.startsWith('http://test/'))return r.fulfill({body:'<!doctype html><html><head><meta charset="utf-8"><style>[hidden]{display:none!important}</style></head><body>'+html+'</body></html>',contentType:'text/html'});return r.abort();});
await page.goto('http://test/');await page.evaluate(g=>{__halcyon.save.opts.gfx=g;__halcyon.save.opts.pixel=false;},gfx);await page.waitForTimeout(2500);
await page.evaluate(()=>__halcyon.startMission(0,0));await page.waitForTimeout(7000);
const W=process.argv[5]||'ks7';
await page.evaluate(w=>{for(const s of ['#introCard','#engage'])document.querySelector(s).hidden=true;const H=__halcyon,G=H.G;G.state='play';G.intro=99;G.actors.forEach(a=>{a.group.visible=false;a.dead=true;});const p=G.player;p.health=1e9;p.has[w]=true;p.mag[w]=3;p.ammo.rifle=90;p.ammo['9mm']=90;p.ammo.magnum=30;H.switchWeapon(w);},W);
await page.waitForTimeout(2500);
console.log(await page.evaluate(()=>{const vm=__halcyon.getVM();const L=[];vm.traverse(o=>{if(o.isMesh){const ms=Array.isArray(o.material)?o.material:[o.material];ms.forEach(m=>{L.push((o.type)+':'+m.type+':'+(m.color?m.color.getHexString():'-')+':'+(m.map?'map':''));if(m.color&&m.color.getHex()!==0x2f2c28)m.color.setHex(0xff0000);});}});return L.filter((v,i,a)=>a.indexOf(v)===i).join(' | ');}));await page.screenshot({path:out+'-tint.png'});
const R=await page.evaluate(()=>{__halcyon.startReload();return __halcyon.G.player.reload;});console.log('reload dur',R);
const t0=Date.now();for(const [k,f] of [['r1',.2],['r2',.5],['r3',.8]]){await page.waitForFunction(([f])=>{const p=__halcyon.G.player;return !(p.reload>0)||p.reload<=p.reloadDur*(1-f);},[f],{timeout:20000}).catch(()=>{});await page.screenshot({path:`${out}-${W}-${k}.png`});}
await page.waitForFunction(()=>!(__halcyon.G.player.reload>0),null,{timeout:20000}).catch(()=>{});
const other=W==='ks7'?'pk9':'ks7';await page.evaluate(o=>{const p=__halcyon.G.player;p.has[o]=true;p.mag[o]=10;__halcyon.switchWeapon(o);},other);await page.waitForTimeout(120);await page.screenshot({path:`${out}-${W}-sw.png`});
console.log('errors',JSON.stringify(errs));await b.close();})();
