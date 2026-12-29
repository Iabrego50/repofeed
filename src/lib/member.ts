import { db } from "../data";

export type MemberRole = "viewer" | "researcher";

export type Member = {
  id: string;
  role: MemberRole;
  display_name: string | null;
  onboarded_at: string | null;
  topics: string[];
};

const previewKey = "snacks-preview-member";

export function previewMember(): Member {
  const stored = JSON.parse(localStorage.getItem(previewKey) || "null") as
    | Partial<Member>
    | null;
  return {
    id: "preview",
    role: "viewer",
    display_name: stored?.display_name ?? "Preview executive",
    onboarded_at: stored?.onboarded_at ?? null,
    topics: Array.isArray(stored?.topics) ? stored.topics : [],
  };
}

export function savePreviewMember(patch: Partial<Member>) {
  const next = { ...previewMember(), ...patch, id: "preview", role: "viewer" as const };
  localStorage.setItem(previewKey, JSON.stringify(next));
  return next;
}

export function resetPreviewOnboarding() {
  const current = previewMember();
  return savePreviewMember({
    ...current,
    onboarded_at: null,
    topics: [],
  });
}

export async function loadMember(userId: string): Promise<Member> {
  if (!db) return previewMember();
  const full = await db
    .from("snack_members")
    .select("id,role,display_name,onboarded_at,topics")
    .eq("id", userId)
    .maybeSingle();
  if (!full.error) {
    if (!full.data) throw Error("You don’t have access to this workspace.");
    return {
      id: full.data.id,
      role: full.data.role,
      display_name: full.data.display_name,
      onboarded_at: full.data.onboarded_at,
      topics: full.data.topics ?? [],
    };
  }
  const basic = await db
    .from("snack_members")
    .select("id,role,display_name")
    .eq("id", userId)
    .maybeSingle();
  if (basic.error) throw basic.error;
  if (!basic.data) throw Error("You don’t have access to this workspace.");
  return {
    id: basic.data.id,
    role: basic.data.role,
    display_name: basic.data.display_name,
    onboarded_at: new Date().toISOString(),
    topics: [],
  };
}

export async function saveMemberProfile(
  userId: string,
  patch: { display_name?: string; onboarded_at?: string | null; topics?: string[] },
) {
  if (!db) return savePreviewMember(patch);
  const { error } = await db.from("snack_members").update(patch).eq("id", userId);
  if (error) throw error;
}

export function prioritizeSnacks<T extends { topic: string }>(
  items: T[],
  topics: string[],
) {
  if (!topics.length) return items;
  const rank = new Map(topics.map((topic, index) => [topic, index]));
  return [...items].sort((a, b) => {
    const left = rank.get(a.topic) ?? topics.length + 1;
    const right = rank.get(b.topic) ?? topics.length + 1;
    return left - right;
  });
}

/** Viewers see the first-login tour until onboarded; researchers never do. */
export function shouldShowViewerTour(
  member: Pick<Member, "role" | "onboarded_at">,
  opts: { studio: boolean; replay?: boolean },
) {
  return (
    !opts.studio &&
    member.role === "viewer" &&
    (!member.onboarded_at || !!opts.replay)
  );
}

/** Persist tour completion: always mark onboarded; save chosen topic when finished. */
export function topicsFromTourResult(topic: string | undefined) {
  return topic ? [topic] : [];
}
