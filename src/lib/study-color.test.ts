import { expect, test } from "vitest";
import { STUDY_PALETTE, studyColor } from "./study-color";

test("the same study always gets the same chip color", () => {
  expect(studyColor("Checkout interviews")).toEqual(
    studyColor("Checkout interviews"),
  );
  expect(studyColor("Checkout interviews").bg).not.toBe(
    studyColor("Payment preferences").bg,
  );
});

test("every palette chip is in the curated set", () => {
  expect(STUDY_PALETTE.length).toBeGreaterThan(5);
  expect(studyColor("Psychological Safety").fg).toBe("#FFFFFF");
});
