# Vertical videos (Remotion)

Self-contained project; it shares nothing with the website build. Rules: see `CLAUDE.md`.

Generated files are git-ignored. To rebuild video 01 from a fresh clone, inside `video/`:

1. `npm ci`, and a Python venv with `kokoro-onnx soundfile numpy scipy pillow`.
2. Textures: `python scripts/texturas.py moon|detail|earth|clouds public/tex land-50m.json`
   (`land-50m.json` comes from the `world-atlas` npm package).
3. Voice: `python scripts/voz.py MODEL_DIR em_alex 01-luna-400-km` (Kokoro v1.1 ONNX files from the
   `thewh1teagle/kokoro-onnx` releases). It also writes the word timings to `src/palabras.json`.
4. Font: copy `../public/fonts/bricolage-grotesque-latin.woff2` to `public/gen/`.
5. Sound: `python scripts/sonido.py`.
6. Review frames: `node scripts/stills.mjs Luna400 OUT_DIR 0.4 0 5 14.8`.
7. Render: `npx remotion render src/index.ts Luna400 out/luna-400-km.mp4 --concurrency=4 --crf=17`.
8. Export for the platforms: `sh scripts/exportar.sh out/luna-400-km.mp4 out/video-01-luna-400-km.mp4`.

Video 02 (`Semanas`) needs no textures: run steps 1, 3 (with `02-semanas-de-vida`) and 4, then
`python scripts/sonido02.py`, render the `Semanas` composition and export it.

Video 03 (`Quien`): install the font files `barlow-condensed-latin-{600,700}-normal.woff2` (OFL, from
`@fontsource/barlow-condensed`) in `public/gen/`, run `python scripts/bolsa.py`, then
`python scripts/voz.py MODEL_DIR ef_dora 03-quien-te-habla` and `python scripts/sonido03.py`, render `Quien` and
export it. The cover is the still `QuienPortada`.
