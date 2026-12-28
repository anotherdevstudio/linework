import { type PointerEvent, type RefObject, useEffect, useRef } from "react";
import { actions } from "../drawings/actions";
import { currentTake, getState, shownBoard, subscribe } from "../drawings/store";
import { played } from "../line/timing";
import { recordStroke, type StrokeRecording } from "./capture";
import { drawStrokes } from "./draw";

/** A slow frame must not make the replay jump. */
const LONGEST_FRAME = 100;

type Live = {
  pointer: number;
  type: string;
  recording: StrokeRecording;
  simulatePressure: boolean;
  began: number;
};

/** Records strokes on the canvas, and paints the open drawing or its replay. */
export function useDrawing(canvas: RefObject<HTMLCanvasElement | null>) {
  const live = useRef<Live | null>(null);
  const lastEnd = useRef(-Infinity);
  const penSeen = useRef(false);
  const repaint = useRef(() => {});

  useEffect(() => {
    const element = canvas.current!;
    const ctx = element.getContext("2d")!;
    let request = 0;
    let before = 0;

    const paint = () => {
      const state = getState();
      const take = currentTake(state);
      const scale = element.width / shownBoard(state).width;
      ctx.clearRect(0, 0, element.width, element.height);
      if (take) {
        const { at } = state.playback;
        drawStrokes(ctx, take, played(take).strokes, { scale, at, focus: state.focus });
      }
      if (live.current) {
        const { recording, simulatePressure } = live.current;
        const stroke = { ...recording.soFar(), pen: { ...state.pen, simulatePressure } };
        drawStrokes(ctx, null, [stroke], { scale });
      }
    };
    const frame = (now: number) => {
      request = 0;
      const { playing } = getState().playback;
      // The change of the store asks for the next frame.
      if (playing) actions.advance(before ? Math.min(now - before, LONGEST_FRAME) : 0);
      before = playing ? now : 0;
      paint();
    };
    const ask = () => {
      request ||= requestAnimationFrame(frame);
    };
    const fit = new ResizeObserver(() => {
      const box = element.getBoundingClientRect();
      element.width = Math.max(1, Math.round(box.width * devicePixelRatio));
      element.height = Math.max(1, Math.round(box.height * devicePixelRatio));
      ask();
    });

    repaint.current = ask;
    fit.observe(element);
    const unsubscribe = subscribe(ask);
    return () => {
      fit.disconnect();
      unsubscribe();
      cancelAnimationFrame(request);
    };
  }, [canvas]);

  const screen = () => ({
    width: canvas.current!.clientWidth || 1,
    height: canvas.current!.clientHeight || 1,
  });
  const isLive = (e: PointerEvent) => live.current?.pointer === e.pointerId;

  const onPointerDown = (e: PointerEvent) => {
    if (e.pointerType === "pen") penSeen.current = true;
    const palm = e.pointerType === "touch" && penSeen.current;
    // A palm often lands just before the pen. The pen then replaces it.
    const busy = live.current && !(e.pointerType === "pen" && live.current.type === "touch");
    if (busy || palm || e.button !== 0) return;
    actions.select(null);
    live.current = {
      pointer: e.pointerId,
      type: e.pointerType,
      recording: recordStroke(e.nativeEvent, screen(), shownBoard(getState())),
      simulatePressure: e.pointerType !== "pen",
      began: e.timeStamp,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    repaint.current();
  };
  const onPointerMove = (e: PointerEvent) => {
    if (!isLive(e)) return;
    live.current!.recording.move(e.nativeEvent, screen());
    repaint.current();
  };
  const onPointerUp = (e: PointerEvent) => {
    if (!isLive(e)) return;
    const { recording, simulatePressure, began } = live.current!;
    live.current = null;
    const gap = began - lastEnd.current;
    actions.addStroke(recording.finish(e.nativeEvent, screen()), simulatePressure, gap);
    lastEnd.current = e.timeStamp;
  };

  return { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp };
}
