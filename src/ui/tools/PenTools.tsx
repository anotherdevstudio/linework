import { actions } from "../../drawings/actions";
import { COLOURS, WIDTHS } from "../../drawings/presets";
import { shownPen, useLinework } from "../../drawings/store";
import { cssVars } from "../parts/cssVars";

export function Colours() {
  const colour = useLinework((s) => shownPen(s).color);
  const own = !COLOURS.some(({ value }) => value === colour);
  return (
    <div className="colours" role="group" aria-label="Colour">
      {COLOURS.map(({ value, label }) => (
        <button
          key={value}
          type="button"
          className="swatch"
          aria-label={label}
          title={label}
          aria-pressed={colour === value}
          style={cssVars({ "--c": value })}
          onClick={() => actions.setPen({ color: value })}
        />
      ))}
      <label
        className="swatch any"
        title="Any colour"
        data-on={own || undefined}
        style={own ? cssVars({ "--c": colour }) : undefined}
      >
        <input
          type="color"
          aria-label="Any colour"
          value={colour}
          onChange={(e) => actions.setPen({ color: e.currentTarget.value })}
        />
      </label>
    </div>
  );
}

export function Widths() {
  const width = useLinework((s) => shownPen(s).size);
  return (
    <div className="widths" role="group" aria-label="Pen width">
      {WIDTHS.map((w) => (
        <button
          key={w}
          type="button"
          className="tool"
          aria-label={`Width ${w}`}
          title={`Width ${w}`}
          aria-pressed={width === w}
          onClick={() => actions.setPen({ size: w })}
        >
          <span className="dot" style={{ width: 3 + w * 2, height: 3 + w * 2 }} />
        </button>
      ))}
    </div>
  );
}
