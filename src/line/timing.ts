// From what was recorded to what is played. Speed and pauses are settings on top: the recording never changes.
import { durationOf, type Point, type Stroke, type Take } from "../format/schema";
import { clamp } from "./geometry";

export const MIN_SCALE = 0.25;
export const MAX_SCALE = 4;

/** End of the last stroke, in ms from the start of the drawing. */
export const lastEnd = (take: Take) =>
  take.strokes.reduce((end, s) => Math.max(end, s.start + durationOf(s)), 0);

/**
 * The pause before a stroke, in recorded ms: set by hand, or as drawn and cut to `maxPause`.
 * Strokes that overlap in a file play one after the other.
 */
export function pauseBefore(take: Take, index: number): number {
  const stroke = take.strokes[index];
  const before = take.strokes[index - 1];
  if (!stroke || !before) return 0;
  const drawn = stroke.start - before.start - durationOf(before);
  return stroke.pause ?? clamp(drawn, 0, take.maxPause ?? Infinity);
}

export type Played = { strokes: Stroke[]; duration: number };

const cache = new WeakMap<Take, Played>();

/** The drawing as it plays: no idle time at either end, pauses and speed applied. */
export function played(take: Take): Played {
  const hit = cache.get(take);
  if (hit) return hit;
  const speed = take.timeScale ?? 1;
  let now = 0;
  const strokes = take.strokes.map((stroke, i) => {
    const start = now + pauseBefore(take, i);
    now = start + durationOf(stroke);
    if (speed === 1 && start === stroke.start) return stroke;
    const points = stroke.points.map(([x, y, p, t]): Point => [x, y, p, t / speed]);
    return { ...stroke, start: start / speed, points: points as Stroke["points"] };
  });
  const result = { strokes, duration: now / speed };
  cache.set(take, result);
  return result;
}

export function withSpeed(take: Take, speed: number): Take {
  const { timeScale: _, ...rest } = take;
  const next = clamp(speed, MIN_SCALE, MAX_SCALE);
  return next === 1 ? rest : { ...rest, timeScale: next };
}

/** `undefined` keeps the pauses as they were drawn. */
export function withPause(take: Take, maxPause: number | undefined): Take {
  const { maxPause: _, ...rest } = take;
  return maxPause === undefined ? rest : { ...rest, maxPause };
}

/** `undefined` gives the stroke the same rule as the others. */
export function withStrokePause(take: Take, index: number, pause: number | undefined): Take {
  const strokes = take.strokes.map((stroke, i) => {
    if (i !== index) return stroke;
    const { pause: _, ...rest } = stroke;
    return pause === undefined ? rest : { ...rest, pause };
  });
  return { ...take, strokes };
}
