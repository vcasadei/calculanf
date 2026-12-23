# Tasks

## 1. Content Security Policy and headers

- [x] 1.1 Turn on `security.csp` in `astro.config.mjs` with the sources of design decision 2; e2e fails on any `securitypolicyviolation`; verify every e2e test passes
- [x] 1.2 Cloudflare Response Header Transform Rule (or the fallback Worker) with the headers of design decision 3; verify with `curl -I` (verified 23/12/2026: all six headers on the live site, `curl -I` and `scripts/check-headers.ts`)
- [ ] 1.3 `scripts/check-headers.ts` with tests, run after publishing and weekly (script and workflow `headers.yml` done; from GitHub runners Cloudflare's Bot Fight Mode answers 403 with its challenge page, so the check cannot see the site: waiting for the owner's decision, see `docs/proximos-passos.md`)

## 2. Edge filtering

- [x] 2.1 Rate limiting rule on `/api/forms` (5 per 10 s per IP, block 10 s) and Bot Fight Mode; verify a burst gets 429 at the edge (verified 22/12/2026: the 6th quick POST gets 429; Free plan allows only the URI path filter)

## 3. Repository

- [x] 3.1 Dependabot (npm and Actions) and `npm audit --audit-level=critical --omit=dev` in CI (level changed by the owner, design decision 7)
- [x] 3.2 CodeQL workflow (PR #91)
- [ ] 3.3 gitleaks in CI over the full history and `.pre-commit-config.yaml` (CI part done in PR #91; the pre-commit config is missing)
- [x] 3.4 Branch protection on `main` with the required checks; verify a direct push is rejected (verified 23/12/2026: ruleset "main" with check, parity, e2e, worker, scan, analyze, references; a direct push got GH013)

## 4. Data and disclosure

- [x] 4.1 Checksum check of the official database in `src/data/loader.ts`, with retry once and an error; unit tests (PR #97)
- [x] 4.2 `public/.well-known/security.txt`, expiry test, section in the privacy page (PR #90)

## 5. Worker by CI

- [x] 5.1 `worker` job in CI on `main` with `CLOUDFLARE_API_TOKEN`; verify a merged change to `workers/` is deployed (verified 22/12/2026: manual dispatch deployed the Worker and `/api/forms` answered)

## 6. Quality gates

- [x] 6.1 `docs/seguranca.md` (what is protected, where each setting lives) and `docs/proximos-passos.md`
