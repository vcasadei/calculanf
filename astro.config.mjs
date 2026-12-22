import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: process.env.PUBLIC_SITE_URL || 'https://calculanf.com.br',
  output: 'static',
  integrations: [preact(), sitemap()],
  // The comparison's Web Worker imports modules (engine, sql.js), so it is built as an ES module.
  // The build's commit (set by GitHub Actions) goes into error reports, to tell which version had the problem.
  vite: { worker: { format: 'es' }, define: { 'import.meta.env.PUBLIC_VERSAO': JSON.stringify((process.env.GITHUB_SHA ?? 'dev').slice(0, 7)) } },
});
