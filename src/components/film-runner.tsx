"use client";

import { useEffect } from "react";

import { setFilm } from "@/film/current-film";
import { createFilm } from "@/film/film";

/** Brings the server-rendered page to life. Renders nothing itself. */
export function FilmRunner() {
  useEffect(() => {
    const film = createFilm(document.getElementById("film")!);
    setFilm(film);
    return () => {
      setFilm(null);
      film.destroy();
    };
  }, []);

  return null;
}
