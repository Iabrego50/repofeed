import { beforeEach, describe, expect, it, vi } from "vitest";

const bag = vi.hoisted(() => ({
  user: { id: "u1" } as { id: string } | null,
  from: vi.fn(),
}));

vi.mock("../supabase", () => ({
  supabase: {
    auth: {
      getUser: async () => ({ data: { user: bag.user } }),
    },
    from: (...args: unknown[]) => bag.from(...args),
  },
}));

import { createChannel, deleteChannel, listChannels } from "./channels";

type Queue = Array<{ data?: unknown; error?: { message?: string; code?: string } | null; count?: number }>;

function tableQueue(map: Record<string, Queue>) {
  bag.from.mockImplementation((table: string) => {
    const q = map[table] ?? [];
    const next = () => q.shift() ?? { data: null, error: null };
    const builder: Record<string, unknown> = {};
    const chain = () => builder;
    for (const m of [
      "select",
      "insert",
      "update",
      "delete",
      "eq",
      "in",
      "order",
      "limit",
      "maybeSingle",
      "single",
    ]) {
      builder[m] = (..._a: unknown[]) => {
        if (m === "maybeSingle" || m === "single") {
          const res = next();
          return Promise.resolve(res);
        }
        // Terminal awaits on the builder itself for some chains.
        return Object.assign(builder, {
          then: (resolve: (v: unknown) => unknown) => Promise.resolve(next()).then(resolve),
        });
      };
    }
    return builder;
  });
}

describe("channels API", () => {
  beforeEach(() => {
    bag.user = { id: "u1" };
    bag.from.mockReset();
  });

  it("lists channels for a member", async () => {
    tableQueue({
      workspace_members: [{ data: { role: "member" }, error: null }],
      workspace_channels: [
        {
          data: [
            {
              id: "c1",
              workspace_id: "ws1",
              slug: "auto",
              name: "Auto",
              hint: "Automotive",
              sort_order: 1,
            },
          ],
          error: null,
        },
      ],
    });
    const channels = await listChannels({ workspaceId: "ws1" });
    expect(channels).toHaveLength(1);
    expect(channels[0]).toMatchObject({ slug: "auto", name: "Auto", code: "CH 01" });
  });

  it("falls back to defaults when the table is missing", async () => {
    tableQueue({
      workspace_members: [{ data: { role: "editor" }, error: null }],
      workspace_channels: [{ data: null, error: { code: "42P01", message: "relation does not exist" } }],
    });
    const channels = await listChannels({ workspaceId: "ws1" });
    expect(channels.map((c) => c.slug)).toEqual(["auto", "gi", "wood", "marine", "website"]);
  });

  it("creates a channel as an editor", async () => {
    tableQueue({
      workspace_members: [{ data: { role: "editor" }, error: null }],
      workspace_channels: [
        { data: [], error: null }, // existing slugs
        {
          data: {
            id: "c-new",
            workspace_id: "ws1",
            slug: "product-research",
            name: "Product research",
            hint: null,
            sort_order: 1,
          },
          error: null,
        },
      ],
    });
    const created = await createChannel({ workspaceId: "ws1", name: "Product research" });
    expect(created.slug).toBe("product-research");
    expect(created.name).toBe("Product research");
  });

  it("detaches studies when deleting a channel", async () => {
    tableQueue({
      workspace_members: [{ data: { role: "owner" }, error: null }],
      workspace_channels: [
        { data: { id: "c1", slug: "labs" }, error: null }, // fetch
        { data: null, error: null }, // delete
      ],
      studies: [
        { data: [{ id: "s1" }, { id: "s2" }], error: null }, // attached
        { data: null, error: null }, // detach update
      ],
    });
    const result = await deleteChannel({ workspaceId: "ws1", channelId: "c1" });
    expect(result).toEqual({ detachedStudyCount: 2, slug: "labs" });
  });

  it("rejects create for non-editors", async () => {
    tableQueue({
      workspace_members: [{ data: { role: "member" }, error: null }],
    });
    await expect(createChannel({ workspaceId: "ws1", name: "X" })).rejects.toThrow(/editor/i);
  });
});
