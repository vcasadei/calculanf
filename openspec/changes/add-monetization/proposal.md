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
  "customize" equally easy, and consent stored on the device. Visitors from
  Europe, where Google requires a certified consent tool, see no ads.
- Google AdSense ads in fixed, reserved slots in the page flow, calculators
  included: near the top, at the end, and between sections of guides; never
  over content, inside results or wizard questions, or next to buttons.
- Calculators no longer keep the answers in the page address, so the ad script
  does not receive them; share links keep working.
- A guides section with original, plain-language content (per profile, per
  common question, per activity), built as static pages, needed both for search
  traffic and for AdSense approval.

No **BREAKING** changes.

## Capabilities

### New Capabilities
- `consent-management`: Asking, storing, honoring and withdrawing consent for advertising cookies.
- `ad-placements`: Where and how ads may appear, and how the site behaves when they fail or are blocked.
- `guides-content`: Original plain-language guide pages per profile, question and activity, with editorial and update rules.

### Modified Capabilities
<!-- None. -->

## Impact

- **Personal data (LGPD):** the ad network may use cookies and identifiers
  after consent; CalculaNF still collects nothing itself. Privacy and cookies
  pages must list the ad network's cookies and link to its policy.
- **Third-party services:** Google AdSense, and one more Cloudflare Worker
  (free plan) that adapts the security policy for visitors who accepted ads.
  Affiliate offers come later, in `add-partner-offers`.
- **Content Security Policy:** the strict nonce-based policy Google requires,
  only for visitors who accepted ads; unchanged for everyone else.
- **Performance:** ad slots reserve their space so the layout does not shift;
  ads load after the main content.
- **Business:** AdSense requires the custom domain, the privacy page and enough
  original content before approval; the owner applies with their own Google
  account and receives the payments.
- **Dependencies:** none in code (external scripts).

## Decisions taken in review

1. Ads first; affiliate offers move to a later change, `add-partner-offers`
   (owner, 22/12/2026).
2. At most two ads per page, only where they do not get in the way (owner,
   22/12/2026).
3. Guides are assisted drafts reviewed and approved by the owner before
   publication (owner, 22/12/2026).
4. Apply to AdSense after at least 10 original guides are published, plus the
   simulators (owner, 22/12/2026).

5. Ads never cover content; the anchored banner on phones is removed (owner,
   26/12/2026).
6. AdSense on every page type with content, calculators included, with the
   answers taken out of the address (owner, 26/12/2026).

7. No ads for visitors from Europe, and no ads at all for those who refuse
   (owner, 26/12/2026).

8. A donations page with GitHub Sponsors, Buy Me a Coffee and Pix, the same
   ones of the owner's other project (owner, 26/12/2026).

There are no open questions left for this change.
