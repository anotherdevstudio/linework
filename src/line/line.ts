// The one line geometry, used by the sheet, the replay and the export.
//
// A stroke becomes a centre line with a final width at each point. Any part of that line can then be drawn on its
// own, and it looks the same as it does in the finished stroke.
import { getStrokeOutlinePoints, getStrokePoints, type StrokePoint } from "perfect-freehand";
import type { Pen, Stroke, Take } from "../format/schema";
import { clamp, type XY } from "./geometry";

export const INK = "#1d2027";

export type FullPen = Required<Pen>;
/** Centre line. `pressure` holds the final radius as a share of the pen size. */
export type Line = StrokePoint[];

/** The pen of a stroke, with every setting filled in. */
export function penOf(take: Pick<Take, "render"> | null, stroke: Pick<Stroke, "pen">): FullPen {
  const render = take?.render;
  return {
    size: render?.size ?? 2,
    color: render?.color ?? INK,
    simulatePressure: render?.simulatePressure ?? true,
    thinning: render?.thinning ?? 0.6,
    streamline: render?.streamline ?? 0.5,
    taper: 0,
    ...stroke.pen,
  };
}

export const lengthOf = (line: Line) => line.at(-1)!.runningLength;

export function makeLine(stroke: Stroke, pen: FullPen): Line {
  const { size, thinning, streamline, simulatePressure } = pen;
  const samples = stroke.points.map(([x, y, pressure]) => [x, y, pressure]);
  const all = getStrokePoints(samples, { size, streamline, last: true });
  // perfect-freehand turns a single point into a short line. Here it is a dot.
  const line = samples.length === 1 ? all.slice(0, 1) : all;
  const length = lengthOf(line);
  const taper = Math.min(pen.taper * size, length / 2);

  // Without a real pressure: slow is thick, fast is thin (perfect-freehand's own rule).
  const pressureAt = (before: number, p: StrokePoint) => {
    if (!simulatePressure) return p.pressure;
    const fast = Math.min(1, p.distance / size);
    return Math.min(1, before + (1 - fast - before) * fast * 0.275);
  };

  let pressure = line
    .slice(0, 10)
    .reduce((sum, p) => (sum + pressureAt(sum, p)) / 2, line[0]!.pressure);
  return line.map((p) => {
    pressure = pressureAt(pressure, p);
    const toEnd = Math.min(p.runningLength, length - p.runningLength);
    const open = taper ? Math.min(1, toEnd / taper) : 1;
    const radius = (0.5 - thinning * (0.5 - pressure)) * open * (2 - open);
    return { ...p, pressure: Math.max(0.01, radius) };
  });
}

/** perfect-freehand drops the last 3 units of a line as noise. That is a lot on a sheet of 100. */
const DROPPED_END = 3;

/** Outline of a line, or of a part of one. */
export function outlineOf(line: Line, size: number): XY[] {
  const last = line.at(-1)!;
  const spare = Math.max(0, DROPPED_END - size * 0.2);
  const whole = [...line.slice(0, -1), { ...last, runningLength: last.runningLength + spare }];
  const options = { size, thinning: 1, smoothing: 0.5, simulatePressure: false, last: true };
  const outline: XY[] = getStrokeOutlinePoints(whole, options);
  if (line.length > 1) return outline;
  // A dot is a ring. Starting and ending it halfway between two points keeps `toPath` round at the join.
  const [a, b] = outline as [XY, XY];
  return [[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], ...outline.slice(1), a, b];
}

/** How far along the stroke the hand was at each recorded point, 0 to 1. Null for a dot. */
export function progressOf(stroke: Stroke): number[] | null {
  const points = stroke.points;
  const run = [0];
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1]!, points[i]!];
    run.push(run[i - 1]! + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const length = run.at(-1)!;
  return length ? run.map((v) => v / length) : null;
}

/** The part of the line that was there `ms` after the stroke began. */
export function lineUpTo(stroke: Stroke, line: Line, ms: number): Line {
  const run = progressOf(stroke);
  if (!run) return line;
  const points = stroke.points;
  let i = 1;
  while (i < run.length - 1 && points[i]![3] < ms) i++;
  const [t0, t1] = [points[i - 1]![3], points[i]![3]];
  const done = run[i - 1]! + (run[i]! - run[i - 1]!) * clamp((ms - t0) / (t1 - t0 || 1), 0, 1);

  const at = done * lengthOf(line);
  const next = Math.max(
    1,
    line.findIndex((p) => p.runningLength >= at),
  );
  const [a, b] = [line[next - 1]!, line[next]!];
  const k = (at - a.runningLength) / (b.runningLength - a.runningLength || 1);
  const mix = (from: number, to: number) => from + (to - from) * k;
  const tip: StrokePoint = {
    ...b,
    point: [mix(a.point[0], b.point[0]), mix(a.point[1], b.point[1])],
    pressure: mix(a.pressure, b.pressure),
    runningLength: at,
  };
  return [...line.slice(0, next), tip];
}

const round = (v: number) => String(+v.toFixed(2));
const middle = (a: XY, b: XY) => `${round((a[0] + b[0]) / 2)} ${round((a[1] + b[1]) / 2)}`;

/** Smooth closed SVG path through the outline's midpoints. */
export function toPath(outline: XY[]): string {
  if (outline.length < 4) return "";
  const [a, b, c] = outline as [XY, XY, XY];
  const rest: string[] = [];
  for (let i = 2; i < outline.length - 1; i++) rest.push(middle(outline[i]!, outline[i + 1]!));
  const start = `M${round(a[0])} ${round(a[1])}`;
  return `${start}Q${round(b[0])} ${round(b[1])} ${middle(b, c)}T${rest.join(" ")}Z`;
}
