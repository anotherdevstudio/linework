type Props = {
  label: string;
  value: number;
  max: number;
  step: number;
  /** The value in words, for screen readers. */
  text: string;
  /** Also shows `text` after the slider. */
  showText?: boolean;
  onChange: (value: number) => void;
};

export function Slider({ label, text, showText, onChange, ...range }: Props) {
  return (
    <label>
      <span className="cap">{label}</span>
      <input
        type="range"
        min={0}
        {...range}
        aria-valuetext={text}
        onChange={(e) => onChange(+e.currentTarget.value)}
      />
      {showText && <output>{text}</output>}
    </label>
  );
}
