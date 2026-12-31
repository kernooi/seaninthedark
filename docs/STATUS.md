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

**Next action after review** — check a matched owner export privately when available. The next implementation milestone is M2, starting with the local Supabase schema, owner provisioning and access-policy tests. Stop here for the M1 review.
