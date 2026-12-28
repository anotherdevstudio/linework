import type { LineworkFile, Point, Stroke, Take } from "./schema";

const r2 = (v: number) => Math.round(v * 100) / 100;
const ms = (v: number) => Math.max(0, Math.round(v));

function encodeStroke(s: Stroke, k = 1): Stroke {
  let prev = 0;
  const points = s.points.map(([x, y, p, t]): Point => {
    prev = Math.max(prev, ms(t / k));
    return [r2(x), r2(y), r2(p), prev];
  }) as Stroke["points"];
  const out: Stroke = { start: ms(s.start / k), points };
  if (s.tilt?.some(([tx, ty]) => tx !== 0 || ty !== 0)) {
    out.tilt = s.tilt.map(([tx, ty]): [number, number] => [r2(tx), r2(ty)]);
  }
  if (s.pause !== undefined) out.pause = ms(s.pause / k);
  if (s.pen) out.pen = { ...s.pen };
  return out;
}

function encodeTake(t: Take): Take {
  const k = t.timeScale && t.timeScale !== 1 ? t.timeScale : 1;
  const out: Take = {
    id: t.id,
    name: t.name,
    duration: ms(t.duration / k),
    strokes: t.strokes.map((s) => encodeStroke(s, k)),
  };
  if (t.prompt !== undefined) out.prompt = t.prompt;
  if (t.render) out.render = { ...t.render };
  if (k !== 1) out.timeScale = k;
  if (t.maxPause !== undefined) out.maxPause = ms(t.maxPause / k);
  if (t.board) out.board = { ...t.board };
  return out;
}

export function encode(args: {
  takes: Take[];
  device: LineworkFile["device"];
  board: LineworkFile["board"];
  now?: Date;
}): LineworkFile {
  return {
    format: "linework",
    version: 1,
    createdAt: (args.now ?? new Date()).toISOString(),
    device: { pointerType: args.device.pointerType, ua: args.device.ua },
    board: { width: args.board.width, height: args.board.height },
    takes: args.takes.map(encodeTake),
  };
}

export function fileName(date: Date, n: number): string {
  const p = (v: number) => String(v).padStart(2, "0");
  return `linework-${date.getFullYear()}${p(date.getMonth() + 1)}${p(date.getDate())}-${n}.linework.json`;
}

export function toJson(file: LineworkFile): string {
  return JSON.stringify(file);
}
