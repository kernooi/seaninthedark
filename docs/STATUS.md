# M5 · Release candidate · 2 January 2027

[Release evidence](RELEASE.md) records A01–A16, owner approval for the existing content and the Orion comparison, and open deployment checks. [Deployment and recovery](DEPLOYMENT.md) covers preview, migration, verification and rollback. Public promotion and indexing are separate decisions.

# M4 · Writing and equipment · 2 January 2027

Studio supports published and draft articles, tutorials, editable pages, dated rigs, photo links and private record downloads. The hosted migration is applied. The [owner guide](OWNER_GUIDE.md) covers the new controls. Optional sections have no sample publications.

- A09 and A14 are covered by the rolled-back hosted test in `tests/integration/writing.sql`. It exercises photo ordering and withdrawal, reserved addresses, stale writes, unpublished revisions, two linked photographs and retiring a rig without changing existing capture records.
- A10–A12 are covered by unit tests for exposure totals, unknown counts, file validation, orientation, metadata removal and safe links. The production browser rehearsal also checks blocked image and script links.
- A13 has browser coverage for mobile widths and navigation. Manual screen reader and physical device review remain open.
- A15 uses an empty database response in a production build. The public home has no sample photos or empty menu sections, private export requires sign-in, and absent pages return 404.
- After building, run `node scripts/check-writing.mjs` and `node scripts/check-writing.mjs --empty` with NODE_ENV set to production. Both use simulated database responses. No test stories are published to the owner's site.
- Set SITE_URL to the approved public origin before launch. The fallback uses the production Vercel domain when available, then localhost. Search indexing stays disabled until the release review. Account recovery, database and storage restoration, approved contact information and rights disclosures still need release review.

# M3 · Public portfolio · 2 January 2027

The portfolio now links filtered results, project stories, related photos and shareable sky positions. Full view supports wheel and pinch zoom, dragging, keyboard controls and focus return. The [owner guide](OWNER_GUIDE.md) covers homepage order and optional processing comparisons. Hosted Supabase has the processing stages migration. No earlier frames were supplied for the existing photos.

The production build, production route checks, lint, types and 52 unit tests passed. Chrome covered the gallery return journey, sky selection and projection, survey outages, live DSS2, touch layouts, keyboard navigation, zoom and dragging. Comparisons were checked with sample data. Mobile review used browser emulation. Physical phone performance and a manual screen reader pass remain unverified.

# M2 · Local owner publishing · 1 January 2027

Open [Photo Studio](http://127.0.0.1:3000/admin) with Docker Desktop, the local Supabase stack and Next running. The [owner guide](OWNER_GUIDE.md) covers sign-in, session expiry, recovery, draft editing, local solving and publication. Local setup provisions one owner with sign-up disabled. The existing six photographs stay in the original portfolio. In `studio` mode new publications join them. In `database` mode the project repository reads only database publications. No existing photograph was uploaded or migrated.

[Desktop review](evidence/studio-desktop.jpg) · [Phone review](evidence/studio-mobile.jpg)

**Verified locally** with Supabase CLI 3.8.0, containerised Postgres 17, Auth, PostgREST and Storage. The local scripts are in `scripts/local-*.mjs`. A migration defines private records, RLS and a transaction for publishing, restoring and withdrawing versions. Session groups are stored as revision JSON. An asset contains a manifest of immutable renditions. The server buffers each upload, validates and processes it with Sharp, then writes it to the private bucket with the owner's session. Raw headers and notes are private. The adapter and opacity control are shared with Sky Gallery.

| Check | Result |
| --- | --- |
| `corepack pnpm studio:start` | Local containers healthy, migrations applied, one local owner, existing configuration preserved on restart |
| `corepack pnpm test` | 38 passed including A05 header parsing, invalid matrices, stale dimensions, A10 integration, A11 file checks and A12 orientation, colour and metadata |
| `corepack pnpm test:studio` | Local browser and direct API rehearsal passed. Anonymous and signed-in non-owner draft, upload, storage and owner-grant checks. Gallery-first release, 2 h integration, search, featuring, private map preview, publication, version conflicts, invalid replacement, old slug redirect, restoration, archive and withdrawal |
| `corepack pnpm test:e2e` and `corepack pnpm test:live` | Nine offline checks and one separate live check passed. Live DSS2 starts checked in the portfolio and the demo. Fresh desktop and phone contexts both received DSS2 JPEGs. |
| `corepack pnpm lint`, `typecheck`, `build`, `test:production` | Passed on Windows with the pinned toolchain. |

**Simulated** — The Pleiades rehearsal uses a clearly labelled synthetic Orion field and its own TAN solution. The test explicitly blocks CDS during the simulated comparison. It checks the verification workflow, not genuine star alignment. Its temporary user, project, revisions and files were removed. The independent DSS2 test checks actual survey access and rendered pixels.

**Limits** — The current six static projects are read-only in Studio. The Studio order field controls the six featured positions. Social crop is a centre preview. The editor supports plain text, one rig description per night and exposure groups. The separate equipment library and article publishing are later work. Reads currently assume a personal library under the local API limit of 1,000 rows per resource. Rate limits are per process. This is a trusted local development setup. No hosted database, production hardening, external deployment, backup restoration, POSIX run or physical device testing was performed. A16 remains open for the owner's independent alignment review.

**Next checkpoint** — Review a genuine export privately. M3 can build on these revisions for comparison stages, related projects and archive refinements. The older milestone notes below are historical.

# Portfolio preview · 31 December 2026

Run `corepack pnpm dev` with no `CONTENT_MODE` set to see the six photographs. The home page opens on Rho Ophiuchi, with swipe and keyboard navigation, full-frame viewing and zoom. The gallery, project pages, About and the star chart share the new design. The name, introductory copy, image captions and visual annotations are drafts for review.

[Desktop preview](evidence/portfolio-desktop.jpg) · [Phone preview](evidence/portfolio-mobile.jpg)

**Gallery** opens the standard collection. Its dropdown also opens **Sky Gallery** with live DSS2 and the six locally calibrated photo layers. Choose a thumbnail to fly to the corresponding field, drag the map to explore and lower photo opacity to see the survey. The mapped images cover approximately 0.53% of the full sky. The source PNGs remain local. See [calibration and measurements](ATLAS.md) and the [README](../README.md) for attribution and demo instructions.

[Sky Gallery desktop](evidence/sky-gallery-desktop.jpg) · [Sky Gallery phone](evidence/sky-gallery-mobile.jpg)

Lint, type checking, 32 unit tests, the production build and the route checks passed. Desktop and mobile browser checks covered the new photos, gallery search and navigation between the Rosette and Pleiades fields on live DSS2.

Chrome checks covered 360, 390, 768, 844, 1280 and 1440 px, including simulated touch, keyboard focus, reduced motion, gallery search and chart navigation. The Sky Gallery flow was tested with live DSS2 on desktop and emulated mobile. Checked the dropdown, project selection, opacity comparison, sky search, overlays, browser history and project links. No deployment or physical phone test was performed.

# Original M1 review · 31 December 2026

**M0 complete. M1 rendered and verified with synthetic data. A16 remains open.** This is a local review build. No owner files were supplied. No deployment, remote push, account setup or private data transfer was performed.

## Review in the browser

Run `corepack pnpm demo` after the [one-time install](../README.md). Open [Gallery](http://127.0.0.1:3000/gallery), search for `M 42` and select Orion Wide Field. Use **View on sky** to see the [projected field](http://127.0.0.1:3000/atlas?project=orion-wide). Compare the star centres to the teal rings. Pan, zoom and lower opacity. **Live DSS2** is enabled by default. Turn it off for the offline reference field. Select the overlapping frame in Observations, then use **View project** and return to Gallery. On phones expand **Projects & layers** to see the list.

## M0 · foundation

- The input workspace contained the brief and tracked Git ignore rules. There was no existing app or package manager. The brief is unchanged.
- Node 24.22.3, pnpm 10.34.11, one lockfile, Next App Router, strict TypeScript, Tailwind and self-hosted fonts. Includes the public project interface, server-rendered routes, skip link, keyboard controls and local-only fixture media.
- The temporary home reuses Gallery. Navigation is limited to working pages. Unknown production configuration yields no entries. There is no database backend yet.
- Fictional dates, focal lengths, rendered nebulae and terrain exercise the interface. None represent owner observations. The two Orion frames have different rotation, scale and parity. The nightscape is gallery-only.

## M1 · evidence

[Desktop gallery](evidence/gallery-desktop.png) · [Phone gallery](evidence/gallery-phone.png) · [Story](evidence/story.png) · [Phone atlas](evidence/atlas-phone.png)

The installed Aladin Lite 3.9.5 projected the JPEG through its WebGL 2 WCS path. Six independent Astropy reference positions were compared with star centroids in rendered screenshots at 1440 × 900, DPR 1. The map occupied 1095 × 820 CSS pixels. The [measurement file](evidence/residuals.json) contains all 18 samples. The acceptance limit is below 1 CSS pixel per mark.

| View | Camera RA, Dec | Horizontal FoV | Largest radial error |
| --- | --- | --- | --- |
| [Wide](evidence/atlas-desktop.png) | 84.30°, −3.08° | 13.39° | 0.531 px |
| [Zoomed and panned](evidence/atlas-zoom.png) | 84.62°, −3.15° | 11.52° | 0.809 px |
| [Mirrored](evidence/mirrored.png) | 83.90°, −5.30° | 5.40° | 0.419 px |

| Frame centre | Upper right reference |
| --- | --- |
| ![Centre star and teal ring](evidence/centre.png) | ![Peripheral star and teal ring](evidence/edge.png) |

Across the wide, mirrored and high-declination RA seam cases, the largest numerical round trip was 1.10 × 10⁻¹¹ source pixels or less. Inverse projection of Astropy sky coordinates agreed to within 6.57 × 10⁻¹² source pixels. These numbers describe the mathematical fixtures. See [ATLAS.md](ATLAS.md) for conventions, links, regeneration and provider requirements.

## Verified checks

Windows PowerShell, Chrome 159.0.8154.113 headless via Playwright 1.66.1, WebGL 2 with SwiftShader allowed. Use the commands below from the root. The offline run used `$env:EVIDENCE="1"`.

| Command | Outcome |
| --- | --- |
| `corepack pnpm install --frozen-lockfile` | Passed |
| `corepack pnpm lint` and `corepack pnpm typecheck` | Passed |
| `corepack pnpm test` | 24 passed. A04, invalid input and asset checks from A05, URL validation |
| `corepack pnpm test:e2e` | 8 passed, live test intentionally skipped. A01 query, filter and scroll recovery. A02 overlap, history, delayed selection and repeated mounts. A03 rendering and opacity. A06 blocked survey, unavailable WebGL, missing image and retry |
| `corepack pnpm test:live` | 1 passed separately. 21 successful DSS2 JPEG responses in the final run, tile decode and visible survey pixels at zero opacity |
| `corepack pnpm build` then `corepack pnpm test:production` | Passed with fixture mode requested. Empty home, gallery and atlas returned 200. Sample project and JPEG returned 404. Static JS scan found no fixture title, wide slug or demo label |

Viewport checks covered 360 × 740, 390 × 844, 768 × 1024, 1280 × 800, 1440 × 900 and 844 × 390 landscape. The gallery journey showed no Aladin, WASM or DSS2 requests before entering the viewer. Offline browser checks block requests to CDS. The live check verifies that the survey starts automatically. The first parallel build and browser run exhausted Windows memory. The build now limits worker concurrency and passed when run separately. A small drag previously triggered a re-fit. The adapter suppresses selection after a drag and the regression test requires distinct camera readings.

## Unverified and blocked

- **A16 blocked by missing input.** Supply an owner-approved final JPEG and its exact local solution using the [private handoff](ATLAS.md#private-a16-handoff). The generated field does not share real DSS2 stars. No real solve, photometric quality, edge distortion or owner verification has been assessed.
- The strict normalized schema supports only undistorted ICRS TAN. Full FITS/sidecar import, Studio validation and the rest of A05 belong to M2. No Studio, private uploads, authentication or persistent writes are available.
- A13 and A15 have partial coverage. Physical touch devices, Instagram, other browser engines, screen readers, actual GPU performance, long-session memory, field metrics, rights clearance and production configuration remain unverified. The live check cannot guarantee continued survey availability.
- The current gallery has basic search and a placement filter. Full archive filters, image zoom, sharing, full-sky overview polish and owner-facing content are later milestones.

**Original M1 handoff** — The publishing milestone is recorded at the top of this file.
