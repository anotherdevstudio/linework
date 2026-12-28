import { type CSSProperties, useRef } from "react";
import { shownBoard, useLinework } from "../drawings/store";
import { Grip } from "./Grip";
import { Hint } from "./Hint";
import { useSheetHeight } from "./size";
import { useDrawing } from "./useDrawing";

/** An image under the sheet to draw over. It is never exported. */
export type Trace = { url: string; opacity: number };

/** Under this height, in px, there is no room for text on the sheet. */
const HINT_HEIGHT = 200;

export function Board({ trace }: { trace: Trace | null }) {
  const sheet = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pointer = useDrawing(canvas);
  const board = useLinework(shownBoard);
  const empty = useLinework((s) => s.current === null);
  const height = useSheetHeight();
  const ratio = board.width / board.height;
  const limits = ["100cqh", `${100 / ratio}cqw`, ...(height ? [`${height}px`] : [])];
  const size: CSSProperties = { aspectRatio: ratio, height: `min(${limits.join()})` };

  return (
    <div className="desk">
      <div className="sheet" ref={sheet} style={size}>
        <div className="paper" {...pointer}>
          {trace && (
            <img
              className="trace"
              src={trace.url}
              alt=""
              style={{ opacity: trace.opacity }}
              draggable={false}
            />
          )}
          <canvas ref={canvas} role="img" aria-label="Drawing board" />
          {empty && (height === null || height >= HINT_HEIGHT) && <Hint />}
        </div>
        <Grip ratio={ratio} sheet={sheet} />
      </div>
    </div>
  );
}
