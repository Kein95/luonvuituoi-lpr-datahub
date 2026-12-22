import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://lpr-datahub.luonvuituoi.work',
  // Astro 7 defaults to JSX whitespace rules, which drops spaces between inline
  // elements. Keep the Astro 6 HTML-aware behaviour to preserve rendered output.
  compressHTML: true,
  integrations: [
    react(),
    sitemap(),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
  output: 'static',
});
