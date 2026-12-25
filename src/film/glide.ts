/**
 * A value that glides to its goal: it starts gently, slows down gently, and never overshoots.
 * The goal can change at any moment and it carries on from where it is, so nothing ever jumps.
 */
export class Glide {
  velocity = 0;
  goal: number;

  constructor(
    public value: number,
    /** Higher is quicker. 5 takes about a second. */
    private readonly speed = 5,
  ) {
    this.goal = value;
  }

  /** Puts it somewhere at once, standing still. */
  place(value: number, goal = value) {
    this.value = value;
    this.goal = goal;
    this.velocity = 0;
  }

  step(seconds: number) {
    const distance = this.value - this.goal;
    const push = (this.velocity + this.speed * distance) * seconds;
    const fade = Math.exp(-this.speed * seconds);
    this.velocity = (this.velocity - this.speed * push) * fade;
    this.value = this.goal + (distance + push) * fade;
    return this.value;
  }

  /** The fastest this glide moves over a distance of 1. */
  get topSpeed() {
    return this.speed / Math.E;
  }
}

/** How quickly the career view travels from one stop to the next. */
export const TRAVEL_SPEED = 4.6;
