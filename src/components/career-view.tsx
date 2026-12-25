"use client";

import { animate, stagger } from "motion";
import Image from "next/image";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from "react";

import { career, type CareerStop } from "@/content/career";
import { createCareerSky, stopSkies, type CareerSky } from "@/film/career-sky";
import { getFilm } from "@/film/current-film";
import { PHONE_BREAKPOINT } from "@/film/types";
import { CloseIcon } from "./icons";

const isPhone = () => window.innerWidth <= PHONE_BREAKPOINT;
const isCalm = () => getFilm()?.isCalm() ?? false;

/** The stars, and the full-screen view that opens from them. */
export function CareerView() {
  const dialog = useRef<HTMLDialogElement>(null);
  const aurora = useRef<HTMLCanvasElement>(null);
  const starfield = useRef<HTMLCanvasElement>(null);
  const starButtons = useRef<(HTMLButtonElement | null)[]>([]);
  const stopButtons = useRef<(HTMLButtonElement | null)[]>([]);
  const panels = useRef<(HTMLElement | null)[]>([]);
  const sky = useRef<CareerSky | null>(null);
  const closing = useRef(false);

  const [index, setIndex] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  /** 1 when travelling forward, -1 when going back. */
  const [direction, setDirection] = useState(1);

  /** The view opens out of the star it belongs to, and closes back into it. */
  const starCenter = useCallback((i: number) => {
    const box = starButtons.current[i]!.closest(".star")!.getBoundingClientRect();
    return { x: box.x + 11, y: box.y + 11 };
  }, []);

  const open = (i: number) => {
    setIndex(i);
    setDirection(1);
    setIsOpen(true);
  };

  const travel = (i: number) => {
    if (i === index || !career[i]) return;
    setDirection(i > index ? 1 : -1);
    setIndex(i);
    stopButtons.current[i]?.focus({ preventScroll: true });
  };

  const close = useCallback(() => {
    const element = dialog.current!;
    if (closing.current || !element.open) return;
    getFilm()?.setCovered(false);
    if (isCalm()) return element.close();
    closing.current = true;
    const { x, y } = starCenter(index);
    const radius = Math.hypot(window.innerWidth, window.innerHeight);
    const shrink = element.animate(
      [
        { clipPath: `circle(${radius}px at ${x}px ${y}px)` },
        { clipPath: `circle(0px at ${x}px ${y}px)` },
      ],
      { duration: 520, easing: "cubic-bezier(.5, 0, .2, 1)", fill: "forwards" },
    );
    shrink.onfinish = () => {
      element.close();
      shrink.cancel();
      closing.current = false;
    };
  }, [index, starCenter]);

  // Opening: show the dialog and let it grow from the star.
  useLayoutEffect(() => {
    if (!isOpen) return;
    const element = dialog.current!;
    if (element.open) return;
    element.showModal();
    stopButtons.current[index]?.focus({ preventScroll: true });
    if (isCalm()) {
      getFilm()?.setCovered(true);
      return;
    }
    const { x, y } = starCenter(index);
    const radius =
      Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y)) + 20;
    element.animate(
      [
        { clipPath: `circle(6px at ${x}px ${y}px)` },
        { clipPath: `circle(${radius}px at ${x}px ${y}px)` },
      ],
      { duration: 900, easing: "cubic-bezier(.6, 0, .15, 1)" },
    ).onfinish = () => getFilm()?.setCovered(element.open);
  }, [isOpen, index, starCenter]);

  // The words and photos of each stop fly in from the direction of travel.
  useLayoutEffect(() => {
    const panel = panels.current[index];
    if (!isOpen || !panel || isCalm()) return;
    panel.scrollTop = 0;
    const photos = panel.querySelectorAll(".career-photo img");
    const words = panel.querySelectorAll("h3, .career-role, li, .career-note, .career-tools");
    const controls = [...photos].map((photo, i) =>
      animate(
        photo,
        {
          opacity: [0, 1],
          x: [direction * (130 + i * 110), 0],
          y: [40 - i * 90, 0],
          scale: [0.55, 1],
          rotate: [direction * (i ? -7 : 5), 0],
        },
        { duration: 1, delay: 0.12 + i * 0.14, ease: [0.16, 0.9, 0.2, 1] },
      ),
    );
    controls.push(
      animate(
        words,
        { opacity: [0, 1], x: [direction * 40, 0] },
        { duration: 0.76, delay: stagger(0.07, { startDelay: 0.18 }), ease: [0.16, 0.9, 0.2, 1] },
      ),
    );
    return () => controls.forEach((control) => control.complete());
  }, [isOpen, index, direction]);

  // The moving sky runs only while the view is open.
  const shown = useRef(index);
  useEffect(() => {
    shown.current = index;
    if (isOpen) sky.current?.fly();
  }, [index, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const element = dialog.current!;
    const scene = (sky.current ??= createCareerSky(aurora.current!, starfield.current!));
    const resize = () =>
      scene.resize({ width: window.innerWidth, height: window.innerHeight, phone: isPhone() });
    resize();
    scene.start();
    scene.fly();
    window.addEventListener("resize", resize);

    let request = 0;
    const draw = (now: number) => {
      request = requestAnimationFrame(draw);
      const i = shown.current;
      const phone = isPhone();
      const pointer = phone
        ? { x: isCalm() ? 0 : Math.sin(now / 3300) * 0.2, y: 0 }
        : (getFilm()?.pointer() ?? { x: 0, y: 0 });
      element.style.setProperty("--pointer-x", pointer.x.toFixed(4));
      element.style.setProperty("--pointer-y", pointer.y.toFixed(4));
      scene.draw(now, {
        stop: career[i].id,
        index: i,
        words: phone ? "below" : career[i].photos.length ? "right" : "left",
        pointer,
        calm: isCalm(),
      });
    };
    request = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(request);
      window.removeEventListener("resize", resize);
    };
  }, [isOpen]);

  useEffect(
    () => () => {
      sky.current?.dispose();
      sky.current = null;
    },
    [],
  );

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "ArrowRight") travel(index + 1);
    if (event.key === "ArrowLeft") travel(index - 1);
  };

  return (
    <>
      <section className="layer" aria-label="Career">
        {career.map((stop, i) => (
          <article key={stop.id} className="star" data-part="star">
            <span className="star-light" aria-hidden="true" />
            <h3>
              <button
                ref={(element) => {
                  starButtons.current[i] = element;
                }}
                type="button"
                aria-haspopup="dialog"
                onClick={() => open(i)}
              >
                {stop.name}
              </button>
            </h3>
            <p>{stop.summary}</p>
          </article>
        ))}
      </section>

      <dialog
        ref={dialog}
        className="career-view"
        aria-labelledby={`career-${career[index].id}`}
        style={{ "--glow": stopSkies[career[index].id].lights[0] } as CSSProperties}
        onKeyDown={onKeyDown}
        onCancel={(event) => {
          if (!event.cancelable) return;
          event.preventDefault();
          close();
        }}
        onClose={() => {
          getFilm()?.setCovered(false);
          setIsOpen(false);
          starButtons.current[index]?.focus({ preventScroll: true });
        }}
      >
        <canvas ref={aurora} aria-hidden="true" />
        <canvas ref={starfield} aria-hidden="true" />
        <button type="button" className="pill career-close" onClick={close}>
          <CloseIcon className="size-4.5" />
          Close
        </button>

        {/* Every stop is in the page from the start, so search engines can read it too. */}
        {career.map((stop, i) => (
          <CareerPanel
            key={stop.id}
            stop={stop}
            active={i === index}
            register={(element) => {
              panels.current[i] = element;
            }}
          />
        ))}

        <nav className="career-stops" aria-label="Career stops">
          {career.map((stop, i) => (
            <button
              key={stop.id}
              ref={(element) => {
                stopButtons.current[i] = element;
              }}
              type="button"
              aria-current={i === index ? "true" : undefined}
              onClick={() => travel(i)}
            >
              {stop.name}
            </button>
          ))}
        </nav>
      </dialog>
    </>
  );
}

function CareerPanel({
  stop,
  active,
  register,
}: {
  stop: CareerStop;
  active: boolean;
  register: (element: HTMLElement | null) => void;
}) {
  /** Which photo is the large one in front. */
  const [front, setFront] = useState(0);
  const [first, ...others] = stop.details;

  return (
    <article
      ref={register}
      hidden={!active}
      className={`career-panel ${stop.photos.length ? "" : "career-panel-plain"}`}
    >
      {stop.photos.length > 0 && (
        <div className="career-photos">
          {stop.photos.map((photo, i) => (
            <button
              key={photo.alt}
              type="button"
              className="career-photo"
              data-size={i === front ? "large" : "small"}
              style={{ "--ratio": photo.ratio } as CSSProperties}
              onClick={(event) => {
                if (isPhone()) {
                  event.currentTarget.scrollIntoView({
                    behavior: isCalm() ? "instant" : "smooth",
                    inline: "center",
                    block: "nearest",
                  });
                } else {
                  setFront((front + 1) % stop.photos.length);
                }
              }}
            >
              <Image src={photo.image} alt={photo.alt} sizes="(max-width: 760px) 80vw, 40vw" />
            </button>
          ))}
        </div>
      )}
      <div className="career-words">
        <h3 id={`career-${stop.id}`}>{stop.name}</h3>
        <p className="career-role">{stop.role}</p>
        {others.length ? (
          <ul>
            {stop.details.map((detail) => (
              <li key={detail}>{detail}</li>
            ))}
          </ul>
        ) : (
          <p className="career-note">{first}</p>
        )}
        {stop.tools && <p className="career-tools">{stop.tools}</p>}
      </div>
    </article>
  );
}
