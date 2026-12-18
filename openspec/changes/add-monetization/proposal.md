# Proposal

## Why

The owner wants CalculaNF to earn money (see `docs/monetizacao.md`). Ad revenue
depends on traffic, traffic depends on useful content that search engines can
find, and the most valuable moment is right after a visitor learns which tax
option is cheaper, when they are likely to need an accountant or a tool. All of
this must happen without breaking the site's promises: results first, no
personal data collected by CalculaNF, and ads only with consent.

## What Changes

- Consent banner for advertising cookies, with "accept", "reject" and
  "customize" equally easy, and consent stored on the device; using Google's
  free consent tool (Privacy & messaging), which is certified for European
  visitors as Google requires.
- Google AdSense ads in fixed, reserved slots: top and bottom of screens,
  between sections of guides, and an anchored banner at the bottom on phones;
  never inside results, wizard questions or next to buttons.
- Partner offers shown after a result, contextual to it (for example "talk to an
  online accounting firm" when a regime change is recommended), always labeled
  as partner content and never changing the calculation or the recommendation.
- A guides section with original, plain-language content (per profile, per
  common question, per activity), built as static pages, needed both for search
  traffic and for AdSense approval.

No **BREAKING** changes.

## Capabilities

### New Capabilities
- `consent-management`: Asking, storing, honoring and withdrawing consent for advertising cookies.
- `ad-placements`: Where and how ads may appear, and how the site behaves when they fail or are blocked.
- `partner-offers`: Contextual, clearly labeled affiliate offers after results that never influence calculations.
- `guides-content`: Original plain-language guide pages per profile, question and activity, with editorial and update rules.

### Modified Capabilities
<!-- None. -->

## Impact

- **Personal data (LGPD):** the ad network may use cookies and identifiers
  after consent; CalculaNF still collects nothing itself. Privacy and cookies
  pages must list the ad network's cookies and link to its policy.
- **Third-party services:** Google AdSense and its consent tool (free); affiliate
  programs to be chosen (researched during design, each needing approval).
- **Content Security Policy:** ad and consent domains added, loaded only after
  consent.
- **Performance:** ad slots reserve their space so the layout does not shift;
  ads load after the main content.
- **Business:** AdSense requires the custom domain, the privacy page and enough
  original content before approval; the owner applies with their own Google
  account and receives the payments.
- **Dependencies:** none in code (external scripts).

## Open questions (answer before design)

1. Which affiliate programs to join (online accounting firms, invoice issuers,
   ERPs, digital certificates, PJ bank accounts)? A researched shortlist with
   commissions and rules will be prepared for approval.
2. How many guides before applying to AdSense (proposed: at least 20 original
   guides plus the simulators)?
3. Who writes and reviews the guides (owner, accountant reviewer, AI-assisted
   drafts reviewed by the owner)?
