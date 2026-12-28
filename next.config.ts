import { catalogReview } from "./src/lib/academy/review";
import type { NextConfig } from "next";

const securityHeaders = [
  {
    key: "Content-Security-Policy",
    value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'",
  },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "same-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=()",
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: { qualities: [60, 75], minimumCacheTTL: 86400 },
  async redirects() {
    if (!catalogReview()) return [];
    return [
      {
        source: "/:path((?!academy(?:/|$)|_next/|api/locale$|favicon.ico$).+)",
        destination: "/academy",
        permanent: false,
      },
    ];
  },
  async rewrites() {
    if (!process.env.VERCEL || catalogReview()) return [];
    const origin = process.env.ACADEMY_ORIGIN;
    if (!origin || !origin.startsWith("https://") || new URL(origin).origin !== origin) {
      throw new Error("Set ACADEMY_ORIGIN to a dedicated HTTPS school server origin without a trailing slash");
    }
    return { beforeFiles: [{ source: "/:path*", destination: origin + "/:path*" }], afterFiles: [], fallback: [] };
  },
  // Native / Node-only packages stay out of the server bundle.
  serverExternalPackages: ["better-sqlite3", "unpdf", "mammoth"],
  // Files read at run time by paths the bundler cannot see; without them a serverless host leaves them out of the deployment.
  outputFileTracingIncludes: {
    "/*": ["./content/books/**/*"],
    "/pyodide/*": ["./node_modules/pyodide/*.{mjs,wasm,zip,json}"],
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/api/:path*", headers: [{ key: "Cache-Control", value: "private, no-store" }] },
      // The Pyodide files only change with the package version.
      { source: "/pyodide/:file", headers: [{ key: "Cache-Control", value: "public, max-age=604800, immutable" }] },
    ];
  },
};

export default nextConfig;
