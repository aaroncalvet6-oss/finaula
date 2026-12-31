"""Cloth simulation of a carrier bag slumped on the seabed (position-based dynamics). Writes public/gen/bolsa-N.json.
Usage: bolsa.py"""
import json
from pathlib import Path
import numpy as np
OUT = Path(__file__).resolve().parent.parent / "public/gen"
NX, NY = 61, 85            # vertices per sheet
W, H = 1.0, 1.4
xs, ys = np.meshgrid(np.linspace(-W/2, W/2, NX), np.linspace(0, H, NY))
u = (xs / W + .5); v = ys / H
# Carrier bag cut: a deep U between the two handles, and the outer sides narrowing towards them.
# The film shader trims the exact curve; here the hole is one cell smaller.
cut = (v > .70 + .09 * np.abs((u - .5) / .25) ** 4 + .014) & (np.abs(u - .5) < .25 - .018)
keep = ~cut

def simulate(seed, steps, slump, lean):
    rng = np.random.default_rng(seed)
    P = []
    for side in (1, -1):
        depth = side * .16 * np.sin(np.pi * np.clip(u, 0, 1)) ** .6 * np.clip(v * 6, .15, 1) * (1 - .55 * v)
        nar = 1 - .16 * np.clip((v - .6) / .4, 0, 1)
        P.append(np.stack([xs * nar + lean * ys * .3, ys * .96 + .03, depth + lean * .2 * ys + rng.normal(0, .008, xs.shape)], -1))
    P = np.stack(P); rest0 = np.stack([xs, ys], -1); Q = P.copy()
    base = np.stack([xs[0] * .90, 0 * xs[0] + .01, .07 * np.sin(7 * xs[0] + seed)], -1)
    lo = np.array([rng.normal(0, 1, 3) for _ in range(9)])
    for it in range(steps):
        V = np.clip((P - Q) * .955, -.02, .02); Q = P.copy(); P = P + V
        t = it / steps
        P[..., 1] -= .00016 * slump * (1.1 - .85 * v)       # water: the film sinks slowly, the handles stay up
        P[..., 1] += .00010 * (v > .72)
        # slow swirling water, so the folds are irregular
        for j, w in enumerate(lo): P += 6e-5 * (1 - t) * np.sin(3.2 * (P @ w)[..., None] + j) * np.roll(w, 1)
        # air of the bag: the two sheets push apart near the middle
        gap = P[0, ..., 2] - P[1, ..., 2]; push = np.clip(.46 * np.sin(np.pi * u) ** .7 * (1 - .45 * v) - gap, 0, .01) * .25
        P[0, ..., 2] += push; P[1, ..., 2] -= push
        for _ in range(7):
            for di, dj, k in [(0, 1, 1), (1, 0, 1), (1, 1, .8), (1, -1, .8), (0, 2, .16), (2, 0, .16)]:
                a = (slice(0, NY - di), slice(max(0, -dj), NX - max(0, dj)))
                b = (slice(di, NY), slice(max(0, dj), NX - max(0, -dj)))
                rest = np.linalg.norm(rest0[b] - rest0[a], axis=-1)
                d = P[(slice(None), *b)] - P[(slice(None), *a)]; L = np.linalg.norm(d, axis=-1) + 1e-9
                ok = keep[a] & keep[b]
                diff = (L - rest) / L; diff = np.where(L < rest, diff * .8, diff) * ok
                c = (d * (diff * k * .26)[..., None])
                P[(slice(None), *a)] += c; P[(slice(None), *b)] -= c
            for sl in [(slice(None), 0), (slice(None), -1), (0, slice(None))]:   # welded sides and base
                m = P[(slice(None), *sl)].mean(0); P[(0, *sl)] = m; P[(1, *sl)] = m
            P[:, 0] += (base - P[:, 0]) * .2                   # the base rests on the mud
            top = (-1, slice(None)); m = P[(slice(None), *top)].mean(0); P[(0, *top)] = m; P[(1, *top)] = m
            low = P[..., 1] < .004; P[..., 1] = np.maximum(P[..., 1], .004)
            P[low] = np.where(True, Q[low] * .6 + P[low] * .4, P[low]) * [1, 0, 1] + [0, .004, 0]
    P[..., [0, 2]] -= P[:, keep][..., [0, 2]].mean((0, 1))
    return P

idx = lambda s, j, i: s * NX * NY + j * NX + i
tri = []
for s in (0, 1):
    for j in range(NY - 1):
        for i in range(NX - 1):
            if keep[j, i] and keep[j+1, i] and keep[j, i+1] and keep[j+1, i+1]:
                a, b, c, d = idx(s, j, i), idx(s, j, i+1), idx(s, j+1, i), idx(s, j+1, i+1)
                tri += [a, b, c, b, d, c] if s == 0 else [a, c, b, b, c, d]
for n, (seed, steps, slump, lean) in enumerate([(4, 330, .24, .10), (11, 520, 1.0, -.5)]):
    P = simulate(seed, steps, slump, lean)
    print(n, "size", np.ptp(P[:, keep], axis=(0, 1)).round(2), "finite", np.isfinite(P).all())
    uv = np.stack([np.stack([u, v], -1)] * 2)
    (OUT / f"bolsa-{n}.json").write_text(json.dumps({"p": P.reshape(-1).round(4).tolist(), "uv": uv.reshape(-1).round(4).tolist(), "i": tri}))
