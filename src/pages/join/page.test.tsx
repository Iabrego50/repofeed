import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const bag = vi.hoisted(() => ({
  user: null as { id: string; is_anonymous?: boolean } | null,
  joinedRole: "member",
  redeem: vi.fn(),
  feedList: vi.fn(),
  guestAllowed: false,
  guestMessage: "Guest viewing isn’t available yet.",
  listeners: new Set<() => void>(),
  isNative: false,
}));

vi.mock("@/lib/auth", async () => {
  const { useSyncExternalStore } = await import("react");
  return {
    useAuth: () => {
      const user = useSyncExternalStore(
        (notify) => {
          bag.listeners.add(notify);
          return () => bag.listeners.delete(notify);
        },
        () => bag.user,
      );
      return { user, isLoading: false };
    },
  };
});

vi.mock("@/lib/guest-access.ts", () => ({
  isGuestUser: (u: { is_anonymous?: boolean } | null) => Boolean(u?.is_anonymous),
  signInAsGuest: vi.fn(async () => {
    if (!bag.guestAllowed) {
      return { ok: false as const, reason: "anonymous_disabled" as const, message: bag.guestMessage };
    }
    bag.user = { id: "guest1", is_anonymous: true };
    bag.listeners.forEach((notify) => notify());
    return { ok: true as const, userId: "guest1" };
  }),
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

vi.mock("@/lib/native", () => ({
  isNativePlatform: () => bag.isNative,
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
import { toast } from "sonner";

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

describe("JoinPage — no email, straight to feed", () => {
  beforeEach(() => {
    bag.user = null;
    bag.guestAllowed = false;
    bag.joinedRole = "member";
    bag.isNative = false;
    bag.redeem.mockReset();
    bag.redeem.mockResolvedValue("ws1");
    bag.feedList.mockReset();
    bag.feedList.mockImplementation(async ({ division }: { division: string }) =>
      division === "wood" ? [{}] : [],
    );
    setChannelHomePreference(false);
    vi.mocked(toast.error).mockClear();
  });
  afterEach(() => {
    setChannelHomePreference(false);
  });

  it("takes a signed-out visitor from the code straight to a live channel, with no email", async () => {
    bag.guestAllowed = true;
    const user = userEvent.setup();
    renderAt("/join");
    await user.type(screen.getByLabelText("Team join code"), "ab12cd34");
    await user.click(screen.getByRole("button", { name: "Connect" }));

    await waitFor(() => expect(bag.redeem).toHaveBeenCalledWith({ code: "AB12CD34" }));
    expect(bag.redeem).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.getByTestId("where")).toHaveTextContent("/d/wood"));
    expect(prefersChannelHome()).toBe(true);
    expect(screen.queryByText(/work email/i)).not.toBeInTheDocument();
    expect(screen.queryByTestId("where")?.textContent).not.toContain("/signin");
  });

  it("on native, lands on /feed after the code — never sign-in", async () => {
    bag.guestAllowed = true;
    bag.isNative = true;
    const user = userEvent.setup();
    renderAt("/join");
    await user.type(screen.getByLabelText("Team join code"), "ab12cd34");
    await user.click(screen.getByRole("button", { name: "Connect" }));

    await waitFor(() => expect(bag.redeem).toHaveBeenCalledWith({ code: "AB12CD34" }));
    await waitFor(() => expect(screen.getByTestId("where")).toHaveTextContent("/feed"));
    expect(screen.queryByTestId("where")?.textContent).not.toContain("/signin");
  });

  it("does not fall back to email when guest access is off — shows an error instead", async () => {
    const user = userEvent.setup();
    renderAt("/join");
    await user.type(screen.getByLabelText("Team join code"), "ab12cd34");
    await user.click(screen.getByRole("button", { name: "Connect" }));

    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(vi.mocked(toast.error).mock.calls[0]?.[0]).toMatch(/Guest viewing/i);
    expect(bag.redeem).not.toHaveBeenCalled();
    expect(screen.queryByTestId("where")).not.toBeInTheDocument();
  });

  it("already signed in with ?code= redeems and opens a channel with content", async () => {
    bag.user = { id: "u1" };
    renderAt("/join?code=AB12CD34");
    await waitFor(() => expect(bag.redeem).toHaveBeenCalledWith({ code: "AB12CD34" }));
    await waitFor(() => expect(screen.getByTestId("where")).toHaveTextContent("/d/wood"));
  });

  it("falls back to the channel list when nothing is published yet", async () => {
    bag.user = { id: "u1" };
    bag.feedList.mockResolvedValue([]);
    renderAt("/join?code=AB12CD34");
    await waitFor(() => expect(screen.getByTestId("where")).toHaveTextContent("/home"));
  });

  it("ignores a malformed code in the address", async () => {
    bag.user = { id: "u1" };
    renderAt("/join?code=ab");
    expect(await screen.findByRole("button", { name: "Connect" })).toBeDisabled();
    expect(bag.redeem).not.toHaveBeenCalled();
  });
});
