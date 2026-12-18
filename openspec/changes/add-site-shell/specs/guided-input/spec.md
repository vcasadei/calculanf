# Spec Delta

## Purpose

Lets lay visitors give a simulator the right answers, either by filling a form or by following a guided assistant, with profiles, help on every field, a "Não sei" path and a glossary.

## ADDED Requirements

### Requirement: Form and assistant modes
Every simulator SHALL offer a form mode, which shows all questions at once, and an assistant mode, which asks one question per step in plain language. On screens wide enough, the form mode MUST fit on a single sheet without splitting it into pages, and the assistant MUST group closely related questions on one step so that it asks as few steps as possible. Both modes MUST produce the same answers for the same choices, and switching modes MUST keep every answer already given.

#### Scenario: Switch from assistant to form
- **AS A** visitor in assistant mode at step 4
- **WHEN** they switch to form mode
- **THEN** the form shows the answers from steps 1 to 4 already filled

#### Scenario: Form on one sheet
- **AS A** visitor on a 1440 px wide screen
- **WHEN** they open a simulator in form mode
- **THEN** every question is on one sheet, with the result preview beside it

#### Scenario: Same result in both modes
- **AS A** visitor
- **WHEN** they give the same answers in form mode and in assistant mode
- **THEN** both modes show the same result

#### Scenario: Leaving the assistant midway
- **AS A** visitor who closes the tab in the middle of the assistant
- **WHEN** they open the same simulator again on the same device
- **THEN** they are offered to continue from where they stopped or to start over

### Requirement: Profiles
The site SHALL let the visitor choose a profile — tech PJ, MEI, doctors and health professionals, other regulated professionals, retail, general services — and choosing a profile MUST pre-select that profile's usual answers and show only the questions that apply to it. Every pre-selected answer MUST stay editable.

#### Scenario: Tech PJ profile
- **AS A** software developer with a PJ
- **WHEN** they choose the "PJ de tecnologia" profile
- **THEN** the simulator shows the questions relevant to tech services (such as payroll for the fator R) and pre-selects services sold mostly to companies

#### Scenario: Changing a pre-selected answer
- **AS A** visitor with a profile chosen
- **WHEN** they change a pre-selected answer
- **THEN** the change is kept and the result uses it

### Requirement: Help on every field
Every question SHALL have help that explains it in plain Portuguese with an everyday example, reachable by touch, mouse and keyboard, and linking to the glossary for each technical term it uses. The help MUST open next to its question without covering the field, and only one help MUST be open at a time.

#### Scenario: Opening help
- **AS A** visitor who does not understand "fator R"
- **WHEN** they open the help of that question
- **THEN** they see a short explanation with an example and a link to the glossary entry

### Requirement: "Não sei" path
Every question SHALL offer a "Não sei" option that either asks simpler questions that lead to the answer or explains where to find it. On a phone, the "Não sei" choices MUST open in a panel from the bottom of the screen; on larger screens, next to the question. When an answer is inferred this way, the result MUST state that it relied on an inferred answer and which one.

#### Scenario: Inferring MEI
- **AS A** visitor who does not know their company type
- **WHEN** they choose "Não sei" and answer that they pay a fixed monthly DAS of about R$ 80
- **THEN** the simulator suggests MEI and asks them to confirm

#### Scenario: Inferred answer flagged in the result
- **AS A** visitor who confirmed an inferred answer
- **WHEN** they see the result
- **THEN** the result says which answer was inferred and invites them to check it

#### Scenario: No inference possible
- **AS A** visitor who answers "Não sei" to the simpler questions too
- **WHEN** no answer can be inferred
- **THEN** the simulator explains where to find the information and lets them continue with the most common answer clearly marked as an assumption

### Requirement: Input validation in plain language
The simulators MUST validate answers as the visitor fills them and show errors in plain Portuguese next to the field, without discarding other answers.

#### Scenario: Invalid revenue
- **AS A** visitor
- **WHEN** they type a negative or non-numeric revenue
- **THEN** the field shows "Digite um valor em reais, por exemplo 8.500,00" and the other answers stay

### Requirement: Glossary
The site SHALL have a glossary page with plain-language entries for every technical term used on the site (at least CNPJ, CNAE, MEI, Simples Nacional, anexo, fator R, pró-labore, CBS, IBS, IS, crédito, alíquota, base de cálculo), each with its own anchor so help texts can link to it.

#### Scenario: Link from help to glossary
- **AS A** visitor reading a help text
- **WHEN** they follow the link on "CNAE"
- **THEN** the glossary opens at the CNAE entry
