// node animview.js <soldier.json> <motion.json> <clip> <out.png> [frames csv]
const { chromium } = require('/opt/node-tools/node_modules/playwright'); const path = require('path'), fs = require('fs');
const P = path.join(__dirname, '../tools/package'), A = path.join(__dirname, '../halcyon/assets');
const [sfile, mfile, clip, out, fl = '0,6,12,18,24,30'] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await b.newPage({ viewport: { width: 1500, height: 520 } }); page.on('pageerror', e => console.log('ERR', e.message));
  await page.route('http://v/**', r => { const u = r.request().url().slice(9); const fp = u === 's.json' ? sfile : u === 'm.json' ? mfile : u.startsWith('a/') ? path.join(A, u.slice(2)) : null; return fp ? r.fulfill({ path: fp }) : r.fulfill({ body: '<html><body style=margin:0></body></html>', contentType: 'text/html' }); });
  await page.goto('http://v/'); await page.addScriptTag({ path: path.join(P, 'build/three.min.js') });
  await page.evaluate(async ([clipName, frames]) => {
    const S = await (await fetch('s.json')).json(), M = await (await fetch('m.json')).json(), id = 'm01';
    const dec = (s, T) => { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new T(u.buffer); };
    const R = new THREE.WebGLRenderer({ antialias: true }); R.setSize(1500, 520); R.outputEncoding = THREE.sRGBEncoding; document.body.appendChild(R.domElement);
    const sc = new THREE.Scene(); sc.background = new THREE.Color(0x707680); sc.add(new THREE.HemisphereLight(0xffffff, 0x555555, 1.1)); const d = new THREE.DirectionalLight(0xffffff, 1.4); d.position.set(2, 3, 2); sc.add(d);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(20, 4), new THREE.MeshLambertMaterial({ color: 0x8a8a80 })); fl.rotation.x = -Math.PI / 2; sc.add(fl);
    const C = M.clips[clipName], q16 = dec(C.q, Int16Array), p16 = dec(C.p, Int16Array), NB = M.bones.length;
    frames.forEach((f, i) => {
      const g = new THREE.BufferGeometry(); g.setIndex(new THREE.BufferAttribute(dec(S.index, S.big ? Uint32Array : Uint16Array), 1));
      g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(dec(S.pos, Int16Array), v => v / S.q), 3));
      g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(dec(S.nrm, Int8Array), v => v / 127), 3));
      g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(dec(S.bodyIndex, Uint8Array), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(Float32Array.from(dec(S.bodyWeight, Uint8Array), v => v / 255), 4));
      const grp = new THREE.Group(); grp.position.x = (i - (frames.length - 1) / 2) * .9; sc.add(grp);
      const bones = S.skel.names.map((n, k) => { const bn = new THREE.Bone(); bn.name = n; bn.position.fromArray(S.skel.pos[k]); bn.quaternion.fromArray(S.skel.quat[k]); return bn; });
      bones.forEach((bn, k) => (S.skel.parent[k] < 0 ? grp : bones[S.skel.parent[k]]).add(bn));
      const mesh = new THREE.SkinnedMesh(g, new THREE.MeshStandardMaterial({ color: 0xb8b0a0, roughness: .7, skinning: true })); grp.add(mesh); grp.updateMatrixWorld(true);
      mesh.bind(new THREE.Skeleton(bones), mesh.matrixWorld);
      // apply clip frame: rotations for every bone, hips height scaled to this person
      const fr = f % C.n, hipS = S.skel.pos[0][1] / C.hip;
      bones.forEach((bn, k) => bn.quaternion.set(q16[(fr * NB + k) * 4] / 32767, q16[(fr * NB + k) * 4 + 1] / 32767, q16[(fr * NB + k) * 4 + 2] / 32767, q16[(fr * NB + k) * 4 + 3] / 32767).normalize());
      bones[0].position.set(p16[fr * 3] / 1000 * hipS, p16[fr * 3 + 1] / 1000 * hipS, p16[fr * 3 + 2] / 1000 * hipS);
    });
    const cam = new THREE.PerspectiveCamera(30, 1500 / 520, .1, 50); cam.position.set(-2.2, 1.2, 8.5); cam.lookAt(0, .9, 0); R.render(sc, cam);
  }, [clip, fl.split(',').map(Number)]);
  await page.waitForTimeout(300); await page.screenshot({ path: out }); await b.close();
})();
