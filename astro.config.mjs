import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: process.env.PUBLIC_SITE_URL || 'https://calculanf.com.br',
  output: 'static',
  integrations: [preact(), sitemap()],
  security: {
    csp: {
      directives: [
        "default-src 'self'",
        "img-src 'self' data:",
        "font-src 'self'",
        "connect-src 'self' https://brasilapi.com.br https://cloud.umami.is https://api-gateway.umami.dev https://cloudflareinsights.com",
        "frame-src https://challenges.cloudflare.com",
        "worker-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ],
      scriptDirective: { resources: ["'self'", "'wasm-unsafe-eval'", 'https://challenges.cloudflare.com', 'https://static.cloudflareinsights.com', 'https://cloud.umami.is'] },
    },
  },
  // The comparison's Web Worker imports modules (engine, sql.js), so it is built as an ES module.
  // The build's commit (set by GitHub Actions) goes into error reports, to tell which version had the problem.
  vite: { worker: { format: 'es' }, define: { 'import.meta.env.PUBLIC_VERSAO': JSON.stringify((process.env.GITHUB_SHA ?? 'dev').slice(0, 7)) } },
});
