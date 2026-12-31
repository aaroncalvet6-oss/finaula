import words from "./palabras.json";

export const TOTAL_S = 36;
/** Weeks of life and weeks per block (fuentes.md S-4 to S-7). */
export const WEEKS = 4386;
export const FREE = 534;
export const BLOCKS = [
  { name: "Dormir", weeks: 1671, color: "#3572d8" },
  { name: "Trabajar", weeks: 376, color: "#cc8f12" },
  { name: "Pantallas", weeks: 507, color: "#a83279" },
  { name: "Tareas de casa", weeks: 394, color: "#2fb08c" },
  { name: "Comer, aseo, estudiar, moverte", weeks: 904, color: "#5b616b" },
];
if (BLOCKS.reduce((s, b) => s + b.weeks, FREE) !== WEEKS) throw new Error("Blocks do not add up to the total");

/** First dot of each block, and of the free weeks at the end. */
export const FIRST = BLOCKS.reduce((a, b) => [...a, a[a.length - 1] + b.weeks], [0]);
/** The dot for "this week": one of the free ones. */
export const HOT = 4186;

export type Word = (typeof words)[number] & { g?: number };
export const WORDS = words as Word[];
export const CAPTIONS = WORDS.reduce<Word[][]>((out, w) => {
  const last = out[out.length - 1]?.[0];
  if (last && last.l === w.l && last.g === w.g) out[out.length - 1].push(w);
  else out.push([w]);
  return out;
}, []);

const said = (line: number, starts: string) => {
  const w = WORDS.find((x) => x.l === line && x.w.startsWith(starts));
  if (!w) throw new Error(`Word not found: ${starts}`);
  return w.s;
};

/** Seconds at which each block starts to fill: on its own line of the voice. */
export const FILL = [said(2, "se"), said(3, "Trabajar"), said(4, "pantallas"), said(5, "tareas"), said(6, "comer")];
export const FILL_FOR = [1.7, 1.0, 1.1, 1.0, 2.9];
export const T = {
  countEnd: said(1, "4.386") + 0.7,
  compare: said(4, "Más"),
  compareEnd: 16.7,
  free: said(7, "Libres"),
  years: said(7, "Unos"),
  oneByOne: said(8, "Llegan"),
  hot: 31.7,
  zoom: 31.9,
};

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ease = (x: number) => { const u = clamp(x); return u * u * (3 - 2 * u); };

/** Second at which dot k takes its block colour (Infinity for free weeks). */
export const flipAt = (k: number) => {
  for (let b = 0; b < BLOCKS.length; b++) if (k < FIRST[b + 1]) return FILL[b] + (FILL_FOR[b] * (k - FIRST[b])) / BLOCKS[b].weeks;
  return Infinity;
};
/** Second at which dot k lights up while the counter goes from 0 to 4,386. */
export const litAt = (k: number) => 2.2 + (T.countEnd - 2.2) * Math.pow(k / WEEKS, 0.72);
/** Free weeks light one at a time and stop on this week. */
export const oneAt = (k: number) => {
  const u = (k - FIRST[5]) / (HOT - FIRST[5]);
  return T.oneByOne + (T.hot - T.oneByOne) * (1 - Math.pow(1 - clamp(u), 0.42));
};

export const counter = (t: number) => {
  if (t < T.countEnd) { let n = 0; while (n < WEEKS && litAt(n) <= t) n++; return n; }
  let used = 0;
  BLOCKS.forEach((b, i) => { used += Math.round(b.weeks * clamp((t - FILL[i]) / FILL_FOR[i])); });
  return WEEKS - used;
};
