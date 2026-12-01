import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

const bag = vi.hoisted(() => ({ isEditor: true, isOwner: true }));

vi.mock("@/hooks/use-workspace.ts", () => ({
  useWorkspace: () => ({
    current: { _id: "ws1", name: "Acme Research", role: bag.isOwner ? "owner" : "editor" },
    isEditor: bag.isEditor,
    isOwner: bag.isOwner,
  }),
}));

const apiMock = vi.hoisted(() => ({
  list: vi.fn(),
  updateDetails: vi.fn(),
  publish: vi.fn(),
  archive: vi.fn(),
  search: vi.fn(),
  listMembers: vi.fn(),
  setMemberRole: vi.fn(),
  createInvite: vi.fn(),
  getJoinCode: vi.fn(),
}));

vi.mock("@/lib/api/complete", () => ({
  api: {
    studies: {
      list: apiMock.list,
      updateDetails: apiMock.updateDetails,
      publish: apiMock.publish,
      archive: apiMock.archive,
    },
    feed: { search: apiMock.search },
    workspaces: {
      listMembers: apiMock.listMembers,
      setMemberRole: apiMock.setMemberRole,
      createInvite: apiMock.createInvite,
      getJoinCode: apiMock.getJoinCode,
    },
    channels: {
      list: vi.fn(async () => [
        { id: "1", workspaceId: "ws1", slug: "auto", name: "Auto", hint: null, sortOrder: 1, code: "CH 01" },
        { id: "2", workspaceId: "ws1", slug: "gi", name: "GI", hint: null, sortOrder: 2, code: "CH 02" },
        { id: "3", workspaceId: "ws1", slug: "wood", name: "Wood", hint: null, sortOrder: 3, code: "CH 03" },
        { id: "4", workspaceId: "ws1", slug: "marine", name: "Marine", hint: null, sortOrder: 4, code: "CH 04" },
        { id: "5", workspaceId: "ws1", slug: "website", name: "Website", hint: null, sortOrder: 5, code: "CH 05" },
      ]),
    },
  },
}));

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import ResearchAdminPage from "./page";

const STUDIES = [
  { _id: "s1", _creationTime: 1, title: "Onboarding interviews", audience: "PMs", status: "published", tracks: [], publishedAt: "2026-11-01T00:00:00Z", isDemo: false, division: "auto" },
  { _id: "s2", _creationTime: 2, title: "Pricing survey", audience: "PMs", status: "review", tracks: [], publishedAt: null, isDemo: false, division: null },
  { _id: "s3", _creationTime: 3, title: "Diary study", audience: "PMs", status: "draft", tracks: [], publishedAt: null, isDemo: false, division: "wood" },
];
const MEMBERS = [
  { _id: "m1", userId: "u1", role: "owner", name: "Isaac", email: "i@example.com", avatar: undefined, isMe: true },
  { _id: "m2", userId: "u2", role: "member", name: "Dana", email: "d@example.com", avatar: undefined, isMe: false },
];

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <ResearchAdminPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("ResearchAdminPage", () => {
  beforeEach(() => {
    bag.isEditor = true;
    bag.isOwner = true;
    Object.values(apiMock).forEach((fn) => fn.mockReset());
    apiMock.list.mockResolvedValue(STUDIES);
    apiMock.listMembers.mockResolvedValue(MEMBERS);
    apiMock.updateDetails.mockResolvedValue(undefined);
    apiMock.publish.mockResolvedValue(undefined);
    apiMock.archive.mockResolvedValue(undefined);
    apiMock.setMemberRole.mockResolvedValue(undefined);
    apiMock.search.mockResolvedValue([]);
    apiMock.createInvite.mockResolvedValue({ token: "tok123" });
    apiMock.getJoinCode.mockResolvedValue("AB12CD34");
  });

  it("shows the join address and code stakeholders can type instead of a link", async () => {
    renderPage();
    expect(await screen.findByText("AB12CD34")).toBeInTheDocument();
    expect(screen.getByText(/\/join$/)).toBeInTheDocument();
    // The researcher can see exactly what a stakeholder gets.
    expect(screen.getByRole("link", { name: /Preview as a stakeholder/i })).toHaveAttribute(
      "href",
      "/join?code=AB12CD34",
    );
  });

  it("creates a viewer-only feed link that lands stakeholders on the channels", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(await screen.findByRole("button", { name: "Create feed link" }));

    const field = await screen.findByLabelText("Feed link");
    expect((field as HTMLInputElement).value).toMatch(/\/invite\/tok123\?to=channels$/);
    // Always a viewer invite: a feed link must never hand out editor access.
    expect(apiMock.createInvite.mock.calls[0][0]).toEqual({
      workspaceId: "ws1",
      role: "member",
      expiresInDays: 30,
      maxUses: 500,
    });
  });

  it("blocks members who are not editors and loads nothing", () => {
    bag.isEditor = false;
    bag.isOwner = false;
    renderPage();
    expect(screen.getByText(/you don't have access/i)).toBeInTheDocument();
    expect(apiMock.list).not.toHaveBeenCalled();
    expect(apiMock.listMembers).not.toHaveBeenCalled();
  });

  it("lists every study and filters by status", async () => {
    const user = userEvent.setup();
    renderPage();
    expect(await screen.findByRole("link", { name: "Onboarding interviews" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Pricing survey" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Diary study" })).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText("Status"), "review");
    expect(screen.queryByRole("link", { name: "Onboarding interviews" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Pricing survey" })).toBeInTheDocument();
  });

  it("moves a study to another channel, and clears it with No channel", async () => {
    const user = userEvent.setup();
    renderPage();
    const select = await screen.findByLabelText("Channel for Onboarding interviews");
    expect(select).toHaveValue("auto");

    await user.selectOptions(select, "marine");
    await waitFor(() => expect(apiMock.updateDetails).toHaveBeenCalled());
    expect(apiMock.updateDetails.mock.calls[0][0]).toEqual({ studyId: "s1", division: "marine" });

    await user.selectOptions(await screen.findByLabelText("Channel for Diary study"), "");
    await waitFor(() => expect(apiMock.updateDetails).toHaveBeenCalledTimes(2));
    expect(apiMock.updateDetails.mock.calls[1][0]).toEqual({ studyId: "s3", division: null });
  });

  it("offers Publish only for studies in review and Archive only for published ones", async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByRole("link", { name: "Pricing survey" });
    expect(screen.getAllByRole("button", { name: "Publish" })).toHaveLength(1);
    expect(screen.getAllByRole("button", { name: /^Archive / })).toHaveLength(1);

    await user.click(screen.getByRole("button", { name: "Publish" }));
    await waitFor(() => expect(apiMock.publish).toHaveBeenCalled());
    expect(apiMock.publish.mock.calls[0][0]).toEqual({ studyId: "s2" });

    await user.click(screen.getByRole("button", { name: "Archive Onboarding interviews" }));
    await waitFor(() => expect(apiMock.archive).toHaveBeenCalled());
    expect(apiMock.archive.mock.calls[0][0]).toEqual({ studyId: "s1" });
  });

  it("searches insights and names the study each result came from", async () => {
    const user = userEvent.setup();
    apiMock.search.mockResolvedValue([
      { _id: "r1", studyId: "s1", title: "Help started to feel like homework", track: "Friction" },
    ]);
    renderPage();
    await screen.findByRole("link", { name: "Onboarding interviews" });

    await user.type(screen.getByLabelText("Search insights"), "homework");
    await user.click(screen.getByRole("button", { name: "Search" }));

    expect(await screen.findByText("Help started to feel like homework")).toBeInTheDocument();
    expect(apiMock.search.mock.calls[0][0]).toEqual({ workspaceId: "ws1", query: "homework" });
    expect(screen.getByText("Onboarding interviews · Friction")).toBeInTheDocument();
  });

  it("counts live studies per channel from published studies only", async () => {
    renderPage();
    await screen.findByRole("link", { name: "Onboarding interviews" });
    const channels = screen.getByRole("region", { name: "What each channel is showing" });
    expect(within(channels).getByRole("link", { name: /Auto/ })).toHaveTextContent("1 live study");
    // The Wood study is still a draft, so the channel shows nothing.
    expect(within(channels).getByRole("link", { name: /Wood/ })).toHaveTextContent("Nothing live");
  });

  it("lets an owner change someone else's role but not their own", async () => {
    const user = userEvent.setup();
    renderPage();
    const select = await screen.findByLabelText("Role for Dana");
    expect(screen.queryByLabelText("Role for Isaac")).not.toBeInTheDocument();

    await user.selectOptions(select, "editor");
    await waitFor(() => expect(apiMock.setMemberRole).toHaveBeenCalled());
    expect(apiMock.setMemberRole.mock.calls[0][0]).toEqual({ workspaceId: "ws1", userId: "u2", role: "editor" });
  });

  it("shows roles read-only to editors who are not owners", async () => {
    bag.isOwner = false;
    renderPage();
    expect(await screen.findByText("Dana")).toBeInTheDocument();
    expect(screen.queryByLabelText("Role for Dana")).not.toBeInTheDocument();
  });
});
