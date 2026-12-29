import { createHash, randomBytes } from "node:crypto";
import type { VercelResponse } from "@vercel/node";
import { HttpError } from "./http.js";
import { createServerSupabase } from "./supabase.js";

export type InviteRole = "viewer" | "researcher";

export type InviteRow = {
  id: string;
  email: string;
  display_name: string;
  role: InviteRole;
  token_hash: string;
  invited_by: string | null;
  created_at: string;
  expires_at: string;
  accepted_at: string | null;
  revoked_at: string | null;
  accepted_user: string | null;
};

export const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export function hashInviteToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function createInviteToken() {
  return randomBytes(32).toString("base64url");
}

export function inviteStatus(
  row: Pick<InviteRow, "accepted_at" | "revoked_at" | "expires_at">,
  now = Date.now(),
) {
  if (row.revoked_at) return "revoked" as const;
  if (row.accepted_at) return "accepted" as const;
  if (Date.parse(row.expires_at) <= now) return "expired" as const;
  return "pending" as const;
}

export function siteUrl() {
  return String(
    process.env.SITE_URL || process.env.VITE_SITE_URL || "https://repofeed.ai",
  )
    .trim()
    .replace(/\/$/, "");
}

export function inviteLink(token: string) {
  return `${siteUrl()}/?invite=${encodeURIComponent(token)}`;
}

export function normalizeEmail(value: unknown) {
  const email = String(value ?? "")
    .trim()
    .toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120)
    throw new HttpError(400, "Enter a valid work email.");
  return email;
}

export function normalizeName(value: unknown) {
  const name = String(value ?? "")
    .replace(/\s+/g, " ")
    .trim();
  if (name.length < 1 || name.length > 60)
    throw new HttpError(400, "Enter a display name.");
  return name;
}

export function normalizeRole(value: unknown): InviteRole {
  if (value === "viewer" || value === "researcher") return value;
  throw new HttpError(400, "Invite type must be viewer or researcher.");
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function allowInviteCors(res: VercelResponse) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "content-type");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
}

export async function sendInviteEmail(input: {
  email: string;
  displayName: string;
  role: InviteRole;
  link: string;
}) {
  const key = String(process.env.RESEND_API_KEY ?? "").trim();
  if (!key) return { sent: false, reason: "RESEND_API_KEY is not configured" };
  const from = String(
    process.env.RESEND_FROM || "Snap Snacks <invites@repofeed.ai>",
  ).trim();
  const studio = input.role === "researcher";
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + key,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [input.email],
      subject: studio
        ? "You're invited to Snap Snacks Research studio"
        : "You're invited to Snap Snacks",
      text: [
        `Hi ${input.displayName},`,
        "",
        studio
          ? "You've been invited to Research studio on Snap Snacks."
          : "You've been invited to Snap Snacks, bite-size research for executives.",
        "Set your password with this single-use link:",
        input.link,
        "",
        "This link expires in 7 days. If you did not expect this invite, you can ignore it.",
      ].join("\n"),
      html: [
        `<div style="font-family:Georgia,serif;color:#102d48;max-width:520px">`,
        `<p style="font-size:22px;font-weight:700;letter-spacing:-0.04em;margin:0 0 18px">Snap Snacks</p>`,
        `<p>Hi ${escapeHtml(input.displayName)},</p>`,
        `<p>${
          studio
            ? "You've been invited to Research studio on Snap Snacks."
            : "You've been invited to Snap Snacks, bite-size research for executives."
        }</p>`,
        `<p><a href="${escapeHtml(input.link)}" style="display:inline-block;background:#3157e2;color:#fff;padding:12px 18px;border-radius:12px;text-decoration:none">Set your password</a></p>`,
        `<p style="color:#52667d;font-size:14px">This single-use link expires in 7 days. If you did not expect this invite, you can ignore it.</p>`,
        `</div>`,
      ].join(""),
    }),
  });
  if (!response.ok) {
    const detail = await response.text();
    return {
      sent: false,
      reason: detail.slice(0, 240) || "Invite email failed",
    };
  }
  return { sent: true };
}

export async function findUserIdByEmail(email: string) {
  const supabase = createServerSupabase();
  for (let page = 1; page <= 10; page += 1) {
    const { data, error } = await supabase.auth.admin.listUsers({
      page,
      perPage: 200,
    });
    if (error) throw new HttpError(500, error.message);
    const match = data.users.find(
      (user) => user.email?.toLowerCase() === email,
    );
    if (match) return match.id;
    if (data.users.length < 200) break;
  }
  return null;
}
