import type { Project } from "./projects";

// Targets are J2000 catalogue positions, independent of the framing of the photo.
const photos: Omit<Project, "image" | "thumb">[] = [
  {
    slug: "rho-ophiuchi",
    constellations: ["Ophiuchus", "Scorpius"],
    title: "Rho Ophiuchi",
    category: "Nebulae",
    tags: "Ophiuchus · Scorpius",
    aliases: "Antares IC 4604 cloud complex reflection nebula",
    caption:
      "A river of dark dust winds between the blue clouds of Rho Ophiuchi and the golden glow of Antares.",
    story:
      "Start with the gold around Antares, then follow the dark lanes to the blue patch above it. The dust that hides the stars along those lanes also catches the light of the stars beside it. Look closely just to the right of Antares for a tight little ball of stars.",
    alt: "Blue and gold clouds around Rho Ophiuchi and Antares, divided by branching lanes of dark dust.",
    target: { name: "Antares", ra: 247.35, dec: -26.432 },
    size: [2560, 1677],
  },
  {
    slug: "orion",
    constellations: ["Orion"],
    title: "Orion Complex",
    category: "Nebulae",
    tags: "M42 · IC 434 · NGC 2024",
    aliases: "Orion Nebula Horsehead Flame Messier 42 NGC 1976",
    caption:
      "From the Horsehead to the Orion Nebula, a wide view of the clouds around Orion’s belt and sword.",
    story:
      "The brightest knot on the right is the Orion Nebula. Across the frame, the Flame glows beside a bright belt star. Between them, a small notch cuts into a ribbon of red light. That tiny silhouette is the Horsehead.",
    alt: "The red Horsehead and golden Flame on the left, with the blue-white Orion Nebula on the right.",
    target: { name: "M42", ra: 83.817, dec: -5.389 },
    size: [2560, 1640],
  },
  {
    slug: "andromeda",
    constellations: ["Andromeda"],
    title: "Andromeda Galaxy",
    category: "Galaxies",
    tags: "M31 · Andromeda",
    aliases: "NGC 224 Messier 31 spiral galaxy",
    caption:
      "A tilted spiral, two small companions and a pale outer disc that almost disappears into the dark.",
    story:
      "Andromeda stretches well beyond its bright centre. Trace the dark arcs along the near edge to see the shape of the disc. The little oval of light below it is a separate galaxy.",
    alt: "A tilted spiral galaxy with fine dark bands across its bright disc in a tall field of stars.",
    target: { name: "M31", ra: 10.679, dec: 41.269 },
    size: [1680, 2560],
  },
  {
    slug: "lagoon",
    constellations: ["Sagittarius"],
    title: "Lagoon & Trifid",
    category: "Nebulae",
    tags: "M8 · M20 · Sagittarius",
    aliases:
      "Lagoon Nebula Trifid Nebula Messier 8 Messier 20 NGC 6523 NGC 6514",
    caption:
      "Two bright islands of pink and blue in the dusty star fields of Sagittarius.",
    story:
      "The Lagoon is the larger of the pair. A dark channel runs through its glowing centre. Above and to the left, the much smaller Trifid shows a rim of blue beside a pink core split by thin veins of dust.",
    alt: "The pink Lagoon Nebula below a smaller blue and pink Trifid in a brown cloud of dust.",
    target: { name: "M8", ra: 270.921, dec: -24.38 },
    size: [2048, 2560],
  },
  {
    slug: "pleiades",
    constellations: ["Taurus"],
    title: "The Pleiades",
    category: "Star clusters",
    tags: "M45 · Taurus",
    aliases: "Seven Sisters Messier 45 open cluster reflection nebula",
    caption: "The Seven Sisters light up a veil of blue dust in Taurus.",
    story:
      "The brightest stars in the Pleiades are easy to pick out. The dust is harder to follow. Start just below the cluster, where fine blue strands curl to the left, and trace them down the frame until they fade into the surrounding star field.",
    alt: "A tight group of blue-white stars surrounded by wisps of blue and grey dust in a tall field of stars.",
    target: { name: "M45", ra: 56.871, dec: 24.105 },
    size: [1440, 2560],
  },
  {
    slug: "rosette",
    constellations: ["Monoceros"],
    title: "Rosette Nebula",
    category: "Nebulae",
    tags: "NGC 2244 · Monoceros",
    aliases: "NGC 2237 Caldwell 49 C49 Rosette Cluster emission nebula",
    caption:
      "A cluster of young stars sits in the opening at the heart of the Rosette.",
    story:
      "Look inside the pale blue ring for the stars of NGC 2244. Along the upper left of the ring, thin dark lines branch across the light. Farther out, the red clouds break into small arcs and filaments.",
    alt: "Pink and red clouds surround a pale blue ring with a small group of stars in its dark centre.",
    target: { name: "NGC 2244", ra: 97.975, dec: 4.95 },
    size: [1816, 2270],
  },
];

export const portfolio: Project[] = photos.map((photo) => ({
  ...photo,
  mapped: true,
  image: `/photos/${photo.slug}.webp`,
  thumb: `/photos/${photo.slug}-small.webp`,
  thumbnail: `/photos/${photo.slug}-thumb.webp`,
}));
