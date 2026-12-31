"""Sound for video 02, made from code only: soft pulse, one pluck per group of dots, pad. Writes public/gen/02-mezcla.wav."""
import json, subprocess
from pathlib import Path
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, resample_poly
from scipy.ndimage import gaussian_filter1d, maximum_filter1d

SR, D = 48000, 36.0; N = int(SR * D); t = np.arange(N) / SR; rng = np.random.default_rng(8)
R = Path(__file__).resolve().parent.parent; G = R / "public/gen"
W = json.loads((R / "src/semanas/palabras.json").read_text())
def said(l, w): return next(x["s"] for x in W if x["l"] == l and x["w"].startswith(w))
mix = np.zeros((N, 2))
def at(sec, x, g, pan=0.):
    i = int(sec * SR); n = min(len(x), N - i)
    if n > 0: mix[i:i + n] += (x[:n] * g)[:, None] * [np.sqrt((1 - pan) / 2) * 1.414, np.sqrt((1 + pan) / 2) * 1.414]
def env(*k): return np.interp(t, [a for a, _ in k], [b for _, b in k])
def band(x, lo, hi): return sosfilt(butter(2, [lo, hi], "band", fs=SR, output="sos"), x)
def pluck(f, d=.5):
    u = np.arange(int(d * SR)) / SR
    return (np.sin(2*np.pi*f*u) + .35*np.sin(2*np.pi*4*f*u)*np.exp(-u*30)) * np.exp(-u * 11) * np.minimum(u * 900, 1)
def thump(f=58, d=.7):
    u = np.arange(int(d * SR)) / SR
    return np.sin(2*np.pi*np.cumsum(f*(.6 + .7*np.exp(-u*28)))/SR) * np.exp(-u*7) * np.minimum(u*600, 1)
def sweep(dur, f0, f1):
    n = int(dur * SR); x = rng.standard_normal(n); u = np.linspace(0, 1, n); o = np.zeros(n)
    for k in range(9):
        c = f0 * (f1 / f0) ** ((k + .5) / 9); o += band(x, c * .8, c * 1.25) * np.exp(-((u - (k + .5) / 9) / .1) ** 2)
    return o / np.abs(o).max() * np.sin(np.pi * u) ** 1.2

# Heartbeat every 1.2 s: 30 beats in 36 s, so the loop closes on the beat.
for b in range(30):
    g = .5 if b < 3 or b > 26 else .3
    at(b * 1.2, thump(), g); at(b * 1.2 + .22, thump(50, .5), g * .55)
P = [220, 246.9, 293.7, 329.6, 392, 440, 493.9, 587.3, 659.3, 784, 880]
end = said(1, "4.386") + .7
for i in range(44): at(2.2 + (end - 2.2) * (i / 44) ** .72, pluck(P[int(i / 44 * 11)], .3), .1, .5 * np.sin(i))
fills = list(zip([said(2, "se"), said(3, "Trabajar"), said(4, "pantallas"), said(5, "tareas"), said(6, "comer")], [1.7, 1., 1.1, 1., 2.9], [26, 12, 14, 12, 38]))
for j, (s, d, n) in enumerate(fills):
    for i in range(n): at(s + d * i / n, pluck(P[max(0, 9 - j - int(i / n * 5))] / 2, .35), .13, .6 * np.sin(i * 1.7))
    at(s + d, thump(72, 1.), .6); at(s + d, pluck(P[max(0, 5 - j)] / 2, .9), .3)
at(said(7, "Libres") - .5, sweep(1., 300, 1600), .16)
for f in (293.7, 440, 587.3): at(said(7, "Libres"), pluck(f, 1.4), .2)
for g in range(10): at(said(7, "Unos") + g * .11, pluck(P[g], .5), .2, -.6 + .12 * g)
a, b = said(8, "Llegan"), 31.7
for i in range(26): at(a + (b - a) * (1 - (1 - i / 26) ** .42), pluck(P[4 + i % 3], .25), .16, .4 * np.sin(i))
for f in (440, 659.3, 880): at(31.7, pluck(f, 1.6), .26)
at(0, sweep(3., 1500, 200), .2); at(31.9, sweep(3.6, 200, 1500), .22)
pad = env((0, .8), (3, .5), (20, .55), (23, .2), (24.4, .9), (31.7, .5), (34.5, 1), (36, .8))
for f, g in [(73.4, 1), (110, .7), (146.8, .6), (220, .35), (293.7, .22)]:
    f = round(f * D) / D
    for s, k in [(0, 0), (4 / D, 1)]: mix[:, k] += np.sin(2*np.pi*(f + s)*t + f) * pad * g * .055

v, sr = sf.read(G / "02-voz.wav"); v = resample_poly(v, SR, sr)[:N]; v = np.pad(v, (0, N - len(v)))
v = sosfilt(butter(2, 75, "high", fs=SR, output="sos"), v); v = v / np.sqrt(np.mean(v[np.abs(v) > .02] ** 2)) * .16; v = np.tanh(v * 1.4) / 1.4
duck = gaussian_filter1d(maximum_filter1d((np.abs(v) > .02).astype(float)[::48], 240), 50); duck = np.interp(np.arange(N), np.arange(len(duck)) * 48, duck)
out = mix * (1 - .5 * duck)[:, None] * .6 + v[:, None] * 1.25
f = int(.004 * SR); out[:f] *= np.linspace(0, 1, f)[:, None]; out[-f:] *= np.linspace(1, 0, f)[:, None]
sf.write(G / "previa.wav", np.tanh(out), SR)
m = np.sqrt(np.mean((mix * (1 - .5 * duck)[:, None] * .6) ** 2)); print("music/voice dB", round(20 * np.log10(m / np.sqrt(np.mean((v[np.abs(v) > .02] * 1.25) ** 2))), 1))
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(G / "previa.wav"), "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", "48000", str(G / "02-mezcla.wav")], check=True)
