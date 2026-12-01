import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const bag = vi.hoisted(() => ({
  list: vi.fn(),
  create: vi.fn(),
  destroy: vi.fn(),
  studiesList: vi.fn(),
}));

vi.mock("@/hooks/use-workspace.ts", () => ({
  useWorkspace: () => ({
    current: { _id: "ws1", name: "Acme" },
    isEditor: true,
  }),
}));

vi.mock("@/lib/api/complete", () => ({
  api: {
    channels: {
      list: (...a: unknown[]) => bag.list(...a),
      create: (...a: unknown[]) => bag.create(...a),
      destroy: (...a: unknown[]) => bag.destroy(...a),
    },
    studies: {
      list: (...a: unknown[]) => bag.studiesList(...a),
    },
  },
}));

import ChannelsPanel from "./channels-panel";

function renderPanel() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <ChannelsPanel />
    </QueryClientProvider>,
  );
}

describe("ChannelsPanel", () => {
  beforeEach(() => {
    bag.list.mockReset().mockResolvedValue([
      {
        id: "c1",
        workspaceId: "ws1",
        slug: "auto",
        name: "Auto",
        hint: "Automotive",
        sortOrder: 1,
        code: "CH 01",
      },
    ]);
    bag.studiesList.mockReset().mockResolvedValue([
      {
        _id: "s1",
        title: "Checkout study",
        audience: "PMs",
        status: "published",
        isDemo: false,
        division: "auto",
      },
    ]);
    bag.create.mockReset().mockResolvedValue({
      id: "c2",
      workspaceId: "ws1",
      slug: "labs",
      name: "Labs",
      hint: null,
      sortOrder: 2,
      code: "CH 02",
    });
    bag.destroy.mockReset().mockResolvedValue({ detachedStudyCount: 1, slug: "auto" });
  });

  afterEach(() => cleanup());

  it("lists channels and opens the add dialog", async () => {
    const user = userEvent.setup();
    renderPanel();
    expect(await screen.findByRole("heading", { name: /phone channels/i })).toBeInTheDocument();
    expect(await screen.findByText("Auto")).toBeInTheDocument();
    expect(screen.getByText(/1 study assigned/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /add channel/i }));
    expect(await screen.findByRole("heading", { name: /add a channel/i })).toBeInTheDocument();
    await user.type(screen.getByLabelText(/channel name/i), "Labs");
    await user.click(screen.getByRole("checkbox", { name: /checkout study/i }));
    await user.click(screen.getByRole("button", { name: /create channel/i }));

    await waitFor(() => {
      expect(bag.create).toHaveBeenCalledWith({
        workspaceId: "ws1",
        name: "Labs",
        studyIds: ["s1"],
      });
    });
  });

  it("confirms delete and detaches studies", async () => {
    const user = userEvent.setup();
    renderPanel();
    await screen.findByText("Auto");
    await user.click(screen.getByRole("button", { name: /delete auto/i }));
    expect(await screen.findByRole("heading", { name: /delete channel/i })).toBeInTheDocument();
    expect(screen.getByText(/detached \(not deleted\)/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /^delete channel$/i }));
    await waitFor(() => {
      expect(bag.destroy).toHaveBeenCalledWith({ workspaceId: "ws1", channelId: "c1" });
    });
  });
});
