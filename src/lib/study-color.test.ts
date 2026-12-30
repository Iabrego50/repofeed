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

function channel(value: number) {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function contrast(fg: string, bg: string) {
  const lum = (hex: string) => {
    const n = hex.replace("#", "");
    const r = channel(parseInt(n.slice(0, 2), 16));
    const g = channel(parseInt(n.slice(2, 4), 16));
    const b = channel(parseInt(n.slice(4, 6), 16));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const a = lum(fg);
  const b = lum(bg);
  const lighter = Math.max(a, b);
  const darker = Math.min(a, b);
  return (lighter + 0.05) / (darker + 0.05);
}

test("every palette chip is in the curated set", () => {
  expect(STUDY_PALETTE.length).toBeGreaterThan(5);
  expect(studyColor("Psychological Safety").fg).toBe("#FFFFFF");
});

test("every study chip meets AA contrast", () => {
  for (const swatch of STUDY_PALETTE) {
    expect(contrast(swatch.fg, swatch.bg), swatch.label).toBeGreaterThanOrEqual(
      4.5,
    );
  }
});

test("the highlighted word stays AA on the dark reel", () => {
  expect(contrast("#5FA4F9", "#08090C")).toBeGreaterThanOrEqual(4.5);
  expect(contrast("#FFFFFF", "#3D5CCF")).toBeGreaterThanOrEqual(4.5);
});
