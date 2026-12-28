import { expect, test } from "vitest";
import { drawing, stroke } from "../testing";
import { pauseBefore, played, withPause, withSpeed, withStrokePause } from "./timing";

test("idle ends go, long pauses shrink, the speed applies, and the recording stays", () => {
  const take = drawing();
  expect(played(take)).toMatchObject({ duration: 2200, strokes: [{ start: 0 }, { start: 2100 }] });
  expect(played(withPause(take, 300)).duration).toBe(500);
  expect(played(withSpeed(withPause(take, 300), 2)).duration).toBe(250);
  expect(take.strokes[0]!.start).toBe(400);
});

test("the speed stays in range, and 1 is stored as nothing", () => {
  expect(withSpeed(drawing(), 99).timeScale).toBe(4);
  expect(withSpeed(drawing({ timeScale: 2 }), 1)).not.toHaveProperty("timeScale");
});

test("a pause set on one stroke wins, can be longer than drawn, and can be taken back", () => {
  const take = withStrokePause(withPause(drawing(), 300), 1, 2500);
  expect(pauseBefore(take, 1)).toBe(2500);
  expect(played(take).duration).toBe(2700);
  expect(pauseBefore(withStrokePause(take, 1, undefined), 1)).toBe(300);
});

test("strokes that overlap in a file play one after the other", () => {
  const take = drawing({ strokes: [stroke(400), stroke(100)] });
  expect(played(take)).toMatchObject({ duration: 200, strokes: [{ start: 0 }, { start: 100 }] });
});
