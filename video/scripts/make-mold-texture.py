"""Grows a tileable 2 m patch of mold colonies, modelled on photos of mold on wood.

python scripts/make-mold-texture.py TEXTURES   (needs numpy and Pillow)
Writes mold_color.png (colour + coverage) and mold_birth.png, which says how
damp the wood must be before each colony appears. That way whole colonies come
and go at the edge of a patch instead of being sliced through.
"""
import sys
import numpy as np
from PIL import Image

N, SIZE = 4096, 2.0
PX = N / SIZE
rng = np.random.default_rng(11)
color = np.zeros((N, N, 3), np.float32)
alpha = np.zeros((N, N), np.float32)
birth = np.ones((N, N), np.float32)


def tile_noise(cells):
    """Smooth tileable value noise, 0..1."""
    g = rng.random((cells, cells)).astype(np.float32)
    t = np.arange(N) * cells / N
    i, f = t.astype(int), (t % 1).astype(np.float32)
    f = f * f * (3 - 2 * f)
    rows = g[:, i] * (1 - f) + g[:, (i + 1) % cells] * f
    return rows[i] * (1 - f[:, None]) + rows[(i + 1) % cells] * f[:, None]


grain = 0.5 * tile_noise(1024) + 0.3 * tile_noise(2048) + 0.2 * tile_noise(400)
fine = rng.random((N, N)).astype(np.float32)

# sRGB 0..1: olive black, dark green, olive brown, grey green, pale grey
TONES = np.array([[0.13, 0.13, 0.095], [0.17, 0.20, 0.13], [0.27, 0.22, 0.12], [0.34, 0.37, 0.29], [0.58, 0.60, 0.53]])
ODDS = [0.36, 0.25, 0.19, 0.14, 0.06]


def colony(cx, cy, radius, when, tone, strength):
    r = radius * PX
    m = int(r * 1.7) + 2
    ix, iy = int(cx * PX), int(cy * PX)
    yy, xx = np.mgrid[-m : m + 1, -m : m + 1].astype(np.float32)
    sel = np.ix_((iy + yy[:, 0].astype(int)) % N, (ix + xx[0].astype(int)) % N)
    d = np.hypot(xx, yy) / r
    if r > 5:
        # Lobed outline that frays with the grain
        th = np.arctan2(yy, xx)
        wob = sum(rng.normal(0, 0.16 / k**0.7) * np.sin(k * th + rng.uniform(0, 6.3)) for k in (2, 3, 4, 5, 7, 9, 13))
        d = d / (1 + wob) + (grain[sel] - 0.5) * 0.65
    edge = np.clip((1.05 - d) / 0.42, 0, 1)
    edge = edge * edge * (3 - 2 * edge)
    a = edge * strength
    c = np.broadcast_to(tone, d.shape + (3,)).copy()
    if r > 5:
        # Grainy with spores: dense dots inside, thinning to single dots outside
        dots = np.clip((grain[sel] * 0.75 + fine[sel] * 0.25 - 0.36 - 0.20 * np.clip(d, 0, 1.2)) * 6, 0, 1)
        a = a * (0.38 + 0.62 * dots)
        ring = np.exp(-(((d - 0.72) / 0.16) ** 2)) * rng.uniform(0, 0.5)
        shade = 1.12 - 0.40 * np.clip(1 - d, 0, 1) - 0.35 * ring - 0.35 * (dots - 0.5)
        c = c * shade[..., None]
    old = alpha[sel]
    new = a + old * (1 - a)
    color[sel] = (c * a[..., None] + color[sel] * (old * (1 - a))[..., None]) / np.maximum(new, 1e-4)[..., None]
    alpha[sel] = new
    b = birth[sel]
    birth[sel] = np.where(a > 0.02, np.minimum(b, when), b) if r <= 5 else np.where(a > 0.12, when, b)


pick = lambda: np.clip(TONES[rng.choice(5, p=ODDS)] * rng.uniform(0.8, 1.2) + rng.normal(0, 0.012, 3), 0, 1)
# Loose clusters; colonies near the middle of one take hold first
for _ in range(950):
    px, py, spread = rng.uniform(0, SIZE), rng.uniform(0, SIZE), rng.uniform(0.025, 0.085)
    base, family = rng.uniform(0.22, 0.95), pick()
    for _ in range(rng.integers(5, 26)):
        ox, oy = rng.normal(0, spread, 2)
        far = np.hypot(ox, oy) / spread
        tone = family * rng.uniform(0.8, 1.25) if rng.random() < 0.7 else pick()
        colony(px + ox, py + oy, min(rng.lognormal(np.log(0.0085), 0.5), 0.026), np.clip(base + 0.10 * far + rng.normal(0, 0.05), 0, 0.99), np.clip(tone, 0, 1), rng.uniform(0.55, 0.95))
    for _ in range(rng.integers(20, 80)):
        ox, oy = rng.normal(0, spread * 1.35, 2)
        colony(px + ox, py + oy, 0.0005 + 0.0015 * rng.random() ** 2.5, np.clip(base + 0.05 + rng.normal(0, 0.08), 0, 0.99), TONES[rng.choice(3)] * 0.8, rng.uniform(0.5, 0.95))
# Lone colonies
for _ in range(120):
    colony(rng.uniform(0, SIZE), rng.uniform(0, SIZE), rng.uniform(0.004, 0.02), rng.uniform(0.2, 0.7), pick(), rng.uniform(0.35, 0.8))

out = sys.argv[1]
to8 = lambda a: (np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)
Image.fromarray(np.dstack([to8(color), to8(alpha)]), "RGBA").save(f"{out}/mold_color.png")
Image.fromarray(to8(birth)).save(f"{out}/mold_birth.png")
