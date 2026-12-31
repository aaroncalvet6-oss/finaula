"""Sound for video 03, made from code only. Writes public/gen/03-mezcla.wav."""
import subprocess
from pathlib import Path
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, resample_poly, sosfiltfilt
from scipy.ndimage import gaussian_filter1d, maximum_filter1d
SR, D = 48000, 55.0; N = int(SR * D); t = np.arange(N) / SR; rng = np.random.default_rng(3)
G = Path(__file__).resolve().parent.parent / "public/gen"
FLOOR, HUSH, REVEAL, CALM = 35.4, 45.0, 46.0, 53.6
mix = np.zeros((N, 2))
def f_(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], "band", fs=SR, output="sos"), x)
def low(x, hi, o=2): return sosfilt(butter(o, hi, "low", fs=SR, output="sos"), x)
def env(*k): return np.interp(t, [a for a, _ in k], [b for _, b in k])
def at(sec, x, g, pan=0.):
    i = int(sec * SR); n = min(len(x), N - i)
    if n > 0: mix[i:i + n] += (x[:n] * g)[:, None] * [np.sqrt(1 - pan), np.sqrt(1 + pan)]
def u_(d): return np.arange(int(d * SR)) / SR
def unit(x): return x / (np.abs(x).max() + 1e-9)
noise = lambda n: rng.standard_normal(n)

# Calm sea: before the splash, and again at the end, so the loop closes.
sea = np.stack([unit(f_(noise(N), 250, 1800)) for _ in range(2)], 1); lap = .6 + .4 * np.sin(2 * np.pi * (t - 55) / 2.3 + 1)
mix += sea * (lap * env((0, .30), (.38, .30), (.46, 0), (CALM - .01, 0), (CALM + .12, .30), (55, .30)))[:, None]
# Splash at 0.4 s, muffled as soon as we are under.
x = u_(2.2); at(.38, unit(low(noise(len(x)), 5200)) * np.exp(-x * 9) * np.minimum(x * 300, 1), .9)
at(.42, unit(low(noise(len(x)), 420)) * np.exp(-x * 2.2) * np.minimum(x * 40, 1), .75); at(.4, np.sin(2*np.pi*np.cumsum(38 + 60*np.exp(-x*16))/SR) * np.exp(-x*4.5), .8)
# Bubbles: short rising chirps. Many at the start, a few by the diver.
def bubble(f): b = u_(rng.uniform(.03, .11)); return np.sin(2*np.pi*np.cumsum(f*(1 + 5*b))/SR) * np.exp(-b*38) * np.minimum(b*700, 1)
for s in np.concatenate([.5 + rng.exponential(.85, 170), 4 + rng.uniform(0, 5.4, 16), np.concatenate([c + rng.uniform(0, 1.3, 26) for c in (9.6, 12.4, 15.0)])]):
    at(s, bubble(rng.uniform(260, 1300)), rng.uniform(.04, .15) * (.6 if s > 4 else 1), rng.uniform(-.7, .7))
# Hum of the water: falls from 150 Hz to 34 Hz as the depth grows.
f = np.exp(env(*[(a, np.log(b)) for a, b in [(0, 150), (4, 128), (9, 96), (17, 70), (22, 50), (28, 41), (35.4, 32), (55, 32)]])); ph = 2 * np.pi * np.cumsum(f) / SR
hum = np.sin(ph) + .55 * np.sin(2.003 * ph + .4) + .34 * np.sin(3.01 * ph) + .18 * np.sin(5.02 * ph)
g = env((0, 0), (.5, .05), (4, .12), (17, .19), (22, .25), (31.2, .27), (35.36, .55), (35.4, 0), (35.5, .05), (43, .09), (44.9, .13), (HUSH, 0), (REVEAL, 0), (46.4, .07), (CALM - .05, .08), (CALM, 0))
wob = .8 + .2 * np.sin(2 * np.pi * .23 * t); mix[:, 0] += hum * g * wob * .7; mix[:, 1] += np.roll(hum, 190) * g * wob * .7
body = np.stack([unit(low(noise(N), 190, 3)) for _ in range(2)], 1); mix += body * (g * 1.5)[:, None]
# The fall in the dark: everything rises and stops dead on the mud.
r = env((31.2, 0), (33, .12), (35.36, 1), (35.4, 0)) ** 1.6; sw = 2 * np.pi * np.cumsum(np.interp(t, [31.2, 35.4], [46, 175])) / SR
mix += (np.sin(sw) * .30 + np.sin(sw * 1.498) * .18 + np.sin(sw * 2.02) * .12)[:, None] * r[:, None]
mix += np.stack([unit(f_(noise(N), 300, 2600)) for _ in range(2)], 1) * (r * .55)[:, None]
# Slow heartbeat from 3,800 m, quicker during the last fall.
b, beats = 21.6, []
while b < 44.2:
    if not FLOOR - .1 < b < 37.3: beats.append(b)
    b += 1.32 if b < 31 else .86 if b < FLOOR else 1.5
for b in beats:
    x = u_(.45)
    for o, k in ((0, 1), (.24, .62)): at(b + o, np.sin(2*np.pi*np.cumsum(44 + 38*np.exp(-x*30))/SR) * np.exp(-x*11) * np.minimum(x*400, 1), .42 * k)
# Pressure: groans of something that bends.
for s, f0, d in [(13.4, 210, .9), (18.6, 160, 1.3), (22.4, 120, 1.6), (25.6, 185, .9), (28.9, 98, 1.5), (31.8, 140, 1.1), (33.7, 205, .8), (40.6, 82, 1.4)]:
    x = u_(d); w = f0 * (1 + .16 * np.sin(2*np.pi*1.4*x + s) + .05 * low(noise(len(x)), 30) * 12); p = 2*np.pi*np.cumsum(w)/SR
    at(s, unit(f_(np.tanh(4*np.sin(p + .7*np.sin(p*.5))) * (.6 + .4*np.sin(2*np.pi*23*x)), 90, 1100)) * np.sin(np.pi*x/d)**1.5, .13, rng.uniform(-.5, .5))
# Faint crackle of thin film. The clue nobody notices the first time.
def crackle(s, d, n, g):
    for q in s + np.sort(rng.beta(1.4, 2, n)) * d:
        x = u_(rng.uniform(.003, .014)); at(q, unit(f_(noise(len(x) + 200), 2200, 8500))[200:200+len(x)] * np.exp(-x * 420), g * rng.uniform(.3, 1), rng.uniform(-.8, .8))
for s, d, n, g in [(2.0, .7, 26, .10), (7.9, .8, 34, .12), (16.5, .7, 24, .09), (24.9, .6, 20, .08), (36.0, 1.1, 34, .09), (46.1, .9, 60, .16), (49.6, .7, 30, .12)]: crackle(s, d, n, g)
# Landing: a soft, very low thud.
x = u_(1.6); at(FLOOR + .03, np.sin(2*np.pi*np.cumsum(30 + 26*np.exp(-x*14))/SR) * np.exp(-x*3.6) * np.minimum(x*90, 1), .55); at(FLOOR + .03, unit(low(noise(len(x)), 260)) * np.exp(-x*3) * np.minimum(x*20, 1), .16)
# The robot: two relays and a thin motor.
mot = env((43.3, 0), (44.6, .055), (HUSH - .02, .055), (HUSH, 0), (REVEAL, 0), (REVEAL + .3, .045), (CALM - .1, .045), (CALM, 0)); p = 2*np.pi*np.cumsum(172 + 3*np.sin(2*np.pi*.4*t))/SR
mix += ((np.sin(p) + .5*np.sin(2*p) + .3*np.sin(4.01*p)) * mot)[:, None]
for s, g in ((43.35, .34), (43.65, .28), (REVEAL, .5), (50.6, .3)): x = u_(.09); at(s, unit(f_(noise(len(x)), 900, 4200)) * np.exp(-x*95), g); at(s, np.sin(2*np.pi*140*x) * np.exp(-x*45), g)

v, sr = sf.read(G / "03-voz.wav"); v = resample_poly(v, SR, sr)[:N]; v = np.pad(v, (0, N - len(v)))
v = sosfiltfilt(butter(2, 80, "high", fs=SR, output="sos"), v); v += .35 * low(v, 260) - .18 * f_(v, 2600, 5200)       # close and warm
v = v / np.sqrt(np.mean(v[np.abs(v) > .02] ** 2)) * .16; e = np.sqrt(gaussian_filter1d(v ** 2, 900)) + 1e-4; v *= np.clip((.12 / e) ** .35, .5, 1.8); v = np.tanh(v * 1.5) / 1.5
duck = gaussian_filter1d(maximum_filter1d((np.abs(v) > .02).astype(float)[::48], 240), 60); duck = np.interp(np.arange(N), np.arange(len(duck)) * 48, duck)
bed = mix * (1 - .55 * duck)[:, None] * .62
bed[int(HUSH * SR):int(REVEAL * SR)] = 0
out = np.tanh(bed + v[:, None] * 1.3)
sf.write(G / "previa.wav", out, SR)
a = np.abs(v) > .02; print("bed/voice dB", round(20*np.log10(np.sqrt(np.mean(bed[a]**2)) / np.sqrt(np.mean((v[a]*1.3)**2))), 1))
# One gain and a limiter: a levelling filter would lift the noise in the silences.
r = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(G / "previa.wav"), "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
lufs = float(r.rsplit("I:", 1)[1].split()[0])
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(G / "previa.wav"), "-af", f"volume={-14 - lufs}dB,alimiter=limit=0.82:level=false:attack=2:release=60", "-ar", "48000", str(G / "03-mezcla.wav")], check=True)
