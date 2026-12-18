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
The consent banner SHALL offer "Aceitar", "Recusar" and "Personalizar" with equal prominence, in plain Portuguese, explaining that values typed in the simulators are never shared, and MUST NOT block the use of the site while unanswered.

#### Scenario: Visitor rejects
- **AS A** visitor
- **WHEN** they choose "Recusar"
- **THEN** no advertising cookie is set, ads that need consent are not shown or are shown in the non-personalized form the network allows without cookies, and the site works fully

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

### Requirement: Certified for visitors from regions that require it
For visitors from the regions where the ad network requires a certified consent platform, the banner MUST be provided by a certified platform with the regional legal texts.

#### Scenario: Visitor from Europe
- **AS A** visitor browsing from Portugal
- **WHEN** they open the site
- **THEN** they see the certified consent message required in their region before any ad loads
