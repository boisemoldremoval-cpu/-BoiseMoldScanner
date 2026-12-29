const { chromium, devices } = require('/opt/node-tools/node_modules/playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const d=devices['iPhone 13'];const ctx=await b.newContext({...d,viewport:{width:664,height:390},screen:{width:844,height:390},deviceScaleFactor:1});const page=await ctx.newPage();
const errs=[];page.on('pageerror',e=>errs.push(e.message));await page.route(/^https?:/,r=>r.abort());
await page.goto('file://'+process.argv[2]);await page.waitForTimeout(2500);
const cdp=await ctx.newCDPSession(page);
const T=(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(([x,y,id])=>({x,y,id}))});
// 1) menu scroll by swipe
const before=await page.evaluate(()=>document.querySelector('#menu').scrollTop);
await T('touchStart',[[330,330,1]]);for(let i=1;i<=8;i++){await T('touchMove',[[330,330-i*30,1]]);await page.waitForTimeout(20);}await T('touchEnd',[]);await page.waitForTimeout(600);
const after=await page.evaluate(()=>document.querySelector('#menu').scrollTop);console.log('menu scroll',before,'->',after);
// 2) tap through menu buttons to reach a mission
const tapText=async re=>{const el=await page.evaluateHandle(re=>[...document.querySelectorAll('#menu button,#menu .mrow')].find(e=>new RegExp(re,'i').test(e.textContent)&&!e.disabled),re);const bx=el.asElement()&&await el.asElement().boundingBox();if(!bx){console.log('no button',re, await page.evaluate(()=>[...document.querySelectorAll('#menu button,#menu .mrow')].map(e=>e.textContent.trim().slice(0,30))));return false;}
 await el.asElement().scrollIntoViewIfNeeded();const b2=await el.asElement().boundingBox();await page.touchscreen.tap(b2.x+b2.width/2,b2.y+b2.height/2);await page.waitForTimeout(900);return true;};
console.log('menu buttons',await page.evaluate(()=>[...document.querySelectorAll('#menu button,#menu .mrow')].map(e=>e.textContent.trim().slice(0,28))));
for(let k=0;k<6;k++){const btns=await page.evaluate(()=>[...document.querySelectorAll('#menu button,#menu .mrow')].filter(e=>!e.disabled).map(e=>e.textContent.trim().replace(/\s+/g,' ').slice(0,40)));console.log('screen',k,btns);await page.screenshot({path:'shots/pc-menu'+k+'.png'});
 const pickRe=['open the file','vostrava','agent|recruit|operative|begin|start|deploy','begin|start|deploy|go'][Math.min(k,3)];const ok=await tapText(pickRe);await page.waitForTimeout(500);const stt=await page.evaluate(()=>__halcyon.G.state);console.log(' tapped',pickRe,ok,'->',stt);if(stt!=='menu')break;}
await page.waitForTimeout(6000);await page.screenshot({path:'shots/pc-intro.png'});
await page.touchscreen.tap(450,150);await page.waitForTimeout(1500);console.log('after tap state',await page.evaluate(()=>__halcyon.G.state));
await page.evaluate(()=>{const G=__halcyon.G;G.actors.forEach(a=>{a.group.visible=false});G.actors=[];});
const st=()=>page.evaluate(()=>{const p=__halcyon.G.player;return {x:+p.pos.x.toFixed(2),z:+p.pos.z.toFixed(2),yaw:+p.yaw.toFixed(2),shots:__halcyon.G.stats.shots,mag:p.mag[p.weapon],w:p.weapon,aim:p.aim}});
const s0=await st();
// 3) joystick forward for 1.5s using left side
await T('touchStart',[[90,300,2]]);await T('touchMove',[[90,250,2]]);await page.waitForTimeout(1500);await T('touchEnd',[]);
const s1=await st();console.log('stick',s0,'->',s1);
// 4) look drag on right side
await T('touchStart',[[420,150,3]]);for(let i=1;i<=6;i++){await T('touchMove',[[420+i*15,150,3]]);await page.waitForTimeout(30);}await T('touchEnd',[]);
const s2=await st();console.log('look yaw',s1.yaw,'->',s2.yaw);
// 5) fire button: hold and drag
const fb=await page.locator('#tFire').boundingBox();const fx=fb.x+fb.width/2,fy=fb.y+fb.height/2;
await T('touchStart',[[fx,fy,4]]);for(let i=1;i<=5;i++){await T('touchMove',[[fx-i*10,fy,4]]);await page.waitForTimeout(60);}await page.screenshot({path:'shots/pc-fire.png'});await T('touchEnd',[]);
const s3=await st();console.log('fire shots',s2.shots,'->',s3.shots,'yaw',s2.yaw,'->',s3.yaw);
// 6) other buttons
for(const id of ['tAim','tWpn','tReload','tCrouch']){const bb=await page.locator('#'+id).boundingBox();await page.touchscreen.tap(bb.x+bb.width/2,bb.y+bb.height/2);await page.waitForTimeout(400);}
console.log('after buttons',await st(),'crouch',await page.evaluate(()=>__halcyon.G.player.crouch));
await page.screenshot({path:'shots/pc-play.png'});
const ov=await page.evaluate(()=>{const r=[...document.querySelectorAll('#touch .tb, #touch .stick')].filter(e=>e.offsetParent).map(e=>{const b=e.getBoundingClientRect();return {id:e.id||e.className,x0:b.left,y0:b.top,x1:b.right,y1:b.bottom};});const bad=[];for(let i=0;i<r.length;i++)for(let j=i+1;j<r.length;j++){const a=r[i],c=r[j];if(a.x0<c.x1-2&&c.x0<a.x1-2&&a.y0<c.y1-2&&c.y0<a.y1-2)bad.push(a.id+'/'+c.id);}return {n:r.length,bad,off:r.filter(b=>b.x0<0||b.y0<0||b.x1>innerWidth||b.y1>innerHeight).map(b=>b.id)};});console.log('layout',JSON.stringify(ov));
await page.evaluate(()=>{const p=__halcyon.G.player;p.has.grenade=true;p.ammo.grenade=4;p.has.ks7=true;p.mag.ks7=30;p.ammo.rifle=60;__halcyon.switchWeapon&&__halcyon.switchWeapon('ks7');});await page.waitForTimeout(1500);
const nb=await page.locator('#tNade').boundingBox();
await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:nb.x+nb.width/2,y:nb.y+nb.height/2,id:9}]});await page.waitForTimeout(500);for(let i=0;i<2;i++){await page.waitForTimeout(400);console.log('t',await page.evaluate(()=>[__halcyon.G.player.cookT,__halcyon.G.time.toFixed(2),__halcyon.G.state]+''));}
console.log('cooking',await page.evaluate(()=>__halcyon.G.player.cookT));await page.screenshot({path:'shots/pc-nade.png'});
await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await page.waitForTimeout(1500);
console.log('after',await page.evaluate(()=>JSON.stringify({c:__halcyon.G.player.cookT,n:__halcyon.G.player.ammo.grenade,g:__halcyon.G.grenades.length})));
const ib=await page.locator('#tInspect').boundingBox();await page.touchscreen.tap(ib.x+ib.width/2,ib.y+ib.height/2);await page.waitForTimeout(300);console.log('inspect',await page.evaluate(()=>[__halcyon.G.player.inspectT,__halcyon.G.player.aim,__halcyon.G.player.weapon]+''));
console.log('errors',JSON.stringify(errs));await b.close();})();
