import { Moon, RotateCcw, Sun } from "lucide-react";
import { useState } from "react";
import { DARK_PAGE } from "../../export/svg";

const PAGES = {
  light: { text: "#1d2027", paper: "#fffdf8", dark: "@media not all" },
  dark: { text: "#f7f3ea", paper: "#1d2027", dark: "@media all" },
};

function pageWith(code: string, night: boolean): string {
  const { text, paper, dark } = PAGES[night ? "dark" : "light"];
  const body = `display:grid;place-items:center;color:${text};background:${paper}`;
  const css = `html,body{height:100%;margin:0}body{${body}}svg{width:84%;height:84%}`;
  return `<!doctype html><style>${css}</style>${code.replace(DARK_PAGE, dark)}`;
}

/** Runs the real output in a closed frame, on a light or a dark page. */
export function Preview({ code }: { code: string }) {
  const [night, setNight] = useState(false);
  const [run, setRun] = useState(0);
  const Icon = night ? Sun : Moon;
  return (
    <div className="preview" data-night={night || undefined}>
      <iframe key={run} title="Preview" sandbox="allow-scripts" srcDoc={pageWith(code, night)} />
      <button type="button" className="btn quiet" onClick={() => setRun(run + 1)}>
        <RotateCcw aria-hidden size={15} />
        Replay
      </button>
      <button
        type="button"
        className="btn quiet night"
        aria-label="Show on a dark page"
        title={night ? "Show on a light page" : "Show on a dark page"}
        aria-pressed={night}
        onClick={() => setNight(!night)}
      >
        <Icon aria-hidden size={17} />
      </button>
    </div>
  );
}
