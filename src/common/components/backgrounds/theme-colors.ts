/**
 * Readers for the live theme CSS variables. The theme tokens in index.css are
 * stored as space-separated RGB triples (`--th-accent: 103 232 249`) so that
 * tailwind can compose them with an alpha channel; three.js needs real numbers,
 * so every 3D background reads them through here.
 */

export type Rgb = [number, number, number];

/** Parses a `--th-*` variable into an RGB triple, falling back if unreadable. */
export const readThemeRgb = (name: string, fallback: Rgb): Rgb => {
  if (typeof window === "undefined") return fallback;
  const raw = getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
  const parts = raw.split(/\s+/).map(Number);
  if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) {
    return [parts[0], parts[1], parts[2]];
  }
  return fallback;
};

/** Same as `readThemeRgb`, as a `#rrggbb` string three.js can consume directly. */
export const readThemeHex = (name: string, fallback: Rgb): string =>
  `#${readThemeRgb(name, fallback)
    .map((n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0"))
    .join("")}`;

/**
 * Perceived brightness of a colour, 0 (black) to 1 (white). Used to decide
 * whether a background can blend additively: additive blending only reads as
 * light against a dark page, and washes out completely on the light theme.
 */
export const luminance = ([r, g, b]: Rgb): number =>
  (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
