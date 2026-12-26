# python3 speak.py <kokoro dir> <out dir> <part> <parts> : says every line in voices.py (pip install sherpa-onnx numpy)
import sys, os, wave, numpy as np, sherpa_onnx as so
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from voices import UNITS, ADV, ADV_VOICE
K, OUT, part, parts = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
jobs = [(f'{u}.{k}{i}', t, v[0], v[1]) for u, v in UNITS.items() for k, L in v[4].items() for i, t in enumerate(L)]
jobs += [(f'adv{r}.{k}', t, ADV_VOICE[r][0], ADV_VOICE[r][1]) for k, L in ADV.items() for r, t in enumerate(L)]
tts = so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(kokoro=so.OfflineTtsKokoroModelConfig(model=K + '/model.int8.onnx', voices=K + '/voices.bin', tokens=K + '/tokens.txt', data_dir=K + '/espeak-ng-data'), num_threads=1)))
os.makedirs(OUT, exist_ok=True)
for n, t, sid, sp in jobs[part::parts]:
    f = f'{OUT}/{n}.wav'
    if os.path.exists(f): continue
    a = tts.generate(t, sid=sid, speed=sp); x = np.clip(np.array(a.samples), -1, 1)
    with wave.open(f + '.tmp', 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(a.sample_rate); w.writeframes((x * 32767).astype('<i2').tobytes())
    os.rename(f + '.tmp', f)
