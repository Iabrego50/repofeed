import { test, expect } from "vitest";
import { stillMotionForId, stillTransform } from "./src/lib/still-motion";

test("stillMotionForId is stable and varied by id", () => {
  const a = stillMotionForId("11111111-1111-1111-1111-111111111111");
  const b = stillMotionForId("99999999-9999-9999-9999-999999999999");
  expect(stillMotionForId("11111111-1111-1111-1111-111111111111")).toEqual(a);
  expect(a.origin).toBeTruthy();
  expect(a).not.toEqual(b);
});

test("stillTransform zooms from 1.0 to 1.12 with pan", () => {
  const motion = { origin: "center center", dx: -3, dy: 2 };
  expect(stillTransform(motion, 0)).toContain("scale(1)");
  expect(stillTransform(motion, 0)).toContain("translate(0%, 0%)");
  const end = stillTransform(motion, 1);
  expect(end).toContain("scale(1.12)");
  expect(end).toContain("translate(-3%, 2%)");
  expect(stillTransform(motion, 2)).toContain("scale(1.12)");
});
