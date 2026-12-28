import { describe, expect, it } from "vitest";
import { DEFAULT_BOARD } from "../format/schema";
import { type PointerSample, recordStroke, spreadEqualTimes, toBoard } from "./capture";

const screen = { width: 400, height: 200 };
const at = (timeStamp: number, x: number, more: Partial<PointerSample> = {}): PointerSample => ({
  pointerType: "mouse",
  pressure: 0,
  tiltX: 0,
  tiltY: 0,
  offsetX: x,
  offsetY: 0,
  timeStamp,
  ...more,
});

describe("spreadEqualTimes", () => {
  it.each([
    ["spreads a run after the time before it", [0, 5, 5, 5, 20], [0, 5 / 3, 10 / 3, 5, 20]],
    ["treats a step back as a repeat", [0, 6, 4, 10], [0, 3, 6, 10]],
    ["spreads a run at the start toward the next time", [0, 0, 0, 9], [0, 3, 6, 9]],
    ["leaves equal times alone", [4, 4, 4], [4, 4, 4]],
    ["leaves increasing times alone", [0, 1, 2], [0, 1, 2]],
  ])("%s", (_, times, expected) => {
    expect(spreadEqualTimes(times)).toEqual(expected);
  });
});

describe("recordStroke", () => {
  it("maps the screen to board units", () => {
    expect(toBoard(100, 50, screen, DEFAULT_BOARD)).toEqual([25, 25]);
    expect(toBoard(100, 50, screen, { width: 160, height: 90 })).toEqual([40, 22.5]);
  });

  it("times points from the start of the stroke, and gives a mouse a middle pressure", () => {
    const recording = recordStroke(at(1250, 0), screen, DEFAULT_BOARD);
    recording.move(at(1260, 40, { pressure: 0.9 }), screen);
    expect(recording.finish(at(1270, 40), screen)).toEqual({
      start: 0,
      points: [
        [0, 0, 0.5, 0],
        [10, 0, 0.5, 10],
      ],
    });
  });

  it("keeps every coalesced sample, with the pressure and tilt of a pen", () => {
    const pen = (time: number, x: number, pressure: number) =>
      at(time, x, { pointerType: "pen", pressure, tiltX: 12 });
    const recording = recordStroke(pen(0, 0, 0), screen, DEFAULT_BOARD);
    const samples = [pen(4, 8, 0.2), pen(8, 16, 0.4)];
    recording.move({ ...pen(8, 16, 0.4), getCoalescedEvents: () => samples }, screen);
    const stroke = recording.finish(pen(12, 24, 0), screen);
    expect(stroke.points.map((p) => p[2])).toEqual([0.5, 0.2, 0.4, 0.4]);
    expect(stroke.tilt).toHaveLength(4);
  });
});
