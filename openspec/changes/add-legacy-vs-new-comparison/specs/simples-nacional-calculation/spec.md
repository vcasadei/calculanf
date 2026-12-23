# Spec Delta

## Purpose

Calculates what a business pays in the Simples Nacional and as MEI, following LC 123/2006 and the IBS/CBS rules of LC 214/2025, with every table transcribed from the law and sourced.

## ADDED Requirements

### Requirement: Simples Nacional DAS from the annex tables
The calculation SHALL find the bracket of the annex that applies to the activity using the revenue of the last 12 months, compute the effective rate as (revenue of 12 months × nominal rate − deduction) ÷ revenue of 12 months, apply it to the month's revenue, and split the result among the taxes by the bracket's split percentages, using annex tables transcribed from LC 123/2006 as in force on the simulated date.

#### Scenario: Second bracket of Annex III
- **AS A** the calculation
- **WHEN** a services business in Annex III has 12-month revenue in the second bracket
- **THEN** the DAS equals the month's revenue times the effective rate computed with that bracket's nominal rate and deduction, split by that bracket's percentages
- **AND** the result shows the bracket, nominal rate, deduction and effective rate used

#### Scenario: First months of activity
- **AS A** the calculation
- **WHEN** the business has fewer than 12 months of activity
- **THEN** it uses the proportional 12-month revenue rule of LC 123/2006 and says so in the steps

#### Scenario: Revenue above the Simples limit
- **AS A** the calculation
- **WHEN** the 12-month revenue is above the Simples Nacional limit
- **THEN** it reports the business as not eligible instead of calculating a DAS

### Requirement: Annex from the official table
For dates on which the Receita database has a valid row in `ATIVIDADE_SIMPLES_NACIONAL` (from 2027), the annex for each kind of revenue, with and without the fator R, MUST come from that table; the brackets, nominal rates, deductions and split percentages, which the database does not contain, MUST be transcribed from LC 123/2006 with their source.

#### Scenario: Annex chosen from the official table
- **AS A** the calculation
- **WHEN** it simulates 2027 for a kind of revenue that the official table maps to Annex III with the fator R
- **THEN** it uses the annex from the official table and shows the table as the source

#### Scenario: Visitor picks the kind of revenue
- **AS A** visitor in the Simples Nacional
- **WHEN** the comparison asks how the business is taxed in the Simples
- **THEN** it lists the kinds of revenue of the official table with their annex, instead of asking the annex
- **AND** it asks the monthly payroll only for the kinds subject to the fator R and for Annex IV
- **AND** the same annex is used for 2026, before the table starts, because the annexes of each kind of revenue are the same in LC 123/2006

### Requirement: Fator R
For activities subject to the fator R, the calculation MUST compute payroll of the last 12 months (including pró-labore and the charges the law counts) divided by revenue of the last 12 months, and MUST use Annex III when the ratio is at least 28% and Annex V otherwise, showing the ratio and the annex chosen.

#### Scenario: Ratio at 28%
- **AS A** the calculation
- **WHEN** the fator R is exactly 28%
- **THEN** Annex III is used

#### Scenario: Ratio below 28%
- **AS A** the calculation
- **WHEN** the fator R is 20%
- **THEN** Annex V is used, and the result shows how much pró-labore would reach 28% and the resulting cost

### Requirement: CPP outside the DAS in Annex IV
In Annex IV, the employer's INSS (CPP) is not part of the DAS (LC 123/2006, art. 18, § 5º-C). The calculation MUST show it as a separate cost, the legal rate times the monthly payroll with pró-labore, with its source, and MUST say it is not a consumption tax and does not change with the reform.

#### Scenario: Annex IV with payroll
- **AS A** the calculation
- **WHEN** a business in Annex IV has a monthly payroll of R$ 5.000,00
- **THEN** the DAS has no CPP share and the CPP outside the DAS is 20% of the payroll, R$ 1.000,00, with Lei 8.212/1991 as the source

#### Scenario: Annex IV without payroll
- **AS A** the calculation
- **WHEN** the visitor answers "Não sei" for the payroll
- **THEN** the result says the CPP is paid outside the DAS, without an amount, and lists the assumption

### Requirement: Sub-limit as information
Above the sub-limit of 12-month revenue (R$ 3.600.000,00, LC 123/2006, art. 13-A), ICMS and ISS leave the DAS. The calculation MUST NOT calculate the ICMS and ISS paid outside the DAS; it MUST say that the revenue is above the sub-limit, that those taxes were not calculated, and that today's taxes appear lower than they are.

#### Scenario: Revenue above the sub-limit
- **AS A** the calculation
- **WHEN** the 12-month revenue is R$ 3.600.000,01
- **THEN** the steps show the sub-limit notice with its source, and the DAS follows the annex table of that bracket

### Requirement: IBS/CBS inside or outside the DAS
From 2027, the calculation SHALL support both ways a Simples business can pay IBS/CBS as set by LC 214/2025: inside the DAS (the IBS/CBS share of the DAS, with the limited credit it transfers to business customers) and outside the DAS (IBS/CBS calculated in the regular regime by the official engine, with full credits, and the DAS without the IBS/CBS share).

#### Scenario: Outside the DAS
- **AS A** the calculation
- **WHEN** a Simples business chooses IBS/CBS outside the DAS for 2027
- **THEN** the DAS excludes the IBS/CBS share and IBS/CBS are calculated by the official engine for the business's operations

### Requirement: MEI contribution
For MEI, the calculation SHALL use the fixed monthly amounts in force on the simulated date (INSS percentage of the minimum wage plus the fixed ICMS and/or ISS amount by activity), and the MEI rules for IBS/CBS set by LC 214/2025.

#### Scenario: MEI service provider
- **AS A** the calculation
- **WHEN** it calculates a MEI that provides services
- **THEN** the monthly amount is the INSS share of the minimum wage in force plus the fixed ISS amount

#### Scenario: MEI in its first year
- **AS A** the calculation
- **WHEN** a MEI started during the year
- **THEN** it compares the yearly revenue with the full yearly limit, not a limit proportional to the months

### Requirement: Law tables versioned and sourced
Every table and fixed amount used (annexes, limits, MEI values, minimum wage) MUST carry its legal source and validity dates, and the calculation MUST select the version valid on the simulated date.

#### Scenario: Table changed by a new law
- **AS A** maintainer
- **WHEN** a law changes a Simples Nacional limit from a given date
- **THEN** simulations before that date use the old limit and simulations from that date use the new one, each showing its source
