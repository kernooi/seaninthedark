# Atlas implementation and verification

## Mobile Sky Gallery

The iPhone and touch layout uses a bounded TAN projection without Aladin or a WebGL context. It requests a [HiPS2FITS cutout](https://alasky.cds.unistra.fr/hips-image-services/hips2fits) of the same live CDS DSS2 colour survey after movement settles. The browser sends the viewport WCS and survey ID, never the photograph. The cutout's long side is limited to 1024 pixels. A projective transform uses the photograph's calibrated tangent plane. The selected photograph takes priority among up to three visible layers. At wide zoom levels, use the archive list to select any remaining photograph.

Run the mobile checks in [Deployment](DEPLOYMENT.md). The WebKit exercise uses a phone viewport. A real iPhone Chrome session is needed to confirm whether the reported tab reload has stopped.

## Desktop Sky Gallery

The main route is `/gallery/sky`. Legacy `/atlas` links retain their query parameters. All six public photographs are placed on the live DSS2 survey using Aladin Lite. The map uses a stereographic display. The photographic layers themselves use gnomonic (TAN) grids. The slider applies to all six layers. The survey is optional in the layers panel. The separate synthetic demo retains its original orthographic display and single-layer comparison behaviour.

The source PNGs contained no embedded plate solutions. The six published WebPs were measured locally. Bright point sources were matched to the [HYG 4.1 catalogue](https://github.com/astronexus/HYG-Database/tree/main/hyg) using triangle shapes around the expected fields, followed by a robust fit of the tangent point, two-dimensional pixel scale and orientation, two radial coefficients and two tangential coefficients. Catalogue rows were split for the final refinement. Identification and the initial estimates used the same catalogue. The reference sample is not an independent survey.

`scripts/plates.json` records those fits for the exact input byte hashes. Run `node scripts/prepare-sky.mjs` to regenerate the corrected map JPEGs and `src/lib/data/sky.json`. It applies the forward distortion model when sampling each output pixel from the input, keeps a centred rectangle inside the measured source, and converts the pixel transform to FITS orientation. It does not solve new photos. Source replacements require a new calibration. The sky route verifies the dimensions and SHA-256 of each JPEG before mapping it. No original files are served from the source directory.

After resampling, catalogue stars from the held-out group were checked against local maxima in the JPEGs. These are summary statistics for detected matches within two pixels, excluding the outer ten pixels. The samples in `tests/fixtures/catalogue.json` are a spread of subpixel matches for regression tests, with catalogue coordinates adapted from HYG 4.1 by David Nash, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Residuals are measured in JPEG pixels.

| Frame | Matches | Median | 90th percentile | Square degrees |
| --- | ---: | ---: | ---: | ---: |
| Rho Ophiuchi | 32 | 0.19 | 0.37 | 66.68 |
| Orion Complex | 57 | 0.17 | 0.58 | 58.52 |
| Andromeda Galaxy | 12 | 0.12 | 0.31 | 29.41 |
| Lagoon & Trifid | 13 | 0.26 | 0.63 | 26.42 |
| The Pleiades | 14 | 0.15 | 0.60 | 21.80 |
| Rosette Nebula | 5 | 0.20 | 0.44 | 15.50 |

Coverage uses the union of the displayed photographic footprints on the full sphere, regardless of zoom, layer visibility or survey availability. Straight TAN edges lie on great circles. The calculation clips each new polygon against earlier footprints, sums solid angles of the remaining triangles, and divides by 4π. These six frames are disjoint. Independent numerical integration of their gnomonic area elements gave 218.33 square degrees, about 0.53% of the sky. This is an estimate based on the calibrated, slightly trimmed frames.

## Automatic Studio alignment

On a new upload Studio compares bright points in the map JPEG against a [server-side HYG index](../data/README.md). It groups candidate triangles by position, scale and orientation, fits a tangent projection, then estimates radial and tangential lens distortion. The search targets roughly 2–20 degree diagonal fields. One third of detections are reserved for checking the result. At least eight additional matches must span all four quadrants with a median error of at most one pixel, with a higher minimum for crowded images. This is a consistency check using the same catalogue.

Only a successful check produces a corrected map JPEG and a solution bound to its digest. Publication stays separate. Small fields, panoramas, strong distortion and images with few visible stars may remain gallery-only. Run the automatic alignment tests with `corepack pnpm exec vitest run tests/unit/auto.test.ts`.

## Importing a Studio solution manually

The owner downloads the exact fixed JPEG that Studio generated after orientation and sRGB conversion. Use a local plate solver on that file. Import extracted primary header cards (lines or 80 characters each) or a JSON object with the same uppercase keywords. For a bound JSON import provide `{"asset":{"id":"…","width":1620,"height":1080,"digest":"…"},"wcs":{…}}` using the actual JPEG ID and SHA-256. A standalone header without binding is associated with the saved asset on import. The server reads that JPEG again and checks the stored dimensions and digest. It cannot detect a solution from a different image of the same dimensions without external binding or visual comparison.

Use explicit `RADESYS='ICRS'`, `CTYPE1='RA---TAN'`, `CTYPE2='DEC--TAN'`, `CRVAL1/2`, `CRPIX1/2` and four CD values, or four PC values and both CDELT values. Degrees and two axes are assumed for omitted FITS units and axis count. JSON requires explicit units and axis count. Unsupported projections, nonstandard poles and distortion terms require local conversion first. The viewer handles the vertical flip. Keep FITS coordinates one-based. Raw headers and solver provenance remain private. Open **Compare with DSS2** and inspect the centre and edges before verifying. See the [owner guide](OWNER_GUIDE.md).

## Original fixture runtime

The tested stack uses Next.js 16.5.3 (App Router), React 19.3.1, TypeScript 5.9.3, Tailwind 4.3.5, Sharp 0.35.6 and **Aladin Lite 3.9.5**. The [Aladin package](https://github.com/cds-astro/aladin-lite) supplies one ES module in `dist/aladin.js` including styles, worker code, WebAssembly and supporting assets. It has no bundled TypeScript declarations. The adapter types only describe the subset exercised here. Check the installed package again before changing versions.

- The atlas client imports `src/features/atlas/adapter.ts` when its host has dimensions. A same-origin frame imports the unmodified npm module through `/engine/aladin.js`. The frame needs WebGL 2, WebAssembly, inline styles, inline bootstrap script, blob workers and data URLs. Its content policy restricts connections and images to local resources and, only in live mode, the survey origin. This policy belongs to the frame. A production site policy remains future work.
- The installed viewer has no public destroy method. Removing the frame releases its DOM, global events and animation loop. The parent disconnects its resize observer, listeners, history timer and outstanding checks when it unmounts. Changing the reference source rebuilds this isolated context and restores the URL camera.
- After `A.init`, the viewer uses an ICRS orthographic (SIN) display. It projects the fixed JPEG with [A.image](https://cds-astro.github.io/aladin-lite/A.html) and [setOverlayImageLayer](https://cds-astro.github.io/aladin-lite/Aladin.html). Only the outlines and reference rings use SVG, projected with `world2pix`. New loads have separate layer keys and start effectively invisible because the constructor treats numeric zero as the default opacity. Only the latest selection can become visible. Subsequent slider changes use the real layer's `setOpacity`.
- Camera coordinates use decimal degrees. Explicit valid `ra`, `dec`, `fov` override the automatic fit. RA wraps, declination clamps to ±90°, horizontal FoV to 0.25–170°. Selections push history and movement replaces the view after 260 ms. A fit derives its angular extent from the entire sampled frame and the viewport aspect ratio. The initial overview is local to Orion.

## Coordinates and validation

`src/lib/astronomy/tan.ts` implements the forward and inverse tangent plane equations for the limited test schema. Only strict, undistorted ICRS RA then Dec in degrees is supported. Supply a complete CD matrix or complete PC matrix and two CDELT scales. PC rows are scaled by the corresponding CDELT. Singular, nonfinite, ambiguous, distorted or unknown fields fail closed. Do not strip SIP, PV or other distortion keywords to make a file pass. For a distorted field, generate a new undistorted TAN grid locally with an astronomy reprojection tool, export that exact grid and solve it again. This conversion has not been tested here.

Each fixed test image has a rendition ID, SHA-256 and decoded dimensions. The server checks those values and any declared dimensions before exposing a placement. See `tests/fixtures/fields.json` for the developer schema. Raw FITS files, solver headers and Studio imports are outside M1.

- A JPEG pixel centre (x, y) starts at (0, 0) at the top left. The fixture's FITS centre is (x + 1, height − y) with origin 1 and the first row at the bottom. The fixture generator and the application use these conventions independently. The original FITS CRPIX and signed CD go unchanged to Aladin for these JPEGs. No additional image flip or CSS rotation is used.
- The geometric centre at ((width − 1)/2, (height − 1)/2) is projected independently of CRVAL. The outline follows pixel boundaries at −0.5 and size − 0.5 with 24 samples per side. Selection projects the clicked celestial direction back to the TAN plane, rejects the opposite hemisphere and tests the image bounds. This avoids RA seam comparisons.
- The independent reference coordinates come from [Astropy WCS](https://docs.astropy.org/en/stable/wcs/index.html) 8.0.3, using WCSLIB through `all_pix2world`. The deterministic 1620 × 1080 field has a 23° rotation, off-centre CRPIX (775.25, 508.125) and six asymmetric fiducials. The second field has a −12° rotation and the other parity. A coordinate-only case near RA 0.08°, Dec 81° tests wraparound.

## Reproduce the stimuli and measurements

The versioned JPEGs and JSON are sufficient for development and tests. To regenerate them from the repository root, install Python 3.13 and use one of the command sequences below. After package installation the generator works offline. It creates new images from seeded numerical signals and does not read personal files. JPEG encoders on different platforms may produce different bytes. Review changes and keep the generated SHA-256 values paired with their files.

PowerShell

```powershell
python -m venv .cache/astro
.\.cache\astro\Scripts\python -m pip install -r scripts/requirements.txt
.\.cache\astro\Scripts\python scripts/field.py
```

POSIX equivalent

```sh
python3 -m venv .cache/astro
.cache/astro/bin/python -m pip install -r scripts/requirements.txt
.cache/astro/bin/python scripts/field.py
```

Run `corepack pnpm exec vitest run tests/unit --reporter=verbose` for numerical errors. Run `corepack pnpm test:e2e` for the local browser experiment. The browser test projects each Astropy direction, then measures the bright core of the corresponding projected JPEG star in a screenshot. It uses pixel centres and weights each sample by the positive excess of its darkest RGB channel over 110 within a seven-pixel radius. The reference ring sits outside that aperture at radius ten. Each star must have a measurable flux and a residual strictly below one CSS pixel at device scale 1. It verifies distinct camera values after zoom and drag. [Recorded measurements](evidence/residuals.json) list horizontal, vertical and radial residual in that order.

## Live survey and credits

**Digitized Sky Survey - STScI/NASA, Colored & Healpixed by CDS**. The [CDS properties](https://alasky.cds.unistra.fr/DSS/DSSColor/properties) identify `ivo://CDS/P/DSS2/color`, optical JPEG HiPS, equatorial, 512 px tiles, maximum order 9 (approximately 0.81 arcsec per HiPS pixel at that order). This sampling does not establish the optical resolving power of the plates. The HiPS metadata lists CNRS/Unistra and ODbL-1.0. See the linked properties for the full plate acknowledgements, [MAST data use](https://archive.stsci.edu/publishing/data-use) and [survey DOI](https://doi.org/10.26093/cds/aladin/ht9n-7r). Review rights and acknowledgement requirements before any deployment or commercial use.

The local mode supplies an empty survey list and uses the six independent references. Live DSS2 contacts `https://alasky.cds.unistra.fr/DSS/DSSColor` for properties and survey resources, including JPEG tiles. These requests expose the visitor's network address and the viewed sky region to the provider. No photographs are sent. The properties endpoint returned HTTP 200 and `Access-Control-Allow-Origin: *`. Browser CORS and a requested tile decode were tested with `corepack pnpm test:live`. The live test also checks visible non-background pixels at zero opacity. This tests access and rendering only. The health check samples a tile, so later partial outages are possible. No survey tiles are committed.

Aladin Lite is LGPL-3.0-or-later per the tested npm package. Keep its logo and link intact. Manrope and Newsreader are served locally from Fontsource with their bundled OFL licences. Future distribution must include all applicable notices.

## Private A16 handoff

Keep masters in the owner's archive. Place one approved, final sRGB JPEG in the ignored `private/orion/` directory together with its locally solved `.wcs` or FITS header sidecar and a note recording the solver, version, actual dimensions, row orientation and any distortion model. Solve **that exact final grid** after all crop, rotation and resizing. Keep these files outside public and test fixtures. Check `git check-ignore private/orion/final.jpg private/orion/final.wcs`.

M1 does not automatically ingest this directory. In a private follow-up validate the sidecar and digest, check the solver's y-axis convention, and compare at least five unsaturated stars distributed over the centre and corners against an independent survey or catalogue. Record pixel scale, residuals, edge drift and owner acceptance before enabling a real placement. The current images are mathematical stimuli only.
