import { transform } from "motion";

import { clamp, hexColor, mixColor, type Vec3 } from "./math";

export interface SkyColors {
  zenith: Vec3;
  middle: Vec3;
  horizon: Vec3;
  /** Colour of the sun or moonlight. */
  light: Vec3;
  /** The shaded side of the clouds. */
  cloud: Vec3;
  /** Light that falls on the person from all around. */
  ambient: Vec3;
}

const sky = (...hex: [string, string, string, string, string, string]): SkyColors => {
  const [zenith, middle, horizon, light, cloud, ambient] = hex.map(hexColor);
  return { zenith, middle, horizon, light, cloud, ambient };
};

const DAY = [
  sky("#3c56a3", "#e2653f", "#ff9440", "#ffb964", "#8f4760", "#f4dccb"), // golden hour
  sky("#2a2a63", "#b93f43", "#ef5a24", "#ff8038", "#5a2a52", "#c98f86"), // sunset
  sky("#0d1236", "#3d2a5e", "#b8483f", "#ff7a4c", "#231a45", "#5a5578"), // dusk
  sky("#040818", "#0b1433", "#1b2c56", "#c9d8ff", "#0a1130", "#39466f"), // night
  sky("#5b8ac0", "#f0a98f", "#ffc58a", "#ffdba6", "#b9849a", "#f3e2d8"), // sunrise
];

const dayAt = transform(
  [0, 0.1, 0.24, 0.36, 0.5, 0.88, 0.945, 1],
  [0, 0.35, 1, 2, 2.95, 3, 3.75, 4],
);

export const skyColorsAt = (film: number): SkyColors => {
  const t = clamp(dayAt(film), 0, DAY.length - 1.001);
  const from = DAY[Math.floor(t)];
  const to = DAY[Math.floor(t) + 1];
  const k = t - Math.floor(t);
  return {
    zenith: mixColor(from.zenith, to.zenith, k),
    middle: mixColor(from.middle, to.middle, k),
    horizon: mixColor(from.horizon, to.horizon, k),
    light: mixColor(from.light, to.light, k),
    cloud: mixColor(from.cloud, to.cloud, k),
    ambient: mixColor(from.ambient, to.ambient, k),
  };
};

/** Height of the sun above the horizon, in stage heights. */
export const sunHeightAt = transform(
  [0, 0.1, 0.25, 0.31, 0.915, 0.945, 1],
  [0.2, 0.12, 0, -0.12, -0.12, -0.03, 0.13],
);

/** 0 by day, 1 at night. */
export const nightAt = transform([0.34, 0.46, 0.89, 0.935], [0, 1, 1, 0]);
