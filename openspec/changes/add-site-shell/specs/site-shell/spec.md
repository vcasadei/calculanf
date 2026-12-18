# Spec Delta

## Purpose

Defines the published CalculaNF site: its screens and navigation, responsive layout, light and dark themes, the parallax background and the accessibility baseline every screen inherits.

## ADDED Requirements

### Requirement: Screens and navigation
The site SHALL provide these screens, each at its own Portuguese URL and reachable from the main navigation: home, legacy vs new comparison, small business simulator, company simulator, item calculator, guides, glossary, "Como calculamos" and the institutional pages. A screen whose feature is not available yet MUST show a "coming soon" page with a link to the feature-request form instead of a broken page.

#### Scenario: Navigate between screens
- **AS A** visitor on a phone
- **WHEN** they open the menu and choose "Simulador para pequenas empresas"
- **THEN** the simulator screen opens at its own URL
- **AND** the browser's back button returns to the previous screen

#### Scenario: Feature not built yet
- **AS A** visitor
- **WHEN** they open the company simulator before it is released
- **THEN** they see a "coming soon" page with a link to request the feature

#### Scenario: Unknown address
- **AS A** visitor
- **WHEN** they open a URL that does not exist
- **THEN** they see a "page not found" screen with links to the home page and the simulators

### Requirement: Responsive layout
Every screen MUST be fully usable from a 320 px wide phone to a wide desktop, with touch, mouse and keyboard, without horizontal scrolling and without content hidden behind fixed elements.

#### Scenario: Small phone
- **AS A** visitor on a 320 px wide screen
- **WHEN** they fill a simulator and read the result
- **THEN** every field, button and number is visible and usable without horizontal scrolling

#### Scenario: Desktop
- **AS A** visitor on a 1440 px wide screen
- **WHEN** they open a simulator
- **THEN** the input and the result are shown side by side

### Requirement: Light and dark themes
The site SHALL offer a light and a dark theme, start with the theme of the visitor's system and provide a visible switch; the visitor's manual choice MUST be remembered on the device and applied before the page is painted.

#### Scenario: System preference
- **AS A** first-time visitor whose system uses dark mode
- **WHEN** they open the site
- **THEN** the site shows the dark theme

#### Scenario: Manual choice remembered
- **AS A** visitor who switched to light theme
- **WHEN** they come back later on the same device
- **THEN** the site opens in the light theme without first flashing the dark one

### Requirement: Parallax background
The site SHALL show a decorative background of money and percentage symbols and other special characters, in several sizes and pastel tones, arranged in depth layers with different blur levels that move at different speeds as the page scrolls. The background MUST be invisible to screen readers, MUST NOT reduce text contrast below the accessibility thresholds, and MUST stay still when the visitor's system asks for reduced motion.

#### Scenario: Depth effect while scrolling
- **AS A** visitor on a device that allows motion
- **WHEN** they scroll a page
- **THEN** the background layers move at different speeds, the sharper layers faster than the blurred ones

#### Scenario: Reduced motion
- **AS A** visitor whose system has "reduce motion" enabled
- **WHEN** they scroll a page
- **THEN** the background does not move

#### Scenario: Low-end device
- **AS A** visitor on a device that cannot keep the animation smooth
- **WHEN** they scroll a page
- **THEN** the background reduces its layers or stops moving rather than making scrolling stutter

### Requirement: Accessibility baseline
Every screen MUST meet WCAG 2.2 level AA in both themes: text contrast, visible keyboard focus, complete keyboard operation, labels for every field, and announcements of results and errors to screen readers.

#### Scenario: Keyboard-only use
- **AS A** visitor who uses only the keyboard
- **WHEN** they complete a simulation
- **THEN** they reach every field and button in a logical order with a visible focus indicator

#### Scenario: Screen reader announces the result
- **AS A** visitor using a screen reader
- **WHEN** a result is calculated
- **THEN** the screen reader announces the main conclusion of the result

### Requirement: Works when third-party services fail
The screens and calculations MUST keep working when analytics, ads, the CNPJ lookup or the forms Worker are blocked or unavailable.

#### Scenario: Ad and analytics blocked
- **AS A** visitor with a content blocker
- **WHEN** they use a simulator
- **THEN** the simulator and result work normally and the layout does not shift where blocked content would be
