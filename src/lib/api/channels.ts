import { supabase } from "../supabase";
import {
  DEFAULT_CHANNEL_HINTS,
  DEFAULT_CHANNEL_LABELS,
  DEFAULT_DIVISION_SLUGS,
  channelCode,
  slugifyChannelName,
  type WorkspaceChannel,
} from "../divisions";

async function requireEditor(workspaceId: string) {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");

  const { data: membership } = await supabase
    .from("workspace_members")
    .select("role")
    .eq("workspace_id", workspaceId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!membership || (membership.role !== "owner" && membership.role !== "editor")) {
    throw new Error("Must be an editor");
  }
  return user;
}

async function requireMember(workspaceId: string) {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");

  const { data: membership } = await supabase
    .from("workspace_members")
    .select("role")
    .eq("workspace_id", workspaceId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!membership) throw new Error("Not a workspace member");
  return user;
}

function mapRow(row: {
  id: string;
  workspace_id: string;
  slug: string;
  name: string;
  hint: string | null;
  sort_order: number;
}): WorkspaceChannel {
  return {
    id: row.id,
    workspaceId: row.workspace_id,
    slug: row.slug,
    name: row.name,
    hint: row.hint,
    sortOrder: row.sort_order,
    code: channelCode(row.sort_order, row.slug),
  };
}

/** Fallback when the workspace_channels migration has not been applied yet. */
function defaultChannels(workspaceId: string): WorkspaceChannel[] {
  return DEFAULT_DIVISION_SLUGS.map((slug, i) => ({
    id: `default:${slug}`,
    workspaceId,
    slug,
    name: DEFAULT_CHANNEL_LABELS[slug],
    hint: DEFAULT_CHANNEL_HINTS[slug],
    sortOrder: i + 1,
    code: channelCode(i + 1, slug),
  }));
}

function isMissingTableError(error: { message?: string; code?: string } | null): boolean {
  if (!error) return false;
  const msg = (error.message ?? "").toLowerCase();
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    msg.includes("workspace_channels") ||
    msg.includes("does not exist") ||
    msg.includes("schema cache")
  );
}

export async function listChannels(args: { workspaceId: string }): Promise<WorkspaceChannel[]> {
  await requireMember(args.workspaceId);

  const { data, error } = await supabase
    .from("workspace_channels")
    .select("id, workspace_id, slug, name, hint, sort_order")
    .eq("workspace_id", args.workspaceId)
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  if (error) {
    if (isMissingTableError(error)) return defaultChannels(args.workspaceId);
    throw error;
  }

  if (!data || data.length === 0) return defaultChannels(args.workspaceId);
  return data.map(mapRow);
}

export async function createChannel(args: {
  workspaceId: string;
  name: string;
  /** Optional study ids to assign to this channel after create. */
  studyIds?: string[];
}): Promise<WorkspaceChannel> {
  await requireEditor(args.workspaceId);

  const name = args.name.trim().slice(0, 60);
  if (name.length < 1) throw new Error("Enter a channel name");

  let slug = slugifyChannelName(name);
  if (!slug) slug = "channel";

  // Ensure unique slug within the workspace.
  const { data: existing } = await supabase
    .from("workspace_channels")
    .select("slug, sort_order")
    .eq("workspace_id", args.workspaceId);

  if (existing === null) {
    // Table missing — surface a clear migration hint.
    const probe = await supabase.from("workspace_channels").select("id").limit(1);
    if (probe.error && isMissingTableError(probe.error)) {
      throw new Error(
        "Channels aren’t available yet. Apply the workspace_channels migration, then try again.",
      );
    }
  }

  const used = new Set((existing ?? []).map((r) => r.slug));
  let candidate = slug;
  let n = 2;
  while (used.has(candidate)) {
    candidate = `${slug}-${n}`.slice(0, 48);
    n += 1;
  }
  slug = candidate;

  const maxSort = (existing ?? []).reduce((m, r) => Math.max(m, r.sort_order ?? 0), 0);

  const { data, error } = await supabase
    .from("workspace_channels")
    .insert({
      workspace_id: args.workspaceId,
      slug,
      name,
      hint: null,
      sort_order: maxSort + 1,
    })
    .select("id, workspace_id, slug, name, hint, sort_order")
    .single();

  if (error) {
    if (isMissingTableError(error)) {
      throw new Error(
        "Channels aren’t available yet. Apply the workspace_channels migration, then try again.",
      );
    }
    throw error;
  }

  const studyIds = (args.studyIds ?? []).filter(Boolean);
  if (studyIds.length > 0) {
    const { error: assignError } = await supabase
      .from("studies")
      .update({ division: slug, updated_at: new Date().toISOString() })
      .eq("workspace_id", args.workspaceId)
      .in("id", studyIds)
      .eq("deleting", false);
    if (assignError) throw assignError;
  }

  return mapRow(data);
}

/**
 * Deletes a channel and detaches studies (sets division to null).
 * Does not delete studies, scenes/reels, or workspace join codes.
 */
export async function deleteChannel(args: {
  workspaceId: string;
  channelId: string;
}): Promise<{ detachedStudyCount: number; slug: string }> {
  await requireEditor(args.workspaceId);

  if (args.channelId.startsWith("default:")) {
    throw new Error(
      "Channels aren’t available yet. Apply the workspace_channels migration, then try again.",
    );
  }

  const { data: channel, error: fetchError } = await supabase
    .from("workspace_channels")
    .select("id, slug")
    .eq("id", args.channelId)
    .eq("workspace_id", args.workspaceId)
    .maybeSingle();

  if (fetchError) {
    if (isMissingTableError(fetchError)) {
      throw new Error(
        "Channels aren’t available yet. Apply the workspace_channels migration, then try again.",
      );
    }
    throw fetchError;
  }
  if (!channel) throw new Error("Channel not found");

  const { data: attached, error: countError } = await supabase
    .from("studies")
    .select("id")
    .eq("workspace_id", args.workspaceId)
    .eq("division", channel.slug)
    .eq("deleting", false);
  if (countError) throw countError;

  const { error: detachError } = await supabase
    .from("studies")
    .update({ division: null, updated_at: new Date().toISOString() })
    .eq("workspace_id", args.workspaceId)
    .eq("division", channel.slug);
  if (detachError) throw detachError;

  const { error: deleteError } = await supabase
    .from("workspace_channels")
    .delete()
    .eq("id", channel.id)
    .eq("workspace_id", args.workspaceId);
  if (deleteError) throw deleteError;

  return { detachedStudyCount: attached?.length ?? 0, slug: channel.slug };
}

/** True when the slug is a channel for this workspace (or a known default before migrate). */
export async function isWorkspaceChannelSlug(
  workspaceId: string,
  slug: string | null | undefined,
): Promise<boolean> {
  if (!slug) return false;
  const channels = await listChannels({ workspaceId });
  return channels.some((c) => c.slug === slug);
}
