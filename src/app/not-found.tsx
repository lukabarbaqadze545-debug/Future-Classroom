import Link from "next/link";
import { getDictionary } from "@/lib/i18n/server";

export default async function NotFound() {
  const { dict } = await getDictionary();
  return <main id="main" className="mx-auto max-w-xl p-10">
    <h1 className="mb-6 text-2xl">{dict.errors.not_found}</h1>
    <Link href="/" className="underline">{dict.nav.home}</Link>
  </main>;
}
