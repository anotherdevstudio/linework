import type { CSSProperties } from "react";

/** Inline styles with custom properties, which React's types do not know. */
export const cssVars = (vars: Record<`--${string}`, string>) => vars as CSSProperties;
