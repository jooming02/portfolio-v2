import type { CareerId } from "@/content/career";
import { getWebGL, Shader } from "./gl";
import { hexColor, type Vec3 } from "./math";
import { AURORA_SHADER } from "./shaders/aurora";

interface StopSky {
  /** Lower edge of the lights, their body and their top. */
  lights: [string, string, string];
  zenith: string;
  horizon: string;
  aurora: number;
  dawn: number;
}

export const stopSkies: Record<CareerId, StopSky> = {
  apu: {
    lights: ["#ffd27c", "#b765ff", "#5b2fd6"],
    zenith: "#0a0928",
    horizon: "#2f1c5c",
    aurora: 1,
    dawn: 0,
  },
  sunway: {
    lights: ["#ffa057", "#ff3d6b", "#8d2071"],
    zenith: "#12081f",
    horizon: "#43142f",
    aurora: 1,
    dawn: 0,
  },
  bank: {
    lights: ["#b4ffb0", "#1fcfa4", "#2166b8"],
    zenith: "#04112a",
    horizon: "#0c3b46",
    aurora: 1,
    dawn: 0,
  },
  tencent: {
    lights: ["#86f6ff", "#3c7dff", "#7d3dff"],
    zenith: "#060a28",
    horizon: "#13296c",
    aurora: 1,
    dawn: 0,
  },
  komax: {
    lights: ["#ffc98a", "#ff8f7a", "#6d6bd0"],
    zenith: "#121c4c",
    horizon: "#c9695c",
    aurora: 0.22,
    dawn: 1,
  },
};

const COLOR_UNIFORMS = ["c1", "c2", "c3", "zen", "hor"];
/** Five colours followed by the aurora and dawn amounts, in one list so they can blend together. */
const flatten = ({ lights, zenith, horizon, aurora, dawn }: StopSky) => [
  ...[...lights, zenith, horizon].flatMap(hexColor),
  aurora,
  dawn,
];

export interface CareerSkyState {
  stop: CareerId;
  index: number;
  /** Which side the words are on, so the lights stay dimmer behind them. */
  words: "left" | "right" | "below";
  pointer: { x: number; y: number };
  calm: boolean;
}

/** The moving sky behind an opened career stop, with stars that streak past between stops. */
export const createCareerSky = (auroraCanvas: HTMLCanvasElement, starCanvas: HTMLCanvasElement) => {
  const gl = getWebGL(auroraCanvas);
  const shader = gl && new Shader(gl, AURORA_SHADER);
  const c = starCanvas.getContext("2d")!;
  let width = 0;
  let height = 0;
  let phone = false;
  let resolution = 1;
  let stars: { x: number; y: number; z: number }[] = [];
  let blend: number[] | null = null;
  let warp = 0;
  let time = 0;
  let last = 0;
  let pace = 16;

  const applySize = () => {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    starCanvas.width = width * ratio;
    starCanvas.height = height * ratio;
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    auroraCanvas.width = width * resolution;
    auroraCanvas.height = height * resolution;
    gl?.viewport(0, 0, auroraCanvas.width, auroraCanvas.height);
  };

  return {
    resize(view: { width: number; height: number; phone: boolean }) {
      ({ width, height, phone } = view);
      resolution = Math.min(
        window.devicePixelRatio || 1,
        1.5,
        Math.sqrt(1.15e6 / (width * height)),
      );
      stars = Array.from({ length: phone ? 110 : 210 }, () => ({
        x: Math.random() * 2 - 1,
        y: Math.random() * 2 - 1,
        z: Math.random() * 0.95 + 0.05,
      }));
      applySize();
    },

    /** Makes the stars rush past, as if flying to the next stop. */
    fly() {
      warp = 1;
    },

    draw(now: number, { stop, index, words, pointer, calm }: CareerSkyState) {
      const step = Math.min(now - (last || now), 60);
      if (last) pace = pace * 0.95 + (now - last) * 0.05;
      last = now;
      if (pace > 38 && resolution > 0.62) {
        resolution *= 0.8;
        pace = 16;
        applySize();
      }
      if (!calm) time += step / 1000;
      warp = calm ? 0 : warp * Math.exp(-step / 330);

      const target = flatten(stopSkies[stop]);
      const speed = calm ? 1 : 1 - Math.exp(-step / 260);
      blend = (blend ?? target).map((value, i) => value + (target[i] - value) * speed);

      const horizon = phone ? 0.13 : 0.22;
      if (shader) {
        shader.set("R", [auroraCanvas.width, auroraCanvas.height]);
        shader.set("m", [pointer.x, pointer.y]);
        shader.set("t", 30 + time);
        shader.set("sd", index * 0.37);
        shader.set("HZ", horizon);
        shader.set("side", { below: 0, right: 1, left: -1 }[words]);
        COLOR_UNIFORMS.forEach((name, i) =>
          shader.set(name, blend!.slice(i * 3, i * 3 + 3) as Vec3),
        );
        shader.set("aur", blend[15]);
        shader.set("dawn", blend[16]);
        shader.draw();
      }

      c.clearRect(0, 0, width, height);
      c.save();
      c.beginPath();
      c.rect(0, 0, width, height * (1 - horizon) - 2);
      c.clip();
      c.lineCap = "round";
      c.strokeStyle = "#fff6e2";
      const centerX = width * 0.5 - pointer.x * 40;
      const centerY = height * 0.42 - pointer.y * 30;
      const travel = ((0.012 + warp * 1.5) * step) / 1000;
      for (const star of stars) {
        const before = star.z;
        star.z -= travel;
        if (star.z < 0.05) {
          star.z = 1;
          star.x = Math.random() * 2 - 1;
          star.y = Math.random() * 2 - 1;
          continue;
        }
        const x = centerX + (star.x / star.z) * width * 0.42;
        const y = centerY + (star.y / star.z) * height * 0.42;
        if (x < -50 || x > width + 50 || y < -50 || y > height + 50) {
          if (star.z < 0.7) star.z = 1;
          continue;
        }
        const tail = before + warp * 0.09;
        c.globalAlpha =
          Math.min(1, (1.05 - star.z) * 1.15) * (0.7 + 0.3 * Math.sin(time * 2 + star.x * 40));
        c.lineWidth = Math.min(2.6, 0.9 + (1 - star.z) * 1.3);
        c.beginPath();
        c.moveTo(
          centerX + (star.x / tail) * width * 0.42,
          centerY + (star.y / tail) * height * 0.42,
        );
        c.lineTo(x + 0.01, y);
        c.stroke();
      }
      c.restore();
    },

    /** Call when the view opens, so the first frame does not jump. */
    start() {
      last = 0;
      pace = 16;
      blend = null;
    },

    dispose() {
      shader?.dispose();
    },
  };
};

export type CareerSky = ReturnType<typeof createCareerSky>;
