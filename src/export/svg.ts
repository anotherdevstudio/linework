import { type Board, boardOf, type Take } from "../format/schema";
import { type Box, boxAround, EMPTY_BOX } from "../line/geometry";
import { makeLine, outlineOf, penOf, toPath } from "../line/line";
import { played } from "../line/timing";
import { onDark } from "./colour";
import { DEFAULTS, type SvgOptions } from "./options";
import { animateStroke } from "./stroke";
import { frame, round, type Timeline, timelineOf } from "./timeline";

export const DARK_PAGE = "@media(prefers-color-scheme:dark)";
const CALM_PAGE = "@media(prefers-reduced-motion:reduce)";

/** Pixels for one board unit in the file's own size. */
const FILE_SCALE = 4;

const escapeAttribute = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

/** A drawing as one SVG: still, or drawing itself at the speed of the hand. It needs no script. */
export function toSvg(take: Take, choices: Partial<SvgOptions> = {}): string {
  const options = { ...DEFAULTS, ...choices };
  const { play, colour, crop } = options;
  // These two show the finished drawing already.
  const ghost = play === "still" || play === "hover" ? 0 : options.ghost;
  const id = idOf(take, options);
  const time = timelineOf(take, options);
  const colours = new Set<string>();
  let box = EMPTY_BOX;
  let frames = "";
  let masks = "";
  let paths = "";
  let finished = "";

  played(take).strokes.forEach((stroke, i) => {
    const pen = penOf(take, stroke);
    const line = makeLine(stroke, pen);
    const outline = outlineOf(line, pen.size);
    const fill = colour === "text" ? "currentColor" : pen.color;
    box = boxAround(outline, box);
    colours.add(fill);
    finished += `<path fill="${fill}" d="${toPath(outline)}"/>`;
    if (play === "still") return;
    const part = animateStroke({ name: `${id}-${i}`, stroke, line, pen, fill, time });
    frames += part.frames;
    masks += part.masks;
    paths += part.paths;
  });

  const view = crop ? cropTo(boardOf(take), box) : wholeOf(boardOf(take));
  const [width, height] = [view[2]!, view[3]!].map((v) => Math.round(v * FILE_SCALE));

  const css =
    (play === "still" ? "" : motionCss(id, frames, time, options)) +
    (colour === "adaptive" ? darkCss(id, colours) : "");
  const fade = time.fades ? ` style="--k:${id}-out"` : "";
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" id="${id}" viewBox="${view.map((v) => round(v)).join(" ")}" width="${width}" height="${height}" role="img" aria-label="${escapeAttribute(take.name)}">`,
    css && `<style>${css}</style>`,
    masks && `<defs>${masks}</defs>`,
    ghost > 0 ? `<g opacity="${round(ghost)}">${finished}</g>` : "",
    `<g class="d${time.fades ? " m" : ""}"${fade}>${play === "still" ? finished : paths}</g>`,
    "</svg>",
  ].join("");
}

type View = [x: number, y: number, width: number, height: number];

const wholeOf = ({ width, height }: Board): View => [0, 0, width, height];

/** The drawing with a small edge. Ink that went over the edge of the sheet is cut there, as it is on the screen. */
function cropTo(board: Board, [x0, y0, x1, y1]: Box): View {
  const [left, top] = [Math.max(0, x0 - 1), Math.max(0, y0 - 1)];
  const [right, bottom] = [Math.min(board.width, x1 + 1), Math.min(board.height, y1 + 1)];
  return left < right && top < bottom ? [left, top, right - left, bottom - top] : wholeOf(board);
}

/** Two drawings, or two versions of one, must not share an id: on one page they would use each other's masks. */
function idOf(take: Take, options: SvgOptions): string {
  let hash = 0;
  for (const c of JSON.stringify([options, take.render, played(take).strokes]))
    hash = (hash * 31 + c.charCodeAt(0)) >>> 0;
  return `lw-${take.id.replace(/[^a-z0-9]/gi, "")}-${hash.toString(36)}`;
}

/** `.m` is a part that moves, `.d` is the whole moving drawing. */
function motionCss(
  id: string,
  strokes: string,
  time: Timeline,
  { play, delay }: SvgOptions,
): string {
  const fade = time.fades
    ? `@keyframes ${id}-out{${frame([0, time.percent(time.fadeFrom)], "opacity:1")}${frame(100, "opacity:0")}}`
    : "";
  const wait = delay && play !== "hover" ? `${round(delay / 1000)}s ` : "";
  const repeat = play === "loop" ? "infinite " : "";
  const run = `.m{animation:var(--k) ${round(time.total / 1000)}s linear ${wait}${repeat}both}`;
  const start = {
    hover: `#${id}:hover ${run}`,
    view: `#${id}.wait .d{opacity:0}#${id}.play ${run}`,
  };
  // Without motion there is nothing to wait for.
  const shown = play === "view" ? `#${id} .d{opacity:1!important}` : "";
  const rule = play === "hover" || play === "view" ? start[play] : `#${id} ${run}`;
  return `${strokes}${fade}${rule}${CALM_PAGE}{#${id} .m{animation:none!important}${shown}}`;
}

function darkCss(id: string, colours: Set<string>): string {
  const rules = [...colours]
    .filter((c) => onDark(c) !== c)
    .map((c) => `#${id} [fill="${c}"]{fill:${onDark(c)}}`);
  return rules.length ? `${DARK_PAGE}{${rules.join("")}}` : "";
}
