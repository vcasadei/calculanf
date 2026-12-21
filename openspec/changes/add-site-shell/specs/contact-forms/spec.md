# Spec Delta

## Purpose

Defines the contact, feature-request, and partnership forms handled by a Cloudflare Worker with Turnstile anti-bot verification.

## ADDED Requirements

### Requirement: Contact form
The "Contato" page SHALL include a form with fields for name, e-mail, and message. The form SHALL submit to a Cloudflare Worker endpoint that verifies a Turnstile token and forwards the message to the owner's e-mail via Cloudflare Email Routing.

#### Scenario: User submits the contact form
- **AS A** user
- **WHEN** I fill in my name, e-mail, and message, pass the Turnstile challenge, and click "Enviar"
- **THEN** I see a success message confirming delivery
- **AND** the owner receives the message via e-mail

#### Scenario: User submits the form without passing Turnstile
- **AS A** automated bot
- **WHEN** I submit the form without a valid Turnstile token
- **THEN** the Cloudflare Worker returns a 400 error with an error message

### Requirement: Feature-request form
The site SHALL include a feature-request form (accessible from the navigation or footer) with fields for name, e-mail, and description of the requested feature. The form SHALL use the same Cloudflare Worker and Turnstile verification as the contact form.

#### Scenario: User submits a feature request
- **AS A** user
- **WHEN** I fill in my name, e-mail, describe a feature, pass Turnstile, and submit
- **THEN** I see a success message
- **AND** the owner receives the feature request via e-mail

### Requirement: Partnership form
The site SHALL include a partnership form (accessible from the "Contato" page) with fields for name, organization, e-mail, and message. The form SHALL use the same Cloudflare Worker and Turnstile verification.

#### Scenario: User submits a partnership request
- **AS A** representative of an organization
- **WHEN** I fill in my name, organization, e-mail, message, pass Turnstile, and submit
- **THEN** I see a success message
- **AND** the owner receives the partnership request via e-mail

### Requirement: Form data retention
Messages received through the forms SHALL be kept in the owner's mailbox for 12 months, then deleted. The privacy policy SHALL state this retention period.

#### Scenario: User checks retention policy
- **AS A** user
- **WHEN** I read the privacy policy
- **THEN** I see that form messages are retained for 12 months and then deleted

### Requirement: Rate limiting
The Cloudflare Worker SHALL enforce rate limiting of 10 submissions per e-mail address per hour to prevent abuse.

#### Scenario: User exceeds rate limit
- **AS A** user who has already submitted 10 forms in the last hour
- **WHEN** I try to submit another form
- **THEN** I see an error message: "Limite de envios atingido. Tente novamente mais tarde."
