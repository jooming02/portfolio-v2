import { sprite } from "./gl";
import { clamp, easeOut, lerp, smooth } from "./math";
import { HOLD_AT } from "./timeline";
import { HORIZON, type Frame, type Viewport } from "./types";

/**
 * Where each lantern floats on a wide screen, group by group in the order of
 * `src/content/skills.ts`: across the stage, and in the upper or lower row.
 */
const WIDE_LAYOUT: { x: number; row: 0 | 1 }[][] = [
  [
    { x: 0.085, row: 0 },
    { x: 0.18, row: 0 },
    { x: 0.275, row: 0 },
    { x: 0.37, row: 0 },
    { x: 0.1, row: 1 },
    { x: 0.195, row: 1 },
    { x: 0.29, row: 1 },
    { x: 0.385, row: 1 },
  ],
  [
    { x: 0.525, row: 0 },
    { x: 0.63, row: 0 },
    { x: 0.54, row: 1 },
    { x: 0.645, row: 1 },
  ],
  [
    { x: 0.79, row: 0 },
    { x: 0.885, row: 0 },
    { x: 0.84, row: 1 },
  ],
];

const scatter = (i: number) => (Math.sin(i * 12.9898) * 43758.5453) % 1;

export interface LanternElements {
  root: HTMLElement;
  title: HTMLElement;
  labels: HTMLElement[];
  groups: HTMLElement[][];
  glow: HTMLCanvasElement;
}

/** Skills as paper lanterns. They leave from one point on the horizon just before dawn. */
export const createLanterns = (el: LanternElements) => {
  const all = el.groups.flat();
  const c = el.glow.getContext("2d")!;
  const spark = sprite(64, 64, (s) => {
    const light = s.createRadialGradient(32, 32, 0, 32, 32, 32);
    light.addColorStop(0, "#ffd9a0");
    light.addColorStop(0.35, "#ff9d4a99");
    light.addColorStop(1, "#ff7a2a00");
    s.fillStyle = light;
    s.fillRect(0, 0, 64, 64);
  });
  let places: { x: number; y: number; scale: number }[] = [];
  let width = 0;
  let height = 0;

  return {
    resize({ width: W, height: H, phone }: Viewport) {
      places = [];
      if (phone) {
        const top = H * 0.1 + 58;
        const rows = el.groups.reduce((sum, group) => sum + Math.ceil(group.length / 4), 0);
        const row = Math.min((H - top - 128 - el.groups.length * 28) / rows, 92);
        height = row - 10;
        width = Math.min(height * 0.98, (W - 54) / 4);
        let y = top;
        el.groups.forEach((group, g) => {
          el.labels[g].style.left = "18px";
          el.labels[g].style.top = `${y}px`;
          y += 28;
          group.forEach((_, i) => {
            places.push({
              x: 18 + width / 2 + ((i % 4) * (W - 36 - width)) / 3,
              y: y + Math.floor(i / 4) * row + height / 2 + scatter(places.length) * 4,
              scale: 1,
            });
          });
          y += Math.ceil(group.length / 4) * row;
        });
      } else {
        width = clamp(Math.min(W * 0.069, H * 0.128), 72, 112);
        height = width * 1.16;
        el.groups.forEach((group, g) => {
          el.labels[g].style.left = `${W * WIDE_LAYOUT[g][0].x - width / 2}px`;
          el.labels[g].style.top = `${H * 0.625}px`;
          group.forEach((_, i) => {
            const place = WIDE_LAYOUT[g][i] ?? WIDE_LAYOUT[g][WIDE_LAYOUT[g].length - 1];
            const index = places.length;
            places.push({
              x: W * place.x,
              y: H * (place.row ? 0.515 : 0.335) + scatter(index + 3) * H * 0.026,
              scale: 1 + scatter(index + 9) * 0.07,
            });
          });
        });
      }
      const fontSize = phone ? (width < 74 ? 12 : 13) : clamp(width * 0.155, 13, 16);
      el.root.style.setProperty("--lantern-width", `${width}px`);
      el.root.style.setProperty("--lantern-height", `${height}px`);
      el.root.style.setProperty("--lantern-font", `${fontSize}px`);
      el.glow.width = W / 2;
      el.glow.height = (H * HORIZON) / 2;
    },

    draw({ view, film, hold, time, pointer }: Frame) {
      const { width: W, height: H, phone, horizon } = view;
      const leaving = clamp((film - HOLD_AT) / 0.045);
      const visible = hold > 0.02 && leaving < 1;
      el.root.style.visibility = el.glow.style.visibility = visible ? "visible" : "hidden";
      if (!visible) return;

      const textLeaving = 1 - clamp(leaving * 2.2);
      const titleIn = smooth(clamp((hold - 0.16) / 0.14));
      el.title.style.opacity = String(titleIn * textLeaving);
      el.title.style.transform = `translate3d(${-pointer.x * 14}px, ${(1 - titleIn) * 40}px, 0)`;
      el.labels.forEach((label, g) => {
        const shown = smooth(clamp((hold - 0.26 - g * 0.06) / 0.12));
        label.style.opacity = String(shown * textLeaving);
      });

      c.clearRect(0, 0, el.glow.width, el.glow.height);
      c.globalCompositeOperation = "lighter";
      all.forEach((lantern, i) => {
        const place = places[i];
        const delay = (((i * 5) % all.length) / all.length) * 0.22;
        const progress = clamp((hold - 0.08 - delay) / 0.3);
        const risen = easeOut(progress);
        const depth = 0.7 + ((i * 7) % 5) * 0.15;
        const bob = time * 0.6 + i * 1.7;
        const x =
          lerp(W * 0.5 + (place.x - W * 0.5) * 0.25, place.x, risen) - pointer.x * 26 * depth;
        const y =
          lerp(horizon - 4, place.y, risen) +
          Math.sin(bob) * 5 * risen -
          pointer.y * 12 * depth -
          leaving * leaving * H * (0.35 + 0.2 * depth);
        const scale = lerp(0.1, place.scale, risen);
        const opacity = clamp(progress * 5) * (1 - clamp((leaving - 0.35) / 0.6));
        lantern.style.opacity = String(opacity);
        lantern.style.pointerEvents = opacity > 0.6 ? "auto" : "none";
        lantern.style.transform =
          `translate3d(${x - width / 2}px, ${y - height / 2}px, 0) ` +
          `scale(${scale}) rotate(${Math.sin(bob * 0.7) * 1.6}deg)`;

        // Its light on the water, broken into strips by the waves.
        const distance = Math.max(4, horizon - y) * 0.62;
        const w = width * scale * 0.75;
        const h = height * scale * 1.3;
        c.globalAlpha = opacity * 0.42 * (phone ? 0.5 : 1);
        for (let j = 0; j < 12; j++) {
          const stripY = (distance + (j / 12 - 0.5) * h) / 2;
          if (stripY < 0 || stripY > el.glow.height) continue;
          const stripW = w * (0.55 + 0.45 * Math.sin(j * 2.1 + time * 1.6 + i));
          const shift = Math.sin(j * 1.3 + time * 2.1 + i * 3) * w * 0.13;
          c.drawImage(
            spark,
            0,
            j * 5.33,
            64,
            5.33,
            (x - stripW + shift) / 2,
            stripY,
            stripW,
            Math.max(1.2, (h / 24) * 0.62),
          );
        }
      });
    },
  };
};
