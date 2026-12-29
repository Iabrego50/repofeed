// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import Feed from "./src/Feed";
import { ReelStory } from "./src/ReelStory";
import type { Snack } from "./src/data";
import {
  MIN_FIT_SCALE,
  fitClass,
  nextFitScale,
  repeats,
  story,
} from "./src/lib/reel-story";

vi.mock("./src/media", () => ({
  clipUrl: async (id: string) => "blob:" + id,
  releaseClipUrls: () => {},
}));

const filler =
  "This longer paragraph gives the reel enough context to resemble a real research finding written for a study readout.";
const reported: Record<number, [string, string]> = {
  6: [
    "Define safety as freedom to be honest, struggle, skip, or stop",
    "A participant is safe when they believe they can be honest, struggle, disagree, skip, or stop without embarrassment, penalty, or consequence. This should be the working definition.",
  ],
  9: [
    "Reframe mistakes as design issues, not participant failures",
    filler +
      " “This is really helpful. It shows us where the design isn't working.”",
  ],
  11: [
    "Watch for self-blame as an early warning sign",
    "Apologies, asking whether they did it right, long silences, shorter answers, or glancing at observers can signal that a participant feels evaluated. " +
      filler,
  ],
  12: [
    "Only promise what is true",
    "Do not promise confidentiality or limited visibility unless the consent and data plan support it. " +
      filler +
      " “Only promise what's true.”",
  ],
  13: [
    "Increase safeguards when studies are longer or higher stakes",
    filler + " “Longer sessions call for more breaks.”",
  ],
};
const items: Snack[] = Array.from({ length: 13 }, (_, i) => {
  const [title, detail] = reported[i + 1] ?? [
    "Finding number " + (i + 1),
    "Participants described a distinct moment. " + filler,
  ];
  return {
    id: "r" + (i + 1),
    title,
    detail,
    topic: "Users",
    study: "Psychological Safety",
    live: true,
    art: i % 4,
    duration: 5,
    media: true,
  };
});

beforeEach(() => {
  localStorage.clear();
  window.matchMedia = ((media: string) => ({ matches: false, media })) as never;
  Element.prototype.scrollIntoView = () => {};
  HTMLDialogElement.prototype.close = () => {};
  HTMLDialogElement.prototype.showModal = () => {};
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const count = (root: ParentNode, selector: string) =>
  root.querySelectorAll(selector).length;

test("longer copy gets a smaller fit class", () => {
  expect(fitClass("a".repeat(46))).toBe("");
  expect(fitClass("a".repeat(47))).toBe("snLong");
  expect(fitClass("a".repeat(79))).toBe("snDense");
  expect(fitClass("a".repeat(111))).toBe("snXDense");
  expect(nextFitScale(1)).toBeLessThan(1);
  expect(nextFitScale(MIN_FIT_SCALE)).toBe(MIN_FIT_SCALE);
});

test("the support beat never repeats the headline", () => {
  expect(
    repeats("Only promise what is true", "Only promise what's true."),
  ).toBe(true);
  expect(
    repeats("Payday shapes the payment schedule", "Friday works for me."),
  ).toBe(false);
  const s = story(items[11]);
  expect(s.quote).toBe(false);
  expect(s.support).toMatch(/^Do not promise confidentiality/);
  expect(
    story({ ...items[11], detail: "“Only promise what’s true!”" }).support,
  ).toBe("");
});

test("nested quotations stay whole", () => {
  const s = story({
    ...items[0],
    detail: "Context. “Ask each person and make “no” easy.”",
  });
  expect(s.support).toBe("Ask each person and make “no” easy.");
});

test("every reel shows one beat at a time", () => {
  for (const item of items) {
    const { headline, support } = story(item);
    expect(repeats(headline, support)).toBe(false);
    const view = render(<ReelStory item={item} progress={0} />);
    for (const progress of [0, 0.43, 0.44, 0.99]) {
      view.rerender(<ReelStory item={item} progress={progress} />);
      expect(count(view.container, ".snLine")).toBe(1);
      expect(count(view.container, ".snLine > *")).toBe(1);
      expect(view.container.querySelector(".snLine")?.textContent).toBe(
        progress >= 0.44 && support ? support : headline,
      );
    }
    view.unmount();
  }
});

test("each reel has one video and one text layer through auto-advance and wrap", async () => {
  const { container } = render(
    <Feed
      items={items}
      user="u"
      member={{
        id: "u",
        role: "viewer",
        display_name: "A",
        onboarded_at: "x",
        topics: [],
      }}
      onTourFinish={() => {}}
      onReplay={() => {}}
      onMember={() => {}}
    />,
  );
  for (let n = 0; n <= items.length; n++) {
    await act(async () => {});
    const item = items[n % items.length];
    expect(container.querySelector(".count")?.textContent).toBe(
      `${(n % items.length) + 1} / ${items.length}`,
    );
    expect(count(container, "article")).toBe(1);
    expect(count(container, ".overlay")).toBe(1);
    expect(count(container, ".snStory")).toBe(1);
    expect(count(container, ".snLine")).toBe(1);
    expect(count(container, ".copy .topic, .copy > h1")).toBe(0);
    const shown = [...container.querySelectorAll("video")].filter(
      (v) => !v.closest(".clipWarm"),
    );
    expect(shown).toHaveLength(1);
    expect(shown[0].getAttribute("src")).toBe("blob:" + item.id);
    const warm = container.querySelector<HTMLElement>(".clipWarm")!;
    expect(warm.hidden).toBe(true);
    for (const v of warm.querySelectorAll("video")) {
      expect(v.muted).toBe(true);
      expect(v.autoplay).toBe(false);
      expect(v.getAttribute("src")).not.toBe("blob:" + item.id);
    }
    fireEvent.ended(shown[0]);
  }
});
