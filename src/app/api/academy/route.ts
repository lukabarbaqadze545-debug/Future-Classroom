import { handler, clientKey } from "@/lib/http/api";
import { rateLimit } from "@/lib/http/rate-limit";
import { ApiError } from "@/lib/http/errors";
import { getCurrentUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { mutate } from "@/lib/academy/service";
import { ZodError } from "zod";
export const POST = handler(async (req) => {
  if (!req.headers.get("origin") || req.headers.get("sec-fetch-site") === "cross-site") throw new ApiError(403, "bad_origin");
  if (
    !req.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded") ||
    Number(req.headers.get("content-length") ?? Infinity) > 32000
  )
    throw new ApiError(400, "invalid_input");
  const data = Object.fromEntries(await req.formData());
  const inquiry = data.action === "inquiry";
  const u = await getCurrentUser();
  if (!inquiry && !u) return new Response(null, { status: 303, headers: { Location: "/login?next=/workspace" } });
  let path = inquiry ? "/academy/contact" : "/workspace";
  let result = "saved";
  try {
    rateLimit(inquiry ? "inquiry:" + clientKey(req) : "academy:" + u?.id, inquiry ? 5 : 90, 60000);
    path = mutate(getDb(), u, data);
  } catch (e) {
    if (!(e instanceof ApiError || e instanceof ZodError)) throw e;
    result = e instanceof ApiError ? e.code : "invalid_input";
  }
  return new Response(null, { status: 303, headers: { Location: path + "?result=" + result, "Cache-Control": "private, no-store" } });
});
