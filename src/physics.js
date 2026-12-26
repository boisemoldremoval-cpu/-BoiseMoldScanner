// Small purpose-built collision world: boxes at any angle, upright cylinders and pyramids, on top of the height map.
import { height } from './terrain.js';
import { clamp } from './util.js';
const S = 4, key = (i, j) => (i + 512) * 1024 + (j + 512);
export class Physics {
  constructor() { this.grid = new Map(); this.stamp = 0; }
  // axes: columns of the rotation matrix, as three [x,y,z] arrays
  box(x, y, z, hx, hy, hz, axes, owner) {
    const a = axes || [[1, 0, 0], [0, 1, 0], [0, 0, 1]], e = i => Math.abs(a[0][i]) * hx + Math.abs(a[1][i]) * hy + Math.abs(a[2][i]) * hz;
    return this.add({ t: 0, x, y, z, h: [hx, hy, hz], a, owner, b: [x - e(0), y - e(1), z - e(2), x + e(0), y + e(1), z + e(2)] });
  }
  cyl(x, z, y0, y1, r, owner) { return this.add({ t: 1, x, z, y0, y1, r, owner, b: [x - r, y0, z - r, x + r, y1, z + r] }); }
  pyr(x, y, z, w, H, owner) { return this.add({ t: 2, x, y, z, w, H, owner, b: [x - w, y - .1, z - w, x + w, y + H + .1, z + w] }); }
  add(c) {
    c.s = 0; c.k = [];
    for (let i = Math.floor(c.b[0] / S); i <= Math.floor(c.b[3] / S); i++) for (let j = Math.floor(c.b[2] / S); j <= Math.floor(c.b[5] / S); j++) { const k = key(i, j); c.k.push(k); let l = this.grid.get(k); if (!l) this.grid.set(k, l = []); l.push(c); }
    return c;
  }
  remove(c) { for (const k of c.k) { const l = this.grid.get(k), i = l ? l.indexOf(c) : -1; if (i >= 0) { l[i] = l[l.length - 1]; l.pop(); } } }
  // Push a sphere out of c. Returns null or [nx,ny,nz,depth]
  sphere(c, x, y, z, r) {
    if (x + r < c.b[0] || x - r > c.b[3] || y + r < c.b[1] || y - r > c.b[4] || z + r < c.b[2] || z - r > c.b[5]) return null;
    if (c.t === 0) {
      const dx = x - c.x, dy = y - c.y, dz = z - c.z, a = c.a, h = c.h, l = [0, 1, 2].map(i => dx * a[i][0] + dy * a[i][1] + dz * a[i][2]), q = l.map((v, i) => clamp(v, -h[i], h[i]));
      const e = [l[0] - q[0], l[1] - q[1], l[2] - q[2]], d2 = e[0] * e[0] + e[1] * e[1] + e[2] * e[2];
      let n, depth;
      if (d2 > 1e-9) { if (d2 >= r * r) return null; const d = Math.sqrt(d2); n = [e[0] / d, e[1] / d, e[2] / d]; depth = r - d; }
      else { let bi = 0, bd = 1e9; for (let i = 0; i < 3; i++) { const p = h[i] - Math.abs(l[i]); if (p < bd) { bd = p; bi = i; } } n = [0, 0, 0]; n[bi] = l[bi] < 0 ? -1 : 1; depth = bd + r; }
      return [n[0] * a[0][0] + n[1] * a[1][0] + n[2] * a[2][0], n[0] * a[0][1] + n[1] * a[1][1] + n[2] * a[2][1], n[0] * a[0][2] + n[1] * a[1][2] + n[2] * a[2][2], depth];
    }
    if (c.t === 1) {
      const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz) || 1e-4;
      if (y > c.y1) { const ox = d > c.r ? d - c.r : 0, oy = y - c.y1, q = Math.hypot(ox, oy); if (q >= r) return null; return ox ? [dx / d * ox / q, oy / q, dz / d * ox / q, r - q] : [0, 1, 0, r - oy]; }
      if (y < c.y0 || d >= c.r + r) return null; return [dx / d, 0, dz / d, c.r + r - d];
    }
    const dx = x - c.x, dz = z - c.z, m = Math.max(Math.abs(dx), Math.abs(dz)); if (m > c.w + r * .3) return null;
    const k = Math.hypot(c.w, c.H), ny = c.w / k, nh = c.H / k, d = (y - (c.y + c.H * (1 - m / c.w))) * ny; if (Math.abs(d) >= r + .1) return null;
    const s = d > -.05 ? 1 : -1, ax = Math.abs(dx) > Math.abs(dz);
    return [ax ? Math.sign(dx) * nh * s : 0, ny * s, ax ? 0 : Math.sign(dz) * nh * s, r + .1 - Math.abs(d)];
  }
  near(x, z, r, out) {
    const st = ++this.stamp; out.length = 0;
    for (let i = Math.floor((x - r) / S); i <= Math.floor((x + r) / S); i++) for (let j = Math.floor((z - r) / S); j <= Math.floor((z + r) / S); j++) { const l = this.grid.get(key(i, j)); if (l) for (const c of l) if (c.s !== st) { c.s = st; out.push(c); } }
    return out;
  }
  resolve(a) {
    const r = .38, tall = a.crouching ? 1.15 : 1.8, ys = [r, tall * .5, tall - r], list = this.near(a.pos.x, a.pos.z, 1, this.buf || (this.buf = []));
    for (let it = 0; it < 3; it++) {
      let any = false;
      for (const c of list) for (const oy of ys) {
        const n = this.sphere(c, a.pos.x, a.pos.y + oy, a.pos.z, r); if (!n) continue; any = true;
        if (n[1] > .55) { a.pos.y += Math.min(n[3] / n[1], .4); if (a.vel.y < 0) a.vel.y = 0; a.grounded = true; a.floor = c; }
        else {
          a.pos.x += n[0] * n[3]; a.pos.y += n[1] < -.5 ? n[1] * n[3] : 0; a.pos.z += n[2] * n[3];
          const v = a.vel.x * n[0] + a.vel.z * n[2]; if (v < 0) { a.vel.x -= v * n[0]; a.vel.z -= v * n[2]; }
          if (n[1] < -.5 && a.vel.y > 0) a.vel.y = 0;
          if (Math.abs(n[1]) < .4) a.touch = c;
        }
      }
      if (!any) break;
    }
    const h = height(a.pos.x, a.pos.z); if (a.pos.y <= h) { a.pos.y = h; if (a.vel.y < 0) a.vel.y = 0; a.grounded = true; a.floor = null; }
  }
  move(a, dt) {
    const was = a.grounded, n = Math.max(1, Math.ceil(a.vel.length() * dt / .18)), h = dt / n; a.grounded = false; a.touch = null;
    for (let i = 0; i < n; i++) { a.pos.x += a.vel.x * h; a.pos.y += a.vel.y * h; a.pos.z += a.vel.z * h; this.resolve(a); }
    if (was && !a.grounded && a.vel.y <= 0) { const g = this.ground(a.pos.x, a.pos.y + .4, a.pos.z); if (a.pos.y - g < .5) { a.pos.y = g; a.grounded = true; this.resolve(a); } }
  }
  ground(x, y, z) { const h = this.ray(x, y, z, 0, -1, 0, 80); return h ? h.y : height(x, z); }
  hit(c, ox, oy, oz, dx, dy, dz, max) {
    if (c.t === 0) {
      const px = ox - c.x, py = oy - c.y, pz = oz - c.z; let t0 = 0, t1 = max, ni = -1, ns = 0;
      for (let i = 0; i < 3; i++) { const a = c.a[i], p = px * a[0] + py * a[1] + pz * a[2], d = dx * a[0] + dy * a[1] + dz * a[2], h = c.h[i]; if (Math.abs(d) < 1e-8) { if (Math.abs(p) > h) return null; continue; } let u = (-h - p) / d, v = (h - p) / d, s = -1; if (u > v) { const q = u; u = v; v = q; s = 1; } if (u > t0) { t0 = u; ni = i; ns = s; } if (v < t1) t1 = v; if (t0 > t1) return null; }
      if (ni < 0) return null; return { t: t0, n: c.a[ni].map(v => v * ns) };
    }
    if (c.t === 1) {
      const px = ox - c.x, pz = oz - c.z, A = dx * dx + dz * dz; let best = null;
      if (A > 1e-9) { const B = px * dx + pz * dz, D = B * B - A * (px * px + pz * pz - c.r * c.r); if (D > 0) { const t = (-B - Math.sqrt(D)) / A, y = oy + dy * t; if (t > 0 && t < max && y > c.y0 && y < c.y1) best = { t, n: [(px + dx * t) / c.r, 0, (pz + dz * t) / c.r] }; } }
      if (dy < 0) { const t = (c.y1 - oy) / dy; if (t > 0 && t < (best ? best.t : max) && Math.hypot(px + dx * t, pz + dz * t) < c.r) best = { t, n: [0, 1, 0] }; }
      return best;
    }
    let best = null; const k = Math.hypot(c.w, c.H), ny = c.w / k, nh = c.H / k;
    for (const [sx, sz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = sx * nh, nz = sz * nh, d = dx * nx + dy * ny + dz * nz; if (Math.abs(d) < 1e-8) continue; const t = ((c.x - ox) * nx + (c.y + c.H - oy) * ny + (c.z - oz) * nz) / d; if (t <= 0 || t >= (best ? best.t : max)) continue; const x = ox + dx * t - c.x, z = oz + dz * t - c.z, al = x * sx + z * sz, cr = Math.abs(sx ? z : x); if (al >= -.01 && al <= c.w && cr <= al + .01) { const s = d > 0 ? -1 : 1; best = { t, n: [nx * s, ny * s, nz * s] }; } }
    return best;
  }
  // Nearest solid along a ray. dir must be unit length. ignore: optional predicate on colliders.
  ray(ox, oy, oz, dx, dy, dz, max, ignore) {
    const st = ++this.stamp; let best = null, bt = max, i = Math.floor(ox / S), j = Math.floor(oz / S), t = 0;
    const si = dx > 0 ? 1 : -1, sj = dz > 0 ? 1 : -1, ti = Math.abs(S / (dx || 1e-9)), tj = Math.abs(S / (dz || 1e-9)); let ni = ((dx > 0 ? (i + 1) * S - ox : ox - i * S) / S) * ti, nj = ((dz > 0 ? (j + 1) * S - oz : oz - j * S) / S) * tj;
    while (t <= bt) {
      const l = this.grid.get(key(i, j));
      if (l) for (const c of l) if (c.s !== st) { c.s = st; if (ignore && ignore(c)) continue; const h = this.hit(c, ox, oy, oz, dx, dy, dz, bt); if (h && h.t < bt) { bt = h.t; best = { t: h.t, n: h.n, c }; } }
      if (ni < nj) { t = ni; ni += ti; i += si; } else { t = nj; nj += tj; j += sj; }
      if (Math.abs(i) > 60 || Math.abs(j) > 60) break;
    }
    if (Math.abs(dx) + Math.abs(dz) < 1e-6) { if (dy < 0) { const g = oy - height(ox, oz); if (g < bt) best = { t: Math.max(0, g), n: [0, 1, 0], c: null }; } }
    else {
      let p = 0; const lim = Math.min(bt, dy > 0 ? (13 - oy) / dy : bt);
      for (let s = .5; s < lim + .5; s += .5) { const q = Math.min(s, lim); if (oy + dy * q < height(ox + dx * q, oz + dz * q)) { let a = p, b = q; for (let k = 0; k < 7; k++) { const m = (a + b) / 2; if (oy + dy * m < height(ox + dx * m, oz + dz * m)) b = m; else a = m; } best = { t: a, n: [0, 1, 0], c: null }; break; } p = q; }
    }
    if (best) { best.x = ox + dx * best.t; best.y = oy + dy * best.t; best.z = oz + dz * best.t; }
    return best;
  }
}
