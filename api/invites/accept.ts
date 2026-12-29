import type { VercelRequest, VercelResponse } from "@vercel/node";
import { HttpError, readBody, sendError } from "../_lib/http.js";
import {
  assertInviteOpen,
  findUserByEmail,
  loadInviteByToken,
} from "../_lib/invites.js";
import { createServerSupabase } from "../_lib/supabase.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  try {
    const body = readBody<{ token?: unknown; password?: unknown }>(req);
    const token = String(body.token ?? "");
    const password = String(body.password ?? "");
    if (password.length < 8)
      throw new HttpError(400, "Use a password with at least 8 characters.");
    const supabase = createServerSupabase();
    const invite = await loadInviteByToken(supabase, token);
    assertInviteOpen(invite);

    let user = await findUserByEmail(supabase, invite.email);
    if (!user) {
      const created = await supabase.auth.admin.createUser({
        email: invite.email,
        password,
        email_confirm: true,
        user_metadata: invite.display_name
          ? { display_name: invite.display_name }
          : undefined,
      });
      if (created.error || !created.data.user) {
        user = await findUserByEmail(supabase, invite.email);
        if (!user)
          throw new HttpError(500, created.error?.message || "Could not create that account.");
      } else {
        user = created.data.user;
      }
    }
    const updated = await supabase.auth.admin.updateUserById(user.id, {
      password,
      email_confirm: true,
    });
    if (updated.error)
      throw new HttpError(500, "Could not set the password for this invite.");

    const consumed = await supabase
      .from("snack_invites")
      .update({
        accepted_at: new Date().toISOString(),
        accepted_user: user.id,
      })
      .eq("id", invite.id)
      .is("accepted_at", null)
      .is("revoked_at", null)
      .select("id")
      .maybeSingle();
    if (consumed.error || !consumed.data)
      throw new HttpError(410, "This invite has already been used.");

    const membership = await supabase.from("snack_members").upsert(
      {
        id: user.id,
        role: invite.role,
        ...(invite.display_name ? { display_name: invite.display_name } : {}),
      },
      { onConflict: "id" },
    );
    if (membership.error)
      throw new HttpError(500, "Could not grant workspace access.");

    return res.status(200).json({
      email: invite.email,
      role: invite.role,
    });
  } catch (error) {
    return sendError(res, error);
  }
}
