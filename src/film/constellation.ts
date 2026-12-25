import { transform } from "motion";

import type { CareerStop } from "@/content/career";
import { clamp, smooth } from "./math";
import type { Frame, Viewport } from "./types";

const drawnAt = transform([0.34, 0.47], [0, 1]);

export interface ConstellationElements {
  stars: HTMLElement[];
  sky: SVGElement;
  line: SVGPathElement;
}

/** The career as a constellation: a line that draws itself from one star to the next. */
export const createConstellation = (el: ConstellationElements, places: CareerStop["star"][]) => ({
  resize({ width: W, height: H, phone }: Viewport) {
    const last = Math.max(1, places.length - 1);
    const top = Math.max(H * 0.2, 164);
    const bottom = Math.max(H * 0.74, 488);
    const points = places.map(({ x, y }, i) =>
      phone ? [W * 0.09, top + (i * (bottom - top)) / last] : [W * x, H * y],
    );
    el.stars.forEach((star, i) => {
      star.style.left = `${points[i][0]}px`;
      star.style.top = `${points[i][1]}px`;
    });
    el.line.setAttribute("d", `M${points.map((point) => point.join()).join("L")}`);
  },

  draw({ film, pointer }: Frame) {
    const drawn = drawnAt(film);
    const fade = clamp((0.535 - film) / 0.03);
    const driftX = -pointer.x * 22;
    const driftY = -pointer.y * 14;
    el.line.style.strokeDashoffset = String(1 - drawn);
    el.sky.style.opacity = String(fade);
    el.sky.style.transform = `translate(${driftX}px, ${driftY}px)`;
    const last = Math.max(1, el.stars.length - 1);
    el.stars.forEach((star, i) => {
      const reached = clamp((drawn - (i / last) * 0.93) / 0.09 + (i ? 0 : 0.6));
      const shown = film > 0.335 ? smooth(reached) * fade : 0;
      star.style.opacity = String(shown);
      star.style.pointerEvents = shown > 0.5 ? "auto" : "none";
      star.style.translate = `${driftX}px ${driftY + (1 - shown) * 14}px`;
    });
  },
});
