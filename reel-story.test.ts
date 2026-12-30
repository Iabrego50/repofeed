import { test, expect } from "vitest";
import { readFileSync } from "node:fs";
import {
  HEADLINE_UNTIL,
  cleanInsight,
  highlightParts,
  speakerChip,
  speakerFor,
  story,
  storyBeat,
} from "./src/lib/reel-story";

test("insight beat lasts through the first half of progress", () => {
  expect(HEADLINE_UNTIL).toBe(0.5);
  expect(storyBeat(0, "A quote")).toBe("insight");
  expect(storyBeat(0.49, "A quote")).toBe("insight");
  expect(storyBeat(0.5, "A quote")).toBe("quote");
  expect(storyBeat(1, "A quote")).toBe("quote");
});

test("without a real quote the insight beat stays on screen", () => {
  expect(storyBeat(0.9, "")).toBe("insight");
});

test("sample snacks use the real title then a real curly quote", () => {
  const s = story({
    title: "Customers want to see the total cost earlier",
    topic: "Checkout",
    study: "Checkout interviews",
    detail:
      "“I knew what I’d pay every two weeks. I still had to ask what the couch would cost me in the end.”",
  });
  expect(s.insight).toBe("Customers want to see the total cost earlier");
  expect(s.isQuote).toBe(true);
  expect(s.quote).toContain("knew what I’d pay");
  expect(s.speaker).toBe("Checkout");
  expect(s.speakerFallback).toBe(false);
  expect(storyBeat(0.2, s.quote)).toBe("insight");
  expect(storyBeat(0.6, s.quote)).toBe("quote");
});

test("never invents a quote when detail has none", () => {
  const s = story({
    title: "Define safety as freedom to be honest, struggle, skip, or stop",
    topic: "Users",
    study: "Psychological Safety",
    detail:
      "A participant is safe when they believe they can be honest, struggle, disagree, skip, or stop without embarrassment, penalty, or consequence.",
  });
  expect(s.insight).toBe(
    "Define safety as freedom to be honest, struggle, skip, or stop",
  );
  expect(s.quote).toBe("");
  expect(s.isQuote).toBe(false);
  expect(storyBeat(0.9, s.quote)).toBe("insight");
});

test("speaker falls back to Participant when topic is empty", () => {
  const who = speakerFor({
    title: "x",
    topic: "",
    study: "Checkout interviews",
    detail: "“Hello.”",
  });
  expect(who).toEqual({ label: "Participant", fallback: true });
});

test("cleanInsight shortens long titles at a word boundary", () => {
  const long =
    "This is an unusually long insight title that should be trimmed carefully for the overlay";
  const cleaned = cleanInsight(long, 48);
  expect(cleaned.endsWith("…")).toBe(true);
  expect(cleaned.length).toBeLessThanOrEqual(49);
  expect(cleaned).not.toMatch(/\s…$/);
});

test("feed keeps streaming preload, tour info, snap scroll, and ReelStory", () => {
  const feed = readFileSync("src/Feed.tsx", "utf8");
  expect(feed).toContain("clipUrl");
  expect(feed).toContain("releaseClipUrls");
  expect(feed).toContain("stillUrl");
  expect(feed).toContain("image_path");
  expect(feed).toContain("FeedSlide");
  expect(feed).toContain("useSnapFeedIndex");
  expect(feed).toContain("snapFeed");
  expect(feed).toContain("CaughtUp");
  expect(feed).toContain('aria-label="How Snap Snacks works"');
  expect(feed).toContain("ViewerTour");
  expect(feed).toContain("MOUNT_RADIUS");
});

test("highlightParts picks one key word deterministically", () => {
  expect(highlightParts("Customers want to see the total cost earlier")).toEqual(
    {
      before: "",
      highlight: "Customers",
      after: " want to see the total cost earlier",
    },
  );
  expect(highlightParts("Payday shapes the payment schedule")).toEqual({
    before: "Payday shapes the payment ",
    highlight: "schedule",
    after: "",
  });
  expect(highlightParts("Why do subscribers actually cancel?")).toEqual({
    before: "Why do ",
    highlight: "subscribers",
    after: " actually cancel?",
  });
  expect(highlightParts("Safety first")).toEqual({
    before: "",
    highlight: "Safety",
    after: " first",
  });
});

test("speakerChip appends CUSTOMER only for non-person topics", () => {
  expect(speakerChip("Checkout")).toBe("CHECKOUT CUSTOMER");
  expect(speakerChip("Payments")).toBe("PAYMENTS CUSTOMER");
  expect(speakerChip("")).toBe("PARTICIPANT");
});

test("speakerChip keeps person/group topics alone", () => {
  expect(speakerChip("Users")).toBe("USERS");
  expect(speakerChip("User")).toBe("USER");
  expect(speakerChip("Researchers")).toBe("RESEARCHERS");
  expect(speakerChip("Researcher")).toBe("RESEARCHER");
  expect(speakerChip("Participants")).toBe("PARTICIPANTS");
  expect(speakerChip("Participant")).toBe("PARTICIPANT");
  expect(speakerChip("Customers")).toBe("CUSTOMERS");
  expect(speakerChip("Customer")).toBe("CUSTOMER");
  expect(speakerChip("Borrowers")).toBe("BORROWERS");
  expect(speakerChip("Shoppers")).toBe("SHOPPERS");
  expect(speakerChip("Members")).toBe("MEMBERS");
  expect(speakerChip("Stakeholders")).toBe("STAKEHOLDERS");
  expect(speakerChip("Team")).toBe("TEAM");
  expect(speakerChip("People")).toBe("PEOPLE");
  expect(speakerChip("Employees")).toBe("EMPLOYEES");
  expect(speakerChip("Managers")).toBe("MANAGERS");
  expect(speakerChip("Designers")).toBe("DESIGNERS");
  expect(speakerChip("Engineers")).toBe("ENGINEERS");
  expect(speakerChip("Executives")).toBe("EXECUTIVES");
  expect(speakerChip("Viewers")).toBe("VIEWERS");
  expect(speakerChip("Applicants")).toBe("APPLICANTS");
});

test("speakerChip treats -ers/-ists/-ants/-ees endings as person topics", () => {
  expect(speakerChip("Interviewers")).toBe("INTERVIEWERS");
  expect(speakerChip("Specialists")).toBe("SPECIALISTS");
  expect(speakerChip("Assistants")).toBe("ASSISTANTS");
  expect(speakerChip("Attendees")).toBe("ATTENDEES");
  expect(speakerChip("First-time users")).toBe("FIRST-TIME USERS");
});

test("ReelStory uses target-feed insight/quote markup", () => {
  const src = readFileSync("src/ReelStory.tsx", "utf8");
  expect(src).toContain("rsHeadline");
  expect(src).toContain("rsQuote");
  expect(src).toContain("rsSpeaker");
  expect(src).toContain("rsBeats");
  expect(src).toContain("rsHit");
  expect(src).toContain("rsDash");
  expect(src).not.toContain("rsQuoteMark");
  expect(src).not.toContain("kinInk");
  expect(src).not.toContain("kinStroke");
});

test("feed uses the target-feed action rail", () => {
  const slide = readFileSync("src/FeedSlide.tsx", "utf8");
  expect(slide).toContain("rfRail");
  expect(slide).toContain("Heard this before");
  expect(slide).toContain('layout="rail"');
  expect(slide).toContain("rfCta");
  expect(slide).toContain("playbackRate = 0.5");
  expect(slide).toContain("StillKenBurns");
  expect(slide).toContain("ReelStory");
});
