# Spec Delta

## Purpose

Defines the published site structure, navigation, responsive layout, theme system, parallax background, and accessibility baseline for CalculaNF.

## ADDED Requirements

### Requirement: Site structure and navigation
The site SHALL consist of the following pages: home, legacy-vs-new comparison, small-business simulator, company simulator, item calculator, guides, glossary, and institutional pages (Sobre, Termos de Uso, Privacidade, Cookies, Licenças, Contato). Simulators not yet built SHALL display a "coming soon" page. Every page SHALL have a consistent top navigation bar with links to all available pages and a hamburger menu on mobile.

#### Scenario: User lands on the home page
- **AS A** first-time visitor
- **WHEN** I open `calculanf.com.br`
- **THEN** I see the home page with a clear headline, a brief description, and a prominent "Calcular" button
- **AND** the top navigation bar shows links to all available pages

#### Scenario: User navigates to a "coming soon" simulator
- **AS A** visitor
- **WHEN** I click on a simulator link that is not yet built
- **THEN** I see a "coming soon" page with a brief description and an estimated release quarter

### Requirement: Responsive layout
The site SHALL render correctly on phones (≥320 px width), tablets (≥768 px), and desktops (≥1024 px). The navigation collapses to a hamburger menu below 768 px. Layout shifts (CLS) SHALL be under 0.05.

#### Scenario: View on a 360×640 phone
- **AS A** mobile user
- **WHEN** I open any page on a 360 px wide screen
- **THEN** the content fits without horizontal scrolling
- **AND** the hamburger menu is visible and functional

#### Scenario: View on a 1920×1080 desktop
- **AS A** desktop user
- **WHEN** I open any page on a 1920 px wide screen
- **THEN** the content is centered with a maximum width of 1200 px
- **AND** the full navigation bar is visible

### Requirement: Theme system
The site SHALL support light and dark themes. The default theme SHALL follow the system preference (`prefers-color-scheme`). A manual toggle SHALL persist the user's choice in `localStorage`. The dark theme SHALL use pure black (`#000000`) as the background for OLED screens.

#### Scenario: User opens the site with a dark system theme
- **AS A** visitor with `prefers-color-scheme: dark`
- **WHEN** I open the site
- **THEN** the dark theme is active by default

#### Scenario: User toggles the theme manually
- **AS A** visitor
- **WHEN** I click the theme toggle
- **THEN** the theme switches and the choice persists across page reloads

### Requirement: Parallax background
The site SHALL display a parallax background of monetary symbols (R$, %, §, ¢, ½, ‰, №, =, ÷, ×) in pastel colors across three depth layers. The parallax effect SHALL respect `prefers-reduced-motion` by disabling movement and keeping symbols static. The parallax SHALL be excluded from print styles.

#### Scenario: User scrolls on a desktop
- **AS A** visitor
- **WHEN** I scroll the page
- **THEN** the three depth layers move at different speeds creating a parallax effect

#### Scenario: User prefers reduced motion
- **AS A** visitor with `prefers-reduced-motion: reduce`
- **WHEN** I open the site
- **THEN** the parallax symbols are static and no movement animation plays

### Requirement: Accessibility baseline
The site SHALL meet WCAG 2.1 AA minimum contrast ratios for all text and interactive elements. All interactive elements SHALL be keyboard-navigable. Page content SHALL have a semantic HTML structure with proper heading hierarchy (h1 → h2 → h3).

#### Scenario: Screen reader navigates the home page
- **AS A** screen reader user
- **WHEN** I open the home page
- **THEN** I can navigate through all sections using heading landmarks
- **AND** all interactive elements have accessible names

### Requirement: SEO foundations
Every public page SHALL have a unique `<title>` and `<meta name="description">`. The site SHALL include a `sitemap.xml`, a `robots.txt`, Open Graph meta tags, and structured data (JSON-LD) on the home page.

#### Scenario: Search engine crawls the site
- **AS A** search engine crawler
- **WHEN** I request `calculanf.com.br/sitemap.xml`
- **THEN** I receive a valid sitemap listing all public pages
- **AND** each page has unique title and description meta tags
