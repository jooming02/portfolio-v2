import { clamp, smooth } from "./math";
import { PROJECT_LENGTH, PROJECTS_START } from "./timeline";
import type { Frame } from "./types";

/** When each block of text fades in and out, as places in the film: [in, shown, leaving, gone]. */
const TEXT_TIMING = {
  intro: [0, 0, 0.05, 0.085],
  story: [0.13, 0.17, 0.24, 0.285],
  "career-title": [0.33, 0.36, 0.49, 0.525],
  contact: [0.925, 0.965, 2, 3],
} as const;

export const fadeText = (el: HTMLElement, { view, film, pointer }: Frame) => {
  const name = el.dataset.scene as keyof typeof TEXT_TIMING;
  const [start, shown, leaving, gone] = TEXT_TIMING[name];
  const entering = shown > start ? clamp((film - start) / (shown - start)) : 1;
  const staying = clamp((gone - film) / (gone - leaving));
  const opacity = smooth(Math.min(entering, staying));
  const y = (1 - smooth(entering)) * 50 - (1 - smooth(staying)) * 50;
  const centered = name === "story" && !view.phone ? " translateY(-50%)" : "";
  el.style.opacity = String(opacity);
  el.style.pointerEvents = opacity > 0.5 ? "auto" : "none";
  el.style.transform = `translate3d(${-pointer.x * 14}px, ${y}px, 0)${centered}`;
};

/** Counts through the projects: 0 to 1 is the first, 1 to 2 the second, and so on. */
export const projectProgress = ({ film, hold }: Frame) =>
  (film - PROJECTS_START) / PROJECT_LENGTH + clamp(hold / 0.2) * 0.5;

export const fadeProject = (el: HTMLElement, index: number, progress: number) => {
  const q = progress - index;
  const shown = clamp((q - 0.1) / 0.16) * clamp((0.9 - q) / 0.1);
  el.style.opacity = String(shown);
  el.style.pointerEvents = shown > 0.5 ? "auto" : "none";
  el.style.transform = `translateY(${(1 - shown) * 22 * (q < 0.5 ? 1 : -1)}px)`;
};
