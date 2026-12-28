import { catalogReview } from "@/lib/academy/review";
import { previewEnabled } from "@/lib/config";
import { getDictionary } from "@/lib/i18n/server";
export async function generateMetadata() {
  const {
    dict: { academy: a },
  } = await getDictionary();
  return {
    title: "FUTURE CLASSROOM · " + a.academy,
    description: a.lead,
    robots: { index: !previewEnabled() && !catalogReview(), follow: !previewEnabled() && !catalogReview() },
  };
}
export default async function Home() {
  if (previewEnabled()) {
    const { default: School } = await import("./(school)/layout");
    const { default: Welcome } = await import("./(school)/welcome");
    return (
      <School>
        <Welcome />
      </School>
    );
  }
  const { default: Academy } = await import("@/components/academy/public");
  return <Academy section="home" />;
}
