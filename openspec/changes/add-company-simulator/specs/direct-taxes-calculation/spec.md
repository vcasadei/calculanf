# Spec Delta

## ADDED Requirements

### Requirement: IRPJ and CSLL in Lucro Real
The calculation SHALL compute IRPJ and CSLL in Lucro Real on the taxable profit derived from the visitor's revenue, deductible expenses and profit margin, applying the IRPJ rate, the IRPJ additional on the part of the profit above the legal threshold for the period, and the CSLL rate in force on the simulated date, each with its source.

#### Scenario: Profitable company
- **AS A** the calculation
- **WHEN** a Lucro Real company has a positive taxable profit above the additional threshold
- **THEN** it applies the IRPJ rate to the whole profit, the additional to the excess and the CSLL rate, showing each step

#### Scenario: Loss in the period
- **AS A** the calculation
- **WHEN** the taxable profit is zero or negative
- **THEN** IRPJ and CSLL are zero and the result notes that loss carry-forward is not simulated
