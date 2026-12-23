# Tasks

## 1. Allow-list and events

- [x] 1.1 `src/lib/medicao.ts`: allow-list, `registrar`, sampling rate, debounce; unit tests for dropped values
- [x] 1.2 Send the events of design decision 4 from the comparison, the PME, the CNPJ box, the share buttons and the forms

## 2. Providers

- [ ] 2.1 Cloudflare Web Analytics on and Umami script in `BaseLayout.astro` (with `data-auto-track="false"`); CSP sources added (done except the CSP: the site has no CSP yet, it comes with add-security-hardening group 1)
- [x] 2.2 e2e: no cookie or storage from analytics, no request with typed values or the fragment, site works with the providers blocked

## 3. Reports

- [ ] 3.1 `scripts/check-umami.ts` (monthly projection, sampling, from the Umami CSV export) and `scripts/relatorio-mensal.ts` (groups below 20 merged) with tests (on hold: the owner decided on 23/12/2026 to skip the Umami report for now; the owner exports the CSV and asks for one when needed)
- [ ] 3.2 Privacy and cookies pages, `docs/medicao.md`, `docs/proximos-passos.md` (privacy, cookies and `docs/medicao.md` done; `docs/proximos-passos.md` is updated in the morning review)
