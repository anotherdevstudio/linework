import { MoveDiagonal } from "lucide-react";
import { type KeyboardEvent, type PointerEvent, type RefObject, useRef } from "react";
import { MIN_HEIGHT, setSheetHeight } from "./size";

const KEY_STEPS: Record<string, number> = {
  ArrowUp: 8,
  ArrowRight: 8,
  ArrowDown: -8,
  ArrowLeft: -8,
};
/** This close to the full size, in px, the sheet fits again. */
const SNAP = 2;

/** Drags the sheet to the size that the drawing will have, about its centre. */
export function Grip({ ratio, sheet }: { ratio: number; sheet: RefObject<HTMLDivElement | null> }) {
  const dragging = useRef(false);

  const resize = (height: number) => {
    const desk = sheet.current!.parentElement!;
    const most = Math.min(desk.clientHeight, desk.clientWidth / ratio);
    setSheetHeight(height >= most - SNAP ? null : Math.max(MIN_HEIGHT, height));
  };
  const start = (e: PointerEvent) => {
    dragging.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const stop = () => {
    dragging.current = false;
  };
  const drag = (e: PointerEvent) => {
    if (!dragging.current) return;
    const box = sheet.current!.getBoundingClientRect();
    const right = (e.clientX - (box.left + box.width / 2)) / ratio;
    const up = box.top + box.height / 2 - e.clientY;
    resize(2 * Math.max(right, up));
  };
  const press = (e: KeyboardEvent) => {
    const step = KEY_STEPS[e.key];
    if (!step) return;
    e.preventDefault();
    resize(sheet.current!.clientHeight + step);
  };

  return (
    <button
      type="button"
      className="grip"
      aria-label="Resize the sheet"
      title="Drag to resize, double click to fit"
      onPointerDown={start}
      onPointerMove={drag}
      onPointerUp={stop}
      onPointerCancel={stop}
      onDoubleClick={() => setSheetHeight(null)}
      onKeyDown={press}
    >
      <MoveDiagonal aria-hidden size={18} />
    </button>
  );
}
