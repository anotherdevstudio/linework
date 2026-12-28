import { Check, Copy, Download, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useLinework } from "../../drawings/store";
import { toHtml, toReact } from "../../export/code";
import { dataFile, deliver, svgFile, zipFile } from "../../export/files";
import { DEFAULTS } from "../../export/options";
import { toSvg } from "../../export/svg";
import type { Take } from "../../format/schema";
import { useMessage } from "../parts/useMessage";
import { type ExportChoices, ExportOptions } from "./ExportOptions";
import { Preview } from "./Preview";
import { useGzipSize } from "./useGzipSize";

// Kept until the page closes, so that a set of drawings gets the same settings.
let lastChoices: ExportChoices = { ...DEFAULTS, play: "once" };

export function ExportSheet({ take, onClose }: { take: Take; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [options, setOptions] = useState(lastChoices);
  const code = useMemo(() => toHtml(take, options), [take, options]);

  useEffect(() => dialog.current?.showModal(), []);
  const close = () => dialog.current?.close();
  const change = (next: Partial<ExportChoices>) => {
    lastChoices = { ...options, ...next };
    setOptions(lastChoices);
  };

  return (
    // The keyboard closes it with Escape, which the browser handles.
    // biome-ignore lint/a11y/useKeyWithClickEvents: a click on the backdrop closes the dialog
    <dialog
      ref={dialog}
      className="export"
      aria-labelledby="export-title"
      onClose={onClose}
      onClick={(e) => e.target === dialog.current && close()}
    >
      <div className="export-in">
        <Preview code={code} />
        <div className="export-form">
          <header>
            <h2 id="export-title">Export {take.name}</h2>
            <button type="button" className="tool" aria-label="Close" onClick={close}>
              <X aria-hidden size={18} />
            </button>
          </header>
          <ExportOptions options={options} onChange={change} />
          <Results take={take} options={options} code={code} />
        </div>
      </div>
    </dialog>
  );
}

const kilobytes = (bytes: number) => `${(bytes / 1024).toFixed(1)} KB`;

type ResultsProps = { take: Take; options: ExportChoices; code: string };

function Results({ take, options, code }: ResultsProps) {
  const takes = useLinework((s) => s.takes);
  const [message, say] = useMessage(2200);
  const zipped = useGzipSize(code);
  const size = kilobytes(new Blob([code]).size) + (zipped ? `, ${kilobytes(zipped)} gzipped` : "");
  // These two depend on the page around them, so an image file would not work.
  const needsPage = options.play === "hover" || options.play === "view";

  const save = async (file: File | Promise<File>) => say(await deliver(await file));
  const copy = async (kind: "HTML" | "React") => {
    try {
      await navigator.clipboard.writeText(kind === "HTML" ? code : toReact(take, options));
      say(`${kind} copied`);
    } catch {
      say("The browser blocked copying");
    }
  };

  return (
    <>
      <div className="go">
        {!needsPage && (
          <button
            type="button"
            className="btn ink"
            onClick={() => save(svgFile(take, toSvg(take, options)))}
          >
            <Download aria-hidden size={16} />
            Animated SVG
          </button>
        )}
        {(["HTML", "React"] as const).map((kind) => {
          const Icon = message === `${kind} copied` ? Check : Copy;
          const main = needsPage && kind === "HTML";
          return (
            <button
              key={kind}
              type="button"
              className={main ? "btn ink" : "btn"}
              onClick={() => copy(kind)}
            >
              <Icon aria-hidden size={16} />
              Copy {kind}
            </button>
          );
        })}
        <span className="note" role="status">
          {message || size}
        </span>
      </div>
      <div className="other">
        <span className="cap">Other files</span>
        <button
          type="button"
          className="link"
          onClick={() => save(svgFile(take, toSvg(take, { ...options, play: "still" })))}
        >
          Still SVG
        </button>
        <button
          type="button"
          className="link"
          title="Opens again in Linework, with every point and its time"
          onClick={() => save(dataFile([take]))}
        >
          Linework file
        </button>
        {takes.length > 1 && (
          <button type="button" className="link" onClick={() => save(zipFile(takes))}>
            All {takes.length} drawings (zip)
          </button>
        )}
      </div>
    </>
  );
}
