# Design

## Context

- Continha (`src/components/continha/Continha.tsx`) already has:
  - a panel with the triage (`src/assistente/triagem.ts`) and the reviewed-base search (`src/assistente/busca.ts`);
  - the page context: simulators publish their answers in memory (`src/lib/contexto-pagina.ts`, published by `src/components/simulador/Simulador.tsx`).
- Simulators already open filled in from the URL fragment (`codificarRespostas` / `decodificarRespostas` in `src/lib/simulador.ts`), and in assistant mode with `?modo=assistente`.
- Each page component (`SimuladorPme.tsx`, `SimuladorEmpresa.tsx`, `Comparativo.tsx`) owns its answers and hands `responder(id, valor)` to `Simulador.tsx`.
- Answer values are plain strings:
  - option ids for choices;
  - the amount as typed for money (read by `lerDinheiro`);
  - the rate for percentages;
  - the 7-digit IBGE code for the municipality.
- The municipality list is in the official database. The browser only has it once a simulator's worker has loaded the database (several MB), which the home page never does.
- Activities are coarse: `src/comparativo/atividades.json` has 7, the PME has 6 profiles and 3 professions. The Simples activities come from the official table (`src/data/lookups/atividades-simples.ts`), which only a worker with the database has: Continha leaves that question to the comparison simulator.
- No new dependency (proposal). Amounts use bigdecimal.js, already in the site.

## Goals / Non-Goals

**Goals:**
- Pure, tested functions that turn one sentence into either a receipt, a question or "não entendi". The UI only renders the result.
- Every receipt line traceable to the exact words of the sentence.
- The 24 documented scenarios generated from one list, which feeds three things: the e2e test, the screenshots and the docs page.

**Non-Goals:**
- Filling the item calculator's items (only its search).
- Remembering sentences across pages or visits.
- Spelling correction beyond accents and case.
- Recognizing more than one company per sentence.
- New analytics events.

## Decisions

### 1. A pipeline of small pure modules under `src/assistente/entendimento/`

| Module | Input → output |
| --- | --- |
| `texto.ts` | Sentence → tokens normalized (lower case, no accents) with the start and end of each in the original, so any match can quote the original words |
| `valores.ts` | Tokens → amounts (BigDecimal) and percentages, each with its span |
| `contexto.ts` | Amounts → measure (revenue, pró-labore, salaries, purchases, costs, profit, margin, loss) and period, per clause |
| `negocio.ts` | Tokens → profile, profession, activity, regime, new company, clients, from the reviewed word list |
| `lugares.ts` | Tokens → state and city |
| `escolha.ts` | Facts → simulator, or a question naming two |
| `recibo.ts` | Facts + simulator questions → receipt lines, conversions, conflicts and pending questions |
| `entender.ts` | Sentence → `{ tipo: 'pergunta-base' }` \| `{ tipo: 'recibo', ... }` \| `{ tipo: 'perguntar', ... }` \| `{ tipo: 'nao-entendi' }` |

Each module is tested on its own. The corpus tests `entender` from end to end.

Alternative considered: one large rule file. It was rejected because a failing corpus line would not point to the stage that broke.

### 2. Amounts

- **Digits:** a dot followed by three digits groups thousands ("20.000"); a comma is the decimal separator ("1,2").
- **Multipliers:** "mil", "k", "milhão" or "milhões", "mi", "mm". Before a multiplier, a dot with one or two digits is a decimal point ("1.2 mi").
- **Prefixes and suffixes:** "R$" and "reais" are dropped.
- **Words:** units, tens and hundreds, plus "mil", "milhão" and "milhões", joined by "e", and "meio" as half of the preceding unit ("um milhão e meio"). Billions are out of range: such a sentence gets the simulator's own limit message.
- **Percentages:** "30%", "30 por cento".
- **Exactness:** everything is kept in BigDecimal. A division (÷ 12) keeps 2 decimals with HALF_EVEN, and the receipt shows it.

### 3. Measure and period: by clause, never by distance alone

- The sentence is split into clauses at ".", ";", "?", "!" and ",", and at "e" when the next word starts a new measure.
- Within a clause, an amount takes the measure of the trigger word in that clause ("faturo", "vendo", "gero de nota", "fatura", "faturamento", "pró-labore", "tiro", "folha", "salários", "compro", "compras", "gasto", "lucro", "margem", "prejuízo").
- Two triggers in one clause → the nearest one before the amount, else the nearest one after.
- An amount with no trigger in its clause is asked about ("Esse valor é o quê?").
- Period:
  - the clause's own period wins;
  - otherwise the only period said anywhere in the sentence applies (scenario 12: "fatura 12 milhões por ano, lucro de 1,5 milhão");
  - when the sentence says both periods and the clause neither, it is asked.
- "Prejuízo" and margins take no period.

### 4. The word list, reviewed like the base

- `src/assistente/palavras.json` holds the reviewed entries: `{ id, termos, perfil?, profissao?, atividade?, revisado: true }`.
- `palavras-rascunho.json` holds the drafts; the site never loads it. The same file also has the city nicknames ("BH", "Floripa", "Sampa", "POA") with their IBGE code.
- `scripts/assistente-palavras.ts tabela|aprovar <id>` works as `assistente-base.ts` does: it writes the review table `docs/assistente-palavras.md`, and `aprovar` moves an entry over with `revisado: true`.
- A unit test fails if `palavras.json` has an entry without `revisado: true`, or a term in two entries.
- Matching:
  - longest term first, on whole words;
  - "consultoria de desenvolvimento de software" beats "consultoria";
  - a term mapped to two entries is a conflict and is asked.

### 5. Places from a small file generated from the official database

- **States:** the 27 names and abbreviations are in code. An abbreviation counts only when written in upper case in the original sentence, because "se", "to", "es", "pa" and "ma" are Portuguese words.
- **Cities:** the `pages` job, and `scripts/dados-no-site.ts` locally, write `dist/dados/<tag>/municipios.json` next to the database: `[codigo, nome, uf]` from `MUNICIPIO` and `UF`, about 170 KB, about 60 KB compressed.
  - `atual.json` gains its path.
  - Continha downloads it only when a sentence has a place candidate: "em X", "de X", "moro em X", or a name after a comma.
  - Same origin, so the CSP stays as it is.
- **Matching:**
  - normalized names, longest match first;
  - a name present in more than one state needs the state in the sentence, otherwise it is asked;
  - an unknown name is ignored and noted on the receipt as "não reconheci 'X' como município".

Alternative: wait for a simulator's worker to load the database. It was rejected because the home page has no worker, and loading the whole database to read one name would cost several MB.

### 6. Choosing the simulator

`escolha.ts` applies the spec's table in this order:
1. A product's tax → item calculator.
2. Comparing Presumido and Real ("Presumido ou Real", "migrar para o Real/Presumido", "vale o Real") or annual revenue above R$ 4.800.000 → company.
3. Before and after the reform, or a transition year (2026–2033) → comparison.
4. Pró-labore, "levar para casa", "pagar menos", or annual revenue up to R$ 4.800.000 or not said → PME.

Two rules that hit with different results (for example 2 and 4 with revenue up to the limit) → "perguntar", naming both. A regime named only as current ("estou no", "sou do", "pelo Simples") is a fact for the regime question, never a rule. The R$ 4.800.000 limit is read from `src/comparativo/dados/simples.json`, not written again.

### 7. From facts to each simulator's answers

`recibo.ts` takes the simulator's own `Pergunta[]`, so labels, options and validation are the simulator's own (`validar`).

| Fact | PME | Company | Comparison |
| --- | --- | --- | --- |
| Profile / profession | `perfil`, `profissao` | via the entry's `atividade` | via the entry's `atividade` |
| MEI goods / services | `atividadeMei` | n/a | `atividade` |
| Revenue per month | `receita` | `receita` × 12 | `valor` |
| Revenue per year | `rbt12`, and `receita` = ÷ 12 | `receita` | `rbt12` (Simples) and `valor` = ÷ 12 |
| Current regime | `regimeAtual` | `regimeAtual` | `regime` |
| State, city | `uf`, `municipio` | `uf`, `municipio` | `uf`, `municipio` |
| Pró-labore | `prolabore` (monthly) | `prolabore` (yearly) | `folhaSimples` only if the Simples applies, with salaries summed and shown |
| Salaries | `folha` (monthly) | `folha` (yearly) | as above |
| Purchases | `compras` (monthly) | `compras` (yearly) | `compras` (monthly) |
| Profit, margin | n/a | `lucro` (margin × yearly revenue) | n/a |
| Loss | n/a | `prejuizo` | n/a |
| Clients | `clientes` | `clientes` | `clientes` |
| New company | n/a | n/a | `empresaNova` |

- A fact with no field in the chosen simulator is shown on the receipt as "não usado neste simulador".
- Each conversion becomes a line note ("300 mil × 12").
- Two values for one field that disagree after conversion become a "perguntar" with both.
- A value the simulator's `validar` rejects keeps that message on its line, and "Preencher" skips it.

### 8. Filling: a second in-memory channel next to the page context

`contexto-pagina.ts` gains `pedirPreenchimento(respostas)` and `assinarPreenchimento(fn)`, in memory only like the context.
- `Simulador.tsx` subscribes. It calls the page's `responder(id, valor)` for each line, in the order of the questions, so that conditional questions (`profissao` after `perfil`) become visible first. Then it switches to assistant mode at the first missing question.
- On another page, Continha opens `/<simulador>?modo=assistente#<codificarRespostas(...)>`, exactly as the triage does.
- Old values for the "antes → depois" marks come from `contextoAtual()`.
- **Item calculator:** a `#busca=<termo>` fragment fills its product search. It is a separate prefix, so the existing link format still loads.

### 9. The receipt in the panel

- A printed note in the receipt style Continha already uses, with "imprimindo" playing while it is built.
- Lines:
  - each line is a `<li>` with the label, an editable value (an input for amounts and rates, a select for choices), the origin in small type ("de: “15k por mês”") and a "Tirar" button;
  - changed lines show "R$ 10.000 → R$ 25.000".
- "Preencher" and "Cancelar" close it.
- Focus moves to the receipt's heading, and the receipt is announced by the panel's existing live region.
- "Perguntar" and "não entendi" use the panel's existing question and "não sei" states.
- The "Avise a gente" link of "não entendi" opens the error report with the sentence in its text, editable and visible, sent only when the visitor presses send (the one exception to the sentence staying in the browser, approved by the owner on 23/12/2026).

### 10. Question or scenario

`entender` returns `pergunta-base` unless the sentence has:
- an amount; or
- a first-person business description ("sou", "tenho", "minha empresa", "meu escritório", "vendo", "faturo", "quero abrir") together with a word-list or regime hit.

Definitional openings with no amount ("o que é", "como funciona", "qual a diferença") are always `pergunta-base`, so "o que é MEI?" stays a base question.

### 11. Corpus and documented scenarios

- **Corpus:**
  - `src/assistente/entendimento/corpus.json` holds `{ frase, etiquetas, esperado }`, where `esperado` is the result of `entender` with the amounts as strings;
  - `corpus.test.ts` checks every line;
  - a coverage test fails if any tag (calculator, profile, regime, amount form, period, place, conflict, nothing) has no sentence.
- **Drafting with the local model (development only):**
  - I give OpenCode/Qwen a task file with the tags and the format, and it writes JSONL in the scratchpad;
  - I check each line, fix the expected result by hand, and only then add it to the corpus;
  - nothing from it is committed unreviewed, and no model ships.
- **Documented scenarios:** `e2e/cenarios-continha.ts` lists the 24 scenarios (sentence, start page, expected receipt lines, simulator, filled fields).
  - `e2e/cenarios-continha.spec.ts` runs each one: type, check the receipt, confirm, check the form.
  - With `CAPTURAR=1` it saves `docs/imagens/cenarios/NN.jpg`, a JPEG at quality 80 showing the receipt and the filled form.
  - `scripts/cenarios-doc.ts` writes `docs/assistente-cenarios.md` from the same list, and a unit test fails if the committed page differs from what the script writes.

### 12. Performance and size

- Recognition takes under 20 ms for a 300-character sentence; the corpus test checks a budget.
- The code and word list add under 30 KB compressed to Continha's chunk.
- `municipios.json` loads only on demand and is cached by the browser like the database.

## Security & Observability

- No secrets.
- **The sentence:** it lives in the component's state and in the function arguments only, and is never written to storage, the URL, the network or `registrar`. An e2e test types a sentence with a unique marker and checks that the marker does not appear in:
  - the URL;
  - `localStorage` and `sessionStorage`;
  - any request made by the page, unless the visitor sends it in an error report.
- **Personal data:** none collected. The error report linked from "não entendi" carries the sentence only when the visitor sends it, as any report the visitor writes.
