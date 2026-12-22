# Spec Delta

## Purpose

Shows companies outside the Simples Nacional whether Lucro Presumido or Lucro Real costs them less, counting the CBS/IBS credits on purchases that the reform introduces, today and through the transition.

## ADDED Requirements

### Requirement: Inputs in plain language
The simulator SHALL ask for revenue, sales split by customer type (companies or consumers) and by rate category, purchases and expenses split by supplier type (regular regime, Simples with IBS/CBS inside the DAS, Simples with IBS/CBS outside, without credit), payroll and pró-labore, profit, and optionally the tax loss to carry forward, each with help and the "Não sei" path.

#### Scenario: Visitor does not know the supplier split
- **AS A** visitor who does not know their suppliers' regimes
- **WHEN** they choose "Não sei"
- **THEN** the simulator offers typical splits for their profile, marked as assumptions

#### Scenario: Visitor does not know the profit
- **AS A** visitor who does not know their company's profit
- **WHEN** they choose "Não sei" on the profit question
- **THEN** the result shows the profit margin at which Lucro Presumido and Lucro Real cost the same, and which regime is cheaper above and below it

### Requirement: Compare Lucro Presumido and Lucro Real
The simulator SHALL calculate, for a chosen year, the total tax of Lucro Presumido and of Lucro Real — consumption taxes in force that year net of credits (CBS and IBS give the same credits in both regimes; until 2026 PIS and COFINS give credits only in Lucro Real), IRPJ, CSLL and INSS — and rank them, starting the result with the cheaper option and the monthly and yearly difference.

#### Scenario: Industry with many purchases
- **AS A** manufacturer whose purchases are 60% of revenue, mostly from regular-regime suppliers
- **WHEN** they run the simulator for 2033
- **THEN** the result shows CBS/IBS net of credits on those purchases, equal in both regimes, and states which regime is cheaper and by how much, explaining that the difference comes from IRPJ and CSLL

#### Scenario: Revenue above the Lucro Presumido limit
- **AS A** company with revenue above the Lucro Presumido limit
- **WHEN** the result appears
- **THEN** Lucro Presumido is shown as not available with the reason, and only Lucro Real is calculated

### Requirement: Credits by supplier type
The CBS/IBS credit on purchases MUST be calculated according to the supplier type: the full tax charged for regular-regime suppliers and Simples suppliers paying IBS/CBS outside the DAS, only the IBS/CBS share of the DAS for Simples suppliers paying inside, and no credit for purchases without credit; the result MUST show the credit by supplier type.

#### Scenario: Purchases from Simples suppliers
- **AS A** company buying mostly from Simples suppliers that pay IBS/CBS inside the DAS
- **WHEN** the result appears
- **THEN** the credit shown for those purchases is limited to the IBS/CBS share of the DAS, with an explanation

### Requirement: Transition and transparency
The result SHALL show the comparison for each year from 2026 to 2033 and the transparency information (sources, steps, legal basis) required of every result.

#### Scenario: Transition view
- **AS A** visitor
- **WHEN** they open the year-by-year view
- **THEN** they see both regimes' totals per year and the years in which the cheaper regime changes
