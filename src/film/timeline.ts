import { transform } from "motion";

/**
 * The page is one long film driven by scrolling.
 *
 * `film` runs from 0 (golden hour) to 1 (sunrise). Partway through the night it stops at HOLD_AT
 * while the skill lanterns go up; `hold` runs from 0 to 1 during that pause.
 */
export const HOLD_AT = 0.882;
const FILM_SCREENS = 10.5;
const HOLD_SCREENS = 2.2;
const TOTAL_SCREENS = FILM_SCREENS + HOLD_SCREENS;

export interface Position {
  film: number;
  hold: number;
}

/** Turns scroll progress (0 to 1 over the whole page) into a place in the film. */
export const fromScroll = (progress: number): Position => {
  const screens = progress * TOTAL_SCREENS;
  const holdStart = HOLD_AT * FILM_SCREENS;
  if (screens < holdStart) return { film: screens / FILM_SCREENS, hold: 0 };
  if (screens < holdStart + HOLD_SCREENS) {
    return { film: HOLD_AT, hold: (screens - holdStart) / HOLD_SCREENS };
  }
  return { film: (screens - HOLD_SCREENS) / FILM_SCREENS, hold: 1 };
};

/** The reverse: how far to scroll to reach a place in the film. */
export const toScroll = ({ film, hold }: Position) => {
  const holdDone = film > HOLD_AT ? 1 : film < HOLD_AT ? 0 : hold;
  return (film * FILM_SCREENS + holdDone * HOLD_SCREENS) / TOTAL_SCREENS;
};

export const sections = [
  { id: "top", label: "Lau Joo Ming", film: 0, hold: 0 },
  { id: "story", label: "Story", film: 0.2, hold: 0 },
  { id: "career", label: "Career", film: 0.44, hold: 0 },
  { id: "projects", label: "Projects", film: 0.605, hold: 0 },
  { id: "skills", label: "Skills", film: HOLD_AT, hold: 0.56 },
  { id: "contact", label: "Contact", film: 1, hold: 1 },
] as const;

export type SectionId = (typeof sections)[number]["id"];

/** The four projects share the stretch that starts here, one PROJECT_LENGTH each. */
export const PROJECTS_START = 0.565;
export const PROJECT_LENGTH = 0.08;

const minutes = transform([0, 0.25, 0.5, 0.82, HOLD_AT, 1], [1121, 1162, 1290, 1590, 1650, 1694]);

/** The time shown on the clock, such as "18:41". */
export const clockTime = ({ film, hold }: Position) => {
  const total = Math.round(minutes(film) + hold * 120) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
};

export const partOfDay = ({ film, hold }: Position) => {
  if (film < 0.16) return "Golden hour";
  if (film < 0.32) return "Sunset";
  if (film < 0.45) return "Dusk";
  if (hold < 0.3) return "Night";
  return film < 0.905 ? "Before dawn" : "Sunrise";
};
