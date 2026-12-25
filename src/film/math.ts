export type Vec3 = [number, number, number];

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
/** Eases both ends of a 0 to 1 value. */
export const smooth = (t: number) => t * t * (3 - 2 * t);
/** Fast start, soft landing. */
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t), 3);

export const mixColor = (a: Vec3, b: Vec3, t: number): Vec3 => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
];
export const scaleColor = (c: Vec3, k: number): Vec3 => [c[0] * k, c[1] * k, c[2] * k];
export const cssColor = (c: Vec3) => `rgb(${c.map((v) => Math.round(clamp(v) * 255)).join(" ")})`;
export const hexColor = (hex: string): Vec3 => [
  parseInt(hex.slice(1, 3), 16) / 255,
  parseInt(hex.slice(3, 5), 16) / 255,
  parseInt(hex.slice(5, 7), 16) / 255,
];

/** The same "random" number every time for the same seed, so the scene looks identical on each visit. */
export const seeded = (index: number, salt = 1) => {
  const v = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

/** Interpolates between keyframes, easing each step. */
export const keyframes = (t: number, times: number[], values: number[]) => {
  let i = 0;
  while (i < times.length - 2 && t > times[i + 1]) i++;
  return lerp(values[i], values[i + 1], smooth(clamp((t - times[i]) / (times[i + 1] - times[i]))));
};
