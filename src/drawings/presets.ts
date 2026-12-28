import type { Board, Pen } from "../format/schema";
import { INK } from "../line/line";

export type PenChoice = Omit<Pen, "simulatePressure">;

export const FIRST_PEN: PenChoice = { size: 2, color: INK };

export const PENS = {
  fineliner: { label: "Fineliner", thinning: 0, taper: 0, streamline: 0.5 },
  pen: { label: "Pen", thinning: 0.6, taper: 0, streamline: 0.5 },
  brush: { label: "Brush", thinning: 0.85, taper: 5, streamline: 0.6 },
} as const;

export const COLOURS = [
  { value: INK, label: "Ink" },
  { value: "#77726a", label: "Graphite" },
  { value: "#a4472e", label: "Rust" },
  { value: "#2f5d8a", label: "Blue" },
  { value: "#3f6b4a", label: "Green" },
] as const;

/** Pen widths in board units. */
export const WIDTHS = [1, 2, 3, 5, 8] as const;

/** A longer pause is a person who walked away, not a person who draws. In ms. */
export const LONGEST_PAUSE = 3000;

export type Shape = "square" | "wide" | "strip";

export const SHAPES: Record<Shape, { label: string; board: Board }> = {
  square: { label: "Square", board: { width: 100, height: 100 } },
  wide: { label: "Wide", board: { width: 200, height: 100 } },
  strip: { label: "Strip", board: { width: 400, height: 100 } },
};

export const SHAPE_NAMES = Object.keys(SHAPES) as Shape[];

/** Null for a sheet from a file with another shape. */
export function shapeOf(board: Board): Shape | null {
  const ratio = board.width / board.height;
  return SHAPE_NAMES.find((s) => SHAPES[s].board.width / SHAPES[s].board.height === ratio) ?? null;
}
