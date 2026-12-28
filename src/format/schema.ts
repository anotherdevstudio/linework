import { z } from "zod";

/** Text that is safe in SVG: no control characters, and no half of a character pair. */
export const safeText = (text: string) =>
  text.replace(/[\p{Cc}\p{Noncharacter_Code_Point}]+/gu, " ").toWellFormed();

const ms = z.number().int().nonnegative();

const PointSchema = z.tuple([z.number(), z.number(), z.number().min(0).max(1), ms]);

const BoardSchema = z.object({ width: z.number().positive(), height: z.number().positive() });
/** Colours end up inside exported SVG code, so only plain hex is let in. */
const hex = z.string().regex(/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i);

/** The pen of one stroke. Without it the take's `render` applies. */
const PenSchema = z.object({
  size: z.number().positive(),
  color: hex,
  simulatePressure: z.boolean(),
  /** How much pressure changes the width, 0 to 1. */
  thinning: z.number().min(0).max(1).optional(),
  /** Length of the pointed ends, in pen widths. */
  taper: z.number().min(0).max(20).optional(),
  streamline: z.number().min(0).max(1).optional(),
});

const StrokeSchema = z
  .object({
    start: ms,
    points: z.array(PointSchema).nonempty(),
    tilt: z.array(z.tuple([z.number(), z.number()])).optional(),
    pen: PenSchema.optional(),
    /** Pause before this stroke, in recorded ms. It wins over the drawing's `maxPause`. */
    pause: ms.optional(),
  })
  .refine((s) => s.tilt === undefined || s.tilt.length === s.points.length, {
    message: "tilt must have one entry per point",
    path: ["tilt"],
  })
  .refine((s) => s.points.every((p, i) => i === 0 || p[3] >= s.points[i - 1]![3]), {
    message: "times must not go back",
    path: ["points"],
  });

const RenderSchema = z.object({
  engine: z.literal("perfect-freehand"),
  size: z.number().positive(),
  thinning: z.number(),
  smoothing: z.number(),
  streamline: z.number(),
  simulatePressure: z.boolean(),
  color: hex,
});

const TakeSchema = z.object({
  id: z.string(),
  name: z.string().transform(safeText),
  prompt: z.string().optional(),
  duration: ms,
  strokes: z.array(StrokeSchema),
  render: RenderSchema.optional(),
  timeScale: z.number().min(0.25).max(4).optional(),
  /** Longest pause between strokes, in recorded ms. Without it pauses are as drawn. */
  maxPause: ms.optional(),
  /** This take's own board, when it differs from the file's. */
  board: BoardSchema.optional(),
});

export const FileSchema = z.object({
  format: z.literal("linework"),
  version: z.literal(1),
  createdAt: z.iso.datetime(),
  device: z.object({ pointerType: z.string(), ua: z.string() }),
  board: BoardSchema,
  takes: z.array(TakeSchema),
});

/** A drawing area in its own units. */
export type Board = z.infer<typeof BoardSchema>;
/** `[x, y, pressure, ms since the stroke began]` */
export type Point = z.infer<typeof PointSchema>;
export type Pen = z.infer<typeof PenSchema>;
export type Stroke = z.infer<typeof StrokeSchema>;
/** One drawing. */
export type Take = z.infer<typeof TakeSchema>;
export type LineworkFile = z.infer<typeof FileSchema>;

export const DEFAULT_BOARD: Board = { width: 100, height: 100 };

/** How long the stroke took, in ms. */
export const durationOf = (stroke: Stroke): number => stroke.points.at(-1)![3];
export const boardOf = (take: Take): Board => take.board ?? DEFAULT_BOARD;
