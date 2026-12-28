import { handler } from "@/lib/http/api";
import { destroyAuthSession } from "@/lib/auth/session";

export const POST = handler(async () => {
  await destroyAuthSession();
  return new Response(null, { status: 303, headers: { Location: "/", "Cache-Control": "no-store" } });
});
