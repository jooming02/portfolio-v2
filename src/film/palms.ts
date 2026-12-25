import { seeded } from "./math";
import type { Frame, Viewport } from "./types";

const WIDTH = 900;
const HEIGHT = 520;

/** One palm leaf. It is drawn once and then only swayed. */
const paintLeaf = (c: CanvasRenderingContext2D) => {
  const spine = (u: number): [number, number] => [
    20 + u * 820,
    60 + Math.pow(u, 1.7) * 330 - Math.sin(u * 3.1) * 46,
  ];
  c.fillStyle = c.strokeStyle = "#260c1c";
  c.lineCap = "round";
  for (let i = 0; i < 62; i++) {
    const u = 0.07 + (i / 62) * 0.92;
    const [x, y] = spine(u);
    const [nextX, nextY] = spine(Math.min(u + 0.01, 1.01));
    const along = Math.atan2(nextY - y, nextX - x);
    const length = (70 + 215 * Math.sin(Math.pow(u, 0.62) * 3)) * (0.88 + 0.24 * seeded(i, 3));
    for (const side of [-1, 1]) {
      const angle = along + side * (1.12 - 0.62 * u) + (seeded(i, side + 5) - 0.5) * 0.16;
      const tipX = x + Math.cos(angle) * length;
      const tipY = y + Math.sin(angle) * length + length * 0.16;
      const midX = x + Math.cos(angle) * length * 0.5;
      const midY = y + Math.sin(angle) * length * 0.5 - length * 0.03;
      const thickX = -Math.sin(angle) * 7;
      const thickY = Math.cos(angle) * 7;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(midX + thickX, midY + thickY, tipX, tipY);
      c.quadraticCurveTo(midX - thickX, midY - thickY, x, y);
      c.fill();
    }
  }
  c.lineWidth = 7;
  c.beginPath();
  c.moveTo(...spine(0));
  for (let u = 0.04; u <= 1; u += 0.04) c.lineTo(...spine(u));
  c.stroke();
};

/** Which side it hangs from, its offset, its size, and how far it is turned. */
const LEAVES = [
  { side: 1, x: -0.075, y: -0.155, size: 0.52, turn: -9 },
  { side: 1, x: 0.035, y: -0.245, size: 0.44, turn: 16 },
  { side: -1, x: -0.075, y: -0.215, size: 0.42, turn: 9 },
];
export const PALM_COUNT = LEAVES.length;

/** Palm leaves in the top corners, out of focus because they are close. */
export const createPalms = (canvases: HTMLCanvasElement[]) => {
  for (const canvas of canvases) {
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    paintLeaf(canvas.getContext("2d")!);
  }

  return {
    resize({ width: W, height: H, phone }: Viewport) {
      const full = phone ? W * 1.05 : Math.min(W * 0.62, H * 1.15);
      canvases.forEach((canvas, i) => {
        const width = full * LEAVES[i].size;
        canvas.style.width = `${width}px`;
        canvas.style.height = `${(width * HEIGHT) / WIDTH}px`;
      });
    },

    draw({ view, time, pointer, opening, introStep }: Frame) {
      const { width: W, height: H } = view;
      const away = 1 - opening * introStep(0, 0.75);
      LEAVES.forEach((leaf, i) => {
        const sway =
          Math.sin(time * 0.55 + leaf.turn) * 2.1 + Math.sin(time * 1.3 + leaf.x * 40) * 0.8;
        const x = (leaf.side > 0 ? W * (1 - leaf.x) : W * leaf.x) + pointer.x * W * 0.03;
        const y = H * leaf.y - away * H * 0.35 - pointer.y * 22;
        canvases[i].style.transform =
          `translate3d(${x}px, ${y}px, 0) scaleX(${-leaf.side}) rotate(${leaf.turn + sway}deg)`;
      });
    },
  };
};
