import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import type { VercelRequest } from "@vercel/node";
import { HttpError } from "./http.js";

export const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export type InviteRole = "viewer" | "researcher";

export type InviteRow = {
  id: string;
  email: string;
  display_name: string | null;
  role: InviteRole;
  token_hash: string;
  expires_at: string;
  accepted_at: string | null;
  revoked_at: string | null;
  created_by: string | null;
  created_at: string;
  last_sent_at: string | null;
  accepted_user: string | null;
};

export function newInviteToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashInviteToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

export function tokensMatch(token: string, tokenHash: string): boolean {
  const hashed = Buffer.from(hashInviteToken(token), "hex");
  const stored = Buffer.from(tokenHash, "hex");
  return hashed.length === stored.length && timingSafeEqual(hashed, stored);
}

export function normalizeEmail(value: unknown): string {
  const email = String(value ?? "")
    .trim()
    .toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 120)
    throw new HttpError(400, "Enter a valid work email.");
  return email;
}

export function normalizeName(value: unknown, required: boolean): string | null {
  const name = String(value ?? "").trim();
  if (!name) {
    if (required) throw new HttpError(400, "Add a display name.");
    return null;
  }
  if (name.length > 60) throw new HttpError(400, "Display name is too long.");
  return name;
}

export function parseInviteRole(value: unknown): InviteRole {
  if (value === "viewer" || value === "researcher") return value;
  throw new HttpError(400, "Choose a viewer or researcher invite.");
}

export function inviteStatus(row: Pick<InviteRow, "accepted_at" | "revoked_at" | "expires_at">) {
  if (row.accepted_at) return "accepted" as const;
  if (row.revoked_at) return "revoked" as const;
  if (Date.parse(row.expires_at) <= Date.now()) return "expired" as const;
  return "pending" as const;
}

export function publicInvite(row: InviteRow) {
  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    role: row.role,
    status: inviteStatus(row),
    expiresAt: row.expires_at,
    acceptedAt: row.accepted_at,
    revokedAt: row.revoked_at,
    createdAt: row.created_at,
    lastSentAt: row.last_sent_at,
  };
}

export function appOrigin(req: VercelRequest): string {
  const configured = String(process.env.APP_URL ?? "").trim().replace(/\/$/, "");
  if (configured) return configured;
  const proto = String(req.headers["x-forwarded-proto"] ?? "https").split(",")[0].trim();
  const host = String(
    req.headers["x-forwarded-host"] ?? req.headers.host ?? "",
  )
    .split(",")[0]
    .trim();
  if (!host) throw new HttpError(500, "Could not determine the app URL.");
  return `${proto}://${host}`;
}

export function inviteLink(origin: string, token: string): string {
  return `${origin.replace(/\/$/, "")}/invite?token=${encodeURIComponent(token)}`;
}

export async function findUserByEmail(
  supabase: SupabaseClient,
  email: string,
): Promise<User | null> {
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await supabase.auth.admin.listUsers({
      page,
      perPage: 200,
    });
    if (error) throw new HttpError(500, "Could not look up that account.");
    const match = data.users.find((user) => user.email?.toLowerCase() === email);
    if (match) return match;
    if (data.users.length < 200) return null;
  }
  return null;
}

export async function loadInviteByToken(
  supabase: SupabaseClient,
  token: string,
): Promise<InviteRow> {
  if (!token || token.length < 20 || token.length > 200)
    throw new HttpError(400, "This invite link is invalid.");
  const { data, error } = await supabase
    .from("snack_invites")
    .select("*")
    .eq("token_hash", hashInviteToken(token))
    .maybeSingle();
  if (error) throw new HttpError(500, "Could not load this invite.");
  if (!data || !tokensMatch(token, data.token_hash))
    throw new HttpError(404, "This invite link is invalid or has expired.");
  return data as InviteRow;
}

export function assertInviteOpen(row: InviteRow) {
  const status = inviteStatus(row);
  if (status === "accepted")
    throw new HttpError(410, "This invite has already been used.");
  if (status === "revoked")
    throw new HttpError(410, "This invite was revoked.");
  if (status === "expired")
    throw new HttpError(410, "This invite has expired. Ask for a new one.");
}
