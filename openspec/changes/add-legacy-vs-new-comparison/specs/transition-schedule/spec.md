# Spec Delta

## Purpose

Defines which consumption taxes apply in each year from 2026 to 2033 and at what share, as set by Constitutional Amendment 132/2023 and LC 214/2025 as amended by LC 227/2026, so every simulator projects the transition the same way.

## ADDED Requirements

### Requirement: Year-by-year schedule from the law
The site SHALL hold, for each year from 2026 to 2033, which of PIS, COFINS, IPI, ICMS, ISS, CBS, IBS and IS apply and in what proportion, transcribed from the Constitution (EC 132/2023 and the ADCT) and LC 214/2025 as amended by LC 227/2026, with the legal article for each rule.

#### Scenario: Year 2026
- **AS A** simulator projecting a sale in 2026
- **WHEN** it reads the schedule for 2026
- **THEN** it gets the current taxes in full as the effective burden
- **AND** CBS at 0.9% and IBS at 0.1% appear as test rates for information only, not added to the burden, because the test amount is offset against PIS and COFINS, or waived for taxpayers who meet the ancillary obligations (LC 214/2025, arts. 345 to 348; articles confirmed in design against the compiled text)

#### Scenario: Years 2027 and 2028
- **AS A** simulator projecting a sale in 2027 or 2028
- **WHEN** it reads the schedule for that year
- **THEN** it gets CBS in full minus 0.1 percentage point (LC 214/2025, art. 347), IBS at 0.05% state plus 0.05% municipal (ADCT, art. 127), PIS and COFINS extinct, and IPI at zero except for Zona Franca de Manaus products (ADCT, art. 92-B)

#### Scenario: Imposto Seletivo without rates
- **AS A** simulator projecting a sale of a product subject to the Imposto Seletivo from 2027
- **WHEN** the ordinary law that sets its rates is not in force for that date
- **THEN** no IS is calculated and the result says that its rates have not been set yet

#### Scenario: Year 2030
- **AS A** simulator projecting a sale in 2030
- **WHEN** it reads the schedule for 2030
- **THEN** it gets ICMS and ISS at 80% of their rates, the matching IBS share, CBS in full and the legal article for each

#### Scenario: Year 2033
- **AS A** simulator projecting a sale in 2033
- **WHEN** it reads the schedule for 2033
- **THEN** it gets ICMS and ISS extinct and IBS in full

#### Scenario: Year outside the range
- **AS A** simulator
- **WHEN** it asks for a year before 2026 or after 2033
- **THEN** years before 2026 return the current system and years after 2033 return the 2033 system

### Requirement: ICMS and ISS reduction from 2029 to 2032
The schedule SHALL apply ICMS and ISS at 90% of their rates in 2029, 80% in 2030, 70% in 2031 and 60% in 2032, as set by the ADCT (art. 128, added by EC 132/2023), with the IBS share growing to match.

#### Scenario: Year 2032
- **AS A** simulator projecting a sale in 2032
- **WHEN** it reads the schedule for 2032
- **THEN** ICMS and ISS are at 60% of their rates and the legal article is shown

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
