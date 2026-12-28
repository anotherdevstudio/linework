export type Play = "once" | "loop" | "hover" | "view";
/** What a loop does after its rest: starts again at once, draws itself backwards, or fades out. */
export type Ending = "restart" | "rewind" | "fade";
/** As drawn, light and dark versions of it, or the text colour of the page. */
export type Colour = "drawn" | "adaptive" | "text";

export type SvgOptions = {
  play: Play | "still";
  colour: Colour;
  /** Cuts the empty space around the drawing. */
  crop: boolean;
  /** Before the first stroke, in ms. */
  delay: number;
  /** Loop only: how long the finished drawing stays, in ms. */
  rest: number;
  ending: Ending;
  /** Opacity of a faint copy of the finished drawing under the moving one, 0 to 1. */
  ghost: number;
};

export const DEFAULTS: SvgOptions = {
  play: "once",
  colour: "drawn",
  crop: true,
  delay: 0,
  rest: 1500,
  ending: "restart",
  ghost: 0,
};
