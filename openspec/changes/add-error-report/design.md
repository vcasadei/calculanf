# Design: Error report

## Context

The forms Worker (`workers/forms.ts`, route `calculanf.com.br/api/forms`) already verifies Turnstile, limits submissions per hour in KV and sends e-mail. The report reuses it with one more action. The secret `GITHUB_ISSUES_TOKEN` is already stored in Cloudflare by the owner (22/12/2026).

## Decisions

| # | Decision | Why |
| --- | --- | --- |
| 1 | New `erro` action in the existing Worker, not a new Worker | Same Turnstile, limit and route; one deploy |
| 2 | Issue created with `POST /repos/vcasadei/calculanf/issues`, header `User-Agent: calculanf-forms`, 10 s timeout | GitHub requires a user agent; the timeout keeps the visitor from waiting forever |
| 3 | Personal-data removal on the page and again on the Worker (CPF, CNPJ numeric and alphanumeric, e-mail, phone) | The page shows the visitor what changed; the Worker does not trust the page |
| 4 | Markdown neutralized on the Worker: the text goes inside a fenced block whose fence is longer than any backtick run in it | No mentions, links, images or HTML from a report |
| 5 | The island is a Preact component mounted once in `BaseLayout.astro` with `client:idle` | Does not slow the first paint |
| 6 | The crumpled ball is an inline SVG with folds; uncrumpling is a CSS transform plus a clip-path from the ball shape to `--cut-prancheta`; "reduce motion" skips it | Fits "Caderneta & Recibo" without images or new dependencies |
| 7 | The phone sheet is a `dialog` opened with `showModal()` | Focus trap, Esc and the backdrop for free |
| 8 | Build version from `import.meta.env` (commit SHA set by the CI build) | Lets the owner know which version had the problem |

## Open Questions

| # | Question | Proposal |
| --- | --- | --- |
| Q1 | The hourly limit of the other forms is by the e-mail hash, and the report has no e-mail. What should it count? | Count by the SHA-256 of the IP address, kept for at most one hour (as with the e-mail), 5 reports per hour. The IP itself is never stored or sent to GitHub |
| Q2 | Should the issue be assigned to the owner? | Yes, so it shows in the owner's GitHub notifications |
| Q3 | Should the ball show on the print-only and error pages (404)? | On every page, the 404 included; never in print |

The owner accepted the three proposals on 22/12/2026: Q1 hash of the IP, 5 an hour; Q2 assigned to the owner; Q3 on every page, the 404 included.

## Risks

| Risk | Mitigation |
| --- | --- |
| Spam issues | Turnstile, hourly limit, the label to filter, and the owner can close or lock them |
| Personal data typed despite the warning | Removal on page and Worker; the owner can edit or delete the issue |
| Token leaked | Fine-grained, one repository, Issues only, one year; stored only as a Cloudflare secret |
