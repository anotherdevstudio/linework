// Autosave in the browser. If the browser refuses, the drawings live until the tab closes, and the app says so.
import { get, set, update } from "idb-keyval";
import type { Take } from "../format/schema";
import type { PenChoice } from "./presets";
import { getState, type State, setState, subscribe } from "./store";

const KEYS = { takes: "linework:takes", pen: "linework:pen" } as const;
/** The shortest time between two saves. */
const SAVE_EVERY = 100;

type Saved = Pick<State, "takes" | "pen">;

async function read(): Promise<Partial<Saved>> {
  const [takes, pen] = await Promise.all([get<Take[]>(KEYS.takes), get<PenChoice>(KEYS.pen)]);
  // Old versions saved the pen colour by name.
  return { ...(Array.isArray(takes) && { takes }), ...(pen?.color.startsWith("#") && { pen }) };
}

/**
 * What to store when another tab may have saved since this tab did.
 * This tab's changes since `base` win. Everything else stays as `stored`.
 */
export function mergeTakes(stored: Take[], base: Take[], mine: Take[]): Take[] {
  const storedById = new Map(stored.map((t) => [t.id, t]));
  const baseById = new Map(base.map((t) => [t.id, t]));
  const mineIds = new Set(mine.map((t) => t.id));
  const own = mine.flatMap((t) => (baseById.get(t.id) === t ? (storedById.get(t.id) ?? []) : t));
  const fromOtherTabs = stored.filter((t) => !baseById.has(t.id) && !mineIds.has(t.id));
  return [...own, ...fromOtherTabs];
}

/** Puts the saved drawings before anything that was drawn while they loaded. */
function restore({ takes = [], ...rest }: Partial<Saved>) {
  const state = getState();
  const all = [...takes, ...state.takes];
  setState({
    ...rest,
    takes: all,
    past: state.past.map((step) => ({ ...step, takes: [...takes, ...step.takes] })),
    current: state.current ?? all.at(-1)?.id ?? null,
    hydrated: true,
  });
}

let started = false;

/** Loads what was saved, then saves every change. */
export async function startAutosave() {
  if (started) return;
  started = true;

  let saved: Saved;
  try {
    const found = await read();
    restore(found);
    saved = { takes: found.takes ?? [], pen: getState().pen };
  } catch {
    // Saving now could overwrite drawings that are there but could not be read.
    setState({ hydrated: true, unsaved: true });
    return;
  }

  const save = async () => {
    const { takes, pen } = getState();
    const base = saved;
    if (base.takes === takes && base.pen === pen) return;
    try {
      if (base.takes !== takes)
        await update<Take[]>(KEYS.takes, (stored = []) => mergeTakes(stored, base.takes, takes));
      if (base.pen !== pen) await set(KEYS.pen, pen);
      saved = { takes, pen };
      if (getState().unsaved) setState({ unsaved: false });
    } catch {
      if (!getState().unsaved) setState({ unsaved: true });
    }
  };

  // The first change is saved at once, so a stroke is safe when the hand lifts. The rest of a drag waits.
  let timer: ReturnType<typeof setTimeout> | undefined;
  const saveSoon = () => {
    const { takes, pen } = getState();
    if (timer || (saved.takes === takes && saved.pen === pen)) return;
    save();
    timer = setTimeout(() => {
      timer = undefined;
      save();
    }, SAVE_EVERY);
  };
  subscribe(saveSoon);
  saveSoon();
  document.addEventListener("visibilitychange", save);
}
