import { expect, type Locator, type Page } from "@playwright/test";

type PointerKind = "pen" | "touch" | "mouse";
export type Move = { pointer: PointerKind; type: "down" | "move" | "up"; x: number; y: number };

/** Sends pointer events to the sheet. `x` and `y` are parts of its size, 0 to 1. */
export async function sendPointers(page: Page, moves: Move[]) {
  await page.locator(".paper").evaluate((sheet, events) => {
    // Made-up pointers cannot be captured.
    sheet.setPointerCapture = () => {};
    const box = sheet.getBoundingClientRect();
    const ids = { pen: 11, touch: 12, mouse: 13 };
    for (const { pointer, type, x, y } of events) {
      sheet.dispatchEvent(
        new PointerEvent(`pointer${type}`, {
          bubbles: true,
          pointerId: ids[pointer],
          pointerType: pointer,
          button: type === "move" ? -1 : 0,
          pressure: type === "up" ? 0 : 0.6,
          clientX: box.left + box.width * x,
          clientY: box.top + box.height * y,
        }),
      );
    }
  }, moves);
}

export function line(pointer: PointerKind, y: number): Move[] {
  const steps = Array.from({ length: 20 }, (_, i) => 0.2 + (i / 19) * 0.6);
  return [
    { pointer, type: "down", x: 0.2, y },
    ...steps.map((x): Move => ({ pointer, type: "move", x, y })),
    { pointer, type: "up", x: 0.8, y },
  ];
}

export const strokes = (page: Page) =>
  page.getByRole("group", { name: "Strokes" }).getByRole("button");
export const drawings = (page: Page) => page.getByRole("complementary").getByRole("listitem");

export async function openExample(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Show me an example" }).click();
  await expect(strokes(page)).toHaveCount(5);
}

export async function expectOnScreen(target: Locator, page: Page) {
  const box = (await target.boundingBox())!;
  const view = page.viewportSize()!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(view.width);
  expect(box.y + box.height).toBeLessThanOrEqual(view.height);
}

/** Waits until the browser has stored this many strokes in this many drawings. */
export async function expectStored(page: Page, drawings: number, strokes: number) {
  const stored = () =>
    page.evaluate(
      () =>
        new Promise<number[]>((resolve) => {
          const open = indexedDB.open("keyval-store");
          open.onsuccess = () => {
            const store = open.result.transaction("keyval").objectStore("keyval");
            const request = store.get("linework:takes");
            request.onsuccess = () => {
              const takes: { strokes: unknown[] }[] = request.result ?? [];
              open.result.close();
              resolve([takes.length, takes.reduce((sum, t) => sum + t.strokes.length, 0)]);
            };
          };
        }),
    );
  await expect.poll(stored).toEqual([drawings, strokes]);
}
