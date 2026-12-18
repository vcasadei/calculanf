# Spec Delta

## Purpose

Protects the public CalculaNF site and its forms endpoint at the network edge: HTTPS only, strict security headers, canonical domain redirects, bot filtering and rate limiting.

## ADDED Requirements

### Requirement: HTTPS only
Every request to the site's domains MUST be served over HTTPS; plain HTTP requests MUST be redirected permanently to HTTPS, and responses MUST carry an HSTS header of at least one year including subdomains.

#### Scenario: HTTP request
- **AS A** visitor typing `http://calculanf.com.br`
- **WHEN** the request arrives
- **THEN** it is redirected permanently to `https://calculanf.com.br`

### Requirement: Canonical domain
Requests to `www.calculanf.com.br`, `calculadoranf.com.br` and `www.calculadoranf.com.br` MUST be redirected permanently to the same path on `https://calculanf.com.br`, keeping the query string.

#### Scenario: Alternate domain
- **AS A** visitor opening `calculadoranf.com.br/glossario`
- **WHEN** the request arrives
- **THEN** they are redirected permanently to `https://calculanf.com.br/glossario`

### Requirement: Content Security Policy
Every HTML response MUST include a Content Security Policy that allows scripts, styles, fonts, images and connections only from the site itself and the approved third parties of each feature: analytics, ads after consent, anti-bot verification, CNPJ lookup and the forms endpoint.

#### Scenario: Injected script blocked
- **AS A** attacker who manages to inject a script tag pointing to another domain
- **WHEN** a visitor's browser loads the page
- **THEN** the browser refuses to run the script because of the Content Security Policy

### Requirement: Security headers
Every HTML response MUST include `X-Content-Type-Options: nosniff`, a `Referrer-Policy` that does not send full URLs to other sites, a `Permissions-Policy` that disables camera, microphone and geolocation, and protection against being framed by other sites.

#### Scenario: Header check in CI
- **AS A** CI check against the deployed site
- **WHEN** it fetches the home page and a simulator page
- **THEN** the Content Security Policy and every security header are present with the expected value, and the check fails otherwise

#### Scenario: Framed by another site
- **AS A** another website embedding CalculaNF in an iframe
- **WHEN** the browser loads the frame
- **THEN** the browser refuses to display it

### Requirement: Forms endpoint rate limiting
The edge MUST limit requests to the forms endpoint per client in a time window and MUST block clients identified as malicious bots, before the request reaches the Worker.

#### Scenario: Flood of submissions
- **AS A** client sending many requests to the forms endpoint in a short time
- **WHEN** it exceeds the limit
- **THEN** further requests in the window are rejected at the edge with status 429

### Requirement: Site available under attack
The site MUST keep serving cached pages during a volumetric attack on the domain, relying on the edge network's DDoS protection.

#### Scenario: Traffic spike
- **AS A** visitor during an abnormal traffic spike
- **WHEN** they open the home page
- **THEN** the page is served from the edge cache
