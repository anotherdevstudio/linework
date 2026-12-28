import { FileSchema, type LineworkFile, type Take } from "./schema";

export type DecodeResult = { ok: true; file: LineworkFile } | { ok: false; error: string };

export function decode(input: unknown): DecodeResult {
  let data = input;
  if (typeof input === "string") {
    try {
      data = JSON.parse(input);
    } catch {
      return { ok: false, error: "Not a JSON file." };
    }
  }
  const res = FileSchema.safeParse(data);
  if (res.success) return { ok: true, file: res.data };
  const issue = res.error.issues[0];
  const path = issue?.path.length ? issue.path.join(".") : "file";
  return { ok: false, error: `${path}: ${issue?.message ?? "invalid"}`.replace(/\s+/g, " ") };
}

/** Undo an export's baked timeScale: multiply timings back to recorded time, keep the scale. */
export function restoreTimeScale(take: Take): Take {
  const k = take.timeScale;
  if (!k || k === 1) {
    if (k === undefined) return take;
    const { timeScale: _, ...rest } = take;
    return rest;
  }
  const m = (v: number) => Math.round(v * k);
  return {
    ...take,
    duration: m(take.duration),
    ...(take.maxPause !== undefined && { maxPause: m(take.maxPause) }),
    strokes: take.strokes.map((s) => ({
      ...s,
      start: m(s.start),
      ...(s.pause !== undefined && { pause: m(s.pause) }),
      points: s.points.map(([x, y, p, t]) => [x, y, p, m(t)]) as typeof s.points,
    })),
  };
}
