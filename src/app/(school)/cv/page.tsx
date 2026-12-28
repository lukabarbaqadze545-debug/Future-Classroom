import { requirePageUser } from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n/server";
import { listPortfolio } from "@/lib/services/portfolio";
import { rows } from "@/lib/academy/service";
import { SiteHeader, PageContainer } from "@/components/layout/site-header";
import { Builder } from "./builder";
export default async function CV() {
  const user = await requirePageUser(["student"], "/cv");
  const {
    dict: { academy: a },
  } = await getDictionary();
  const projects = listPortfolio(user.id).map(({ title, description }) => ({ title, description }));
  const courses = rows<{ title: string }>("SELECT title FROM completions WHERE student=?", user.id);
  return (
    <>
      <div className="print:hidden">
        <SiteHeader />
      </div>
      <PageContainer>
        <div className="academy mx-auto max-w-3xl">
          <h1 className="print:hidden">{a.cv}</h1>
          <Builder name={user.displayName} projects={projects} courses={courses} />
        </div>
      </PageContainer>
    </>
  );
}
