import { readFile } from "node:fs/promises";
import { join } from "node:path";
export const dynamic = "force-static";
export async function GET() {
  const notices = await Promise.all(
    [
      "aladin-lite/LICENSE",
      "aladin-lite/COPYING",
      "@fontsource-variable/newsreader/LICENSE",
      "@fontsource-variable/manrope/LICENSE",
      "lucide-react/LICENSE",
    ].map(
      async (file) =>
        file +
        "\n\n" +
        (await readFile(join(process.cwd(), "node_modules", file), "utf8")),
    ),
  );
  const credit = `Sean in the Dark • Sky Gallery

Digitized Sky Survey - STScI/NASA, Colored & Healpixed by CDS.
HiPS by CNRS/Unistra, ODbL-1.0. Underlying DSS plates retain their
original rights. STScI specifies CC BY-NC-SA 4.0 for the survey data.
https://creativecommons.org/licenses/by-nc-sa/4.0/
Plate credits and terms
https://alasky.cds.unistra.fr/DSS/DSSColor/properties
https://archive.stsci.edu/publishing/data-use
https://opendatacommons.org/licenses/odbl/1-0/

Live DSS2 connects your browser to CDS to fetch the sky region being viewed.
On phones the map requests a cutout through the CDS HiPS2FITS service.
https://alasky.cds.unistra.fr/hips-image-services/hips2fits
Your network address and requested sky region are visible to CDS. The website
serves the photographs separately. Turn off Live DSS2 in the layers menu
to switch to the local star chart.

Bright star positions and brightness are adapted from David Nash's HYG 4.1
catalogue. The adapted catalogue is distributed under CC BY-SA 4.0.
https://github.com/astronexus/HYG-Database/tree/main/hyg
https://creativecommons.org/licenses/by-sa/4.0/

Aladin Lite 3.9.5 by CDS is served as an unmodified library under
LGPL-3.0-or-later. The original logo and link are retained.
https://aladin.cds.unistra.fr/
https://github.com/cds-astro/aladin-lite
https://www.npmjs.com/package/aladin-lite/v/3.9.5

Locally served fonts and icons
Newsreader, Manrope and Lucide`;
  return new Response([credit, ...notices].join("\n\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
