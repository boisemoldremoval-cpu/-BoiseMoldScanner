const { chromium } = require('/opt/node-tools/node_modules/playwright'); const path=require('path'),fs=require('fs');
(async()=>{const html=fs.readFileSync(process.argv[2],'utf8'),out=process.argv[3],gfx=process.argv[4]||'enhanced',only=process.argv[5];
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const page=await b.newPage({viewport:{width:960,height:540}});const errs=[];page.on('pageerror',e=>errs.push(e.message));
const T=path.join(__dirname,'package');await page.route('**/*',r=>{const u=r.request().url();const ex=u.indexOf('/examples/js/');if(ex>=0)return r.fulfill({path:path.join(T,u.slice(ex))});if(u.includes('three.min.js'))return r.fulfill({path:path.join(T,'build/three.min.js')});
 if(u.startsWith('http://test/assets/')){const fp=path.join(__dirname,'..','halcyon',u.slice(12));return fs.existsSync(fp)?r.fulfill({path:fp}):r.fulfill({status:404,body:''});}
 if(u.startsWith('http://test/'))return r.fulfill({body:'<!doctype html><html><head><meta charset="utf-8"><style>[hidden]{display:none!important}</style></head><body>'+html+'</body></html>',contentType:'text/html'});return r.abort();});
await page.goto('http://test/');await page.evaluate(g=>{__halcyon.save.opts.gfx=g;__halcyon.save.opts.pixel=false;},gfx);await page.waitForTimeout(2500);
await page.evaluate(()=>{localStorage.setItem('op-halcyon-v1',JSON.stringify({opts:{gfx:'enhanced'}}));});await page.reload();await page.waitForTimeout(12000);
const mi=+(process.env.MI||2);await page.evaluate(m=>{__halcyon.startMission(m,0);},mi);await page.waitForTimeout(7000);
for(let k=0;k<3;k++){
const r=await page.evaluate(k=>{const H=__halcyon,G=H.G,p=G.player;G.intro=99;for(const s of ['#introCard','#engage'])document.querySelector(s).hidden=true;G.actors.forEach(a=>{a.hostile=false;a.state='idle';});
 const c=[];H.scene.traverse(o=>{if(o.isInstancedMesh&&o.geometry.userData.hq&&o.geometry.type!=='CylinderGeometry')c.push(o);});const o=c[(k*7)%c.length];const m=new THREE.Matrix4();o.getMatrixAt(0,m);const v=new THREE.Vector3().setFromMatrixPosition(m);
 for(const [dx,dz] of [[1.3,0],[-1.3,0],[0,1.3],[0,-1.3],[1,1],[-1,-1]]){const x=v.x+dx,z=v.z+dz;const cl=H.cellAt(Math.floor(x/3),Math.floor(z/3));if(cl&&!cl.wall&&!cl.crate){p.pos.set(x,0,z);p.yaw=Math.atan2(-(v.x-x),-(v.z-z));p.pitch=Math.atan2(v.y-1.7,1.3);break;}}
 return [o.geometry.type,+v.x.toFixed(1),+v.y.toFixed(1),+v.z.toFixed(1),o.material.normalMap?'nrm':'-'];},k);
await page.waitForTimeout(1500);await page.screenshot({path:`${out}-${k}.png`});console.log(k,JSON.stringify(r));}
console.log('errors',JSON.stringify(errs));await b.close();})();
