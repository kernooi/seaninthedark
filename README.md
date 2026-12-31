# Personal Sky Atlas

A local M0–M1 implementation of [the project brief](Astrophotography_Website_Codex_Brief.md). The home route opens the gallery for this review. All three development projects are **Synthetic alignment test** data. No account, API key, Python environment or external tile server is needed for the local demo.

## Open the review

Use Node.js 24.22.3 with Corepack. Run these commands at the repository root in PowerShell or a POSIX shell. The repository selects pnpm 10.34.11.

```sh
corepack pnpm install --frozen-lockfile
corepack pnpm demo
```

Open [the gallery](http://127.0.0.1:3000/gallery). Choose **View project**, then **View on sky**. Check the teal rings against the bright stars. Pan, zoom, fade the image, then select **Orion Nebula** in Observations. On phones expand **Projects & layers**. Choose **View project** to read the matching story and **Gallery** to return. [Direct wide field](http://127.0.0.1:3000/atlas?project=orion-wide).

The dark reference field works offline after installation. **Live DSS2** opts into requests for the public survey from CDS. Set opacity to zero to see the real sky. The generated stars deliberately have their own independent references.

`demo` sets `CONTENT_MODE=fixtures` for that local process. Alternatively copy `.env.example` to `.env.local` and use `corepack pnpm dev`. With no configuration the site is empty. The production build ignores fixture mode and displays an empty shell until the M2 repository exists.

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

- If the gallery is empty, stop the current server and use `corepack pnpm demo`. Check that another site is not occupying port 3000.
- If the map reports missing WebGL 2, check browser hardware acceleration or try an updated desktop browser. The HTML project list and story links remain usable.
- If DSS2 fails, turn off Live DSS2 to keep working locally. Retry when connected. An image error has a separate retry and keeps the outline.
- A changed test JPEG must be regenerated with its solution. See [ATLAS.md](docs/ATLAS.md) for regeneration, vendor details, attribution and private file preparation.

[Results, screenshots and review limits](docs/STATUS.md). The PowerShell path was exercised here. The equivalent POSIX path has not been run. Supabase, Studio, uploads and public deployment are outside this review.
