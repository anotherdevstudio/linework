import { useCallback, useState } from "react";
import { Board } from "./board/Board";
import { actions } from "./drawings/actions";
import { currentTake, useLinework } from "./drawings/store";
import { decode } from "./format/decode";
import { Drawings } from "./ui/Drawings";
import { ExportSheet } from "./ui/export/ExportSheet";
import { useMessage } from "./ui/parts/useMessage";
import { Timeline } from "./ui/Timeline";
import { TopBar } from "./ui/TopBar";
import { Tools } from "./ui/tools/Tools";
import { useTrace } from "./ui/tools/useTrace";
import { useFileDrop } from "./ui/useFileDrop";
import { useShortcuts } from "./ui/useShortcuts";

const UNSAVED = "This browser does not save your drawings. Export what you want to keep.";

export function App() {
  const take = useLinework(currentTake);
  const trace = useTrace();
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useMessage(8000);
  const unsaved = useLinework((s) => s.unsaved);

  const openFile = useCallback(
    async (file: File) => {
      const result = decode(await file.text());
      if (!result.ok) setError(`${file.name} is not a Linework file. ${result.error}`);
      else if (!result.file.takes.some((t) => t.strokes.length > 0))
        setError(`${file.name} has no drawings.`);
      else {
        setError("");
        actions.add(result.file.takes, result.file.board);
      }
    },
    [setError],
  );
  const { show } = trace;
  const onDrop = useCallback(
    (file: File) => (file.type.startsWith("image/") ? show(file) : openFile(file)),
    [show, openFile],
  );
  useFileDrop(onDrop);
  useShortcuts();

  const startExport = () => {
    actions.pause();
    setExporting(true);
  };

  return (
    <div className="app">
      <TopBar
        take={take}
        error={error || (unsaved ? UNSAVED : "")}
        onOpenFile={openFile}
        onExport={startExport}
      />
      <Drawings />
      <main className="work">
        <Tools trace={trace} />
        <Board trace={trace.trace} />
        <Timeline />
      </main>
      {exporting && take && <ExportSheet take={take} onClose={() => setExporting(false)} />}
    </div>
  );
}
