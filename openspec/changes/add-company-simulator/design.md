# Design

## Context

The small business simulator (`src/pme/`, change 7) compares MEI, Simples and Lucro Presumido up to R$ 4,8 milhões a year and sends larger companies here. It already has, with sources:

| Already there | Where |
| --- | --- |
| IRPJ 15%, its 10% additional above R$ 20.000,00 a month, CSLL 9%, presumption percentages | `src/pme/dados/diretos.json`, `src/pme/diretos.ts` |
| Employer and partner INSS | `diretos.ts` |
| Legacy consumption taxes, including non-cumulative PIS/COFINS | `src/comparativo/` (`estimarLegado`) |
| CBS/IBS through the official engine, the same-price search and the transition years | `src/comparativo/comparar.ts` |
| CBS/IBS share of the DAS by annex | `src/comparativo/` Simples data |
| Profiles, questions, "Não sei", CNPJ lookup, result layout, share, worker | `src/pme/`, `src/components/pme/` |

What is new: Lucro Real (IRPJ/CSLL on the real profit, PIS/COFINS credits until 2026), credits by supplier type, sales by rate category, revenue above R$ 4,8 milhões, and the LC 224/2025 and LC 239/2026 increase of the Lucro Presumido presumption above R$ 5 milhões a year.

## Goals / Non-Goals

**Goals**
- Rank Lucro Presumido and Lucro Real for one year, and show 2026 to 2033.
- Reuse the PME and comparison code; copy nothing.
- Every number has a source, a step and the "conteúdo educativo" notice.

**Non-Goals**
- The owner's taxes (pró-labore split, dividends): the PME simulator covers them. Here, pró-labore and payroll enter only as INSS and as a deductible expense in Lucro Real.
- Tax incentives, JCP, depreciation, exclusions and additions to the Lalur, monthly suspension balances (proposal decision 4; listed in "o que não consideramos").
- Simples Nacional: not offered here (the PME simulator covers it).

## Decisions

| # | Decision | Why |
| --- | --- | --- |
| 1 | Module `src/empresa/` (`entrada.ts`, `real.ts`, `creditos.ts`, `simular.ts`, `perguntas.ts`, `texto.ts`), reusing `src/pme/diretos.ts`, `src/pme/opcoes.ts` helpers and `src/comparativo/` | Same split as change 7; Lucro Real lives next to Lucro Presumido in `diretos.ts` (spec `direct-taxes-calculation`) |
| 2 | Time unit: **the year**. Inputs are yearly or monthly (the visitor chooses; monthly × 12). IRPJ additional on the part above R$ 240.000,00 a year (R$ 20.000,00 × 12) in Lucro Real annual; Presumido keeps its quarterly rule applied to a typical month × 12 | Lucro Real annual is the common option; quarterly Lucro Real is listed as not considered |
| 3 | **Profit input**: the profit before IRPJ and CSLL, as a value or a margin of revenue, the same in both regimes. Lucro Real taxable profit = that profit − loss to carry forward (limited to 30% of the profit, Lei 9.065/1995, art. 15) | Proposal decisions 1 and 2. The visitor knows one number; using it in both regimes keeps the comparison readable. *See Q2* |
| 4 | **Profit "Não sei"**: solve for the margin where both regimes cost the same (bisection on the margin between 0% and 100%, 0,01% steps, BigDecimal) and say which is cheaper above and below it. If no margin in 0–100% ties, say that one regime is always cheaper | Proposal decision 3 |
| 5 | **Credits by supplier type** (spec "Credits by supplier type"): regular regime and Simples outside the DAS give the full CBS/IBS of the purchase from the engine; Simples inside the DAS gives only the CBS/IBS share of the DAS of the supplier's annex (default Annex I for goods, III for services, the visitor can change it); "sem crédito" gives zero. Until 2026, PIS/COFINS credits (1,65% + 7,6%) only in Lucro Real, on the purchases that give credit | LC 214/2025 arts. 47 and 258; Leis 10.637/2002 and 10.833/2003 |
| 6 | **Sales by rate category**: percentages for full rate, 60% reduction, 30% reduction and zero rate, each mapped to an official `cClassTrib` of the engine tables; default 100% full | Uses the engine, invents no rate |
| 7 | **Lucro Presumido limit**: above R$ 78 milhões a year (Lei 9.718/1998, art. 13) Presumido is "não disponível" with the reason (spec scenario). Lucro Real has no ceiling | Spec "Compare Lucro Presumido and Lucro Real" |
| 8 | **LC 224/2025 and LC 239/2026**: the presumption increase on the revenue above R$ 5 milhões a year (10%, then 20% from 01/01/2027 for IRPJ and 01/03/2027 for CSLL) goes into `diretos.json` with sources and into `calcularPresumido` | `docs/dados-pme.md` already lists it; it did not apply to the PME range |
| 9 | **INSS** is the same in both regimes (20% employer plus the partner's 11% up to the ceiling) and shown on one line marked "igual nos dois" | No CPRB; listed as not considered |
| 10 | **Result** follows the PME result: cheaper regime first, monthly and yearly difference, a sentence on where the difference comes from (IRPJ/CSLL from 2027; also PIS/COFINS until 2026), the credits by supplier type table, the 2026–2033 table with the years where the cheaper regime changes, sources and steps | Specs "Compare…", "Transition and transparency" |
| 11 | **Page** `/simulador-empresa`, island in a Web Worker as in the PME; the PME result for revenue above R$ 4,8 milhões links here with the answers it already has in the URL fragment | Same pattern; no data leaves the browser |
| 12 | Fix the spec scenario "Loss in the period": with a loss, IRPJ and CSLL are zero and the result says the loss can be carried forward to later years (not simulated); the carry-forward of **past** losses is the optional field of decision 3 | Aligns the spec with proposal decision 2 |

## Risks / Trade-offs

| Risk | Mitigation |
| --- | --- |
| One profit for both regimes is a simplification (until 2026 PIS/COFINS credits change the profit of Lucro Real) | Shown as an assumption in the result; *Q2* |
| Typical supplier splits have no official source | *Q1*: no invented split |
| Big inputs make the same-price search slow | The search already converges in a few steps; bisection of decision 4 calls only the direct-tax part, consumption taxes are computed once |

## Open Questions

All answered by the owner on 23/12/2026: every recommendation below was approved. Q6, Q7 and Q8 are legal readings, to confirm with an accountant when possible.

| # | Question | Recommendation |
| --- | --- | --- |
| Q1 | The spec asks for "typical splits for their profile" when the visitor does not know the suppliers' regimes. No official source gives such splits. What should "Não sei" do? | Assume all purchases from the regular regime (the most credit) and show next to it the result if all were "sem crédito", as the range; change the spec scenario to that |
| Q2 | Should the profit be the same in both regimes, or should the simulator adjust it for PIS/COFINS until 2026? | The same profit, stated as an assumption (decision 3) |
| Q3 | Default annex of a Simples supplier inside the DAS: Annex I for goods and III for services, editable? | Yes |
| Q4 | Offer quarterly Lucro Real too? | No, annual only; quarterly listed as not considered |
| Q5 | Which bracket of the Simples supplier gives the DAS share of CBS/IBS? The supplier's revenue is unknown | The first bracket of the annex (the most common case); stated in the help |
| Q6 | The LC 224/2025 "acréscimo de 20% nos percentuais" read as relative (32% × 1,2 = 38,4%) or as points (32% + 20%)? The survey marks it PENDENTE | Relative, as the survey suggests; implemented that way |
| Q7 | LC 224/2025 CSLL increase starts on 01/04/2026 (fourth month after publication) or 01/01/2026? The survey marks it ambiguous | 01/04/2026; implemented that way |
| Q8 | The 30% limit of loss offset also for the CSLL (Lei 9.065/1995, art. 16), not surveyed yet | Yes, the same 30%; implemented that way, to confirm in the survey |
