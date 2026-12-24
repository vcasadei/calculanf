# Spec Delta

## Purpose

Defines the guided-assistant input mode, profile selection, field help, and "Não sei" path for all simulators in CalculaNF.

## ADDED Requirements

### Requirement: Profile selection
Before starting the small business or the company simulator, the user SHALL select a profile (the comparison and the item calculator do not ask for one) from the following options: tech PJ, MEI, doctors and health professionals, other regulated professionals, retail, general services, or general. Each profile SHALL pre-fill known defaults and hide irrelevant questions.

#### Scenario: MEI user starts the small-business simulator
- **AS A** MEI (microempreendedor individual)
- **WHEN** I select the MEI profile
- **THEN** the simulator pre-fills my CNPJ type, revenue bracket, and activity code
- **AND** questions about employee count and state of operation are hidden

#### Scenario: General user starts the small-business simulator
- **AS A** general user without a specific profile
- **WHEN** I select the general profile
- **THEN** the simulator asks all questions without pre-filling

### Requirement: Form and guided-assistant modes
The small business and company simulators and the comparison SHALL offer two input modes (the item calculator, made for accountants, offers the form only): **form** (all fields visible at once) and **guided assistant** (one question at a time). Both modes SHALL share the same answer store and produce identical results.

#### Scenario: User switches input modes mid-calculation
- **AS A** user filling the form mode
- **WHEN** I switch to guided-assistant mode
- **THEN** the assistant shows the next unanswered question
- **AND** all previously entered values are preserved

#### Scenario: User tries to skip a required question
- **AS A** user in guided-assistant mode
- **WHEN** the question on screen is required and empty, or has an invalid answer
- **THEN** "Próxima" is disabled and a line says to answer it (or to use "Não sei" when the question has it)
- **AND** every question is marked "obrigatória" or "opcional", in both modes
- **AND** the missing required questions are listed by name, each one leading to its question

#### Scenario: User completes guided-assistant mode
- **AS A** user in guided-assistant mode
- **WHEN** I answer the last question
- **THEN** the result page is displayed with the same output as form mode

### Requirement: Field help
Every input field SHALL have a help icon (ⓘ) that, when clicked or focused, displays a tooltip or inline explanation of what the field asks for and why it is needed. Help text SHALL be written in plain Portuguese for lay users.

#### Scenario: User hovers over a help icon
- **AS A** user filling a form
- **WHEN** I hover over or focus the help icon next to a field
- **THEN** I see a tooltip explaining the field in plain language

### Requirement: "Não sei" path
Every question SHALL have a "Não sei" (I don't know) button. Selecting "Não sei" SHALL first offer easier questions that lead to the answer, or show where to find it (cartão CNPJ, Portal do Simples Nacional, the accountant); only when the visitor still cannot answer SHALL a default be used, and the result SHALL include a note about every assumption made.

#### Scenario: User clicks "Não sei" on revenue question
- **AS A** user who does not know their annual revenue
- **WHEN** I click "Não sei" on the revenue question
- **THEN** the simulator asks easier questions (for example whether they pay a fixed monthly DAS of about R$ 80)
- **AND** if the answer is deduced, the result page shows a note saying it is an assumption

### Requirement: Glossary
The site SHALL include a glossary page accessible from the navigation bar. Every term in help text that appears in the glossary SHALL be a link to the glossary entry. The glossary SHALL be searchable.

#### Scenario: User searches the glossary
- **AS A** user
- **WHEN** I type "IBS" in the glossary search box
- **THEN** I see the glossary entry for IBS with a plain-language definition
- **AND** the link in the help text navigates to the same entry
