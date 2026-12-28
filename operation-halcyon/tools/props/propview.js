// node propview.js <dir of .gltf> <out.png> : grid render of packed props
const { chromium } = require('/opt/node-tools/node_modules/playwright'); const path=require('path'),fs=require('fs');
(async()=>{const T=path.join(__dirname,'package'),D=process.argv[2];const files=fs.readdirSync(D).filter(f=>f.endsWith('.gltf')&&!f.startsWith('_'));
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const page=await b.newPage({viewport:{width:1500,height:600}});const errs=[];page.on('pageerror',e=>errs.push(e.message));page.on('console',m=>console.log(m.text()));
await page.route('**/*',r=>{const u=r.request().url();if(u.includes('/examples/'))return r.fulfill({path:path.join(T,u.slice(u.indexOf('/examples/')))});if(u.includes('three.min.js'))return r.fulfill({path:path.join(T,'build/three.min.js')});
 if(u.startsWith('http://t/m/'))return r.fulfill({path:path.join(D,decodeURIComponent(u.slice(11)))});
 return r.fulfill({contentType:'text/html',body:'<html><body style="margin:0"><script src="http://t/three.min.js"></script><script src="http://t/examples/js/loaders/GLTFLoader.js"></script></body></html>'});});
await page.goto('http://t/');
const info=await page.evaluate(async(files)=>{const R=new THREE.WebGLRenderer({antialias:true});R.setSize(1500,600);R.outputEncoding=THREE.sRGBEncoding;document.body.appendChild(R.domElement);
 const S=new THREE.Scene();S.background=new THREE.Color(0x5a6068);S.add(new THREE.HemisphereLight(0xdde6f0,0x302820,1.1));const d=new THREE.DirectionalLight(0xffffff,1.6);d.position.set(3,5,4);S.add(d);
 const C=new THREE.PerspectiveCamera(30,1500/600,.1,100);const out=[];const cols=5;
 for(let i=0;i<files.length;i++){const g=await new Promise((ok,no)=>new THREE.GLTFLoader().load('http://t/m/'+files[i],ok,undefined,no));const o=g.scene;const bb=new THREE.Box3().setFromObject(o),sz=bb.getSize(new THREE.Vector3()),c=bb.getCenter(new THREE.Vector3());
  const k=1.6/Math.max(sz.x,sz.y,sz.z);o.scale.setScalar(k);o.position.set((i%cols)*2.2-(cols-1)*1.1-c.x*k,-(Math.floor(i/cols))*2.2+1.1-c.y*k,-c.z*k);o.rotation.y=-.5;S.add(o);out.push([files[i],sz.toArray().map(v=>+v.toFixed(2))]);}
 C.position.set(0,1.2,13.5);C.lookAt(0,0,0);R.render(S,C);return out;},files);
console.log(JSON.stringify(info));await page.screenshot({path:process.argv[3]});console.log('errors',errs);await b.close();})();
