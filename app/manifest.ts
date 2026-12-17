import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "KAVERIA Business",
    short_name: "KAVERIA",
    description: "Business, Simplified. Inventory, billing, customers and reports in one workspace.",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#04060c",
    theme_color: "#04060c",
    orientation: "portrait-primary",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
