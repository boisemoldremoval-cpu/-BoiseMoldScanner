# Works out surface height from each scanned normal map and stores it in that map's blue channel,
# which the game does not otherwise need (z follows from x and y). Run once on fresh normal maps.
import sys, numpy as np
from PIL import Image
for name in sys.argv[2:]:
    p = f'{sys.argv[1]}/{name}_n.webp'; a = np.asarray(Image.open(p).convert('RGB')).astype(float) / 255
    x, y = a[..., 0] * 2 - 1, a[..., 1] * 2 - 1; z = np.sqrt(np.clip(1 - x * x - y * y, .05, 1)); gx, gy = -x / z, y / z  # green points up the image
    h, w = x.shape; fx = np.fft.fftfreq(w)[None, :] * 2j * np.pi; fy = np.fft.fftfreq(h)[:, None] * 2j * np.pi; d = (np.abs(fx) ** 2 + np.abs(fy) ** 2); d[0, 0] = 1
    H = (np.conj(fx) * np.fft.fft2(gx) + np.conj(fy) * np.fft.fft2(gy)) / d; H *= 1 - np.exp(-(np.hypot(np.fft.fftfreq(w)[None, :] * w, np.fft.fftfreq(h)[:, None] * h) / 3) ** 2)  # drop slow drift
    H = np.real(np.fft.ifft2(H)); lo, hi = np.percentile(H, 1.5), np.percentile(H, 98.5); H = np.clip((H - lo) / (hi - lo), 0, 1)
    out = np.dstack([a[..., 0], a[..., 1], H]); Image.fromarray((out * 255 + .5).astype('uint8')).save(p, quality=88, method=6); print(name, w, h, round(float(H.mean()), 2))
