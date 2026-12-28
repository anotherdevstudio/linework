import { expect, test } from "@playwright/test";
import {
  drawings,
  expectOnScreen,
  expectStored,
  line,
  openExample,
  sendPointers,
  strokes,
} from "./helpers";

test("draws, undoes, and keeps the drawing after a reload", async ({ page }) => {
  await page.goto("/");
  await sendPointers(page, [...line("mouse", 0.3), ...line("mouse", 0.6)]);
  await expect(strokes(page)).toHaveCount(2);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(strokes(page)).toHaveCount(1);
  await page.getByRole("button", { name: "Redo" }).click();
  await expectStored(page, 1, 2);
  await page.reload();
  await expect(strokes(page)).toHaveCount(2);
});

test("ignores a palm while a pen draws", async ({ page }) => {
  await page.goto("/");
  const pen = line("pen", 0.3);
  await sendPointers(page, [...pen.slice(0, 5), ...line("touch", 0.9), ...pen.slice(5)]);
  await sendPointers(page, line("touch", 0.8));
  await expect(strokes(page)).toHaveCount(1);
});

test("a pen replaces the palm that landed before it", async ({ page }) => {
  await page.goto("/");
  await sendPointers(page, [
    { pointer: "touch", type: "down", x: 0.9, y: 0.9 },
    ...line("pen", 0.3),
    { pointer: "touch", type: "up", x: 0.9, y: 0.9 },
  ]);
  await expect(strokes(page)).toHaveCount(1);
  const [stroke] = await page.evaluate(async () => {
    const { getState } = await import("/src/drawings/store.ts" as string);
    return getState().takes[0].strokes;
  });
  expect(stroke.pen.simulatePressure).toBe(false);
});

test("two tabs keep each other's drawings", async ({ page, context }) => {
  const other = await context.newPage();
  for (const tab of [page, other]) await tab.goto("/");
  for (const tab of [page, other]) {
    await sendPointers(tab, line("mouse", 0.5));
    await expect(strokes(tab)).toHaveCount(1);
  }
  await expectStored(page, 2, 2);
  await page.reload();
  await expect(drawings(page)).toHaveCount(2);
});

test("every menu opens on the screen", async ({ page }) => {
  await openExample(page);
  const narrow = await page.getByRole("button", { name: "Pen", exact: true }).isVisible();
  for (const name of [narrow ? "Pen" : "Pen settings", "Sheet: Square", "Actions for cup"]) {
    await page.getByRole("button", { name, exact: true }).click();
    await expectOnScreen(page.locator(".panel"), page);
    await page.keyboard.press("Escape");
    await expect(page.locator(".panel")).toHaveCount(0);
  }
  await expectOnScreen(page.getByRole("group", { name: "Drawing tools" }), page);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(overflow).toBe(0);
});

test("duplicates and deletes a drawing", async ({ page }) => {
  await openExample(page);
  await page.getByRole("button", { name: "Actions for cup" }).click();
  await page.getByRole("button", { name: "Duplicate" }).click();
  await expect(drawings(page)).toHaveCount(2);
  await page.getByRole("button", { name: "Actions for cup-1" }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(drawings(page)).toHaveCount(1);
});

test("changes the speed with the keyboard and resets it", async ({ page }) => {
  await openExample(page);
  const slider = page.getByRole("slider", { name: "Speed" });
  await slider.focus();
  for (let i = 0; i < 10; i++) await page.keyboard.press("ArrowRight");
  const reset = page.getByRole("button", { name: /^Speed .* reset/ });
  await expect(reset).toHaveText("1.41×");
  await reset.click();
  await expect(reset).toHaveText("1×");
});

test("sets the pause before one stroke, and takes it back", async ({ page }) => {
  await openExample(page);
  const clock = page.locator(".clock");
  await page.getByRole("button", { name: "Stroke 3" }).click();
  const before = await clock.textContent();
  await page.getByRole("slider", { name: "Pause before it" }).fill("3000");
  await expect(clock).not.toHaveText(before!);
  await page.getByRole("button", { name: /^Pause before it .* reset/ }).click();
  await expect(clock).toHaveText(before!);
});

test("opens a Linework file and refuses another one", async ({ page }) => {
  await page.goto("/");
  const input = page.locator('input[accept*="json"]');
  await input.setInputFiles("src/format/fixtures/example.linework.json");
  await expect(drawings(page)).toHaveCount(1);
  await input.setInputFiles({
    name: "bad.json",
    mimeType: "application/json",
    buffer: Buffer.from("{}"),
  });
  await expect(page.getByRole("alert")).toContainText("bad.json is not a Linework file. format:");
  await expect(drawings(page)).toHaveCount(1);
});

test("switches the theme, keeps it after a reload, and leaves the sheet light", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await openExample(page);
  const background = (selector: string) =>
    page.locator(selector).evaluate((element) => getComputedStyle(element).backgroundColor);
  const sheet = await background(".paper");
  const [light, dark] = ["rgb(247, 243, 234)", "rgb(29, 32, 39)"];
  expect(await background("body")).toBe(light);
  await page.getByRole("button", { name: "Dark theme" }).click();
  await page.reload();
  expect(await background("body")).toBe(dark);
  expect(await background(".paper")).toBe(sheet);
  await page.getByRole("button", { name: "Light theme" }).click();
  // Back on the system's theme, so it follows the system again.
  await page.emulateMedia({ colorScheme: "dark" });
  expect(await background("body")).toBe(dark);
});
