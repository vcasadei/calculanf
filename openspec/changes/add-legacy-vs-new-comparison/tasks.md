# Tasks

## 1. Legal data survey (owner review before any code uses it) (#46)

- [x] 1.1 Collect the transition shares per year 2026–2033 (PIS/COFINS, IPI, ICMS/ISS, CBS/IBS test rates, CBS −0.1 point in 2027–2028) with article and link; verify every year and tax has a row in `docs/dados-comparativo.md`
- [x] 1.2 Collect the CBS and IBS nominal rates per year from 2027, each marked `lei` (Senate resolution) or `estimativa` (TCU, Nota Cetad/Coest nº 191/2026) with publisher and date; verify each row has a link to the primary document
- [x] 1.3 Collect the general internal ICMS rate of the 27 states from each state's law, with validity dates and link; verify 27 rows, each with a law link (not a blog)
- [x] 1.4 Collect PIS/COFINS rates per regime, the ISS limits of LC 116/2003 and the IPI rule; verify each row has article and link
- [x] 1.5 Transcribe the Simples Nacional Annexes I to V (brackets, nominal rates, deductions, splits, including the CBS/IBS splits for 2027–2032), the limits and the MEI amounts; verify every annex's splits sum to 100% per bracket in a spreadsheet-like table in `docs/dados-comparativo.md`
- [x] 1.6 Owner reviews `docs/dados-comparativo.md`; verified by the owner's approval recorded in the PR

## 2. Data files and validation (#47)

- [x] 2.1 Write `src/comparativo/dados/*.json` from the approved survey, values as strings, each with `inicio`, `fim` and `fonte`; verify by the tests of 2.3
- [x] 2.2 Create `src/comparativo/dados.ts` (type guards, selection of the value valid on a date, data version) with docblocks; verify with unit tests
- [x] 2.3 Test the data rules: no value without `fonte.url`, no overlap or gap in validity, every year 2026–2033 present, version bumped when a file's hash changes
- [x] 2.4 Test covering scenario: Senate fixes the rates (a new version is required and shown)
- [x] 2.5 Add `src/comparativo/**/*.ts` to the coverage include in `vitest.config.ts`; verify `npm run test:coverage` enforces 90% on it
- [x] 2.6 Create `src/comparativo/dados/CHANGELOG.md` with the first version and document the update procedure in `docs/dados-comparativo.md`

## 3. Transition schedule (#48)

- [x] 3.1 Create `src/comparativo/transicao.ts`: taxes, shares and rates of a year, with the legal article of each rule
- [x] 3.2 Tests covering scenarios: Year 2026, Years 2027 and 2028, Year 2030, Year 2032, Year 2033, Year outside the range, Imposto Seletivo without rates
- [x] 3.3 Tests covering scenarios: Official test rate in 2026, Estimated rate in 2033 (label "estimativa oficial" with publisher and date)

## 4. Legacy taxes (#49)

- [x] 4.1 Create `src/comparativo/legado.ts`: PIS/COFINS by regime, ICMS by state, ISS typed or 5% for "Não sei", IPI when it applies; amounts in BigDecimal, each with its step and source
- [x] 4.2 Tests covering scenarios: Services in Lucro Presumido, Lucro Real with purchases, ICMS from the state, Visitor does not know the ISS rate, Visitor knows their ISS rate, Rate outside the legal range
- [x] 4.3 Test covering scenario: Limitations shown (the list of what is not considered is returned with every estimate)

## 5. Simples Nacional and MEI (#50)

- [x] 5.1 Create `src/comparativo/simples.ts`: bracket, effective rate, split, proportional revenue in the first months, limit, fator R, annex from `ATIVIDADE_SIMPLES_NACIONAL` from 2027, IBS/CBS inside or outside the DAS, MEI; owner decisions of 23/12/2026: annex from the official table by kind of revenue, CPP outside the DAS in Annex IV, sub-limit only as information, MEI limit not proportional
- [x] 5.2 Tests covering scenarios: Second bracket of Annex III, First months of activity, Revenue above the Simples limit, Ratio at 28%, Ratio below 28%, Annex chosen from the official table (with the real database), Outside the DAS, MEI service provider, Table changed by a new law; plus Visitor picks the kind of revenue, Annex IV with and without payroll, Revenue above the sub-limit, MEI in its first year
- [x] 5.3 Test covering scenario: Simples Nacional (today's consumption share of the DAS in the legacy estimate)

## 6. New system through the official engine (#51)

- [x] 6.1 Create `src/comparativo/atividades.json` (plain-language activity → `cst` and `cClassTrib`) and a test that every code exists and is valid on every date 2026–2033 in the database
- [x] 6.2 Create `src/comparativo/novo.ts`: builds the `OperacaoInput` of a year (nominal rates from 2027) and reads CBS, IBS and the steps from the answer
- [x] 6.3 Tests with the real database (skipped without it): one per year 2026–2033 that the engine accepts the input; scenario Health service with reduction

## 7. Comparison core (#52)

- [x] 7.1 Create `src/comparativo/comparar.ts`: year-by-year totals with shares, both readings (same final price, same net amount) and customer credits by regime
- [x] 7.2 Create `src/comparativo/passos.ts`: plain-language steps and legal basis for every amount (each step with its source; the official engine's own memory under each CBS/IBS step; tests check that every step with an amount has a legal basis)
- [x] 7.3 Test the R$ 10.000,00 services in Lucro Presumido case for all 8 years and both readings, with the expected values calculated by hand in the test
- [x] 7.4 Tests covering scenarios: Same final price, Taxes go up, B2B services (customer credit today by regime and in 2033, "Não sei" assumes Lucro Presumido)
- [x] 7.5 Document the formulas of both readings and the credits in `docs/comparativo.md`, with a worked example

## 8. Official data on the site's origin (#53)

- [x] 8.1 Change the `pages` job of `.github/workflows/ci.yml` to download the latest `data-*` release, unzip `calculadora.db` and copy it and `sql-wasm.wasm` to `dist/dados/<versão>/`; verify on the deployed site that both URLs answer 200
- [x] 8.2 Wire `carregarDados` in the comparison page with those URLs and a progress note; verify the second visit loads from the cache (no network request for the database)
- [x] 8.3 Update `docs/dados-oficiais.md` with how the site gets the database

## 9. Simulator shell (moved from `add-site-shell` group 8) (#54)

- [x] 9.1 The shared simulator (`src/components/simulador/Simulador.tsx`, which replaced `AnswerStore`, `SimulatorShell`, `InputModeToggle`, `FormField` and `GuidedAssistant`) in the brand style (post-it help, "Não sei" index card, chamfered fields); owner checks it visually in both themes
- [x] 9.2 "Não sei" opens easier questions or where to find the answer before a default; tests covering scenarios: User clicks "Não sei" on revenue question, Visitor does not know the ISS rate
- [x] 9.3 Tests covering scenarios: User switches input modes mid-calculation, User completes guided-assistant mode, User hovers over a help icon
- [x] 9.4 Remove `ProfileSelector` if no change still needs it before change 7, or keep it untested out of the page; record the choice in `docs/proximos-passos.md`

## 10. Comparison screen (#55)

- [x] 10.1 Create the input components (activity, amount, state and municipality, regime, customers and their regime, ISS, IPI, purchases) with help and "Não sei"
- [x] 10.2 Create the result: conclusion sentence with two amounts, the second reading, customer credit, assumptions, what is not considered, steps, legal basis, data and database versions, educational disclaimer above the result
- [x] 10.3 Create the SVG chart and the table; tests covering scenarios: Reading the transition, Screen reader
- [x] 10.4 Recalculate on change (debounced); test covering scenario: Editing an estimated rate; measure input lag and move to a Web Worker only if it exceeds 100 ms
- [x] 10.5 Replace the "Em breve" page in `src/pages/comparativo.astro` and set `disponivel: true` in `src/lib/ferramentas.ts`; verify the home tile and the menu lead to it
- [x] 10.6 Playwright: form and assistant give the same result; axe finds no violations on the page, in both themes

## 11. Sharing the result (moved from `add-site-shell` group 7) (#56)

- [x] 11.1 Print, copy, WhatsApp, e-mail and save as `.txt`, each with the disclaimer; tests for the generated text
- [x] 11.2 Share link with the answers in the URL fragment; verify opening it restores the inputs and the result
- [x] 11.3 Verify the print layout on A4 in both themes

## 12. Quality Gates (#57)

- [x] 12.1 `npm run typecheck`
- [x] 12.2 `npm run lint`
- [x] 12.3 `npm run build`
- [x] 12.4 `npm run test:coverage` (90% lines and branches in `src/engine`, `src/data` and `src/comparativo`)
- [x] 12.5 `OPENSPEC_TELEMETRY=0 npx openspec validate add-legacy-vs-new-comparison`
- [x] 12.6 CI green on the PR, and the deployed page checked on a phone and a desktop by the owner
