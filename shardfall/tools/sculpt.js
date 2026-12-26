// Bakes the unit sculpts in units.src.js to ../units.js. Each paint group is a smooth union of simple solids;
// it is meshed with surface nets, snapped to the true surface, simplified, and given baked occlusion and edge wear.
// Usage: npm i meshoptimizer@0.22.0 && node sculpt.js [id ...]
const fs = require('fs'), path = require('path');
const { hypot, min, max, abs, sin, cos, sqrt, floor, ceil } = Math, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const smin = (a, b, k) => { if (k <= 0) return min(a, b); const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; }, smax = (a, b, k) => -smin(-a, -b, k);
class Prim {
  constructor(f, lo, hi) { this.f = f; this.lo = lo; this.hi = hi; this.mir = true; this.L = 0; this.hip = 0; this.w = 0; }
  leg(hip, s = 1) { this.L = s; this.hip = hip; return this; } wing() { this.w = 1; return this; } solo() { this.mir = false; return this; } mv(m) { this.m = m; return this; }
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
// nothing real is perfectly regular. sag: [amount, frequency] bends the whole form, one shared field per model so parts stay joined;
// dent: [amount, frequency] knocks the surface in; chip: eats worn edges
const hsh = (i, j, k) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1274126177) | 0; h = Math.imul(h ^ h >>> 13, 1103515245); return ((h ^ h >>> 16) >>> 0) / 4294967295; };
const vn3 = (x, y, z) => { const i = floor(x), j = floor(y), k = floor(z), f = v => v * v * (3 - 2 * v), a = f(x - i), b = f(y - j), c = f(z - k), L = (p, q, t) => p + (q - p) * t; return L(L(L(hsh(i, j, k), hsh(i + 1, j, k), a), L(hsh(i, j + 1, k), hsh(i + 1, j + 1, k), a), b), L(L(hsh(i, j, k + 1), hsh(i + 1, j, k + 1), a), L(hsh(i, j + 1, k + 1), hsh(i + 1, j + 1, k + 1), a), b), c); };
let AGE = null;
const evalP = (p, x, y, z) => p.f(p.mir ? abs(x) : x, y, z);
class Group {
  constructor(c, k, prims, cuts = []) { this.c = c; this.k = k; this.p = prims.flat(9); this.cuts = cuts.flat(9); }
  // one mesh per moving part, so a turret or a fan can turn on its own
  split() { const M = new Map(); for (const p of this.p) { if (!M.has(p.m)) M.set(p.m, []); M.get(p.m).push(p); } return [...M].map(([m, p]) => { const g = new Group(this.c, this.k, p, this.cuts); g.m = m; return g; }); }
  d(x, y, z) {
    if (!AGE) return this.d0(x, y, z); const { sag: [a, f], dent: [b, g], sd } = AGE, up = cl(y * 3 + .15), X = x * f + sd, Y = y * f, Z = z * f;
    const d = this.d0(x + (vn3(X, Y, Z) - .5) * a * up, y + (vn3(X + 31, Y, Z) - .5) * a * .7 * up, z + (vn3(X, Y + 17, Z + 9) - .5) * a * up); if (abs(d) > .12 || this.c[0] === 'G') return d;
    const n = vn3(x * g + sd, y * g, z * g), m = vn3(x * g * 2.7, y * g * 2.7 + sd, z * g * 2.7); return d + b * (cl((n - .5) * 2.6) + .35 * cl((m - .55) * 2.6));
  }
  d0(x, y, z) { let d = 9; for (const p of this.p) d = smin(d, evalP(p, x, y, z), this.k); for (const q of this.cuts) d = smax(d, -evalP(q, x, y, z), .012); return d; }
  grad(x, y, z, e = .003) { const g = [this.d(x + e, y, z) - this.d(x - e, y, z), this.d(x, y + e, z) - this.d(x, y - e, z), this.d(x, y, z + e) - this.d(x, y, z - e)], L = hypot(...g) || 1; return [g[0] / L, g[1] / L, g[2] / L, L / (2 * e)]; }
  anim(x, y, z) { let a = 9, b = 9, q = null, w = 0, dw = 9; for (const p of this.p) { const d = evalP(p, x, y, z); if (d < dw) { dw = d; w = p.w; } if (p.L) { if (d < a) { a = d; q = p; } } else b = min(b, d); } const t = q ? cl(.5 + .5 * (b - a) / max(this.k, .02)) : 0; return [q ? t * q.L * (q.mir && x < 0 ? -1 : 1) : 0, q ? q.hip : 0, w]; }
  get still() { return this.p.every(p => !p.L && !p.w && !p.m); }
}
function net(G, h) { // surface nets, skipping empty blocks
  const lo = [9, 9, 9], hi = [-9, -9, -9]; for (const p of G.p) for (let k = 0; k < 3; k++) { lo[k] = min(lo[k], p.lo[k]); hi[k] = max(hi[k], p.hi[k]); if (!k && p.mir) { lo[0] = min(lo[0], -p.hi[0]); hi[0] = max(hi[0], p.hi[0], -p.lo[0]); } }
  if (AGE) for (let k = 0; k < 3; k++) { lo[k] -= AGE.sag[0] * .5; hi[k] += AGE.sag[0] * .5; }
  const B = 4, n = lo.map((v, k) => ceil((hi[k] - v + 6 * h) / h / B) * B + 1), o = lo.map(v => v - 3 * h), [nx, ny, nz] = n, V = new Float32Array(nx * ny * nz).fill(1), at = (i, j, k) => i + nx * (j + ny * k), R = B * h * 1.9;
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) { const d = G.d(o[0] + (i + 1.5) * h, o[1] + (j + 1.5) * h, o[2] + (k + 1.5) * h), far = abs(d) > R; for (let c = k; c < min(k + B, nz); c++) for (let b = j; b < min(j + B, ny); b++) for (let a = i; a < min(i + B, nx); a++) V[at(a, b, c)] = far ? d : G.d(o[0] + a * h, o[1] + b * h, o[2] + c * h); }
  const id = new Int32Array(nx * ny * nz).fill(-1), P = [], I = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { let m = 0; const v = []; for (let q = 0; q < 8; q++) { const x = V[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; v.push(x); if (x < 0) m |= 1 << q; } if (!m || m === 255) continue; let X = 0, Y = 0, Z = 0, c = 0; for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b) && (v[a] < 0) !== (v[a | b] < 0)) { const t = v[a] / (v[a] - v[a | b]); X += (a & 1) + (b === 1 ? t : 0); Y += (a >> 1 & 1) + (b === 2 ? t : 0); Z += (a >> 2) + (b === 4 ? t : 0); c++; } id[at(i, j, k)] = P.length / 3; P.push(o[0] + (i + X / c) * h, o[1] + (j + Y / c) * h, o[2] + (k + Z / c) * h); }
  const quad = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; f ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const s = V[at(i, j, k)] < 0; if (s !== V[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], s); if (s !== V[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], s); if (s !== V[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], s); }
  for (let i = 0; i < P.length; i += 3) for (let r = 0; r < 3; r++) { const d = G.d(P[i], P[i + 1], P[i + 2]), g = G.grad(P[i], P[i + 1], P[i + 2]), t = cl(d / max(g[3], .4), -h * .6, h * .6); P[i] -= g[0] * t; P[i + 1] -= g[1] * t; P[i + 2] -= g[2] * t; }
  return [new Float32Array(P), new Uint32Array(I)];
}
// one kit part (see buildings.src.js) as a distance field
function solid([sh, c, sx, sy, sz, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0], fl) {
  const s = sh[0], T0 = .062, m = v => max(v, T0); if (s === 'b' || s === 'c') { sx = m(sx); sy = m(sy); sz = m(sz); } const a = sx / 2, b = sy / 2, d = sz / 2, R = (a + d) / 2; let q, e = [a, b, d]; // T0: thinnest wall the mesher can hold
  const frus = (r0, r1, h, rd) => (X, Y, Z) => { r0 -= 0; const p = hypot(X, Z), A = r0 - rd, B = max(.001, r1 - rd), H = h - rd, k2x = B - A, k2y = 2 * H, cx = p - min(p, Y < 0 ? A : B), cy = abs(Y) - H, u = cl(((B - p) * k2x + (H - Y) * k2y) / (k2x * k2x + k2y * k2y)), dx = p - B + k2x * u, dy = Y - H + k2y * u, sg = dx < 0 && cy < 0 ? -1 : 1; return sg * sqrt(min(cx * cx + cy * cy, dx * dx + dy * dy)) - rd; };
  const tb = (t, r) => K.box(0, 0, 0, sx, sy, sz, r, t - 1).f, rd = min(.05, min(a, b, d) * .45);
  if (s === 'b') q = tb(1, min(rd, .03)); else if (s === 'd') q = tb(.75, rd); else if (s === 'p') q = tb(.42, rd * .7);
  else if (s === 'c') { const f = frus(1, 1, b, 0); q = (X, Y, Z) => { const w = hypot(X / a, Z / d), dx = (w - 1) * min(a, d) + rd * .6, dy = abs(Y) - b + rd * .6; return min(max(dx, dy), 0) + hypot(max(dx, 0), max(dy, 0)) - rd * .6; }; }
  else if (s === 't') q = frus(R, R * .64, b, rd * .7); else if (s === 'k') q = frus(R, .012, b, .006);
  else if (s === 'h') q = (X, Y, Z) => { X = abs(X); Z = abs(Z); const r = .866 * R * .985 - rd, hx = max(Z * .866 + X * .5, X) - r, hy = abs(Y) - b + rd; return min(max(hx, hy), 0) + hypot(max(hx, 0), max(hy, 0)) - rd; };
  else if (s === 's') q = K.el(0, 0, 0, a, b, d).f; else if (s === 'e') { const f = K.el(0, 0, 0, a, b, d).f; q = (X, Y, Z) => smax(f(X, Y, Z), -Y, .02); e = [a, b, d]; }
  else if (s === 'u') { const f = K.el(0, 0, 0, a, b, d).f; q = (X, Y, Z) => smax(abs(f(X, Y, Z) + .035) - .035, Y - b * .05, .012); }
  else if (s === 'v') { const pr = K.horn([0, -b, 0], [0, 0, 0], [0, b, 1.6 * sz], R, .045 * (sx + sz) / 2, 10); q = pr.f; e = [a + .05, b + .05, 1.6 * sz + R]; }
  else if (s === 'o') { const g = hypot(1 / a, 1 / b, 1 / d); q = (X, Y, Z) => (abs(X) / a + abs(Y) / b + abs(Z) / d - 1) / g; }
  else if (s === 'r') { const ra = max(.055 * sx, .035), rb = max(.055 * sz, .035); q = (X, Y, Z) => { const u = hypot(X, Y) - a, k0 = hypot(u / ra, Z / rb), k1 = hypot(u / ra / ra, Z / rb / rb); return k1 < 1e-6 ? -min(ra, rb) : k0 * (k0 - 1) / k1; }; e = [a + ra, a + ra, rb]; }
  else throw Error('shape ' + s);
  // three.js Euler XYZ: v' = Rx Ry Rz v
  const A = cos(rx), B = sin(rx), C = cos(ry), D = sin(ry), E = cos(rz), F = sin(rz), r = [C * E, -C * F, D, A * F + B * E * D, A * E - B * F * D, -B * C, B * F - A * E * D, B * E + A * F * D, A * C];
  const w = [0, 1, 2].map(i => abs(r[i * 3]) * e[0] + abs(r[i * 3 + 1]) * e[1] + abs(r[i * 3 + 2]) * e[2] + .01), o = [x, y, z];
  const p = new Prim((X, Y, Z) => { X -= x; if (fl) X = -X - 2 * x; Y -= y; Z -= z; return q(r[0] * X + r[3] * Y + r[6] * Z, r[1] * X + r[4] * Y + r[7] * Z, r[2] * X + r[5] * Y + r[8] * Z); }, o.map((v, i) => (fl && !i ? -v : v) - w[i]), o.map((v, i) => (fl && !i ? -v : v) + w[i])); return p.solo();
}
function building(id, parts0) {
  // settle every part a little off true: grown things most, welded steel less, cut stone and gold least
  let sd = 0; for (const c of id) sd = sd * 31 + c.charCodeAt(0) | 0; const rnd = () => hsh(sd = sd + 1 | 0, 7, 3) - .5, J = { v: [.05, .035, .05], m: [.30, .07, .28], a: [.035, .02, .035] }[id[0]];
  const parts = parts0.flatMap(p => p[11] ? [Object.assign(p.slice(0, 11), { mv: p.mv }), Object.assign([p, 1], { mv: p.mv })] : [p]).map(p => { const fl = p.length === 2, q = (fl ? p[0] : p).slice(0, 11); while (q.length < 11) q.push(0); const done = () => Object.assign([...q, fl], { mv: p.mv }); if (q[2] > 2.2 || q[4] > 2.2) return done(); const thin = min(q[2], q[3], q[4]) < .07 ? .35 : 1; for (const i of [2, 3, 4]) q[i] *= 1 + rnd() * J[0]; for (const i of [5, 7]) q[i] += rnd() * J[1] * thin; for (const i of [8, 9, 10]) q[i] += rnd() * J[2] * thin; return done(); }); // same-paint solids weld together with a small bead; everything is halved to fit 16-bit positions
  const by = new Map(); for (const p of parts) for (const f of [p[11] ? 1 : 0]) { if (!by.has(p[1])) by.set(p[1], []); by.get(p[1]).push(solid(p, f).mv(p.mv)); }
  const org = id[0] === 'm', g = [...by].map(([c, L]) => new Group(c, c[0] === 'G' ? 0 : org ? .16 : .022, L)), ext = max(...g.flatMap(G => G.p.flatMap(p => [p.hi[0] - p.lo[0], p.hi[2] - p.lo[2]]))); return { h: ext > 3.4 ? .036 : ext > 2.4 ? .031 : .026, n: ext > 3.4 ? 17000 : 12500, g, half: 1, far: 1, age: { v: { sag: [.07, .9], dent: [.022, 2.2] }, m: { sag: [.42, .85], dent: [.05, 1.9] }, a: { sag: [.045, .8], dent: [.026, 2.6] } }[id[0]] };
}
async function main() {
  let S; for (const m of ['meshoptimizer', process.env.MESHOPT].filter(Boolean)) try { const q = require(m); S = q.MeshoptSimplifier || q; break; } catch { } if (!S) throw Error('Run npm i meshoptimizer@0.22.0 first'); await S.ready;
  const src = require('./units.src.js')(K, (c, k, p, u) => new Group(c, k, p, u)), bs = require('./buildings.src.js')(), only = process.argv.slice(2), out = path.join(__dirname, 'baked'); fs.mkdirSync(out, { recursive: true });
  for (const id in bs) src[id] = () => building(id, bs[id]);
  for (const id in src) {
    if (only.length && !only.some(o => id.startsWith(o))) continue; if (typeof src[id] === 'function') src[id] = src[id](); const { h, n, g: whole, half, far, age = { v: { sag: [.012, 2.5], dent: [.008, 6] }, m: { sag: [.075, 2.6], dent: [.014, 5.5] }, a: { sag: [.012, 2.5], dent: [.006, 6] } }[id[0]] } = src[id], groups = whole.flatMap(G => G.split()), sd0 = AGE = { ...age, sd: id.length * 7 + id.charCodeAt(2) }, all = (x, y, z) => { let d = 9; for (const g of groups) d = min(d, g.d(x, y, z)); return d; }, parts = [], area = [];
    for (const G of groups) { let [P, I] = net(G, h); if (G.still) { const hid = i => groups.some(q => q !== G && q.still && q.d(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]) < -.012); const H = new Map(), hd = i => { if (!H.has(i)) H.set(i, hid(i)); return H.get(i); }, J = []; for (let i = 0; i < I.length; i += 3) if (!(hd(I[i]) && hd(I[i + 1]) && hd(I[i + 2]))) J.push(I[i], I[i + 1], I[i + 2]); I = new Uint32Array(J); } parts.push([G, P, I]); area.push(I.length); }
    const tot = area.reduce((a, b) => a + b, 0), lods = [n, n / 4 | 0].map((N, L) => parts.map(([G, P, I]) => {
      const tgt = max(G.m ? (L ? 16 : 56) : L ? 60 : 180, ceil(N * I.length / tot)) * 3, J = tgt < I.length ? S.simplify(I, P, 3, tgt - tgt % 3, L ? .2 : .04, [])[0] : I, mp = new Map(), idx = [], pos = [], nor = [], sh = [], an = [];
      for (const v of J) { let k = mp.get(v); if (k === undefined) { mp.set(v, k = mp.size); const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], g = G.grad(x, y, z); let ao = 0, w = 1; for (const t of far ? [.05, .14, .32, .7] : [.03, .07, .14, .26]) { ao += w * max(0, t - all(x + g[0] * t, y + g[1] * t, z + g[2] * t)) / t; w *= .72; } const e = .022, cv = cl((G.d(x + e, y, z) + G.d(x - e, y, z) + G.d(x, y + e, z) + G.d(x, y - e, z) + G.d(x, y, z + e) + G.d(x, y, z - e)) / e / 2.2 - .55, -.5, 1); pos.push(x, y, z); nor.push(g[0], g[1], g[2]); sh.push(cl(1 - ao * .42, .12), cv); an.push(...G.anim(x, y, z)); } idx.push(k); }
      return { c: G.c, m: G.m, pos, nor, sh, an, idx };
    }));
    const pack = L => L.map((m, gi) => { const nv = m.pos.length / 3, b = Buffer.alloc(nv * 14 + m.idx.length * 2); let o = 0; for (const v of m.pos) { b.writeInt16LE(Math.round(v * (half ? 4096 : 8192)), o); o += 2; } for (const v of m.nor) b.writeInt8(Math.round(v * 127), o++); for (let i = 0; i < nv; i++) { b.writeUInt8(Math.round(m.sh[i * 2] * 255), o++); b.writeInt8(Math.round(m.sh[i * 2 + 1] * 127), o++); } for (let i = 0; i < nv; i++) { b.writeInt8(Math.round(m.an[i * 3] * 127), o++); b.writeUInt8(Math.round(m.an[i * 3 + 1] * 80), o++); b.writeUInt8(m.an[i * 3 + 2], o++); } for (const v of m.idx) { b.writeUInt16LE(v, o); o += 2; } return [m.c, nv, m.idx.length, b.subarray(0, o).toString('base64'), ...(m.m ? [m.m] : [])]; });
    fs.writeFileSync(path.join(out, id + '.json'), JSON.stringify(lods.map(pack))); console.log(id, lods.map(l => l.reduce((a, m) => a + m.idx.length / 3, 0)).join(' / '), 'tris from', tot / 3);
  }
}
if (process.argv[2] === 'join') { const d = path.join(__dirname, 'baked'), o = fs.readdirSync(d).sort().map(f => `  ${f.slice(0, -5)}: ${fs.readFileSync(path.join(d, f))}`); fs.writeFileSync(path.join(__dirname, '..', 'units.js'), '// Baked by tools/sculpt.js from tools/units.src.js. Per unit: [full, light] detail, each a list of [paint, vertices, indices, data].\nconst UNITS = {\n' + o.join(',\n') + '\n};\n'); console.log('units.js', fs.statSync(path.join(__dirname, '..', 'units.js')).size); } else main();
