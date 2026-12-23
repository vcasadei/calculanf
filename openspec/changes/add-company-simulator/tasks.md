# Tasks

Starts after the owner answers the open questions of `design.md`.

## 1. Data

- [ ] 1.1 Survey in `docs/dados-empresa.md`: Lucro Presumido limit (Lei 9.718/1998, art. 13), loss carry-forward limit (Lei 9.065/1995, art. 15), Lucro Real annual additional threshold, LC 224/2025 and LC 239/2026 presumption increase, each with the primary link; owner review
- [ ] 1.2 Add the LC 224/239 increase and the limits to `src/pme/dados/diretos.json`, bump the data version and the changelog; data tests pass

## 2. Lucro Real and the Presumido increase

- [ ] 2.1 `calcularReal` in `src/pme/diretos.ts`: taxable profit, loss carry-forward at 30%, IRPJ 15%, additional above R$ 240.000,00 a year, CSLL 9%, zero on a loss; each step with its source
- [ ] 2.2 The presumption increase above R$ 5 milhões in `calcularPresumido`; the PME tests still pass
- [ ] 2.3 Tests covering scenarios: Profitable company, Loss in the period, carry-forward limited to 30%, Presumido above R$ 5 milhões in 2026 and 2027

## 3. Credits and sales

- [ ] 3.1 `src/empresa/creditos.ts`: credit by supplier type (decision 5) and PIS/COFINS credits until 2026 in Lucro Real
- [ ] 3.2 Sales by rate category through the engine (decision 6)
- [ ] 3.3 Tests covering scenarios: Industry with many purchases, Purchases from Simples suppliers

## 4. Simulation

- [ ] 4.1 `src/empresa/simular.ts`: one year, the ranking, the Presumido limit, the 2026–2033 table and the years where the cheaper regime changes
- [ ] 4.2 Break-even margin when the profit is unknown (decision 4)
- [ ] 4.3 Tests covering scenarios: Revenue above the Lucro Presumido limit, Visitor does not know the profit, Transition view; property test: at the break-even margin the totals differ by at most R$ 0,01 a year

## 5. Questions and screen

- [ ] 5.1 `src/empresa/perguntas.ts` with help and "Não sei" (Q1), conversion and URL fragment
- [ ] 5.2 Page `/simulador-empresa`, worker, result, share; link from the PME result above R$ 4,8 milhões
- [ ] 5.3 `docs/simulador-empresa.md`, privacy page unchanged (no new data leaves the browser)

## 6. Quality gates

- [ ] 6.1 e2e on phone and desktop with axe; coverage of `src/empresa` above 90%
- [ ] 6.2 Owner visual check
