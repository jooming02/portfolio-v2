import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  CanvasTexture,
  Color,
  CustomBlending,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  HalfFloatType,
  LinearMipmapLinearFilter,
  Mesh,
  MeshStandardMaterial,
  OneFactor,
  OneMinusSrcAlphaFactor,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  PointLight,
  Scene,
  ShaderMaterial,
  Shape,
  ShapeGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  Texture,
  Vector2,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

import { loadImage, sprite } from "./gl";
import { clamp, keyframes, lerp } from "./math";
import { REFLECTION_SHADER, SCREEN_SHADER, SCREEN_VERTEX } from "./shaders/devices";
import type { Sun } from "./sky";
import type { Frame } from "./types";

const LAPTOP_WIDTH = 3.3;
const LAPTOP_DEPTH = 2.26;
const PHONE_HEIGHT = 2.5;
const PHONE_WIDTH = PHONE_HEIGHT * 0.478;

const screenMaterial = (first: Texture, second: Texture, size: Vector2, corner: number) =>
  new ShaderMaterial({
    uniforms: {
      a: { value: first },
      b: { value: second },
      m: { value: 0 },
      on: { value: 1 },
      sz: { value: size },
      r: { value: corner },
    },
    vertexShader: SCREEN_VERTEX,
    fragmentShader: SCREEN_SHADER,
  });

/** Keys, trackpad and the metal around them. */
const paintKeyboard = (c: CanvasRenderingContext2D) => {
  const left = 128;
  const top = 70;
  const width = 1064;
  c.fillStyle = "#aab0bb";
  c.fillRect(0, 0, 1320, 904);
  c.beginPath();
  c.roundRect(left - 10, top - 10, width + 20, 470, 16);
  c.fillStyle = "#8f95a1";
  c.fill();

  c.fillStyle = "#14161b";
  [14, 14, 14, 13, 12, 8].forEach((count, row) => {
    const keyHeight = row ? 70 : 46;
    const y = top + (row ? 54 + (row - 1) * 79 : 0);
    const sizes =
      row === 5
        ? [1, 1, 1, 1.3, 5.4, 1.3, 1, 1]
        : Array.from({ length: count }, (_, i) => {
            if (row > 1 && i === 0) return 1 + 0.25 * (row - 1);
            if (row > 1 && i === count - 1) return 1 + 0.3 * (row - 1);
            return 1;
          });
    const unit = (width - (count - 1) * 9) / sizes.reduce((a, b) => a + b, 0);
    let x = left;
    for (const size of sizes) {
      c.beginPath();
      c.roundRect(x, y, size * unit, keyHeight, 9);
      c.fill();
      x += size * unit + 9;
    }
  });

  c.beginPath();
  c.roundRect(430, 580, 460, 290, 18);
  c.fillStyle = "#9da3af";
  c.fill();
  c.strokeStyle = "#868d9a";
  c.lineWidth = 2;
  c.stroke();
};

const roundedRectangle = (width: number, height: number, r: number) => {
  const x = width / 2;
  const y = height / 2;
  const shape = new Shape();
  shape.moveTo(-x + r, -y);
  shape.lineTo(x - r, -y);
  shape.absarc(x - r, -y + r, r, -Math.PI / 2, 0);
  shape.lineTo(x, y - r);
  shape.absarc(x - r, y - r, r, 0, Math.PI / 2);
  shape.lineTo(-x + r, y);
  shape.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI);
  shape.lineTo(-x, -y + r);
  shape.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
  return shape;
};

/**
 * The laptop and phone: real 3D, lit by the moon and by their own screens, mirrored in moving
 * water. The first two projects run on the laptop and the last two on the phone.
 */
export const createDevices = async (
  canvas: HTMLCanvasElement,
  link: HTMLAnchorElement,
  projects: { url: string; screen: string }[],
) => {
  const images = await Promise.all(projects.map((project) => loadImage(project.screen)));

  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.autoClear = false;
  renderer.setClearColor(0, 0);

  const scene = new Scene();
  const camera = new PerspectiveCamera(28, 1, 0.1, 120);
  camera.position.set(0, 0, 7.6);
  const environment = new PMREMGenerator(renderer);
  scene.environment = environment.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.21;
  environment.dispose();

  const moonlight = new DirectionalLight(0xb9cdff, 1.25);
  const fillLight = new DirectionalLight(0x6f8fd6, 0.32);
  fillLight.position.set(-3, 2.5, 5);
  const world = new Group();
  scene.add(moonlight, fillLight, world);

  const metal = new MeshStandardMaterial({ color: 0xaeb4c0, metalness: 0.92, roughness: 0.33 });
  const glass = new MeshStandardMaterial({ color: 0x090a0d, metalness: 0.3, roughness: 0.36 });
  const edge = new MeshStandardMaterial({ color: 0x767d8a, metalness: 0.95, roughness: 0.26 });

  const screens = images.map((image) => {
    const texture = new Texture(image);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 8;
    texture.minFilter = LinearMipmapLinearFilter;
    texture.needsUpdate = true;
    renderer.initTexture(texture);
    return texture;
  });

  // ---- laptop
  const laptop = new Group();
  const lid = new Group();
  const body = new Mesh(new RoundedBoxGeometry(LAPTOP_WIDTH, 0.105, LAPTOP_DEPTH, 5, 0.05), metal);
  body.position.y = 0.052;
  const keyboardTexture = new CanvasTexture(sprite(1320, 904, paintKeyboard));
  keyboardTexture.colorSpace = SRGBColorSpace;
  keyboardTexture.anisotropy = 8;
  const keyboard = new Mesh(
    new PlaneGeometry(LAPTOP_WIDTH * 0.975, LAPTOP_DEPTH * 0.965),
    new MeshStandardMaterial({ map: keyboardTexture, metalness: 0.45, roughness: 0.62 }),
  );
  keyboard.rotation.x = -Math.PI / 2;
  keyboard.position.y = 0.1055;
  const lidShell = new Mesh(
    new RoundedBoxGeometry(LAPTOP_WIDTH, LAPTOP_DEPTH * 0.965, 0.06, 5, 0.029),
    metal,
  );
  lidShell.position.y = LAPTOP_DEPTH * 0.4825;
  const bezel = new Mesh(new PlaneGeometry(LAPTOP_WIDTH * 0.985, LAPTOP_DEPTH * 0.94), glass);
  bezel.position.set(0, LAPTOP_DEPTH * 0.4825, 0.0306);
  const laptopMaterial = screenMaterial(screens[0], screens[1], new Vector2(1.6, 1), 0.02);
  const laptopScreen = new Mesh(
    new PlaneGeometry(LAPTOP_WIDTH * 0.945, (LAPTOP_WIDTH * 0.945) / 1.6),
    laptopMaterial,
  );
  laptopScreen.position.set(0, LAPTOP_DEPTH * 0.4925, 0.0318);
  lid.add(lidShell, bezel, laptopScreen);
  lid.position.set(0, 0.085, -LAPTOP_DEPTH / 2 + 0.03);
  const screenLight = new PointLight(0xffffff, 0, 5, 1.6);
  screenLight.position.set(0, 0.85, -0.25);
  laptop.add(body, keyboard, lid, screenLight);

  // ---- phone
  const phone = new Group();
  const shell = new Mesh(
    new ExtrudeGeometry(roundedRectangle(PHONE_WIDTH - 0.05, PHONE_HEIGHT - 0.05, 0.135), {
      depth: 0.07,
      bevelThickness: 0.03,
      bevelSize: 0.025,
      bevelSegments: 6,
      curveSegments: 16,
    }).translate(0, 0, -0.035),
    edge,
  );
  const front = new Mesh(
    new ShapeGeometry(roundedRectangle(PHONE_WIDTH * 0.985, PHONE_HEIGHT * 0.99, 0.15), 16),
    glass,
  );
  front.position.z = 0.0655;
  const phoneMaterial = screenMaterial(screens[2], screens[3], new Vector2(0.4615, 1), 0.052);
  const phoneScreen = new Mesh(
    new PlaneGeometry(PHONE_WIDTH * 0.935, (PHONE_WIDTH * 0.935) / 0.4615),
    phoneMaterial,
  );
  phoneScreen.position.z = 0.0668;
  phone.add(shell, front, phoneScreen);

  // ---- a soft halo of screen light in the night air
  const haloTexture = new CanvasTexture(
    sprite(256, 256, (c) => {
      const light = c.createRadialGradient(128, 128, 0, 128, 128, 128);
      light.addColorStop(0, "rgba(255, 255, 255, 0.5)");
      light.addColorStop(0.35, "rgba(255, 255, 255, 0.17)");
      light.addColorStop(1, "rgba(255, 255, 255, 0)");
      c.fillStyle = light;
      c.fillRect(0, 0, 256, 256);
    }),
  );
  const halo = new Sprite(
    new SpriteMaterial({
      map: haloTexture,
      blending: AdditiveBlending,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  world.add(laptop, phone, halo);

  // ---- the mirrored view, broken up by ripples
  const mirror = new WebGLRenderTarget(4, 4, { samples: 0, type: HalfFloatType });
  const waterMaterial = new ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    premultipliedAlpha: true,
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
    uniforms: {
      m: { value: mirror.texture },
      t: { value: 0 },
      k: { value: 1 },
      A: { value: 1 },
    },
    vertexShader:
      "varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0., 1.); }",
    fragmentShader: REFLECTION_SHADER,
  });
  const waterScene = new Scene();
  waterScene.add(new Mesh(new PlaneGeometry(2, 2), waterMaterial));
  const flatCamera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);

  /** The colour each project's screen throws on its surroundings. */
  const glows = [0xdfe9ff, 0xffcf8e, 0xffb0a0, 0x7fe6ee].map((hex) => new Color(hex));
  const glow = new Color();
  const corner = new Vector3();
  let ratio = 0;
  let sizeKey = "";
  let lastFrame = 0;
  let slowFrames = 0;

  const resize = ({ width, height, phone: small }: Frame["view"]) => {
    ratio ||= Math.min(window.devicePixelRatio || 1, small ? 2.2 : 1.6);
    const key = `${width}x${height}@${ratio}`;
    if (key === sizeKey) return;
    sizeKey = key;
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.setViewOffset(width, height, 0, -0.1 * height, width, height);
    camera.updateProjectionMatrix();
    mirror.setSize(Math.floor(width * ratio * 0.5), Math.floor(height * ratio * 0.5));
    waterMaterial.uniforms.A.value = width / height;
  };

  /** Keeps a real link on top of whichever screen is showing. */
  const placeLink = (progress: number, { width, height }: Frame["view"]) => {
    const within = progress - Math.floor(progress);
    const active = progress > 0 && progress < 4 && within > 0.18 && within < 0.86;
    link.style.visibility = active ? "visible" : "hidden";
    if (!active) return;
    const screen = progress < 2 ? laptopScreen : phoneScreen;
    screen.updateWorldMatrix(true, false);
    const { width: w, height: h } = screen.geometry.parameters;
    const xs: number[] = [];
    const ys: number[] = [];
    for (const [x, y] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      corner
        .set((x * w) / 2, (y * h) / 2, 0)
        .applyMatrix4(screen.matrixWorld)
        .project(camera);
      xs.push((corner.x * 0.5 + 0.5) * width);
      ys.push((0.5 - corner.y * 0.5) * height);
    }
    link.href = projects[Math.floor(progress)].url;
    link.style.left = `${Math.min(...xs)}px`;
    link.style.top = `${Math.min(...ys)}px`;
    link.style.width = `${Math.max(...xs) - Math.min(...xs)}px`;
    link.style.height = `${Math.max(...ys) - Math.min(...ys)}px`;
  };

  return {
    draw({ view, time, pointer, night }: Frame, sun: Sun, progress: number) {
      const visible = progress > -0.5 && progress < 4.4 && view.width > 0;
      canvas.style.visibility = visible ? "visible" : "hidden";
      if (!visible) {
        link.style.visibility = "hidden";
        lastFrame = 0;
        return;
      }

      const now = performance.now();
      if (lastFrame && now - lastFrame > 40) slowFrames++;
      else slowFrames = Math.max(0, slowFrames - 0.5);
      if (slowFrames > 40 && ratio > (view.phone ? 1.2 : 0.7)) {
        ratio *= 0.8;
        slowFrames = 0;
      }
      lastFrame = now;
      resize(view);

      const small = view.phone;
      const f = progress;
      const size = small
        ? Math.min(0.47, view.aspect * 0.96)
        : 0.81 * clamp(view.aspect / 1.55, 0.62, 1);
      const bob = Math.sin(time * 0.9) * 0.022;
      const sea = small ? -0.1 : -0.8;
      const lift = small ? 0.1 : 0.07;
      const side = small ? 0 : 0.9 * clamp(view.aspect / 1.6, 0.5, 1.12);

      // The laptop comes in from the horizon, opens, turns to the second project, then glides away.
      const arriving = keyframes(f, [-0.5, 0.12], [0, 1]);
      const leaving = keyframes(f, [1.86, 2.2], [0, 1]);
      laptop.visible = f < 2.3;
      laptop.scale.setScalar(size);
      laptop.position.set(
        lerp(lerp(-0.9, side, arriving), side + (small ? 2.6 : 4.6), leaving),
        sea + lift + bob + leaving * 0.05,
        lerp(-30, small ? 0 : -0.1, Math.pow(arriving, 0.55)) - leaving * 2.5,
      );
      laptop.rotation.set(
        0.12 + pointer.y * 0.07,
        keyframes(f, [-0.5, 0.15, 0.84, 1.16, 1.86, 2.2], [1.5, -0.34, -0.24, -0.5, -0.4, -1.15]) +
          pointer.x * 0.22,
        Math.sin(time * 0.7) * 0.006,
      );
      lid.rotation.x = -keyframes(f, [-0.45, 0.14], [-1.5, 0.34]);
      laptopMaterial.uniforms.m.value = clamp((f - 0.9) / 0.22);
      const laptopOn = keyframes(f, [-0.25, 0.1], [0, 1]);
      laptopMaterial.uniforms.on.value = laptopOn;

      // The phone rises out of the reflection, turns over to the second app, then sets off.
      const rising = keyframes(f, [1.92, 2.2], [0, 1]);
      const settingOff = keyframes(f, [3.9, 4.36], [0, 1]);
      const phoneSize = small ? size * 1.5 : size * 1.04;
      const phoneY = sea + lift + (PHONE_HEIGHT * phoneSize) / 2;
      phone.visible = f > 1.9;
      phone.scale.setScalar(phoneSize);
      phone.position.set(
        (small ? 0 : side * 1.24) + settingOff * (small ? 0 : 0.4),
        lerp(phoneY - PHONE_HEIGHT * phoneSize * 1.12, phoneY, rising) + bob,
        lerp(0, -24, settingOff * settingOff),
      );
      phone.rotation.set(
        0.03 + pointer.y * 0.08,
        keyframes(f, [1.92, 2.22, 2.84, 3, 3.16, 3.88], [-2.4, -0.4, -0.26, 0.95, -0.42, -0.28]) +
          pointer.x * 0.3,
        Math.sin(time * 0.8) * 0.008,
      );
      phoneMaterial.uniforms.m.value = f < 3 ? 0 : 1;
      const phoneOn = keyframes(f, [2.02, 2.22], [0.15, 1]);
      phoneMaterial.uniforms.on.value = phoneOn;

      // Light follows the screen in use.
      const current = clamp(Math.floor(f + 0.02), 0, 3);
      glow
        .copy(glows[current])
        .lerp(glows[Math.min(current + 1, 3)], clamp((f - current - 0.9) / 0.1));
      screenLight.color.copy(glow);
      screenLight.intensity = f < 2.2 ? 1.15 * laptopOn : 0;
      const onLaptop = f < 2.05;
      halo.material.color.copy(glow);
      halo.material.opacity =
        0.42 * (f < 2 ? laptopOn * (1 - leaving) : phoneOn * (1 - settingOff));
      halo.position.copy((onLaptop ? laptop : phone).position);
      if (onLaptop) halo.position.y += 1.05 * size;
      halo.position.z -= 2.6;
      halo.position.x *= 1.3;
      halo.scale.setScalar((onLaptop ? 8.4 : 7) * size);
      moonlight.position.set(((sun.x / view.aspect + 0.5) * 2 - 1) * 4, 2.6, -3.2);

      canvas.style.opacity = String(
        clamp((f + 0.5) / 0.2) * clamp((4.38 - f) / 0.25) * clamp(night * 1.4),
      );
      waterMaterial.uniforms.t.value = time;
      waterMaterial.uniforms.k.value = small ? 0.3 : 1;

      // First the upside-down view for the water, then the devices themselves.
      world.scale.y = -1;
      world.position.y = 2 * sea;
      renderer.setRenderTarget(mirror);
      renderer.clear();
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      world.scale.y = 1;
      world.position.y = 0;
      renderer.clear();
      renderer.render(waterScene, flatCamera);
      renderer.clearDepth();
      renderer.render(scene, camera);

      placeLink(f, view);
    },

    dispose() {
      scene.traverse((object) => {
        if (object instanceof Mesh) {
          object.geometry.dispose();
          object.material.dispose();
        }
      });
      screens.forEach((texture) => texture.dispose());
      [keyboardTexture, haloTexture, mirror, waterMaterial].forEach((item) => item.dispose());
      scene.environment?.dispose();
      renderer.dispose();
    },
  };
};

export type Devices = Awaited<ReturnType<typeof createDevices>>;
