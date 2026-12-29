import { test, expect } from "vitest";
import {
  shouldShowViewerTour,
  topicsFromTourResult,
  type Member,
} from "./src/lib/member";

const viewer = (patch: Partial<Member> = {}): Member => ({
  id: "u1",
  role: "viewer",
  display_name: "Alex",
  onboarded_at: null,
  topics: [],
  ...patch,
});

test("viewer tour shows only for viewers who have not onboarded", () => {
  expect(
    shouldShowViewerTour(viewer(), { studio: false }),
  ).toBe(true);
  expect(
    shouldShowViewerTour(viewer({ onboarded_at: "2026-01-01T00:00:00Z" }), {
      studio: false,
    }),
  ).toBe(false);
  expect(
    shouldShowViewerTour(viewer({ onboarded_at: "2026-01-01T00:00:00Z" }), {
      studio: false,
      replay: true,
    }),
  ).toBe(true);
});

test("researchers and studio never see the viewer tour", () => {
  expect(
    shouldShowViewerTour(viewer({ role: "researcher" }), { studio: false }),
  ).toBe(false);
  expect(
    shouldShowViewerTour(viewer(), { studio: true }),
  ).toBe(false);
  expect(
    shouldShowViewerTour(viewer({ role: "researcher", onboarded_at: null }), {
      studio: true,
      replay: true,
    }),
  ).toBe(false);
});

test("tour topic becomes a single member topics entry", () => {
  expect(topicsFromTourResult("Checkout")).toEqual(["Checkout"]);
  expect(topicsFromTourResult("")).toEqual([]);
  expect(topicsFromTourResult(undefined)).toEqual([]);
});
