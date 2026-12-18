# Spec Delta

## Purpose

Defines where ads may appear on CalculaNF and how they behave, so they earn money without hiding results, causing accidental clicks or slowing the site.

## ADDED Requirements

### Requirement: Allowed slots only
Ads SHALL appear only in these slots: top and bottom of content screens, between sections of guides, beside the content on wide screens, and one anchored banner at the bottom of the screen on phones. Ads MUST NOT appear inside a result, inside an assistant question, inside forms, in printouts, or within the minimum distance from any button set by the ad network's policies.

#### Scenario: Result screen on a phone
- **AS A** visitor on a phone
- **WHEN** their result appears
- **THEN** the result card has no ad inside it and no ad sits between the conclusion and the share buttons

#### Scenario: Printing
- **AS A** visitor
- **WHEN** they print a result
- **THEN** the printout contains no ads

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
A screen MUST NOT show more ads than the limit set per screen type (proposed: two on simulator screens on phones including the anchored banner, three on guides), and the assistant MUST show at most one ad per step, outside the question area.

#### Scenario: Long guide
- **AS A** visitor reading a long guide
- **WHEN** they scroll to the end
- **THEN** they have seen no more ads than the guide limit

### Requirement: No simulation data to ads
Ad requests MUST NOT contain simulation values, the CNPJ, the URL fragment or any form content.

#### Scenario: Ad request inspected
- **AS A** privacy test
- **WHEN** a simulator page with a result loads ads
- **THEN** no ad request contains any typed value or any part after `#`
