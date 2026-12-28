# Linework

Read `README.md` for what it does and the folders, and `docs/format.md` before you change `src/format`.

## Rules

- Client-side only: no server, no analytics, no uploads. `public/_headers` enforces it.
- The preview runs the real export. The recording is never changed: speed and pauses are settings on top.
- Exports are for websites: SVG, HTML and React. No video or GIF.
- Every action is a visible button. Shortcuts are extras.
- Colours come from `src/styles/tokens.css`, with a light and a dark value. Rust is only the brand and a pen colour.
- No CSS transform or containment on a parent of `.panel`: it is fixed to the window.

## Checks

`pnpm check`, `pnpm test:e2e` and `pnpm build`. For a visual change, look at desktop, iPad and phone in both themes.
Ask before you run `pnpm run deploy`.
