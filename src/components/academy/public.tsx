import { Mark } from "@/components/layout/logo";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  Menu,
  Plus,
  FlaskConical,
  BookOpen,
  Code2,
  Brain,
  Microscope,
  BriefcaseBusiness,
  Info,
} from "lucide-react";
import { notFound } from "next/navigation";
import { getDictionary } from "@/lib/i18n/server";
import { Lang } from "./lang";
import { Finder, Popover, Scene } from "./interaction";
import Catalog from "./catalog";
import { areas, areaOf, examples, packages } from "@/lib/academy/catalog";
import { AuthHashRedirect } from "@/components/auth/auth-hash-redirect";
import { supabaseConfig } from "@/lib/supabase/config";
import "./academy.css";

function Brand() {
  return (
    <Link prefetch={false} className="ac-brand" href="/academy" aria-label="FUTURE CLASSROOM">
      <Mark size={42} />
      <span>
        FUTURE
        <br />
        CLASSROOM
      </span>
    </Link>
  );
}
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
    a = dict.academy,
    n = dict.nav;
  const home = section === "home",
    sample = examples(locale);
  const links = [
    ["/academy/catalog", a.catalog],
    ["/labs", n.labs],
    ["/academy/pricing", a.packages],
    ["/academy/career", a.shortCareer],
  ];
  const extra = [
    ["/academy/shop", a.shop],
    ["/academy/method", a.method],
    ["/academy/about", a.about],
    ["/academy/faq", a.faq],
    ["/library", n.library],
    ["/today", a.today],
  ];
  const nav = (items: string[][]) =>
    items.map(([href, text]) => (
      <Link key={href} prefetch={false} href={href} aria-current={href === "/academy/" + section ? "page" : undefined}>
        {text}
      </Link>
    ));
  const classroom = (
    <Link prefetch={false} className="ac-class" href="/classroom-preview">
      {a.classroom}
      <ArrowUpRight size={17} />
    </Link>
  );
  const finder = (
    <Finder
      label={a.choose}
      close={a.close}
      back={a.backStep}
      steps={[
        { title: a.subjectStep, key: "area", options: areas.map((key) => [key, a[key]]) },
        { title: a.skillStep, key: "level", options: a.levels.split(";").map((str, i) => [String(i), str]) },
        {
          title: a.formatStep,
          key: "format",
          options: [...a.formats.split(";").map((str, i) => [String(i), str]), ["", a.either]],
        },
      ]}
    />
  );
  const disciplines = (
    <section className="ac-areas">
      <div className="ac-between">
        <h2>{a.areas}</h2>
        <Link className="ac-text" prefetch={false} href="/academy/catalog">
          {a.browse}
          <ArrowRight size={18} />
        </Link>
      </div>
      <div className="ac-choices">
        {areas.map((key) => (
          <Link prefetch={false} href={"/academy/catalog?area=" + key} key={key} className={"ac-area ac-" + key}>
            <Image alt="" width={192} height={192} src={"/academy/v2/" + key + ".avif"} unoptimized />
            <div>
              <h3>{a[key]}</h3>
              <p>
                {sample.filter((c) => areaOf(c.id) === key).length} {a.countLabel}
              </p>
            </div>
            <ArrowUpRight aria-hidden size={17} />
          </Link>
        ))}
      </div>
    </section>
  );
  const labList = [
    ["/labs/programming", "programming", Code2],
    ["/labs/stem", "stem", FlaskConical],
    ["/labs/research", "research", Microscope],
    ["/labs/critical-thinking", "critical", Brain],
    ["/library", "library", BookOpen],
    ["/career", "career", BriefcaseBusiness],
  ] as const;
  const labs = (
    <section className="ac-split">
      <div>
        <h2>{a.liveLab}</h2>
        <p>{a.labText}</p>
        <Link className="ac-text" prefetch={false} href="/labs">
          {n.labs}
          <ArrowRight size={17} />
        </Link>
      </div>
      <div className="ac-labs">
        {labList.map(([url, key, Icon]) => (
          <a key={url} href={url}>
            <Icon size={21} />
            {dict.labs.hub.rooms[key].name}
            <ArrowUpRight size={15} />
          </a>
        ))}
      </div>
    </section>
  );
  const faq = (
    <div className="ac-faq">
      {[
        [a.question, a.answer],
        [a.method, a.methodText],
        [a.classQ, a.classA],
        [a.sampleQ, a.readOnly],
      ].map(([question, answer]) => (
        <details key={question}>
          <summary>
            {question}
            <Plus size={21} />
          </summary>
          <p>{answer}</p>
        </details>
      ))}
    </div>
  );
  function content() {
    switch (section) {
      case "home":
        return (
          <>
            <section className="ac-hero">
              <div className="ac-copy">
                <div className="ac-kicker">
                  <i />
                  {a.eyebrow}
                </div>
                <h1>
                  {a.headline}
                  <span>{a.nextLine}</span>
                </h1>
                <p>{a.lead}</p>
                <div className="ac-actions">
                  <Link prefetch={false} href="/academy/catalog" className="cta">
                    {a.explore}
                    <ArrowRight size={20} />
                  </Link>
                  {finder}
                </div>
              </div>
              <Scene pause={a.pause} play={a.play}>
                <div className="ac-stage" aria-hidden="true">
                  <div className="ac-dots" />
                  <div className="ac-orbit">
                    <i />
                    <i />
                  </div>
                  <div className="ac-ring" />
                  <div className="ac-cube">
                    {Array.from({ length: 6 }, (_, i) => (
                      <i key={i} />
                    ))}
                  </div>
                  <Image
                    className="ac-books"
                    src="/academy/v2/books.avif"
                    width={826}
                    height={581}
                    alt=""
                    preload
                    unoptimized
                  />
                  <Image
                    className="ac-cap"
                    src="/academy/v2/cap.avif"
                    width={826}
                    height={581}
                    alt=""
                    preload
                    unoptimized
                  />
                  <div className="ac-spark" />
                  <div className="ac-spark ac-small" />
                  <div className="ac-bead" />
                </div>
              </Scene>
            </section>
            {disciplines}
            {labs}
            <section className="ac-split">
              <h2>{a.faq}</h2>
              {faq}
            </section>
          </>
        );
      case "shop":
      case "catalog":
        return <Catalog id={id} q={q} shop={section === "shop"} />;
      case "pricing":
        return (
          <>
            <div className="tiles ac-plans">
              {packages.map((p) => (
                <article key={p.id}>
                  <h2>{p.id}</h2>
                  <div>
                    <strong>{p.gel} ₾</strong> / {a.monthly}
                  </div>
                  <p>{p.features[locale]}</p>
                </article>
              ))}
            </div>
            {disciplines}
          </>
        );
      case "faq":
        return (
          <>
            {faq}
            {finder}
          </>
        );
      case "career":
      case "about":
      case "method":
        return (
          <>
            <div className="ac-story">
              <div>
                <p>{section === "career" ? a.careerText : section === "method" ? a.methodText : a.aboutText}</p>
                <Link className="cta" prefetch={false} href={section === "career" ? "/career" : "/subjects"}>
                  {section === "career" ? a.career : a.paths}
                  <ArrowUpRight size={19} />
                </Link>
              </div>
              <Image
                src={
                  "/academy/" +
                  (section === "career"
                    ? "1552664730-d307ca884978"
                    : section === "about"
                      ? "1523580494863-6f3031224c94"
                      : "1516321318423-f06f85e504b3") +
                  ".jpg"
                }
                alt=""
                width={640}
                height={360}
                sizes="(max-width:760px) 90vw,550px"
              />
            </div>
            {section === "method" ? labs : disciplines}
          </>
        );
      default:
        notFound();
    }
  }
  return (
    <div className="academy">
      {supabaseConfig() && <AuthHashRedirect />}
      <header className="ac-header">
        <div className="ac-wrap ac-bar">
          <Brand />
          <nav className="ac-wide" aria-label={n.mainNavigation}>
            {nav(links)}
            <Popover
              label={a.more}
              icon={
                <>
                  {a.more}
                  <ChevronDown size={15} />
                </>
              }
            >
              {nav(extra)}
            </Popover>
          </nav>
          <div className="ac-controls">
            <Lang locale={locale} />
            {classroom}
            <nav className="ac-narrow" aria-label={n.mainNavigation}>
              <Popover label={n.mainNavigation} icon={<Menu size={23} />}>
                {nav([...links, ...extra])}
              </Popover>
            </nav>
          </div>
        </div>
      </header>
      {!home && <Scene pause={a.pause} play={a.play} />}
      <main id="main" className={"ac-wrap" + (home ? "" : " ac-inner")}>
        {!home && !id && (
          <div className="ac-between">
            <h1>{a[section as keyof typeof a]}</h1>
            {section === "catalog" && finder}
          </div>
        )}
        {["catalog", "shop", "pricing"].includes(section) && (
          <p className="ac-note">
            <Info size={16} />
            {a.readOnly}
          </p>
        )}
        {content()}
      </main>
      <footer className="ac-footer">
        <div className="ac-wrap">
          <Brand />
          {nav([
            ["/academy/about", a.about],
            ["/academy/faq", a.faq],
            ["/privacy", dict.meta.pages.privacy],
            ["/join", n.join],
          ])}
        </div>
      </footer>
    </div>
  );
}
