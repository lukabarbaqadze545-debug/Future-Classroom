import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getDictionary } from "@/lib/i18n/server";
import { Tile } from "./ui";
import { examples, images } from "@/lib/academy/catalog";
import { SUBJECTS } from "@/lib/domain/catalog";

export default async function Catalog({ id, q, shop }: { id?: string; q: Record<string, string>; shop: boolean }) {
  const { dict, locale } = await getDictionary(),
    a = dict.academy;
  const sample = examples(locale);
  const levels = a.levels.split(";"),
    formats = a.formats.split(";"),
    times = a.times.split(";"),
    goals = a.goals.split(";"),
    fields = a.fields.split(";");
  if (id) {
    const c = sample.find((item) => item.id === id);
    if (c)
      return (
        <div className="grid gap-8 md:grid-cols-2">
          <Image width={640} height={420} src={images[c.image]} alt="" className="rounded-md" />
          <div className="space-y-5">
            <h1>{c.title}</h1>
            <p>
              {levels[c.level]} · {c.weeks} {a.weeks} · {formats[c.format]} · {times[c.time]}
            </p>
            <p>
              {a.goal} · {goals[c.goal]}
            </p>
            <h2>{a.program}</h2>
            <ol>
              {c.steps.map((s, i) => (
                <li key={s}>
                  {i + 1}. {s}
                </li>
              ))}
            </ol>
            <p>
              {a.prereq} · {c.level ? levels[c.level - 1] : a.none}
            </p>
            <p>{a.mentorTbd}</p>
            <strong>{c.gel} ₾</strong>
            <Link className="block underline" href="/academy/catalog">
              {a.catalog}
            </Link>
          </div>
        </div>
      );
    notFound();
  }
  const criteria = { level: levels, format: formats, time: times, goal: goals, career: fields };
  const keys = (Object.keys(criteria) as (keyof typeof criteria)[]).filter((k) => q[k]);
  const matches = (subject: string, title: string) =>
    (!q.subject || q.subject === subject) && title.toLowerCase().includes((q.search ?? "").toLowerCase());
  const suggested = sample
    .filter((c) => matches(c.subject, c.title) && (!shop || c.format === 1))
    .map((c) => ({ ...c, score: keys.filter((k) => String(c[k]) === q[k]).length }))
    .sort((a, b) => b.score - a.score);
  const results = [
    ...suggested.map((c) => (
      <Tile
        key={c.id}
        title={c.title}
        href={"/academy/catalog/" + c.id}
        photo={c.image}
        caption={[
          formats[c.format],
          levels[c.level],
          c.gel + " ₾",
          ...(keys.length ? [a.match + " " + c.score + "/" + keys.length] : []),
        ].join(" · ")}
      />
    )),
  ];
  const page = Math.max(1, Math.min(Math.ceil(results.length / 9), Number.parseInt(q.page) || 1));
  return (
    <>
      <form className="flex gap-3 flex-wrap items-end">
        <label>
          {a.search}
          <input name="search" defaultValue={q.search} />
        </label>
        <label>
          {a.category}
          <select name="subject" defaultValue={q.subject}>
            <option value="">{a.all}</option>
            {SUBJECTS.map((s) => (
              <option value={s} key={s}>
                {dict.subjects[s]}
              </option>
            ))}
          </select>
        </label>
        {Object.entries(criteria).map(([key, options]) =>
          shop && key === "format" ? null : (
            <label key={key}>
              {key === "career" ? a.field : a[key as keyof typeof criteria]}
              <select name={key} defaultValue={q[key]}>
                <option value="">{a.all}</option>
                {options.map((v, i) => (
                  <option key={v} value={i}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
          ),
        )}
        <button className="cta">{a.find}</button>
        <Link href={shop ? "/academy/shop" : "/academy/catalog"}>{dict.subjectCatalog.clearFilters}</Link>
      </form>
      <div className="tiles">{results.slice((page - 1) * 9, page * 9)}</div>
      {!results.length && <p>{dict.subjectCatalog.noResults}</p>}
      <div className="flex gap-5">
        {Array.from({ length: Math.ceil(results.length / 9) }, (_, i) => (
          <Link
            key={i}
            href={"?" + new URLSearchParams({ ...q, page: String(i + 1) })}
            aria-current={page === i + 1 ? "page" : undefined}
          >
            {i + 1}
          </Link>
        ))}
      </div>
    </>
  );
}
