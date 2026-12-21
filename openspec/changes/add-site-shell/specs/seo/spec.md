# Spec Delta

## Purpose

Defines the search-engine optimization and social-sharing requirements for every public page of CalculaNF.

## ADDED Requirements

### Requirement: Unique titles and descriptions
Every public page SHALL have a unique `<title>` tag (max 60 characters) and a unique `<meta name="description">` (max 160 characters) that accurately describe the page content.

#### Scenario: Search engine indexes the home page
- **AS A** search engine crawler
- **WHEN** I crawl `calculanf.com.br`
- **THEN** I find a `<title>` of "CalculaNF — Calculadora da Reforma Tributária"
- **AND** a `<meta name="description">` describing the tool

#### Scenario: Search engine indexes the glossary page
- **AS A** search engine crawler
- **WHEN** I crawl `calculanf.com.br/glossario`
- **THEN** I find a `<title>` of "Glossário — CalculaNF"
- **AND** a `<meta name="description">` describing the glossary

### Requirement: Sitemap and robots
The site SHALL serve a `sitemap.xml` at the root listing all public pages with their last-modified dates. The site SHALL serve a `robots.txt` at the root allowing all crawlers.

#### Scenario: Crawler requests sitemap
- **AS A** search engine crawler
- **WHEN** I request `calculanf.com.br/sitemap.xml`
- **THEN** I receive a valid XML sitemap with all public pages
- **AND** each page entry includes a `<lastmod>` date

#### Scenario: Crawler requests robots.txt
- **AS A** search engine crawler
- **WHEN** I request `calculanf.com.br/robots.txt`
- **THEN** I receive `User-agent: *\nAllow: /`

### Requirement: Structured data (JSON-LD)
The home page SHALL include JSON-LD structured data of type `WebApplication` with name, description, url, and applicationCategory properties.

#### Scenario: Crawler parses structured data
- **AS A** search engine crawler
- **WHEN** I parse the home page HTML
- **THEN** I find a `<script type="application/ld+json">` block
- **AND** the block contains a `WebApplication` with name "CalculaNF"

### Requirement: Open Graph and Twitter meta tags
Every public page SHALL include Open Graph (`og:title`, `og:description`, `og:image`, `og:url`, `og:type`) and Twitter Card (`twitter:card`, `twitter:title`, `twitter:description`, `twitter:image`) meta tags. The `og:image` SHALL be the social sharing image created in the brand identity change.

#### Scenario: User shares a page on social media
- **AS A** user sharing a link on WhatsApp or Twitter
- **WHEN** the platform fetches the URL's meta tags
- **THEN** it finds an `og:image` of 1200×630 px with the CalculaNF logo
- **AND** the preview shows the page title and description

### Requirement: Core Web Vitals
The site SHALL target Core Web Vitals thresholds on mobile:
- LCP (Largest Contentful Paint) ≤ 2.5 s
- INP (Interaction to Next Paint) ≤ 200 ms
- CLS (Cumulative Layout Shift) ≤ 0.1

#### Scenario: Mobile page loads
- **AS A** mobile user on a 4G connection
- **WHEN** I load the home page
- **THEN** the LCP is ≤ 2.5 seconds
- **AND** the CLS is ≤ 0.1
