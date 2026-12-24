# Proposal: add-assistant-form-filling

## Why

Visitors describe their situation in their own words: "sou PJ numa consultoria de software,
gero 20 mil de nota por mês, qual o melhor pró-labore para levar mais dinheiro para casa?" or
"vendo 300 mil por mês, é melhor Lucro Presumido ou Real?". Today Continha only answers questions
from the reviewed base, and the triage asks one fixed path of questions. The visitor still has
to find the right simulator and type every number again.

The simulators already compute the best option: the PME simulator finds the ideal pró-labore and
compares MEI, Simples and Presumido, and the company simulator compares Presumido and Real with
the break-even margin. What is missing is turning the visitor's sentence into the simulator's
fields. That part needs no tax knowledge and no AI model. It is text recognition that we can
test case by case. It runs in the browser and is served by GitHub Pages like the rest of the
site (owner's choice on 23/12/2026: path A, rules and no model).

## What Changes

- **Understanding a scenario (no AI model).** A recognizer in the browser reads the sentence and
  extracts, each with the exact words it came from:
  - amounts: "20 mil", "20k", "R$ 20.000", "1,2 milhão", "vinte mil";
  - their period: per month, per year, "nos últimos 12 meses";
  - the kind of business, mapped to the PME profiles ("PJ de tecnologia", "saúde", "profissões
    regulamentadas", "comércio", "serviços", MEI) and to the official activity list;
  - the current regime: MEI, Simples, Presumido, Real;
  - state and city, from the official municipality list;
  - payroll or pró-labore, purchases or costs, profit or margin (%), and who the clients are
    (companies or consumers).
- **Choosing the simulator.** From what was recognized:
  - pró-labore or "levar para casa" → PME simulator;
  - Presumido vs Real, or revenue above the Simples limit → company simulator;
  - "hoje vs depois da reforma" → comparison.

  When the sentence does not decide it, Continha asks.
- **Show, confirm, then fill.** Continha prints a receipt ("Entendi") listing each field it will
  fill, its value and the words it came from. The visitor can fix or drop any line.
  - Only after "Preencher" does it fill the form: the one already open if it is the right
    simulator (lines that change an existing answer are marked), or it opens the right one
    already filled in.
  - Anything the simulator still needs is asked one question at a time, as in today's assistant
    mode.
  - The answer itself always comes from the official engine, with its sources, never from
    Continha.
- **Knowing the open form.** On a simulator page Continha reads the page context it already
  receives (`src/lib/contexto-pagina.ts`): which simulator is open and what is filled. Its input
  accepts both questions (base search, as today) and scenarios. A sentence with amounts or a
  business description is treated as a scenario.
- **Never guessing:**
  - conflicting values ("20 mil por mês" and "300 mil por ano") are asked about, not averaged;
  - a business type that matches no profile is asked about;
  - out-of-range values show the simulator's own limit message;
  - a sentence with nothing recognizable gets "Não entendi" and the first question of the
    triage.
- **Many scenarios, tested.** A corpus of several hundred sentences with the expected fields,
  covering the four calculators, the regimes, the professions and the ways people write numbers.
  - It runs in the unit tests; I write it during development, with help from the local model on
    the owner's computer, and check every line. Production never uses a model.
  - Each documented scenario is also an end-to-end test that takes its screenshot, so the docs
    cannot drift from the site.
- **Documentation page with at least 20 scenarios** (`docs/assistente-cenarios.md`): for each one,
  the sentence, what Continha understood, the simulator it filled, the result and a screenshot.
  It is linked from the README and from `docs/assistente.md`.

No **BREAKING** changes. Questions to the reviewed base keep working as today.

## Capabilities

### New Capabilities
- `assistant-form-filling`: recognizing a scenario in the visitor's sentence, choosing the
  simulator, confirming and filling its form; the scenario corpus and the scenarios page.

### Modified Capabilities
(none: the mascot and the assistant keep their requirements; the new input mode is a requirement
of `assistant-form-filling`)

## Impact

- **Personal data:** none. The sentence stays in the browser's memory: it is not stored, not sent
  and not in the URL. Only the filled answers go into the URL fragment, as the triage does today.
  The usage analytics never receive the sentence.
- **Dependencies:** none. Plain TypeScript, with BigDecimal for amounts.
- **Code:**
  - a new recognizer under `src/assistente/`;
  - Continha's panel and `/assistente` gain the "Entendi" receipt;
  - each simulator accepts being filled from Continha on its own page.
- **Content:** the list of words that point to each profile and activity ("dev", "programador",
  "consultoria de TI" → PJ de tecnologia) is a business mapping. I draft it from the profile labels
  and the official activity names, and the owner reviews it before it goes live, like the base.
- **Development only:** the local Qwen drafts test sentences and word variants; I check each one.
  Nothing it writes ships unchecked.
- **Size:** a few tens of KB of rules and word lists, loaded with Continha.

## Open Questions

All answered by the owner on 23/12/2026: every recommendation below was approved. Writing the specs refined Q3: a regime named only as the current one ("estou no Presumido") fills the regime question and does not choose the simulator; only comparing Presumido and Real, or revenue above R$ 4,8 milhões, chooses the company simulator. The owner approved the specs with this refinement on 23/12/2026, together with: only conversions (× 12, ÷ 12, margin into profit) are calculated, always shown; a yearly amount in the PME fills the last 12 months and the monthly ÷ 12; an amount with no period is asked; a state abbreviation alone fills only the state.

| # | Question | Recommendation |
| --- | --- | --- |
| Q1 | Which calculators does it fill in this change? | PME, company and comparison. The item calculator needs a product code (NCM or NBS) search, a different problem: leave it to a later change and, for now, answer "quanto de imposto num notebook" by opening the item calculator with the search filled |
| Q2 | Who reviews the words that map to each profile and activity? | I draft them from the official names and the profile labels; the owner reviews the table in `docs/` before it goes live |
| Q3 | "Levar mais dinheiro para casa", "pagar menos imposto" with no regime mentioned: which simulator? | PME when the revenue fits the Simples (up to R$ 4,8 milhões a year) or is not said; company simulator when Presumido or Real is named or the revenue is above that |
| Q4 | On a simulator page, does the sentence replace answers already filled? | Only after confirmation, with the changed lines marked on the receipt; answers the sentence does not mention stay |
| Q5 | One input for questions and scenarios, or a separate "Descreva sua situação" button? | One input: a sentence with amounts or a business description is a scenario, anything else a question. Plus a suggestion "Descreva sua empresa em uma frase" on the home page and on the simulators |
| Q6 | Numbers written in words ("vinte mil", "um milhão e meio")? | Yes, the common forms up to millions |
| Q7 | The 20+ scenarios of the docs page: who chooses them? | I propose them in the specs (across professions, regimes, amounts, cities and the "Não entendi" and conflict cases); the owner approves the list with the specs |
