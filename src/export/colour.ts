/** The same colour for a dark page: a dark one gets the opposite lightness, a light one stays. */
export function onDark(hex: string): string {
  const full = hex.length < 7 ? hex.replace(/[0-9a-f]/gi, "$&$&") : hex;
  const channel = (at: number) => Number.parseInt(full.slice(at, at + 2), 16);
  const [r, g, b] = [channel(1), channel(3), channel(5)];
  if (0.3 * r + 0.59 * g + 0.11 * b > 130) return hex;
  // Turns lightness l into 1 - l, and keeps the hue.
  const shift = 255 - Math.max(r, g, b) - Math.min(r, g, b);
  const flip = (v: number) =>
    Math.min(255, Math.max(0, v + shift))
      .toString(16)
      .padStart(2, "0");
  return `#${flip(r)}${flip(g)}${flip(b)}`;
}
