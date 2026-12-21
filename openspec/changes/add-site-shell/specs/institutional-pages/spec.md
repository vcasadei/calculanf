# Spec Delta

## Purpose

Defines the institutional pages of CalculaNF: Sobre, Termos de Uso, Privacidade, Cookies, Licenças, and Contato.

## ADDED Requirements

### Requirement: Institutional pages
The site SHALL include the following institutional pages, accessible from the footer navigation:
- **Sobre**: Description of the project, its mission, and its limitations.
- **Termos de Uso**: Terms of use stating the educational nature of the content.
- **Privacidade**: Privacy policy confirming no personal data is collected from simulations.
- **Cookies**: Cookie policy describing any cookies used (theme preference, analytics).
- **Licenças**: License information for the software and fonts used.
- **Contato**: Contact information and a form (see contact-forms spec).

#### Scenario: User reads the privacy policy
- **AS A** user
- **WHEN** I open the "Privacidade" page
- **THEN** I see a clear statement that simulation values never leave my browser
- **AND** I see what data (if any) is collected and how long it is retained

#### Scenario: User reads the licenses page
- **AS A** user
- **WHEN** I open the "Licenças" page
- **THEN** I see the licenses for all third-party dependencies (software and fonts)
- **AND** each license includes a link to the full text

### Requirement: Footer navigation
Every page SHALL include a footer with links to all institutional pages and the brand wordmark. The footer SHALL be visible on all screen sizes.

#### Scenario: User scrolls to the footer
- **AS A** user on any page
- **WHEN** I scroll to the bottom
- **THEN** I see a footer with links to Sobre, Termos de Uso, Privacidade, Cookies, Licenças, and Contato
- **AND** the CalculaNF wordmark is displayed
