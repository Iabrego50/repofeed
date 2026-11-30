import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { FeedReel } from "@/lib/api/mappers";
import { VIEWER_ONBOARDING_DONE_KEY } from "@/lib/story-onboarding.ts";
import type { ChannelInfo } from "./channel-info.ts";
import StakeholderStory from "./stakeholder-story.tsx";

function reel(id: string, hook: string, source: string): FeedReel {
  return {
    _id: id,
    id,
    title: `Title ${id}`,
    studyTitle: "Onboarding interviews",
    scenes: [
      { type: "hook", text: hook },
      { type: "line", text: "More detail" },
    ],
    sourceNames: [source],
    footage: null,
  } as unknown as FeedReel;
}

const CHANNELS: ChannelInfo[] = [
  { slug: "auto", count: 0, reels: [] },
  { slug: "gi", count: 2, reels: [reel("r1", "Painters skip the *mixing* screen", "interviews.docx"), reel("r2", "Estimators want one total", "survey.xlsx")] },
  { slug: "wood", count: 1, reels: [reel("r3", "Wood buyers ask for samples", "notes.md")] },
  { slug: "marine", count: 0, reels: [] },
  { slug: "website", count: 0, reels: [] },
];

describe("StakeholderStory", () => {
  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  it("tells the story with the team's own scenes and ends on the channel the viewer picks", async () => {
    const user = userEvent.setup();
    const onDone = vi.fn();
    render(<StakeholderStory workspaceName="Acme Research" channels={CHANNELS} onDone={onDone} />);

    // Scene 1: shared TV.
    expect(screen.getByRole("heading", { name: "Remember 8pm?" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Back" })).not.toBeInTheDocument();
    // Nothing for sale and nothing to set up: this is not the researcher story.
    expect(document.body.textContent).not.toMatch(/trial|pricing|upload|work email|demo/i);
    await user.click(screen.getByRole("button", { name: "Keep watching" }));

    // Scene 2: buried research, with the file-digging interaction.
    expect(screen.getByRole("heading", { name: "Research doesn’t get watched." })).toBeInTheDocument();
    expect(screen.getByText(/^Acme Research learns something about your customers/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /interviews\.docx/ }));
    expect(screen.getByText("1 opened. Still not it.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Give up digging" }));

    // Scene 3: their own team's published scenes, from the first channel that has any.
    expect(screen.getByRole("heading", { name: "So they put it on air." })).toBeInTheDocument();
    const phone = screen.getByRole("article", { name: "Scenes from Acme Research" });
    expect(within(phone).getByTestId("story-scene-hook")).toHaveTextContent("Painters skip the mixing screen");
    expect(within(phone).getByText("Cut from interviews.docx")).toBeInTheDocument();
    expect(within(phone).getByText("Scene 1 of 2")).toBeInTheDocument();
    await user.click(within(phone).getByRole("button", { name: "Next scene" }));
    expect(within(phone).getByTestId("story-scene-hook")).toHaveTextContent("Estimators want one total");
    expect(document.body.textContent).not.toMatch(/Demo quote|sample/i);
    await user.click(screen.getByRole("button", { name: "Show me the channels" }));

    // Scene 4: channel guide, preselected on the first channel that is on.
    expect(screen.getByRole("heading", { name: "Pick your channel." })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /GI.*2 scenes/ })).toBeChecked();
    expect(screen.getByRole("radio", { name: /Auto.*Nothing yet/ })).not.toBeChecked();
    expect(screen.queryByRole("button", { name: "Skip the story" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: /Wood.*1 scene$/ }));
    await user.click(screen.getByRole("button", { name: /^Start watching Wood/ }));

    expect(onDone).toHaveBeenCalledExactlyOnceWith("/d/wood");
    expect(localStorage.getItem(VIEWER_ONBOARDING_DONE_KEY)).toBe("1");
  });

  it("lets a viewer step back, and skip straight to a channel that has something on", async () => {
    const user = userEvent.setup();
    const onDone = vi.fn();
    render(<StakeholderStory workspaceName="Acme Research" channels={CHANNELS} onDone={onDone} />);
    await user.click(screen.getByRole("button", { name: "Keep watching" }));
    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByRole("heading", { name: "Remember 8pm?" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Skip the story" }));
    expect(onDone).toHaveBeenCalledExactlyOnceWith("/d/gi");
  });

  it("says so when nothing is published yet, and ends on the channel list", async () => {
    const user = userEvent.setup();
    const onDone = vi.fn();
    const empty = CHANNELS.map((c) => ({ ...c, count: 0, reels: [] }));
    render(<StakeholderStory channels={empty} preview onDone={onDone} />);
    expect(screen.getByText("Stakeholder preview")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Keep watching" }));
    expect(screen.getByText(/^Your research team learns something/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "I’d rather not dig" }));
    expect(screen.getByText(/Nothing is published yet, so this one is a sample\./)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Show me the channels" }));
    expect(screen.getAllByText("Nothing yet")).toHaveLength(5);
    await user.click(screen.getByRole("button", { name: /^See the channels/ }));
    expect(onDone).toHaveBeenCalledExactlyOnceWith("/home");
  });
});
