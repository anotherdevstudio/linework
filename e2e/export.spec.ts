import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { openExample } from "./helpers";

test("downloads an SVG that moves as a plain image, then rests", async ({ page, isMobile }) => {
  test.skip(isMobile, "touch devices open the share sheet");
  await openExample(page);
  await page.getByRole("button", { name: "Export" }).click();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Animated SVG" }).click(),
  ]);
  expect(download.suggestedFilename()).toBe("cup.svg");

  const svg = await readFile(await download.path(), "base64");
  await page.setContent(`<img width="300" src="data:image/svg+xml;base64,${svg}">`);
  const early = await page.screenshot();
  await page.waitForTimeout(1200);
  const later = await page.screenshot();
  await page.waitForTimeout(3000);
  const finished = await page.screenshot();
  await page.waitForTimeout(400);
  expect(early.equals(later)).toBe(false);
  expect(later.equals(finished)).toBe(false);
  expect(finished.equals(await page.screenshot())).toBe(true);
});

test("starts when it is scrolled to", async ({ page }) => {
  await page.goto("/");
  const code = await page.evaluate(async () => {
    const { toHtml } = await import("/src/export/code.ts" as string);
    const { exampleDrawing } = await import("/src/drawings/example.ts" as string);
    return toHtml(exampleDrawing(), { play: "view" }) as string;
  });
  await page.setContent(`<div style="height:3000px"></div>${code}`);
  const svg = page.locator("svg");
  await expect(svg).toHaveClass("wait");
  await svg.scrollIntoViewIfNeeded();
  await expect(svg).toHaveClass("play");
});

// The exported animation and the replay in the app draw the same thing in two ways.
test("shows the same as the replay at every moment", async ({ page }) => {
  await page.goto("/");
  const worst = await page.evaluate(async () => {
    const { toSvg } = await import("/src/export/svg.ts" as string);
    const { drawStrokes } = await import("/src/board/draw.ts" as string);
    const { played } = await import("/src/line/timing.ts" as string);
    const SIZE = 400;
    const MS = 2000;

    const paths: Record<string, (t: number) => [number, number]> = {
      loops: (t) => [
        12 + 70 * t - 13 * Math.sin(t * Math.PI * 10),
        50 + 17 * Math.cos(t * Math.PI * 10),
      ],
      zigzag: (t) => {
        const row = Math.floor(t * 14);
        const along = t * 14 - row;
        return [15 + 70 * (row % 2 ? 1 - along : along), 20 + 56 * t];
      },
    };
    const canvas = () => {
      const element = document.createElement("canvas");
      element.width = SIZE;
      element.height = SIZE;
      return element.getContext("2d", { willReadFrequently: true })!;
    };
    const alpha = (ctx: CanvasRenderingContext2D) =>
      ctx.getImageData(0, 0, SIZE, SIZE).data.filter((_, i) => i % 4 === 3);

    const result = { early: 0, missing: 0 };
    for (const [name, path] of Object.entries(paths)) {
      const points = Array.from({ length: 161 }, (_, i) => [
        ...path(i / 160),
        0.35 + 0.3 * Math.sin(i / 9),
        (i / 160) * MS,
      ]);
      const pen = { size: 3, color: "#000000", simulatePressure: false };
      const take = { id: name, name, duration: MS, strokes: [{ start: 0, points, pen }] };
      const svg: string = toSvg(take, { crop: false });
      for (const at of [400, 900, 1300, 1700, MS]) {
        const image = new Image();
        const frozen = svg
          .replace(
            /animation:var\(--k\) ([\d.]+)s linear both/,
            `animation:var(--k) $1s linear -${at}ms both paused`,
          )
          .replace(/ width="\d+" height="\d+" role/, ` width="${SIZE}" height="${SIZE}" role`);
        image.src = `data:image/svg+xml,${encodeURIComponent(frozen)}`;
        await image.decode();
        const [exported, replayed] = [canvas(), canvas()];
        exported.drawImage(image, 0, 0, SIZE, SIZE);
        drawStrokes(replayed, take, played(take).strokes, { scale: SIZE / 100, at });
        const [a, b] = [alpha(exported), alpha(replayed)];
        const count = (test: (i: number) => boolean) =>
          a.reduce((sum, _, i) => sum + (test(i) ? 1 : 0), 0);
        const ink = count((i) => b[i]! > 128);
        result.early = Math.max(result.early, count((i) => a[i]! > 200 && b[i]! < 40) / ink);
        result.missing = Math.max(result.missing, count((i) => a[i]! < 40 && b[i]! > 200) / ink);
      }
    }
    return result;
  });
  expect(worst.early).toBeLessThan(0.02);
  expect(worst.missing).toBeLessThan(0.01);
});
