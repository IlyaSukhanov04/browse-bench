import { clamp } from './pixels';

export type Speed = 'slow' | 'medium' | 'fast';

/** Average scroll speed in CSS pixels per second. */
export const SPEEDS: Record<Speed, number> = { slow: 380, medium: 780, fast: 1500 };

/** Seconds between thumb flicks. */
const FLICK = 0.8;
/** How sharply each flick slows down before the next one. */
const DECAY = 3.2;
const DECAY_SPAN = 1 - Math.exp(-DECAY);

/**
 * Distance scrolled after `t` seconds. A thumb does not move at constant speed: every flick
 * starts quickly and coasts, so the feed is only easy to read at the end of each one.
 */
export function scrollOffset(t: number, speed: number): number {
  if (t <= 0) return 0;
  const flicks = Math.floor(t / FLICK);
  const u = t / FLICK - flicks;
  return (flicks + (1 - Math.exp(-DECAY * u)) / DECAY_SPAN) * speed * FLICK;
}

/** Inverse of `scrollOffset`: when a given distance is reached. */
export function timeAtOffset(offset: number, speed: number): number {
  if (offset <= 0) return 0;
  const flicks = offset / (speed * FLICK);
  const whole = Math.floor(flicks);
  return (whole - Math.log(1 - (flicks - whole) * DECAY_SPAN) / DECAY) * FLICK;
}

export interface Exposure {
  /** Seconds until at least half of the image is on screen. */
  enter: number;
  /** Seconds until less than half of it is left. */
  leave: number;
}

/** If the feed ends before the card scrolls off, it stays put this long before the run is over. */
const REST = 1.5;

/** When a card is on screen during a run. `start` and `size` are along the scroll axis. */
export function exposureOf(start: number, size: number, viewport: number, speed: number, maxOffset: number): Exposure {
  const middle = start + size / 2;
  const enter = timeAtOffset(clamp(middle - viewport, 0, maxOffset), speed);
  const leave = middle > maxOffset ? timeAtOffset(maxOffset, speed) + REST : timeAtOffset(middle, speed);
  return { enter, leave };
}

export type Verdict = 'caught' | 'late' | 'early' | 'missed';

export interface Attempt {
  verdict: Verdict;
  /** Seconds from the card appearing to the tap. Null unless it appeared before the tap. */
  reaction: number | null;
  /** Seconds the card was on screen. */
  exposure: number;
}

/** People tap a beat after they see something, so a tap just after the card leaves still counts. */
const GRACE = 0.45;

export function judgeTap(tap: number | null, { enter, leave }: Exposure): Attempt {
  const exposure = leave - enter;
  if (tap === null) return { verdict: 'missed', reaction: null, exposure };
  if (tap < enter) return { verdict: 'early', reaction: null, exposure };
  return { verdict: tap <= leave + GRACE ? 'caught' : 'late', reaction: tap - enter, exposure };
}

export interface RunSummary {
  runs: number;
  caught: number;
  /** Share of runs caught, 0..1. */
  rate: number;
  /** Median reaction over caught runs, in seconds. */
  reaction: number | null;
}

export function summarise(attempts: readonly Attempt[]): RunSummary {
  const times = attempts
    .filter((a) => a.verdict === 'caught')
    .map((a) => a.reaction!)
    .sort((a, b) => a - b);
  const mid = times.length >> 1;
  const reaction = times.length === 0 ? null : times.length % 2 ? times[mid] : (times[mid - 1] + times[mid]) / 2;
  return {
    runs: attempts.length,
    caught: times.length,
    rate: attempts.length === 0 ? 0 : times.length / attempts.length,
    reaction,
  };
}
