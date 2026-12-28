const { chromium } = require('/opt/node-tools/node_modules/playwright'); const path=require('path'),fs=require('fs');
(async()=>{const html=fs.readFileSync(process.argv[2],'utf8'),out=process.argv[3],gfx=process.argv[4]||'enhanced',only=process.argv[5];
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const page=await b.newPage({viewport:{width:800,height:450}});const errs=[];page.on('pageerror',e=>errs.push(e.message));
const T=path.join(__dirname,'package');await page.route('**/*',r=>{const u=r.request().url();const ex=u.indexOf('/examples/js/');if(ex>=0)return r.fulfill({path:path.join(T,u.slice(ex))});if(u.includes('three.min.js'))return r.fulfill({path:path.join(T,'build/three.min.js')});
 if(u.startsWith('http://test/assets/')){const fp=path.join(__dirname,'..','halcyon',u.slice(12));return fs.existsSync(fp)?r.fulfill({path:fp}):r.fulfill({status:404,body:''});}
 if(u.startsWith('http://test/'))return r.fulfill({body:'<!doctype html><html><head><meta charset="utf-8"><style>[hidden]{display:none!important}</style></head><body>'+html+'</body></html>',contentType:'text/html'});return r.abort();});
await page.goto('http://test/');await page.evaluate(()=>{const H=__halcyon,R=H.renderer,o=R.render.bind(R);R.render=(sc,c)=>{if(window.__side){if(sc!==H.vScene){R.setClearColor(0x6a7480,1);R.clear();return;} c=window.__side[window.__sideI|0];} o(sc,c);};});await page.evaluate(g=>{__halcyon.save.opts.gfx=g;__halcyon.save.opts.pixel=false;},gfx);await page.waitForTimeout(2500);
await page.evaluate(()=>__halcyon.startMission(0,0));await page.waitForTimeout(7000);
await page.evaluate(()=>{for(const s of ['#introCard','#engage'])document.querySelector(s).hidden=true;document.querySelector('#msgs').innerHTML='';const G=__halcyon.G;G.state='play';const p=G.player;
 p.pos.set(12*3+1.5,0,4*3+2.5);p.yaw=0;p.pitch=0;G.actors.forEach(a=>{a.group.visible=false});G.actors=[];['rattler','ks7','krait','grenade'].forEach(w=>{p.has[w]=true});p.ammo.grenade=3;});
await page.evaluate(()=>{const mk=(p,t,f)=>{const c=new THREE.PerspectiveCamera(f,16/9,.01,10);c.position.set(...p);c.lookAt(...t);c.updateMatrixWorld();return c;};window.__side=[mk([1.1,-.12,-.28],[0,-.18,-.25],38),mk([0,.9,-.25],[0,-.15,-.26],42),mk([0,0,0],[0,-.15,-1],100)];window.__sideV=[mk([1.1,-.12,-.28],[0,-.18,-.25],38),mk([0,.9,-.25],[0,-.15,-.26],42),mk([0,0,0],[0,-.15,-1],100)];window.__side[1].up.set(0,0,-1);window.__side[1].lookAt(0,-.15,-.26);});
const W=only?only.split(','):['fists','pk9','rattler','ks7','krait','grenade'];
for(const w of W){
 await page.evaluate(w=>{const H=__halcyon,p=H.G.player;H.switchWeapon(w);p.switchT=0;p.weaponNameT=0;p.aim=false;p.vm3=null;},w);await page.waitForTimeout(1200);
 const shots=[['hip',{}]];
 if(!['fists','grenade'].includes(w)) shots.push(['aim',{aim:true}],['rl25',{reload:.25}],['rl55',{reload:.55}],['rl85',{reload:.86}],['fire',{fire:1}]);
 else shots.push(['act',{punch:.5}]);
 for(const [tag,o] of shots){
  await page.evaluate(([o,w])=>{const p=__halcyon.G.player;p.aim=!!o.aim;p.reload=0;p.punchT=0;p.mag[w]=30;
   window.__hold&&clearInterval(window.__hold);
   window.__hold=setInterval(()=>{ if(o.reload!=null){p.reloadDur=1.4;p.reload=p.reloadDur*(1-o.reload);} if(o.punch!=null){p.punchT=(w==='grenade'?.35:.25)*(1-o.punch);} if(o.fire){p.kick=1;p.flash=.05;if(p.vm3){p.vm3.kick=0;}} },8);},[o,w]);
  await page.waitForTimeout(o.fire?60:900);for(const vi of [0,1,2]){await page.evaluate(v=>{window.__sideI=v;},vi);await page.waitForTimeout(150);await page.screenshot({path:`${out}-${w}-${tag}-v${vi}.png`});}
  await page.evaluate(()=>{clearInterval(window.__hold);const p=__halcyon.G.player;p.reload=0;p.punchT=0;p.aim=false;});await page.waitForTimeout(500);}
}
console.log('errors',errs.slice(0,5));await b.close();})();
