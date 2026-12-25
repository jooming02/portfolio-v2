import { career } from "@/content/career";
import { CareerView } from "./career-view";

const COUNT_WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight"];

export function Career() {
  const count = COUNT_WORDS[career.length] ?? String(career.length);

  return (
    <>
      <svg className="constellation" data-part="constellation" aria-hidden="true">
        <path
          data-part="constellation-line"
          fill="none"
          stroke="#ffe6bf"
          strokeWidth="1.4"
          strokeOpacity=".75"
          pathLength="1"
          strokeDasharray="1 1"
          strokeDashoffset="1"
        />
      </svg>
      <div className="scene career-title" data-scene="career-title">
        <h2 className="scene-title">{count} stops so far</h2>
        <p>Open any stop for the full story.</p>
      </div>
      <CareerView />
    </>
  );
}
