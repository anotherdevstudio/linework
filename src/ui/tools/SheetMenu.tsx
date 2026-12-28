import { ChevronDown, Square } from "lucide-react";
import { HEIGHTS, setSheetHeight, useSheetHeight } from "../../board/size";
import { actions } from "../../drawings/actions";
import { SHAPE_NAMES, SHAPES, type Shape, shapeOf } from "../../drawings/presets";
import { shownBoard, useLinework } from "../../drawings/store";
import { Choice, type Option } from "../parts/Choice";
import { Popover } from "../parts/Popover";

const SHAPE_OPTIONS = SHAPE_NAMES.map((s): Option<Shape | null> => [s, SHAPES[s].label]);
const HEIGHT_OPTIONS: Option<number | null>[] = [
  [null, "Fit"],
  ...HEIGHTS.map((h): Option<number> => [h, String(h)]),
];

export function SheetMenu() {
  const shape = shapeOf(useLinework(shownBoard));
  const drawn = useLinework((s) => s.current !== null);
  const height = useSheetHeight();
  const name = shape ? SHAPES[shape].label : "Other";
  const change = (next: Shape | null) => {
    if (next && next !== shape) actions.setShape(next);
  };

  return (
    <Popover
      label={`Sheet: ${name}`}
      className="tool text"
      button={
        <>
          <Square aria-hidden size={16} />
          {name}
          <ChevronDown aria-hidden size={14} />
        </>
      }
    >
      <p className="cap">Shape</p>
      <Choice label="Sheet shape" value={shape} options={SHAPE_OPTIONS} onChange={change} />
      {drawn && <p className="note">Another shape opens a new sheet.</p>}
      <p className="cap">Height on your screen</p>
      <Choice
        label="Sheet height"
        value={height}
        options={HEIGHT_OPTIONS}
        onChange={setSheetHeight}
      />
      <p className="note">Draw at the size it will be used, in pixels.</p>
    </Popover>
  );
}
