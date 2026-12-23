# Proposal

## Why

Lay visitors often do not know which calculator fits them, what a question means
("regime", "crédito", "fator R"), or what a result implies. A conversational
helper that answers in plain Portuguese and walks them into the right simulator
lowers that barrier. The roadmap lists it as a nice to have once the site is
live ("Assistente com IA"). The site rules still hold: free, nothing typed
leaves the browser, every answer shows its source, and a tax helper must not
make things up.

## What Changes

Three phases. Each one ships on its own and needs only the previous one.

1. **Guided conversation (no AI model).** A chat panel that asks the PME and
   company simulator questions one at a time, in plain language. It reuses the
   question lists and their "Não sei" paths, and opens the simulator already
   filled in through the URL fragment. It also answers questions by keyword
   from a reviewed base of questions and answers, built from the glossary, the
   guides and "Como calculamos". Each answer shows its source link.
2. **Semantic search.** A small embeddings model in the browser (tens of MB,
   downloaded only when the visitor opens the assistant) matches free-text
   questions to the reviewed answers. The answer is always a reviewed text,
   never generated.
3. **Optional generated answers.** Only on devices with WebGPU and only if the
   visitor chooses to download it (hundreds of MB). A small model rephrases
   only the retrieved reviewed passages and the simulator's own numbers. It
   always cites the source, and says "não sei" when nothing is retrieved.

No **BREAKING** changes.

## Capabilities

### New Capabilities
- `tax-assistant`: conversational entry to the simulators, and answers drawn only from reviewed content, with sources.

### Modified Capabilities
(none)

## Impact

- **Personal data:** none. The conversation stays in the browser and is not
  stored. The model files are downloaded from a fixed public address; nothing
  is sent back.
- **Dependencies:** phase 1 needs none. Phase 2 needs an in-browser embeddings
  runtime (candidate: `@huggingface/transformers`), and phase 3 an in-browser
  LLM runtime (candidate: `@mlc-ai/web-llm`). Both need the owner's approval.
- **Content:** the base of questions and answers must be written from the
  site's existing reviewed texts and reviewed by the owner. No answer is
  written from memory.
- **Hosting:** the model files must be on a free host that can serve large
  files (to check: Hugging Face's public CDN, or a GitHub release).
- **Security:** the CSP gains the model host in `connect-src` (phases 2 and 3).

## Open Questions

All answered by the owner on 23/12/2026: every recommendation below was approved. The owner then asked for a floating mascot that reads the page and for a much larger base: that is a follow-up change (add-assistant-mascot).

| # | Question | Recommendation |
| --- | --- | --- |
| Q1 | Start with phase 1 only, and decide on phases 2 and 3 after seeing it in use? | Yes |
| Q2 | Where does the assistant live: a floating button on every page, or its own page `/assistente` linked from the home page and the simulators? | Its own page first; a button later if it is used |
| Q3 | Who writes the base of questions and answers? | I draft them only from texts already on the site (glossary, guides, "Como calculamos", simulator help), each with its link; the owner reviews them before they go live |
| Q4 | The local model on the owner's PC can draft the questions (not the answers) from the site texts, to save tokens. Is that acceptable, since everything is reviewed afterwards? | Yes, drafts only, reviewed |
