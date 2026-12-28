# Build game-ready soldiers from the MakeHuman CC0 base mesh.
# Steps: shape (macro + face targets) -> joints -> repose on the full MH skeleton (arms down, fingers gripping)
#        -> fit segment lengths to the game rig's joints -> collapse 139 MH weights onto the game's 11 joints.
import sys, json, gzip, math, os
import numpy as np

MH = os.environ.get('MHDATA') or sys.argv[1]   # .../makehuman/data
OUT = sys.argv[2] if len(sys.argv) > 2 else ''
D = lambda *p: os.path.join(MH, *p)

# ---------------------------------------------------------------- base mesh
V0, VT, faces = [], [], []           # faces: (group, [(vi, ti)...])
cur = None
for line in open(D('3dobjs', 'base.obj'), encoding='utf-8', errors='replace'):
    t = line.split()
    if not t: continue
    if t[0] == 'v': V0.append([float(x) for x in t[1:4]])
    elif t[0] == 'vt': VT.append([float(x) for x in t[1:3]])
    elif t[0] == 'g': cur = t[1]
    elif t[0] == 'f':
        faces.append((cur, [(int(p.split('/')[0]) - 1, int(p.split('/')[1]) - 1 if '/' in p and p.split('/')[1] else -1) for p in t[1:]]))
V0 = np.array(V0); VT = np.array(VT)
NV = len(V0)

_tcache = {}
def target(path):
    if path not in _tcache:
        d = np.zeros((NV, 3))
        for line in open(D('targets', path)):
            if line.startswith('#') or not line.strip(): continue
            p = line.split(); d[int(p[0])] = [float(p[1]), float(p[2]), float(p[3])]
        _tcache[path] = d
    return _tcache[path]

def tri(val):  # MakeHuman's min/average/max blend for a 0..1 slider
    if val < .5: return {'min': (.5 - val) * 2, 'average': 1 - (.5 - val) * 2}
    return {'average': 1 - (val - .5) * 2, 'max': (val - .5) * 2}

def shape(p):
    V = V0.copy()
    mu, we = tri(p['muscle']), tri(p['weight'])
    for mk, mw in mu.items():
        for wk, ww in we.items():
            if mw * ww <= 0: continue
            V += mw * ww * target(f'macrodetails/universal-male-young-{mk}muscle-{wk}weight.target')
            h = p['height']
            if h > 0: V += mw * ww * h * target(f'macrodetails/height/male-young-{mk}muscle-{wk}weight-maxheight.target')
            if h < 0: V += mw * ww * -h * target(f'macrodetails/height/male-young-{mk}muscle-{wk}weight-minheight.target')
            V += mw * ww * p.get('ideal', .6) * target(f'macrodetails/proportions/male-young-{mk}muscle-{wk}weight-idealproportions.target')
    for race, rw in p['race'].items():
        if rw > 0: V += rw * target(f'macrodetails/{race}-male-young.target')
    for t, w in p.get('face', {}).items():
        V += w * target(t)
    return V

# ---------------------------------------------------------------- skeleton
SK = json.load(open(D('rigs', 'default.mhskel')))
WTS = json.load(open(D('rigs', 'default_weights.mhw')))['weights']
BONES = SK['bones']
def joint(V, name): return V[SK['joints'][name]].mean(axis=0)
def head_of(V, b): return joint(V, BONES[b]['head'])
def tail_of(V, b): return joint(V, BONES[b]['tail'])
order = []                                           # parents before children
def visit(b):
    if b in order: return
    par = BONES[b]['parent']
    if par: visit(par)
    order.append(b)
for b in BONES: visit(b)

def rot_between(a, b):                               # rotation matrix taking direction a onto b
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b)
    v = np.cross(a, b); c = float(np.dot(a, b))
    if np.linalg.norm(v) < 1e-9: return np.eye(3)
    K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + K + K @ K * (1 / (1 + c))
def axis_angle(ax, ang):
    ax = np.asarray(ax, float); ax = ax / np.linalg.norm(ax)
    K = np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]])
    return np.eye(3) + math.sin(ang) * K + (1 - math.cos(ang)) * K @ K

def chain(b, key):
    while b:
        if key(b): return True
        b = BONES[b]['parent']
    return False

def repose(V):
    """Forward kinematics on the MH skeleton with world-space rotations chosen per bone; then linear blend skinning."""
    H = {b: head_of(V, b) for b in BONES}; T = {b: tail_of(V, b) for b in BONES}
    G = {}                                            # bone -> (R, t) world transform: x' = R x + t
    for b in order:
        par = BONES[b]['parent']
        R0, t0 = G[par] if par else (np.eye(3), np.zeros(3))
        h = R0 @ H[b] + t0; d = R0 @ (T[b] - H[b])    # where the bone currently sits after its parents moved
        L = np.eye(3)
        down = np.array([0, -1, 0.])
        sx = 1 if b.endswith('.L') else -1                 # MH .L sits at +x
        aim = lambda child, want: rot_between(R0 @ H[child] + t0 - h, np.array(want, float))
        sfx = b[-2:]
        if b.startswith('upperarm01'): L = aim('lowerarm01' + sfx, [sx * .1, -1, 0])        # arms hang, just clear of the hips
        elif b.startswith('lowerarm01'): L = aim('wrist' + sfx, [sx * .02, -1, .1])          # elbows a touch bent
        elif b.startswith('upperleg01'): L = aim('lowerleg01' + sfx, [sx * .02, -1, 0])
        elif b.startswith('lowerleg01'): L = aim('foot' + sfx, [0, -1, -.03])
        elif b.startswith('finger') and not b.startswith('finger1'):
            seg = int(b.split('-')[1][0])
            # curl about the hand's side-to-side axis (palms face inward once the arms hang down)
            L = axis_angle([1, 0, 0], -[0, .95, 1.2, .8][seg])
        elif b.startswith('finger1'):
            seg = int(b.split('-')[1][0]); L = axis_angle([1, 0, 0], -[0, .35, .45, .4][seg])
        # world transform: first parent's, then rotate about this bone's (moved) head
        R = L @ R0; t = L @ (t0 - h) + h
        G[b] = (R, t)
    out = np.zeros_like(V); acc = np.zeros(len(V))
    for b, lst in WTS.items():
        if b not in G: continue
        R, t = G[b]; idx = np.array([i for i, _ in lst]); w = np.array([w for _, w in lst])
        out[idx] += w[:, None] * (V[idx] @ R.T + t); acc[idx] += w
    miss = acc < 1e-6; out[miss] = V[miss]; out[~miss] /= acc[~miss, None]
    return out, G

# ---------------------------------------------------------------- game rig mapping
WTS_HEAD = {i: w for i, w in WTS['head']}
GAME = ['root', 'upper', 'head', 'armL', 'foreL', 'armR', 'foreR', 'legL', 'shinL', 'legR', 'shinR']
def game_bone(b):
    s = 'L' if b.endswith('.L') else 'R' if b.endswith('.R') else ''
    # MakeHuman's .L is the character's left, which sits at +x; the game's armL is at -x, so sides swap
    sw = {'L': 'R', 'R': 'L', '': ''}[s]
    if chain(b, lambda c: c.startswith('lowerarm01')): return 'fore' + sw
    if chain(b, lambda c: c.startswith('upperarm01')): return 'arm' + sw
    if chain(b, lambda c: c.startswith('lowerleg01')): return 'shin' + sw
    if chain(b, lambda c: c.startswith('upperleg01')): return 'leg' + sw
    if b in ('head', 'jaw', 'neck03') or chain(b, lambda c: c == 'head'): return 'head'
    if b in ('root', 'spine05', 'pelvis.L', 'pelvis.R'): return 'root'
    return 'upper'

def build(p, name):
    V = shape(p)
    V, G = repose(V)
    # MH units are decimetres; MH .L is +x. Scale so the head centre lands at the game's 1.675 m.
    eyes = np.array([i for g, f in faces if g in ('helper-l-eye', 'helper-r-eye') for i, _ in f])
    ground = V[:, 1][np.array([i for g, f in faces if g == 'body' for i, _ in f])].min()
    V[:, 1] -= ground
    hc = V[eyes].mean(axis=0)
    s = (1.675 + .005) / hc[1] * p.get('scale', 1)
    V *= s
    # joint positions after posing (scaled)
    Vs = shape(p)
    def jpos(b): R, t = G[b]; return (R @ head_of(Vs, b) + t - np.array([0, ground, 0])) * s
    human = {
        'legL': jpos('upperleg01.R'), 'legR': jpos('upperleg01.L'), 'shinL': jpos('lowerleg01.R'), 'shinR': jpos('lowerleg01.L'),
        'armL': jpos('upperarm01.R'), 'armR': jpos('upperarm01.L'), 'foreL': jpos('lowerarm01.R'), 'foreR': jpos('lowerarm01.L'),
        'wristL': jpos('wrist.R'), 'wristR': jpos('wrist.L'), 'ankleL': jpos('foot.R'), 'ankleR': jpos('foot.L'),
        'upper': jpos('spine03'), 'root': jpos('spine05'),
    }
    hw = np.array([WTS_HEAD.get(i, 0) for i in range(NV)])
    hv = V[(hw > .95)]
    human['head'] = (hv.min(axis=0) + hv.max(axis=0)) / 2
    # game joints (buildRig, non-slim)
    hx, sx = p['rig']['hipX'], p['rig']['shX']
    game = {'legL': [-hx, .92, 0], 'legR': [hx, .92, 0], 'shinL': [-hx, .48, 0], 'shinR': [hx, .48, 0],
            'armL': [-sx, 1.45, 0], 'armR': [sx, 1.45, 0], 'foreL': [-sx, 1.16, 0], 'foreR': [sx, 1.16, 0],
            'upper': [0, 1.0, 0], 'head': [0, 1.675, .005], 'root': [0, .96, 0]}
    # per-vertex game-bone weights (normalised)
    W = np.zeros((NV, len(GAME)))
    for b, lst in WTS.items():
        gi = GAME.index(game_bone(b))
        for i, w in lst: W[i, gi] += w
    sw = W.sum(axis=1); W[sw > 0] /= sw[sw > 0, None]
    # fit: translate each segment so its joint lands on the game's joint, blended by weight.
    # Segment ends (wrists, ankles) are matched through their parent's offset; limbs keep their own lengths
    # but the knees/elbows line up with the game's pivots so the existing animations bend in the right place.
    off = {k: np.array(game[k]) - human[k] for k in game}
    # children inherit vertical offsets so lengths stay sensible: shins follow the knee, forearms the elbow
    return V, W, human, game, s

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    P = json.load(open(sys.argv[3]))
    for name, p in P.items():
        V, W, human, game, s = build(p, name)
        np.save(os.path.join(OUT, name + '_V.npy'), V); np.save(os.path.join(OUT, name + '_W.npy'), W)
        print(name, 'scale', round(s, 4), 'height', round(V[:, 1].max(), 3))
        for k in ('legL', 'shinL', 'armL', 'foreL', 'wristL', 'ankleL', 'upper', 'head'):
            print('  ', k, np.round(human[k], 3), '->', game.get(k))
