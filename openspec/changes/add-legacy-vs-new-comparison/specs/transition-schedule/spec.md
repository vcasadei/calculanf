# Spec Delta

## Purpose

Defines which consumption taxes apply in each year from 2026 to 2033 and at what share, as set by Constitutional Amendment 132/2023 and LC 214/2025, so every simulator projects the transition the same way.

## ADDED Requirements

### Requirement: Year-by-year schedule from the law
The site SHALL hold, for each year from 2026 to 2033, which of PIS, COFINS, IPI, ICMS, ISS, CBS, IBS and IS apply and in what proportion, transcribed from the Constitution and LC 214/2025 with the article for each rule, covering at least: 2026 as a test year with CBS and IBS at test rates; 2027 with CBS in full, PIS and COFINS extinct and IPI at zero except for Zona Franca de Manaus products; ICMS and ISS reduced progressively from 2029 to 2032 while IBS grows in the same proportion; and 2033 with ICMS and ISS extinct and IBS in full.

#### Scenario: Year 2030
- **AS A** simulator projecting a sale in 2030
- **WHEN** it reads the schedule for 2030
- **THEN** it gets the reduced share of ICMS and ISS for 2030, the matching IBS share, CBS in full and the legal article for each

#### Scenario: Year outside the range
- **AS A** simulator
- **WHEN** it asks for a year before 2026 or after 2033
- **THEN** years before 2026 return the current system and years after 2033 return the 2033 system

### Requirement: Rates from official tables or official estimates
For each year, CBS and IBS rates MUST come from the official Receita tables when they have a valid rate for that date, and otherwise from the Ministério da Fazenda's official reference-rate estimates, each labeled with its source; the visitor MUST be able to edit any estimated rate.

#### Scenario: Official test rate in 2026
- **AS A** simulator
- **WHEN** it reads the CBS rate for 2026
- **THEN** it gets the official test rate from the Receita tables, labeled "tabela oficial"

#### Scenario: Estimated rate in 2033
- **AS A** simulator
- **WHEN** it reads the CBS and IBS reference rates for 2033 while the Senate has not fixed them
- **THEN** it gets the official estimate labeled "estimativa oficial" with publisher and date

### Requirement: Schedule updates are versioned
Every change to the schedule or to the estimates MUST produce a new data version with a change note, and results MUST show which version they used.

#### Scenario: Senate fixes the rates
- **AS A** maintainer
- **WHEN** they replace an estimate with a rate fixed by law
- **THEN** a new data version is published and new results show it and the new source
