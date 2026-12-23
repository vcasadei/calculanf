# Spec Delta

## Purpose

A conversational entry to the site: it guides lay visitors to the right simulator and answers their questions only with reviewed texts of the site, each with its source.

## ADDED Requirements

### Requirement: Guided conversation into a simulator
The assistant SHALL find out, in a few plain-language questions, which tool fits the visitor (comparison of old and new taxes, small business simulator, company simulator, or a question), and SHALL open that tool in its one-question-at-a-time mode with the answers already given filled in.

#### Scenario: Visitor is a small business
- **AS A** visitor who says they have a small company and gives its profile and revenue
- **WHEN** the assistant recommends the small business simulator and they accept
- **THEN** the simulator opens in "Uma pergunta por vez" mode with the profile and the revenue filled in

#### Scenario: Visitor does not know an answer
- **AS A** visitor in the guided conversation
- **WHEN** they choose "Não sei"
- **THEN** the assistant asks nothing more about it and the simulator asks it later with its own "Não sei" path

### Requirement: Answers only from reviewed content
The assistant MUST answer a free-text question only with an entry of the reviewed base of questions and answers, each showing a link to the page it comes from; when no entry matches, it MUST say it does not know and offer the glossary, the guides and the error report.

#### Scenario: Question with a matching entry
- **AS A** visitor
- **WHEN** they ask "o que é fator R?"
- **THEN** the assistant shows the reviewed answer about fator R with the link to its source page

#### Scenario: Question without a matching entry
- **AS A** visitor
- **WHEN** they ask something no entry covers
- **THEN** the assistant says it does not know and offers the glossary, the guides and "Encontrou um erro?"

### Requirement: Nothing leaves the browser
The conversation MUST stay in the browser: no request carries what the visitor typed, and nothing is stored after the page closes.

#### Scenario: Visitor types a question
- **AS A** visitor
- **WHEN** they send a message
- **THEN** no network request is made with its text
