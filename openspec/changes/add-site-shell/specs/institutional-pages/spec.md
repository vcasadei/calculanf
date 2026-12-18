# Spec Delta

## Purpose

Provides the institutional and legal pages that explain who runs CalculaNF, what visitors may expect, and exactly what is and is not collected.

## ADDED Requirements

### Requirement: Institutional pages available
The site SHALL have the pages Sobre, Termos de uso, Privacidade, Cookies, Licenças and Contato, each linked from the footer of every page.

#### Scenario: Footer links
- **AS A** visitor on any page
- **WHEN** they look at the footer
- **THEN** they find links to all six pages

### Requirement: Terms of use
The terms of use MUST state that the site is informative and educational, that results have no fiscal value and are not tax, legal or accounting advice, that the owner is not responsible for decisions taken based on the site, that visitors should confirm with an accountant, and MUST show the date of their last update.

#### Scenario: Reading the terms
- **AS A** visitor
- **WHEN** they open Termos de uso
- **THEN** they find the educational-use clause, the no-liability clause, the recommendation to consult an accountant and the last-update date

### Requirement: Privacy policy
The privacy policy MUST list, for each feature (simulations, CNPJ lookup, share links, forms, anonymous analytics and ads), what is collected and what is not, where it goes, why and for how long.

#### Scenario: Visitor checks what is collected
- **AS A** visitor
- **WHEN** they open Privacidade
- **THEN** they find, per feature, what is collected, where it goes and for how long

#### Scenario: Simulation values and share links
- **AS A** visitor reading the policy
- **WHEN** they look for what happens to the values they type
- **THEN** it says simulation values never leave the browser and share links carry them after `#`, which is not sent to servers

#### Scenario: CNPJ lookup
- **AS A** visitor reading the policy
- **WHEN** they look for the CNPJ lookup
- **THEN** it says the CNPJ is sent to BrasilAPI only when they click and is never stored by CalculaNF

#### Scenario: Forms
- **AS A** visitor reading the policy
- **WHEN** they look for the forms
- **THEN** it says name, e-mail and message go only to the owner's mailbox, for what purpose, and are deleted after 12 months

#### Scenario: Analytics and ads
- **AS A** visitor reading the policy
- **WHEN** they look for measurement and ads
- **THEN** it says what the anonymous analytics measure and what the ad network may collect after consent

### Requirement: Privacy rights and updates
The privacy policy MUST state the visitor's rights under LGPD, explain how to exercise them through the contact form, and show its last-update date.

#### Scenario: Visitor wants to exercise a right
- **AS A** visitor who wants to know what data the site holds about them
- **WHEN** they read the rights section
- **THEN** it lists their LGPD rights and links to the contact form to make the request
- **AND** the page shows the date it was last updated

### Requirement: Cookies page
The cookies page MUST list every cookie and browser storage item the site and its third parties use, with name, purpose, duration and whether it needs consent, and MUST offer a way to review or withdraw consent.

#### Scenario: Withdraw consent
- **AS A** visitor who accepted ad cookies
- **WHEN** they open the cookies page and withdraw consent
- **THEN** consent-dependent scripts stop loading on the next page view

### Requirement: Licenses page
The licenses page MUST show the license notice of the Receita Federal repository and of every bundled third-party library and font.

#### Scenario: Licenses listed
- **AS A** visitor
- **WHEN** they open Licenças
- **THEN** they see the MIT notice of the Receita repository and each library's notice

### Requirement: About page
The about page SHALL explain who runs CalculaNF, why it exists, where its data comes from, that it is independent and not affiliated with the Receita Federal or any government body, and how to get in touch.

#### Scenario: Independence stated
- **AS A** visitor who wonders whether the site is official
- **WHEN** they open Sobre
- **THEN** it states that CalculaNF is independent and not a government service
