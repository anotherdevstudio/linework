import { FolderOpen, Moon, Share, Sun } from "lucide-react";
import { type KeyboardEvent, useRef } from "react";
import { actions } from "../drawings/actions";
import type { Take } from "../format/schema";
import { FileInput, type FilePicker } from "./parts/FileInput";
import { toggleTheme, useTheme } from "./useTheme";

type Props = {
  take: Take | null;
  error: string;
  onOpenFile: (file: File) => void;
  onExport: () => void;
};

export function TopBar({ take, error, onOpenFile, onExport }: Props) {
  const picker = useRef<FilePicker>(null);
  return (
    <header className="top">
      <h1 className="wordmark">
        line<span>work</span>
      </h1>
      {take && <NameField key={take.id + take.name} name={take.name} />}
      <span className="error" role="alert" title={error}>
        {error}
      </span>
      <ThemeButton />
      <button
        type="button"
        className="btn quiet"
        title="Open a Linework file"
        aria-label="Open a file"
        onClick={() => picker.current?.open()}
      >
        <FolderOpen aria-hidden size={16} />
        <span className="hide-s">Open</span>
      </button>
      <FileInput ref={picker} accept=".json,application/json" onPick={onOpenFile} />
      <button type="button" className="btn ink" disabled={!take} onClick={onExport}>
        <Share aria-hidden size={16} />
        Export
      </button>
    </header>
  );
}

function ThemeButton() {
  const dark = useTheme() === "dark";
  const Icon = dark ? Sun : Moon;
  const label = dark ? "Light theme" : "Dark theme";
  return (
    <button type="button" className="tool" aria-label={label} title={label} onClick={toggleTheme}>
      <Icon aria-hidden size={17} />
    </button>
  );
}

/** Saves on Enter and when it loses focus. Escape and an empty name bring the old name back. */
function NameField({ name }: { name: string }) {
  const press = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") e.currentTarget.value = name;
    if (e.key === "Escape" || e.key === "Enter") e.currentTarget.blur();
  };
  return (
    <input
      className="name"
      aria-label="Drawing name"
      title="Rename"
      defaultValue={name}
      size={Math.max(6, name.length)}
      maxLength={60}
      onKeyDown={press}
      onBlur={(e) => {
        e.currentTarget.value = e.currentTarget.value.trim() || name;
        actions.rename(e.currentTarget.value);
      }}
    />
  );
}
