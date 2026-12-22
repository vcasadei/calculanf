# Proposal

## Why

The first question a lay visitor has is "how much will I pay after the reform
compared to today?". The official engine only covers the new taxes; nothing
on the site estimates today's taxes or shows how the change happens year by
year between 2026 and 2033. This comparison is also the base that the small
business and company simulators build their recommendations on.

## What Changes

- An estimate of the current consumption taxes (PIS, COFINS, ICMS, ISS, IPI)
  for a sale or a monthly revenue, using average rates by state, municipality
  type and activity, always shown as assumptions the visitor can edit.
- The transition schedule from 2026 to 2033 as defined by Constitutional
  Amendment 132/2023 and LC 214/2025 as amended by LC 227/2026: the test year 2026 (test rates offset
  against PIS and COFINS, so no extra burden), CBS replacing PIS and COFINS in
  2027 (minus 0.1 point in 2027 and 2028, with IBS at 0.1%), IPI reduced to zero except for the Zona Franca de Manaus
  products, the gradual reduction of ICMS and ISS from 2029 to 2032 with the
  matching growth of IBS, and the full new system in 2033.
- New-system rates from the official engine where the official tables have
  them, and from the Ministério da Fazenda's official estimates of the reference
  rates otherwise, labeled as estimates and editable.
- The Simples Nacional calculation (DAS from the LC 123/2006 annexes, fator R,
  MEI, IBS/CBS inside or outside the DAS), so Simples businesses can compare
  from the start. The annex for each kind of revenue comes from the official
  table `ATIVIDADE_SIMPLES_NACIONAL` (from 2027); the brackets and rates are
  transcribed from the law. The small business simulator reuses it.
- A comparison screen: today vs 2033 in one sentence and two numbers, a
  year-by-year chart from 2026 to 2033, and a table with each tax per year.

No **BREAKING** changes.

## Capabilities

### New Capabilities
- `legacy-tax-estimation`: Estimate of today's PIS, COFINS, ICMS, ISS and IPI for an operation or monthly revenue, from editable average rates with sources.
- `transition-schedule`: The year-by-year 2026–2033 schedule of which taxes apply and at what share, transcribed from the law, with rates from official tables or official estimates.
- `simples-nacional-calculation`: Calculates the Simples Nacional DAS and the MEI contribution from the LC 123/2006 rules, including the fator R and the IBS/CBS-outside-the-DAS option.
- `legacy-vs-new-comparison`: The screen that compares the current and the new system for the visitor's situation, today vs 2033 and year by year.

### Modified Capabilities
<!-- None. -->

## Impact

- **Data:** a new versioned data file of legacy average rates and of the
  transition schedule, each value with its source; it is separate from the
  official Receita database and maintained by hand.
- **Personal data:** none; inputs stay in the browser.
- **Dependencies:** a chart library may be needed for the year-by-year chart;
  it will be proposed for approval in design (a plain SVG chart without a
  library is the alternative).

## Decisions taken in review

1. The Simples Nacional is in this change, not in the small business simulator
   (owner, 22/12/2026).
2. PIS and COFINS follow the visitor's regime, as the law sets: cumulative in
   Lucro Presumido, non-cumulative with credits in Lucro Real, inside the DAS in
   the Simples. There is no free default.

3. ICMS: the visitor picks the state and the estimate uses that state's
   general internal rate, transcribed from the state law with a link to it and
   editable. ISS: the visitor types their municipality's rate; "Não sei" uses
   5%, the maximum set by LC 116/2003, marked as an assumption (owner, 22/12/2026).

There are no open questions left for this change.
