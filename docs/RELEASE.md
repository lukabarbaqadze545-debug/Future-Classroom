# FUTURE CLASSROOM academy release review

Status is a feature-branch candidate. Do not promote it yet. See [deployment and recovery](ACADEMY.md).

## Starting point

The latest Production deployment returned by the GitHub deployments API while auditing this checkout referenced 549817afe531060194472d9d9a7b27cbecb3dfc4, also the head of claude/future-classroom-architecture-q9jp7a. This identifies the deployed source by commit. Vercel dashboard settings and function telemetry were unavailable. The other remote branch, claude/intelligent-euler-dodbbi, diverges and has separate curriculum changes. No merge was attempted. All original source content on the deployed branch remains in the tree.

The original application used Next.js App Router, server-only SQLite services, seven ordered migrations, a local session cookie and optional Supabase identity exchange. Open access was the default. Vercel used a temporary database and upload directory. Initialization ran on first database access per process, not on every HTTP request. It could recur on new instances. The landing page included the full dictionary, draft scope, engagement and classroom client providers. The layout and header separately resolved the current session. The existing deployment returned private, no-store HTML. There was no separate authentication middleware at the root.

The existing app already loaded DOCX rendering lazily and copied Pyodide assets on build. No Pyodide download occurred during the mobile homepage audit. Presence polling, fallback polling for live lessons, SSE keepalives and assignment refreshes have classroom-specific purposes. This release keeps those paths on the school side. Further changes need a multi-client load test. No platform-wide migration of SQL or classroom synchronization was attempted.

## What changed

| Area | Working paths and behavior |
| --- | --- |
| Public site | / and /academy use a server-rendered shell, local photography and fonts, locale switch, search and navigation. /academy/catalog combines approved group courses and original subject paths. /academy/about, /academy/method, /academy/mentors, /academy/career, /academy/contact and /academy/faq cover visitor tasks. |
| Discovery | Title and subject constrain the results. Level, schedule, format, career and goal rank course matches by count. Example offers and approved groups are ranked separately. A study path links to the existing subject curriculum. Authored course text stays in the language its author used. |
| Accounts | Private sessions, device opt-in, password recovery with Supabase, consent UI, verified identity before mentor application, administrator review, optional directory listing and session revocation. The public directory selects only opted-in fields. A local school login cannot reset an email identity through a class password change. |
| Student | /workspace lists course lessons, announcements, lesson times, opened-lesson counts, private completion references, job tracking, exports and test history. Opened means at least one recorded lesson view. It does not prove mastery. |
| Mentor | /workspace supports owned courses, editing, ordering published lessons by append, scheduling in Tbilisi time, attendance, roster progress and announcements. The existing teacher tools continue to handle classes, materials, live sessions, assignments, quizzes, feedback and review. Draft edits require renewed approval. |
| Director | Administrators review applications and courses, revoke sessions, search accounts and inquiries, update stages, record follow-ups and notes, publish vacancies, manage preview prices, export summaries and inspect recent academy activity. The seven-stage report counts current states. Registration counts group current student accounts by creation month. Workload counts scheduled records per instructor. Completion requires a separate manual administrator decision. |
| Commerce | /academy/pricing and /academy/shop in isolated preview include three configurable monthly examples, fourteen example courses, a self-paced subset, test cart, coupon, transactional price check, test order history and practice outlines. There is no card collection or automatic charge. The non-preview administrator ledger records existing external invoices and receipts in tetri. Overpayment is rejected and voiding preserves the row. Receipts are not independently verified or recognized accounting revenue. |
| Career | /cv builds a printable summary from explicitly selected private portfolio items and recorded completions. Vacancies are administrator-entered. The tracker cannot send applications. Completion lookup uses a high-entropy reference and returns only course title and date. It makes no accreditation or identity claim. |

The (school) route group preserves existing URLs. The original landing page remains in preview. Built-in lesson groups, bilingual texts, library books, programming, STEM, critical thinking, research, university data, student progress, the hint-first assistant and offline handling remain in use. The local photo file names contain their Unsplash image IDs. The launch team should review usage rights, releases and replace stock photography with approved academy assets where appropriate.

## Security and data boundaries

- Additive migration 8 and an offline rollback script preserve the old core tables. The database binding rejects a different organization or preview mode. This is single-organization process isolation. There is no shared-schema tenancy.
- Server-checked permissions, owner checks, parameter binding, transactional capacity and price enforcement, input validation, rate limits, same-origin form checks, CSP restrictions, API no-store headers and revocation cover the new surfaces. The audit log stores actions, actors, references and timestamps. It does not store request bodies or secrets.
- Existing upload validation, private material checks and server grading are retained. Existing local offline draft and activity storage remains. A shared-device threat assessment, data retention review, privacy notice approval, consent review and independent security assessment are required before real student use. An authenticated export covers academy records only. It does not export every older laboratory record.
- The ledger and completion workflows are disabled in preview. Admin sample accounts must never have access to non-preview data. The sample store grants example practice access only. It does not restrict previously public subject material.

## Remaining product work

This is a first release. The school still needs a persistent host, Vercel preview configuration, provider configuration, approved course inventory, operational review and acceptance testing. Live merchant integrations, automated subscriptions, reconciliation, protected video delivery, downloadable paid products and automated invoices remain outside this release. Groups have no independent multi-cohort module editor or drag-and-drop lesson reordering. Mentor images, a full personal profile editor, automatic calendar invitations, scheduled reminders, full notification delivery, delegated CRM assignment, source attribution beyond web inquiries, cohort retention analytics, public portfolio publishing, employer accounts and self-service erasure for all legacy data are outstanding. There is no academy-wide light theme. Dark mode follows the existing tokens. Operational logs contain technical action codes. Some large workspace collections still load in full. Evaluate query counts, file scanning, capacity and failover before a larger rollout.

## Verification

| Check | Result in the local Linux environment |
| --- | --- |
| `npm run check` | Passed. Runs `npm run typecheck`, `npm run lint` and `npm run test`. 500 tests across 36 files. |
| `npm run build` | Passed for both the full origin and the Vercel catalog review configuration. |
| `npm run test:e2e` | 73 of 77 passed on the first full Chromium run. All four failures passed focused reruns after corrections. There was no second uninterrupted run of all 77 on the last build. |
| `npm run test:e2e:supabase` | All eight tests passed with a simulated provider. Real SMTP, link delivery and provider password recovery still need staging verification. |
| `node scripts/academy-smoke.mjs` | Passed against the production build with a disposable database. Nine public routes checked at 375, 768 and 1366 px, including Georgian default, no sample users, no horizontal overflow, disabled demo endpoints, foreign origin rejection, private export denial and authenticated director access. |
| `node scripts/catalog-review-smoke.mjs` | Passed against a local build with Vercel preview flags. Checked mobile search, sample details, language switching and private route redirects. After the change, all three academy Playwright scenarios and the production smoke checks passed again on a normal build. |
| `git diff --check 549817a` | Passed. |

The browser corrections addressed contrast during the preview reveal, 404 and permission responses sent after a root loading boundary, and a disconnect test that took one learner offline before confirming both learners had received the question. The three new academy browser journeys passed on repeated runs. They cover preference ranking and locale switching, test orders and history, mentor publication with administrator review, enrollment, inquiries, session persistence, export protection and the CV. Unit tests exercise approval, database binding, capacity, prices, ledger, access control and completion rules. These checks do not establish production readiness. Repeat the full suite in CI and run a supervised pilot with synthetic student records on the intended hosting setup.

For an isolated walk-through use `npm ci` and `npm run preview` on Node 24. Open http://127.0.0.1:3100/academy in a separate browser profile. See the [account table](../README.md#quick-start). Start with a sample student, try a course in the shop, then sign out and use the teacher and administrator workspaces separately.

## Performance measurements

The [raw local runs](academy-performance.json) compare 549817a on port 3344 with the application through 2974658 on port 3391. The later catalog-only Vercel preview and navigation guards were tested separately and have no benchmark results here. Both ran as Next production builds on the same Linux machine with Node 24.22.3, Chromium 156 and separate disposable databases. The pages served at / changed from the open school to the public academy. This measures the effect of the whole change on a visitor, including different content and access defaults.

| Local metric | Original | Academy |
| --- | ---: | ---: |
| Warm GET / median / p95, ms | 54.01 / 78.03 | 16.33 / 38.43 |
| Warm POST /api/locale median / p95, ms | 5.30 / 8.43 | 6.40 / 11.17 |
| Decoded HTML, bytes | 352,522 | 23,895 |
| Mobile Lighthouse performance, median (range) | 82 (74–90) | 100 (99–100) |
| Accessibility / SEO | 100 / 60 | 100 / 100 |
| First contentful paint, ms | 1,371 | 1,090 |
| Largest contentful paint, ms | 1,371 | 1,615 |
| Cumulative layout shift | 0 | 0.000072 |
| Total blocking time, ms | 739 | 48 |
| Document transfer, bytes | 54,873 | 6,352 |
| JavaScript transfer across loaded bundles, bytes | 162,442 | 167,065 |
| Font transfer, bytes | 90,724 | 90,934 |
| Image transfer, bytes | 0 | 37,884 |
| Total transfer, bytes | 334,164 | 325,050 |

The academy sends much less serialized HTML and blocks the main thread less. Removing the school client providers from the public route, narrowing prefetching and reusing session reads were the primary changes. The new photograph adds transfer and the largest paint is later. Script transfer increased by 4,623 bytes. The locale endpoint was slower in this small sample. No API-wide speedup can be inferred. Early exploratory runs under competing workloads scored 71 and 66. They informed the changes but are excluded from the final matched comparison.

Reproduce with `node scripts/compare-academy.mjs 3344 3391` after starting both builds, installing Lighthouse 13.9.1 separately and setting LIGHTHOUSE_BIN and CHROME_PATH to their executable paths. The script alternates order, discards one HTTP warm-up and measures 21 requests per route per build, including body reads. The p95 is the 20th sorted observation. The browser values are medians of three mobile Lighthouse navigations per build with simulated throttling. Script sizes represent the scripts transferred on this route only. Accessibility scores cover automated checks only.

The live alias returned HTTP 200 in about 364 ms on a single pre-change request. There is no post-change hosted result. Field Core Web Vitals, including INP, serverless cold starts, real client network time, classroom concurrency and Vercel execution duration remain unmeasured. Total blocking time is a lab diagnostic and cannot stand in for field INP. Obtain permission for privacy-preserving field measurement and compare mobile and desktop p75 over a representative period before promotion.
