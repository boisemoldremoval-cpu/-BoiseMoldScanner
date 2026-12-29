"""Synthesizes public/soundtrack.wav, so the ad has no music licensing to clear.

Cue times match src/MoldAd.tsx (30 fps). Run: python3 scripts/make-soundtrack.py
"""
import wave
from pathlib import Path
import numpy as np

SR, DUR = 48000, 20.0
N = int(SR * DUR)
rng = np.random.default_rng(7)
mix = np.zeros((N, 2))
f = lambda frame: frame / 30


def add(sig, at, gain=1.0, pan=0.0):
    i = int(at * SR)
    sig = sig[: N - i]
    mix[i : i + len(sig), 0] += sig * gain * np.sqrt((1 - pan) / 2)
    mix[i : i + len(sig), 1] += sig * gain * np.sqrt((1 + pan) / 2)


def band(sig, lo, hi):
    s = np.fft.rfft(sig)
    q = np.fft.rfftfreq(len(sig), 1 / SR)
    s *= 1 / (1 + (lo / np.maximum(q, 1)) ** 4) / (1 + (q / hi) ** 4)
    return np.fft.irfft(s, len(sig))


def time(d):
    return np.arange(int(d * SR)) / SR


def click():
    t = time(0.05)
    return band(rng.normal(size=t.size), 1500, 7000) * np.exp(-t * 160)


def hit():
    t = time(1.6)
    body = np.sin(2 * np.pi * (46 * t + 9 * (1 - np.exp(-t * 16)) / 4)) * np.exp(-t * 3.6)
    return body + 0.25 * band(rng.normal(size=t.size), 80, 700) * np.exp(-t * 14)


def whoosh(d):
    t = time(d)
    return band(rng.normal(size=t.size), 350, 3800) * np.sin(np.pi * t / d) ** 3


def pad(freqs, d, attack, release):
    t = time(d)
    out = sum(
        np.sin(2 * np.pi * fr * det * t + rng.uniform(0, 6)) / h**1.7
        for fr in freqs for det in (0.997, 1, 1.003) for h, fr in ((h, fr * h) for h in (1, 2, 3))
    )
    return out * np.clip(t / attack, 0, 1) * np.clip((d - t) / release, 0, 1) / len(freqs) / 3


def pluck(fr):
    t = time(1.3)
    return sum(np.sin(2 * np.pi * fr * h * t) * np.exp(-t * (3.5 + 2.5 * h)) / h**1.4 for h in (1, 2, 3, 4))


# Crawl space: low drone, air, drips
add(pad([55, 82.4, 110], f(385), 1.5, 1.2), 0, 0.42)
air = band(rng.normal(size=int(f(390) * SR)), 120, 650)
add(air * np.clip((f(390) - time(f(390))[: air.size]) * 1.2, 0, 1), 0, 0.10)
for at, p in ((1.7, 0.5), (3.6, -0.6), (6.9, -0.3), (7.6, 0.4), (9.7, 0.6)):
    t = time(0.25)
    add(np.sin(2 * np.pi * (1100 * t + 900 * t**2)) * np.exp(-t * 32), at, 0.07, p)

add(click(), f(8), 1.1, 0.2)
add(click(), f(12), 0.5, 0.2)
add(click(), f(16), 0.8, 0.2)
for at in (135, 195, 255):
    add(whoosh(0.5), f(at) - 0.3, 0.16)
    add(hit(), f(at), 0.55)

# Low pulse through the signs, like a heartbeat
for at in np.arange(f(135), f(375), 0.5):
    t = time(0.3)
    add(np.sin(2 * np.pi * 55 * t) * np.exp(-t * 15), at, 0.22)

# The wipe, then the clean side: D major, bright
add(whoosh(1.5), f(368), 0.34)
add(hit(), f(392), 0.55)
start = f(392)
chords = [([146.8, 220, 293.7, 370], 2.0), ([196, 246.9, 293.7, 392], 2.0), ([146.8, 220, 293.7, 440], 3.0)]
at = start
for notes, d in chords:
    d = min(d + 0.5, DUR - at)
    add(pad(notes, d, 0.12, min(0.9, d * 0.6)), at, 0.36)
    at += d - 0.5
arp = [293.7, 370, 440, 587.3, 440, 370, 293.7, 370, 392, 493.9, 587.3, 784, 587.3, 493.9, 392, 493.9]
arp += [293.7, 370, 440, 587.3, 740, 587.3, 740, 880]
for i, n in enumerate(arp):
    add(pluck(n), start + i * 0.25, 0.15, 0.35 * (-1) ** i)
for i in range(6):
    add(hit(), start + i * 1.0, 0.24)
add(whoosh(0.6), f(465) - 0.25, 0.2)

t = np.arange(N) / SR
mix *= np.clip((DUR - t) / 0.9, 0, 1)[:, None]
mix = np.tanh(mix / np.abs(mix).max() * 1.5)
mix *= 0.84 / np.abs(mix).max()
out = Path(__file__).parent.parent / "public" / "soundtrack.wav"
with wave.open(str(out), "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((mix * 32767).astype("<i2").tobytes())
