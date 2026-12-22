# Tasks

## 1. Content Security Policy and headers

- [ ] 1.1 Turn on `security.csp` in `astro.config.mjs` with the sources of design decision 2; e2e fails on any `securitypolicyviolation`; verify every e2e test passes
- [ ] 1.2 Cloudflare Response Header Transform Rule (or the fallback Worker) with the headers of design decision 3; verify with `curl -I`
- [ ] 1.3 `scripts/check-headers.ts` with tests, run after publishing and weekly

## 2. Edge filtering

- [ ] 2.1 Rate limiting rule on `/api/forms` (5 per 10 s per IP, block 10 s) and Bot Fight Mode; verify a burst gets 429 at the edge

## 3. Repository

- [ ] 3.1 Dependabot (npm and Actions) and `npm audit --audit-level=high --omit=dev` in CI
- [ ] 3.2 CodeQL workflow
- [ ] 3.3 gitleaks in CI over the full history and `.pre-commit-config.yaml`
- [ ] 3.4 Branch protection on `main` with the required checks; verify a direct push is rejected

## 4. Data and disclosure

- [ ] 4.1 Checksum check of the official database in `src/data/loader.ts`, with retry once and an error; unit tests
- [ ] 4.2 `public/.well-known/security.txt`, expiry test, section in the privacy page

## 5. Worker by CI

- [ ] 5.1 `worker` job in CI on `main` with `CLOUDFLARE_API_TOKEN`; verify a merged change to `workers/` is deployed

## 6. Quality gates

- [ ] 6.1 `docs/seguranca.md` (what is protected, where each setting lives) and `docs/proximos-passos.md`
