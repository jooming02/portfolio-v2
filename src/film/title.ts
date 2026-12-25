import { clamp, smooth } from "./math";
import { HEAD_HALF, portraitSize } from "./portrait";
import type { Frame, Viewport } from "./types";

const LINES = ["Lau Joo", "Ming"] as const;
const LETTER_SPACING = -0.05;

export interface TitleLine {
  text: string;
  /** The left edge, or the right edge when `alignRight` is set. */
  x: number;
  y: number;
  alignRight: boolean;
}

export interface TitleElements {
  stage: HTMLElement;
  lines: HTMLElement[];
  reflections: HTMLElement[];
  reflectionLayer: HTMLElement;
}

/** The big name behind him. It rises out of the sea on arrival and sets like the sun on scroll. */
export const createTitle = (el: TitleElements, fontFamily: string) => {
  let fontSize = 0;
  let gap = 0;
  /** Where each part starts on phones, where the whole name sits on one line above him. */
  let phoneX: [number, number] = [0, 0];
  let restingY = 0;

  const measure = () => {
    const context = document.createElement("canvas").getContext("2d")!;
    context.font = `600 100px ${fontFamily}`;
    return [...LINES, " "].map(
      (text) => context.measureText(text).width / 100 + LETTER_SPACING * text.length,
    );
  };

  return {
    get fontSize() {
      return fontSize;
    },
    get restingY() {
      return restingY;
    },

    resize({ width, height, phone, ...view }: Viewport) {
      const portrait = portraitSize({ width, height, phone, ...view });
      const [first, second, space] = measure();
      const whole = first + space + second;
      const head = width * 0.572;
      const margin = Math.max(width * 0.035, 18);
      gap = portrait.width * HEAD_HALF + width * 0.008;
      fontSize = phone
        ? Math.min((width - margin * 2) / whole, height * 0.15)
        : Math.min(
            (head - gap - margin) / first,
            (width - head - gap - margin) / second,
            height * 0.24,
          );
      if (phone) {
        const start = (width - whole * fontSize) / 2;
        phoneX = [start, start + (first + space) * fontSize];
      }
      restingY = phone ? height * 0.27 - fontSize * 0.5 : height * 0.985 - portrait.height * 0.955;
      el.stage.style.setProperty("--title-size", `${fontSize}px`);
    },

    draw({ view, film, pointer, introStep }: Frame): TitleLine[] {
      const sinking = smooth(clamp((film - 0.012) / 0.125));
      const drop = sinking * (view.horizon - restingY + fontSize * 0.25);
      const lines = LINES.map((text, i): TitleLine => {
        const start = 0.08 + i * 0.12;
        const rise =
          (1 - introStep(start, start + 0.62)) * (view.horizon - restingY + fontSize * 0.1);
        const sway = pointer.x * view.width * 0.012;
        const beside = view.width * 0.572 + (i ? gap : -gap) - pointer.x * view.width * 0.018;
        return {
          text,
          x: (view.phone ? phoneX[i] : beside) + sway,
          y: restingY + drop + rise,
          alignRight: !view.phone && i === 0,
        };
      });

      lines.forEach((line, i) => {
        const align = line.alignRight ? " translateX(-100%)" : "";
        const mirrored = view.horizon - line.y - fontSize * 0.8;
        el.lines[i].style.transform = `translate3d(${line.x}px, ${line.y}px, 0)${align}`;
        el.reflections[i].style.transform =
          `translate3d(${line.x}px, ${mirrored}px, 0)${align} scaleY(-1)`;
      });
      el.reflectionLayer.style.opacity = String(clamp(sinking * 2) * clamp((1 - sinking) * 6));
      return lines;
    },
  };
};

/** Draws the name into a canvas exactly where the page shows it. */
export const paintTitle = (
  context: CanvasRenderingContext2D,
  lines: TitleLine[],
  fontSize: number,
  fontFamily: string,
) => {
  context.font = `600 ${fontSize}px ${fontFamily}`;
  context.textBaseline = "alphabetic";
  for (const line of lines) {
    const letters = [...line.text];
    const widths = letters.map(
      (letter) => context.measureText(letter).width + fontSize * LETTER_SPACING,
    );
    let x = line.alignRight ? line.x - widths.reduce((a, b) => a + b, 0) : line.x;
    letters.forEach((letter, i) => {
      context.fillText(letter, x, line.y + fontSize * 0.741);
      x += widths[i];
    });
  }
};
