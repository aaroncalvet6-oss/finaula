export const TOTAL_S = 55;
export const REVEAL = 46;
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ease = (x: number) => { const u = clamp(x); return u * u * (3 - 2 * u); };

/** [second, metres]. The fall slows down at every stop and speeds up between them. */
const KEYS: [number, number][] = [[0.35, 0], [4, 10], [6.4, 24], [9, 60], [11, 332], [16.6, 332], [18.6, 1000], [19.8, 1010], [21.6, 3800], [25.2, 3800], [27.4, 8336], [31.4, 8336], [35.3, 10898]];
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
