import { describe, expect, test } from "vitest";
import type { Snack } from "./src/data";
import {
  filterThreads,
  responsesCsv,
  summarize,
  type ReelTalk,
} from "./src/lib/responses";

const reel = (id: string, title: string, topic: string): Snack => ({
  id,
  title,
  topic,
  study: "Checkout interviews",
  detail: title,
  live: true,
  art: 0,
  duration: 12,
});

const groups: ReelTalk[] = [
  {
    reel: reel("a", "Customers want the total earlier", "Checkout"),
    entries: [
      {
        id: "q1",
        reel: "a",
        author: "1",
        name: "Maya Chen",
        kind: "Question",
        body: "Did shoppers look for the total?",
        parent: null,
        created_at: "2026-12-29T09:00:00.000Z",
      },
      {
        id: "r1",
        reel: "a",
        author: "2",
        name: "Theo Brooks",
        kind: "Note",
        body: "Before applying.",
        parent: "q1",
        created_at: "2026-12-29T09:10:00.000Z",
      },
      {
        id: "rx",
        reel: "a",
        author: "3",
        name: "",
        kind: "Agree",
        body: "",
        parent: null,
        created_at: "2026-12-29T09:11:00.000Z",
      },
    ],
  },
  {
    reel: reel("b", "Payday shapes the schedule", "Payments"),
    entries: [
      {
        id: "a1",
        reel: "b",
        author: "4",
        name: "Avery Kim",
        kind: "Action",
        body: "Test payday wording.",
        parent: null,
        created_at: "2026-12-28T09:00:00.000Z",
        handled_at: "2026-12-29T08:00:00.000Z",
      },
    ],
  },
];

describe("researcher responses", () => {
  test("summarizes open questions, actions, and busy reels", () => {
    expect(summarize(groups)).toMatchObject({
      openQuestions: 1,
      openActions: 0,
      total: 3,
    });
    expect(summarize(groups).discussed[0].reel.id).toBe("a");
  });

  test("filters by type, search, and handled state", () => {
    const openQuestions = filterThreads(groups, {
      reel: "",
      topic: "",
      kind: "Question",
      from: "",
      to: "",
      query: "shoppers",
      handled: "open",
    });
    expect(openQuestions).toHaveLength(1);
    expect(openQuestions[0].roots[0].id).toBe("q1");
    expect(
      filterThreads(groups, {
        reel: "",
        topic: "Payments",
        kind: "",
        from: "",
        to: "",
        query: "",
        handled: "handled",
      })[0].roots[0].id,
    ).toBe("a1");
  });

  test("exports filtered threads as csv", () => {
    const csv = responsesCsv(
      filterThreads(groups, {
        reel: "a",
        topic: "",
        kind: "",
        from: "",
        to: "",
        query: "",
        handled: "",
      }),
    );
    expect(csv).toContain("Maya Chen");
    expect(csv).toContain("Before applying.");
    expect(csv.split("\n")).toHaveLength(3);
  });
});
