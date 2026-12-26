# Spec Delta

## Purpose

Tells every visitor that CalculaNF has ads, why, what the ad network receives and how to support the project without them.

## ADDED Requirements

### Requirement: Ads for everyone, explained
Every page with ads SHALL show them to all visitors, without an option to turn them off, and MUST say in the page flow, in plain Portuguese, that ads keep the project running, that they use cookies, and where to read more. The site MUST NOT ask visitors to click on ads.

#### Scenario: First visit
- **AS A** visitor on their first visit
- **WHEN** they open the home page
- **THEN** they see at most two ads and a line that says why the site has them, and nothing covers the content

### Requirement: Donations as another way to help
The site SHALL have a page with GitHub Sponsors, Buy Me a Coffee and Pix, linked from the ads notice, the footer and the phone menu. That page MUST NOT have ads.

#### Scenario: Donate with Pix
- **AS A** visitor who wants to help
- **WHEN** they open the donations page and copy the Pix code
- **THEN** the exact code of the owner's key is copied, and the QR code on the page carries the same code

### Requirement: Honest privacy texts
With ads on, no page MUST say that nothing leaves the browser or that no data is collected. The privacy page MUST say what the ad network receives, that its script could technically read the page, and how to turn off personalization at Google; the cookies page MUST list the ad network's cookies.

#### Scenario: Privacy page
- **AS A** visitor
- **WHEN** they read the privacy page
- **THEN** they learn what Google receives and how to turn off personalized ads

### Requirement: Certified message where the ad network requires it
Visitors from the European Economic Area, the United Kingdom and Switzerland MUST receive the ad network's certified consent message before personalized ads. The message is the ad network's own and is the only element allowed over the content.

#### Scenario: Visitor from Europe
- **AS A** visitor browsing from Portugal
- **WHEN** they open a page with ads
- **THEN** Google's consent message appears before personalized ads
