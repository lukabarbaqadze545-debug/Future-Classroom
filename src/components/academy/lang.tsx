"use client";
export function Lang({ locale }: { locale: string }) {
  const next = locale === "ka" ? "en" : "ka";
  return (
    <button
      lang={next}
      className="cursor-pointer font-semibold"
      onClick={async () => {
        const res = await fetch("/api/locale", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ locale: next }),
        });
        if (res.ok) location.reload();
      }}
    >
      {next === "ka" ? "ქართული" : "English"}
    </button>
  );
}
