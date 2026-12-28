// One stroke that draws itself.
//
// The stroke's outline is uncovered by a mask. The mask is the stroke's centre line, and its dash runs along with the
// recorded time. A line that comes back over itself is cut there. Without the cut, the mask would show the second
// pass during the first.
import { durationOf, type Stroke } from "../format/schema";
import { cutAtReturns } from "../line/cut";
import { boxAround, clamp, distance, simplify, type XY } from "../line/geometry";
import { type FullPen, type Line, lengthOf, outlineOf, progressOf, toPath } from "../line/line";
import { frame, round, TICK, type Timeline } from "./timeline";

export type Markup = { frames: string; masks: string; paths: string };

type Context = {
  name: string;
  stroke: Stroke;
  line: Line;
  pen: FullPen;
  fill: string;
  time: Timeline;
};

/** Both are far below what the eye sees at normal sizes. They keep the file small. */
const SPEED_TOLERANCE = 1.2; // percent
const LINE_TOLERANCE = 0.08; // board units

/** Full width of a mask that covers the line, with a little to spare. */
const maskWidth = (line: Line, size: number) =>
  2 * size * Math.max(...line.map((p) => p.pressure)) + 0.6;

export function animateStroke(context: Context): Markup {
  const { name, stroke, line, pen } = context;
  const progress = progressOf(stroke);
  if (!progress || lengthOf(line) < pen.size / 2) return animateDot(context);

  const hand = handOf(stroke, progress);
  const pieces = cutAtReturns(line, maskWidth(line, pen.size));
  return pieces
    .map((piece, i) =>
      animatePiece({ ...context, name: pieces.length > 1 ? `${name}-${i}` : name }, piece, hand),
    )
    .reduce((all, one) => ({
      frames: all.frames + one.frames,
      masks: all.masks + one.masks,
      paths: all.paths + one.paths,
    }));
}

/** A dot has no line to run along, so it appears. */
function animateDot({ name, stroke, line, pen, fill, time }: Context): Markup {
  const { percent, rewinds, undone } = time;
  const steps = [
    frame([0, percent(stroke.start)], "opacity:0"),
    frame(
      [percent(stroke.start + 1), rewinds ? percent(undone(stroke.start) - 1) : 100],
      "opacity:1",
    ),
  ];
  if (rewinds) steps.push(frame(100, "opacity:0"));
  return {
    frames: `@keyframes ${name}{${steps.join("")}}`,
    masks: "",
    paths: `<path class="m" style="--k:${name}" fill="${fill}" d="${toPath(outlineOf(line, pen.size))}"/>`,
  };
}

type Hand = {
  /** `[ms, percent of the line]`, with only the points where the speed changes. */
  steps: XY[];
  /** When the hand had drawn this percentage of the line, in ms. */
  reached(percent: number): number;
};

function handOf(stroke: Stroke, progress: number[]): Hand {
  const duration = Math.max(1, durationOf(stroke));
  const all = stroke.points.map((p, i): XY => [(p[3] / duration) * 100, progress[i]! * 100]);
  const kept = simplify(all, SPEED_TOLERANCE);
  const toMs = (percent: number) => stroke.start + (percent / 100) * durationOf(stroke);
  return {
    steps: kept.map(([t, done]) => [toMs(t), done]),
    reached(percent) {
      const next = Math.max(
        1,
        kept.findIndex(([, done]) => done >= percent - 1e-6),
      );
      const [a, b] = [kept[next - 1]!, kept[next]!];
      return toMs(a[0] + (b[0] - a[0]) * clamp((percent - a[1]) / (b[1] - a[1] || 1), 0, 1));
    },
  };
}

function animatePiece(
  { name, line: whole, pen, fill, time }: Context,
  piece: Line,
  hand: Hand,
): Markup {
  const width = maskWidth(piece, pen.size);
  const centre = simplify(
    piece.map((p) => p.point),
    LINE_TOLERANCE,
  );
  const length = centre.reduce((sum, p, i) => (i ? sum + distance(centre[i - 1]!, p) : 0), 0);
  const share = (at: number) => (at / lengthOf(whole)) * 100;
  const [from, to] = [share(piece[0]!.runningLength), share(piece.at(-1)!.runningLength)];

  const outline = outlineOf(piece, pen.size);
  const [x0, y0, x1, y1] = boxAround(outline);
  const area = `x="${round(x0 - 0.5)}" y="${round(y0 - 0.5)}" width="${round(x1 - x0 + 1)}" height="${round(y1 - y0 + 1)}"`;
  const dash = `stroke-width="${round(width)}" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="${round(length)} ${round(length + width * 3)}"`;
  const d = `M${centre.map((p) => `${round(p[0])} ${round(p[1])}`).join("L")}`;
  return {
    frames: `@keyframes ${name}{${dashFrames({ from, to, length, width, hand, time })}}`,
    masks: `<mask id="${name}" maskUnits="userSpaceOnUse" ${area}><path class="m" style="--k:${name}" fill="none" stroke="#fff" ${dash} d="${d}"/></mask>`,
    paths: `<path mask="url(#${name})" fill="${fill}" d="${toPath(outline)}"/>`,
  };
}

type Dash = { from: number; to: number; length: number; width: number; hand: Hand; time: Timeline };

function dashFrames({ from, to, length, width, hand, time }: Dash): string {
  const { percent, rewinds, undone } = time;
  const left = (rest: number) => `stroke-dashoffset:${round(rest)}px`;
  // Before its time the dash waits a pen's width before the line, so that its round end does not show.
  const hidden = left(length + width);
  const steps: string[] = [];

  let last = percent(hand.reached(from));
  if (last) {
    steps.push(frame([0, last], hidden));
    last = round(last + TICK, 3);
  }
  steps.push(frame(last, left(length)));

  for (const [ms, done] of hand.steps) {
    const at = percent(ms);
    if (done <= from || done >= to || at <= last) continue;
    steps.push(frame(at, left(length * (1 - (done - from) / (to - from)))));
    last = at;
  }

  const end = Math.max(percent(hand.reached(to)), round(last + TICK, 3));
  if (!rewinds) return steps.join("") + frame(end < 100 ? [end, 100] : 100, left(0));

  const [backFrom, backTo] = [
    percent(undone(hand.reached(to))),
    percent(undone(hand.reached(from))),
  ];
  steps.push(frame([end, Math.max(backFrom, end)], left(0)), frame(backTo, left(length)));
  if (backTo < 100) steps.push(frame([round(Math.min(100, backTo + TICK), 3), 100], hidden));
  return steps.join("");
}
