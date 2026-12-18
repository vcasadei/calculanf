# Proposal

## Why

This is CalculaNF's main product and its difference from the competitor
`calculeimposto.com.br`, which only previews a service invoice: telling a MEI,
a tech PJ, a doctor or another self-employed professional **which way of
paying taxes costs them less**, today and after the reform, counting every tax
that actually changes the answer (consumption taxes, IRPJ, CSLL and INSS) and
whether their customers are companies that can use tax credits.

## What Changes

- A simulator that, for the visitor's situation, calculates and ranks the
  options they are eligible for:
  - MEI (when eligible);
  - Simples Nacional, with IBS/CBS inside the DAS;
  - Simples Nacional, with IBS/CBS paid outside the DAS in the regular regime
    (the option created by LC 214/2025, from 2027);
  - Lucro Presumido.
- Simples Nacional calculation from the LC 123/2006 annexes (brackets, nominal
  rates, deductions, tax split), including the fator R that moves services
  between Annex III and Annex V; the annex tables are transcribed from the law
  with their source, since the Receita database does not contain them.
- IRPJ, CSLL, INSS (pró-labore and employer contribution) and the legacy and
  new consumption taxes for the Lucro Presumido option.
- The share of revenue from business customers (asked in plain language),
  which decides whether paying IBS/CBS outside the DAS is worth it.
- Optional "Preencher com meu CNPJ": public CNPJ data from BrasilAPI fills the
  company type, activity (CNAE) and Simples/MEI status after the visitor
  confirms.
- The owner's personal side: income tax and INSS on pró-labore, the rules on
  distributed profits (Lei 15.270/2025), and the split between pró-labore and
  profit that gives the lowest total for the company and the owner together.
  The guided assistant explains this step by step.
- A result that names the cheapest option, how much less it costs per month
  and per year, the ranking of all options, why each ineligible option was
  excluded, and the same comparison year by year through the transition.

No **BREAKING** changes.

## Capabilities

### New Capabilities
- `small-business-simulator`: Compares and ranks the tax options a small business or self-employed professional can choose, by profile, and recommends the cheapest.
- `simples-nacional-calculation`: Calculates the Simples Nacional DAS and the MEI contribution from the LC 123/2006 rules, including the fator R and the IBS/CBS-outside-the-DAS option.
- `direct-taxes-calculation`: Calculates IRPJ, CSLL and INSS for the Lucro Presumido option and the pró-labore.
- `owner-income`: Calculates the owner's income tax and INSS on pró-labore and the rules on distributed profits, and finds the best split between pró-labore and profit.
- `cnpj-prefill`: Optional lookup of public CNPJ data to prefill the simulator, with confirmation and failure handling.

### Modified Capabilities
<!-- None. -->

## Impact

- **Data:** a new versioned data file with the LC 123/2006 annex tables, MEI
  values and Lucro Presumido presumption percentages, each with its legal
  source; maintained by hand and reviewed when the law changes.
- **Personal data:** the CNPJ is sent to BrasilAPI only when the visitor
  clicks; partners' names, address and phone returned by the lookup are
  discarded without being displayed or stored. The privacy page covers it.
- **Third-party service:** BrasilAPI (free, no key, community-run, no
  availability guarantee); the simulator works without it.
- **Content Security Policy:** BrasilAPI's domain added for `connect-src`.
- **Dependencies:** none new expected.

## Decisions taken in review

1. The comparison includes the owner's personal taxes: income tax and INSS
   on pró-labore and the rules on distributed profits.
2. The simulator finds the best pró-labore for each option (for example, the
   minimum that reaches 28% when the fator R applies) and also accepts the
   visitor's own value to compare.

## Open questions (answer before design)

1. Do the options include **Carnê-Leão as a self-employed person (pessoa
   física)**, without a CNPJ? Many doctors and tech professionals compare
   "PJ vs autônomo PF". Including it means also calculating personal income tax.
2. Below which difference are two options a "practical tie"? The spec proposes
   1% of the total; confirm or change.
