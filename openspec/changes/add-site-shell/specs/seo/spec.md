# Spec Delta

## Purpose

Makes every public CalculaNF page easy for search engines to find and index and good-looking when shared on WhatsApp and social networks, without hurting speed on phones.

## ADDED Requirements

### Requirement: Content in static HTML
Every public page MUST deliver its full text content, headings and links in the HTML returned by the server, without depending on JavaScript to show them; interactive simulators MAY require JavaScript, but their page MUST still contain an explanatory introduction in HTML.

#### Scenario: Crawler without JavaScript
- **AS A** search engine crawler that does not run JavaScript
- **WHEN** it fetches a guide page
- **THEN** it receives the full guide text and its links

#### Scenario: Simulator page without JavaScript
- **AS A** visitor with JavaScript disabled
- **WHEN** they open a simulator
- **THEN** they see the introduction and a message that the calculator needs JavaScript

### Requirement: Unique metadata
Every page MUST have a unique title and description in Portuguese, a canonical URL, a language declaration (`pt-BR`) and Open Graph and social card tags with a page-specific image.

#### Scenario: Link preview on WhatsApp
- **AS A** visitor
- **WHEN** they paste a guide URL in WhatsApp
- **THEN** the preview shows that guide's title, description and image

### Requirement: Sitemap and robots
The site MUST publish a `sitemap.xml` listing every public page with its last modification date and a `robots.txt` pointing to it, both regenerated on every build.

#### Scenario: New page in sitemap
- **AS A** the build
- **WHEN** a new guide page is added
- **THEN** the next build's sitemap includes it

### Requirement: Structured data
Pages SHALL include schema.org structured data appropriate to their type (organization and website on the home page, article on guides, breadcrumb on nested pages, web application on simulators), valid against schema.org.

#### Scenario: Structured data validates
- **AS A** CI check
- **WHEN** it validates the structured data of every page
- **THEN** no page has invalid structured data

### Requirement: Fast on mobile
On a mid-range phone profile, every page MUST meet the "good" thresholds of Core Web Vitals (Largest Contentful Paint up to 2.5 s, Interaction to Next Paint up to 200 ms, Cumulative Layout Shift up to 0.1); the parallax background, fonts and ads MUST NOT be what delays the main content.

#### Scenario: Performance check in CI
- **AS A** CI check
- **WHEN** it audits the home page and a simulator page with a mobile profile
- **THEN** both meet the Core Web Vitals thresholds, and the build fails otherwise

### Requirement: Friendly Portuguese URLs
Page URLs MUST be lowercase Portuguese words separated by hyphens, without accents, and a changed URL MUST redirect permanently from its old address.

#### Scenario: Renamed page
- **AS A** visitor using an old bookmark
- **WHEN** they open a page whose URL changed
- **THEN** they are redirected to the new URL
