# Proposal

## Why

Once CalculaNF is public it will attract scrapers, spam and the usual automated
attacks, and a tax site that gets defaced or injects someone else's script loses
its visitors' trust for good. GitHub Pages alone cannot set security headers or
filter traffic. Everything needed is available on free plans, so the site can be
hardened at no cost.

## What Changes

- Cloudflare (Free plan) in front of the site: DNS, HTTPS only with HSTS, CDN
  cache, DDoS protection, bot filtering and rate limiting of the forms endpoint.
- Security headers added at Cloudflare for every response: Content Security
  Policy limited to the site and the approved third parties, HSTS,
  `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, and
  framing protection.
- `www.calculanf.com.br` permanently redirecting to `calculanf.com.br`.
- Repository protection: branch protection on `main`, Dependabot alerts and
  updates, CodeQL code scanning, secret scanning with push protection, and the
  gitleaks pre-commit hook and CI scan from the `casadei` schema (`--secrets
  medium`).
- Integrity of the official data: the published database is checked against
  the checksum recorded by the build before the site uses it.
- A `security.txt` file and a section in the privacy page telling researchers
  how to report a vulnerability.

No **BREAKING** changes.

## Capabilities

### New Capabilities
- `edge-security`: HTTPS, security headers, redirects, traffic filtering and rate limiting for the public site and the forms endpoint.
- `supply-chain-security`: Dependency, code and secret scanning, branch protection, data integrity and vulnerability disclosure.

### Modified Capabilities
<!-- None. -->

## Impact

- **Infrastructure:** Cloudflare account and the `calculanf.com.br` zone, both
  on the Free plan. Domain registration at Registro.br is done by the owner.
- **Repository settings:** branch protection, Dependabot, CodeQL and secret
  scanning, all free for the repository (CodeQL and secret scanning are free on
  public repositories; while the repository is private they need GitHub
  Advanced Security, so they start when it goes public).
- **Secrets (by name only):** `CLOUDFLARE_API_TOKEN` for deployments, stored as
  a GitHub Actions secret with the minimum permissions.
- **Personal data:** none new. Cloudflare sees visitors' IP addresses as part of
  delivering the site; the privacy page says so.
- **Dependencies:** none in the site's code; pre-commit and gitleaks as
  development tools (already part of the schema's `--secrets medium` option).

## Decisions taken in review

1. The repository is public, so CodeQL, secret scanning and branch protection
   can be turned on now.
2. Cloudflare in front, HTTPS and the `www` redirect already work; their tasks
   only verify them.
3. The Content Security Policy allows the Turnstile script and frame
   (`challenges.cloudflare.com`), the `/api/forms` endpoint, and the inline
   theme and JSON-LD scripts by hash.
4. The forms worker is deployed by CI, with a `CLOUDFLARE_API_TOKEN` secret
   limited to that worker, instead of from the owner's computer (owner,
   22/12/2026).
5. The owner approved the proposal and both specs as written, including the protected `main` (22/12/2026).
