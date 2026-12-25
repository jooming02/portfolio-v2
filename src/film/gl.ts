import type { Vec3 } from "./math";

const VERTEX = `
attribute vec2 a;
varying vec2 v;
void main() {
  v = a * .5 + .5;
  gl_Position = vec4(a, 0., 1.);
}`;

export const getWebGL = (canvas: HTMLCanvasElement) =>
  canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false });

/** A fragment shader that fills the whole canvas. */
export class Shader {
  private readonly program: WebGLProgram;
  private readonly buffer: WebGLBuffer;
  private readonly locations = new Map<string, WebGLUniformLocation | null>();

  constructor(
    private readonly gl: WebGLRenderingContext,
    fragment: string,
  ) {
    this.program = gl.createProgram();
    gl.bindAttribLocation(this.program, 0, "a");
    for (const [type, source] of [
      [gl.VERTEX_SHADER, VERTEX],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) {
        console.error(gl.getShaderInfoLog(shader));
      }
      gl.attachShader(this.program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(this.program);
    this.buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    this.use();
  }

  use() {
    const { gl } = this;
    gl.useProgram(this.program);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  }

  private location(name: string) {
    if (!this.locations.has(name)) {
      this.locations.set(name, this.gl.getUniformLocation(this.program, name));
    }
    return this.locations.get(name) ?? null;
  }

  set(name: string, value: number | [number, number] | Vec3) {
    const at = this.location(name);
    if (typeof value === "number") this.gl.uniform1f(at, value);
    else if (value.length === 2) this.gl.uniform2f(at, value[0], value[1]);
    else this.gl.uniform3f(at, value[0], value[1], value[2]);
  }

  setTexture(name: string, unit: number) {
    this.gl.uniform1i(this.location(name), unit);
  }

  draw() {
    this.gl.drawArrays(this.gl.TRIANGLES, 0, 3);
  }

  dispose() {
    this.gl.deleteProgram(this.program);
    this.gl.deleteBuffer(this.buffer);
  }
}

/** An empty texture with smooth scaling and no repeat, bound to the given unit. */
export const createTexture = (gl: WebGLRenderingContext, unit = 0) => {
  const texture = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  return texture;
};

export const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Could not load ${src}`));
    image.src = src;
  });

/** A small off-screen drawing. */
export const sprite = (
  width: number,
  height: number,
  draw: (context: CanvasRenderingContext2D) => void,
) => {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d")!);
  return canvas;
};
