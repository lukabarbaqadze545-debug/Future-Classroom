import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { bindSchool, openDatabase, type DB } from "@/lib/db";
import { mutate } from "@/lib/academy/service";
import type { CurrentUser } from "@/lib/auth/session";
let db: DB;
function actor(id: string, role: CurrentUser["role"]): CurrentUser {
  return { id, role, username: id, displayName: id };
}
const a = actor("admin", "admin"),
  t = actor("mentor", "teacher"),
  s = actor("student", "student"),
  b = actor("other", "student");
beforeEach(() => {
  vi.stubEnv("OPEN_ACCESS", "false");
  db = openDatabase(":memory:");
  for (const u of [a, t, s, b])
    db.prepare("INSERT INTO users(id,role,username,display_name,password_hash,created_at) VALUES(?,?,?,?,'!',1)").run(
      u.id,
      u.role,
      u.id,
      u.id,
    );
});
afterEach(() => {
  db.close();
  vi.unstubAllEnvs();
});
it("rejects a different school and preview mode on an existing database", () => {
  bindSchool(db, "school", false);
  expect(() => bindSchool(db, "other", false)).toThrow();
  expect(() => bindSchool(db, "school", true)).toThrow();
});
it("rolls back additive tables while retaining original accounts", () => {
  db.exec(readFileSync("scripts/rollback-academy.sql", "utf8"));
  expect(db.prepare("SELECT count(*) n FROM users").get()).toEqual({ n: 4 });
});
it("requires a linked identity and admin review, then invalidates sessions", () => {
  const request = { action: "mentor", first: "A", last: "B", phone: "+995123456789", bio: "", specialty: "Design" };
  expect(() => mutate(db, s, request)).toThrow();
  db.exec(
    "UPDATE users SET supabase_id='abc',email='test@example.org' WHERE id='student'; INSERT INTO auth_sessions VALUES('token','student',500,1)",
  );
  mutate(db, s, request);
  const approval = { action: "approve", id: s.id };
  for (const u of [s, b, t, null]) expect(() => mutate(db, u, approval)).toThrow();
  mutate(db, a, approval);
  expect(db.prepare("SELECT role FROM users WHERE id='student'").get()).toEqual({ role: "teacher" });
  expect(db.prepare("SELECT * FROM auth_sessions").get()).toBeUndefined();
});
it("checks teacher ownership, approval, capacity, activity and attendance", () => {
  const create = { action: "course", title: "Language", description: "Language basics", subject: "english", capacity: 1 };
  expect(() => mutate(db, s, create)).toThrow();
  mutate(db, t, create);
  const { id } = db.prepare("SELECT id FROM courses").get() as { id: string };
  db.exec(
    "INSERT INTO lessons(id,teacher_id,title,subject,grade,topic,duration_min,difficulty,language,status,origin,content,created_at,updated_at) VALUES('l','mentor','Test','english',8,'Test',45,'standard','en','published','manual','{}',1,1)",
  );
  const enrollment = { action: "enroll", id };
  expect(() => mutate(db, s, enrollment)).toThrow();
  expect(() => mutate(db, actor("else", "teacher"), { ...create, id })).toThrow();
  mutate(db, t, { action: "module", id, lesson: "l" });
  expect(() => mutate(db, t, { action: "publish", id })).toThrow();
  mutate(db, a, { action: "publish", id });
  mutate(db, s, enrollment);
  expect(() => mutate(db, b, enrollment)).toThrow();
  mutate(db, t, { action: "schedule", starts: "2099-01-01T11:00", topic: "Intro", id });
  const meeting = db.prepare("SELECT id FROM meetings").get() as { id: string };
  expect(() => mutate(db, t, { action: "present", ...meeting, student: b.id })).toThrow();
  mutate(db, t, { action: "present", ...meeting, student: s.id });
  expect(db.prepare("SELECT student FROM attendance").get()).toEqual({ student: s.id });
});
it("rechecks prices, isolates test entitlements and rejects repeat checkout", () => {
  mutate(db, s, { action: "add", id: "web" });
  const order = { action: "checkout", total: 340 };
  expect(() => mutate(db, s, order, false)).toThrow();
  expect(() => mutate(db, b, order)).toThrow();
  mutate(db, a, { action: "price", id: "web", gel: 185 });
  expect(() => mutate(db, s, order)).toThrow();
  mutate(db, s, { ...order, total: 185 });
  expect(() => mutate(db, s, { ...order, total: 185 })).toThrow();
  expect(db.prepare("SELECT student,total FROM test_orders").all()).toEqual([{ student: s.id, total: 185 }]);
});
it("restricts pipeline updates and records the actor", () => {
  mutate(db, null, { action: "inquiry", email: "test@example.org", interest: "AI" });
  const lead = db.prepare("SELECT id FROM leads").get() as { id: string };
  const update = { ...lead, action: "lead", notes: "Call", stage: 3, followup: "2030-01-01" };
  expect(() => mutate(db, t, update)).toThrow();
  mutate(db, a, update);
  expect(db.prepare("SELECT staff,stage FROM leads").get()).toEqual({ staff: a.id, stage: 3 });
});
it("keeps job tracking private and limits publication to administrators", () => {
  const request = { action: "vacancy", title: "Internship", description: "Portfolio review" };
  expect(() => mutate(db, t, request)).toThrow();
  mutate(db, a, request);
  const job = db.prepare("SELECT id FROM vacancies").get() as { id: string };
  mutate(db, s, { action: "track", ...job });
  expect(() => mutate(db, b, { action: "progress", state: 2, ...job })).toThrow();
  mutate(db, s, { action: "progress", state: 2, ...job });
  mutate(db, a, { action: "closeJob", ...job });
  expect(() => mutate(db, b, { action: "track", ...job })).toThrow();
  expect(db.prepare("SELECT student,state FROM applications").all()).toEqual([{ student: s.id, state: 2 }]);
});
it("accepts only admin-confirmed, non-preview completion records for enrolled learners", () => {
  mutate(db, t, { action: "course", title: "Workshop", description: "Practice", subject: "research", capacity: 3 });
  const { id } = db.prepare("SELECT id FROM courses").get() as { id: string };
  const mark = { action: "complete", id, student: s.id };
  expect(() => mutate(db, a, mark, false)).toThrow();
  db.prepare("INSERT INTO enrollments VALUES(?,?,?)").run(id, s.id, 1);
  expect(() => mutate(db, a, mark, true)).toThrow();
  expect(() => mutate(db, t, mark, false)).toThrow();
  mutate(db, a, mark, false);
  expect(db.prepare("SELECT length(code) n,title FROM completions").get()).toEqual({ n: 28, title: "Workshop" });
});
