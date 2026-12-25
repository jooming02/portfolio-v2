import { createTexture, getWebGL, Shader, sprite } from "./gl";
import { RAYS_SHADER } from "./shaders/rays";
import type { Box, Frame, Viewport } from "./types";

/** Light shafts that stream between the letters and around his head. */
export const createRays = (canvas: HTMLCanvasElement, photo: HTMLImageElement) => {
  const gl = getWebGL(canvas);
  if (!gl) return null;

  const shader = new Shader(gl, RAYS_SHADER);
  const texture = createTexture(gl);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  shader.setTexture("M", 0);

  // A small black and white picture of everything that blocks the light.
  const mask = document.createElement("canvas");
  const c = mask.getContext("2d", { willReadFrequently: true })!;
  const silhouette = sprite(130, 196, (s) => {
    s.drawImage(photo, 0, 0, 130, 196);
    s.globalCompositeOperation = "source-in";
    s.fillStyle = "#fff";
    s.fillRect(0, 0, 130, 196);
  });
  let scale = 1;

  return {
    resize({ width, height, phone }: Viewport, light: boolean) {
      scale = (phone ? 0.55 : Math.min(0.42, 560 / width)) * (light ? 0.6 : 1);
      canvas.width = mask.width = Math.floor(width * scale);
      canvas.height = mask.height = Math.floor(height * scale);
      gl.viewport(0, 0, canvas.width, canvas.height);
    },

    draw(
      { view, time, opening, intro, colors }: Frame,
      sun: { x: number; y: number },
      person: Box,
      paintBlockers: (context: CanvasRenderingContext2D) => void,
    ) {
      const { width: W, height: H, horizon, phone } = view;
      c.setTransform(scale, 0, 0, scale, 0, 0);
      c.fillStyle = "#000";
      c.fillRect(0, 0, W, H);
      c.fillStyle = "#fff";
      c.save();
      c.beginPath();
      c.rect(0, 0, W, horizon);
      c.clip();
      paintBlockers(c);
      c.restore();
      c.drawImage(silhouette, person.x, person.y, person.width, person.height);
      c.fillRect(0, horizon, W, H);

      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mask);

      // A burst of light partway through the opening animation.
      const burst = intro < 1 ? Math.sin(Math.min(1, intro * 1.15) * Math.PI) : 0;
      const strength = (phone ? 0.5 : 0.92) * (1 + (phone ? 0.9 : 1.3) * burst);
      shader.set("S", [sun.x / W, 1 - sun.y / H]);
      shader.set("A", view.aspect);
      shader.set("t", time % 600);
      shader.set("k", opening * strength * Math.min(1, intro * 3));
      shader.set("sc", colors.light);
      shader.draw();
    },

    dispose() {
      shader.dispose();
      gl.deleteTexture(texture);
    },
  };
};
