import { getDictionary } from "@/lib/i18n/server";
import Academy from "@/components/academy/public";
import { notFound } from "next/navigation";
import { examples } from "@/lib/academy/catalog";

type Props = PageProps<"/academy/[[...path]]">;
const sections = ["home", "catalog", "about", "method", "faq", "career", "shop", "pricing"] as const;
export async function generateMetadata({ params }: Props) {
  const {
    dict: { academy: a },
    locale,
  } = await getDictionary();
  const [section = "home", id] = (await params).path ?? [];
  const title = id ? examples(locale).find((c) => c.id === id)?.title : a[section as keyof typeof a];
  return {
    title: typeof title === "string" ? title : a.academy,
    description: a.lead,
    robots: { index: false, follow: false },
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
