# Spec Delta

## Purpose

Defines the calculation transparency requirements: data source, step-by-step calculation, legal basis, and educational disclaimer displayed with every result.

## ADDED Requirements

### Requirement: Data source
Every result page SHALL display the source of the calculation engine and the database version used (e.g., "Motor: CalculaNF v0.1.0, Banco: V0074").

#### Scenario: User views a result
- **AS A** user viewing a result
- **WHEN** the result page loads
- **THEN** I see a line showing the engine version and database version used

### Requirement: Step-by-step calculation
Every result page SHALL display the full step-by-step calculation showing how each tax amount was derived from the input values. Each step SHALL reference the applicable rate and base.

#### Scenario: User reviews calculation steps
- **AS A** user viewing a result
- **WHEN** I scroll to the "Como calculamos" section
- **THEN** I see each calculation step with the formula used (e.g., "CBS = base × 1,5%")
- **AND** the final total matches the sum of all steps

### Requirement: Legal basis
Every result page SHALL cite the legal basis for each tax calculated (constitutional articles, complementary laws, regulations). Citations SHALL be links to the official text when available.

#### Scenario: User checks legal basis
- **AS A** user viewing a result
- **WHEN** I expand the legal basis section
- **THEN** I see citations like "CF art. 153, § 4º; LC 116/2003 art. 3º"
- **AND** each citation links to the official text when a URL is available

### Requirement: Educational disclaimer
Every result page SHALL display a prominent educational disclaimer stating that the content is educational and not legal or tax advice. The disclaimer SHALL appear above the result and in every shared output (print, copy, WhatsApp, e-mail).

#### Scenario: User sees the educational disclaimer
- **AS A** user viewing a result
- **WHEN** the result page loads
- **THEN** I see a clearly marked disclaimer: "Conteúdo educativo. Não substitui orientação de profissional qualificado."
- **AND** the disclaimer appears in the print layout and in copied text

### Requirement: "Como calculamos" page
The site SHALL have a dedicated "Como calculamos" page that explains the calculation methodology, the data sources, the version of the database, and how to report issues.

#### Scenario: User reads the methodology page
- **AS A** user
- **WHEN** I navigate to "Como calculamos"
- **THEN** I see a detailed explanation of the calculation methodology
- **AND** I see links to report issues or request corrections
