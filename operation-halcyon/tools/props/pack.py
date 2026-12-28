# simplify a Poly Haven glTF with gltfpack, then embed buffer and down-sized JPEG textures: one self-contained .gltf
import json, sys, os, subprocess, base64, io, struct
from PIL import Image
src, name, ratio, out, tex = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4], int(sys.argv[5])
tmp = os.path.join(os.path.dirname(out), '_' + name + '.gltf')
subprocess.run([os.path.join(os.path.dirname(__file__), 'node_modules/.bin/gltfpack'), '-i', os.path.join(src, name + '_1k.gltf'), '-o', tmp, '-si', ratio, '-noq', '-kn', '-km', '-tr', '-sv'] + (['-sa'] if os.environ.get('SA') else []), check=True, capture_output=True)
g = json.load(open(tmp)); base = os.path.dirname(tmp)
for b in g['buffers']:
    if 'uri' in b and not b['uri'].startswith('data:'):
        data = open(os.path.join(base, b['uri']), 'rb').read(); b['uri'] = 'data:application/octet-stream;base64,' + base64.b64encode(data).decode(); b['byteLength'] = len(data)
for im in g.get('images', []):
    u = im['uri']; p = os.path.join(base, u) if os.path.exists(os.path.join(base, u)) else os.path.join(src, u)
    I = Image.open(p).convert('RGB'); s = tex // 2 if '_arm_' in u or 'spec' in u else tex; I = I.resize((s, s), Image.LANCZOS)
    bio = io.BytesIO(); I.save(bio, 'JPEG', quality=82); im['uri'] = 'data:image/jpeg;base64,' + base64.b64encode(bio.getvalue()).decode(); im.pop('mimeType', None)
tris = 0; mn = [1e9] * 3; mx = [-1e9] * 3
for m in g['meshes']:
    for pr in m['primitives']:
        a = g['accessors'][pr['indices']]; tris += a['count'] // 3
        P = g['accessors'][pr['attributes']['POSITION']]
        for i in range(3): mn[i] = min(mn[i], P['min'][i]); mx[i] = max(mx[i], P['max'][i])
json.dump(g, open(out, 'w'), separators=(',', ':'))
for f in os.listdir(base):
    if f.startswith('_' + name): os.remove(os.path.join(base, f))
print(name, 'tris', tris, 'bbox', [round(v, 3) for v in mn], [round(v, 3) for v in mx], 'KB', os.path.getsize(out) // 1024, 'nodes', len(g['nodes']))
