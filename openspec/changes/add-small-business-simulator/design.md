# Design

## Context

See `proposal.md` (Why) and the four specs for the requirements. What shapes the approach:

- **The consumption side is done.** Change 6 (`add-legacy-vs-new-comparison`) is live at `/comparativo`. `src/comparativo/` already has:
  - the versioned and approved legal data, with a hash check;
  - the transition schedule;
  - the legacy taxes;
  - the Simples Nacional DAS with versioned annex tables, the ISS cap and the fator R;
  - the MEI;
  - the new system through the official engine;
  - the same-price reading.
  The proposal asks for change 6 to be archived first. Its open tasks are listed in `docs/proximos-passos.md`: annex from the official table, sublimit, CPP of Annex IV, the owner's visual check. Decision 9 says which of them this change closes.
- **The screen pattern is done.**
  - `src/lib/simulador.ts` gives one answer store for the form and the assistant, with "Não sei", editable defaults and the share link.
  - `src/components/simulador/` holds the brand's question components.
  - The engine runs in a Web Worker, with results sent as plain data (`src/lib/serializar.ts`).
  - Playwright and axe test the page in CI.
- **What is missing is the direct side:**
  - the company's IRPJ, CSLL and INSS;
  - the owner's IRPF on pró-labore;
  - the rules on distributed profits of Lei 15.270/2025;
  - the search for the best pró-labore.
  None of it goes through the official engine, which covers only CBS, IBS and IS. The legal values are being surveyed in `docs/dados-pme.md` for the owner's review (as in change 6, group 1).
- **Static site, no floating point.** Money and rates use bigdecimal.js, and the floating-point ban test also covers the new core folder.

## Goals / Non-Goals

**Goals:**
- One answer per visitor: the cheapest eligible option for company and owner together, with the ranking, the exclusions and their reasons, and the year by year view.
- Reuse change 6 for every consumption tax. This change adds only direct taxes, the owner's taxes and the ranking.
- Every legal value in versioned, sourced data, approved by the owner before code uses it, with the owner's rule for values not fixed yet (repeat the current one and say it may change; every rate editable).
- A pure TypeScript core under the same 90% coverage gate.

**Non-Goals:**
- Lucro Real, and revenue above the Lucro Presumido or Simples limits: the company simulator (change 8). The result links to it.
- Carnê-Leão and individuals without a CNPJ (proposal, decision 3).
- Accounting fees, ancillary obligations, specific municipal regimes and retirement value: listed as not considered.
- Storing anything about the visitor: the CNPJ goes only to the lookup the visitor asks for, and to their own share link.

## Decisions

### 1. Module layout: `src/pme/` beside `src/comparativo/`

| Path | Content |
| --- | --- |
| `src/pme/dados/*.json` | IRPJ/CSLL, INSS, IRPF and distributed-profit data, with `versao.json` and a hash, as in change 6 |
| `src/pme/dados.ts` | Validation of those files. It reuses the readers of `src/comparativo/dados.ts`, which get exported for this |
| `src/pme/diretos.ts` | The company's IRPJ, CSLL and INSS (spec `direct-taxes-calculation`) |
| `src/pme/pessoa.ts` | The owner's INSS and IRPF on pró-labore, the distributed profit and its tax (spec `owner-income`) |
| `src/pme/opcoes.ts` | One option in one year at one pró-labore: consumption taxes, direct taxes, owner's taxes, total |
| `src/pme/divisao.ts` | The best pró-labore per option and the split table |
| `src/pme/simular.ts` | Eligibility, ranking, tie, recommendation sentence and the year by year view |
| `src/pme/perfis.ts` | Profiles: activity, annex, fator R, defaults and help |
| `src/pme/perguntas.ts` | The questions and the conversion of the answers |
| `src/pme/cnpj.ts` | CNPJ validation, the lookup, parsing and discarding personal data |
| `src/components/pme/` | The island, the Web Worker, the result and the tables |
| `src/pages/simulador-pme.astro` | The page, replacing the "Em breve" page |

The second use of the direct-tax modules is the company simulator (change 8), which will add Lucro Real next to the same IRPJ/CSLL/INSS code. That is why they live in their own files and not inside `simular.ts`.

*Alternative:* put it all in `src/comparativo/`. Rejected: that folder is the consumption side with its own approved data version. Mixing in income taxes would make every IRPF change bump the comparison's data version.

### 2. Consumption taxes come from change 6, at the same final price

For each option and year, the consumption taxes come from `tributar()` of `src/comparativo/comparar.ts`, with the same-price reading: the visitor's revenue is what customers pay.

| Option | Call |
| --- | --- |
| MEI | `calcularMei` (fixed DAS, plus CBS/IBS from 2027) |
| Simples, CBS/IBS inside | `calcularDas` with `cbsIbsForaDoDas: false` |
| Simples, CBS/IBS outside (from 2027) | `calcularDas` with `cbsIbsForaDoDas: true`, plus CBS/IBS through the engine |
| Lucro Presumido | `estimarLegado` plus CBS/IBS through the engine |

The same-price search (`ajustar`) is exported from `comparar.ts` and reused, not copied.

These amounts do not depend on the pró-labore, except through the fator R, which changes the annex. So they are calculated once per option and per annex, and the split search (decision 5) reuses them.

### 3. Time unit: a typical month, with the yearly rules applied on the year

The visitor gives a monthly revenue. The simulation assumes 12 equal months:
- RBT12 = 12 × the monthly revenue, unless the visitor gives it;
- the IRPJ is quarterly: the additional applies to the presumed profit above R$ 60.000,00 per quarter, calculated on three months and shown per month;
- the yearly rules (IRPFM, the exemption limits of distributed profits) are applied on 12 months.

The result shows the month and the year (12×). The assumption is listed in "o que não consideramos" (seasonal revenue).

### 4. The total compared: company plus owner

For one option, year and pró-labore *p*:

| Part | Amount |
| --- | --- |
| Consumption taxes | Decision 2 |
| IRPJ and CSLL | Lucro Presumido only. In the Simples and the MEI they are inside the DAS |
| Employer INSS | 20% of *p* and of the payroll outside the Simples, and in Annex IV. Zero in the other annexes and in the MEI |
| Owner's INSS | 11% of *p*, limited to the ceiling. The MEI pays its fixed INSS instead |
| Owner's IRPF on *p* | Monthly table, owner's INSS deducted, Lei 15.270/2025 reduction |
| Tax on distributed profit | Withholding above the monthly threshold, the IRPFM on the year, and the warning when the exempt limit without full bookkeeping is exceeded |

**Total = sum of the rows.** The distributed profit is revenue − consumption taxes − IRPJ − CSLL − employer INSS − *p* − payroll − other costs. The owner's net yearly income = *p* − owner's INSS − IRPF + profit − tax on profit.

The visitor is asked the payroll of employees and the other monthly costs. Both are needed for the fator R and for the profit. "Não sei" means zero, and the result says so.

### 5. Best pró-labore: candidate points, not a numeric search

Within one annex, the total grows with *p*: each real of pró-labore adds INSS and IRPF and removes the same real from a profit that is exempt or taxed less. The total can only drop where the annex changes (the fator R reaching 28%). So the minimum is at one of these points:

| Candidate | When |
| --- | --- |
| Minimum wage of the year | Always (the floor) |
| Lowest *p* with fator R ≥ 28%: (0.28 × RBT12 ÷ 12 − payroll), rounded up to the cent | When the activity is subject to the fator R and the value is above the minimum wage |
| The visitor's own pró-labore | When given (shown, not chosen unless cheapest) |

The table "Ver outras divisões" shows these points, plus the INSS ceiling for reference.

The margin rule of the spec: when the best *p* gives a fator R between 28% and 29%, the result warns and shows the *p* for 29%.

A property test scans *p* in steps of R$ 50 from the minimum wage to 3× the fator R point. No point of the scan may beat the chosen candidate by more than one cent. If the law ever creates another kink, that test fails.

*Alternative:* golden-section or secant search over *p*. Rejected: the function has a jump at the fator R, where those methods fail, and the candidate set is exact.

### 6. Eligibility and exclusions

| Option | Excluded when | Reason shown |
| --- | --- | --- |
| MEI | yearly revenue above the year's MEI limit; activity not in the MEI list; more than one employee; partners | "faturamento acima do limite do MEI (R$ …)", and the others |
| Simples (both) | RBT12 above the Simples limit; activity barred from the Simples | "faturamento acima do limite do Simples (R$ 4,8 milhões)" |
| Simples, CBS/IBS outside | year before 2027 | "a opção existe a partir de 2027" |
| Lucro Presumido | yearly revenue above the Lucro Presumido limit | the limit and the law |
| All | none left | link to the company simulator |

The activity lists (MEI occupations, activities barred from the Simples) come from the survey (`docs/dados-pme.md`). Until the owner approves them, the profiles cover only activities that are clearly allowed (decision 7).

### 7. Profiles: a short list over the comparison's activities

| Profile | Activity (change 6) | Default annex | Fator R | Notes |
| --- | --- | --- | --- | --- |
| Tech PJ | `servicos-geral` (software services) | V | yes | III when fator R ≥ 28% |
| MEI | chosen from the allowed list | — | — | Only the MEI and the Simples are compared when eligible |
| Médicos e saúde | `saude` | V | yes | 60% reduction in the new system; ISS fixo of the society offered |
| Outras profissões regulamentadas | `profissoes-intelectuais` | V | yes | 30% reduction; ISS fixo offered (advogados use Annex IV) |
| Comércio | `mercadorias-geral` | I | no | |
| Serviços em geral | `servicos-geral` | III | no | |

The annex can be edited. There is no official table from CNAE to annex: the annex follows the kind of revenue, not the CNAE, and `ATIVIDADE_SIMPLES_NACIONAL` is keyed by kind of revenue (survey, `docs/dados-pme.md`). So the CNPJ prefill fills the Simples and MEI status and shows the CNAE, and the annex comes from the profile, marked as an assumption the visitor can change.

### 8. Fixed ISS of professional societies

`estimarLegado` (change 6) gets an optional `issFixoMensal`: number of professionals × the yearly amount per professional ÷ 12. With it, ISS is that amount instead of a rate on revenue, for the years in which ISS exists (to 2032; in 2029–2032 multiplied by the transition factor, like the rate). Its step cites DL 406/1968, art. 9, §§ 1 and 3, and the note says it depends on the municipality accepting the society.

The amount per professional is typed by the visitor. There is no national value. "Não sei" falls back to the ISS rate question.

### 9. What this change closes from change 6

| Item of change 6 | Here |
| --- | --- |
| CPP of Annex IV outside the DAS | Done in `diretos.ts` (spec Annex IV scenario) |
| Annex from `ATIVIDADE_SIMPLES_NACIONAL` (5.1) | Not possible from the CNAE: the table is keyed by kind of revenue. Task 5.1 of change 6 is rewritten to "annex chosen by the visitor or the profile" |
| State sublimit of the Simples for ICMS and ISS | Stays out: above it, ICMS and ISS are paid outside the DAS. Listed as not considered |

### 10. CNPJ lookup from the browser

`cnpj.ts` validates the format and the check digits, including the alphanumeric CNPJ from July 2026, before any request. The lookup is a `fetch` from the page to BrasilAPI, only on click, with an 8-second timeout (`AbortController`).

The response is parsed into a closed type with only the fields the spec lists. Everything else (partners, address, phone, e-mail) is dropped by the parser, so it never reaches the page state. A test feeds a response with partners and checks that no partner name survives the parser.

BrasilAPI answers with `access-control-allow-origin: *` (tested in the survey), so the page calls it directly and no proxy is needed. The domain goes into the CSP `connect-src`.

| Answer | Message (spec) |
| --- | --- |
| 200 | Show the facts and ask for confirmation |
| 400 | "CNPJ inválido, confira os números" (normally caught before the request) |
| 404 | No company with that CNPJ |
| 429 | Try again in a few minutes. BrasilAPI does not document its limit, so any 429 counts |
| 5xx, timeout, unexpected body | "Não conseguimos consultar o CNPJ agora…" |
| No network (`navigator.onLine` false or a network error) | Offline message |

The Simples and MEI status come from the booleans `opcao_pelo_simples` and `opcao_pelo_mei`, not from the dates: the survey found a company with both dates filled and the boolean false. `razao_social` is the owner's name for individual entrepreneurs, so it is discarded too.

A scheduled GitHub Action (weekly) runs `scripts/check-brasilapi.ts` with a public company's CNPJ through the same parser. It fails when a field used by the site is missing or changes type, and GitHub notifies the owner (spec: Lookup contract monitored).

### 11. Computation in a Web Worker

The same pattern as `/comparativo`: the worker downloads and caches the official database, runs every option, year and candidate pró-labore, and sends the result as plain data. A full simulation is at most 4 options × 8 years × 3 candidates of direct taxes, plus the consumption taxes once per option, annex and year. That is about 100 engine calls, under a second in the worker.

### 12. Result

1. The "conteúdo educativo" disclaimer.
2. The recommendation sentence (spec), or "praticamente o mesmo" when the two cheapest differ by less than 1% of the total.
3. The ranking: option, month, year, difference to the cheapest, and the best pró-labore of each.
4. The excluded options with their reasons.
5. "Ver outras divisões": the split table (decision 5).
6. Credits of business customers per option: the customer's cost after credits.
7. The year by year ranking from 2026 to 2033, highlighting the years in which the cheapest option changes.
8. The steps, sources, data versions, what is not considered, and the share buttons (as in change 6).

### 13. Tests

| Layer | How |
| --- | --- |
| Data | Validation, hash and version, sources on every value (as in change 6) |
| Direct taxes and owner | One test per spec scenario, with worked numbers written by hand in the test |
| Split | Candidate points, plus the property scan of decision 5 |
| Ranking | Eligibility table, tie, recommendation sentence, year by year changes |
| CNPJ | Check digits (numeric and alphanumeric), every failure case of the spec with a fake `fetch`, discarding personal data |
| Page | Playwright: form and assistant give the same answer, the CNPJ flow with a mocked BrasilAPI, axe in both themes, print |

## Security & Observability

- No secret: BrasilAPI needs no key.
- The CNPJ is sent only on click. The parser keeps only company fields, so the personal fields never reach state, storage or analytics. A test asserts this.
- The CSP gains `connect-src https://brasilapi.com.br`. The headers test of the site covers it.
- Nothing is logged: the site has no server-side code on this path.

## Risks / Trade-offs

| Risk | Mitigation |
| --- | --- |
| Lei 15.270/2025 rules for distributed profits are new, with little official guidance | Every rule cites the article. The result recommends the accountant. Cases outside the rules (for example profits from before 2026) are listed as not considered |
| The typical month hides seasonality and the quarterly IRPJ | Said in "o que não consideramos" |
| BrasilAPI is community-run and may change or go down | Optional feature, failure messages, weekly contract check |
| IRPF tables and INSS ceiling for 2027 onwards are not set | Owner's rule: repeat the current value with the "pode mudar" notice, and every rate editable |

## Open Questions

The legal survey is in `docs/dados-pme.md` (PT-BR), with a proposal for each item. The owner accepted every proposal on 22/12/2026; the table below records what was decided.

| # | Question |
| --- | --- |
| D1 | Exempt profit in Lucro Presumido without full bookkeeping: the Receita gives two readings (all taxes or only IRPJ subtracted) |
| D2 | Exempt profit in the Simples: only the IRPJ share of the DAS, as the Receita reads LC 123, art. 14 |
| D3 | Yearly minimum tax (IRPFM, Lei 9.250, arts. 16-A and 16-B): calculate it, or only warn above R$ 600 mil, since the reducer has no rule for Presumido and Simples |
| D4 | 10% withholding on profit above R$ 50 mil a month, on the whole amount, in every option |
| D5 | The partner's 11% INSS in the Simples |
| D6 | The 2029–2032 ISS cut applied to the fixed ISS |
| D7 | The 16% IRPJ presumption for services up to R$ 120 mil a year (Lei 9.250, art. 40) |
| D8 | Revenue range covered: up to the Simples limit, sending larger cases to the company simulator |
| D9 | Values from 2027 on: the owner's rule (repeat 2026, notice, editable) |
| D10 | Third-party contributions and RAT on employees' payroll: not calculated |
| P1 | Year of the main result: 2026 or 2027 |
| P2 | CBS/IBS credits on purchases for the options outside the DAS: ask the purchases or not |
| P3 | Other company costs, needed for the profit to distribute: ask them, with "Não sei" = zero |
