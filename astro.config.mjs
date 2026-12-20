// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import vercel from '@astrojs/vercel';
import { envField } from 'astro/config';

// https://astro.build/config
export default defineConfig({
  // Production URL: drives canonical links, share images, structured data, robots.txt and the sitemap.
  site: 'https://techpod.studentpod.co',
  // Pages stay static; the adapter only serves routes with `prerender = false` (the contact form).
  adapter: vercel(),
  env: {
    // Contact form mail settings, read when the server runs and never bundled. See .env.example.
    schema: {
      SMTP_USER: envField.string({ context: 'server', access: 'secret', optional: true }),
      SMTP_PASS: envField.string({ context: 'server', access: 'secret', optional: true }),
      CONTACT_TO: envField.string({ context: 'server', access: 'secret', optional: true }),
      SMTP_HOST: envField.string({ context: 'server', access: 'secret', default: 'smtp.gmail.com' }),
      SMTP_PORT: envField.number({ context: 'server', access: 'secret', default: 465 }),
    },
  },
  integrations: [sitemap()],
});
