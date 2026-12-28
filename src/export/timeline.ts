// The shared clock of one exported animation. Every part of the drawing runs for the whole round, so a loop stays
// in step.

import type { Take } from "../format/schema";
import { played } from "../line/timing";
import type { SvgOptions } from "./options";

const FADE = 500;
/** The smallest step between two keyframes, in percent. */
export const TICK = 0.001;

export type Timeline = {
  /** Length of one round in ms. */
  total: number;
  rewinds: boolean;
  fades: boolean;
  /** Where the finished drawing starts to fade, in ms. */
  fadeFrom: number;
  /** A moment as a percentage of the round. */
  percent(ms: number): number;
  /** When a rewind reaches a moment of the drawing again. */
  undone(ms: number): number;
};

export const round = (value: number, digits = 2) => +value.toFixed(digits);

export function timelineOf(take: Take, { play, rest, ending }: SvgOptions): Timeline {
  const duration = Math.max(1, played(take).duration);
  const rewinds = play === "loop" && ending === "rewind";
  const fades = play === "loop" && ending === "fade";
  const back = rewinds ? Math.min(1500, Math.max(300, duration * 0.4)) : fades ? FADE : 0;
  const total = duration + (play === "loop" ? rest : 0) + back;
  return {
    total,
    rewinds,
    fades,
    fadeFrom: total - back,
    percent: (ms) => round(Math.min(100, (ms / total) * 100), 3),
    undone: (ms) => total - (ms / duration) * back,
  };
}

/** A keyframe: one or more percentages with the same declaration. */
export const frame = (at: number | number[], css: string) =>
  `${[at]
    .flat()
    .map((v) => `${v}%`)
    .join()}{${css}}`;
