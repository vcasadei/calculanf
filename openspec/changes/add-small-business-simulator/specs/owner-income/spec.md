# Spec Delta

## Purpose

Counts what the owner pays as a person (income tax and INSS on pró-labore, and the rules on distributed profits) and finds the split between pró-labore and profit that leaves the lowest total for the company and the owner together.

## ADDED Requirements

### Requirement: Income tax on pró-labore
The calculation SHALL compute the owner's monthly income tax withheld on pró-labore using the progressive table, the deduction of the owner's own INSS and the reduction for lower incomes set by Lei 15.270/2025, all as in force on the simulated date and each with its source.

#### Scenario: Pró-labore up to R$ 5.000,00 in 2026
- **AS A** the calculation
- **WHEN** the monthly pró-labore is R$ 5.000,00 in 2026
- **THEN** the income tax is zero and the result cites the exemption of Lei 15.270/2025

#### Scenario: Pró-labore in the top bracket
- **AS A** the calculation
- **WHEN** the monthly pró-labore is R$ 11.600,00
- **THEN** it deducts the owner's INSS, limited to the ceiling, applies the top bracket rate and its deduction, and shows each step

#### Scenario: Optional deductions
- **AS A** visitor with dependents
- **WHEN** they enter the number of dependents
- **THEN** the calculation deducts the legal amount per dependent; without the answer it assumes none and says so

### Requirement: Distributed profits
The calculation SHALL treat profit paid to the owner after company taxes as distributed profit and MUST apply the rules in force on the simulated date: the exemption limit when the company keeps no full bookkeeping, the income tax withheld on monthly distributions above the legal threshold, and the yearly minimum income tax for high total incomes, each shown with its source.

#### Scenario: Distribution under the thresholds
- **AS A** owner receiving R$ 25.000,00 a month of profit and R$ 440.000,00 a year in total
- **WHEN** the calculation runs for 2027
- **THEN** no tax is due on the distribution and the result says which limits were checked

#### Scenario: Monthly distribution above the threshold
- **AS A** owner receiving more than R$ 50.000,00 of profit in one month from the same company
- **WHEN** the calculation runs for a year in which Lei 15.270/2025 applies
- **THEN** it shows the 10% withholding on that month and that it can be offset in the yearly return

#### Scenario: Company without full bookkeeping
- **AS A** visitor who says the company keeps only simplified bookkeeping
- **WHEN** the profit to distribute exceeds the exempt limit for that case
- **THEN** the result warns that the excess is not exempt without full bookkeeping and recommends asking the accountant

### Requirement: Best split between pró-labore and profit
For each option compared, the simulator SHALL find the monthly pró-labore that gives the lowest total of company taxes plus the owner's INSS and income tax, never below the minimum wage, considering the fator R when it applies, and MUST show that pró-labore, the profit left to distribute and the owner's net yearly income.

#### Scenario: Tech PJ that can reach Annex III
- **AS A** IT consultant in Simples with R$ 494.000,00 of yearly revenue and no employees
- **WHEN** the simulator searches the best split for 2027
- **THEN** it recommends the lowest pró-labore that keeps the fator R at 28% or more, about R$ 11.530,00 a month, because the Annex III saving is larger than the owner's extra income tax
- **AND** it shows the profit left to distribute and the owner's net income

#### Scenario: Lucro Presumido
- **AS A** owner comparing Lucro Presumido
- **WHEN** the simulator searches the best split
- **THEN** it recommends the minimum wage as pró-labore, since a higher pró-labore only adds INSS and income tax, and explains why

#### Scenario: Owner's own value
- **AS A** visitor who already pays a pró-labore
- **WHEN** they enter it
- **THEN** the result shows their current split next to the best one, with the yearly difference

### Requirement: Split comparison table
The result SHALL show a table of a few pró-labore levels (at least the minimum wage, the best value, the value that reaches the fator R when it applies, and the visitor's own value when given) with, for each, the annex or regime, the company taxes, the owner's INSS, the owner's income tax, the total and its share of revenue.

#### Scenario: Reading the table
- **AS A** visitor
- **WHEN** they open "Ver outras divisões"
- **THEN** they see the table with the best row highlighted and each total explained step by step

### Requirement: Margins and retirement notes
The result MUST say when the best pró-labore sits close to the fator R limit and suggest a small margin, and MUST mention that a higher pró-labore also raises the owner's INSS contribution base for retirement, without putting a value on that benefit.

#### Scenario: Close to the limit
- **AS A** visitor whose best pró-labore keeps the fator R between 28% and 29%
- **WHEN** the result appears
- **THEN** it warns that a lower month of payroll or a higher month of revenue can move the business to Annex V and suggests a margin

### Requirement: Split explained in the assistant
In assistant mode, the simulator SHALL have a step about how the owner gets paid that explains in plain language, with help on each question, what pró-labore and distributed profits are, how each is taxed, and, for activities subject to it, what the fator R is and why it changes the annex. The step MUST ask the current pró-labore, with "Não sei" assuming the minimum wage.

The result MUST explain in one or two sentences why the recommended split costs less.

#### Scenario: Visitor who never heard of pró-labore
- **AS A** tech PJ in assistant mode who does not know what pró-labore is
- **WHEN** they reach the step about how they get paid and open its help
- **THEN** they read that pró-labore is the owner's monthly pay, taxed by INSS and income tax, and that profit paid after the company's taxes is a separate amount with its own rules

#### Scenario: Why the split is cheaper
- **AS A** visitor whose best pró-labore reaches the fator R
- **WHEN** the result appears
- **THEN** it says, in words like "Com pró-labore de R$ 11.530,00 sua empresa paga pelo Anexo III, e a economia no DAS é maior que o imposto extra sobre o seu pró-labore", followed by the figures

#### Scenario: "Não sei" on current pró-labore
- **AS A** visitor who does not know their current pró-labore
- **WHEN** they choose "Não sei"
- **THEN** the simulation assumes the minimum wage, says so in the result, and still shows the best split
