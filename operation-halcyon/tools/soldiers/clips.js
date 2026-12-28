// Rocketbox motion capture -> compact clips for the 23-bone body skeleton.
// usage: node clips.js <out.json> name=file.fbx[:loop|:cycle] ...
const { chromium } = require('/opt/node-tools/node_modules/playwright'); const path = require('path'), fs = require('fs');
const P = path.join(__dirname, '../tools/package');
const BODY = ['Bip01', 'Bip01_Pelvis', 'Bip01_Spine', 'Bip01_Spine1', 'Bip01_Spine2', 'Bip01_Neck', 'Bip01_Head'];
for (const sd of ['L', 'R']) for (const n of ['Clavicle', 'UpperArm', 'Forearm', 'Hand', 'Thigh', 'Calf', 'Foot', 'Toe0']) BODY.push(`Bip01_${sd}_${n}`);
(async () => {
  const b = await chromium.launch(); const page = await b.newPage(); page.on('pageerror', e => console.log('ERR', e.message));
  await page.setContent('<body></body>');
  for (const f of ['build/three.min.js', 'examples/js/libs/fflate.min.js', 'examples/js/curves/NURBSUtils.js', 'examples/js/curves/NURBSCurve.js', 'examples/js/loaders/FBXLoader.js']) await page.addScriptTag({ path: path.join(P, f) });
  const out = { fps: 30, bones: BODY, clips: {} };
  for (const arg of process.argv.slice(3)) {
    const [name, spec] = arg.split('='), [file, mode = 'loop'] = spec.split(':');
    const r = await page.evaluate(([B64, BODY, mode]) => {
      const bin = atob(B64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      const root = new THREE.FBXLoader().parse(u.buffer, ''); const clip = root.animations[0];
      const B = {}; root.traverse(o => { if (!B[o.name]) B[o.name] = o; });
      const mixer = new THREE.AnimationMixer(root); mixer.clipAction(clip).play();
      const N = Math.round(clip.duration * 30), dur = clip.duration;
      const F = [], pos = [], lfz = [];
      for (let f = 0; f <= N; f++) { mixer.setTime(Math.min(f / 30, dur - 1e-4) ); root.updateMatrixWorld(true);
        F.push(BODY.map(n => B[n].quaternion.toArray())); const p = B.Bip01.position; pos.push([p.x, p.y, p.z]);
        lfz.push(new THREE.Vector3().setFromMatrixPosition(B.Bip01_L_Foot.matrixWorld).z - new THREE.Vector3().setFromMatrixPosition(B.Bip01.matrixWorld).z); }
      // forward root motion: the clip ends where it started, so measure the drift up to the last real frame and extrapolate
      const dz = (pos[N - 1][2] - pos[0][2]) / ((N - 1) / 30) * dur, dx = (pos[N - 1][0] - pos[0][0]) / ((N - 1) / 30) * dur;
      const fr = []; for (let f = 0; f < N; f++) fr.push(f);
      let off = 0; if (mode === 'cycle') { let best = -1e9; for (let f = 0; f < N; f++) if (lfz[f] > best) { best = lfz[f]; off = f; } }   // left heel strike = frame 0
      const q = [], p = [], hip = pos.reduce((s, v) => s + v[1], 0) / pos.length;
      for (let k = 0; k < N; k++) { const f = (k + off) % N; F[f].forEach(qq => q.push(...qq.map(v => Math.round(v * 32767))));
        const t = f / 30; p.push(Math.round((pos[f][0] - (mode === 'cycle' ? dx * t / dur : 0)) * 10), Math.round(pos[f][1] * 10), Math.round((pos[f][2] - (mode === 'cycle' ? dz * t / dur : pos[0][2])) * 10)); }
      return { n: N, dur, stride: +(Math.hypot(dx, dz) / 100).toFixed(3), hip: +(hip / 100).toFixed(3), q, p, off };
    }, [fs.readFileSync(file).toString('base64'), BODY, mode]);
    const enc = (a, T) => Buffer.from(new T(a).buffer).toString('base64');
    out.clips[name] = { n: r.n, dur: +r.dur.toFixed(3), stride: r.stride, hip: r.hip, cycle: mode === 'cycle', q: enc(r.q, Int16Array), p: enc(r.p, Int16Array) };
    console.log(name, 'frames', r.n, 'dur', r.dur.toFixed(2), 'stride m', r.stride, 'speed', (r.stride / r.dur).toFixed(2), 'hip', r.hip, 'heel frame', r.off);
  }
  fs.writeFileSync(process.argv[2], JSON.stringify(out)); console.log(process.argv[2], (fs.statSync(process.argv[2]).size / 1024).toFixed(0) + 'KB'); await b.close();
})();
