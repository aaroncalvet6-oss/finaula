import { Easing, interpolate } from "remotion";

export const FPS = 30;
export const TOTAL = 37;

// Shot start times in seconds. They follow the voice track (scripts/voz.py).
export const T = { rewind: 7.2, half: 9.2, tenth: 12.5, space: 15.5, roche: 18.7, crack: 21.9, arc: 25.2, rings: 29, dive: 33.6, back: 35.7 };

/** Physical radii in km (docs: fuentes.md L-2). */
export const EARTH = 6371;
export const MOON = 1737.4;
/** Roche limit measured surface to surface (C-2). */
export const ROCHE_KM = 10256;
/** Centre to centre distance at the Roche limit, in Earth radii. */
export const ROCHE_A = (ROCHE_KM + EARTH + MOON) / EARTH;

/** Keyframes [second, value] with smooth easing between each pair. */
export const keys = (t: number, k: [number, number][], ease = Easing.inOut(Easing.cubic)) => {
  if (t <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) {
    if (t <= k[i][0]) return interpolate(t, [k[i - 1][0], k[i][0]], [k[i - 1][1], k[i][1]], { easing: ease });
  }
  return k[k.length - 1][1];
};

/** Surface to surface distance in km. Interpolated on a log scale so the counter reads evenly. */
export const distanceKm = (t: number) =>
  Math.exp(
    keys(t, (
      [
        [0, 400], [7.15, 400], [8.9, 376292], [9.5, 376292], [11.3, 184092], [12.6, 184092],
        [14.4, 30332], [15.4, 30332], [18.7, 14500], [20.9, ROCHE_KM], [33.7, ROCHE_KM], [36, 400],
      ] as [number, number][]
    ).map(([s, v]) => [s, Math.log(v)])),
  );
