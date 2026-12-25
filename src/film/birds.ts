import { seeded } from "./math";
import type { Frame } from "./types";

const flock = Array.from({ length: 19 }, (_, i) => {
  const rank = Math.ceil(i / 2);
  return {
    x: (i % 2 ? -1 : 1) * rank * 21 * (0.8 + 0.5 * seeded(i, 8)),
    y: rank * 11 * (0.7 + 0.7 * seeded(i, 9)),
    size: 0.75 + 0.6 * seeded(i, 10),
    phase: seeded(i, 11) * 6.3,
    /** How far the pointer has pushed this bird. */
    dodge: { x: 0, y: 0 },
  };
});

/** A loose V of birds crossing in front of the sun. They part around the mouse. */
export const drawBirds = (
  c: CanvasRenderingContext2D,
  { view, time, pointer }: Frame,
  mouse: { x: number; y: number },
  alpha: number,
) => {
  const { width: W, height: H, phone, horizon } = view;
  const leadX = W * 1.12 - ((time * W * 0.021 + W * 0.42) % (W * 1.35));
  const leadY = horizon - H * (phone ? 0.17 : 0.235) + Math.sin(time * 0.23) * H * 0.02;
  const spread = phone ? 0.55 : 1;

  c.globalAlpha = alpha * 0.92;
  c.fillStyle = "#43152b";
  c.beginPath();
  for (const bird of flock) {
    const x =
      leadX +
      Math.abs(bird.x) * spread * 1.35 +
      Math.sin(time * 0.7 + bird.phase) * 6 -
      pointer.x * 30;
    const y = leadY + bird.x * 0.42 * spread + bird.y * 0.3 + Math.cos(time * 0.9 + bird.phase) * 5;
    const awayX = x - mouse.x;
    const awayY = y - mouse.y;
    const push = Math.max(0, 1 - Math.hypot(awayX, awayY) / 150);
    bird.dodge.x += (awayX * push * 1.1 - bird.dodge.x) * 0.07;
    bird.dodge.y += (awayY * push * 1.1 - bird.dodge.y) * 0.07;

    const s = (phone ? 5.4 : 8.6) * bird.size;
    const gliding = Math.sin(time * 0.5 + bird.phase) > 0.55;
    const flap = gliding ? 0.25 : Math.sin(time * 8.5 + bird.phase * 3);
    const u = x + bird.dodge.x;
    const v = y + bird.dodge.y;
    const tip = v - flap * s * 0.75 - s * 0.05;
    const top = v - s * 0.62 - flap * s * 0.25;
    const under = v - s * 0.18 - flap * s * 0.12;
    c.moveTo(u - s * 1.5, tip);
    c.quadraticCurveTo(u - s * 0.7, top, u, v);
    c.quadraticCurveTo(u + s * 0.7, top, u + s * 1.5, tip);
    c.quadraticCurveTo(u + s * 0.6, under, u, v + s * 0.32);
    c.quadraticCurveTo(u - s * 0.6, under, u - s * 1.5, tip);
  }
  c.fill();
};
