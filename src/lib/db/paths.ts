import path from "node:path";

export function dataDir(): string {
  if (process.env.VERCEL) throw new Error("Configure ACADEMY_ORIGIN with persistent storage");
  return path.join(process.cwd(), "data");
}
