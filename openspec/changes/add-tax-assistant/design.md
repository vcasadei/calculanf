# Design

## Context

The simulators already have a one-question-at-a-time mode ("Uma pergunta por vez", `src/components/simulador/Simulador.tsx`) and read their answers from the URL fragment (`codificarRespostas` / `decodificarRespostas` in `src/lib/simulador.ts`). The reviewed texts of the site are the glossary (`src/content/glossary`), the guides (`src/content/guides`), "Como calculamos" and the help of every question. Phase 1 needs no model and no new dependency.

## Goals / Non-Goals

**Goals:** phase 1 of the proposal: a conversation that sends the visitor to the right tool and answers questions from a reviewed base, offline after load.

**Non-Goals:** phases 2 and 3 (embeddings and a generated answer); they get their own design after phase 1 is in use (proposal Q1).

## Decisions

| # | Decision | Why |
| --- | --- | --- |
| 1 | Page `/assistente` with one island `src/components/assistente/Assistente.tsx`; linked from the home page and the menu (proposal Q2) | One place to start; no extra script on other pages |
| 2 | Triage in `src/assistente/triagem.ts`: a small decision list. "O que você quer fazer?" → comparar o imposto antigo e o novo / simular minha pequena empresa / simular uma empresa maior / tirar uma dúvida. For the small business path it asks the PME profile and the monthly revenue, with "Não sei"; then it recommends the tool with one sentence and a button | Reuses the PME question ids so the fragment fills the simulator |
| 3 | The button opens the tool with `?modo=assistente#<respostas>`; `Simulador.tsx` starts in "Uma pergunta por vez" when `modo=assistente` | The simulator keeps owning its questions; nothing is copied |
| 4 | The company path says the company simulator is coming and offers the comparison meanwhile, until `add-company-simulator` ships | Honest about what exists |
| 5 | Reviewed base `src/assistente/base.json`: entries `{ id, perguntas: string[], palavras: string[], resposta: string, fonte: { titulo, url } }`. Every `resposta` is copied from a site text, and `fonte.url` points to that page; a test checks every URL is a built page | Answers only from reviewed content (spec) |
| 6 | Matching in `src/assistente/busca.ts`: lower case, accents and punctuation removed, Portuguese stop words dropped, light stemming (plural `s`); score = shared words with the entry's `perguntas` and `palavras`, weighted by rarity across the base; best entry if its score passes a threshold, else "não sei" with the glossary, the guides and the error report | Deterministic and testable; phase 2 can replace only this function |
| 7 | Messages live only in component state; no `fetch`, no storage. An e2e test sends a question and asserts no request carries its text | Spec "Nothing leaves the browser" |
| 8 | Visual: the chat is a "caderneta" sheet; the visitor's lines are receipt slips and the assistant's are notebook lines, chamfered corners, no rounded bubbles | Brand direction |

## Risks / Trade-offs

| Risk | Mitigation |
| --- | --- |
| Keyword matching misses paraphrases | The "não sei" path is honest and offers the glossary; phase 2 addresses it |
| A wrong match gives a confident wrong answer | Threshold tuned on a test list of questions with the expected entry, including questions that must get "não sei" |
| The base gets stale when a page changes | The URL test fails when a page is removed; the base is part of the review of any text change |

## Open Questions

| # | Question | Recommendation |
| --- | --- | --- |
| Q1 | Approve the first reviewed base (drafted from the site texts) before it goes live? | Yes, in the PR |
