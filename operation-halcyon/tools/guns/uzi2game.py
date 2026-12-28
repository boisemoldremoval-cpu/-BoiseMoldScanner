# Convert the CC0 Micro Uzi (.blend, OpenGameArt) into the game's gun format: grip at the origin, barrel along -z, metres.
import bpy, sys, json, base64, struct
a = sys.argv[sys.argv.index('--')+1:]; src, out = a[0], a[1]
S, OX, OZ = float(a[2]), float(a[3]), float(a[4])          # scale, grip centre (blender x), origin height (blender z)
bpy.ops.wm.open_mainfile(filepath=src, load_ui=False, use_scripts=False)
# atlas: body texture fills the top 3/4, magazine the bottom-left quarter
REG = {'Body': (0, .25, 1, .75), 'Mag': (0, 0, .25, .25)}
PARTS = {'body': ['Body'], 'mag': ['Mag']}
res = {}
for pn, names in PARTS.items():
    P, N, U = [], [], []
    for nm in names:
        o = bpy.data.objects[nm]; me = o.data; me.calc_loop_triangles(); M = o.matrix_world; R = M.to_3x3()
        uvl = me.uv_layers.active.data; cn = me.corner_normals; u0, v0, us, vs = REG[nm]
        for t in me.loop_triangles:
            for li, vi in zip(t.loops, t.vertices):
                w = M @ me.vertices[vi].co; n = (R @ cn[li].vector).normalized(); uv = uvl[li].uv
                P += [w.y * S, (w.z - OZ) * S, (w.x - OX) * S]; N += [n.y, n.z, n.x]
                U += [u0 + min(max(uv.x, 0), 1) * us, v0 + min(max(uv.y, 0), 1) * vs]
    b64 = lambda fmt, arr: base64.b64encode(struct.pack('<%d%s' % (len(arr), fmt), *arr)).decode()
    res[pn] = {'Tex': {'p': b64('h', [round(v * 20000) for v in P]), 'n': b64('b', [max(-127, min(127, round(v * 127))) for v in N]), 'uv': b64('H', [round(v * 65535) for v in U])}}
    print(pn, len(P) // 9, 'tris', 'y', round(min(P[1::3]), 4), round(max(P[1::3]), 4), 'z', round(min(P[2::3]), 4), round(max(P[2::3]), 4), 'x', round(min(P[0::3]), 4), round(max(P[0::3]), 4))
json.dump(res, open(out, 'w'))
