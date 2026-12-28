# Rocketbox TGA -> compact webp: colour, normal, and specular folded into a roughness map (G channel).
import sys, os, re
from PIL import Image
import numpy as np
src, tag, out = sys.argv[1], sys.argv[2], sys.argv[3]
SIZE = {'body': 1024, 'head': 1024, 'helmet': 512, 'equipment': 1024, 'combat_knife': 256}
for f in sorted(os.listdir(src)):
    m = re.match(r'[a-z0-9]+_(.+)_(color|normal|specular)(_acu)?\.tga$', f, re.I)
    if not m: print('skip', f); continue
    part, kind = m.group(1).lower(), m.group(2).lower()
    s = SIZE.get(part, 512); im = Image.open(os.path.join(src, f)).convert('RGB')
    w, h = im.size; sz = (s, max(64, int(s * h / w)))
    if kind == 'normal' and part in ('helmet', 'combat_knife'): sz = (sz[0] // 2, sz[1] // 2)
    im = im.resize(sz, Image.LANCZOS)
    if kind == 'specular':
        a = np.asarray(im.convert('L')).astype(np.float32) / 255
        r = np.clip(.95 - a * .75, .25, 1) * 255   # brighter specular = glossier
        im = Image.fromarray(np.stack([np.full_like(r, 255), r, np.zeros_like(r)], -1).astype(np.uint8)); sz = (sz[0] // 2, sz[1] // 2); im = im.resize(sz, Image.LANCZOS)
    k = {'color': 'c', 'normal': 'n', 'specular': 'r'}[kind]
    o = os.path.join(out, f'rb_{tag}_{part}_{k}.webp'); im.save(o, quality=86 if k == 'c' else 82, method=6)
    print(os.path.basename(o), sz, os.path.getsize(o) // 1024, 'KB')
