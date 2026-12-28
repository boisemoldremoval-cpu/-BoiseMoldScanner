// node fpview.js <fp.json> <id> <out.png> [what=hand|prop]
const { chromium } = require('/opt/node-tools/node_modules/playwright'); const path = require('path'), fs = require('fs');
const P = path.join(__dirname, '../tools/package'), A = path.join(__dirname, '../halcyon/assets');
const [file, id, out, what = 'hand'] = process.argv.slice(2); process.env.D = process.env.D || '.45';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await b.newPage({ viewport: { width: 1400, height: 700 } }); page.on('pageerror', e => console.log('ERR', e.message)); page.on('console', m => console.log(m.text()));
  await page.route('http://v/**', r => { const u = r.request().url().slice(9); const fp = u === 'f.json' ? file : u.startsWith('a/') ? path.join(A, u.slice(2)) : null; return fp ? r.fulfill({ path: fp }) : r.fulfill({ body: '<html><body style=margin:0></body></html>', contentType: 'text/html' }); });
  await page.goto('http://v/'); await page.addScriptTag({ path: path.join(P, 'build/three.min.js') });
  await page.evaluate(async ([id, what, DD]) => { const process = { env: { D: DD, FLIP: 1 } };
    const F = await (await fetch('f.json')).json();
    const dec = (s, T) => { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new T(u.buffer); };
    const R = new THREE.WebGLRenderer({ antialias: true }); R.setSize(1400, 700); R.outputEncoding = THREE.sRGBEncoding; document.body.appendChild(R.domElement);
    const sc = new THREE.Scene(); sc.background = new THREE.Color(0x6a7078); sc.add(new THREE.HemisphereLight(0xffffff, 0x444444, 1)); const d = new THREE.DirectionalLight(0xffffff, 1.6); d.position.set(1, 2, 2); sc.add(d);
    const TL = new THREE.TextureLoader(), tex = (n, s) => new Promise(r => TL.load('a/' + n + '.webp', t => { if (s) t.encoding = THREE.sRGBEncoding; t.flipY = !!process.env.FLIP; r(t); }, null, () => r(null)));
    const mkGeo = o => { const g = new THREE.BufferGeometry(); g.setIndex(new THREE.BufferAttribute(dec(o.index, Uint16Array), 1));
      g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(dec(o.pos, Int16Array), v => v / F.q), 3)); g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(dec(o.nrm, Int8Array), v => v / 127), 3));
      g.setAttribute('uv', new THREE.BufferAttribute(Float32Array.from(dec(o.uv, Uint16Array), v => v / 65535), 2)); return g; };
    const part = what === 'prop' ? 'pistol' : 'body';
    const m = new THREE.MeshStandardMaterial({ map: await tex(`rb_${id}_${part}_c`, 1), normalMap: await tex(`rb_${id}_${part}_n`), roughnessMap: await tex(`rb_${id}_${part}_r`), roughness: 1, metalness: what === 'prop' ? .3 : 0 });
    const cam = new THREE.PerspectiveCamera(30, 2, .01, 50);
    if (what === 'prop') { const g = mkGeo(F.prop); g.computeBoundingBox(); const c = g.boundingBox.getCenter(new THREE.Vector3()), s = g.boundingBox.getSize(new THREE.Vector3()); console.log('prop bbox', s.toArray().map(v => v.toFixed(3)), 'centre', c.toArray().map(v => v.toFixed(3)));
      g.translate(-c.x, -c.y, -c.z); for (let k = 0; k < 3; k++) { const ms = new THREE.Mesh(g, m); ms.position.x = (k - 1) * .3; ms.rotation.set(k === 1 ? Math.PI / 2 : 0, k === 2 ? Math.PI / 2 : 0, 0); sc.add(ms); } cam.position.set(0, 0, 1.2); }
    else { for (const sd of ['R', 'L']) { const ms = new THREE.Mesh(mkGeo(F.sides[sd]), m); sc.add(ms); }
      const h = F.sides.R.bones.find(x => x.name === 'Hand').pos; console.log('hand R at', h.map(v => v.toFixed(3)), 'along', F.sides.R.along.map(v => v.toFixed(2)), 'across', F.sides.R.across.map(v => v.toFixed(2)));
      const al = F.sides.R.along, D = +(process.env.D || .45); cam.position.set(h[0] + al[0] * .1, h[1] + al[1] * .1 + .05, h[2] + D); cam.lookAt(h[0] + al[0] * .1, h[1] + al[1] * .1, h[2]); }
    R.render(sc, cam);
  }, [id, what, process.env.D]);
  await page.waitForTimeout(300); await page.screenshot({ path: out }); await b.close();
})();
