import { getDictionary } from "@/lib/i18n/server";
import { showAcademy } from "@/lib/config";
export async function generateMetadata() {
  const {
    dict: { academy: a },
  } = await getDictionary();
  return {
    title: "FUTURE CLASSROOM · " + a.academy,
    description: a.lead,
    robots: { index: showAcademy(), follow: showAcademy() },
  };
}
export default async function Home() {
  if (!showAcademy()) {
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
