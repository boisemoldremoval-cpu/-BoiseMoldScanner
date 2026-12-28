// Rocketbox (MIT) FBX -> game soldier format: arms lowered, fingers gripping, Biped bones folded onto the game's 11 joints.
// usage: node convert.js <in.fbx> <out.json>
const { chromium } = require('/opt/node-tools/node_modules/playwright'); const path = require('path'), fs = require('fs');
const P = path.join(__dirname, '../tools/package'); const fbx = fs.readFileSync(process.argv[2]).toString('base64');
(async () => {
  const b = await chromium.launch(); const page = await b.newPage(); page.on('pageerror', e => console.log('ERR', e.message));
  page.on('console', m => { const t = m.text(); if (!/TGA|Texture|image|THREE\.FBXLoader/i.test(t)) console.log(t); });
  await page.setContent('<body></body>');
  for (const f of ['build/three.min.js', 'examples/js/libs/fflate.min.js', 'examples/js/curves/NURBSUtils.js', 'examples/js/curves/NURBSCurve.js', 'examples/js/loaders/FBXLoader.js']) await page.addScriptTag({ path: path.join(P, f) });
  const out = await page.evaluate(B64 => {
    const V3 = THREE.Vector3, Q = THREE.Quaternion;
    const bin = atob(B64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); };
    const root = new THREE.FBXLoader().parse(u.buffer, ''); root.updateMatrixWorld(true);
    let mesh = null; root.traverse(o => { if (o.isSkinnedMesh && (!mesh || o.geometry.attributes.position.count > mesh.geometry.attributes.position.count)) mesh = o; });
    const sk = mesh.skeleton, B = {}; root.traverse(x => { if (x.isBone || /^Bip01/.test(x.name)) B[x.name] = B[x.name] || x; }); sk.bones.forEach(x => B[x.name] = x);
    const wp = x => new V3().setFromMatrixPosition(x.matrixWorld);
    const wq = x => { const q = new Q(); x.matrixWorld.decompose(new V3(), q, new V3()); return q; };
    // rotate a bone by a world-space rotation about its own head
    const rotW = (bone, L) => { const pq = wq(bone.parent), q = wq(bone); bone.quaternion.copy(pq.clone().invert().multiply(L).multiply(q)); root.updateMatrixWorld(true); };
    const aim = (bone, child, want) => { const d = wp(child).sub(wp(bone)).normalize(); rotW(bone, new Q().setFromUnitVectors(d, new V3(...want).normalize())); };
    for (const S of ['L', 'R']) {
      const sx = Math.sign(wp(B[`Bip01_${S}_UpperArm`]).x);
      aim(B[`Bip01_${S}_UpperArm`], B[`Bip01_${S}_Forearm`], [sx * .1, -1, 0]);
      aim(B[`Bip01_${S}_Forearm`], B[`Bip01_${S}_Hand`], [sx * .02, -1, .1]);
      aim(B[`Bip01_${S}_Thigh`], B[`Bip01_${S}_Calf`], [sx * .02, -1, 0]);
      aim(B[`Bip01_${S}_Calf`], B[`Bip01_${S}_Foot`], [0, -1, -.03]);
      // palms face the thigh, then curl the fingers into a grip (toward the palm)
      const hand = B[`Bip01_${S}_Hand`], f2 = B[`Bip01_${S}_Finger2`], f1 = B[`Bip01_${S}_Finger1`], f4 = B[`Bip01_${S}_Finger4`];
      const along = wp(f2).sub(wp(hand)).normalize(), across = wp(f1).sub(wp(f4)).normalize();
      let palm = new V3().crossVectors(along, across).normalize(); if (palm.x * sx > 0) palm.negate();   // palm points toward the body
      for (let fi = 0; fi <= 4; fi++) {
        const ang = fi === 0 ? [.3, .4, .35] : [.95, 1.15, .8];
        const chain = [`Bip01_${S}_Finger${fi}`, `Bip01_${S}_Finger${fi}1`, `Bip01_${S}_Finger${fi}2`].map(n => B[n]);
        for (let k = 0; k < 3; k++) { const bn = chain[k]; if (!bn) continue;
          const nx = chain[k + 1] || bn.children.find(c => c.isBone); const d = nx ? wp(nx).sub(wp(bn)).normalize() : along.clone();
          const axis = new V3().crossVectors(d, palm).normalize(); rotW(bn, new Q().setFromAxisAngle(axis, ang[k])); }
      }
    }
    // CPU skinning in the posed state
    const g = mesh.geometry, pos = g.attributes.position, nrm = g.attributes.normal, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, uv = g.attributes.uv;
    const N = pos.count, M = sk.bones.map((bn, i) => new THREE.Matrix4().multiplyMatrices(bn.matrixWorld, sk.boneInverses[i]));
    const toW = new THREE.Matrix4().multiplyMatrices(mesh.matrixWorld, mesh.bindMatrixInverse);
    const P = new Float32Array(N * 3), Nn = new Float32Array(N * 3), v = new V3(), n = new V3(), acc = new V3(), accn = new V3(), t = new V3(), nm = new THREE.Matrix3();
    for (let i = 0; i < N; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(mesh.bindMatrix); n.fromBufferAttribute(nrm, i).transformDirection(mesh.bindMatrix);
      acc.set(0, 0, 0); accn.set(0, 0, 0);
      for (let k = 0; k < 4; k++) { const w = sw.array[i * 4 + k]; if (!w) continue; const m = M[si.array[i * 4 + k]];
        acc.addScaledVector(t.copy(v).applyMatrix4(m), w); accn.addScaledVector(t.copy(n).transformDirection(m), w); }
      acc.applyMatrix4(toW); accn.transformDirection(toW);
      P.set([acc.x, acc.y, acc.z], i * 3); Nn.set([accn.x, accn.y, accn.z], i * 3);
    }
    // units: cm -> m; feet on the ground
    let minY = 1e9, maxY = -1e9; for (let i = 0; i < N; i++) { minY = Math.min(minY, P[i * 3 + 1]); maxY = Math.max(maxY, P[i * 3 + 1]); }
    const S = .01; for (let i = 0; i < N; i++) { P[i * 3] *= S; P[i * 3 + 1] = (P[i * 3 + 1] - minY) * S; P[i * 3 + 2] *= S; }
    const J = nm => { const p = wp(B[nm]); return [+(p.x * S).toFixed(4), +((p.y - minY) * S).toFixed(4), +(p.z * S).toFixed(4)]; };
    // Biped L is +x = the game's R side
    const GAME = ['root', 'upper', 'head', 'armL', 'foreL', 'armR', 'foreR', 'legL', 'shinL', 'legR', 'shinR'];
    const under = (bn, name) => { for (let p = bn; p; p = p.parent) if (p.name === name) return true; return false; };
    const gameBone = bn => { const nmn = bn.name, m = nmn.match(/^Bip01_([LR])_/), sd = m ? (m[1] === 'L' ? 'R' : 'L') : '';
      if (m && /Finger|Hand|Forearm/.test(nmn)) return 'fore' + sd; if (m && /UpperArm/.test(nmn)) return 'arm' + sd;
      if (m && /Calf|Foot|Toe/.test(nmn)) return 'shin' + sd; if (m && /Thigh/.test(nmn)) return 'leg' + sd;
      if (under(bn, 'Bip01_Head')) return 'head'; if (/^Bip01(_Pelvis|_Spine)?$/.test(nmn)) return 'root'; return 'upper'; };
    const map = sk.bones.map(bn => GAME.indexOf(gameBone(bn)));
    const SI = new Uint8Array(N * 4), SW = new Uint8Array(N * 4);
    const headIdx = GAME.indexOf('head'); let hmin = [1e9, 1e9, 1e9], hmax = [-1e9, -1e9, -1e9];
    for (let i = 0; i < N; i++) {
      const w = new Float32Array(11); for (let k = 0; k < 4; k++) w[map[si.array[i * 4 + k]]] += sw.array[i * 4 + k];
      const ord = [...w.keys()].sort((a, c) => w[c] - w[a]).slice(0, 4); let tot = ord.reduce((s, k) => s + w[k], 0) || 1, q = 0;
      ord.forEach((k, j) => { SI[i * 4 + j] = k; const x = j < 3 ? Math.round(w[k] / tot * 255) : 255 - q; SW[i * 4 + j] = Math.max(0, x); q += x; });
      if (w[headIdx] > .95) for (let c = 0; c < 3; c++) { hmin[c] = Math.min(hmin[c], P[i * 3 + c]); hmax[c] = Math.max(hmax[c], P[i * 3 + c]); }
    }
    // full body skeleton for motion capture: 23 bones; fingers fold into the hand, face bones into the head
    const BODY = ['Bip01', 'Bip01_Pelvis', 'Bip01_Spine', 'Bip01_Spine1', 'Bip01_Spine2', 'Bip01_Neck', 'Bip01_Head'];
    for (const sd of ['L', 'R']) for (const n of ['Clavicle', 'UpperArm', 'Forearm', 'Hand', 'Thigh', 'Calf', 'Foot', 'Toe0']) BODY.push(`Bip01_${sd}_${n}`);
    const bodyOf = bn => { for (let p = bn; p; p = p.parent) { const k = BODY.indexOf(p.name); if (k >= 0) return k; } return 1; };
    const bmap = sk.bones.map(bodyOf);
    const SI2 = new Uint8Array(N * 4), SW2b = new Uint8Array(N * 4);
    for (let i = 0; i < N; i++) {
      const w = new Float32Array(BODY.length); for (let k = 0; k < 4; k++) w[bmap[si.array[i * 4 + k]]] += sw.array[i * 4 + k];
      const ord = [...w.keys()].sort((a2, c) => w[c] - w[a2]).slice(0, 4); const tot = ord.reduce((s2, k) => s2 + w[k], 0) || 1; let q2 = 0;
      ord.forEach((k, j) => { SI2[i * 4 + j] = k; const x = j < 3 ? Math.round(w[k] / tot * 255) : 255 - q2; SW2b[i * 4 + j] = Math.max(0, x); q2 += x; });
    }
    const miss = BODY.filter(n => !B[n]); if (miss.length) console.log('missing bones', miss.join(','));
    const skel = { names: BODY, parent: BODY.map(n => BODY.indexOf(B[n].parent.name)), pos: [], quat: [] };
    for (const n of BODY) { const bn = B[n];
      if (n === 'Bip01') { const p = wp(bn), q = wq(bn); skel.pos.push([p.x * S, (p.y - minY) * S, p.z * S].map(v => +v.toFixed(5))); skel.quat.push(q.toArray().map(v => +v.toFixed(6))); }
      else { skel.pos.push(bn.position.toArray().map(v => +(v * S).toFixed(5))); skel.quat.push(bn.quaternion.toArray().map(v => +v.toFixed(6))); } }
    const ws = new V3(); B.Bip01_Spine.matrixWorld.decompose(new V3(), new Q(), ws); skel.scaleCheck = ws.toArray().map(v => +v.toFixed(3));
    const joints = { legL: J('Bip01_R_Thigh'), legR: J('Bip01_L_Thigh'), shinL: J('Bip01_R_Calf'), shinR: J('Bip01_L_Calf'),
      armL: J('Bip01_R_UpperArm'), armR: J('Bip01_L_UpperArm'), foreL: J('Bip01_R_Forearm'), foreR: J('Bip01_L_Forearm'),
      wristL: J('Bip01_R_Hand'), wristR: J('Bip01_L_Hand'), ankleL: J('Bip01_R_Foot'), ankleR: J('Bip01_L_Foot'),
      upper: J('Bip01_Spine1'), root: J('Bip01_Spine'), head: hmin.map((a, c) => +((a + hmax[c]) / 2).toFixed(4)), eye: J('Bip01_LEye') };
    const enc = a => { const u8 = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return btoa(s); };
    const q = 16000, PI = new Int16Array(N * 3), NI = new Int8Array(N * 3), UV = new Uint16Array(N * 2);
    for (let i = 0; i < N * 3; i++) { PI[i] = Math.round(P[i] * q); }
    for (let i = 0; i < N; i++) { const l = Math.hypot(Nn[i * 3], Nn[i * 3 + 1], Nn[i * 3 + 2]) || 1; for (let c = 0; c < 3; c++) NI[i * 3 + c] = Math.round(Nn[i * 3 + c] / l * 127);
      const uu = uv.getX(i), vv = uv.getY(i); UV[i * 2] = Math.round(Math.min(1, Math.max(0, uu)) * 65535); UV[i * 2 + 1] = Math.round(Math.min(1, Math.max(0, vv)) * 65535); }
    let index = g.index ? g.index.array : null; if (!index) { index = new Uint32Array(N); for (let i = 0; i < N; i++) index[i] = i; }
    // weld identical corners (FBX comes in as a triangle soup)
    const key = new Map(), remap = new Uint32Array(N), keep = []; 
    for (let i = 0; i < N; i++) { const k = [PI[i*3],PI[i*3+1],PI[i*3+2],NI[i*3],NI[i*3+1],NI[i*3+2],UV[i*2]>>4,UV[i*2+1]>>4,SI[i*4],SI[i*4+1],SW[i*4],SW[i*4+1],SW[i*4+2],SI2[i*4],SI2[i*4+1],SI2[i*4+2],SW2b[i*4],SW2b[i*4+1],SW2b[i*4+2]].join(',');
      let j = key.get(k); if (j === undefined) { j = keep.length; key.set(k, j); keep.push(i); } remap[i] = j; }
    const pick = (A, c) => { const o = new A.constructor(keep.length * c); keep.forEach((src, j) => { for (let x = 0; x < c; x++) o[j * c + x] = A[src * c + x]; }); return o; };
    const PI2 = pick(PI, 3), NI2 = pick(NI, 3), UV2 = pick(UV, 2), SI2x = pick(SI, 4), SW2 = pick(SW, 4), BI = pick(SI2, 4), BW = pick(SW2b, 4); const N2 = keep.length;
    const big = N2 > 65535, IX = big ? new Uint32Array(index.length) : new Uint16Array(index.length); for (let i = 0; i < index.length; i++) IX[i] = remap[index[i]];
    const mats = (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).map(m => m.name);
    // merge consecutive groups per material
    const groups = g.groups.length ? g.groups.map(x => [x.start, x.count, x.materialIndex]) : [[0, IX.length, 0]];
    return { mats, groups, q, n: N2, big, height: +((maxY - minY) * S).toFixed(3), joints, bones: GAME,
      pos: enc(PI2), nrm: enc(NI2), uv: enc(UV2), index: enc(IX), skinIndex: enc(SI2x), skinWeight: enc(SW2), skel, bodyIndex: enc(BI), bodyWeight: enc(BW) };
  }, fbx);
  fs.writeFileSync(process.argv[3], JSON.stringify(out));
  console.log(path.basename(process.argv[3]), 'verts', out.n, 'tris', out.groups.reduce((s, g) => s + g[1], 0) / 3, 'height', out.height, 'mats', out.mats.join(','), (fs.statSync(process.argv[3]).size / 1e6).toFixed(2) + 'MB');
  console.log(JSON.stringify(out.joints)); await b.close();
})();
