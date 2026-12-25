import { scroll, springValue } from "motion";

import { career } from "@/content/career";
import { projects } from "@/content/projects";
import { drawBirds } from "./birds";
import { createBoats } from "./boats";
import { createConstellation } from "./constellation";
import type { Devices } from "./devices";
import { loadImage } from "./gl";
import { createGrass } from "./grass";
import { createLanterns } from "./lanterns";
import { clamp, easeOut, lerp, smooth } from "./math";
import { nightAt, skyColorsAt, sunHeightAt } from "./palette";
import { createPalms } from "./palms";
import { createPortrait, portraitSize } from "./portrait";
import { createRays } from "./rays";
import { fadeProject, fadeText, projectProgress } from "./scenes";
import { createSky, type Sun } from "./sky";
import {
  clockTime,
  fromScroll,
  partOfDay,
  PROJECT_LENGTH,
  PROJECTS_START,
  sections,
  toScroll,
  type Position,
} from "./timeline";
import { createTitle, paintTitle } from "./title";
import { HORIZON, PHONE_BREAKPOINT, type Frame, type Viewport } from "./types";

const INTRO_MS = 2900;
/** Slower than this on average means the device is struggling. A phone in battery saver runs at a
 *  steady 33ms, which is fine. */
const STRUGGLING_MS = 39;

export interface FilmHandle {
  goTo: (position: Position, smoothly?: boolean) => void;
  /** Scroll progress of the smoothed film, 0 to 1. */
  progress: () => number;
  /** The smoothed mouse position, -0.5 to 0.5 each way. */
  pointer: () => { x: number; y: number };
  isCalm: () => boolean;
  /** Stops drawing while something covers the whole film. */
  setCovered: (covered: boolean) => void;
  destroy: () => void;
}

/**
 * Runs the whole page: reads the scroll position, works out the time of day, and tells every part
 * of the scene to draw itself. The markup comes from `components/`; parts are found by their
 * `data-part` attribute.
 */
export const createFilm = (root: HTMLElement): FilmHandle => {
  const abort = new AbortController();
  const { signal } = abort;
  const part = <T extends Element = HTMLElement>(name: string) =>
    root.querySelector<T>(`[data-part="${name}"]`)!;
  const parts = <T extends Element = HTMLElement>(name: string) => [
    ...root.querySelectorAll<T>(`[data-part="${name}"]`),
  ];

  const stage = part("stage");
  const fontFamily = getComputedStyle(stage).fontFamily;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  // ---- parts of the scene
  const sky = createSky(part<HTMLCanvasElement>("sky"));
  const title = createTitle(
    {
      stage,
      lines: parts("title-line"),
      reflections: parts("title-reflection"),
      reflectionLayer: part("title-reflections"),
    },
    fontFamily,
  );
  const farCanvas = part<HTMLCanvasElement>("far");
  const far = farCanvas.getContext("2d")!;
  const grassCanvas = part<HTMLCanvasElement>("grass");
  const raysCanvas = part<HTMLCanvasElement>("rays");
  const palmCanvases = parts<HTMLCanvasElement>("palm");
  const boats = createBoats();
  const palms = createPalms(palmCanvases);
  const grass = createGrass(grassCanvas);
  const constellation = createConstellation(
    {
      stars: parts("star"),
      sky: part<SVGElement>("constellation"),
      line: part<SVGPathElement>("constellation-line"),
    },
    career.map((stop) => stop.star),
  );
  const lanterns = createLanterns({
    root: part("lanterns"),
    title: part("lanterns-title"),
    labels: parts("lantern-label"),
    groups: parts("lantern-group").map((group) => [...group.children] as HTMLElement[]),
    glow: part<HTMLCanvasElement>("lantern-glow"),
  });
  const textScenes = [...root.querySelectorAll<HTMLElement>("[data-scene]")];
  const introText = root.querySelector<HTMLElement>('[data-scene="intro"]')!;
  const contact = root.querySelector<HTMLElement>('[data-scene="contact"]')!;
  const projectCards = parts("project");
  const clock = part("clock");
  const dayLabel = part("day-label");
  const pauseButton = part<HTMLButtonElement>("pause");

  // These arrive a moment later.
  let portrait: ReturnType<typeof createPortrait> | null = null;
  let rays: ReturnType<typeof createRays> = null;
  let devices: Devices | null = null;

  // ---- state
  let view: Viewport;
  let calm = reducedMotion.matches;
  let covered = false;
  let time = 0;
  let last = 0;
  let pace = 16;
  let intro = 0;
  let resolution = 1;
  let resolutionCut = 1;
  let light = false;
  let farRatio = 1;
  let evenFrame = false;
  let sunX = -0.32;
  let shownTime = "";
  let request = 0;
  let mouse = { x: -9999, y: -9999 };

  const playhead = springValue<number>(0, { stiffness: 90, damping: 24, mass: 0.5 });
  const pointerX = springValue<number>(0.1, { stiffness: 40, damping: 16 });
  const pointerY = springValue<number>(0, { stiffness: 40, damping: 16 });

  // ---- size
  const lowestResolution = () => (view.phone ? 1.3 : 0.8);
  const bestResolution = () =>
    Math.min(view.pixelRatio, view.phone ? 2.5 : 2, Math.sqrt(2.5e6 / (view.width * view.height)));

  const resizeOpening = () => {
    farRatio = light ? 1 : Math.min(view.pixelRatio, view.phone ? 2 : 1.5);
    farCanvas.width = view.width * farRatio;
    farCanvas.height = view.height * 0.72 * farRatio;
    grass.resize(view, { ratio: farRatio, light });
    palms.resize(view);
    rays?.resize(view, light);
  };

  const resize = () => {
    const width = window.innerWidth;
    const height = stage.clientHeight;
    view = {
      width,
      height,
      aspect: width / height,
      phone: width <= PHONE_BREAKPOINT,
      horizon: height * (1 - HORIZON),
      pixelRatio: window.devicePixelRatio || 1,
    };
    resolution = bestResolution() * resolutionCut;
    sky?.resize(view, resolution);
    title.resize(view);
    portrait?.resize(view);
    constellation.resize(view);
    lanterns.resize(view);
    resizeOpening();
  };

  /** Lowers the detail only when the device cannot keep up. */
  const watchPace = (elapsed: number) => {
    if (elapsed <= 0 || elapsed >= 400) return;
    pace = pace * 0.97 + elapsed * 0.03;
    if (pace <= STRUGGLING_MS) return;
    if (resolution > lowestResolution()) {
      resolutionCut *= 0.85;
      resolution = Math.max(lowestResolution(), bestResolution() * resolutionCut);
      pace = 16;
      sky?.resize(view, resolution);
    } else if (!light) {
      light = true;
      pace = 16;
      resizeOpening();
    }
  };

  // ---- one frame
  const placeSun = ({ film, night, pointer }: Frame): Sun => {
    const byDay = lerp(-0.17, 0.06, clamp(film * 3));
    const targetX =
      lerp(byDay, view.phone ? 0.33 : 0.08, night) * view.aspect * 0.8 +
      pointer.x * view.aspect * lerp(0.75, 0.16, night);
    sunX += (targetX - sunX) * (calm ? 1 : 0.07);

    // On wide screens the sun starts just below the name, wherever that ends up.
    const underTitle =
      (view.horizon -
        (view.height * 0.985 - portraitSize(view).height * 0.925 + title.fontSize * 0.78)) /
        view.height -
      0.068 +
      film * 3;
    const highest = view.phone ? Infinity : Math.max(0.05, underTitle);
    const sun = Math.min(sunHeightAt(film) - pointer.y * 0.05, highest);
    const moon = 0.44 - pointer.y * 0.05;
    return {
      x: sunX,
      y: night > 0.5 ? moon : sun,
      visible: night > 0.5 ? clamp((night - 0.6) * 3) : night < 0.5 ? 1 : 0,
    };
  };

  const drawOpening = (
    frame: Frame,
    sun: Sun,
    person: ReturnType<NonNullable<typeof portrait>["draw"]> | null,
  ) => {
    const titleLines = title.draw(frame);
    const visible = frame.opening > 0.004;
    for (const element of [farCanvas, raysCanvas, ...palmCanvases]) {
      element.style.visibility = visible ? "visible" : "hidden";
    }
    evenFrame = !evenFrame;

    if (visible) {
      const alpha = frame.opening * frame.introStep(0, 0.75);
      const fleet = boats.place(frame);
      far.setTransform(farRatio, 0, 0, farRatio, 0, 0);
      far.clearRect(0, 0, view.width, view.height);
      boats.draw(far, fleet, frame.time, view.horizon, alpha);
      drawBirds(far, frame, mouse, alpha);
      palms.draw(frame);
      // Phones draw the rays on one frame and the grass on the next.
      if (rays && person && (!view.phone || evenFrame)) {
        const sunOnStage = {
          x: (sun.x / view.aspect + 0.5) * view.width,
          y: view.horizon - sun.y * view.height,
        };
        rays.draw(frame, sunOnStage, person.box, (context) => {
          paintTitle(context, titleLines, title.fontSize, fontFamily);
          boats.paintShadow(context, fleet, view);
        });
      }
    }

    // The grass stands wherever he stands.
    const sunk = person?.sunk ?? 0;
    grassCanvas.style.visibility = sunk < 0.42 ? "visible" : "hidden";
    if (sunk < 0.42 && !(view.phone && evenFrame && rays)) grass.draw(frame, mouse, sunk);
  };

  const render = (now: number) => {
    request = requestAnimationFrame(render);
    if (covered) {
      last = 0;
      return;
    }
    const elapsed = last ? now - last : 0;
    last = now;
    watchPace(elapsed);

    const position = fromScroll(playhead.get());
    const { film } = position;
    if (!calm) time += Math.min(elapsed, 60) / 1000;
    if (intro < 1) {
      // The opening plays once: light comes up, the name rises out of the sea, then he appears.
      if (calm || film > 0.03) intro = 1;
      else if (portrait) intro = Math.min(1, intro + Math.min(elapsed, 50) / INTRO_MS);
    }

    const frame: Frame = {
      ...position,
      view,
      time: 20 + time,
      pointer: { x: pointerX.get(), y: pointerY.get() },
      colors: skyColorsAt(film),
      night: nightAt(film),
      opening: 1 - smooth(clamp((film - 0.015) / 0.125)),
      intro,
      introStep: (from, to) => easeOut((intro - from) / (to - from)),
      calm,
    };

    const sun = placeSun(frame);
    sky?.draw(frame, sun);
    drawOpening(frame, sun, portrait?.draw(frame, sun) ?? null);

    textScenes.forEach((element) => fadeText(element, frame));
    const introShown = frame.introStep(0.55, 1);
    introText.style.translate = `0 ${(1 - introShown) * 24}px`;
    introText.style.filter = intro < 1 ? `opacity(${introShown})` : "";

    constellation.draw(frame);
    const progress = projectProgress(frame);
    devices?.draw(frame, sun, progress);
    projectCards.forEach((card, i) => fadeProject(card, i, progress));
    lanterns.draw(frame);

    stage.dataset.dawn = String(film > 0.93);
    const clockFace = clockTime(position);
    if (clockFace !== shownTime) {
      shownTime = clock.textContent = clockFace;
      dayLabel.textContent = partOfDay(position);
    }
  };

  // ---- moving around
  const goTo: FilmHandle["goTo"] = (position, smoothly = false) => {
    window.scrollTo({
      top: toScroll(position) * (root.offsetHeight - window.innerHeight),
      behavior: smoothly && !calm ? "smooth" : "instant",
    });
  };
  const sectionFor = (hash: string) => sections.find(({ id }) => hash === `#${id}`);
  const goToHash = () => {
    const section = sectionFor(window.location.hash);
    if (section) goTo(section);
  };

  const setCalm = (on: boolean) => {
    calm = on;
    pauseButton.setAttribute("aria-pressed", String(on));
    pauseButton.textContent = on ? "Play motion" : "Pause motion";
    if (on) {
      pointerX.set(0);
      pointerY.set(0);
    }
  };

  document.addEventListener(
    "click",
    (event) => {
      const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
      const section = link && sectionFor(link.hash);
      if (!section || event.button || event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      goTo(section, true);
      window.history.replaceState(null, "", link.hash);
    },
    { signal },
  );
  window.addEventListener("hashchange", goToHash, { signal });
  window.addEventListener("resize", resize, { signal });
  window.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType === "mouse") mouse = { x: event.clientX, y: event.clientY };
      if (calm) return;
      pointerX.set(event.clientX / view.width - 0.5);
      pointerY.set(event.clientY / view.height - 0.5);
    },
    { signal },
  );
  pauseButton.addEventListener("click", () => setCalm(!calm), { signal });
  reducedMotion.addEventListener("change", (event) => setCalm(event.matches), { signal });

  // Keyboard focus brings its part of the film into view.
  projectCards.forEach((card, i) =>
    card.addEventListener(
      "focusin",
      () => goTo({ film: PROJECTS_START + (i + 0.5) * PROJECT_LENGTH, hold: 0 }),
      { signal },
    ),
  );
  contact.addEventListener("focusin", () => goTo({ film: 1, hold: 1 }), { signal });
  parts("star").forEach((star) =>
    star.addEventListener(
      "focusin",
      () => {
        if (Number(star.style.opacity) < 0.5) goTo({ film: 0.47, hold: 0 });
      },
      { signal },
    ),
  );

  // ---- start
  resize();
  if (calm) setCalm(true);
  document.fonts
    .load(`600 100px ${fontFamily}`)
    .then(() => !signal.aborted && resize())
    .catch(() => undefined);

  let arrived = false;
  const stopScroll = scroll(
    (progress: number) => {
      // The first reading may be halfway down the page, after a refresh. Start there, don't fly there.
      if (calm || !arrived) playhead.jump(progress);
      else playhead.set(progress);
      arrived = true;
    },
    { target: root, offset: ["start start", "end end"] },
  );
  goToHash();
  root.dataset.ready = "true";
  request = requestAnimationFrame(render);

  Promise.all(
    ["portrait", "portrait-depth", "portrait-shape"].map((name) =>
      loadImage(`/scene/${name}.webp`),
    ),
  )
    .then(([photo, depth, shape]) => {
      if (signal.aborted) return;
      portrait = createPortrait(part<HTMLCanvasElement>("portrait"), photo, depth, shape);
      portrait.resize(view);
      rays = createRays(raysCanvas, photo);
      rays?.resize(view, light);
    })
    .catch(console.error);

  // three.js is the heaviest part and is not needed until the night, so it loads on its own.
  import("./devices")
    .then(({ createDevices }) =>
      createDevices(
        part<HTMLCanvasElement>("devices"),
        part<HTMLAnchorElement>("device-link"),
        projects,
      ),
    )
    .then((created) => {
      if (signal.aborted) created.dispose();
      else devices = created;
    })
    .catch(console.error);

  return {
    goTo,
    progress: () => playhead.get(),
    pointer: () => ({ x: pointerX.get(), y: pointerY.get() }),
    isCalm: () => calm,
    setCovered: (value) => {
      covered = value;
    },
    destroy() {
      abort.abort();
      cancelAnimationFrame(request);
      stopScroll();
      [playhead, pointerX, pointerY].forEach((value) => value.destroy());
      sky?.dispose();
      portrait?.dispose();
      rays?.dispose();
      devices?.dispose();
      delete root.dataset.ready;
    },
  };
};
