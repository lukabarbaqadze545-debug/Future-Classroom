import Link from "next/link";
import { rows } from "@/lib/academy/service";
import { registrations, totals } from "@/lib/academy/analytics";
import { getDictionary } from "@/lib/i18n/server";
import { Action } from "./ui";
import type { CurrentUser } from "@/lib/auth/session";
import { previewEnabled } from "@/lib/config";

export async function Reports() {
  const {
    dict: { academy: a },
  } = await getDictionary();
  const months = registrations(),
    t = totals();
  const load = rows<{ name: string; n: number }>(
    "SELECT u.display_name name,count(*) n FROM meetings m JOIN courses c ON c.id=m.course JOIN users u ON u.id=c.owner GROUP BY u.id ORDER BY n DESC",
  );
  const pipeline = rows<{ n: number; converted: number }>(
    "SELECT count(*) n,count(CASE WHEN stage=5 THEN 1 END) converted FROM leads",
  )[0];
  return (
    <article>
      <h2>{a.report}</h2>
      <div className="tiles">
        <div>
          <h3>{a.registrations}</h3>
          {months.map((r) => (
            <p key={r.month}>
              {r.month} · {r.n} <progress value={r.n} max={Math.max(...months.map((m) => m.n))} />
            </p>
          ))}
        </div>
        <div>
          <h3>{a.courses}</h3>
          <p>
            {a.open} · {t.open}
          </p>
          <p>
            {a.enrolled} · {t.enrolled}
          </p>
          <p>
            {a.completed} · {t.completed}
          </p>
          <p>
            {a.conversion} · {pipeline.converted}/{pipeline.n}
          </p>
        </div>
        <div>
          <h3>{a.load}</h3>
          {load.map((r, i) => (
            <p key={i}>
              {r.name} · {r.n}
            </p>
          ))}
        </div>
      </div>
      <a className="underline" download href="/api/academy/export?summary">
        {a.export}
      </a>
    </article>
  );
}

export async function Opportunities({ u }: { u: CurrentUser }) {
  const {
    dict: { academy: a },
  } = await getDictionary();
  const admin = u.role === "admin";
  const jobs = rows<{ id: string; title: string; description: string; state: number | null; active: number }>(
    "SELECT v.*,a.state FROM vacancies v LEFT JOIN applications a ON v.id=a.vacancy AND a.student=? WHERE v.active OR a.student IS NOT NULL ORDER BY v.rowid DESC",
    u.id,
  );
  return (
    <details>
      <summary>{a.jobs}</summary>
      <p>{a.jobNote}</p>
      {admin ? (
        <Action name="vacancy" label={a.publish}>
          <label>
            {a.title}
            <input required maxLength={120} name="title" />
          </label>
          <label>
            {a.description}
            <textarea required minLength={3} maxLength={1500} name="description" />
          </label>
        </Action>
      ) : (
        <Link className="underline" href="/cv">
          {a.cv} →
        </Link>
      )}
      {!jobs.length && <p>{a.empty}</p>}
      {jobs.map((j) => (
        <article key={j.id}>
          <h3>
            {j.title} {!j.active && a.states.split(";")[4]}
          </h3>
          <p>{j.description}</p>
          {admin ? (
            <Action name="closeJob" id={j.id} label={a.hide} />
          ) : j.state === null ? (
            <Action name="track" id={j.id} label={a.track} />
          ) : (
            <>
              <Action name="progress" id={j.id} label={a.save}>
                <label>
                  {a.jobs}
                  <select name="state" defaultValue={j.state}>
                    {a.states.split(";").map((s, i) => (
                      <option key={s} value={i}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>
              </Action>
              <Action name="forget" id={j.id} label={a.remove} />
            </>
          )}
        </article>
      ))}
    </details>
  );
}

export async function Completions({ u }: { u: CurrentUser }) {
  if (previewEnabled()) return null;
  const {
    dict: { academy: a },
    locale,
  } = await getDictionary();
  const records = rows<{ title: string; code: string; created: number }>(
    "SELECT title,code,created FROM completions WHERE student=?",
    u.id,
  );
  return (
    <details>
      <summary>
        {a.certificates} · {records.length}
      </summary>
      {records.map((r) => (
        <p key={r.code}>
          {r.title} · {new Date(r.created).toLocaleDateString(locale, { timeZone: "Asia/Tbilisi" })} · <code>{r.code}</code>
        </p>
      ))}
    </details>
  );
}
