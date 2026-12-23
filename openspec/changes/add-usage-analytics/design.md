# Design: Usage analytics

## Context

Two free, cookieless providers, approved by the owner on the condition of zero cost. Limits checked on 22/12/2026 (umami.is/pricing): the Umami Hobby plan has 100,000 events a month, one website and six months of data, and **pauses collection** for the rest of the month when the limit is reached.

## Decisions

| # | Decision | Why |
| --- | --- | --- |
| 1 | Page views by Cloudflare Web Analytics (automatic setup for the proxied zone, `beacon.min.js` from `static.cloudflareinsights.com`) | No events quota; page, referrer, country, device and browser |
| 2 | Usage events by Umami Cloud, loaded with `defer` and `data-auto-track="false"`, so Umami sends no page views (they would spend the quota) | The quota goes only to the events |
| 3 | One module `src/lib/medicao.ts` with the allow-list: event names and, for each property, the fixed values allowed. `registrar(evento, props)` drops what is not in the list and calls `umami.track` only if the script loaded | One place to audit; the spec's "Value outside the allow-list" |
| 4 | Events: `simulacao` {calculadora, perfil, modo, categoria}, `nao-sei` {calculadora, pergunta}, `cnpj` {usou: sim/nao}, `compartilhar` {calculadora, acao}, `formulario` {tipo}. `categoria` is the cheapest option (PME) or "sobe/desce/igual" (comparison) | Each one answers a question in the proposal |
| 5 | One `simulacao` per result shown, debounced: sent 3 s after the last change, at most once per distinct result in a visit | Typing would otherwise send dozens of events |
| 6 | Sampling (owner decision 3): `src/lib/medicao.ts` keeps a sampling rate, starting at 100%. The monthly check (`scripts/check-umami.ts`) reads the CSV the owner exports from Umami (Settings → Data → Export) and says to lower it when the month's projection passes 90,000 events; reports multiply by the inverse of the rate | Keeps collection from pausing without paying. Changed 23/12/2026: the Umami API needs the paid plan, so the owner approved reading the export instead |
| 7 | CSP: `script-src` adds `static.cloudflareinsights.com` and `cloud.umami.is`; `connect-src` adds `cloudflareinsights.com` and `api-gateway.umami.dev` | Works with `add-security-hardening` |
| 8 | Monthly report: `scripts/relatorio-mensal.ts` reads the Umami CSV export and the Cloudflare Web Analytics API (token as a secret, never in the repository) and writes `relatorios/AAAA-MM.md` in PT-BR, merging groups below 20 simulations into "outros" (owner decision 2) | The spec's aggregated report |
| 9 | Privacy and cookies pages list both providers, what each receives and that neither sets cookies | LGPD transparency |

## Risks

| Risk | Mitigation |
| --- | --- |
| A new feature sends a value outside the list | Unit test over the allow-list and an e2e that records every request to the providers and checks it against the list |
| Blockers stop analytics | Expected; the site does not depend on it (e2e with the providers blocked) |
| Umami changes the free plan | the export's columns change and `scripts/check-umami.ts` fails, naming the missing column; the events can be turned off with one constant |

## Owner steps

| Step | Where |
| --- | --- |
| Turn on Web Analytics for `calculanf.com.br` | Cloudflare → Analytics & Logs → Web Analytics |
| Create the Umami Cloud account (Hobby) and the website; give the agent the website ID (public); once a month, export the data (Settings → Data → Export) for the report | cloud.umami.is |
