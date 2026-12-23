# Design

## Context

Phase 1 of the assistant (`add-tax-assistant`) is live: a reviewed base (`src/assistente/base.json`, 19 entries), a word search (`busca.ts`), a guided triage (`triagem.ts`) and the `/assistente` page. The error report is a floating paper ball (`src/components/RelatarErro.tsx`) mounted in `BaseLayout.astro`, and any element with `data-relatar` already opens its form. The owner chose the mascot on the design canvas: Continha, a desktop printing calculator, with three animations for each of six states. The simulators are Preact islands; Astro bundles shared modules once, so islands on a page share module state.

## Goals / Non-Goals

**Goals:** Continha floating on every page; answers that use what the visitor filled in, without it leaving the browser; a base of hundreds of reviewed entries; the error report moved to the menu.

**Non-Goals:** a language model in the browser or on a server (phases 2 and 3 of `add-tax-assistant`); remembering anything between visits.

## Decisions

1. **One component, two places.** `src/components/continha/Continha.tsx` holds the drawing, the state machine and the panel. `BaseLayout.astro` mounts it `client:idle` on every page except `/assistente`, which mounts the same conversation full width. The panel is a non-modal `<dialog>` anchored to the corner; on phones it is a bottom sheet.
2. **Drawing in inline SVG, animations in CSS.** The six states and their 18 animations from the canvas become classes in `Continha.css`, with `transform-box: fill-box` only on the animated parts (the canvas showed that a global rule breaks the rotated parts). `prefers-reduced-motion` removes every animation and keeps the still pose. No image files, no new dependency.
3. **The state machine is pure.** `src/assistente/continha.ts` exports `proximaAnimacao(estado, ultima, sorteio)`: it returns one of the state's three animations, never the last one, using an injected random function so tests are deterministic. The states follow the conversation: ready → typing (search or engine running) → thinking → found or don't know → printing the note.
4. **Page context through a module store.** `src/lib/contexto-pagina.ts` keeps the latest `{ calculadora, respostas, resultado }` in a module variable and notifies subscribers. The shared `Simulador.tsx` publishes every valid answer of the visible questions, quoted as the page shows it (option label, amount as typed after "R$", rate before "%"), so the PME, company and comparison simulators all publish without changes of their own. The result is not copied: when asked, Continha reads the text of the page's own `#resultado-titulo` heading. Nothing is written to storage, the URL or the network, and the context is cleared on `pagehide`.
5. **Quoted values, no templates.** An entry may list in `usa` the question ids its subject depends on (fator R: pró-labore, salaries, revenue). Under the reviewed answer, Continha lists the ones the visitor filled in, label and value exactly as on the page. No sentence is built around the values, so there is no new text to review and nothing computed outside the engine. The question "O que eu preenchi nesta página?" lists every value and quotes the result heading.
6. **Base entries carry their evidence, and the excerpt is shown.** Answers from outside sources also show their `trecho` in quotes, with the publication and reading dates, so a summary never stands alone. Each entry gets `trecho` (the exact excerpt), `fonte` (`titulo`, `url`, `data`) and `revisado` (boolean). A test fails when an answer has a number, a percentage or a month absent from its `trecho`, or when `trecho` is missing. The build ships only entries with `revisado: true`. The drafts are made outside the repository from official pages (Fazenda, Receita, Sebrae) and the site's own texts, checked by the same rule, and handed to the owner as a review table (`docs/assistente-base.md`).
7. **Error report in the menu.** `Navigation.astro` gets an "Encontrou um problema?" button with `data-relatar`, in the desktop bar's overflow and in the phone "Sumário". `RelatarErro.tsx` keeps the form and drops the ball.
8. **Analytics.** Only the events `continha-aberta`, `continha-resposta` (`{ achou: boolean }`) and `continha-sugestao` go through the existing allow-list (`src/lib/medicao.ts`). Never the question, the answer or a value.

## Risks / Trade-offs

| Risk | Mitigation |
| --- | --- |
| The mascot covers controls on small screens | Minimized peek on phones; the panel never opens by itself; e2e checks that the simulator's buttons stay clickable |
| Animations become annoying | One hint bubble per visit; idle animations every few seconds, not in a loop; reduce motion respected |
| Old sources (Fazenda 2023) mention bodies renamed later | Source date shown; the owner reviews every entry; the excerpt test blocks invented numbers |
| Module store not shared if a page splits islands into separate bundles | e2e test on each calculator page checks that a suggestion quotes a typed value |
| Base size slows the page | The base loads only when the panel opens (dynamic import) |

## Open Questions

| # | Question | Proposal |
| --- | --- | --- |
| Q1 | Name | Decided by the owner: Continha |
| Q2 | Hint bubble on the first visit: show it or not? | Show once per visit, 6 s, on the home and calculator pages only |
| Q3 | Entries from the 2023 Fazenda FAQ that predate LC 214/2025 | Keep only those whose excerpt is still true, with the date shown |
