import { ChevronDown, ImageIcon } from "lucide-react";
import { useRef } from "react";
import { FileInput, type FilePicker } from "../parts/FileInput";
import { Popover } from "../parts/Popover";
import type { TraceControl } from "./useTrace";

export function TraceMenu({ trace, show, fade, clear }: TraceControl) {
  const picker = useRef<FilePicker>(null);
  if (!trace) {
    return (
      <>
        <button
          type="button"
          className="tool text"
          title="Put an image under the sheet and draw over it"
          aria-label="Trace an image"
          onClick={() => picker.current?.open()}
        >
          <ImageIcon aria-hidden size={16} />
          <span className="hide-s">Trace</span>
        </button>
        <FileInput ref={picker} accept="image/*" onPick={show} />
      </>
    );
  }
  return (
    <Popover
      label="Tracing an image"
      className="tool text"
      button={
        <>
          <ImageIcon aria-hidden size={16} />
          <span className="hide-s">Tracing</span>
          <ChevronDown aria-hidden size={14} />
        </>
      }
    >
      <label className="row">
        <span className="cap">Strength</span>
        <input
          type="range"
          min={0.08}
          max={0.8}
          step={0.02}
          value={trace.opacity}
          onChange={(e) => fade(+e.currentTarget.value)}
        />
      </label>
      <p className="note">The image is only a guide. It is not exported.</p>
      <button type="button" className="btn" onClick={clear}>
        Remove image
      </button>
    </Popover>
  );
}
