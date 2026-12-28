"use client";
import { useState } from "react";
export function Verify({ label, invalid, locale, error }: { label: string; invalid: string; locale: string; error: string }) {
  const [result, setResult] = useState("");
  return (
    <form
      className="space-y-3"
      onSubmit={async (e) => {
        e.preventDefault();
        setResult("");
        try {
          const res = await fetch("/api/academy/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ code: new FormData(e.currentTarget).get("code") }),
          });
          if (!res.ok) return setResult(error);
          const { record } = await res.json();
          setResult(
            record
              ? record.title + " · " + new Date(record.created).toLocaleDateString(locale, { timeZone: "Asia/Tbilisi" })
              : invalid,
          );
        } catch {
          setResult(error);
        }
      }}
    >
      <label>
        {label}
        <input required autoComplete="off" name="code" pattern="[A-Za-z0-9]{28}" />
      </label>
      <button className="cta">{label}</button>
      <p role="status">{result}</p>
    </form>
  );
}
