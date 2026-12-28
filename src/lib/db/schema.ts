/**
 * Database schema, applied as ordered migrations. Add new migrations to the
 * end of the list; never edit one that has shipped.
 *
 * Design notes
 * - Lesson and quiz content is stored as validated JSON documents: teachers
 *   edit them as a whole and they are always read as a whole.
 * - A classroom session snapshots each activity when it is created, so
 *   editing a lesson later never rewrites the history of a past session.
 * - Students are identified by a display name only. Guests who join with a
 *   code have no account; their answers are tied to the session.
 * - `material_chunks` + FTS5 is the retrieval layer for school materials. The
 *   `embedding` column is reserved for a future semantic-search index.
 */
export const MIGRATIONS: { id: number; name: string; sql: string }[] = [
  {
    id: 1,
    name: "initial",
    sql: `
CREATE TABLE users (
  id            TEXT PRIMARY KEY,
  role          TEXT NOT NULL CHECK (role IN ('student','teacher','admin')),
  username      TEXT NOT NULL UNIQUE COLLATE NOCASE,
  display_name  TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at    INTEGER NOT NULL
);

CREATE TABLE auth_sessions (
  token_hash  TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at  INTEGER NOT NULL,
  created_at  INTEGER NOT NULL
);
CREATE INDEX auth_sessions_user ON auth_sessions(user_id);

CREATE TABLE lessons (
  id           TEXT PRIMARY KEY,
  teacher_id   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title        TEXT NOT NULL,
  subject      TEXT NOT NULL,
  grade        INTEGER NOT NULL,
  topic        TEXT NOT NULL,
  duration_min INTEGER NOT NULL,
  objective    TEXT NOT NULL DEFAULT '',
  difficulty   TEXT NOT NULL,
  language     TEXT NOT NULL,
  status       TEXT NOT NULL CHECK (status IN ('draft','published')),
  origin       TEXT NOT NULL CHECK (origin IN ('ai','template','manual')),
  ai_model     TEXT,
  content      TEXT NOT NULL,
  created_at   INTEGER NOT NULL,
  updated_at   INTEGER NOT NULL
);
CREATE INDEX lessons_teacher ON lessons(teacher_id, updated_at DESC);
CREATE INDEX lessons_published ON lessons(status, subject);

CREATE TABLE quizzes (
  id            TEXT PRIMARY KEY,
  teacher_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_id     TEXT REFERENCES lessons(id) ON DELETE SET NULL,
  title         TEXT NOT NULL,
  subject       TEXT NOT NULL,
  grade         INTEGER NOT NULL,
  topic         TEXT NOT NULL DEFAULT '',
  status        TEXT NOT NULL CHECK (status IN ('draft','published')),
  origin        TEXT NOT NULL CHECK (origin IN ('ai','template','manual')),
  feedback_mode TEXT NOT NULL CHECK (feedback_mode IN ('full','score_only')),
  questions     TEXT NOT NULL,
  created_at    INTEGER NOT NULL,
  updated_at    INTEGER NOT NULL
);
CREATE INDEX quizzes_teacher ON quizzes(teacher_id, updated_at DESC);

CREATE TABLE quiz_attempts (
  id           TEXT PRIMARY KEY,
  quiz_id      TEXT NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  student_id   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  answers      TEXT NOT NULL,
  results      TEXT NOT NULL,
  score        INTEGER NOT NULL,
  max_score    INTEGER NOT NULL,
  submitted_at INTEGER NOT NULL
);
CREATE INDEX quiz_attempts_quiz ON quiz_attempts(quiz_id);
CREATE INDEX quiz_attempts_student ON quiz_attempts(student_id, submitted_at DESC);

CREATE TABLE classroom_sessions (
  id                  TEXT PRIMARY KEY,
  teacher_id          TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_id           TEXT REFERENCES lessons(id) ON DELETE SET NULL,
  join_code           TEXT NOT NULL,
  title               TEXT NOT NULL,
  subject             TEXT NOT NULL,
  grade               INTEGER NOT NULL,
  class_label         TEXT NOT NULL DEFAULT '',
  status              TEXT NOT NULL CHECK (status IN ('lobby','live','ended')),
  paused              INTEGER NOT NULL DEFAULT 0,
  current_activity_id TEXT,
  version             INTEGER NOT NULL DEFAULT 1,
  created_at          INTEGER NOT NULL,
  started_at          INTEGER,
  ended_at            INTEGER
);
CREATE INDEX sessions_teacher ON classroom_sessions(teacher_id, created_at DESC);
CREATE UNIQUE INDEX sessions_active_code ON classroom_sessions(join_code) WHERE status != 'ended';

CREATE TABLE session_activities (
  id            TEXT PRIMARY KEY,
  session_id    TEXT NOT NULL REFERENCES classroom_sessions(id) ON DELETE CASCADE,
  position      INTEGER NOT NULL,
  data          TEXT NOT NULL,
  state         TEXT NOT NULL CHECK (state IN ('pending','open','closed')),
  revealed      INTEGER NOT NULL DEFAULT 0,
  launched_at   INTEGER,
  closed_at     INTEGER,
  timer_ends_at INTEGER
);
CREATE INDEX session_activities_session ON session_activities(session_id, position);

CREATE TABLE session_participants (
  id           TEXT PRIMARY KEY,
  session_id   TEXT NOT NULL REFERENCES classroom_sessions(id) ON DELETE CASCADE,
  user_id      TEXT REFERENCES users(id) ON DELETE SET NULL,
  display_name TEXT NOT NULL,
  token_hash   TEXT NOT NULL UNIQUE,
  joined_at    INTEGER NOT NULL,
  last_seen_at INTEGER NOT NULL
);
CREATE INDEX participants_session ON session_participants(session_id);

CREATE TABLE activity_progress (
  session_activity_id TEXT NOT NULL REFERENCES session_activities(id) ON DELETE CASCADE,
  participant_id      TEXT NOT NULL REFERENCES session_participants(id) ON DELETE CASCADE,
  hints_used          INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (session_activity_id, participant_id)
);

CREATE TABLE responses (
  id                  TEXT PRIMARY KEY,
  session_activity_id TEXT NOT NULL REFERENCES session_activities(id) ON DELETE CASCADE,
  participant_id      TEXT NOT NULL REFERENCES session_participants(id) ON DELETE CASCADE,
  answer              TEXT NOT NULL,
  is_correct          INTEGER,
  attempts            INTEGER NOT NULL DEFAULT 1,
  hints_used          INTEGER NOT NULL DEFAULT 0,
  submitted_at        INTEGER NOT NULL,
  UNIQUE (session_activity_id, participant_id)
);

CREATE TABLE materials (
  id           TEXT PRIMARY KEY,
  owner_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title        TEXT NOT NULL,
  subject      TEXT NOT NULL,
  grade        INTEGER,
  author       TEXT NOT NULL DEFAULT '',
  tags         TEXT NOT NULL DEFAULT '[]',
  visibility   TEXT NOT NULL CHECK (visibility IN ('private','teachers','students')),
  file_name    TEXT NOT NULL,
  stored_name  TEXT NOT NULL,
  mime_type    TEXT NOT NULL,
  size_bytes   INTEGER NOT NULL,
  text_status  TEXT NOT NULL CHECK (text_status IN ('indexed','no_text','failed')),
  page_count   INTEGER,
  created_at   INTEGER NOT NULL
);
CREATE INDEX materials_owner ON materials(owner_id, created_at DESC);

CREATE TABLE material_chunks (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  material_id TEXT NOT NULL REFERENCES materials(id) ON DELETE CASCADE,
  position    INTEGER NOT NULL,
  page        INTEGER,
  content     TEXT NOT NULL,
  embedding   BLOB
);
CREATE INDEX material_chunks_material ON material_chunks(material_id, position);

CREATE VIRTUAL TABLE material_chunks_fts USING fts5(
  content,
  content='material_chunks',
  content_rowid='id',
  tokenize='unicode61 remove_diacritics 2'
);
CREATE TRIGGER material_chunks_ai AFTER INSERT ON material_chunks BEGIN
  INSERT INTO material_chunks_fts(rowid, content) VALUES (new.id, new.content);
END;
CREATE TRIGGER material_chunks_ad AFTER DELETE ON material_chunks BEGIN
  INSERT INTO material_chunks_fts(material_chunks_fts, rowid, content) VALUES ('delete', old.id, old.content);
END;

CREATE TABLE lesson_materials (
  lesson_id   TEXT NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  material_id TEXT NOT NULL REFERENCES materials(id) ON DELETE CASCADE,
  PRIMARY KEY (lesson_id, material_id)
);

-- AI-generated hints are cached per activity and level so a whole class
-- asking at once costs one model call and every student sees the same hint.
CREATE TABLE hint_cache (
  cache_key  TEXT PRIMARY KEY,
  text       TEXT NOT NULL,
  model      TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE learning_events (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind       TEXT NOT NULL CHECK (kind IN ('practice','session','quiz','lesson_view')),
  subject    TEXT NOT NULL,
  topic      TEXT NOT NULL,
  lesson_id  TEXT,
  ref_id     TEXT,
  correct    INTEGER,
  detail     TEXT NOT NULL DEFAULT '{}',
  created_at INTEGER NOT NULL
);
CREATE INDEX learning_events_user ON learning_events(user_id, created_at DESC);
`,
  },
  {
    id: 2,
    name: "laboratories",
    sql: `
-- Classes: a teacher's group of student accounts (e.g. "11A").
CREATE TABLE classes (
  id         TEXT PRIMARY KEY,
  teacher_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE TABLE class_members (
  class_id   TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (class_id, student_id)
);
CREATE INDEX class_members_student ON class_members(student_id);

-- Assignments point at an item in any laboratory (kind + ref_id) or are a
-- custom task. Recipients are expanded when the assignment is created.
CREATE TABLE assignments (
  id           TEXT PRIMARY KEY,
  teacher_id   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind         TEXT NOT NULL,
  ref_id       TEXT,
  title        TEXT NOT NULL,
  instructions TEXT NOT NULL DEFAULT '',
  due_at       INTEGER,
  class_id     TEXT REFERENCES classes(id) ON DELETE SET NULL,
  archived     INTEGER NOT NULL DEFAULT 0,
  created_at   INTEGER NOT NULL
);
CREATE INDEX assignments_teacher ON assignments(teacher_id, created_at DESC);
CREATE TABLE assignment_recipients (
  assignment_id TEXT NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
  student_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status        TEXT NOT NULL CHECK (status IN ('assigned','in_progress','submitted','completed','reviewed','revision')),
  work_ref      TEXT,
  score         INTEGER,
  max_score     INTEGER,
  response      TEXT NOT NULL DEFAULT '{}',
  submitted_at  INTEGER,
  feedback      TEXT NOT NULL DEFAULT '',
  feedback_by   TEXT REFERENCES users(id) ON DELETE SET NULL,
  feedback_at   INTEGER,
  updated_at    INTEGER NOT NULL,
  PRIMARY KEY (assignment_id, student_id)
);
CREATE INDEX assignment_recipients_student ON assignment_recipients(student_id, status);

CREATE TABLE bookmarks (
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind       TEXT NOT NULL,
  ref_id     TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, kind, ref_id)
);

-- Teacher feedback on any piece of student work (research, projects, …).
CREATE TABLE feedback (
  id          TEXT PRIMARY KEY,
  target_kind TEXT NOT NULL,
  target_id   TEXT NOT NULL,
  author_id   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body        TEXT NOT NULL,
  created_at  INTEGER NOT NULL
);
CREATE INDEX feedback_target ON feedback(target_kind, target_id, created_at);

-- Files students attach to projects and portfolio items.
CREATE TABLE attachments (
  id          TEXT PRIMARY KEY,
  owner_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_kind TEXT NOT NULL,
  target_id   TEXT NOT NULL,
  file_name   TEXT NOT NULL,
  stored_name TEXT NOT NULL,
  mime_type   TEXT NOT NULL,
  size_bytes  INTEGER NOT NULL,
  created_at  INTEGER NOT NULL
);
CREATE INDEX attachments_target ON attachments(target_kind, target_id);

-- Programming laboratory. Built-in problems live in code; teachers can add
-- their own (same JSON shape). Submissions record how they were checked.
CREATE TABLE programming_problems (
  id         TEXT PRIMARY KEY,
  teacher_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  data       TEXT NOT NULL,
  published  INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE TABLE programming_submissions (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  problem_id TEXT NOT NULL,
  language   TEXT NOT NULL,
  code       TEXT NOT NULL DEFAULT '',
  answer     TEXT NOT NULL DEFAULT '',
  verdict    TEXT NOT NULL,
  passed     INTEGER NOT NULL DEFAULT 0,
  total      INTEGER NOT NULL DEFAULT 0,
  checker    TEXT NOT NULL,
  details    TEXT NOT NULL DEFAULT '[]',
  created_at INTEGER NOT NULL
);
CREATE INDEX programming_submissions_user ON programming_submissions(user_id, problem_id, created_at DESC);

-- STEM laboratory: a student's record for an experiment / simulation /
-- electronics or robotics challenge, and engineering projects.
CREATE TABLE stem_records (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  item_kind  TEXT NOT NULL,
  item_id    TEXT NOT NULL,
  data       TEXT NOT NULL DEFAULT '{}',
  status     TEXT NOT NULL CHECK (status IN ('draft','submitted')),
  score      INTEGER,
  max_score  INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE (user_id, item_kind, item_id)
);
CREATE TABLE stem_projects (
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  template_id TEXT,
  kind        TEXT NOT NULL,
  title       TEXT NOT NULL,
  data        TEXT NOT NULL DEFAULT '{}',
  status      TEXT NOT NULL CHECK (status IN ('draft','submitted')),
  created_at  INTEGER NOT NULL,
  updated_at  INTEGER NOT NULL
);
CREATE INDEX stem_projects_user ON stem_projects(user_id, updated_at DESC);

-- Research laboratory.
CREATE TABLE research_projects (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title      TEXT NOT NULL,
  subject    TEXT NOT NULL,
  data       TEXT NOT NULL DEFAULT '{}',
  status     TEXT NOT NULL CHECK (status IN ('draft','submitted')),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX research_projects_user ON research_projects(user_id, updated_at DESC);
CREATE TABLE research_sources (
  id         TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES research_projects(id) ON DELETE CASCADE,
  data       TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE TABLE research_notes (
  id         TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES research_projects(id) ON DELETE CASCADE,
  source_id  TEXT REFERENCES research_sources(id) ON DELETE SET NULL,
  kind       TEXT NOT NULL CHECK (kind IN ('note','quote','evidence')),
  content    TEXT NOT NULL,
  page       TEXT NOT NULL DEFAULT '',
  stance     TEXT,
  created_at INTEGER NOT NULL
);
CREATE TABLE research_datasets (
  id         TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES research_projects(id) ON DELETE CASCADE,
  data       TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

-- Critical thinking laboratory attempts (scored deterministically).
CREATE TABLE ct_attempts (
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  exercise_id TEXT NOT NULL,
  kind        TEXT NOT NULL,
  answers     TEXT NOT NULL,
  result      TEXT NOT NULL,
  score       INTEGER NOT NULL,
  max_score   INTEGER NOT NULL,
  created_at  INTEGER NOT NULL
);
CREATE INDEX ct_attempts_user ON ct_attempts(user_id, created_at DESC);

-- School library: catalogue, physical copies (each with its own QR code),
-- reading progress and links to lessons.
CREATE TABLE library_resources (
  id           TEXT PRIMARY KEY,
  data         TEXT NOT NULL,
  material_id  TEXT REFERENCES materials(id) ON DELETE SET NULL,
  created_by   TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at   INTEGER NOT NULL,
  updated_at   INTEGER NOT NULL
);
CREATE TABLE library_copies (
  id          TEXT PRIMARY KEY,
  resource_id TEXT NOT NULL REFERENCES library_resources(id) ON DELETE CASCADE,
  code        TEXT NOT NULL UNIQUE,
  shelf       TEXT NOT NULL DEFAULT '',
  status      TEXT NOT NULL CHECK (status IN ('available','on_loan','reference','missing')),
  borrower_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  due_at      INTEGER,
  updated_at  INTEGER NOT NULL
);
CREATE INDEX library_copies_resource ON library_copies(resource_id);
CREATE TABLE reading_progress (
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  resource_id TEXT NOT NULL REFERENCES library_resources(id) ON DELETE CASCADE,
  status      TEXT NOT NULL CHECK (status IN ('want','reading','finished')),
  percent     INTEGER NOT NULL DEFAULT 0,
  note        TEXT NOT NULL DEFAULT '',
  updated_at  INTEGER NOT NULL,
  PRIMARY KEY (user_id, resource_id)
);
CREATE TABLE lesson_resources (
  lesson_id   TEXT NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  resource_id TEXT NOT NULL REFERENCES library_resources(id) ON DELETE CASCADE,
  PRIMARY KEY (lesson_id, resource_id)
);

-- Career & university laboratory.
CREATE TABLE university_cards (
  id         TEXT PRIMARY KEY,
  owner_id   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  shared     INTEGER NOT NULL DEFAULT 0,
  data       TEXT NOT NULL,
  checked_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX university_cards_owner ON university_cards(owner_id);
CREATE TABLE portfolio_items (
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title       TEXT NOT NULL,
  category    TEXT NOT NULL,
  data        TEXT NOT NULL,
  item_date   TEXT NOT NULL,
  source_kind TEXT,
  source_id   TEXT,
  created_at  INTEGER NOT NULL,
  updated_at  INTEGER NOT NULL
);
CREATE INDEX portfolio_items_user ON portfolio_items(user_id, item_date DESC);
CREATE TABLE development_goals (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  data       TEXT NOT NULL,
  status     TEXT NOT NULL CHECK (status IN ('active','done')),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE TABLE skill_ratings (
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  skill_id   TEXT NOT NULL,
  level      INTEGER NOT NULL CHECK (level BETWEEN 1 AND 4),
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, skill_id)
);
`,
  },
  {
    id: 3,
    name: "built_in_content",
    sql: `
-- Lessons and quizzes that ship with the platform are identified by a stable
-- key (e.g. "linear-equations-ka"); versions of the same lesson in different
-- languages share a content group ("linear-equations").
ALTER TABLE lessons ADD COLUMN content_key TEXT;
ALTER TABLE lessons ADD COLUMN content_group TEXT;
CREATE UNIQUE INDEX lessons_content_key ON lessons(content_key) WHERE content_key IS NOT NULL;
CREATE INDEX lessons_content_group ON lessons(content_group) WHERE content_group IS NOT NULL;
ALTER TABLE quizzes ADD COLUMN content_key TEXT;
CREATE UNIQUE INDEX quizzes_content_key ON quizzes(content_key) WHERE content_key IS NOT NULL;
`,
  },
  {
    id: 4,
    name: "pilot_readiness",
    sql: `
-- A live session can belong to a class, so the teacher sees who has not joined
-- and the results count towards that class.
ALTER TABLE classroom_sessions ADD COLUMN class_id TEXT REFERENCES classes(id) ON DELETE SET NULL;
CREATE INDEX classroom_sessions_class ON classroom_sessions(class_id) WHERE class_id IS NOT NULL;

-- A client-generated id per answer: a retry after a lost network response is
-- recognised instead of counting as another attempt.
ALTER TABLE responses ADD COLUMN client_submission_id TEXT;

-- Passwords set by a teacher or administrator are temporary.
ALTER TABLE users ADD COLUMN must_change_password INTEGER NOT NULL DEFAULT 0;

-- Human review of lesson content before classroom use (never shown to students).
ALTER TABLE lessons ADD COLUMN review_status TEXT NOT NULL DEFAULT 'draft';
ALTER TABLE lessons ADD COLUMN reviewed_hash TEXT;
CREATE TABLE lesson_reviews (
  id          TEXT PRIMARY KEY,
  lesson_id   TEXT NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  status      TEXT NOT NULL,
  kind        TEXT NOT NULL DEFAULT 'review',
  user_id     TEXT REFERENCES users(id) ON DELETE SET NULL,
  note        TEXT NOT NULL DEFAULT '',
  created_at  INTEGER NOT NULL
);
CREATE INDEX lesson_reviews_lesson ON lesson_reviews(lesson_id, created_at);
`,
  },
  {
    id: 5,
    name: "learning_assistant",
    sql: `
-- How well each material's text was extracted, and which version of the
-- indexing pipeline produced its passages (older ones are re-indexed).
ALTER TABLE materials ADD COLUMN index_version INTEGER NOT NULL DEFAULT 0;
ALTER TABLE materials ADD COLUMN language TEXT;
ALTER TABLE materials ADD COLUMN extraction_quality TEXT;
ALTER TABLE materials ADD COLUMN quality_score REAL;
ALTER TABLE materials ADD COLUMN warnings TEXT NOT NULL DEFAULT '[]';

-- Passages keep their page range, section and extraction quality. The
-- stemmed terms are what the search index sees.
ALTER TABLE material_chunks ADD COLUMN page_end INTEGER;
ALTER TABLE material_chunks ADD COLUMN section TEXT;
ALTER TABLE material_chunks ADD COLUMN chapter TEXT;
ALTER TABLE material_chunks ADD COLUMN quality TEXT NOT NULL DEFAULT 'high';
ALTER TABLE material_chunks ADD COLUMN stems TEXT NOT NULL DEFAULT '';
ALTER TABLE material_chunks ADD COLUMN term_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE material_chunks ADD COLUMN spans TEXT NOT NULL DEFAULT '[]';

-- The search index now covers stemmed Georgian and English terms.
DROP TRIGGER material_chunks_ai;
DROP TRIGGER material_chunks_ad;
DROP TABLE material_chunks_fts;
CREATE VIRTUAL TABLE material_chunks_fts USING fts5(
  stems,
  content='material_chunks',
  content_rowid='id',
  tokenize='unicode61 remove_diacritics 2'
);
CREATE TRIGGER material_chunks_ai AFTER INSERT ON material_chunks BEGIN
  INSERT INTO material_chunks_fts(rowid, stems) VALUES (new.id, new.stems);
END;
CREATE TRIGGER material_chunks_ad AFTER DELETE ON material_chunks BEGIN
  INSERT INTO material_chunks_fts(material_chunks_fts, rowid, stems) VALUES ('delete', old.id, old.stems);
END;
CREATE TRIGGER material_chunks_au AFTER UPDATE OF stems ON material_chunks BEGIN
  INSERT INTO material_chunks_fts(material_chunks_fts, rowid, stems) VALUES ('delete', old.id, old.stems);
  INSERT INTO material_chunks_fts(rowid, stems) VALUES (new.id, new.stems);
END;
INSERT INTO material_chunks_fts(material_chunks_fts) VALUES ('rebuild');
CREATE VIRTUAL TABLE material_stems_vocab USING fts5vocab(material_chunks_fts, 'row');

-- Definitions, formulas, examples, claims… each a sentence of the material
-- with the pages it is on.
CREATE TABLE material_knowledge (
  id           TEXT PRIMARY KEY,
  material_id  TEXT NOT NULL REFERENCES materials(id) ON DELETE CASCADE,
  chunk_id     INTEGER NOT NULL REFERENCES material_chunks(id) ON DELETE CASCADE,
  type         TEXT NOT NULL,
  term         TEXT,
  content      TEXT NOT NULL,
  confidence   TEXT NOT NULL,
  section      TEXT,
  page_start   INTEGER,
  page_end     INTEGER,
  stems        TEXT NOT NULL DEFAULT '',
  relates_to   TEXT REFERENCES material_knowledge(id) ON DELETE SET NULL,
  relation     TEXT
);
CREATE INDEX material_knowledge_chunk ON material_knowledge(chunk_id);
CREATE INDEX material_knowledge_material ON material_knowledge(material_id);

-- Questions a person saved from the Learning Assistant, with their own note.
CREATE TABLE assistant_saved (
  id           TEXT PRIMARY KEY,
  user_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  mode         TEXT NOT NULL,
  question     TEXT NOT NULL,
  material_id  TEXT REFERENCES materials(id) ON DELETE SET NULL,
  subject      TEXT,
  note         TEXT NOT NULL DEFAULT '',
  created_at   INTEGER NOT NULL
);
CREATE INDEX assistant_saved_user ON assistant_saved(user_id, created_at DESC);
`,
  },
  {
    id: 6,
    name: "supabase_accounts",
    sql: `
-- Accounts created through Supabase sign-in (optional, see src/lib/supabase).
-- The person is found by the Supabase user id and never by the email: the
-- email is only kept so the person (and the school) can see which address the
-- account was opened with. These accounts have no password here
-- (password_hash '!').
ALTER TABLE users ADD COLUMN supabase_id TEXT;
ALTER TABLE users ADD COLUMN email TEXT;
CREATE UNIQUE INDEX users_supabase_id ON users(supabase_id) WHERE supabase_id IS NOT NULL;
CREATE INDEX users_email ON users(email) WHERE email IS NOT NULL;
`,
  },
  {
    id: 7,
    name: "classroom_control",
    sql: `
-- Which page of the platform each signed-in student has open (one row per
-- student: the tab they are looking at), whether they are active, and a
-- raised hand. Only paths inside the platform are recorded, never query
-- strings, other websites or other programs.
CREATE TABLE student_presence (
  user_id      TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  tab_id       TEXT NOT NULL,
  path         TEXT NOT NULL,
  title        TEXT NOT NULL DEFAULT '',
  page_since   INTEGER NOT NULL,
  last_seen    INTEGER NOT NULL,
  last_input   INTEGER NOT NULL,
  visible      INTEGER NOT NULL DEFAULT 1,
  left_at      INTEGER,
  help_at      INTEGER,
  help_note    TEXT NOT NULL DEFAULT '',
  help_ack_at  INTEGER,
  locked       INTEGER NOT NULL DEFAULT 0,
  locked_at    INTEGER,
  lock_message TEXT NOT NULL DEFAULT '',
  locked_by    TEXT REFERENCES users(id) ON DELETE SET NULL
);

-- The pages a student opened, for the teacher's "today" timeline. Kept for
-- 14 days.
CREATE TABLE page_visits (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  path       TEXT NOT NULL,
  title      TEXT NOT NULL DEFAULT '',
  started_at INTEGER NOT NULL,
  ended_at   INTEGER NOT NULL
);
CREATE INDEX page_visits_user ON page_visits(user_id, started_at DESC);

-- What a teacher sent to a student's screen: open a page, or a message.
-- A message to the whole class is one row per student, so each can be
-- marked as delivered and read.
CREATE TABLE classroom_commands (
  id           TEXT PRIMARY KEY,
  student_id   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  teacher_id   TEXT REFERENCES users(id) ON DELETE SET NULL,
  class_id     TEXT REFERENCES classes(id) ON DELETE CASCADE,
  kind         TEXT NOT NULL CHECK (kind IN ('open','message')),
  path         TEXT,
  text         TEXT NOT NULL DEFAULT '',
  created_at   INTEGER NOT NULL,
  delivered_at INTEGER,
  read_at      INTEGER
);
CREATE INDEX classroom_commands_student ON classroom_commands(student_id, delivered_at, created_at);
`,
  },
  {
    id: 8,
    name: "academy",
    sql: `
CREATE INDEX session_expiry ON auth_sessions(expires_at);
CREATE INDEX lesson_activity ON learning_events(user_id,kind,lesson_id,created_at);
CREATE TABLE academy_identity(singleton INTEGER PRIMARY KEY CHECK(singleton=1), organization TEXT NOT NULL, preview INTEGER NOT NULL);
CREATE TABLE mentor_requests(user_id TEXT PRIMARY KEY REFERENCES users ON DELETE CASCADE, first TEXT NOT NULL,last TEXT NOT NULL,phone TEXT NOT NULL,specialty TEXT NOT NULL,bio TEXT NOT NULL,listed INTEGER NOT NULL, state TEXT DEFAULT 'pending' CHECK(state IN ('pending','approved','declined')));
CREATE TABLE courses(id TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES users,title TEXT NOT NULL,description TEXT NOT NULL,subject TEXT NOT NULL,capacity INTEGER NOT NULL CHECK(capacity BETWEEN 1 AND 500),
 level INTEGER NOT NULL, format INTEGER NOT NULL, time INTEGER NOT NULL, goal INTEGER NOT NULL, career INTEGER NOT NULL, weeks INTEGER NOT NULL,
 published INTEGER NOT NULL DEFAULT 0);
CREATE TABLE course_modules(course TEXT REFERENCES courses ON DELETE CASCADE,lesson TEXT REFERENCES lessons ON DELETE CASCADE,position INTEGER NOT NULL,PRIMARY KEY(course,lesson));
CREATE TABLE enrollments(course TEXT REFERENCES courses,student TEXT REFERENCES users ON DELETE CASCADE,created INTEGER NOT NULL,PRIMARY KEY(course,student));
CREATE INDEX my_courses ON enrollments(student,created DESC);
CREATE TABLE meetings(id TEXT PRIMARY KEY,course TEXT REFERENCES courses,starts INTEGER NOT NULL,topic TEXT NOT NULL);
CREATE INDEX agenda ON meetings(course,starts);
CREATE TABLE attendance(meeting TEXT REFERENCES meetings,student TEXT REFERENCES users ON DELETE CASCADE,PRIMARY KEY(meeting,student));
CREATE TABLE leads(id TEXT PRIMARY KEY,contact TEXT NOT NULL,interest TEXT NOT NULL,source TEXT NOT NULL,stage INTEGER NOT NULL DEFAULT 0 CHECK(stage BETWEEN 0 AND 6),staff TEXT REFERENCES users,followup TEXT,notes TEXT DEFAULT '',created INTEGER NOT NULL);
CREATE INDEX pipeline ON leads(stage,created DESC);
CREATE TABLE academy_prices(sku TEXT PRIMARY KEY,gel INTEGER NOT NULL CHECK(gel BETWEEN 0 AND 100000));
CREATE TABLE basket(student TEXT REFERENCES users ON DELETE CASCADE,sku TEXT NOT NULL,PRIMARY KEY(student,sku));
CREATE TABLE test_coupons(student TEXT PRIMARY KEY REFERENCES users ON DELETE CASCADE,code TEXT NOT NULL);
CREATE TABLE test_orders(id TEXT PRIMARY KEY,student TEXT REFERENCES users ON DELETE CASCADE,total INTEGER NOT NULL,created INTEGER NOT NULL,coupon TEXT);
CREATE TABLE test_access(student TEXT REFERENCES users ON DELETE CASCADE,sku TEXT NOT NULL,order_id TEXT REFERENCES test_orders ON DELETE CASCADE,gel INTEGER NOT NULL,PRIMARY KEY(student,sku));
CREATE TABLE invoices(id TEXT PRIMARY KEY,course TEXT NOT NULL,student TEXT NOT NULL,amount INTEGER NOT NULL CHECK(amount>0),created INTEGER NOT NULL,voided INTEGER,FOREIGN KEY(course,student) REFERENCES enrollments);
CREATE INDEX student_invoices ON invoices(student,created DESC);
CREATE TABLE payments(id TEXT PRIMARY KEY,invoice TEXT NOT NULL REFERENCES invoices,amount INTEGER NOT NULL CHECK(amount>0),created INTEGER NOT NULL,voided INTEGER);
CREATE INDEX invoice_payments ON payments(invoice,voided);
CREATE TABLE completions(code TEXT PRIMARY KEY,course TEXT,student TEXT,title TEXT NOT NULL,created INTEGER NOT NULL,UNIQUE(course,student),FOREIGN KEY(course,student) REFERENCES enrollments ON DELETE CASCADE);
CREATE TABLE announcements(id TEXT PRIMARY KEY,course TEXT REFERENCES courses,body TEXT NOT NULL,created INTEGER NOT NULL);
CREATE INDEX announcements_by_course ON announcements(course,created DESC);
CREATE TABLE vacancies(id TEXT PRIMARY KEY,title TEXT NOT NULL,description TEXT NOT NULL,active INTEGER DEFAULT 1);
CREATE TABLE applications(student TEXT REFERENCES users ON DELETE CASCADE,vacancy TEXT REFERENCES vacancies,state INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(student,vacancy));
CREATE TABLE academy_log(id INTEGER PRIMARY KEY,actor TEXT REFERENCES users ON DELETE SET NULL,action TEXT NOT NULL,entity TEXT NOT NULL,created INTEGER NOT NULL);
`,
  },
];
