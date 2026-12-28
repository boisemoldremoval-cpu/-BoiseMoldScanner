// node dressview.js <html> <outprefix> [gfx] : 3 views per mission looking at set dressing
const { chromium } = require('/opt/node-tools/node_modules/playwright'); const path=require('path'),fs=require('fs');
(async()=>{const html=fs.readFileSync(process.argv[2],'utf8'),out=process.argv[3],gfx=process.argv[4]||'enhanced';
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const page=await b.newPage({viewport:{width:960,height:540}});const errs=[];page.on('pageerror',e=>errs.push(e.message));
const T=path.join(__dirname,'package');await page.route('**/*',r=>{const u=r.request().url();const ex=u.indexOf('/examples/js/');if(ex>=0)return r.fulfill({path:path.join(T,u.slice(ex))});if(u.includes('three.min.js'))return r.fulfill({path:path.join(T,'build/three.min.js')});
 if(u.startsWith('http://test/assets/')){const fp=path.join(__dirname,'..','halcyon',u.slice(12));return fs.existsSync(fp)?r.fulfill({path:fp}):r.fulfill({status:404,body:''});}
 if(u.startsWith('http://test/'))return r.fulfill({body:'<!doctype html><html><head><meta charset="utf-8"><style>[hidden]{display:none!important}</style></head><body>'+html+'</body></html>',contentType:'text/html'});return r.abort();});
await page.goto('http://test/');await page.evaluate(g=>{__halcyon.save.opts.gfx=g;__halcyon.save.opts.pixel=false;},gfx);await page.waitForTimeout(2500);
for(const mi of [0,1,2]){await page.evaluate(m=>__halcyon.startMission(m,0),mi);await page.waitForTimeout(7000);
 for(let v=0;v<3;v++){const ok=await page.evaluate(v=>{for(const s of ['#introCard','#engage'])document.querySelector(s).hidden=true;document.querySelector('#msgs').innerHTML='';const H=__halcyon,G=H.G;G.state='play';const p=G.player;p.weapon='ks7';p.has.ks7=true;H.switchWeapon('ks7');p.switchT=0;p.weaponNameT=0;
   const ps=G.shootables.filter(s=>s.kind==='prop'&&s.pos.y>.4);const t=ps[Math.floor(ps.length*(v*.31+.13))%ps.length];if(!t)return false;
   for(const r of [5,4,3.5]) for(let k=0;k<16;k++){const a=k/16*Math.PI*2,x=t.pos.x+Math.sin(a)*r,z=t.pos.z+Math.cos(a)*r;const c=G.grid[Math.floor(z/3)*G.W+Math.floor(x/3)];let clear=true;for(let q=.15;q<.9;q+=.05){const qx=x+(t.pos.x-x)*q,qz=z+(t.pos.z-z)*q,cc=G.grid[Math.floor(qz/3)*G.W+Math.floor(qx/3)];if(!cc||cc.wall||(cc.door&&cc.door.open<.9))clear=false;}if(clear&&c&&!c.wall&&!c.crate&&!c.solidObj&&!G.props.some(pp=>Math.hypot(pp.x-x,pp.z-z)<pp.r+.5)){p.pos.set(x,0,z);p.yaw=Math.atan2(x-t.pos.x,z-t.pos.z);p.pitch=-.18;return true;}}
   return false;},v);
  await page.waitForTimeout(1500);await page.screenshot({path:`${out}-m${mi}-${v}.png`});}}
console.log('errors',errs.slice(0,5));await b.close();})();
