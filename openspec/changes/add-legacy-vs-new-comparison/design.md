# Design

## Context

See `proposal.md` (Why) and the four specs for the requirements. What shapes the approach:

- **The engine is ready, but per operation.** `createEngine().calcularRegimeGeral()` reproduces `POST /regime-geral` with parity against the official API. It needs a municipality, a date and items with `cst`, `cClassTrib` and a base. Up to 31/12/2026 it reads the rates from the official tables. From 01/01/2027 it **requires** `aliquotasNominais` (cbs, ibsEstadual, ibsMunicipal), because no rate is fixed in the tables yet. It already returns the step-by-step calculation (`memoriaCalculo`). The parity fixtures already cover nominal rates in 2027 (`tests/parity/fixtures/calculo/aliquotas_nominais_2027.json`).
- **The database covers part of what the comparison needs.**
  - It has the reduced-rate classifications (`CLASSIFICACAO_TRIBUTARIA`, `PERCENTUAL_REDUCAO`), NCM and NBS with descriptions, the states and municipalities, and the mapping from kind of revenue to Simples annex (`ATIVIDADE_SIMPLES_NACIONAL`, from 2027).
  - It does not have the legacy taxes, the transition shares, the reference rates after 2026, the Simples brackets or the MEI values.
- **The data release is not reachable by the browser.** The database is published as `calculadora.db.zip` in a GitHub release, which a page cannot read (different origin, zipped). `src/data/loader.ts` already downloads and caches `calculadora.db` and `sql-wasm.wasm` from given URLs.
- **The site is static.** Astro with Preact islands. The site-shell left unused simulator components (`AnswerStore`, `SimulatorShell`, `GuidedAssistant`, `FormField`, `ResultDisplay`, `ShareButtons`), never rendered or tested (site-shell groups 7 and 8, reopened).
- **No floating point.** A test forbids it in the engine. Money and rates use bigdecimal.js.

## Goals / Non-Goals

**Goals:**
- Every new-system amount comes from the official engine, with its own step-by-step calculation and legal basis.
- Every number the engine does not provide sits in one versioned, sourced data file, so a law change means a data change, not a code change.
- The calculation core (`src/comparativo/`) is pure TypeScript, has no browser APIs, and meets the same 90% coverage gate as the engine.
- The comparison page is also where the simulator shell (site-shell groups 7 and 8) gets built and tested for real.

**Non-Goals:**
- Per-item invoice calculation: the comparison treats the amount as one operation (change 10 covers items).
- ICMS tax substitution, state tax benefits, the DIFAL and special municipal regimes: listed as not considered, as the spec requires.
- Imposto Seletivo amounts while its rates are not in law (spec `transition-schedule`).
- A server: everything still runs in the browser.

## Decisions

### 1. Module layout: `src/comparativo/` for the core, Preact islands for the screen

| Path | Content |
| --- | --- |
| `src/comparativo/dados/*.json` | The hand-maintained data (decision 3) |
| `src/comparativo/dados.ts` | Loads and validates the data; picks the version valid on a date |
| `src/comparativo/transicao.ts` | Schedule of a year: which taxes apply, at what share and rate |
| `src/comparativo/legado.ts` | Today's PIS, COFINS, ICMS, ISS and IPI |
| `src/comparativo/simples.ts` | Simples Nacional DAS, fator R and MEI (spec `simples-nacional-calculation`) |
| `src/comparativo/novo.ts` | Builds the engine input for a year and reads its answer |
| `src/comparativo/comparar.ts` | The year-by-year comparison: both readings and customer credits |
| `src/comparativo/passos.ts` | The plain-language steps and legal basis shown with every result |
| `src/components/comparativo/*.tsx` | Inputs, result, chart and table |
| `src/pages/comparativo.astro` | The page, replacing the "Em breve" page |

Names follow the engine's convention (Portuguese domain names, English docblocks).

The Simples module lives here because the comparison needs it first (owner decision, P10). The small business simulator (change 7) imports it; that is the second use that justifies a module of its own.

*Alternative:* put everything in `src/engine/`. Rejected: the engine is a port held to parity with upstream, and mixing CalculaNF's own rules into it would blur what the parity proves.

### 2. New system through the official engine, one call per year

For each year from 2026 to 2033, `novo.ts` builds one `OperacaoInput`:
- date: 1 July of that year;
- municipality and state: the visitor's;
- one item: base = the amount, `cst` and `cClassTrib` from the chosen activity (decision 4);
- from 2027: `aliquotasNominais` from the year's schedule (decision 3).

The engine returns CBS and IBS with their own steps. `comparar.ts` then applies the year's shares:
- 2026: test rates shown for information only, not added to the burden;
- 2027 and 2028: CBS full, IBS at the test rate;
- 2029 to 2032: ICMS and ISS at 90/80/70/60%.

So the year's total is legacy share + new share.

*Alternative:* calculate CBS and IBS with a formula of our own. Rejected: it would duplicate the parity-tested reductions and classifications and could drift from the official result.

**Calls:** about 8 years × 2 readings = 16 engine calls per recalculation. Each is a few small SQLite queries. Recalculation is debounced (300 ms) and runs in a Web Worker if measurement shows input lag over 100 ms (task-level check, not assumed).

### 3. Hand-maintained data: JSON with source and validity on every value

Files in `src/comparativo/dados/`:

| File | Content | Source |
| --- | --- | --- |
| `transicao.json` | Shares per year (PIS/COFINS, IPI, ICMS/ISS, CBS/IBS) | EC 132/2023 (ADCT arts. 125 to 133), LC 214/2025 |
| `aliquotas-referencia.json` | CBS and IBS nominal rates per year from 2027; each marked `lei` (fixed by the Senate resolution, LC 214/2025) or `estimativa` (TCU / Ministério da Fazenda, with publisher and date) | Senate resolution; TCU (11.3% CBS 2027, TC-006.529/2026-7); Nota Cetad/Coest nº 191/2026 |
| `icms-estados.json` | General internal ICMS rate of each of the 27 states | Each state's law, with link |
| `legado.json` | PIS/COFINS rates per regime, ISS limits and the "Não sei" default (5%) | Leis 9.718/1998, 10.637/2002, 10.833/2003; LC 116/2003 |
| `simples.json` | Annexes I to V (brackets, nominal rates, deductions, splits per year), limits, MEI amounts | LC 123/2006 as amended (including by LC 214/2025) |
| `CHANGELOG.md` | One entry per data version | — |

Every value has this shape:

```json
{ "valor": "0.0925", "inicio": "2015-01-01", "fim": null,
  "fonte": { "norma": "Lei 10.833/2003", "artigo": "art. 2º", "url": "https://..." } }
```

Values are strings parsed with BigDecimal (no floating point).

`dados.ts` validates the files with a hand-written type guard, not a new dependency. The test suite fails when:
- a value has no `fonte.url`;
- validity periods overlap or leave gaps;
- a year from 2026 to 2033 is missing;
- the data version was not bumped while the file hash changed. A test keeps the hash and version in step.

The data version, for example `comparativo-2026.12.1`, appears in every result next to the database version (spec `transition-schedule`).

Collecting each value with its source is its own task group. The owner reviews that list before the code uses it, because these are legal numbers.

*Alternative:* add the data to the SQLite database. Rejected: the database is rebuilt from the Receita's repository, and mixing our data into it would break the "official data only" promise of `official-tax-data`.

### 4. Activity → classification: a short curated list over the official table

The visitor does not know a `cClassTrib`. The input offers plain-language activities, each mapped to an official classification:
- "Serviço em geral" / "Venda de mercadoria em geral" → `000001`, full rate;
- health, education, food basket and the other reductions → their `cClassTrib` with the reduction from `PERCENTUAL_REDUCAO`.

The list `atividades.json` stores only the code and the label. The reduction and its legal basis always come from the database at run time. A test checks that every code exists and is valid on every date from 2026 to 2033.

### 5. Legacy taxes

`legado.ts` works on the gross amount (the taxes are inside the price):
- **PIS/COFINS** by regime: cumulative in Lucro Presumido; non-cumulative with credits in Lucro Real, with a purchases field; in the Simples, its share of the DAS.
- **ICMS** for goods, at the state's general rate.
- **ISS** for services, at the typed rate (5% for "Não sei").
- **IPI** only when the visitor says their product has it, with the rate typed.

The ICMS and ISS rates for 2029 to 2032 are the same rates multiplied by the year's share.

### 6. Two readings of the same amount (owner decision)

`comparar.ts` computes both readings for each year:
- **Same final price** (main reading): the amount *P* is what the customer pays.
  - Today: tax = legacy taxes inside *P*.
  - New system: the CBS/IBS base *B* solves *B* + new taxes(*B*) = *P*. That is one engine call on *P* to get the effective rate *t*, then *B* = *P* ÷ (1 + *t*), then a second call on *B*.
  - The business keeps *P* − taxes.
- **Same net amount:** the business keeps *L* = today's net. The new price is *L* plus the new taxes on *L*.

In transition years both systems coexist. The legacy share is inside the price and the new share is on top. The same two-step solution handles that, with the legacy share applied to the price.

*Alternative:* show one reading. Rejected by the owner (22/12/2026).

### 7. Customer credits

When customers are companies:
- **Today:** the credit follows the customer regime asked in the form. Lucro Real gives the PIS/COFINS credit at 9.25%. Lucro Presumido and Simples give none. ICMS gives a credit only for goods bought for resale or industrialization. "Não sei" assumes Lucro Presumido, marked as an assumption.
- **Simples seller with CBS/IBS inside the DAS:** the customer's credit is that share of the DAS.
- **2033 and the other cases:** the credit is the CBS and IBS charged, from the engine's answer.

The customer's net cost = price − credit.

### 8. Chart: plain SVG, no library

The chart has 8 stacked bars, one per year, split by tax. It is rendered as SVG by a Preact component, with the tax shown both by brand color and by pattern or label, so it does not rely on color alone. A `<table>` holds the same numbers. The SVG has `role="img"` and a text summary, and the table follows it (spec: screen reader).

*Alternative:* a chart library. Rejected: none is approved, and 8 bars do not justify one.

### 9. The official data on the same origin

The `pages` job of the CI:
1. downloads the latest `data-*` release;
2. unzips `calculadora.db`;
3. copies it and `sql-wasm.wasm` to `dist/dados/<versão>/`.

The page passes these URLs to `carregarDados`. Cloudflare compresses the 5.5 MB database to about 1.3 MB, and the loader keeps it in the browser cache per version.

The calculation starts only after the download. The form can be filled in meanwhile, with a progress note.

*Alternative:* fetch from GitHub releases. Not possible (decision context).

### 10. Inputs, state and modes

The screen reuses and finishes the site-shell components:
- `AnswerStore` keeps the answers;
- `SimulatorShell` switches between form and assistant;
- `FormField` with the post-it help and the "Não sei" index card.

No profile is asked (spec `guided-input`). The answers are mirrored to the URL fragment for sharing (site-shell `result-sharing`). The site-shell tasks of groups 7 and 8 move to this change's tasks, each verified on this page.

### 11. Tests

| Layer | How |
| --- | --- |
| `transicao`, `legado`, `simples` | Unit tests with worked examples. Each expected value is calculated by hand in the test, with the law article in its name |
| `novo` | Against the real database (skipped without it, like the engine tests), plus one test per year that the engine accepts the built input |
| `comparar` | The R$ 10.000,00 services in Lucro Presumido case of the spec, both readings, all 8 years, checked by hand once and frozen |
| Data | Decision 3 checks |
| Screen | Playwright: form and assistant give the same result; "Não sei" adds the assumption note; chart and table agree; axe with no violations |

Coverage gate: `src/comparativo/**/*.ts` is added to the 90% lines and branches rule.

## Security & Observability

- No secrets. No personal data leaves the browser. The URL fragment is never sent to a server.
- The database is served from the site's own origin, so the Content Security Policy does not need a new origin for it.
- Usage measurement waits for `add-usage-analytics`. This change only leaves the events' names in one place, for that change to use.

## Risks / Trade-offs

- [Reference rates after 2027 are estimates and will change] → Each rate is marked `lei` or `estimativa`, every result shows which, and the visitor can edit them (spec). Updating is a data-only change with a new version.
- [The Simples tables of LC 123 for 2027–2032, with the CBS/IBS share, are long and easy to mistype] → Transcribed in a dedicated task. Tests check each annex's last bracket and splits sum to 100%. The owner reviews the list.
- [ICMS general rates change by state law at any time] → Each has its validity dates and link. Updating is a data change.
- [The first visit downloads ~1.3 MB] → The form is usable during the download, and the file is cached afterwards. This is measured in the Core Web Vitals task.
- [Treating revenue as one operation hides per-item differences] → Stated in "what this does not consider", with a link to the item calculator once it exists.

## Owner decisions of 23/12/2026 (Simples Nacional)

| Question | Decision | How it is applied |
| --- | --- | --- |
| Annex from 2027 | From the official table, by kind of revenue | The comparison asks the kind of revenue from `ATIVIDADE_SIMPLES_NACIONAL`; the fator R decides III or V where the table says so. The same annex is used in 2026 |
| State sub-limit | Not calculated; optional information | Above R$ 3.600.000,00 the steps say ICMS and ISS leave the DAS and were not calculated |
| CPP outside the DAS in Annex IV | Shown as a separate cost | 20% of the monthly payroll with pró-labore (Lei 8.212/1991, art. 22, I and III), not added to the consumption taxes |
| Revenue in the first months | Proportional | Question "less than 12 months of activity?": the 12-month revenue is the month times 12 (LC 123/2006, art. 18, § 2º) |
| MEI limit in the first year | Not proportional | The full yearly limit applies |

## Open Questions

- The exact Senate resolution numbers for the 2027 CBS rate and the IBS reference rates: they are collected in the data task. This changes values, not the design.
