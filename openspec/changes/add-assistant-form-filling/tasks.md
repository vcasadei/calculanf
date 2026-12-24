# Tasks

Approved by the owner on 23/12/2026: proposal, specs, design, and the exception for the error report from "Não entendi". The local model (OpenCode/Qwen) drafts code, tests and corpus lines during development; every line is checked before it is committed.

## 1. Text, amounts and periods

- [x] 1.1 `src/assistente/entendimento/texto.ts`: normalized tokens with their span in the original sentence; tests on accents, case and punctuation
- [x] 1.2 `valores.ts`: digits, multipliers, "R$"/"reais", words up to millions with "e meio", percentages, in BigDecimal (decision 2); test covering scenario: Amount forms
- [x] 1.3 `contexto.ts`: clauses, measure triggers and period inheritance (decision 3); tests covering scenarios: Periods and measures, Amount with no period, Monthly amount into a yearly field

## 2. Business and the reviewed word list

- [x] 2.1 `src/assistente/palavras.json` (reviewed) and `palavras-rascunho.json` (drafts) with profiles, professions, activities and city nicknames (the kind of Simples revenue stays the comparison's own question); `negocio.ts` with the longest-match rule and regime, new company and clients (decision 4)
- [x] 2.2 `scripts/assistente-palavras.ts tabela|aprovar` and `docs/assistente-palavras.md`; test that `palavras.json` holds only `revisado: true` entries and no term in two entries
- [x] 2.3 Tests covering scenarios: Business found in the list, Business not in the list, Regime, new company and clients
- [x] 2.4 Review of the word list drafts (`docs/assistente-palavras.md`), delegated by the owner on 2026-12-24

## 3. Places

- [x] 3.1 `municipios.json` written next to the database by the CI `pages` job and by `scripts/dados-no-site.ts`, with its path in `atual.json` (decision 5); check that the deployed file lists the 5.572 entries of the official database (live on 23/12/2026: 5.572, Belo Horizonte 3106200 MG)
- [x] 3.2 `lugares.ts`: states (upper-case abbreviations only), cities from the file, nicknames from the word list, homonyms asked; tests covering scenarios: Places, Abbreviation of a state

## 4. Choosing and the receipt

- [x] 4.1 `escolha.ts` (decision 6, limit read from `simples.json` by the caller, wired in group 6); tests covering scenarios: Revenue above the Simples limit, A product, Pró-labore question, Before and after the reform, Current regime only, Two simulators fit
- [x] 4.2 `recibo.ts` with the fact-to-field table, conversions, conflicts and the simulators' own validation (decision 7); tests covering scenarios: Margin into profit, Conflicting values, Out of range, Receipt lines
- [x] 4.3 `entender.ts` and the question-or-scenario rule (decision 10); tests covering scenarios: A scenario, A question, Nothing recognized

## 5. Filling the forms

- [x] 5.1 `pedirPreenchimento` / `assinarPreenchimento` in `src/lib/contexto-pagina.ts`; `Simulador.tsx` answers in question order and switches to assistant mode at the first missing question (decision 8)
- [x] 5.2 Item calculator: `#busca=<termo>` fills the product search; the old link format still loads (test)
- [x] 5.3 Tests covering scenarios: Correcting an open form, Missing answers, From the home page (end to end through the receipt, with group 6; the channel has its unit test)

## 6. Continha's receipt

- [x] 6.1 The "Entendi" receipt in the panel and on `/assistente`: editable lines, origin, "Tirar", changed lines marked, "Preencher" and "Cancelar", focus and announcement (decision 9); axe passes in both themes
- [x] 6.2 "Perguntar" and "Não entendi" states; "Avise a gente" opens the report with the sentence, editable, sent only on send; suggestion "Descreva sua empresa em uma frase" on the home page and the simulators
- [x] 6.3 e2e covering scenarios: Visitor fixes a line, Visitor gives up, Reporting a sentence not understood, Leaving the page, Opening another simulator (the sentence's marker absent from the URL, storage and requests)
- [x] 6.4 Update `docs/assistente.md` (parts, rules, the exception)

## 7. Corpus

- [x] 7.1 `corpus.json` with at least 300 sentences, drafted with the local model and checked line by line; `corpus.test.ts` names the sentence, the expected and the obtained fields on failure
- [x] 7.2 Coverage test of the tags, and the 20 ms budget; test covering scenarios: A rule change breaks a sentence, Corpus coverage

## 8. Documented scenarios

- [x] 8.1 `e2e/cenarios-continha.ts` with the 24 scenarios and `e2e/cenarios-continha.spec.ts`; all pass
- [x] 8.2 Screenshots with `CAPTURAR=1` in `docs/imagens/cenarios/`; `scripts/cenarios-doc.ts` writes `docs/assistente-cenarios.md`, and a test fails if it is out of date; test covering scenario: A scenario's screenshot is out of date
- [x] 8.3 Links from the README and `docs/assistente.md`; `docs/proximos-passos.md` updated
