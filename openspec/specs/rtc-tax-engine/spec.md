# rtc-tax-engine Specification

## Purpose

Calculates CBS, IBS (state and municipal shares) and Imposto Seletivo for regime geral operations entirely in the browser, returning exactly what the official Receita Federal API returns for the same input.

## Requirements

### Requirement: Calculate an operation with the official contract
The engine SHALL accept an operation in the same input format as the official `POST /regime-geral` endpoint (operation data plus one or more items) and SHALL return a response in the same format, with every field present in the official response.

#### Scenario: Single-item operation
- **AS A** simulator screen of the site
- **WHEN** it submits an operation with one item whose cClassTrib, values and location are valid
- **THEN** the engine returns the CBS, IBS UF, IBS Mun and IS groups for that item and the operation totals
- **AND** the response is identical, field by field, to the reference response of the official API for the same input

#### Scenario: Multi-item operation
- **AS A** simulator screen of the site
- **WHEN** it submits an operation with several items
- **THEN** the engine returns one result per item, in the input order, and totals equal to the official API's totals

### Requirement: Fail like the official API on invalid input
The engine MUST validate the input with the same rules as the official API and, when a rule fails, MUST stop at the first error and return the same error code and message the official API returns for that input.

#### Scenario: Unknown cClassTrib
- **AS A** simulator screen of the site
- **WHEN** it submits an item with a cClassTrib that does not exist or is not valid on the operation date
- **THEN** the engine returns the same error code and message as the official API
- **AND** no partial result is returned

#### Scenario: Malformed input
- **AS A** simulator screen of the site
- **WHEN** it submits an operation missing a required field or with a value of the wrong type
- **THEN** the engine returns the official API's validation error for that field and does not throw an unhandled exception

### Requirement: Reproduce the memória de cálculo
The engine SHALL produce the memória de cálculo text exactly as the official API does for the same input, including formula text, variable values and number formatting.

#### Scenario: Memória de cálculo matches the reference
- **AS A** parity test
- **WHEN** it compares the engine's memória de cálculo for a fixture with the reference response
- **THEN** the texts are identical character by character

### Requirement: Decimal results identical to Java BigDecimal
Every number the engine calculates MUST have the same value and the same scale (number of decimal places, including trailing zeros) as the official API, applying the same rounding mode at the same step of the calculation.

#### Scenario: Trailing zeros preserved
- **AS A** parity test
- **WHEN** the official API returns a rate as `0.9000`
- **THEN** the engine returns `0.9000`, not `0.9`

#### Scenario: Half-even rounding
- **AS A** parity test
- **WHEN** a calculated value falls exactly halfway between two cents
- **THEN** the engine rounds it the same way as the official API (to the even neighbor where the API uses `HALF_EVEN`)

### Requirement: Evaluate stored formulas safely
The engine SHALL evaluate the formulas stored in the official tables (rate, base, tax, deferral and effective-rate expressions) using only arithmetic on the variables the official API provides, and MUST reject any formula that references an unknown variable or anything other than numbers, variables, parentheses and the operators `+ - * /`.

#### Scenario: Valid stored formula
- **AS A** the engine
- **WHEN** it evaluates `(1-pBio)*aliquotaAdRemPrincipal+pBio*aliquotaAdRemSecundaria` with the variables of an item
- **THEN** it returns the same exact value the official API computes

#### Scenario: Formula with an unknown variable or construct
- **AS A** the engine
- **WHEN** a stored formula references a variable that was not provided, or contains a function call, property access or any other construct
- **THEN** the calculation fails with an explicit error naming the formula
- **AND** no code from the formula is executed

### Requirement: Calculate without network access
After the official data has been loaded, the engine MUST complete every calculation without making any network request, and MUST NOT send operation values anywhere.

#### Scenario: Offline calculation
- **AS A** visitor whose device lost connectivity after the page loaded
- **WHEN** they run a calculation
- **THEN** the result is returned normally
- **AND** no network request is made during the calculation

### Requirement: Report the data version used
The engine SHALL expose, alongside each result and outside the official response body, the version of the official data used: upstream repository commit, upstream database version and build date.

#### Scenario: Version shown with the result
- **AS A** simulator screen of the site
- **WHEN** it receives a result
- **THEN** it can read the upstream commit, database version and build date used for that result
- **AND** the official response body itself is unchanged

### Requirement: Deterministic answer where the official API varies
When the official API answers the same input with different errors on different runs, because it processes items and taxes in parallel, the engine SHALL always return the same one of those answers: the error of the first item in input order and, within an item, of the first tax in the order CBS, IBS UF, IBS Mun, IS. Validation errors that list several fields MUST list the same fields as the official API, in any order.

#### Scenario: Two items with errors
- **AS A** parity test
- **WHEN** an operation has two items whose cClassTrib are both invalid and the official API reported either error across runs
- **THEN** the engine reports the first item's error on every run, and the parity suite accepts it because it is one of the official answers

#### Scenario: Several invalid fields
- **AS A** parity test
- **WHEN** the input misses `id`, `versao`, `municipio` and `itens`
- **THEN** the engine's validation detail lists the same four violations as the official API, possibly in another order
