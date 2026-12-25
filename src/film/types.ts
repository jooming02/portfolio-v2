import type { SkyColors } from "./palette";

/** The horizon sits this far up from the bottom of the stage. */
export const HORIZON = 0.4;
export const PHONE_BREAKPOINT = 760;

export interface Viewport {
  width: number;
  height: number;
  /** Width divided by height. */
  aspect: number;
  phone: boolean;
  /** Distance from the top of the stage to the horizon, in pixels. */
  horizon: number;
  pixelRatio: number;
}

export interface Pointer {
  /** -0.5 (left or top) to 0.5 (right or bottom), smoothed. */
  x: number;
  y: number;
}

/** Everything a part of the scene needs to draw one frame. */
export interface Frame {
  view: Viewport;
  film: number;
  hold: number;
  /** Seconds of animation so far. Stands still while motion is paused. */
  time: number;
  pointer: Pointer;
  colors: SkyColors;
  /** 0 by day, 1 at night. */
  night: number;
  /** 1 on the first scene, fading to 0 as it scrolls away. */
  opening: number;
  /** 0 to 1 while the opening animation plays, then 1. */
  intro: number;
  /** Progress of one part of the opening animation, given its start and end. */
  introStep: (from: number, to: number) => number;
  calm: boolean;
}

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}
