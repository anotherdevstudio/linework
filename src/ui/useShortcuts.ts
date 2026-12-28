import { useEffect } from "react";
import { actions } from "../drawings/actions";

const TEXT_FIELDS = "input:not([type=range]):not([type=color])";

/** Extras for a keyboard. Every one of them is also a button. */
export function useShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (document.querySelector("dialog[open]") || target.matches(TEXT_FIELDS)) return;
      const key = e.key.toLowerCase();
      if (e.metaKey || e.ctrlKey) {
        if (key !== "z") return;
        e.preventDefault();
        if (e.shiftKey) actions.redo();
        else actions.undo();
      } else if (key === " " && !target.matches("button, a, input[type=color]")) {
        e.preventDefault();
        actions.toggle();
      } else if (key === "n" && !e.altKey) actions.blank();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);
}
