"""Procedural textures. Usage: texturas.py moon|detail|earth|clouds OUT_DIR [land-50m.json]
Coastlines come from Natural Earth (public domain); everything else is generated."""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, map_coordinates

what, out = sys.argv[1], Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(11)

def sphere_dirs(W, H):
    lon = (np.arange(W) + .5) / W * 2 * np.pi - np.pi
    lat = np.pi / 2 - (np.arange(H) + .5) / H * np.pi
    return lon.astype(np.float32), lat.astype(np.float32)

def fbm(W, H, base, octaves, seed, gain=.5):
    """Noise sampled on the sphere from random 3D lattices, so there are no seams."""
    lon, lat = sphere_dirs(W, H); r = np.random.default_rng(seed)
    x = np.cos(lat)[:, None] * np.cos(lon); y = np.cos(lat)[:, None] * np.sin(lon); z = np.repeat(np.sin(lat)[:, None], W, 1)
    tot = np.zeros((H, W), np.float32); amp = 1.; f = base
    for _ in range(octaves):
        n = 48; g = r.standard_normal((n, n, n)).astype(np.float32)
        c = np.stack([(x * f + 7.3), (y * f + 3.1), (z * f + 5.7)]).reshape(3, -1)
        tot += amp * map_coordinates(g, c, order=1, mode="grid-wrap").reshape(H, W); amp *= gain; f *= 2.03
    return tot / tot.std()

def profile(d, flat):
    """Crater height for distance d in radii."""
    bowl = np.where(d < 1, np.maximum(d ** 2 - 1, -flat), 0)
    rim = .32 * np.exp(-((d - 1) / .16) ** 2) * (d > 0) + .1 * np.exp(-np.maximum(d - 1, 0) / .35) * np.minimum(d, 1) ** 8
    return bowl + rim

def u8(a): return np.clip(a * 255 + .5, 0, 255).astype(np.uint8)

if what == "moon":
    W, H = 4096, 2048; lon, lat = sphere_dirs(W, H); D = np.pi / 180
    h = fbm(W, H, 5, 6, 1) * .0007
    # Main seas: lat, lon, radius (degrees). Approximate, for a recognisable near side.
    maria = [(35,-16,17),(28,18,11),(9,30,13),(17,59,8),(-6,52,11),(-15,35,6),(18,-55,17),(2,-46,14),(35,-60,9),(-20,-16,11),(-24,-39,7),(57,-5,7),(57,-28,6),(56,22,6),(13,4,5),(2,-20,11),(-8,-30,9)]
    warp = fbm(W, H, 6, 6, 2, .6); m = np.zeros((H, W), np.float32)
    def ang(la, lo): return np.arccos(np.clip(np.sin(lat)[:, None]*np.sin(la*D) + np.cos(lat)[:, None]*np.cos(la*D)*np.cos(lon-lo*D), -1, 1)) / D
    for la, lo, r in maria: m = np.maximum(m, 1 / (1 + np.exp((ang(la, lo) + warp * 2.6 - r) / .9)))
    alb = .62 + .045 * fbm(W, H, 9, 6, 3) - m * (.27 + .03 * warp)
    h *= 1 - .75 * m
    n = 15000; R = np.minimum(.22 * rng.power(1, n) ** 0 * (1 - rng.random(n)) ** (-1 / 1.9), 6.5)
    for r in np.sort(R)[::-1]:
        z = rng.uniform(-1, 1); la = np.arcsin(z); lo = rng.uniform(-np.pi, np.pi)
        cy = int((np.pi/2 - la) / np.pi * H); cx = int((lo + np.pi) / (2*np.pi) * W) % W
        if m[min(cy, H-1), cx] > .5 and rng.random() < .86: continue
        ext = 2.6 * r * D; hy = int(ext / np.pi * H) + 2; hx = min(W // 2, int(ext / max(np.cos(la), .03) / (2*np.pi) * W) + 2)
        ys = np.arange(max(0, cy - hy), min(H, cy + hy + 1)); xs = np.arange(cx - hx, cx + hx) % W
        d = np.arccos(np.clip(np.sin(lat[ys])[:, None]*np.sin(la) + np.cos(lat[ys])[:, None]*np.cos(la)*np.cos(lon[xs]-lo), -1, 1)) / (r*D)
        depth = r * D * (.24 if r < 1 else .24 * r ** -.6)
        ix = np.ix_(ys, xs); h[ix] += depth * profile(d, .95 if r < 1 else .55)
        alb[ix] += rng.uniform(-.02, .05) * np.exp(-(d / 1.3) ** 4)
    rays = fbm(W, H, 14, 5, 4)
    for la, lo, r, k in [(-43,-11,28,.24),(10,-20,9,.2),(8,-38,6,.18),(24,-47,4,.2),(-9,61,7,.12),(-5,-65,6,.1)]:
        a = ang(la, lo); az = np.arctan2(np.cos(lat)[:, None]*np.sin(lon-lo*D), np.cos(la*D)*np.sin(lat)[:, None]-np.sin(la*D)*np.cos(lat)[:, None]*np.cos(lon-lo*D))
        s = sum(np.maximum(0, np.cos(q * az + p)) ** 10 for q, p in [(5, 1.), (7, 2.7), (11, .4)])
        alb += k * np.exp(-a / r * 1.6) * np.clip(.35 + .5 * s + .18 * rays, 0, 1.6)
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / (2 * 2*np.pi/W) / np.maximum(np.cos(lat)[:, None], .03)
    dy = -np.gradient(h, np.pi / H, axis=0)
    Image.fromarray(np.dstack([u8(dx * .5 + .5), u8(dy * .5 + .5), u8(alb)])).save(out / "moon.png", compress_level=2)

if what == "detail":
    N = 2048; h = np.zeros((N, N), np.float32); alb = np.zeros_like(h)
    for s, a in [(40, 3.), (12, 1.), (4, .35)]:
        q = gaussian_filter(rng.standard_normal((N, N)), s, mode="wrap"); h += a * q / q.std()
    R = np.minimum(5 * (1 - rng.random(5200)) ** (-1 / 1.8), 170)
    for r in np.sort(R)[::-1]:
        cx, cy = rng.integers(0, N, 2); e = int(2.6 * r) + 2; g = np.arange(-e, e + 1)
        d = np.hypot(*np.meshgrid(g, g)) / r; ix = np.ix_((cy + g) % N, (cx + g) % N)
        fresh = rng.uniform(.25, 1)
        h[ix] += r * .26 * fresh * profile(d, .9); alb[ix] += rng.uniform(-.03, .09) * fresh * np.exp(-(d / 1.4) ** 4)
    alb += .05 * gaussian_filter(rng.standard_normal((N, N)), 2, mode="wrap") / .14
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2; dy = -(np.roll(h, -1, 0) - np.roll(h, 1, 0)) / 2
    Image.fromarray(np.dstack([u8(dx * .5 + .5), u8(dy * .5 + .5), u8(alb + .5)])).save(out / "detail.png", compress_level=2)

if what == "earth":
    W, H = 4096, 2048; t = json.load(open(sys.argv[3])); sc, tr = t["transform"]["scale"], t["transform"]["translate"]
    arcs = [np.cumsum(np.array(a), 0) * sc + tr for a in t["arcs"]]
    im = Image.new("L", (W, H)); d = ImageDraw.Draw(im)
    def ring(r):
        p = np.concatenate([(arcs[i] if i >= 0 else arcs[~i][::-1]) for i in r])
        if p[:, 1].min() > -85: p[:, 0] = np.degrees(np.unwrap(np.radians(p[:, 0])))
        return p
    def draw(p, v):
        for o in (-360, 0, 360): d.polygon([((x + o + 180) / 360 * W, (90 - y) / 180 * H) for x, y in p], fill=v)
    for g in t["objects"]["land"]["geometries"]:
        for poly in (g["arcs"] if g["type"] == "MultiPolygon" else [g["arcs"]]):
            draw(ring(poly[0]), 255)
            for hole in poly[1:]: draw(ring(hole), 0)
    land = gaussian_filter(np.asarray(im) / 255., .7); lon, lat = sphere_dirs(W, H); la = np.degrees(lat)[:, None]
    n = fbm(W, H, 4, 7, 5); f = fbm(W, H, 12, 6, 6)
    lo = np.degrees(lon)[None, :]
    dry = np.exp(-((np.abs(la) - 24 + 3*n) / 9) ** 2) * np.where((lo > -20) & (lo < 75) | (la < 0) & (lo > 112) | (lo < -98), 1, .25)
    dry = gaussian_filter(dry, (0, 90), mode=("nearest", "wrap")); dry = np.clip(dry * 1.25 + .1 * f, 0, 1)[..., None]
    green = np.array([.13, .25, .10]) + .02 * f[..., None]; sand = np.array([.62, .49, .31]) + .035 * f[..., None]
    tundra = np.clip((np.abs(la) - 50 + 3*n) / 14, 0, 1)[..., None]
    c = green * (1 - dry) + sand * dry; c = c * (1 - tundra) + np.array([.36, .35, .29]) * tundra
    ice = np.clip((np.abs(la) + 3 * n - 70) / 5, 0, 1) * np.where(la < 0, 1, land); 
    shelf = np.clip(gaussian_filter(land, 9, mode=("nearest", "wrap")) * 1.6, 0, 1)[..., None]
    sea = np.array([.012, .055, .14]) * (1 - shelf) + np.array([.03, .15, .24]) * shelf
    c = sea * (1 - land[..., None]) + c * land[..., None]; c = c * (1 - ice[..., None]) + .86 * ice[..., None]
    Image.fromarray(np.dstack([u8(np.clip(c, 0, 1) ** (1 / 2.2)), u8(land)])).save(out / "earth.png", compress_level=2)

if what == "clouds":
    W, H = 4096, 2048; lon, lat = sphere_dirs(W, H)
    w1, w2 = fbm(W, H, 3, 4, 8), fbm(W, H, 3, 4, 9); n = fbm(W, H, 5, 8, 10, .58)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    n = map_coordinates(n, [yy + 26 * w1, xx + 60 * w2], order=1, mode="grid-wrap")
    la = np.degrees(lat)[:, None]
    band = .5 * np.exp(-(la / 7) ** 2) + .55 * np.exp(-((np.abs(la) - 52) / 15) ** 2) - .45 * np.exp(-((np.abs(la) - 24) / 9) ** 2)
    Image.fromarray(u8(np.clip((n + band * 1.7 - .35) / 2.3, 0, 1) ** 1.2)).save(out / "clouds.png")
