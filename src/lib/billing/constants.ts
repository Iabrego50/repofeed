type Plan = "free" | "pro" | "team" | "business";

export const FREE_STUDY_LIMIT = 3;
export const TRIAL_DAYS = 14;
export const TEAM_MIN_SEATS = 2;
export const BUSINESS_INCLUDED_EDITORS = 5;
export const FEATURE_PRO = "Share links";
export const FEATURE_TEAM = "Adding more editors";

export const EDITOR_LIMIT: Record<Plan, number> = {
  free: 1,
  pro: 1,
  team: Number.POSITIVE_INFINITY,
  business: Number.POSITIVE_INFINITY,
};

export function teamSeats(editors: number): number {
  return Math.max(TEAM_MIN_SEATS, editors);
}

/** Editors beyond the Business included allotment, billed as a separate Stripe line item. */
export function businessExtraEditors(editors: number): number {
  return Math.max(0, editors - BUSINESS_INCLUDED_EDITORS);
}
