import { Ledger, Amount } from "@/components/academy/ledger";
import { Reports, Opportunities, Completions } from "@/components/academy/extensions";
import Link from "next/link";
import { ALL_ROLES, requirePageUser } from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n/server";
import { SiteHeader, PageContainer } from "@/components/layout/site-header";
import { Action } from "@/components/academy/ui";
import { courseQuery, prices, quote, rows, type Course } from "@/lib/academy/service";
import { SUBJECTS, type Role } from "@/lib/domain/catalog";
import { getDb } from "@/lib/db";
import { examples } from "@/lib/academy/catalog";
import { previewEnabled, openAccessEnabled } from "@/lib/config";

type Mentor = { first: string; last: string; specialty: string; bio: string; phone: string; user_id: string; email: string };
export default async function Workspace({ searchParams }: PageProps<"/workspace">) {
  const u = await requirePageUser(ALL_ROLES, "/workspace");
  const { dict, locale } = await getDictionary(),
    a = dict.academy,
    q = await searchParams;
  const student = u.role === "student",
    admin = u.role === "admin",
    preview = previewEnabled();
  const date = (n: number) =>
    new Intl.DateTimeFormat(locale === "ka" ? "ka-GE" : "en-GB", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Tbilisi",
    }).format(n);
  const search = typeof q.search === "string" ? q.search.slice(0, 100) : "";
  const offset = Math.max(0, Math.min(100000, parseInt(String(q.offset)) || 0));
  const courseList = student
    ? rows<Course>(courseQuery + "JOIN enrollments e ON e.course=c.id WHERE e.student=? ORDER BY e.created DESC", u.id)
    : rows<Course>(courseQuery + "WHERE owner=? OR ? ORDER BY title", u.id, +admin);
  const lessonOptions = student
    ? []
    : rows<{ id: string; title: string }>(
        "SELECT id,title FROM lessons WHERE status='published' AND (teacher_id=? OR (content_key IS NOT NULL AND language=?)) ORDER BY title",
        u.id,
        locale,
      );
  const samples = examples(locale),
    rates = preview ? prices(getDb()) : new Map<string, number>();
  const { lines: basket, total, coupon } = preview && student ? quote(getDb(), u.id) : { lines: [], total: 0, coupon: "" };
  const history =
    preview && student
      ? rows<{ sku: string; gel: number; created: number }>(
          "SELECT sku,gel,created FROM test_access a JOIN test_orders o ON a.order_id=o.id WHERE a.student=? ORDER BY created DESC",
          u.id,
        )
      : [];
  function courseForm(c?: Course) {
    return (
      <Action name="course" id={c?.id} label={c ? a.edit : a.new}>
        <label>
          {a.title}
          <input name="title" required maxLength={120} defaultValue={c?.title} />
        </label>
        <label>
          {a.description}
          <textarea required name="description" minLength={3} maxLength={1500} defaultValue={c?.description} />
        </label>
        <label>
          {a.category}
          <select name="subject" defaultValue={c?.subject}>
            {SUBJECTS.map((s) => (
              <option key={s} value={s}>
                {dict.subjects[s]}
              </option>
            ))}
          </select>
        </label>
        <label>
          {a.weeks}
          <input name="weeks" type="number" min="1" max="104" required defaultValue={c?.weeks ?? 4} />
        </label>
        {(["level", "format", "time", "goal", "career"] as const).map((k) => (
          <label key={k}>
            {k === "career" ? a.field : a[k]}
            <select name={k} defaultValue={c?.[k] ?? 0}>
              {{ level: a.levels, format: a.formats, time: a.times, goal: a.goals, career: a.fields }[k].split(";").map((s, i) => (
                <option key={s} value={i}>
                  {s}
                </option>
              ))}
            </select>
          </label>
        ))}
        <label>
          {a.capacity}
          <input type="number" name="capacity" min={c?.used || 1} max={500} required defaultValue={c?.capacity ?? 12} />
        </label>
      </Action>
    );
  }
  function group(c: Course) {
    const lessons = rows<{ id: string; title: string; viewed: number }>(
      "SELECT l.id,title,EXISTS(SELECT 1 FROM learning_events WHERE user_id=? AND lesson_id=l.id AND kind='lesson_view') viewed FROM course_modules m JOIN lessons l ON l.id=m.lesson WHERE course=? AND status='published' ORDER BY position",
      u.id,
      c.id,
    );
    const meetings = rows<{ id: string; starts: number; topic: string }>(
      "SELECT * FROM meetings WHERE course=? ORDER BY starts",
      c.id,
    );
    const roster = student
      ? []
      : rows<{ id: string; display_name: string; viewed: number }>(
          "SELECT u.id,u.display_name,(SELECT count(DISTINCT v.lesson_id) FROM learning_events v JOIN course_modules m ON v.lesson_id=m.lesson WHERE v.user_id=u.id AND kind='lesson_view' AND m.course=e.course) viewed FROM enrollments e JOIN users u ON u.id=e.student WHERE course=? ORDER BY display_name",
          c.id,
        );
    const announcements = rows<{ id: string; body: string; created: number }>(
      "SELECT * FROM announcements WHERE course=? ORDER BY created DESC LIMIT 10",
      c.id,
    );
    const completed = new Set(
      admin ? rows<{ student: string }>("SELECT student FROM completions WHERE course=?", c.id).map((r) => r.student) : [],
    );
    const attendance = new Set(
      student
        ? []
        : rows<{ key: string }>(
            "SELECT meeting||':'||student AS key FROM attendance JOIN meetings ON meeting=id WHERE course=?",
            c.id,
          ).map((r) => r.key),
    );
    return (
      <article key={c.id}>
        <h3>
          {c.title} · {c.used}/{c.capacity}
        </h3>
        <p>{c.description}</p>
        {announcements.map((post) => (
          <p key={post.id}>
            {date(post.created)} · {post.body}
          </p>
        ))}
        {!student && (
          <Action name="announce" id={c.id} label={a.post}>
            <label>
              {a.announcement}
              <textarea required name="body" minLength={3} maxLength={1500} />
            </label>
          </Action>
        )}
        {!student && (
          <>
            <details>
              <summary>{a.edit}</summary>
              {courseForm(c)}
            </details>
            <Action name="module" id={c.id} label={a.module}>
              <label>
                {dict.nav.lessons}
                <select name="lesson" required>
                  {lessonOptions.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.title}
                    </option>
                  ))}
                </select>
              </label>
            </Action>
            {!c.published && <p>{a.pending}</p>}
            {admin && !!lessons.length && <Action name="publish" id={c.id} label={c.published ? a.hide : a.publish} />}
            <Action name="schedule" id={c.id} label={a.schedule}>
              <label>
                {a.title}
                <input name="topic" required maxLength={120} />
              </label>
              <label>
                {a.time} (UTC+4)
                <input type="datetime-local" name="starts" required />
              </label>
            </Action>
          </>
        )}
        <h3>{a.program}</h3>
        {lessons.map((l, i) =>
          student ? (
            <Link className="underline" key={l.id} href={"/student/learn/" + l.id}>
              {l.viewed ? "✓ " : ""}
              {l.title}
            </Link>
          ) : (
            <p key={l.id}>
              {i + 1}. {l.title}
            </p>
          ),
        )}
        {student ? (
          <p>
            {a.viewed} · {lessons.filter((l) => l.viewed).length}/{lessons.length}
          </p>
        ) : (
          roster.map((s) => (
            <div key={s.id}>
              {s.display_name} · {a.viewed} {s.viewed}/{lessons.length}
              {admin && !preview && (
                <details>
                  <summary>{a.invoice}</summary>
                  <p>{a.ledgerNote}</p>
                  <Action name="invoice" id={c.id} label={a.invoice}>
                    <input type="hidden" name="student" value={s.id} />
                    <Amount label={a.invoice} />
                  </Action>
                </details>
              )}
              {admin &&
                !preview &&
                (completed.has(s.id) ? (
                  <p>{a.completed}</p>
                ) : (
                  <details>
                    <summary>{a.certificates}</summary>
                    <Action name="complete" id={c.id} label={a.certify}>
                      <input type="hidden" name="student" value={s.id} />
                    </Action>
                  </details>
                ))}
            </div>
          ))
        )}
        {meetings.map((m) => (
          <details key={m.id}>
            <summary>
              {date(m.starts)} · {m.topic}
            </summary>
            {student ? (
              <Link href="/join">{dict.nav.join} →</Link>
            ) : (
              roster.map((s) => (
                <div className="flex flex-wrap my-3 gap-4 items-center" key={s.id}>
                  {s.display_name}
                  <Action name="present" id={m.id} label={attendance.has(m.id + ":" + s.id) ? "✓ " + a.present : a.absent}>
                    <input type="hidden" name="student" value={s.id} />
                  </Action>
                </div>
              ))
            )}
          </details>
        ))}
      </article>
    );
  }
  function mentor() {
    const state = rows<{ state: string }>("SELECT state FROM mentor_requests WHERE user_id=?", u.id)[0]?.state;
    return (
      <details id="mentor">
        <summary>{a.apply}</summary>
        {state ? (
          <>
            <p>{state === "pending" ? a.pending : a.declined}</p>
            <Action name="withdraw" label={a.withdraw} />
          </>
        ) : openAccessEnabled() || !rows("SELECT 1 FROM users WHERE id=? AND supabase_id IS NOT NULL", u.id).length ? (
          <p>{a.verify}</p>
        ) : (
          <Action name="mentor" label={a.apply}>
            {(["first", "last", "phone", "specialty"] as const).map((k) => (
              <label key={k}>
                {a[k]}
                <input name={k} required type={k === "phone" ? "tel" : "text"} maxLength={k === "phone" ? 24 : 40} />
              </label>
            ))}
            <label>
              {a.bio}
              <textarea name="bio" maxLength={700} />
            </label>
            <label>
              <input type="checkbox" name="listed" /> {a.listed}
            </label>
          </Action>
        )}
      </details>
    );
  }
  function management() {
    const users = rows<{ id: string; display_name: string; role: Role }>(
      "SELECT id,display_name,role FROM users WHERE id!='system-content' AND instr(lower(display_name),lower(?))>0 ORDER BY display_name LIMIT 21 OFFSET ?",
      search,
      offset,
    );
    const leads = rows<{
      id: string;
      contact: string;
      source: string;
      interest: string;
      stage: number;
      notes: string;
      followup: string;
      staffName: string;
    }>(
      "SELECT l.*,u.display_name staffName FROM leads l LEFT JOIN users u ON l.staff=u.id WHERE instr(lower(contact||' '||interest),lower(?))>0 ORDER BY l.created DESC LIMIT 21 OFFSET ?",
      search,
      offset,
    );
    const stages = a.stages.split(";");
    const stats = rows<{ stage: number; n: number }>("SELECT stage,count(*) n FROM leads GROUP BY stage");
    const requests = rows<Mentor>("SELECT m.*,email FROM mentor_requests m JOIN users u ON u.id=m.user_id WHERE state='pending'");
    return (
      <>
        <h2>
          {a.mentors} · {requests.length}
        </h2>
        {requests.map((m) => (
          <article key={m.user_id}>
            <h3>
              {m.first} {m.last} · {m.specialty}
            </h3>
            <p>
              {m.email} · {m.phone}
            </p>
            <p>{m.bio}</p>
            <div className="flex gap-4">
              <Action name="approve" id={m.user_id} label={a.approve} />
              <Action name="decline" id={m.user_id} label={a.decline} />
            </div>
          </article>
        ))}
        <h2>{a.crm}</h2>
        {stats.map((s) => (
          <div key={s.stage}>
            {stages[s.stage]} · {s.n} <progress value={s.n} max={stats.reduce((t, x) => t + x.n, 0)} />
          </div>
        ))}
        <form className="flex flex-wrap items-end gap-3">
          <label>
            {a.crm} / {a.users}
            <input name="search" defaultValue={search} />
          </label>
          <button className="cta">{a.search}</button>
        </form>
        {leads.slice(0, 20).map((l) => (
          <article key={l.id}>
            <h3>
              {l.contact} · {l.interest}
            </h3>
            <p>
              {l.source} · {l.staffName}
            </p>
            <Action name="lead" id={l.id} label={a.save}>
              <label>
                {a.crm}
                <select name="stage" defaultValue={l.stage}>
                  {stages.map((s, i) => (
                    <option key={s} value={i}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {a.follow}
                <input type="date" name="followup" defaultValue={l.followup ?? ""} />
              </label>
              <label>
                {a.notes}
                <textarea name="notes" defaultValue={l.notes} maxLength={2000} />
              </label>
            </Action>
            <details>
              <summary>{a.erase}</summary>
              <Action name="erase" id={l.id} label={a.erase} />
            </details>
          </article>
        ))}
        <details>
          <summary>{a.users}</summary>
          {users.slice(0, 20).map((s) => (
            <article key={s.id}>
              {s.display_name} · {dict.roles[s.role]}
              {s.id !== u.id && <Action name="revoke" id={s.id} label={a.revoke} />}
            </article>
          ))}
        </details>
        {Math.max(leads.length, users.length) > 20 && (
          <Link href={"?" + new URLSearchParams({ search, offset: String(offset + 20) })}>{a.next} →</Link>
        )}
        {preview && (
          <details>
            <summary>
              {a.pricing} / {a.shop}
            </summary>
            {Array.from(rates, ([id, gel]) => (
              <Action key={id} name="price" id={id} label={a.save}>
                <label>
                  {samples.find((s) => s.id === id)?.title ?? id} · ₾
                  <input type="number" min="0" max="100000" required name="gel" defaultValue={gel} />
                </label>
              </Action>
            ))}
          </details>
        )}
        <details>
          <summary>{a.log}</summary>
          {rows<{ id: number; created: number; action: string; display_name: string; entity: string }>(
            "SELECT l.*,u.display_name FROM academy_log l LEFT JOIN users u ON l.actor=u.id ORDER BY l.id DESC LIMIT 50",
          ).map((l) => (
            <p key={l.id}>
              {date(l.created)} · {l.display_name} · {l.action} · {l.entity}
            </p>
          ))}
        </details>
      </>
    );
  }
  return (
    <>
      <SiteHeader />
      <PageContainer>
        <div className="academy space-y-7">
          <h1>{a.workspace}</h1>
          {preview && <p>{a.preview}</p>}
          {q.result && (
            <div role="status" className="text-brand-ink">
              {q.result === "saved" ? a.saved : a.error}
            </div>
          )}
          <Link className="cta" href="/academy/catalog">
            {a.explore} ↗
          </Link>
          <h2>
            {a.courses} · {courseList.length}
          </h2>
          {!student && courseForm()}
          {courseList.map(group)}
          {student && preview && (
            <>
              <h2>
                {a.cart} · {total} ₾
              </h2>
              {basket.map((p) => (
                <Action key={p.sku} name="remove" id={p.sku} label={a.remove}>
                  {samples.find((c) => c.id === p.sku)?.title} · {p.gel} ₾
                </Action>
              ))}
              {!!basket.length && (
                <Action name="coupon" label={a.save}>
                  <label>
                    {a.coupon} · STUDY10 (−10%)
                    <input name="code" defaultValue={coupon} maxLength={30} />
                  </label>
                </Action>
              )}
              {!!basket.length && (
                <Action name="checkout" label={a.checkout}>
                  <input type="hidden" name="total" value={total} />
                </Action>
              )}
              <h2>{a.history}</h2>
              {history.map((p) => {
                const item = samples.find((c) => c.id === p.sku)!;
                return (
                  <article key={p.sku}>
                    {date(p.created)} · {item.title} · {p.gel} ₾
                    <ol>
                      {item.steps.map((s) => (
                        <li key={s}>{s}</li>
                      ))}
                    </ol>
                    <Link className="underline" href={"/subjects/" + item.subject}>
                      {a.paths} →
                    </Link>
                  </article>
                );
              })}
            </>
          )}
          {student && mentor()}
          {student && <Completions u={u} />}
          {admin && <Reports />}
          {admin && !preview && <Ledger page={Math.max(1, parseInt(String(q.ledger)) || 1)} />}
          {(student || admin) && <Opportunities u={u} />}
          {!student && !!rows("SELECT 1 FROM mentor_requests WHERE user_id=? AND listed=1", u.id).length && (
            <Action name="unlist" label={a.unlist} />
          )}
          <a download className="block underline" href="/api/academy/export">
            {a.exportMine}
          </a>
          {admin && management()}
        </div>
      </PageContainer>
    </>
  );
}
