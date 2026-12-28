# Export shaped soldiers as a compact game asset: one shared topology (regions, UVs, skin weights),
# per-variant positions and joint positions. Output: human.json (base64 typed arrays).
import sys, json, base64, os
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build as B

P = json.load(open(sys.argv[2])); OUT = sys.argv[1]
names = list(P)
built = {n: B.build(P[n], n) for n in names}
V_ref, W, human0, game0, _ = built[names[0]]
GI = {g: i for i, g in enumerate(B.GAME)}

body = [(g, f) for g, f in B.faces if g == 'body']
eyesF = [(g, f) for g, f in B.faces if g in ('helper-l-eye', 'helper-r-eye')]

def vnormals(V, tris):
    n = np.zeros_like(V)
    a, b, c = V[tris[:, 0]], V[tris[:, 1]], V[tris[:, 2]]
    fn = np.cross(b - a, c - a)
    for k in range(3): np.add.at(n, tris[:, k], fn)
    l = np.linalg.norm(n, axis=1); l[l == 0] = 1
    return n / l[:, None]

btris = np.array([[f[0][0], f[k][0], f[k + 1][0]] for g, f in body for k in range(1, len(f) - 1)])
buvs = np.array([[f[0][1], f[k][1], f[k + 1][1]] for g, f in body for k in range(1, len(f) - 1)])

def regions(V, W, hm):
    y = V[:, 1]
    arm = W[:, [GI['armL'], GI['armR'], GI['foreL'], GI['foreR']]].sum(1)
    fore = W[:, [GI['foreL'], GI['foreR']]].sum(1)
    wrist = (hm['wristL'][1] + hm['wristR'][1]) / 2
    collar = hm['armL'][1] + .055
    R = {}
    R['skin'] = (y > collar + .012) & (arm < .5)
    R['glove'] = (fore > .5) & (y < wrist + .012)
    R['shirt'] = ((arm >= .5) & (y > wrist - .018)) | ((arm < .5) & (y < collar + .04) & (y > .97))
    R['pants'] = (arm < .5) & (y < 1.06) & (y > .1)
    R['boots'] = (arm < .5) & (y < .165)
    return R

INFL = {'skin': 0, 'glove': .0035, 'shirt': .018, 'pants': .015, 'boots': .02}
MATS = ['skin', 'shirt', 'pants', 'glove', 'boots', 'eye']

# triangles per material: a triangle belongs to a material when all three corners are in that region
R0 = regions(V_ref, W, human0)
mat_tris = {}
for m in MATS[:-1]:
    sel = R0[m][btris].all(axis=1)
    mat_tris[m] = (btris[sel], buvs[sel])
print({m: len(t[0]) for m, t in mat_tris.items()})

# head UVs: cylindrical projection around the head's vertical axis, for a dedicated face texture
def head_uv(Vr, idx, hm):
    c = hm['head']; p = Vr[idx] - c
    ang = np.arctan2(p[:, 0], p[:, 2])            # 0 = straight ahead
    u = .5 + ang / (2 * np.pi)
    v = (p[:, 1] + .17) / .34
    return np.stack([u, v], 1)

# build the shared vertex list: (source vertex, material) pairs, so each material has its own copies
verts = {}; vsrc = []; vmat = []; vuv = []
groups = []; indices = []
for mi, m in enumerate(MATS[:-1]):
    tris, uvs = mat_tris[m]; start = len(indices)
    for t, tu in zip(tris, uvs):
        for vi, ti in zip(t, tu):
            key = (vi, m, ti if m != 'skin' else -1)
            if key not in verts:
                verts[key] = len(vsrc); vsrc.append(vi); vmat.append(mi)
                vuv.append(B.VT[ti] if ti >= 0 else [0, 0])
            indices.append(verts[key])
    groups.append([start, len(indices) - start, mi])
vsrc = np.array(vsrc); vmat = np.array(vmat); vuv = np.array(vuv, float)
sk = vmat == MATS.index('skin')
vuv[sk] = head_uv(V_ref, vsrc[sk], human0)
# eyes: planar projection from the front, per eye
start = len(indices); eye_uv_list = []
for g, f in eyesF:
    for k in range(1, len(f) - 1):
        for p in (f[0], f[k], f[k + 1]):
            key = (p[0], 'eye', -1)
            if key not in verts:
                verts[key] = len(vsrc); vsrc = np.append(vsrc, p[0]); vmat = np.append(vmat, len(MATS) - 1); vuv = np.vstack([vuv, [0, 0]])
            indices.append(verts[key])
groups.append([start, len(indices) - start, len(MATS) - 1])
ev = vmat == len(MATS) - 1
eidx = vsrc[ev]
for side in (-1, 1):
    m = ev.copy(); m[ev] = np.sign(V_ref[eidx, 0]) == side
    pts = V_ref[vsrc[m]]; c = pts.mean(0); r = np.abs(pts[:, :2] - c[:2]).max()
    vuv[m] = (pts[:, :2] - c[:2]) / (2 * r) + .5
print('verts', len(vsrc), 'tris', len(indices) // 3)

# skin weights: top 4 of the 11 game bones
Wv = W[vsrc].copy(); Wv[ev] = 0; Wv[ev, GI['head']] = 1
top = np.argsort(-Wv, axis=1)[:, :4]
tw = np.take_along_axis(Wv, top, 1); tw /= tw.sum(1, keepdims=True)
wq = np.round(tw * 255).astype(np.int32); wq[:, 0] += 255 - wq.sum(1)

# neighbours on the body surface, for smoothing anatomy out of the clothing
_nb = {}
for t in btris:
    for i in range(3):
        _nb.setdefault(t[i], set()).update((t[(i + 1) % 3], t[(i + 2) % 3]))
NB_I = np.concatenate([[k] * len(v) for k, v in _nb.items()]).astype(np.int64)
NB_J = np.concatenate([list(v) for v in _nb.values()]).astype(np.int64)
def smooth(V, wgt, iters):
    # Taubin smoothing (shrink-free) weighted per vertex: 0 = untouched, 1 = fully smoothed
    cnt = np.bincount(NB_I, minlength=len(V)).astype(float); cnt[cnt == 0] = 1
    for it in range(iters):
        for lam in (.5, -.53):
            avg = np.zeros_like(V); np.add.at(avg, NB_I, V[NB_J]); avg /= cnt[:, None]
            V = V + lam * wgt[:, None] * (avg - V)
    return V
CLOTH_SMOOTH = {'shirt': (.85, 10), 'pants': (.8, 10), 'boots': (1, 30), 'glove': (.3, 2)}
def positions(V, Wb, hm):
    n = vnormals(V, btris)
    out = V[vsrc].copy()
    for mi, m in enumerate(MATS[:-1]):
        sel = vmat == mi
        if m in CLOTH_SMOOTH:
            k, it = CLOTH_SMOOTH[m]
            reg = np.zeros(len(V)); reg[np.unique(vsrc[sel])] = k
            Vs = smooth(V.copy(), reg, it); ns = vnormals(Vs, btris)
            p_ = Vs[vsrc[sel]] + ns[vsrc[sel]] * INFL[m]
            if m == 'boots': p_[:, 1] = np.maximum(p_[:, 1], .004)        # flat sole
            out[sel] = p_
        else:
            out[sel] += n[vsrc[sel]] * INFL[m]
    return out

from scipy import ndimage as ndi
def bake_ao(Vb, Vout, Nout, vox=.01, rays=32, steps=22):
    """Ambient occlusion per output vertex: march rays through a solid voxel model of the body."""
    lo = Vb.min(0) - .05; dims = np.ceil((Vb.max(0) + .05 - lo) / vox).astype(int) + 1
    occ = np.zeros(dims, bool)
    # rasterise the surface densely (sample each triangle), then fill the inside
    a, b_, c = Vb[btris[:, 0]], Vb[btris[:, 1]], Vb[btris[:, 2]]
    for u in np.linspace(0, 1, 5):
        for v in np.linspace(0, 1 - u, max(2, int(5 * (1 - u)))):
            p = a + (b_ - a) * u + (c - a) * v
            i = np.floor((p - lo) / vox).astype(int); occ[i[:, 0], i[:, 1], i[:, 2]] = True
    occ = ndi.binary_closing(occ, iterations=1)
    for ax in range(3):                      # fill slice by slice so open limbs still fill
        occ = np.stack([ndi.binary_fill_holes(occ.take(k, axis=ax)) for k in range(occ.shape[ax])], axis=ax)
    rng = np.random.default_rng(3); d = rng.normal(size=(rays, 3)); d /= np.linalg.norm(d, axis=1, keepdims=True)
    ao = np.zeros(len(Vout))
    for di in d:
        cos = Nout @ di; w = np.clip(cos, 0, 1)          # cosine-weighted, upper hemisphere only
        hit = np.zeros(len(Vout))
        for k in range(1, steps + 1):
            dist = .012 + k * k * .0009                   # ~1 cm to 45 cm, denser near the surface
            q = Vout + Nout * .006 + di * dist
            i = np.floor((q - lo) / vox).astype(int)
            ok = np.all((i >= 0) & (i < dims), axis=1)
            h = np.zeros(len(Vout), bool); h[ok] = occ[i[ok, 0], i[ok, 1], i[ok, 2]]
            hit = np.maximum(hit, h * (1 - k / (steps + 6)))
        ao += w * hit; 
    wsum = np.clip(Nout @ d.T, 0, 1).sum(1)
    return 1 - ao / np.maximum(wsum, 1e-6)

def b64(a): return base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
asset = {'mats': MATS, 'groups': groups, 'bones': B.GAME,
         'index': b64(np.array(indices, np.uint16)), 'uv': b64(np.clip(np.round(vuv * 65535), 0, 65535).astype(np.uint16)),
         'skinIndex': b64(top.astype(np.uint8)), 'skinWeight': b64(wq.astype(np.uint8)), 'count': int(len(vsrc)),
         'q': 1 / 16000, 'variants': {}}
for n in names:
    V, Wn, hm, gm, s = built[n]
    pos = positions(V, Wn, hm)
    # bake in MakeHuman's arms-out pose so limbs and torso don't darken each other where they only touch at rest
    Va = B.shape(P[n]) * s; na = vnormals(Va, btris)
    pa = Va[vsrc] + na[vsrc] * np.array([INFL[MATS[m]] if m < len(MATS) - 1 else 0 for m in vmat])[:, None]
    ao = bake_ao(Va, pa, na[vsrc]) ** 1.5
    ao[vmat == len(MATS) - 1] = 1                          # eyes
    print(n, 'ao mean', round(float(ao.mean()), 3), 'min', round(float(ao.min()), 3))
    asset['variants'][n] = {'pos': b64(np.round(pos * 16000).astype(np.int16)),
                            'joints': {k: [round(float(x), 4) for x in v] for k, v in hm.items()}, 'tone': P[n].get('tone', 0), 'ao': b64(np.clip(np.round(ao * 255), 0, 255).astype(np.uint8))}
json.dump(asset, open(OUT, 'w'))
print('wrote', OUT, os.path.getsize(OUT) // 1024, 'KB')
