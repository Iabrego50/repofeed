import { api } from "@/lib/api/complete";
import type { FeedReel } from "@/lib/api/mappers";
import { DIVISION_SLUGS, type DivisionSlug } from "@/lib/divisions.ts";

/** What the story knows about one channel of the viewer's workspace. */
export type ChannelInfo = {
  slug: DivisionSlug;
  /** Published scenes found, capped at `CHANNEL_SCENE_CAP`. */
  count: number;
  reels: FeedReel[];
};

/** Scenes fetched per channel for the story; counts at the cap read as "30+". */
export const CHANNEL_SCENE_CAP = 30;

/** What is on each channel right now. A channel that fails to load reads as empty. */
export async function loadChannels(workspaceId: string): Promise<ChannelInfo[]> {
  return Promise.all(
    DIVISION_SLUGS.map(async (slug) => {
      try {
        const reels = ((await api.feed.list({ workspaceId, division: slug, limit: CHANNEL_SCENE_CAP })) ??
          []) as FeedReel[];
        return { slug, count: reels.length, reels };
      } catch {
        return { slug, count: 0, reels: [] };
      }
    }),
  );
}

/** The first channel with something published, so nobody starts on an empty screen. */
export function firstLiveChannel(channels: ChannelInfo[] | undefined): DivisionSlug | null {
  return channels?.find((c) => c.count > 0)?.slug ?? null;
}
