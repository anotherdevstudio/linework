import { actions } from "../../drawings/actions";
import { PENS } from "../../drawings/presets";
import { shownPen, useLinework } from "../../drawings/store";
import type { Point, Stroke } from "../../format/schema";
import { type FullPen, makeLine, outlineOf, penOf, toPath } from "../../line/line";
import { Slider } from "../parts/Slider";

const SETTINGS = [
  { key: "thinning", label: "Line variation", max: 1, step: 0.05 },
  { key: "taper", label: "Pointed ends", max: 12, step: 0.5 },
  { key: "streamline", label: "Smoothing", max: 1, step: 0.05 },
] as const;

type Settings = Pick<FullPen, (typeof SETTINGS)[number]["key"]>;

// The samples: two arches with a loop between them, and pressure that changes along the way.
const SAMPLE_WIDTH = 3.4;
const SAMPLE: Stroke = {
  start: 0,
  points: Array.from({ length: 61 }, (_, i): Point => {
    const turn = (i / 60) * Math.PI * 4;
    const pressure = 0.5 + 0.42 * Math.sin(turn + 1);
    return [6 + (74 * i) / 60 - 9 * Math.sin(turn), 14 + 8 * Math.cos(turn), pressure, i * 10];
  }) as Stroke["points"],
};

function samplePath(settings: Settings): string {
  const pen = { ...penOf(null, {}), ...settings, size: SAMPLE_WIDTH, simulatePressure: false };
  return toPath(outlineOf(makeLine(SAMPLE, pen), SAMPLE_WIDTH));
}

const SAMPLES = Object.values(PENS).map(({ label, ...settings }) => ({
  label,
  settings,
  path: samplePath(settings),
}));

export function PenSettings() {
  const now: Settings = {
    thinning: useLinework((s) => shownPen(s).thinning),
    taper: useLinework((s) => shownPen(s).taper),
    streamline: useLinework((s) => shownPen(s).streamline),
  };
  const isNow = (settings: Settings) => SETTINGS.every(({ key }) => settings[key] === now[key]);

  return (
    <>
      <div className="pens" role="group" aria-label="Pen">
        {SAMPLES.map(({ label, settings, path }) => (
          <button
            key={label}
            type="button"
            aria-pressed={isNow(settings)}
            onClick={() => actions.setPen(settings)}
          >
            <svg className="sample" viewBox="0 0 86 28" aria-hidden="true">
              <path d={path} fill="currentColor" />
            </svg>
            {label}
          </button>
        ))}
      </div>
      <div className="settings">
        {SETTINGS.map(({ key, label, max, step }) => (
          <Slider
            key={key}
            label={label}
            value={now[key]}
            max={max}
            step={step}
            text={`${Math.round((now[key] / max) * 100)} %`}
            onChange={(value) => actions.setPen({ [key]: value })}
          />
        ))}
      </div>
    </>
  );
}
