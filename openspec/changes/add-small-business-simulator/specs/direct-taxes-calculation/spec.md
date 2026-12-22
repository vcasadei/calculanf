# Spec Delta

## Purpose

Calculates IRPJ, CSLL and the INSS contributions on pró-labore and payroll, so that regime comparisons count the taxes that really decide which option is cheaper.

## ADDED Requirements

### Requirement: IRPJ and CSLL in Lucro Presumido
The calculation SHALL compute IRPJ and CSLL in Lucro Presumido by applying the presumption percentage of the activity to revenue, then the IRPJ rate, the IRPJ additional on the part of the presumed profit above the legal threshold, and the CSLL rate, using the percentages and thresholds of the legislation in force on the simulated date (including the changes of LC 224/2025), each with its source.

#### Scenario: Services company
- **AS A** the calculation
- **WHEN** it calculates IRPJ and CSLL for a services company in Lucro Presumido
- **THEN** it applies the services presumption percentages for IRPJ and CSLL and shows each step

#### Scenario: Additional IRPJ
- **AS A** the calculation
- **WHEN** the presumed profit exceeds the additional threshold for the period
- **THEN** the IRPJ additional is applied only to the excess

### Requirement: INSS on pró-labore and payroll
The calculation SHALL compute, outside the Simples Nacional, the employer contribution on pró-labore and payroll and the partner's own contribution on pró-labore up to the contribution ceiling, and inside the Simples Nacional only what the annex does not already include, using the rates and ceiling in force on the simulated date.

#### Scenario: Lucro Presumido with pró-labore
- **AS A** the calculation
- **WHEN** a Lucro Presumido company pays a pró-labore
- **THEN** it adds the employer contribution and the partner's contribution limited to the ceiling, each shown separately

#### Scenario: Annex III company
- **AS A** the calculation
- **WHEN** a Simples Nacional company in Annex III pays a pró-labore
- **THEN** no separate employer contribution is added, because Annex III includes it, and the partner's own contribution is still shown

#### Scenario: Annex IV company
- **AS A** the calculation
- **WHEN** a Simples Nacional company in Annex IV (for example a law firm or a construction company) pays payroll or pró-labore
- **THEN** it adds the 20% employer contribution outside the DAS, because Annex IV does not include it (LC 123/2006, art. 18, § 5-C), shown as a separate step

### Requirement: Sourced and dated parameters
Every percentage, rate, threshold and ceiling MUST carry its legal source and validity dates, and when the simulated year has no value yet, the calculation MUST use the last known value and the result MUST say which value was repeated and that the real one will be set by law.

#### Scenario: Parameter missing for a future year
- **AS A** the calculation
- **WHEN** no INSS ceiling is recorded for the simulated year
- **THEN** it uses the latest known ceiling and the result says, for example, "teto de 2026 repetido; o valor real será definido por lei"
