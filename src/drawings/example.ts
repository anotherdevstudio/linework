// The example: a cup. Points along five curves, at a speed and pressure like a hand's.
import type { Point, Stroke, Take } from "../format/schema";

const GAP = 190;
const SAMPLE = 12; // ms

const CURVES: [path: string, ms: number, color: string][] = [
  [
    "M29 46C40 43.5 58 43.5 68 46C67 60 64 73 58 79C51 81.5 43 81 38 78.5C32 72 29.5 60 29 45.5",
    1150,
    "#1d2027",
  ],
  ["M67 51C76 48.5 80 54 77 60.5C74.5 65.5 69 67.5 64.5 67", 520, "#1d2027"],
  ["M24 86C38 89.5 60 89 75 85", 420, "#1d2027"],
  ["M41 37C37 31 45 28 41.5 20", 380, "#a4472e"],
  ["M54 37C50 30 58 27 54.5 17", 400, "#a4472e"],
];

function drawAlong(d: string, ms: number): Point[] {
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", d);
  const length = path.getTotalLength();
  const count = Math.round(ms / SAMPLE);
  return Array.from({ length: count + 1 }, (_, i) => {
    const t = i / count;
    const done = t - Math.sin(t * Math.PI * 2) / 11; // slow, fast, slow
    const { x, y } = path.getPointAtLength(done * length);
    const wobble = Math.sin(i * 0.31) * 0.22;
    const pressure = 0.36 + 0.34 * Math.sin(t * Math.PI) + 0.06 * Math.sin(i * 0.4);
    return [x + wobble, y + wobble * 0.7, pressure, Math.round(t * ms)];
  });
}

export function exampleDrawing(): Take {
  let start = 0;
  const strokes = CURVES.map(([path, ms, color]): Stroke => {
    const points = drawAlong(path, ms) as Stroke["points"];
    const stroke = { start, points, pen: { size: 2.4, color, simulatePressure: false } };
    start += ms + GAP;
    return stroke;
  });
  return { id: "cup", name: "cup", strokes, duration: start - GAP, maxPause: 300 };
}
