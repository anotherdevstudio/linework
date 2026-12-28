// Pointer events to a lossless stroke in board units. One clock: the events' own `timeStamp`.
import type { Board, Point, Stroke } from "../format/schema";

/** The part of a PointerEvent that is recorded. */
export type PointerSample = {
  pointerType: string;
  pressure: number;
  tiltX: number;
  tiltY: number;
  timeStamp: number;
  offsetX: number;
  offsetY: number;
  getCoalescedEvents?(): PointerSample[];
};

/** The sheet's size on the screen. It is passed with each event, because it can change during a stroke. */
export type ScreenSize = { width: number; height: number };

export type StrokeRecording = {
  move(event: PointerSample, screen: ScreenSize): void;
  /** Adds the last point and returns the finished stroke. */
  finish(event: PointerSample, screen: ScreenSize): Stroke;
  soFar(): Stroke;
};

export const toBoard = (
  x: number,
  y: number,
  screen: ScreenSize,
  board: Board,
): [number, number] => [(x / screen.width) * board.width, (y / screen.height) * board.height];

/** Only a pen has a real pressure. Some pens report 0 on contact. */
const pressureOf = ({ pointerType, pressure }: Pick<PointerSample, "pointerType" | "pressure">) =>
  pointerType !== "pen" || pressure === 0 ? 0.5 : pressure;

/**
 * Gives every sample its own time where the device repeated one.
 * A run of equal times is spread evenly after the time before it, and its last sample keeps the real time:
 *   [0, 5, 5, 5, 20] becomes [0, 5/3, 10/3, 5, 20]
 * A run at the start keeps its first time and is spread toward the next one:
 *   [0, 0, 0, 9] becomes [0, 3, 6, 9]
 * A time that goes backwards counts as a repeat. If all times are equal, nothing changes.
 */
export function spreadEqualTimes(times: number[]): number[] {
  let max = -Infinity;
  const out = times.map((t) => {
    max = Math.max(max, t);
    return max;
  });
  let first = 0;
  while (first < out.length) {
    let last = first;
    while (out[last + 1] === out[first]) last++;
    const count = last - first + 1;
    const time = out[first]!;
    const before = out[first - 1];
    const after = out[last + 1];
    for (let i = 0; i < count; i++) {
      if (before !== undefined) out[first + i] = before + ((time - before) * (i + 1)) / count;
      else if (after !== undefined) out[first + i] = time + ((after - time) * i) / count;
    }
    out[last] = before === undefined ? out[last]! : time;
    first = last + 1;
  }
  return out;
}

export function recordStroke(
  first: PointerSample,
  screen: ScreenSize,
  board: Board,
): StrokeRecording {
  const read = (s: PointerSample, size: ScreenSize): Point => [
    ...toBoard(s.offsetX, s.offsetY, size, board),
    pressureOf(s),
    s.timeStamp - first.timeStamp,
  ];
  const points: Stroke["points"] = [read(first, screen)];
  const tilt: [number, number][] = [[first.tiltX, first.tiltY]];
  const add = (s: PointerSample, size: ScreenSize) => {
    points.push(read(s, size));
    tilt.push([s.tiltX, s.tiltY]);
  };

  return {
    move(event, size) {
      const samples = event.getCoalescedEvents?.() ?? [];
      for (const s of samples.length ? samples : [event]) add(s, size);
    },
    finish(event, size) {
      const last = points.at(-1)!;
      const [x, y] = toBoard(event.offsetX, event.offsetY, size, board);
      if (last[0] !== x || last[1] !== y) {
        // A lifted pen reports no pressure, so the last real one stays.
        points.push([x, y, last[2], event.timeStamp - first.timeStamp]);
        tilt.push(tilt.at(-1)!);
      }
      const times = spreadEqualTimes(points.map((p) => p[3]));
      points.forEach((p, i) => {
        p[3] = times[i]!;
      });
      const tilted = tilt.some(([tx, ty]) => tx !== 0 || ty !== 0);
      return { start: 0, points, ...(tilted ? { tilt } : {}) };
    },
    soFar: () => ({ start: 0, points: [...points] }),
  };
}
