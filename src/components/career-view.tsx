"use client";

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
import { createCareerSky, stopSkies, type CareerSky, type CareerSkyStop } from "@/film/career-sky";
import { createCareerStage, type CareerStage } from "@/film/career-stage";
import { getFilm } from "@/film/current-film";
import { PHONE_BREAKPOINT } from "@/film/types";
import { CloseIcon } from "./icons";

const isPhone = () => window.innerWidth <= PHONE_BREAKPOINT;
const isCalm = () => getFilm()?.isCalm() ?? false;
const skyFor = (index: number): CareerSkyStop => ({
  id: career[index].id,
  index,
  words: career[index].photos.length ? "right" : "left",
});

/** The stars, and the full-screen view that opens from them. */
export function CareerView() {
  const dialog = useRef<HTMLDialogElement>(null);
  const aurora = useRef<HTMLCanvasElement>(null);
  const starfield = useRef<HTMLCanvasElement>(null);
  const starButtons = useRef<(HTMLButtonElement | null)[]>([]);
  const stopButtons = useRef<(HTMLButtonElement | null)[]>([]);
  const panels = useRef<(HTMLElement | null)[]>([]);
  const traveller = useRef<HTMLSpanElement>(null);
  const sky = useRef<CareerSky | null>(null);
  const stage = useRef<CareerStage | null>(null);
  const closing = useRef(false);
  /** The stop the view was opened on. */
  const firstStop = useRef(0);

  const [index, setIndex] = useState(0);
  const [isOpen, setIsOpen] = useState(false);

  /** The view opens out of the star it belongs to, and closes back into it. */
  const starCenter = useCallback((i: number) => {
    const box = starButtons.current[i]!.closest(".star")!.getBoundingClientRect();
    return { x: box.x + 11, y: box.y + 11 };
  }, []);

  const open = (i: number) => {
    firstStop.current = i;
    setIndex(i);
    setIsOpen(true);
  };

  const travel = (i: number) => {
    if (i === index || !career[i]) return;
    setIndex(i);
    stage.current?.travel(i);
    sky.current?.travel(skyFor(i));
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

  // One loop moves everything while the view is open: the sky, the photos, the words and the
  // light on the line below, so they always travel together.
  useEffect(() => {
    if (!isOpen) return;
    const element = dialog.current!;
    const start = firstStop.current;
    const currentSky = (sky.current ??= createCareerSky(aurora.current!, starfield.current!));
    const currentStage = (stage.current ??= createCareerStage(
      panels.current.filter((panel) => panel !== null),
    ));
    const row = traveller.current!.parentElement!;
    let rowWidth = 0;
    const resize = () => {
      const view = { width: window.innerWidth, height: window.innerHeight, phone: isPhone() };
      currentSky.resize(view);
      currentStage.resize(view);
      rowWidth = row.clientWidth;
    };
    resize();
    currentSky.open(skyFor(start));
    currentStage.open(start);
    window.addEventListener("resize", resize);
    // Get every photo ready now, so none has to be unpacked in the middle of a flight.
    element.querySelectorAll("img").forEach((image) => {
      image.loading = "eager";
      image.decode().catch(() => undefined);
    });

    let request = 0;
    let last = 0;
    const draw = (now: number) => {
      request = requestAnimationFrame(draw);
      const elapsed = last ? now - last : 0;
      last = now;
      const calm = isCalm();
      const pointer = isPhone()
        ? { x: calm ? 0 : Math.sin(now / 3300) * 0.2, y: 0 }
        : (getFilm()?.pointer() ?? { x: 0, y: 0 });
      const place = currentSky.draw(elapsed, pointer, calm);
      currentStage.draw(Math.min(elapsed, 60) / 1000, pointer, calm);
      traveller.current!.style.transform = `translate3d(${((place + 0.5) / career.length) * rowWidth}px, 0, 0)`;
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
      stage.current = null;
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
            onSwap={() => stage.current?.swapPhotos(i)}
            register={(element) => {
              panels.current[i] = element;
            }}
          />
        ))}

        <nav className="career-stops" aria-label="Career stops">
          <span ref={traveller} className="career-traveller" aria-hidden="true" />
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
  onSwap,
  register,
}: {
  stop: CareerStop;
  active: boolean;
  onSwap: () => void;
  register: (element: HTMLElement | null) => void;
}) {
  const [first, ...others] = stop.details;
  const pictures = stop.photos.map((photo) => (
    <Image
      key={photo.alt}
      src={photo.image}
      alt={photo.alt}
      sizes="(max-width: 760px) 90vw, 42vw"
      draggable={false}
    />
  ));
  const frame = (i: number) => ({
    className: "career-photo",
    "data-ratio": stop.photos[i].ratio,
    "data-size": i ? "small" : "large",
    style: { "--ratio": stop.photos[i].ratio } as CSSProperties,
  });

  return (
    <article
      ref={register}
      inert={!active}
      className={`career-panel ${stop.photos.length ? "" : "career-panel-plain"}`}
      style={{ "--glow": stopSkies[stop.id].lights[0] } as CSSProperties}
    >
      {pictures.length > 0 && (
        <div className="career-photos">
          {pictures.length === 1 ? (
            <div {...frame(0)}>{pictures[0]}</div>
          ) : (
            pictures.map((picture, i) => (
              <button
                key={picture.key}
                type="button"
                {...frame(i)}
                onClick={(event) => {
                  if (!isPhone()) return onSwap();
                  event.currentTarget.scrollIntoView({
                    behavior: isCalm() ? "instant" : "smooth",
                    inline: "center",
                    block: "nearest",
                  });
                }}
              >
                {picture}
              </button>
            ))
          )}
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
