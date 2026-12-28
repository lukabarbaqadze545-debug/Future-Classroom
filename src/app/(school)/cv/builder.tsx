"use client";
import { useState } from "react";
import { useI18n } from "@/lib/i18n/client";
import { PrintButton } from "@/components/labs/library/print-button";
export function Builder({
  name,
  projects,
  courses,
}: {
  name: string;
  projects: { title: string; description: string }[];
  courses: { title: string }[];
}) {
  const {
    dict: { academy: a },
  } = useI18n();
  const [included, setIncluded] = useState<number[]>([]);
  const [summary, setSummary] = useState("");
  return (
    <>
      <div className="my-8 space-y-3 print:hidden">
        <label>
          {a.summary}
          <textarea rows={4} maxLength={1000} value={summary} onChange={(e) => setSummary(e.target.value)} />
        </label>
        <fieldset>
          <legend>{a.projects}</legend>
          {projects.map((p, i) => (
            <label key={i}>
              <input
                type="checkbox"
                checked={included.includes(i)}
                onChange={(e) => setIncluded(e.target.checked ? [...included, i] : included.filter((n) => n !== i))}
              />{" "}
              {p.title}
            </label>
          ))}
        </fieldset>
        <PrintButton label={a.print} />
      </div>
      <article>
        <h2>{name}</h2>
        <div className="whitespace-pre-wrap">{summary}</div>
        {!!courses.length && (
          <>
            <h3>{a.completed}</h3>
            {courses.map((c, i) => (
              <div key={i}>{c.title}</div>
            ))}
          </>
        )}
        {!!included.length && <h3>{a.projects}</h3>}
        {included.map((i) => (
          <div key={i}>
            <strong>{projects[i].title}</strong>
            <div>{projects[i].description}</div>
          </div>
        ))}
      </article>
    </>
  );
}
