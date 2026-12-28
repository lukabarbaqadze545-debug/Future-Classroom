import "server-only";
import { z } from "zod";
import { getDb, type DB } from "@/lib/db";
import { newId } from "@/lib/domain/ids";
import { ApiError } from "@/lib/http/errors";
import type { CurrentUser } from "@/lib/auth/session";
import { previewEnabled, openAccessEnabled } from "@/lib/config";
import { SUBJECTS } from "@/lib/domain/catalog";
import { examples, packages } from "./catalog";
export function rows<T>(sql: string, ...args: (string | number)[]): T[] {
  return getDb()
    .prepare(sql)
    .all(...args) as T[];
}
export type Course = {
  id: string;
  title: string;
  description: string;
  owner: string;
  capacity: number;
  level: number;
  format: number;
  time: number;
  goal: number;
  career: number;
  weeks: number;
  used: number;
  published: number;
  subject: (typeof SUBJECTS)[number];
};
export const courseQuery = "SELECT c.*,(SELECT count(*) FROM enrollments e WHERE e.course=c.id) used FROM courses c ";
export function prices(db: DB) {
  const map = new Map([...examples("en"), ...packages].map((p) => [p.id, p.gel]));
  for (const row of db.prepare("SELECT * FROM academy_prices").all() as { sku: string; gel: number }[]) map.set(row.sku, row.gel);
  return map;
}
// Sandbox codes never apply to the external ledger. Prices use whole GEL in this preview.
const coupons = new Map([["STUDY10", 10]]);
export function quote(db: DB, student: string) {
  const cart = db.prepare("SELECT sku FROM basket WHERE student=?").all(student) as { sku: string }[];
  const rates = prices(db);
  const coupon =
    (db.prepare("SELECT code FROM test_coupons WHERE student=?").get(student) as { code: string } | undefined)?.code ?? "";
  const percent = coupons.get(coupon) ?? 0;
  const lines = cart.map(({ sku }) => ({ sku, gel: Math.round((rates.get(sku)! * (100 - percent)) / 100) }));
  return { lines, coupon, total: lines.reduce((sum, c) => sum + c.gel, 0) };
}
const short = z.string().trim().min(1).max(120);
const number = z.coerce.number().int().nonnegative();
const text = z.string().trim().min(3).max(1500);
const profile = z.object({
  first: short.max(40),
  last: short.max(40),
  phone: z.string().regex(/^\+?[0-9 ()-]{7,24}$/),
  specialty: short,
  bio: z.string().trim().max(700),
  listed: z.literal("on").optional(),
});
function allow(condition: unknown): asserts condition {
  if (!condition) throw new ApiError(403, "forbidden");
}
function changed(n: number) {
  if (!n) throw new ApiError(409, "conflict");
}
export function mutate(db: DB, u: CurrentUser | null, data: Record<string, unknown>, preview = previewEnabled()) {
  const id = short.parse(data.id ?? "new"),
    action = short.parse(data.action);
  const now = Date.now();
  const run = (sql: string, ...args: (number | string)[]) => db.prepare(sql).run(...args).changes;
  const has = (sql: string, ...args: (number | string)[]) => db.prepare(sql).get(...args);
  return db
    .transaction(() => {
      let entity = id;
      let target = "/workspace";
      if (action === "inquiry") {
        allow(!openAccessEnabled());
        entity = newId();
        run(
          "INSERT INTO leads(id,contact,interest,source,created) VALUES(?,?,?,'web',?)",
          entity,
          z.email().max(254).parse(data.email),
          short.parse(data.interest),
          now,
        );
        target = "/academy/contact";
      } else {
        allow(u && !u.mustChangePassword);
        const admin = u.role === "admin",
          student = u.role === "student";
        const manages = (course: string) =>
          !student && has("SELECT 1 FROM courses WHERE id=? AND (owner=? OR ?)", course, u.id, +admin);
        switch (action) {
          case "invoice":
          case "payment": {
            allow(admin && !preview);
            const amount = z
              .string()
              .regex(/^[0-9]{1,6}([.,][0-9]{1,2})?$/)
              .parse(data.amount);
            const tetri = Math.round(Number(amount.replace(",", ".")) * 100);
            allow(tetri > 0);
            entity = newId();
            if (action === "invoice") {
              const sid = short.parse(data.student);
              changed(
                run(
                  "INSERT INTO invoices SELECT ?,course,student,?,?,NULL FROM enrollments WHERE course=? AND student=?",
                  entity,
                  tetri,
                  now,
                  id,
                  sid,
                ),
              );
            } else {
              changed(
                run(
                  "INSERT INTO payments SELECT ?,id,?,?,NULL FROM invoices i WHERE id=? AND voided IS NULL AND amount>=?+coalesce((SELECT sum(amount) FROM payments WHERE invoice=i.id AND voided IS NULL),0)",
                  entity,
                  tetri,
                  now,
                  id,
                  tetri,
                ),
              );
            }
            break;
          }
          case "voidInvoice":
          case "voidPayment":
            allow(admin && !preview);
            if (action === "voidPayment") changed(run("UPDATE payments SET voided=? WHERE id=? AND voided IS NULL", now, id));
            else
              changed(
                run(
                  "UPDATE invoices SET voided=? WHERE id=? AND voided IS NULL AND NOT EXISTS(SELECT 1 FROM payments WHERE invoice=? AND voided IS NULL)",
                  now,
                  id,
                  id,
                ),
              );
            break;
          case "complete": {
            allow(admin && !preview);
            const sid = short.parse(data.student);
            changed(
              run(
                "INSERT OR IGNORE INTO completions SELECT ?,c.id,e.student,c.title,? FROM courses c JOIN enrollments e ON c.id=e.course WHERE e.student=? AND c.id=?",
                newId(28),
                now,
                sid,
                id,
              ),
            );
            break;
          }
          case "announce":
            allow(manages(id));
            run("INSERT INTO announcements VALUES(?,?,?,?)", newId(), id, text.parse(data.body), now);
            break;
          case "vacancy":
            allow(admin);
            entity = newId();
            run(
              "INSERT INTO vacancies(id,title,description) VALUES(?,?,?)",
              entity,
              short.parse(data.title),
              text.parse(data.description),
            );
            break;
          case "closeJob":
            allow(admin);
            changed(run("UPDATE vacancies SET active=0 WHERE id=?", id));
            break;
          case "track":
            allow(student);
            changed(
              run("INSERT OR IGNORE INTO applications(student,vacancy) SELECT ?,id FROM vacancies WHERE id=? AND active=1", u.id, id),
            );
            break;
          case "progress":
            allow(student);
            changed(run("UPDATE applications SET state=? WHERE student=? AND vacancy=?", number.max(4).parse(data.state), u.id, id));
            break;
          case "forget":
            allow(student);
            changed(run("DELETE FROM applications WHERE student=? AND vacancy=?", u.id, id));
            break;
          case "erase":
            allow(admin);
            changed(run("DELETE FROM leads WHERE id=?", id));
            break;
          case "withdraw":
            entity = u.id;
            changed(run("DELETE FROM mentor_requests WHERE user_id=? AND state!='approved'", u.id));
            break;
          case "unlist":
            entity = u.id;
            changed(run("UPDATE mentor_requests SET listed=0 WHERE user_id=?", u.id));
            break;
          case "mentor": {
            allow(
              student && !openAccessEnabled() && has("SELECT 1 FROM users WHERE id=? AND supabase_id IS NOT NULL AND email<>''", u.id),
            );
            const p = profile.parse(data);
            changed(
              run(
                "INSERT OR IGNORE INTO mentor_requests(user_id,first,last,phone,specialty,bio,listed) VALUES(?,?,?,?,?,?,?)",
                u.id,
                p.first,
                p.last,
                p.phone,
                p.specialty,
                p.bio,
                +!!p.listed,
              ),
            );
            entity = u.id;
            break;
          }
          case "approve":
          case "decline":
            allow(admin && id !== u.id && !openAccessEnabled());
            changed(
              run(
                "UPDATE mentor_requests SET state=? WHERE user_id=? AND state='pending'",
                action === "approve" ? "approved" : "declined",
                id,
              ),
            );
            if (action === "approve") {
              changed(
                run(
                  "UPDATE users SET role='teacher',password_hash='!',must_change_password=0 WHERE id=? AND role='student' AND supabase_id IS NOT NULL",
                  id,
                ),
              );
              run("DELETE FROM auth_sessions WHERE user_id=?", id);
            }
            break;
          case "revoke":
            allow(admin && id !== u.id);
            run("DELETE FROM auth_sessions WHERE user_id=?", id);
            break;
          case "course": {
            allow(!student);
            const values = [
              short.parse(data.title),
              text.parse(data.description),
              z.enum(SUBJECTS).parse(data.subject),
              number.min(1).max(500).parse(data.capacity),
              number.max(2).parse(data.level ?? 0),
              number.max(1).parse(data.format ?? 0),
              number.max(2).parse(data.time ?? 0),
              number.max(2).parse(data.goal ?? 0),
              number.max(2).parse(data.career ?? 0),
              number
                .min(1)
                .max(104)
                .parse(data.weeks ?? 1),
            ] as const;
            if (id === "new") {
              entity = newId();
              run(
                "INSERT INTO courses(id,owner,title,description,subject,capacity,level,format,time,goal,career,weeks) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)",
                entity,
                u.id,
                ...values,
              );
            } else {
              allow(manages(id));
              changed(
                run(
                  "UPDATE courses SET title=?,description=?,subject=?,capacity=?,level=?,format=?,time=?,goal=?,career=?,weeks=?,published=0 WHERE id=? AND (SELECT count(*) FROM enrollments WHERE course=?)<=?",
                  ...values,
                  id,
                  id,
                  values[3],
                ),
              );
            }
            break;
          }
          case "module": {
            allow(manages(id));
            const lesson = short.parse(data.lesson);
            allow(
              has(
                "SELECT 1 FROM lessons WHERE id=? AND status='published' AND (teacher_id=? OR content_key IS NOT NULL)",
                lesson,
                u.id,
              ),
            );
            changed(
              run("INSERT OR IGNORE INTO course_modules SELECT ?,?,count(*) FROM course_modules WHERE course=?", id, lesson, id),
            );
            run("UPDATE courses SET published=0 WHERE id=?", id);
            break;
          }
          case "publish":
            allow(admin);
            changed(
              run(
                "UPDATE courses SET published=1-published WHERE id=? AND EXISTS(SELECT 1 FROM course_modules WHERE course=?)",
                id,
                id,
              ),
            );
            break;
          case "enroll":
            allow(student);
            changed(
              run(
                "INSERT OR IGNORE INTO enrollments SELECT id,?,? FROM courses WHERE id=? AND published=1 AND capacity>(SELECT count(*) FROM enrollments WHERE course=?)",
                u.id,
                now,
                id,
                id,
              ),
            );
            break;
          case "schedule": {
            allow(manages(id));
            const start = Date.parse(
              z
                .string()
                .regex(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/)
                .parse(data.starts) + "+04:00",
            );
            allow(start > now);
            run("INSERT INTO meetings VALUES(?,?,?,?)", newId(), id, start, short.parse(data.topic));
            break;
          }
          case "present": {
            const sid = short.parse(data.student);
            const meeting = has("SELECT course FROM meetings WHERE id=?", id) as { course: string } | undefined;
            allow(
              meeting && manages(meeting.course) && has("SELECT 1 FROM enrollments WHERE student=? AND course=?", sid, meeting.course),
            );
            if (!run("DELETE FROM attendance WHERE meeting=? AND student=?", id, sid))
              run("INSERT INTO attendance VALUES(?,?)", id, sid);
            break;
          }
          case "lead":
            allow(admin);
            changed(
              run(
                "UPDATE leads SET stage=?,notes=?,followup=?,staff=? WHERE id=?",
                number.max(6).parse(data.stage),
                z.string().max(2000).parse(data.notes),
                z.union([z.literal(""), z.iso.date()]).parse(data.followup),
                u.id,
                id,
              ),
            );
            break;
          case "price":
            allow(admin && preview && prices(db).has(id));
            run("INSERT OR REPLACE INTO academy_prices VALUES(?,?)", id, number.max(100000).parse(data.gel));
            break;
          case "add":
          case "remove":
            allow(preview && student && examples("en").some((c) => c.id === id));
            if (action === "add") {
              allow(!has("SELECT 1 FROM test_access WHERE student=? AND sku=?", u.id, id));
              run("INSERT OR IGNORE INTO basket VALUES(?,?)", u.id, id);
            } else run("DELETE FROM basket WHERE student=? AND sku=?", u.id, id);
            break;
          case "coupon": {
            allow(preview && student);
            const code = z.string().trim().max(30).parse(data.code).toUpperCase();
            if (!code) run("DELETE FROM test_coupons WHERE student=?", u.id);
            else {
              allow(coupons.has(code));
              run("INSERT OR REPLACE INTO test_coupons VALUES(?,?)", u.id, code);
            }
            break;
          }
          case "checkout": {
            allow(preview && student);
            const { lines, total, coupon } = quote(db, u.id);
            changed(+(lines.length > 0 && total === number.parse(data.total)));
            entity = newId();
            run("INSERT INTO test_orders VALUES(?,?,?,?,?)", entity, u.id, total, now, coupon);
            for (const { sku, gel } of lines) run("INSERT INTO test_access VALUES(?,?,?,?)", u.id, sku, entity, gel);
            run("DELETE FROM test_coupons WHERE student=?", u.id);
            run("DELETE FROM basket WHERE student=?", u.id);
            break;
          }
          default:
            throw new ApiError(400, "invalid_input");
        }
      }
      db.prepare("INSERT INTO academy_log(actor,action,entity,created) VALUES(?,?,?,?)").run(u?.id ?? null, action, entity, now);
      return target;
    })
    .immediate();
}
