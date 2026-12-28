import Link from "next/link";

export function Mark({ size = 32 }: { size?: number }) {
  return (
    <svg viewBox="0 0 44 44" width={size} height={size} className="shrink-0" fill="none" aria-hidden="true">
      <path fill="#ff404c" d="M2 12 22 2l20 10-20 10z" />
      <path fill="#fc2336" d="m2 17 20 10 20-10v7L22 34 2 24z" />
      <path fill="#b81024" d="m2 28 20 10 20-10v5L22 43 2 33z" />
    </svg>
  );
}
export function Logo({ label, href = "/", compact = false }: { label: string; href?: string; compact?: boolean }) {
  return (
    <Link prefetch={false} href={href} className="inline-flex items-center gap-2.5 rounded-lg font-semibold text-ink">
      <Mark />
      {compact ? <span className="sr-only">{label}</span> : <span className="text-[15px] tracking-tight">{label}</span>}
    </Link>
  );
}
