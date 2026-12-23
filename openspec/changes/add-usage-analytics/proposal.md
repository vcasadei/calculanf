# Proposal

## Why

To grow and to earn money, the owner needs to know how many people visit, where
they come from, which devices they use, what they read and what they simulate
— and to be able to sell anonymous, aggregated insights later. CalculaNF
promises not to collect personal data, so this measurement must be anonymous by
design, cookieless and free.

## What Changes

- Page analytics with Cloudflare Web Analytics (free, cookieless): pages viewed,
  referrer site, country, device type, operating system and browser.
- Usage events with Umami Cloud (free plan, cookieless): profile chosen,
  simulator used, input mode (form or assistant), "Não sei" used, CNPJ prefill
  used (yes/no only), result category (for example "Simples is cheaper"),
  share action used (print, copy, WhatsApp, e-mail, link), form submitted (type
  only).
- Region of origin at state level where the analytics provider offers it.
- An allow-list of event names and property values: anything outside the list
  is never sent, so no free text, number typed by the visitor, CNPJ or URL
  fragment can leak into analytics.
- A monthly aggregated report template (PT-BR) that can be shared or sold:
  usage by profile, state, device and result category, with small groups
  suppressed so no individual can be singled out.

No **BREAKING** changes.

## Capabilities

### New Capabilities
- `usage-analytics`: Anonymous, cookieless measurement of visits and feature usage, restricted to an allow-list of events, plus aggregated reporting.

### Modified Capabilities
<!-- None. -->

## Impact

- **Personal data (LGPD):** none collected by design. Both providers receive
  the visitor's IP address in the request but state that they do not store it
  or use it to identify people; this is disclosed on the privacy and cookies
  pages. Aggregated reports with suppression of small groups are anonymous data
  (LGPD art. 12).
- **Third-party services:** Cloudflare Web Analytics and Umami Cloud, both on
  free plans; approved by the owner on the condition of zero cost (22/12/2026).
  Umami's free Hobby plan is reported as 100,000 events a month, one site and
  six months of data (to confirm on umami.is/pricing in design); if traffic
  exceeds it, events are sampled rather than paid for.
- **Content Security Policy:** both providers' script and collection domains
  are added to the allow-list in `edge-security`.
- **Dependencies:** none in code (both are loaded as external scripts).

## Decisions taken in review

1. The owner approved the proposal and the spec as written (22/12/2026).
2. Minimum group size for aggregated reports: 20 simulations; smaller groups are merged into "outros".
3. If the free plan limit is reached, events are sampled instead of paying.
