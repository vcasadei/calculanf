# Spec Delta

## Purpose

Makes every result explain itself: where each number comes from, how it was calculated, which law supports it, and that the content is educational only, so no visitor has to take a number on faith.

## ADDED Requirements

### Requirement: Data source of every rate and rule
Every result SHALL show, for each rate and rule it used, its source classified as one of: official Receita table (with table version, upstream commit and date), official estimate (with publisher and date), law transcription (with the law and article), or visitor assumption (an answer the visitor gave or edited).

#### Scenario: Official table rate
- **AS A** visitor reading a result
- **WHEN** they open "De onde vêm os dados"
- **THEN** each rate shows its source, and official-table rates show the table version and date with a link to the official repository

#### Scenario: Edited estimate
- **AS A** visitor who edited the estimated 2030 IBS rate
- **WHEN** they open "De onde vêm os dados"
- **THEN** that rate is labeled as their own assumption, showing the original official estimate next to it

### Requirement: Step-by-step calculation
Every result SHALL offer a "Como foi calculado" view listing each step in plain Portuguese, with the formula, the values used and the partial result, ending at the numbers shown; for the new regime the steps MUST be consistent with the official memória de cálculo.

#### Scenario: Following the steps
- **AS A** visitor
- **WHEN** they open "Como foi calculado"
- **THEN** they can follow each step from their inputs to the final number, and the final step equals the displayed result

### Requirement: Legal basis
Every rule applied in a result SHALL link to its legal basis (law, article and, when available, the official fundamentation text from the Receita tables).

#### Scenario: Reduced rate explained
- **AS A** visitor whose service has a 60% rate reduction
- **WHEN** they open the legal basis of that reduction
- **THEN** they see the article of LC 214/2025 that grants it and a link to the law

### Requirement: Educational disclaimer
Every result, printout and shared summary MUST include the notice that CalculaNF is an educational simulation, has no fiscal value, is not tax advice, and that the visitor should confirm with an accountant before deciding; the notice MUST link to the terms of use.

#### Scenario: Disclaimer on screen and in shares
- **AS A** visitor
- **WHEN** they see, print, copy or send a result
- **THEN** the educational notice is present in each of them

### Requirement: Methodology page
The site SHALL have a "Como calculamos" page describing, in plain Portuguese, the data sources, how the official tables are updated, how parity with the official API is checked, which values are estimates or assumptions, and the known limitations, with a link to the open source code.

#### Scenario: Visitor checks methodology
- **AS A** skeptical visitor
- **WHEN** they open "Como calculamos"
- **THEN** they find the sources, update process, parity check, estimates and limitations, plus the current data version
