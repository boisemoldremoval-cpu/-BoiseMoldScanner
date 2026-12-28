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
const W=only?only.split(','):['fists','pk9','rattler','ks7','krait','grenade'];
const CFG={ks7:{fin:'woodland',laser:true,grip:true,supp:true},rattler:{fin:'urban',laser:true,supp:true},pk9:{fin:'tan',laser:true},krait:{fin:'gold',laser:true}};
const FIN=process.env.FIN;
for(const w of W){
 await page.evaluate(([w,c,F])=>{const H=__halcyon,p=H.G.player;const A=H.save.opts.armory||(H.save.opts.armory={});A[w]=Object.assign({fin:'factory',laser:false,grip:false,supp:false},c);if(F)A[w].fin=F;H.applyArmory(w);H.rebuildVM(w);H.switchWeapon(w);p.switchT=0;p.rackT=0;p.weaponNameT=0;p.aim=false;p.vm3=null;},[w,CFG[w],FIN]);await page.waitForTimeout(1500);console.log(w,await page.evaluate(()=>{const H=__halcyon,p=H.G.player,ud=H.getVM().userData,L=H.getLaser();return JSON.stringify({bv:ud.laserBeam&&ud.laserBeam.visible,vis:H.getVM().visible,dot:L&&[L.visible,L.position.toArray().map(v=>+v.toFixed(2)),L.scale.x],sw:p.switchT,sk:p.sprintK,insp:p.inspectT,rl:p.reload,dead:p.dead});}));
 await page.screenshot({path:`${out}-${w}-hip.png`});
 await page.evaluate(()=>{__halcyon.G.player.aim=true;});await page.waitForTimeout(900);await page.screenshot({path:`${out}-${w}-aim.png`});
 await page.evaluate(()=>{const p=__halcyon.G.player;p.aim=false;window.__hold=setInterval(()=>{p.inspectT=3.2*(1-.3);},8);});await page.waitForTimeout(900);await page.screenshot({path:`${out}-${w}-insp.png`});
 await page.evaluate(()=>{clearInterval(window.__hold);__halcyon.G.player.inspectT=0;});await page.waitForTimeout(400);
}
console.log('errors',errs.slice(0,5));await b.close();})();
