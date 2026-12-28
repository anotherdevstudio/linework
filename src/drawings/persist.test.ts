import { expect, test } from "vitest";
import { drawing } from "../testing";
import { mergeTakes } from "./persist";

const [a, b, c] = ["a", "b", "c"].map((id) => drawing({ id })) as [
  ReturnType<typeof drawing>,
  ReturnType<typeof drawing>,
  ReturnType<typeof drawing>,
];
const renamed = { ...a, name: "renamed" };

test.each([
  ["a drawing of each tab is kept", [a, b], [a], [a, c], [a, c, b]],
  ["a drawing deleted here goes", [a, b], [a, b], [b], [b]],
  ["a drawing deleted in the other tab stays deleted", [b], [a, b], [a, b], [b]],
  ["a change here wins", [a, b], [a, b], [renamed, b], [renamed, b]],
  ["a change in the other tab is kept", [renamed], [a], [a, c], [renamed, c]],
])("%s", (_, stored, base, mine, expected) => {
  expect(mergeTakes(stored, base, mine)).toEqual(expected);
});
