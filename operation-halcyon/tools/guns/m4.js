// Convert the CC0 M4A1 (FBX) into the game's gun format, fitted to the KS-7's frame (grip at origin, barrel along -z, metres).
const { chromium } = require('/opt/node-tools/node_modules/playwright'); const path = require('path'), fs = require('fs');
const P = path.join(__dirname, '../tools/package'); const fbx = fs.readFileSync(process.argv[2]).toString('base64');
const T = JSON.parse(process.argv[3] || '{}');   // transform: {s, tx, ty, tz}; empty = measure only
(async () => {
  const b = await chromium.launch(); const page = await b.newPage(); page.on('pageerror', e => console.log('ERR', e.message));
  await page.setContent('<body></body>');
  for (const f of ['build/three.min.js', 'examples/js/libs/fflate.min.js', 'examples/js/curves/NURBSUtils.js', 'examples/js/curves/NURBSCurve.js', 'examples/js/loaders/FBXLoader.js']) if (fs.existsSync(path.join(P, f))) await page.addScriptTag({ path: path.join(P, f) });
  const out = await page.evaluate(([B64, T]) => {
    const bin = atob(B64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    const root = new THREE.FBXLoader().parse(u.buffer, ''); root.updateMatrixWorld(true);
    const mesh = {}; root.traverse(o => { if (o.isMesh) mesh[o.name] = o; });
    const world = o => { const g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld); return g; };
    const pts = (name, f) => { const g = world(mesh[name]), p = g.attributes.position, r = []; for (let i = 0; i < p.count; i++) { const v = [p.getX(i), p.getY(i), p.getZ(i)]; if (!f || f(v)) r.push(v); } return r; };
    const ctr = a => a.reduce((s, v) => [s[0] + v[0] / a.length, s[1] + v[1] / a.length, s[2] + v[2] / a.length], [0, 0, 0]);
    const bb = a => [[0, 1, 2].map(k => Math.min(...a.map(v => v[k]))), [0, 1, 2].map(k => Math.max(...a.map(v => v[k])))];
    const meas = {
      trigger: ctr(pts('Trigger')), muzzle: bb(pts('Barrel', v => v[2] < -52)), railTop: bb(pts('Base', v => v[2] > -9 && v[2] < 3 && Math.abs(v[0]) < .8)),
      grip: bb(pts('Base', v => v[1] < -6 && v[2] > 0)), handguard: bb(pts('Barrel', v => v[2] < -12 && v[2] > -30)), magwell: bb(pts('Magazine')),
    };
    if (!T.s) return { meas };
    const PARTS = { body: ['Base', 'Barrel', 'Stock', 'Trigger', 'Firemode_Selector', 'Ejector_Lid', 'Ejector_2'], mag: ['Magazine'], bolt: ['Charging_Handle'] };
    const enc = (arr, T) => { let s = ''; const u8 = new Uint8Array(arr.buffer); for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return btoa(s); };
    const res = {}; const all = [];
    for (const [pn, names] of Object.entries(PARTS)) {
      const geos = names.filter(n => mesh[n]).map(n => { const g = world(mesh[n]).toNonIndexed(); return g; });
      let n = 0; geos.forEach(g => n += g.attributes.position.count);
      const pos = new Int16Array(n * 3), nrm = new Int8Array(n * 3), uv = new Uint16Array(n * 2); let o = 0;
      for (const g of geos) { const p = g.attributes.position, q = g.attributes.normal, t = g.attributes.uv;
        for (let i = 0; i < p.count; i++, o++) {
          const x = p.getX(i) * T.s + T.tx, y = p.getY(i) * T.s + T.ty, z = p.getZ(i) * T.s + T.tz; all.push([x, y, z]);
          pos[o * 3] = Math.round(x * 20000); pos[o * 3 + 1] = Math.round(y * 20000); pos[o * 3 + 2] = Math.round(z * 20000);
          const nl = Math.hypot(q.getX(i), q.getY(i), q.getZ(i)) || 1;
          nrm[o * 3] = Math.round(q.getX(i) / nl * 127); nrm[o * 3 + 1] = Math.round(q.getY(i) / nl * 127); nrm[o * 3 + 2] = Math.round(q.getZ(i) / nl * 127);
          uv[o * 2] = Math.round(Math.min(1, Math.max(0, t.getX(i) - Math.floor(t.getX(i)) )) * 65535); uv[o * 2 + 1] = Math.round(Math.min(1, Math.max(0, t.getY(i) - Math.floor(t.getY(i)))) * 65535);
        } }
      res[pn] = { Tex: { p: enc(pos), n: enc(nrm), uv: enc(uv) } };
    }
    return { meas, parts: res, bbox: bb(all) };
  }, [fbx, T]);
  if (!T.s) { console.log(JSON.stringify(out.meas)); await b.close(); return; }
  fs.writeFileSync(process.argv[4], JSON.stringify(out)); console.log('bbox', JSON.stringify(out.bbox)); await b.close();
})();
