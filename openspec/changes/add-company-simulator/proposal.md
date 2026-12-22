# Proposal

## Why

Businesses above the Simples Nacional limit, or that already chose Lucro
Presumido or Lucro Real, also need to know what the reform does to them. For
them the reform changes the consumption taxes, but not in the same way it does
for the Simples: CBS and IBS are non-cumulative, with the same credits, in both
Lucro Presumido and Lucro Real. From 2027 the difference between the two
regimes is IRPJ and CSLL only (until 2026 it also includes PIS and COFINS,
cumulative in Presumido and non-cumulative in Real). The small business
simulator does not cover Lucro Real.

## What Changes

- A company simulator comparing Lucro Presumido and Lucro Real, today and year
  by year through the transition, for a monthly or yearly revenue, purchases
  and expenses.
- Lucro Real calculation: IRPJ and CSLL on the visitor's estimated accounting
  profit, PIS/COFINS non-cumulative with credits (until 2026), and CBS/IBS with
  credits on purchases from 2027.
- Purchases split by supplier type (regular regime, Simples Nacional with
  IBS/CBS inside the DAS, Simples with IBS/CBS outside, no credit), since the
  credit received depends on the supplier.
- Sales split by customer type and by rate category (full, reduced, zero) from
  the official tables.
- The same result format as the small business simulator: cheapest option,
  savings, ranking, transition view, transparency.

No **BREAKING** changes.

## Capabilities

### New Capabilities
- `company-simulator`: Compares Lucro Presumido and Lucro Real for a company, with CBS/IBS input credits by supplier type, today and through the transition.

### Modified Capabilities
- `direct-taxes-calculation`: adds IRPJ and CSLL in Lucro Real (on accounting profit), which the small business change does not cover. The capability is created by `add-small-business-simulator`, which must be archived first; until then this delta is written as ADDED.

## Impact

- **Data:** Lucro Real parameters (rates, IRPJ additional threshold) added to
  the hand-maintained, sourced data file.
- **Personal data:** none; inputs stay in the browser.
- **Dependencies:** none new expected.

## Decisions taken in review

1. The visitor's profit is asked (owner, 22/12/2026).
2. Loss carry-forward (compensação de prejuízos) is an optional field, limited
   to 30% of the period's profit (Lei 9.065/1995, art. 15) (owner, 22/12/2026).

3. When the visitor does not know the profit, the result shows the profit
   margin at which both regimes cost the same, instead of suggesting a margin
   (owner, 22/12/2026).
4. IRPJ/CSLL tax incentives are not considered and are listed in what the
   result does not consider (owner, 22/12/2026).

There are no open questions left for this change.
