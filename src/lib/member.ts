import { db } from "../data";
import { previewOnboarded, previewProfile, previewRole, savePreviewProfile } from "./invites";

export type Member = {
  id: string;
  role: "viewer" | "researcher";
  display_name: string | null;
  onboarded_at: string | null;
  topics: string[];
};

export async function loadMember(userId: string): Promise<Member> {
  if (!db) {
    const profile = previewProfile();
    const role = previewRole() === "researcher" ? "researcher" : "viewer";
    return {
      id: userId,
      role,
      display_name: profile.displayName,
      onboarded_at: role === "researcher" || previewOnboarded() ? new Date().toISOString() : null,
      topics: profile.topics,
    };
  }
  const { data, error } = await db
    .from("snack_members")
    .select("id, role, display_name, onboarded_at, topics")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw Error("You don’t have access to this workspace.");
  return {
    id: data.id,
    role: data.role,
    display_name: data.display_name,
    onboarded_at: data.onboarded_at,
    topics: data.topics ?? [],
  };
}

export async function saveMember(
  userId: string,
  patch: { display_name?: string; topics?: string[]; onboarded_at?: string | null },
) {
  if (!db) {
    const profile = previewProfile();
    savePreviewProfile({
      displayName: patch.display_name ?? profile.displayName,
      topics: patch.topics ?? profile.topics,
      onboarded: patch.onboarded_at === null ? false : patch.onboarded_at ? true : profile.onboarded,
    });
    return;
  }
  const { error } = await db.from("snack_members").update(patch).eq("id", userId);
  if (error) throw error;
}

export function orderTopics(topics: string[], preferred: string[]) {
  const wanted = preferred.filter((topic) => topics.includes(topic));
  return [...wanted, ...topics.filter((topic) => !wanted.includes(topic))];
}
