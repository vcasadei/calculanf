# Spec Delta

## Purpose

Measures who visits CalculaNF and what they use it for, anonymously and without cookies, so the owner can improve the site and offer aggregated insights without collecting personal data.

## ADDED Requirements

### Requirement: Anonymous page analytics
The site SHALL record page views with the page path, referrer site, country and state (region), device type, operating system and browser, without cookies or any other storage on the visitor's device, and without recording the query string's personal values or the URL fragment.

#### Scenario: Page view recorded
- **AS A** visitor arriving from a Google search
- **WHEN** they open a guide page
- **THEN** a page view is recorded with the guide path, "google" as referrer, their country and device type

#### Scenario: No cookies
- **AS A** privacy test
- **WHEN** a page with analytics loads in a clean browser
- **THEN** no cookie and no local storage entry is created by analytics

### Requirement: Usage events from an allow-list
The site SHALL send usage events only from a fixed allow-list of event names, each with properties restricted to fixed values: profile chosen, simulator used, input mode, "Não sei" used, CNPJ prefill used (yes or no), result category, share action, form type submitted. Any event or property value outside the allow-list MUST be dropped before sending.

#### Scenario: Simulation completed
- **AS A** visitor who completes the small business simulator with the tech PJ profile
- **WHEN** the result appears
- **THEN** one event is sent with simulator, profile, input mode and result category only

#### Scenario: Value outside the allow-list
- **AS A** code path that tries to send the visitor's revenue as an event property
- **WHEN** the event is prepared
- **THEN** the property is dropped and the value is never sent

### Requirement: No personal or simulation data in analytics
Analytics requests MUST NOT contain names, e-mails, CPF, CNPJ, typed amounts, free text, the URL fragment or any identifier that persists across visits.

#### Scenario: Shared link opened
- **AS A** privacy test
- **WHEN** a share link containing a CNPJ and values is opened
- **THEN** no analytics request contains the CNPJ, any value or any part after `#`

### Requirement: Analytics never affects the visitor
Analytics scripts MUST load without blocking page rendering, and a blocked or failing analytics provider MUST NOT change anything the visitor sees or can do.

#### Scenario: Analytics blocked
- **AS A** visitor with a blocker that stops analytics
- **WHEN** they use the site
- **THEN** every feature works and no error is shown

### Requirement: Aggregated reports
The owner SHALL be able to produce a monthly report of visits and usage by profile, state, device and result category in which every group with fewer simulations than the minimum group size is merged into "outros", so no individual can be singled out.

#### Scenario: Small group suppressed
- **AS A** owner generating the monthly report
- **WHEN** a state has fewer simulations than the minimum group size for a profile
- **THEN** that state's numbers for the profile appear only inside "outros"
