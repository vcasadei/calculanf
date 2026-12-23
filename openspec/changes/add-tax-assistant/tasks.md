# Tasks

## 1. Base and search

- [x] 1.1 `src/assistente/base.json` drafted only from site texts, each entry with its source page; owner review
- [x] 1.2 `src/assistente/busca.ts` (decision 6) with tests: a list of questions with the expected entry and questions that must get "não sei"; every `fonte.url` is a built page

## 2. Triage and hand-off

- [x] 2.1 `src/assistente/triagem.ts` (decision 2) with tests; the fragment it builds fills the PME simulator
- [x] 2.2 `?modo=assistente` starts the simulator in "Uma pergunta por vez" (decision 3)

## 3. Screen

- [x] 3.1 `Assistente.tsx`, CSS, page `/assistente`, links from the home page and the menu
- [x] 3.2 e2e on phone and desktop with axe: guided path into the PME simulator, a matched question, a "não sei" question, no request carries the typed text

## 4. Quality gates

- [x] 4.1 `docs/assistente.md` and `docs/roadmap.md` updated
- [x] 4.2 Owner visual check
