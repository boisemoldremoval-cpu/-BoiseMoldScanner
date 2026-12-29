const { chromium } = require('/opt/node-tools/node_modules/playwright'); const path=require('path'),fs=require('fs');
(async()=>{const html=fs.readFileSync(process.argv[2],'utf8'),out=process.argv[3],gfx=process.argv[4]||'enhanced',only=process.argv[5];
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const page=await b.newPage({viewport:{width:1280,height:720}});const errs=[];page.on('pageerror',e=>errs.push(e.message));
const T=path.join(__dirname,'package');await page.route('**/*',r=>{const u=r.request().url();const ex=u.indexOf('/examples/js/');if(ex>=0)return r.fulfill({path:path.join(T,u.slice(ex))});if(u.includes('three.min.js'))return r.fulfill({path:path.join(T,'build/three.min.js')});
 if(u.startsWith('http://test/assets/')){const fp=path.join(__dirname,'..','halcyon',u.slice(12));return fs.existsSync(fp)?r.fulfill({path:fp}):r.fulfill({status:404,body:''});}
 if(u.startsWith('http://test/'))return r.fulfill({body:'<!doctype html><html><head><meta charset="utf-8"><style>[hidden]{display:none!important}</style></head><body>'+html+'</body></html>',contentType:'text/html'});return r.abort();});
await page.goto('http://test/');await page.evaluate(g=>{__halcyon.save.opts.gfx=g;__halcyon.save.opts.pixel=false;},gfx);await page.waitForTimeout(2500);
for(let i=0;i<40&&!(await page.evaluate(()=>!!__halcyon.G.menuBg));i++)await page.waitForTimeout(500);
await page.waitForTimeout(2500);await page.screenshot({path:`${out}-title.png`});
await page.waitForTimeout(6000);await page.screenshot({path:`${out}-title2.png`});
await page.click('#bStart');await page.waitForTimeout(1500);await page.screenshot({path:`${out}-missions.png`});
console.log(await page.evaluate(()=>{const G=__halcyon.G;return JSON.stringify({bg:G.menuBg,st:G.state,mission:G.mission&&G.mission.id,actors:G.actors.length,alert:G.actors.filter(a=>a.state==='alert').length});}));
await page.evaluate(()=>__halcyon.startMission(0,0));await page.waitForTimeout(6000);await page.screenshot({path:`${out}-intro.png`});
console.log(await page.evaluate(()=>__halcyon.G.state+' bg '+__halcyon.G.menuBg));
console.log('errors',errs.slice(0,5));await b.close();})();
