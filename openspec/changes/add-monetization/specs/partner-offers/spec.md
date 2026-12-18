# Spec Delta

## Purpose

Shows visitors useful partner offers related to their result, such as accounting firms or invoice tools, clearly labeled and without ever influencing the calculation or the recommendation.

## ADDED Requirements

### Requirement: Contextual offers after the result
The site SHALL show partner offers only after a result and below it, chosen by the result's category (for example, an accounting-firm offer when the result recommends changing regime), and MUST show at most a fixed number of offers per result (proposed: two).

#### Scenario: Regime change recommended
- **AS A** visitor whose result recommends moving from MEI to Simples Nacional
- **WHEN** they scroll below the result
- **THEN** they see at most two offers related to opening or managing a Simples company

### Requirement: Clearly labeled
Every offer MUST be labeled "Parceiro" and say that CalculaNF may receive a commission, and the about page MUST explain how partnerships work.

#### Scenario: Visitor sees an offer
- **AS A** visitor
- **WHEN** an offer is shown
- **THEN** it carries the "Parceiro" label and the commission notice

### Requirement: Never influences the calculation
Partner offers MUST NOT change any number, ranking or recommendation; the calculation MUST be identical with offers enabled or disabled.

#### Scenario: Offers disabled
- **AS A** test
- **WHEN** the same inputs are calculated with offers enabled and disabled
- **THEN** both results are identical

### Requirement: No data passed to partners
Links to partners MUST carry only the affiliate identifier required by the program and the offer's category, never simulation values, CNPJ or other inputs.

#### Scenario: Link inspected
- **AS A** privacy test
- **WHEN** it inspects a partner link after a result
- **THEN** the link contains no typed value or CNPJ
