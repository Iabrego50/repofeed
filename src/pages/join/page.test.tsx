import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const bag = vi.hoisted(() => ({
  user: null as { id: string } | null,
  joinedRole: "member",
  redeem: vi.fn(),
  feedList: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  useAuth: () => ({ user: bag.user, isLoading: false }),
}));

vi.mock("@/hooks/use-workspace.ts", () => ({
  useWorkspace: () => ({
    workspaces: [],
    loading: false,
    refresh: async () => [{ _id: "ws1", id: "ws1", name: "Acme Research", role: bag.joinedRole }],
    setCurrent: vi.fn(),
  }),
}));

vi.mock("@/hooks/use-native-viewer.ts", () => ({
  useNativeViewer: () => ({ nativeViewerMode: false, loading: false }),
}));

vi.mock("@/lib/api/complete", () => ({
  api: {
    workspaces: { redeemJoinCode: bag.redeem },
    feed: { list: bag.feedList },
  },
}));

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import JoinPage from "./page";
import { prefersChannelHome, setChannelHomePreference } from "@/lib/native-access.ts";
import { VIEWER_ONBOARDING_DONE_KEY } from "@/lib/story-onboarding.ts";

function Where() {
  const loc = useLocation();
  return <p data-testid="where">{`${loc.pathname}${loc.search}`}</p>;
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/join" element={<JoinPage />} />
        <Route path="*" element={<Where />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("JoinPage on the web", () => {
  beforeEach(() => {
    bag.user = null;
    bag.joinedRole = "member";
    bag.redeem.mockReset();
    bag.redeem.mockResolvedValue("ws1");
    bag.feedList.mockReset();
    // Only the Wood channel has anything published.
    bag.feedList.mockImplementation(async ({ division }: { division: string }) => (division === "wood" ? [{}] : []));
    setChannelHomePreference(false);
    localStorage.removeItem(VIEWER_ONBOARDING_DONE_KEY);
  });
  afterEach(() => {
    setChannelHomePreference(false);
    localStorage.removeItem(VIEWER_ONBOARDING_DONE_KEY);
  });

  it("lets a signed-out visitor type the code, then sends them to sign in with the code kept", async () => {
    const user = userEvent.setup();
    renderAt("/join");
    await user.type(screen.getByLabelText("Team join code"), "ab12cd34");
    await user.click(screen.getByRole("button", { name: "Connect" }));

    await waitFor(() => {
      const where = decodeURIComponent(screen.getByTestId("where").textContent ?? "");
      expect(where).toContain("/signin");
      expect(where).toContain("/join?code=AB12CD34");
    });
    expect(bag.redeem).not.toHaveBeenCalled();
  });

  it("back from sign-in, joins automatically, plays the stakeholder story, then opens a channel that has content", async () => {
    bag.user = { id: "u1" };
    const user = userEvent.setup();
    renderAt("/join?code=AB12CD34");

    await waitFor(() => expect(bag.redeem).toHaveBeenCalledWith({ code: "AB12CD34" }));
    expect(bag.redeem).toHaveBeenCalledTimes(1);

    // The stakeholder story, named for their team, not the researcher one.
    expect(await screen.findByRole("heading", { name: "Remember 8pm?" })).toBeInTheDocument();
    expect(screen.getByText("You’re in")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Keep watching" }));
    expect(screen.getByText(/^Acme Research learns something about your customers/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "I’d rather not dig" }));
    await user.click(screen.getByRole("button", { name: "Show me the channels" }));
    await user.click(await screen.findByRole("button", { name: /^Start watching Wood/ }));

    await waitFor(() => expect(screen.getByTestId("where")).toHaveTextContent("/d/wood"));
    expect(prefersChannelHome()).toBe(true);
  });

  it("skips the story for a viewer who has already seen it", async () => {
    bag.user = { id: "u1" };
    localStorage.setItem(VIEWER_ONBOARDING_DONE_KEY, "1");
    renderAt("/join?code=AB12CD34");
    await waitFor(() => expect(screen.getByTestId("where")).toHaveTextContent("/d/wood"));
  });

  it("falls back to the channel list when nothing is published yet", async () => {
    bag.user = { id: "u1" };
    bag.feedList.mockResolvedValue([]);
    localStorage.setItem(VIEWER_ONBOARDING_DONE_KEY, "1");
    renderAt("/join?code=AB12CD34");
    await waitFor(() => expect(screen.getByTestId("where")).toHaveTextContent("/home"));
  });

  it("shows a researcher the same story and feed as a preview, without locking them out of the app", async () => {
    bag.user = { id: "u1" };
    bag.joinedRole = "owner";
    // Even if they have watched it before: it is a preview of what they hand out.
    localStorage.setItem(VIEWER_ONBOARDING_DONE_KEY, "1");
    const user = userEvent.setup();
    renderAt("/join?code=AB12CD34");

    expect(await screen.findByRole("heading", { name: "Remember 8pm?" })).toBeInTheDocument();
    expect(screen.getByText("Stakeholder preview")).toBeInTheDocument();
    // Wait for the channel check, so Skip opens a channel that has something on.
    await user.click(screen.getByRole("button", { name: "Keep watching" }));
    await user.click(screen.getByRole("button", { name: "I’d rather not dig" }));
    await user.click(screen.getByRole("button", { name: "Show me the channels" }));
    await screen.findByRole("button", { name: /^Start watching/ });
    await user.click(screen.getByRole("button", { name: "Back" }));
    await user.click(screen.getByRole("button", { name: "Skip the story" }));

    await waitFor(() => expect(screen.getByTestId("where")).toHaveTextContent("/d/wood"));
    expect(prefersChannelHome()).toBe(false);
  });

  it("ignores a malformed code in the address", async () => {
    bag.user = { id: "u1" };
    renderAt("/join?code=ab");
    expect(await screen.findByRole("button", { name: "Connect" })).toBeDisabled();
    expect(bag.redeem).not.toHaveBeenCalled();
  });
});
