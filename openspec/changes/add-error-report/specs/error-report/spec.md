# Spec Delta

## Purpose

Lets any visitor report a problem from any page, turning each report into a public GitHub issue that the owner can follow, without collecting personal data.

## ADDED Requirements

### Requirement: Report button on every page
Every page SHALL show a crumpled paper ball fixed in the bottom-right corner, with the accessible name "Relatar um erro". Activating it SHALL uncrumple it into a sheet with the report form; on viewports up to 640 px the ball SHALL be smaller and the sheet SHALL open from the bottom of the screen. With "reduce motion" the sheet SHALL appear without the uncrumpling animation. The ball SHALL NOT cover the share buttons or the print output.

#### Scenario: Visitor opens the report on the desktop
- **AS A** visitor on any page
- **WHEN** I click the paper ball
- **THEN** it uncrumples into a sheet with the form, the focus moves to the first field, and Esc or "Fechar" crumples it back and returns the focus to the ball

#### Scenario: Visitor on a phone
- **AS A** visitor on a 375 px wide screen
- **WHEN** I tap the smaller ball
- **THEN** the sheet opens from the bottom, covering at most 90% of the screen height, and the page behind does not scroll

#### Scenario: Printing
- **AS A** visitor printing a result
- **WHEN** I print
- **THEN** neither the ball nor the sheet appear

### Requirement: Report form without personal data
The form SHALL ask "O que deu errado?" (required, up to 2,000 characters) and "O que você esperava?" (optional, up to 1,000 characters). It MUST NOT ask for name or e-mail. It SHALL show, above the send button, that the report becomes a public issue on GitHub and that personal data (name, CPF, CNPJ, e-mail, phone) must not be typed. Before sending, the site SHALL replace with "[removido]" any text matching a CPF, a CNPJ, an e-mail address or a Brazilian phone number, and show the visitor that it did so.

#### Scenario: Visitor sends a report
- **AS A** visitor
- **WHEN** I describe the problem, pass Turnstile and click "Enviar"
- **THEN** I see "Obrigado! Seu relato virou a issue #N" with a link to it

#### Scenario: Visitor types an e-mail in the description
- **AS A** visitor
- **WHEN** my description contains "fulana@exemplo.com"
- **THEN** the sent text contains "[removido]" instead, and the form told me so before sending

#### Scenario: Empty description
- **AS A** visitor
- **WHEN** I click "Enviar" without describing the problem
- **THEN** the form says "Conte o que deu errado." and sends nothing

### Requirement: What a report sends
A report SHALL send the description, the expectation, the page path without the URL fragment or query string, the theme (light or dark), the viewport width rounded to 100 px, the site build version and the date. It MUST NOT send the user agent, the IP address, cookies or the URL fragment, unless the visitor ticks "Incluir minhas respostas para reproduzir o erro", which adds the fragment.

#### Scenario: Report from a simulation
- **AS A** visitor on `/simulador-pme#perfil=tech&receita=20.000%2C00`
- **WHEN** I send a report without ticking the box
- **THEN** the issue shows the page `/simulador-pme` and no answers

#### Scenario: Visitor shares the answers
- **AS A** visitor on the same page
- **WHEN** I tick "Incluir minhas respostas para reproduzir o erro" and send
- **THEN** the issue includes a link to `/simulador-pme#perfil=tech&receita=20.000%2C00`

### Requirement: Issue created by the Worker
The forms Worker SHALL accept the `erro` action, verify Turnstile for that action, apply the hourly limit, and create an issue in `vcasadei/calculanf` with the label "relato do site", a title "Relato: <first 60 characters of the description>" and a body with the fields above, the GitHub API being called with the secret `GITHUB_ISSUES_TOKEN`. The Worker MUST repeat the personal-data removal on the server and MUST escape Markdown mentions and links so a report cannot notify users or embed images.

#### Scenario: GitHub is unavailable
- **AS A** visitor
- **WHEN** the GitHub API answers with an error or does not answer in 10 seconds
- **THEN** I see "Não conseguimos registrar agora. Tente de novo mais tarde." and my text stays in the form

#### Scenario: Too many reports
- **AS A** visitor who sent the hourly maximum
- **WHEN** I send another report
- **THEN** the Worker answers 429 and I see "Muitos relatos em pouco tempo. Tente de novo daqui a uma hora."

#### Scenario: Mention in the text
- **AS A** visitor
- **WHEN** my description contains "@alguem" or "![x](https://exemplo.com/a.png)"
- **THEN** the issue shows the text literally, with no notification and no image
