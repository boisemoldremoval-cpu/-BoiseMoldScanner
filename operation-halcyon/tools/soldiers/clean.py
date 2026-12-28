# Remove real-world insignia (flag, rank, unit tabs, name tapes) by cloning plain uniform cloth over them.
import sys, os
from PIL import Image, ImageFilter
import numpy as np
D = os.path.dirname(os.path.abspath(__file__)) + '/'
VEST = {'m01', 'm03', 'm04', 'f01', 'f02'}
SLEEVES = [((270, 1060, 440, 1290), 250), ((1610, 1060, 1800, 1310), 250)]          # (rect in 2048 px, clone shift down)
CHEST = [((805, 1105, 925, 1170), 330), ((1120, 1105, 1245, 1170), 330), ((985, 1185, 1075, 1280), 300)]
def clone(a, rects, scale):
    a = a.astype(np.float32)
    for (x0, y0, x1, y1), dy in rects:
        x0, y0, x1, y1, dy = [int(v * scale) for v in (x0, y0, x1, y1, dy)]
        f = max(2, int(14 * scale))
        X0, Y0, X1, Y1 = x0 - f, y0 - f, x1 + f, y1 + f
        src = a[Y0 + dy:Y1 + dy, X0:X1].copy()
        m = np.zeros((Y1 - Y0, X1 - X0), np.float32); m[f:-f, f:-f] = 1
        m = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(f / 2))).astype(np.float32)[..., None] / 255
        m = np.clip(m * 1.6, 0, 1)
        a[Y0:Y1, X0:X1] = a[Y0:Y1, X0:X1] * (1 - m) + src * m
    return np.clip(a, 0, 255).astype(np.uint8)
for k in sys.argv[1:]:
    rects = SLEEVES + ([] if k in VEST else CHEST)
    if k == 'm03': rects = [((270, 985, 445, 1225), -260), ((1585, 945, 1795, 1185), -240)]   # rolled sleeves: patches sit higher, skin below
    c = np.asarray(Image.open(D + f'src_{k}_body.tga').convert('RGB'))
    c = clone(c, rects, 1.0)
    Image.fromarray(c).save(D + f'clean_{k}_body.png')
    Image.fromarray(c).resize((1024, 1024), Image.LANCZOS).save(D + f'rb_{k}_body_c.webp', quality=86, method=6)
    n = np.asarray(Image.open(D + f'rb_{k}_body_n.webp').convert('RGB'))
    Image.fromarray(clone(n, rects, .5)).save(D + f'rb_{k}_body_n.webp', quality=82, method=6)
    print(k, 'cleaned', len(rects), 'areas')
