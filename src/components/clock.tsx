import { clockTime, partOfDay, sections } from "@/film/timeline";

export function Clock() {
  return (
    <div className="clock">
      <span data-part="clock">{clockTime(sections[0])}</span>
      <small data-part="day-label">{partOfDay(sections[0])}</small>
      <button type="button" data-part="pause" aria-pressed="false">
        Pause motion
      </button>
    </div>
  );
}
