# Spec Delta

## Purpose

Asks visitors for consent before any advertising cookie or identifier is used, and honors their choice, so CalculaNF can show ads in line with LGPD and the ad network's rules.

## ADDED Requirements

### Requirement: Nothing before consent
No advertising script, cookie or identifier MUST be loaded or set before the visitor gives consent; cookieless analytics and strictly necessary storage (theme, saved simulations, the consent choice itself) MAY work without it.

#### Scenario: First visit
- **AS A** privacy test in a clean browser
- **WHEN** a page loads and the visitor has not answered the banner
- **THEN** no request goes to advertising domains and no advertising cookie exists

### Requirement: Balanced choice
The consent banner SHALL offer "Aceitar", "Recusar" and "Personalizar" with equal prominence, in plain Portuguese, explaining that CalculaNF does not send the values typed in the simulators to the ad network, and MUST NOT block the use of the site while unanswered.

#### Scenario: Visitor rejects
- **AS A** visitor
- **WHEN** they choose "Recusar"
- **THEN** no advertising cookie is set, no ad is shown, and the site works fully

#### Scenario: Banner ignored
- **AS A** visitor who scrolls past the banner
- **WHEN** they use a simulator
- **THEN** the simulator works and no advertising cookie is set

### Requirement: Choice remembered and revocable
The visitor's choice MUST be stored on the device for a stated period, and the visitor MUST be able to review and change it at any time from the cookies page and from a link in the footer, taking effect from the next page view.

#### Scenario: Withdraw consent
- **AS A** visitor who accepted
- **WHEN** they withdraw consent from the footer link
- **THEN** from the next page view no advertising script is loaded and existing advertising cookies set by the site are removed where the browser allows

### Requirement: No ads where a certified platform is required
Visitors from the regions where the ad network requires a certified consent platform (European Economic Area, United Kingdom and Switzerland), and visitors whose country is unknown, MUST NOT see ads, and no advertising script, cookie or identifier MUST be loaded for them.

#### Scenario: Visitor from Europe
- **AS A** visitor browsing from Portugal
- **WHEN** they open the site
- **THEN** no ad and no advertising notice appears, no request goes to advertising domains, and the site works fully

#### Scenario: Country unknown
- **AS A** visitor whose country cannot be determined
- **WHEN** they open the site
- **THEN** no advertising script is loaded
