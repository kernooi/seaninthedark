import { Editable, pageMeta } from "@/features/writing/public";
import Feature from "../../feature";

const metadata = { title: "Processing Guide" };

export const generateMetadata = () => pageMeta("processing");
export default function Page() {
  return (
    <Editable id="processing">
      <Original />
    </Editable>
  );
}
function Original() {
  return (
    <Feature
      section="Guides"
      title={metadata.title}
      photo="pleiades"
      intro="The Pleiades are a useful test for a first edit. How much of the blue dust can you bring out before the bright stars start to merge?"
      sections={[
        [
          "Build a clean stack",
          "Flip through the exposures at the same magnification. Set aside frames softened by cloud or movement. Calibrate the remaining frames, align them on the stars and stack them. Save a copy before you start adjusting the tones.",
        ],
        [
          "Look for uneven light",
          "Check the corners for a glow that gets brighter towards one side. If you’re using a background correction tool, keep the sample points away from the cluster and the wisps of dust below it.",
        ],
        [
          "Stretch in small steps",
          "Lift the midtones a little at a time. Watch the fine blue strands below the brightest stars. Zoom back out between adjustments and compare with the previous version. Stop while the faintest edges still blend into the sky.",
        ],
      ]}
      next={{ href: "/guides/imaging", label: "Imaging Guide" }}
    />
  );
}
