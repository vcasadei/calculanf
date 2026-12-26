# Tasks

Groups 1 to 5 can ship while ads are off (`ANUNCIOS_ATIVOS = false`). Groups 7 and 8 depend on the owner and on Google.

## 1. Answers out of the address (#168)

- [x] 1.1 Check whether the original fragment survives in `performance.getEntriesByType('navigation')` after `history.replaceState`; record the result in `design.md`, decision 3. It survives in Chromium, so a view opened with answers in the link shows no ads in any browser (used in 2.3), and Firefox and WebKit need no check
- [x] 1.2 `src/lib/endereco.ts`: read the fragment once, clean the address, keep the answers in `history.state`, build the share link; in-page anchors such as `#conteudo` stay untouched; unit tests
- [x] 1.3 Use it in `Comparativo.tsx`, `SimuladorPme.tsx`, `SimuladorEmpresa.tsx` and `CalculadoraItens.tsx`; "Copiar link" builds the full link and "Use Copiar link para compartilhar" shows next to it; verify that reload and back restore the answers and that the CNPJ is not in `history.state` (e2e)
- [x] 1.4 `RelatarErro.tsx` takes the answers from `endereco.ts`; the existing "Incluir minhas respostas" e2e passes
- [x] 1.5 Move the e2e checks that read answers from `page.url()` to the copied link or, before a result, to `history.state`, without loosening what they check; old links still open (e2e for the four calculators and Continha's prefill)
- [x] 1.6 Update `docs/comparativo.md`, `docs/simulador-pme.md`, `docs/simulador-empresa.md` and `docs/calculadora-itens.md`: where the answers live and how to share

## 2. Notice and slots (#169)

- [x] 2.1 `src/lib/anuncios.ts`: `ANUNCIOS_ATIVOS = false`, the slots per page type (design, decision 1), reading and writing the `calculanf-anuncios` cookie for 6 months, allowed countries; unit tests, including an unknown country and an invalid cookie
- [x] 2.2 `AvisoAnuncios.astro`: notice in the page flow with "Aceitar", "Recusar" and "Personalizar" of equal weight, reload after accepting only when nothing was typed, and "Preferências de anúncios" in the footer; axe passes in both themes; e2e covering scenarios: Visitor rejects, Banner ignored, Withdraw consent (existing advertising cookies removed where the browser allows)
- [x] 2.3 `Anuncio.astro` and the loader: reserved height, "Publicidade" label, 32 px from buttons, loaded after the main content, non-personalized when chosen; placed on the pages of decision 1; Continha hides while over an ad
- [x] 2.4 Test over every page of `dist/`: at most two slots, none on the pages without ads, none inside a calculator island; covers scenario: Long guide
- [x] 2.5 e2e with a fake ad script covering scenarios: First visit, Slow ad network, Ad blocked (no layout shift), Result screen on a phone, Scrolling on a phone, Moving between pages, Printing, Visitor from Europe, Country unknown
- [x] 2.6 e2e covering scenarios: Ad request inspected, Shared link opened (typed values, CNPJ and fragment absent from every request to the ad network, in the four calculators)
- [x] 2.7 Create `docs/anuncios.md`: slots, notice, flag, how to turn ads off

- [x] 2.8 Owner's decision of 26/12/2026: ads for everyone. Remove the choice, its cookie and the country check (they replace 2.1, 2.2 and part of 2.5); one line with the reason and the link to `/apoie`; e2e covering scenario: First visit

## 3. Worker and security policy (#170)

- [x] 3.1 `workers/lib/paginas.ts`: pure function that decides whether to rewrite (flag, page with a slot) and swaps the `<meta>` policy and adds the nonce to every script; tests covering ads off, page without a slot, and a different nonce per response
- [x] 3.2 `workers/paginas.ts` and `wrangler.paginas.toml` (`calculanf-paginas`), `Cache-Control: private, no-store` on rewritten pages, nothing logged; `npx wrangler deploy --dry-run -c wrangler.paginas.toml` passes
- [x] 3.3 Add it to the `worker` job of `ci.yml`, keeping the current steps; the route is created only in 8.2
- [x] 3.4 e2e serving pages through the rewrite function: the four calculators work with the strict policy (islands, engine worker, sql.js, CNPJ lookup), and `e2e/csp.spec.ts` still passes unchanged for everyone else
- [x] 3.5 Owner: turn off Rocket Loader (Speed > Optimization > Content Optimization); verify that the live HTML no longer has `rocket-loader`
- [x] 3.6 Update `docs/seguranca.md`: the two policies, who gets each, what protection is lost and how to roll back

## 4. Honest texts (#171)

- [x] 4.1 Texts that change with `ANUNCIOS_ATIVOS`: privacy, cookies, terms, home, footer, menu and the introductions of the calculators (they say "sem coleta de dados" or that values never leave the browser). They state that Google uses cookies and that its script runs in the page; link to Google's policy
- [x] 4.2 Test: with the flag on, no page has the old phrases, and the cookies page lists the ad network's cookies; with it off, the texts stay as today
- [x] 4.3 Owner approves the new texts of the privacy, cookies and terms pages
- [ ] 4.4 In the activation PR (8.1): update Continha's reviewed `privacidade` answer (`src/assistente/base.json`) to the new "Como calculamos" text, approved by the owner

## 5. Guide pages (#172)

- [x] 5.1 Guide fields in `src/content.config.ts`: group (profile, question or activity), publication and last-review dates, data version, sources, simulator link; `guia/[slug].astro` shows them with the educational disclaimer; the build fails without them; test covering scenario: Guide metadata
- [x] 5.2 `guias.astro` built from the collection, by group (today the list is written by hand)
- [x] 5.3 "Simular para o meu caso" opens the simulator with the profile or activity selected; e2e covering scenario: From guide to simulator
- [x] 5.4 Example numbers calculated in the build from the official database and the reviewed data, never typed in the text; a changed number lists the guide in the build report; test covering scenario: Rate changes
- [x] 5.5 Activity guides need rate treatment, worked example and legal basis, or are not generated; test covering scenario: Activity page from data
- [x] 5.6 Create `docs/guias.md`: how to write, review and publish a guide

## 6. Guide texts (#173)

Drafts cite the law for every statement and are published only after the owner approves each one. The list is a proposal for the owner to confirm.

- [x] 6.1 Owner confirms the ten subjects
- [x] 6.2 Expand the two current guides: "O que é a reforma tributária?" and "Como usar a calculadora"
- [x] 6.3 Profiles: PJ de tecnologia; MEI; médicos e profissionais de saúde
- [x] 6.4 Questions: "O que é o fator R?"; "Simples com CBS e IBS dentro ou fora do DAS?"; "O que muda em cada ano, de 2026 a 2033?"
- [x] 6.5 Activities: restaurante; salão de beleza (only if the official tables have what 5.5 requires; otherwise propose another)
- [x] 6.6 Owner approves each guide; ten published on the live site

## 7. AdSense application (#174)

- [ ] 7.1 Owner: create the AdSense account, send the publisher ID, and turn off Auto ads and the anchor, vignette and side rail formats
- [x] 7.2 `public/ads.txt` and the `google-adsense-account` meta tag; test that both have the same publisher ID and that no Google script loads
- [ ] 7.4 Owner: publish Google's European regulations message (AdSense > Privacidade e mensagens), needed before 8.2
- [ ] 7.3 Owner: ask for approval, after 6.6; record the date and the answer in `docs/proximos-passos.md`

## 8. Turning ads on (#175)

- [ ] 8.1 Owner: create three responsive ad units (topo, meio, fim; the page sets the exact size) and send their IDs; put them in `src/lib/anuncios.ts`
- [ ] 8.2 PR with `ANUNCIOS_ATIVOS = true` and the route of `calculanf-paginas`, set to fail open in the Cloudflare panel; merged only with the owner's approval
- [ ] 8.3 Check the live site on a phone and a computer: real ads in the slots, none over content, no policy violation that breaks the page, the European message shows from a European address, and Cloudflare Web Analytics still counts rewritten pages (otherwise the Worker adds its script with the nonce)
- [ ] 8.4 Owner: run Lighthouse on a phone with ads on; record the numbers in `docs/anuncios.md`
- [ ] 8.5 Remove `ANUNCIOS_ATIVOS` after 30 days without a rollback, and update `docs/anuncios.md`

## 10. Donations page

- [x] 10.1 `/apoie` with GitHub Sponsors, Buy Me a Coffee and Pix (QR code and copy button), linked from the footer, the phone menu and "Sobre"; no ads on it; unit test of the Pix code, and e2e for the links and the copy button; axe and the security policy pass
- [x] 10.2 Owner: pay R$ 1 with the QR code on the live page and confirm that it arrives

## 9. Quality gates (#176)

Run on the PR of every group.

- [ ] 9.1 `npm run typecheck`, `npm run lint` and `npm run build` pass
- [ ] 9.2 `npm run test:coverage` keeps at least 90% of lines and branches in `src/engine` and `src/data`
- [ ] 9.3 `npm run test:e2e -- --trace off` passes on desktop and phone
- [ ] 9.4 `pre-commit run gitleaks --all-files` finds nothing
- [ ] 9.5 `openspec validate add-monetization --strict` passes
