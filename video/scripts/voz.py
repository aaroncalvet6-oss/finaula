"""Synthetic voice (Kokoro, Apache 2.0): voice track plus word timings.
Usage: voz.py MODEL_DIR VOICE  ->  public/gen/voz.wav, src/palabras.json"""
import json, sys
from pathlib import Path
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro

# Start second, spoken text, caption text. Same number of words in both, joined with "_".
LINES = [
    (0.10, "¿Y si la Luna estuviera a cuatrocientos kilómetros?", "¿Y si la Luna estuviera a 400 km?"),
    (3.05, "Taparía el cuarenta_y_dos_por_ciento del cielo. Pero hay un problema.", "Taparía el 42_% del cielo. Pero hay un problema."),
    (7.35, "Empecemos desde su sitio.", "Empecemos desde su sitio."),
    (9.35, "A mitad de camino, la marea tira ocho veces más.", "A mitad de camino, la marea tira ocho veces más."),
    (12.65, "A treinta_mil kilómetros, mil veces más.", "A 30.000 kilómetros, mil veces más."),
    (15.65, "Y la Tierra también tira de la Luna. La estira.", "Y la Tierra también tira de la Luna. La estira."),
    (18.85, "A diez_mil kilómetros, cruza el límite de Roche.", "A 10.000 kilómetros, cruza el límite de Roche."),
    (22.05, "Su gravedad ya no la mantiene unida. Se rompe.", "Su gravedad ya no la mantiene unida. Se rompe."),
    (25.35, "Los trozos cercanos giran más rápido y forman un arco.", "Los trozos cercanos giran más rápido y forman un arco."),
    (29.15, "¿La Luna a cuatrocientos kilómetros? No habría Luna. Habría anillos.", "¿La Luna a 400 kilómetros? No habría Luna. Habría anillos."),
]
TOTAL, SR = 37.0, 24000
model, voice = Path(sys.argv[1]), sys.argv[2]
root = Path(__file__).resolve().parent.parent
k = Kokoro(str(model / "kokoro-v1.0.onnx"), str(model / "voices-v1.0.bin"))
track, words, end = np.zeros(int(TOTAL * SR), np.float32), [], 0.0
for n, (t0, said, shown) in enumerate(LINES):
    a, sr, tm = k.create_timed(said.replace("_", " "), voice=voice, lang="es"); a = np.asarray(a).squeeze()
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
    for (s, e), w in zip(spans, shown.split(), strict=True):
        words.append({"l": n, "w": w.replace("_", "\u00a0"), "s": round(t0 + s, 3), "e": round(t0 + e, 3)})
    print(n + 1, round(t0, 2), round(end, 2), shown)
(root / "public/gen").mkdir(parents=True, exist_ok=True)
sf.write(root / "public/gen/voz.wav", track, SR)
(root / "src/palabras.json").write_text(json.dumps(words, ensure_ascii=False, indent=0) + "\n")
