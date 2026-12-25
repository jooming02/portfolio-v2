"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

import { getFilm } from "@/film/current-film";
import { clockTime, sections, toScroll, type SectionId } from "@/film/timeline";
import { PHONE_BREAKPOINT } from "@/film/types";
import { CloseIcon, MenuIcon } from "./icons";

/** The menu is one sky from sunset to sunrise. Each section starts where the last one ends. */
const SKY: Record<SectionId, string> = {
  top: "#b8492a, #a23a30",
  story: "#a23a30, #5e2a55",
  career: "#5e2a55, #1f1f4d",
  projects: "#1f1f4d, #0a1130",
  skills: "#0a1130, #272a5c",
  contact: "#272a5c, #643a6b 48%, #a64c5c 82%, #cf6a50",
};

/** Small screens only: a button that opens every section full screen. */
export function Menu() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [current, setCurrent] = useState<SectionId>("top");

  const open = () => {
    const progress = getFilm()?.progress() ?? 0;
    setCurrent(sections.findLast((section) => progress >= toScroll(section) - 0.05)?.id ?? "top");
    dialog.current?.showModal();
  };
  const close = () => dialog.current?.close();

  useEffect(() => {
    const wide = window.matchMedia(`(min-width: ${PHONE_BREAKPOINT + 1}px)`);
    const closeWhenWide = () => wide.matches && dialog.current?.close();
    wide.addEventListener("change", closeWhenWide);
    return () => wide.removeEventListener("change", closeWhenWide);
  }, []);

  return (
    <>
      <button
        type="button"
        className="pill wide:hidden"
        aria-haspopup="dialog"
        aria-controls="menu"
        onClick={open}
      >
        <MenuIcon className="size-4.5" />
        Menu
      </button>
      <dialog ref={dialog} id="menu" className="menu" aria-label="Menu">
        <button type="button" className="pill absolute top-5 right-4.5 z-1" onClick={close}>
          <CloseIcon className="size-4.5" />
          Close
        </button>
        <ul>
          {sections.map((section) => (
            <li key={section.id}>
              <a
                href={`#${section.id}`}
                aria-current={section.id === current ? "true" : undefined}
                style={{ "--sky": SKY[section.id] } as CSSProperties}
                onClick={close}
              >
                {section.label}
                <time>{clockTime(section)}</time>
              </a>
            </li>
          ))}
        </ul>
      </dialog>
    </>
  );
}
