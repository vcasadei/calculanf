# Spec Delta

## Purpose

Defines where ads may appear on CalculaNF and how they behave, so they earn money without hiding results, causing accidental clicks or slowing the site.

## ADDED Requirements

### Requirement: Allowed slots only
Ads SHALL appear only in fixed slots in the page flow: near the top and at the end of the home page, calculators and content pages, and between sections of guides. Contact, institutional and legal pages MUST NOT have ads. Ads MUST NOT appear inside a result, inside an assistant question, inside forms, in printouts, or within the minimum distance from any button set by the ad network's policies.

#### Scenario: Result screen on a phone
- **AS A** visitor on a phone
- **WHEN** their result appears
- **THEN** the result card has no ad inside it and no ad sits between the conclusion and the share buttons

#### Scenario: Printing
- **AS A** visitor
- **WHEN** they print a result
- **THEN** the printout contains no ads

### Requirement: Never over content
Ads MUST NOT cover, float over or follow the content: no anchored banner, no full-screen ad between pages, no side rail and no pop-up. Site elements MUST NOT cover an ad either.

#### Scenario: Scrolling on a phone
- **AS A** visitor on a phone who accepted ads
- **WHEN** they scroll through a calculator from top to bottom
- **THEN** no ad stays fixed on the screen or covers a question, a result or a button

#### Scenario: Moving between pages
- **AS A** visitor who accepted ads
- **WHEN** they open another page of the site
- **THEN** the page opens directly, with no ad in between

### Requirement: Result first
The result MUST be calculated and displayed without waiting for any ad, and ads MUST load only after the main content is displayed.

#### Scenario: Slow ad network
- **AS A** visitor
- **WHEN** the ad network is slow to respond
- **THEN** the result and the page are fully usable before any ad appears

### Requirement: No layout shift
Every ad slot MUST reserve its space before the ad loads, and an empty, blocked or failed slot MUST collapse or stay as reserved space without moving the content the visitor is reading.

#### Scenario: Ad blocked
- **AS A** visitor with an ad blocker
- **WHEN** a page loads
- **THEN** the content does not jump and no error is shown

### Requirement: Ad density limit
A page MUST NOT show more than two ads, and only in slots where they do not get in the way of reading or using the page; the assistant MUST show at most one ad per step, outside the question area.

#### Scenario: Long guide
- **AS A** visitor reading a long guide
- **WHEN** they scroll to the end
- **THEN** they have seen at most two ads

### Requirement: No simulation data to ads
Ad requests MUST NOT contain simulation values, the CNPJ, the URL fragment or any form content. On calculators, the answers MUST be out of the page address before any advertising script loads, and share links MUST keep opening the shared simulation.

#### Scenario: Ad request inspected
- **AS A** privacy test
- **WHEN** a simulator page with a result loads ads
- **THEN** no ad request contains any typed value or any part after `#`

#### Scenario: Shared link opened
- **AS A** visitor who accepted ads
- **WHEN** they open a shared link with answers
- **THEN** the simulation opens filled in, the address no longer shows the answers, and no ad request contains them
