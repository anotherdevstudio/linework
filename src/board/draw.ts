import type { Stroke, Take } from "../format/schema";
import { durationOf } from "../format/schema";
import {
  type FullPen,
  type Line,
  lineUpTo,
  makeLine,
  outlineOf,
  penOf,
  toPath,
} from "../line/line";

type Cached = { key: string; line: Line; path?: Path2D };
const cache = new WeakMap<Stroke, Cached>();

function cached(stroke: Stroke, pen: FullPen): Cached {
  const key = [pen.size, pen.thinning, pen.taper, pen.streamline, pen.simulatePressure].join();
  const hit = cache.get(stroke);
  if (hit?.key === key) return hit;
  const made: Cached = { key, line: makeLine(stroke, pen) };
  cache.set(stroke, made);
  return made;
}

const pathOf = (line: Line, size: number) => new Path2D(toPath(outlineOf(line, size)));

type DrawOptions = {
  /** Pixels for one board unit. */
  scale: number;
  /** Moment of the replay in ms. Without it, everything is drawn. */
  at?: number;
  /** Shows this stroke in full and fades the others. */
  focus?: number | null;
};

export function drawStrokes(
  ctx: CanvasRenderingContext2D,
  take: Pick<Take, "render"> | null,
  strokes: Stroke[],
  { scale, at = Infinity, focus = null }: DrawOptions,
) {
  ctx.save();
  ctx.scale(scale, scale);
  strokes.forEach((stroke, i) => {
    if (stroke.start > at) return;
    const pen = penOf(take, stroke);
    const entry = cached(stroke, pen);
    const elapsed = at - stroke.start;
    ctx.globalAlpha = focus === null || focus === i ? 1 : 0.22;
    ctx.fillStyle = pen.color;
    if (elapsed >= durationOf(stroke)) {
      entry.path ??= pathOf(entry.line, pen.size);
      ctx.fill(entry.path);
    } else ctx.fill(pathOf(lineUpTo(stroke, entry.line, elapsed), pen.size));
  });
  ctx.restore();
}
