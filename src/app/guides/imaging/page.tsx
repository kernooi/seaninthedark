import { Editable, pageMeta } from "@/features/writing/public";
import Feature from "../../feature";

const metadata = { title: "Imaging Guide" };

export const generateMetadata = () => pageMeta("imaging");
export default function Page() {
  return (
    <Editable id="imaging">
      <Original />
    </Editable>
  );
}
function Original() {
  return (
    <Feature
      section="Guides"
      title={metadata.title}
      photo="orion"
      intro="Orion makes a good first subject. The three stars of the belt give you a landmark in the viewfinder, even when the fainter clouds are hard to see."
      sections={[
        [
          "Choose the edges",
          "Start wide. Find the belt, then look for the short line of stars that forms the sword. Rotate the camera until both fit comfortably in the frame. Leave some space at the edges for cropping later.",
        ],
        [
          "Focus on one star",
          "Switch to manual focus and magnify a bright star in live view. Turn the focus ring slowly until the star looks as small as you can make it. Take a test shot and zoom in to check.",
        ],
        [
          "Check the first frames",
          "Compare a few shots at full size. If the stars look like short dashes, try a shorter exposure and check the tracker. Once the stars look round, start a sequence and check the focus again as the night cools.",
        ],
      ]}
      next={{ href: "/guides/processing", label: "Processing Guide" }}
    />
  );
}
