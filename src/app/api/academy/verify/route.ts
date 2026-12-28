import { z } from "zod";
import { handler, readJson, json, clientKey } from "@/lib/http/api";
import { rateLimit } from "@/lib/http/rate-limit";
import { rows } from "@/lib/academy/service";
import { previewEnabled } from "@/lib/config";
export const POST = handler(async (req) => {
  rateLimit("verify:" + clientKey(req), 20, 60000);
  const { code } = await readJson(req, z.object({ code: z.string().regex(/^[a-zA-Z0-9]{28}$/) }));
  const record = previewEnabled() ? null : rows("SELECT title,created FROM completions WHERE code=?", code)[0];
  return json({ record: record ?? null });
});
