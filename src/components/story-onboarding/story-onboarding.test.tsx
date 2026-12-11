import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { cleanup, render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import StoryOnboarding from "./story-onboarding.tsx";

vi.mock("@/lib/auth", () => ({
  useAuth: () => ({ user: null, loading: false, isLoading: false }),
}));

vi.mock("@/hooks/use-workspace.ts", () => ({
  useWorkspace: () => ({ workspaces: [], loading: false, current: null, refresh: async () => [] }),
}));

vi.mock("@/hooks/use-native-viewer.ts", () => ({
  useNativeViewer: () => ({
    isAdmin: false,
    nativeViewerMode: false,
    nativeAdminAccess: false,
    loading: false,
    profile: null,
  }),
}));

const track = vi.fn();
vi.mock("@/lib/analytics.ts", () => ({
  track: (...args: unknown[]) => track(...args),
}));

vi.mock("@/hooks/use-reduced-motion.ts", () => ({
  useReducedMotion: () => true,
}));

const submitDemoRequest = vi.fn();
vi.mock("@/lib/demo-request.ts", async () => {
  const actual = await vi.importActual<typeof import("@/lib/demo-request.ts")>("@/lib/demo-request.ts");
  return {
    ...actual,
    submitDemoRequest: (...args: unknown[]) => submitDemoRequest(...args),
  };
});

function wrap(ui: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return (
    <QueryClientProvider client={client}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>
  );
}

function clickPrimary(name: RegExp) {
  // Prefer the slop primary CTA when the visual also exposes the same accessible name.
  const matches = screen.getAllByRole("button", { name });
  const primary = matches.find((el) => el.className.includes("slop-btn-primary")) ?? matches[0]!;
  fireEvent.click(primary);
}

async function advanceToPilot() {
  clickPrimary(/^See how it works$/i);
  clickPrimary(/^I'd rather not dig$/i);
  clickPrimary(/^Try it on my research$/i);
}

describe("StoryOnboarding", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    submitDemoRequest.mockReset();
    track.mockReset();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("opens on what Oh Snap! does for research teams", () => {
    render(wrap(<StoryOnboarding preview />));
    expect(screen.getByRole("heading", { name: /Research your team will actually watch/i })).toBeInTheDocument();
    expect(screen.getByText(/Upload interviews, surveys and notes/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Skip the story/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Watch a sample feed/i })).toBeInTheDocument();
    clickPrimary(/^See how it works$/i);
    expect(screen.getByRole("heading", { name: /Your research goes unwatched/i })).toBeInTheDocument();
  });

  it("reaches the free pilot request in three steps", async () => {
    render(wrap(<StoryOnboarding preview />));
    await advanceToPilot();
    expect(screen.getByRole("heading", { name: /Try it on your research/i })).toBeInTheDocument();
    expect(screen.getByText(/Free for 60 days/i, { selector: "p" })).toBeInTheDocument();
    expect(screen.getByText(/The pilot/i)).toBeInTheDocument();
  });

  it("skips early beats to the pilot step", () => {
    render(wrap(<StoryOnboarding preview />));
    fireEvent.click(screen.getByRole("button", { name: /Skip the story/i }));
    expect(screen.getByRole("heading", { name: /Try it on your research/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Skip the story/i })).not.toBeInTheDocument();
  });

  it("shows validation error and success on the pilot form", async () => {
    render(wrap(<StoryOnboarding preview />));
    fireEvent.click(screen.getByRole("button", { name: /Skip the story/i }));
    fireEvent.click(screen.getByRole("button", { name: /Request my pilot/i }));
    expect(screen.getByRole("alert")).toHaveTextContent(/doesn.t look like an email/i);

    submitDemoRequest.mockResolvedValue(undefined);
    fireEvent.change(screen.getByLabelText(/Work email/i), { target: { value: "you@company.com" } });
    fireEvent.click(screen.getByRole("button", { name: /Request my pilot/i }));
    await vi.waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent(/Thanks — we’ll email you@company.com to set up your pilot/i);
    });
    expect(submitDemoRequest).toHaveBeenCalledWith("you@company.com", "pilot");
    expect(track).toHaveBeenCalledWith("pilot_request", { step: "pilot" });
    expect(screen.getByRole("button", { name: /Watch a sample feed/i })).toBeInTheDocument();
    expect(screen.queryByText(/never leave your servers/i)).not.toBeInTheDocument();
  });

  it("lets a visitor go to sign-up from the pilot step without an early error", () => {
    render(wrap(<StoryOnboarding preview />));
    fireEvent.click(screen.getByRole("button", { name: /Skip the story/i }));
    fireEvent.click(screen.getByRole("button", { name: /^Sign up instead$/i }));
    expect(screen.getByRole("heading", { name: /Sign up with your email/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/Your email/i)).toHaveValue("");
    expect(screen.queryByText(/Please enter a valid email/i)).not.toBeInTheDocument();
  });

  it("tracks each story step a visitor reaches", () => {
    render(wrap(<StoryOnboarding preview />));
    expect(track).toHaveBeenCalledWith("story_step", { step: "hero", index: 0 });
    clickPrimary(/^See how it works$/i);
    expect(track).toHaveBeenCalledWith("story_step", { step: "cost", index: 1 });
  });

  it("walks the four build-channel substeps and restores role on Back", async () => {
    render(wrap(<StoryOnboarding preview startAt="role" />));
    expect(screen.getByRole("heading", { name: /Who's holding the remote/i })).toBeInTheDocument();
    const continueBtn = screen.getByRole("button", { name: /Continue/i });
    expect(continueBtn).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: /^Researcher$/i }));
    expect(continueBtn).not.toBeDisabled();
    fireEvent.click(continueBtn);

    expect(screen.getByRole("heading", { name: /What goes on air/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^Interviews$/i }));
    fireEvent.click(screen.getByRole("button", { name: /Continue/i }));

    expect(screen.getByRole("heading", { name: /Who's watching/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^My team$/i }));
    fireEvent.click(screen.getByRole("button", { name: /Continue/i }));

    expect(screen.getByRole("heading", { name: /Name the channel/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Put it on air/i }));
    expect(screen.getByRole("heading", { name: /You're on air/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^Back$/i }));
    await vi.waitFor(() => {
      expect(screen.getByRole("heading", { name: /Name the channel/i })).toBeInTheDocument();
    });
  });

  it("shows a Back control on every step after the first", () => {
    render(wrap(<StoryOnboarding preview />));
    expect(screen.queryByRole("button", { name: /^Back$/i })).not.toBeInTheDocument();
    clickPrimary(/^See how it works$/i);
    expect(screen.getByRole("button", { name: /^Back$/i })).toBeInTheDocument();
  });

  it("does not auto-advance story scenes without a button press", async () => {
    vi.useFakeTimers();
    render(wrap(<StoryOnboarding preview />));
    expect(screen.getByRole("heading", { name: /Research your team will actually watch/i })).toBeInTheDocument();
    await vi.advanceTimersByTimeAsync(30_000);
    expect(screen.getByRole("heading", { name: /Research your team will actually watch/i })).toBeInTheDocument();
    vi.useRealTimers();
  });

  it("keeps Cost file cards interactive with dig-line copy in the left column", () => {
    render(wrap(<StoryOnboarding preview />));
    clickPrimary(/^See how it works$/i);
    expect(screen.getByText(/Five files\. Tap one to start digging/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /interviews\.docx/i }));
    expect(screen.getByText(/1 opened\. Still not it/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Give up digging/i })).toBeInTheDocument();
  });
});
