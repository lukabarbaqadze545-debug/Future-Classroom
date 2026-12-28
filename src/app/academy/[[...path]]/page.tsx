import { catalogReview } from "@/lib/academy/review";
import { getDictionary } from "@/lib/i18n/server";
import { previewEnabled } from "@/lib/config";
import Academy from "@/components/academy/public";
import { notFound } from "next/navigation";
import { examples } from "@/lib/academy/catalog";
import { rows } from "@/lib/academy/service";

type Props = PageProps<"/academy/[[...path]]">;
const sections = ["home", "catalog", "about", "method", "mentors", "faq", "career", "contact", "shop", "pricing"] as const;
export async function generateMetadata({ params }: Props) {
  const {
    dict: { academy: a },
    locale,
  } = await getDictionary();
  const [section = "home", id] = (await params).path ?? [];
  const title = id
    ? ((previewEnabled() || catalogReview() ? examples(locale).find((c) => c.id === id)?.title : null) ??
      (!catalogReview() && rows<{ title: string }>("SELECT title FROM courses WHERE id=? AND published=1", id)[0]?.title))
    : a[section as keyof typeof a];
  return {
    title: typeof title === "string" ? title : a.academy,
    description: a.lead,
    robots: { index: !previewEnabled() && !catalogReview(), follow: !previewEnabled() && !catalogReview() },
  };
}
export default async function Page({ params, searchParams }: Props) {
  const [section = "home", id, ...rest] = (await params).path ?? [];
  if (!sections.some((s) => s === section) || rest.length || (id && section !== "catalog")) notFound();
  const query = Object.fromEntries(Object.entries(await searchParams).filter(([, v]) => typeof v === "string")) as Record<
    string,
    string
  >;
  return <Academy section={section} id={id} q={query} />;
}
