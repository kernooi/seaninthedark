# Sean in the Dark

The default site shows six photographs, a searchable gallery and a [Sky Gallery](http://127.0.0.1:3000/gallery/sky) with calibrated photo overlays. The [original alignment experiment](docs/STATUS.md) runs separately with synthetic fixtures.

## Open the portfolio

Use Node.js 24.22.3 with Corepack. Run these commands at the repository root in PowerShell or a POSIX shell. The repository selects pnpm 10.34.11.

```sh
corepack pnpm install --frozen-lockfile
corepack pnpm dev
```

Open [the portfolio](http://127.0.0.1:3000/). Use the arrow keys, swipe or select a thumbnail. **Full view** opens the uncropped image. Zoom with the buttons, drag to pan and press Escape to return. Press `/` to search by object or catalogue number.

Select **Gallery** for the regular gallery or open its dropdown and choose **Sky Gallery**. The map opens with live DSS2 from CDS. Choose a thumbnail to fly to its field. Lower **Photo opacity** to compare the photograph with the underlying survey. Open **Projects and layers** for search, outlines, the coordinate grid and the offline chart. Loading the live sky sends the requested region and the visitor’s network address to CDS. It does not send any photographs.

The public WebP files in `public/photos` are separate from the source PNGs. Project text and image paths live in `src/lib/data/portfolio.ts`. The calibrated JPEGs in `public/sky` have their own [plate solutions](docs/ATLAS.md).

## Hosted Photo Studio

Use `CONTENT_MODE=studio` with the hosted Supabase URL and publishable key in `.env.local`. Prisma reads the private `DATABASE_URL` from the same file for database maintenance. Keep it out of browser code and version control. Hosted Studio runs without Docker.

Run `corepack pnpm db:check` to validate the schema, check migration history and compare the database to the Prisma models. The existing Studio SQL is recorded as `0_studio`. Leave that baseline unchanged. For future changes, add reviewed SQL under `prisma/migrations/<timestamp>_<name>/migration.sql`, update the models and run `corepack pnpm db:deploy` followed by `corepack pnpm db:check`. Check policies, functions and storage permissions separately since the model comparison does not cover them.

Supabase manages Auth and Storage. Auth models are external references for the owner relationship. If refreshing models, review the two inverse project revision relations and keep the external resource lists in sync. Avoid `db push`, `migrate dev` and resets against the hosted project.

## Optional local Photo Studio

With Docker Desktop running, run `corepack pnpm studio:start` before starting Next. Open [Studio](http://127.0.0.1:3000/admin). The [owner guide](docs/OWNER_GUIDE.md) covers local login, recovery, drafts, multiple sessions, sky alignment and withdrawal. The local setup adds published database projects alongside the original six. Only projects created in Studio are editable there. The server uses the local anonymous API key and the owner's access token. Elevated credentials are limited to local setup and test scripts.

To rehearse on an isolated development stack, run `corepack pnpm test:studio` in a second terminal while the Studio site is running. This uses a temporary local non-owner and a labelled synthetic project, including a short local publication. It removes its own rows and files after the run. Keep this separate from any live library. To stop the local services, run `corepack pnpm studio:stop`.

The offline chart uses a subset of [HYG 4.1 by David Nash](https://github.com/astronexus/HYG-Database/tree/main/hyg) under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The adapted data in `public/stars.json` uses the same licence. It retains stars through magnitude 5.8, excluding the Sun, with rounded J2000 right ascension and declination in degrees and visual magnitude. Object positions reference TheSkyLive entries for [Antares](https://theskylive.com/sky/stars/antares-alpha-scorpii-star), [M42](https://theskylive.com/sky/deepsky/messier-42-great-orion-nebula-object), [M31](https://theskylive.com/sky/deepsky/messier-31-andromeda-galaxy-object), [M8](https://theskylive.com/sky/deepsky/messier-8-lagoon-nebula-object) and [M45](https://theskylive.com/sky/deepsky/messier-45-pleiades-object). The Rosette label marks [NGC 2244](https://westchesterastronomers.org/wp-content/uploads/2023/01/February-2023.pdf#page=5).

## Run the synthetic alignment demo

Stop the portfolio server first. Run `corepack pnpm demo` to start fixture mode.

Open [the gallery](http://127.0.0.1:3000/gallery). Choose **View project**, then **View on sky**. Check the teal rings against the bright stars. Pan, zoom, fade the image, then select **Orion Nebula** in Observations. On phones expand **Projects & layers**. Choose **View project** to read the matching story and **Gallery** to return. [Direct wide field](http://127.0.0.1:3000/atlas?project=orion-wide).

**Live DSS2** starts enabled in the demo too. Set opacity to zero to see the real sky. Turn off **Live DSS2** to use the dark reference field offline. The generated stars deliberately have their own independent references.

`demo` sets `CONTENT_MODE=fixtures` for that local process. Leave this variable unset for the original portfolio. Production ignores the synthetic mode. See the owner guide for the optional Studio and database modes.

## Checks

These commands are shared by Windows PowerShell and POSIX. Windows defaults to installed Google Chrome. Other systems default to Playwright Chromium. Install Chromium if needed with `corepack pnpm exec playwright install chromium`. To use that browser on Windows set `$env:PW_CHANNEL="chromium"`. On POSIX use `export PW_CHANNEL=chromium`.

```sh
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm test
corepack pnpm test:e2e
corepack pnpm test:live
corepack pnpm build
corepack pnpm test:production
```

Playwright starts the demo or reuses one on port 3000. The live command alone requires remote survey access. The production check starts a temporary loopback server from a completed build. Run builds separately from browser tests on memory-constrained machines. For retained local screenshots set `$env:EVIDENCE="1"` in PowerShell or `export EVIDENCE=1` in a POSIX shell before the offline browser tests. By default these go to ignored test output.

## Troubleshooting

- If you see simulated photos, check for `CONTENT_MODE=fixtures` in your environment and restart with `corepack pnpm dev`.
- If the map reports missing WebGL 2, check browser hardware acceleration or try an updated desktop browser. The HTML project list and story links remain usable.
- If DSS2 fails, turn off Live DSS2 to keep working locally. Retry when connected. An image error has a separate retry and keeps the outline.
- A changed test JPEG must be regenerated with its solution. See [ATLAS.md](docs/ATLAS.md) for regeneration, vendor details, attribution and private file preparation.

[Results, screenshots and review limits](docs/STATUS.md). The PowerShell path was exercised here. The equivalent POSIX path has not been run. Supabase, Studio, uploads and public deployment are outside this review.
