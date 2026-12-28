# trim firearm recordings to one shot with its tail, normalise, encode small mono mp3, write assets/sfx_guns.json
import subprocess, sys, json, base64, os, numpy as np
SR = 44100
def load(f):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()
def onsets(x, thr=.25, gap=.25):
    a = np.abs(x); pk = a.max(); out = []; i = 0; g = int(gap * SR)
    idx = np.where(a > thr * pk)[0]
    for j in idx:
        if not out or j - out[-1] > g: out.append(j)
    return out
def cut(x, start, dur, fade=.45, pre=.004):
    s = max(0, start - int(pre * SR)); y = x[s:s + int(dur * SR)].copy()
    n = len(y); f = int(n * fade); y[n - f:] *= np.linspace(1, 0, f) ** 2
    y[:32] *= np.linspace(0, 1, 32)
    return y / (np.abs(y).max() + 1e-9) * .89
def enc(y, br='80k'):
    p = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', br, '-f', 'mp3', '-'], input=y.astype(np.float32).tobytes(), capture_output=True, check=True)
    return p.stdout
F = sys.argv[1]; O = sys.argv[2]; out = {}; rep = []
L = F + '/Prepared SFX Library/'; G = F + '/oga/'
def add(name, f, dur, which=0, thr=.25, fade=.45, br='80k', gain=1):
    x = load(f); on = onsets(x, thr)
    y = cut(x, on[min(which, len(on) - 1)], dur, fade) * gain
    b = enc(y, br); out[name] = 'data:audio/mpeg;base64,' + base64.b64encode(b).decode(); rep.append((name, os.path.basename(f), len(on), round(len(y) / SR, 2), len(b)))
add('g_pistol_1', L + 'Walther PPQ/X_39P.wav', 1.3)
add('g_pistol_far', L + 'Walther PPQ/X_31P.wav', 1.8)
add('g_smg_1', L + 'Carl Gustav M45/G_31P.wav', .9, fade=.6)
add('g_smg_far', L + 'Carl Gustav M45/G_20P.wav', 1.3)
add('g_rifle_1', L + 'AR-15/D_32P.wav', 1.4)
add('g_rifle_far', L + 'AR-15/D_24P.wav', 2.0)
add('g_akrifle_1', L + 'AK-47/C_28P.wav', 1.4)
add('g_akrifle_far', L + 'AK-47/C_31P.wav', 2.0)
add('g_magnum_1', L + '1911/A_42P.wav', 1.9)
add('g_magnum_far', L + '1911/A_34P.wav', 2.2)
add('g_silenced_1', G + 'silencer.wav', .55, thr=.3, fade=.5)
add('g_reload_pistol', G + 'gunreload1.wav', 1.6, thr=.08, fade=.1)
add('g_reload_rifle', G + 'assaultriflereload1_0.wav', 1.6, thr=.08, fade=.1)
x = load(G + 'equipment_clicks3.wav'); on = onsets(x, .3, .3)
for i, k in enumerate(on[:6]):
    y = cut(x, k, .22, .5); b = enc(y, '64k'); rep.append(('click%d' % i, 'equipment_clicks3', k / SR, 0, len(b)))
    if i < 2: out['g_dry_%d' % (i + 1)] = 'data:audio/mpeg;base64,' + base64.b64encode(b).decode()
json.dump(out, open(O, 'w'))
for r in rep: print(r)
print('total', os.path.getsize(O))
