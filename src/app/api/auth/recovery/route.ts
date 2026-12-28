import { z } from "zod";
import { handler, json, clientKey, readJson } from "@/lib/http/api";
import { rateLimit } from "@/lib/http/rate-limit";
import { ApiError } from "@/lib/http/errors";
import { verifyAccessToken } from "@/lib/supabase/server";
import { supabaseConfig } from "@/lib/supabase/config";
import { getDb } from "@/lib/db";
export const POST = handler(async (req) => {
  const config = supabaseConfig();
  if (!config) throw new ApiError(404, "not_found");
  rateLimit("recovery:" + clientKey(req), 10, 60000);
  const { accessToken, password } = await readJson(
    req,
    z.object({ accessToken: z.string().min(20).max(4000), password: z.string().min(8).max(200) }),
  );
  const user = await verifyAccessToken(accessToken);
  if (!user.emailConfirmed) throw new ApiError(403, "forbidden");
  const res = await fetch(config.url + "/auth/v1/user", {
    method: "PUT",
    redirect: "error",
    headers: { apikey: config.anonKey, Authorization: "Bearer " + accessToken, "Content-Type": "application/json" },
    body: JSON.stringify({ password }),
  });
  if (!res.ok) throw new ApiError(400, "invalid_input");
  getDb().prepare("DELETE FROM auth_sessions WHERE user_id IN (SELECT id FROM users WHERE supabase_id=?)").run(user.id);
  return json({ ok: true });
});
