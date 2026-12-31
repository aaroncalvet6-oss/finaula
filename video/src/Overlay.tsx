import { AbsoluteFill, Easing, interpolate } from "remotion";
import words from "./palabras.json";
import { distanceKm, keys, ROCHE_KM, T, TOTAL } from "./timeline";

const BONE = "#F2EDE4", ORANGE = "#FF6B35", NIGHT = "#0B0E14";
// Safe area: nothing above y 250, below y 1520 or to the right of x 930.
const LEFT = 70, WIDTH = 850;

const format = (km: number) => {
  const step = km > 100000 ? 1000 : km > 40000 ? 500 : km > 12000 ? 100 : km > 1000 ? (km === ROCHE_KM ? 1 : 10) : 10;
  const n = Math.abs(km - ROCHE_KM) < 6 ? ROCHE_KM : Math.round(km / step) * step;
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
};

type Word = (typeof words)[number];
/** Words per caption, in voice order. The opening question stays whole. */
const SIZES = [8, 3, 2, 2, 2, 1, 3, 2, 2, 3, 3, 3, 3, 3, 2, 3, 2, 3, 3, 2, 2, 4, 1, 2, 3, 3, 2, 2, 2, 3, 3, 2];
const groups = (() => {
  let i = 0;
  const out = SIZES.map((n) => words.slice(i, (i += n)) as Word[]);
  if (i !== words.length || out.some((g) => g.some((w) => w.l !== g[0].l))) throw new Error("Caption groups do not match the voice");
  return out;
})();

const Marker = ({ t }: { t: number }) => {
  const km = distanceKm(t);
  const ringMode = t > 26.8 && t < T.back;
  const alert = t > 20.9 && t < T.back;
  const pulse = keys(t, [[20.7, 0], [20.95, 1], [21.7, 0]], Easing.out(Easing.quad));
  const pos = (v: number) => interpolate(Math.log(v), [Math.log(300), Math.log(500000)], [0, 100]);
  return (
    <div style={{ position: "absolute", left: LEFT, top: 262, width: 640, paintOrder: "stroke fill", WebkitTextStroke: `12px ${NIGHT}`, strokeLinejoin: "round", transformOrigin: "0 50%", transform: `scale(${1 + pulse * 0.08})` }}>
      <div style={{ fontSize: 34, fontWeight: 600, color: BONE, letterSpacing: 0.5 }}>{ringMode ? "Distancia al anillo" : "Distancia a la Luna"}</div>
      <div style={{ fontSize: 104, lineHeight: 1.02, fontWeight: 800, color: alert ? ORANGE : BONE, fontVariantNumeric: "tabular-nums", letterSpacing: -2, whiteSpace: "nowrap" }}>
        {format(km)} <span style={{ fontSize: 58, letterSpacing: 0 }}>km</span>
      </div>
      <div style={{ position: "relative", marginTop: 16, height: 10, borderRadius: 5, background: "rgba(150,146,140,.55)", boxShadow: `0 0 0 5px ${NIGHT}` }}>
        <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${pos(km)}%`, borderRadius: 5, background: alert ? ORANGE : BONE }} />
        <div style={{ position: "absolute", left: `${pos(ROCHE_KM)}%`, top: -9, width: 6, height: 28, marginLeft: -3, borderRadius: 3, background: ORANGE }} />
      </div>
    </div>
  );
};

const Captions = ({ t }: { t: number }) => {
  const i = groups.findIndex((g, k) => {
    const next = groups[k + 1]?.[0].s ?? TOTAL;
    return t >= g[0].s - 0.04 && t < Math.min(next - 0.04, g[g.length - 1].e + 0.45);
  });
  if (i < 0) return null;
  const g = groups[i];
  const pop = i === 0 ? 1 : interpolate(t, [g[0].s - 0.04, g[0].s + 0.1], [0.9, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.back(1.6)) });
  return (
    <div style={{ position: "absolute", left: LEFT, width: WIDTH, top: 1215, height: 295, display: "flex", alignItems: "center" }}>
      <div style={{ textWrap: "balance", fontSize: i === 0 ? 100 : 108, lineHeight: i === 0 ? 0.98 : 1.06, fontWeight: 800, letterSpacing: -1.5, transformOrigin: "0 50%", transform: `scale(${pop})`, paintOrder: "stroke fill", WebkitTextStroke: `16px ${NIGHT}`, strokeLinejoin: "round" }}>
        {g.map((w, k) => (
          <span key={k} style={{ color: t >= w.s - 0.03 && t < (g[k + 1]?.s ?? 99) - 0.03 ? ORANGE : BONE }}>
            {w.w}
            {k < g.length - 1 ? (i === 0 && k > 4 ? "\u00a0" : " ") : ""}
          </span>
        ))}
      </div>
    </div>
  );
};

export const Overlay = ({ t }: { t: number }) => (
  <AbsoluteFill style={{ fontFamily: "Bricolage" }}>
    <AbsoluteFill style={{ background: "linear-gradient(rgba(11,14,20,.62) 10%, rgba(11,14,20,.45) 22%, rgba(11,14,20,0) 34%)" }} />
    <Marker t={t} />
    {/* The question is on screen from the first frame; the last frame shows it too, so the loop is clean. */}
    <Captions t={t < 0.16 ? 0.16 : t} />
  </AbsoluteFill>
);
