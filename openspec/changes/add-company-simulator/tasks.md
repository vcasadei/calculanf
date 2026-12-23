# Tasks

Implemented with the recommendations of the open questions (owner request of 23/12/2026); the owner's answers may change groups 1 to 3.

## 1. Data

- [x] 1.1 Survey in `docs/dados-empresa.md`: Lucro Presumido limit (Lei 9.718/1998, art. 13), loss carry-forward limit (Lei 9.065/1995, art. 15), Lucro Real annual additional threshold, LC 224/2025 and LC 239/2026 presumption increase, each with the primary link; owner review (owner reviewed the simulator and the data on 23/12/2026; the survey is in `docs/dados-empresa.md`)
- [x] 1.2 Add the LC 224/239 increase and the limits to `src/pme/dados/diretos.json`, bump the data version and the changelog; data tests pass

## 2. Lucro Real and the Presumido increase

- [x] 2.1 `calcularReal` in `src/pme/diretos.ts`: taxable profit, loss carry-forward at 30%, IRPJ 15%, additional above R$ 240.000,00 a year, CSLL 9%, zero on a loss; each step with its source
- [x] 2.2 The presumption increase above R$ 5 milhões in `calcularPresumido`; the PME tests still pass
- [x] 2.3 Tests covering scenarios: Profitable company, Loss in the period, carry-forward limited to 30%, Presumido above R$ 5 milhões in 2026 and 2027

## 3. Credits and sales

- [x] 3.1 `src/empresa/creditos.ts`: credit by supplier type (decision 5) and PIS/COFINS credits until 2026 in Lucro Real
- [x] 3.2 Sales by rate category through the engine (decision 6)
- [x] 3.3 Tests covering scenarios: Industry with many purchases, Purchases from Simples suppliers

## 4. Simulation

- [x] 4.1 `src/empresa/simular.ts`: one year, the ranking, the Presumido limit, the 2026–2033 table and the years where the cheaper regime changes
- [x] 4.2 Break-even margin when the profit is unknown (decision 4)
- [x] 4.3 Tests covering scenarios: Revenue above the Lucro Presumido limit, Visitor does not know the profit, Transition view (done); property test: just below the break-even margin Lucro Real is cheaper and just above it Lucro Presumido, within 0,02% of the revenue, over five companies and years (the earlier "at most R$ 0,01" contradicted design decision 4, which searches the margin in 0,01% steps and shows it with two decimals)

## 5. Questions and screen

- [x] 5.1 `src/empresa/perguntas.ts` with help and "Não sei" (Q1), conversion and URL fragment
- [x] 5.2 Page `/simulador-empresa`, worker, result, share; link from the PME result above R$ 4,8 milhões
- [x] 5.3 `docs/simulador-empresa.md`, privacy page unchanged (no new data leaves the browser)

## 6. Quality gates

- [x] 6.1 e2e on phone and desktop with axe; coverage of `src/empresa` above 90%
- [x] 6.2 Owner visual check
