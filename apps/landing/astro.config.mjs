import { defineConfig, fontProviders } from "astro/config";

export default defineConfig({
  site: "https://agentbox.io.vn",
  // Keeps the space where a line breaks before an inline element.
  compressHTML: true,
  build: { inlineStylesheets: "always" },
  fonts: [
    {
      // Hand-painted shop signs, by a Vietnamese designer. Headlines and signs only.
      name: "Phudu",
      cssVariable: "--font-sign",
      provider: fontProviders.fontsource(),
      weights: ["600 800"],
      styles: ["normal"],
      subsets: ["latin", "vietnamese"],
      fallbacks: ["Impact", "sans-serif"],
    },
    {
      name: "Be Vietnam Pro",
      cssVariable: "--font-text",
      provider: fontProviders.fontsource(),
      weights: [400, 600],
      styles: ["normal"],
      subsets: ["latin", "vietnamese"],
      fallbacks: ["system-ui", "sans-serif"],
    },
  ],
});
