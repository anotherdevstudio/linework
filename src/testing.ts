// Small drawings for the tests.
import type { Point, Stroke, Take } from "./format/schema";

export const stroke = (start = 0, ms = 100): Stroke => ({
  start,
  points: [
    [10, 10, 0.5, 0],
    [30, 12, 0.5, ms / 2],
    [60, 10, 0.5, ms],
  ],
});

/** Two strokes of 100 ms, with idle time before the first and a long pause between them. */
export const drawing = (over: Partial<Take> = {}): Take => ({
  id: "t1",
  name: "a",
  duration: 5000,
  strokes: [stroke(400), stroke(2500)],
  ...over,
});

/** One and a half turns that drift to the right, so the line crosses itself. */
export const loop: Stroke = {
  start: 0,
  points: Array.from({ length: 81 }, (_, i): Point => {
    const turn = (i / 80) * Math.PI * 3;
    return [50 + i * 0.2 + 12 * Math.cos(turn), 50 + 12 * Math.sin(turn), 0.5, i * 10];
  }) as Stroke["points"],
};
