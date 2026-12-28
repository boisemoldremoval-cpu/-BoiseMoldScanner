// Rocketbox (MIT) soldier -> first-person arms with full finger bones, plus any prop mesh (e.g. the holstered pistol).
// usage: node fparms.js <in.fbx> <out.json> [propMaterialSubstring]
// Output (metres, model space at the bind pose): for each side R/L the skinned arm (upper arm -> fingertips, sleeve and glove),
// bones with rest world transforms, the hand's rest frame and per-finger curl axes.
const { chromium } = require('/opt/node-tools/node_modules/playwright'); const path = require('path'), fs = require('fs');
const P = path.join(__dirname, '../tools/package'); const fbx = fs.readFileSync(process.argv[2]).toString('base64');
(async () => {
  const b = await chromium.launch(); const page = await b.newPage(); page.on('pageerror', e => console.log('ERR', e.message));
  page.on('console', m => { const t = m.text(); if (!/TGA|Texture|image|THREE\.FBXLoader/i.test(t)) console.log(t); });
  await page.setContent('<body></body>');
  for (const f of ['build/three.min.js', 'examples/js/libs/fflate.min.js', 'examples/js/curves/NURBSUtils.js', 'examples/js/curves/NURBSCurve.js', 'examples/js/loaders/FBXLoader.js']) await page.addScriptTag({ path: path.join(P, f) });
  const out = await page.evaluate(([B64, propKey]) => {
    const V3 = THREE.Vector3, Q = THREE.Quaternion, S = .01;
    const bin = atob(B64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); };
    const root = new THREE.FBXLoader().parse(u.buffer, ''); root.updateMatrixWorld(true);
    const meshes = []; root.traverse(o => { if (o.isSkinnedMesh || o.isMesh) meshes.push(o); });
    let mesh = null; for (const o of meshes) if (o.isSkinnedMesh && (!mesh || o.geometry.attributes.position.count > mesh.geometry.attributes.position.count)) mesh = o;
    const sk = mesh.skeleton, B = {}; root.traverse(x => { if (/^Bip01/.test(x.name)) B[x.name] = B[x.name] || x; }); sk.bones.forEach(x => B[x.name] = x);
    const wp = x => new V3().setFromMatrixPosition(x.matrixWorld), wq = x => { const q = new Q(); x.matrixWorld.decompose(new V3(), q, new V3()); return q; };
    // CPU skin at the loaded pose
    const skin = (m) => { const g = m.geometry, pos = g.attributes.position, nrm = g.attributes.normal, N = pos.count, P3 = new Float32Array(N * 3), N3 = new Float32Array(N * 3), v = new V3(), n = new V3();
      if (m.isSkinnedMesh) { const si = g.attributes.skinIndex, sw = g.attributes.skinWeight, M = m.skeleton.bones.map((bn, i) => new THREE.Matrix4().multiplyMatrices(bn.matrixWorld, m.skeleton.boneInverses[i])), toW = new THREE.Matrix4().multiplyMatrices(m.matrixWorld, m.bindMatrixInverse), acc = new V3(), an = new V3(), t = new V3();
        for (let i = 0; i < N; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(m.bindMatrix); n.fromBufferAttribute(nrm, i).transformDirection(m.bindMatrix); acc.set(0, 0, 0); an.set(0, 0, 0);
          for (let k = 0; k < 4; k++) { const w = sw.array[i * 4 + k]; if (!w) continue; const mm = M[si.array[i * 4 + k]]; acc.addScaledVector(t.copy(v).applyMatrix4(mm), w); an.addScaledVector(t.copy(n).transformDirection(mm), w); }
          acc.applyMatrix4(toW); an.transformDirection(toW).normalize(); P3.set([acc.x * S, acc.y * S, acc.z * S], i * 3); N3.set([an.x, an.y, an.z], i * 3); } }
      else for (let i = 0; i < N; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld); n.fromBufferAttribute(nrm, i).transformDirection(m.matrixWorld).normalize(); P3.set([v.x * S, v.y * S, v.z * S], i * 3); N3.set([n.x, n.y, n.z], i * 3); }
      return { P3, N3 }; };
    const matName = (m, gi) => { const mats = Array.isArray(m.material) ? m.material : [m.material]; return (mats[gi] || mats[0]).name || ''; };
    const res = { sides: {}, mats: (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).map(x => x.name) };
    const { P3, N3 } = skin(mesh), g = mesh.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, uv = g.attributes.uv, idx = g.index ? g.index.array : null;
    const groups = g.groups.length ? g.groups : [{ start: 0, count: idx ? idx.length : P3.length / 3, materialIndex: 0 }];
    for (const sd of ['R', 'L']) {
      const names = [`Bip01_${sd}_UpperArm`, `Bip01_${sd}_Forearm`, `Bip01_${sd}_Hand`]; for (let f = 0; f <= 4; f++) names.push(`Bip01_${sd}_Finger${f}`, `Bip01_${sd}_Finger${f}1`, `Bip01_${sd}_Finger${f}2`);
      const keep = names.filter(n => B[n]), kidx = n => keep.indexOf(n);
      // bone -> kept bone: nearest kept ancestor; bones above the upper arm (clavicle, spine) are not part of the arm
      const map = sk.bones.map(bn => { for (let p = bn; p; p = p.parent) { const k = kidx(p.name); if (k >= 0) return k; } return -1; });
      const vMap = new Map(), Pp = [], Nn = [], UV = [], SI = [], SW = [], I = [];
      const armW = i => { let w = 0; for (let k = 0; k < 4; k++) if (map[si.array[i * 4 + k]] >= 0) w += sw.array[i * 4 + k]; return w; };
      for (const gr of groups) { const mn = matName(mesh, gr.materialIndex); if (!/body/i.test(mn)) continue;
        for (let t = gr.start; t < gr.start + gr.count; t += 3) { const tri = [0, 1, 2].map(k => idx ? idx[t + k] : t + k);
          if (tri.some(i => armW(i) < .55)) continue;
          for (const i of tri) { let j = vMap.get(i); if (j == null) { j = Pp.length / 3; vMap.set(i, j); Pp.push(P3[i * 3], P3[i * 3 + 1], P3[i * 3 + 2]); Nn.push(N3[i * 3], N3[i * 3 + 1], N3[i * 3 + 2]); UV.push(uv.getX(i), uv.getY(i));
              const w = new Float32Array(keep.length); for (let k = 0; k < 4; k++) { const m2 = map[si.array[i * 4 + k]]; if (m2 >= 0) w[m2] += sw.array[i * 4 + k]; }
              const ord = [...w.keys()].sort((a, c) => w[c] - w[a]).slice(0, 4), tot = ord.reduce((s2, k) => s2 + w[k], 0) || 1; ord.forEach(k => { SI.push(k); SW.push(w[k] / tot); }); }
            I.push(j); } } }
      const bones = keep.map(n => { const bn = B[n], p = wp(bn), q = wq(bn); return { name: n.replace(`Bip01_${sd}_`, ''), parent: kidx(bn.parent.name), pos: [p.x * S, p.y * S, p.z * S], quat: q.toArray() }; });
      const hand = wp(B[`Bip01_${sd}_Hand`]), mid = wp(B[`Bip01_${sd}_Finger2`]), ix = wp(B[`Bip01_${sd}_Finger1`]), lit = wp(B[`Bip01_${sd}_Finger4`]);
      const along = mid.clone().sub(hand).normalize(), across = lit.clone().sub(ix).normalize();   // game hand frame: x = index -> little, y = fingers
      res.sides[sd] = { bones, along: along.toArray(), across: across.toArray(), n: Pp.length / 3, pos: Pp, nrm: Nn, uv: UV, si: SI, sw: SW, index: I,
        lenUpper: wp(B[`Bip01_${sd}_Forearm`]).distanceTo(wp(B[`Bip01_${sd}_UpperArm`])) * S, lenFore: hand.distanceTo(wp(B[`Bip01_${sd}_Forearm`])) * S };
    }
    if (propKey) for (const gr of groups) { const mn = matName(mesh, gr.materialIndex); if (!mn.toLowerCase().includes(propKey)) continue;
      const vm = new Map(), Pp = [], Nn = [], UV = [], I = [];
      for (let t = gr.start; t < gr.start + gr.count; t++) { const i = idx ? idx[t] : t; let j = vm.get(i); if (j == null) { j = Pp.length / 3; vm.set(i, j); Pp.push(P3[i * 3], P3[i * 3 + 1], P3[i * 3 + 2]); Nn.push(N3[i * 3], N3[i * 3 + 1], N3[i * 3 + 2]); UV.push(uv.getX(i), uv.getY(i)); } I.push(j); }
      res.prop = { mat: mn, pos: Pp, nrm: Nn, uv: UV, index: I };
    }
    return res;
  }, [fbx, process.argv[4] || '']);
  // weld duplicate vertices (FBX triangle soup)
  const weld = (o, skinned) => { const key = new Map(), rm = [], P = [], N = [], U = [], SI = [], SW = [];
    for (let i = 0; i < o.pos.length / 3; i++) { const k = [o.pos[i*3], o.pos[i*3+1], o.pos[i*3+2], o.uv[i*2], o.uv[i*2+1]].map(v => Math.round(v * 1e5)).join(',');
      let j = key.get(k); if (j == null) { j = P.length / 3; key.set(k, j); P.push(o.pos[i*3], o.pos[i*3+1], o.pos[i*3+2]); N.push(o.nrm[i*3], o.nrm[i*3+1], o.nrm[i*3+2]); U.push(o.uv[i*2], o.uv[i*2+1]); if (skinned) for (let q = 0; q < 4; q++) { SI.push(o.si[i*4+q]); SW.push(o.sw[i*4+q]); } }
      else { N[j*3] += o.nrm[i*3]; N[j*3+1] += o.nrm[i*3+1]; N[j*3+2] += o.nrm[i*3+2]; } rm.push(j); }
    for (let j = 0; j < N.length / 3; j++) { const l = Math.hypot(N[j*3], N[j*3+1], N[j*3+2]) || 1; N[j*3] /= l; N[j*3+1] /= l; N[j*3+2] /= l; }
    Object.assign(o, { pos: P, nrm: N, uv: U, index: o.index.map(i => rm[i]), n: P.length / 3 }); if (skinned) { o.si = SI; o.sw = SW; } };
  for (const sd in out.sides) weld(out.sides[sd], true); if (out.prop) weld(out.prop, false);
  const enc = (a, T) => Buffer.from(new T(a).buffer).toString('base64'), Qn = 8000;
  const pack = (o, skinned) => { const r = { n: o.n, pos: enc(o.pos.map(v => Math.round(v * Qn)), Int16Array), nrm: enc(o.nrm.map(v => Math.round(v * 127)), Int8Array), uv: enc(o.uv.map(v => Math.round(v * 65535)), Uint16Array), index: enc(o.index, Uint16Array) };
    if (skinned) { r.si = enc(o.si, Uint8Array); r.sw = enc(o.sw.map(v => Math.round(v * 255)), Uint8Array); for (const k of ['bones', 'along', 'across', 'lenUpper', 'lenFore']) r[k] = o[k]; } return r; };
  const res = { q: Qn, mats: out.mats, sides: {} }; for (const sd in out.sides) res.sides[sd] = pack(out.sides[sd], true); if (out.prop) res.prop = Object.assign(pack(out.prop, false), { mat: out.prop.mat });
  fs.writeFileSync(process.argv[3], JSON.stringify(res));
  console.log('mats', out.mats.join(','), '| R', out.sides.R.n, 'verts', out.sides.R.index.length / 3, 'tris; L', out.sides.L.n, '| upper', out.sides.R.lenUpper.toFixed(3), 'fore', out.sides.R.lenFore.toFixed(3), out.prop ? '| prop ' + out.prop.mat + ' ' + out.prop.n + ' verts ' : '', (fs.statSync(process.argv[3]).size / 1024).toFixed(0) + 'KB');
  await b.close();
})();
