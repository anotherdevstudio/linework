import { type ReactNode, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

const GAP = 6;
const EDGE = 8;

type Props = {
  label: string;
  button: ReactNode;
  children: ReactNode | ((close: () => void) => ReactNode);
  className?: string;
};

/**
 * A button with a panel next to it. Closes on a click elsewhere and on Escape.
 * The panel is fixed to the window, so no parent may have a CSS transform.
 */
export function Popover({ label, button, children, className = "tool" }: Props) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);

  useLayoutEffect(() => {
    if (!open) return;
    const { left, top, bottom } = trigger.current!.getBoundingClientRect();
    const { offsetWidth, offsetHeight, style } = panel.current!;
    const below = bottom + GAP;
    const fits = below + offsetHeight <= innerHeight - EDGE;
    style.left = `${Math.max(EDGE, Math.min(left, innerWidth - offsetWidth - EDGE))}px`;
    style.top = `${fits ? below : Math.max(EDGE, top - GAP - offsetHeight)}px`;
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      close();
      trigger.current?.focus();
    };
    addEventListener("pointerdown", onDown, true);
    addEventListener("keydown", onKey);
    addEventListener("resize", close);
    return () => {
      removeEventListener("pointerdown", onDown, true);
      removeEventListener("keydown", onKey);
      removeEventListener("resize", close);
    };
  }, [open, close]);

  return (
    <div ref={root} className="pop">
      <button
        ref={trigger}
        type="button"
        className={className}
        aria-expanded={open}
        aria-label={label}
        title={label}
        onClick={() => setOpen(!open)}
      >
        {button}
      </button>
      {open && (
        <div ref={panel} className="panel" role="group" aria-label={label}>
          {typeof children === "function" ? children(close) : children}
        </div>
      )}
    </div>
  );
}
