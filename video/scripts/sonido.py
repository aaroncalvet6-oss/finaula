"""Sound design made from code only, mixed under the voice. Writes public/gen/mezcla.wav (needs ffmpeg)."""
import subprocess
from pathlib import Path
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, resample_poly
from scipy.ndimage import gaussian_filter1d, maximum_filter1d

SR, D = 48000, 37.0; N = int(SR * D); t = np.arange(N) / SR
rng = np.random.default_rng(3); G = Path(__file__).resolve().parent.parent / "public/gen"
mix = np.zeros((N, 2))
def env(*k): return np.interp(t, [a for a, _ in k], [b for _, b in k])
def filt(x, lo=None, hi=None, o=2):
    s = butter(o, [lo, hi], "band", fs=SR, output="sos") if lo and hi else butter(o, lo or hi, "high" if lo else "low", fs=SR, output="sos")
    return sosfilt(s, x)
def norm(x): return x / (np.abs(x).max() + 1e-9)
def add(x, g=1., pan=0.): mix[:, 0] += x * g * np.sqrt((1 - pan) / 2) * 1.414; mix[:, 1] += x * g * np.sqrt((1 + pan) / 2) * 1.414
def at(sec, x, g, pan=0.):
    i = int(sec * SR); n = min(len(x), N - i); y = np.zeros(N); y[i:i + n] = x[:n]; add(y, g, pan)
def loopf(f): return round(f * D) / D  # whole cycles in 37 s, so the end joins the start
def whoosh(dur, f0, f1, peak=.7):
    n = int(dur * SR); x = rng.standard_normal(n); out = np.zeros(n); u = np.linspace(0, 1, n)
    for k in range(10):
        c = f0 * (f1 / f0) ** ((k + .5) / 10); out += filt(x, c * .75, c * 1.3) * np.exp(-((u - (k + .5) / 10) / .09) ** 2)
    return norm(out * np.where(u < peak, (u / peak) ** 2, ((1 - u) / (1 - peak)) ** 1.5))
def boom(dur=2.6, f=62):
    u = np.arange(int(dur * SR)) / SR; ph = 2 * np.pi * np.cumsum(30 + (f - 30) * np.exp(-u * 9)) / SR
    return norm(np.sin(ph) * np.exp(-u * 1.9) + .35 * filt(rng.standard_normal(len(u)), hi=260) * np.exp(-u * 6))

tension = env((0, .5), (7, .45), (9, .25), (15, .6), (20.9, 1), (22.7, 1), (26, .35), (34, .3), (37, .5))
for f, a in [(41.2, 1), (61.7, .55), (82.4, .4), (123.5, .16), (164.8, .08)]:
    for s, p in [(0, -.5), (3 / D, .5)]: add(np.sin(2 * np.pi * (loopf(f) + s) * t + f) * tension, .07 * a, p)
sea = env((0, .5), (7, .6), (9, .8), (12, 1), (14.5, 1.9), (15.45, 2.1), (15.6, 0), (35.6, 0), (35.9, .5), (37, .5))
for p in (-.8, .8): add(norm(filt(rng.standard_normal(N), 180, 1500)) * sea * (.65 + .35 * np.sin(2 * np.pi * 7 / D * t + p)), .1, p)
add(norm(filt(rng.standard_normal(N), hi=110)) * env((12.5, 0), (14.6, 1), (15.5, 1), (15.7, 0)), .3)
at(6.95, whoosh(2.1, 2600, 160, .45), .34); at(9.3, whoosh(2.1, 160, 700), .14); at(12.4, whoosh(2.2, 160, 1100), .2)
at(15.2, whoosh(.8, 300, 1800, .4), .22); at(18.3, whoosh(.9, 300, 1500, .45), .18); at(24.6, whoosh(2.6, 220, 900, .5), .24)
at(33.7, whoosh(2.5, 160, 2400, .8), .34)
# Counter ticks: denser while the number moves.
for a, b, n, up in [(7.2, 8.9, 26, 1), (9.5, 11.3, 14, -1), (12.6, 14.4, 18, -1), (15.4, 20.8, 34, -1), (33.8, 35.7, 22, -1)]:
    for i, x in enumerate(np.linspace(0, 1, n)):
        u = np.arange(int(.03 * SR)) / SR; f = 1500 + up * 500 * (x - .5)
        at(a + (b - a) * (.5 - .5 * np.cos(np.pi * x)), np.sin(2 * np.pi * f * u) * np.exp(-u * 220), .05, .3 * (-1) ** i)
at(.0, boom(2.2, 48), .28)
u = np.arange(int(2.5 * SR)) / SR
at(20.9, boom(), .6); at(20.9, sum(np.sin(2 * np.pi * f * u) * np.exp(-u * d) for f, d in [(220, 2.), (311, 2.6), (466, 3.4), (698, 5)]) / 4, .22)
def crack():
    n = int(.16 * SR); w = np.arange(n) / SR
    return norm(filt(rng.standard_normal(n), 500, 6000) * np.exp(-w * 45) + .7 * filt(rng.standard_normal(n), hi=300) * np.exp(-w * 28))
for i in range(26): at(21.85 + .9 * (i / 26) ** .7 + rng.uniform(0, .03), crack(), .12 + .16 * i / 26, rng.uniform(-.7, .7))
at(22.7, boom(3.2, 75), .8)
add(norm(filt(rng.standard_normal(N), 45, 420)) * np.where(t > 22.7, np.exp(-(t - 22.7) * .8), 0), .42)
for i in range(70): x = rng.exponential(1.1); at(22.75 + min(x, 4.5), crack(), .13 * np.exp(-x * .5), rng.uniform(-.9, .9))
pad = env((26.8, 0), (29.2, 1), (33.6, 1), (35.6, 0))
for f, a in [(110, .8), (164.8, .8), (220, .7), (329.6, .5), (493.9, .3), (659.3, .16)]:
    for s, p in [(-.3, -.7), (.35, .7)]: add(np.sin(2 * np.pi * (f + s) * t) * pad * (.75 + .25 * np.sin(2 * np.pi * .23 * t + f)), .05 * a, p)
at(29.0, sum(np.sin(2 * np.pi * f * u) * np.exp(-u * 1.8) for f in (440, 659.3, 987.8)) / 3, .1)
at(35.65, boom(1.35, 50) * np.linspace(1, 0, int(1.35 * SR)), .3)

v, sr = sf.read(G / "voz.wav"); v = resample_poly(v, SR, sr)[:N]; v = np.pad(v, (0, N - len(v)))
v = filt(v, lo=75); v = v / np.sqrt(np.mean(v[np.abs(v) > .02] ** 2)) * .16; v = np.tanh(v * 1.4) / 1.4
duck = gaussian_filter1d(maximum_filter1d((np.abs(v) > .02).astype(float)[::48], 260), 60)
duck = np.interp(np.arange(N), np.arange(len(duck)) * 48, duck)
out = mix * (1 - .55 * duck)[:, None] * 1.35 + v[:, None] * 1.25
f = int(.004 * SR); out[:f] *= np.linspace(0, 1, f)[:, None]; out[-f:] *= np.linspace(1, 0, f)[:, None]
sf.write(G / "previa.wav", np.tanh(out), SR)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(G / "previa.wav"), "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", "48000", str(G / "mezcla.wav")], check=True)
