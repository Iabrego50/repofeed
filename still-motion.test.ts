import { test, expect } from "vitest";
import {
  STILL_ZOOM_END,
  STILL_ZOOM_START,
  stillMotionForId,
  stillTransform,
  stillWallSeconds,
} from "./src/lib/still-motion";

test("stillMotionForId is stable and varied by id", () => {
  const a = stillMotionForId("11111111-1111-1111-1111-111111111111");
  const b = stillMotionForId("99999999-9999-9999-9999-999999999999");
  expect(stillMotionForId("11111111-1111-1111-1111-111111111111")).toEqual(a);
  expect(a.origin).toBeTruthy();
  expect(typeof a.variant).toBe("number");
  expect(a).not.toEqual(b);
});

test("stillTransform stays zoomed so pan cannot reveal edges", () => {
  const motion = stillMotionForId("aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee");
  expect(Math.abs(motion.dx)).toBeLessThanOrEqual(2);
  expect(Math.abs(motion.dy)).toBeLessThanOrEqual(2);
  const start = stillTransform(motion, 0);
  const end = stillTransform(motion, 1);
  expect(start).toContain(`scale(${STILL_ZOOM_START})`);
  expect(start).toContain("translate(0%, 0%)");
  expect(end).toContain(`scale(${STILL_ZOOM_END})`);
  expect(end).toContain(`translate(${motion.dx}%, ${motion.dy}%)`);
});

test("stillWallSeconds matches the reading window", () => {
  expect(stillWallSeconds(5)).toBe(5);
  expect(stillWallSeconds(12)).toBe(12);
  expect(stillWallSeconds(20 / 0.75)).toBe(20 / 0.75);
});
