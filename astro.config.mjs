// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// https://astro.build/config
export default defineConfig({
  // TODO: replace with the real production URL (drives canonical links + sitemap).
  site: 'https://techpod.example',
  integrations: [sitemap()],
});
