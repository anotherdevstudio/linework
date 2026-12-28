import { describe, expect, it } from "vitest";
import { decode, restoreTimeScale } from "./decode";
import { encode, toJson } from "./encode";
import fixtureJson from "./fixtures/example.linework.json?raw";
import type { Take } from "./schema";

const fixture = JSON.parse(fixtureJson);
const device = { pointerType: "pen", ua: "test" };
const board = { width: 100, height: 100 };
const now = new Date("2026-10-13T14:00:00Z");

const rawTake = (tilt?: [number, number][]): Take => ({
  id: "t1",
  name: "square-1",
  duration: 1840.6,
  strokes: [
    {
      start: 10.4,
      points: [
        [1.234, 5.678, 0.456, 3.7],
        [2.006, 9.999, 0.999, 20.2],
      ],
      ...(tilt ? { tilt } : {}),
    },
  ],
});

function expectOneLineError(input: unknown) {
  const r = decode(input);
  expect(r.ok).toBe(false);
  if (!r.ok) {
    expect(r.error).not.toMatch(/\n/);
    expect(r.error.length).toBeGreaterThan(0);
  }
}

describe("format", () => {
  it("reads the example file", () => {
    expect(decode(fixture).ok).toBe(true);
  });

  it("round-trips encode → toJson → decode", () => {
    const file = encode({ takes: fixture.takes, device, board, now });
    const r = decode(toJson(file));
    expect(r).toEqual({ ok: true, file });
  });

  it("rounds values", () => {
    const s = encode({ takes: [rawTake()], device, board, now }).takes[0]!;
    expect(s.duration).toBe(1841);
    expect(s.strokes[0]!.start).toBe(10);
    expect(s.strokes[0]!.points).toEqual([
      [1.23, 5.68, 0.46, 4],
      [2.01, 10, 1, 20],
    ]);
  });

  it("drops all-zero tilt, keeps real tilt", () => {
    const zero = encode({
      takes: [
        rawTake([
          [0, 0],
          [0, 0],
        ]),
      ],
      device,
      board,
      now,
    });
    expect(zero.takes[0]!.strokes[0]!).not.toHaveProperty("tilt");
    const real = encode({
      takes: [
        rawTake([
          [0, 0],
          [3, -2],
        ]),
      ],
      device,
      board,
      now,
    });
    expect(real.takes[0]!.strokes[0]!.tilt).toEqual([
      [0, 0],
      [3, -2],
    ]);
  });

  it("rejects wrong format, version, negative t with one line", () => {
    expectOneLineError({ ...fixture, format: "other" });
    expectOneLineError({ ...fixture, version: 2 });
    const bad = structuredClone(fixture);
    bad.takes[0].strokes[0].points[0][3] = -1;
    expectOneLineError(bad);
  });

  it("ignores unknown extra keys", () => {
    const r = decode({ ...fixture, future: { x: 1 } });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.file).not.toHaveProperty("future");
  });
});

it("lets only hex colours in, because they end up inside SVG code", () => {
  const bad = structuredClone(fixture);
  const pen = { size: 2, color: "red", simulatePressure: true };
  bad.takes[0].strokes[0].pen = pen;
  expectOneLineError(bad);
  pen.color = "#f00";
  expect(decode(bad).ok).toBe(true);
});

it("makes a name safe, so that it cannot break the page or the SVG", () => {
  const file = structuredClone(fixture);
  file.takes[0].name = "a\ud800\u0001b";
  const result = decode(file);
  expect(result.ok && result.file.takes[0]!.name).toBe("a\ufffd b");
});

it("refuses times that go back", () => {
  const bad = structuredClone(fixture);
  bad.takes[0].strokes[0].points[1][3] = 9999;
  expectOneLineError(bad);
});

describe("timeScale export", () => {
  const take: Take = {
    id: "t1",
    name: "free-1",
    duration: 2401,
    timeScale: 1.5,
    strokes: [
      {
        start: 401,
        points: [
          [0, 0, 0.5, 0],
          [1, 1, 0.5, 1],
          [2, 2, 0.5, 2],
          [3, 3, 0.5, 301],
        ],
      },
    ],
  };
  it("bakes scaled timings and records timeScale", () => {
    const out = encode({ takes: [take], device, board, now }).takes[0]!;
    expect(out.timeScale).toBe(1.5);
    expect(out.duration).toBe(1601);
    expect(out.strokes[0]!.start).toBe(267);
    const ts = out.strokes[0]!.points.map((p) => p[3]);
    expect(ts).toEqual([0, 1, 1, 201]);
  });
  it("round-trips within 1 ms per value", () => {
    const res = decode(toJson(encode({ takes: [take], device, board, now })));
    if (!res.ok) throw new Error(res.error);
    const back = restoreTimeScale(res.file.takes[0]!);
    expect(back.timeScale).toBe(1.5);
    expect(Math.abs(back.duration - take.duration)).toBeLessThanOrEqual(1);
    expect(Math.abs(back.strokes[0]!.start - 401)).toBeLessThanOrEqual(1);
    for (const [i, p] of back.strokes[0]!.points.entries()) {
      expect(Math.abs(p[3] - take.strokes[0]!.points[i]![3])).toBeLessThanOrEqual(1);
    }
  });
  it("timeScale 1 writes plain timings", () => {
    const out = encode({ takes: [{ ...take, timeScale: 1 }], device, board, now }).takes[0]!;
    expect(out.timeScale).toBeUndefined();
    expect(out.duration).toBe(2401);
  });
});
