"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { GraduationCap, Presentation } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { api, errorMessage } from "@/lib/client/api";
import { Button } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";

export function DemoLoginButtons({ className, size = "lg" }: { className?: string; size?: "md" | "lg" }) {
  const { dict } = useI18n();
  const router = useRouter();
  const [busy, setBusy] = useState<"teacher" | "student" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const signIn = async (role: "teacher" | "student") => {
    setBusy(role);
    setError(null);
    try {
      const { redirect } = await api<{ redirect: string }>("/api/auth/demo", { body: { role } });
      router.push(redirect);
      router.refresh();
    } catch (e) {
      setError(errorMessage(dict, e));
      setBusy(null);
    }
  };
  return (
    <div className={cn("min-w-0 space-y-2", className)}>
      {/* Allow long translated labels to wrap without overflowing narrow mobile cards. */}
      <div className="flex min-w-0 flex-wrap gap-2">
        <Button size={size} onClick={() => signIn("teacher")} disabled={busy !== null} data-testid="demo-teacher" className="min-w-0 max-w-full grow basis-52 h-auto! min-h-12 py-2">
          <Presentation aria-hidden className="size-5 shrink-0" />
          <span className="min-w-0 whitespace-normal wrap-break-word text-center leading-snug">{busy === "teacher" ? dict.common.loading : dict.landing.demoTeacher}</span>
        </Button>
        <Button size={size} variant="secondary" onClick={() => signIn("student")} disabled={busy !== null} data-testid="demo-student" className="min-w-0 max-w-full grow basis-52 h-auto! min-h-12 py-2">
          <GraduationCap aria-hidden className="size-5 shrink-0" />
          <span className="min-w-0 whitespace-normal wrap-break-word text-center leading-snug">{busy === "student" ? dict.common.loading : dict.landing.demoStudent}</span>
        </Button>
      </div>
      {error ? <p className="text-sm text-danger">{error}</p> : null}
    </div>
  );
}
