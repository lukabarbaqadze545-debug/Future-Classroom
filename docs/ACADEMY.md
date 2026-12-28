# FUTURE CLASSROOM operations

This branch is for review. Keep the current Vercel production branch and alias unchanged. Use the same Git commit on the forwarding tier and its origin.

## Choose a topology

Use one long-running Node 24 process with a persistent local volume per academy. The server uses better-sqlite3, WAL, FTS5, managed uploads and in-process classroom events. One course has one cohort in this release. The server binds the database to ACADEMY_ID and its preview flag. Set a distinct hostname, origin, storage, backups, Supabase project and secrets for every organization and environment. Never route by a tenant ID from a request. A first binding clears legacy sessions. Confirm the database identity offline before first binding. The check cannot identify the owner of an unmarked legacy file.

The optional Vercel tier proxies paths to that origin via beforeFiles rewrites. Production Vercel builds require ACADEMY_ORIGIN. Direct Vercel database access fails closed. The origin must be reachable over HTTPS and must not point back to the Vercel project. There is no durable source of data in a previous Vercel instance unless the operator retained an export. Preserve any such export separately. Do not promote a shared demo database to a school database.

Supabase verifies identities. Its database is not used for classroom records. The PostgreSQL plan remains in DATA-ARCHITECTURE.md. Before scaling out, replace synchronous transactions and FTS queries behind the services, migrate files to private object storage, move rate limits and event distribution to shared services, then compare exports, permissions and outcomes on a staging clone. Do not mount SQLite WAL on shared network filesystems.

## Origin setup

1. Review the diff against 549817a and restore a backup into isolated staging. Check for published demo passwords and sample accounts with the doctor script. Remove any demo data through a reviewed migration or use a clean volume. Keep backups outside the checkout.
2. Use an unprivileged service account. Create private directories on a durable local disk, restrict permissions to that account and inject these variables through a secret manager. Example paths below assume a dedicated mount. Replace the organization ID and URL.

```dotenv
NODE_ENV=production
ACADEMY_ID=school-unique-id
ACADEMY_PREVIEW=false
ACADEMY_WARMUP=true
OPEN_ACCESS=false
DEMO_MODE=false
SEED_DEMO=false
SELF_REGISTRATION=false
DATABASE_PATH=/var/lib/classroom/school.db
UPLOAD_DIR=/var/lib/classroom/uploads
BACKUP_DIR=/mnt/backup/classroom
PUBLIC_BASE_URL=https://academy.example.org
COOKIE_SECURE=true
DEFAULT_LANGUAGE=ka
SCHOOL_TIMEZONE=Asia/Tbilisi
NEXT_TELEMETRY_DISABLED=1
```

3. Keep VERCEL, VERCEL_ENV and ACADEMY_ORIGIN unset on the origin. On a clean checkout install the locked dependencies with `npm ci --include=dev` and build with `npm run build`. Native compilation needs Python, make and a C++ compiler. Set ACADEMY_WARMUP only in the running process. The startup hook opens the database, applies migrations, installs missing built-in content and updates material indexes. It is safe to repeat. The first call to getDb also initializes a process without the hook.
4. On a new database use `npm run user:create -- --role admin --username director --name "Academy director"` on a private administrative terminal. Save the generated password directly in a password manager and rotate it on first use. Run maintenance scripts from the full checkout with the same storage paths, organization ID and permissions. Never pass real passwords on a command line. Start via `npm start -- -H 127.0.0.1 -p 3000` behind an HTTPS proxy. Run `npm run doctor` and resolve all failures.
5. Alternatively build the supplied Dockerfile from a clean checkout. Mount a persistent volume owned by the node user at /var/lib/classroom and provide the same runtime settings. Expose container port 3000 only to the TLS proxy. The image omits development dependencies including tsx. Run the administration scripts in a separate maintenance checkout. Publish only after an image build, restart and volume restore have been tested.
6. Trust one TLS proxy. Strip incoming forwarding headers, supply the public host and protocol, validate the host against an allowlist, set the actual client IP, cap request bodies, enforce TLS and rate limits, and restrict direct origin access. Preserve cookies, redirects, the browser Origin header and streaming responses. Never cache private HTML, API or RSC responses in a shared cache. Only versioned public assets and public image derivatives should be shared. Inspect response headers for both signed-in users and guests.
7. Enable email enrollment only after setting NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY (anon or publishable key) at build and runtime. Use a separate Supabase project per origin. Enable email confirmation, disallow anonymous identities, configure SMTP and abuse limits, require strong passwords and set Site URL to the public HTTPS origin. Allow only its exact /auth/callback URL for sign-up and recovery. Never add a service-role key. Set SELF_REGISTRATION=true and run `npm run supabase:check`. Test delivery, expiration, recovery and revocation with non-personal test accounts. A provider-side ban alone does not revoke local cookies. Revoke local sessions too.
8. Email users apply in /workspace after verification. An administrator reviews the contact details, specialty and optional bio. Approval invalidates existing sessions. Re-login grants teacher access. Only opt-in profiles are listed. Local school accounts use administrator-assisted recovery. Browser sessions expire server-side after 12 hours, or 30 days if remembered. Log out before leaving shared equipment.
9. Optional ANTHROPIC_API_KEY and AI_MODEL enable the existing AI paths after privacy review. Without credentials use labeled offline activities. Judge0 settings remain in .env.example. Python is browser-side. Check the prebuild Pyodide copies, book assets and classroom event stream on the target infrastructure.

## Isolated preview

Use a separate private hostname, fresh database and upload volume, distinct ACADEMY_ID, ACADEMY_PREVIEW=true, OPEN_ACCESS=false, DEMO_MODE=true, SEED_DEMO=true and no real credentials, personal information or merchant settings. Run behind access protection. See the README for known preview logins. Start at /academy, then /academy/catalog, /academy/pricing, /academy/shop and /workspace. The optional shared classroom demonstration uses OPEN_ACCESS=true only on an isolated instance. Contact and mentor intake are unavailable in shared mode. Test orders are recorded in separate tables and never in the external ledger. STUDY10 discounts each example item by 10 percent rounded to whole GEL. No subscription, settlement, email or payment provider is involved.

## Vercel checklist

- A Vercel Preview build with VERCEL=1, VERCEL_ENV=preview and no ACADEMY_ORIGIN serves only the public catalog review. It loads bundled examples without opening a school database. It supports both languages, search, ranking, course details, packages and shop browsing. Private paths redirect to /academy. Keep all school secrets out of this environment. Rebuild after changing the origin. Never promote this artifact directly.
- To test locally set VERCEL=1 and VERCEL_ENV=preview, unset ACADEMY_ORIGIN, build and start with `npm start -- -H 127.0.0.1 -p 3395`. In another terminal run `node scripts/catalog-review-smoke.mjs` with Playwright Chromium available. Unset the Vercel flags and rebuild before using the full school server.
- For full workflows create a protected preview targeting this branch. Set **only the preview scope** of ACADEMY_ORIGIN to the preview origin, an HTTPS URL without a trailing slash. Use the Next.js preset, Node 24, install with npm ci, build with npm run build. Keep server secrets and private uploads off Vercel. Verify Vercel's system variables are enabled.
- Inspect rewrite precedence for /, /api, static chunks, image optimization and callback URLs. Verify host forwarding, cookies, private no-store responses, SSE reconnect and polling. Check current plan limits on proxy duration, function size and upload bodies. If limits break live lessons or files, serve the persistent origin directly under the approved domain. Do not switch to temporary storage.
- Test both locales on phone, tablet and laptop. Run student enrollment, mentor review and revocation, group capacity, attendance, order verification, CV, admin activity, private exports and anonymous failure checks. Test restart durability. Compare field Web Vitals, cold starts and p95 API latency with the current production alias before approving promotion.
- Configure the production scope only after explicit review and approval. Point it exclusively at the non-preview origin. Keep a rollback artifact and tested backup. Do not restore a shared demo deployment in front of private data.

## Recovery and privacy

Schedule `npm run backup -- --keep 30` on encrypted storage. Replicate off-site under restricted access. Restore regularly to an isolated host. Stop writes, retain a fresh copy, run `npm run restore -- /path/to/verified-backup`, check integrity and organization, revoke restored sessions, restart and verify lessons, materials and access. Roll back to a matching code and database snapshot together. For a disposable staging clone only, `sqlite3 -bail "$DATABASE_PATH" < scripts/rollback-academy.sql` removes migration 8 and its data. The SQL does not undo role changes or recover deleted records. Use the snapshot for exact recovery.

Exports are limited to the new academy records and numeric reporting. The administrator can delete inquiries. Students can remove tracked jobs and withdraw pending or declined applications. Teachers can unlist profiles. Handle full access and deletion requests manually with identity verification, including uploads, backups, provider accounts and any mandatory financial retention. Review local browser drafts, vocabulary and classroom history on shared devices. Set a retention policy, parental consent process and incident plan before using real student records. Test upload scanning and storage permissions. The existing validation does not provide a malware scanner.
