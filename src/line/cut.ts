import type { StrokePoint } from "perfect-freehand";
import { distanceToSegment, type XY } from "./geometry";
import type { Line } from "./line";

/** Line length, in widths, that may lie close by without counting as a return: a normal bend. */
const BEND = 1.6;

/** Does the step from a to b come within `width` of the line that starts at `from` and ends at `to`? */
function returns(line: Line, from: number, to: number, width: number): boolean {
  const [a, b] = [line[to]!, line[to + 1]!];
  const steps = Math.max(1, Math.ceil(b.distance / (width / 3)));
  const between = (axis: 0 | 1, k: number) =>
    a.point[axis] + ((b.point[axis] - a.point[axis]) * k) / steps;
  for (let k = 1; k <= steps; k++) {
    const here: XY = [between(0, k), between(1, k)];
    const travelled = a.runningLength + (b.distance * k) / steps;
    for (let i = from + 1; i <= to; i++) {
      if (travelled - line[i]!.runningLength <= width * BEND) break;
      if (distanceToSegment(here, line[i - 1]!.point, line[i]!.point) < width) return true;
    }
  }
  return false;
}

/** Cuts a line where it comes back within `width` of itself. Neighbouring pieces share a point. */
export function cutAtReturns(line: Line, width: number): Line[] {
  const pieces: StrokePoint[][] = [];
  let from = 0;
  for (let to = 1; to < line.length - 1; to++) {
    if (!returns(line, from, to, width)) continue;
    pieces.push(line.slice(from, to + 1));
    from = to;
  }
  return [...pieces, line.slice(from)];
}
