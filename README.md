<p align="center">
  <img src="docs/cup.svg" width="220" alt="A cup of coffee that draws itself, stroke by stroke">
</p>

<h1 align="center">Linework</h1>

<p align="center">
  Draw it once. Your website draws it again.<br>
  <a href="https://linework.anotherdevstudio.com"><b>Open Linework</b></a>
</p>

Draw with a pen, a finger or a mouse. Linework records how you drew it, with the order, speed and pressure of every
stroke, and gives you an SVG that draws itself the same way. The cup above is one: a single file, with no library and
no script.

It runs in your browser. There is no account, and nothing you draw is uploaded.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshot-dark.png">
  <img src="docs/screenshot-light.png" alt="Linework: the drawings on the left, the sheet with a cup, and the replay under it">
</picture>

## What you can do

- **Draw.** Fineliner, pen or brush, any colour and width. On an iPad, once you use the Pencil, your palm is ignored.
- **Trace.** Put an image under the sheet and draw over it. The image is not exported.
- **Tune.** Change the speed, limit the pauses, or set the pause before one stroke. Select a stroke to change its pen.
- **Export.** Only for the web: animated or still SVG, HTML, or a React component.

| Option        | Choices                                                       |
| ------------- | ------------------------------------------------------------- |
| When it draws | once, in a loop, on hover, when scrolled to                   |
| After a round | starts again, rewinds, fades out                              |
| Colour        | as drawn, adapts to light and dark, or the page's text colour |
| Timing        | wait before it starts, rest between rounds                    |
| Edges         | close to the drawing, or the whole sheet                      |
| Faint copy    | shows the finished drawing under the line while it is drawn   |

## Use the export

**Once** and **Loop** work as an image, anywhere an SVG works:

```html
<img src="cup.svg" width="220" alt="A cup of coffee">
```

**On hover**, **When scrolled to** and the page's text colour need the page around them. Use **Copy HTML** or
**Copy React**, and paste the code. Only "when scrolled to" adds a script, of one line.

If the reader asks their device for less motion, the finished drawing shows at once.

## How it works

A pen line changes its width, so it is not an SVG stroke. It is a filled outline, made with
[perfect-freehand](https://github.com/steveruizok/perfect-freehand). To draw it over time, the export covers each
outline with a mask. In the mask, a thick line follows the middle of the stroke, and CSS uncovers it at the speed that
was recorded.

Where a stroke crosses itself, one thick line would uncover the crossing too early. So the stroke is cut into pieces
there, and each piece has its own small mask. A browser test compares the exported file with the replay in the app.

Speed and pauses are settings on top of the recording, so you can always go back to how you drew it. Only a pause of more
than 3 seconds is shortened. **Linework file** saves the recording, with its pressure, timing and settings, as JSON. See [the file format](docs/format.md).

## Development

You need Node 24 and pnpm.

```sh
pnpm install
pnpm dev          # http://localhost:33601
pnpm check        # lint, types and unit tests
pnpm test:e2e     # Chrome and WebKit: pnpm exec playwright install chrome webkit
pnpm build        # static files in dist/
pnpm run deploy   # check, build, and send to Cloudflare
```

| Folder         | What it holds                                               |
| -------------- | ----------------------------------------------------------- |
| `src/line`     | geometry and timing: from a recording to outlines that play |
| `src/board`    | the sheet: records pointer events and draws on the canvas   |
| `src/drawings` | the state, undo, and autosave to IndexedDB                  |
| `src/export`   | SVG, HTML, React and zip                                    |
| `src/format`   | the file format, checked with Zod                           |
| `src/ui`       | the interface, in React                                     |

`line`, `format` and `export` do not import React or the interface.

`pnpm run deploy` sends it to Cloudflare. For your own copy, first change `name` and `routes` in `wrangler.jsonc`.

Bug reports and pull requests are welcome. For a larger change, open an issue first. Run `pnpm check` and
`pnpm test:e2e` before you send it.

It needs a browser from the middle of 2024 or later: Chrome 123, Firefox 120 or Safari 17.5. Exported files work in
older browsers too.

## License

[MIT](LICENSE). What you draw and export is yours.

The license does not cover the anotherdevstudio name and logo. The fonts, Geist and Libron, have their own license, the
SIL Open Font License, next to the files in `public/fonts`.

Made by [anotherdevstudio](https://anotherdevstudio.com).
