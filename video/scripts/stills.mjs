// Usage: node scripts/stills.mjs COMPOSITION OUT_DIR SCALE second [second...]. Renders review frames, two at a time.
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import path from "node:path";
const [id, out, scale, ...secs] = process.argv.slice(2);
const opts = { browserExecutable: "/opt/pw-browsers/chromium_headless_shell", chromiumOptions: { gl: "swangle" }, timeoutInMilliseconds: 120000 };
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
const composition = await selectComposition({ serveUrl, id, ...opts });
const queue = [...secs];
await Promise.all([0, 1, 2].map(async () => {
  for (let s; (s = queue.shift()); ) {
    const frame = Math.min(composition.durationInFrames - 1, Math.round(Number(s) * composition.fps));
    await renderStill({ serveUrl, composition, frame, scale: Number(scale), imageFormat: "jpeg", output: path.join(out, `${s.padStart(5, "0")}.jpg`), onBrowserLog: (l) => l.type === "error" && console.log(s, l.text.slice(0, 900)), ...opts });
  }
}));
