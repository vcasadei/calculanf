import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: process.env.PUBLIC_SITE_URL || 'https://calculanf.com.br',
  output: 'static',
  integrations: [preact(), sitemap()],
  // The comparison's Web Worker imports modules (engine, sql.js), so it is built as an ES module.
  vite: { worker: { format: 'es' } },
});
