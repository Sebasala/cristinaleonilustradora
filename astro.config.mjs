import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import { defineConfig } from "astro/config";
import { workshopsPublished } from "./src/config/workshops.mjs";

// https://astro.build/config
export default defineConfig({
  site: "https://cristinaleon.art",

  image: {
    responsiveStyles: true,
    layout: "constrained"
  },

  integrations: [
    mdx(),
    sitemap({
      filter: (page) => {
        if (workshopsPublished) return true;

        const pathname = new URL(page).pathname;
        return pathname !== "/talleres" && !pathname.startsWith("/talleres/");
      }
    })
  ]
});
