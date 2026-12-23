# Tasks

## 1. Error report in the menu

- [ ] 1.1 Add "Encontrou um problema?" with `data-relatar` to the desktop menu and the phone "Sumário" (`Navigation.astro`)
- [ ] 1.2 Remove the floating ball from `RelatarErro.tsx`, keeping the form; update its e2e

## 2. Continha's drawing and animations

- [ ] 2.1 `src/assistente/continha.ts`: states, animations per state and `proximaAnimacao` (never repeats the last), with tests
- [ ] 2.2 `Continha.tsx` + `Continha.css`: the SVG of the canvas and the 18 animations, still poses under reduce motion

## 3. Floating panel

- [ ] 3.1 Mount Continha in `BaseLayout.astro` (not on `/assistente`), closed, with the phone peek and bottom sheet
- [ ] 3.2 Reuse the conversation of `/assistente` inside the panel; answers come out as a printed note with the source
- [ ] 3.3 Analytics events `continha-aberta`, `continha-resposta`, `continha-sugestao` in the allow-list

## 4. Page context

- [ ] 4.1 `src/lib/contexto-pagina.ts`: publish/subscribe in memory, cleared on unload, with tests
- [ ] 4.2 Publish the context from the shared simulator (PME, company and comparison)
- [ ] 4.3 Entries quote the values they use (`usa`), the summary of what was filled in, and suggestions per page

## 5. Larger base

- [ ] 5.1 New entry fields (`trecho`, `fonte.data`, `revisado`) and the excerpt test (no number, percentage or month absent from it)
- [ ] 5.2 Import the checked drafts as `revisado: false` and write the owner review table in `docs/assistente-base.md`
- [ ] 5.3 Ship only reviewed entries; dynamic import of the base when the panel opens

## 6. Quality gates

- [ ] 6.1 e2e: Continha opens on every page, does not cover the simulator's buttons, quotes a typed value, sends no request with it
- [ ] 6.2 axe on the panel in both themes; keyboard and screen reader names for every state
- [ ] 6.3 `docs/assistente.md` updated (Continha, context, base and review)
