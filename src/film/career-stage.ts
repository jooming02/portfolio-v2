import { Glide, TRAVEL_SPEED } from "./glide";
import { clamp, lerp, smooth } from "./math";

/** A place a photo can float in, in pixels inside the photo column. */
interface Slot {
  x: number;
  y: number;
  width: number;
  /** How close it is. Closer photos follow the mouse more. */
  depth: number;
  /** Resting angle, in degrees. */
  turn: number;
  follow: { x: number; y: number };
  tilt: { x: number; y: number };
}

interface Photo {
  element: HTMLElement;
  ratio: number;
  /** 0 in the large slot, 1 in the small one. */
  place: Glide;
  large: Slot;
  small: Slot;
}

interface Panel {
  element: HTMLElement;
  column: HTMLElement | null;
  words: HTMLElement;
  photos: Photo[];
  /** 0 in view, 1 far ahead (small), -1 already passed (large). */
  away: Glide;
}

const mixSlot = (a: Slot, b: Slot, t: number): Slot => ({
  x: lerp(a.x, b.x, t),
  y: lerp(a.y, b.y, t),
  width: lerp(a.width, b.width, t),
  depth: lerp(a.depth, b.depth, t),
  turn: lerp(a.turn, b.turn, t),
  follow: { x: lerp(a.follow.x, b.follow.x, t), y: lerp(a.follow.y, b.follow.y, t) },
  tilt: { x: lerp(a.tilt.x, b.tilt.x, t), y: lerp(a.tilt.y, b.tilt.y, t) },
});

/** Works out the two places a photo can be in, or the single one when a stop has one photo. */
const slotsFor = (ratio: number, alone: boolean, width: number, height: number) => {
  if (alone) {
    const w = Math.min(width * 0.96, height * 0.8 * ratio);
    const slot: Slot = {
      x: (width - w) / 2,
      y: (height - w / ratio) / 2,
      width: w,
      depth: 30,
      turn: 7,
      follow: { x: 40, y: 24 },
      tilt: { x: 11, y: 7 },
    };
    return { large: slot, small: slot };
  }
  const largeWidth = Math.min(width * 0.88, height * 0.66 * ratio);
  const smallWidth = Math.min(width * 0.56, height * 0.46 * ratio);
  return {
    // top left
    large: {
      x: 0,
      y: 0,
      width: largeWidth,
      depth: 0,
      turn: 9,
      follow: { x: 26, y: 18 },
      tilt: { x: 9, y: 6 },
    },
    // bottom right, closer, just above the water
    small: {
      x: width - smallWidth,
      y: height - 6 - smallWidth / ratio,
      width: smallWidth,
      depth: 70,
      turn: -7,
      follow: { x: 64, y: 34 },
      tilt: { x: 12, y: 8 },
    },
  };
};

/** Beyond this distance a stop has faded out completely. */
const GONE = 0.74;

/**
 * Moves the photos and words of the career view. Travelling is one flight: you pass the stop you
 * are leaving while the next one comes towards you. Everything is a transform or an opacity, so
 * the browser never has to lay out or repaint the page while it moves.
 */
export const createCareerStage = (elements: HTMLElement[]) => {
  const panels = elements.map((element): Panel => ({
    element,
    column: element.querySelector<HTMLElement>(".career-photos"),
    words: element.querySelector<HTMLElement>(".career-words")!,
    photos: [...element.querySelectorAll<HTMLElement>(".career-photo")].map((photo, i) => {
      const slot = slotsFor(1, true, 0, 0).large;
      return {
        element: photo,
        ratio: Number(photo.dataset.ratio),
        place: new Glide(i ? 1 : 0, 6),
        large: slot,
        small: slot,
      };
    }),
    away: new Glide(1, TRAVEL_SPEED),
  }));
  let width = 0;
  let height = 0;
  let phone = false;
  let current = 0;

  const show = ({ element }: Panel, visible: boolean) => {
    element.style.visibility = visible ? "visible" : "hidden";
  };

  return {
    resize(view: { width: number; height: number; phone: boolean }) {
      ({ width, height, phone } = view);
      for (const { column, words, photos } of panels) {
        if (!column) continue;
        column.style.transform = column.style.opacity = "";
        words.style.transform = "";
        for (const photo of photos) {
          if (phone) {
            Object.assign(photo.element.style, {
              width: "",
              height: "",
              transform: "",
              opacity: "",
              zIndex: "",
            });
            continue;
          }
          const slots = slotsFor(
            photo.ratio,
            photos.length === 1,
            column.clientWidth,
            column.clientHeight,
          );
          Object.assign(photo, slots);
          // Laid out once at its largest size, then only ever scaled.
          photo.element.style.width = `${slots.large.width}px`;
          photo.element.style.height = `${slots.large.width / photo.ratio}px`;
        }
      }
    },

    /** Starts at a stop, with it arriving from ahead. */
    open(index: number) {
      current = index;
      panels.forEach((panel, i) => {
        panel.away.place(1, i === index ? 0 : 1);
        show(panel, i === index);
      });
      panels[index].element.scrollTop = panels[index].words.scrollTop = 0;
    },

    travel(index: number) {
      const direction = index > current ? 1 : -1;
      // Only the stop in view sets off. Any that are still leaving carry on the way they were going.
      panels[current].away.goal = -direction;
      current = index;
      const next = panels[index];
      // A stop that is still on its way out simply turns around.
      if (next.element.style.visibility === "hidden") {
        next.away.place(direction);
        next.element.scrollTop = next.words.scrollTop = 0;
      }
      next.away.goal = 0;
      show(next, true);
    },

    /** Brings the other photo of a stop to the front. */
    swapPhotos(index: number) {
      for (const { place } of panels[index].photos) place.goal = 1 - place.goal;
    },

    draw(seconds: number, pointer: { x: number; y: number }, calm: boolean) {
      panels.forEach((panel, i) => {
        if (panel.element.style.visibility === "hidden") return;
        if (calm) panel.away.place(panel.away.goal);
        const away = panel.away.step(seconds);
        const distance = Math.abs(away);
        if (i !== current && distance > GONE) {
          show(panel, false);
          return;
        }

        const { words, column, photos } = panel;
        words.style.opacity = String(clamp(1 - distance * 2));
        words.style.transform = `translate3d(${away * width * 0.08}px, 0, 0) scale(${1 - away * 0.07})`;
        if (!column) return;

        const seen = smooth(clamp((GONE - distance) / 0.62));
        const size = away > 0 ? lerp(1, 0.55, away) : lerp(1, 1.5, distance);
        if (phone) {
          column.style.opacity = String(seen);
          column.style.transform = `translate3d(${away * width * 0.3}px, 0, 0) scale(${lerp(1, size, 0.5)})`;
          return;
        }
        for (const photo of photos) {
          if (calm) photo.place.place(photo.place.goal);
          const place = clamp(photo.place.step(seconds));
          const slot = mixSlot(photo.large, photo.small, place);
          const full = photo.large.width;
          const slotHeight = slot.width / photo.ratio;
          // Closer photos sweep past faster than the ones behind them.
          const sweep = away * width * (0.09 + slot.depth * 0.0011);
          const x = slot.x + (slot.width - full) / 2 + sweep - pointer.x * slot.follow.x;
          const y =
            slot.y +
            (slotHeight - full / photo.ratio) / 2 -
            away * height * 0.04 -
            pointer.y * slot.follow.y;
          const { style } = photo.element;
          style.opacity = String(seen);
          style.zIndex = place > 0.5 ? "2" : "1";
          photo.element.dataset.size = place > 0.7 ? "small" : "large";
          style.transform =
            `translate3d(${x}px, ${y}px, ${slot.depth}px) ` +
            `rotateY(${slot.turn + pointer.x * slot.tilt.x - away * 16}deg) ` +
            `rotateX(${-pointer.y * slot.tilt.y}deg) ` +
            `scale(${(slot.width / full) * size})`;
        }
      });
    },
  };
};

export type CareerStage = ReturnType<typeof createCareerStage>;
