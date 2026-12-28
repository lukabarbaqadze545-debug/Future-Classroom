import { rows } from "./service";
export function registrations() {
  return rows<{ month: string; n: number }>(
    "SELECT strftime('%Y-%m',created_at/1000,'unixepoch','+4 hours') month,count(*) n FROM users WHERE role='student' GROUP BY month ORDER BY month DESC LIMIT 12",
  );
}
export function totals() {
  return rows<{ enrolled: number; open: number; completed: number }>(`SELECT (SELECT count(*) FROM enrollments) enrolled,
 coalesce(sum(CASE WHEN published THEN capacity-(SELECT count(*) FROM enrollments WHERE course=c.id) ELSE 0 END),0) AS open,
 (SELECT count(*) FROM completions) completed FROM courses c`)[0];
}
