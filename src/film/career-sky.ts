import type { CareerId } from "@/content/career";
import { getWebGL, Shader } from "./gl";
import { Glide, TRAVEL_SPEED } from "./glide";
import { hexColor, lerp, type Vec3 } from "./math";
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
/** Everything that differs between two skies, in one list so they can blend together. */
const flatten = ({ lights, zenith, horizon, aurora, dawn }: StopSky) => [
  ...[...lights, zenith, horizon].flatMap(hexColor),
  aurora,
  dawn,
];

/** How far apart two neighbouring stops are along the coast. */
const STEP_ALONG_COAST = 0.37;

export interface CareerSkyStop {
  id: CareerId;
  index: number;
  /** Which side the words are on, so the lights stay dimmer behind them. */
  words: "left" | "right";
}

interface SkyState {
  /** Where along the row of stops the view is. */
  place: number;
  side: number;
  colors: number[];
}

const stateOf = ({ id, index, words }: CareerSkyStop): SkyState => ({
  place: index,
  side: words === "right" ? 1 : -1,
  colors: flatten(stopSkies[id]),
});

/** The moving sky behind an opened career stop. It slides along the coast between stops. */
export const createCareerSky = (auroraCanvas: HTMLCanvasElement, starCanvas: HTMLCanvasElement) => {
  const gl = getWebGL(auroraCanvas);
  const shader = gl && new Shader(gl, AURORA_SHADER);
  const c = starCanvas.getContext("2d")!;
  const journey = new Glide(1, TRAVEL_SPEED);
  let from: SkyState | null = null;
  let to: SkyState | null = null;
  let direction = 1;
  let width = 0;
  let height = 0;
  let phone = false;
  let resolution = 1;
  let stars: { x: number; y: number; z: number }[] = [];
  let time = 0;
  // How long frames take, and what they took before the last cut in resolution.
  let pace = 16;
  let paceBefore = 0;
  let framesSinceCut = 0;

  const now = (): SkyState => {
    const k = journey.value;
    return {
      place: lerp(from!.place, to!.place, k),
      side: lerp(from!.side, to!.side, k),
      colors: to!.colors.map((value, i) => lerp(from!.colors[i], value, k)),
    };
  };

  const applySize = () => {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    starCanvas.width = width * ratio;
    starCanvas.height = height * ratio;
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
  };
  const applyResolution = () => {
    auroraCanvas.width = width * resolution;
    auroraCanvas.height = height * resolution;
    gl?.viewport(0, 0, auroraCanvas.width, auroraCanvas.height);
  };

  /** Draws the sky with fewer pixels when that makes the movement smoother. */
  const keepPace = (elapsed: number) => {
    if (elapsed <= 0 || elapsed > 250) return;
    pace = pace * 0.94 + elapsed * 0.06;
    framesSinceCut++;
    // Phones in battery saver run at a steady 33ms, which is fine.
    if (framesSinceCut < 45 || pace < (phone ? 39 : 21) || resolution < 0.4) return;
    // Stop when the last cut did not help: the screen itself may simply be slow.
    if (paceBefore && pace > paceBefore * 0.92) return;
    paceBefore = pace;
    framesSinceCut = 0;
    resolution *= 0.8;
    applyResolution();
  };

  const drawStars = (
    horizon: number,
    warp: number,
    step: number,
    pointer: { x: number; y: number },
  ) => {
    c.clearRect(0, 0, width, height);
    c.save();
    c.beginPath();
    c.rect(0, 0, width, height * (1 - horizon) - 2);
    c.clip();
    c.lineCap = "round";
    c.strokeStyle = "#fff6e2";
    const centerX = width * 0.5 - pointer.x * 40;
    const centerY = height * 0.42 - pointer.y * 30;
    // Forward they come towards you, back they fall away.
    const travel = (0.012 + warp * 1.1) * step;
    for (const star of stars) {
      star.z -= travel;
      const x = centerX + (star.x / star.z) * width * 0.42;
      const y = centerY + (star.y / star.z) * height * 0.42;
      const outside = x < -80 || x > width + 80 || y < -80 || y > height + 80;
      if (star.z < 0.05 || (outside && warp >= 0)) {
        star.x = Math.random() * 2 - 1;
        star.y = Math.random() * 2 - 1;
        star.z = 0.75 + Math.random() * 0.3;
        continue;
      }
      if (star.z > 1.05) {
        star.x = Math.random() * 2 - 1;
        star.y = Math.random() * 2 - 1;
        star.z = 0.12 + Math.random() * 0.25;
        continue;
      }
      if (outside) continue;
      const tail = Math.max(0.04, star.z + warp * 0.075);
      c.globalAlpha =
        Math.min(1, (1.05 - star.z) * 1.6) * (0.7 + 0.3 * Math.sin(time * 2 + star.x * 40));
      c.lineWidth = Math.min(2.6, 0.9 + (1 - star.z) * 1.3);
      c.beginPath();
      c.moveTo(centerX + (star.x / tail) * width * 0.42, centerY + (star.y / tail) * height * 0.42);
      c.lineTo(x + 0.01, y);
      c.stroke();
    }
    c.restore();
  };

  return {
    resize(view: { width: number; height: number; phone: boolean }) {
      ({ width, height, phone } = view);
      resolution = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(1e6 / (width * height)));
      paceBefore = framesSinceCut = 0;
      stars = Array.from({ length: phone ? 110 : 210 }, () => ({
        x: Math.random() * 2 - 1,
        y: Math.random() * 2 - 1,
        z: Math.random() * 0.95 + 0.05,
      }));
      applySize();
      applyResolution();
    },

    /** Starts over one stop. */
    open(stop: CareerSkyStop) {
      from = to = stateOf(stop);
      direction = 1;
      journey.place(0, 1);
      pace = 16;
      paceBefore = framesSinceCut = 0;
    },

    /** Sets off towards another stop from wherever the view is now. */
    travel(stop: CareerSkyStop) {
      from = now();
      to = stateOf(stop);
      direction = to.place > from.place ? 1 : -1;
      journey.place(0, 1);
    },

    /** Returns where along the row of stops the view is, such as 1.5 between the second and third. */
    draw(elapsed: number, pointer: { x: number; y: number }, calm: boolean) {
      if (!to) return 0;
      keepPace(elapsed);
      const step = Math.min(elapsed, 60) / 1000;
      if (calm) journey.place(1);
      else {
        time += step;
        journey.step(step);
      }
      const { place, side, colors } = now();
      const horizon = phone ? 0.13 : 0.22;

      if (shader) {
        shader.set("R", [auroraCanvas.width, auroraCanvas.height]);
        shader.set("m", [pointer.x, pointer.y]);
        shader.set("t", 30 + time);
        shader.set("sd", place * STEP_ALONG_COAST);
        shader.set("HZ", horizon);
        shader.set("side", side);
        shader.set("low", phone ? 1 : 0);
        COLOR_UNIFORMS.forEach((name, i) =>
          shader.set(name, colors.slice(i * 3, i * 3 + 3) as Vec3),
        );
        // The lights flare up a little on the way.
        shader.set("aur", colors[15] + 0.35 * (journey.velocity / journey.topSpeed));
        shader.set("dawn", colors[16]);
        shader.draw();
      }
      drawStars(horizon, (direction * journey.velocity) / journey.topSpeed, step, pointer);
      return place;
    },

    dispose() {
      shader?.dispose();
    },
  };
};

export type CareerSky = ReturnType<typeof createCareerSky>;
