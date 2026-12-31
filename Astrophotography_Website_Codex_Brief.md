# A personal sky atlas and astrophotography portfolio

**Project brief for Codex · Version 1.0 · English · Malaysia**

This is the build specification for a personal astrophotography website. The defining interaction is to explore the sky, zoom into a patch I have photographed, and see my own image line up with the stars. Every photograph should lead to the story of how I captured it. I should be able to add the next photograph from a private dashboard.

## 1. Start here

### How to start

1. Save this file at the root of the project folder. Open that folder as the Codex workspace. An empty folder with this brief is sufficient.
2. Paste the prompt below. The first run should work without your account credentials or personal image archive.
3. Review the result on a phone and desktop. A real photo and its matching solution can be supplied privately once the viewer is ready.
4. Use the continuation prompt in section 14 for subsequent sessions.

**Reading guide** — Sections 2–4 describe what visitors see. Sections 5–6 specify the sky viewer and alignment checks. Section 7 describes publishing. Sections 8–12 cover engineering and quality. Sections 13–15 provide the work order, handoff and references.

### First message to Codex

Copy this prompt into Codex with this file in the repository root.

> Read Astrophotography_Website_Codex_Brief.md in full. Inspect the repository and its instructions. Implement M0 and M1 from section 13 now. Build a working local vertical slice from a gallery entry to a project page to an accurately projected sky overlay and back. Prioritise the alignment experiment before polishing the rest. Use the labelled synthetic fixture if I have supplied no matched photo and plate solution. Run the checks, show me how to open the result locally, and record evidence and unresolved risks in docs/STATUS.md. Keep working on everything that is possible without credentials. Stop at the M1 review point. Do not publish, purchase services or upload my photographs externally.

### Execution contract

- Preserve existing work. Inspect the lockfile, package scripts, repository instructions, local changes and any existing designs before scaffolding. Use the existing package manager if one is established. For a new repo use pnpm and a supported Node.js LTS compatible with the selected dependencies. Pin the runtime and commit a single lockfile.
- Build working software in the repository. A design document or collection of static screenshots alone does not complete a milestone. Keep the app runnable at each checkpoint.
- Use the defaults below for reversible decisions. Record any material deviation, its reason and its effect. Ask for input only when an unresolved decision actually blocks the task.
- Work locally by default. Do not create external accounts, deploy, push to a remote, incur fees, change DNS, modify production data or send private images to a service without separate authorisation.
- Leave a reproducible development path with no paid keys. Separate **verified**, **simulated**, **unverified** and **blocked** outcomes. Unsupported projection, missing sky tiles and unavailable WebGL are distinct states.
- At each milestone update `docs/STATUS.md` with what runs, commands and results, visual evidence, outstanding requirements, and the next small task. Keep this brief as the product reference.

## 2. Product direction

### Who comes here

1. Someone opens a link from an Instagram Reel on a phone. They want to see the image in detail, recognise the target and see how the raw data became the final edit.
2. A curious visitor wants to understand where the photographs sit relative to one another in the night sky.
3. A fellow astrophotographer wants real exposure details, equipment, processing choices and field notes from shooting in Malaysia.
4. A potential collaborator wants a short biography, a credible collection and an easy way to enquire about using an image.
5. I want to publish a new image, update my kit and write an article without opening an editor, touching Git or redeploying.

**The first experience to get right** is the Orion field. Someone opens a wide shot, identifies the Orion Nebula and the Horsehead in a single composition, opens its location on the atlas, fades my image against a survey and returns to the shooting notes. Later they can compare it with a tighter photograph of the same region.

### Content starting point

Treat these as owner context. Only publish owner-confirmed text, files and capture data.

- Current kit includes a stock Canon EOS R6 Mark I, Canon EF 70–200mm f/2.8L USM, Sky-Watcher Star Adventurer 2i Pro, ToupTek FS200 guide scope and a ToupTek monochrome guide camera. Allow separate historical configurations. The maximum lens aperture and aperture used for a particular exposure are different fields.
- The workflow can include N.I.N.A., PHD2, Siril, Photoshop, BlurXTerminator, NoiseXTerminator, StarXTerminator and VeraLux. Let the owner record the actual steps used on each project.
- Candidate projects include Orion with Horsehead and Flame, the Pleiades, Andromeda, Rho Ophiuchi, Lagoon and Trifid, Eagle and Omega, and Rosette. A single image can feature several catalogue objects.
- Kuala Kubu Bharu, Malaysia is an example of an appropriate public location. A home session can simply say “Kuala Lumpur, Malaysia”. Keep exact sites private.
- Potential future equipment such as an AL55i, Quattro 150P or ATR2600C must never appear as owned or used until the owner enters it.
- The public brand, artist name, domain, contact address, Instagram URL and bio are configurable. Keep empty fields hidden. Use “Personal Sky Atlas” as a temporary development title. Never invent testimonials, follower counters, partnerships, integration times or image credits.

### Release boundary

| Essential for launch | Useful after launch | Separate future projects |
| --- | --- | --- |
| Home, gallery, project stories, functioning photo atlas | Per-target history, annotated images, sky coverage | Full observing planner with local horizons |
| Owner Studio, media handling, preview, publish, unpublish | Optional unattended plate solving, large mosaics | Public accounts, community uploads |
| Journal with tutorials, equipment, about and contact | Framing tool, sampling calculator, downloads | Store, payments, print fulfilment, courses |
| Mobile performance, accessibility, share links and credits | Optional privacy-conscious analytics | Telescope control or live acquisition |

The launch atlas is an equatorial sky explorer. Visitors can browse any part of the sky regardless of the time or their location. A local “visible tonight” mode would need time, observer location and horizon calculations and belongs in a later release.

## 3. Information architecture and interaction

Use one compact navigation bar with a wordmark linking home, **Sky Atlas**, **Gallery**, **Journal**, **Equipment** and **About**. On smaller screens keep the atlas easy to reach. Tutorials live inside Journal. Add Tools to navigation only once there is a working tool. Keep owner access separate from the public navigation.

| Route | Content and interaction |
| --- | --- |
| `/` | Featured photograph, short introduction, Explore the sky, View gallery, selected work, static atlas teaser, recent writing and contact |
| `/gallery` | Responsive archive with URL-backed search, filters, sort and a clear reset |
| `/gallery/[slug]` | Full photograph, story, capture details, processing, atlas link, related work and share |
| `/atlas` | Full-height sky viewer, search, layers, selected project details and accessible list |
| `/atlas?project=[slug]` | Open a specific published footprint, fit its extent and reveal its photo when available |
| `/journal` and `/journal/[slug]` | Field reports, processing walkthroughs, tutorials and equipment notes |
| `/equipment` | Current and previous rigs with linked projects and practical notes |
| `/about` | Biography, approach, Malaysia context, Instagram, licensing and collaboration links |
| `/credits` and `/privacy` | Image rights, survey and catalogue attribution, external requests and privacy disclosures |
| `/admin/login` and `/admin/**` | Private Studio. Only the sign-in screen is anonymous |

### Home

Use one compelling owner-chosen photograph as the opening composition. Allow a manually set focal point and an optional separate mobile crop. Overlay a small target caption and a short sentence where the dust and highlights leave space. If the photograph is too busy, move the copy below it. Example draft line for owner review — “I photograph the night sky from Malaysia. Explore the places my camera has reached.”

Below the hero show three to six featured projects in editorial order. The atlas teaser can use an approved static image or a typographic link. Avoid loading WebGL on the homepage. Hide sections with no content. If a featured image is removed, fall back to the next eligible published image. A first-run site with zero content should have a deliberate empty state.

### Gallery and individual projects

- Search across title, object name, aliases and catalogue identifiers. Normalise case, punctuation and whitespace so `M 31` and `m31` agree. Support multiple tags per photo. Start with nebulae, galaxies, clusters, wide fields, nightscapes, comets and Solar System. Add subtypes such as emission, reflection, dark and planetary nebulae as data.
- Filter by target type, constellation, capture year and gear. OR within one group, AND across groups. Sort by newest capture, newest publication or featured order. Restore scroll position and filters after returning from a project. Use stable pagination or a keyboard-operable Load more.
- Retain original aspect ratios on project pages. Offer a fit-to-screen view, pinch or button zoom, pan, reset and close. Zoom only to the available public rendition. Keep the download of private originals out of the viewer.
- Show the title, object identifiers, readable story, broad location, date or range, total accepted exposure and optional technical details. Use expandable sections for individual sessions and processing notes. Omit unknowns. Never turn missing metadata into zero or assumed equipment.
- Provide **View on sky** only for a verified placement. Support a clearly labelled **Find target** action for a known catalogue position without an overlay. A landscape, meteor composite or unsolved photo can still be a complete gallery project.
- Optional processing sequence can include single frame, stack, post-gradient removal, starless and final. Each stage has a label, image, explanation and ordering. Use a before/after slider only for registered versions with matching framing. For different crops use separate views. Provide keyboard and touch control, including buttons to view either version directly.
- Include related projects by shared object or owner selection, related posts and a normal link to the relevant Reel. The default embed strategy is a linked thumbnail with no auto-playing third-party script.
- Copy link must work in an in-app browser with a visible selectable URL fallback. Provide a short page title, social crop and owner-written alt text per project.

### Journal, equipment and contact

Journal supports field reports, tutorials, reviews and behind-the-scenes posts. A tutorial can link to the actual project and specific rig. A reader should be able to go from “Processing the Pleiades” to that photograph and its sky position.

Equipment pages group components into dated rigs, with photos and practical notes such as the constraints of RA-only guiding. Preserve historical gear references when a setup changes. About should offer a simple email or social link for licensing, collaborations and prints. Use an explicit, visible disclosure beside any future affiliate link.

## 4. Visual direction and accessibility

The images supply most of the colour. Aim for an intimate photographic monograph with a precise observing instrument available a tap away.

- Start with near-black `#090C10`, surface `#11171E`, primary text `#F0F2F4`, secondary `#ADB8C4` and pale blue accent `#A5CDF4`. Validate actual rendered contrast, including text over photographs. Use warm off-white selectively for captions.
- Pair an elegant, readable heading face with a straightforward body sans and tabular numerals for technical details. Use self-hosted licensed fonts or system fallbacks. Keep body text at least 16 px on phones and reading columns around 65 characters wide.
- Make space for the photographs. Prefer quiet dividers, restrained controls and clear typography. Avoid decorative galaxy backgrounds, fake constellations, fluorescent glows, repetitive dashboard cards and animated star particles.
- Use small transitions for focus and panel changes. Honour reduced motion. Keep zoom gestures confined to the active viewer. Preserve browser accessibility zoom elsewhere.
- Test at 360, 390, 768, 1280 and 1440 px, plus phone landscape. Respect safe areas and dynamic viewport height. Primary touch controls should be approximately 44 px or larger. Provide visible focus, a skip link, logical tab order, Escape to close, focus restoration, labelled sliders and informative loading/error messages.
- Every canvas interaction needed to discover a project must also be available in HTML. Provide an accessible list with links and target information. Use descriptive alt text for images and labels in addition to colour for atlas states.

## 5. Sky Atlas specification

### How it should feel

Open to an overview of the celestial sphere with understated outlines of the regions photographed. Let visitors pan freely, zoom into Orion, tap a boundary and see my photograph occupy its actual patch of sky. An opacity slider reveals the underlying survey for comparison. At a wide zoom, small targets remain discoverable through markers and the list. A desktop inspector sits beside the map. Phones use a collapsible bottom sheet that leaves the selected target visible.

### Behaviour

1. Load a documented, permitted HiPS survey with visible attribution. Start with a visible-light survey whose availability, CORS behaviour, maximum resolution, credit string and terms have been checked. Record the identifier in configuration. Clearly distinguish the reference survey from owner work.
2. Load lightweight published footprint metadata before any large image. On overview show outlines or clustered indicators. On selection or a useful zoom level, load the relevant photographic overlay. Fit the selected footprint with space for the UI and avoid unexpected re-centring on unrelated changes.
3. Controls include search, zoom, home, show my photos, show footprints, overlay opacity, optional coordinate grid, full screen where supported, project list and share. A 0% overlay leaves the survey visible. Hiding outlines should have no effect on the actual photograph.
4. Search the local published catalogue first. Include object aliases and identifiers, project titles and constellation names. For the initial release, say “Search my archive” rather than imply universal name resolution. Add external catalogue lookup later with separate labelling and an outage state.
5. When images overlap, present a chooser with dates, thumbnails and focal lengths. Selecting an older attempt must be possible. The selected layer wins. Stage one sharp overlay at a time for launch and keep other footprints visible. Add simultaneous image layers after measuring memory on mobile.
6. Keep navigation reproducible. Example `/atlas?project=orion-wide&ra=83.8&dec=-5.4&fov=14` illustrates the URL format only. Use finite decimal degrees. Normalise RA to [0,360), constrain Dec to [−90,90] and clamp field of view to tested limits. Explicit valid view parameters override automatic fit. Ignore invalid parameters safely. Debounce history replacements during movement and preserve intentional selections for Back.
7. When WebGL, a survey or the overlay fails, keep search, project links and list usable. Offer a retry. If only a photo is missing, keep the survey and footprint. If a public project has been withdrawn, explain its unavailability without exposing private content.
8. Expose the distinction between the catalogue position of a target and the centre of the camera frame. A published image may feature M42, IC 434 and NGC 2024 at once and should have a single matching image footprint.

### Implementation direction

Use Aladin Lite v3 behind a narrow client-only adapter. Pin the tested release and check its actual API, CSS, WebAssembly, WebGL and asset loading requirements. Prefer that library's supported image projection. The documented pattern involves `A.image(url, { imgFormat: 'jpeg', wcs: ... })` and `setOverlayImageLayer`. Verify these against installed types and examples. Keep vendor-specific WCS keys and pixel conventions inside the adapter.

~~~ts
type SkyPoint = { raDeg: number, decDeg: number }
type SkyView = SkyPoint & { fovDeg: number }
type Footprint = { projectId: string, boundary: SkyPoint[] }

interface SkyViewer {
  setView(view: SkyView): void
  fitFootprint(area: Footprint): void
  setFootprints(areas: Footprint[]): void
  selectOverlay(input: VerifiedOverlay | null): Promise<void>
  setOpacity(value: number): void
  onViewChange(callback: (view: SkyView) => void): () => void
  dispose(): void
}
~~~

This is an application contract. Define `VerifiedOverlay` from the validated solution and authorised display asset. Owner-only previews use private access. Load the viewer inside a Next.js Client Component using a browser-only import. Initialise once after its container has dimensions. Clean up listeners, resources and stale image promises on unmount or selection change. Test repeated route changes and development strict mode. A fast A → B → A selection must never display the wrong photograph.

**A real projection is the key acceptance criterion.** A marker, a CSS rectangle, an image rotated over a screenshot or a four-corner approximation with visibly drifting stars does not satisfy it. If a projection cannot be rendered faithfully, display the verified boundary only where valid, explain the limitation in Studio and keep the photograph in the gallery.

## 6. From a Photoshop export to a verified sky layer

### Owner workflow

1. Finish the crop, lens corrections, rotation and image geometry in Siril or Photoshop. Save the original master locally. Export a high-quality sRGB JPEG for the website. Avoid embedding sensitive metadata.
2. Create a draft in Studio and upload the final image. Studio prepares a dedicated atlas JPEG with fixed dimensions, normalised orientation and no crop. Offer **Download image to plate solve** so there is no ambiguity about which file to use.
3. Solve that exact pixel grid locally using a suitable plate solver, for example Siril or ASTAP. Use a local catalogue if keeping the solve offline. Supply approximate coordinates and focal length where useful. Retain the solved WCS header or export a matching sidecar. Document one actually tested workflow, including any image-axis flip introduced by the conversion.
4. Import the solution through Studio. Accept a standard FITS header in a `.wcs` file or extracted FITS header text, and the documented normalised JSON format. A small optional local helper may extract the header from a solved FITS file. Avoid requiring the owner to upload a large FITS master. Use a file picker or drag and drop. JSON editing is a developer fallback.
5. Display the inferred centre, footprint, angular size, orientation, parity and warnings. Blink between survey and photograph or drag opacity. Inspect the centre and stars near each corner. Save verification only after the owner confirms alignment.
6. Publish the image and optionally enable it on the map. If solving fails, publish the gallery project independently. Studio should retain the draft solution and explain exactly what to correct.

N.I.N.A. coordinates from a raw sub can help locate a field. Stacking, trimming, rotation, flipping, distortion correction and resizing can all change the relationship between a pixel and the sky. Reusing an earlier solution without accounting for those changes can put stars in the wrong place.

### WCS handling

WCS means World Coordinate System. It maps pixels into sky coordinates. Preserve the input header privately and expose a minimal, validated representation for display. Prefer a tested astronomy library or a verified conversion tool over custom projection mathematics.

| Data | Required handling |
| --- | --- |
| Asset identity | Bind the solution to the exact atlas rendition ID, digest, decoded width and height. Obtain dimensions from the matched image if a header-only file lacks them. Check declared dimensions if present. |
| Frame and units | Document the supported celestial frame, projection, axis ordering and units. Start with equatorial ICRS TAN in degrees. Convert other frames with a tested library or flag them as unsupported. |
| Reference | Preserve CRVAL1/2 and CRPIX1/2. The reference pixel can be off-centre. Derive the actual centre by projecting the image centre. |
| Linear part | Retain CD matrix or correctly normalise PC with CDELT. Detect ambiguous, singular or nonfinite transforms. Preserve handedness. |
| Distortion | Detect SIP, PV/TPV and other distortion information. Use only tested render paths. Never silently discard distortion and call the result verified. |
| Derived geometry | Sample along all four edges on the sphere. Handle RA wrap, high declinations and image parity. Use spherical containment or viewer-native geometry for selection. |
| Provenance | Store solving tool, import time, verification time, solution version and warnings. Exclude private headers, GPS, usernames, local paths and observer details from public responses. |

FITS reference pixels conventionally use one-based centres. Account for the browser origin and vertical direction exactly once. The launch path uses a fixed atlas asset with no automatic image CDN resizing, cropping or reorientation. Displaying it at a different CSS size is safe if the viewer still receives the correct intrinsic grid. If a future pipeline rescales the solved file, transform the WCS using tested pixel-centre conventions or solve the new asset again.

A replacement photo creates a new rendition and requires fresh verification. Keep the live image and its live solution paired until the new revision is published. Editing a caption alone should preserve the verified placement.

For distorted wide fields, provide a documented local reprojection path to a supported grid or a later tiled HiPS workflow. A nightscape with a terrestrial foreground should normally remain gallery-only. Comets need a dated observation and a star-aligned background for a conventional static overlay.

### Proof and validation

- Build a deterministic fixture offline using a known WCS, an asymmetric pattern of points, a non-square image, a rotation and an independent reference set. Generate expected celestial coordinates with an independent tool such as Astropy. Commit the small fixture, expected results, provenance and regeneration instructions. Use a plain local reference layer or projected reference markers when the external survey is unavailable.
- Label the fixture “Synthetic alignment test” and restrict it to development and test modes. Do not represent generated points as owner photography. Do not enable fixtures in a production build when configuration is missing.
- For a clean TAN fixture, aim for a pixel-to-sky-to-pixel round trip below 0.1 source pixel and alignment to independent references within one displayed CSS pixel at a stated viewport and zoom after settling. Record the test method and actual residuals. A round trip alone cannot detect two matching mistakes.
- Cover the centre and at least four peripheral marks. Test RA wrap near 0°, flipped parity, an off-centre reference pixel, mismatched dimensions, unsupported distortion, malformed input and stale solution binding. Test visibly at two zoom levels and after panning.
- Before claiming real-sky accuracy, use one owner-approved final export and a matching solution. Check at least five recognisable unsaturated stars distributed over the frame against an independent reference. Record the reference, scale, residuals or manual inspection limits and any systematic edge drift. Keep this gate open if real data is unavailable. A synthetic pass is useful evidence of the software path only.

## 7. Private Studio and routine publishing

Use a single-owner dashboard under `/admin`. A form should guide routine updates. The owner should never have to edit a schema file or run a terminal command to publish.

| Studio section | Actions |
| --- | --- |
| Dashboard | New project, continue draft, recent edits, missing alt text, failed media, unverified map candidates |
| Projects | Create, duplicate metadata, edit, preview, publish, unpublish, archive and restore |
| Media | Upload, check processing, choose crops, set alt text and credit, inspect references, replace safely |
| Sky Atlas | Import WCS, inspect fit, confirm, hide layer or retry |
| Journal | Edit Markdown with a toolbar, preview, insert approved images, link projects, publish |
| Equipment | Add a component, group items as a rig, retire a setup while preserving project history |
| Homepage and settings | Select hero, mobile crop, featured order, display name, biography, contact, links and sharing defaults |

### Project editor

- **Story** covers title, slug, description, objects, categories, date, optional public location and journal links.
- **Images** covers main photo, thumbnail focal point, social crop, alt text, credit, optional processing stages and before/after pair.
- **Acquisition** covers session rows, gear preset, actual focal length and aperture, accepted frame groups, filters, ISO or gain, optional temperature, guiding and notes.
- **Processing** covers ordered steps, software, lessons, optional article and Instagram links.
- **Atlas** covers preparation, solve import, visual check and opt-in visibility.
- **Review** shows a desktop and phone preview, missing requirements, changes since publication, visibility and a prominent Publish button.

Use clear save feedback and recoverable drafts. Show pending changes when leaving. Prevent a stale tab from silently overwriting a newer revision. Support keyboard reordering and buttons as alternatives to dragging. Validate required fields at publication. Drafts may be incomplete.

**Example publishing rehearsal** — Create “Pleiades”, select M45, add a final export and alt text, choose the gear, add accepted exposures, preview and publish. It should immediately become searchable in the gallery. Later import the matched solution and enable the atlas layer. Next week replace the edit without changing the permalink. The earlier live revision remains intact during editing. No code changes or rebuilds are involved.

The image may go live when the public metadata and approved main rendition are ready. Atlas visibility additionally requires a verified solution tied to the active asset. If the owner explicitly requested an overlay but it is invalid, offer “Publish gallery only” with a clear summary. Never quietly publish the unverified layer.

## 8. Architecture and repository

Choose one application with clear boundaries. Keep hosting costs modest for a personal site. Do not introduce a second web server or a separate job system until there is a measured need.

| Concern | Default | Purpose |
| --- | --- | --- |
| Web | Next.js App Router, strict TypeScript | Server-rendered public content, interactive islands, protected mutations |
| UI | Tailwind CSS, selected shadcn/ui primitives, CSS transitions | Accessible forms, dialogs, menus and custom photographic layouts |
| Motion | Optional Motion library | Only for interactions that justify the bundle |
| Atlas | Pinned Aladin Lite v3 via a small adapter | Camera, projection, survey, image layers and footprint rendering |
| Backend | Supabase Postgres, Auth and Storage | Structured metadata, owner sign-in, media and access policies |
| Validation | Shared runtime schemas such as Zod, plus database constraints | Consistent parsing and helpful errors at trust boundaries |
| Media | Sharp in a Node-compatible runtime, versioned renditions | Orientation, colour conversion, resizing and metadata removal |
| Writing | Database-backed Markdown with safe rendering | Owner editing without code execution or builds |
| Tests | Vitest or the repo equivalent, Playwright, database policy tests | Astronomy maths, publishing integrity and real-browser workflows |
| Hosting | Vercel plus Supabase as a proposed deployment target | Separate local, preview and production settings. Verify limits before deployment |

Use server components for public data and text. Keep image viewer, atlas, editor controls and comparison slider as narrowly scoped client components. Reuse the same application-level project model in fixture and database modes. Validate every server mutation. No need for a public GraphQL API or an additional CMS in the first release.

### Suggested layout

~~~text
src/
  app/
    (public)/              Home, gallery, atlas, journal, gear, about
    admin/                 Sign-in, editor and protected previews
    api/                   Only endpoints needed by clients and file handling
  components/              Shared controls, typography, media and navigation
  features/
    atlas/                 Adapter, state, layers and fallbacks
    projects/              Public detail, gallery and capture logic
    studio/                Authoring, validation and publication
    journal/               Safe Markdown and project references
    equipment/             Gear and rig snapshots
  lib/
    astronomy/             WCS parsing, transforms, fixture verification
    data/                  Public read model and private repositories
    media/                 Renditions, validation and asset references
    supabase/              Browser and server clients, permission helpers
    config/                Environment parsing and runtime defaults
supabase/
  migrations/              Versioned SQL, constraints, indexes and policies
  tests/                   Role-based database and storage checks
tests/
  fixtures/                Synthetic local-only data and expected coordinates
  e2e/                     Browser journeys
scripts/                   Optional offline fixture generation and WCS tools
docs/                      STATUS, OWNER_GUIDE, ATLAS, DEPLOYMENT
~~~

### Local configuration

Provide `.env.example` with placeholders only. For an existing project respect its naming conventions. Example variables follow.

~~~dotenv
CONTENT_MODE=fixtures
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
~~~

Keep fixtures explicitly opt-in and restricted to development or an isolated test harness. In production require database mode and valid configuration. Use a server-only credential only if a specific privileged operation requires one. Never include secrets in `NEXT_PUBLIC_*`, telemetry, logs, fixture JSON or browser responses. Store owner membership in the database. Client-side checks are for UI convenience only.

Document the exact tested commands for Windows PowerShell and a POSIX shell. Provide scripts for `dev`, `lint`, `typecheck`, `test`, `test:e2e` and `build`. Include a local Supabase path for M2 onward, with prerequisites and a non-production owner bootstrap. Distinguish a fixture demo from a database-backed end-to-end run.

## 9. Data model and publication rules

The following entities specify responsibilities. Combine closely related fields when it reduces complexity. Use migrations, UUID keys, foreign keys, timestamps, intentional deletion rules, unique canonical slugs and meaningful indexes.

| Entity | Important fields and relationships |
| --- | --- |
| `site_owners` | Auth user ID, active flag. No self-enrolment or browser role changes |
| `site_settings` | Published identity, links, hero project, mobile asset, ordered featured references, sharing defaults |
| `projects` | Stable ID, slug, live revision ID, draft revision ID, archived time, first publish time, concurrency token |
| `project_revisions` | Project ID, title, summary, story, public location label, capture range, cover and social asset IDs, alt, credit, ordered processing notes, optional Reel URL |
| `objects` and `revision_objects` | Catalogue name, aliases, type, constellation, optional verified ICRS position, display order and many-to-many links |
| `sessions` | Revision ID, local observation date, time zone when known, rig snapshot, actual lens settings and optional notes |
| `exposure_groups` | Session ID, filter, exposure seconds, accepted light count, optional captured count, ISO or gain, optional offset and temperature |
| `equipment` and `rigs` | Component kind, make, model, owner notes, usage dates, rig membership and retirement state |
| `media_assets` | Private source key, owner, dimensions, digest, processing status, media kind and creation time |
| `renditions` | Asset ID, version, purpose, dimensions, format, colour space, storage key, checksum and readiness |
| `processing_stages` | Revision, order, label, rendition, annotation, optional registered comparison pair |
| `sky_solutions` | Immutable atlas rendition ID, digest, validated WCS, boundary, centre, verification status, date and private provenance |
| `revision_placements` | Revision, solution, enabled flag. Share a verified solution across caption-only edits |
| `posts` and `post_revisions` | Type, slug, author-visible draft, published revision, safe Markdown, cover, related projects and equipment |
| `slug_redirects` | Former slug and current content identity, with loop protection |

Keep private notes, original object keys, raw headers and precise location data outside every public projection. Prefer omitting precise terrestrial coordinates altogether. Reference previous gear by stable ID and retain the session's snapshot so a later gear edit does not rewrite history.

### Counting and calculation

- Integration for a project is the sum of `accepted_light_count × seconds_per_light` for included science exposures across its sessions. Exclude rejected subs, darks, flats, bias and duplicate processing exports. Keep seconds as a numeric value and format only at display time.
- Test with **fictional fixture values** of 60 × 60 seconds and 30 × 120 seconds. Expect 7,200 seconds, shown as 2 h. Reject fractional or negative frame counts, zero exposure duration and accepted counts above a known capture count. Missing records mean “unknown”. If only part of a project has known exposure, label its subtotal or hide it.
- If the same data produces several edits, retain the same project or explicitly link the original acquisition group. Omit lifetime integration where duplicate data cannot be excluded. Count published projects separately from unique targets and distinct constellations.
- Never sum overlapping rectangles to estimate sky coverage. Defer that statistic until the union of verified footprints can be computed with a documented spherical method such as MOC/HEALPix. Label the result as an estimate and state the resolution.

### Publishing operation

1. Verify the owner session, expected draft version and all linked resources. Validate safe text, canonical slug, approved image, descriptive alt text and selected visibility.
2. Prepare immutable media versions before switching the live pointer. A failed upload or conversion leaves the existing release intact.
3. In one database transaction validate reference ownership, activate the intended revision, update public fields and eligible placement links, and record the publish time. Make repeat submissions safe. Prevent selecting a revision owned by a different project.
4. Refresh affected public reads including home, gallery, detail, atlas manifest, social metadata, journal links and sitemap. Start with uncached reads where simplicity or immediate withdrawal matters. If caching is added, document invalidation and retry behaviour.
5. Discarding a draft leaves the published page intact. Unpublishing removes public access to the project and its exclusive media. Preserve drafts and history for an owner restore. Keep shared media if another published item still references it. Confirm destructive deletes and never automatically purge the only copy.

Use stable permalinks. Changing a published slug should retain an old-to-new redirect if the destination remains public. Return an ordinary unavailable page for drafts or archived entries. Do not include private titles in redirects or error text.

## 10. Media, security and operational safeguards

### Image pipeline

- Keep CR3, large TIFF/PSD masters, FITS stacks and originals in the owner's existing archive. The site can run from final JPEG or PNG exports. Avoid assuming the web host can process arbitrarily large raw files.
- Upload directly to a private storage bucket with owner-scoped permission or short-lived authorisation. Validate actual decoded file type, pixel count, dimensions and byte size. Set documented, tested limits and reject oversized inputs with an actionable message. Never trust filenames or MIME strings alone.
- Process orientation before resizing. Convert to sRGB, remove private EXIF, GPS, IPTC and XMP fields, and preserve appropriate colour handling. Verify a real exported image visually. Watch for crushed shadow detail, faint gradients, star ringing and colour shifts.
- Generate sensible widths, initially around 480, 960, 1600 and up to 2560 px for display. Never upscale. Prefer optimised WebP or AVIF where quality passes inspection, with a JPEG fallback. Keep the dedicated atlas JPEG fixed and independent. Offer an optional owner-approved higher-resolution viewer rendition.
- Use dedicated social crops, e.g. 1200 × 630. Explicitly confirm framing so a wide Orion image does not lose one of its subjects. Avoid automatically adding watermarks to an atlas layer.
- Serve approved derivatives via stable, versioned, first-party URLs that verify a current public reference before issuing bytes or short-lived access. Keep storage private by default. Set appropriate CORS and content type for atlas textures. Do not let an image proxy fetch arbitrary upstream URLs.
- A revoked URL may still have cached copies or outstanding short-lived grants. Define the access window, minimise caching where needed and test expiry. Explain to the owner that already downloaded copies cannot be recalled. Document retry and cleanup of abandoned uploads.

### Permissions

Disable public registration. Provision the owner deliberately and provide a recovery procedure. Protect routes, server actions, API endpoints, storage and database tables independently. Enable RLS on exposed tables. Use least-privilege grants, narrow public views or queries, and avoid views that bypass intended policies. Test direct access with real role contexts.

| Operation | Anonymous visitor | Signed-in non-owner | Owner |
| --- | --- | --- | --- |
| Read published fields and approved public images | Yes | Yes | Yes |
| Read drafts, private notes, raw headers or source files | No | No | Yes |
| Upload, edit, reorder, publish or archive | No | No | Yes |
| Grant owner status through the website | No | No | No |

Never rely on a hidden URL or browser-supplied owner ID. Verify the authenticated identity on the server. Keep sensitive sessions out of caches. Validate same-origin state-changing requests, use secure session handling and rate-limit login and sensitive mutations. Sanitise article Markdown and links, reject unsafe URL protocols, disable executable MDX and arbitrary HTML, and restrict uploads to approved formats. Derive a narrow content security policy from tested viewer, storage and survey requirements.

Document the survey provider's attribution, external network requests and applicable terms separately from the site code licence. Check the exact Aladin release, dependencies, fonts, datasets and imagery rights before public deployment or commercial use. Keep provider credits readable on mobile. No trackers, third-party social embeds or local geolocation prompts by default.

### Reliability

- Distinguish upload failures, processing failures and failed publication. A retry must not create duplicate data. Preserve the draft on validation or network failure.
- Back up database content and media separately. Document a restore rehearsal outside production and keep independent copies of the owner's exports.
- Monitor storage, image transformations, bandwidth and failed requests. Record likely bottlenecks and limits for the selected plans. Avoid claims that hosting will always be free.
- If the current hosting runtime cannot process the chosen export size reliably, cap upload size and supply an owner-friendly export preset before adding a worker or paid infrastructure.

## 11. Performance, sharing and discovery

- Keep public page content readable before client-side JavaScript loads. Server-render titles, captions and links. Keep the atlas module, admin editor and WebAssembly off unrelated routes. Confirm by inspecting the actual network waterfall.
- Reserve image aspect ratios to prevent layout shifts. Prioritise only the main image above the fold. Use responsive image sizes, lazy loading below the fold and a small atlas manifest. Avoid fetching the whole collection at full resolution.
- Aim for mobile LCP ≤ 2.5 s, CLS ≤ 0.1 and INP ≤ 200 ms on ordinary content pages at the 75th percentile when field data exists. Record lab metrics with device and network settings separately. For the atlas, measure shell visibility, time to first usable view, overlay load and memory after repeated navigation.
- Give each public project and article a descriptive title, canonical link, summary, Open Graph image and appropriate structured data based on confirmed fields. Provide an XML sitemap of public content and exclude private pages, parameter duplicates and drafts. Use a stable canonical project URL for Instagram.
- Provide a first-party 404 and an accessible retry state. Test a shared link in a fresh browser with no session. Prefer visible share links when the Web Share API or clipboard is unavailable.
- Optimise for a visitor opening a single link from Instagram. Avoid a mandatory splash screen, login, tutorial or audio. A simple gallery visit should incur zero sky survey tile requests.

## 12. Test matrix

Write automated tests for deterministic behaviour and record manual checks for hardware, colour and genuine sky alignment. Test both successful and denied cases.

| ID | Scenario | Expected evidence |
| --- | --- | --- |
| A01 | Enter gallery, open project, explore its sky region, go back | Same photograph, original filter and scroll position |
| A02 | Open two nearby or overlapping projects by URL | Correct footprint, date and photo, with an explicit chooser |
| A03 | Toggle opacity and pan or zoom | Underlying survey remains visible at zero. Alignment remains stable at both zooms |
| A04 | Test rotated, mirrored, non-square and wraparound fixtures | Independent reference comparisons and pixel errors recorded |
| A05 | Import bad header or wrong rendered dimensions | Friendly error, map visibility blocked, gallery draft retained |
| A06 | Disable WebGL or block survey requests | Accessible project list works and page remains usable |
| A07 | Replace an image, edit caption, publish and unpublish | Only geometry changes invalidate placement. Prior live version survives failed publish |
| A08 | Request a draft via URL, database API, storage and social metadata | No private content or source URLs returned to anonymous or non-owner clients |
| A09 | Publish, reorder, feature and remove a project | Correct public views update without a code edit, restart or rebuild |
| A10 | Enter multiple sessions, zero or unknown counts and duplicated versions | Valid totals computed once. Unknown values handled honestly |
| A11 | Open a malicious Markdown link or upload a disguised file | Content rejected or inert. No script execution or remote fetch |
| A12 | Inspect downloaded display, social and sky renditions | No GPS or sensitive metadata. Expected colour, crop and dimensions |
| A13 | Navigate with keyboard only, touch, reduced motion and screen reader | Meaningful controls, focus recovery, readable content and equivalent HTML navigation |
| A14 | Test old slugs, broken links, failed uploads and concurrent edits | Safe redirects, recoverable drafts, no silent overwrite |
| A15 | Run a production build with no real images | No fake portfolio, fixtures, leaked keys, empty menu items or public admin data |
| A16 | View a genuine solved image at centre and corners | Residual evidence, source and acceptance judgement, or explicitly marked pending |

Use a deterministic local test mode for CI. Run a separate opt-in live survey smoke test and report whether it ran. Never convert an unavailable external service into a passing alignment check. Where practical test Chromium, Firefox and WebKit, then verify a physical phone and Instagram's in-app browser before launch.

## 13. Build sequence and exit criteria

Use each milestone as a bounded Codex task. The first run covers M0 and M1 together. Do not spend the first session implementing every settings page.

### M0 · Repository and foundation

- [ ] Inspect existing code and preserve it. Set up the pinned toolchain, app shell, base styles, accessible navigation and scripts.
- [ ] Establish a public repository interface and development-only fixtures. Include a synthetic solved field, overlapping second observation and a gallery-only example. Mark all demo material clearly.
- [ ] Create README, `.env.example` and `docs/STATUS.md`. Include install, run, test and troubleshooting steps. A developer can start locally without an account.

**Exit** — A fresh local checkout can display the shell and fixture data. Lint, type checks and a minimal test run produce recorded results.

### M1 · Prove the sky overlay

- [ ] Build a minimal working gallery, one project view, two-way navigation and a direct atlas link. Use the real adapter and reference markers before adding extensive styling.
- [ ] Demonstrate an image projected by WCS, a matching footprint, controls, opacity, overlap selection, state restoration and a graceful fallback.
- [ ] Include the independent fixture tests from section 6. Capture a phone and desktop view plus a centre and edge comparison when the browser can render the viewer. Document the tested vendor versions, CORS behaviour, coordinate conventions and asset requirements in `docs/ATLAS.md`.
- [ ] Test live survey access separately. If network or GPU access fails, finish all possible local work and provide exact reproduction steps. Report which parts have actually rendered.
- [ ] If a matched owner file is available, validate it locally. Otherwise document how to add one privately and mark A16 pending. Keep real files out of version control unless explicitly approved.

**Exit** — The first review can distinguish working projection from a placeholder. A rendered synthetic overlay with recorded independent checks proves the technical path. Without a rendered overlay, record a partial milestone. A real photograph is a separate prelaunch gate.

**Review output** — Give the local URL, a short click-through script, modified files, test results, known limitations and the recommended next action. Pause here on the first run.

### M2 · Persistent owner publishing

- [ ] Add local Supabase migrations, owner provisioning, tested RLS and protected Studio routes. Replace public fixture data with the real repository in database mode.
- [ ] Implement the project editor, session groups, media pipeline, draft preview, publication transaction, revision history, unpublish and restore.
- [ ] Implement solution import, private verification preview, atlas opt-in, version binding and gallery-only publication. Use the same adapter in Studio and the public map.
- [ ] Prove the Pleiades publishing rehearsal from section 7 in a disposable local database using labelled sample data. Test anonymous access directly.

**Exit** — The owner can create, publish, revise and remove a photo and its sky layer without modifying the source or deploying. Run A05 and A07–A12 plus relevant regression tests.

### M3 · Public portfolio and visual refinement

- [ ] Complete Home, Gallery, project stories, comparison stages, related work, image zoom, filtering, links and owner-controlled homepage ordering.
- [ ] Finish responsive atlas search, touch controls, accessible list, error recovery, layer loading and URL behaviour. Preserve framing across phone and desktop.
- [ ] Review real approved images where available. Verify shadow detail, composition, legibility and browsing speed on a phone.

**Exit** — A visitor can discover a target from Home or a shared link, inspect the capture and navigate between its capture notes, photo and sky location. Verify A01–A06 and A13.

### M4 · Writing, equipment and owner handoff

- [ ] Implement Journal, tutorials, Equipment, About, contact, credits and privacy with editable Studio sections.
- [ ] Add search metadata, social previews, sitemap, redirects, data export or backup procedure and a plain-language owner guide.
- [ ] Rehearse adding a new rig without changing old projects and writing an article linked to more than one image.

**Exit** — All routine content can be managed from Studio. Hide optional sections until content exists. Verify A09–A15 and update the documentation.

### M5 · Release candidate

- [ ] Run the full matrix, inspect production bundles and confirm that fixture paths, admin data, raw headers and storage secrets are absent from the public site.
- [ ] Verify at least one genuine owner image against the survey. Test placement after resizing and phone rotation. Record A16 with the owner's review.
- [ ] Confirm identity, domain, contact details, approved photographs, real capture notes, rights, external provider terms, deployment configuration, plan limits and backup restoration.
- [ ] Prepare `docs/DEPLOYMENT.md` with preview, migration, post-deploy smoke test and rollback steps. Keep production publication a separately authorised action.

**Exit** — Each gate has evidence or is listed as outstanding. Report any missing credentials, devices, data or permissions explicitly. Do not describe the real atlas as launch-ready until genuine alignment is verified.

## 14. Documentation and continuation

### Owner guide acceptance checklist

A non-developer should be able to follow `docs/OWNER_GUIDE.md` to do the following.

- Sign in and recover access. Add a project, select equipment and record multiple nights of accepted exposures.
- Prepare a suitable sRGB export, download the exact map rendition, solve it with the tested local tool, import its solution and recognise an upside-down or misregistered overlay.
- Publish gallery-only work, add a verified map layer later and share a stable URL to Instagram.
- Replace an edit, recover a prior version, retire old gear, reorder the home page, add an article and temporarily withdraw an image.
- Understand which files are public, what stays private, what must be backed up and what to do when a solve or upload fails.

### Next-session prompt

> Read this project brief and docs/STATUS.md, inspect the current repository and reproduce the last known working state. Implement the next unfinished milestone, beginning with any unresolved dependency that affects it. Preserve earlier acceptance tests, run the new tests and update the status log. Report what I can now do in the browser, how to verify it and what is still pending. Keep external publication and paid actions out of scope.

### Future options, in priority order

1. **Then and now** — Compare two imaging attempts at the same object with dates, gear changes and separate integration times. Reproject both to a common grid before offering a registered comparison.
2. **Framing simulator** — Put the R6 and a selectable focal length over the atlas, rotate the rectangle and compare a potential telescope. Use actual sensor dimensions and effective focal length. For a rectilinear lens compute each field angle as `2 × atan(sensor_dimension / (2 × focal_length))` and convert to degrees. Label the result approximate.
3. **Sampling and integration tools** — Show approximate arcseconds per pixel as `206.265 × pixel_pitch_µm / focal_length_mm`. State assumptions for any exposure comparison. Avoid universal promises about image quality.
4. **Archive exploration** — Optional constellation boundaries, period filters, verified unique coverage, wishlist and an opt-in remote plate-solving queue with clear privacy and cancellation controls.
5. **Audience and income** — Start with a licensing enquiry and clearly disclosed equipment links. Add wallpapers, print interest, learning resources or a store only when there is demand. Keep the public gallery accessible.

## 15. Primary implementation references

Use these starting points and verify behaviour against the exact releases installed. Record the tested versions and survey attribution in the repository.

- [Aladin Lite repository and licence files](https://github.com/cds-astro/aladin-lite)
- [Aladin Lite image constructors and WCS example](https://cds-astro.github.io/aladin-lite/A.html) and [viewer layer API](https://cds-astro.github.io/aladin-lite/Aladin.html)
- [Siril plate solving](https://siril.readthedocs.io/en/stable/astrometry/platesolving.html)
- [Astropy WCS transformations and conventions](https://docs.astropy.org/en/stable/wcs/index.html)
- [Next.js lazy loading and client-only components](https://nextjs.org/docs/app/guides/lazy-loading)
- [Supabase Postgres row-level security](https://supabase.com/docs/guides/database/postgres/row-level-security) and [Storage access control](https://supabase.com/docs/guides/storage/security/access-control)

**Definition of success** — I can finish a photograph after a night in Malaysia, upload it, write its story, confirm where it belongs among the stars and share one link. A visitor can follow that link from a phone, understand the photograph and explore the patch of sky I captured.
