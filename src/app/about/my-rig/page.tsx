import { Editable, pageMeta } from "@/features/writing/public";
import Feature from "../../feature";

const metadata = { title: "My Rig" };

export const generateMetadata = () => pageMeta("rig");
export default function Page() {
  return (
    <Editable id="rig">
      <Original />
    </Editable>
  );
}
function Original() {
  return (
    <Feature
      section="About"
      title={metadata.title}
      photo="rosette"
      intro="A camera, a zoom lens and a small tracker make up my deep sky setup. Here’s how I use each one on a night out."
      sections={[
        [
          "Canon EOS R6",
          "I use the camera’s magnified live view to check focus on a bright star. Once it looks sharp, I take a few test frames and inspect the stars near the corners too.",
        ],
        [
          "70–200mm f/2.8",
          "The zoom lets me experiment with what belongs in the picture. I can leave room around a whole constellation or tighten the frame around a single subject like the Rosette.",
        ],
        [
          "Sky-Watcher Star Adventurer 2i",
          "The tracker turns the camera with the sky as the Earth rotates. I take my time aligning it, then check a test exposure for any sign of trailing before starting a longer sequence.",
        ],
      ]}
      next={{ href: "/guides/imaging", label: "Imaging Guide" }}
    />
  );
}
