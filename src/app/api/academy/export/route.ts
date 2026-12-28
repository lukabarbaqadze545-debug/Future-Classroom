import { handler } from "@/lib/http/api";
import { requireApiUser } from "@/lib/auth/session";
import { rows } from "@/lib/academy/service";
import { registrations, totals } from "@/lib/academy/analytics";
import { previewEnabled } from "@/lib/config";
import { rateLimit } from "@/lib/http/rate-limit";
export const GET = handler(async (req) => {
  const report = req.nextUrl.searchParams.has("summary");
  const u = await requireApiUser(report ? ["admin"] : undefined);
  rateLimit("export:" + u.id, 10, 60000);
  const headers = {
    "Cache-Control": "private, no-store",
    "Content-Disposition": "attachment; filename=" + (previewEnabled() ? "preview-" : "") + "academy." + (report ? "csv" : "json"),
  };
  if (report) {
    const t = totals();
    // Only static labels, numeric totals and machine-generated months can reach a spreadsheet.
    return new Response(
      [
        "metric,value",
        "enrollments," + t.enrolled,
        "open_seats," + t.open,
        "completed," + t.completed,
        ...registrations().map((r) => "registrations_" + r.month + "," + r.n),
      ].join("\r\n"),
      { headers: { ...headers, "Content-Type": "text/csv;charset=utf-8" } },
    );
  }
  const mine = (sql: string) => rows(sql, u.id);
  return Response.json(
    {
      name: u.displayName,
      mentor: mine("SELECT * FROM mentor_requests WHERE user_id=?"),
      courses: mine("SELECT c.title,e.created FROM enrollments e JOIN courses c ON c.id=e.course WHERE e.student=?"),
      attendance: mine("SELECT m.starts,m.topic FROM attendance a JOIN meetings m ON m.id=a.meeting WHERE a.student=?"),
      completions: mine("SELECT title,code,created FROM completions WHERE student=?"),
      applications: mine("SELECT v.title,a.state FROM applications a JOIN vacancies v ON v.id=a.vacancy WHERE student=?"),
      testOrders: mine("SELECT total,created FROM test_orders WHERE student=?"),
    },
    { headers },
  );
});
