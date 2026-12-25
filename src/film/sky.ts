import { createTexture, getWebGL, Shader } from "./gl";
import { CLOUD_SHADER } from "./shaders/cloud";
import { SKY_SHADER } from "./shaders/sky";
import { HORIZON, type Frame, type Viewport } from "./types";

export interface Sun {
  /** Distance from the middle of the stage and from the horizon, in stage heights. */
  x: number;
  y: number;
  /** 0 while hidden, 1 when fully visible. */
  visible: number;
}

/** Sky and sea. Clouds are drawn small and enlarged; everything with an edge is drawn sharp. */
export const createSky = (canvas: HTMLCanvasElement) => {
  const gl = getWebGL(canvas);
  if (!gl) return null;

  const clouds = new Shader(gl, CLOUD_SHADER);
  const sky = new Shader(gl, SKY_SHADER);
  const cloudTexture = createTexture(gl);
  const cloudBuffer = gl.createFramebuffer();
  sky.setTexture("K", 0);
  let cloudWidth = 0;
  let cloudHeight = 0;

  return {
    resize(view: Viewport, resolution: number) {
      canvas.width = view.width * resolution;
      canvas.height = view.height * resolution;
      const scale = Math.min(1, 900 / view.width);
      cloudWidth = Math.floor(view.width * scale);
      cloudHeight = Math.floor(view.height * (1 - HORIZON) * scale);
      gl.bindTexture(gl.TEXTURE_2D, cloudTexture);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        cloudWidth,
        cloudHeight,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        null,
      );
      gl.bindFramebuffer(gl.FRAMEBUFFER, cloudBuffer);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, cloudTexture, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    },

    draw({ view, time, opening, introStep, night, colors }: Frame, sun: Sun) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, cloudBuffer);
      gl.viewport(0, 0, cloudWidth, cloudHeight);
      clouds.use();
      clouds.set("L", [sun.x, sun.y]);
      clouds.set("t", time);
      clouds.set("A", view.aspect);
      clouds.draw();

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      sky.use();
      sky.set("R", [canvas.width, canvas.height]);
      sky.set("L", [sun.x, sun.y]);
      sky.set("t", time);
      sky.set("he", opening);
      sky.set("xp", 0.3 + 0.7 * introStep(0, 0.75));
      sky.set("star", night);
      sky.set("vis", sun.visible);
      sky.set("zen", colors.zenith);
      sky.set("mid", colors.middle);
      sky.set("hor", colors.horizon);
      sky.set("sc", colors.light);
      sky.set("cl", colors.cloud);
      sky.draw();
    },

    dispose() {
      clouds.dispose();
      sky.dispose();
      gl.deleteTexture(cloudTexture);
      gl.deleteFramebuffer(cloudBuffer);
    },
  };
};
