"""Synthetic voice (Kokoro, Apache 2.0): voice track plus word timings.
Usage: voz.py MODEL_DIR VOICE VIDEO_DIR  (reads VIDEO_DIR/voz.json)"""
import json, sys
from pathlib import Path
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro

SR = 24000
# voz.json: total seconds and lines [start second, spoken text, caption text]. Both texts have the same number
# of words ("_" joins several spoken words into one). "|" in the caption text splits it into captions.
model, voice = Path(sys.argv[1]), sys.argv[2]
root = Path(__file__).resolve().parent.parent
cfg = json.loads((Path(sys.argv[3]) / "voz.json").read_text())
LINES, TOTAL = cfg["lines"], cfg["total"]
k = Kokoro(str(model / "kokoro-v1.0.onnx"), str(model / "voices-v1.0.bin"))
track, words, end = np.zeros(int(TOTAL * SR), np.float32), [], 0.0
for n, (t0, said, shown) in enumerate(LINES):
    a, sr, tm = k.create_timed(said.replace("_", " "), voice=voice, lang="es", speed=cfg.get("speed", 1.0)); a = np.asarray(a).squeeze()
    assert sr == SR and t0 >= end, f"line {n + 1} overlaps the previous one ({end:.2f})"
    i = int(t0 * SR); track[i:i + len(a)] += a; end = t0 + len(a) / SR
    groups, cur = [], []
    for x in tm:
        if x.phoneme.isspace():
            if cur: groups.append(cur)
            cur = []
        else: cur.append(x)
    if cur: groups.append(cur)
    spans, j = [], 0
    for w in said.split():
        c = len(w.split("_")); spans.append((groups[j][0].start, groups[j + c - 1][-1].end)); j += c
    assert j == len(groups), (said, j, len(groups))
    marks, group = [], 0
    for w in shown.split():
        if w == "|": group += 1
        else: marks.append((group, w))
    for (s, e), (g, w) in zip(spans, marks, strict=True):
        words.append({"l": n, **({"g": g} if "|" in shown else {}), "w": w.replace("_", "\u00a0"), "s": round(t0 + s, 3), "e": round(t0 + e, 3)})
    print(n + 1, round(t0, 2), round(end, 2), shown)
if cfg.get("breath"):
    # A whispered copy of the voice (same envelope, random phase) mixed under it makes it breathier.
    from scipy.signal import stft, istft
    _, _, z = stft(track, SR, nperseg=384, noverlap=288)
    z = np.abs(z) * np.exp(2j * np.pi * np.random.default_rng(1).random(z.shape)) * np.linspace(.25, 1.3, z.shape[0])[:, None]
    _, air = istft(z, SR, nperseg=384, noverlap=288); air = air[:len(track)]
    track = track + cfg["breath"] * np.pad(air, (0, len(track) - len(air))) * np.sqrt(np.mean(track**2) / np.mean(air**2))
(root / "public/gen").mkdir(parents=True, exist_ok=True)
sf.write(root / "public/gen" / cfg["wav"], track, SR)
(root / cfg["words"]).write_text(json.dumps(words, ensure_ascii=False, indent=0) + "\n")
