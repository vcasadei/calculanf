# Spec Delta

## Purpose

Defines the result sharing capabilities of CalculaNF: print/PDF layout, copy as text, WhatsApp sharing, e-mail sharing, device saving, and share links with URL-encoded values.

## ADDED Requirements

### Requirement: Print/PDF layout
Every result page SHALL have a "Print" button that triggers a print-friendly layout optimized for A4 paper. The print layout SHALL include the result, the step-by-step calculation, the legal basis, and the CalculaNF branding.

#### Scenario: User prints a result
- **AS A** user viewing a result
- **WHEN** I click the "Print" button
- **THEN** the browser opens a print dialog with a clean A4-optimized layout
- **AND** the print layout includes the result, calculation steps, legal basis, and the brand name

### Requirement: Copy as text
Every result page SHALL have a "Copy" button that copies the result summary (including the brand name and a link to the site) to the clipboard as plain text.

#### Scenario: User copies a result
- **AS A** user viewing a result
- **WHEN** I click the "Copy" button
- **THEN** the clipboard contains a plain-text summary of the result
- **AND** the summary includes "CalculaNF — calculanf.com.br" and a note that it is educational content

### Requirement: WhatsApp sharing
Every result page SHALL have a "Share on WhatsApp" button that opens WhatsApp with a pre-filled message containing the result summary and a link to the site.

#### Scenario: User shares on WhatsApp
- **AS A** user viewing a result
- **WHEN** I click "Share on WhatsApp"
- **THEN** WhatsApp opens with a message containing the result summary and the site URL
- **AND** the message includes the educational disclaimer

### Requirement: E-mail sharing
Every result page SHALL have a "Share by e-mail" button that opens the default e-mail client with a pre-filled message containing the result summary and a link to the site.

#### Scenario: User shares by e-mail
- **AS A** user viewing a result
- **WHEN** I click "Share by e-mail"
- **THEN** the default e-mail client opens with a pre-filled message
- **AND** the subject line includes "Cálculo CalculaNF"

### Requirement: Share links
Every result page SHALL generate a shareable URL containing all filled values as query parameters after the `#` hash. The URL SHALL include the CNPJ if provided, with an opt-out checkbox before sharing.

#### Scenario: User shares a result link
- **AS A** user viewing a result
- **WHEN** I click "Share link" and confirm to include my CNPJ
- **THEN** a URL is generated with all values encoded in the hash fragment
- **AND** when another user opens this URL, all fields are pre-filled

#### Scenario: User opts out of CNPJ in share link
- **AS A** user viewing a result
- **WHEN** I click "Share link" and uncheck "Include CNPJ"
- **THEN** the generated URL excludes the CNPJ parameter
- **AND** the recipient sees all fields pre-filled except CNPJ

### Requirement: Save on device
Every result page SHALL have a "Save" button that downloads the result as a plain-text file named `calculanf-<date>.txt`.

#### Scenario: User saves a result
- **AS A** user viewing a result
- **WHEN** I click "Save"
- **THEN** a file `calculanf-2026-12-21.txt` downloads to my device
- **AND** the file contains the result summary, calculation steps, and legal basis
