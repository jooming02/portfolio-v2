import { clamp, cssColor, lerp, mixColor, scaleColor, seeded, type Vec3 } from "./math";
import type { Frame, Viewport } from "./types";

/** The grass canvas covers this much of the stage, from the bottom. */
export const GRASS_HEIGHT = 0.42;
/** Matches the footer, so the page continues from the dune without a seam. */
const GROUND = "#2a1a2c";

interface Blade {
  x: number;
  layer: number;
  height: number;
  width: number;
  lean: number;
  phase: number;
  seeds: boolean;
  /** How far the mouse has pushed it. */
  push: number;
}

const LAYERS = [
  { tip: 0.52, middle: 0.2 },
  { tip: 0.34, middle: 0.11 },
  { tip: 0.2, middle: 0.05 },
];

/** Beach grass along the bottom: low on the left under the words, taller towards the right. */
export const createGrass = (canvas: HTMLCanvasElement) => {
  const c = canvas.getContext("2d")!;
  let blades: Blade[] = [];
  let ratio = 1;

  return {
    resize(view: Viewport, detail: { ratio: number; light: boolean }) {
      ratio = detail.ratio;
      canvas.width = view.width * ratio;
      canvas.height = view.height * GRASS_HEIGHT * ratio;
      const count = Math.floor((view.phone ? 125 : 380) * (detail.light ? 0.55 : 1));
      blades = Array.from({ length: count }, (_, i) => {
        const x = seeded(i, 1) * 1.06 - 0.03;
        const tall = seeded(i, 2);
        return {
          x,
          layer: i % LAYERS.length,
          height: (0.05 + 0.17 * tall ** 3) * (view.phone ? 0.62 : 1) * (0.5 + 0.62 * x),
          width: (0.9 + 1.7 * seeded(i, 4)) * (view.phone ? 0.8 : 1),
          lean: (seeded(i, 5) - 0.46) * 0.62,
          phase: seeded(i, 6) * 6.3,
          seeds: seeded(i, 7) > 0.86 && x > 0.32 && tall > 0.45,
          push: 0,
        };
      });
    },

    draw(frame: Frame, mouse: { x: number; y: number }, sunk: number) {
      const { view, time, pointer, colors, night, opening, introStep } = frame;
      const { width: W, height: H, phone } = view;
      const bottom = H * GRASS_HEIGHT;
      const grown = introStep(0, 0.75) * lerp(0.74, 1, opening);
      const shade: Vec3 = mixColor(
        scaleColor(colors.zenith, 0.22),
        [0.135, 0.055, 0.125],
        lerp(0.45, 0.92, clamp(1 - night)),
      );
      const dune = (x: number) =>
        bottom -
        H * (phone ? 0.022 : 0.03) -
        H * 0.0156 * (Math.sin(x * 5.1 + 1) + Math.sin(x * 11.3) * 0.45) -
        H * 0.035 * x * x;

      c.setTransform(ratio, 0, 0, ratio, 0, 0);
      c.clearRect(0, 0, W, bottom);
      c.translate(0, sunk * H * 0.55);

      LAYERS.forEach(({ tip, middle }, layer) => {
        const fill = c.createLinearGradient(0, bottom - H * 0.24, 0, bottom);
        fill.addColorStop(0, cssColor(mixColor(shade, colors.light, tip)));
        fill.addColorStop(0.55, cssColor(mixColor(shade, colors.light, middle)));
        fill.addColorStop(1, cssColor(shade));
        c.fillStyle = fill;
        c.beginPath();
        for (const blade of blades) {
          if (blade.layer !== layer) continue;
          const x = blade.x * W - pointer.x * W * (0.02 + layer * 0.014);
          const y = dune(blade.x) + 10;
          const height = blade.height * H * grown;
          const w = blade.width;

          const awayX = x - mouse.x;
          const awayY = H - bottom + y - height - mouse.y;
          const target =
            mouse.y > H * 0.5
              ? Math.max(0, 1 - Math.hypot(awayX, awayY * 0.6) / 170) * Math.sign(awayX) * 0.55
              : 0;
          blade.push += (target - blade.push) * 0.09;

          const bend =
            blade.lean +
            Math.sin(time * 1.15 + blade.x * 7 + blade.phase * 0.35) * 0.085 +
            Math.sin(time * 0.41 + blade.x * 2.4) * 0.1 +
            blade.push;
          const tipX = x + Math.sin(bend) * height * 1.05;
          const tipY = y - Math.cos(bend) * height;
          const midX = x + Math.sin(bend * 0.35) * height * 0.5;
          const midY = y - height * 0.58;
          c.moveTo(x - w, y);
          c.quadraticCurveTo(midX - w * 0.8, midY, tipX, tipY);
          c.quadraticCurveTo(midX + w * 0.8, midY, x + w, y);

          if (!blade.seeds) continue;
          for (let j = 0; j < 9; j++) {
            const u = 1 - j * 0.034;
            const q = 1 - u;
            const side = j % 2 ? 1 : -1;
            const seedX = q * q * x + 2 * q * u * midX + u * u * tipX + side * w * 0.9;
            const seedY = q * q * y + 2 * q * u * midY + u * u * tipY;
            c.moveTo(seedX + w, seedY);
            c.ellipse(seedX, seedY, w * 0.62, w * 1.75, bend + side * 0.42, 0, 6.3);
          }
        }
        c.fill();
      });

      const ground = c.createLinearGradient(0, bottom - H * 0.11, 0, bottom);
      ground.addColorStop(0, cssColor(mixColor(shade, colors.light, 0.07)));
      ground.addColorStop(0.8, GROUND);
      c.fillStyle = ground;
      c.beginPath();
      c.moveTo(0, bottom + H * 0.6);
      for (let i = 0; i <= 40; i++) c.lineTo((i / 40) * W, dune(i / 40 + pointer.x * 0.03));
      c.lineTo(W, bottom + H * 0.6);
      c.fill();
    },
  };
};
