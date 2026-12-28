import { getDictionary } from "@/lib/i18n/server";
import { I18nProvider } from "@/lib/i18n/client";
import { getCurrentUser } from "@/lib/auth/session";
import { DraftScopeProvider } from "@/components/labs/use-local-draft";
import { StudentPresence } from "@/components/classroom/student-presence";
import { classroomControlAvailable } from "@/lib/services/classroom";
import { AuthHashRedirect } from "@/components/auth/auth-hash-redirect";
import { supabaseConfig } from "@/lib/supabase/config";
import { openAccessEnabled, schoolTimeZone, showAcademy } from "@/lib/config";
import { EngagementProvider } from "@/components/engagement/engagement-provider";
import { SpotlightPointer } from "@/components/motion/spotlight-pointer";

export default async function School({ children }: { children: React.ReactNode }) {
  const [{ locale, dict }, user] = await Promise.all([getDictionary(), getCurrentUser()]);
  return (
    <I18nProvider locale={locale} dict={dict}>
      {showAcademy() && openAccessEnabled() && (
        <aside className="bg-surface px-4 py-2 text-center text-sm text-ink">{dict.academy.sampleNotice}</aside>
      )}
      {supabaseConfig() ? <AuthHashRedirect /> : null}
      <DraftScopeProvider userId={user?.id ?? null}>
        <EngagementProvider timeZone={schoolTimeZone()}>{children}</EngagementProvider>
        <SpotlightPointer />
      </DraftScopeProvider>
      {user?.role === "student" && classroomControlAvailable() ? (
        <>
          {/* Room under the page for the help button, so it never covers the last lines. */}
          <div aria-hidden className="h-16 print:hidden" />
          <StudentPresence />
        </>
      ) : null}
    </I18nProvider>
  );
}
