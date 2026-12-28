# The Linework file

A `.linework.json` file holds drawings with every recorded point and its time. The rules are in
[`src/format/schema.ts`](../src/format/schema.ts), and a complete file is in
[`src/format/fixtures`](../src/format/fixtures/example.linework.json).

This is version 1. Files that exist must stay readable: new fields are optional, and any other change needs a new version.

```jsonc
{
  "format": "linework",
  "version": 1,
  "createdAt": "2026-10-13T14:00:00Z",
  "device": { "pointerType": "pen", "ua": "…" },
  "board": { "width": 100, "height": 100 },
  "takes": [
    {
      "id": "t1",
      "name": "cup",
      "duration": 1840,
      "strokes": [
        {
          "start": 0,
          "points": [[12.5, 40.25, 0.5, 0], [13.1, 40.9, 0.62, 8]],
          "tilt": [[0, 0], [12, 4]],
          "pen": { "size": 2, "color": "#1d2027", "simulatePressure": false }
        }
      ]
    }
  ]
}
```

All times are whole milliseconds, and are divided by `timeScale` if there is one. Multiply them by it to get the times
that were recorded.

## A take is one drawing

| Field       | Meaning                                                                                 |
| ----------- | --------------------------------------------------------------------------------------- |
| `duration`  | ms, from the start of the first stroke to the end of the last one                       |
| `board`     | optional: the size of this drawing's sheet. It wins over the file's `board`             |
| `timeScale` | optional: the speed, 0.25 to 4. The times in the file already have it                   |
| `maxPause`  | optional: the longest pause between strokes, in ms. Not applied: `start` is as recorded |
| `render`    | optional: one pen for all the strokes, from older files                                 |
| `prompt`    | optional: what the person was asked to draw, from older files                           |

## A stroke

| Field    | Meaning                                                                                                                |
| -------- | ---------------------------------------------------------------------------------------------------------------------- |
| `start`  | ms from the start of the drawing                                                                                       |
| `points` | `[x, y, pressure, t]`: board units, pressure 0 to 1 (a mouse has 0.5), ms from the stroke's start. Times never go back |
| `tilt`   | optional: `[tiltX, tiltY]` in degrees, one for each point                                                              |
| `pen`    | optional: wins over the take's `render`                                                                                |
| `pause`  | optional: the pause before it, in ms. It wins over `maxPause`, and is not applied to `start`                           |

`pen` has `size` (board units), `color` and `simulatePressure` (width from speed, for a finger or a mouse). It can also
have `thinning` (how much pressure changes the width, 0 to 1), `taper` (length of the pointed ends, in pen widths) and
`streamline` (smoothing, 0 to 1).

To play a drawing, go through the strokes in order. The pause before a stroke is its `pause`. Without one, it is the
time since the end of the stroke before it, cut to `maxPause`.

Colours are hex only, because they end up inside SVG code.
