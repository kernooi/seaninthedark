# Photo Studio

## Manage your website

Sign in at `/admin` and choose **Writing & equipment**. On a phone, open the Studio menu first. Use **Photo Studio** to return to the photo library. Save any changes before leaving the editor.

### Write a story or tutorial

1. Choose **Write an article**. Enter a title and choose the article type. Tutorials appear in both Journal and Guides. Journal appears after you publish your first article.
2. Review the short address under the title. The site keeps previous published addresses working if you rename an article.
3. Add a short introduction for the Journal listing and search preview. Write the full story below. Select words and press **Bold**, **Heading** or **Link** to format them. Use a full https address for a website.
4. Under **Linked photographs**, select the published photos in the order you want them to appear. The first becomes the cover. Click a selection again to remove it. Select a published rig if it relates to the story.
5. Use **Preview**, then **Edit** to return. **Save draft** keeps your changes private. **Publish** puts the current text online. If another tab has saved changes, copy your text before refreshing. **Take offline** removes the public article and keeps your saved draft.

### Change website pages

Open an entry under **Website pages**. The existing About, My Journey, My Rig and guide pages start with the original text. Publishing replaces the original page. **Restore original page** brings back the built-in version and keeps your edited draft.

Contact, Credits and Privacy stay hidden until published. For contact, select words such as “Email me”, press **Link** and enter `mailto:` followed by the address you want visitors to see. Only include details you are comfortable making public. Check credits for your photographs and sky survey sources. Describe how you handle visitor information before publishing Privacy.

### Add or retire a setup

Choose **Add a rig**. Give it a short name and list one component per line. Add the start date if known, notes and related photographs. Publish it to show it under **About → My Rig**. The equipment shortcut at `/equipment` leads there too.

Reopen Photo Studio, edit a photo and open **Camera settings**. In a session, select a saved setup in the Rig field. It keeps a text copy. When your setup changes, add the new one and set **Retired on** for the previous rig. Publish both changes. The old setup stays on My Rig and previous sessions keep their original names and components.

### Keep a private backup

Save your work and pause edits. In **Writing & equipment → Keep a copy**, choose **Download private ZIP**. The archive includes writing, photo revisions, private notes, alignment details, and the originals and converted images in the registered Studio upload folders. These files may contain personal metadata. Keep the ZIP encrypted and off shared drives. Open it and check that it contains records.json, the studio folder for your uploads and manifest.json. If a download stops or the manifest is missing, retry before replacing an earlier backup.

**Download records** provides a smaller JSON export without images. The six built-in portfolio photos live in the project repository. Keep that repository and your original processing files separately. Neither download replaces a hosted database backup, authentication recovery, permissions or a restore test. See the [recovery guide](DEPLOYMENT.md).


## Feature a photo on the homepage

Under Photo details, open More details and set Display order. The first six published photos appear on the homepage. Lower numbers come first. The original collection has a rank of 50, so use 1 to 49 to feature a new upload ahead of it. Save and publish the change.

## Show your processing steps

Save the final photo first. Under Photo details, open Processing stages, choose an earlier JPEG or PNG, give it a label and save the draft. Add up to eight stages this way. The label and description will be public once you publish.

Check the stars and crop against the final photo in preview. Confirm matching framing only when the stars line up across the entire frame. This enables a draggable comparison slider. Leave the box unchecked for different crops or rotations. Visitors can switch between the two views. Replacing the final photo clears its stages from the new draft.

## Inspect a photo

Open full view and scroll over a detail to zoom towards it. Drag to move the enlarged photo. On a touchscreen, pinch to zoom and drag with one finger. Use + and − to zoom, arrows to pan, 0 to fit and Escape to close. The percentage is relative to the fitted view. Enlarging the public copy cannot reveal detail beyond its resolution.

## Hosted Supabase

Set `CONTENT_MODE=studio`, `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in `.env.local` and restart Next. Hosted settings take priority. Keep private credentials out of these variables.

In a new Supabase project turn off public sign-ups under Authentication. Set the private `DATABASE_URL` in `.env.local` and run `corepack pnpm db:deploy` to apply the Studio migrations. In Authentication → Users create your owner with a private password and confirm the email. Copy the user UUID and run this query after replacing the placeholder.

```sql
insert into public.site_owners (user_id) values ('YOUR-USER-UUID');
```

Use that email and password at [Photo Studio](http://127.0.0.1:3000/admin). Manage hosted passwords in Supabase Authentication. Skip the local Docker and owner bootstrap commands below. Studio uploads will use the hosted project.

# Local development only

## Open Studio

With Docker Desktop running, open [Photo Studio](http://127.0.0.1:3000/admin). The local owner email and randomly generated password are in `%LOCALAPPDATA%\seaninthedark-local\owner.json` on Windows or `~/.seaninthedark-local/owner.json` on a POSIX system. Paste the path into File Explorer to open it. Keep that file private. No public sign-up is available.

Use the same hostname for all tabs. A sign-in lasts up to one hour. If it expires during an edit, sign in again in a separate tab, then retry the save. Sign out on shared devices. To recover a lost local password, run `corepack pnpm studio:recover` in the project folder. This replaces the local password and updates that file. Existing access tokens can live until expiry.

## Add a photograph

1. Choose **Add photo** and enter a title in **Photo details**. Open **More details and gallery settings** for optional information. The gallery address is the last part of the link. Use lowercase letters, numbers and hyphens. Use the objects field for search terms such as *M45 · Seven Sisters · Taurus*. Private notes stay in Studio.
2. Select a final JPEG or PNG. Use an sRGB export with at least 64 pixels on each side, up to 50 megapixels. Studio shows the size limit for your host. On Vercel, choose a file up to 4 MiB. Other hosts allow up to 24 MiB if their upload settings support it. Leave RAW, layered files and large stacks in your archive. Add a caption and an image description. **Save draft** works with incomplete information.
3. Optionally, open **Camera settings** and choose **Add night**. Type a rig description or select the camera and tracker preset. Add a group for each distinct exposure length or filter. Count accepted light frames only. The example of 60 frames at 60 seconds and 30 at 120 seconds totals 2 h. If a night has no groups the total is unknown. Session details stay private apart from the first date and integration.
4. Choose **Save and review** or open **Review** after saving a draft, and compare the desktop and phone layouts. Check the optional centre crop. It is a preview only. Studio automatically checks the stars in new and replacement photos. Choose **Publish to both galleries** after a match or **Publish gallery only** for an unmatched photo. Nothing goes live when you save.
5. Check the [gallery](http://127.0.0.1:3000/gallery) in a fresh tab. To move an item up, change **Display order**, save, and publish. The first six are featured on Home. The original six photographs have priority 50, so use 1 to feature a new photo first. The original files remain part of the existing portfolio and are independent of Studio.

Save before switching projects. When two tabs edit the same project, the second save is rejected. Copy any unsaved text before reloading. Studio keeps the previous publication in place while you edit.

## Automatic Sky Gallery placement

Leave automatic placement on when selecting a new photo. Studio compares its stars against a bundled catalogue on the server. It corrects a separate copy for the sky map. Your gallery image stays unchanged. **Preview on map** opens the private comparison with DSS2. To publish without a match on the map, clear **Include in Sky Gallery** in Review and save before publishing.

If there is no reliable match, publish to the regular gallery or try a sharper export with more visible stars. For a photo saved before automatic alignment was available, replace the photo with your export and save again.

## Optional manual alignment

1. Save the photo, open **Sky Gallery**, expand **Advanced · Import a manual alignment**, and choose **Download image for alignment**. Keep this JPEG unchanged. Solve it locally and export the matching header. The browser never sends your image to a plate-solving service.
2. Type the solver name and pick the header. Use a plain undistorted ICRS TAN solution in degrees with a complete CD matrix or PC matrix plus CDELT. Studio accepts an extracted text header, 80-character FITS cards, or [normalised JSON](ATLAS.md). A distorted or mismatched header is rejected. A header without a digest cannot prove the identity of two images of the same size. Check the alignment yourself.
3. Save, check the reported centre, size, angle and parity, then select **Compare with DSS2**. It opens a private map in a new tab. Wait for live DSS2, then sweep opacity from 100% to 0%. Check a distinct star near the centre and each corner at more than one zoom. Stop if the background survey is unavailable or if the stars drift. Never confirm an uncertain match. The app requests survey tiles for the viewed region from CDS.
4. When satisfied, return to Studio. Confirm the alignment, tick **Include this photo in Sky Gallery**, save and choose **Publish to both galleries**. To remove the layer later, clear the inclusion box, save and publish gallery only. Editing text preserves the binding. Studio checks a replacement independently.

## Delete a photo permanently

Open a saved photo in Studio, including one in **Archived**. Choose **Delete photo**, check the title, then choose **Delete permanently**. Cancel or press Escape to keep it. Choose **Archive photo** instead if you might want to restore it later.

Deletion removes the project, all drafts, published pages, old links, notes, sky placements, and uploads used only by this project. Files used in other projects stay available. If storage cleanup is interrupted, use **Retry file deletion** on the dashboard. Previously downloaded copies are outside Studio’s control. Photos marked **Original · View only** are bundled with the website and cannot be deleted in Studio.

## Correct or withdraw work

In **Review**, open **Past versions and archive** to see saved versions. **Restore as draft** brings an earlier version into the editor. Publish it to make it live again. **Discard draft** returns to the current live version. A changed address redirects to the latest public address.

**Unpublish** immediately withdraws a Studio project and its exclusive files from new site requests. **Archive photo** also removes it from active editing. Select the archived project and choose **Restore project** to return it to drafts. These operations preserve history. Visitors can retain previously downloaded files.

## Restart a local Docker setup

From the repository root, start Docker Desktop, then run these commands in PowerShell or a POSIX shell.

```sh
corepack pnpm install --frozen-lockfile
corepack pnpm studio:start
corepack pnpm dev
```

The first start downloads the local Supabase containers and provisions the owner. It creates a local configuration only if `.env.local` is empty or missing. For an existing file, preserve other settings, set `CONTENT_MODE=studio` and set `STUDIO_URL` and `STUDIO_ANON_KEY` from the local CLI's `API_URL` and `ANON_KEY` in `corepack pnpm exec supabase status -o env`. Do not share the command output. Restart Next after config changes. A blank content mode uses only the original portfolio. The optional `database` mode uses only published database rows in the project repository. Static writing and its linked original images remain separate.

To stop, use Ctrl+C in the development terminal, then `corepack pnpm studio:stop`. Keep Docker volumes, original exports and independent backups of the Postgres database and the private Studio bucket. Never run a database reset or remove volumes on your working library. If an upload fails, retry with a smaller export. Failed attempts may leave private files. Retain them until a backup and a reference check against all revisions have been made.

This is a local development setup. Use a trusted network, keep the development ports private and never reuse local credentials for hosting. The recovery script is restricted to the local CLI stack. A hosted deployment, off-machine backups and a restore rehearsal are separate work.
