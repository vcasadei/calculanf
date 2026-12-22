# Spec Delta

## Purpose

Shows a visitor, in plain language, how their consumption taxes change from today's system to the new one, both as a today-versus-2033 conclusion and year by year through the transition.

## ADDED Requirements

### Requirement: Comparison inputs
The comparison SHALL ask, in form or assistant mode, for: what the visitor sells (goods, services or both), the amount (one sale or monthly revenue), state and municipality, current regime, the profile or activity, who the customers are (mostly companies, mixed or mostly consumers) and, when they are companies, the customers' usual regime (Simples Nacional, Lucro Presumido, Lucro Real or "Não sei"); the activity MUST let the visitor choose a reduced-rate category from the official tables when one applies.

#### Scenario: Health service with reduction
- **AS A** visitor offering a health service eligible for a rate reduction
- **WHEN** they choose that activity
- **THEN** the comparison applies the reduction from the official tables and says so

### Requirement: Today vs 2033 conclusion
The result SHALL start with one plain sentence and two amounts: what the visitor pays today and what they would pay in 2033 for the same situation, and the difference in reais and percent.

#### Scenario: Taxes go up
- **AS A** visitor whose taxes rise in the new system
- **WHEN** the result appears
- **THEN** it says, for example, "Em 2033 você pagaria R$ 320,00 a mais por mês (+12%)" followed by the two amounts

### Requirement: Two readings of the same amount
Because today's consumption taxes are inside the price and CBS and IBS are charged on top of it, the result SHALL show two readings, the first as the main one: **same final price** (the amount is what the customer pays in both systems, and the result shows how much is left for the business) and **same net amount** (the amount is what the business keeps, and the result shows the price the customer would pay).

#### Scenario: Same final price
- **AS A** visitor who sells R$ 10.000,00 a month
- **WHEN** the result appears
- **THEN** the main reading shows the tax and the amount left for the business today and in 2033, with the customer paying R$ 10.000,00 in both
- **AND** the second reading shows the price that would leave the business with today's net amount in 2033

### Requirement: Year-by-year view
The result SHALL show the total consumption tax for every year from 2026 to 2033 as a chart and as an accessible table with each tax per year, and the chart MUST be understandable without color alone.

#### Scenario: Reading the transition
- **AS A** visitor
- **WHEN** they look at the chart
- **THEN** they see one value per year from 2026 to 2033, split by tax, and the table below lists the same numbers

#### Scenario: Screen reader
- **AS A** visitor using a screen reader
- **WHEN** they reach the chart
- **THEN** the screen reader reads a summary and offers the table

### Requirement: Credits for business customers
When the visitor's customers are companies, the result SHALL explain how much tax the customer can recover as credit and show the effective cost to the customer, today and in 2033. Today's credit depends on the customer's regime (PIS and COFINS only in Lucro Real; ICMS only on goods for resale or industrialization); "Não sei" assumes Lucro Presumido, the most common case, marked as an assumption. The CBS and IBS credit is the same for Lucro Presumido and Lucro Real customers; a customer in the Simples Nacional paying CBS/IBS inside the DAS takes no credit.

#### Scenario: B2B services
- **AS A** visitor who sells services mostly to companies
- **WHEN** the result appears
- **THEN** it shows the credit the customer can take in 2033 and the customer's net cost compared with today

### Requirement: Recalculate on any change
Changing any input or assumption MUST update the conclusion, chart and table without reloading the page and without losing other inputs.

#### Scenario: Editing an estimated rate
- **AS A** visitor
- **WHEN** they edit the estimated 2033 IBS rate
- **THEN** the 2033 amounts, the chart and the table update immediately and the rate is flagged as their assumption
