const { chromium } = require('/opt/node-tools/node_modules/playwright'); const path=require('path'),fs=require('fs');
(async()=>{const html=fs.readFileSync(process.argv[2],'utf8'),out=process.argv[3],gfx=process.argv[4]||'enhanced',only=process.argv[5];
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const page=await b.newPage({viewport:{width:800,height:450}});const errs=[];page.on('pageerror',e=>errs.push(e.message));
const T=path.join(__dirname,'package');await page.route('**/*',r=>{const u=r.request().url();const ex=u.indexOf('/examples/js/');if(ex>=0)return r.fulfill({path:path.join(T,u.slice(ex))});if(u.includes('three.min.js'))return r.fulfill({path:path.join(T,'build/three.min.js')});
 if(u.startsWith('http://test/assets/')){const fp=path.join(__dirname,'..','halcyon',u.slice(12));return fs.existsSync(fp)?r.fulfill({path:fp}):r.fulfill({status:404,body:''});}
 if(u.startsWith('http://test/'))return r.fulfill({body:'<!doctype html><html><head><meta charset="utf-8"><style>[hidden]{display:none!important}</style></head><body>'+html+'</body></html>',contentType:'text/html'});return r.abort();});
await page.goto('http://test/');await page.evaluate(g=>{__halcyon.save.opts.gfx=g;__halcyon.save.opts.pixel=false;},gfx);await page.waitForTimeout(2500);
await page.evaluate(()=>{localStorage.setItem('op-halcyon-v1',JSON.stringify({opts:{gfx:'retro'}}));});await page.reload();await page.waitForTimeout(12000);
const r1=await page.evaluate(async()=>{const H=__halcyon;return {hq:!!H.ART.hqLoaded,nImg:Object.keys(H.ART.img).length,env:Object.keys(H.ART.env).length,human:!!H.ART.human};});
await page.evaluate(()=>{__halcyon.save.opts.gfx='enhanced';__halcyon.startMission(0,0);});await page.waitForTimeout(9000);
const r2=await page.evaluate(()=>{const H=__halcyon,G=H.G;return {hq:!!H.ART.hqLoaded,nImg:Object.keys(H.ART.img).length,env:Object.keys(H.ART.env).length,human:!!H.ART.human,state:G.state,envMap:!!G.envMap};});
await page.evaluate(()=>{const G=__halcyon.G;G.intro=99;for(const s of ['#introCard','#engage'])document.querySelector(s).hidden=true;});await page.waitForTimeout(1500);await page.screenshot({path:out+'-sw.png'});
console.log(JSON.stringify({r1,r2}));console.log('errors',JSON.stringify(errs));await b.close();})();
