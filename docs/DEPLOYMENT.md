# Release and recovery

Pushing main triggered an automatic Vercel deployment for M5. Verify the target branch before pushing. Public promotion needs separate owner authorisation. See [release evidence](RELEASE.md) for the outstanding checks. Keep automatic production deployment off for preview branches. Check the host's production branch before pushing any changes.

## Prepare a preview

1. Record the last working deployment, Git SHA, environment variable names and schema version. Keep secret values in the host's private configuration. Use Node 24, Corepack and pnpm 10.34.11. Install with `corepack pnpm install --frozen-lockfile`.
2. Use the Next.js preset on the host or a Node server behind HTTPS. This app needs server rendering and authenticated routes. Use a separate hosted Supabase project for preview edits. A preview pointing at the live database can publish real changes. Keep signup disabled and check the owner account and recovery flow.
3. Use the environment settings below. Keep preview access restricted. A noindex tag does not prevent access.
4. Confirm the plan can serve the photo sizes, Sharp processing, automatic alignment, function duration, database connections, file storage, egress and backup retention. Check actual usage and limits in the hosting and Supabase dashboards. Test a representative upload on the preview host.
5. Build the candidate, run the checks below and inspect the preview on a physical phone. Confirm permission to publish before any production promotion or indexing change.

| Setting | Scope and purpose |
| --- | --- |
| CONTENT_MODE | Use `studio` for the approved collection plus hosted publications. Use `database` only for an exclusively hosted collection. Never publish the fixture mode. |
| NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY | Project URL and publishable key for the correct environment. Rebuild after changing these. |
| DATABASE_URL | Private migration runner only. Use the project's Prisma-compatible connection. Keep it out of browser variables, build logs and Git. |
| SITE_URL | Approved HTTPS origin without a path. A production Vercel hostname is the fallback, followed by localhost. Verify canonical and social image URLs on the chosen host. |
| ENABLE_INDEXING | Leave false for review. Only set true with the approved HTTPS origin at launch. Vercel previews stay excluded. Studio stays noindex. |

The default [Vercel request limit](https://vercel.com/docs/functions/limitations) is 4.5 MB. Studio uses a conservative 4 MiB image limit on Vercel to leave space for form fields. Other Node hosts accept up to 24 MiB per image if their proxy and runtime allow it. Confirm upload and download limits on the actual plan. Test a rejected oversized file and check the draft survives. Check that the production function includes the star catalogue and serves the Aladin module and local fonts.

## Protect data before migrating

Pause edits. Download the private Studio ZIP and verify its manifest as described in the [owner guide](OWNER_GUIDE.md). Save the database backup identifier, timestamp, environment and current deployment. Back up original files, the entire private `studio` bucket including every stage, and the site configuration separately. Keep encrypted copies outside the project and repository. [Supabase database backups](https://supabase.com/docs/guides/platform/backups) include Storage metadata only. Record object paths, sizes and checksums for reconciliation.

Use the [Prisma migration history](../prisma/migrations) for the hosted project. Confirm the target project privately. Run `corepack pnpm exec prisma migrate status`, review any pending SQL and apply it once using `corepack pnpm db:deploy`. Run `corepack pnpm db:check` and verify zero drift. Do not replay the mirrored Supabase SQL on the same database. This candidate needs no new migration. Use a separate database for restore drills.

## Repeat the checks

Run these PowerShell commands from the project root. The test scripts expect installed Chrome on Windows. Set PW_CHANNEL for another installed supported Chromium channel. Install the Python packages in scripts/requirements.txt for survey measurement.

```powershell
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm test
corepack pnpm audit --prod
corepack pnpm build
corepack pnpm test:production
$env:NODE_ENV = 'production'
node scripts/check-writing.mjs
node scripts/check-writing.mjs --empty
Remove-Item Env:NODE_ENV
corepack pnpm start
```

With the production server running on 127.0.0.1 port 3000, use a second terminal.

```powershell
corepack pnpm test:release
corepack pnpm test:survey
corepack pnpm exec playwright install webkit
node scripts/check-mobile.mjs
node scripts/check-phone-sky.mjs
python scripts/measure-survey.py --phone
corepack pnpm exec playwright test tests/e2e/phone.spec.ts tests/e2e/navigation.spec.ts tests/e2e/full-view.spec.ts tests/e2e/portfolio.spec.ts
$env:PW_PORT = '3102'
corepack pnpm exec playwright test --grep-invert "Sky Gallery search|Phone Sky Gallery|live DSS2"
corepack pnpm test:live
Remove-Item Env:PW_PORT
```

Run the SQL exercises on the intended test project after reviewing its connection. They create temporary records or tables inside transactions and roll back. They require an active owner. The restore rehearsal reads all application records in memory and is designed for this small collection.

```powershell
foreach ($test in 'release','writing','delete-photo','restore-records') {
  corepack pnpm exec prisma db execute --file "tests/integration/$test.sql"
  if ($LASTEXITCODE) { throw "Failed $test" }
}
```

## After authorised promotion

- Open Home, a gallery story and a shared Sky Gallery URL signed out. Test zoom, drag, back navigation, opacity, rotation and the star chart when DSS2 is unavailable.
- Confirm HTTPS, the canonical origin, sitemap, social cards, redirects, source notices and the intended indexing setting. Confirm no blank menus, sample projects or private records appear. The Studio export and backup endpoints must return 401 while signed out.
- Sign in, save and preview a private draft, then check a signed-out browser cannot see it. Use a preview project for publish, replace, withdraw and deletion exercises. Verify upload size behaviour, star matching and recovery in a second tab.
- Check browser and function errors, failed image requests, response times and storage egress. Keep the previous deployment available through the review window.

## Rollback and full restore

If a route fails, access controls regress or images disappear, pause publishing and disable indexing. For a privacy incident restrict public access immediately. Promote the last verified compatible deployment, restore its configuration and repeat the signed-out checks. Keep compatible additive schema changes. Never reset the hosted database to undo a code release.

For data loss, preserve the current state and identify the last consistent backup. Restore into a separate hosted project, recover owner identity and membership, and copy the corresponding object bytes to the private bucket with paths and content types intact. Reconcile counts and checksums, verify revision and slug links, test access as owner and signed out, and compare several gallery, social, stage and sky images. Check migration history and drift. Record the recovery point, elapsed time and any writes since the snapshot. Obtain authorisation before switching the live connection or replacing current data. Rebuild with the restored project's settings and repeat the smoke checks.
