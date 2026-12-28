import { actions } from "../drawings/actions";
import { exampleDrawing } from "../drawings/example";
import { useLinework } from "../drawings/store";

function showExample() {
  actions.add([exampleDrawing()]);
  actions.play();
}

/** What the tool does, on a blank sheet. */
export function Hint() {
  const first = useLinework((s) => s.hydrated && s.takes.length === 0);
  return (
    <div className="hint">
      <p className="hint-title">Draw something</p>
      <p>It remembers every move of your hand, then draws itself.</p>
      {first && (
        <button
          type="button"
          className="link"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={showExample}
        >
          Show me an example
        </button>
      )}
    </div>
  );
}
