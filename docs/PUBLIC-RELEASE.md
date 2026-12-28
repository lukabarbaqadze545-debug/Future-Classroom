# FUTURE CLASSROOM public website

This is a staged rollout of the public website. The last release before the academy homepage was 549817afe531060194472d9d9a7b27cbecb3dfc4. Keep that immutable release available for rollback. The complete academy candidate remains on feature/academy and needs a separate private origin and acceptance testing before it can replace this version.

The Vercel homepage and /academy serve the bilingual website. /academy/catalog supports course recommendations and detail pages. Pricing, the shop and course examples are illustrative only. The public site does not open a school database, create accounts, accept inquiries or take payments. The locale cookie stores only the selected language.

The existing school entry moves to /classroom-preview on the public host. The old classroom, labs and library keep their original paths. The existing Vercel sample classroom uses shared, temporary data. Do not enter personal information, use real credentials or upload private files. Keep real academy data and secrets off this project. New deployments may reset temporary classroom changes. Standalone schools retain their prior homepage unless PUBLIC_ACADEMY=true is set. Public website files are separate from the classroom layout and its client providers.

Before publishing, run npm run check and npm run build. Run scripts/public-release-smoke.mjs with Node against a disposable sample server at http://127.0.0.1:3395 with PUBLIC_ACADEMY=true, OPEN_ACCESS=true, SEED_DEMO=true, empty school storage and no credentials. Verify both languages, example labels, role switching, class entry and mobile layout. After deployment confirm the public domain serves the expected homepage and course details. To roll back use Vercel's rollback to the previous production deployment and revert the public website changes in Git without overwriting later commits.

## Motion and catalog update

The public site uses a local, versioned set of AVIF illustrations. The cap, books and four category icons were rendered from original Blender geometry. The moving scene adds CSS depth, a rotating wireframe and pointer interaction. Motion stops offscreen, respects the user's reduced-motion setting and has a pause button. Future image updates must use a new version directory because /academy/v2 is immutable. No classroom records or user uploads belong there.

The course finder narrows results by area and ranks them by matching preferences. It does not send choices to an AI service. Search and filters travel in the URL so learners can return from a detail page. Only enter non-sensitive search terms. Run `node scripts/academy-interactions.mjs 3395` on the same local setup as the classroom smoke test.

### Course photographs

Unsplash image identifiers are listed below for attribution and licensing review. These photos illustrate courses and do not represent academy staff, students or partners.

- english — https://images.unsplash.com/photo-1513635269975-59663e0ac1ad
- hr — https://images.unsplash.com/photo-1521737711867-e3b97375f902
- pm — https://images.unsplash.com/photo-1611224923853-80b023f02d71
- office — https://images.unsplash.com/photo-1499951360447-b19be8fe80f5
- ai — https://images.unsplash.com/photo-1677442136019-21780ecad995
- web — https://images.unsplash.com/photo-1461749280684-dccba630e2f6
- design — https://images.unsplash.com/photo-1561070791-2526d30994b5
- marketing — https://images.unsplash.com/photo-1432888622747-4eb9a8efeb07
- startup — https://images.unsplash.com/photo-1556761175-b413da4baf72
- business — https://images.unsplash.com/photo-1552664730-d307ca884978
- ielts — https://images.unsplash.com/photo-1455390582262-044cdead277a
- accounts — https://images.unsplash.com/photo-1460925895917-afdab827c52f
- speech — https://images.unsplash.com/photo-1523580494863-6f3031224c94
- career — https://images.unsplash.com/photo-1497366754035-f200968a6e72

### Review the public pages

[Desktop homepage](academy/home-motion.jpg) · [Mobile homepage](academy/phone-motion.jpg) · [Catalog](academy/course-motion.jpg)

Motion starts automatically on desktop and mobile. Moving a pointer adds perspective. The pause button stores only an on/off preference on this browser. The controls are hidden for visitors who prefer reduced motion. The course finder is keyboard accessible and does not require sign-in.
