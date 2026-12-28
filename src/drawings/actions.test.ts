import { beforeEach, describe, expect, test } from "vitest";
import { played } from "../line/timing";
import { drawing, stroke } from "../testing";
import { actions } from "./actions";
import { currentTake, getState, resetStore } from "./store";

const draw = (gap = 0) => actions.addStroke(stroke(), true, gap);
const current = () => currentTake(getState())!;
const starts = () => current().strokes.map((s) => s.start);

beforeEach(resetStore);

describe("drawing", () => {
  test("strokes join the open drawing, and a blank sheet starts another", () => {
    draw();
    draw(250);
    expect(starts()).toEqual([0, 350]);
    actions.blank();
    draw();
    expect(getState().takes.map((t) => t.name)).toEqual(["drawing-1", "drawing-2"]);
  });

  test("a very long pause is stored as 3 s", () => {
    draw();
    draw(60_000);
    expect(starts()).toEqual([0, 3100]);
  });

  test("undo and redo show the drawing that they change", () => {
    draw();
    draw();
    actions.blank();
    draw();
    actions.undo();
    actions.undo();
    expect(getState().takes).toHaveLength(1);
    expect(current().strokes).toHaveLength(1);
    actions.redo();
    expect(current().strokes).toHaveLength(2);
  });

  test("undo and redo show the changed drawing when another one is open", () => {
    actions.add([drawing({ name: "a" }), drawing({ name: "b" })]);
    const [a, b] = getState().takes.map((t) => t.id);
    actions.open(a!);
    actions.rename("c");
    for (const step of [actions.undo, actions.redo]) {
      actions.open(b!);
      step();
      expect(getState().current).toBe(a);
    }
  });

  test("an edit after an undo, or in another drawing, is its own step", () => {
    actions.add([drawing({ name: "a" }), drawing({ name: "b" })]);
    const [a, b] = getState().takes.map((t) => t.id);
    actions.setSpeed(2);
    actions.undo();
    actions.setSpeed(3);
    actions.undo();
    expect(getState().takes).toHaveLength(2);
    actions.setSpeed(2);
    actions.open(b!);
    actions.setSpeed(3);
    actions.undo();
    expect(getState().takes.find((t) => t.id === a)!.timeScale).toBe(2);
    expect(getState().takes.find((t) => t.id === b)!.timeScale).toBeUndefined();
  });

  test("deleting a stroke closes its gap, and deleting the last one deletes the drawing", () => {
    for (const gap of [0, 200, 200]) draw(gap);
    actions.dropStroke(1);
    expect(starts()).toEqual([0, 300]);
    actions.dropStroke(0);
    actions.dropStroke(0);
    expect(getState().takes).toHaveLength(0);
  });

  test("drawings from a file get a free name and open", () => {
    actions.add([drawing({ name: "cup" })]);
    actions.add([drawing({ name: "cup" })], { width: 200, height: 100 });
    expect(getState().takes.map((t) => t.name)).toEqual(["cup", "cup-1"]);
    expect(current()).toMatchObject({ name: "cup-1", board: { width: 200 } });
  });
});

describe("the pen of a selected stroke", () => {
  test("changes only that stroke, and keeps it selected", () => {
    draw();
    draw();
    actions.select(1);
    actions.setPen({ color: "#a4472e" });
    expect(current().strokes.map((s) => s.pen!.color)).toEqual(["#1d2027", "#a4472e"]);
    expect(getState().focus).toBe(1);
  });

  test("one drag of a slider is one step back", () => {
    draw();
    actions.select(0);
    for (const taper of [1, 2, 3]) actions.setPen({ taper });
    expect(current().strokes[0]!.pen!.taper).toBe(3);
    actions.undo();
    expect(current().strokes[0]!.pen!.taper).toBeUndefined();
  });
});

test("the pause of the selected stroke changes on its own, as one step back", () => {
  for (const gap of [0, 200, 200]) draw(gap);
  actions.select(1);
  for (const pause of [500, 900, 1200]) actions.setStrokePause(pause);
  expect(getState().focus).toBe(1);
  expect(played(current()).strokes.map((s) => s.start)).toEqual([0, 1300, 1600]);
  actions.undo();
  expect(played(current()).strokes.map((s) => s.start)).toEqual([0, 300, 600]);
});

describe("replay", () => {
  beforeEach(() => draw());

  test("stops at the end with the whole drawing", () => {
    actions.play();
    actions.advance(60);
    expect(getState().playback).toMatchObject({ playing: true, at: 60 });
    actions.advance(60);
    expect(getState().playback).toMatchObject({ playing: false, at: Infinity });
  });

  test("a loop rests, then starts again", () => {
    actions.setLoop(true);
    actions.play();
    actions.advance(500);
    expect(getState().playback.at).toBe(500);
    actions.advance(600);
    expect(getState().playback).toMatchObject({ playing: true, at: 0 });
  });
});
