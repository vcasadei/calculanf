# Spec Delta

## Purpose

Continha, the site's mascot, floats on every page, knows what the visitor filled in on that page and answers with reviewed texts that use those values, from a base of hundreds of questions drawn from official sources.

## ADDED Requirements

### Requirement: Continha on every page
Every page SHALL show Continha in a bottom corner, closed, without covering the page's own controls; she MUST NOT open by herself, MAY show one short hint bubble per visit that closes by itself, and on phones SHALL start minimized. The `/assistente` page SHALL keep the full-screen conversation.

#### Scenario: Visitor opens any page
- **AS A** visitor
- **WHEN** a page finishes loading
- **THEN** Continha appears closed in the corner and nothing opens without a tap

#### Scenario: Visitor on a phone
- **AS A** visitor on a phone
- **WHEN** a page loads
- **THEN** Continha is minimized to the top of the calculator peeking at the screen's edge, and a tap opens the panel as a bottom sheet

### Requirement: States and animations
Continha SHALL have six states (ready, typing, printing, thinking, found, don't know) with three animations each; on entering a state she SHALL play one of its three, drawn at random and different from the last one played. With "reduce motion" on, she MUST NOT animate and SHALL show each state's still pose.

#### Scenario: Answer found in the reviewed base
- **AS A** visitor who asks a question with a matching entry
- **WHEN** the answer is shown
- **THEN** Continha plays one "found" animation and the answer comes out as a printed note with its source

#### Scenario: Reduce motion
- **AS A** visitor whose system asks to reduce motion
- **WHEN** Continha changes state
- **THEN** the pose changes without any movement

### Requirement: Uses what the visitor filled in
On a calculator page, Continha SHALL read the answers and the result currently shown, kept in memory by that page, and SHALL offer suggestions about them; an answer that uses the visitor's values MUST be a reviewed text followed by those values quoted exactly as the page shows them. These values MUST NOT be sent anywhere or stored.

#### Scenario: Small business result on screen
- **AS A** visitor who filled in the small business simulator and sees its result
- **WHEN** they open Continha
- **THEN** she offers a suggestion about that result (for example why the cheapest option won) and the answer quotes their revenue and regime as shown on the page

#### Scenario: Page without a calculator
- **AS A** visitor on a guide or glossary page
- **WHEN** they open Continha
- **THEN** she offers questions about that page's subject and no suggestion mentions typed values

### Requirement: A large base, only from reviewed sources
The base SHALL hold entries drawn from official or reputable sources (Ministério da Fazenda, Receita Federal, Sebrae) and from the site's own texts, each with several phrasings, the exact excerpt that supports it, its link and the source's date; an entry MUST be shown only after the owner marks it reviewed, and an answer MUST NOT add numbers or dates absent from its excerpt.

#### Scenario: Entry not yet reviewed
- **AS A** visitor
- **WHEN** their question matches only an entry the owner has not reviewed
- **THEN** Continha does not show it and answers as for a question with no entry

#### Scenario: Old source
- **AS A** visitor
- **WHEN** an answer comes from a source published before the complementary law
- **THEN** the answer shows the source's date next to its link

### Requirement: Never invents, always cites
Continha MUST NOT show any text that is not a reviewed entry, a value quoted from the page or her fixed phrases, and every answer MUST show its reference: the link to its source and, for a source outside the site, the exact excerpt in quotes with its dates. When nothing reviewed matches, she MUST say she does not know and show where to look.

#### Scenario: Answer from an outside source
- **AS A** visitor
- **WHEN** the answer comes from a Receita, Fazenda or Sebrae text
- **THEN** it shows the link, the source's words in quotes, and when the source was published and read

#### Scenario: Nothing reviewed matches
- **AS A** visitor who asks something outside the base
- **WHEN** Continha answers
- **THEN** she says she did not find a reviewed answer and links the glossary, the guides and the error report, without any other text

### Requirement: Report a wrong or missing answer
Every answer from the base SHALL offer "Resposta errada? Avise a gente", and every "not found" answer SHALL offer "Pedir esta resposta". Both MUST open the site's error report already filled in with the question, the entry used (if any) and the base version, so the visitor can complete it. Nothing MUST be sent until the visitor sends the form.

#### Scenario: Visitor thinks an answer is wrong
- **AS A** visitor
- **WHEN** they choose "Resposta errada? Avise a gente" under an answer
- **THEN** the report form opens with the question, the entry id and the base version in "O que deu errado?", ready to complete, and no request has been made

#### Scenario: Continha did not know
- **AS A** visitor whose question had no reviewed answer
- **WHEN** they choose "Pedir esta resposta"
- **THEN** the report form opens with their question filled in, ready to complete

### Requirement: Error report in the menu
The "Encontrou um problema?" entry SHALL be an item of the site menu on every page, opening the same report form, so the corner belongs to Continha.

#### Scenario: Visitor wants to report an error
- **AS A** visitor
- **WHEN** they choose "Encontrou um problema?" in the menu
- **THEN** the report form opens with the page address filled in, as before
