# Spec Delta

## Purpose

Lets visitors reach the owner through three forms — general contact, feature request and partnerships — protected against bots and delivered by e-mail without any third party storing the messages.

## ADDED Requirements

### Requirement: Three forms
The site SHALL provide a general contact form, a feature-request form and a partnership form. Each MUST ask only for name, e-mail and message, plus fields specific to its purpose (feature request: which screen it concerns; partnership: company and partnership type), and MUST state, next to the submit button, what the data is used for and how long it is kept.

#### Scenario: Feature request
- **AS A** visitor
- **WHEN** they fill the feature-request form and submit it
- **THEN** they see a confirmation and the owner receives an e-mail identifying it as a feature request

### Requirement: Mandatory anti-bot verification
Every form submission MUST carry an anti-bot verification token, and the form endpoint MUST verify that token with the verification provider before doing anything else, rejecting submissions with a missing, invalid, expired or already-used token.

#### Scenario: Missing token
- **AS A** a bot posting directly to the endpoint
- **WHEN** it submits without a token
- **THEN** the endpoint rejects the submission and sends no e-mail

#### Scenario: Reused token
- **AS A** a client resubmitting a token that was already verified
- **WHEN** the endpoint receives it
- **THEN** the endpoint rejects the submission and sends no e-mail

### Requirement: Endpoint abuse limits
The form endpoint MUST accept only submissions from the site's own origin, MUST reject bodies above a size limit and fields above their length limits, and MUST limit the number of submissions per client in a time window.

#### Scenario: Oversized message
- **AS A** client
- **WHEN** it submits a message longer than the allowed length
- **THEN** the endpoint rejects it with an error the form shows as "Mensagem muito longa"

#### Scenario: Too many submissions
- **AS A** client that exceeded the submission limit
- **WHEN** it submits again within the window
- **THEN** the endpoint rejects it and the form asks the visitor to try again later

### Requirement: Delivery to the owner's mailbox only
A verified submission SHALL be delivered as an e-mail to the owner's verified address, with the visitor's e-mail as reply-to, and MUST NOT be stored, logged with its content, or sent anywhere else.

#### Scenario: Reply to visitor
- **AS A** owner reading a contact e-mail
- **WHEN** they choose reply
- **THEN** the reply goes to the visitor's e-mail address

#### Scenario: Logs without personal data
- **AS A** owner checking the endpoint logs
- **WHEN** they read them
- **THEN** they see outcomes and error types but no names, e-mails or message text

### Requirement: Clear failure without losing the message
When the endpoint, the verification provider or e-mail delivery fails, the form MUST show a clear error, keep everything the visitor typed, and offer the owner's public contact e-mail as an alternative.

#### Scenario: Endpoint down
- **AS A** visitor
- **WHEN** they submit and the endpoint is unavailable
- **THEN** the form shows that sending failed, keeps the text, and shows the alternative contact e-mail

### Requirement: Accessible verification
The anti-bot verification MUST NOT require a visual puzzle for most visitors and MUST be usable with keyboard and screen reader.

#### Scenario: Screen reader user submits
- **AS A** visitor using a screen reader
- **WHEN** they fill and submit a form
- **THEN** they complete the verification and receive the confirmation without needing to see the screen
