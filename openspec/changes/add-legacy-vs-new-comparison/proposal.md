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
  Amendment 132/2023 and LC 214/2025: the test year 2026, CBS replacing PIS and
  COFINS in 2027, IPI reduced to zero except for the Zona Franca de Manaus
  products, the gradual reduction of ICMS and ISS from 2029 to 2032 with the
  matching growth of IBS, and the full new system in 2033.
- New-system rates from the official engine where the official tables have
  them, and from the Ministério da Fazenda's official estimates of the reference
  rates otherwise, labeled as estimates and editable.
- A comparison screen: today vs 2033 in one sentence and two numbers, a
  year-by-year chart from 2026 to 2033, and a table with each tax per year.

No **BREAKING** changes.

## Capabilities

### New Capabilities
- `legacy-tax-estimation`: Estimate of today's PIS, COFINS, ICMS, ISS and IPI for an operation or monthly revenue, from editable average rates with sources.
- `transition-schedule`: The year-by-year 2026–2033 schedule of which taxes apply and at what share, transcribed from the law, with rates from official tables or official estimates.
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

## Open questions (answer before design)

1. Source of the average ICMS and ISS rates by state and activity (candidates:
   each state's general internal ICMS rate as published by the state, and the
   ISS range of 2% to 5% set by LC 116/2003 with a default of 5%). The values
   chosen will be listed with their sources for review.
2. The PIS/COFINS default for "today": cumulative (3.65%, usual in Lucro
   Presumido) or non-cumulative (9.25% with credits, Lucro Real), selected by
   the visitor's regime when known.
