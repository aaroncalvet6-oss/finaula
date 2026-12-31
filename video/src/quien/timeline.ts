export const TOTAL_S = 55;
export const REVEAL = 46;
/** The bag touches the floor of the trench. */
export const FLOOR_AT = 35.4;
/** Back to the calm surface: the start of the video again. */
export const CALM = 53.6;
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ease = (x: number) => { const u = clamp(x); return u * u * (3 - 2 * u); };

/** [second, metres]. The fall slows down at every stop and speeds up between them. */
const KEYS: [number, number][] = [[0.4, 0], [4.2, 10], [6.6, 30], [9, 150], [10.8, 332], [15.6, 332], [17.6, 1000], [19.4, 1000], [21.6, 3800], [25, 3800], [27.3, 8336], [31.2, 8336], [35.35, 10898]];
export const depthAt = (t: number) => {
  if (t <= KEYS[0][0]) return 0;
  for (let i = 1; i < KEYS.length; i++) {
    const [a, d0] = KEYS[i - 1], [b, d1] = KEYS[i];
    if (t < b) {
      const u = (t - a) / (b - a);
      // The last stretch only accelerates: it ends with the impact.
      return d0 + (d1 - d0) * (i === KEYS.length - 1 ? Math.pow(u, 2.6) : i <= 3 ? u : ease(u));
    }
  }
  return 10898;
};
