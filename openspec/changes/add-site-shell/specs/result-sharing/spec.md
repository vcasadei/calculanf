# Spec Delta

## Purpose

Lets visitors keep and share any simulation result — printing, copying, sending by WhatsApp or e-mail, saving on the device and creating a link that reopens it — without any server storing it.

## ADDED Requirements

### Requirement: Print and PDF
Every result SHALL have a print action that produces a print layout with the result, the inputs, the transparency information, the data version, the date and the educational disclaimer, without navigation, background, ads or buttons, so that it can also be saved as PDF from the browser's print dialog.

#### Scenario: Printing a result
- **AS A** visitor
- **WHEN** they choose "Imprimir"
- **THEN** the browser's print dialog opens with the print layout
- **AND** the layout contains no ads and no parallax background

### Requirement: Printed brand and source
The print layout MUST keep the brand identity (logo, colors, fonts and cut shapes) but MUST leave out decoration that only exists on screen: paper creases, specks and textures, shadows, tilted elements and glass effects. Every printed page MUST show "calculanf.com.br", the print date and the data source.

#### Scenario: Brand without screen decoration
- **AS A** visitor printing a result
- **WHEN** the print layout is produced
- **THEN** the logo, colors and fonts are kept, without paper creases, specks or shadows

#### Scenario: Source on every page
- **AS A** visitor printing a result that spans two pages
- **WHEN** they read either page
- **THEN** it shows "calculanf.com.br", the print date and the data source

### Requirement: Brand on every result
Every result view (receipt, calculation tape and simulation note) SHALL show the CalculaNF name and "calculanf.com.br" inside the result itself, so that a screenshot of the result alone still shows where it came from.

#### Scenario: Screenshot of a result
- **AS A** visitor who takes a screenshot of only the result area
- **WHEN** they send the image to someone
- **THEN** the image shows the CalculaNF name and "calculanf.com.br"

### Requirement: Copy as text
Every result SHALL have a copy action that puts a plain-text summary on the clipboard: the conclusion, the main values, the main inputs, the data version, the share link and the disclaimer.

#### Scenario: Copy succeeds
- **AS A** visitor
- **WHEN** they choose "Copiar resumo"
- **THEN** the summary is on the clipboard and the page confirms it

#### Scenario: Clipboard not available
- **AS A** visitor whose browser blocks clipboard access
- **WHEN** they choose "Copiar resumo"
- **THEN** the page shows the summary selected in a text box so they can copy it manually

### Requirement: WhatsApp and e-mail
Every result SHALL offer "Enviar no WhatsApp" and "Enviar por e-mail" actions that open the visitor's own WhatsApp or e-mail app with the text summary and the share link already written, without sending anything through a CalculaNF server.

#### Scenario: Send by WhatsApp on a phone
- **AS A** visitor on a phone with WhatsApp
- **WHEN** they choose "Enviar no WhatsApp"
- **THEN** WhatsApp opens with the summary and link ready for them to choose the contact

#### Scenario: Send by e-mail
- **AS A** visitor
- **WHEN** they choose "Enviar por e-mail"
- **THEN** their e-mail app opens a new message with a subject and the summary and link in the body

#### Scenario: Summary too long for a link
- **AS A** visitor with a very large simulation
- **WHEN** the summary exceeds what the WhatsApp or e-mail link can carry
- **THEN** the shortened text keeps the conclusion and the share link and says the full detail is in the link

### Requirement: Save on the device
The site SHALL save simulations only in the visitor's browser storage, list them on the device, and let the visitor reopen, rename or delete each one, or delete all of them.

#### Scenario: Reopen a saved simulation
- **AS A** returning visitor on the same device
- **WHEN** they open "Minhas simulações" and choose one
- **THEN** the simulator opens with every answer and the result

#### Scenario: Delete all
- **AS A** visitor
- **WHEN** they choose "Apagar todas" and confirm
- **THEN** every saved simulation is removed from the device

#### Scenario: Storage unavailable
- **AS A** visitor in a private window that blocks storage
- **WHEN** they try to save
- **THEN** the page explains that saving is not available in this window and the share link still works

### Requirement: Share link
Every result SHALL have a share link that carries every filled value, the CNPJ included, encoded after the `#` of the URL, so that opening it reopens the same simulation filled. Before sharing, the page MUST warn that the link contains the CNPJ and the values and MUST offer an "Incluir CNPJ" option, checked by default, that removes the CNPJ from the link when unchecked. Opening a link MUST NOT call the CNPJ lookup again.

#### Scenario: Open a shared link
- **AS A** person who received a link
- **WHEN** they open it
- **THEN** the simulator opens with all values filled and the same result

#### Scenario: Share without CNPJ
- **AS A** visitor
- **WHEN** they uncheck "Incluir CNPJ" before copying the link
- **THEN** the link opens the same simulation with the CNPJ field empty

#### Scenario: Link from an older data version
- **AS A** person opening a link created before the official tables changed
- **WHEN** the simulation is recalculated
- **THEN** the page says the result was recalculated with the current tables and shows the version used

#### Scenario: Damaged link
- **AS A** person opening a link whose data is corrupted or truncated
- **WHEN** the page cannot read it
- **THEN** the page opens the simulator empty with a message that the link could not be read

### Requirement: Shared data never reaches a server
Values in share links and saved simulations MUST stay in the browser: the part of the URL after `#` MUST NOT be sent to any server, analytics or ads script.

#### Scenario: Analytics on a shared link
- **AS A** privacy test
- **WHEN** a shared link is opened with analytics active
- **THEN** no analytics or ads request contains any part of the URL after `#`
