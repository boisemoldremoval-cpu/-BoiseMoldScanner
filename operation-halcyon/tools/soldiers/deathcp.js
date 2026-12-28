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
const ev=f=>page.evaluate(f);
console.log('cp0',await ev(()=>JSON.stringify(!!__halcyon.G.cp)));
await ev(()=>{const H=__halcyon,p=H.G.player;H.G.cp=null;H.G.state='play';});
await ev(()=>{const H=__halcyon,p=H.G.player;p.pos.x+=1;})
await ev(()=>{const H=__halcyon;H.G.cpT=0;});
// checkpoint by hand, walk away, die
await ev(()=>{const H=__halcyon,p=H.G.player;window.__cpPos=p.pos.toArray();});
console.log(await ev(()=>{const H=__halcyon,p=H.G.player;try{H.saveCheckpoint&&H.saveCheckpoint(true);}catch(e){return 'e '+e.message}return 'ok '+!!H.G.cp;}));
await page.waitForTimeout(600);await page.screenshot({path:`${out}-cp.png`});
await ev(()=>{const p=__halcyon.G.player;p.pos.x+=3;p.health=.2;__halcyon.damagePlayer(5,new p.pos.constructor(0,0,1));});
await page.waitForTimeout(900);await page.screenshot({path:`${out}-dying.png`});
for(let i=0;i<40&&await ev(()=>__halcyon.G.state)!=='dead';i++)await page.waitForTimeout(300);await page.waitForTimeout(500);await page.screenshot({path:`${out}-card.png`});
console.log('state',await ev(()=>__halcyon.G.state+' card '+!document.querySelector('#deathCard').hidden));
await page.keyboard.press('KeyR');await page.waitForTimeout(1200);await page.screenshot({path:`${out}-back.png`});
console.log('after',await ev(()=>{const p=__halcyon.G.player;return JSON.stringify({st:__halcyon.G.state,dead:p.dead,h:p.health,pos:p.pos.toArray().map(v=>+v.toFixed(2)),cp:window.__cpPos,w:p.weapon,card:!document.querySelector('#deathCard').hidden});}));
console.log('errors',errs.slice(0,5));await b.close();})();
