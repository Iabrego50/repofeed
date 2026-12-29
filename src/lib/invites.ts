import { db, native } from "../data";

export type InviteRole = "viewer" | "researcher";
export type InviteStatus = "pending" | "accepted" | "revoked" | "expired";

export type Invite = {
  id: string;
  email: string;
  display_name: string;
  role: InviteRole;
  created_at: string;
  expires_at: string;
  accepted_at: string | null;
  revoked_at: string | null;
  status: InviteStatus;
  token?: string;
};

const previewKey = "snacks-preview-invites";
const previewRoleKey = "snacks-preview-role";
const previewOnboardKey = "snacks-preview-onboarded";
const previewProfileKey = "snacks-preview-profile";

export type PreviewProfile = {
  displayName: string;
  topics: string[];
  onboarded: boolean;
};

function apiOrigin() {
  if (!native) return "";
  return String(import.meta.env.VITE_SITE_URL || "https://repofeed.ai").replace(
    /\/$/,
    "",
  );
}

async function token() {
  const session = await db?.auth.getSession();
  const access = session?.data.session?.access_token;
  if (!access) throw Error("Sign in again to use Research studio.");
  return access;
}

async function api<T>(path: string, body?: unknown, auth = true): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (auth) headers.Authorization = "Bearer " + (await token());
  const response = await fetch(apiOrigin() + path, {
    method: "POST",
    headers,
    body: JSON.stringify(body ?? {}),
  });
  const payload = (await response.json().catch(() => ({}))) as T & {
    error?: string;
  };
  if (!response.ok) throw Error(payload.error || "Request failed");
  return payload;
}

function readPreviewInvites(): Invite[] {
  return JSON.parse(localStorage.getItem(previewKey) || "[]") as Invite[];
}

function writePreviewInvites(rows: Invite[]) {
  localStorage.setItem(previewKey, JSON.stringify(rows));
}

function statusOf(row: Invite): InviteStatus {
  if (row.revoked_at) return "revoked";
  if (row.accepted_at) return "accepted";
  if (Date.parse(row.expires_at) <= Date.now()) return "expired";
  return "pending";
}

export function previewProfile(): PreviewProfile {
  return JSON.parse(
    localStorage.getItem(previewProfileKey) ||
      JSON.stringify({
        displayName: "Alex Rivera",
        topics: [],
        onboarded: false,
      }),
  ) as PreviewProfile;
}

export function savePreviewProfile(profile: PreviewProfile) {
  localStorage.setItem(previewProfileKey, JSON.stringify(profile));
  localStorage.setItem(previewOnboardKey, profile.onboarded ? "1" : "0");
}

export function previewOnboarded() {
  return (
    localStorage.getItem(previewOnboardKey) === "1" ||
    previewProfile().onboarded
  );
}

export function resetPreviewOnboarding() {
  const profile = previewProfile();
  savePreviewProfile({ ...profile, onboarded: false });
}

export function previewRole() {
  return localStorage.getItem(previewRoleKey);
}

export function setPreviewRole(role: InviteRole | "") {
  if (role) localStorage.setItem(previewRoleKey, role);
  else localStorage.removeItem(previewRoleKey);
}

export async function listInvites(): Promise<Invite[]> {
  if (!db)
    return readPreviewInvites().map((row) => ({
      ...row,
      status: statusOf(row),
    }));
  const result = await api<{ invites: Invite[] }>("/api/invites/list");
  return result.invites;
}

export async function createInvite(
  email: string,
  displayName: string,
  role: InviteRole,
) {
  if (!db) {
    const tokenValue = "preview-" + role + "-" + crypto.randomUUID();
    const row: Invite = {
      id: crypto.randomUUID(),
      email: email.trim().toLowerCase(),
      display_name: displayName.trim(),
      role,
      created_at: new Date().toISOString(),
      expires_at: new Date(Date.now() + 7 * 86400000).toISOString(),
      accepted_at: null,
      revoked_at: null,
      status: "pending",
      token: tokenValue,
    };
    const rows = readPreviewInvites().map((item) =>
      item.email === row.email && statusOf(item) === "pending"
        ? {
            ...item,
            revoked_at: new Date().toISOString(),
            status: "revoked" as const,
          }
        : item,
    );
    writePreviewInvites([row, ...rows]);
    return {
      invite: row,
      link: location.origin + "/?invite=" + tokenValue,
      emailSent: false,
    };
  }
  return api<{
    invite: Invite;
    link: string;
    emailSent: boolean;
    emailError?: string | null;
  }>("/api/invites/create", { email, displayName, role });
}

export async function resendInvite(id: string) {
  if (!db) {
    const tokenValue = "preview-resend-" + crypto.randomUUID();
    const rows = readPreviewInvites().map((row) =>
      row.id === id
        ? {
            ...row,
            token: tokenValue,
            revoked_at: null,
            expires_at: new Date(Date.now() + 7 * 86400000).toISOString(),
            status: "pending" as const,
          }
        : row,
    );
    writePreviewInvites(rows);
    return {
      link: location.origin + "/?invite=" + tokenValue,
      emailSent: false,
    };
  }
  return api<{ link: string; emailSent: boolean }>("/api/invites/resend", {
    id,
  });
}

export async function revokeInvite(id: string) {
  if (!db) {
    writePreviewInvites(
      readPreviewInvites().map((row) =>
        row.id === id
          ? { ...row, revoked_at: new Date().toISOString(), status: "revoked" }
          : row,
      ),
    );
    return;
  }
  await api("/api/invites/revoke", { id });
}

export async function lookupInvite(inviteToken: string) {
  if (!db) {
    const row = readPreviewInvites().find((item) => item.token === inviteToken);
    if (!row || statusOf(row) !== "pending")
      throw Error("This invite link is no longer valid.");
    return row;
  }
  const peeked = await api<{ display_name: string; role: InviteRole }>(
    "/api/invites/peek",
    { token: inviteToken },
    false,
  );
  return {
    id: "",
    email: "",
    display_name: peeked.display_name,
    role: peeked.role,
    created_at: "",
    expires_at: "",
    accepted_at: null,
    revoked_at: null,
    status: "pending" as const,
  };
}

export async function acceptInvite(
  inviteToken: string,
  password: string,
  displayName: string,
) {
  if (!db) {
    const rows = readPreviewInvites();
    const row = rows.find((item) => item.token === inviteToken);
    if (!row || statusOf(row) !== "pending")
      throw Error("This invite link is no longer valid.");
    writePreviewInvites(
      rows.map((item) =>
        item.id === row.id
          ? {
              ...item,
              accepted_at: new Date().toISOString(),
              status: "accepted",
              display_name: displayName,
            }
          : item,
      ),
    );
    setPreviewRole(row.role);
    savePreviewProfile({
      displayName,
      topics: previewProfile().topics,
      onboarded: row.role === "researcher" ? true : false,
    });
    return {
      email: row.email,
      role: row.role,
      redirect: row.role === "researcher" ? "/admin" : "/",
    };
  }
  return api<{ email: string; role: InviteRole; redirect: string }>(
    "/api/invites/accept",
    { token: inviteToken, password, displayName },
    false,
  );
}
