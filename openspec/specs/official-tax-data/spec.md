# official-tax-data Specification

## Purpose

Provides versioned, read-only access in the browser to the official tax tables used by the calculation, and keeps them and their reference responses in sync with the Receita Federal repository automatically.

## Requirements

### Requirement: Build the official database from upstream scripts
The data build SHALL create the database by applying the Receita repository's scripts at a pinned upstream commit in the official order (the `beforeMigrate` callback, the `B0001` baseline, every `V*` migration in version order, then the `afterMigrate` callback), and MUST fail without producing a database if any script fails.

#### Scenario: Successful build
- **AS A** the data build
- **WHEN** it runs against a pinned upstream commit whose scripts all apply
- **THEN** it produces a single SQLite database file
- **AND** a version record with the upstream commit, the upstream `VERSAO_BASE_DADO` and the build date

#### Scenario: A script fails
- **AS A** the data build
- **WHEN** any upstream script fails to apply
- **THEN** the build stops with an error naming the script and no database file is produced or published

### Requirement: Read-only access in the browser
The site SHALL open the official database in the browser in read-only mode, and the data layer MUST NOT expose any operation that inserts, updates or deletes data.

#### Scenario: Write attempt
- **AS A** any code of the site
- **WHEN** it tries to change data through the data layer
- **THEN** the operation is rejected and the data is unchanged

### Requirement: Lookups over the official tables
The data layer SHALL provide lookups for CST and cClassTrib, NCM, NBS, legal fundamentations and reference rates (União, UF and município), and every lookup that depends on a date MUST return only records valid on that date, using the same validity rules as the official API.

#### Scenario: cClassTrib valid on a date
- **AS A** simulator screen
- **WHEN** it asks for the cClassTrib list valid on 2027-03-01
- **THEN** it receives exactly the records the official API's open-data endpoint returns for that date

#### Scenario: Date with no valid record
- **AS A** simulator screen
- **WHEN** it asks for a reference rate on a date with no valid record
- **THEN** it receives an explicit "not found" result, not a record from another period

### Requirement: Load once and reuse
The browser SHALL download the database and the SQLite runtime once, reuse them from the browser cache on later visits, and replace them when a new data version is published.

#### Scenario: Repeat visit
- **AS A** returning visitor with an unchanged data version
- **WHEN** they open a simulator
- **THEN** the database is read from the cache without being downloaded again

#### Scenario: Download fails
- **AS A** visitor on a failing connection
- **WHEN** the database or runtime cannot be downloaded
- **THEN** the simulator shows a clear message with a retry action
- **AND** the site's content pages remain usable

### Requirement: Reference responses from the official API
For every input fixture in the Receita repository's test resources, the pipeline SHALL obtain a reference response by running the official API at the same upstream commit used to build the database, and MUST store each reference response with that commit.

#### Scenario: Reference set generated
- **AS A** the data pipeline
- **WHEN** it runs for an upstream commit
- **THEN** it stores one reference response per fixture, each tagged with the commit

#### Scenario: Official API fails to start
- **AS A** the data pipeline
- **WHEN** the official API cannot be built or started for that commit
- **THEN** the pipeline fails and keeps the previously published data and references

### Requirement: Parity gate
The parity suite MUST run every fixture through the engine and MUST fail if any field of any response differs from its reference response.

#### Scenario: Any difference blocks the build
- **AS A** the CI pipeline
- **WHEN** one field of one fixture differs from the reference
- **THEN** the suite fails and reports the fixture, the field path, the expected value and the actual value

### Requirement: Automatic refresh and publication
A scheduled job SHALL check the Receita repository for new commits, and for each new commit SHALL rebuild the database, regenerate the reference responses, run the parity suite and publish the new data to the site only if every step succeeds. Processing the same upstream commit again MUST NOT publish a new version.

#### Scenario: New upstream commit passes
- **AS A** the scheduled job
- **WHEN** it finds an upstream commit newer than the published one and every step succeeds
- **THEN** the new database and its version record are published to the site without human review

#### Scenario: New upstream commit fails parity
- **AS A** the scheduled job
- **WHEN** the parity suite fails for the new commit
- **THEN** nothing is published, the site keeps the previous data
- **AND** the job run is marked as failed and the owner is notified as in "Owner notified when a decision is needed"

#### Scenario: Same commit processed twice
- **AS A** the scheduled job
- **WHEN** it runs again and the newest upstream commit is the one already published
- **THEN** it finishes without rebuilding or publishing

### Requirement: License notice
The published site MUST include the MIT license notice of the Receita repository for the data and ported rules, and the license notice of every bundled third-party library.

#### Scenario: Notices available
- **AS A** visitor
- **WHEN** they open the site's licenses page
- **THEN** they find the Receita repository's MIT notice and the notices of the bundled libraries, including the GPL-2.0 with Classpath Exception notice of bigdecimal.js

### Requirement: Runs that need a decision
A refresh run SHALL be treated as needing a decision when the database build fails, the official API fails to build or start, the parity suite fails, or the parity suite passes but upstream changed Java files that the engine ports.

#### Scenario: Parity fails after an upstream update
- **AS A** repository owner
- **WHEN** a refresh run fails the parity suite for a new upstream commit
- **THEN** an issue assigned to them is opened with the failing fixtures and fields, the upstream Java files changed since the last published commit, and the note that the site keeps the previous data

#### Scenario: Data published but ported code changed upstream
- **AS A** repository owner
- **WHEN** a refresh run publishes new data and upstream changed a Java file that the engine ports
- **THEN** an issue assigned to them lists the changed files and asks whether the port needs updating for cases the fixtures do not cover

### Requirement: Owner notified when a decision is needed
When a refresh run needs the owner to decide or act, the pipeline SHALL open a GitHub issue assigned to the repository owner, so that GitHub e-mails them, stating what happened, the upstream commit, what was and was not published, and what the owner has to decide. Runs that need no decision MUST NOT open an issue.

#### Scenario: Same problem on later runs
- **AS A** repository owner with an open issue for an upstream commit
- **WHEN** later runs fail for the same commit
- **THEN** no new issue is opened and no new e-mail is sent for that commit

#### Scenario: Problem solved
- **AS A** repository owner with an open refresh issue
- **WHEN** a later run publishes successfully
- **THEN** the issue receives a comment with the published version and is closed
