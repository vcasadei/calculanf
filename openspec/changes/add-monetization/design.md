# Design

## Context

See `proposal.md` for motivation. Three facts of the current site shape the approach:

- The four calculators write every answer to the URL fragment on each change (`history.replaceState` in `Comparativo.tsx`, `SimuladorPme.tsx`, `SimuladorEmpresa.tsx` and `CalculadoraItens.tsx`). An advertising script in the page can read the full address.
- The Content Security Policy is a static `<meta>` with script hashes and a short list of domains. Google changes the domains of its ad code and supports AdSense only with a strict, nonce-based policy (<https://support.google.com/adsense/answer/16283098>). A static page cannot carry a fresh nonce.
- Google's consent tool has no message for Brazil's LGPD (<https://support.google.com/adsense/answer/9928203>), and non-personalized ads still use cookies (<https://support.google.com/adsense/answer/9042142>).

## Goals / Non-Goals

**Goals:**
- At most two ads per page, in the page flow, never over content.
- Visitors who do not accept get today's site: same policy, no ad request, no ad space.
- No typed value in any request to the ad network.

**Non-Goals:**
- Affiliate offers (`add-partner-offers`), direct sponsors, ad experiments.
- Hiding the form fields from a script that runs in the same page. The browser offers no such isolation; decision 3 says what is guaranteed and what is not.

## Decisions

### 1. Where the ads go

Fixed units placed by hand, never Google's automatic placement.

| Page | Slot 1 | Slot 2 |
| --- | --- | --- |
| Home | Between the tiles and "Como funciona" | Above the footer |
| Calculators | Between the introduction and the form | End of the page, after the result, the share buttons and the legal basis |
| Guides (600 words or more) | Between two sections, near the middle | After the text |
| Short guides, glossary, "Como calculamos" | After the text | None |
| Contact, about, terms, privacy, cookies, licenses, assistant, 404 | None | None |

- The slots are in `BaseLayout`-level components, outside the calculator islands, so they cannot land inside a question or a result.
- One component, `Anuncio.astro`, and one list of allowed slots per page type. A test reads every built page and fails above two.
- Fixed heights: 100 px on phones and 90 px on wide screens for slot 1; 250 px for slot 2. The space is reserved before the first paint and stays reserved when the ad does not fill, so nothing moves.
- Each slot is labeled "Publicidade" and looks different from the paper sheets, so nobody takes an ad for a result. At least 32 px from any button.
- Hidden in print.
- In the AdSense panel, Auto ads and all overlay formats (anchor, vignette, side rail) stay off. An e2e test with a fake ad script checks that the page itself creates only in-flow slots; the panel setting is a checklist item for the owner.
- The floating Continha button hides while an ad is under it. AdSense does not allow covering an ad either.

*Alternative:* Auto ads. Rejected: Google chooses the number and the place, including formats that cover content.

### 2. Consent: our own notice, no ads for Europe

- Our own notice for everyone, in the page flow at the top of `main` (it does not cover content): "Aceitar", "Recusar", "Personalizar", with the same size and color. "Personalizar" offers non-personalized ads.
- The choice is a first-party cookie, `calculanf-anuncios`, valid for 6 months: `personalizados`, `nao-personalizados` or `recusado`. The footer link "Preferências de anúncios" reopens the notice.
- "Recusar" means no ads at all, because non-personalized ads also use cookies.
- After accepting on a page with no answers typed, the page reloads once so the ads can load. Otherwise they start on the next page view.
- Visitors from the EEA, the United Kingdom and Switzerland see no ads and no notice. The notice shows before the first paint, so the page does not move, to visitors whose time zone is in the Americas; others are not asked and see no ads. The page then reads the country from Cloudflare's own `/cdn-cgi/trace` on our domain, hides the notice if it is not allowed, and does not accept a choice without it; the Worker of decision 4 checks it again (`request.cf.country`). It is not stored. Unknown country: no notice and no ads.

*Alternative:* Google's certified message for Europe, as in the first proposal. Rejected: it loads a Google script before consent, against our own "Nothing before consent", for an audience that is almost entirely Brazilian.

### 3. Values leave the address before any ad loads

- New module `src/lib/endereco.ts`: when a calculator opens, it reads the fragment, keeps the answers and replaces the address with the clean one. The ad loader imports this module, so it cannot run first.
- The calculators stop writing answers to the address. They go to `history.state`, so reload and back still work, and disappear with the tab. The CNPJ does not go there.
- "Copiar link" builds the full link at click time. Shared links, Continha's prefill and the error report's "Incluir minhas respostas" keep working; they read from the module instead of `location.hash`.
- Visible change: copying the address from the browser bar no longer shares the simulation. The calculators say "Use Copiar link para compartilhar".
- **Guaranteed and tested:** no request to the ad network contains a typed value or the original fragment. **Not guaranteed:** Google's script runs in the page and could technically read the fields. The privacy page says this plainly, and the phrases "sem coleta de dados" (footer) and "nada do que você digita sai daqui" (home) are rewritten.
- Checked on 26/12/2026 in the CI: Chromium keeps the original address, answers included, in `performance.getEntriesByType('navigation')` after the cleanup. So a page opened with answers in the link shows no ads in that view, in every browser. This includes simulators opened by Continha; a reload or another page shows ads again.

*Alternative:* no ads on the calculators. The owner chose ads on every page on 26/12/2026.

### 4. A Cloudflare Worker sets the policy only for those who accepted

- A new Worker, `calculanf-paginas`, in front of the HTML pages (free plan, 100,000 requests a day). It changes the page only when the cookie says ads are accepted, the country is allowed and the page has a slot. It then swaps the policy for the strict one Google supports and adds the nonce to every script.
- Everyone else receives the page untouched, with today's policy, which blocks Google's domains even if our code fails.
- For those who accepted, the policy no longer limits where the page can connect or load images and frames from, because Google does not publish a fixed list. This is a real loss of protection, limited to them.
- The new policy replaces the one in the page's `<meta>` tag, not the response header: the Cloudflare rule "Cabeçalhos de segurança" sets that header and could overwrite the Worker's. The header and its weekly check stay as they are.
- A rewritten page is sent with `Cache-Control: private, no-store`, so one visitor's page never reaches another.
- Cloudflare's Rocket Loader rewrites scripts and must be turned off. The Web Analytics script, added by Cloudflare without a nonce, may be blocked on rewritten pages; if so, the Worker adds it with the nonce.
- It runs only on the pages with slots, listed one by one as routes, so scripts and images do not use the daily limit. The home page with a query string (`/?utm_source=…`) is not matched and shows no ads.
- The routes are configured to fail open: above the daily limit, pages are served without the Worker and without ads.
- The swap is a pure function in `workers/lib/paginas.ts`, tested without network. Deployed by the existing `worker` job.

*Alternatives:* `script-src https: 'unsafe-inline'` for everyone (removes the protection of all visitors); a fixed nonce in the static page (has no security value).

### 5. Order of delivery

| Step | What | Who |
| --- | --- | --- |
| 1 | Address without values (decision 3). Useful even without ads | Agent |
| 2 | Slots, notice, Worker, policy pages, all behind `ANUNCIOS_ATIVOS = false` | Agent |
| 3 | Guides: 8 new, plus the 2 current ones expanded (they have about 130 words each) | Agent drafts, owner approves |
| 4 | Create the AdSense account, send the publisher ID, turn off Auto ads and overlays, ask for approval | Owner |
| 5 | `public/ads.txt` and the `google-adsense-account` meta tag, needed for approval; no Google script yet | Agent |
| 6 | After approval, `ANUNCIOS_ATIVOS = true` | Owner approves the PR |

`ANUNCIOS_ATIVOS` is a constant in `src/lib/anuncios.ts`. It is removed 30 days after ads go live without a rollback.

No new package dependency.

## Security & Observability

- No new secret. The AdSense publisher ID and slot IDs are public by nature (they appear in the page and in `ads.txt`).
- The Worker logs nothing about visitors: no country, cookie or address.
- Usage analytics gains no ad event. Revenue is read in the AdSense panel.

## Risks / Trade-offs

- [Google's script can read the form fields] → Values out of the address and out of every request, tested; stated on the privacy page.
- [AdSense rejects the site for little content] → Apply only after 10 guides, as already decided.
- [Accidental clicks near the form suspend the account] → 32 px minimum distance, "Publicidade" label, no slot inside the islands.
- [Few visitors accept, low revenue] → Expected. The notice does not push anyone to accept; the owner compares after 60 days.
- [Ads slow the page] → Loaded after the main content; Lighthouse in CI keeps measuring the site without ads, and the owner checks once with ads on.
- [The Worker breaks a page] → Fails open, and visitors who did not accept are never rewritten. Rollback: `ANUNCIOS_ATIVOS = false` or remove the route.
- [People used to copying the address] → Notice next to the result, and old links keep opening.
