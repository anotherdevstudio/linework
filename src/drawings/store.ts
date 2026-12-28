// The app's state: one plain object, replaced on every change. `actions.ts` holds everything that changes it.
import { useSyncExternalStore } from "react";
import { type Board, boardOf, type Take } from "../format/schema";
import { penOf } from "../line/line";
import { FIRST_PEN, type PenChoice, SHAPES, type Shape } from "./presets";

export type Playback = {
  playing: boolean;
  loop: boolean;
  /** Moment of the replay in ms. Infinity shows the whole drawing. */
  at: number;
};

/** What undo and redo bring back. */
export type Snapshot = {
  takes: Take[];
  /** Id of the open drawing. Null is a blank sheet. */
  current: string | null;
};

export type State = Snapshot & {
  /** The selected stroke of the open drawing. */
  focus: number | null;
  playback: Playback;
  /** The pen of the next stroke. */
  pen: PenChoice;
  /** The shape of the next blank sheet. */
  shape: Shape;
  past: Snapshot[];
  future: Snapshot[];
  /** Saved drawings are loaded. */
  hydrated: boolean;
  /** The browser refuses to store the drawings. */
  unsaved: boolean;
};

const initial = (): State => ({
  takes: [],
  current: null,
  focus: null,
  playback: { playing: false, loop: false, at: Infinity },
  pen: FIRST_PEN,
  shape: "square",
  past: [],
  future: [],
  hydrated: false,
  unsaved: false,
});

let state = initial();
const listeners = new Set<() => void>();

export const getState = () => state;

export function setState(next: Partial<State>) {
  state = { ...state, ...next };
  for (const listener of listeners) listener();
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const resetStore = () => setState(initial());

/** Reads a part of the state. `pick` must return a value that stays the same until it changes. */
export const useLinework = <T>(pick: (s: State) => T): T =>
  useSyncExternalStore(subscribe, () => pick(state));

export const currentTake = (s: State): Take | null =>
  s.takes.find((t) => t.id === s.current) ?? null;

export function shownBoard(s: State): Board {
  const take = currentTake(s);
  return take ? boardOf(take) : SHAPES[s.shape].board;
}

/** The pen that the tools show: the selected stroke's, or the next one's. */
export function shownPen(s: State): Required<PenChoice> {
  const take = currentTake(s);
  const selected = s.focus === null ? undefined : take?.strokes[s.focus];
  return selected
    ? penOf(take, selected)
    : penOf(null, { pen: { simulatePressure: true, ...s.pen } });
}
