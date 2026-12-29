import type { User } from "@supabase/supabase-js";
import type { VercelRequest } from "@vercel/node";
import { bearerToken, HttpError } from "./http.js";
import { createServerSupabase } from "./supabase.js";

export async function requireResearcher(req: VercelRequest): Promise<User> {
  const token = bearerToken(req);
  if (!token) throw new HttpError(401, "Unauthorized");
  const supabase = createServerSupabase();
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) throw new HttpError(401, "Unauthorized");
  const member = await supabase
    .from("snack_members")
    .select("role")
    .eq("id", data.user.id)
    .maybeSingle();
  if (member.error) throw new HttpError(500, "Could not verify membership");
  if (member.data?.role !== "researcher") throw new HttpError(403, "Forbidden");
  return data.user;
}
