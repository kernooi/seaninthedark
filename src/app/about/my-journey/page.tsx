import { Editable, pageMeta } from "@/features/writing/public";
import Feature from "../../feature";

const metadata = { title: "My Journey" };

export const generateMetadata = () => pageMeta("journey");
export default function Page() {
  return (
    <Editable id="journey">
      <Original />
    </Editable>
  );
}
function Original() {
  return (
    <Feature
      section="About"
      title={metadata.title}
      photo="rho-ophiuchi"
      intro="I started out trying to get three stars in a straight line to look sharp. They were Orion’s belt, one of the few patterns I could pick out straight away from home in Malaysia."
      sections={[
        [
          "A little more room",
          "At first I wanted to fill the frame with the Orion Nebula. When I pulled back, I could fit the belt and the sword into one picture. A faint red ribbon near the belt caught my eye. I spent the rest of the edit trying to follow it.",
        ],
        [
          "Looking between the stars",
          "That’s what drew me to Rho Ophiuchi. The gold around Antares caught my attention first, but I kept coming back to the dark lanes. They twist through the picture and disappear into patches of blue.",
        ],
        [
          "What comes next",
          "I’d like to go back to some of those familiar fields and spend longer on each one. There’s still a patch of sky just outside every frame that I’m curious about.",
        ],
      ]}
      next={{ href: "/about/my-rig", label: "My Rig" }}
    />
  );
}
