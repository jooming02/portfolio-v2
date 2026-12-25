import type { FilmHandle } from "./film";

/** The film running on the page, for the menu and career view to talk to. Null until it starts. */
let current: FilmHandle | null = null;

export const getFilm = () => current;
export const setFilm = (film: FilmHandle | null) => {
  current = film;
};
