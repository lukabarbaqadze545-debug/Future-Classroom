/** No accounts or writes. A full preview uses its own dedicated origin. */
export function catalogReview() {
  return Boolean(process.env.VERCEL && process.env.VERCEL_ENV === "preview" && !process.env.ACADEMY_ORIGIN);
}
