# Design

## Context

- The engine (`src/engine`) already answers `POST /regime-geral` in the browser, at parity with the official API (553/553). It takes the official `OperacaoInput` and returns the official ROC: per item (`objetos[]`) the CST, cClassTrib, base, rates, values and a `memoriaCalculo` per tax (`cbs`, `ibsUF`, `ibsMun`), plus `total`.
- The comparison, small-business and company pages already run the engine in a Web Worker (`src/components/comparativo/motor.worker.ts`) over the database served from the site's origin, with the SHA-256 check of `version.json`.
- The official database has every table the search needs: `NCM` (15,162 rows), `NBS` (1,237), `CLASSIFICACAO_TRIBUTARIA` (202), `SITUACAO_TRIBUTARIA`, `PERCENTUAL_REDUCAO`, `FUNDAMENTACAO_CLASSIFICACAO`/`FUNDAMENTACAO_LEGAL`, `NCM_APLICAVEL`/`NBS_APLICAVEL`, all with start and end of validity.
- The official API also has open-data endpoints (`/dados-abertos/ncm`, `/nbs`, `/classificacoes-tributarias/cbs-ibs`, `/situacoes-tributarias/...`, `/fundamentacoes-legais`), and the CI `references` job already records their answers in `data/references/dados-abertos/`.
- `/calculadora-itens` today is the "em breve" page.

## Goals / Non-Goals

**Goals:**
- An item-by-item screen for accountants, built on the same engine call as the API, so each item's numbers are the official ones.
- Code search that only shows codes valid on the operation date, with the CST, reduction and legal basis of a cClassTrib.
- Import and export in the official request and response formats, so a request copied from the official calculator, or from an ERP, opens on the screen and back.

**Non-Goals:**
- XML generation or validation of NF-e, NFC-e or NFS-e.
- Saving operations anywhere but the visitor's own file (no accounts, no storage on a server).
- Simples Nacional, which the official endpoint does not calculate.

## Decisions

1. **One engine call per operation, in the existing Worker.** The worker gains a `calcularItens` message that passes the request through `calcularRegimeGeral` unchanged. *Why:* the API calculates the operation as a whole (totals, rounding by item), and the parity suite already covers this call. *Alternative:* one call per item, rejected because the totals and the cross-item validations would no longer be the official ones.

2. **The form is the official request.** The screen's state is an `OperacaoInput`-shaped object (`src/itens/estado.ts`); fields map one to one to the API's names. Common fields are shown (date, UF, municipality, document type; per item NCM or NBS, cClassTrib, CST, quantity, unit, base). Everything else in the request (`impostoSeletivo`, `tributacaoRegular`, `gComponentesBC`, `aliquotasNominais`, `gCompraGov`) is under "Campos avançados" per item or per operation. *Why:* export and import become a serialization, not a translation, and nothing an imported file carries is lost. *Alternative:* a simplified model translated to the request, rejected because import would drop fields.

3. **Errors come from the engine, placed by field.** The engine already returns the official problem body with the violations (`[itens[1].cClassTrib: ...]`). `src/itens/erros.ts` reads the field path and shows the message next to that item or field; anything it cannot place goes in a banner above the items. The inputs are never cleared.

4. **Code search ports the open-data endpoints.** `src/data/lookups/codigos.ts` lists NCM, NBS, classifications and situations valid on a date, with the same filters as the API's open-data endpoints, and is held to parity against `data/references/dados-abertos/` (new fixtures for the dates the screen uses). Matching by description is done in the worker over the rows of that date: words without accents and case, every word must appear (prefix for codes). Results are capped at 30 and ordered by code. *Why:* the lists then match what the official API publishes, and an FTS index would mean a new build step for little gain at this size.

5. **A cClassTrib shows what it implies before calculating.** On choosing one, the item shows its CST (code and description), the reduction per tax from `PERCENTUAL_REDUCAO` on the date, the type of rate, and the legal basis from `FUNDAMENTACAO_CLASSIFICACAO`. When an NCM or NBS is chosen first, the classifications listed for it in `NCM_APLICAVEL`/`NBS_APLICAVEL` come first in the search.

6. **Memória de cálculo: original and plain reading.** "Original" is the official `memoriaCalculo` text per tax, unchanged. The plain reading (`src/itens/leitura.ts`) is built only from the ROC's own numbers: "Base R$ 200,00 × 8,80% = R$ 17,60 de CBS", plus one line per reduction or deferral the ROC reports, each naming the field it comes from. No number is computed that the ROC does not carry. *Why:* the official text is already Portuguese, so what a visitor misses is the arithmetic, and the rule "never invents" holds.

7. **Import and export.** Export downloads `calculanf-requisicao-<data>.json` (the request) and `calculanf-resposta-<data>.json` (the ROC exactly as the engine returned it). Import reads a file chosen by the visitor (no upload: `FileReader` in the page) through the engine's own reader (`lerOperacao` and `validarOperacao`), so an invalid file gets the same message the API gives, naming the field; the current inputs stay until the file is valid.

8. **Share link like the other calculators.** The request goes, compressed, in the URL fragment (never sent to a server), like `serializar.ts` does for the simulators. Above a size where the link would break in WhatsApp, the screen offers the file export instead.

## Security & Observability

- Nothing typed or imported leaves the browser; the file is read with `FileReader`, and the share link uses the fragment.
- The page asks for no names or documents. Fields that could carry them in an imported request (`id`) are kept in the export but never shown in analytics.
- Analytics events (existing `registrar`): `itens` with `acao` (`calcular`, `importar`, `exportar`, `buscar`) and the number of items in bands (1, 2–5, 6+). Never codes, values or text.

## Risks / Trade-offs

- [The NCM list is large] → it is loaded only when the search opens, once per date, inside the worker; the page itself stays as light as the other calculators.
- [Long operations make heavy URLs] → share link with a size limit and the file export as the way out.
- [The plain reading could be read as advice] → it only rearranges the ROC's numbers, every result carries the "conteúdo educativo" notice and the link to the official memória.
- [Accountants expect the calculator to match their ERP] → each item shows the data version (`x-calc-db-version`) and the official app version, as the other pages do.
