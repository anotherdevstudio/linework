export type XY = [x: number, y: number];
export type Box = [x0: number, y0: number, x1: number, y1: number];

export const EMPTY_BOX: Box = [Infinity, Infinity, -Infinity, -Infinity];

export const clamp = (value: number, low: number, high: number) =>
  Math.min(high, Math.max(low, value));

export const distance = (a: XY, b: XY) => Math.hypot(b[0] - a[0], b[1] - a[1]);

/** Grows `box` so that it holds every point. */
export const boxAround = (points: XY[], box: Box = EMPTY_BOX): Box =>
  points.reduce<Box>(
    (b, [x, y]) => [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)],
    box,
  );

/** From a point to the nearest place on the segment a-b. */
export function distanceToSegment(p: XY, a: XY, b: XY): number {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const along = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1);
  const k = clamp(along, 0, 1);
  return Math.hypot(p[0] - a[0] - k * dx, p[1] - a[1] - k * dy);
}

/** Drops points that a straight line already covers (Ramer-Douglas-Peucker). */
export function simplify(points: XY[], tolerance: number): XY[] {
  if (points.length < 3) return points;
  const [a, b] = [points[0]!, points.at(-1)!];
  const length = distance(a, b);
  let farthest = 0;
  let at = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const p = points[i]!;
    const cross = Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1]));
    const off = length ? cross / length : distance(a, p);
    if (off > farthest) [farthest, at] = [off, i];
  }
  if (farthest <= tolerance) return [a, b];
  return [
    ...simplify(points.slice(0, at + 1), tolerance).slice(0, -1),
    ...simplify(points.slice(at), tolerance),
  ];
}
