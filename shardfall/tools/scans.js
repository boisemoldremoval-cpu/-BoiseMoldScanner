// Cuts photo-scanned glTF models down to game size and packs them, with a shared 4 x 4 texture atlas, into ../scans.js.
// Usage: node scans.js <folder with id/m.gltf>   (needs meshoptimizer, and Python with Pillow for the atlas)
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), src = process.argv[2];
// id: [source, triangles, largest side after scaling, light-detail triangles]; order gives the atlas cell
const L = { rk1: ['namaqualand_boulder_04', 800, 2], rk2: ['namaqualand_boulder_02', 700, 2], rk3: ['rock_09', 500, 2], rk4: ['namaqualand_boulder_06', 600, 2], stone: ['rock_07', 120, 1], trunk: ['dead_quiver_trunk', 700, 2], log: ['dead_tree_trunk', 900, 2],
  drum: ['Barrel_01', 420, 1], drum2: ['barrel_03', 420, 1], comp: ['old_military_compressor', 1900, 1], gen: ['portable_generator', 1500, 1], box: ['utility_box_02', 650, 1], tank: ['propane_tank', 420, 1], wall: ['concrete_road_barrier_02', 500, 1], crate: ['old_military_crate', 600, 1], crate2: ['wooden_military_crate', 1000, 1] };
const qmul = (q, v) => { const [x, y, z, w] = q, [a, b, c] = v, tx = 2 * (y * c - z * b), ty = 2 * (z * a - x * c), tz = 2 * (x * b - y * a); return [a + w * tx + y * tz - z * ty, b + w * ty + z * tx - x * tz, c + w * tz + x * ty - y * tx]; };
(async () => {
  let S; for (const m of ['meshoptimizer', process.env.MESHOPT].filter(Boolean)) try { const q = require(m); S = q.MeshoptSimplifier || q; break; } catch { } if (!S) throw Error('Run npm i meshoptimizer@0.22.0 first'); await S.ready; S.useExperimentalFeatures = true; const out = {}, cells = [];
  Object.entries(L).forEach(([id, [name, n, side]], cell) => {
    const d = path.join(src, name), j = JSON.parse(fs.readFileSync(path.join(d, 'm.gltf'))), bin = j.buffers.map(b => fs.readFileSync(path.join(d, path.basename(b.uri))));
    const read = i => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], k = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type], z = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType], st = v.byteStride || k * z, o = (v.byteOffset || 0) + (a.byteOffset || 0), B = bin[v.buffer], r = []; for (let q = 0; q < a.count; q++) for (let c = 0; c < k; c++) { const p = o + q * st + c * z; r.push(a.componentType === 5126 ? B.readFloatLE(p) : z === 4 ? B.readUInt32LE(p) : z === 2 ? B.readUInt16LE(p) : B[p]); } return r; };
    const P = [], N = [], T = [], I = [];
    for (const nd of j.nodes) { if (nd.mesh === undefined) continue; const t = nd.translation || [0, 0, 0], q = nd.rotation || [0, 0, 0, 1], s = nd.scale || [1, 1, 1];
      for (const p of j.meshes[nd.mesh].primitives) { const base = P.length / 3, a = read(p.attributes.POSITION), b = read(p.attributes.NORMAL), c = read(p.attributes.TEXCOORD_0); for (let i = 0; i < a.length; i += 3) { const v = qmul(q, [a[i] * s[0], a[i + 1] * s[1], a[i + 2] * s[2]]); P.push(v[0] + t[0], v[1] + t[1], v[2] + t[2]); N.push(...qmul(q, [b[i], b[i + 1], b[i + 2]])); } for (const v of c) T.push(v); for (const i of read(p.indices)) I.push(base + i); } }
    const lo = [9, 9, 9], hi = [-9, -9, -9]; P.forEach((v, i) => { lo[i % 3] = Math.min(lo[i % 3], v); hi[i % 3] = Math.max(hi[i % 3], v); }); const k = side / Math.max(...hi.map((v, i) => v - lo[i])), mid = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2];
    const bad = T.some(v => v < -.01 || v > 1.01); let J = S.simplify(new Uint32Array(I), new Float32Array(P), 3, n * 3, .3, [])[0]; for (const e of [.6, 1]) if (J.length > n * 4.5) J = S.simplify(J, new Float32Array(P), 3, n * 3, e, ['Prune'])[0];
    const mp = new Map(), V = [], idx = []; for (const v of J) { if (!mp.has(v)) { mp.set(v, V.length); V.push(v); } idx.push(mp.get(v)); }
    const b = Buffer.alloc(V.length * 13 + idx.length * 2 + 1); let o = 0; for (const v of V) for (let c = 0; c < 3; c++) { b.writeInt16LE(Math.round((P[v * 3 + c] - mid[c]) * k * 12000), o); o += 2; } for (const v of V) for (let c = 0; c < 2; c++) { b.writeUInt16LE(Math.round(Math.min(1, Math.max(0, T[v * 2 + c])) * 65535), o); o += 2; } for (const v of V) for (let c = 0; c < 3; c++) b.writeInt8(Math.round(N[v * 3 + c] * 127), o++); o += o % 2; for (const i of idx) { b.writeUInt16LE(i, o); o += 2; }
    out[id] = [cell, V.length, idx.length, b.toString('base64')]; const tx = j.materials[j.meshes[j.nodes.find(n => n.mesh !== undefined).mesh].primitives[0].material], im = t => path.join(d, 'textures', path.basename(j.images[j.textures[t.index].source].uri)); cells.push([im(tx.pbrMetallicRoughness.baseColorTexture), im(tx.normalTexture), im(tx.pbrMetallicRoughness.metallicRoughnessTexture)]);
    console.log(id, I.length / 3, '->', idx.length / 3, 'tris', V.length, 'verts', bad ? 'UV OUTSIDE 0..1' : '');
  });
  const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'atlas')); fs.writeFileSync(path.join(tmp, 'c.json'), JSON.stringify(cells));
  execFileSync('python3', ['-I', '-c', `
import json,sys
from PIL import Image
d=sys.argv[1];C=json.load(open(d+'/c.json'));a=Image.new('RGB',(2048,2048));n=Image.new('RGB',(2048,2048),(128,128,200))
for i,(c,m,r) in enumerate(C):
    p=(i%4*512,i//4*512);a.paste(Image.open(c).convert('RGB').resize((512,512),1),p);m=Image.open(m).convert('RGB').resize((512,512),1).split();r=Image.open(r).convert('RGB').resize((512,512),1).split();ao=r[0].point(lambda v:v)
    n.paste(Image.merge('RGB',(m[0],m[1],r[1])),p);k=a.crop((*p,p[0]+512,p[1]+512));a.paste(Image.composite(k,k.point(lambda v:int(v*.45)),ao),p)
a.save(d+'/a.jpg',quality=86,optimize=True);n.save(d+'/n.jpg',quality=86,subsampling=0,optimize=True)`, tmp]);
  const u = f => 'data:image/jpeg;base64,' + fs.readFileSync(path.join(tmp, f)).toString('base64');
  fs.writeFileSync(path.join(__dirname, '..', 'scans.js'), `// Photo-scanned props from Poly Haven (polyhaven.com), CC0, cut down by tools/scans.js. id: [atlas cell, vertices, indices, data].\nconst SCANS = {\n${Object.entries(out).map(([k, v]) => `  ${k}: ${JSON.stringify(v)}`).join(',\n')}\n};\nTEX.scan = { c: '${u('a.jpg')}', n: '${u('n.jpg')}' };\n`); fs.rmSync(tmp, { recursive: true }); console.log('scans.js', fs.statSync(path.join(__dirname, '..', 'scans.js')).size >> 10, 'KB');
})();
