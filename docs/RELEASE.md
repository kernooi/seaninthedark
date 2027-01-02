# M5 release candidate · 2 January 2027

The owner approved the existing photos, capture notes and About and Guide copy. Domain, contact details, social links and display name review were deferred at the owner's request. No publication or indexing change was authorised. [Deployment and recovery](DEPLOYMENT.md) lists the follow-up steps.

## Follow-up checks

GitHub reported success for Vercel deployment 710fe4e. The hosted checks verified 16 public pages, sign-in protection, canonical links, noindex, live DSS2 and the delivered image renditions. Hosted Supabase showed one confirmed active owner, email authentication enabled, registration and anonymous sign-in disabled, and a private Studio bucket. The database reported 12 MB and the bucket had eight objects totalling 22 MB. Account-specific quotas and billing require dashboard access.

After the owner reported an iPhone Chrome reload during map exploration, the phone layout switched to a lightweight renderer. WebKit with an iPhone 13 profile completed 24 photograph switches with zoom and rotation. Chrome simulated ten two-finger pinch and pan cycles, orientation changes and fallback after survey loss. The same centre and four corner-region comparisons peaked at zero whole-pixel shift for both phone orientations. Six per-photo projection tests bring the unit suite to 62. Browser emulation cannot establish real iPhone memory behaviour.

The owner-only backup endpoint passed a production-build ZIP round trip with simulated private storage, including a source, derivative and processing stage. An anonymous request was denied. A separate recovery project does not exist yet.

The [STScI data use policy](https://archive.stsci.edu/publishing/data-use) specifies CC BY-NC-SA 4.0 for DSS, separate from the CDS HiPS ODbL terms. Keep the survey credits and original rights notices. Do not use the survey for commercial activity without appropriate rights.

## Original M5 test record

Production build, lint, type generation, TypeScript, 56 unit tests and the production route check passed. The production dependency audit reported zero known advisories. Prisma reported four migrations applied and no schema drift. The browser runs used Chrome on Windows, including simulated touch, reduced motion and software WebGL.

| Check | Evidence |
| --- | --- |
| A01–A02 | Filter and scroll restoration, overlapping projects, URL history, explicit camera state and delayed image handling passed in the fixture browser suite. Production Sky Gallery search, fallback and sharing passed. |
| A03–A04 | Six synthetic reference stars had maximum errors of 0.523 display pixels on desktop, 0.779 after zoom and pan, and 0.475 in the mirrored frame. Geometry unit tests cover rotation, parity, aspect and coordinate wrap. Live DSS2 tile access passed. |
| A05 | Invalid solutions, mismatched bindings and dimensions, failed automatic matching and gallery-only fallback covered by unit tests. |
| A06 | Missing WebGL, survey outage, image retry and HTML navigation passed. |
| A07–A08 | Hosted rollback tests checked revision preservation, caption updates, failed replacement, owner and non-owner access, anonymous grants, storage policy predicates, private sources and publication fields. Signed-out export returned 401 and private previews returned 404. End-to-end private draft access with separate real accounts and actual bucket bytes remains a preview check. |
| A09–A10 | Hosted reorder, publish, withdrawal and deletion exercises passed. Unit tests cover exposure totals, rejected frames, unknowns and zero. A rig change left previous project revisions intact. |
| A11–A12 | Safe Markdown, inert script links, disguised files, orientation and metadata tests passed. All 24 built-in photo derivatives lacked EXIF, XMP and IPTC. The published Studio display and atlas copies measured 2560 × 1642 and social JPEG 1200 × 630. All three were sRGB and lacked these metadata blocks. |
| A13 | Keyboard, focus return, touch, pinch, wheel and rotation tests passed. Axe reported no WCAG 2.0/2.1 A or AA violations on Home, Gallery, Orion, Sky Gallery, Guides, About or sign-in at 390 × 844. Physical phone performance and manual screen-reader navigation remain open. |
| A14 | Mock production browser rehearsal checked article renames, links, contact publishing and export. Hosted stale edit rejection and reserved addresses passed. Simulated failures and invalid uploads were checked. |
| A15 | Empty database production rehearsal passed. Release scan checked 28 browser JS/CSS assets and 16 sitemap pages for fixture markers and private values. Public markup checks found no raw headers, draft identifiers or source paths. The initial mobile image payload measured 395,074 encoded bytes in the local run. The homepage loaded one feature image initially and a second on keyboard navigation. |
| A16 | The owner visually confirmed the Orion alignment. Live survey measurements below passed across all three layouts. |

## Orion against live DSS2

The test used the owner's corrected [Orion JPEG](../public/sky/orion.jpg), 2560 × 1640, SHA-256 `3045ed18987e2fe3ded2ddbb00ac2c81b5f7f5d7d6c919db08d329b6512ac633`. See [calibration and attribution](ATLAS.md). The independent visual reference was the [CDS DSS2 colour survey](https://alasky.cds.unistra.fr/DSS/DSSColor/properties). No fabricated stars were used for this comparison.

The first desktop-to-portrait resize pushed all four corners outside the viewport. The viewer now waits for Aladin's canvas resize before fitting the frame and respects deliberate manual camera movements. The repeated run kept all four corners visible in every layout.

The [browser script](../scripts/check-survey.mjs) captures the same view at 0% and 100% opacity. The [measurement](../scripts/measure-survey.py) compares local contrast at the centre and in four patches centred 62% of the way toward each successive corner, avoiding the outline. It searches ±5 pixels in both axes. Acceptance requires correlation above 0.25 and displacement at most 1.5 pixels in each sampled region.

| Viewport | Centre | Corner 1 | Corner 2 | Corner 3 | Corner 4 | Largest measured shift |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1440 × 900 | .575 | .487 | .354 | .547 | .561 | 0 px |
| 390 × 844 | .427 | .489 | .404 | .573 | .566 | 0 px |
| 844 × 390 | .664 | .536 | .348 | .508 | .569 | 0 px |

These are whole-pixel correlation peaks in rendered browser views. The test supports visual alignment at the measured scales. It cannot certify subpixel accuracy, the extreme boundary, every other photo or every possible zoom. The local captures remain under the ignored .cache/survey directory.

## Outstanding before public release

- Full recovery requires a separate hosted restore target, database backup and corresponding private bucket files. The in-transaction rehearsal round-tripped eight application tables and checked live links and storage metadata. It did not restore Auth, policies or object bytes from an independent backup.
- Verify owner recovery, actual host configuration, plan quotas, retention, billing and representative uploads on the target host. No authenticated hosting management session or separate recovery environment was available.
- Review on a physical phone and with a screen reader. Validate the approved domain, contact channels and privacy notice when ready. Keep indexing off until approved.
- The [source notices](../src/app/notices.txt/route.ts) identify the live survey, catalogue, fonts, icons and Aladin Lite 3.9.5. Review any commercial use separately with the rights holders.
