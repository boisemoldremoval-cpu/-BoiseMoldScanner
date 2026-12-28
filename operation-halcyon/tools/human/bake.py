# Bake the face/head texture (albedo + normal) by painting on the 3D head and rasterising into the head's UV space,
# plus an eye texture. Features (lips, brows, stubble, hairline) are placed from landmarks measured on the mesh.
import sys, os, json
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build as B

OUT = sys.argv[1]; P = json.load(open(sys.argv[2])); name = list(P)[0]
V, W, hm, gm, s = B.build(P[name], name)
GI = {g: i for i, g in enumerate(B.GAME)}
TW, TH = 2048, 1024

# --- head triangles with positions and head-UVs (same mapping as export.head_uv)
body = [(g, f) for g, f in B.faces if g == 'body']
tris = np.array([[f[0][0], f[k][0], f[k + 1][0]] for g, f in body for k in range(1, len(f) - 1)])
arm = W[:, [GI['armL'], GI['armR'], GI['foreL'], GI['foreR']]].sum(1)
collar = hm['armL'][1] + .055
skin = (V[:, 1] > collar + .012) & (arm < .5)
tris = tris[skin[tris].all(1)]
c = hm['head']
def huv(p):
    q = p - c; return np.stack([.5 + np.arctan2(q[..., 0], q[..., 2]) / (2 * np.pi), (q[..., 1] + .17) / .34], -1)
UV = huv(V)
# vertex normals
n = np.zeros_like(V); a, b_, cc = V[tris[:, 0]], V[tris[:, 1]], V[tris[:, 2]]; fn = np.cross(b_ - a, cc - a)
for k in range(3): np.add.at(n, tris[:, k], fn)
n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)

# --- rasterise position + normal into texture space
POS = np.zeros((TH, TW, 3), np.float32); NRM = np.zeros((TH, TW, 3), np.float32); M = np.zeros((TH, TW), bool); DEP = np.full((TH, TW), -1.0)
for t in tris:
    uv = UV[t] * [TW, TH]
    if uv[:, 0].max() - uv[:, 0].min() > TW / 2: continue          # skip the seam at the back of the head
    x0, y0 = np.floor(uv.min(0)).astype(int) - 1; x1, y1 = np.ceil(uv.max(0)).astype(int) + 1
    x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, TW - 1), min(y1, TH - 1)
    if x1 < x0 or y1 < y0: continue
    X, Y = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5)
    (ax, ay), (bx, by), (cx, cy) = uv
    d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
    if abs(d) < 1e-12: continue
    l1 = ((by - cy) * (X - cx) + (cx - bx) * (Y - cy)) / d; l2 = ((cy - ay) * (X - cx) + (ax - cx) * (Y - cy)) / d; l3 = 1 - l1 - l2
    inside = (l1 >= -.02) & (l2 >= -.02) & (l3 >= -.02)
    if not inside.any(): continue
    L = np.stack([l1, l2, l3], -1)[inside]
    yy, xx = np.nonzero(inside); yy += y0; xx += x0
    pp = L @ V[t]; r = np.hypot(pp[:, 0] - c[0], pp[:, 2] - c[2])        # keep the outermost surface (skin over mouth/nostril interiors)
    keep = r > DEP[yy, xx]; yy, xx, pp, L, r = yy[keep], xx[keep], pp[keep], L[keep], r[keep]
    POS[yy, xx] = pp; NRM[yy, xx] = L @ n[t]; M[yy, xx] = True; DEP[yy, xx] = r
print('covered', M.mean())
# fill the gaps outward a few pixels so mip-mapping doesn't pull in black
from scipy import ndimage as ndi
idx = ndi.distance_transform_edt(~M, return_distances=False, return_indices=True)
POS = POS[idx[0], idx[1]]; NRM = NRM[idx[0], idx[1]]

# --- landmarks
ev = np.array([i for g, f in B.faces if g in ('helper-l-eye', 'helper-r-eye') for i, _ in f])
eyeR = V[ev][V[ev][:, 0] > 0].mean(0); eyeL = V[ev][V[ev][:, 0] < 0].mean(0)
eyeY = (eyeL[1] + eyeR[1]) / 2; eyeX = abs(eyeR[0] - eyeL[0]) / 2
V0s = B.shape(P[name]); g0 = V0s[:, 1].min()
hv0 = ev[0]; shift = V[hv0] - (V0s[hv0] - [0, g0, 0]) * s        # posing moves the floor, so carry unposed head points along
bj = lambda b, end='head': ((B.head_of(V0s, b) if end == 'head' else B.tail_of(V0s, b)) - [0, g0, 0]) * s + shift
tip = bj('special03', 'tail')                            # nose tip
mouth = bj('oris05', 'tail')                             # centre of the mouth line
ul = bj('oris05'); ll = (bj('oris01') + bj('oris01', 'tail')) / 2
mw = abs(bj('oris07.L', 'tail')[0])                      # half-width of the mouth
print('eyes', np.round(eyeL, 3), 'nose tip', np.round(tip, 3), 'upper lip', np.round(ul, 3), 'mouth', np.round(mouth, 3), 'lower lip', np.round(ll, 3), 'half width', round(mw, 3))

# --- noise
rng = np.random.default_rng(7)
PERM = rng.permutation(4096)
def vnoise(p, f):
    q = p * f; i = np.floor(q).astype(np.int64); r = q - i; r = r * r * (3 - 2 * r)
    def h(dx, dy, dz): return (PERM[(PERM[(PERM[(i[..., 0] + dx) & 4095] + i[..., 1] + dy) & 4095] + i[..., 2] + dz) & 4095] / 4095.)
    out = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                w = (r[..., 0] if dx else 1 - r[..., 0]) * (r[..., 1] if dy else 1 - r[..., 1]) * (r[..., 2] if dz else 1 - r[..., 2])
                out = out + w * h(dx, dy, dz)
    return out
def fbm(p, f, o=4):
    t, a, s_ = 0, .5, 0
    for k in range(o): t += a * vnoise(p, f * 2 ** k); s_ += a; a *= .5
    return t / s_
G = lambda d2, r: np.exp(-d2 / (2 * r * r))

p = POS - c; x, y, z = p[..., 0], p[..., 1], p[..., 2]
ax_ = np.abs(x); fy = y - (eyeY - c[1])                     # height relative to the eyes
front = np.clip(NRM[..., 2], 0, 1)
# base skin (light neutral; the game tints it per character)
base = np.array([.76, .62, .55])
alb = np.ones((TH, TW, 3)) * base
mott = fbm(POS, 60) - .5; alb *= 1 + mott[..., None] * np.array([.10, .12, .12])
# redness: cheeks, nose, ears, chin
red = (G((ax_ - .042) ** 2 + (fy + .03) ** 2, .02) * front * .55 + G(x ** 2 + (y - (tip[1] - c[1])) ** 2 + (z - (tip[2] - c[2])) ** 2, .012) * .6
       + np.clip((ax_ - .068) / .012, 0, 1) * G(fy ** 2, .03) * .45)
alb = alb * (1 - red[..., None] * np.array([.0, .12, .11]))
# eye sockets and lid crease: slightly darker, cooler
sock = G((ax_ - eyeX) ** 2 * .7 + (fy + .002) ** 2, .016) * front
alb *= 1 - sock[..., None] * np.array([.16, .18, .14])
# lips
mY, uY, lY = mouth[1] - c[1], ul[1] - c[1], ll[1] - c[1]
wx = np.clip(1 - (ax_ / (mw * 1.05)) ** 2, 0, 1)            # lips taper to the corners
lipU = np.clip(1 - np.abs(y - (mY + uY) / 2 - .0005) / ((uY - mY) / 2 + .0015), 0, 1) * wx ** .6 * (1 + .25 * G(x ** 2, .004))
lipL = np.clip(1 - np.abs(y - (mY + lY) / 2) / ((mY - lY) / 2 + .002), 0, 1) * wx ** .5
lip = np.clip((lipU + lipL) * 1.6, 0, 1) ** .8 * front
alb = alb * (1 - lip[..., None] * np.array([.12, .36, .30]))
alb *= 1 - (G((y - mY) ** 2, .0008) * wx * front * .5)[..., None]          # the dark line where the lips meet
# stubble: jaw, chin, upper lip, below the cheekbones
beard = np.clip(((mY + .012) - y) / .015, 0, 1) * np.clip(1 - (ax_ - .062) / .02, 0, 1) * (1 - lip * 1.3).clip(0, 1)
beard = np.maximum(beard, np.clip(1 - np.abs(y - (uY + .008)) / .006, 0, 1) * np.clip(1 - ax_ / (mw + .006), 0, 1) * (1 - lip).clip(0, 1))
beard *= np.clip((y - (lY - .09)) / .02, 0, 1) * np.clip(front * 1.4 + .3, 0, 1)
hairdots = (vnoise(POS, 2600) > .62).astype(float) * .7 + vnoise(POS, 900) * .3
stub = beard * (.35 + .65 * hairdots) * .55
alb = alb * (1 - stub[..., None]) + stub[..., None] * np.array([.17, .14, .13])
# eyebrows: arched band above each eye
bx = ax_ - eyeX; arch = .026 + .004 * np.cos(np.clip(bx / .03, -1.5, 1.5) * 1.3) - .002 * (bx / .03)
brow = G((fy - arch) ** 2, .0042) * np.clip(1 - np.abs(bx + .002) / .03, 0, 1) * np.clip((ax_ - .008) / .007, 0, 1) * front
streak = vnoise(np.stack([x * 1.0, y * 6, z], -1), 700)
brow = np.clip(brow * (.65 + .5 * streak) * 1.3, 0, 1)
alb = alb * (1 - brow[..., None] * .8) + brow[..., None] * .8 * np.array([.12, .09, .07])
# buzz-cut scalp: hairline over the forehead, around the ears and the back of the head
hang = np.abs(np.arctan2(x, z))                                    # 0 = forehead, pi = back of the head
hl = np.interp(hang, [0, .55, .95, 1.3, 1.6, 2.2, 3.15], [.074, .07, .056, .03, .012, -.03, -.06])
scalp = np.clip((fy - hl) / .008, 0, 1) * (1 - np.clip((ax_ - .07) / .01, 0, 1) * np.clip(1 - np.abs(fy) / .03, 0, 1) * (z > -.03))
hair = scalp * (.55 + .45 * (vnoise(POS, 2200) > .5))
alb = alb * (1 - hair[..., None] * .75) + hair[..., None] * .75 * np.array([.10, .08, .07])
alb = np.clip(alb, 0, 1)
# --- surface detail height: pores, forehead lines, crow's feet, nasolabial fold; then a normal map
hgt = (vnoise(POS, 2600) - .5) * .35 + (vnoise(POS, 900) - .5) * .3 + (vnoise(POS, 260) - .5) * .25
hgt -= .9 * G((fy - .05) ** 2, .0015) * np.clip(1 - ax_ / .05, 0, 1) * (np.sin(y * 900) * .5 + .5) * front
hgt -= .5 * G((ax_ - eyeX - .03) ** 2, .006) * G(fy ** 2, .01) * (np.sin(y * 1400 + x * 300) * .5 + .5)
hgt += stub * .4 + hair * .5 * vnoise(POS, 3000)
k = 1.1
gy, gx = np.gradient(hgt)
nm = np.stack([-gx * k, gy * k, np.ones_like(hgt)], -1); nm /= np.linalg.norm(nm, axis=-1, keepdims=True)
def save(a, path, q=88):
    im = Image.fromarray(np.clip(a * 255 + .5, 0, 255).astype(np.uint8)[::-1]); im.save(path, quality=q, method=6)
os.makedirs(OUT, exist_ok=True)
save(alb ** (1 / 1), os.path.join(OUT, 'human_face.webp'))
save(nm * .5 + .5, os.path.join(OUT, 'human_face_n.webp'), 80)
# balaclava: knit fabric over the whole head with an opening around the eyes (troopers)
opening = np.clip(1 - np.maximum(np.abs(fy + .002) / .021, ax_ / .062), 0, 1) * np.clip(front * 3 - .6, 0, 1)
opening = np.clip(opening * 6, 0, 1)
knit = .055 + .02 * vnoise(np.stack([x * 1, y * 4, z], -1), 1500) + .012 * (np.sin(y * 2600) * .5 + .5)
mask = alb * opening[..., None] + (1 - opening[..., None]) * np.stack([knit, knit * .98, knit * .96], -1)
save(mask, os.path.join(OUT, 'human_mask.webp'))

# --- eye texture (planar UV centred on the eye; iris radius 0.24)
E = 512; yy, xx = np.mgrid[0:E, 0:E] / E - .5; r = np.hypot(xx, yy); ang = np.arctan2(yy, xx)
eye = np.ones((E, E, 3)) * np.array([.86, .84, .80])
veins = np.clip((vnoise(np.stack([np.cos(ang) * 8, np.sin(ang) * 8, r * 40], -1), 3) - .55) * 3, 0, 1) * np.clip((r - .26) / .2, 0, 1)
eye = eye * (1 - veins[..., None] * np.array([.0, .25, .25]))
eye *= (1 - np.clip((r - .3) / .2, 0, 1) * .25)[..., None]
iris_c = np.array([.33, .22, .13])
streaks = vnoise(np.stack([np.cos(ang) * 30, np.sin(ang) * 30, r * 4], -1), 1)
iris = (r < .24)
icol = iris_c * (.7 + .6 * streaks[..., None]) * (1 - np.clip((r - .2) / .04, 0, 1)[..., None] * .5)
icol = icol * (1 + .35 * np.clip(1 - np.abs(r - .11) / .03, 0, 1))[..., None]
eye = np.where(iris[..., None], icol, eye)
eye = np.where((r < .095)[..., None], np.array([.02, .02, .02]), eye)
eye = eye * (1 - np.clip(1 - np.abs(r - .24) / .015, 0, 1) * .5)[..., None]
Image.fromarray(np.clip(eye * 255, 0, 255).astype(np.uint8)).save(os.path.join(OUT, 'human_eye.webp'), quality=88)
print('done')
