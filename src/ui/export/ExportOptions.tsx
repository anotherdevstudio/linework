import type { Colour, Ending, Play, SvgOptions } from "../../export/options";
import { Choice, type Option } from "../parts/Choice";
import { Slider } from "../parts/Slider";

export type ExportChoices = SvgOptions & { play: Play };

const PLAYS: Option<Play>[] = [
  ["once", "Once"],
  ["loop", "Loop"],
  ["hover", "On hover"],
  ["view", "When scrolled to"],
];
const ABOUT_PLAY: Record<Play, string> = {
  once: "It draws itself when the page opens. Works as an image, anywhere an SVG works.",
  loop: "It draws itself, rests, and starts again. Works as an image, anywhere an SVG works.",
  hover: "It is finished, and draws itself again under the pointer. Paste the code into the page.",
  view: "It waits until the reader scrolls to it, then draws itself once. Paste the code into the page.",
};

const ENDINGS: Option<Ending>[] = [
  ["restart", "Starts again"],
  ["rewind", "Rewinds"],
  ["fade", "Fades out"],
];

const COLOURS: Option<Colour>[] = [
  ["drawn", "As drawn"],
  ["adaptive", "Light and dark"],
  ["text", "Page’s text colour"],
];
const ABOUT_COLOUR: Record<Colour, string> = {
  drawn: "The same on every page.",
  adaptive: "Dark lines turn light when the reader’s device is in dark mode.",
  text: "Takes the text colour of the page around it. Paste the code: as an image file it is black.",
};

const EDGES: Option<"tight" | "sheet">[] = [
  ["tight", "Close to the drawing"],
  ["sheet", "Whole sheet"],
];

type Props = { options: ExportChoices; onChange: (change: Partial<ExportChoices>) => void };

export function ExportOptions({ options, onChange }: Props) {
  const { play, colour, crop, ending, delay, rest, ghost } = options;
  const loop = play === "loop";
  return (
    <>
      <Field
        label="When it draws"
        value={play}
        options={PLAYS}
        onChange={(v) => onChange({ play: v })}
        note={ABOUT_PLAY[play]}
      />
      {loop && (
        <Field
          label="After each round"
          value={ending}
          options={ENDINGS}
          onChange={(v) => onChange({ ending: v })}
        />
      )}
      {play !== "hover" && (
        <div className="settings">
          <Seconds
            label="Wait before it"
            ms={delay}
            max={5}
            onChange={(ms) => onChange({ delay: ms })}
          />
          {loop && (
            <Seconds
              label="Rest when done"
              ms={rest}
              max={10}
              onChange={(ms) => onChange({ rest: ms })}
            />
          )}
          <Slider
            label="Faint copy"
            value={ghost}
            max={0.5}
            step={0.05}
            text={`${Math.round(ghost * 100)} %`}
            showText
            onChange={(v) => onChange({ ghost: v })}
          />
        </div>
      )}
      <Field
        label="Colour"
        value={colour}
        options={COLOURS}
        onChange={(v) => onChange({ colour: v })}
        note={ABOUT_COLOUR[colour]}
      />
      <Field
        label="Edges"
        value={crop ? "tight" : "sheet"}
        options={EDGES}
        onChange={(v) => onChange({ crop: v === "tight" })}
      />
    </>
  );
}

type FieldProps<T extends string> = {
  label: string;
  value: T;
  options: Option<T>[];
  onChange: (value: T) => void;
  note?: string;
};

function Field<T extends string>({ label, note, ...choice }: FieldProps<T>) {
  return (
    <div className="field">
      <span className="cap">{label}</span>
      <Choice label={label} {...choice} />
      {note && <p className="note">{note}</p>}
    </div>
  );
}

type SecondsProps = { label: string; ms: number; max: number; onChange: (ms: number) => void };

const Seconds = ({ label, ms, max, onChange }: SecondsProps) => (
  <Slider
    label={label}
    value={ms / 1000}
    max={max}
    step={0.1}
    text={`${ms / 1000} s`}
    showText
    onChange={(s) => onChange(Math.round(s * 1000))}
  />
);
