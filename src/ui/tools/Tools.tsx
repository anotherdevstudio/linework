import { ChevronDown, Redo2, SlidersHorizontal, Undo2 } from "lucide-react";
import { actions } from "../../drawings/actions";
import { shownPen, useLinework } from "../../drawings/store";
import { Popover } from "../parts/Popover";
import { PenSettings } from "./PenSettings";
import { Colours, Widths } from "./PenTools";
import { SheetMenu } from "./SheetMenu";
import { TraceMenu } from "./TraceMenu";
import type { TraceControl } from "./useTrace";

export function Tools({ trace }: { trace: TraceControl }) {
  return (
    <div className="tools" role="group" aria-label="Drawing tools">
      <div className="only-wide">
        <Colours />
        <span className="line" />
        <Widths />
        <Popover label="Pen settings" button={<SlidersHorizontal aria-hidden size={17} />}>
          <PenSettings />
        </Popover>
      </div>
      <div className="only-narrow">
        <Popover label="Pen" button={<PenButton />}>
          <Colours />
          <Widths />
          <PenSettings />
        </Popover>
      </div>
      <span className="line" />
      <SheetMenu />
      <TraceMenu {...trace} />
      <span className="line" />
      <History />
    </div>
  );
}

function PenButton() {
  const colour = useLinework((s) => shownPen(s).color);
  const size = 6 + useLinework((s) => shownPen(s).size) * 1.6;
  return (
    <>
      <span className="dot" style={{ background: colour, width: size, height: size }} />
      <ChevronDown aria-hidden size={14} />
    </>
  );
}

function History() {
  const canUndo = useLinework((s) => s.past.length > 0);
  const canRedo = useLinework((s) => s.future.length > 0);
  return (
    <>
      <button
        type="button"
        className="tool"
        aria-label="Undo"
        title="Undo (⌘Z)"
        disabled={!canUndo}
        onClick={actions.undo}
      >
        <Undo2 aria-hidden size={18} />
      </button>
      <button
        type="button"
        className="tool"
        aria-label="Redo"
        title="Redo (⇧⌘Z)"
        disabled={!canRedo}
        onClick={actions.redo}
      >
        <Redo2 aria-hidden size={18} />
      </button>
    </>
  );
}
