// The sheet's height on the screen in CSS px, or null for as large as fits. It changes the scale of the hand's
// movement, never the drawing.
import { useSyncExternalStore } from "react";

export const MIN_HEIGHT = 32;
export const HEIGHTS = [256, 128, 64, 32] as const;

const KEY = "linework:boardSize";

function read(): number | null {
  try {
    const saved = Number(localStorage.getItem(KEY));
    return saved >= MIN_HEIGHT ? saved : null;
  } catch {
    return null;
  }
}

let height = read();
const listeners = new Set<() => void>();

export function setSheetHeight(next: number | null) {
  height = next === null ? null : Math.max(MIN_HEIGHT, Math.round(next));
  try {
    if (height === null) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, String(height));
  } catch {
    // Kept for this visit only.
  }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const useSheetHeight = () => useSyncExternalStore(subscribe, () => height);
