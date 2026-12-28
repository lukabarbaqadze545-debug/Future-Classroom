import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { MIGRATIONS } from "./schema";
import { dataDir } from "./paths";
import { seedDemoSchool } from "./seed";
import { syncBuiltInContent } from "./builtin";
import { upgradeMaterialIndexes } from "./material-index";
import { syncBuiltInBooks } from "./builtin-books";
import { previewEnabled, seedDemoEnabled } from "@/lib/config";

export type DB = Database.Database;

type GlobalWithDb = typeof globalThis & { __fcDb?: DB; __fcDbSeeding?: boolean };
const g = globalThis as GlobalWithDb;

export function databasePath(): string {
  return process.env.DATABASE_PATH || path.join(dataDir(), "future-classroom.db");
}

export function migrate(db: DB): void {
  db.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (id INTEGER PRIMARY KEY, name TEXT NOT NULL, applied_at INTEGER NOT NULL)`);
  const applied = new Set(
    db
      .prepare("SELECT id FROM schema_migrations")
      .all()
      .map((row) => (row as { id: number }).id),
  );
  for (const migration of MIGRATIONS) {
    if (applied.has(migration.id)) continue;
    db.transaction(() => {
      db.exec(migration.sql);
      db.prepare("INSERT INTO schema_migrations (id, name, applied_at) VALUES (?, ?, ?)").run(
        migration.id,
        migration.name,
        Date.now(),
      );
    })();
  }
}

export function openDatabase(file: string): DB {
  if (file !== ":memory:") fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new Database(file);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.pragma("busy_timeout = 5000");
  db.pragma("synchronous = NORMAL");
  migrate(db);
  return db;
}

/**
 * Process-wide database connection. The first call creates the schema and,
 * on an empty database, seeds the demo school (see `seedDemoEnabled`).
 */
export function bindSchool(db: DB, organization: string, preview: boolean) {
  if (!db.prepare("SELECT 1 FROM academy_identity").get()) {
    if (db.prepare("SELECT 1 FROM users WHERE id!='system-content' LIMIT 1").get() && preview)
      throw new Error("Use a new, isolated preview database");
    // No session issued before the initial organization binding may survive an upgrade.
    db.prepare("DELETE FROM auth_sessions").run();
  }
  db.prepare("INSERT OR IGNORE INTO academy_identity VALUES(1,?,?)").run(organization, Number(preview));
  if (!db.prepare("SELECT 1 FROM academy_identity WHERE organization=? AND preview=?").get(organization, Number(preview))) {
    throw new Error("Wrong organization or preview database");
  }
}

export function getDb(): DB {
  if (process.env.VERCEL) throw new Error("Persistent school origin required");
  if (g.__fcDb) return g.__fcDb;
  const file = databasePath();
  const db = openDatabase(file);
  try {
    bindSchool(db, process.env.ACADEMY_ID || "default", previewEnabled());
  } catch (error) {
    db.close();
    throw error;
  }
  // Lets `npm run restore` see that a server is using this database.
  try {
    fs.writeFileSync(`${file}.pid`, String(process.pid));
  } catch {
    // Read-only data folder: restore then relies on its own lock check.
  }
  if (seedDemoEnabled() && !g.__fcDbSeeding) {
    const users = db.prepare("SELECT COUNT(*) AS n FROM users").get() as { n: number };
    if (users.n === 0) {
      g.__fcDbSeeding = true;
      try {
        seedDemoSchool(db);
      } finally {
        g.__fcDbSeeding = false;
      }
    }
  }
  // New built-in lessons reach existing schools too.
  syncBuiltInContent(db);
  syncBuiltInBooks(db);
  // Materials indexed by an older version are brought up to date, once.
  upgradeMaterialIndexes(db);
  g.__fcDb = db;
  return db;
}

/** Test helper: replaces the process-wide connection. */
export function setDbForTests(db: DB | undefined): void {
  g.__fcDb = db;
}

export function now(): number {
  return Date.now();
}

export function parseJson<T>(value: string, fallback: T): T {
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}
