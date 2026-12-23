# Tasks

The legal survey is done and approved (`docs/dados-pme.md`, decisions of 22/12/2026).

## 1. Data files and validation (#67)

- [x] 1.1 Export the readers of `src/comparativo/dados.ts` (object, list, text, decimal, value, source) for reuse; verify the comparison tests still pass
- [x] 1.2 Write `src/pme/dados/diretos.json` (presumption percentages, IRPJ and its additional, CSLL, INSS rates and ceiling) and `src/pme/dados/pessoa.json` (monthly IRPF table, dependent, simplified discount, Lei 15.270 reduction, dividend withholding, IRPFM threshold) from the survey, values as strings, each with `inicio`, `fim` and `fonte`
- [x] 1.3 Create `src/pme/dados.ts` (validation, data version with the SHA-256 of the files) and `src/pme/dados/versao.json` and `CHANGELOG.md`; verify with unit tests (no value without a link, no overlap, hash matches)
- [x] 1.4 Add `src/pme/**/*.ts` to the coverage include and to the floating-point ban test; verify `npm run test:coverage` enforces 90% on it

## 2. Direct taxes (#68)

- [x] 2.1 Create `src/pme/diretos.ts`: IRPJ (presumption, 15%, 10% additional above R$ 20.000,00 per month of the quarter) and CSLL (presumption, 9%) in Lucro Presumido, each with its step and source
- [x] 2.2 Apply the 16% IRPJ presumption for services up to R$ 120.000,00 a year, except regulated professions (decision D7)
- [x] 2.3 INSS: employer 20% on pró-labore and payroll outside the Simples and in Annex IV; partner 11% up to the ceiling in every option but the MEI (D5)
- [x] 2.4 Tests covering scenarios: Services company, Additional IRPJ, Lucro Presumido with pró-labore, Annex III company, Annex IV company, Parameter missing for a future year

## 3. Owner income (#69)

- [x] 3.1 Create `src/pme/pessoa.ts`: monthly IRPF on pró-labore (table, owner's INSS and dependents or the simplified discount, whichever is larger, and the Lei 15.270 reduction on the gross income)
- [x] 3.2 Distributed profit: exempt limit without full bookkeeping (Presumido: presumed profit minus all taxes, D1; Simples: presumption minus the IRPJ share of the DAS, D2), the 10% withholding above R$ 50.000,00 a month (D4) and the IRPFM warning above R$ 600.000,00 a year (D3)
- [x] 3.3 Tests covering scenarios: Pró-labore up to R$ 5.000,00 in 2026, Pró-labore in the top bracket, Optional deductions, Distribution under the thresholds, Monthly distribution above the threshold, Company without full bookkeeping; plus the Receita's official examples (R$ 6.000 → R$ 382,88; Simples exempt R$ 6.224,00)

## 4. Options and best split (#70)

- [x] 4.1 Create `src/pme/opcoes.ts`: one option (MEI, Simples inside, Simples outside, Lucro Presumido) in one year at one pró-labore, with consumption taxes from `src/comparativo` at the same final price, direct taxes and owner's taxes, and the CBS/IBS credit on purchases (P2)
- [x] 4.2 Fixed ISS of professional societies in `estimarLegado` (`issFixoMensal`), cut by the 2029–2032 factor (D6); test covering scenario: Medical society with two doctors
- [x] 4.3 Create `src/pme/divisao.ts`: candidate pró-labores (minimum wage, fator R point, the visitor's own value), the best one, the margin warning, the split table; tests covering scenarios: Tech PJ that can reach Annex III, Lucro Presumido, Owner's own value, Close to the limit
- [x] 4.4 Property test: scanning the pró-labore in steps of R$ 50 never beats the chosen candidate by more than one cent

## 5. Ranking and transition (#71)

- [x] 5.1 Create `src/pme/simular.ts`: eligibility with reasons, ranking, practical tie under 1%, recommendation sentence, year by year ranking 2026–2033 with the years where the best option changes, main year 2027 (P1)
- [x] 5.2 Tests covering scenarios: Tech PJ in 2027, Year 2026, Revenue above MEI limit, No eligible option, Clear winner, Tie within a small margin, Mostly consumers, Best option changes over time, Factors not considered

## 6. Profiles and questions (#72)

- [x] 6.1 Create `src/pme/perfis.ts` (tech PJ, MEI, doctors and health, other regulated professions, retail, general services) with activity, annex, fator R and help
- [x] 6.2 Create `src/pme/perguntas.ts`: questions with help and "Não sei" (pró-labore = minimum wage, costs and purchases = zero), editable defaults, conversion of the answers; tests covering scenarios: Doctor profile, Visitor who never heard of pró-labore, "Não sei" on current pró-labore

## 7. CNPJ prefill (#73)

- [x] 7.1 Create `src/pme/cnpj.ts`: numeric and alphanumeric check digits, the lookup with an 8-second timeout, the parser that keeps only company fields; tests covering scenarios: Wrong check digit, Confirmation, Partner names returned, Service down, Timeout, Rate limited, CNPJ not found, Unexpected response, Offline
- [x] 7.2 Add `https://brasilapi.com.br` to the CSP `connect-src`; verify with the headers test
- [x] 7.3 Add `scripts/check-brasilapi.ts` and a weekly workflow that runs it; test covering scenario: Format changed
- [x] 7.4 Update the privacy page about the optional CNPJ lookup

## 8. Screen (#74)

- [x] 8.1 Create the Web Worker and the island in `src/components/pme/`, on the clipboard, as in the comparison
- [x] 8.2 Result: disclaimer, recommendation, ranking, exclusions, "Ver outras divisões", customer credits, year by year, steps, sources and share buttons
- [x] 8.3 Replace the "Em breve" page `src/pages/simulador-pme.astro` and mark the tool available

## 9. Quality gates (#75)

- [x] 9.1 Playwright: form and assistant give the same answer, the CNPJ flow with a mocked BrasilAPI (no partner name on the page or in storage), axe in both themes, print
- [x] 9.2 `docs/simulador-pme.md` (formulas, worked example) and `docs/proximos-passos.md`
- [x] 9.3 Owner checks phone and desktop in both themes
