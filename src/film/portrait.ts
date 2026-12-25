import { transform } from "motion";

import { createTexture, getWebGL, Shader } from "./gl";
import { clamp } from "./math";
import { PORTRAIT_SHADER } from "./shaders/portrait";
import type { Sun } from "./sky";
import type { Box, Frame, Viewport } from "./types";

/** Shape of public/scene/portrait.webp, and where the middle of the head is across it. */
const PORTRAIT_ASPECT = 1299 / 1960;
const HEAD_CENTER = 0.48;
/** Half the width of the head, as a fraction of the photo's width. */
export const HEAD_HALF = 0.172;

// Where he stands (across the stage), how far away, and how far he has sunk out of view.
const xWide = transform(
  [0, 0.045, 0.15, 0.28, 0.4, 0.54, 0.89, 0.95],
  [0.572, 0.572, 0.76, 0.78, 0.76, 0.76, 0.74, 0.72],
);
const xPhone = transform(
  [0, 0.12, 0.3, 0.5, 0.56, 0.88, 0.95],
  [0.52, 0.6, 0.6, 0.84, 0.84, 0.6, 0.55],
);
const scaleAt = transform(
  [0, 0.13, 0.28, 0.4, 0.54, 0.87, 0.95],
  [1, 0.97, 0.95, 0.74, 0.72, 0.96, 0.97],
);
const sunkWide = transform(
  [0, 0.36, 0.44, 0.525, 0.565, 0.905, 0.96],
  [0, 0, 0.22, 0.24, 1.2, 1.2, 0],
);
const sunkPhone = transform(
  [0, 0.05, 0.13, 0.26, 0.36, 0.44, 0.525, 0.565, 0.905, 0.96],
  [0, 0, 0.16, 0.16, 0.1, 0.22, 0.24, 1.2, 1.2, 0.1],
);

export const portraitSize = (view: Viewport) => {
  const height = view.phone
    ? Math.min(view.height * 0.62, view.width * 1.5)
    : Math.min(view.height * 0.9, view.width * 0.66);
  return { width: height * PORTRAIT_ASPECT, height };
};

export interface Pose {
  box: Box;
  /** 0 when standing in place, above 1 when out of view. */
  sunk: number;
}

/** Joo Ming, cut out of his photo and relit by whatever is in the sky. */
export const createPortrait = (
  canvas: HTMLCanvasElement,
  photo: HTMLImageElement,
  depth: HTMLImageElement,
  shape: HTMLImageElement,
) => {
  const gl = getWebGL(canvas);
  const shader = gl && new Shader(gl, PORTRAIT_SHADER);
  const flat = gl ? null : canvas.getContext("2d");
  const textures: (WebGLTexture | null)[] = [];
  let size = { width: 0, height: 0 };

  if (gl && shader) {
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    [photo, depth, shape].forEach((image, unit) => {
      textures.push(createTexture(gl, unit));
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    });
    shader.setTexture("I", 0);
    shader.setTexture("D", 1);
    shader.setTexture("P", 2);
  }

  return {
    resize(view: Viewport) {
      size = portraitSize(view);
      const ratio = Math.min(view.pixelRatio, 2.5);
      canvas.style.width = `${size.width}px`;
      canvas.style.height = `${size.height}px`;
      canvas.width = size.width * ratio;
      canvas.height = size.height * ratio;
      gl?.viewport(0, 0, canvas.width, canvas.height);
      flat?.drawImage(photo, 0, 0, canvas.width, canvas.height);
    },

    draw({ view, film, pointer, colors, night, introStep }: Frame, sun: Sun): Pose {
      const scale = scaleAt(film);
      const center = (view.phone ? xPhone : xWide)(film);
      let sunk = (view.phone ? sunkPhone : sunkWide)(film);
      if (view.phone && view.height < 720) sunk += 0.09 * clamp((film - 0.905) / 0.05);

      const width = size.width * scale;
      const height = size.height * scale;
      const x = center * view.width - width * HEAD_CENTER - pointer.x * view.width * 0.018;
      const y =
        view.height -
        height * (view.phone ? 1 : 0.985) +
        sunk * view.height -
        pointer.y * 8 +
        (1 - introStep(0.3, 0.95)) * view.height * 0.16;

      canvas.style.opacity = String(introStep(0.3, 0.72));
      canvas.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;

      if (shader && sunk < 1.1) {
        shader.set("m", [pointer.x * -1.6, pointer.y * 1.2]);
        shader.set("s", [sun.x - (center - 0.5) * view.aspect, sun.y + 0.02]);
        shader.set("am", colors.ambient);
        shader.set("sc", colors.light);
        shader.set("lamp", clamp((film - 0.5) * 12) * clamp((0.9 - film) * 20));
        shader.set("on", (1 - night * 0.55) * clamp(sun.y * 9 + 1.1));
        shader.draw();
      }
      return { box: { x, y, width, height }, sunk };
    },

    dispose() {
      shader?.dispose();
      textures.forEach((texture) => gl?.deleteTexture(texture));
    },
  };
};
