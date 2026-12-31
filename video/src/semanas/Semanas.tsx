import { loadFont } from "@remotion/fonts";
import { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from "remotion";
import { BLOCKS, CAPTIONS, clamp, counter, ease, FILL, FILL_FOR, FIRST, flipAt, HOT, litAt, oneAt, T, TOTAL_S, WEEKS } from "./data";

loadFont({ family: "Bricolage", url: staticFile("gen/bricolage-grotesque-latin.woff2"), weight: "200 800" });

const NIGHT = "#0B0E14", BONE = "#F2EDE4", ORANGE = "#FF6B35";
const COLS = 66, STEP = 13.4, X0 = 46, Y0 = 452, DOT = 4.7;
const MAX_ZOOM = 92;
const CENTER: [number, number] = [490, 705];

const at = (k: number): [number, number] => [X0 + ((k % COLS) + 0.5) * STEP, Y0 + (Math.floor(k / COLS) + 0.5) * STEP];
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a: number[], b: number[], u: number) => a.map((v, i) => v + (b[i] - v) * u);
const N = rgb(NIGHT), B = rgb(BONE), O = rgb(ORANGE), C = BLOCKS.map((b) => rgb(b.color));

const zoomAt = (t: number) => {
  // Out from one dot at the start, back into it at the end. Slow at both ends of the loop, never still.
  const out = 1 - ease(Math.pow(clamp(t / 3), 0.85));
  const back = ease(clamp((t - T.zoom) / (TOTAL_S - T.zoom - 0.25)));
  const k = Math.max(out, back);
  return Math.exp(Math.log(MAX_ZOOM) * k) * (1 + 0.035 * k * Math.sin((2 * Math.PI * t) / 1.2));
};

const draw = (x: CanvasRenderingContext2D, t: number) => {
  x.fillStyle = NIGHT;
  x.fillRect(0, 0, 1080, 1920);
  const z = Math.max(1, zoomAt(t));
  const w = (1 - 1 / z) / (1 - 1 / MAX_ZOOM);
  const [hx, hy] = at(HOT);
  const fx = hx + (CENTER[0] - hx) * w, fy = hy + (CENTER[1] - hy) * w;
  const freeOn = ease((t - T.free) / 0.6);
  const compare = ease((t - T.compare) / 0.3) * (1 - ease((t - T.compareEnd) / 0.4));
  const waiting = ease((t - T.oneByOne + 0.5) / 0.5);

  const paint = (k: number) => {
    const [px, py] = at(k);
    const sx = fx + (px - hx) * z, sy = fy + (py - hy) * z;
    let r = DOT, c = B, a: number;
    const flip = t - flipAt(k);
    if (k >= FIRST[5]) {
      a = 1;
      if (t > T.free && t < T.oneByOne) {
        // "About ten years": ten beats, one per group of 52 weeks.
        const g = Math.floor((k - FIRST[5]) / 52), d = t - (T.years + g * 0.11);
        r *= 1 + 0.45 * freeOn * Math.exp(-Math.max(0, t - T.free) * 3) + (d > 0 ? 0.55 * Math.exp(-d * 6) : 0);
      }
      const d = t - oneAt(k);
      if (k <= HOT) { a = 1 - 0.75 * waiting * (d > 0 ? 0 : 1); if (d > 0) r *= 1 + 0.9 * Math.exp(-d * 9); }
      else a = 1 - 0.75 * waiting;
    } else {
      const b = FIRST.findIndex((_, i) => k < FIRST[i + 1]);
      a = 1;
      if (flip > 0) {
        c = mix([255, 255, 255], C[b], ease(flip / 0.3));
        r *= 1 + 0.75 * Math.exp(-flip * 7);
        if (b !== 1 && b !== 2) a = 1 - 0.7 * compare;
        else r *= 1 + 0.16 * compare * (0.5 + 0.5 * Math.sin((t - T.compare) * 9));
        a *= 1 - 0.76 * freeOn;
      } else a = 1 - 0.55 * compare;
    }
    // Opening: dim dots light up in order as the counter runs.
    const lit = t - litAt(k);
    if (lit < 0.4) { a *= lit < 0 ? 0.26 : 1; if (lit > 0) r *= 1 + 0.7 * Math.exp(-lit * 9); }
    if (k === HOT) {
      const hot = Math.max(1 - ease((t - 3) / 0.8), ease((t - oneAt(HOT)) / 0.15));
      if (hot > 0) {
        c = mix(c, O, hot);
        a = a + (1 - a) * hot;
        r = DOT * (1 + 0.8 * Math.max(0, t - oneAt(HOT) > 0 ? Math.exp(-(t - oneAt(HOT)) * 3) : 0));
      }
    }
    const R = r * z;
    if (sx < -R || sx > 1080 + R || sy < -R || sy > 1920 + R) return;
    const q = mix(N, c, a);
    x.fillStyle = `rgb(${q.map(Math.round).join(",")})`;
    x.beginPath();
    x.arc(sx, sy, R, 0, 7);
    x.fill();
  };
  for (let k = 0; k < WEEKS; k++) if (k !== HOT) paint(k);
  paint(HOT);
};

const stroke = (px: number) => ({ paintOrder: "stroke fill", WebkitTextStroke: `${px}px ${NIGHT}`, strokeLinejoin: "round" }) as const;
const thousands = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");

const Counter = ({ t }: { t: number }) => {
  const show = ease((t - 2.1) / 0.4) * (1 - ease((t - T.zoom - 0.2) / 0.5));
  if (show <= 0) return null;
  const free = t > T.free - 0.05;
  const hit = [T.countEnd, ...FILL.map((f, i) => f + FILL_FOR[i]), T.free].reduce((m, s) => (t >= s ? Math.max(m, Math.exp(-(t - s) * 7)) : m), 0);
  return (
    <div style={{ position: "absolute", left: 50, top: 256, opacity: show, color: free ? ORANGE : BONE, ...stroke(12) }}>
      <div style={{ fontSize: 38, fontWeight: 600, color: BONE, lineHeight: 1.1 }}>{t < T.countEnd ? "Semanas de vida" : free ? "Semanas libres" : "Semanas que quedan"}</div>
      <div style={{ fontSize: 148, fontWeight: 800, lineHeight: 0.98, letterSpacing: -3, fontVariantNumeric: "tabular-nums", transformOrigin: "0 60%", transform: `scale(${1 + 0.09 * hit})` }}>{thousands(counter(t))}</div>
    </div>
  );
};

const Labels = ({ t }: { t: number }) => (
  <>
    {BLOCKS.map((b, i) => {
      const on = ease((t - FILL[i] - 0.25) / 0.25) * (1 - ease((t - T.free) / 0.4));
      if (on <= 0) return null;
      const dim = i === 1 || i === 2 ? 1 : 1 - 0.6 * ease((t - T.compare) / 0.3) * (1 - ease((t - T.compareEnd) / 0.4));
      const y = at(FIRST[i] + b.weeks / 2)[1];
      return (
        <div key={b.name} style={{ position: "absolute", left: 62 - 24 * (1 - on), top: y - 30, height: 60, display: "flex", alignItems: "center", gap: 14, padding: "0 20px 0 16px", borderRadius: 12, background: NIGHT, color: BONE, opacity: on * dim, fontSize: 40, fontWeight: 700, whiteSpace: "nowrap" }}>
          <span style={{ width: 26, height: 26, borderRadius: 13, background: b.color }} />
          {b.name}
          <span style={{ fontWeight: 500 }}>{thousands(b.weeks)}</span>
        </div>
      );
    })}
  </>
);

const Captions = ({ t }: { t: number }) => {
  const i = CAPTIONS.findIndex((g, k) => t >= g[0].s - 0.05 && t < Math.min((CAPTIONS[k + 1]?.[0].s ?? 99) - 0.05, g[g.length - 1].e + (g[0].l === 9 ? 1.3 : 0.5)));
  // The final sentence stays whole, over the dot, like the opening question.
  const big = i === 0 || (i >= 0 && CAPTIONS[i][0].l === 9);
  if (i < 0) return null;
  const g = big && i > 0 ? CAPTIONS.filter((c) => c[0].l === 9).flat() : CAPTIONS[i];
  const pop = i === 0 ? 1 : 0.9 + 0.1 * ease((t - g[0].s + 0.05) / 0.12);
  return (
    <div style={{ position: "absolute", left: 60, width: 860, top: big ? 1150 : 1362, height: big ? 360 : 154, display: "flex", alignItems: "center" }}>
      <div style={{ fontSize: big ? 116 : 84, lineHeight: 1.02, fontWeight: 800, letterSpacing: -1.5, textWrap: "balance", transformOrigin: "0 50%", transform: `scale(${pop})`, ...stroke(big ? 20 : 14) }}>
        {g.map((w, k) => (
          <span key={k} style={{ color: !big && t >= w.s - 0.03 && t < (g[k + 1]?.s ?? 99) - 0.03 ? ORANGE : BONE }}>
            {w.w}
            {k < g.length - 1 ? " " : ""}
          </span>
        ))}
      </div>
    </div>
  );
};

export const Semanas = () => {
  const t = useCurrentFrame() / 30;
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    draw(ref.current!.getContext("2d")!, t);
  }, [t]);
  return (
    <AbsoluteFill style={{ background: NIGHT, fontFamily: "Bricolage" }}>
      <canvas ref={ref} width={1080} height={1920} />
      <Labels t={t} />
      <Counter t={t} />
      <Captions t={Math.max(t, 0.16)} />
      <Audio src={staticFile("gen/02-mezcla.wav")} />
    </AbsoluteFill>
  );
};
