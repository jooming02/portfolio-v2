import { site } from "@/config/site";
import { PALM_COUNT } from "@/film/palms";

/** The name is split so he can stand in the gap. */
const LINES = ["Lau Joo", "Ming"];

export function Title() {
  return (
    <>
      <h1 className="title" aria-label={site.name}>
        {LINES.map((line) => (
          <span key={line} data-part="title-line" aria-hidden="true">
            {line}
          </span>
        ))}
      </h1>
      <div className="title-reflections" data-part="title-reflections" aria-hidden="true">
        {LINES.map((line) => (
          <span key={line} data-part="title-reflection">
            {line}
          </span>
        ))}
      </div>
    </>
  );
}

/** He stands between the far layer (boats and birds) and the near one (light, leaves, grass). */
export function Person() {
  return (
    <>
      <canvas
        className="portrait"
        data-part="portrait"
        role="img"
        aria-label="Lau Joo Ming standing by the sea in sunglasses and a white shirt, his glasses hanging from the collar"
      />
      <canvas className="rays" data-part="rays" aria-hidden="true" />
      {Array.from({ length: PALM_COUNT }, (_, i) => (
        <canvas key={i} className="palm" data-part="palm" aria-hidden="true" />
      ))}
      <canvas className="grass" data-part="grass" aria-hidden="true" />
    </>
  );
}

export function Intro() {
  return (
    <div className="scene intro" data-scene="intro">
      <p className="intro-lead">
        {site.role} at {site.company}
      </p>
      <p>I build software end to end, from React interfaces to .NET services.</p>
      <p className="mt-3 text-[15px] phone:pr-8">
        <span className="hidden [@media(hover:hover)]:inline">
          Move your pointer to steer the sun, then scroll.
        </span>
        <span className="[@media(hover:hover)]:hidden">Scroll to let the sun set.</span>
      </p>
    </div>
  );
}

export function Story() {
  return (
    <div className="scene story" data-scene="story">
      <h2>I started with the interface. Then I wanted to know what was behind it.</h2>
      <p>
        That took me from a design-heavy internship at Sunway, to .NET systems at Public Bank, to
        Tencent, where I was the main frontend contributor to a strategy dashboard with over
        1,000&nbsp;commits.
      </p>
    </div>
  );
}
