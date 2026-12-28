import { restoreTimeScale } from "../format/decode";
import { type Board, type Stroke, safeText, type Take } from "../format/schema";
import { penOf } from "../line/line";
import { lastEnd, played, withPause, withSpeed, withStrokePause } from "../line/timing";
import { LONGEST_PAUSE, type PenChoice, SHAPES, type Shape } from "./presets";
import { currentTake, getState, type Snapshot, type State, setState } from "./store";

const HISTORY = 100;
const DEFAULT_PAUSE = 300;
/** Rest between two rounds of the replay in the app. */
const LOOP_REST = 900;
const SAME_EDIT = 700;

// ---- history ----

const snapshot = ({ takes, current }: State): Snapshot => ({ takes, current });

/** Nothing plays, nothing is selected, the whole drawing shows. */
const atRest = () => ({
  focus: null,
  playback: { ...getState().playback, playing: false, at: Infinity },
});

function commit(next: Partial<Snapshot>, extra: Partial<State> = {}) {
  const state = getState();
  const past = [...state.past, snapshot(state)].slice(-HISTORY);
  setState({ ...atRest(), past, future: [], ...next, ...extra });
}

let lastEdit: { key: string; time: number; result: Take | null } = {
  key: "",
  time: 0,
  result: null,
};

/**
 * Changes the open drawing. Edits with the same `key` that directly follow each other are one step back, for
 * example one drag of a slider.
 */
function edit(change: (take: Take) => Take, key = "") {
  const state = getState();
  const take = currentTake(state);
  if (!take) return;
  const next = change(take);
  if (next === take) return;
  const time = Date.now();
  const continues =
    key !== "" &&
    key === lastEdit.key &&
    take === lastEdit.result &&
    time - lastEdit.time < SAME_EDIT;
  lastEdit = { key, time, result: next };
  const takes = state.takes.map((t) => (t === take ? next : t));
  commit({ takes }, continues ? { past: state.past } : {});
}

/** Changes the selected stroke's part of the drawing, and keeps it selected. */
function editSelected(change: (take: Take, index: number) => Take, key: string) {
  const { focus } = getState();
  if (focus === null) return;
  edit((take) => change(take, focus), `${key}-${focus}`);
  setState({ focus });
}

/** Shows the drawing that the step changes, even when another one is open. */
function goTo(to: Snapshot, history: Pick<State, "past" | "future">) {
  const { takes } = getState();
  const changed = to.takes.find((t) => !takes.includes(t));
  setState({ ...atRest(), ...to, current: changed?.id ?? to.current, ...history });
}

function undo() {
  const state = getState();
  const to = state.past.at(-1);
  if (to) goTo(to, { past: state.past.slice(0, -1), future: [snapshot(state), ...state.future] });
}

function redo() {
  const state = getState();
  const [to, ...future] = state.future;
  if (to) goTo(to, { past: [...state.past, snapshot(state)], future });
}

// ---- drawings ----

const withStrokes = (take: Take, strokes: Stroke[]): Take => {
  const next = { ...take, strokes };
  return { ...next, duration: Math.round(lastEnd(next)) };
};

/** `<base>-<n>` with the smallest n that is free. */
function nextName(names: Iterable<string>, base = "drawing"): string {
  const used = new Set(names);
  let n = 1;
  while (used.has(`${base}-${n}`)) n++;
  return `${base}-${n}`;
}

const newId = () => `t${crypto.randomUUID().slice(0, 8)}`;
const copyName = (names: Iterable<string>, name: string) =>
  nextName(names, name.replace(/-\d+$/, ""));

/** An empty sheet. The drawing exists from its first stroke. */
const blank = () => setState({ ...atRest(), current: null });
const open = (id: string) => setState({ ...atRest(), current: id });
const setShape = (shape: Shape) => setState({ ...atRest(), shape, current: null });

function remove(id: string) {
  const { takes, current } = getState();
  const index = takes.findIndex((t) => t.id === id);
  if (index < 0) return;
  const left = takes.filter((t) => t.id !== id);
  const neighbour = left[Math.min(index, left.length - 1)]?.id ?? null;
  commit({ takes: left, current: current === id ? neighbour : current });
}

function duplicate(id: string) {
  const { takes } = getState();
  const take = takes.find((t) => t.id === id);
  if (!take) return;
  const copy = {
    ...take,
    id: newId(),
    name: copyName(
      takes.map((t) => t.name),
      take.name,
    ),
  };
  commit({ takes: [...takes, copy], current: copy.id });
}

function rename(name: string) {
  const next = safeText(name).trim();
  if (next) edit((take) => (take.name === next ? take : { ...take, name: next }));
}

/** Adds drawings from a file and opens the first one. */
function add(incoming: Take[], fileBoard?: Board) {
  const { takes } = getState();
  const names = new Set(takes.map((t) => t.name));
  const added = incoming
    .filter((t) => t.strokes.length > 0)
    .map((take): Take => {
      const name = names.has(take.name) ? copyName(names, take.name) : take.name;
      names.add(name);
      const board = take.board ?? fileBoard;
      return { ...restoreTimeScale(take), id: newId(), name, ...(board && { board }) };
    });
  if (added[0]) commit({ takes: [...takes, ...added], current: added[0].id });
}

// ---- strokes ----

/** Adds a drawn stroke to the open drawing, or starts one. `gap` is the pause before it, in ms. */
function addStroke(drawn: Stroke, simulatePressure: boolean, gap: number) {
  const { takes, pen, shape } = getState();
  const stroke = { ...drawn, start: 0, pen: { ...pen, simulatePressure } };
  if (currentTake(getState())) {
    const pause = Math.min(Math.max(gap, 0), LONGEST_PAUSE);
    edit((take) => {
      const start = Math.round(lastEnd(take) + pause);
      return withStrokes(take, [...take.strokes, { ...stroke, start }]);
    });
    return;
  }
  const take: Take = {
    id: newId(),
    name: nextName(takes.map((t) => t.name)),
    strokes: [],
    duration: 0,
    maxPause: DEFAULT_PAUSE,
    board: SHAPES[shape].board,
  };
  commit({ takes: [...takes, withStrokes(take, [stroke])], current: take.id });
}

/** The gap that the stroke leaves closes, so removing one never adds a wait. */
function dropStroke(index: number) {
  const take = currentTake(getState());
  const gone = take?.strokes[index];
  if (!take || !gone) return;
  if (take.strokes.length === 1) {
    remove(take.id);
    return;
  }
  const shift = (take.strokes[index + 1]?.start ?? gone.start) - gone.start;
  const before = take.strokes.slice(0, index);
  const after = take.strokes.slice(index + 1).map((s) => ({ ...s, start: s.start - shift }));
  edit((t) => withStrokes(t, [...before, ...after]));
}

/** Changes the next stroke's pen, and the selected stroke's if there is one. */
function setPen(change: Partial<PenChoice>) {
  setState({ pen: { ...getState().pen, ...change } });
  editSelected((take, index) => {
    const strokes = take.strokes.map((stroke, i) =>
      i === index ? { ...stroke, pen: { ...penOf(take, stroke), ...change } } : stroke,
    );
    return { ...take, strokes };
  }, "pen");
}

/** Pause before the selected stroke, in ms. `undefined` follows the drawing's pauses again. */
const setStrokePause = (pause: number | undefined) =>
  editSelected((take, index) => withStrokePause(take, index, pause), "stroke-pause");
/** Longest pause between strokes, in ms. `undefined` keeps them as drawn. */
const setPause = (pause: number | undefined) => edit((take) => withPause(take, pause), "pause");
const setSpeed = (speed: number) => edit((take) => withSpeed(take, speed), "speed");

function select(index: number | null) {
  setState({ ...atRest(), focus: index });
}

// ---- replay ----

function setPlayback(change: Partial<State["playback"]>) {
  setState({ playback: { ...getState().playback, ...change } });
}

const pause = () => setPlayback({ playing: false });

function play() {
  const state = getState();
  const take = currentTake(state);
  if (!take) return;
  const over = state.playback.at >= played(take).duration;
  setState({ focus: null });
  setPlayback({ playing: true, ...(over && { at: 0 }) });
}

const toggle = () => (getState().playback.playing ? pause() : play());

function seek(at: number) {
  setState({ focus: null });
  setPlayback({ playing: false, at });
}

/** Moves the replay on by one frame. */
function advance(ms: number) {
  const { playback, ...state } = getState();
  const take = currentTake({ ...state, playback });
  if (!take) {
    pause();
    return;
  }
  const at = playback.at + ms;
  const end = played(take).duration + (playback.loop ? LOOP_REST : 0);
  if (at < end) setPlayback({ at });
  else setPlayback(playback.loop ? { at: 0 } : { at: Infinity, playing: false });
}

export const actions = {
  undo,
  redo,
  blank,
  open,
  setShape,
  remove,
  duplicate,
  rename,
  add,
  addStroke,
  dropStroke,
  setPen,
  setStrokePause,
  setPause,
  setSpeed,
  select,
  play,
  pause,
  toggle,
  seek,
  advance,
  setLoop: (loop: boolean) => setPlayback({ loop }),
};
