// Bakes the unit sculpts in units.src.js to ../units.js. Each paint group is a smooth union of simple solids;
// it is meshed with surface nets, snapped to the true surface, simplified, and given baked occlusion and edge wear.
// Usage: npm i meshoptimizer@0.22.0 && node sculpt.js [id ...]
const fs = require('fs'), path = require('path');
const { hypot, min, max, abs, sin, cos, sqrt, floor, ceil } = Math, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const smin = (a, b, k) => { if (k <= 0) return min(a, b); const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; }, smax = (a, b, k) => -smin(-a, -b, k);
class Prim {
  constructor(f, lo, hi) { this.f = f; this.lo = lo; this.hi = hi; this.mir = true; this.L = 0; this.hip = 0; this.w = 0; }
  leg(hip, s = 1) { this.L = s; this.hip = hip; return this; } wing() { this.w = 1; return this; } solo() { this.mir = false; return this; }
  above(y, k = .03) { const f = this.f; this.f = (x, Y, z) => smax(f(x, Y, z), y - Y, k); return this; } below(y, k = .03) { const f = this.f; this.f = (x, Y, z) => smax(f(x, Y, z), Y - y, k); return this; }
  front(z0, k = .03) { const f = this.f; this.f = (x, y, z) => smax(f(x, y, z), z0 - z, k); return this; } back(z0, k = .03) { const f = this.f; this.f = (x, y, z) => smax(f(x, y, z), z - z0, k); return this; }
  minus(q, k = .02) { const f = this.f, g = q.f; this.f = (x, y, z) => smax(f(x, y, z), -g(x, y, z), k); return this; }
  shell(t) { const f = this.f; this.f = (x, y, z) => abs(f(x, y, z)) - t; return this; }
  rot(rx = 0, ry = 0, rz = 0, c = [0, 0, 0]) { const f = this.f, a = cos(rx), b = sin(rx), d = cos(ry), e = sin(ry), g = cos(rz), h = sin(rz); // applied x, then y, then z about c
    const inv = (x, y, z) => { let X = x * g + y * h, Y = -x * h + y * g, Z = z; let X2 = X * d - Z * e, Z2 = X * e + Z * d; return [X2, Y * a + Z2 * b, -Y * b + Z2 * a]; }, fw = (x, y, z) => { let Y = y * a - z * b, Z = y * b + z * a; let X = x * d + Z * e; Z = -x * e + Z * d; return [X * g - Y * h, X * h + Y * g, Z]; };
    this.f = (x, y, z) => { const q = inv(x - c[0], y - c[1], z - c[2]); return f(q[0] + c[0], q[1] + c[1], q[2] + c[2]); }; const lo = [9, 9, 9], hi = [-9, -9, -9]; for (let i = 0; i < 8; i++) { const q = fw(...[0, 1, 2].map(k => (i >> k & 1 ? this.hi : this.lo)[k] - c[k])); for (let k = 0; k < 3; k++) { lo[k] = min(lo[k], q[k] + c[k]); hi[k] = max(hi[k], q[k] + c[k]); } } this.lo = lo; this.hi = hi; return this; }
}
const pt = (a, r) => a.map(v => v - r), pq = (a, r) => a.map(v => v + r);
const K = {
  el: (x, y, z, a, b = a, c = a) => new Prim((X, Y, Z) => { X -= x; Y -= y; Z -= z; const k0 = hypot(X / a, Y / b, Z / c), k1 = hypot(X / a / a, Y / b / b, Z / c / c); return k1 < 1e-6 ? -min(a, b, c) : k0 * (k0 - 1) / k1; }, [x - a, y - b, z - c], [x + a, y + b, z + c]),
  cap: (a, b, r, s = r) => { const d = b.map((v, i) => v - a[i]), L = d[0] * d[0] + d[1] * d[1] + d[2] * d[2]; return new Prim((x, y, z) => { x -= a[0]; y -= a[1]; z -= a[2]; const h = cl((x * d[0] + y * d[1] + z * d[2]) / L); return hypot(x - d[0] * h, y - d[1] * h, z - d[2] * h) - r + (r - s) * h; }, a.map((v, i) => min(v - r, b[i] - s)), a.map((v, i) => max(v + r, b[i] + s))); },
  // rounded box, optional taper: top is (1 + t) times the bottom
  box: (x, y, z, w, h, d, r = .03, t = 0) => { r = min(r, w * .49, h * .49, d * .49); const m = max(1, 1 + t); return new Prim((X, Y, Z) => { X -= x; Y -= y; Z -= z; const k = 1 + t * cl(Y / h + .5, 0, 1); const qx = abs(X) / k - w / 2 + r, qy = abs(Y) - h / 2 + r, qz = abs(Z) / k - d / 2 + r; return hypot(max(qx, 0), max(qy, 0), max(qz, 0)) + min(max(qx, qy, qz), 0) - r; }, [x - w / 2 * m, y - h / 2, z - d / 2 * m], [x + w / 2 * m, y + h / 2, z + d / 2 * m]); },
  // rounded cylinder from a to b
  cyl: (a, b, R, r = .015) => { const d = b.map((v, i) => v - a[i]), L = hypot(...d), u = d.map(v => v / L); r = min(r, R * .9, L * .45); return new Prim((x, y, z) => { x -= a[0]; y -= a[1]; z -= a[2]; const h = x * u[0] + y * u[1] + z * u[2], q = sqrt(max(0, x * x + y * y + z * z - h * h)) - R + r, v = abs(h - L / 2) - L / 2 + r; return hypot(max(q, 0), max(v, 0)) + min(max(q, v), 0) - r; }, a.map((v, i) => min(v, b[i]) - R), a.map((v, i) => max(v, b[i]) + R)); },
  tor: (x, y, z, R, r) => new Prim((X, Y, Z) => { X -= x; Y -= y; Z -= z; return hypot(hypot(X, Z) - R, Y) - r; }, [x - R - r, y - r, z - R - r], [x + R + r, y + r, z + R + r]),
  // curved horn through a, b, c, radius r0 to r1
  horn: (a, b, c, r0, r1 = .006, n = 9) => { const P = []; for (let i = 0; i <= n; i++) { const t = i / n, s = 1 - t; P.push([0, 1, 2].map(k => s * s * a[k] + 2 * s * t * b[k] + t * t * c[k])); } const R = i => r1 + (r0 - r1) * (1 - i / n) ** .8, S = P.slice(1).map((p, i) => K.cap(P[i], p, R(i), R(i + 1))); return new Prim((x, y, z) => { let d = 9; for (const q of S) { const v = q.f(x, y, z); if (v < d) d = v; } return d; }, [0, 1, 2].map(k => min(...P.map(p => p[k])) - r0), [0, 1, 2].map(k => max(...P.map(p => p[k])) + r0)); },
  // thin plate cut from a polygon in the ground plane; h(x, z) is its height, th its half thickness (thins to the tip)
  fin: (pts, h, th, tipX = 1) => { const xs = pts.map(p => p[0]), zs = pts.map(p => p[1]), hs = pts.map(p => h(p[0], p[1])), M = .08; return new Prim((x, y, z) => { let d = 1e9, s = 1; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [ax, az] = pts[i], [bx, bz] = pts[j], ex = bx - ax, ez = bz - az, wx = x - ax, wz = z - az, t = cl((wx * ex + wz * ez) / (ex * ex + ez * ez)); d = min(d, (wx - ex * t) ** 2 + (wz - ez * t) ** 2); const c1 = z >= az, c2 = z < bz, c3 = ex * wz > ez * wx; if (c1 && c2 && c3 || !c1 && !c2 && !c3) s = -s; } const T = th * (1 - .6 * cl(x / tipX)), q = s * sqrt(d) + T, v = abs(y - h(x, z)) * .85 - T * .4; return hypot(max(q, 0), max(v, 0)) + min(max(q, v), 0) - T * .6; }, [min(...xs) - M, min(...hs) - M, min(...zs) - M], [max(...xs) + M, max(...hs) + M, max(...zs) + M]); }
};
const evalP = (p, x, y, z) => p.f(p.mir ? abs(x) : x, y, z);
class Group {
  constructor(c, k, prims, cuts = []) { this.c = c; this.k = k; this.p = prims.flat(9); this.cuts = cuts.flat(9); }
  d(x, y, z) { let d = 9; for (const p of this.p) d = smin(d, evalP(p, x, y, z), this.k); for (const q of this.cuts) d = smax(d, -evalP(q, x, y, z), .012); return d; }
  grad(x, y, z, e = .003) { const g = [this.d(x + e, y, z) - this.d(x - e, y, z), this.d(x, y + e, z) - this.d(x, y - e, z), this.d(x, y, z + e) - this.d(x, y, z - e)], L = hypot(...g) || 1; return [g[0] / L, g[1] / L, g[2] / L, L / (2 * e)]; }
  anim(x, y, z) { let a = 9, b = 9, q = null, w = 0, dw = 9; for (const p of this.p) { const d = evalP(p, x, y, z); if (d < dw) { dw = d; w = p.w; } if (p.L) { if (d < a) { a = d; q = p; } } else b = min(b, d); } const t = q ? cl(.5 + .5 * (b - a) / max(this.k, .02)) : 0; return [q ? t * q.L * (q.mir && x < 0 ? -1 : 1) : 0, q ? q.hip : 0, w]; }
  get still() { return this.p.every(p => !p.L && !p.w); }
}
function net(G, h) { // surface nets, skipping empty blocks
  const lo = [9, 9, 9], hi = [-9, -9, -9]; for (const p of G.p) for (let k = 0; k < 3; k++) { lo[k] = min(lo[k], p.lo[k]); hi[k] = max(hi[k], p.hi[k]); if (!k && p.mir) { lo[0] = min(lo[0], -p.hi[0]); hi[0] = max(hi[0], p.hi[0], -p.lo[0]); } }
  const B = 4, n = lo.map((v, k) => ceil((hi[k] - v + 6 * h) / h / B) * B + 1), o = lo.map(v => v - 3 * h), [nx, ny, nz] = n, V = new Float32Array(nx * ny * nz).fill(1), at = (i, j, k) => i + nx * (j + ny * k), R = B * h * 1.9;
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) { const d = G.d(o[0] + (i + 1.5) * h, o[1] + (j + 1.5) * h, o[2] + (k + 1.5) * h), far = abs(d) > R; for (let c = k; c < min(k + B, nz); c++) for (let b = j; b < min(j + B, ny); b++) for (let a = i; a < min(i + B, nx); a++) V[at(a, b, c)] = far ? d : G.d(o[0] + a * h, o[1] + b * h, o[2] + c * h); }
  const id = new Int32Array(nx * ny * nz).fill(-1), P = [], I = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { let m = 0; const v = []; for (let q = 0; q < 8; q++) { const x = V[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; v.push(x); if (x < 0) m |= 1 << q; } if (!m || m === 255) continue; let X = 0, Y = 0, Z = 0, c = 0; for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b) && (v[a] < 0) !== (v[a | b] < 0)) { const t = v[a] / (v[a] - v[a | b]); X += (a & 1) + (b === 1 ? t : 0); Y += (a >> 1 & 1) + (b === 2 ? t : 0); Z += (a >> 2) + (b === 4 ? t : 0); c++; } id[at(i, j, k)] = P.length / 3; P.push(o[0] + (i + X / c) * h, o[1] + (j + Y / c) * h, o[2] + (k + Z / c) * h); }
  const quad = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; f ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const s = V[at(i, j, k)] < 0; if (s !== V[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], s); if (s !== V[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], s); if (s !== V[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], s); }
  for (let i = 0; i < P.length; i += 3) for (let r = 0; r < 3; r++) { const d = G.d(P[i], P[i + 1], P[i + 2]), g = G.grad(P[i], P[i + 1], P[i + 2]), t = cl(d / max(g[3], .4), -h * .6, h * .6); P[i] -= g[0] * t; P[i + 1] -= g[1] * t; P[i + 2] -= g[2] * t; }
  return [new Float32Array(P), new Uint32Array(I)];
}
async function main() {
  let S; for (const m of ['meshoptimizer', process.env.MESHOPT].filter(Boolean)) try { const q = require(m); S = q.MeshoptSimplifier || q; break; } catch { } if (!S) throw Error('Run npm i meshoptimizer@0.22.0 first'); await S.ready;
  const src = require('./units.src.js')(K, (c, k, p, u) => new Group(c, k, p, u)), only = process.argv.slice(2), out = path.join(__dirname, 'baked'); fs.mkdirSync(out, { recursive: true });
  for (const id in src) {
    if (only.length && !only.some(o => id.startsWith(o))) continue; const { h, n, g: groups } = src[id], all = (x, y, z) => { let d = 9; for (const g of groups) d = min(d, g.d(x, y, z)); return d; }, parts = [], area = [];
    for (const G of groups) { let [P, I] = net(G, h); if (G.still) { const hid = i => groups.some(q => q !== G && q.still && q.d(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]) < -.012); const H = new Map(), hd = i => { if (!H.has(i)) H.set(i, hid(i)); return H.get(i); }, J = []; for (let i = 0; i < I.length; i += 3) if (!(hd(I[i]) && hd(I[i + 1]) && hd(I[i + 2]))) J.push(I[i], I[i + 1], I[i + 2]); I = new Uint32Array(J); } parts.push([G, P, I]); area.push(I.length); }
    const tot = area.reduce((a, b) => a + b, 0), lods = [n, n / 4 | 0].map((N, L) => parts.map(([G, P, I]) => {
      const tgt = max(L ? 90 : 240, ceil(N * I.length / tot)) * 3, J = tgt < I.length ? S.simplify(I, P, 3, tgt - tgt % 3, L ? .2 : .04, [])[0] : I, mp = new Map(), idx = [], pos = [], nor = [], sh = [], an = [];
      for (const v of J) { let k = mp.get(v); if (k === undefined) { mp.set(v, k = mp.size); const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], g = G.grad(x, y, z); let ao = 0, w = 1; for (const t of [.03, .07, .14, .26]) { ao += w * max(0, t - all(x + g[0] * t, y + g[1] * t, z + g[2] * t)) / t; w *= .72; } const e = .022, cv = cl((G.d(x + e, y, z) + G.d(x - e, y, z) + G.d(x, y + e, z) + G.d(x, y - e, z) + G.d(x, y, z + e) + G.d(x, y, z - e)) / e / 2.2 - .55, -.5, 1); pos.push(x, y, z); nor.push(g[0], g[1], g[2]); sh.push(cl(1 - ao * .42, .12), cv); an.push(...G.anim(x, y, z)); } idx.push(k); }
      return { c: G.c, pos, nor, sh, an, idx };
    }));
    const pack = L => L.map(m => { const nv = m.pos.length / 3, b = Buffer.alloc(nv * 14 + m.idx.length * 2); let o = 0; for (const v of m.pos) { b.writeInt16LE(Math.round(v * 8192), o); o += 2; } for (const v of m.nor) b.writeInt8(Math.round(v * 127), o++); for (let i = 0; i < nv; i++) { b.writeUInt8(Math.round(m.sh[i * 2] * 255), o++); b.writeInt8(Math.round(m.sh[i * 2 + 1] * 127), o++); } for (let i = 0; i < nv; i++) { b.writeInt8(Math.round(m.an[i * 3] * 127), o++); b.writeUInt8(Math.round(m.an[i * 3 + 1] * 80), o++); b.writeUInt8(m.an[i * 3 + 2], o++); } for (const v of m.idx) { b.writeUInt16LE(v, o); o += 2; } return [m.c, nv, m.idx.length, b.subarray(0, o).toString('base64')]; });
    fs.writeFileSync(path.join(out, id + '.json'), JSON.stringify(lods.map(pack))); console.log(id, lods.map(l => l.reduce((a, m) => a + m.idx.length / 3, 0)).join(' / '), 'tris from', tot / 3);
  }
}
if (process.argv[2] === 'join') { const d = path.join(__dirname, 'baked'), o = fs.readdirSync(d).sort().map(f => `  ${f.slice(0, -5)}: ${fs.readFileSync(path.join(d, f))}`); fs.writeFileSync(path.join(__dirname, '..', 'units.js'), '// Baked by tools/sculpt.js from tools/units.src.js. Per unit: [full, light] detail, each a list of [paint, vertices, indices, data].\nconst UNITS = {\n' + o.join(',\n') + '\n};\n'); console.log('units.js', fs.statSync(path.join(__dirname, '..', 'units.js')).size); } else main();
