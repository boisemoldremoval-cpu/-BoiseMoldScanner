# Bake the uniform's surface detail into the body's own UV layout: creases at the joints, bunching at cuffs and boot tops,
# seams with stitching, cargo pockets and loose drape. Outputs a normal map and a matching occlusion map.
import sys, os, json
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build as B

OUT = sys.argv[1]; P = json.load(open(sys.argv[2])); name = list(P)[0]
V, W, hm, gm, s = B.build(P[name], name)
GI = {g: i for i, g in enumerate(B.GAME)}
S = 2048
body = [(g, f) for g, f in B.faces if g == 'body']
tv = np.array([[f[0][0], f[k][0], f[k + 1][0]] for g, f in body for k in range(1, len(f) - 1)])
tt = np.array([[f[0][1], f[k][1], f[k + 1][1]] for g, f in body for k in range(1, len(f) - 1)])
# keep everything below the collar (head UVs are separate)
collar = hm['armL'][1] + .055
arm = W[:, [GI['armL'], GI['armR'], GI['foreL'], GI['foreR']]].sum(1)
keep = ~(((V[:, 1] > collar + .045) & (arm < .5))[tv].all(1))
tv, tt = tv[keep], tt[keep]
n = np.zeros_like(V); a, b_, c = V[tv[:, 0]], V[tv[:, 1]], V[tv[:, 2]]; fn = np.cross(b_ - a, c - a)
for k in range(3): np.add.at(n, tv[:, k], fn)
n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
UVs = B.VT

POS = np.zeros((S, S, 3), np.float32); NRM = np.zeros((S, S, 3), np.float32); WG = np.zeros((S, S, len(B.GAME)), np.float32); M = np.zeros((S, S), bool)
TU = np.zeros((S, S, 2), np.float32)   # how 3D "up" maps into UV here, so folds run the right way in tangent space
for t, ti in zip(tv, tt):
    uv = UVs[ti] * S
    x0, y0 = np.floor(uv.min(0)).astype(int) - 1; x1, y1 = np.ceil(uv.max(0)).astype(int) + 1
    x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, S - 1), min(y1, S - 1)
    if x1 < x0 or y1 < y0: continue
    X, Y = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5)
    (ax, ay), (bx, by), (cx, cy) = uv
    d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
    if abs(d) < 1e-12: continue
    l1 = ((by - cy) * (X - cx) + (cx - bx) * (Y - cy)) / d; l2 = ((cy - ay) * (X - cx) + (ax - cx) * (Y - cy)) / d; l3 = 1 - l1 - l2
    inside = (l1 >= -.01) & (l2 >= -.01) & (l3 >= -.01)
    if not inside.any(): continue
    L = np.stack([l1, l2, l3], -1)[inside]; yy, xx = np.nonzero(inside); yy += y0; xx += x0
    POS[yy, xx] = L @ V[t]; NRM[yy, xx] = L @ n[t]; WG[yy, xx] = L @ W[t]; M[yy, xx] = True
print('covered', round(M.mean(), 3))
idx = ndi.distance_transform_edt(~M, return_distances=False, return_indices=True)
POS, NRM, WG = POS[idx[0], idx[1]], NRM[idx[0], idx[1]], WG[idx[0], idx[1]]

rng = np.random.default_rng(11); PERM = rng.permutation(4096)
def vnoise(p, f):
    q = p * f; i = np.floor(q).astype(np.int64); r = q - i; r = r * r * (3 - 2 * r)
    h = lambda dx, dy, dz: PERM[(PERM[(PERM[(i[..., 0] + dx) & 4095] + i[..., 1] + dy) & 4095] + i[..., 2] + dz) & 4095] / 4095.
    out = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                out = out + (r[..., 0] if dx else 1 - r[..., 0]) * (r[..., 1] if dy else 1 - r[..., 1]) * (r[..., 2] if dz else 1 - r[..., 2]) * h(dx, dy, dz)
    return out
G = lambda d2, r: np.exp(-d2 / (2 * r * r))
x, y, z = POS[..., 0], POS[..., 1], POS[..., 2]
J = {k: np.array(v) for k, v in hm.items()}
armw = WG[..., GI['armL']] + WG[..., GI['armR']] + WG[..., GI['foreL']] + WG[..., GI['foreR']]
legw = WG[..., GI['legL']] + WG[..., GI['legR']] + WG[..., GI['shinL']] + WG[..., GI['shinR']]
side = np.sign(x)
def jd(name):   # distance to a joint on this pixel's side of the body
    l, r = J[name + 'L'], J[name + 'R']; jx = np.where(side < 0, l[0], r[0]); return np.stack([x - jx, y - l[1], z - l[2]], -1)
h = np.zeros((S, S)); cav = np.zeros((S, S))
wob = vnoise(POS, 30) - .5
# elbows: rings of creases, deepest on the inside of the joint
e = jd('fore'); er = np.linalg.norm(e, axis=-1)
inner = np.clip(e[..., 2] / .04 + .6, 0, 1)
fold = np.sin((e[..., 1] + wob * .03) * 140) * G(er ** 2, .07) * armw * (.4 + .6 * inner)
h += fold * .9; cav += np.clip(-fold, 0, 1) * .5
# sleeves bunch above the gloves
wr = jd('wrist'); bunch = np.clip(1 - (wr[..., 1] - .01) / .1, 0, 1) * (wr[..., 1] > -.01) * armw
h += np.sin((wr[..., 1] + wob * .02) * 190 + np.arctan2(wr[..., 0], wr[..., 2]) * 1.5) * bunch * .8; cav += bunch * .25
# shoulder seam and the armpit gather
sh = jd('arm'); shr = np.linalg.norm(sh, axis=-1)
h -= G((shr - .07) ** 2, .003) * .6; cav += G((shr - .07) ** 2, .003) * .35
h += np.sin(np.arctan2(sh[..., 1], sh[..., 2]) * 14 + wob * 4) * G(sh[..., 1] ** 2 + (np.abs(sh[..., 0]) - .0) ** 2 * .2, .05) * np.clip(-sh[..., 1] / .03, 0, 1) * .5
# knees: creases on the back of the knee and stretch folds on the front
k = jd('shin'); kr = np.linalg.norm(k, axis=-1)
back = np.clip(-k[..., 2] / .04 + .4, 0, 1)
kf = np.sin((k[..., 1] + wob * .04) * 110) * G(kr ** 2, .09) * legw * (.35 + .65 * back)
h += kf * .9; cav += np.clip(-kf, 0, 1) * .45
# trousers bunch over the boot tops
ank = jd('ankle'); bt = np.clip(1 - (ank[..., 1] - .06) / .14, 0, 1) * (ank[..., 1] > .05) * legw
h += np.sin((ank[..., 1] + wob * .03) * 150 + np.arctan2(ank[..., 0], ank[..., 2]) * 2) * bt * .9; cav += bt * .3
# crotch and hip: diagonal folds radiating from the crotch
cr = np.stack([x, y - (J['legL'][1] - .06), z], -1)
ang = np.arctan2(cr[..., 1], np.abs(cr[..., 0]) + 1e-4)
cf = np.sin(ang * 9 + wob * 3) * G(np.linalg.norm(cr, axis=-1) ** 2, .1) * np.clip(1 - np.abs(x) / .16, 0, 1) * (np.abs(cr[..., 2]) < .14)
h += cf * .3; cav += np.clip(-cf, 0, 1) * .12
# waist: gathered cloth where the belt cinches it
wl = G((y - (J['legL'][1] + .1)) ** 2, .02) * (armw < .5)
h += np.sin(x * 160 + wob * 6) * wl * .45; h -= G((y - (J['legL'][1] + .1)) ** 2, .006) * (armw < .5) * .9; cav += G((y - (J['legL'][1] + .1)) ** 2, .006) * (armw < .5) * .5
# seams with stitching: outer leg seam, inseam, sleeve seam under the arm
def seam(dist, w=.0018):
    g = G(dist ** 2, w); st = (np.sin(y * 2400) > .2) * G((np.abs(dist) - .003) ** 2, .0008)
    return -g * .9 + st * .35, g * .6
lat = x - np.where(side < 0, J['shinL'][0], J['shinR'][0])
outer = np.abs(np.arctan2(lat * side, z - J['shinL'][2]) - np.pi / 2) * .06
sh_, sc = seam(outer); m_ = legw > .5; h += sh_ * m_; cav += sc * m_
inner_ = np.abs(np.arctan2(lat * side, z - J['shinL'][2]) + np.pi / 2) * .06
sh_, sc = seam(inner_); h += sh_ * m_; cav += sc * m_
# cargo pockets on the outer thigh: box outline, flap edge and a little bulge
th = jd('leg'); py = th[..., 1]; pz = z - J['legL'][2]
outside = (lat * side > .03) & (legw > .5)
inbox = outside & (py < -.2) & (py > -.36) & (np.abs(pz) < .055)
edge = outside & (((np.abs(py + .2) < .004) | (np.abs(py + .36) < .004)) & (np.abs(pz) < .057) | ((np.abs(np.abs(pz) - .055) < .004) & (py < -.2) & (py > -.36)))
flap = outside & (np.abs(py + .235) < .004) & (np.abs(pz) < .057)
h += inbox * (.5 + .3 * np.cos(pz / .055 * 1.5)) - edge * .9 - flap * 1.1
cav += edge * .55 + flap * .7
# loose drape everywhere
h += (vnoise(POS, 14) - .5) * 1.0 + (vnoise(POS, 45) - .5) * .35
k_ = 2.2
gy, gx = np.gradient(ndi.gaussian_filter(h, .8))
nm = np.stack([-gx * k_, gy * k_, np.ones_like(h)], -1); nm /= np.linalg.norm(nm, axis=-1, keepdims=True)
ao = 1 - np.clip(ndi.gaussian_filter(cav, 1.2), 0, .75)
os.makedirs(OUT, exist_ok=True)
Image.fromarray(np.clip((nm * .5 + .5) * 255 + .5, 0, 255).astype(np.uint8)[::-1]).save(os.path.join(OUT, 'human_cloth_n.webp'), quality=82, method=6)
Image.fromarray(np.clip(ao * 255 + .5, 0, 255).astype(np.uint8)[::-1]).save(os.path.join(OUT, 'human_cloth_ao.webp'), quality=82, method=6)
print('done')
