/** Phone / stakeholder channel feeds. Defaults seed new workspaces; custom channels live in workspace_channels. */

export const DEFAULT_DIVISION_SLUGS = ["auto", "gi", "wood", "marine", "website"] as const;

/** @deprecated Prefer DEFAULT_DIVISION_SLUGS; kept for existing imports. */
export const DIVISION_SLUGS = DEFAULT_DIVISION_SLUGS;

export type DefaultDivisionSlug = (typeof DEFAULT_DIVISION_SLUGS)[number];

/** Any channel slug (default or custom). */
export type DivisionSlug = string;

export const DEFAULT_CHANNEL_LABELS: Record<DefaultDivisionSlug, string> = {
  auto: "Auto",
  gi: "GI",
  wood: "Wood",
  marine: "Marine",
  website: "Website",
};

/** @deprecated Prefer DEFAULT_CHANNEL_LABELS / WorkspaceChannel.name */
export const DIVISION_LABELS: Record<DefaultDivisionSlug, string> = DEFAULT_CHANNEL_LABELS;

export const DEFAULT_CHANNEL_HINTS: Record<DefaultDivisionSlug, string> = {
  auto: "Automotive",
  gi: "General Industrial",
  wood: "Wood",
  marine: "Marine",
  website: "Website",
};

/** @deprecated Prefer WorkspaceChannel.hint */
export const DIVISION_HINTS: Record<DefaultDivisionSlug, string> = DEFAULT_CHANNEL_HINTS;

/** Design-system channel labels: CH 01 … for defaults. */
export const DIVISION_CHANNEL_CODES: Record<DefaultDivisionSlug, string> = {
  auto: "CH 01",
  gi: "CH 02",
  wood: "CH 03",
  marine: "CH 04",
  website: "CH 05",
};

export const DIVISION_HOME_PATH = "/home";

export type WorkspaceChannel = {
  id: string;
  workspaceId: string;
  slug: string;
  name: string;
  hint: string | null;
  sortOrder: number;
  code: string;
};

export function channelCode(sortOrder: number, slug: string): string {
  if ((DEFAULT_DIVISION_SLUGS as readonly string[]).includes(slug)) {
    return DIVISION_CHANNEL_CODES[slug as DefaultDivisionSlug];
  }
  const n = Math.max(1, Math.min(99, sortOrder));
  return `CH ${String(n).padStart(2, "0")}`;
}

export function slugifyChannelName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

export function isDefaultDivisionSlug(value: string | null | undefined): value is DefaultDivisionSlug {
  return typeof value === "string" && (DEFAULT_DIVISION_SLUGS as readonly string[]).includes(value);
}

/** Accepts any non-empty slug-shaped string (custom channels included). */
export function isDivisionSlug(value: string | null | undefined): value is DivisionSlug {
  if (typeof value !== "string" || value.length < 1 || value.length > 48) return false;
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
}

export function divisionFeedPath(slug: DivisionSlug): string {
  return `/d/${slug}`;
}

export function parseDivisionParam(value: string | null | undefined): DivisionSlug | undefined {
  return isDivisionSlug(value) ? value : undefined;
}

export function channelLabel(
  slug: string | null | undefined,
  channels?: WorkspaceChannel[] | null,
): string {
  if (!slug) return "Channel";
  const hit = channels?.find((c) => c.slug === slug);
  if (hit) return hit.name;
  if (isDefaultDivisionSlug(slug)) return DEFAULT_CHANNEL_LABELS[slug];
  return slug;
}

export function channelHint(slug: string | null | undefined): string | undefined {
  if (!slug) return undefined;
  if (isDefaultDivisionSlug(slug)) return DEFAULT_CHANNEL_HINTS[slug];
  return undefined;
}

export function channelCodeForSlug(slug: string | null | undefined): string {
  if (!slug) return "CH —";
  if (isDefaultDivisionSlug(slug)) return DIVISION_CHANNEL_CODES[slug];
  return channelCode(99, slug);
}
