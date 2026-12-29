import { db } from "../data";

export type InviteRole = "viewer" | "researcher";
export type InviteStatus = "pending" | "accepted" | "revoked" | "expired";

export type Invite = {
  id: string;
  email: string;
  displayName: string | null;
  role: InviteRole;
  status: InviteStatus;
  expiresAt: string;
  acceptedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
  lastSentAt: string | null;
};

type PreviewInvite = Invite & { token: string };

const previewKey = "snacks-preview-invites";

function previewInvites(): PreviewInvite[] {
  return JSON.parse(localStorage.getItem(previewKey) || "[]") as PreviewInvite[];
}

function writePreview(rows: PreviewInvite[]) {
  localStorage.setItem(previewKey, JSON.stringify(rows));
}

function statusOf(row: PreviewInvite): InviteStatus {
  if (row.acceptedAt) return "accepted";
  if (row.revokedAt) return "revoked";
  if (Date.parse(row.expiresAt) <= Date.now()) return "expired";
  return "pending";
}

async function token() {
  const session = await db?.auth.getSession();
  const access = session?.data.session?.access_token;
  if (!access) throw Error("Sign in again to manage invites.");
  return access;
}

async function api<T>(path: string, body?: unknown, auth = true): Promise<T> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (auth) headers.Authorization = "Bearer " + (await token());
  const response = await fetch(path, {
    method: "POST",
    headers,
    body: JSON.stringify(body ?? {}),
  });
  const payload = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (!response.ok) throw Error(payload.error || "Request failed");
  return payload;
}

export async function listInvites(): Promise<Invite[]> {
  if (!db) return previewInvites().map((row) => ({ ...row, status: statusOf(row) }));
  const payload = await api<{ invites: Invite[] }>("/api/invites/list");
  return payload.invites;
}

export async function createInvite(input: {
  email: string;
  displayName: string;
  role: InviteRole;
  sendEmail: boolean;
}): Promise<{ invite: Invite; link?: string }> {
  if (!db) {
    const tokenValue = "preview-" + crypto.randomUUID();
    const invite: PreviewInvite = {
      id: crypto.randomUUID(),
      email: input.email.trim().toLowerCase(),
      displayName: input.displayName.trim() || null,
      role: input.role,
      status: "pending",
      expiresAt: new Date(Date.now() + 7 * 86400000).toISOString(),
      acceptedAt: null,
      revokedAt: null,
      createdAt: new Date().toISOString(),
      lastSentAt: input.sendEmail ? new Date().toISOString() : null,
      token: tokenValue,
    };
    writePreview([invite, ...previewInvites()]);
    return {
      invite,
      link:
        input.role === "researcher"
          ? location.origin + "/invite?token=" + encodeURIComponent(tokenValue)
          : undefined,
    };
  }
  return api("/api/invites/create", input);
}

export async function resendInvite(
  id: string,
  sendEmail = true,
): Promise<{ invite: Invite; link?: string }> {
  if (!db) {
    const rows = previewInvites();
    const current = rows.find((row) => row.id === id);
    if (!current) throw Error("Invite not found.");
    if (current.acceptedAt) throw Error("Accepted invites cannot be resent.");
    current.token = "preview-" + crypto.randomUUID();
    current.expiresAt = new Date(Date.now() + 7 * 86400000).toISOString();
    current.revokedAt = null;
    current.lastSentAt = sendEmail ? new Date().toISOString() : current.lastSentAt;
    writePreview(rows);
    return {
      invite: { ...current, status: statusOf(current) },
      link:
        current.role === "researcher"
          ? location.origin + "/invite?token=" + encodeURIComponent(current.token)
          : undefined,
    };
  }
  return api("/api/invites/resend", { id, sendEmail });
}

export async function revokeInvite(id: string): Promise<Invite> {
  if (!db) {
    const rows = previewInvites();
    const current = rows.find((row) => row.id === id);
    if (!current) throw Error("Invite not found.");
    if (current.acceptedAt) throw Error("Accepted invites cannot be revoked.");
    current.revokedAt = new Date().toISOString();
    writePreview(rows);
    return { ...current, status: "revoked" };
  }
  const payload = await api<{ invite: Invite }>("/api/invites/revoke", { id });
  return payload.invite;
}

export async function lookupInvite(tokenValue: string) {
  if (!db) {
    const invite = previewInvites().find((row) => row.token === tokenValue);
    if (!invite) throw Error("This invite link is invalid or has expired.");
    const status = statusOf(invite);
    if (status === "accepted") throw Error("This invite has already been used.");
    if (status === "revoked") throw Error("This invite was revoked.");
    if (status === "expired") throw Error("This invite has expired. Ask for a new one.");
    return {
      email: invite.email,
      displayName: invite.displayName,
      role: invite.role,
      expiresAt: invite.expiresAt,
    };
  }
  return api<{
    email: string;
    displayName: string | null;
    role: InviteRole;
    expiresAt: string;
  }>("/api/invites/lookup", { token: tokenValue }, false);
}

export async function acceptInvite(tokenValue: string, password: string) {
  if (!db) {
    const rows = previewInvites();
    const invite = rows.find((row) => row.token === tokenValue);
    if (!invite) throw Error("This invite link is invalid or has expired.");
    const status = statusOf(invite);
    if (status !== "pending") throw Error("This invite can no longer be used.");
    invite.acceptedAt = new Date().toISOString();
    writePreview(rows);
    sessionStorage.setItem(
      "snacks-preview-invite-role",
      invite.role,
    );
    return { email: invite.email, role: invite.role };
  }
  return api<{ email: string; role: InviteRole }>(
    "/api/invites/accept",
    { token: tokenValue, password },
    false,
  );
}
