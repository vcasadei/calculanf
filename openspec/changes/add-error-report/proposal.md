# Proposal: Error report on every page

## Why

Visitors who find a wrong number, a broken page or a confusing text have no quick way to tell the owner: the Contato form asks for name and e-mail and lands in a mailbox, where nothing tracks it. A report button on every page that opens a public GitHub issue gives each problem a place to be followed and fixed.

## What Changes

- A crumpled paper ball in the bottom-right corner of every page. Clicking it uncrumples it into a sheet with the report form. On phones, a smaller ball opens the sheet from the bottom of the screen.
- The form asks only what went wrong (required) and what the visitor expected (optional). It warns, before sending, that the issue is public and must not contain personal data.
- The page address is sent without the URL fragment. The fragment (the simulation answers) is sent only when the visitor ticks "Incluir minhas respostas para reproduzir o erro".
- A new `erro` action in the existing forms Worker creates the issue with the label "relato do site" through the GitHub API, with the secret `GITHUB_ISSUES_TOKEN` (fine-grained, Issues read/write on this repository only). Turnstile and an hourly limit stay in front of it.
- The privacy page explains what a report sends and that it becomes public.

No breaking changes.

## Capabilities

### New Capabilities

- `error-report`: the report button, the form, what is sent, and the issue created from it.

### Modified Capabilities

None.

## Impact

- New: `src/components/RelatarErro.tsx` and its CSS, mounted in `BaseLayout.astro`.
- Changed: `workers/forms.ts` and `workers/lib/forms.ts` (new action), `wrangler.toml` (secret documented, not stored), `src/pages/privacidade.astro`.
- No new dependency. External service: GitHub REST API (free), called only by the Worker.
