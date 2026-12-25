import { sprite } from "./gl";
import type { Frame, Viewport } from "./types";

const WIDTH = 420;
const HEIGHT = 520;

/** A small sailing boat with the sun behind its sails. */
const paintBoat = (c: CanvasRenderingContext2D) => {
  const sails = c.createLinearGradient(60, 0, 360, 0);
  sails.addColorStop(0, "#c8584a");
  sails.addColorStop(0.45, "#ffb56e");
  sails.addColorStop(1, "#ffe9b8");
  c.fillStyle = sails;
  // mainsail
  c.beginPath();
  c.moveTo(214, 22);
  c.bezierCurveTo(262, 150, 330, 300, 356, 404);
  c.quadraticCurveTo(280, 420, 214, 412);
  c.fill();
  // jib
  c.globalAlpha = 0.93;
  c.beginPath();
  c.moveTo(200, 58);
  c.bezierCurveTo(176, 190, 128, 320, 62, 408);
  c.quadraticCurveTo(130, 424, 200, 410);
  c.fill();
  c.globalAlpha = 1;
  // seams
  c.strokeStyle = "#7a2c3466";
  c.lineWidth = 2;
  for (const y of [130, 210, 290, 360]) {
    c.beginPath();
    c.moveTo(214, y);
    c.quadraticCurveTo(250, y + 10, 214 + (y - 22) * 0.4, y - 4);
    c.stroke();
  }
  // mast and stays
  c.strokeStyle = "#3b1428";
  c.lineWidth = 6;
  c.beginPath();
  c.moveTo(207, 10);
  c.lineTo(207, 440);
  c.stroke();
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(207, 12);
  c.lineTo(40, 436);
  c.moveTo(207, 12);
  c.lineTo(384, 436);
  c.stroke();
  // hull, with light along its edge
  c.fillStyle = "#3b1428";
  c.beginPath();
  c.moveTo(18, 430);
  c.quadraticCurveTo(210, 452, 404, 426);
  c.quadraticCurveTo(376, 506, 320, 512);
  c.lineTo(104, 512);
  c.quadraticCurveTo(50, 500, 18, 430);
  c.fill();
  c.strokeStyle = "#ffc27a";
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(18, 431);
  c.quadraticCurveTo(210, 453, 404, 427);
  c.stroke();
  // someone at the helm
  c.beginPath();
  c.arc(262, 404, 11, 0, 7);
  c.fill();
  c.fillRect(250, 414, 24, 26);
};

/** Place across the stage, height in stage heights, and which way it drifts. */
const fleet = (phone: boolean) =>
  phone
    ? [
        { at: 0.15, size: 0.1, drift: 1 },
        { at: 0.86, size: 0.062, drift: -1 },
      ]
    : [
        { at: 0.125, size: 0.185, drift: 1 },
        { at: 0.335, size: 0.06, drift: -1 },
        { at: 0.915, size: 0.095, drift: -1 },
      ];

export interface Boat {
  x: number;
  width: number;
  height: number;
}

export const createBoats = () => {
  const picture = sprite(WIDTH, HEIGHT, paintBoat);

  return {
    place({ view, time, pointer, introStep }: Frame): Boat[] {
      const { width: W, height: H } = view;
      return fleet(view.phone).map(({ at, size, drift }) => {
        const height = H * size * (0.9 + 0.1 * introStep(0, 0.75));
        return {
          x:
            at * W +
            drift * ((time * W * 0.0016) % (W * 0.05)) -
            pointer.x * W * (0.012 + size * 0.12),
          width: (height * WIDTH) / HEIGHT,
          height,
        };
      });
    },

    /** Each boat rocks above its own reflection, which the waves break into strips. */
    draw(c: CanvasRenderingContext2D, boats: Boat[], time: number, horizon: number, alpha: number) {
      boats.forEach(({ x, width, height }, i) => {
        const waterline = horizon + height * 0.035;
        c.globalAlpha = alpha;
        c.save();
        c.translate(x, waterline);
        c.rotate(Math.sin(time * 0.9 + i * 2) * 0.018);
        c.drawImage(picture, -width / 2, -height, width, height);
        c.restore();

        const strips = 13;
        const step = (height * 0.6) / strips;
        for (let j = 0; j < strips; j++) {
          c.globalAlpha = alpha * 0.42 * (1 - j / 13.5);
          c.drawImage(
            picture,
            0,
            HEIGHT * (1 - (j + 1) / strips),
            WIDTH,
            HEIGHT / strips,
            x - width / 2 + Math.sin(time * 2.2 + j * 1.1 + i) * width * (0.012 + j * 0.006),
            waterline + j * step,
            width,
            step * 0.8,
          );
        }
      });
    },

    /** The boats alone, for the light-shaft mask. */
    paintShadow(c: CanvasRenderingContext2D, boats: Boat[], view: Viewport) {
      for (const { x, width, height } of boats) {
        c.drawImage(picture, x - width / 2, view.horizon - height, width, height);
      }
    },
  };
};
