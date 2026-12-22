# Tasks

## 1. Project setup (#4)

- [x] 1.1 Create `package.json` (private, `"type": "module"`, Node 26 in `engines`) with the approved dependencies at exact versions: `sql.js`, `bigdecimal.js` (runtime) and `typescript`, `vite`, `vitest` (development); verify `npm ci` succeeds from a clean clone
- [x] 1.2 Add `tsconfig.json` with `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes` and `erasableSyntaxOnly` (so Node 26 runs the scripts without a build step); verify `npm run typecheck` (`tsc --noEmit`) passes on an empty `src/`
- [x] 1.3 Add `vitest.config.ts` and the npm scripts `test`, `test:coverage`, `typecheck`, `lint`, `build`, `data:build`, `data:fetch`; verify each script runs (even with no tests yet)
- [x] 1.4 Add the dev tools that need approval: ESLint with typescript-eslint (linter) and `@vitest/coverage-v8` (coverage threshold); verify `npm run lint` and `npm run test:coverage` run
- [x] 1.5 Extend `.gitignore` with `node_modules/`, `data/`, `*.db`, `coverage/` and `.env*`; verify `git status` stays clean after `npm run data:build`
- [x] 1.6 Add `.github/workflows/ci.yml` running `npm ci`, `typecheck`, `lint` and `test` on pull requests; verify it passes on the setup PR

## 2. Official database build (#5)

- [x] 2.1 Write `scripts/build-db.ts`: clone the upstream repository at a given commit (default: pinned in `data-source.json`), apply `beforeMigrate`, `B0001`, every `V*` in numeric order and `afterMigrate`, each inside its own transaction except scripts containing `PRAGMA foreign_keys`; write `data/calculadora.db`; verify it builds the pinned commit with no error
- [x] 2.2 After applying, run `PRAGMA integrity_check` and `PRAGMA foreign_key_check` and fail on any finding; write `data/version.json` with upstream commit, latest `VERSAO_BASE_DADO`, build date and the database's SHA-256; verify the file matches the database
- [x] 2.3 Test scenario "Successful build": a build of a small fixture script set produces one database and a version record with commit, database version and date
- [x] 2.4 Test scenario "A script fails": a broken fixture script stops the build with an error naming the script and leaves no database file
- [x] 2.5 Test that a missing `flyway/sql` folder or missing baseline fails with a message naming the path
- [x] 2.6 Write `docs/dados-oficiais.md` (PT-BR): where the data comes from, how to build it locally (`npm run data:build`), the Flyway transaction rule and the files produced; verify the documented command runs as written

## 3. Reference responses from the official API (CI) (#6)

- [x] 3.1 Create `.github/workflows/references.yml` (manual dispatch, reusable by the refresh workflow) that checks out upstream at a commit, sets up Java 25, builds the API with `./mvnw -DskipTests package` and builds the database with upstream's Flyway Maven plugin; verify a manual run at the pinned commit succeeds
- [x] 3.2 Start the API with the `offline` profile against the Flyway database and wait for it to answer; if it needs authentication or other services, apply the minimal configuration from `application-testes.yml` and record what was needed in `docs/dados-oficiais.md`; verify the job logs a successful health check
- [x] 3.3 Write `scripts/compare-dbs.ts`, which compares two databases table by table and row by row, ignoring only the `VERSAO_BASE_DADO` cells filled by `datetime('now')`; unit test it with two small databases that differ in one cell; run it in the job between the Node and Flyway databases and verify it passes
- [x] 3.4 Write `scripts/generate-references.ts`: send every JSON file under `src/test/resources/entradas` (except `xml/`) and under `tests/parity/fixtures/` to `POST /calculadora/regime-geral`; store status, body and the data headers per fixture, tagged with the commit; verify the job produces one reference per fixture
- [x] 3.5 Capture open-data endpoint responses for the lookups in the `official-tax-data` spec on a fixed list of dates (including 2027-03-01); verify they are stored with the references
- [x] 3.6 Upload `references.zip` and both databases as workflow artifacts; verify they download from the run page
- [x] 3.7 Test scenario "Reference set generated": a run stores one reference per fixture, each tagged with the commit
- [x] 3.8 Test scenario "Official API fails to start": with a broken start command the job fails, uploads nothing, and the previous release is untouched
- [x] 3.9 Document the reference pipeline in `docs/dados-oficiais.md` (steps table, artifacts, how to rerun manually)

## 4. Data layer (#7)

- [x] 4.1 Write `src/data/db.ts`: open the database bytes with a caller-provided sql.js module, run `PRAGMA query_only = ON`, and expose only `select` helpers; verify by unit test
- [x] 4.2 Test scenario "Write attempt": any `INSERT`, `UPDATE` or `DELETE` through the data layer is rejected and the data is unchanged
- [x] 4.3 Port the upstream repository queries used by `POST /regime-geral` as functions in `src/data/lookups/` (CST and cClassTrib, NCM, NBS, fundamentations, reference rates for União, UF and município, and the tables the calculation services read), each with a header comment naming the upstream repository method; verify each with a unit test on the built database
- [x] 4.4 Test scenario "cClassTrib valid on a date": the lookup for 2027-03-01 returns exactly the records of the open-data reference for that date
- [x] 4.5 Test scenario "Date with no valid record": a reference-rate lookup on a date with no record returns an explicit not-found result
- [x] 4.6 Write `src/data/loader.ts`: download the runtime and the database for a data version, keep them in the browser Cache Storage keyed by version, reuse them on later calls and drop older versions; verify with unit tests using a fake `fetch` and `caches`
- [x] 4.7 Test scenario "Repeat visit": with an unchanged version, the second load makes no network request
- [x] 4.8 Test scenario "Download fails": a failed download returns an error the caller can show with a retry action, and a retry after recovery succeeds
- [x] 4.9 Document the data layer API in `docs/motor-de-calculo.md` (PT-BR: functions, parameters, return types, errors)

## 5. Numeric policy and output formats (#8)

- [x] 5.1 Port `ArredondamentoUtils` to `src/engine/arredondamento.ts` with the same constants and functions (`HALF_EVEN`, 34-digit division, money with 2 places, rates with up to 4); verify with unit tests on values taken from the arredondamento references
- [x] 5.2 Port the layout serializers (`TDec1302`, `TDec0302_04`, `TDec1104OpRTC`) and the string serializers (`cClassTrib`, `CST`, `uTrib`) to `src/engine/formatos.ts`; verify with unit tests against reference strings
- [x] 5.3 Write the memória number formats `moedaMemoria` and `percentualMemoria`, reproducing upstream's pt-BR `DecimalFormat` patterns `#,##0.00` and `#,##0.00##` with `HALF_EVEN`; verify with unit tests including grouping, exact ties and negative zero
- [x] 5.4 Test scenario "Trailing zeros preserved": a rate of `0.9000` is output as `0.9000`
- [x] 5.5 Test scenario "Half-even rounding": an exact half-cent value rounds to the even neighbor
- [x] 5.6 Add a unit test that scans `src/engine/` and fails on `parseFloat`, `Number(` or `Math.`; verify it fails on a planted example

## 6. Stored formula evaluator (#9)

- [x] 6.1 Write `src/engine/avaliadorExpressao.ts`: tokenizer and recursive-descent parser for numbers, identifiers, `+ - * /` and parentheses, evaluated with `Big`, with the bare-variable shortcut, division-by-zero error and a cache by formula text; verify with unit tests
- [x] 6.2 Test scenario "Valid stored formula": `(1-pBio)*aliquotaAdRemPrincipal+pBio*aliquotaAdRemSecundaria` gives the exact value computed by hand with `Big`
- [x] 6.3 Test scenario "Formula with an unknown variable or construct": an unknown variable, a function call, a property access and a string literal each fail with an error naming the formula, and nothing is executed
- [x] 6.4 Test that every distinct formula in the built database parses

## 7. Engine port (#10)

- [x] 7.1 Port the input model (`OperacaoInput`, `ItemOperacaoInput` and nested inputs) as TypeScript types plus a validator that reproduces the Bean Validation annotations and their messages; verify with unit tests on the `validacoes` fixtures' references
- [x] 7.2 Port the output model (`ROCDomain` and `api/model/roc`) with field order and null omission as serialized upstream; verify a hand-built object serializes to the shape of `saidas/Teste_Varios_Itens.json`
- [x] 7.3 Port the lookup services (`ClassificacaoTributariaService`, `AliquotaReferenciaService`, `TratamentoTributarioService` and the other services used by the calculation) as functions over the data layer; verify with unit tests
- [x] 7.4 Port `CalculoImpostoSeletivoService`; verify with the IS fixtures' references
- [x] 7.5 Port `CalculoCbsIbsService`; verify with the CBS/IBS fixtures' references
- [x] 7.6 Port `CalculoTributoService`, `ProcessamentoItemService` and `CalculadoraService` (item loop, totals, first-error stop); verify with the multi-item fixtures' references
- [x] 7.7 Port `MemoriaCalculoService` call site by call site; verify against the memória text of the references
- [x] 7.8 Port the error handling (`ValidacaoException`, `CampoInvalidoException`, `EntidadeNaoEncontradaException`, the internal error) to `ProblemDetail` bodies with the upstream `type`, `title`, `status` and `detail`; verify with the error fixtures' references
- [x] 7.9 Port `AvisoDadosSimuladosService` and the version headers into the result's `headers`; verify with the references' headers
- [x] 7.10 Expose `createEngine({ database, sqlJs })` and `calcularRegimeGeral(input)` returning `{ status, body, headers, dataVersion }` from `src/engine/index.ts`; verify with a unit test
- [x] 7.11 Test scenario "Single-item operation" and "Multi-item operation" against their references
- [x] 7.12 Test scenarios "Unknown cClassTrib" and "Malformed input": same error as the reference, no partial result, no thrown exception
- [x] 7.13 Test scenario "Offline calculation": with `fetch` replaced by a spy, a calculation makes no network request
- [x] 7.14 Test scenario "Version shown with the result": `dataVersion` carries commit, database version and build date, and the body is unchanged
- [x] 7.15 Add `scripts/ported-files.json` listing the upstream Java files ported, and a unit test that it matches the header comments in `src/engine/` and `src/data/`
- [x] 7.16 Document the engine API in `docs/motor-de-calculo.md` (`createEngine`, `calcularRegimeGeral`, result fields, error bodies, examples)

## 8. Parity gate (#11)

- [x] 8.1 Write `tests/parity/parity.test.ts`: for each reference, run the engine and compare status, data headers and body as ordered JSON, ignoring only `timestamp` in error bodies; report fixture, JSON path, expected and actual
- [x] 8.2 Test scenario "Any difference blocks the build": a reference altered in one field makes the suite fail with that fixture, path and both values
- [x] 8.3 Add `npm run data:fetch` to download the latest data release (database and references) for local and CI runs; verify it works with the GitHub CLI token
- [x] 8.4 Run the parity suite on every upstream fixture at the pinned commit and verify zero differences; record any fixture added under `tests/parity/fixtures/` with the reason in `docs/dados-oficiais.md`
- [x] 8.5 Add the parity suite to `ci.yml` using `data:fetch`; verify it runs on a pull request (done without `data:fetch`: `ci.yml` calls `references.yml`, which builds the database and runs the official API, and the `parity` job runs `test:coverage` on its artifact; green on PR #15)

## 9. Publication, scheduled refresh and owner notification (#12)

- [x] 9.1 Create `.github/workflows/refresh.yml` (daily cron and manual dispatch): read the newest upstream commit; stop if release `data-<commit-12>` exists; otherwise call the build, references and test jobs and create the release with `calculadora.db`, `version.json` and `references.zip` only if all pass; verify a manual run publishes the pinned commit
- [x] 9.2 Give `contents: write` only to the release job and `issues: write` only to the notification job; verify in the workflow file and by a run
- [x] 9.3 Test scenario "Same commit processed twice": a second run for the published commit ends without building or publishing (verified by manual dispatch at commit `0d4b073da96d` — workflow skipped build and release)
- [x] 9.4 Test scenario "New upstream commit passes": a run for a newer commit publishes a new release and its version record
  - Fixed on 2026-12-22: the workflow published without running parity; a `parity` job now gates `release`. The publishing path itself ran green for `0d4b073da96d` (release `data-0d4b073da96d…`). A run for a newer upstream commit waits for the Receita to publish one.
- [x] 9.5 Test scenario "New upstream commit fails parity": with a forced parity failure nothing is published and the run is red
  - Verified on 2026-12-22 with the `simulate_parity_failure` input at upstream `354241487cc7`: parity red, release skipped, run red, no release created.
- [x] 9.6 Write `scripts/notify-owner.ts`: build the issue text (what happened, upstream commit, what was and was not published, failing fixtures and fields, upstream Java files changed since the last published commit that appear in `ported-files.json`, what to decide); open it with label `atualizacao-receita` assigned to the owner unless an open issue for that commit exists; on a successful publication, comment on and close open issues with the label; verify with unit tests of the text and the deduplication logic
- [x] 9.7 Test scenario "Parity fails after an upstream update": an issue assigned to the owner is opened with fixtures, fields, changed files and the note that the site keeps the previous data
  - Rewritten on 2026-12-22 (the first version compared commits in this repository, used invalid `gh` commands and never reported changed ported files after a publication). Unit-tested in `scripts/lib/notify-owner.test.ts` and verified live: issue #38 opened, assigned to the owner, with the failing fixture and field.
- [x] 9.8 Test scenario "Data published but ported code changed upstream": the issue lists the changed ported files and asks whether the port needs updating
  - Unit test only (`decidir` and `corpoIssue`): a live run needs a new upstream commit that changes a ported file.
- [x] 9.9 Test scenario "Same problem on later runs": a second failure for the same commit opens no new issue
  - Unit test, and verified live on 2026-12-22: a second simulated failure at `354241487cc7` logged "Nada a avisar" and opened no issue.
- [x] 9.10 Test scenario "Problem solved": a later successful run comments on and closes the open issue
  - Unit test only: a live run would publish a release for an older commit. Issue #38 was closed by hand.
- [x] 9.11 Document the refresh and the notifications in `docs/dados-oficiais.md`, including the GitHub setting the owner must keep on to receive the e-mails; verify by checking that a test issue reaches the owner's e-mail (issue #38, 2026-12-22: the owner confirms the e-mail)

## 10. License notices (#13)

- [x] 10.1 Add `LICENSES/` with the Receita repository's MIT notice and the notices of sql.js (MIT) and bigdecimal.js (GPL-2.0 with Classpath Exception), and include them in the data release; verify a unit test finds each notice (also SQLite, compiled into sql.js; `references.yml` packs them as `licenses.zip`, and `refresh.yml` will publish that file)
- [x] 10.2 Test scenario "Notices available" at the file level: the notices bundle lists the Receita MIT notice and every bundled library (the licenses page itself comes with `add-site-shell`)
- [x] 10.3 Mention the notices in `docs/dados-oficiais.md`

## 11. Quality gates (#14)

- [x] 11.1 Build compiles cleanly: `npm run build`
- [x] 11.2 Linter passes: `npm run lint`
- [x] 11.3 Strict type checking passes: `npm run typecheck`
- [x] 11.4 Unit and parity tests pass and coverage of `src/engine/` and `src/data/` is at least 90% of lines and branches: `npm run test:coverage`
- [x] 11.5 The refresh workflow ran green at least once on `main` and the latest data release exists: `gh release list --limit 1`
