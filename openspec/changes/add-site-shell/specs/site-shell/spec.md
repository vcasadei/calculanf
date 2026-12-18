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
The site SHALL offer a light and a dark theme and a theme switch with three options: "Claro", "Escuro" and "Auto", where "Auto" follows the visitor's system and is the default. The visitor's manual choice MUST be remembered on the device and applied before the page is painted. The dark theme MUST use a pure black page background, so OLED screens turn those pixels off, and MUST keep the paper-on-a-desk look of the light theme with dark paper sheets rather than flat panels.

#### Scenario: System preference
- **AS A** first-time visitor whose system uses dark mode
- **WHEN** they open the site
- **THEN** the site shows the dark theme

#### Scenario: Manual choice remembered
- **AS A** visitor who switched to light theme
- **WHEN** they come back later on the same device
- **THEN** the site opens in the light theme without first flashing the dark one

#### Scenario: Back to the system theme
- **AS A** visitor who had chosen "Escuro"
- **WHEN** they choose "Auto"
- **THEN** the site follows their system theme again, now and on later visits

#### Scenario: Dark theme on an OLED phone
- **AS A** visitor using the dark theme
- **WHEN** any page is shown
- **THEN** the page background is pure black (#000000) and the content sits on dark paper sheets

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

### Requirement: Paper look
Surfaces that represent paper (sheets, receipts, notes, tags) SHALL show subtle paper detail: torn edges that vary from sheet to sheet, a faint crease that runs across the whole sheet rather than across each element inside it, and sparse recycled-paper specks. The page background behind the sheets MUST stay almost plain.

#### Scenario: Sheets look different from each other
- **AS A** visitor looking at a screen with several torn sheets
- **WHEN** they compare the torn edges
- **THEN** the edges differ in shape and depth instead of repeating one pattern

#### Scenario: Crease crosses the whole sheet
- **AS A** visitor looking at a sheet with several boxes on it
- **WHEN** a crease is shown
- **THEN** it runs across the sheet and passes under the boxes in its path, instead of appearing inside each box

### Requirement: Paper look never gets in the way
Paper detail is decorative: it MUST sit behind text, MUST NOT lower any text contrast below the WCAG AA thresholds, MUST be hidden from screen readers, and MUST be left out of the print layout.

#### Scenario: Text over a creased sheet
- **AS A** visitor reading a result
- **WHEN** a crease or speck passes under a number or a word
- **THEN** the text keeps at least the WCAG AA contrast ratio with its background

#### Scenario: Screen reader skips decoration
- **AS A** screen reader user
- **WHEN** they move through a result sheet
- **THEN** no crease, speck or torn edge is announced

### Requirement: Dialogs
A dialog MUST move keyboard focus into itself, keep focus inside while open, close with its close button, with Esc and, unless it asks to confirm a destructive action, by clicking or tapping outside, and return focus to the control that opened it. The page behind it MUST be inert and dimmed.

#### Scenario: Dialog and keyboard
- **AS A** keyboard user who opens the "Preencher com meu CNPJ" dialog
- **WHEN** they press Tab repeatedly and then Esc
- **THEN** focus stays inside the dialog while it is open and returns to the "Preencher com meu CNPJ" button after it closes

#### Scenario: Confirming a destructive action
- **AS A** visitor who chose to delete a saved simulation
- **WHEN** the confirmation dialog is open and they tap outside it
- **THEN** the dialog stays open until they choose "Apagar" or "Manter"

### Requirement: Help notes and quick-choice menus
A help note or quick-choice menu MUST open from its control by touch, mouse or keyboard, close with Esc or by activating the control again, and never cover the field it belongs to.

#### Scenario: Help beside the field
- **AS A** visitor who opens the help of a field
- **WHEN** the help note appears
- **THEN** the field stays visible and can still be typed in, and Esc closes the note

### Requirement: Short notices
A short notice MUST appear at the bottom of the screen without covering the main action button. A success notice MUST disappear by itself after 5 seconds or when dismissed; an error notice MUST stay until dismissed and say what the visitor can do next. Notices MUST be announced to screen readers, errors as alerts.

#### Scenario: Error notice stays
- **AS A** visitor whose CNPJ lookup failed
- **WHEN** the error notice appears
- **THEN** it stays on screen until dismissed, says they can fill the fields by hand, and is announced as an alert

#### Scenario: Success notice leaves
- **AS A** visitor who copied the share link
- **WHEN** the "Link copiado" notice appears
- **THEN** it disappears after 5 seconds without covering the main button

### Requirement: Mobile menu
On screens narrower than the desktop layout, the main navigation SHALL be a menu button that opens a full-height panel listing every screen as a numbered table of contents, with the current screen marked, the theme switch, and links to Contato, Privacidade and Termos. The panel MUST follow the Dialogs requirement and MUST close after a screen is chosen.

#### Scenario: Opening the menu
- **AS A** visitor on a phone
- **WHEN** they tap the menu button
- **THEN** the panel opens with every screen listed and the current one marked

#### Scenario: Changing theme from the menu
- **AS A** visitor on a phone with the menu open
- **WHEN** they choose "Escuro"
- **THEN** the site switches to the dark theme and the menu stays open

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
