import Form from "next/form";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getDictionary } from "@/lib/i18n/server";
import { Tile } from "./ui";
import { examples, areaOf, areas } from "@/lib/academy/catalog";
import { Search, SlidersHorizontal, ArrowLeft } from "lucide-react";
import { SUBJECTS } from "@/lib/domain/catalog";

export default async function Catalog({ id, q: query, shop }: { id?: string; q: Record<string, string>; shop: boolean }) {
  const { dict, locale } = await getDictionary(),
    a = dict.academy;
  const sample = examples(locale);
  const base = shop ? "/academy/shop" : "/academy/catalog";
  const area = areas.find((key) => query.area === key);
  const filterKeys = ["area", "subject", "level", "career", "goal", "format", "time", "search", "page", "from"];
  const q = Object.fromEntries(
    Object.entries(query).filter(([key, v]) => filterKeys.includes(key) && v.length <= 100 && v !== ""),
  );
  const subjects = SUBJECTS.filter((subject) =>
    sample.some((course) => course.subject === subject && (!shop || course.format === 1)),
  );
  const search = q.search?.trim().normalize().toLocaleLowerCase(locale) ?? "";
  const levels = a.levels.split(";"),
    formats = a.formats.split(";"),
    times = a.times.split(";"),
    goals = a.goals.split(";"),
    fields = a.fields.split(";");
  const params = new URLSearchParams(q);
  params.delete("from");
  const back = (q.from === "shop" ? "/academy/shop" : "/academy/catalog") + (params.size ? "?" + params : "");
  if (shop) params.set("from", "shop");
  if (id) {
    const c = sample.find((item) => item.id === id);
    if (c)
      return (
        <div className="ac-detail">
          <div>
            <Image width={760} height={450} src={c.image} unoptimized alt="" preload className="w-full rounded-xl" />
            <Link prefetch={false} className="ac-text mt-4" href={back}>
              <ArrowLeft size={17} />
              {q.from === "shop" ? a.shop : a.catalog}
            </Link>
          </div>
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
            <Link prefetch={false} className="ac-text ml-6" href={"/subjects/" + c.subject}>
              {a.start} →
            </Link>
          </div>
        </div>
      );
    notFound();
  }
  const criteria = { level: levels, format: formats, time: times, goal: goals, career: fields };
  const keys = (Object.keys(criteria) as (keyof typeof criteria)[]).filter(
    (k) => !(shop && k === "format") && criteria[k].some((_, i) => String(i) === q[k]),
  );
  const matches = (subject: string, title: string) =>
    (!q.subject || q.subject === subject) && title.normalize().toLocaleLowerCase(locale).includes(search);
  const suggested = sample
    .filter(
      (c) =>
        (!area || areaOf(c.id) === area) &&
        matches(c.subject, c.title + " " + dict.subjects[c.subject]) &&
        (!shop || c.format === 1),
    )
    .map((c) => ({ ...c, score: keys.filter((k) => String(c[k]) === q[k]).length }))
    .sort((a, b) => b.score - a.score);
  const pages = Math.ceil(suggested.length / 9);
  const page = Math.max(1, Math.min(pages, Number.parseInt(q.page) || 1));
  const results = [
    ...suggested.map((c, i) => (
      <Tile
        key={c.id}
        title={c.title}
        href={"/academy/catalog/" + c.id + (params.size ? "?" + params : "")}
        photo={c.image}
        eager={i === (page - 1) * 9}
        caption={[
          formats[c.format],
          levels[c.level],
          c.gel + " ₾",
          ...(keys.length ? [a.match + " " + c.score + "/" + keys.length] : []),
        ].join(" · ")}
      />
    )),
  ];
  return (
    <>
      <Form prefetch={false} className="ac-filters" key={JSON.stringify(q)} action={base}>
        <div className="ac-bar-search">
          <label>
            {a.search}
            <input name="search" type="search" maxLength={100} defaultValue={q.search} />
          </label>
          <label>
            {a.area}
            <select name="area" defaultValue={area}>
              <option value="">{a.all}</option>
              {areas.map((key) => (
                <option value={key} key={key}>
                  {a[key]}
                </option>
              ))}
            </select>
          </label>
          <button className="cta">
            <Search size={18} />
            {a.search}
          </button>
        </div>
        <details open={Boolean(keys.length || q.subject)}>
          <summary>
            <SlidersHorizontal size={17} />
            {a.preferences}
          </summary>
          <p>{a.rankHint}</p>
          <div className="ac-fields">
            <label>
              {a.category}
              <select name="subject" defaultValue={q.subject}>
                <option value="">{a.all}</option>
                {subjects.map((s) => (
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
          </div>
          <button type="submit" className="ac-text">
            {a.find} →
          </button>
        </details>
        <div className="ac-between">
          <span aria-live="polite">
            {suggested.length} {a.countLabel}
          </span>
          <Link prefetch={false} href={base}>
            {dict.subjectCatalog.clearFilters}
          </Link>
        </div>
      </Form>
      <div className="tiles">{results.slice((page - 1) * 9, page * 9)}</div>
      {!results.length && <p>{dict.subjectCatalog.noResults}</p>}
      <div className="ac-pages">
        {Array.from({ length: pages > 1 ? pages : 0 }, (_, i) => (
          <Link
            key={i}
            prefetch={false}
            href={base + "?" + new URLSearchParams({ ...q, page: String(i + 1) })}
            aria-current={page === i + 1 ? "page" : undefined}
          >
            {i + 1}
          </Link>
        ))}
      </div>
    </>
  );
}
