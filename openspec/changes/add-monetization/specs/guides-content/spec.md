# Spec Delta

## Purpose

Publishes original, plain-language guides about the tax reform for each profile, common question and activity, bringing search traffic and helping visitors understand their results.

## ADDED Requirements

### Requirement: Guide pages
The site SHALL publish guides as static pages in three groups — per profile (for example "Reforma tributária para PJ de tecnologia"), per common question (for example "O que é o fator R?") and per activity — each linking to the simulator with that profile or activity preselected.

#### Scenario: From guide to simulator
- **AS A** visitor reading the tech PJ guide
- **WHEN** they choose "Simular para o meu caso"
- **THEN** the small business simulator opens with the tech PJ profile selected

### Requirement: Editorial standard
Every guide MUST be original, written in plain Portuguese, cite the legal sources of its statements with links, show its publication and last-review dates and the data version its numbers use, and carry the educational disclaimer.

#### Scenario: Guide metadata
- **AS A** visitor
- **WHEN** they read a guide
- **THEN** they see the publication date, last review date, sources and disclaimer

### Requirement: No thin pages
A guide page MUST NOT be published unless it has content specific to its subject beyond a template; pages generated from data (per activity) MUST include at least the activity's rate treatment from the official tables, an explained example and the applicable legal basis.

#### Scenario: Activity page from data
- **AS A** the build
- **WHEN** it generates a page for an activity
- **THEN** the page includes the activity's rate treatment, a worked example and the legal basis, or the page is not generated

### Requirement: Kept up to date
When the official tables or the transition data change in a way that affects a guide's numbers, the guide's numbers MUST be regenerated in the next build, and guides whose text depends on a changed rule MUST be flagged for review.

#### Scenario: Rate changes
- **AS A** the build after an official table update
- **WHEN** a rate used in a guide example changes
- **THEN** the example's numbers are recalculated and the guide is listed in the build report as needing text review
