import { Pause, Play, Repeat, RotateCcw, Trash2 } from "lucide-react";
import { memo } from "react";
import { actions } from "../drawings/actions";
import { LONGEST_PAUSE } from "../drawings/presets";
import { currentTake, useLinework } from "../drawings/store";
import { onDark } from "../export/colour";
import { durationOf, type Take } from "../format/schema";
import { penOf } from "../line/line";
import { MAX_SCALE, MIN_SCALE, type Played, pauseBefore, played } from "../line/timing";
import { cssVars } from "./parts/cssVars";

const seconds = (ms: number) => `${(ms / 1000).toFixed(1)} s`;

export function Timeline() {
  const take = useLinework(currentTake);
  if (take) return <Replay take={take} />;
  return (
    <section className="timeline is-empty" aria-label="Replay">
      <p>Your strokes line up here, ready to replay.</p>
    </section>
  );
}

function Replay({ take }: { take: Take }) {
  const { playing, at } = useLinework((s) => s.playback);
  const focus = useLinework((s) => s.focus);
  const { strokes, duration } = played(take);
  const total = Math.max(1, duration);
  const now = Math.min(at, total);
  const Icon = playing ? Pause : Play;
  const action = playing ? "Pause" : "Play";

  return (
    <section className="timeline" aria-label="Replay">
      <button
        type="button"
        className="play"
        aria-label={action}
        title={`${action} (space)`}
        onClick={actions.toggle}
      >
        <Icon aria-hidden size={20} fill="currentColor" strokeWidth={0} />
      </button>
      <div className="track">
        <StrokeBars take={take} strokes={strokes} total={total} focus={focus} />
        <input
          type="range"
          className="scrub"
          aria-label="Position"
          min={0}
          max={total}
          step="any"
          value={now}
          aria-valuetext={seconds(now)}
          style={cssVars({ "--at": `${(now / total) * 100}%` })}
          onChange={(e) => actions.seek(+e.currentTarget.value)}
        />
      </div>
      <span className="clock">
        {seconds(now)}
        <span> / {seconds(total)}</span>
      </span>
      {focus === null ? (
        <ReplaySettings take={take} />
      ) : (
        <StrokeSettings take={take} index={focus} />
      )}
    </section>
  );
}

/** Dark pens turn light in the dark theme, as they do in an adaptive export. */
const barColour = (pen: string) => `light-dark(${pen}, ${onDark(pen)})`;

type BarsProps = { take: Take; strokes: Played["strokes"]; total: number; focus: number | null };

/** Memoized, because the replay moves on every frame and the bars do not. */
const StrokeBars = memo(function StrokeBars({ take, strokes, total, focus }: BarsProps) {
  const percent = (ms: number) => `${(ms / total) * 100}%`;
  return (
    <div className="lane" role="group" aria-label="Strokes">
      {strokes.map((stroke, i) => (
        <button
          // biome-ignore lint/suspicious/noArrayIndexKey: a stroke is its place in the drawing
          key={i}
          type="button"
          className="bar"
          aria-pressed={focus === i}
          aria-label={`Stroke ${i + 1}`}
          title={`Stroke ${i + 1}`}
          style={{
            left: percent(stroke.start),
            width: `max(4px, ${percent(durationOf(stroke))} - 2px)`,
            ...cssVars({ "--c": barColour(penOf(take, stroke).color) }),
          }}
          onClick={() => actions.select(focus === i ? null : i)}
        />
      ))}
    </div>
  );
});

function StrokeSettings({ take, index }: { take: Take; index: number }) {
  const pause = pauseBefore(take, index);
  return (
    <div className="tune">
      <span className="cap">Stroke {index + 1}</span>
      {index > 0 && (
        <TuneSlider
          label="Pause before it"
          min={0}
          max={Math.max(LONGEST_PAUSE, pause)}
          step={50}
          value={pause}
          text={precise(pause)}
          onChange={actions.setStrokePause}
          resetLabel="Same as the others"
          onReset={
            take.strokes[index]?.pause === undefined
              ? undefined
              : () => actions.setStrokePause(undefined)
          }
        />
      )}
      <button type="button" className="btn" onClick={() => actions.dropStroke(index)}>
        <Trash2 aria-hidden size={15} />
        Delete stroke
      </button>
      <button type="button" className="btn quiet" onClick={() => actions.select(null)}>
        Done
      </button>
    </div>
  );
}

function ReplaySettings({ take }: { take: Take }) {
  const loop = useLinework((s) => s.playback.loop);
  const speed = take.timeScale ?? 1;
  const longest = take.maxPause ?? LONGEST_PAUSE;
  const asDrawn = take.maxPause === undefined;
  return (
    <div className="tune">
      <TuneSlider
        label="Speed"
        min={Math.log2(MIN_SCALE)}
        max={Math.log2(MAX_SCALE)}
        step={0.05}
        value={Math.log2(speed)}
        text={`${speed}×`}
        onChange={(v) => actions.setSpeed(+(2 ** v).toFixed(2))}
        resetLabel="Back to 1×"
        onReset={speed === 1 ? undefined : () => actions.setSpeed(1)}
      />
      <TuneSlider
        label="Longest pause"
        min={0}
        max={LONGEST_PAUSE}
        step={50}
        value={longest}
        text={asDrawn ? "As drawn" : longest === 0 ? "None" : precise(longest)}
        onChange={(v) => actions.setPause(v >= LONGEST_PAUSE ? undefined : v)}
        resetLabel="As drawn"
        onReset={asDrawn ? undefined : () => actions.setPause(undefined)}
      />
      <button
        type="button"
        className="tool"
        aria-label="Loop"
        title="Loop"
        aria-pressed={loop}
        onClick={() => actions.setLoop(!loop)}
      >
        <Repeat aria-hidden size={17} />
      </button>
    </div>
  );
}

const precise = (ms: number) => `${+(ms / 1000).toFixed(2)} s`;

type TuneSliderProps = {
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  text: string;
  onChange: (value: number) => void;
  resetLabel: string;
  /** Missing when there is nothing to reset. */
  onReset: (() => void) | undefined;
};

/** A slider whose value is a button that resets it. */
function TuneSlider({ label, text, onChange, resetLabel, onReset, ...range }: TuneSliderProps) {
  return (
    <div className="row tune-slider">
      <label className="row">
        <span className="cap">{label}</span>
        <input
          type="range"
          {...range}
          aria-valuetext={text}
          onChange={(e) => onChange(+e.currentTarget.value)}
        />
      </label>
      <button
        type="button"
        className="reset"
        disabled={!onReset}
        aria-label={`${label} ${text}, reset: ${resetLabel}`}
        title={resetLabel}
        onClick={onReset}
      >
        {text}
        <RotateCcw aria-hidden size={14} />
      </button>
    </div>
  );
}
