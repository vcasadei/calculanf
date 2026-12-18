# Design

## Context

See proposal.md (Why) and the specs `rtc-tax-engine` and `official-tax-data`
for the behavior. This section only records what was found in the upstream
code that shapes the approach. Upstream was studied at commit `0d4b073`
(2026-11-26, application version 1.7.3).

- **Size of what is ported.** The calculation lives in a small part of the
  upstream code: `ProcessamentoItemService` (621 lines), `CalculoTributoService`
  (577), `CalculoCbsIbsService` (728), `CalculoImpostoSeletivoService` (227),
  `MemoriaCalculoService` (154), `AvaliadorExpressaoAritmetica` (161),
  `ArredondamentoUtils` (274), about 25 small lookup services over JPA
  repositories, the input model (`OperacaoInput` and items), the output model
  (`ROCDomain` and the 44 classes in `api/model/roc`) and the serializers in
  `config/serializer`. XML, NFS-e, pedágio, base de cálculo unificada and
  observability are out of scope (proposal).
- **Numbers in the response are strings.** `ROCDomain` fields are serialized by
  custom serializers per layout type (`BigDecimalTDec1302Serializer`,
  `BigDecimalTDec0302_04Serializer`, `BigDecimalTDec1104OpRTCSerializer`), so
  `vBC` comes out as `"247.30"` and `pCBS` as `"8.40"`. ADR003 rounds each
  published number once, with `HALF_EVEN`, and that rounded value is the one
  used in the next step; only non-terminating division uses 34 significant
  digits.
- **The memória de cálculo uses Brazilian number formats.** `MemoriaCalculoService`
  formats money with `DecimalFormat("#,##0.00")` and percentages with
  `DecimalFormat("#,##0.00##")`, pt-BR symbols and `HALF_EVEN` ("1.234,56").
  The only full sample response in upstream (`saidas/Teste_Varios_Itens.json`)
  predates this and still shows the old format (`R$ 247.30000000`,
  `13.000000%`), so references must come from running the API, never from that
  file.
- **Stored formulas are simple.** The 7 formula columns of
  `TRATAMENTO_TRIBUTARIO` hold 22 distinct expressions today, using only
  identifiers, decimal literals, `+ - * /` and parentheses, with no unary
  minus. Upstream evaluates them with JEXL under an empty sandbox and BigDecimal
  arithmetic; a bare variable name short-circuits JEXL.
- **Errors are Spring `ProblemDetail` bodies** with `type`, `title`, `status`,
  `detail` and a `timestamp` set to the current instant. Bean Validation
  errors on the input come from annotations on the input classes.
- **Response headers carry data.** Besides the body, the endpoint returns the
  application version headers and, for simulated data, an
  `x-warning-dados-simulados` header.
- **The database builds without Java.** A probe applied the 76 scripts
  (`beforeMigrate`, `B0001`, `V0002`…`V0074`, `afterMigrate`) with sql.js in
  Node in 7 seconds, with `integrity_check` ok and no foreign-key errors. It
  needed one Flyway behavior reproduced: each script runs inside its own
  transaction, except scripts that contain `PRAGMA foreign_keys`, because
  `V0011` relies on `PRAGMA defer_foreign_keys`, which only works inside a
  transaction. Result: 57 tables, **5.5 MB** raw, **1.3 MB gzip**, **0.77 MB
  brotli**; the sql.js WebAssembly file is 0.69 MB raw.
- **The build is not byte-reproducible.** Some upstream scripts write
  `datetime('now')` into `VERSAO_BASE_DADO`, so two builds of the same commit
  differ in those cells.
- **Fixtures.** `src/test/resources/entradas` now has 113 JSON inputs in 8
  folders (the proposal counted 106), plus one full expected response in
  `saidas/` and three in `roc/`. Some fixtures target other endpoints
  (base unificada, pedágio, XML).
- **Upstream already models Simples Nacional data** (`V0049`–`V0051`, `V0071`).
  It is not used by `POST /regime-geral` and is out of scope here; it matters
  to `add-small-business-simulator`.

## Goals / Non-Goals

**Goals:**
- A port that can be compared with upstream file by file, so that when the
  parity gate fails after an upstream code change, a person can find the Java
  change and port it quickly.
- The same engine code running in Node (tests, pipeline) and in the browser.
- The whole data pipeline, including reference generation, running in GitHub
  Actions with no manual step.

**Non-Goals:**
- No UI, no Web Worker wiring and no caching headers: the site shell
  (`add-site-shell`) decides how the page loads and calls the engine.
- No improvement over upstream behavior, even where it looks wrong: parity
  wins. Differences we disagree with are reported upstream, not fixed here.
- No Simples Nacional, XML, NFS-e or other endpoints.

## Decisions

### 1. Repository layout: one package, folders per concern

A single npm package at the repository root, with:

- `src/engine/` — the port, one TypeScript module per upstream class that
  holds logic, with the same name in camelCase (`calculoCbsIbsService.ts`)
  and a header comment naming the upstream file it ports;
- `src/data/` — opening the database and the lookups (one function per
  upstream repository query);
- `scripts/` — the database build, reference generation and publication;
- `tests/` — unit tests next to each concern and `tests/parity/` for the gate.

The site shell will add Astro to the same package later; Astro's own folders
(`src/pages`, `src/components`) do not collide with these.

*Alternative considered:* npm workspaces with `packages/engine` and
`packages/site`. Rejected for now: there is one consumer, and workspaces add
build configuration with no second use case yet. Moving `src/engine` into a
package later is a mechanical change.

### 2. Port structure mirrors upstream; no new abstractions

Services become plain functions that receive what they need (a `Db` handle and
the input), not classes with dependency injection. Spring's injection,
Caffeine caches and JPA entities have no equivalent; a lookup returns a plain
typed object with the upstream column names translated to the entity's field
names, so the calculation code reads like the Java it came from.

*Alternative considered:* a redesigned, idiomatic engine. Rejected: upstream
changes would become hard to follow, and the parity gate would fail with no
obvious place to look.

### 3. Decimals: bigdecimal.js, with one shared numeric policy module

`src/engine/arredondamento.ts` ports `ArredondamentoUtils` (same constants:
`HALF_EVEN`, 34-digit division context, 2-place money, up-to-4-place rates).
Every arithmetic step uses `Big` from bigdecimal.js with the same method calls
as the Java code (`setScale`, `stripTrailingZeros`, `toPlainString`,
`divide` with the math context). A probe confirmed bigdecimal.js matches Java on the
cases seen so far (`setScale(8)` gives `247.30000000`, `0.9000` keeps its
scale, `2.345` rounds `HALF_EVEN` to `2.34`, `1E+1` prints like Java); its
math-context division is `divideWithMathContext`. No JavaScript `number` is used for any
monetary value or rate; a unit test scans `src/engine/` and fails on
`parseFloat`, `Number(` or `Math.` (no linter is added for this).

Two formatters are written once and used by the output layer:
- the layout serializers (`TDec1302`, `TDec0302_04`, `TDec1104OpRTC`) as
  functions from `Big` to string;
- `moedaMemoria` and `percentualMemoria`, reproducing the pt-BR
  `DecimalFormat` patterns of the memória de cálculo, including Java's "-0,00"
  for a negative value that rounds to zero.

### 4. Stored formulas: a small parser, never `eval`

`src/engine/avaliadorExpressao.ts` tokenizes and parses the formula with a
recursive-descent parser for the grammar
`expr := term (('+'|'-') term)*; term := factor (('*'|'/') factor)*;
factor := number | identifier | '(' expr ')'`. Literals become `Big` from their
text, like JEXL's `new BigDecimal(n.toString())`. Division by zero and unknown
identifiers raise the same errors upstream raises. The bare-variable shortcut is
kept. Parsed formulas are cached by text (22 distinct today).

*Alternatives considered:* `new Function`/`eval` (rejected: runs code from
data, forbidden by the spec and by the future Content Security Policy);
a general expression library such as mathjs (rejected: a new dependency, floating
point by default, and far more grammar than the data uses).

### 5. Database build: Node and sql.js, checked against Flyway

`scripts/build-db.ts` clones the upstream repository at a commit, applies the
scripts in Flyway order with the transaction rule found in the probe, writes
`calculadora.db`, and runs `PRAGMA integrity_check` and
`PRAGMA foreign_key_check`, failing on any problem. It needs only Node, so the
database can be built on a developer machine without Java.

To prove it builds the same data as the official tool, the CI reference job
also builds the database with upstream's own Flyway Maven plugin and compares
both, table by table, ignoring only the `VERSAO_BASE_DADO` cells written with
`datetime('now')`. Any other difference fails the job.

*Alternative considered:* Flyway only. Rejected: it would force Java on every
machine that builds the data, and the probe showed the Node build is simple.

### 6. Reference responses: run the official API in CI and send every fixture

`scripts/generate-references.ts` runs in a GitHub Actions job with Java 25:

1. build the upstream API with its Maven wrapper at the pinned commit;
2. start it with the `offline` profile against the Flyway-built database;
3. send each JSON file under `src/test/resources/entradas` (except the `xml`
   folder) to `POST /calculadora/regime-geral`;
4. store, per fixture, the HTTP status, the body and the response headers that
   carry data (`x-warning-dados-simulados` and the version headers).

Fixtures written for other endpoints are still sent: whatever the API returns,
including a validation error, is a valid reference, so no hand-made list of
fixtures is needed. New upstream fixtures are picked up automatically.

Our own extra fixtures (edge cases found while porting) live in
`tests/parity/fixtures/` and go through the same job, so their references also
come from the official API, never from our code.

The same job captures reference responses from the open-data endpoints for the
lookups in the `official-tax-data` spec, for a fixed set of dates.

### 7. Parity comparison

`tests/parity/` loads each fixture and its reference, runs the engine and
compares the body as parsed JSON, deep and ordered, plus the HTTP status and
the data headers. The only field ignored is `timestamp` in error bodies, which
is the current time by design.

Running the official API showed that it is not deterministic for some inputs:
it processes items with `parallelStream` and the three taxes with
`CompletableFuture`, so an input with several errors may report any of them,
and Bean Validation lists violations in a different order on each run. The
reference generator therefore sends each fixture 5 times and stores every
distinct answer (`alternatives`), and the comparison sorts the violations of a
validation `detail` before comparing. The engine itself is deterministic (spec:
"Deterministic answer where the official API varies"). A difference reports fixture, JSON path,
expected and actual, as the spec requires.

### 8. Engine API

```ts
const engine = await createEngine({ database: Uint8Array, sqlJs: SqlJsStatic });
const result = engine.calcularRegimeGeral(input);
// result: { status: number; body: unknown; headers: Record<string, string>;
//           dataVersion: { upstreamCommit, versaoBaseDado, buildDate } }
```

The engine returns the upstream HTTP status and body instead of throwing, so a
validation error is a normal result, as it is for the API. Unexpected
exceptions inside the port are caught and returned as the API's internal-error
`ProblemDetail`, and also rethrown in tests so they are never hidden.
`createEngine` receives the bytes and the sql.js module from the caller, so the
engine does no network or file access (spec: calculation without network);
the site decides where they come from.

The database is opened read-only by never exposing anything but `SELECT`
helpers, and by running `PRAGMA query_only = ON` after opening.

### 9. Publishing the data: GitHub Releases, one per upstream commit

The pipeline publishes a release tagged `data-<upstream-commit-12>` with
`calculadora.db`, `version.json` and `references.zip`. A release for a commit
that already exists means "already published", which makes reruns idempotent
without comparing database bytes (not reproducible, see Context).

The site build (later change) downloads the latest data release and serves the
database under a content-hashed file name. Parity CI on pull requests also
downloads the latest release instead of rebuilding with Java.

*Alternative considered:* committing the database to the repository. Rejected:
5.5 MB per refresh grows the repository forever, and binary diffs are useless
in review.

### 10. Scheduled refresh

A GitHub Actions workflow runs daily (`cron`) and on manual dispatch:
read the newest upstream commit on `main`; stop if a release for it exists;
otherwise build the database (Node and Flyway), generate references, run unit
and parity tests, and create the release only if all pass. On failure the run
is red, so GitHub notifies the repository owner, and the job summary lists the
upstream Java files changed since the last published commit, which is where a
parity failure almost always comes from.

### 11. Notifying the owner: a GitHub issue per upstream commit

When a run needs a decision (spec: "Owner notified when a decision is
needed"), the workflow uses the GitHub CLI to open an issue labeled
`atualizacao-receita`, assigned to the repository owner and titled with the
upstream commit. GitHub e-mails assigned issues, so no e-mail service or
secret is needed. Before opening, the workflow searches open issues with the
label and that commit in the title; if one exists, it does nothing, so repeated
failures of the same commit send one e-mail. A successful publication comments
on and closes every open issue with the label.

The list of "Java files the engine ports" is kept in `scripts/ported-files.json`
and checked by a unit test against the header comments of `src/engine/`
(Decision 2), so it cannot drift from the code.

The owner must keep e-mail notifications on for "Participating,  and
custom" in their GitHub settings; the repository docs say so.

*Alternatives considered:* relying on GitHub's e-mail for failed workflow runs
(rejected: one e-mail per failed run, every day, with no explanation and no
e-mail when data was published but ported code changed); an e-mail service
such as Cloudflare Email Routing from the workflow (rejected: a new secret and
service for what issues already do).

### Dependencies

All were approved at proposal time: TypeScript, Vite, Vitest, sql.js and
bigdecimal.js (alternatives recorded in proposal.md). Nothing else is added:
the scripts are TypeScript run directly by Node 26, which strips types
natively, so no runner such as `tsx` is needed; CI uses the GitHub CLI that
the runners already have. Java 25 and Maven run only inside the CI job that
generates references, from upstream's own Maven wrapper.

## Security & Observability

- **No secrets.** The workflows use only the `GITHUB_TOKEN` that GitHub
  provides to each run, with `contents: write` only in the job that creates the
  release, and `issues: write` only in the job that notifies the owner.
- **No personal data.** Fixtures and operation values are tax inputs, not
  personal data; nothing is logged or sent anywhere by the engine.
- **Untrusted upstream code runs only in CI**, in an isolated job without write
  permission; the job that publishes receives only the built files as
  artifacts.
- **Stored formulas never execute code** (Decision 4).

## Risks / Trade-offs

- [The official API needs authentication or extra services to start in CI] →
  The first task proves the start-up with the `offline` profile; if it fails,
  the job gets the minimal configuration upstream uses for its own tests
  (`application-testes.yml`).
- [Upstream code changes break parity and the data stops refreshing] → The site
  keeps the last good data; the failed run lists the changed Java files; the
  port is organized file by file to make the fix quick.
- [The 113 fixtures miss cases the site uses] → Extra fixtures from porting and
  from the simulators go through the official API too (Decision 6).
- [bigdecimal.js differs from Java in a corner case] → Unit tests compare our
  numeric policy with values produced by the official API through the
  arredondamento fixtures; any difference shows up in the parity gate.
- [Download size on mobile: 0.77 MB (brotli) to 1.3 MB (gzip) for the data
  plus 0.69 MB for the runtime] → Loaded only on simulator pages and cached;
  measured again by the site shell's performance budget.
- [Upstream renames or moves the `flyway/sql` or fixture folders] → The build
  and reference scripts fail with a clear message naming the missing path, and
  nothing is published.

## Open Questions

- The daily schedule may be relaxed to weekly if upstream commits stay
  infrequent; it changes only the cron line.
