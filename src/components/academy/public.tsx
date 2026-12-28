import { catalogReview } from "@/lib/academy/review";
import Link from "next/link";
import Image from "next/image";
import { Menu } from "lucide-react";
import { notFound } from "next/navigation";
import { getDictionary } from "@/lib/i18n/server";
import { getCurrentUser } from "@/lib/auth/session";
import { openAccessEnabled, previewEnabled, selfRegistrationEnabled } from "@/lib/config";
import { Logo } from "@/components/layout/logo";
import { Lang } from "./lang";
import { Action } from "./ui";
import { Verify } from "./verify";
import Catalog from "./catalog";
import { rows, prices } from "@/lib/academy/service";
import { packages } from "@/lib/academy/catalog";
import { getDb } from "@/lib/db";
import { SUBJECT_CATALOG } from "@/lib/content/subjects";
import { AuthHashRedirect } from "@/components/auth/auth-hash-redirect";
import { supabaseConfig } from "@/lib/supabase/config";

export default async function Academy({
  section,
  id,
  q = {},
}: {
  section: string;
  id?: string;
  q?: Record<string, string>;
}) {
  const { dict, locale } = await getDictionary(),
    a = dict.academy;
  const review = catalogReview(),
    preview = review || previewEnabled(),
    user = review ? null : await getCurrentUser();
  const home = section === "home";
  const links = [
    "catalog",
    "method",
    "mentors",
    "career",
    ...(preview ? (["shop", "pricing"] as const) : []),
    "about",
    "faq",
    "contact",
  ] as const;
  const landing = user?.role === "student" ? "/student" : user ? "/teacher" : "/login";
  const navigation = links
    .filter((key) => !review || (key !== "contact" && key !== "mentors"))
    .map((key) => (
      <Link key={key} prefetch={false} href={"/academy/" + key} aria-current={key === section ? "page" : undefined}>
        {a[key]}
      </Link>
    ));
  function content() {
    switch (section) {
      case "home":
        return (
          <>
            <section className="grid items-center gap-9 py-9 md:py-16 lg:grid-cols-2">
              <div>
                <div className="eyebrow">FUTURE CLASSROOM &nbsp; / &nbsp; {a.academy}</div>
                <h1 className="mt-6">{a.headline}</h1>
                <p className="mt-6 max-w-lg text-lg">{a.lead}</p>
                <div className="mt-8 flex flex-wrap gap-6 items-center">
                  <Link prefetch={false} href="/academy/catalog" className="cta">
                    {a.explore}
                  </Link>
                  <Link prefetch={false} href={review ? "/academy/method" : "/today"}>
                    {review ? a.method : a.today}
                  </Link>
                </div>
              </div>
              <Image
                src="/academy/1523580494863-6f3031224c94.jpg"
                width={1100}
                height={733}
                alt=""
                sizes="(max-width:1024px) 94vw, 560px"
                preload
                quality={60}
                className="w-full object-cover rounded-md lg:aspect-[1.18]"
              />
            </section>
            <div className="flex justify-between border-t border-line pt-9 items-center mb-6">
              <h2>{a.paths}</h2>
              <Link prefetch={false} href={review ? "/academy/catalog" : "/subjects"}>
                {review ? a.catalog : dict.nav.subjects}
              </Link>
            </div>
            <div className="tiles">
              {(["computer_science", "english", "entrepreneurship"] as const).map((s, i) => (
                <Link
                  key={s}
                  prefetch={false}
                  href={review ? "/academy/catalog?subject=" + s : "/subjects/" + s}
                  className="block border-t border-line-strong py-5"
                >
                  <div className="eyebrow">0{i + 1}</div>
                  <h3 className="my-3">{dict.subjects[s]}</h3>
                  <p>{SUBJECT_CATALOG.find((e) => e.id === s)!.description[locale]}</p>
                </Link>
              ))}
            </div>
          </>
        );
      case "shop":
      case "catalog":
        return <Catalog id={id} q={q} shop={section === "shop"} />;
      case "pricing": {
        if (!preview) return <p>{a.empty}</p>;
        const rates = review ? new Map(packages.map((p) => [p.id, p.gel])) : prices(getDb());
        return (
          <div className="tiles">
            {packages.map((p) => (
              <article key={p.id}>
                <h2>{p.id}</h2>
                <strong>
                  {rates.get(p.id)} ₾ / {a.monthly}
                </strong>
                <p>{p.features[locale]}</p>
              </article>
            ))}
          </div>
        );
      }
      case "contact":
        return review ? (
          <p>{a.readOnly}</p>
        ) : openAccessEnabled() ? (
          <p>{a.preview}</p>
        ) : (
          <div className="max-w-xl">
            {q.result && <p role="status">{q.result === "saved" ? a.saved : a.error}</p>}
            <Action name="inquiry" label={a.send}>
              <label>
                {dict.auth.email}
                <input required type="email" name="email" maxLength={254} />
              </label>
              <label>
                {a.interest}
                <input required name="interest" maxLength={120} />
              </label>
              <label>
                <input required type="checkbox" /> {a.consent}
              </label>
            </Action>
          </div>
        );
      case "mentors": {
        if (review) return <p>{a.readOnly}</p>;
        const list = rows<{ first: string; last: string; specialty: string; bio: string }>(
          "SELECT first,last,specialty,bio FROM mentor_requests m JOIN users u ON u.id=m.user_id WHERE state='approved' AND listed=1 AND role='teacher' ORDER BY last",
        );
        return (
          <>
            {!list.length && <p>{a.empty}</p>}
            {list.map((m, i) => (
              <article key={i}>
                <h2>
                  {m.first} {m.last}
                </h2>
                {m.specialty}
                <p>{m.bio}</p>
              </article>
            ))}
            <p>{a.verify}</p>
            <Link prefetch={false} className="cta" href="/workspace#mentor">
              {a.apply}
            </Link>
          </>
        );
      }
      case "faq":
        return (
          <>
            <details open>
              <summary>{a.question}</summary>
              <p>{a.answer}</p>
            </details>
            <details>
              <summary>{a.method}</summary>
              <p>{a.methodText}</p>
            </details>
          </>
        );
      case "career":
        return (
          <>
            <p>{a.careerText}</p>
            {!preview && <Verify locale={locale} label={a.verifyCode} invalid={a.invalidCode} error={a.error} />}
            {review ? (
              <Link href="/academy/catalog" className="cta">
                {a.explore}
              </Link>
            ) : (
              <>
                <Link prefetch={false} className="block underline" href="/workspace">
                  {a.jobs}
                </Link>
                <Link prefetch={false} className="cta" href="/career">
                  {a.career}
                </Link>
              </>
            )}
          </>
        );
      case "method":
      case "about":
        return (
          <>
            <p className="text-xl">{section === "method" ? a.methodText : a.aboutText}</p>
            <Link prefetch={false} className="cta" href={review ? "/academy/catalog" : "/subjects"}>
              {a.paths}
            </Link>
          </>
        );
      default:
        notFound();
    }
  }
  return (
    <div className="academy mx-auto max-w-7xl px-5 sm:px-10">
      {!review && supabaseConfig() && <AuthHashRedirect />}
      <header className="relative py-4 md:py-5 border-b border-line">
        <div className="flex items-center justify-between gap-3 flex-wrap max-md:pr-11">
          <Logo label="FUTURE CLASSROOM" href={preview ? "/academy" : "/"} />
          <div className="flex gap-4 items-center text-sm flex-wrap">
            <Lang locale={locale} />
            {review ? null : user ? (
              <Link prefetch={false} href="/workspace">
                {a.workspace}
              </Link>
            ) : selfRegistrationEnabled() && !openAccessEnabled() ? (
              <Link prefetch={false} href="/register">
                {dict.meta.pages.register}
              </Link>
            ) : null}
            {!review && (
              <Link prefetch={false} className="cta" href={preview && !user ? "/" : landing}>
                {user ? dict.nav.dashboard : preview ? dict.nav.home : dict.nav.signIn}
              </Link>
            )}
          </div>
        </div>
        <nav aria-label={dict.nav.mainNavigation} className="mt-5 hidden md:flex gap-x-6 gap-y-3 flex-wrap text-sm">
          {navigation}
        </nav>
        <details className="academy-menu">
          <summary aria-label={dict.nav.mainNavigation}>
            <Menu aria-hidden size={23} />
          </summary>
          <nav aria-label={dict.nav.mainNavigation} className="grid gap-4 text-sm pt-5">
            {navigation}
          </nav>
        </details>
      </header>
      {preview && (
        <p className="py-4 text-sm" role="status">
          {review ? a.readOnly : a.preview}
        </p>
      )}
      <main id="main" className={home ? "" : "py-12 space-y-7 min-h-[55vh]"}>
        {!home && !id && <h1>{a[section as keyof typeof a]}</h1>}
        {content()}
      </main>
      <footer className="flex flex-wrap gap-6 mt-16 py-10 border-t border-line text-sm">
        <strong>FUTURE CLASSROOM</strong>
        {review ? (
          <Link href="/academy/catalog">{a.catalog}</Link>
        ) : (
          <>
            <Link prefetch={false} href="/privacy">
              {dict.meta.pages.privacy}
            </Link>
            <Link prefetch={false} href="/join">
              {dict.nav.join}
            </Link>
            <Link prefetch={false} href="/academy/contact">
              {a.contact}
            </Link>
          </>
        )}
      </footer>
    </div>
  );
}
