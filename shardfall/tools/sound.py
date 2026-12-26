# python3 sound.py <aud dir> <say dir> [part]: masters every effect, voice line and song into ../snd/*.js
# aud = unpacked OpenGameArt packs (see README credits), say = output of speak.py. Needs ffmpeg and numpy.
import sys, os, glob, base64, json, subprocess, numpy as np
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from voices import UNITS, ADV, ADV_VOICE
AUD, SAY = sys.argv[1], sys.argv[2]; PART = sys.argv[3] if len(sys.argv) > 3 else 'all'; SR = 32000
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'snd'); os.makedirs(OUT, exist_ok=True)
def read(p, af=None, ch=1):
    c = ['ffmpeg', '-v', 'error', '-i', p, '-ac', str(ch), '-ar', str(SR)] + (['-af', af] if af else []) + ['-f', 'f32le', '-']
    return np.frombuffer(subprocess.run(c, capture_output=True, check=True).stdout, '<f4').reshape(-1, ch).astype(float)
def mp3(x, rate):
    x = np.clip(x, -1, 1).astype('<f4'); return subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', str(x.shape[1]), '-i', '-', '-c:a', 'libmp3lame', '-b:a', rate, '-write_xing', '0', '-map_metadata', '-1', '-f', 'mp3', '-'], input=x.tobytes(), capture_output=True, check=True).stdout
def trim(x, th=.02, pre=.004):
    a = np.where(abs(x).max(1) > abs(x).max() * th)[0]; return x[max(0, a[0] - int(pre * SR)):a[-1] + 1]
def fade(x, i=.002, o=.04):
    x = x.copy(); n = max(1, int(i * SR)); m = min(len(x), int(o * SR)); x[:n] *= np.linspace(0, 1, n)[:len(x[:n]), None]; x[-m:] *= np.linspace(1, 0, m)[:, None]; return x
def level(x, rms, pk=.92): # loudest 50 ms window to the target, soft-limited
    w = int(.05 * SR); e = np.convolve((x ** 2).mean(1), np.ones(w) / w, 'same'); x = x * rms / (np.sqrt(e.max()) + 1e-9); return np.tanh(x / pk) * pk
def speed(p): return f'asetrate={int(SR * p)},aresample={SR}'
F = lambda pat: sorted(glob.glob(f'{AUD}/{pat}', recursive=True))
def G(d, *n): return [q for k in n for q in F(f'{d}/x/**/{k}')[:1]]
# key: (files, pitch, max seconds, level, extra filter)
FX = {
 'rifle': (G('imp', 'Gunshot 14.wav', 'Gunshot 19.wav', 'Gunshot 12.wav', 'Gunshot 15.wav'), 1.05, .32, .26, 'highpass=f=140'),
 'flame': (G('c150', 'Fire Spell Impact 1_*', 'Fire Spell Impact 2_*', 'Fire Spell Impact 4_*'), .8, .9, .24, None),
 'cannon': (G('imp', 'Gunshot 1.wav', 'Gunshot 2.wav', 'Gunshot 3.wav'), .7, .9, .34, 'bass=g=7:f=110'),
 'siege': (G('c150', 'explosion_crunch_001*', 'explosion_crunch_003*'), .72, 1.5, .42, 'bass=g=9:f=80'),
 'missile': (G('sf50', 'rocket_01.ogg') + G('c150', 'ZapLauncher_02*'), 1.0, .7, .22, None),
 'turret': (G('c150', 'HeavyShot_01*', 'HeavyShot_02*', 'HeavyShot_03*'), .95, .4, .26, None),
 'spit': (G('cr1', 'spit_01.ogg', 'spit_02.ogg', 'spit_03.ogg'), .85, .45, .24, 'bass=g=5'),
 'claw': (G('cr2', 'attack_01.ogg', 'attack_02.ogg', 'attack_03.ogg', 'slime_03.ogg') + G('c150', 'knife_slice_*'), .95, .35, .22, None),
 'barb': (G('cr2', 'bug_05.ogg', 'bug_08.ogg', 'bug_10.ogg'), .9, .3, .2, None),
 'gore': (G('cr1', 'monster_06.ogg') + G('cr2', 'roar_05.ogg', 'roar_06.ogg'), .72, .8, .34, 'bass=g=6'),
 'blade': (G('c150', 'EnergyZap*', 'ElectroZap*', 'knife_slice2*'), 1.1, .45, .24, None),
 'prism': (G('c150', 'Laser Rifle 1_*', 'Laser Rifle 3_*', 'Laser Rifle 5_*'), 1.15, .6, .22, 'highpass=f=160'),
 'orb': (G('spc', 'laser2.ogg', 'laser4.ogg') + G('dig', 'zap1.mp3'), .8, .5, .2, 'lowpass=f=6500'),
 'beam': (G('c150', 'Laser Beam 2_*', 'Laser Beam 4_*'), .85, 1.3, .3, 'bass=g=5'),
 'hit': (G('imp', 'Impact 2.wav', 'Impact 5.wav', 'Impact 7.wav', 'Impact 8.wav'), 1.0, .28, .2, None),
 'splat': (G('cr2', 'slime_01.ogg', 'slime_02.ogg', 'slime_04.ogg', 'slime_08.ogg'), .9, .4, .24, None),
 'shield': (G('sf60', 'sfx_10a.ogg', 'sfx_10b.ogg', 'sfx_10c.ogg'), 1.2, .4, .15, 'highpass=f=300'),
 'boom': (G('spc', 'explosion1.ogg', 'explosion4.ogg', 'explosion6.ogg') + G('c150', 'explosion_crunch_000*'), .85, 1.1, .34, 'bass=g=6:f=90'),
 'bigboom': (G('c150', 'explosion_crunch_004*', 'explosion_crunch_002*') + G('spc', 'explosion5.ogg'), .66, 2.6, .46, 'bass=g=10:f=70'),
 'fold': (G('spc', 'warpout.ogg'), 1.3, 1.5, .28, None),
 'glass': (G('c150', 'BreakGlass_01*', 'BreakGlass_02*', 'BreakGlass_03*'), .85, .5, .24, None),
 'die_v': (G('cr2', 'human_02.ogg', 'human_06.ogg', 'human_07.ogg', 'human_03.ogg'), .95, .6, .24, 'highpass=f=250,lowpass=f=4200'),
 'die_m': (G('cr2', 'die_01.ogg', 'die_02.ogg', 'die_04.ogg') + G('cr1', 'scream_02.ogg'), .9, .7, .26, None),
 'die_mbig': (G('cr1', 'monster_04.ogg', 'roar_02.ogg'), .6, 1.5, .4, 'bass=g=6'),
 'die_a': (G('sf50', 'teleport_01.ogg', 'teleport_02.ogg'), .8, 1.0, .24, 'aecho=.7:.5:60|110:.35|.2'),
 'mine': (G('cc100', 'glass_01.ogg', 'glass_03.ogg', 'metal_03.ogg'), 1.25, .22, .12, 'highpass=f=700'),
 'weld': (G('c150', 'Retro Electric 02*', 'Retro Electric 21*'), 1.3, .3, .1, 'highpass=f=900'),
 'place_v': (G('cc100', 'slam_01.ogg', 'slam_04.ogg'), .75, .8, .32, 'bass=g=6'),
 'place_m': (G('cr1', 'burble_01.ogg', 'burble_02.ogg'), .7, 1.1, .3, 'bass=g=5'),
 'place_a': (G('sf50', 'teleport_02.ogg'), .65, 1.4, .26, 'aecho=.7:.5:80|150:.4|.25'),
 'hatch': (G('cr2', 'slime_05.ogg', 'slime_06.ogg'), .75, .6, .26, None),
 'deploy': (G('cc100', 'machine_01.ogg', 'machine_02.ogg'), .9, 1.2, .24, None),
 'lift': (G('sf50', 'rocket_01.ogg'), .5, 2.2, .26, 'lowpass=f=2600,bass=g=8'),
 'cloak': (G('dig', 'phaserDown1.mp3', 'phaserUp4.mp3'), .7, .9, .2, 'aecho=.7:.5:50|90:.4|.25'),
 'blink': (G('dig', 'phaseJump2.mp3', 'phaseJump4.mp3'), .9, .6, .22, None),
 'stim': (G('cr2', 'human_04.ogg', 'human_08.ogg'), 1.0, .5, .2, 'highpass=f=350,lowpass=f=3600'),
 'roar': (G('cr2', 'roar_04.ogg') + G('cr1', 'roar_02.ogg'), .55, 1.6, .42, 'bass=g=7'),
 'storm': (G('c150', 'Lightning Spell Impact 1_*', 'Lightning Spell Impact 3_*', 'Lightning Spell Impact 5_*'), .85, 1.4, .34, 'bass=g=5'),
 'scan': (G('sf60', 'sfx_18a.ogg', 'sfx_18b.ogg'), .9, 1.4, .22, 'aecho=.7:.5:120|240:.4|.2'),
 'still': (G('c150', 'Ice Spell Impact 1_*', 'Ice Spell Impact 3_*'), .7, 2.0, .3, 'aecho=.7:.5:90|180:.4|.25'),
 'click': (G('cc100', 'switch_01.ogg', 'switch_02.ogg'), 1.2, .12, .12, None),
 'bad': (G('sf50', 'beep_02.ogg'), .55, .3, .14, None),
 'good': (G('dig', 'powerUp7.mp3'), .8, .8, .14, 'aecho=.7:.5:70:.3'),
 'alarm': (G('sf50', 'beep_03.ogg'), .8, .5, .16, 'aecho=.8:.6:180|360:.5|.25'),
}
C1, C2, M2, GR = 'cr1', 'cr2', 'mon', 'gro'
# Mycel replies are creature calls: unit -> kind -> clips, plus pitch
CR = {
 'm_wrk': (1.05, {'sel': G(C2, 'alien_08.ogg', 'bug_05.ogg') + G(C1, 'alien_05.ogg'), 'yes': G(C1, 'bug_02.ogg') + G(C2, 'bug_10.ogg', 'alien_11.ogg'), 'atk': G(C2, 'bug_13.ogg', 'attack_03.ogg'), 'pis': G(C1, 'burble_01.ogg') + G(C2, 'alien_10.ogg'), 'rdy': G(C1, 'alien_01.ogg')}),
 'm_inf': (.95, {'sel': G(M2, 'Monster-4.wav', 'Monster-7.wav', 'monster-9.wav'), 'yes': G(M2, 'Monster-8.wav', 'monster-10.wav', 'monster-17.wav'), 'atk': G(C2, 'monster_11.ogg', 'monster_14.ogg') + G(C1, 'monster_02.ogg'), 'pis': G(C1, 'monster_01.ogg') + G(C2, 'monster_17.ogg'), 'rdy': G(M2, 'Monster-1.wav')}),
 'm_bst': (.9, {'sel': G(C2, 'slime_02.ogg', 'slime_08.ogg') + G(C1, 'burble_02.ogg'), 'yes': G(C2, 'slime_05.ogg', 'slime_06.ogg', 'slime_04.ogg'), 'atk': G(C1, 'scream_01.ogg', 'hurt_02.ogg'), 'pis': G(C1, 'burp_01.ogg', 'burp_02.ogg'), 'rdy': G(C1, 'burble_01.ogg')}),
 'm_rng': (.82, {'sel': G(GR, 'monster.1.ogg', 'monster.4.ogg', 'monster.12.ogg'), 'yes': G(GR, 'monster.3.ogg', 'monster.7.ogg', 'monster.13.ogg'), 'atk': G(GR, 'monster.14.ogg', 'monster.15.ogg', 'monster.16.ogg'), 'pis': G(GR, 'monster.8.ogg', 'monster.9.ogg'), 'rdy': G(GR, 'monster.2.ogg')}),
 'm_air': (.8, {'sel': G(C2, 'alien_07.ogg', 'monster_16.ogg', 'monster_18.ogg'), 'yes': G(C1, 'alien_02.ogg', 'alien_03.ogg') + G(C2, 'alien_12.ogg'), 'atk': G(C2, 'monster_19.ogg', 'die_04.ogg'), 'pis': G(C1, 'alien_04.ogg', 'scream_02.ogg'), 'rdy': G(C2, 'monster_17.ogg')}),
 'm_big': (.62, {'sel': G(C1, 'monster_07.ogg') + G(C2, 'monster_09.ogg', 'grunt_07.ogg'), 'yes': G(C2, 'monster_12.ogg', 'grunt_08.ogg', 'grunt_06.ogg'), 'atk': G(C2, 'roar_05.ogg', 'roar_06.ogg') + G(C1, 'roar_02.ogg'), 'pis': G(C2, 'monster_20.ogg') + G(C1, 'monster_04.ogg'), 'rdy': G(C2, 'roar_04.ogg')}),
}
VFX = {
 'radio': 'highpass=f=320,lowpass=f=3500,acompressor=threshold=-24dB:ratio=8:attack=3:release=60:makeup=8,acrusher=bits=9:mix=.35:mode=log,equalizer=f=1800:t=q:w=1.2:g=5',
 'choir': 'acompressor=threshold=-22dB:ratio=4:makeup=4,chorus=.85:.9:22:.22:.4:1.2,aecho=.85:.7:70|150:.2|.12,highpass=f=100,treble=g=4',
 'hive': 'acompressor=threshold=-22dB:ratio=5:makeup=5,aecho=.85:.7:29|61:.22|.14,bass=g=2,treble=g=4',
}
b64 = lambda b: base64.b64encode(b).decode()
def fx(job):
    f, pitch, sec, lv, af = job; x = read(f, speed(pitch) + (',' + af if af else '')); x = trim(x); x = fade(x[:int(sec * SR)], .001, min(.35 * sec, .3)); return b64(mp3(level(x, lv), '56k'))
def say(job):
    n, pitch, fxn = job; x = trim(read(f'{SAY}/{n}.wav'), .015, .02); t = '/tmp' if 0 else SAY; p = f'{t}/{n}.t.f32'; x.astype('<f4').tofile(p)
    af = f'{speed(pitch)},apad=pad_dur={.12 if fxn == "radio" else .5},{VFX[fxn]}'
    c = ['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', p, '-af', af, '-ar', str(SR), '-ac', '1', '-f', 'f32le', '-']; y = np.frombuffer(subprocess.run(c, capture_output=True, check=True).stdout, '<f4').reshape(-1, 1).astype(float); os.remove(p)
    y = trim(y, .012, .01)
    if fxn == 'hive': # a second, deeper voice under the first
        z = np.interp(np.arange(len(y)) * .84, np.arange(len(y)), y[:, 0])[:, None]; y = y + np.roll(z, int(.012 * SR), 0) * .22
    if fxn == 'radio': # squelch before and after
        r = np.random.default_rng(len(y)); q = lambda s, a: (r.normal(0, a, (int(s * SR), 1)) * np.linspace(1, .4, int(s * SR))[:, None]); y = np.concatenate([q(.035, .05), y / (abs(y).max() + 1e-9) + r.normal(0, .006, y.shape), q(.06, .06)])
    return b64(mp3(level(fade(y, .002, .05), .2), '48k'))
def call(job):
    f, pitch = job; x = trim(read(f, speed(pitch) + ',aecho=.8:.5:38|70:.25|.14')); return b64(mp3(level(fade(x[:int(1.5 * SR)], .002, .1), .21), '48k'))
def song(job):
    f, sec, lv = job; x = read(f, None, 2); x = trim(x, .005); x = x[:int(sec * SR)]; x = x * lv / np.sqrt((x ** 2).mean()); x = np.tanh(x / .9) * .9; return b64(mp3(fade(x, .4, 4), '88k'))
SONGS = {'menu': ('observe.ogg', 134, .11), 'v': ('kohle.ogg', 107, .12), 'm': ('horse.ogg', 77, .11), 'a': ('array.ogg', 104, .11), 'x': ('void.ogg', 200, .11)}
if __name__ == '__main__':
    pool = ThreadPoolExecutor(4)
    def many(d, fn): # {key: [jobs]} -> {key: [b64]}
        k = [(a, j) for a, L in d.items() for j in L]; r = {}
        for (a, _), o in zip(k, pool.map(lambda q: fn(q[1]), k)): r.setdefault(a, []).append(o)
        return r
    def save(n, var, d): s = f'{var}({json.dumps(n)},{json.dumps(d, separators=(",", ":"))});\n'; open(f'{OUT}/{n}.js', 'w').write(s); print(n, len(s) // 1024, 'KB', len(d), 'keys')
    if PART in ('all', 'fx'):
        for k, v in FX.items():
            if not v[0]: raise SystemExit('no files for ' + k)
        save('fx', 'SND_ADD', many({k: [(f, *v[1:]) for f in v[0]] for k, v in FX.items()}, fx))
    if PART in ('all', 'vox'):
        for r, id in enumerate('vma'):
            d = {f'{u}.{k}': [(f'{u}.{k}{i}', v[2], v[3]) for i in range(len(L))] for u, v in UNITS.items() if u[0] == id for k, L in v[4].items()}
            d.update({f'adv.{k}': [(f'adv{r}.{k}', ADV_VOICE[r][2], ADV_VOICE[r][3])] for k in ADV}); o = many(d, say)
            if id == 'm': o.update(many({f'{u}.{k}': [(f, p) for f in L] for u, (p, q) in CR.items() for k, L in q.items()}, call))
            save('vox_' + id, 'SND_ADD', o)
    if PART in ('all', 'mus'):
        for k, o in zip(SONGS, pool.map(song, [(f'{AUD}/mus/{a}', b, c) for a, b, c in SONGS.values()])): save('mus_' + k, 'SND_ADD', {'mus_' + k: [o]})
