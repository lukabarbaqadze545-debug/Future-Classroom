/** Build machines and Vercel's forwarding tier never open a school database. */
export async function register() {
  if (
    process.env.NEXT_RUNTIME === "nodejs" &&
    process.env.ACADEMY_WARMUP === "true" &&
    !process.env.VERCEL &&
    process.env.NEXT_PHASE !== "phase-production-build"
  ) {
    const { getDb } = await import("./lib/db");
    getDb();
  }
}
