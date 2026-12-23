# Proposal: add-assistant-mascot

## Why

The owner wants the assistant to feel like an old office helper: an animated site mascot that
floats on every page, understands what the visitor is doing there and uses what was typed in its
answers. The phase 1 base (19 answers) is too small: the owner asked for hundreds of questions
and phrasings, drawn from official sources.

## What Changes

- **Continha**, a desktop printing calculator drawn from scratch in the brand ("Caderneta &
  Recibo"): its face lives on the LCD, its keys press, and its answers come out of the printer on
  top as a receipt. Six states (ready, typing, printing, thinking, found, don't know), three CSS
  animations each, one drawn at random on entering a state and never the same twice in a row; all
  stopped under "reduce motion". Chosen by the owner on the design canvas (23/12/2026).
- **Floating on every page**: bottom corner, minimized to a peeking head on phones, never opening
  by itself; one wave per visit at most. The `/assistente` page stays as the full-screen version.
- **Page context**: each calculator publishes, in memory only, a summary of the answers and of the
  result shown (`src/lib/contexto-pagina.ts`). The mascot reads it and offers suggestions tied to
  it ("Por que o Simples por fora saiu mais barato para você?"). Answers stay reviewed texts; the
  visitor's own values are only inserted into marked slots. Nothing leaves the browser and nothing
  is stored.
- **Larger base**: entries drafted from official and reputable sources (Ministério da Fazenda,
  Receita Federal, Sebrae), each with the exact excerpt that supports it, its link and its date.
  Phrasings (6 to 10 per entry) drafted by the local model and checked. An entry shows only after
  the owner marks it reviewed.
- **"Encontrou um problema?"** moves from the floating button to an item of the menu, so the
  corner belongs to the mascot.

No **BREAKING** changes.

## Capabilities

### New Capabilities
- `assistant-mascot`: Continha floating on every page, its states and animations, and the page context.

### Modified Capabilities
(none: the larger base and the error-report entry in the menu are requirements of `assistant-mascot`, so the earlier specs stay as they are)

## Impact

- **Personal data:** none sent or stored. The page context lives in memory and dies with the tab;
  analytics events keep their fixed allow-list (no new values).
- **Dependencies:** none.
- **Performance:** the mascot is a small island loaded after the page is idle; the base JSON is
  fetched only when the panel opens.
- **Content:** every answer has a source and a date; the Fazenda Q&A of 2023 predates the
  complementary law and is used only for the reasons of the reform, never for rates or dates.

## Open Questions

| # | Question | Recommendation |
| --- | --- | --- |
| Q1 | Mascot | Decided by the owner: Continha, the printing calculator |
| Q2 | Animations | Decided by the owner: three per state, drawn at random |
| Q3 | How the owner reviews hundreds of entries | A review table (one row per entry: question, answer, excerpt, source) where the owner marks ok, fix or drop; only "ok" ships |
| Q4 | Does the mascot ever open by itself? | No. It may wave once per visit and show one short hint bubble that closes by itself |
| Q5 | On phones | Minimized (peeking head) by default, panel as a bottom sheet |
