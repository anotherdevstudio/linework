import * as React from "react";
import * as jsxRuntime from "react/jsx-runtime";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import { beforeAll, describe, expect, test, vi } from "vitest";
import { decode, restoreTimeScale } from "../format/decode";
import { withPause, withSpeed, withStrokePause } from "../line/timing";
import { drawing, loop, stroke } from "../testing";
import { toHtml, toReact } from "./code";
import { onDark } from "./colour";
import { cleanName, dataFile, zipFile } from "./files";
import type { Ending } from "./options";
import { toSvg } from "./svg";

/** The percentages of every `@keyframes` rule in the file. */
function keyframes(svg: string): number[][] {
  const rules = svg.matchAll(/@keyframes [\w-]+\{((?:[^{}]+\{[^{}]*\})+)\}/g);
  return [...rules].map((rule) => [...rule[1]!.matchAll(/([\d.]+)%/g)].map((m) => Number(m[1])));
}
const masks = (svg: string) => [...svg.matchAll(/<mask [^>]*width="([\d.]+)"/g)];

describe("animated SVG", () => {
  test.each<Ending>(["restart", "rewind", "fade"])(
    "a loop that ends with %s has ordered keyframes up to 100 %%",
    (ending) => {
      const dot = { start: 300, points: [[5, 5, 0.5, 0]] } as typeof loop;
      const take = drawing({ strokes: [stroke(0), dot, stroke(500)] });
      const all = keyframes(toSvg(take, { play: "loop", ending, delay: 500, ghost: 0.2 }));
      expect(all).toHaveLength(ending === "fade" ? 4 : 3);
      for (const steps of all) {
        expect(steps).toEqual(steps.toSorted((a, b) => a - b));
        expect(steps.at(-1)).toBe(100);
      }
    },
  );

  test("a line that crosses itself is cut, and each mask is as small as its piece", () => {
    const found = masks(toSvg(drawing({ strokes: [loop] }), { crop: false }));
    expect(found.length).toBeGreaterThan(1);
    expect(found.length).toBeLessThan(5);
    for (const [, width] of found) expect(Number(width)).toBeLessThan(50);
  });

  test("a still drawing has no masks and no styles", () => {
    expect(toSvg(drawing(), { play: "still" })).not.toMatch(/mask|style/);
  });

  test("the name cannot break out of its attribute", () => {
    expect(toSvg(drawing({ name: 'x"<b>' }))).toContain('aria-label="x&quot;&lt;b>"');
  });

  test("a single tap is a round dot in the middle of the tap", () => {
    const tap = { start: 0, points: [[50, 50, 0.5, 0]] } as typeof loop;
    const svg = toSvg(drawing({ strokes: [tap] }), { play: "still" });
    const [x, y, width, height] = svg
      .match(/viewBox="([^"]+)"/)![1]!
      .split(" ")
      .map(Number);
    expect(width).toBeCloseTo(height!, 0);
    expect(x! + width! / 2).toBeCloseTo(50, 0);
    expect(y! + height! / 2).toBeCloseTo(50, 0);
  });

  test("ink over the edge of the sheet is cut there", () => {
    const over = {
      start: 0,
      points: [
        [80, 50, 0.5, 0],
        [115, 50, 0.5, 100],
      ],
    } as typeof loop;
    const svg = toSvg(drawing({ strokes: [over] }), { play: "still" });
    const [x, , width] = svg
      .match(/viewBox="([^"]+)"/)![1]!
      .split(" ")
      .map(Number);
    expect(x! + width!).toBeCloseTo(100);
  });

  test("a drawing that waits for the reader shows at once without motion", () => {
    const calm = (play: "view" | "once") =>
      toSvg(drawing(), { play }).match(/reduced-motion:reduce\)\{(.*?)\}\}/)![1];
    expect(calm("view")).toContain(".d{opacity:1!important");
    expect(calm("once")).not.toContain("opacity");
  });

  test("the faint copy is left out where the drawing already shows", () => {
    expect(toSvg(drawing(), { play: "hover", ghost: 0.3 })).not.toContain('opacity="0.3"');
    expect(toSvg(drawing(), { play: "loop", ghost: 0.3 })).toContain('opacity="0.3"');
  });

  test("the same drawing with other options or another pen has another id", () => {
    const id = (svg: string) => svg.match(/id="([^"]+)"/)![1];
    expect(id(toSvg(drawing(), { play: "once" }))).not.toBe(id(toSvg(drawing(), { play: "loop" })));
    const thick = { size: 8, color: "#000", simulatePressure: true };
    const pen = drawing({ strokes: [{ ...stroke(), pen: thick }] });
    expect(id(toSvg(pen))).not.toBe(id(toSvg(drawing({ strokes: [stroke()] }))));
  });
});

describe("colours", () => {
  test("ink turns light on a dark page, and a light colour stays", () => {
    expect(onDark("#1d2027")).toBe("#d8dbe2");
    expect(onDark("#f7f3ea")).toBe("#f7f3ea");
  });

  test("adaptive adds a dark rule, and text follows the page", () => {
    expect(toSvg(drawing(), { colour: "adaptive" })).toContain("prefers-color-scheme:dark");
    expect(toSvg(drawing(), { colour: "text" })).toContain('fill="currentColor"');
  });
});

describe("code", () => {
  test("only the start on scroll needs a script", () => {
    expect(toHtml(drawing(), { play: "view" })).toContain("IntersectionObserver");
    expect(toHtml(drawing(), { play: "hover" })).not.toContain("<script");
  });

  test.each([
    ["my cup-of tea", "MyCupOfTea"],
    ["2 cups", "Drawing2Cups"],
    ["żółć", "Drawing"],
  ])("a drawing named %s becomes a component", (name, component) => {
    const code = toReact(drawing({ name }), { play: "view" });
    expect(code).toMatch(new RegExp(`function ${component}\\w*\\(`));
  });
});

describe("the React component", () => {
  test.each(["once", "view"] as const)("compiles and renders with %s", (play) => {
    const { outputText } = ts.transpileModule(toReact(drawing({ name: "my cup" }), { play }), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
    });
    const exported: { MyCup?: () => null } = {};
    new Function("exports", "require", outputText)(exported, () => ({ ...React, ...jsxRuntime }));
    const html = renderToStaticMarkup(React.createElement(exported.MyCup!));
    expect(html).toBe(`<span>${toSvg(drawing({ name: "my cup" }), { play })}</span>`);
  });
});

describe("files", () => {
  beforeAll(() => {
    vi.stubGlobal("navigator", { userAgent: "test" });
  });

  test("a Linework file keeps the recording and its settings", async () => {
    const take = withStrokePause(withSpeed(withPause(drawing(), 300), 2), 1, 700);
    const result = decode(await dataFile([take]).text());
    if (!result.ok) throw new Error(result.error);
    expect(result.file.takes[0]!.strokes.map((s) => s.start)).toEqual([200, 1250]);
    expect(restoreTimeScale(result.file.takes[0]!)).toEqual(take);
  });

  test("a zip holds the recording and two SVGs for each drawing", async () => {
    const file = await zipFile([drawing(), drawing({ id: "t2", name: "A" })]);
    const text = new TextDecoder("latin1").decode(await file.arrayBuffer());
    for (const name of ["animated/a.svg", "still/a.svg", "animated/A-2.svg", ".linework.json"]) {
      expect(text).toContain(name);
    }
  });

  test("a name becomes a safe file name", () => {
    expect(cleanName(" ../my cup! ")).toBe("my-cup");
    expect(cleanName("żółta filiżanka")).toBe("żółta-filiżanka");
    expect(cleanName("???")).toBe("drawing");
  });
});
