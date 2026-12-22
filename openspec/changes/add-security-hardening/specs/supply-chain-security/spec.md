# Spec Delta

## Purpose

Keeps CalculaNF's code, dependencies, secrets and published data trustworthy, and gives security researchers a clear way to report problems.

## ADDED Requirements

### Requirement: Protected main branch
The `main` branch MUST reject direct pushes and force pushes and MUST require a pull request with passing checks (build, tests, parity suite, secret scan) before merging.

#### Scenario: Direct push to main
- **AS A** contributor
- **WHEN** they push a commit directly to `main`
- **THEN** GitHub rejects the push

#### Scenario: Failing checks
- **AS A** contributor with an open pull request whose parity suite fails
- **WHEN** they try to merge
- **THEN** the merge is blocked

### Requirement: Dependency monitoring
The repository MUST receive automatic alerts and update pull requests for vulnerable dependencies, and a dependency with a known critical or high vulnerability MUST fail the CI check until it is updated or the finding is explicitly dismissed with a reason.

#### Scenario: Vulnerable dependency
- **AS A** the CI pipeline
- **WHEN** a dependency has a known high-severity vulnerability
- **THEN** the dependency check fails and names the package and advisory

### Requirement: Code scanning
Every pull request MUST run static code scanning for security issues, and new high-severity findings MUST block the merge.

#### Scenario: New finding
- **AS A** the code scanner
- **WHEN** a pull request introduces a high-severity finding
- **THEN** the pull request shows the finding and cannot be merged

### Requirement: Secrets never committed
Commits MUST be scanned for secrets both before commit (pre-commit hook) and in CI over the whole history, and a detected secret MUST block the push or the pull request.

#### Scenario: Token in a commit
- **AS A** developer who accidentally stages a file containing an API token
- **WHEN** they commit or push
- **THEN** the scan blocks it and names the file and line

### Requirement: Integrity of published data
The build MUST record a checksum of every published data file, and the site MUST verify the checksum of the official database before using it, refusing a file that does not match.

#### Scenario: Corrupted database
- **AS A** visitor whose download of the database was corrupted or tampered with
- **WHEN** the site verifies it
- **THEN** the site discards the file, downloads it again once, and shows an error if it still does not match

### Requirement: Vulnerability disclosure
The site MUST publish `/.well-known/security.txt` with a contact and expiry date, and the privacy page MUST explain how to report a vulnerability.

#### Scenario: Researcher finds the contact
- **AS A** security researcher
- **WHEN** they request `/.well-known/security.txt`
- **THEN** they receive the contact for reports and the file's expiry date

### Requirement: Worker deployed only by CI
The forms worker MUST be deployed by the CI workflow from `main` after the checks pass, with a Cloudflare API token stored as a repository secret and limited to editing that worker; no deployment from a personal computer.

#### Scenario: Change to the worker merged
- **AS A** maintainer
- **WHEN** a change to `workers/` is merged into `main` with green checks
- **THEN** CI deploys the worker and the deployed version appears in the workflow log
