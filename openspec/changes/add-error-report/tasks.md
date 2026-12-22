# Tasks

## 1. Worker (#79)

- [x] 1.1 `workers/lib/relato.ts`: read and validate the report, remove personal data, neutralize Markdown, build the issue title and body; tests
- [x] 1.2 `erro` action in `workers/forms.ts`: Turnstile, hourly limit (Q1), GitHub call with timeout, error messages; tests with a fake `fetch`

## 2. Page (#80)

- [x] 2.1 `src/components/RelatarErro.tsx` and CSS: paper ball, uncrumpling sheet, phone dialog, reduce motion, hidden in print
- [x] 2.2 Form: fields, warning, personal-data preview, "incluir minhas respostas", Turnstile, success and failure states
- [x] 2.3 Mount it in `BaseLayout.astro` with `client:idle`

## 3. Quality gates (#81)

- [x] 3.1 Playwright: open and close on desktop and phone, focus, Esc, report sent with the Worker mocked (no fragment unless ticked), axe in both themes, hidden in print
- [x] 3.2 Privacy page, `docs/proximos-passos.md`
- [ ] 3.3 Owner sends a real report from the live site and sees the issue
