# Proposal

## Why

Businesses above the Simples Nacional limit, or that already chose Lucro
Presumido or Lucro Real, also need to know what the reform does to them. For
them the reform's big change is the broad, non-cumulative credit of CBS/IBS on
purchases, which can make Lucro Real cheaper than it is today. The small
business simulator does not cover Lucro Real or input credits.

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
- `direct-taxes-calculation`: adds IRPJ and CSLL in Lucro Real (on accounting profit), which the small business change does not cover.

## Impact

- **Data:** Lucro Real parameters (rates, IRPJ additional threshold) added to
  the hand-maintained, sourced data file.
- **Personal data:** none; inputs stay in the browser.
- **Dependencies:** none new expected.

## Open questions (answer before design)

1. Is the visitor's profit asked directly (a margin) or derived from revenue
   minus the expenses they enter? Lay users rarely know their accounting profit.
2. Should IRPJ/CSLL tax incentives and loss carry-forward (compensação de
   prejuízos) be in scope, or listed as "not considered"?
