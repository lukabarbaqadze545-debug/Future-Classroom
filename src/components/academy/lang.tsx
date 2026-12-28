"use client";
import { Globe2 } from "lucide-react";
import { useState } from "react";

export function Lang({ locale }: { locale: string }) {
  const next = locale === "ka" ? "en" : "ka";
  const [busy, setBusy] = useState(false);
  const label = next === "ka" ? "ქართული" : "English";
  return (
    <button
      lang={next}
      aria-label={label}
      title={label}
      disabled={busy}
      className="ac-lang"
      onClick={async () => {
        setBusy(true);
        try {
          const res = await fetch("/api/locale", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ locale: next }),
          });
          if (res.ok) {
            location.reload();
            return;
          }
        } catch {
          /* A connection can drop while changing languages. */
        }
        setBusy(false);
        window.alert(
          locale === "ka" ? "ენის შეცვლა ვერ მოხერხდა. სცადე ხელახლა." : "Could not change language. Try again.",
        );
      }}
    >
      <Globe2 size={17} />
      {next.toUpperCase()}
    </button>
  );
}
