# Smooth-subdivide the first-person arms in model_fparms.json (curved Phong-tessellation split,
# skin weights interpolated). Level 1 everywhere, then further levels on edges inside the gloves.
import json, base64, sys
import numpy as np
src, dst = sys.argv[1], sys.argv[2]; LEVELS_HAND = int(sys.argv[3]) if len(sys.argv) > 3 else 2
J = json.load(open(src)); q = J['q']
dec = lambda s, t: np.frombuffer(base64.b64decode(s), dtype=t)
enc = lambda a: base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
def run(A):
    n = A['n']
    P = dec(A['pos'], np.int16).astype(np.float64).reshape(-1, 3) / q
    N = dec(A['nrm'], np.int8).astype(np.float64).reshape(-1, 3) / 127
    UV = dec(A['uv'], np.uint16).astype(np.float64).reshape(-1, 2) / 65535
    I = dec(A['index'], np.uint16).astype(np.int64).reshape(-1, 3)
    SI = dec(A['si'], np.uint8).reshape(-1, 4); SW = dec(A['sw'], np.uint8).astype(np.float64).reshape(-1, 4) / 255
    nb = len(A['bones']); glovebones = np.array([('Hand' in b['name'] or 'Finger' in b['name']) for b in A['bones']])
    W = np.zeros((n, nb)); 
    for k in range(4): np.add.at(W, (np.arange(n), SI[:, k]), SW[:, k])
    # smooth normals over welded positions (UV seams keep separate vertices but share a normal)
    key = [tuple(np.round(p, 5)) for p in P]; groups = {}
    for i, k in enumerate(key): groups.setdefault(k, []).append(i)
    fn = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]])
    acc = np.zeros_like(P)
    for c in range(3): np.add.at(acc, I[:, c], fn)
    for g in groups.values(): s = acc[g].sum(0); acc[g] = s
    N = acc / np.maximum(np.linalg.norm(acc, axis=1, keepdims=True), 1e-12)
    P, N, UV, W, I = list(P), list(N), list(UV), list(W), I.tolist()
    def split(I, want):
        mids = {}
        def mid(a, b):
            k = (min(a, b), max(a, b))
            if k in mids: return mids[k]
            pa, pb, na, nb_ = P[a], P[b], N[a], N[b]; m = (pa + pb) / 2
            ta = m - np.dot(m - pa, na) * na; tb = m - np.dot(m - pb, nb_) * nb_
            p = m * .25 + (ta + tb) / 2 * .75
            nn = na + nb_; nn /= max(np.linalg.norm(nn), 1e-12)
            P.append(p); N.append(nn); UV.append((UV[a] + UV[b]) / 2); W.append((W[a] + W[b]) / 2)
            mids[k] = len(P) - 1; return mids[k]
        out = []
        for a, b, c in I:
            s = [want(a, b), want(b, c), want(c, a)]
            if all(s): ab, bc, ca = mid(a, b), mid(b, c), mid(c, a); out += [[a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]]
            elif not any(s): out.append([a, b, c])
            else:   # rotate so the split edges come first, then fan
                t = [a, b, c]
                while not s[0] or (sum(s) == 2 and not s[1]): t = t[1:] + t[:1]; s = s[1:] + s[:1]
                a2, b2, c2 = t
                if sum(s) == 1: m = mid(a2, b2); out += [[a2, m, c2], [m, b2, c2]]
                else: m1, m2 = mid(a2, b2), mid(b2, c2); out += [[a2, m1, c2], [m1, b2, m2], [m1, m2, c2]]
        return out
    gl = lambda v: float(np.dot(W[v], glovebones))
    I = split(I, lambda a, b: True)
    for _ in range(LEVELS_HAND - 1): I = split(I, lambda a, b: gl(a) > .25 and gl(b) > .25)
    P, N, UV, W, I = np.array(P), np.array(N), np.array(UV), np.array(W), np.array(I)
    # top four bone weights per vertex
    o = np.argsort(-W, axis=1)[:, :4]; w4 = np.take_along_axis(W, o, 1); w4 /= np.maximum(w4.sum(1, keepdims=True), 1e-9)
    wq = np.round(w4 * 255).astype(np.int64); wq[:, 0] += 255 - wq.sum(1)
    A2 = dict(A); A2['n'] = len(P)
    A2['pos'] = enc(np.round(P * q).astype(np.int16)); A2['nrm'] = enc(np.round(N * 127).astype(np.int8))
    A2['uv'] = enc(np.round(np.clip(UV, 0, 1) * 65535).astype(np.uint16)); A2['index'] = enc(I.astype(np.uint16))
    A2['si'] = enc(o.astype(np.uint8)); A2['sw'] = enc(wq.clip(0, 255).astype(np.uint8))
    print('verts', n, '->', len(P), 'tris', len(dec(A['index'], np.uint16)) // 3, '->', len(I))
    assert len(P) < 65535
    return A2
for sd in J['arms']: J['arms'][sd] = run(J['arms'][sd])
json.dump(J, open(dst, 'w'), separators=(',', ':'))
